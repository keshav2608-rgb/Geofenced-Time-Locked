import { Response, NextFunction } from 'express';
import { redis } from '../db/redis.js';
import { AnonymousSessionRequest } from './session.js';

export function createRateLimiter(options: { windowSeconds: number; maxRequests: number; prefix: string }) {
  return async (req: AnonymousSessionRequest, res: Response, next: NextFunction) => {
    try {
      const identifier = req.sessionId || req.ip || 'anonymous';
      const key = `ratelimit:${options.prefix}:${identifier}`;

      const requests = await redis.incr(key);

      if (requests === 1) {
        await redis.expire(key, options.windowSeconds);
      }

      const ttl = await redis.ttl(key);

      res.setHeader('X-RateLimit-Limit', options.maxRequests);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, options.maxRequests - requests));
      res.setHeader('X-RateLimit-Reset', ttl);

      if (requests > options.maxRequests) {
        return res.status(429).json({
          error: {
            code: 'RATE_LIMITED',
            message: 'Too many requests. Please slow down.'
          }
        });
      }

      next();
    } catch (error) {
      console.error('Rate limiter middleware failure:', error);
      next(); // Fail open in case of redis glitch
    }
  };
}
