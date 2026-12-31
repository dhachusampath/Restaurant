

import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

export const redisClient = createClient({ url: redisUrl });
export const pubClient = createClient({ url: redisUrl });
export const subClient = createClient({ url: redisUrl });

redisClient.on('error', (err: Error) => {
  console.error('Redis Client Error:', err.message);
});

pubClient.on('error', (err: Error) => {
  console.error('Redis Pub Client Error:', err.message);
});

subClient.on('error', (err: Error) => {
  console.error('Redis Sub Client Error:', err.message);
});

redisClient.on('ready', () => {
  console.log('Connected to Redis Stack successfully!');
});

export async function connectRedis(): Promise<void> {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
  if (!pubClient.isOpen) {
    await pubClient.connect();
  }
  if (!subClient.isOpen) {
    await subClient.connect();
  }
}
