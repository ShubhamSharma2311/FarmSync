import express from 'express';
import { 
  detectCropDisease, 
  getDiseaseHistory, 
  updateTreatmentStatus,
  getDetectionDetails,
  deleteDetection
} from '../../Controllers/Disease/diseaseController';
import { detectCropDiseaseOffline } from '../../Controllers/Disease/offlineDiseaseController';
import { upload } from '../../config/multer';
import { authenticateToken } from '../../middlewares/Authmiddleware';

const router = express.Router();

// Enhanced Disease Detection Routes with Gemini 2.5 Flash

// AI-powered crop disease detection with image upload
router.post('/detect', 
  authenticateToken, 
  upload.single('crop_image'), 
  detectCropDisease
);

// Offline crop disease detection (fallback option)
router.post('/detect-offline', 
  authenticateToken, 
  upload.single('crop_image'), 
  detectCropDiseaseOffline
);

// Get farmer's comprehensive disease detection history
router.get('/history', authenticateToken, getDiseaseHistory);

// Get specific detection details
router.get('/detection/:detectionId', authenticateToken, getDetectionDetails);

// Update treatment status for a specific detection
router.put('/detection/:detectionId/treatment', authenticateToken, updateTreatmentStatus);

// Delete a detection record
router.delete('/detection/:detectionId', authenticateToken, deleteDetection);

// Test Gemini AI connectivity with detailed debugging
router.get('/test-ai', authenticateToken, async (req, res) => {
  try {
    console.log('🔍 Testing Gemini AI connectivity...');
    
    // Check if API key is present
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key not found in environment variables",
        debug: "Please set GEMINI_API_KEY in your .env file"
      });
    }
    
    console.log(`🔑 API Key present: ${apiKey.substring(0, 10)}...`);
    
    const { ai } = await import('../../config/gemini');
    console.log('📡 Sending test request to Gemini 2.5 Flash...');
    
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: "Test message: Respond with a simple JSON: {\"status\": \"connected\", \"model\": \"gemini-2.5-flash\", \"message\": \"AI is working perfectly for crop disease detection\"}"
    });
    
    const text = result.text || '';
    
    console.log('✅ Gemini AI responded successfully!');
    
    res.json({
      success: true,
      message: "Gemini 2.5 Flash AI is connected and working!",
      aiResponse: text,
      model: "gemini-2.5-flash",
      apiKeyStatus: "Valid",
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Gemini AI test failed:', error);
    
    res.status(500).json({
      success: false,
      message: "AI model test failed",
      error: (error as Error).message,
      debug: {
        apiKeyPresent: !!process.env.GEMINI_API_KEY,
        apiKeyLength: process.env.GEMINI_API_KEY?.length || 0,
        errorType: (error as Error).constructor.name,
        suggestion: "Please check your Gemini API key is valid and has the correct permissions"
      }
    });
  }
});

export default router;