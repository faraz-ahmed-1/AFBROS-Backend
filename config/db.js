require("dotenv").config();

const mysql = require("mysql2");

// ======================================================
// DATABASE CONNECTION POOL
// ======================================================

const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
        rejectUnauthorized: false
    },
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
});

// ======================================================
// QUERY PROMISE
// ======================================================

const queryAsync = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.query(sql, params, (err, result) => {
            if (err) {
                reject(err);
                return;
            }
            resolve(result);
        });
    });
};

// ======================================================
// CHECK COLUMN & ENSURE COLUMN
// ======================================================

const columnExists = async (tableName, columnName) => {
    const rows = await queryAsync(
        `SHOW COLUMNS FROM \`${tableName}\` LIKE ?`,
        [columnName]
    );
    return rows.length > 0;
};

const ensureColumn = async (tableName, columnName, definition) => {
    const exists = await columnExists(tableName, columnName);
    if (exists) return;

    await queryAsync(
        `ALTER TABLE \`${tableName}\` ADD COLUMN \`${columnName}\` ${definition}`
    );
    console.log(`Created ${tableName}.${columnName}`);
};

// ======================================================
// INITIALIZE TABLES
// ======================================================

const initializeTables = async () => {
    await queryAsync(`
        CREATE TABLE IF NOT EXISTS pending_donations (
            id INT AUTO_INCREMENT PRIMARY KEY,
            full_name VARCHAR(255) NOT NULL,
            phone VARCHAR(50) NOT NULL,
            email VARCHAR(255) NULL,
            account_title VARCHAR(255) NULL,
            trx_id VARCHAR(120) NULL,
            amount DECIMAL(12, 2) NOT NULL,
            transaction_date DATE NOT NULL,
            transaction_time TIME NULL,
            status ENUM('pending', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
            decision_at DATETIME NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await ensureColumn("pending_donations", "email", "VARCHAR(255) NULL AFTER phone");
    await ensureColumn("pending_donations", "account_title", "VARCHAR(255) NULL AFTER email");
    await ensureColumn(
        "pending_donations",
        "status",
        `ENUM('pending', 'accepted', 'rejected') NOT NULL DEFAULT 'pending'`
    );
    await ensureColumn("pending_donations", "decision_at", "DATETIME NULL");

    if (await columnExists("pending_donations", "trx_id")) {
        await queryAsync(`ALTER TABLE pending_donations MODIFY COLUMN trx_id VARCHAR(120) NULL`);
    }

    if (await columnExists("pending_donations", "transaction_time")) {
        await queryAsync(`ALTER TABLE pending_donations MODIFY COLUMN transaction_time TIME NULL`);
    }

    await queryAsync(`
        CREATE TABLE IF NOT EXISTS donor_profiles (
            id INT AUTO_INCREMENT PRIMARY KEY,
            full_name VARCHAR(255) NOT NULL,
            phone VARCHAR(50) NOT NULL,
            email VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uq_donor_phone (phone),
            UNIQUE KEY uq_donor_email (email)
        )
    `);

    await queryAsync(`
        CREATE TABLE IF NOT EXISTS donor_update_otps (
            id INT AUTO_INCREMENT PRIMARY KEY,
            donor_id INT NOT NULL,
            new_full_name VARCHAR(255) NULL,
            new_phone VARCHAR(50) NULL,
            new_email VARCHAR(255) NULL,
            otp_hash VARCHAR(64) NOT NULL,
            attempts INT NOT NULL DEFAULT 0,
            expires_at DATETIME NOT NULL,
            verified_at DATETIME NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_donor_update_otp
                FOREIGN KEY (donor_id)
                REFERENCES donor_profiles(id)
                ON DELETE CASCADE
        )
    `);

    await ensureColumn("donor_update_otps", "attempts", "INT NOT NULL DEFAULT 0 AFTER otp_hash");

    console.log("AFBROS database tables ready.");
};

// ======================================================
// TEST POOL & INITIALIZE
// ======================================================

(async () => {
    try {
        await queryAsync("SELECT 1");
        console.log("Connected to Aiven MySQL");
        await initializeTables();
    } catch (err) {
        console.error("Database Initialization/Connection Failed:", err.code, err.message);
    }
})();

module.exports = db;
