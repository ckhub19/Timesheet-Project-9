// js/report-and-tracking.js
document.addEventListener('DOMContentLoaded', async function() {

    // --- Security and Role-Based Data Fetching ---
    const apiBaseUrl = 'http://localhost:5000/api/auth';
    const token = localStorage.getItem('token');

    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    // [FIX] Made this function safer to prevent errors if the token is malformed
    function getUserRole(token) {
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            // Safely check if the user object and role property exist
            if (payload && payload.user && payload.user.role) {
                return payload.user.role;
            }
            return null; // Return null if structure is not as expected
        } catch (e) {
            console.error("Failed to decode token:", e);
            return null;
        }
    }

    // [FIX] Normalize the role by trimming whitespace and converting to lower case.
    // This is the key change to fix the access issue.
    const userRole = getUserRole(token)?.trim().toLowerCase();

    // Now, this security check will work correctly for "project manager", " project manager ", "Project Manager", etc.
    if (userRole !== 'admin' && userRole !== 'project manager') {
        alert('Access Denied. You do not have permission to view this page.');
        window.location.href = 'dashboard.html'; // Redirect to a safe page
        return;
    }
    
    async function fetchUserData() {
        // --- FIX START ---
        // The endpoint must be chosen based on the user's role.
        // Admins use '/admin/me', while Project Managers (who are employees) use '/me'.
        const endpoint = userRole === 'admin' ? `${apiBaseUrl}/admin/me` : `${apiBaseUrl}/me`;
        // --- FIX END ---
        try {
            const res = await fetch(endpoint, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Authentication failed');
            const userData = await res.json();
            document.getElementById('admin-name').textContent = userData.name || 'User';
        } catch (error) {
            console.error('Error fetching user data:', error);
            // This is the source of the "Failed to fetch" alert
            alert("Error: Failed to fetch user data. Please try logging in again.");
            localStorage.removeItem('token');
            window.location.href = 'index.html';
        }
    }
    await fetchUserData();


    // --- Core Logic (Unchanged) ---
    initializeTabs();
    initializeHoursTracking();
    initializeEmployeeReport();

    function initializeTabs() {
        const tabButtons = document.querySelectorAll('.tab');
        const tabPanels = document.querySelectorAll('.tab-panel');

        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                tabButtons.forEach(btn => btn.classList.remove('active'));
                tabPanels.forEach(panel => panel.classList.remove('active'));
                
                button.classList.add('active');
                const targetPanel = document.getElementById(button.dataset.tab);
                if(targetPanel) targetPanel.classList.add('active');
            });
        });
    }

    function initializeHoursTracking() {
        const projectsData = window.projects || [];

        const totalHours = projectsData.reduce((sum, p) => sum + p.totalHours, 0);
        const consumedHours = projectsData.reduce((sum, p) => sum + (p.juniorCompleted || 0) + (p.seniorCompleted || 0), 0);
        const variationHours = projectsData.reduce((sum, p) => sum + (p.variationHours || 0), 0);
        const balanceHours = totalHours - consumedHours;

        document.getElementById('totalHoursStat').textContent = totalHours;
        document.getElementById('consumedHoursStat').textContent = consumedHours;
        document.getElementById('balanceHoursStat').textContent = balanceHours;
        document.getElementById('percentConsumedStat').textContent = totalHours > 0 ? `${((consumedHours/totalHours)*100).toFixed(2)}%` : '0%';

        const canvas = document.getElementById('hoursChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Consumed Hours', 'Balance', 'Variation Hours'],
                datasets: [{
                    data: [consumedHours, balanceHours, variationHours],
                    backgroundColor: ['#4FC3F7', '#FFB74D', '#81C784'],
                    borderWidth: 2, borderColor: '#fff', hoverOffset: 4
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: { enabled: true }
                },
                cutout: '70%'
            }
        });
        
        document.getElementById('hoursSearchBtn').addEventListener('click', () => {
            alert("Search functionality for Hours Tracking would be implemented here.");
        });
    }

    function initializeEmployeeReport() {
        document.getElementById('employeeSearchBtn').addEventListener('click', () => {
            const id = document.getElementById('employeeIdInput').value;
            const name = document.getElementById('employeeNameInput').value;
            alert(`Searching for Employee/Project with ID: ${id} and Name: ${name}`);
        });

        document.getElementById('applyFilterBtn').addEventListener('click', () => {
            const startDate = document.getElementById('start-date').value;
            const endDate = document.getElementById('end-date').value;
            alert(`Filtering results from ${startDate} to ${endDate}`);
        });
    }
});
