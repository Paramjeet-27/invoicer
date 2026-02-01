const fs = require('fs');
const path = require('path');
const { db, initDB } = require('../lib/db');

// Initialize the database with new schema
initDB();

function parseCSV(filePath) {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');
    const headers = lines[0].split(',');
    
    return lines.slice(1).filter(line => line.trim()).map(line => {
        // Handle commas inside quotes properly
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
        headers.forEach((header, index) => {
            obj[header.trim()] = values[index];
        });
        return obj;
    });
}

function importProducts() {
    console.log('Importing products...');
    const products = parseCSV(path.join(__dirname, '../dataCSVs/products.csv'));
    
    const insert = db.prepare(`
        INSERT INTO products (product_code, name, hsn_code, sgst, cgst, igst, unit, category)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const transaction = db.transaction((items) => {
        for (const item of items) {
            insert.run(
                item['product_code'],
                item['item_name'],
                item['HSN'],
                item['SGST'],
                item['CGST'],
                item['IGST'],
                item['per'],
                item['Category']
            );
        }
    });

    transaction(products);
    console.log(`Successfully imported ${products.length} products.`);
}

function importClients() {
    console.log('Importing clients...');
    const clients = parseCSV(path.join(__dirname, '../dataCSVs/clients.csv'));
    
    const insert = db.prepare(`
        INSERT INTO users (name, address, gstin, state_code, role)
        VALUES (?, ?, ?, ?, ?)
    `);

    const transaction = db.transaction((items) => {
        for (const item of items) {
            insert.run(
                item['Name'],
                item['Address'],
                item['GSTIN'],
                item['State and Code'],
                'client'
            );
        }
    });

    transaction(clients);
    console.log(`Successfully imported ${clients.length} clients.`);
}

try {
    importProducts();
    importClients();
    console.log('Data import completed successfully!');
} catch (error) {
    console.error('Error importing data:', error);
} finally {
    db.close();
}
