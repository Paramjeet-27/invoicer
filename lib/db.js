const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Ensure DB file exists in User Data (Production) or Project Root (Dev/Scripts)
const isDev = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;
const dbPath = isDev
    ? path.join(__dirname, '..', 'database.sqlite')
    : path.join(process.resourcesPath || '.', 'database.sqlite');

const db = new Database(dbPath, { verbose: console.log });

// Initialize Schema
function initDB() {
    // 1. Business Profile
    db.exec(`
        CREATE TABLE IF NOT EXISTS business_profile (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            company_name TEXT NOT NULL,
            company_address TEXT,
            state TEXT,
            company_gstin TEXT,
            phone TEXT,
            email TEXT,
            website TEXT,
            bank_name TEXT,
            account_number TEXT,
            ifsc_code TEXT,
            branch_name TEXT,
            logo_path TEXT,
            terms_conditions TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // 2. Clients
    db.exec(`
        CREATE TABLE IF NOT EXISTS clients (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            address TEXT,
            gstin TEXT,
            state_code TEXT,
            phone TEXT,
            aliases TEXT,
            is_active INTEGER DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // 3. Products
    db.exec(`
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            hsn_code TEXT,
            sgst REAL,
            cgst REAL,
            igst REAL,
            unit TEXT,
            price REAL DEFAULT 0,
            category TEXT,
            aliases TEXT,
            is_active INTEGER DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // 4. Invoices
    db.exec(`
        CREATE TABLE IF NOT EXISTS invoices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            invoice_number INTEGER UNIQUE NOT NULL,
            date TEXT NOT NULL,
            client_id INTEGER,
            client_name TEXT NOT NULL,
            client_address TEXT,
            client_gstin TEXT,
            client_state_code TEXT,
            items TEXT NOT NULL,
            subtotal REAL DEFAULT 0,
            total_tax REAL DEFAULT 0,
            grand_total REAL DEFAULT 0,
            status TEXT DEFAULT 'pending',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // 5. Command Logs (Technical)
    db.exec(`
        CREATE TABLE IF NOT EXISTS command_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            raw_speech TEXT,
            interpreted_intent TEXT,
            confidence REAL,
            success BOOLEAN,
            error_message TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // 6. Users (Auth)
    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT DEFAULT 'admin',
            is_active INTEGER DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // 7. Audit Logs (Business)
    db.exec(`
        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            action_type TEXT NOT NULL,
            target_table TEXT,
            target_id INTEGER,
            old_value TEXT,
            new_value TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // --- AUTO-IMPORT LOGIC ---

    // Auto-import Products
    const productCount = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
    if (productCount === 0) {
        console.log('Products table empty. Starting auto-import...');
        try {
            const csvPath = path.join(__dirname, '..', 'dataCSVs', 'products.csv');
            if (fs.existsSync(csvPath)) {
                const content = fs.readFileSync(csvPath, 'utf-8');
                const lines = content.split('\n');
                const headers = lines[0].split(',').map(h => h.trim());
                
                const data = lines.slice(1).filter(line => line.trim()).map(line => {
                    const values = [];
                    let current = '';
                    let inQuotes = false;
                    for (let i = 0; i < line.length; i++) {
                        if (line[i] === '"') inQuotes = !inQuotes;
                        else if (line[i] === ',' && !inQuotes) {
                            values.push(current.trim());
                            current = '';
                        } else {
                            current += line[i];
                        }
                    }
                    values.push(current.trim());
                    const obj = {};
                    headers.forEach((h, i) => obj[h] = values[i]);
                    return obj;
                });

                const insert = db.prepare(`
                    INSERT INTO products (name, hsn_code, sgst, cgst, igst, unit, price, category, aliases)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                `);

                const transaction = db.transaction((items) => {
                    for (const item of items) {
                        const code = item['product_code'];
                        const name = item['item_name'] || '';
                        const aliases = JSON.stringify([name.toLowerCase(), (code || '').toLowerCase()]);
                        insert.run(
                            name,
                            item['HSN'],
                            parseFloat(item['SGST']?.replace('%', '') || 0),
                            parseFloat(item['CGST']?.replace('%', '') || 0),
                            parseFloat(item['IGST']?.replace('%', '') || 0),
                            item['per'],
                            parseFloat(item['price'] || 0),
                            item['Category'],
                            aliases
                        );
                    }
                });
                transaction(data);
                console.log(`Successfully imported ${data.length} products.`);
            }
        } catch (err) {
            console.error('Failed to import products:', err);
        }
    }

    // Auto-import Clients
    const clientCount = db.prepare('SELECT COUNT(*) as count FROM clients').get().count;
    if (clientCount === 0) {
        console.log('Clients table empty. Starting auto-import...');
        try {
            const csvPath = path.join(__dirname, '..', 'dataCSVs', 'clients.csv');
            if (fs.existsSync(csvPath)) {
                const content = fs.readFileSync(csvPath, 'utf-8');
                const lines = content.split('\n');
                const headers = lines[0].split(',').map(h => h.trim());
                
                const data = lines.slice(1).filter(line => line.trim()).map(line => {
                    const values = [];
                    let current = '';
                    let inQuotes = false;
                    for (let i = 0; i < line.length; i++) {
                        if (line[i] === '"') inQuotes = !inQuotes;
                        else if (line[i] === ',' && !inQuotes) {
                            values.push(current.trim());
                            current = '';
                        } else {
                            current += line[i];
                        }
                    }
                    values.push(current.trim());
                    const obj = {};
                    headers.forEach((h, i) => obj[h] = (values[i] || '').trim());
                    return obj;
                });

                const insert = db.prepare(`
                    INSERT INTO clients (name, address, gstin, state_code, phone, aliases)
                    VALUES (?, ?, ?, ?, ?, ?)
                `);

                const transaction = db.transaction((items) => {
                    const skipWords = new Set(['resorts', 'resort', 'hotel', 'dhaba', 'restaurant', 'plaza', 'suites', 'suite', 'club', 'bar', 'enterprises', 'ltd', 'pvt', 'co', 'inn', 'mc', 'department', 'provision', 'store', 'associates', 'infra', 'international', 'industrial', 'industries', 'logistics', 'hospital', 'service', 'station', 'center', 'centre']);

                    for (const item of items) {
                        const name = item['Name'] || '';
                        let aliases = [name.toLowerCase()];
                        
                        // Smart Keywords: Split by space/dots/dashes and filter out generic words
                        const keywords = name.toLowerCase()
                            .split(/[\s..&/-]+/)
                            .filter(k => k.length > 2 && !skipWords.has(k));
                        
                        aliases = [...new Set([...aliases, ...keywords])];

                        insert.run(
                            name,
                            item['Address'],
                            item['GSTIN'],
                            item['State and Code'],
                            null, // Phone not in CSV
                            JSON.stringify(aliases)
                        );
                    }
                });
                transaction(data);
                console.log(`Successfully imported ${data.length} clients.`);
            }
        } catch (err) {
            console.error('Failed to import clients:', err);
        }
    }
    console.log('Database Initialized at', dbPath);
}

module.exports = { db, initDB };
