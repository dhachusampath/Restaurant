import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

export const bullMqRedis = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
});

bullMqRedis.on('error', (err) => {
  console.error('BullMQ Redis (ioredis) error:', err.message);
});

export const orderQueue = new Queue('order-processing-queue', {
  connection: bullMqRedis,
});