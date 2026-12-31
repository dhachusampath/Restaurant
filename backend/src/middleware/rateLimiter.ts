import { Request, Response, NextFunction } from 'express';
import { redisClient } from '../config/redis.js';

interface RateLimiterOptions {
  maxTokens: number;
  refillRatePerSec: number;
}

export function createRateLimiter(options: RateLimiterOptions) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const identifier =
      (req.headers['x-terminal-id'] as string) || req.ip || 'default-terminal';
    const key = `ratelimit:${identifier}`;
    const now = Date.now();

    try {
      const bucket = await redisClient.hGetAll(key);
      let tokens: number;
      let lastRefill: number;

      if (!bucket || Object.keys(bucket).length === 0) {
        tokens = options.maxTokens;
        lastRefill = now;
      } else {
        tokens = parseFloat(bucket.tokens);
        lastRefill = parseInt(bucket.lastRefill, 10);
        const elapsedSeconds = Math.max(0, (now - lastRefill) / 1000);
        tokens = Math.min(
          options.maxTokens,
          tokens + elapsedSeconds * options.refillRatePerSec
        );
      }

      if (tokens < 1) {
        const retryAfterSeconds =
          options.refillRatePerSec > 0
            ? Math.ceil((1 - tokens) / options.refillRatePerSec)
            : 10;

        return res.status(429).json({
          success: false,
          error: 'Too many requests. Please slow down',
          retryAfterSeconds,
        });
      }

      tokens -= 1;
      await redisClient.hSet(key, {
        tokens: tokens.toString(),
        lastRefill: now.toString(),
      });
      await redisClient.expire(key, 60);

      return next();
    } catch (error) {
      console.error('Rate limiter error:', error);
      return next();
    }
  };
}