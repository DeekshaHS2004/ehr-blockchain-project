const express = require('express');
const router = express.Router();
const recordController = require('../controllers/recordController');
const authMiddleware = require('../middleware/auth');

// Route to create a new health record
router.post('/', authMiddleware, recordController.createRecord);

// Route to retrieve all health records for a user
router.get('/', authMiddleware, recordController.getAllRecords);

// Route to retrieve a specific health record by ID
router.get('/:id', authMiddleware, recordController.getRecordById);

// Route to update a health record by ID
router.put('/:id', authMiddleware, recordController.updateRecord);

// Route to delete a health record by ID
router.delete('/:id', authMiddleware, recordController.deleteRecord);

module.exports = router;