const mongoose = require('mongoose');

const recordSchema = new mongoose.Schema({
  // Patient and Hospital References
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Patient ID is required'],
    index: true
  },

  hospitalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Hospital ID is required'],
    index: true
  },

  // Blockchain addresses for verification
  patientWalletAddress: {
    type: String,
    required: [true, 'Patient wallet address is required'],
    validate: {
      validator: function(v) {
        return /^0x[a-fA-F0-9]{40}$/.test(v);
      },
      message: 'Invalid patient wallet address'
    }
  },

  hospitalWalletAddress: {
    type: String,
    required: [true, 'Hospital wallet address is required'],
    validate: {
      validator: function(v) {
        return /^0x[a-fA-F0-9]{40}$/.test(v);
      },
      message: 'Invalid hospital wallet address'
    }
  },

  // Record Classification
  recordType: {
    type: String,
    required: [true, 'Record type is required'],
    enum: [
      'consultation',
      'diagnosis',
      'prescription',
      'lab_report',
      'imaging',
      'surgery',
      'vaccination',
      'emergency',
      'discharge_summary',
      'follow_up',
      'other'
    ],
    index: true
  },

  // Medical Information
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },

  diagnosis: {
    primary: {
      type: String,
      trim: true,
      maxlength: [500, 'Primary diagnosis cannot exceed 500 characters']
    },
    secondary: [{
      type: String,
      trim: true,
      maxlength: [200, 'Secondary diagnosis cannot exceed 200 characters']
    }],
    icd10Code: {
      type: String,
      trim: true,
      validate: {
        validator: function(v) {
          if (!v) return true; // Optional field
          return /^[A-Z]\d{2}(\.\d{1,2})?$/.test(v);
        },
        message: 'Invalid ICD-10 code format'
      }
    }
  },

  treatment: {
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Treatment description cannot exceed 1000 characters']
    },
    startDate: {
      type: Date
    },
    endDate: {
      type: Date,
      validate: {
        validator: function(v) {
          if (!v || !this.treatment.startDate) return true;
          return v >= this.treatment.startDate;
        },
        message: 'Treatment end date must be after start date'
      }
    },
    status: {
      type: String,
      enum: ['planned', 'ongoing', 'completed', 'discontinued'],
      default: 'planned'
    }
  },

  medications: [{
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: [100, 'Medication name cannot exceed 100 characters']
    },
    dosage: {
      type: String,
      required: true,
      trim: true,
      maxlength: [50, 'Dosage cannot exceed 50 characters']
    },
    frequency: {
      type: String,
      required: true,
      trim: true,
      maxlength: [50, 'Frequency cannot exceed 50 characters']
    },
    duration: {
      type: String,
      trim: true,
      maxlength: [50, 'Duration cannot exceed 50 characters']
    },
    instructions: {
      type: String,
      trim: true,
      maxlength: [200, 'Instructions cannot exceed 200 characters']
    }
  }],

  // Clinical Data
  vitalSigns: {
    bloodPressure: {
      systolic: { type: Number, min: 0, max: 300 },
      diastolic: { type: Number, min: 0, max: 200 }
    },
    heartRate: {
      type: Number,
      min: 0,
      max: 300
    },
    temperature: {
      value: { type: Number, min: 25, max: 50 },
      unit: { type: String, enum: ['celsius', 'fahrenheit'], default: 'celsius' }
    },
    respiratoryRate: {
      type: Number,
      min: 0,
      max: 100
    },
    oxygenSaturation: {
      type: Number,
      min: 0,
      max: 100
    },
    weight: {
      value: { type: Number, min: 0, max: 1000 },
      unit: { type: String, enum: ['kg', 'lbs'], default: 'kg' }
    },
    height: {
      value: { type: Number, min: 0, max: 300 },
      unit: { type: String, enum: ['cm', 'inches'], default: 'cm' }
    }
  },

  // Laboratory Results
  labResults: [{
    testName: {
      type: String,
      required: true,
      trim: true
    },
    value: {
      type: String,
      required: true,
      trim: true
    },
    unit: {
      type: String,
      trim: true
    },
    referenceRange: {
      type: String,
      trim: true
    },
    status: {
      type: String,
      enum: ['normal', 'abnormal', 'critical'],
      default: 'normal'
    }
  }],

  // Additional Notes
  notes: {
    type: String,
    trim: true,
    maxlength: [2000, 'Notes cannot exceed 2000 characters']
  },

  // File Attachments (IPFS hashes)
  files: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    hash: {
      type: String,
      required: true,
      validate: {
        validator: function(v) {
          return /^Qm[1-9A-HJ-NP-Za-km-z]{44}$/.test(v);
        },
        message: 'Invalid IPFS hash format'
      }
    },
    mimeType: {
      type: String,
      required: true
    },
    size: {
      type: Number,
      required: true,
      min: 0
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // IPFS Storage
  ipfsHash: {
    type: String,
    required: [true, 'IPFS hash is required'],
    unique: true,
    validate: {
      validator: function(v) {
        return /^Qm[1-9A-HJ-NP-Za-km-z]{44}$/.test(v);
      },
      message: 'Invalid IPFS hash format'
    }
  },

  // Blockchain Integration
  blockchainTxHash: {
    type: String,
    sparse: true,
    unique: true,
    validate: {
      validator: function(v) {
        if (!v) return true; // Optional field
        return /^0x[a-fA-F0-9]{64}$/.test(v);
      },
      message: 'Invalid blockchain transaction hash'
    }
  },

  blockchainRecordId: {
    type: Number,
    sparse: true,
    unique: true
  },

  // Access Control
  accessLevel: {
    type: String,
    enum: ['private', 'shared', 'public', 'emergency'],
    default: 'private'
  },

  sharedWith: [{
    hospitalAddress: {
      type: String,
      required: true,
      validate: {
        validator: function(v) {
          return /^0x[a-fA-F0-9]{40}$/.test(v);
        },
        message: 'Invalid hospital wallet address'
      }
    },
    permissions: {
      read: { type: Boolean, default: true },
      write: { type: Boolean, default: false }
    },
    grantedAt: {
      type: Date,
      default: Date.now
    },
    expiresAt: {
      type: Date,
      validate: {
        validator: function(v) {
          if (!v) return true;
          return v > this.grantedAt;
        },
        message: 'Expiration date must be after granted date'
      }
    }
  }],

  // Record Status
  status: {
    type: String,
    enum: ['draft', 'active', 'archived', 'deleted'],
    default: 'active'
  },

  isEmergency: {
    type: Boolean,
    default: false,
    index: true
  },

  isVerified: {
    type: Boolean,
    default: false
  },

  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  verifiedAt: {
    type: Date
  },

  // Audit Trail
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  modificationHistory: [{
    modifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    modifiedAt: {
      type: Date,
      default: Date.now
    },
    changes: {
      type: mongoose.Schema.Types.Mixed
    },
    reason: {
      type: String,
      trim: true
    }
  }],

  // Quality and Compliance
  qualityScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },

  complianceFlags: [{
    type: {
      type: String,
      enum: ['incomplete', 'missing_signature', 'outdated', 'inconsistent']
    },
    description: String,
    flaggedAt: {
      type: Date,
      default: Date.now
    },
    resolvedAt: Date
  }],

  // Privacy and Consent
  consentGiven: {
    type: Boolean,
    default: true
  },

  consentType: {
    type: String,
    enum: ['explicit', 'implied', 'emergency'],
    default: 'explicit'
  },

  dataRetentionUntil: {
    type: Date,
    validate: {
      validator: function(v) {
        if (!v) return true;
        return v > new Date();
      },
      message: 'Data retention date must be in the future'
    }
  }
}, {
  timestamps: true,
  versionKey: false
});

// Indexes for better query performance
recordSchema.index({ patientId: 1, createdAt: -1 });
recordSchema.index({ hospitalId: 1, createdAt: -1 });
recordSchema.index({ recordType: 1, createdAt: -1 });
recordSchema.index({ isEmergency: 1, createdAt: -1 });
recordSchema.index({ status: 1 });
recordSchema.index({ 'diagnosis.icd10Code': 1 });
recordSchema.index({ patientWalletAddress: 1 });
recordSchema.index({ hospitalWalletAddress: 1 });
recordSchema.index({ ipfsHash: 1 });
recordSchema.index({ blockchainTxHash: 1 });

// Compound indexes
recordSchema.index({ patientId: 1, recordType: 1, createdAt: -1 });
recordSchema.index({ hospitalId: 1, recordType: 1, createdAt: -1 });
recordSchema.index({ patientId: 1, isEmergency: 1, createdAt: -1 });

// Virtual properties
recordSchema.virtual('patient', {
  ref: 'User',
  localField: 'patientId',
  foreignField: '_id',
  justOne: true
});

recordSchema.virtual('hospital', {
  ref: 'User',
  localField: 'hospitalId',
  foreignField: '_id',
  justOne: true
});

recordSchema.virtual('fileCount').get(function() {
  return this.files ? this.files.length : 0;
});

recordSchema.virtual('totalFileSize').get(function() {
  if (!this.files || this.files.length === 0) return 0;
  return this.files.reduce((total, file) => total + file.size, 0);
});

recordSchema.virtual('isExpired').get(function() {
  if (!this.dataRetentionUntil) return false;
  return new Date() > this.dataRetentionUntil;
});

recordSchema.virtual('hasValidConsent').get(function() {
  return this.consentGiven && !this.isExpired;
});

// Pre-save middleware
recordSchema.pre('save', function(next) {
  // Set last modified by
  if (this.isModified() && !this.isNew) {
    this.lastModifiedBy = this._modifiedBy; // This should be set by the controller
  }

  // Calculate quality score based on completeness
  this.calculateQualityScore();

  // Validate emergency records
  if (this.isEmergency && this.accessLevel === 'private') {
    this.accessLevel = 'emergency';
  }

  next();
});

// Pre-update middleware
recordSchema.pre('findOneAndUpdate', function(next) {
  this.set({ updatedAt: new Date() });
  next();
});

// Instance methods
recordSchema.methods.addModificationHistory = function(modifiedBy, changes, reason) {
  this.modificationHistory.push({
    modifiedBy,
    changes,
    reason,
    modifiedAt: new Date()
  });
};

recordSchema.methods.calculateQualityScore = function() {
  let score = 0;
  const maxScore = 100;

  // Basic information completeness (30 points)
  if (this.description && this.description.length > 10) score += 10;
  if (this.diagnosis && this.diagnosis.primary) score += 10;
  if (this.recordType) score += 10;

  // Clinical data completeness (25 points)
  if (this.vitalSigns && Object.keys(this.vitalSigns).length > 0) score += 10;
  if (this.medications && this.medications.length > 0) score += 10;
  if (this.treatment && this.treatment.description) score += 5;

  // Documentation quality (25 points)
  if (this.diagnosis && this.diagnosis.icd10Code) score += 10;
  if (this.files && this.files.length > 0) score += 10;
  if (this.notes && this.notes.length > 20) score += 5;

  // Verification and compliance (20 points)
  if (this.isVerified) score += 10;
  if (this.blockchainTxHash) score += 5;
  if (this.complianceFlags.length === 0) score += 5;

  this.qualityScore = Math.min(score, maxScore);
  return this.qualityScore;
};

recordSchema.methods.isAccessibleBy = function(userWalletAddress, userType) {
  // Patient can always access their own records
  if (userType === 'patient' && this.patientWalletAddress === userWalletAddress) {
    return true;
  }

  // Hospital that created the record can access it
  if (userType === 'hospital' && this.hospitalWalletAddress === userWalletAddress) {
    return true;
  }

  // Check if access is shared with the hospital
  if (userType === 'hospital') {
    const sharedAccess = this.sharedWith.find(access => 
      access.hospitalAddress === userWalletAddress &&
      (!access.expiresAt || access.expiresAt > new Date())
    );
    return sharedAccess && sharedAccess.permissions.read;
  }

  // Emergency access
  if (this.isEmergency && this.accessLevel === 'emergency') {
    return userType === 'hospital';
  }

  // Admin access
  if (userType === 'admin') {
    return true;
  }

  return false;
};

recordSchema.methods.canBeModifiedBy = function(userWalletAddress, userType) {
  // Only hospital that created the record can modify it
  if (userType === 'hospital' && this.hospitalWalletAddress === userWalletAddress) {
    return true;
  }

  // Check if hospital has write permission
  if (userType === 'hospital') {
    const sharedAccess = this.sharedWith.find(access => 
      access.hospitalAddress === userWalletAddress &&
      (!access.expiresAt || access.expiresAt > new Date())
    );
    return sharedAccess && sharedAccess.permissions.write;
  }

  // Admin can modify
  if (userType === 'admin') {
    return true;
  }

  return false;
};

recordSchema.methods.shareWith = function(hospitalAddress, permissions, expiresAt) {
  // Remove existing access for this hospital
  this.sharedWith = this.sharedWith.filter(access => 
    access.hospitalAddress !== hospitalAddress
  );

  // Add new access
  this.sharedWith.push({
    hospitalAddress,
    permissions,
    grantedAt: new Date(),
    expiresAt
  });

  return this.save();
};

recordSchema.methods.revokeAccessFrom = function(hospitalAddress) {
  this.sharedWith = this.sharedWith.filter(access => 
    access.hospitalAddress !== hospitalAddress
  );

  return this.save();
};

recordSchema.methods.toPublicJSON = function() {
  const record = this.toObject();
  
  // Remove sensitive information based on access level
  if (this.accessLevel === 'private') {
    delete record.diagnosis;
    delete record.medications;
    delete record.labResults;
    delete record.notes;
  }

  return record;
};

// Static methods
recordSchema.statics.findByPatient = function(patientId, options = {}) {
  const query = { patientId, status: { $ne: 'deleted' } };
  
  if (options.recordType) {
    query.recordType = options.recordType;
  }
  
  if (options.isEmergency !== undefined) {
    query.isEmergency = options.isEmergency;
  }

  return this.find(query).populate('hospitalId', 'name email');
};

recordSchema.statics.findByHospital = function(hospitalId, options = {}) {
  const query = { hospitalId, status: { $ne: 'deleted' } };
  
  if (options.recordType) {
    query.recordType = options.recordType;
  }

  return this.find(query).populate('patientId', 'name email phoneNumber');
};

recordSchema.statics.findEmergencyRecords = function() {
  return this.find({ 
    isEmergency: true, 
    status: 'active',
    accessLevel: 'emergency'
  }).populate('patientId hospitalId');
};

recordSchema.statics.getRecordStats = function(filters = {}) {
  const matchStage = { status: { $ne: 'deleted' }, ...filters };
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalRecords: { $sum: 1 },
        emergencyRecords: {
          $sum: { $cond: [{ $eq: ['$isEmergency', true] }, 1, 0] }
        },
        verifiedRecords: {
          $sum: { $cond: [{ $eq: ['$isVerified', true] }, 1, 0] }
        },
        averageQualityScore: { $avg: '$qualityScore' },
        recordsByType: {
          $push: '$recordType'
        }
      }
    }
  ]);
};

module.exports = mongoose.model('Record', recordSchema);