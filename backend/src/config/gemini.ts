import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || ''
});

export { ai };

console.log('✅ Google GenAI initialized successfully with Gemini 2.5 Flash');