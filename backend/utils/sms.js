const axios = require('axios');

// SMS service implementation (using Twilio as example)
class SMSService {
  constructor() {
    this.accountSid = process.env.TWILIO_ACCOUNT_SID;
    this.authToken = process.env.TWILIO_AUTH_TOKEN;
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER;
  }

  async sendOTP(phoneNumber, otp) {
    try {
      const message = `Your EHR verification code is: ${otp}. This code will expire in 5 minutes.`;
      
      // For development, just log the OTP
      if (process.env.NODE_ENV === 'development') {
        console.log(`SMS OTP for ${phoneNumber}: ${otp}`);
        return { success: true, messageId: 'dev_' + Date.now() };
      }

      // Production SMS sending logic
      const response = await axios.post(
        `https://api.twilio.com/2010-04-01/Accounts/${this.accountSid}/Messages.json`,
        new URLSearchParams({
          From: this.fromNumber,
          To: phoneNumber,
          Body: message
        }),
        {
          auth: {
            username: this.accountSid,
            password: this.authToken
          },
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        }
      );

      return { success: true, messageId: response.data.sid };
    } catch (error) {
      console.error('SMS sending error:', error);
      throw new Error('Failed to send SMS');
    }
  }
}

module.exports = new SMSService();