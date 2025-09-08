const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { validationResult } = require('express-validator');
const { sendOTP, verifyOTP } = require('../utils/sms');
const { hashAadhaar } = require('../utils/validation');

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId, timestamp: Date.now() },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Send OTP for phone verification
exports.sendOTP = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { phoneNumber } = req.body;

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Store OTP temporarily (in production, use Redis)
    const otpData = {
      phoneNumber,
      otp,
      expiresAt: otpExpiry,
      attempts: 0,
      maxAttempts: 3
    };

    // In a real application, store this in Redis or database
    // For now, we'll store in memory (not suitable for production)
    global.otpStore = global.otpStore || new Map();
    global.otpStore.set(phoneNumber, otpData);

    // Send OTP via SMS (implement your SMS service)
    await sendOTP(phoneNumber, otp);

    res.status(200).json({
      success: true,
      message: 'OTP sent successfully',
      data: {
        phoneNumber,
        expiresIn: 300 // 5 minutes in seconds
      }
    });

  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send OTP',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Verify OTP
exports.verifyOTP = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { phoneNumber, otp } = req.body;

    // Get OTP data from temporary storage
    global.otpStore = global.otpStore || new Map();
    const otpData = global.otpStore.get(phoneNumber);

    if (!otpData) {
      return res.status(400).json({
        success: false,
        message: 'OTP not found or expired'
      });
    }

    // Check if OTP is expired
    if (new Date() > otpData.expiresAt) {
      global.otpStore.delete(phoneNumber);
      return res.status(400).json({
        success: false,
        message: 'OTP has expired'
      });
    }

    // Check attempts
    if (otpData.attempts >= otpData.maxAttempts) {
      global.otpStore.delete(phoneNumber);
      return res.status(400).json({
        success: false,
        message: 'Maximum verification attempts exceeded'
      });
    }

    // Verify OTP
    if (otpData.otp !== otp) {
      otpData.attempts++;
      global.otpStore.set(phoneNumber, otpData);
      
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP',
        attemptsLeft: otpData.maxAttempts - otpData.attempts
      });
    }

    // OTP verified successfully
    global.otpStore.delete(phoneNumber);

    res.status(200).json({
      success: true,
      message: 'OTP verified successfully',
      data: { phoneNumber }
    });

  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify OTP',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Register user
exports.register = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const {
      phoneNumber,
      aadhaarNumber,
      name,
      email,
      dateOfBirth,
      gender,
      address,
      walletAddress,
      userType // 'patient' or 'hospital'
    } = req.body;

    // Hash Aadhaar number for privacy
    const aadhaarHash = hashAadhaar(aadhaarNumber);

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [
        { phoneNumber },
        { aadhaarHash },
        { email },
        { walletAddress }
      ]
    });

    if (existingUser) {
      let field = 'User';
      if (existingUser.phoneNumber === phoneNumber) field = 'Phone number';
      else if (existingUser.aadhaarHash === aadhaarHash) field = 'Aadhaar number';
      else if (existingUser.email === email) field = 'Email';
      else if (existingUser.walletAddress === walletAddress) field = 'Wallet address';

      return res.status(400).json({
        success: false,
        message: `${field} already registered`
      });
    }

    // Create new user
    const user = new User({
      phoneNumber,
      aadhaarHash,
      name,
      email,
      dateOfBirth: new Date(dateOfBirth),
      gender,
      address,
      walletAddress,
      userType,
      isPhoneVerified: true, // Assuming OTP was verified before registration
      isActive: userType === 'patient' // Hospitals need admin approval
    });

    await user.save();

    // Generate JWT token
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          id: user._id,
          phoneNumber: user.phoneNumber,
          name: user.name,
          email: user.email,
          userType: user.userType,
          isActive: user.isActive,
          walletAddress: user.walletAddress
        },
        token
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Login user
exports.login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { phoneNumber, walletAddress } = req.body;

    // Find user by phone number or wallet address
    const user = await User.findOne({
      $or: [{ phoneNumber }, { walletAddress }],
      isActive: true
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found or account inactive'
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate JWT token
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user._id,
          phoneNumber: user.phoneNumber,
          name: user.name,
          email: user.email,
          userType: user.userType,
          walletAddress: user.walletAddress,
          isActive: user.isActive
        },
        token
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Refresh token
exports.refreshToken = async (req, res) => {
  try {
    const { userId } = req.user; // From auth middleware

    const user = await User.findById(userId).select('-aadhaarHash');
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'User not found or inactive'
      });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: { token }
    });

  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({
      success: false,
      message: 'Token refresh failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Logout (client-side token removal, server can implement blacklist)
exports.logout = async (req, res) => {
  try {
    // In a production app, you might want to blacklist the token
    // For now, we'll just send a success response
    res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Logout failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get user profile
exports.getProfile = async (req, res) => {
  try {
    const { userId } = req.user;

    const user = await User.findById(userId).select('-aadhaarHash');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Profile retrieved successfully',
      data: { user }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};