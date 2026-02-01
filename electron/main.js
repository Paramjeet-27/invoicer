const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');
const bcrypt = require('bcryptjs');

let mainWindow;
let pythonProcess;
const SESSION_FILE = path.join(app.getPath('userData'), 'session.json');
console.log('Session file path:', SESSION_FILE);

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
        },
    });

    // Load Next.js (dev) or build (prod)
    const startUrl = process.env.ELECTRON_START_URL || 'http://localhost:3000';
    mainWindow.loadURL(startUrl);

    mainWindow.on('closed', function () {
        mainWindow = null;
    });
}

// Start Python Sidecar
function startPython() {
    console.log('Starting Python Sidecar...');
    const pythonPath = path.join(__dirname, '../python_sidecar/venv/Scripts/python.exe');
    const scriptPath = path.join(__dirname, '../python_sidecar/main.py');

    pythonProcess = spawn(pythonPath, [scriptPath], {
        cwd: path.join(__dirname, '../python_sidecar')
    });

    pythonProcess.stdout.on('data', (data) => {
        const message = data.toString();
        // console.log(`Python: ${message}`);
        if (mainWindow) {
            mainWindow.webContents.send('voice-data', message);
        }
    });

    ipcMain.on('send-invoice', (event, arg) => {
        console.log('Renderer sent:', arg);
    });

    // Database IPC
    const { db, initDB } = require('../lib/db');
    initDB();

    // Utility: Create Audit Log
    function createAuditLog(userId, actionType, table, targetId, oldVal, newVal) {
        try {
            const stmt = db.prepare(`
                INSERT INTO audit_logs (user_id, action_type, target_table, target_id, old_value, new_value)
                VALUES (?, ?, ?, ?, ?, ?)
            `);
            stmt.run(
                userId || null,
                actionType,
                table,
                targetId,
                oldVal ? JSON.stringify(oldVal) : null,
                newVal ? JSON.stringify(newVal) : null
            );
        } catch (e) {
            console.error('Audit Log Error:', e);
        }
    }

    // Auth & Session IPC
    ipcMain.handle('check-auth-status', () => {
        const userCount = db.prepare('SELECT COUNT(*) as count FROM users WHERE is_active = 1').get().count;
        if (userCount === 0) return { status: 'first_launch' };

        if (fs.existsSync(SESSION_FILE)) {
            try {
                const session = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf-8'));
                return { status: 'logged_in', user: session };
            } catch (e) {
                return { status: 'logged_out' };
            }
        }
        return { status: 'logged_out' };
    });

    ipcMain.handle('login', (event, { username, password }) => {
        // 1. Hardcoded Super Admin Check
        if (username === 'admin' && password === 'admin') {
            const user = { id: 0, username: 'admin', role: 'super_admin' };
            fs.writeFileSync(SESSION_FILE, JSON.stringify(user));
            return { success: true, user };
        }

        // 2. Database User Check
        const user = db.prepare('SELECT * FROM users WHERE username = ? AND is_active = 1').get(username);
        if (user && bcrypt.compareSync(password, user.password_hash)) {
            const sessionUser = { id: user.id, username: user.username, role: user.role };
            fs.writeFileSync(SESSION_FILE, JSON.stringify(sessionUser));
            return { success: true, user: sessionUser };
        }

        return { success: false, message: 'Invalid credentials' };
    });

    ipcMain.handle('logout', () => {
        if (fs.existsSync(SESSION_FILE)) fs.unlinkSync(SESSION_FILE);
        return { success: true };
    });

    ipcMain.handle('create-initial-admin', (event, { username, password, profile }) => {
        const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
        if (userCount > 0) return { success: false, message: 'Admin already exists' };

        const hash = bcrypt.hashSync(password, 10);
        const insertUser = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)');
        const result = insertUser.run(username, hash, 'admin');

        if (profile) {
            const insertProfile = db.prepare(`
                INSERT OR REPLACE INTO business_profile (
                    id, company_name, company_address, state, company_gstin, 
                    phone, email, website, updated_at
                ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            `);
            insertProfile.run(
                profile.company_name,
                profile.company_address || null,
                profile.state || null,
                profile.company_gstin || null,
                profile.phone || null,
                profile.email || null,
                profile.website || null
            );
        }

        const user = { id: result.lastInsertRowid, username, role: 'admin' };
        fs.writeFileSync(SESSION_FILE, JSON.stringify(user));
        return { success: true, user };
    });

    // Products
    ipcMain.handle('get-products', () => {
        return db.prepare('SELECT * FROM products WHERE is_active = 1 ORDER BY name ASC').all();
    });

    ipcMain.handle('add-product', (event, product) => {
        const stmt = db.prepare(`
            INSERT INTO products (name, hsn_code, sgst, cgst, igst, unit, price, category, aliases) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        const result = stmt.run(
            product.name,
            product.hsn_code || null,
            product.sgst || 0,
            product.cgst || 0,
            product.igst || 0,
            product.unit || 'pcs',
            product.price || 0,
            product.category || 'Non Chemical',
            JSON.stringify(product.aliases || [])
        );
        return result;
    });

    ipcMain.handle('delete-product', (event, id, userId) => {
        const oldVal = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
        const result = db.prepare('UPDATE products SET is_active = 0 WHERE id = ?').run(id);
        createAuditLog(userId, 'PRODUCT_DEACTIVATED', 'products', id, oldVal, { is_active: 0 });
        return result;
    });

    // Clients
    ipcMain.handle('get-clients', () => {
        return db.prepare('SELECT * FROM clients WHERE is_active = 1 ORDER BY name ASC').all();
    });

    ipcMain.handle('add-client', (event, client) => {
        const stmt = db.prepare(`
            INSERT INTO clients (name, address, gstin, state_code, aliases)
            VALUES (?, ?, ?, ?, ?)
        `);
        return stmt.run(
            client.name,
            client.address || null,
            client.gstin || null,
            client.state_code || null,
            JSON.stringify(client.aliases || [])
        );
    });

    ipcMain.handle('delete-client', (event, id, userId) => {
        const oldVal = db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
        const result = db.prepare('UPDATE clients SET is_active = 0 WHERE id = ?').run(id);
        createAuditLog(userId, 'CLIENT_DEACTIVATED', 'clients', id, oldVal, { is_active: 0 });
        return result;
    });

    // Invoices
    ipcMain.handle('get-invoices', () => {
        return db.prepare('SELECT * FROM invoices ORDER BY created_at DESC').all();
    });

    ipcMain.handle('delete-invoice', (event, id, userId) => {
        const invoice = db.prepare('SELECT status FROM invoices WHERE id = ?').get(id);
        if (!invoice) return { success: false, message: 'Invoice not found' };
        
        // Fraud Prevention: Only Super Admin (ID 0) can potentially cancel, 
        // but even then we prefer "voiding" over deleting. 
        // For now, hard-block deletion if finalized.
        if (invoice.status === 'finalized' && userId !== 0) {
            return { success: false, message: 'CRITICAL: Finalized invoices cannot be deleted!' };
        }

        const oldVal = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
        const result = db.prepare('DELETE FROM invoices WHERE id = ?').run(id);
        createAuditLog(userId, 'INVOICE_DELETED', 'invoices', id, oldVal, null);
        return { success: true };
    });

    ipcMain.handle('update-invoice-status', (event, id, status, userId) => {
        const invoice = db.prepare('SELECT status FROM invoices WHERE id = ?').get(id);
        if (invoice && invoice.status === 'finalized' && status !== 'finalized' && userId !== 0) {
            return { success: false, message: 'Unauthorized: Finalized invoices are locked.' };
        }
        
        const oldVal = db.prepare('SELECT status FROM invoices WHERE id = ?').get(id);
        const result = db.prepare('UPDATE invoices SET status = ? WHERE id = ?').run(status, id);
        createAuditLog(userId, 'INVOICE_STATUS_CHANGE', 'invoices', id, oldVal, { status });
        return { success: true };
    });

    ipcMain.handle('get-audit-logs', () => {
        return db.prepare(`
            SELECT a.*, u.username 
            FROM audit_logs a 
            LEFT JOIN users u ON a.user_id = u.id 
            ORDER BY a.created_at DESC 
            LIMIT 200
        `).all();
    });

    ipcMain.handle('get-next-invoice-number', () => {
        const row = db.prepare('SELECT MAX(invoice_number) as maxNum FROM invoices').get();
        return (row.maxNum || 0) + 1;
    });

    // Profile
    ipcMain.handle('get-profile', () => {
        return db.prepare('SELECT * FROM business_profile WHERE id = 1').get();
    });

    ipcMain.handle('save-profile', (event, profile, userId) => {
        const oldVal = db.prepare('SELECT * FROM business_profile WHERE id = 1').get();
        const stmt = db.prepare(`
            INSERT OR REPLACE INTO business_profile (
                id, company_name, company_address, state, company_gstin, 
                phone, email, website, bank_name, account_number, 
                ifsc_code, branch_name, logo_path, terms_conditions, updated_at
            ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `);
        const result = stmt.run(
            profile.company_name,
            profile.company_address || null,
            profile.state || null,
            profile.company_gstin || null,
            profile.phone || null,
            profile.email || null,
            profile.website || null,
            profile.bank_name || null,
            profile.account_number || null,
            profile.ifsc_code || null,
            profile.branch_name || null,
            profile.logo_path || null,
            JSON.stringify(profile.terms_conditions || [])
        );
        createAuditLog(userId, 'PROFILE_UPDATE', 'business_profile', 1, oldVal, profile);
        return result;
    });

    // PDF Generation
    const { generateInvoicePDF } = require('../lib/invoice-pdf');
    const { dialog } = require('electron');

    ipcMain.handle('generate-invoice-pdf', async (event, invoiceData) => {
        try {
            // Show save dialog
            const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
                title: 'Save Invoice PDF',
                defaultPath: `Invoice-${invoiceData.invoiceNumber}.pdf`,
                filters: [
                    { name: 'PDF Files', extensions: ['pdf'] }
                ]
            });

            if (canceled || !filePath) {
                return { success: false, canceled: true };
            }

            // Generate PDF
            await generateInvoicePDF(invoiceData, filePath);

            return { success: true, filePath };
        } catch (error) {
            console.error('PDF Generation Error:', error);
            return { success: false, error: error.message };
        }
    });

    pythonProcess.stderr.on('data', (data) => {
        console.error(`Python Error: ${data}`);
    });
}

app.on('ready', () => {
    startPython();
    createWindow();
});

app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') {
        if (pythonProcess) pythonProcess.kill();
        app.quit();
    }
});

app.on('activate', function () {
    if (mainWindow === null) {
        createWindow();
    }
});
