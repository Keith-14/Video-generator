import { v4 as uuidv4 } from 'uuid';

export interface GeneratedVideo {
    buffer: Buffer;
    filename: string;
    mimeType: string;
}

/**
 * Mocks the process of generating an AI video by fetching a sample MP4 file
 * and returning it as an in-memory Buffer.
 *
 * @param enhancedPrompt The enhanced cinematic prompt from Gemini (currently unused by the mock, but here for the API signature)
 * @returns A promise resolving to the video buffer and metadata
 */
export async function generateVideo(enhancedPrompt: string): Promise<GeneratedVideo> {
    // 1. Simulate a 2-second processing delay
    console.log(`[generateVideo] Starting mock generation for prompt: "${enhancedPrompt.substring(0, 30)}..."`);
    await new Promise(resolve => setTimeout(resolve, 2000));

    try {
        console.log('[generateVideo] Fetching sample video file...');
        // 2. Download sample .mp4 file
        const response = await fetch('https://www.w3schools.com/html/mov_bbb.mp4');

        if (!response.ok) {
            throw new Error(`Failed to fetch mock video: ${response.status} ${response.statusText}`);
        }

        // Convert fetch response to ArrayBuffer, then to Node.js Buffer
        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // 3. Return object
        const filename = `video-${uuidv4()}.mp4`;

        console.log(`[generateVideo] Successfully created mock video: ${filename}`);
        return {
            buffer,
            filename,
            mimeType: 'video/mp4'
        };
    } catch (error: any) {
        console.error('[generateVideo] Error:', error);
        throw new Error(`Mock video generation failed: ${error.message}`);
    }
}
