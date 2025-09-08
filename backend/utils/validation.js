const crypto = require('crypto');
const validator = require('validator');

// Hash Aadhaar number for privacy
function hashAadhaar(aadhaarNumber) {
  return crypto.createHash('sha256').update(aadhaarNumber + process.env.AADHAAR_SALT).digest('hex');
}

// Validate Aadhaar number format
function validateAadhaar(aadhaar) {
  return /^[0-9]{12}$/.test(aadhaar);
}

// Validate phone number format
function validatePhoneNumber(phone) {
  return /^[+]?[1-9][\d]{9,14}$/.test(phone);
}

// Validate Ethereum address
function validateEthereumAddress(address) {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

// Sanitize medical data
function sanitizeMedicalData(data) {
  const sanitized = {};
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string') {
      sanitized[key] = validator.escape(value.trim());
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

module.exports = {
  hashAadhaar,
  validateAadhaar,
  validatePhoneNumber,
  validateEthereumAddress,
  sanitizeMedicalData
};