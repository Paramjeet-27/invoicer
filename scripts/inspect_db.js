const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Try to find the DB in common locations
const potentialPaths = [
    path.join(__dirname, '../database.sqlite'), // Project root (dev) preferred
    path.join(__dirname, '../node_modules/electron/dist/resources/database.sqlite') // Fallback
];

let dbPath = potentialPaths.find(p => fs.existsSync(p));

if (!dbPath) {
    console.error("❌ Could not find database.sqlite in known locations:");
    potentialPaths.forEach(p => console.error("   - " + p));
    process.exit(1);
}

console.log(`\n📂 Opening Database: ${dbPath}\n`);

const db = new Database(dbPath);

console.log("--- 📦 Products ---");
const products = db.prepare('SELECT * FROM products').all();
if (products.length === 0) console.log("No products found.");
products.forEach(p => {
    console.log(`[${p.id}] ${p.name} | ₹${p.price} | Stock: ${p.stock}`);
});

console.log("\n--- 👥 Users ---");
const users = db.prepare('SELECT * FROM users').all();
if (users.length === 0) console.log("No users enrolled.");
users.forEach(u => {
    console.log(`[${u.id}] ${u.name} (Role: ${u.role})`);
});
