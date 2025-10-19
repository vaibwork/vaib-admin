/* VSOL Admin Panel Script
 * This script manages user accounts for the VSOL application. It allows
 * administrators to register new users using email addresses, automatically
 * generates VSOL IDs and passwords, enables sharing of credentials via WhatsApp,
 * tracks login devices, resets passwords, and deletes users/devices. All data
 * is stored in browser localStorage under the key `vsol_users` so it can be
 * accessed by both the admin panel and the main VSOL application.
 */

// Global user list
const AdminData = {
    users: []
};

// Load users from localStorage
function loadUsers() {
    try {
        const u = localStorage.getItem('vsol_users');
        AdminData.users = u ? JSON.parse(u) : [];
    } catch (err) {
        console.error('Error loading users', err);
        AdminData.users = [];
    }
}

// Save users to localStorage
function saveUsers() {
    localStorage.setItem('vsol_users', JSON.stringify(AdminData.users));
}

// Generate a new VSOL user ID
function generateUserId() {
    let max = 0;
    AdminData.users.forEach(u => {
        const num = parseInt((u.id || '').replace('VSOLU', ''));
        if (!isNaN(num) && num > max) max = num;
    });
    return 'VSOLU' + (max + 1).toString().padStart(3, '0');
}

// Generate a random 8‑character password
function generatePassword(length = 8) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let pwd = '';
    for (let i = 0; i < length; i++) {
        pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pwd;
}

// Render user table
function renderUsers() {
    const tbody = document.querySelector('#users-table tbody');
    tbody.innerHTML = '';
    AdminData.users.forEach((user, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${user.email}</td>` +
            `<td>${user.id}</td>` +
            `<td>${user.devices ? user.devices.length : 0}</td>` +
            `<td>` +
                `<button class="primary-btn small" data-action="share" data-index="${idx}">Share</button> ` +
                `<button class="primary-btn small" data-action="view" data-index="${idx}">View</button> ` +
                `<button class="primary-btn small" data-action="reset" data-index="${idx}">Reset&nbsp;Password</button> ` +
                `<button class="primary-btn small" data-action="delete" data-index="${idx}" style="background:#e53935;">Delete</button>` +
            `</td>`;
        tbody.appendChild(tr);
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'share') {
                shareCredentials(idx);
            } else if (action === 'view') {
                showUserDevices(idx);
            } else if (action === 'reset') {
                resetPassword(idx);
            } else if (action === 'delete') {
                deleteUser(idx);
            }
        });
    });
}

// Show modal with given HTML content
function openModal(content) {
    const modal = document.getElementById('modal');
    const modalContent = document.getElementById('modal-content');
    modalContent.innerHTML = content;
    modal.style.display = 'flex';
}

// Close modal
function closeModal() {
    const modal = document.getElementById('modal');
    modal.style.display = 'none';
    document.getElementById('modal-content').innerHTML = '';
}

// Add new user form
function showAddUserForm() {
    const formHTML = `
        <h3>Add User</h3>
        <form id="add-user-form">
            <label>Email</label>
            <input type="email" id="user-email" required>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">Create User</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    document.getElementById('add-user-form').addEventListener('submit', e => {
        e.preventDefault();
        const email = document.getElementById('user-email').value.trim();
        if (!email) {
            alert('Email is required');
            return;
        }
        // ensure not duplicate
        if (AdminData.users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
            alert('A user with this email already exists');
            return;
        }
        const id = generateUserId();
        const password = generatePassword();
        const user = {
            email: email,
            id: id,
            password: password,
            devices: []
        };
        AdminData.users.push(user);
        saveUsers();
        renderUsers();
        closeModal();
        alert('User created successfully. ID: ' + id + ', Password: ' + password);
    });
}

// Share credentials via WhatsApp
function shareCredentials(index) {
    const user = AdminData.users[index];
    const phone = prompt('Enter recipient WhatsApp number with country code (e.g., 91XXXXXXXXXX):');
    if (!phone) return;
    let message = `Your VSOL credentials:\nEmail: ${user.email}\nVSOL ID: ${user.id}\nPassword: ${user.password}`;
    const url = 'https://wa.me/' + encodeURIComponent(phone) + '?text=' + encodeURIComponent(message);
    window.open(url, '_blank');
}

// Show user devices and allow removal
function showUserDevices(index) {
    const user = AdminData.users[index];
    let devicesHTML = '';
    if (user.devices && user.devices.length > 0) {
        devicesHTML = `<table style="width:100%;border-collapse:collapse;margin-top:0.5rem;"><thead><tr><th>Device Name</th><th>Login Time</th><th>Action</th></tr></thead><tbody>`;
        user.devices.forEach((dev, dIdx) => {
            devicesHTML += `<tr><td>${dev.name}</td><td>${new Date(dev.loginTime).toLocaleString()}</td>` +
                `<td><button class="primary-btn small" data-action="remove" data-device="${dIdx}">Remove</button></td></tr>`;
        });
        devicesHTML += '</tbody></table>';
    } else {
        devicesHTML = '<p>No devices logged in for this user.</p>';
    }
    const html = `
        <h3>User Details</h3>
        <p><strong>Email:</strong> ${user.email}</p>
        <p><strong>VSOL ID:</strong> ${user.id}</p>
        <p><strong>Password:</strong> ${user.password}</p>
        <h4>Devices</h4>
        ${devicesHTML}
        <div style="text-align:right;margin-top:1rem;">
            <button class="primary-btn" id="close-modal">Close</button>
        </div>
    `;
    openModal(html);
    // Device removal
    document.querySelectorAll('#modal-content button[data-action="remove"]').forEach(btn => {
        const dIdx = parseInt(btn.getAttribute('data-device'));
        btn.addEventListener('click', () => {
            if (confirm('Remove this device?')) {
                user.devices.splice(dIdx, 1);
                saveUsers();
                closeModal();
                renderUsers();
            }
        });
    });
    document.getElementById('close-modal').addEventListener('click', closeModal);
}

// Reset user password
function resetPassword(index) {
    const user = AdminData.users[index];
    const formHTML = `
        <h3>Reset Password</h3>
        <p>VSOL ID: ${user.id}</p>
        <form id="reset-form">
            <label>New Password</label>
            <input type="text" id="new-password" required>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">Save</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    document.getElementById('reset-form').addEventListener('submit', e => {
        e.preventDefault();
        const newPwd = document.getElementById('new-password').value.trim();
        if (!newPwd) {
            alert('Password cannot be empty');
            return;
        }
        user.password = newPwd;
        saveUsers();
        renderUsers();
        closeModal();
        alert('Password updated successfully');
    });
}

// Delete user
function deleteUser(index) {
    if (confirm('Delete this user and all associated devices?')) {
        AdminData.users.splice(index, 1);
        saveUsers();
        renderUsers();
    }
}

// Attach event to Add User button
function attachHandlers() {
    document.getElementById('add-user-btn').addEventListener('click', showAddUserForm);
}

// Initial load
document.addEventListener('DOMContentLoaded', () => {
    loadUsers();
    renderUsers();
    attachHandlers();
});