const fs = require('fs');
const path = require('path');
const { db, initDB } = require('../lib/db');

// Initialize the database (this will create the products table)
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
        INSERT INTO products (product_code, name, hsn_code, sgst, cgst, igst, unit, category, price)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const transaction = db.transaction((items) => {
        for (const item of items) {
            // Remove % and convert to REAL for tax rates
            const sgst = parseFloat(item['SGST'].replace('%', ''));
            const cgst = parseFloat(item['CGST'].replace('%', ''));
            const igst = parseFloat(item['IGST'].replace('%', ''));
            const price = parseFloat(item['price']);

            insert.run(
                item['product_code'],
                item['item_name'],
                item['HSN'],
                sgst,
                cgst,
                igst,
                item['per'],
                item['Category'],
                price
            );
        }
    });

    transaction(products);
    console.log(`Successfully imported ${products.length} products.`);
}

try {
    importProducts();
    console.log('Product import completed successfully!');
} catch (error) {
    console.error('Error importing products:', error);
} finally {
    db.close();
}
