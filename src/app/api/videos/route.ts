import { NextResponse } from 'next/server';
import { getVideos } from '@/lib/videoService';

export async function GET() {
    try {
        const videos = await getVideos();
        return NextResponse.json(videos, { status: 200 });
    } catch (error: any) {
        console.error('[GET /api/videos] Error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to fetch videos.' },
            { status: 500 }
        );
    }
}
