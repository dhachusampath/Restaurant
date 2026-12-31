import { Worker } from 'bullmq';
import { pool } from '../config/db.js';
import { bullMqRedis } from '../queues/orderQueue.js';
import type { OrderItem } from '../models/posModels.js';

interface OrderJobData {
  orderNumber: number;
  tableNumber: number;
  items: OrderItem[];
}

export const orderWorker = new Worker<OrderJobData>(
  'order-processing-queue',
  async (job) => {
    const { orderNumber, tableNumber, items } = job.data;
    console.log(`[Worker] Processing background persistence for order ${orderNumber}`);

    await pool.query(
      `INSERT INTO orders (order_number, table_number, status, items) VALUES ($1, $2, $3, $4)`,
      [orderNumber, tableNumber, 'PENDING', JSON.stringify(items)]
    );

    console.log(`[Worker] Order ${orderNumber} successfully saved to PostgreSQL`);
  },
  {
    connection: bullMqRedis,
  }
);

orderWorker.on('failed', (job, err) => {
  console.error(`[Worker] Job ${job?.id} failed with error: ${err.message}`);
});