// timesheet-backend/models/Employee.js
const mongoose = require('mongoose');

const EmployeeSchema = new mongoose.Schema({
    employeeCode: {
        type: String,
        required: true,
        unique: true,
        trim: true,
    },
    // ADD THE NAME FIELD
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    // ADD THE DEPARTMENT FIELD
    department: {
        type: String,
        required: true,
    },
    role: {
        type: String,
        required: true,
        enum: ['employee', 'project manager'], // Defines allowed roles
        default: 'employee'
    },
    password: {
        type: String,
        required: true,
    },
}, { timestamps: true });

module.exports = mongoose.model('Employee', EmployeeSchema);