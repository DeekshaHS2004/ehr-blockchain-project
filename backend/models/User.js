const mongoose = require('mongoose');
const validator = require('validator');

const userSchema = new mongoose.Schema({
  // Basic Information
  phoneNumber: {
    type: String,
    required: [true, 'Phone number is required'],
    unique: true,
    trim: true,
    validate: {
      validator: function(v) {
        return /^[+]?[1-9][\d]{9,14}$/.test(v);
      },
      message: 'Invalid phone number format'
    }
  },
  
  aadhaarHash: {
    type: String,
    required: [true, 'Aadhaar hash is required'],
    unique: true,
    minlength: 64,
    maxlength: 64
  },
  
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    validate: [validator.isEmail, 'Invalid email format']
  },
  
  dateOfBirth: {
    type: Date,
    required: [true, 'Date of birth is required'],
    validate: {
      validator: function(v) {
        const now = new Date();
        const age = (now - v) / (365.25 * 24 * 60 * 60 * 1000);
        return age >= 0 && age <= 150;
      },
      message: 'Invalid date of birth'
    }
  },
  
  gender: {
    type: String,
    required: [true, 'Gender is required'],
    enum: ['male', 'female', 'other'],
    lowercase: true
  },
  
  address: {
    street: {
      type: String,
      required: [true, 'Street address is required'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required'],
      validate: {
        validator: function(v) {
          return /^[1-9][0-9]{5}$/.test(v);
        },
        message: 'Invalid pincode format'
      }
    },
    country: {
      type: String,
      required: true,
      default: 'India',
      trim: true
    }
  },
  
  // Blockchain Information
  walletAddress: {
    type: String,
    required: [true, 'Wallet address is required'],
    unique: true,
    validate: {
      validator: function(v) {
        return /^0x[a-fA-F0-9]{40}$/.test(v);
      },
      message: 'Invalid Ethereum wallet address'
    }
  },
  
  // User Type
  userType: {
    type: String,
    required: [true, 'User type is required'],
    enum: ['patient', 'hospital', 'admin'],
    lowercase: true
  },
  
  // Hospital-specific fields (only for hospital users)
  hospitalInfo: {
    licenseNumber: {
      type: String,
      required: function() {
        return this.userType === 'hospital';
      },
      sparse: true,
      unique: true
    },
    registrationNumber: {
      type: String,
      required: function() {
        return this.userType === 'hospital';
      }
    },
    establishedYear: {
      type: Number,
      required: function() {
        return this.userType === 'hospital';
      },
      min: 1800,
      max: new Date().getFullYear()
    },
    specializations: [{
      type: String,
      trim: true
    }],
    bedCapacity: {
      type: Number,
      min: 1
    },
    website: {
      type: String,
      validate: [validator.isURL, 'Invalid website URL']
    }
  },
  
  // Patient-specific fields
  patientInfo: {
    emergencyContact: {
      name: {
        type: String,
        required: function() {
          return this.userType === 'patient';
        }
      },
      phone: {
        type: String,
        required: function() {
          return this.userType === 'patient';
        },
        validate: {
          validator: function(v) {
            return /^[+]?[1-9][\d]{9,14}$/.test(v);
          },
          message: 'Invalid emergency contact phone number'
        }
      },
      relationship: {
        type: String,
        required: function() {
          return this.userType === 'patient';
        }
      }
    },
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      uppercase: true
    },
    allergies: [{
      type: String,
      trim: true
    }],
    chronicConditions: [{
      type: String,
      trim: true
    }]
  },
  
  // Verification Status
  isPhoneVerified: {
    type: Boolean,
    default: false
  },
  
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  
  isKYCVerified: {
    type: Boolean,
    default: false
  },
  
  // Account Status
  isActive: {
    type: Boolean,
    default: true
  },
  
  isBlocked: {
    type: Boolean,
    default: false
  },
  
  blockReason: {
    type: String,
    trim: true
  },
  
  // Timestamps
  lastLogin: {
    type: Date
  },
  
  emailVerifiedAt: {
    type: Date
  },
  
  phoneVerifiedAt: {
    type: Date
  },
  
  kycVerifiedAt: {
    type: Date
  },
  
  // Blockchain Integration
  blockchainPatientId: {
    type: Number,
    sparse: true,
    unique: true
  },
  
  // Metadata
  profilePicture: {
    type: String, // IPFS hash or URL
    validate: {
      validator: function(v) {
        if (!v) return true; // Optional field
        return validator.isURL(v) || /^Qm[1-9A-HJ-NP-Za-km-z]{44}$/.test(v);
      },
      message: 'Invalid profile picture URL or IPFS hash'
    }
  },
  
  preferences: {
    language: {
      type: String,
      default: 'en',
      enum: ['en', 'hi', 'te', 'ta', 'kn', 'ml']
    },
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      sms: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: true
      }
    },
    privacy: {
      shareDataForResearch: {
        type: Boolean,
        default: false
      },
      allowDataExport: {
        type: Boolean,
        default: true
      }
    }
  }
}, {
  timestamps: true, // Adds createdAt and updatedAt
  versionKey: false
});

// Indexes for better query performance
userSchema.index({ phoneNumber: 1 });
userSchema.index({ email: 1 });
userSchema.index({ walletAddress: 1 });
userSchema.index({ userType: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ 'hospitalInfo.licenseNumber': 1 });
userSchema.index({ blockchainPatientId: 1 });

// Virtual for age calculation
userSchema.virtual('age').get(function() {
  if (!this.dateOfBirth) return null;
  const now = new Date();
  const age = Math.floor((now - this.dateOfBirth) / (365.25 * 24 * 60 * 60 * 1000));
  return age;
});

// Virtual for full address
userSchema.virtual('fullAddress').get(function() {
  if (!this.address) return '';
  const { street, city, state, pincode, country } = this.address;
  return `${street}, ${city}, ${state} ${pincode}, ${country}`;
});

// Pre-save middleware
userSchema.pre('save', function(next) {
  // Set verification timestamps
  if (this.isModified('isPhoneVerified') && this.isPhoneVerified && !this.phoneVerifiedAt) {
    this.phoneVerifiedAt = new Date();
  }
  
  if (this.isModified('isEmailVerified') && this.isEmailVerified && !this.emailVerifiedAt) {
    this.emailVerifiedAt = new Date();
  }
  
  if (this.isModified('isKYCVerified') && this.isKYCVerified && !this.kycVerifiedAt) {
    this.kycVerifiedAt = new Date();
  }
  
  next();
});

// Instance methods
userSchema.methods.toPublicJSON = function() {
  const user = this.toObject();
  delete user.aadhaarHash;
  return user;
};

userSchema.methods.isPatient = function() {
  return this.userType === 'patient';
};

userSchema.methods.isHospital = function() {
  return this.userType === 'hospital';
};

userSchema.methods.isAdmin = function() {
  return this.userType === 'admin';
};

// Static methods
userSchema.statics.findByPhone = function(phoneNumber) {
  return this.findOne({ phoneNumber, isActive: true });
};

userSchema.statics.findByWallet = function(walletAddress) {
  return this.findOne({ walletAddress, isActive: true });
};

userSchema.statics.findActiveHospitals = function() {
  return this.find({ 
    userType: 'hospital', 
    isActive: true, 
    isKYCVerified: true 
  }).select('name hospitalInfo.licenseNumber email walletAddress');
};

userSchema.statics.findActivePatients = function() {
  return this.find({ 
    userType: 'patient', 
    isActive: true 
  }).select('name email phoneNumber blockchainPatientId');
};

module.exports = mongoose.model('User', userSchema);