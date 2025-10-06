// timesheet-backend/routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Employee = require('../models/Employee');
const Admin = require('../models/Admin');

const router = express.Router();

// --- AUTHENTICATION MIDDLEWARE (FIXED) ---
const authMiddleware = (req, res, next) => {
    // Get token from header
    const authHeader = req.header('Authorization');

    // Check if token exists
    if (!authHeader) {
        return res.status(401).json({ msg: 'No token, authorization denied' });
    }

    try {
        // The header format is "Bearer <token>", so we split and take the second part
        const token = authHeader.split(' ')[1];
        
        if (!token) {
            return res.status(401).json({ msg: 'Token format is invalid, authorization denied' });
        }
        
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded.user;
        next();
    } catch (err) {
        res.status(401).json({ msg: 'Token is not valid' });
    }
};

// --- GET CURRENT LOGGED-IN USER ---
router.get('/me', authMiddleware, async (req, res) => {
    try {
        const employee = await Employee.findById(req.user.id).select('-password');
        if (!employee) return res.status(404).json({ msg: 'Employee not found' });
        res.json(employee);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/auth/admin/me
// @desc    Get the logged-in admin's data
// @access  Private
router.get('/admin/me', authMiddleware, async (req, res) => {
    try {
        // req.user.id comes from the middleware
        const admin = await Admin.findById(req.user.id).select('-password');
        if (!admin) {
            return res.status(404).json({ msg: 'Admin not found' });
        }
        res.json(admin);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// --- NEW UNIFIED LOGIN ROUTE ---
// @route   POST /api/auth/login
// @desc    Authenticate employee or admin and get token
router.post('/login', async (req, res) => {
    try {
        const { employeeCode, password } = req.body;

        if (!employeeCode || !password) {
            return res.status(400).json({ msg: 'Please provide a code and password.' });
        }

        let user = await Admin.findOne({ adminCode: employeeCode });
        let userRole;

        if (user) {
            userRole = 'admin';
        } else {
            user = await Employee.findOne({ employeeCode: employeeCode });
            if (user) {
                // Get role from employee document, fallback to 'employee'
                userRole = user.role || 'employee';
            }
        }

        if (!user) {
            return res.status(400).json({ msg: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ msg: 'Invalid credentials' });
        }

        const payload = {
            user: {
                id: user.id,
                role: userRole
            },
        };

        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });
        res.json({ token });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});


// --- Employee Registration ---
router.post('/employee/register', async (req, res) => {
    // Added 'role' to be accepted from the request body
    const { employeeCode, name, email, department, password, role } = req.body;
    try {
        let employee = await Employee.findOne({ $or: [{ employeeCode }, { email }] });
        if (employee) return res.status(400).json({ msg: 'Employee with that code or email already exists' });
        
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        
        employee = new Employee({
            employeeCode,
            name,
            email,
            department,
            password: hashedPassword,
            role: role || 'employee' // Set the role, defaults to 'employee'
        });
        
        await employee.save();
        res.status(201).json({ msg: 'Employee registered successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Admin Registration ---
router.post('/admin/register', async (req, res) => {
    const { adminCode, name, email, password } = req.body;
    try {
        let admin = await Admin.findOne({ $or: [{ adminCode }, { email }] });
        if (admin) return res.status(400).json({ msg: 'Admin with that code or email already exists' });
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        admin = new Admin({ adminCode, name, email, password: hashedPassword });
        await admin.save();
        res.status(201).json({ msg: 'Admin registered successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Forgot Password ---
router.post('/forgot-password', async (req, res) => {
    const { employeeCode, email } = req.body;
    try {
        const employee = await Employee.findOne({ employeeCode, email });
        if (!employee) return res.status(404).json({ msg: 'Employee with that email not found.' });
        console.log(`Password reset requested for: ${employee.employeeCode}`);
        res.json({ msg: 'If an account with that email exists, a reset link has been sent.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


module.exports = router;
