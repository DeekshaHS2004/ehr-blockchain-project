// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract AccessControl {
    mapping(address => bool) private admins;
    mapping(address => bool) private authorizedUsers;

    event AdminAdded(address indexed admin);
    event AdminRemoved(address indexed admin);
    event UserAuthorized(address indexed user);
    event UserRevoked(address indexed user);

    modifier onlyAdmin() {
        require(admins[msg.sender], "AccessControl: Caller is not an admin");
        _;
    }

    modifier onlyAuthorized() {
        require(authorizedUsers[msg.sender], "AccessControl: Caller is not authorized");
        _;
    }

    constructor() {
        admins[msg.sender] = true; // The contract deployer is the first admin
    }

    function addAdmin(address _admin) external onlyAdmin {
        admins[_admin] = true;
        emit AdminAdded(_admin);
    }

    function removeAdmin(address _admin) external onlyAdmin {
        admins[_admin] = false;
        emit AdminRemoved(_admin);
    }

    function authorizeUser(address _user) external onlyAdmin {
        authorizedUsers[_user] = true;
        emit UserAuthorized(_user);
    }

    function revokeUser(address _user) external onlyAdmin {
        authorizedUsers[_user] = false;
        emit UserRevoked(_user);
    }

    function isAdmin(address _account) external view returns (bool) {
        return admins[_account];
    }

    function isAuthorized(address _account) external view returns (bool) {
        return authorizedUsers[_account];
    }
}