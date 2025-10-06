const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const authMiddleware = require('../middleware/authMiddleware');

// @route   GET /api/projects
// @desc    Get all projects
// @access  Private
router.get('/', authMiddleware, async (req, res) => {
    try {
        const projects = await Project.find().populate('assignedEmployees', 'name employeeCode');
        res.json(projects);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/projects
// @desc    Create a new project
// @access  Private (Admin or Project Manager)
router.post('/', authMiddleware, async (req, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'project manager') {
        return res.status(403).json({ msg: 'Access denied.' });
    }
    try {
        const newProject = new Project(req.body);
        const project = await newProject.save();
        res.status(201).json(project);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// You can add PUT, DELETE, and GET by ID routes here later

module.exports = router;

