import { pool } from './config/db.js';

async function check() {
  try {
    const r = await pool.query('SELECT * FROM orders ORDER BY id DESC LIMIT 5');
    console.log('columns:', r.fields.map((f) => f.name).join(', '));
    console.log(r.rows);
  } catch (error) {
    console.error(error);
  } finally {
    await pool.end();
  }
}

check();