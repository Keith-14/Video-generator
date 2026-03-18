import { Queue } from 'bullmq';

// Pass a plain connection options object — BullMQ uses its own internal ioredis.
// DO NOT pass an ioredis instance here, as BullMQ bundles its own copy of ioredis
// and type conflicts will occur between the two versions.
const redisUrl = new URL(process.env.REDIS_URL || 'redis://localhost:6379');

export const connection = {
    host: redisUrl.hostname,
    port: parseInt(redisUrl.port || '6379', 10),
    password: redisUrl.password || undefined,
    maxRetriesPerRequest: null as null, // Required by BullMQ
};

// The video generation queue
export const videoQueue = new Queue('video-generation', { connection });
