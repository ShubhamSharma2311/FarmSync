import express from 'express';
import { 
  getCropRecommendation, 
  getRecommendationHistory, 
  getRecommendationDetails, 
  submitFeedback 
} from '../../Controllers/Recommendation/cropRecommendationController';
import { authenticateToken } from '../../middlewares/Authmiddleware';

const router = express.Router();

// Crop Recommendation Routes - Simple Version

// Test endpoint (no auth required for testing)
router.get('/test', async (req, res) => {
  try {
    // Test if Gemini API works
    const { ai } = await import('../../config/gemini');
    const testResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{
        role: "user",
        parts: [{ text: "Say hello" }]
      }]
    });
    
    res.json({
      success: true,
      message: 'Crop recommendation routes are working!',
      timestamp: new Date().toISOString(),
      geminiApiKey: process.env.GEMINI_API_KEY ? 'Present' : 'Missing',
      geminiTest: 'SUCCESS',
      geminiResponse: testResponse.text?.substring(0, 50) + '...'
    });
  } catch (error) {
    res.json({
      success: false,
      message: 'Routes working but Gemini API test failed',
      timestamp: new Date().toISOString(),
      geminiApiKey: process.env.GEMINI_API_KEY ? 'Present' : 'Missing',
      geminiTest: 'FAILED',
      error: (error as Error).message
    });
  }
});

// Debug endpoint to check what's being received
router.all('/analyze', (req, res, next) => {
  console.log('🔍 /analyze route hit!');
  console.log('Method:', req.method);
  console.log('Headers:', req.headers);
  console.log('Body:', req.body);
  
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: `Method ${req.method} not allowed. Use POST.`,
      correctEndpoint: 'POST /api/recommendation/analyze'
    });
  }
  
  next();
}, authenticateToken, getCropRecommendation);

// Get farmer's recommendation history
router.get('/history', authenticateToken, getRecommendationHistory);

// Submit feedback for a recommendation
router.post('/:requestId/feedback', authenticateToken, submitFeedback);

// Get specific recommendation details
// IMPORTANT: This must come LAST to avoid conflicts with other routes
router.get('/:requestId', authenticateToken, getRecommendationDetails);

export default router;