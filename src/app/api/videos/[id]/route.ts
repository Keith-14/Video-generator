import { NextResponse } from 'next/server';
import { getVideoById } from '@/lib/videoService';

export async function GET(
    _req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const video = await getVideoById(params.id);
        if (!video) {
            return NextResponse.json({ error: 'Video not found.' }, { status: 404 });
        }
        return NextResponse.json(video, { status: 200 });
    } catch (error: any) {
        console.error(`[GET /api/videos/${params.id}] Error:`, error);
        return NextResponse.json(
            { error: error.message || 'Failed to fetch video.' },
            { status: 500 }
        );
    }
}
