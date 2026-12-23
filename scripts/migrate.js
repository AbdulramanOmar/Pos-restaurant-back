const savedUrl = process.env.DATABASE_URL;
require('../src/config/env')();
if (savedUrl) process.env.DATABASE_URL = savedUrl;
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function runMigrations() {
  const client = await pool.connect();
  try {
    console.log('[MIGRATE] Starting database migrations...');
    
    // 1. Create migrations tracking table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // 2. Read migration files
    const migrationsDir = path.join(__dirname, '../sql/migrations');
    const files = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort();

    // 3. Get already applied migrations
    const { rows } = await client.query('SELECT version FROM schema_migrations');
    const appliedMigrations = new Set(rows.map(row => row.version));

    let migrationsRan = 0;

    // 4. Run pending migrations
    for (const file of files) {
      if (!appliedMigrations.has(file)) {
        console.log(`[MIGRATE] Applying migration: ${file}`);
        const filePath = path.join(migrationsDir, file);
        const sql = fs.readFileSync(filePath, 'utf8');

        // Run in transaction
        await client.query('BEGIN');
        try {
          await client.query(sql);
          await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
          await client.query('COMMIT');
          console.log(`[MIGRATE] Applied successfully: ${file}`);
          migrationsRan++;
        } catch (error) {
          await client.query('ROLLBACK');
          console.error(`[MIGRATE] Error applying migration ${file}:`, error);
          throw error;
        }
      }
    }

    if (migrationsRan === 0) {
      console.log('[MIGRATE] Database is already up to date. No new migrations.');
    } else {
      console.log(`[MIGRATE] Migrations completed. Total applied: ${migrationsRan}`);
    }

  } catch (err) {
    console.error('[MIGRATE] Migration runner failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations();
