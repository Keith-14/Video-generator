/**
 * worker.ts — BullMQ background worker for video generation.
 * Run in a separate terminal with:
 *   npx tsx worker.ts
 */

// Load env vars from .env.local (Node 20+ built-in or use dotenv)
import * as fs from 'fs';
import * as path from 'path';

try {
    const envFile = fs.readFileSync(path.resolve(process.cwd(), '.env.local'), 'utf-8');
    envFile.split('\n').forEach(line => {
        const match = line.match(/^([^#\s][^=]*)=(.*)$/);
        if (match) {
            process.env[match[1].trim()] = match[2].replace(/^['"](.*)['"]$/, '$1').trim();
        }
    });
} catch {
    console.log('[worker] No .env.local found — using existing environment variables.');
}

import { Worker, Job } from 'bullmq';
import { PutObjectCommand } from '@aws-sdk/client-s3';

import { connection } from './src/lib/queue';
import { updateVideo } from './src/lib/videoService';
import { enhancePrompt } from './src/lib/gemini';
import { generateVideo } from './src/lib/videoGenerator';
import s3Client from './src/lib/s3';
import { withRetry } from './src/lib/retry';

interface JobData {
    videoId: string;
    originalPrompt: string;
}

const worker = new Worker<JobData>(
    'video-generation',
    async (job: Job<JobData>) => {
        const { videoId, originalPrompt } = job.data;
        console.log(`[worker] 🚀 Job ${job.id} started — videoId: ${videoId}`);

        try {
            // a. Mark as processing
            await updateVideo(videoId, { status: 'processing' });

            // b. Enhance prompt with Gemini
            const enhancedPrompt = await enhancePrompt(originalPrompt);
            console.log(`[worker] ✨ Prompt enhanced for videoId: ${videoId}`);

            // c. Generate mock video buffer
            const { buffer, filename, mimeType } = await generateVideo(enhancedPrompt);
            console.log(`[worker] 🎬 Video generated (${(buffer.length / 1024 / 1024).toFixed(2)} MB) for videoId: ${videoId}`);

            // d. Upload to S3 with retry
            const bucketName = process.env.AWS_BUCKET_NAME;
            if (!bucketName) throw new Error('AWS_BUCKET_NAME is not set.');

            await withRetry(() =>
                s3Client.send(new PutObjectCommand({
                    Bucket: bucketName,
                    Key: filename,
                    Body: buffer,
                    ContentType: mimeType,
                    ACL: 'public-read',
                }))
            );

            const s3Url = `https://${bucketName}.s3.amazonaws.com/${filename}`;
            console.log(`[worker] ☁️  Uploaded to S3: ${s3Url}`);

            // e. Mark as completed
            await updateVideo(videoId, { enhancedPrompt, s3Url, status: 'completed' });
            console.log(`[worker] ✅ Job ${job.id} completed — videoId: ${videoId}`);

        } catch (error: any) {
            console.error(`[worker] ❌ Job ${job.id} failed — videoId: ${videoId}`, error.message);
            await updateVideo(videoId, { status: 'failed' });
            throw error; // Re-throw so BullMQ marks the job as failed
        }
    },
    {
        connection,
        concurrency: 2, // process up to 2 jobs simultaneously
    }
);

worker.on('completed', job => {
    console.log(`[worker] Job ${job.id} marked complete.`);
});

worker.on('failed', (job, err) => {
    console.error(`[worker] Job ${job?.id} marked failed:`, err.message);
});

console.log('[worker] 🟢 Video generation worker started. Listening for jobs…');
