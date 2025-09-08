// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

contract EHRRegistry is Ownable, ReentrancyGuard {
    using Counters for Counters.Counter;
    
    Counters.Counter private _patientIdCounter;
    Counters.Counter private _recordIdCounter;
    
    enum UserRole { Patient, Hospital, Admin }
    
    struct Patient {
        uint256 patientId;
        address walletAddress;
        string phoneNumber;
        string aadhaarHash; // Hashed Aadhaar for privacy
        string name;
        bool isActive;
        uint256 createdAt;
    }
    
    struct Hospital {
        address walletAddress;
        string name;
        string licenseNumber;
        bool isVerified;
        uint256 createdAt;
    }
    
    struct MedicalRecord {
        uint256 recordId;
        uint256 patientId;
        address hospitalAddress;
        string ipfsHash;
        string recordType;
        string description;
        uint256 timestamp;
        bool isActive;
    }
    
    struct AccessPermission {
        address hospitalAddress;
        bool canRead;
        bool canWrite;
        uint256 grantedAt;
        uint256 expiresAt;
    }
    
    // Mappings
    mapping(address => Patient) public patients;
    mapping(address => Hospital) public hospitals;
    mapping(uint256 => MedicalRecord) public medicalRecords;
    mapping(string => address) public phoneToAddress;
    mapping(string => address) public aadhaarToAddress;
    mapping(uint256 => mapping(address => AccessPermission)) public accessPermissions;
    mapping(address => UserRole) public userRoles;
    
    // Arrays to store active records
    mapping(uint256 => uint256[]) public patientRecords;
    
    // Events
    event PatientRegistered(uint256 indexed patientId, address indexed walletAddress, string phoneNumber);
    event HospitalRegistered(address indexed hospitalAddress, string name);
    event RecordAdded(uint256 indexed recordId, uint256 indexed patientId, address indexed hospitalAddress);
    event AccessGranted(uint256 indexed patientId, address indexed hospitalAddress);
    event AccessRevoked(uint256 indexed patientId, address indexed hospitalAddress);
    
    // Modifiers
    modifier onlyPatient() {
        require(userRoles[msg.sender] == UserRole.Patient && patients[msg.sender].isActive, "Not an active patient");
        _;
    }
    
    modifier onlyHospital() {
        require(userRoles[msg.sender] == UserRole.Hospital && hospitals[msg.sender].isVerified, "Not a verified hospital");
        _;
    }
    
    modifier onlyPatientOrHospital() {
        require(
            (userRoles[msg.sender] == UserRole.Patient && patients[msg.sender].isActive) ||
            (userRoles[msg.sender] == UserRole.Hospital && hospitals[msg.sender].isVerified),
            "Not authorized"
        );
        _;
    }
    
    constructor() {
        userRoles[msg.sender] = UserRole.Admin;
    }
    
    // Patient Registration
    function registerPatient(
        string memory _phoneNumber,
        string memory _aadhaarHash,
        string memory _name
    ) external {
        require(bytes(_phoneNumber).length > 0, "Phone number required");
        require(bytes(_aadhaarHash).length > 0, "Aadhaar hash required");
        require(bytes(_name).length > 0, "Name required");
        require(patients[msg.sender].walletAddress == address(0), "Patient already registered");
        require(phoneToAddress[_phoneNumber] == address(0), "Phone number already registered");
        require(aadhaarToAddress[_aadhaarHash] == address(0), "Aadhaar already registered");
        
        _patientIdCounter.increment();
        uint256 newPatientId = _patientIdCounter.current();
        
        patients[msg.sender] = Patient({
            patientId: newPatientId,
            walletAddress: msg.sender,
            phoneNumber: _phoneNumber,
            aadhaarHash: _aadhaarHash,
            name: _name,
            isActive: true,
            createdAt: block.timestamp
        });
        
        phoneToAddress[_phoneNumber] = msg.sender;
        aadhaarToAddress[_aadhaarHash] = msg.sender;
        userRoles[msg.sender] = UserRole.Patient;
        
        emit PatientRegistered(newPatientId, msg.sender, _phoneNumber);
    }
    
    // Hospital Registration
    function registerHospital(
        string memory _name,
        string memory _licenseNumber
    ) external {
        require(bytes(_name).length > 0, "Hospital name required");
        require(bytes(_licenseNumber).length > 0, "License number required");
        require(hospitals[msg.sender].walletAddress == address(0), "Hospital already registered");
        
        hospitals[msg.sender] = Hospital({
            walletAddress: msg.sender,
            name: _name,
            licenseNumber: _licenseNumber,
            isVerified: false, // Admin needs to verify
            createdAt: block.timestamp
        });
        
        userRoles[msg.sender] = UserRole.Hospital;
        
        emit HospitalRegistered(msg.sender, _name);
    }
    
    // Admin function to verify hospital
    function verifyHospital(address _hospitalAddress) external onlyOwner {
        require(hospitals[_hospitalAddress].walletAddress != address(0), "Hospital not found");
        hospitals[_hospitalAddress].isVerified = true;
    }
    
    // Add medical record
    function addMedicalRecord(
        uint256 _patientId,
        string memory _ipfsHash,
        string memory _recordType,
        string memory _description
    ) external onlyHospital nonReentrant {
        require(_patientId > 0 && _patientId <= _patientIdCounter.current(), "Invalid patient ID");
        require(bytes(_ipfsHash).length > 0, "IPFS hash required");
        require(bytes(_recordType).length > 0, "Record type required");
        
        // Find patient address by ID
        address patientAddress;
        for (uint256 i = 1; i <= _patientIdCounter.current(); i++) {
            // This is inefficient but works for demo. In production, use a separate mapping
            // We'll need to maintain a patientId to address mapping
        }
        
        // Check if hospital has permission to add records for this patient
        require(
            accessPermissions[_patientId][msg.sender].canWrite ||
            msg.sender == owner(), // Admin can always add
            "No write permission for this patient"
        );
        
        _recordIdCounter.increment();
        uint256 newRecordId = _recordIdCounter.current();
        
        medicalRecords[newRecordId] = MedicalRecord({
            recordId: newRecordId,
            patientId: _patientId,
            hospitalAddress: msg.sender,
            ipfsHash: _ipfsHash,
            recordType: _recordType,
            description: _description,
            timestamp: block.timestamp,
            isActive: true
        });
        
        patientRecords[_patientId].push(newRecordId);
        
        emit RecordAdded(newRecordId, _patientId, msg.sender);
    }
    
    // Grant access to hospital
    function grantAccess(
        address _hospitalAddress,
        bool _canRead,
        bool _canWrite,
        uint256 _duration // Duration in seconds
    ) external onlyPatient {
        require(hospitals[_hospitalAddress].isVerified, "Hospital not verified");
        require(_canRead || _canWrite, "Must grant at least read or write access");
        
        uint256 patientId = patients[msg.sender].patientId;
        
        accessPermissions[patientId][_hospitalAddress] = AccessPermission({
            hospitalAddress: _hospitalAddress,
            canRead: _canRead,
            canWrite: _canWrite,
            grantedAt: block.timestamp,
            expiresAt: block.timestamp + _duration
        });
        
        emit AccessGranted(patientId, _hospitalAddress);
    }
    
    // Revoke access from hospital
    function revokeAccess(address _hospitalAddress) external onlyPatient {
        uint256 patientId = patients[msg.sender].patientId;
        
        delete accessPermissions[patientId][_hospitalAddress];
        
        emit AccessRevoked(patientId, _hospitalAddress);
    }
    
    // Get patient records
    function getPatientRecords(uint256 _patientId) external view returns (uint256[] memory) {
        // Check if caller has permission
        if (userRoles[msg.sender] == UserRole.Patient) {
            require(patients[msg.sender].patientId == _patientId, "Can only access own records");
        } else if (userRoles[msg.sender] == UserRole.Hospital) {
            require(
                accessPermissions[_patientId][msg.sender].canRead &&
                accessPermissions[_patientId][msg.sender].expiresAt > block.timestamp,
                "No read permission or access expired"
            );
        } else {
            require(msg.sender == owner(), "Not authorized");
        }
        
        return patientRecords[_patientId];
    }
    
    // Get record details
    function getRecordDetails(uint256 _recordId) external view returns (MedicalRecord memory) {
        MedicalRecord memory record = medicalRecords[_recordId];
        require(record.isActive, "Record not found or inactive");
        
        // Check permissions
        if (userRoles[msg.sender] == UserRole.Patient) {
            // Find patient by checking all registered patients
            bool isOwner = false;
            for (uint256 i = 1; i <= _patientIdCounter.current(); i++) {
                if (patients[msg.sender].patientId == record.patientId) {
                    isOwner = true;
                    break;
                }
            }
            require(isOwner, "Can only access own records");
        } else if (userRoles[msg.sender] == UserRole.Hospital) {
            require(
                (accessPermissions[record.patientId][msg.sender].canRead &&
                accessPermissions[record.patientId][msg.sender].expiresAt > block.timestamp) ||
                record.hospitalAddress == msg.sender,
                "No read permission"
            );
        } else {
            require(msg.sender == owner(), "Not authorized");
        }
        
        return record;
    }
    
    // Check if address is registered as patient
    function isRegisteredPatient(address _address) external view returns (bool) {
        return patients[_address].isActive;
    }
    
    // Check if address is verified hospital
    function isVerifiedHospital(address _address) external view returns (bool) {
        return hospitals[_address].isVerified;
    }
    
    // Get total patients count
    function getTotalPatients() external view returns (uint256) {
        return _patientIdCounter.current();
    }
    
    // Get total records count
    function getTotalRecords() external view returns (uint256) {
        return _recordIdCounter.current();
    }
    
    // Emergency access function (only owner)
    function emergencyAccess(uint256 _patientId, address _hospitalAddress) external onlyOwner {
        accessPermissions[_patientId][_hospitalAddress] = AccessPermission({
            hospitalAddress: _hospitalAddress,
            canRead: true,
            canWrite: true,
            grantedAt: block.timestamp,
            expiresAt: block.timestamp + 24 hours
        });
        
        emit AccessGranted(_patientId, _hospitalAddress);
    }
}