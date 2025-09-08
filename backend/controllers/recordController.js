const Record = require('../models/Record');
const User = require('../models/User');
const { validationResult } = require('express-validator');
const { uploadToIPFS, getFromIPFS } = require('../utils/ipfs');
const { addRecordToBlockchain, getRecordsFromBlockchain } = require('../utils/blockchain');

// Upload medical record
exports.uploadRecord = async (req, res) => {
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
      patientWalletAddress,
      recordType,
      description,
      diagnosis,
      treatment,
      medications,
      notes,
      isEmergency = false
    } = req.body;

    // Get patient info
    const patient = await User.findOne({ 
      walletAddress: patientWalletAddress, 
      userType: 'patient',
      isActive: true 
    });

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    // Check if hospital has permission to add records for this patient
    // This would typically check blockchain permissions, but for now we'll allow hospitals to add records
    if (req.user.userType === 'hospital') {
      // In a real implementation, check blockchain permissions here
    }

    // Handle file uploads (if any)
    const files = req.files || [];
    const fileHashes = [];

    for (const file of files) {
      try {
        const ipfsHash = await uploadToIPFS(file.buffer, file.originalname);
        fileHashes.push({
          name: file.originalname,
          hash: ipfsHash,
          mimeType: file.mimetype,
          size: file.size
        });
      } catch (error) {
        console.error('IPFS upload error:', error);
        return res.status(500).json({
          success: false,
          message: 'Failed to upload file to IPFS',
          error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
      }
    }

    // Create record data object
    const recordData = {
      recordType,
      description,
      diagnosis,
      treatment,
      medications: medications || [],
      notes,
      files: fileHashes,
      timestamp: new Date(),
      isEmergency
    };

    // Upload record data to IPFS
    const recordDataString = JSON.stringify(recordData);
    const recordIPFSHash = await uploadToIPFS(Buffer.from(recordDataString), 'record.json');

    // Create record in database
    const record = new Record({
      patientId: patient._id,
      hospitalId: req.user.userId,
      patientWalletAddress,
      hospitalWalletAddress: req.user.walletAddress,
      recordType,
      description,
      diagnosis,
      treatment,
      medications: medications || [],
      notes,
      files: fileHashes,
      ipfsHash: recordIPFSHash,
      isEmergency,
      accessLevel: 'private' // Default access level
    });

    await record.save();

    // Add record to blockchain
    try {
      const blockchainTxHash = await addRecordToBlockchain(
        patient.blockchainPatientId || patient._id,
        recordIPFSHash,
        recordType,
        description
      );

      record.blockchainTxHash = blockchainTxHash;
      await record.save();

    } catch (blockchainError) {
      console.error('Blockchain error:', blockchainError);
      // Don't fail the entire operation if blockchain fails
      // In production, you might want to queue this for retry
    }

    res.status(201).json({
      success: true,
      message: 'Medical record uploaded successfully',
      data: {
        recordId: record._id,
        ipfsHash: recordIPFSHash,
        blockchainTxHash: record.blockchainTxHash,
        timestamp: record.createdAt
      }
    });

  } catch (error) {
    console.error('Upload record error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload record',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get patient records
exports.getPatientRecords = async (req, res) => {
  try {
    const { patientId } = req.params;
    const { 
      page = 1, 
      limit = 10, 
      recordType, 
      startDate, 
      endDate, 
      isEmergency 
    } = req.query;

    // Build query
    let query = {};

    // If user is patient, they can only see their own records
    if (req.user.userType === 'patient') {
      if (req.user.userId.toString() !== patientId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only view your own records.'
        });
      }
      query.patientId = patientId;
    } else if (req.user.userType === 'hospital') {
      // Hospital can see records if they have permission or if they created the record
      query = {
        $or: [
          { patientId: patientId, hospitalId: req.user.userId },
          // Add blockchain permission check here in real implementation
        ]
      };
    } else if (req.user.userType === 'admin') {
      query.patientId = patientId;
    }

    // Apply filters
    if (recordType) {
      query.recordType = recordType;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    if (isEmergency !== undefined) {
      query.isEmergency = isEmergency === 'true';
    }

    // Execute query with pagination
    const skip = (page - 1) * limit;
    
    const [records, total] = await Promise.all([
      Record.find(query)
        .populate('hospitalId', 'name email hospitalInfo.licenseNumber')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Record.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      message: 'Records retrieved successfully',
      data: {
        records,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get patient records error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve records',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get specific record details
exports.getRecordDetails = async (req, res) => {
  try {
    const { recordId } = req.params;

    const record = await Record.findById(recordId)
      .populate('patientId', 'name email phoneNumber')
      .populate('hospitalId', 'name email hospitalInfo.licenseNumber');

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Record not found'
      });
    }

    // Check access permissions
    const hasAccess = 
      req.user.userType === 'admin' ||
      (req.user.userType === 'patient' && record.patientId._id.toString() === req.user.userId.toString()) ||
      (req.user.userType === 'hospital' && record.hospitalId._id.toString() === req.user.userId.toString());

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to view this record.'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Record details retrieved successfully',
      data: { record }
    });

  } catch (error) {
    console.error('Get record details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve record details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Download file from IPFS
exports.downloadFile = async (req, res) => {
  try {
    const { recordId, fileHash } = req.params;

    // Get record to check permissions
    const record = await Record.findById(recordId);
    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Record not found'
      });
    }

    // Check if file exists in record
    const file = record.files.find(f => f.hash === fileHash);
    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found in record'
      });
    }

    // Check access permissions
    const hasAccess = 
      req.user.userType === 'admin' ||
      (req.user.userType === 'patient' && record.patientId.toString() === req.user.userId.toString()) ||
      (req.user.userType === 'hospital' && record.hospitalId.toString() === req.user.userId.toString());

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Get file from IPFS
    const fileBuffer = await getFromIPFS(fileHash);

    // Set appropriate headers
    res.set({
      'Content-Type': file.mimeType || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${file.name}"`,
      'Content-Length': fileBuffer.length
    });

    res.send(fileBuffer);

  } catch (error) {
    console.error('Download file error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to download file',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get record statistics
exports.getRecordStats = async (req, res) => {
  try {
    let matchCondition = {};

    // Apply user-based filtering
    if (req.user.userType === 'patient') {
      matchCondition.patientId = req.user.userId;
    } else if (req.user.userType === 'hospital') {
      matchCondition.hospitalId = req.user.userId;
    }
    // Admin can see all stats

    const stats = await Record.aggregate([
      { $match: matchCondition },
      {
        $group: {
          _id: null,
          totalRecords: { $sum: 1 },
          emergencyRecords: {
            $sum: { $cond: [{ $eq: ['$isEmergency', true] }, 1, 0] }
          },
          recordsByType: {
            $push: '$recordType'
          }
        }
      },
      {
        $project: {
          _id: 0,
          totalRecords: 1,
          emergencyRecords: 1,
          recordsByType: {
            $reduce: {
              input: '$recordsByType',
              initialValue: {},
              in: {
                $mergeObjects: [
                  '$$value',
                  {
                    $arrayToObject: [
                      [{
                        k: '$$this',
                        v: { $add: [{ $ifNull: [{ $getField: { field: '$$this', input: '$$value' } }, 0] }, 1] }
                      }]
                    ]
                  }
                ]
              }
            }
          }
        }
      }
    ]);

    const result = stats[0] || {
      totalRecords: 0,
      emergencyRecords: 0,
      recordsByType: {}
    };

    res.status(200).json({
      success: true,
      message: 'Record statistics retrieved successfully',
      data: result
    });

  } catch (error) {
    console.error('Get record stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Grant access to hospital
exports.grantAccess = async (req, res) => {
  try {
    const { hospitalWalletAddress, permissions, duration } = req.body;

    // Only patients can grant access
    if (req.user.userType !== 'patient') {
      return res.status(403).json({
        success: false,
        message: 'Only patients can grant access to their records'
      });
    }

    // Verify hospital exists
    const hospital = await User.findOne({
      walletAddress: hospitalWalletAddress,
      userType: 'hospital',
      isActive: true,
      isKYCVerified: true
    });

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found or not verified'
      });
    }

    // This would interact with the smart contract to grant access
    // For now, we'll just return success
    // In real implementation, call blockchain function

    res.status(200).json({
      success: true,
      message: 'Access granted successfully',
      data: {
        hospitalAddress: hospitalWalletAddress,
        permissions,
        duration,
        grantedAt: new Date()
      }
    });

  } catch (error) {
    console.error('Grant access error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to grant access',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Revoke access from hospital
exports.revokeAccess = async (req, res) => {
  try {
    const { hospitalWalletAddress } = req.body;

    // Only patients can revoke access
    if (req.user.userType !== 'patient') {
      return res.status(403).json({
        success: false,
        message: 'Only patients can revoke access to their records'
      });
    }

    // This would interact with the smart contract to revoke access
    // For now, we'll just return success

    res.status(200).json({
      success: true,
      message: 'Access revoked successfully',
      data: {
        hospitalAddress: hospitalWalletAddress,
        revokedAt: new Date()
      }
    });

  } catch (error) {
    console.error('Revoke access error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to revoke access',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};