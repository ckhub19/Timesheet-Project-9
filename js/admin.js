// js/admin.js
document.addEventListener('DOMContentLoaded', async function () {
    const apiBaseUrl = 'http://localhost:5000/api/auth';
    const token = localStorage.getItem('token');

    // THIS FUNCTION IS NOW CORRECTLY IMPLEMENTED
    function getUserRole(token) {
        try {
            // Decodes the token to get the payload
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.user.role;
        } catch (e) {
            // Returns null if the token is invalid or missing
            return null;
        }
    }
    const userRole = getUserRole(token);

    // **NEW SECURITY CHECK**
    if (!token || userRole !== 'admin') {
        window.location.href = 'index.html'; // This check will now work correctly
        return;
    }

    // --- 2. Function to fetch the logged-in admin's data ---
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
            populateAdminDashboard(admin);

        } catch (error) {
            console.error('Failed to fetch admin data:', error);
            window.location.href = 'index.html';
        }
    }

    // --- 3. Function to populate the dashboard with admin data ---
    function populateAdminDashboard(admin) {
        if (!admin) return;
        document.getElementById('admin-name').textContent = admin.name || 'Admin';
    }

    // --- 4. Event Listener for the Logout Button ---
    const logoutBtn = document.querySelector('.logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.removeItem('token');
            window.location.href = 'index.html';
        });
    }

    // --- 5. Miscellaneous Hours Modal Logic (CORRECTED) ---
    const miscHoursModal = document.getElementById('miscHoursModal');
    const miscHoursForm = document.getElementById('miscHoursForm');

    // This function is now defined inside, but we will make it accessible
    function openMiscellaneousHoursModal() {
        if (miscHoursModal) {
            miscHoursModal.style.display = 'block';
        }
    }

    // This function is also defined inside
    function closeMiscellaneousHoursModal() {
        if (miscHoursModal) {
            miscHoursModal.style.display = 'none';
        }
    }

    // **THE FIX**: Make the functions globally accessible for your HTML's onclick attributes
    window.openMiscellaneousHoursModal = openMiscellaneousHoursModal;
    window.closeMiscellaneousHoursModal = closeMiscellaneousHoursModal;

    // Close the modal if the user clicks on the grey background
    window.addEventListener('click', function (event) {
        if (event.target == miscHoursModal) {
            closeMiscellaneousHoursModal();
        }
    });

    // Handle the search form submission
    if (miscHoursForm) {
        miscHoursForm.addEventListener('submit', function (e) {
            e.preventDefault(); // Prevent the page from reloading
            const searchTerm = document.getElementById('employeeSearchInput').value;
            console.log(`Searching for: ${searchTerm}`); // We'll log to console instead of alerting
            // In the future, you would add logic here to display search results.
        });
    }

    // --- INITIALIZE THE DASHBOARD ---
    await fetchAdminData();
});