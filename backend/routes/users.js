const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/auth');

// Route to get all users
router.get('/', authMiddleware, userController.getAllUsers);

// Route to get a user by ID
router.get('/:id', authMiddleware, userController.getUserById);

// Route to create a new user
router.post('/', userController.createUser);

// Route to update a user by ID
router.put('/:id', authMiddleware, userController.updateUser);

// Route to delete a user by ID
router.delete('/:id', authMiddleware, userController.deleteUser);

module.exports = router;