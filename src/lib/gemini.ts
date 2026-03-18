import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize the SDK. We check that the key exists to fail fast.
const geminiApiKey = process.env.GEMINI_API_KEY;

if (!geminiApiKey) {
    // Try to be helpful: during a standalone node script, it might not be set unless explicitly exported
    console.warn('Warning: GEMINI_API_KEY is not set in the environment.');
}

const genAI = new GoogleGenerativeAI(geminiApiKey || '');

/**
 * Enhances a raw video idea into a richer, more cinematic prompt using Google Gemini.
 * @param originalPrompt The raw text from the user (e.g., "a dog running on a beach")
 * @returns The enhanced cinematic prompt string (2-3 sentences max)
 */
export async function enhancePrompt(originalPrompt: string): Promise<string> {
    try {
        // Note: 'gemini-pro' is being transitioned out. Usually 'gemini-1.5-pro' or 'gemini-1.5-flash' are recommended now,
        // but sticking to 'gemini-pro' as requested.
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

        const prompt = `
      You are an expert video director and prompt engineer for AI video generation models.
      Please take the following raw idea and vividly describe a cinematic, highly detailed video scene based on it.
      Describe the lighting, camera angle, action, and atmosphere.
      Keep it strictly to 2-3 descriptive sentences. Do not add any introductory or concluding remarks.
      
      Raw idea: "${originalPrompt}"
    `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        if (!text) {
            throw new Error("Received empty response from Gemini API.");
        }

        // Clean up any extra whitespace or newlines from the model's output
        return text.trim();
    } catch (error: any) {
        console.error('Gemini API Error details:', error);
        throw new Error(`Failed to enhance prompt with Gemini API: ${error.message || 'Unknown error'}`);
    }
}

export default genAI;
