import {pool} from '../config/db.js';
import {redisClient} from '../config/redis.js';

export async function getTableStatusTool(tableNumber: number){
  const key = `table:${tableNumber}:meta`;
  const meta = await redisClient.hGetAll(key);
if(!meta || Object.keys(meta).length === 0){
  return{tableNumber,status:'AVAILABLE,capacity:4'};
}
  return{tableNumber,...meta};
}

export async function getActiveOrdersTool() {
const result = await pool.query(
  `SELECT order_number, <actual_col> AS table_number, status, items, created_at
   FROM orders
   WHERE status <> 'SERVED_AND_BILLED'
   ORDER BY created_at DESC
   LIMIT 15`
);
  return { pendingOrders: result.rows };
}

export async function getRecentActivityLogsTool(){
  const key = 'restaurant:activity_logs';
  const logs = await redisClient.lRange(key,0,4);
  return {recentActivities: logs.map(l => JSON.parse(l))};
}