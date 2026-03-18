import { NextResponse } from 'next/server';
import { createVideo, updateVideo } from '@/lib/videoService';
import { enhancePrompt } from '@/lib/gemini';
import { generateVideo } from '@/lib/videoGenerator';

export async function POST(req: Request) {
    try {
        // 1. Parse and validate
        const body = await req.json();
        const { prompt } = body;

        if (!prompt || typeof prompt !== 'string' || prompt.trim() === '') {
            return NextResponse.json(
                { error: 'Missing required field: prompt' },
                { status: 400 }
            );
        }

        // 2. Insert a pending DB row to get an id
        const newVideo = await createVideo(prompt.trim());
        const videoId: string = newVideo.id;

        // 3. Update status to 'processing'
        await updateVideo(videoId, { status: 'processing' });

        // 4. Enhance the prompt
        const enhancedPrompt = await enhancePrompt(prompt.trim());

        // 5. Generate video buffer (simulated)
        await generateVideo(enhancedPrompt);

        // 6. Hardcoded fake URL
        const fakeUrl = "https://www.w3schools.com/html/mov_bbb.mp4";

        // 7. Update DB to completed
        const completedVideo = await updateVideo(videoId, {
            enhancedPrompt,
            s3Url: fakeUrl,
            status: 'completed'
        });

        // 8. Return full video record with status 200
        return NextResponse.json(completedVideo, { status: 200 });

    } catch (error: any) {
        console.error('[POST /api/generate-video] Error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to generate video.' },
            { status: 500 }
        );
    }
}
