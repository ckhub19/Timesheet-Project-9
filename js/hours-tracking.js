// js/hours-tracking.js
document.addEventListener('DOMContentLoaded', async function() {
    
    // --- NEW: AUTHENTICATION AND DATA FETCHING ---
    const apiBaseUrl = 'http://localhost:5000/api/auth';
    const token = localStorage.getItem('token');

    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    async function fetchAdminData() {
        try {
            const res = await fetch(`${apiBaseUrl}/admin/me`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) {
                localStorage.removeItem('token');
                window.location.href = 'index.html';
                return;
            }
            const admin = await res.json();
            // In your HTML, the user name span has id="user-name", so we use that.
            const adminNameEl = document.getElementById('user-name'); 
            if(adminNameEl) adminNameEl.textContent = admin.name || 'Admin';
        } catch (error) {
            console.error('Failed to fetch admin data:', error);
        }
    }

    const logoutBtn = document.querySelector('.logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.removeItem('token');
            window.location.href = 'index.html';
        });
    }
    // --- END OF NEW CODE ---


    // --- YOUR ORIGINAL HOURS TRACKING CODE (PRESERVED) ---

    // This data should eventually come from your projects.js file or a backend API
    const plData = {
        "PL001": { projectName: "Website Redesign", total: 120, consumed: 95, variation: 0 },
        "PL002": { projectName: "Mobile App Development", total: 200, consumed: 150, variation: 0 },
        "PL003": { projectName: "Database Migration", total: 80, consumed: 75, variation: 0 }
    };

    const ctx = document.getElementById('hoursChart')?.getContext('2d');
    let hoursChart = null;

    function renderChart(consumed, balance, variation) {
        if (!ctx) return;
        if (hoursChart) hoursChart.destroy();

        hoursChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Consumed Hours', 'Balance', 'Variation Hours'],
                datasets: [{
                    label: 'Hours',
                    data: [consumed, balance, variation],
                    backgroundColor: ['rgba(135, 206, 250, 0.7)', 'rgba(255, 165, 0, 0.7)', 'rgba(144, 238, 144, 0.7)'],
                    borderColor: ['rgba(135, 206, 250, 1)', 'rgba(255, 165, 0, 1)', 'rgba(144, 238, 144, 1)'],
                    borderWidth: 1
                }]
            },
            options: { responsive: true, plugins: { legend: { position: 'right' } } }
        });
    }

    function findPLByProjectName(name) {
        for (const pl in plData) {
            if (plData[pl].projectName.toLowerCase() === name.toLowerCase()) return pl;
        }
        return null;
    }

    const searchBtn = document.getElementById('search-btn');
    if(searchBtn) {
        searchBtn.addEventListener('click', () => {
            let plNo = document.getElementById('pl-no').value.trim().toUpperCase();
            let projectName = document.getElementById('project-name').value.trim();
    
            if (!plNo && !projectName) return alert("Please enter PL No or Project Name");
    
            if (!plNo && projectName) {
                plNo = findPLByProjectName(projectName);
                if (!plNo) return alert("Project Name not found");
                document.getElementById('pl-no').value = plNo;
            } else if (plNo && !projectName) {
                if (!(plNo in plData)) return alert("PL No not found");
                projectName = plData[plNo].projectName;
                document.getElementById('project-name').value = projectName;
            } else {
                if (!(plNo in plData) || plData[plNo].projectName.toLowerCase() !== projectName.toLowerCase()) {
                    return alert("PL No and Project Name do not match");
                }
            }
    
            const data = plData[plNo];
            const balance = data.total - data.consumed;
            const percent = data.total > 0 ? ((data.consumed / data.total) * 100).toFixed(2) : 0;
    
            document.getElementById('project-details').style.display = 'block';
            document.getElementById('res-total').textContent = data.total;
            document.getElementById('res-consumed').textContent = data.consumed;
            document.getElementById('res-balance').textContent = balance;
            document.getElementById('res-percent').textContent = percent + '%';
    
            renderChart(data.consumed, balance, data.variation);
            document.getElementById('hoursChart').style.display = 'block';
        });
    }

    // const toggleSidebarBtn = document.getElementById('toggle-sidebar');
    // if(toggleSidebarBtn) {
    //     toggleSidebarBtn.addEventListener('click', function() {
    //         document.querySelector('.dashboard-container').classList.toggle('sidebar-collapsed');
    //     });
    // }

    // --- NEW: Fetch admin data when the page loads ---
    await fetchAdminData();
});