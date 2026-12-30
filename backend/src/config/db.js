import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { runSchemaAndSeed } from '../../database/sqlRunner.js';

dotenv.config();

function resolveDbConfig() {
  const connectionUrl =
    process.env.MYSQL_URL ||
    process.env.DATABASE_URL ||
    process.env.MYSQL_PUBLIC_URL;

  let urlConfig = {};
  if (connectionUrl) {
    try {
      const parsed = new URL(connectionUrl);
      urlConfig = {
        host: parsed.hostname,
        port: Number(parsed.port) || 3306,
        user: decodeURIComponent(parsed.username),
        password: decodeURIComponent(parsed.password),
        database: parsed.pathname.replace(/^\//, '')
      };
    } catch {
      console.warn('[Database] Warning: Could not parse MYSQL_URL/DATABASE_URL.');
    }
  }

  return {
    host: process.env.DB_HOST || process.env.MYSQLHOST || process.env.MYSQL_HOST || urlConfig.host || 'localhost',
    user: process.env.DB_USER || process.env.MYSQLUSER || process.env.MYSQL_USER || urlConfig.user || 'root',
    password:
      process.env.DB_PASSWORD ??
      process.env.MYSQLPASSWORD ??
      process.env.MYSQL_ROOT_PASSWORD ??
      urlConfig.password ??
      '',
    database:
      process.env.DB_NAME ||
      process.env.MYSQLDATABASE ||
      process.env.MYSQL_DATABASE ||
      urlConfig.database ||
      'elearning_platform',
    port: Number(process.env.DB_PORT || process.env.MYSQLPORT || process.env.MYSQL_PORT || urlConfig.port) || 3306,
    ...(process.env.DB_SSL === 'true' && {
      ssl: {
        rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false'
      }
    })
  };
}

const dbConfig = resolveDbConfig();

function formatDbError(error) {
  if (!error) return 'Unknown error';
  if (Array.isArray(error.errors) && error.errors.length > 0) {
    return error.errors
      .map((e) => [e.code, e.message].filter(Boolean).join(': ') || String(e))
      .join(' | ');
  }
  return [error.code, error.message].filter(Boolean).join(': ') || String(error);
}

export const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
});

async function initializeEmptyDatabase() {
  const [tables] = await pool.query(`SHOW TABLES LIKE 'users'`);
  if (tables.length > 0) {
    return;
  }

  console.log('[Database] Empty database detected. Running initial schema.sql and seed.sql...');
  const initConn = await mysql.createConnection({
    ...dbConfig,
    multipleStatements: true
  });
  try {
    await runSchemaAndSeed(initConn);
  } finally {
    await initConn.end();
  }
}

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

  // Ensure built-in seeded demo accounts can always log in even when EMAIL_REQUIRE_VERIFICATION=true
  await pool.query(
    `UPDATE users
     SET email_verified = TRUE, email_verified_at = COALESCE(email_verified_at, NOW())
     WHERE email LIKE '%@elearning.test' AND email_verified = FALSE`
  );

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

  // Allow persisting optimized Hero background data URLs inside platform_settings
  const [psCol] = await pool.query(
    `SELECT DATA_TYPE FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'platform_settings' AND COLUMN_NAME = 'setting_value'`
  );
  if (psCol.length > 0 && psCol[0].DATA_TYPE?.toLowerCase() === 'text') {
    await pool.query(`ALTER TABLE platform_settings MODIFY COLUMN setting_value MEDIUMTEXT NOT NULL`);
  }

  // Allow long external image URLs and compressed Data URLs in courses.thumbnail_url
  const [thumbCol] = await pool.query(
    `SELECT DATA_TYPE FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courses' AND COLUMN_NAME = 'thumbnail_url'`
  );
  if (thumbCol.length > 0 && thumbCol[0].DATA_TYPE?.toLowerCase() === 'varchar') {
    await pool.query(`ALTER TABLE courses MODIFY COLUMN thumbnail_url MEDIUMTEXT NULL`);
  }

  await pool.query(
    `INSERT IGNORE INTO platform_settings (setting_key, setting_value, setting_group, label, setting_type) VALUES
     ('hero_bg_color', '#080c1c', 'homepage', 'Hero Background Color or Gradient', 'text'),
     ('hero_bg_image', '', 'homepage', 'Hero Background Image URL (optional)', 'url'),
     ('hero_bg_opacity', '55', 'homepage', 'Hero Image Visibility / Opacity (%)', 'number')`
  );

  await pool.query(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(191) NOT NULL,
      subject VARCHAR(191) NOT NULL,
      message TEXT NOT NULL,
      status ENUM('open', 'replied') NOT NULL DEFAULT 'open',
      admin_reply TEXT NULL,
      replied_by INT NULL,
      replied_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [cmStatusCol] = await pool.query(`SHOW COLUMNS FROM contact_messages LIKE 'status'`);
  if (cmStatusCol.length === 0) {
    await pool.query(
      `ALTER TABLE contact_messages
       ADD COLUMN status ENUM('open', 'replied') NOT NULL DEFAULT 'open' AFTER message,
       ADD COLUMN admin_reply TEXT NULL AFTER status,
       ADD COLUMN replied_by INT NULL AFTER admin_reply,
       ADD COLUMN replied_at DATETIME NULL AFTER replied_by`
    );
  }
}

export async function testConnection(retries = process.env.NODE_ENV === 'production' ? 5 : 1) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const connection = await pool.getConnection();
      console.log(`[Database] Successfully connected to MySQL (${dbConfig.host}:${dbConfig.port}/${dbConfig.database})`);
      connection.release();
      await initializeEmptyDatabase();
      await ensureSchemaUpdates();
      return true;
    } catch (error) {
      const details = formatDbError(error);
      console.error(
        `[Database] Connection attempt ${attempt}/${retries} failed (${dbConfig.host}:${dbConfig.port}/${dbConfig.database}): ${details}`
      );
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
  }
  return false;
}

export default pool;
