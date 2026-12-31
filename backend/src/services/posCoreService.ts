import { pool } from '../config/db.js';
import { redisClient } from '../config/redis.js';

export async function getNextOrderNumber(): Promise<number> {
  return redisClient.incr('pos:order_counter');
}

export async function updateTableMeta(tableNumber: number, status: string, capacity: number) {
  const key = `table:${tableNumber}:meta`;
  await redisClient.hSet(key, {
    status,
    capacity: capacity.toString(),
    lastUpdated: new Date().toISOString(),
  });
}

export async function logRecentActivity(activity: string) {
  const key = 'restaurant:activity_logs';
  await redisClient.lPush(
    key,
    JSON.stringify({ activity, timestamp: new Date().toISOString() })
  );
  await redisClient.lTrim(key, 0, 49);
}

export async function getRecentActivities(limit: number = 10) {
  const key = 'restaurant:activity_logs';
  const rawLogs = await redisClient.lRange(key, 0, limit - 1);
  return rawLogs.map((log) => JSON.parse(log));
}

export async function getMenuByCategory(category: string) {
  const normalizedCategory = category.toLowerCase();
  const cacheKey = `cache:menu:category:${normalizedCategory}`;
  const cached = await redisClient.get(cacheKey);

  if (cached) {
    console.log(`[Cache HIT] Returning category "${normalizedCategory}" from Redis`);
    return JSON.parse(cached);
  }

  console.log(`[Cache MISS] Querying PostgreSQL for category: "${normalizedCategory}"`);
  const result = await pool.query(
    'SELECT id, name, price, category FROM menu_items WHERE LOWER(category) = $1',
    [normalizedCategory]
  );

  await redisClient.setEx(cacheKey, 60, JSON.stringify(result.rows));
  console.log(`[Cache SAVED] Category "${normalizedCategory}" cached with 60s TTL`);

  return result.rows;
}