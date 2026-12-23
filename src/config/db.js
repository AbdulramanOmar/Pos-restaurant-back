const { Pool } = require('pg');

const MAX_RETRIES = 15;
const RETRY_DELAY_MS = 4000;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

if (!process.env.DATABASE_URL) {
  console.error('[DB] FATAL: DATABASE_URL is not set. Check C:\\ProgramData\\RestaurantPOS\\config\\.env');
}

pool.on('error', (err) => {
  console.error('[DB] Unexpected error on idle database client:', err);
});

pool.on('connect', () => {
  console.log('[DB] Database client connected successfully');
});

/**
 * Attempts database connection with automatic retries.
 * Used during startup to ensure PostgreSQL is ready.
 */
async function connectWithRetry() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL is not set. Ensure C:\\ProgramData\\RestaurantPOS\\config\\.env exists and run repair_install.bat as Administrator.'
    );
  }

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const client = await pool.connect();
      client.release();
      console.log('[DB] Database connection verified');
      return true;
    } catch (err) {
      const errorMsg = err.message || (err.errors && err.errors.map(e => `${e.address}:${e.port} ${e.code}`).join('; ')) || String(err);
      console.error(`[DB] Connection attempt ${attempt}/${MAX_RETRIES} failed: ${errorMsg}`);
      if (attempt < MAX_RETRIES) {
        console.log(`[DB] Retrying in ${RETRY_DELAY_MS / 1000} seconds...`);
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
      } else {
        console.error('[DB] Failed to connect to database after all retries');
        throw err;
      }
    }
  }
}

module.exports = pool;
module.exports.connectWithRetry = connectWithRetry;
