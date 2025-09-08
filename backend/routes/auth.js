const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const auth = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const phoneValidation = body('phoneNumber')
  .matches(/^[+]?[1-9][\d]{9,14}$/)
  .withMessage('Invalid phone number format');

const otpValidation = body('otp')
  .isLength({ min: 6, max: 6 })
  .isNumeric()
  .withMessage('OTP must be 6 digits');

const registerValidation = [
  body('phoneNumber')
    .matches(/^[+]?[1-9][\d]{9,14}$/)
    .withMessage('Invalid phone number format'),
  
  body('aadhaarNumber')
    .isLength({ min: 12, max: 12 })
    .isNumeric()
    .withMessage('Aadhaar number must be 12 digits'),
  
  body('name')
    .isLength({ min: 2, max: 100 })
    .trim()
    .withMessage('Name must be between 2 and 100 characters'),
  
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Invalid email format'),
  
  body('dateOfBirth')
    .isISO8601()
    .toDate()
    .withMessage('Invalid date format'),
  
  body('gender')
    .isIn(['male', 'female', 'other'])
    .withMessage('Gender must be male, female, or other'),
  
  body('walletAddress')
    .matches(/^0x[a-fA-F0-9]{40}$/)
    .withMessage('Invalid Ethereum wallet address'),
  
  body('userType')
    .isIn(['patient', 'hospital'])
    .withMessage('User type must be patient or hospital'),
  
  body('address.street')
    .isLength({ min: 1, max: 200 })
    .trim()
    .withMessage('Street address is required'),
  
  body('address.city')
    .isLength({ min: 1, max: 50 })
    .trim()
    .withMessage('City is required'),
  
  body('address.state')
    .isLength({ min: 1, max: 50 })
    .trim()
    .withMessage('State is required'),
  
  body('address.pincode')
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('Invalid pincode format')
];

const loginValidation = [
  body()
    .custom((value, { req }) => {
      const { phoneNumber, walletAddress } = req.body;
      if (!phoneNumber && !walletAddress) {
        throw new Error('Either phone number or wallet address is required');
      }
      return true;
    }),
  
  body('phoneNumber')
    .optional()
    .matches(/^[+]?[1-9][\d]{9,14}$/)
    .withMessage('Invalid phone number format'),
  
  body('walletAddress')
    .optional()
    .matches(/^0x[a-fA-F0-9]{40}$/)
    .withMessage('Invalid Ethereum wallet address')
];

// Routes

/**
 * @route   POST /api/auth/send-otp
 * @desc    Send OTP to phone number
 * @access  Public
 */
router.post('/send-otp', phoneValidation, authController.sendOTP);

/**
 * @route   POST /api/auth/verify-otp
 * @desc    Verify OTP
 * @access  Public
 */
router.post('/verify-otp', [phoneValidation, otpValidation], authController.verifyOTP);

/**
 * @route   POST /api/auth/register
 * @desc    Register new user
 * @access  Public
 */
router.post('/register', registerValidation, authController.register);

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post('/login', loginValidation, authController.login);

/**
 * @route   POST /api/auth/refresh-token
 * @desc    Refresh JWT token
 * @access  Private
 */
router.post('/refresh-token', auth, authController.refreshToken);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post('/logout', auth, authController.logout);

/**
 * @route   GET /api/auth/profile
 * @desc    Get user profile
 * @access  Private
 */
router.get('/profile', auth, authController.getProfile);

/**
 * @route   GET /api/auth/validate-token
 * @desc    Validate JWT token
 * @access  Private
 */
router.get('/validate-token', auth, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Token is valid',
    data: {
      userId: req.user.userId,
      timestamp: req.user.timestamp
    }
  });
});

module.exports = router;