import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { anonymousSessionMiddleware } from './middleware/session.js';
import { createRateLimiter } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/errorHandler.js';
import { MessagesController } from './modules/messages/messages.controller.js';
import { prisma } from './db/prisma.js';
import { redis } from './db/redis.js';

const app = express();

// Security Middlewares
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? true : ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(anonymousSessionMiddleware);

// Rate Limiters
const createMsgLimiter = createRateLimiter({ windowSeconds: 3600, maxRequests: 20, prefix: 'create_msg' });
const readMsgLimiter = createRateLimiter({ windowSeconds: 60, maxRequests: 60, prefix: 'read_msg' });

// Healthcheck routes
app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));
app.get('/health/live', (_req, res) => res.json({ status: 'alive' }));
app.get('/health/ready', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    await redis.ping();
    res.json({ status: 'ready', db: 'ok', redis: 'ok' });
  } catch (err: any) {
    res.status(500).json({ status: 'unhealthy', error: err.message });
  }
});

// API Message Routes
app.post('/api/messages', createMsgLimiter, MessagesController.createMessage);
app.get('/api/messages/nearby', readMsgLimiter, MessagesController.getNearbyMessages);
app.get('/api/messages/:id', readMsgLimiter, MessagesController.getMessageById);
app.post('/api/messages/:id/report', MessagesController.reportMessage);

// Global Error Handler
app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`🚀 Geo-Time-Lock API running on port ${env.PORT} in ${env.NODE_ENV} mode`);
});
