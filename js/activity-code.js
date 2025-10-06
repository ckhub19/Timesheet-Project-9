// js/activity-code.js
document.addEventListener('DOMContentLoaded', async function() {
    
    // --- NEW CODE STARTS HERE: Authentication and Data Fetching ---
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
            const adminNameEl = document.getElementById('admin-name');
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
    // --- NEW CODE ENDS HERE ---


    // --- YOUR ORIGINAL CODE (FULLY RESTORED) ---
    const activityGrid = document.getElementById('activityGrid');
    const searchInput = document.getElementById('searchActivity');
    const addActivityModal = document.getElementById('addActivityModal');
    const addActivityForm = document.getElementById('addActivityForm');
    const departmentSelect = document.getElementById('departmentSelect');
    const activityCodesHeader = document.getElementById('activityCodesHeader');

    let activityCodes = [
        { department: 'Process', code: 'A1', name: 'Process Calculation (e.g., pressure drop, line sizing, pump sizing)', description: '' },
        { department: 'Process', code: 'A2', name: 'Heat & Mass Balance Development', description: '' },
        { department: 'Process', code: 'A3', name: 'Process Datasheet Preparation (for equipment, instruments, etc.)', description: '' },
        { department: 'Process', code: 'A4', name: 'Line List and Equipment List Preparation', description: '' },
        { department: 'Process', code: 'A5', name: 'Process Design Basis Preparation', description: '' },
        { department: 'Process', code: 'A6', name: 'Hydraulic Calculation', description: '' },
        { department: 'Process', code: 'A7', name: 'Control Philosophy Preparation', description: '' },
        { department: 'IT', code: 'A1', name: 'Desktop / Laptop / Server Support', description: '' },
        { department: 'HR', code: 'A1', name: 'Recruitment & Talent Acquisition', description: '' },
        { department: 'BD', code: 'A1', name: 'Document Preparation', description: '' },
        { department: 'Electrical', code: 'A1', name: 'Study of input data', description: '' },
        { department: 'Admin/Accounts', code: 'A1', name: 'Accounts Payable', description: '' }
    ];

    function renderActivityCodes(codes) {
        activityGrid.innerHTML = '';
        if (codes.length === 0) {
            activityGrid.innerHTML = '<p>No activity codes found.</p>';
            return;
        }
        codes.forEach(code => {
            const div = document.createElement('div');
            div.classList.add('activity-code-item');
            div.innerHTML = `<p><strong>${code.code}:</strong> ${code.name}</p>`;
            activityGrid.appendChild(div);
        });
    }

    function filterAndRender() {
        const selectedDept = departmentSelect.value;
        const query = searchInput.value.toLowerCase();

        if (!selectedDept) {
            activityGrid.style.display = 'none';
            activityCodesHeader.style.display = 'none';
            return;
        }

        activityGrid.style.display = 'block';
        activityCodesHeader.style.display = 'flex';

        const filtered = activityCodes.filter(code =>
            code.department === selectedDept &&
            (code.code.toLowerCase().includes(query) || code.name.toLowerCase().includes(query))
        );

        renderActivityCodes(filtered);
    }

    departmentSelect.addEventListener('change', function() {
        searchInput.value = '';
        filterAndRender();
    });

    searchInput.addEventListener('input', filterAndRender);

    window.openAddActivityModal = function() {
        if (!departmentSelect.value) {
            alert('Please select a department first.');
            return;
        }
        addActivityModal.style.display = 'block';
        addActivityForm.activityCategory.value = departmentSelect.value;
    };

    window.closeAddActivityModal = function() {
        addActivityModal.style.display = 'none';
        addActivityForm.reset();
    };

    addActivityForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const code = this.activityCode.value.trim();
        const name = this.activityName.value.trim();
        const description = this.activityDescription.value.trim();
        const category = this.activityCategory.value.trim();

        if (!code || !name) {
            alert('Please fill in required fields.');
            return;
        }

        activityCodes.push({
            department: category || 'Other',
            code: code,
            name: name,
            description: description
        });

        filterAndRender();
        closeAddActivityModal();
    });

    window.onclick = function(event) {
        if (event.target == addActivityModal) {
            closeAddActivityModal();
        }
    };

    activityGrid.style.display = 'none';
    activityCodesHeader.style.display = 'none';

    // --- NEW CODE STARTS HERE: Fetch admin data when the page loads ---
    await fetchAdminData();
});