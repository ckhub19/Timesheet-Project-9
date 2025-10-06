const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema({
    plNo: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    totalHours: { type: Number, required: true },
    juniorHours: { type: Number, default: 0 },
    juniorCompleted: { type: Number, default: 0 },
    seniorHours: { type: Number, default: 0 },
    seniorCompleted: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'completed', 'on-hold'], default: 'active' },
    startDate: { type: Date },
    endDate: { type: Date },
    originalTotalHours: { type: Number },
    variationHours: { type: Number, default: 0 },
    departments: [{ type: String }],
    departmentHours: { type: Map, of: Number },
    departmentCompleted: { type: Map, of: Number },
    assignedEmployees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Employee' }]
}, { timestamps: true });

module.exports = mongoose.model('Project', ProjectSchema);

