const { create } = require('ipfs-http-client');
const axios = require('axios');

class IPFSService {
  constructor() {
    // Initialize IPFS client (use Pinata API for production)
    this.ipfs = create({
      host: 'ipfs.infura.io',
      port: 5001,
      protocol: 'https',
      headers: {
        authorization: `Basic ${Buffer.from(`${process.env.IPFS_PROJECT_ID}:${process.env.IPFS_PROJECT_SECRET}`).toString('base64')}`
      }
    });
  }

  async uploadToIPFS(buffer, filename) {
    try {
      const result = await this.ipfs.add({
        path: filename,
        content: buffer
      });
      return result.cid.toString();
    } catch (error) {
      console.error('IPFS upload error:', error);
      throw error;
    }
  }

  async getFromIPFS(hash) {
    try {
      const chunks = [];
      for await (const chunk of this.ipfs.cat(hash)) {
        chunks.push(chunk);
      }
      return Buffer.concat(chunks);
    } catch (error) {
      console.error('IPFS download error:', error);
      throw error;
    }
  }
}

module.exports = new IPFSService();