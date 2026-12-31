import { pool } from './config/db.js';
import { redisClient } from './config/redis.js';

async function seed() {
  try {
    await pool.query(`
      INSERT INTO menu_items (name, category, price) VALUES
      ('Cold Coffee', 'beverages', 120),
      ('Lemon Ice Tea', 'beverages', 90),
      ('Farmhouse Pizza', 'pizzas', 429),
      ('Paneer Pizza', 'pizzas', 399),
      ('Brownie', 'desserts', 150),
      ('Black Forest Cake', 'desserts', 180)
    `);

    await redisClient.connect();
    await redisClient.del([
      'cache:menu:category:beverages',
      'cache:menu:category:pizzas',
      'cache:menu:category:desserts',
    ]);
    await redisClient.quit();
    console.log('Menu added and cache cleared');
  } catch (error) {
    console.error(error);
  } finally {
    await pool.end();
  }
}

seed();