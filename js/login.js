// js/login.js
document.addEventListener('DOMContentLoaded', function () {

    // --- Helper function to parse JWT to find the role ---
    function parseJwt(token) {
        try {
            // This decodes the payload part of the token
            return JSON.parse(atob(token.split('.')[1]));
        } catch (e) {
            // Returns null if the token is invalid
            return null;
        }
    }

    // --- Re-usable function to display messages ---
    function showMessage(form, message, isError = false) {
        const existingMessage = form.querySelector('.form-message');
        if (existingMessage) existingMessage.remove();

        const messageElement = document.createElement('div');
        messageElement.className = 'form-message';
        messageElement.textContent = message;
        messageElement.style.padding = '10px';
        messageElement.style.marginTop = '15px';
        messageElement.style.borderRadius = '5px';
        messageElement.style.textAlign = 'center';
        messageElement.style.color = '#fff';
        messageElement.style.backgroundColor = isError ? '#e74c3c' : '#2ecc71';

        const submitButton = form.querySelector('.login-btn, .reset-btn');
        form.insertBefore(messageElement, submitButton);
    }

    // --- UNIFIED LOGIN FORM SUBMISSION ---
    const loginForm = document.getElementById('employee-login-form');
    const apiBaseUrl = 'http://localhost:5000/api/auth';

    if (loginForm) {
        loginForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const employeeCode = document.getElementById('employee-code').value;
            const password = document.getElementById('employee-password').value;

            try {
                // Use the correct unified endpoint: /login
                const res = await fetch(`${apiBaseUrl}/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ employeeCode, password }),
                });

                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.msg || 'Login failed');
                }

                // 1. On success, store the token
                localStorage.setItem('token', data.token);

                // 2. Decode the token to find the user's role
                const decodedToken = parseJwt(data.token);
                const userRole = decodedToken?.user?.role;

                // All roles now redirect to the employee dashboard first.
                // The alert for changing password has been removed from here.
                window.location.href = 'dashboard.html';


            } catch (error) {
                showMessage(loginForm, error.message, true);
            }
        });
    }

    // --- Other Functionality (Password Toggle, Modal) ---
    const togglePasswordBtns = document.querySelectorAll('.toggle-password');
    togglePasswordBtns.forEach(btn => {
        btn.addEventListener('click', function () {
            const targetId = this.getAttribute('data-target');
            const passwordInput = document.getElementById(targetId);
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                this.classList.replace('fa-eye', 'fa-eye-slash');
            } else {
                passwordInput.type = 'password';
                this.classList.replace('fa-eye-slash', 'fa-eye');
            }
        });
    });

    const forgotPasswordLinks = document.querySelectorAll('.forgot-password');
    const modal = document.getElementById('forgot-password-modal');
    const closeModalBtn = document.querySelector('.close-modal');

    if (modal) {
        forgotPasswordLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                modal.style.display = 'block';
            });
        });

        closeModalBtn.addEventListener('click', () => { modal.style.display = 'none'; });
        window.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
    }
});
