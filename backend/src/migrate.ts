import { pool } from './config/db.js';

async function migrate() {
  try {
    await pool.query(`
      ALTER TABLE orders
        ALTER COLUMN price DROP NOT NULL,
        ADD COLUMN IF NOT EXISTS table_number INT,
        ADD COLUMN IF NOT EXISTS status VARCHAR(30) DEFAULT 'PENDING',
        ADD COLUMN IF NOT EXISTS items JSONB
    `);
    console.log('orders table updated');
  } catch (error) {
    console.error(error);
  } finally {
    await pool.end();
  }
}

migrate();