const express = require('express');
const router = express.Router();
const Admin = require('../models/Admin');
const Employee = require('../models/Employee');
const authMiddleware = require('../middleware/authMiddleware');

// @route   GET /api/users
// @desc    Get all users (employees and admins)
// @access  Private (Admin only)
router.get('/', authMiddleware, async (req, res) => {
    // Check for admin role from the token payload
    if (req.user.role !== 'admin') {
        return res.status(403).json({ msg: 'Access denied. Not authorized.' });
    }

    try {
        const employees = await Employee.find().select('-password').lean();
        const admins = await Admin.find().select('-password').lean();

        // Combine and format the user list for the frontend
        const allUsers = [
            ...employees.map(e => ({...e, id: e._id })), // Use MongoDB's _id
            ...admins.map(a => ({
                ...a, 
                id: a._id, 
                role: 'admin', // Explicitly set role for admins
            }))
        ];

        res.json(allUsers);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;