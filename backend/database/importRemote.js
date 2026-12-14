import mysql from 'mysql2/promise';
import { runSchemaAndSeed } from './sqlRunner.js';

/**
 * Imports schema.sql and seed.sql into a target MySQL database via connection URI.
 * Usage: node database/importRemote.js "mysql://user:pass@host:port/dbname"
 */
async function importDatabase() {
  const connectionUri = process.argv[2] || process.env.MYSQL_PUBLIC_URL;
  if (!connectionUri) {
    console.error('Usage: node database/importRemote.js "mysql://user:password@host:port/database"');
    process.exit(1);
  }

  let parsed;
  try {
    parsed = new URL(connectionUri);
  } catch {
    console.error('[Import] Invalid MySQL connection URL.');
    process.exit(1);
  }

  const sslRequired =
    process.env.DB_SSL === 'true' ||
    parsed.searchParams.get('ssl-mode') === 'REQUIRED';

  const connection = await mysql.createConnection({
    host: parsed.hostname,
    port: Number(parsed.port) || 3306,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, ''),
    multipleStatements: true,
    ...(sslRequired && { ssl: { rejectUnauthorized: false } })
  });

  try {
    console.log(`[Import] Connected to ${parsed.hostname}:${parsed.port || 3306}/${parsed.pathname.replace(/^\//, '')}`);

    await runSchemaAndSeed(connection);

    const [tables] = await connection.query('SHOW TABLES');
    const [[courseRow]] = await connection.query('SELECT COUNT(*) AS count FROM courses');
    const [[userRow]] = await connection.query('SELECT COUNT(*) AS count FROM users');

    console.log(`[Import] Verified: ${tables.length} tables, ${courseRow.count} courses, ${userRow.count} users.`);
  } finally {
    await connection.end();
  }
}

importDatabase().catch((err) => {
  console.error('[Import] Failed:', err.message);
  process.exit(1);
});
