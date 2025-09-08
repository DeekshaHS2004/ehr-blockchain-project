# EHR Blockchain Project

This project is a decentralized application (dApp) for managing electronic health records (EHRs) using blockchain technology. It allows patients and healthcare providers to securely store, access, and manage health records while ensuring data integrity and privacy.

## Project Structure

The project is organized into three main directories:

- **smart-contracts**: Contains the Solidity smart contracts for managing EHRs and access control.
  - `EHRRegistry.sol`: Smart contract for registering and storing EHRs.
  - `AccessControl.sol`: Implements access control mechanisms for the smart contracts.
  - `deploy.js`: Deployment script for the smart contracts using Hardhat.
  - `EHRRegistry.test.js`: Test cases for the EHRRegistry smart contract.
  - `hardhat.config.js`: Configuration file for Hardhat.
  - `package.json`: Project metadata and dependencies for the smart contracts.

- **backend**: Contains the backend server for handling API requests and interacting with the blockchain.
  - `controllers/`: Contains controllers for authentication, user management, and record management.
  - `middleware/`: Contains middleware for authentication and file uploads.
  - `models/`: Defines the database models for users and records.
  - `routes/`: Defines the API routes for authentication, users, and records.
  - `utils/`: Contains utility functions for blockchain interaction, IPFS, and validation.
  - `config/`: Configuration settings for the database connection.
  - `server.js`: Entry point for the backend application.
  - `package.json`: Project metadata and dependencies for the backend.

- **frontend**: Contains the frontend application for user interaction.
  - `public/`: Static assets for the frontend application.
  - `src/`: Contains components, pages, services, and utilities for the frontend.
  - `package.json`: Project metadata and dependencies for the frontend.

## Getting Started

To get started with the project, follow these steps:

1. **Clone the repository**:
   ```
   git clone <repository-url>
   cd ehr-blockchain-project
   ```

2. **Install dependencies**:
   - For smart contracts:
     ```
     cd smart-contracts
     npm install
     ```
   - For backend:
     ```
     cd ../backend
     npm install
     ```
   - For frontend:
     ```
     cd ../frontend
     npm install
     ```

3. **Set up the database**:
   Configure the database connection in `backend/config/database.js`.

4. **Deploy smart contracts**:
   Navigate to the `smart-contracts` directory and run:
   ```
   npx hardhat run scripts/deploy.js --network <network-name>
   ```

5. **Start the backend server**:
   Navigate to the `backend` directory and run:
   ```
   npm start
   ```

6. **Start the frontend application**:
   Navigate to the `frontend` directory and run:
   ```
   npm start
   ```

## Usage

- Users can register and log in to the application.
- Patients can view and manage their health records.
- Healthcare providers can access and update patient records as authorized.

## License

This project is licensed under the MIT License. See the LICENSE file for more details.