require('dotenv').config();
const fs = require('fs');
const csv = require('csv-parser');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Admin = require('./models/Admin');
const Employee = require('./models/Employee');
const Project = require('./models/Project');

const MONGO_URI = process.env.MONGO_URI;

// --- Helper function to securely hash passwords ---
const hashPassword = async (password) => {
    if (!password || password.trim() === '') {
        console.warn('Warning: A user has an empty password. A default password "password123" will be used.');
        password = 'password123'; // Default password for safety
    }
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password.toString(), salt);
};

// --- Main Seeding Function ---
const seedDatabase = async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('MongoDB Connected for seeding...');

        // Clear existing data to prevent duplicates
        await Admin.deleteMany({});
        await Employee.deleteMany({});
        await Project.deleteMany({});
        console.log('Cleared existing Admins, Employees, and Projects.');

        // --- 1. Seed Admins from admin.csv ---
        const admins = [];
        fs.createReadStream('./admin.csv')
            .pipe(csv({
                mapHeaders: ({ header }) => header.trim().toLowerCase() // Normalize headers
            }))
            .on('data', (row) => {
                // Filter out empty rows immediately
                if (row['employee code'] && row['employee code'].trim() !== '') {
                    admins.push(row);
                }
            })
            .on('end', async () => {
                if (admins.length > 0) {
                    const hashedAdmins = await Promise.all(admins.map(async (admin) => ({
                        adminCode: admin['employee code'],
                        name: admin.name,
                        email: admin.email,
                        department: admin.department, // Read the department from the CSV
                        password: await hashPassword(admin.password),
                    })));
                    await Admin.insertMany(hashedAdmins);
                    console.log(`✅ Seeded ${hashedAdmins.length} Admins.`);
                }
                
                // --- 2. Seed Project Managers from project.csv ---
                const projectManagers = [];
                fs.createReadStream('./project.csv')
                    .pipe(csv({
                        mapHeaders: ({ header }) => header.trim().toLowerCase() // Normalize headers
                    }))
                    .on('data', (row) => {
                        // Filter out empty rows immediately
                        if (row['employee code'] && row['employee code'].trim() !== '') {
                            projectManagers.push(row);
                        }
                    })
                    .on('end', async () => {
                        if (projectManagers.length > 0) {
                            const hashedPms = await Promise.all(projectManagers.map(async (pm) => ({
                                employeeCode: pm['employee code'],
                                name: pm.name,
                                email: pm.email,
                                department: pm.department,
                                password: await hashPassword(pm.password),
                                role: 'project manager', // Assign the correct role
                            })));
                            await Employee.insertMany(hashedPms);
                            console.log(`✅ Seeded ${hashedPms.length} Project Managers.`);
                        }

                        // --- 3. Seed Employees from employee.csv ---
                        const employees = [];
                        fs.createReadStream('./employee.csv')
                            .pipe(csv({
                                mapHeaders: ({ header }) => header.trim().toLowerCase() // Normalize headers
                            }))
                            .on('data', (row) => {
                                // Correct header for employees is 'employee id'
                                if (row['employee id'] && row['employee id'].trim() !== '') {
                                    employees.push(row);
                                }
                            })
                            .on('end', async () => {
                                if (employees.length > 0) {
                                    const hashedEmployees = await Promise.all(employees.map(async (emp) => ({
                                        employeeCode: emp['employee id'],
                                        name: emp.name,
                                        email: emp.email,
                                        department: emp.department,
                                        password: await hashPassword(emp.password),
                                        role: 'employee', // Assign the employee role
                                    })));
                                    await Employee.insertMany(hashedEmployees);
                                    console.log(`✅ Seeded ${hashedEmployees.length} Employees.`);
                                }
                                console.log('\nDatabase seeding complete! Disconnecting...');
                                mongoose.disconnect();
                            });
                    });
            });

    } catch (err) {
        console.error('❌ Seeding script failed:', err);
        mongoose.disconnect();
        process.exit(1);
    }
};

seedDatabase();