/**
 * Jest Setup File
 * Configures optional integration test database probing.
 */

require('dotenv').config();

const mysql = require('mysql2/promise');

global.__DB_AVAILABLE__ = false;

async function setupDatabase() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'campus_matrix',
      port: parseInt(process.env.DB_PORT || '3306', 10),
    });

    await connection.ping();
    await connection.end();
    global.__DB_AVAILABLE__ = true;
    return true;
  } catch (error) {
    global.__DB_AVAILABLE__ = false;
    return false;
  }
}

beforeAll(async () => {
  const dbAvailable = await setupDatabase();
  if (!dbAvailable && process.env.RUN_INTEGRATION_TESTS === 'true') {
    // eslint-disable-next-line no-console
    console.warn('Integration tests requested, but database is not reachable.');
  }
}, 30000); // 30 second timeout for database connection check
