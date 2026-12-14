import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'elearning_platform',
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  ...(process.env.DB_SSL === 'true' && {
    ssl: {
      rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false'
    }
  })
});

export async function ensureSchemaUpdates() {
  const [cols] = await pool.query(`SHOW COLUMNS FROM users LIKE 'status'`);
  if (cols.length === 0) {
    await pool.query(
      `ALTER TABLE users ADD COLUMN status ENUM('active', 'inactive') NOT NULL DEFAULT 'active' AFTER bio`
    );
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS instructor_requests (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      expertise VARCHAR(200) NULL,
      motivation TEXT NULL,
      status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      reviewed_at DATETIME NULL,
      CONSTRAINT fk_instructor_requests_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS content_reports (
      id INT AUTO_INCREMENT PRIMARY KEY,
      course_id INT NOT NULL,
      lesson_id INT NULL,
      user_id INT NULL,
      reason VARCHAR(255) NOT NULL,
      status ENUM('open', 'resolved', 'dismissed') NOT NULL DEFAULT 'open',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      resolved_at DATETIME NULL,
      CONSTRAINT fk_reports_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      CONSTRAINT fk_reports_lesson FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE SET NULL,
      CONSTRAINT fk_reports_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [evCols] = await pool.query(`SHOW COLUMNS FROM users LIKE 'email_verified'`);
  if (evCols.length === 0) {
    await pool.query(
      `ALTER TABLE users
       ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT FALSE AFTER status,
       ADD COLUMN email_verified_at DATETIME NULL AFTER email_verified`
    );
    // Preserve access for already-existing seeded/legacy accounts
    await pool.query(
      `UPDATE users SET email_verified = TRUE, email_verified_at = NOW() WHERE email_verified = FALSE`
    );
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS email_verifications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      token_hash VARCHAR(255) NOT NULL,
      expires_at DATETIME NOT NULL,
      verified_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_email_verifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

export async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log(`[Database] Successfully connected to MySQL database: ${process.env.DB_NAME || 'elearning_platform'}`);
    connection.release();
    await ensureSchemaUpdates();
    return true;
  } catch (error) {
    console.error('[Database] Connection failed:', error.message);
    return false;
  }
}

export default pool;
