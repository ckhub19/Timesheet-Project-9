// js/user-management.js
document.addEventListener('DOMContentLoaded', async function () {

    const apiBaseUrl = 'http://localhost:5000/api';
    const token = localStorage.getItem('token');

    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    async function fetchAdminData() {
        try {
            const res = await fetch(`${apiBaseUrl}/auth/admin/me`, {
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
            if (adminNameEl) adminNameEl.textContent = admin.name || 'Admin';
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

    // --- FETCH DYNAMIC DATA ---
    let users = []; 

    async function fetchAllUsers() {
        try {
            const res = await fetch(`${apiBaseUrl}/users`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.msg || 'Could not fetch users');
            }
            const fetchedUsers = await res.json();
            
            // Map backend data to frontend structure
            users = fetchedUsers.map(user => ({
                id: user._id,
                firstName: user.name.split(' ')[0],
                lastName: user.name.split(' ').slice(1).join(' ') || '',
                employeeId: user.employeeCode || user.adminCode,
                username: user.email.split('@')[0],
                email: user.email,
                phone: user.phone || '',
                role: user.role,
                department: (user.department || '').trim() || 'N/A', // Trim whitespace and provide a fallback
                joinDate: user.createdAt ? new Date(user.createdAt).toISOString().split('T')[0] : '',
                salary: user.salary || 0,
                status: 'active' 
            }));

            loadUsers();
            updateOverviewCards();
        } catch (error) {
            console.error('Failed to fetch users:', error);
            alert(`Error: ${error.message}`);
        }
    }


    function loadUsers(usersToDisplay = users) {
        const grid = document.getElementById('usersGrid');
        grid.innerHTML = '';
        if (!usersToDisplay || usersToDisplay.length === 0) {
            grid.innerHTML = '<p>No users found matching your criteria.</p>';
            return;
        }
        usersToDisplay.forEach(user => grid.appendChild(createUserCard(user)));
    }

    function createUserCard(user) {
        const card = document.createElement('div');
        card.className = 'user-card';
        const roleClass = (user.role || 'employee').replace(' ', '-');
        card.innerHTML = `
            <div class="user-header">
                <div><h3 class="user-name">${user.firstName} ${user.lastName}</h3><p class="user-email">${user.email}</p></div>
                <span class="user-role role-${roleClass}">${user.role}</span>
            </div>
            <div class="user-stats">
                <div class="stat-item"><div class="stat-label">ID</div><div class="stat-value">${user.employeeId}</div></div>
                <div class="stat-item"><div class="stat-label">Department</div><div class="stat-value">${user.department}</div></div>
            </div>
            <div class="user-actions-card">
                <button class="btn-small btn-edit" onclick="openEditUserModal('${user.id}')"><i class="fas fa-edit"></i> Edit</button>
                <button class="btn-small btn-delete" onclick="openDeleteUserModal('${user.id}')"><i class="fas fa-trash"></i> Delete</button>
            </div>`;
        return card;
    }

    function updateOverviewCards() {
        document.getElementById('totalUsers').textContent = users.length;
        document.getElementById('activeUsers').textContent = users.filter(u => u.status === 'active').length;
        const inactiveUsersElement = document.getElementById('InactiveUsers');
        if(inactiveUsersElement) {
            inactiveUsersElement.textContent = users.filter(u => u.status === 'inactive').length;
        }
    }
    
    // --- MODAL AND FORM LOGIC ---
    
    window.openAddUserModal = () => document.getElementById('addUserModal').style.display = 'block';
    window.closeAddUserModal = () => { document.getElementById('addUserModal').style.display = 'none'; document.getElementById('addUserForm').reset(); };

    window.openEditUserModal = (userId) => {
        const user = users.find(u => u.id === userId);
        if (user) {
            document.getElementById('editUserId').value = user.id;
            document.getElementById('editFirstName').value = user.firstName;
            document.getElementById('editLastName').value = user.lastName;
            // The following fields might not exist on the form, but won't cause an error
            document.getElementById('editEmployeeId').value = user.employeeId;
            document.getElementById('editUsername').value = user.username;
            document.getElementById('editEmail').value = user.email;
            document.getElementById('editPhone').value = user.phone;
            document.getElementById('editDepartment').value = user.department;
            document.getElementById('editRole').value = user.role;
            document.getElementById('editJoinDate').value = user.joinDate;
            document.getElementById('editSalary').value = user.salary;
            document.getElementById('editUserModal').style.display = 'block';
        }
    };
    window.closeEditUserModal = () => document.getElementById('editUserModal').style.display = 'none';

    window.openDeleteUserModal = (userId) => {
        const user = users.find(u => u.id === userId);
        if (user) {
            document.getElementById('deleteUserName').textContent = `${user.firstName} ${user.lastName}`;
            document.getElementById('deleteUserModal').dataset.userId = userId;
            document.getElementById('deleteUserModal').style.display = 'block';
        }
    };
    window.closeDeleteUserModal = () => document.getElementById('deleteUserModal').style.display = 'none';
    
    // NOTE: Add, Update, Delete functions now need to be API calls.
    // These are placeholders to keep UI functional.
    function addUser() {
        alert("This would call the backend to add a new user via API.");
        closeAddUserModal();
    }
    function updateUser() {
        alert("This would call the backend to update the user via API.");
        closeEditUserModal();
    }
    window.confirmDeleteUser = () => {
        alert("This would call the backend to delete the user via API.");
        closeDeleteUserModal();
    };

    function filterUsers() {
        const searchTerm = document.getElementById('searchUsers').value.toLowerCase();
        const roleFilter = document.getElementById('filterRole').value;
        const filteredUsers = users.filter(user => {
            const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
            const matchesSearch = fullName.includes(searchTerm) || 
                                  (user.employeeId && user.employeeId.toLowerCase().includes(searchTerm)) ||
                                  (user.email && user.email.toLowerCase().includes(searchTerm));
            const matchesRole = roleFilter === 'all' || user.role === roleFilter;
            return matchesSearch && matchesRole;
        });
        loadUsers(filteredUsers);
    }

    // --- INITIALIZE ---
    await fetchAdminData();
    await fetchAllUsers(); 
    
    document.getElementById('addUserForm').addEventListener('submit', (e) => { e.preventDefault(); addUser(); });
    document.getElementById('editUserForm').addEventListener('submit', (e) => { e.preventDefault(); updateUser(); });
    document.getElementById('searchUsers').addEventListener('input', filterUsers);
    document.getElementById('filterRole').addEventListener('change', filterUsers);
});