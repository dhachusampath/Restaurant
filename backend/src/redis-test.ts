import { redisClient, connectRedis } from './config/redis.js';

async function runTest() {
  try {
    await connectRedis();
    await redisClient.set('restaurant:test-key', 'Redis stack working');
    const val = await redisClient.get('restaurant:test-key');
    console.log('Result from redis:', val);
  } catch (error) {
    console.error('Failed to run redis test:', error);
  } finally {
    await redisClient.quit();
  }
}

runTest();