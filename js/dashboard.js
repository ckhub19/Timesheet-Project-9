document.addEventListener('DOMContentLoaded', async function () {
    // --- 1. SETUP AND SECURITY ---
    const apiBaseUrl = 'http://localhost:5000/api/auth';
    const token = localStorage.getItem('token');

    if (!token) {
        window.location.href = window.location.href.replace(/[^/]*$/, 'index.html');
        return;
    }

    // --- 2. HELPER FUNCTION & ROLE DEFINITION ---
    function getUserRole(token) {
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.user.role;
        } catch (e) {
            return null;
        }
    }
    const userRole = getUserRole(token)?.toLowerCase().trim();

    // --- 3. DATA FETCHING ---
    async function fetchUserData() {
        const endpoint = userRole === 'admin' ? `${apiBaseUrl}/admin/me` : `${apiBaseUrl}/me`;
        try {
            const res = await fetch(endpoint, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) {
                localStorage.removeItem('token');
                window.location.href = window.location.href.replace(/[^/]*$/, 'index.html');
                return;
            }
            const userData = await res.json();
            populateDashboard(userData);
        } catch (error) {
            console.error('A critical network error occurred:', error);
            window.location.href = window.location.href.replace(/[^/]*$/, 'index.html');
        }
    }

    // --- 4. DYNAMIC CONTENT POPULATION ---
    function populateDashboard(userData) {
        if (!userData) return;
        document.getElementById('employee-name').textContent = userData.name || 'Unknown';
        const departmentSelect = document.getElementById('department');
        if (userRole === 'employee' || userRole === 'project manager') {
            document.getElementById('employee-code').value = userData.employeeCode || '';
            document.getElementById('employee-name-input').value = userData.name || '';
            departmentSelect.value = userData.department ? userData.department.trim() : 'Select';
            departmentSelect.disabled = true;
        } else { // Covers admin and other roles
            document.getElementById('employee-code').value = userData.adminCode || userData.employeeCode || '';
            document.getElementById('employee-name-input').value = userData.name || 'User';
            departmentSelect.value = userData.department ? userData.department.trim() : 'Admin - Accounts';
            departmentSelect.disabled = true;
        }
    }

    // --- 5. [FIX] SIDEBAR CONFIGURATION ---
    function configureSidebar() {
        const adminLink = document.getElementById('admin-btn');
        const projectsLink = document.getElementById('projects-btn');
        const accessDeniedModal = document.getElementById('access-denied-modal');
        const showAccessDenied = (e) => {
            e.preventDefault();
            if (accessDeniedModal) accessDeniedModal.style.display = 'block';
        };

        // Reset handlers to avoid attaching multiple listeners
        adminLink.onclick = null;
        projectsLink.onclick = null;

        if (userRole === 'admin') {
            // Admin gets access to both
            adminLink.href = 'admin-dashboard.html';
            projectsLink.href = 'projects.html';
        } else if (userRole === 'project manager') {
            // Project Manager gets access to Projects, but not Admin
            adminLink.addEventListener('click', showAccessDenied);
            projectsLink.href = 'projects.html';
        } else {
            // Other roles (e.g., employee) get access to neither
            adminLink.addEventListener('click', showAccessDenied);
            projectsLink.addEventListener('click', showAccessDenied);
        }

        if (accessDeniedModal) {
            accessDeniedModal.querySelectorAll('.close-modal, #close-access-modal').forEach(btn => btn.addEventListener('click', () => accessDeniedModal.style.display = 'none'));
        }
    }

    // --- [NEW] APPROVE LEAVES ROLE-BASED ACCESS ---
    const approveLeavesBtn = document.getElementById('approve-leaves-btn');
    const approveLeavesModal = document.getElementById('approve-leaves-modal');

    function configureApproveLeaves() {
        if (!approveLeavesBtn) return;

        if (userRole === 'admin') {
            approveLeavesBtn.classList.remove('disabled');
            approveLeavesBtn.style.cursor = 'pointer';
            approveLeavesBtn.addEventListener('click', () => {
                if (approveLeavesModal) approveLeavesModal.style.display = 'block';
            });
        } else {
            approveLeavesBtn.classList.add('disabled');
            approveLeavesBtn.style.cursor = 'not-allowed';
        }
    }

    // --- 6. TIMESHEET & MODAL LOGIC ---
    let currentCell = null;
    const hoursModal = document.getElementById('hours-modal');
    const hoursForm = document.getElementById('hours-form');
    const summaryModal = document.getElementById('summary-modal');
    const summaryCard = document.getElementById('summary-card');
    const leaveModal = document.getElementById('leave-modal');
    const applyLeaveBtn = document.getElementById('apply-leave-btn');
    const timesheetForm = document.querySelector('.timesheet-form');


    // --- TIMESHEET LOCKING LOGIC ---
    function checkTimesheetLockState() {
        const weekStartInput = document.getElementById('week-start-date');
        const selectedStartDate = new Date(weekStartInput.value + 'T00:00:00');

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const dayOfWeek = today.getDay();
        const mondayOffset = (dayOfWeek === 0) ? -6 : 1 - dayOfWeek;
        const currentMonday = new Date(today);
        currentMonday.setDate(today.getDate() + mondayOffset);
        currentMonday.setHours(0, 0, 0, 0);

        const twoWeeksAgoMonday = new Date(currentMonday);
        twoWeeksAgoMonday.setDate(currentMonday.getDate() - 14);

        const isLocked = selectedStartDate < twoWeeksAgoMonday || selectedStartDate > currentMonday;

        const actionButtons = ['add-row-btn', 'save-timesheet-btn', 'submit-timesheet-btn'];
        const requestButton = document.getElementById('request-refill-btn');

        if (isLocked) {
            timesheetForm.classList.add('locked');
            actionButtons.forEach(id => {
                const btn = document.getElementById(id);
                if (btn) btn.style.display = 'none';
            });
            if (requestButton) requestButton.style.display = 'inline-flex';
        } else {
            timesheetForm.classList.remove('locked');
            actionButtons.forEach(id => {
                const btn = document.getElementById(id);
                if (btn) btn.style.display = 'inline-flex';
            });
            if (requestButton) requestButton.style.display = 'none';
        }
    }

    // --- LEAVE MODAL LOGIC ---
    if (leaveModal && applyLeaveBtn) {
        const closeLeaveModalBtn = leaveModal.querySelector('.close-modal');
        const leaveForm = document.getElementById('leave-application-form');
        const attachmentInput = document.getElementById('leave-attachment');

        applyLeaveBtn.addEventListener('click', () => {
            leaveModal.style.display = 'block';
        });

        if (closeLeaveModalBtn) {
            closeLeaveModalBtn.addEventListener('click', () => {
                leaveModal.style.display = 'none';
            });
        }

        if (leaveForm) {
            leaveForm.addEventListener('submit', (e) => {
                e.preventDefault();

                if (attachmentInput.files.length > 0) {
                    const file = attachmentInput.files[0];
                    const maxSize = 2 * 1024 * 1024;
                    if (file.size > maxSize) {
                        alert('The selected file is too large. Please choose a file smaller than 2 MB.');
                        return;
                    }
                }

                alert('Leave application submitted! (This is a demo and data is not saved).');
                leaveForm.reset();
                leaveModal.style.display = 'none';
            });
        }
    }

    // --- HOURS MODAL LOGIC ---
    if (hoursModal) {
        const closeHoursModalBtn = hoursModal.querySelector('.close-modal');
        if (closeHoursModalBtn) {
            closeHoursModalBtn.addEventListener('click', () => {
                hoursModal.style.display = 'none';
            });
        }
    }

    function openHoursModal(cell) {
        // UPDATED: Add check for the new 'locked-future' class
        if (cell.classList.contains('locked-future')) {
            return; // Do nothing for future dates
        }
        if (timesheetForm.classList.contains('locked')) return;
        
        currentCell = cell;
        if (hoursForm) hoursForm.reset();
        const normalHours = parseFloat(cell.getAttribute('data-normal-hours')) || 0;
        const overtimeHours = parseFloat(cell.getAttribute('data-overtime-hours')) || 0;
        if (normalHours > 0) {
            document.getElementById('hours-type').value = 'normal';
            document.getElementById('work-hours').value = normalHours;
        } else if (overtimeHours > 0) {
            document.getElementById('hours-type').value = 'overtime';
            document.getElementById('work-hours').value = overtimeHours;
        }
        if (hoursModal) hoursModal.style.display = 'block';
    }

    if (hoursForm) {
        hoursForm.addEventListener('submit', function (e) {
            e.preventDefault();
            if (!currentCell) return;
            const hoursType = document.getElementById('hours-type').value;
            const enteredHours = parseFloat(document.getElementById('work-hours').value) || 0;
            let normalHours = parseFloat(currentCell.getAttribute('data-normal-hours')) || 0;
            let overtimeHours = parseFloat(currentCell.getAttribute('data-overtime-hours')) || 0;
            if (hoursType === 'normal') {
                normalHours = enteredHours;
            } else if (hoursType === 'overtime') {
                overtimeHours = enteredHours;
            }
            currentCell.setAttribute('data-normal-hours', normalHours);
            currentCell.setAttribute('data-overtime-hours', overtimeHours);
            currentCell.innerHTML = `<span class="normal-hours">${normalHours}</span>/<span class="overtime-hours">${overtimeHours}</span>`;
            if (normalHours > 0 || overtimeHours > 0) {
                currentCell.classList.add('has-hours');
            } else {
                currentCell.classList.remove('has-hours');
            }
            updateTotals();
            if (hoursModal) hoursModal.style.display = 'none';
        });
    }

    // --- TIMESHEET TABLE LOGIC ---
    function updateTotals() {
        const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
        let weekTotalNormal = 0, weekTotalOvertime = 0;
        days.forEach(day => {
            let dayTotalNormal = 0, dayTotalOvertime = 0;
            document.querySelectorAll(`.time-cell[data-day="${day}"]`).forEach(cell => {
                dayTotalNormal += parseFloat(cell.getAttribute('data-normal-hours')) || 0;
                dayTotalOvertime += parseFloat(cell.getAttribute('data-overtime-hours')) || 0;
            });
            const totalElement = document.getElementById(`total-${day}`);
            if (totalElement) totalElement.innerHTML = `<span class="normal-hours">${dayTotalNormal}</span>/<span class="overtime-hours">${dayTotalOvertime}</span>`;
            weekTotalNormal += dayTotalNormal;
            weekTotalOvertime += dayTotalOvertime;
        });
        const weekTotalElement = document.getElementById('total-week');
        if (weekTotalElement) weekTotalElement.innerHTML = `<strong>Total: ${weekTotalNormal + weekTotalOvertime}</strong>`;
    }

    function updateRowNumbers() {
        document.querySelectorAll('#timesheet-body tr').forEach((row, index) => {
            if (row.cells[0]) row.cells[0].textContent = index + 1;
        });
    }

    function addTimesheetRow() {
        if (timesheetForm.classList.contains('locked')) return;
        const timesheetBody = document.getElementById('timesheet-body');
        if (!timesheetBody) return;
        const rowCount = timesheetBody.children.length;
        const row = document.createElement('tr');
        row.innerHTML = `<td>${rowCount + 1}</td><td><select><option value="">Select</option><option value="PROJ001">PROJ001</option></select></td><td><input type="text" placeholder="Enter location"></td><td class="time-cell" data-day="mon" data-normal-hours="0" data-overtime-hours="0"><span class="normal-hours">0</span>/<span class="overtime-hours">0</span></td><td class="time-cell" data-day="tue" data-normal-hours="0" data-overtime-hours="0"><span class="normal-hours">0</span>/<span class="overtime-hours">0</span></td><td class="time-cell" data-day="wed" data-normal-hours="0" data-overtime-hours="0"><span class="normal-hours">0</span>/<span class="overtime-hours">0</span></td><td class="time-cell" data-day="thu" data-normal-hours="0" data-overtime-hours="0"><span class="normal-hours">0</span>/<span class="overtime-hours">0</span></td><td class="time-cell" data-day="fri" data-normal-hours="0" data-overtime-hours="0"><span class="normal-hours">0</span>/<span class="overtime-hours">0</span></td><td class="time-cell" data-day="sat" data-normal-hours="0" data-overtime-hours="0"><span class="normal-hours">0</span>/<span class="overtime-hours">0</span></td><td class="time-cell" data-day="sun" data-normal-hours="0" data-overtime-hours="0"><span class="normal-hours">0</span>/<span class="overtime-hours">0</span></td><td><i class="fas fa-trash delete-row-btn" title="Delete Row"></i></td>`;
        timesheetBody.appendChild(row);
        row.querySelectorAll('.time-cell').forEach(cell => cell.addEventListener('click', () => openHoursModal(cell)));
        // After adding a new row, we must apply the future date lock to its cells
        updateDayDates();
    }

    function initializeTimesheetTable() {
        const timesheetBody = document.getElementById('timesheet-body');
        if (timesheetBody) {
            timesheetBody.innerHTML = '';
            for (let i = 0; i < 3; i++) addTimesheetRow();
        }
    }

    // --- DATE LOGIC ---
    function setDefaultWeekDates() {
        const weekStartEl = document.getElementById('week-start-date');
        const weekEndEl = document.getElementById('week-end-date');
        const today = new Date();
        const dayOfWeek = today.getDay();
        const monday = new Date(today);
        const offset = (dayOfWeek === 0) ? -6 : 1 - dayOfWeek;
        monday.setDate(today.getDate() + offset);
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        const formatDate = (date) => [date.getFullYear(), ('0' + (date.getMonth() + 1)).slice(-2), ('0' + date.getDate()).slice(-2)].join('-');
        weekStartEl.value = formatDate(monday);
        weekEndEl.value = formatDate(sunday);
        updateDayDates();
    }

    function updateDayDates() {
        const startDateInput = document.getElementById('week-start-date');
        if (!startDateInput || !startDateInput.value) return;
        
        // CORRECTED: Use a reliable method to parse the date string
        const parts = startDateInput.value.split('-').map(Number);
        const startDate = new Date(parts[0], parts[1] - 1, parts[2]);

        // NEW: Get today's date and normalize it to midnight for accurate comparison
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
        for (let i = 0; i < days.length; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);
            const dateStr = date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' });
            const dateElement = document.getElementById(`date-${days[i]}`);
            if (dateElement) dateElement.textContent = dateStr;

            // NEW LOGIC: Lock or unlock cells based on whether their date is in the future
            const dayCells = document.querySelectorAll(`.time-cell[data-day="${days[i]}"]`);
            if (date > today) {
                dayCells.forEach(cell => {
                    cell.classList.add('locked-future');
                });
            } else {
                dayCells.forEach(cell => {
                    cell.classList.remove('locked-future');
                });
            }
        }
        checkTimesheetLockState();
    }


    // --- SUMMARY MODAL LOGIC ---
    if (summaryModal && summaryCard) {
        const closeModalBtn = summaryModal.querySelector('.close-modal');
        const monthYearEl = document.getElementById('calendar-month-year');
        const calendarGrid = document.querySelector('.calendar-grid');
        const prevMonthBtn = document.getElementById('prev-month-btn');
        const nextMonthBtn = document.getElementById('next-month-btn');
        let currentDisplayDate = new Date();

        function renderCalendar(date) {
            if (!calendarGrid || !monthYearEl) return;
            calendarGrid.innerHTML = '';
            const dayHeaders = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
            dayHeaders.forEach(day => {
                const headerCell = document.createElement('div');
                headerCell.className = 'day-header';
                if (day === 'Sat' || day === 'Sun') headerCell.classList.add('weekend');
                headerCell.textContent = day;
                calendarGrid.appendChild(headerCell);
            });

            const year = date.getFullYear();
            const month = date.getMonth();
            monthYearEl.textContent = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
            const firstDayOfMonth = new Date(year, month, 1).getDay();
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const startingDay = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;

            for (let i = 0; i < startingDay; i++) {
                const emptyCell = document.createElement('div');
                emptyCell.className = 'day-cell';
                calendarGrid.appendChild(emptyCell);
            }

            for (let i = 1; i <= daysInMonth; i++) {
                const dayCell = document.createElement('div');
                dayCell.className = 'day-cell';
                dayCell.textContent = i;
                const today = new Date();
                if (year === today.getFullYear() && month === today.getMonth() && i < today.getDate()) {
                    dayCell.classList.add('past-day');
                }
                if (i % 5 === 0) {
                    dayCell.innerHTML += '<span class="day-status">Pending</span>';
                }
                calendarGrid.appendChild(dayCell);
            }
        }

        if (prevMonthBtn) {
            prevMonthBtn.addEventListener('click', () => {
                currentDisplayDate.setMonth(currentDisplayDate.getMonth() - 1);
                renderCalendar(currentDisplayDate);
            });
        }
        if (nextMonthBtn) {
            nextMonthBtn.addEventListener('click', () => {
                currentDisplayDate.setMonth(currentDisplayDate.getMonth() + 1);
                renderCalendar(currentDisplayDate);
            });
        }
        summaryCard.addEventListener('click', () => {
            currentDisplayDate = new Date();
            renderCalendar(currentDisplayDate);
            summaryModal.style.display = 'block';
        });
        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => summaryModal.style.display = 'none');
        }
    }

    // --- APPROVE LEAVES MODAL LOGIC (UPDATED) ---
    if (approveLeavesModal) {
        const closeBtn = approveLeavesModal.querySelector('.close-modal');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                approveLeavesModal.style.display = 'none';
            });
        }

        approveLeavesModal.addEventListener('click', (e) => {
            if (e.target.classList.contains('approve-action-btn')) {
                alert('Leave Approved! (This is a demo)');
                e.target.closest('.leave-request-card').remove();
            }
            if (e.target.classList.contains('reject-action-btn')) {
                alert('Leave Rejected! (This is a demo)');
                e.target.closest('.leave-request-card').remove();
            }
            if (e.target.classList.contains('preview-action-btn')) {
                alert('Showing a preview of the attached document. (This is a demo)');
                // In a real app, you would open a link to the attachment here.
            }
        });
    }

    // --- 7. EVENT LISTENERS ---
    const logoutBtn = document.querySelector('.logout-btn');
    if (logoutBtn) logoutBtn.addEventListener('click', (e) => { e.preventDefault(); localStorage.removeItem('token'); window.location.href = window.location.href.replace(/[^/]*$/, 'index.html'); });
    const leaveApprovalModal = document.getElementById('leave-approval-modal');

    document.addEventListener('click', function (e) {
        if (e.target.classList.contains('delete-row-btn')) {
            if (timesheetForm.classList.contains('locked')) return;
            if (confirm('Are you sure you want to delete this row?')) {
                e.target.closest('tr').remove();
                updateRowNumbers();
                updateTotals();
            }
        }
        if (e.target === hoursModal || e.target === summaryModal || e.target === leaveModal || e.target === leaveApprovalModal || e.target === approveLeavesModal) {
            if (hoursModal) hoursModal.style.display = 'none';
            if (summaryModal) summaryModal.style.display = 'none';
            if (leaveModal) leaveModal.style.display = 'none';
            if (leaveApprovalModal) leaveApprovalModal.style.display = 'none';
            if (approveLeavesModal) approveLeavesModal.style.display = 'none';
        }
    });

    function safeAddEventListener(selector, event, handler) {
        const element = document.getElementById(selector);
        if (element) {
            element.addEventListener(event, handler);
        }
    }

    safeAddEventListener('add-row-btn', 'click', addTimesheetRow);
    safeAddEventListener('save-timesheet-btn', 'click', () => alert('Timesheet saved! (Backend not implemented yet)'));
    safeAddEventListener('submit-timesheet-btn', 'click', () => alert('Timesheet submitted! (Backend not implemented yet)'));
    
    // CORRECTED LOGIC FOR DATE CHANGE
    safeAddEventListener('week-start-date', 'change', (e) => {
        // To prevent timezone issues, parse the date string manually as a local date
        const parts = e.target.value.split('-').map(Number);
        const selectedDate = new Date(parts[0], parts[1] - 1, parts[2]);

        const dayOfWeek = selectedDate.getDay(); // Sunday=0, Monday=1, ..., Saturday=6

        // Create a new date object for Monday to avoid changing the selectedDate object
        const monday = new Date(selectedDate);
        
        // Calculate the offset needed to get to the previous Monday
        // If the selected day is Sunday (0), we go back 6 days.
        // If Monday (1), we go back 0 days.
        // If Tuesday (2), we go back 1 day, etc.
        const offset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        monday.setDate(selectedDate.getDate() + offset);

        // Calculate the Sunday of that week by adding 6 days to Monday
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);

        const formatDate = (date) => [date.getFullYear(), ('0' + (date.getMonth() + 1)).slice(-2), ('0' + date.getDate()).slice(-2)].join('-');

        // Update the date pickers to show the correct Monday-Sunday range
        document.getElementById('week-start-date').value = formatDate(monday);
        document.getElementById('week-end-date').value = formatDate(sunday);

        // Now, refresh the table headers and cell locks with the corrected dates
        updateDayDates();
    });

    safeAddEventListener('request-refill-btn', 'click', () => {
        alert('A request has been sent to your administrator to unlock this timesheet.');
    });

    // --- 8. INITIALIZE THE DASHBOARD ---
    await fetchUserData();
    configureSidebar();
    configureApproveLeaves(); // Configure the new section
    initializeTimesheetTable();
    setDefaultWeekDates();

    // **** NEW CODE FOR LEAVE APPROVAL STATUS MODAL ****
    const openLeaveApprovalBtn = document.getElementById('leave-approval-btn');

    if (leaveApprovalModal && openLeaveApprovalBtn) {
        const closeLeaveApprovalBtn = leaveApprovalModal.querySelector('.close-modal');

        openLeaveApprovalBtn.addEventListener('click', () => {
            leaveApprovalModal.style.display = 'block';
            console.log("Fetching employee's leave requests...");
        });

        if (closeLeaveApprovalBtn) {
            closeLeaveApprovalBtn.addEventListener('click', () => {
                leaveApprovalModal.style.display = 'none';
            });
        }
    }
});

