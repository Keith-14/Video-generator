// Need to load environment variables from .env.local for standard Node execution
// Run this with: node --env-file=.env.local test-gemini.js (Node 20+)
// OR: require('dotenv').config({ path: '.env.local' }) and install dotenv if you are on an older Node version.

const { GoogleGenerativeAI } = require('@google/generative-ai');
const path = require('path');

// Manually parse .env.local if not using Node 20+ --env-file flag
const fs = require('fs');
try {
    const envConfig = fs.readFileSync(path.resolve(__dirname, '.env.local'), 'utf-8');
    envConfig.split('\n').forEach(line => {
        const match = line.match(/^([^#\s][^=]+)=(.*)$/);
        if (match) {
            process.env[match[1]] = match[2].replace(/^['"](.*)['"]$/, '$1').trim();
        }
    });
} catch (e) {
    console.log('No .env.local found or error parsing it. Assuming env variables are set.');
}

const geminiApiKey = process.env.GEMINI_API_KEY;

if (!geminiApiKey || geminiApiKey === 'your_gemini_api_key_here') {
    console.error('❌ Error: Please set a valid GEMINI_API_KEY in your .env.local file first.');
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(geminiApiKey);

async function enhancePrompt(originalPrompt) {
    try {
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

        const prompt = `
      You are an expert video director and prompt engineer for AI video generation models.
      Please take the following raw idea and vividly describe a cinematic, highly detailed video scene based on it.
      Describe the lighting, camera angle, action, and atmosphere.
      Keep it strictly to 2-3 descriptive sentences. Do not add any introductory or concluding remarks.
      
      Raw idea: "${originalPrompt}"
    `;

        console.log(`Sending prompt to Gemini...`);
        const result = await model.generateContent(prompt);
        const text = result.response.text();
        return text.trim();
    } catch (error) {
        throw new Error(`Failed to enhance prompt: ${error.message}`);
    }
}

// === TEST EXECUTION === 
async function runTest() {
    const testInput = "a dog running on a beach";
    console.log(`\n🎬 RAW INPUT:\n"${testInput}"\n`);

    try {
        const enhanced = await enhancePrompt(testInput);
        console.log(`✨ ENHANCED OUTPUT:\n"${enhanced}"\n`);
        console.log('✅ Success!');
    } catch (error) {
        console.error('\n❌ Test failed:');
        console.error(error);
    }
}

runTest();
