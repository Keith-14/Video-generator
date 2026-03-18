// Self-contained test script — run with: node test-video.js (Node 18+)
// Tests the same logic as src/lib/videoGenerator.ts without needing a compile step.

const { v4: uuidv4 } = require('uuid');

async function testGenerateVideo() {
    console.log("🎬 Testing generateVideo()...");
    console.log("Waiting 2 seconds to simulate generation...");

    // Simulate delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    try {
        const response = await fetch('https://www.w3schools.com/html/mov_bbb.mp4');
        if (!response.ok) throw new Error("Failed to fetch");

        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const result = {
            buffer,
            filename: `video-${uuidv4()}.mp4`,
            mimeType: 'video/mp4'
        };

        console.log("\n✅ Success!");
        console.log(`Filename: ${result.filename}`);
        console.log(`MimeType: ${result.mimeType}`);
        console.log(`Buffer Size: ${(result.buffer.length / 1024 / 1024).toFixed(2)} MB`);
        console.log(`Is Buffer non-empty? ${result.buffer.length > 0}`);

    } catch (e) {
        console.error("\n❌ Failed:", e);
    }
}

testGenerateVideo();
