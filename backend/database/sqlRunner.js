import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Executes schema.sql followed by seed.sql on a connection with multipleStatements enabled.
 */
export async function runSchemaAndSeed(connection) {
  const schemaSql = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
  await connection.query(schemaSql);
  console.log('[Database] schema.sql imported successfully.');

  const seedSql = await fs.readFile(path.join(__dirname, 'seed.sql'), 'utf8');
  await connection.query(seedSql);
  console.log('[Database] seed.sql imported successfully.');
}
