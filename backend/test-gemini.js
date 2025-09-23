const { GoogleGenAI } = require("@google/genai");
require('dotenv').config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

async function testGemini() {
  try {
    console.log('🔍 Testing Gemini 2.5 Flash integration...');
    console.log(`🔑 API Key present: ${process.env.GEMINI_API_KEY ? 'Yes' : 'No'}`);
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: "Explain how AI works in a few words",
    });
    
    console.log('✅ Gemini 2.5 Flash Response:', response.text);
    console.log('🎉 Integration successful!');
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Full error:', error);
  }
}

testGemini();