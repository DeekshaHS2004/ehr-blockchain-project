const { ethers } = require('ethers');
const contractABI = require('../contracts/EHRRegistry.json').abi;

class BlockchainService {
  constructor() {
    this.provider = new ethers.providers.JsonRpcProvider(process.env.BLOCKCHAIN_RPC_URL);
    this.wallet = new ethers.Wallet(process.env.PRIVATE_KEY, this.provider);
    this.contract = new ethers.Contract(process.env.CONTRACT_ADDRESS, contractABI, this.wallet);
  }

  async addRecordToBlockchain(patientId, ipfsHash, recordType, description) {
    try {
      const tx = await this.contract.addMedicalRecord(patientId, ipfsHash, recordType, description);
      await tx.wait();
      return tx.hash;
    } catch (error) {
      console.error('Blockchain error:', error);
      throw error;
    }
  }

  async getRecordsFromBlockchain(patientId) {
    try {
      const records = await this.contract.getPatientRecords(patientId);
      return records;
    } catch (error) {
      console.error('Blockchain error:', error);
      throw error;
    }
  }
}

module.exports = new BlockchainService();