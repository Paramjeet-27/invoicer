# Finalized Database Schema

Based on the "Functionality First" approach and the provided business data, here is the finalized SQL schema for the SQLite database.

## 1. Business Profile Table (`business_profile`)

Stores your company's identity and banking details. Forces a single-row constraint.

```sql
CREATE TABLE business_profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    company_name TEXT NOT NULL,
    company_address TEXT,
    state TEXT,                         -- e.g., "Punjab"
    company_gstin TEXT,
    phone TEXT,
    email TEXT,
    website TEXT,

    -- Bank Details
    bank_name TEXT,
    account_number TEXT,
    ifsc_code TEXT,
    branch_name TEXT,

    -- Customization
    logo_path TEXT,
    terms_conditions TEXT,               -- JSON array of strings ["Term 1", "Term 2"]

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 2. Clients Table (`clients`)

Stores information about customers for auto-filling and tax calculation.

```sql
CREATE TABLE clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,         -- e.g., "Flyover Resorts"
    address TEXT,               -- Billing address
    gstin TEXT,                 -- Client's GST Number
    state_code TEXT,            -- e.g., "Punjab - 03"
    phone TEXT,                 -- Contact info
    aliases TEXT,                       -- JSON array for variations
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 3. Products Table (`products`)

Stores the catalog of goods with their tax and HSN details.

```sql
CREATE TABLE products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,         -- Full Name (e.g., "Dishwash Gel")
    hsn_code TEXT,              -- Indian HSN Code (e.g., "3402")
    sgst REAL,                  -- State Tax % (e.g., 9.0)
    cgst REAL,                  -- Central Tax % (e.g., 9.0)
    igst REAL,                  -- Integrated Tax % (e.g., 18.0)
    unit TEXT,                  -- ltr, pcs, kg, etc.
    price REAL DEFAULT 0.0,     -- Default selling price
    category TEXT,              -- Chemical vs Non-Chemical
    aliases TEXT,                       -- JSON array
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 4. Invoices Table (`invoices`)

Stores the header and line items of an invoice in a single table for performance and simplicity.

```sql
CREATE TABLE invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_number INTEGER UNIQUE NOT NULL,
    date TEXT NOT NULL,

    -- Client Snapshot
    client_id INTEGER,
    client_name TEXT NOT NULL,
    client_address TEXT,
    client_gstin TEXT,
    client_state_code TEXT,

    -- Line Items Snapshot
    items TEXT NOT NULL,                 -- JSON array

    -- Reporting Totals
    subtotal REAL DEFAULT 0,
    total_tax REAL DEFAULT 0,
    grand_total REAL DEFAULT 0,

    status TEXT DEFAULT 'pending',

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 5. Command Logs Table (`command_logs`)

Tracks voice interactions for debugging and system improvement.

```sql
CREATE TABLE command_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    raw_speech TEXT,
    interpreted_intent TEXT,             -- JSON representing the parsed command
    confidence REAL,
    success BOOLEAN,
    error_message TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 6. Users Table (`users`)

Stores credentials for accessing the Admin Panel.

```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,         -- Hashed for security
    role TEXT DEFAULT 'admin',           -- 'admin', 'master'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## Technical Implications

- **Security**: The Admin Panel is protected by a Login screen. The "Master Password" will be stored as a special user record.
- **Timestamps**: All tables now include `created_at` and `updated_at` to provide a full audit trail.
- **Terms & Conditions**: Storing as a JSON array allows for clean, multi-point formatting on the PDF.
- **Single Profile**: `business_profile` is restricted to one row to prevent configuration conflicts.
- **Snapshotting**: Invoices continue to snapshot all critical data (client info and item details) to ensure historical bills remain accurate.
