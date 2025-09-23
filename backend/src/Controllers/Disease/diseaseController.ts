import { Response } from 'express';
import { AuthRequest } from '../../middlewares/Authmiddleware';

import DiseaseDetection from '../../models/Disease/DiseaseDetection';
import fs from 'fs';
import path from 'path';

interface DiseaseDetectionRequest extends AuthRequest {
  file?: Express.Multer.File;
}

// Enhanced AI-powered crop disease detection with Gemini 2.5 Flash
export const detectCropDisease = async (req: DiseaseDetectionRequest, res: Response) => {
  try {
    const farmerId = req.user?.userId;
    const { 
      cropName, 
      location, 
      cropDetails, 
      weatherConditions 
    } = req.body;

    console.log(`🔬 Disease detection request from farmer ${farmerId}`);

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a crop image for analysis'
      });
    }

    // Validate image file
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      fs.unlinkSync(req.file.path); // Clean up invalid file
      return res.status(400).json({
        success: false,
        message: 'Please upload a valid image file (JPEG, PNG, or WebP)'
      });
    }

    // Check file size (max 10MB)
    if (req.file.size > 10 * 1024 * 1024) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        message: 'Image file too large. Please upload an image smaller than 10MB'
      });
    }

    const imagePath = req.file.path;
    
    // Read and encode image
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');

    // Enhanced AI prompt for Gemini 2.5 Flash
    const prompt = `
    You are an expert agricultural AI consultant powered by Gemini 2.5 Flash, specializing in Indian crop disease diagnosis. 
    
    Analyze this crop image with precision and provide comprehensive diagnostic information in the following EXACT JSON format:
    
    {
      "crop_name": "Exact name of the crop identified (e.g., 'Tomato', 'Wheat', 'Rice', 'Cotton')",
      "disease_name": "Specific disease name if detected, or 'Healthy' if no disease found",
      "confidence": "High/Medium/Low - your confidence in this diagnosis",
      "symptoms": [
        "Specific visible symptom 1",
        "Specific visible symptom 2",
        "Additional symptoms observed"
      ],
      "treatment": {
        "medicines": [
          "Specific fungicide/pesticide name with dosage",
          "Alternative chemical treatment option"
        ],
        "home_remedies": [
          "Neem oil spray - specific preparation instructions",
          "Organic remedy using easily available ingredients",
          "Traditional Indian agricultural remedy"
        ],
        "prevention": [
          "Specific prevention measure 1",
          "Field management practice",
          "Crop rotation suggestion"
        ]
      },
      "severity": "Healthy/Mild/Moderate/Severe",
      "immediate_action": "Specific immediate steps the farmer should take today",
      "crop_stage_recommendation": "Best treatment timing based on crop growth stage",
      "expected_recovery_time": "Estimated time for recovery with proper treatment",
      "yield_impact": "Potential impact on crop yield if left untreated",
      "cost_estimate": "Approximate treatment cost in Indian Rupees"
    }
    
    CRITICAL REQUIREMENTS:
    - Focus ONLY on diseases/conditions visible in Indian agricultural conditions
    - Recommend medicines available in Indian agricultural stores
    - Suggest cost-effective treatments suitable for small/medium Indian farmers
    - Provide organic alternatives using ingredients available in Indian villages
    - Consider climate and soil conditions typical to Indian agriculture
    - Use scientific names where helpful but prioritize practical advice
    - If the image is unclear or doesn't show a crop, indicate this in the response
    
    Additional context provided by farmer:
    ${cropName ? `- Reported crop: ${cropName}` : ''}
    ${location ? `- Location: ${JSON.stringify(location)}` : ''}
    ${cropDetails ? `- Crop details: ${JSON.stringify(cropDetails)}` : ''}
    ${weatherConditions ? `- Weather: ${JSON.stringify(weatherConditions)}` : ''}
    `;

    console.log('🤖 Sending image to Gemini 2.5 Flash for analysis...');

    // Check if API key is available
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('Gemini API key not configured. Please add GEMINI_API_KEY to your .env file.');
    }

    // Import the new Google GenAI
    const { ai } = await import('../../config/gemini');

    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: base64Image,
                mimeType: req.file.mimetype,
              },
            }
          ]
        }
      ]
    });

    const aiResponse = result.text || '';

    console.log('✅ Received AI analysis response');

    // Parse AI response
    let analysisResult;
    try {
      // Clean the response text to extract JSON
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysisResult = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No valid JSON found in AI response');
      }
    } catch (parseError) {
      console.warn('⚠️ AI response parsing failed, using fallback format');
      analysisResult = {
        crop_name: cropName || 'Unknown',
        disease_name: 'Analysis Error',
        confidence: 'Low',
        symptoms: ['Could not analyze image properly'],
        treatment: {
          medicines: ['Consult local agricultural expert'],
          home_remedies: ['Improve image quality and retry'],
          prevention: ['Ensure clear, well-lit crop images']
        },
        severity: 'Unknown',
        immediate_action: 'Consult local agricultural expert for manual diagnosis',
        raw_analysis: aiResponse
      };
    }

    // Generate unique filename for permanent storage
    const fileExtension = path.extname(req.file.originalname);
    const uniqueFileName = `disease_${farmerId}_${Date.now()}${fileExtension}`;
    const permanentPath = path.join('uploads', 'disease_detection', uniqueFileName);
    
    // Ensure directory exists
    const uploadsDir = path.dirname(permanentPath);
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Move file to permanent location
    fs.renameSync(imagePath, permanentPath);

    // Save to database
    const diseaseRecord = new DiseaseDetection({
      farmerId,
      cropName: analysisResult.crop_name || cropName || 'Unknown',
      diseaseName: analysisResult.disease_name || 'Unknown',
      confidence: analysisResult.confidence || 'Low',
      severity: analysisResult.severity || 'Unknown',
      symptoms: Array.isArray(analysisResult.symptoms) ? analysisResult.symptoms : [],
      imageUrl: `/${permanentPath.replace(/\\/g, '/')}`, // Normalize path for web
      originalFileName: req.file.originalname,
      analysisResult: analysisResult,
      treatment: {
        medicines: analysisResult.treatment?.medicines || [],
        homeRemedies: analysisResult.treatment?.home_remedies || [],
        prevention: analysisResult.treatment?.prevention || [],
        immediateAction: analysisResult.immediate_action || ''
      },
      status: analysisResult.disease_name === 'Healthy' ? 'resolved' : 'detected',
      followUpRequired: analysisResult.severity !== 'Healthy' && analysisResult.severity !== 'Mild',
      location: location ? {
        state: location.state,
        district: location.district,
        village: location.village
      } : undefined,
      cropDetails: cropDetails ? {
        variety: cropDetails.variety,
        plantingDate: cropDetails.plantingDate ? new Date(cropDetails.plantingDate) : undefined,
        fieldSize: cropDetails.fieldSize,
        stage: cropDetails.stage
      } : undefined,
      weatherConditions: weatherConditions
    });

    await diseaseRecord.save();

    console.log(`💾 Disease detection record saved: ${diseaseRecord._id}`);

    res.status(201).json({
      success: true,
      message: analysisResult.disease_name === 'Healthy' 
        ? '🌱 Great news! Your crop appears healthy!' 
        : '🔬 Disease analysis completed. Please review the treatment recommendations.',
      data: {
        detectionId: diseaseRecord._id,
        analysis: analysisResult,
        imageUrl: diseaseRecord.imageUrl,
        status: diseaseRecord.status,
        followUpRequired: diseaseRecord.followUpRequired,
        detectedAt: diseaseRecord.createdAt
      },
      aiModel: 'Gemini 1.5 Flash',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Gemini AI detection error:', error);
    console.log('🔄 Falling back to offline disease detection...');
    
    // Import and use offline detection as fallback
    try {
      const { detectCropDiseaseOffline } = await import('./offlineDiseaseController');
      return await detectCropDiseaseOffline(req, res);
    } catch (fallbackError) {
      console.error('❌ Offline detection also failed:', fallbackError);
      
      // Clean up file if it exists
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      res.status(500).json({
        success: false,
        message: 'Both AI and offline disease detection failed. Please try again or consult a local agricultural expert.',
        error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined,
        fallbackError: process.env.NODE_ENV === 'development' ? (fallbackError as Error).message : undefined
      });
    }
  }
};

// Get farmer's complete disease detection history
export const getDiseaseHistory = async (req: AuthRequest, res: Response) => {
  try {
    const farmerId = req.user?.userId;
    const { 
      page = 1, 
      limit = 20, 
      status, 
      cropName, 
      severity,
      startDate,
      endDate 
    } = req.query;

    console.log(`📋 Getting disease history for farmer ${farmerId}`);

    // Build filter query
    const filter: any = { farmerId };
    
    if (status) filter.status = status;
    if (cropName) filter.cropName = new RegExp(cropName as string, 'i');
    if (severity) filter.severity = severity;
    
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate as string);
      if (endDate) filter.createdAt.$lte = new Date(endDate as string);
    }

    // Get paginated results
    const detections = await DiseaseDetection.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit))
      .lean();

    const total = await DiseaseDetection.countDocuments(filter);

    // Get summary statistics
    const stats = await DiseaseDetection.aggregate([
      { $match: { farmerId: farmerId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          healthy: { 
            $sum: { $cond: [{ $eq: ['$severity', 'Healthy'] }, 1, 0] } 
          },
          mild: { 
            $sum: { $cond: [{ $eq: ['$severity', 'Mild'] }, 1, 0] } 
          },
          moderate: { 
            $sum: { $cond: [{ $eq: ['$severity', 'Moderate'] }, 1, 0] } 
          },
          severe: { 
            $sum: { $cond: [{ $eq: ['$severity', 'Severe'] }, 1, 0] } 
          },
          treated: { 
            $sum: { $cond: [{ $eq: ['$status', 'treated'] }, 1, 0] } 
          },
          resolved: { 
            $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } 
          }
        }
      }
    ]);

    // Get crop-wise breakdown
    const cropBreakdown = await DiseaseDetection.aggregate([
      { $match: { farmerId: farmerId } },
      {
        $group: {
          _id: '$cropName',
          count: { $sum: 1 },
          healthyCount: { 
            $sum: { $cond: [{ $eq: ['$severity', 'Healthy'] }, 1, 0] } 
          },
          diseasedCount: { 
            $sum: { $cond: [{ $ne: ['$severity', 'Healthy'] }, 1, 0] } 
          }
        }
      },
      { $sort: { count: -1 } }
    ]);

    console.log(`✅ Found ${detections.length} disease detection records`);

    res.json({
      success: true,
      data: {
        detections,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        },
        summary: stats[0] || {
          total: 0, healthy: 0, mild: 0, moderate: 0, severe: 0, treated: 0, resolved: 0
        },
        cropBreakdown,
        filters: { status, cropName, severity, startDate, endDate }
      },
      message: `Found ${total} disease detection records`
    });

  } catch (error) {
    console.error('❌ Get disease history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching disease detection history'
    });
  }
};

// Update treatment status
export const updateTreatmentStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { detectionId } = req.params;
    const farmerId = req.user?.userId;
    const { status, treatmentApplied } = req.body;

    const detection = await DiseaseDetection.findOne({
      _id: detectionId,
      farmerId: farmerId
    });

    if (!detection) {
      return res.status(404).json({
        success: false,
        message: 'Disease detection record not found'
      });
    }

    // Update status and treatment
    detection.status = status;
    if (treatmentApplied) {
      detection.treatmentApplied = {
        date: new Date(treatmentApplied.date),
        method: treatmentApplied.method,
        notes: treatmentApplied.notes
      };
    }

    await detection.save();

    res.json({
      success: true,
      message: 'Treatment status updated successfully',
      data: detection
    });

  } catch (error) {
    console.error('Update treatment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating treatment status'
    });
  }
};

// Get specific detection details
export const getDetectionDetails = async (req: AuthRequest, res: Response) => {
  try {
    const { detectionId } = req.params;
    const farmerId = req.user?.userId;

    const detection = await DiseaseDetection.findOne({
      _id: detectionId,
      farmerId: farmerId
    });

    if (!detection) {
      return res.status(404).json({
        success: false,
        message: 'Disease detection record not found'
      });
    }

    res.json({
      success: true,
      data: detection
    });

  } catch (error) {
    console.error('Get detection details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching detection details'
    });
  }
};

// Delete detection record
export const deleteDetection = async (req: AuthRequest, res: Response) => {
  try {
    const { detectionId } = req.params;
    const farmerId = req.user?.userId;

    const detection = await DiseaseDetection.findOneAndDelete({
      _id: detectionId,
      farmerId: farmerId
    });

    if (!detection) {
      return res.status(404).json({
        success: false,
        message: 'Disease detection record not found'
      });
    }

    // Delete associated image file
    if (detection.imageUrl && fs.existsSync(detection.imageUrl.substring(1))) {
      fs.unlinkSync(detection.imageUrl.substring(1));
    }

    res.json({
      success: true,
      message: 'Disease detection record deleted successfully'
    });

  } catch (error) {
    console.error('Delete detection error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting detection record'
    });
  }
};