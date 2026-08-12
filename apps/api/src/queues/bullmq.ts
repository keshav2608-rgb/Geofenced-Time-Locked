import { Queue, Worker } from 'bullmq';
import { env } from '../config/env.js';
import { prisma } from '../db/prisma.js';

export const cleanupQueue = new Queue('message-cleanup', {
  connection: {
    url: env.REDIS_URL
  }
});

// Background worker to flag expired messages
export const cleanupWorker = new Worker('message-cleanup', async (job) => {
  console.log(`[BullMQ Worker] Running background task: ${job.name}`);
  
  if (job.name === 'expire-messages') {
    const updated = await prisma.$executeRaw`
      UPDATE messages 
      SET status = 'EXPIRED'::"MessageStatus" 
      WHERE "expiresAt" IS NOT NULL 
        AND "expiresAt" < NOW() 
        AND status = 'ACTIVE'::"MessageStatus";
    `;
    console.log(`[BullMQ Worker] Expired ${updated} messages.`);
  }
}, {
  connection: {
    url: env.REDIS_URL
  }
});
