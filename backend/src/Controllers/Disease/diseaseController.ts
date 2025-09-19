import { Request, Response } from 'express';
import { model } from '../../config/gemini';
import fs from 'fs';
import path from 'path';

interface DiseaseDetectionRequest extends Request {
  file?: Express.Multer.File;
}

export const detectCropDisease = async (req: DiseaseDetectionRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image'
      });
    }

    const imagePath = req.file.path;
    
    // Read the image file
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');

    // Create prompt for Gemini AI
    const prompt = `
    You are an expert agricultural AI assistant helping Indian farmers. 
    Analyze this crop image and provide the following information in JSON format:
    
    {
      "crop_name": "Name of the crop identified",
      "disease_name": "Name of the disease (if any) or 'Healthy' if no disease",
      "confidence": "Confidence level (High/Medium/Low)",
      "symptoms": "List of visible symptoms",
      "treatment": {
        "medicines": ["List of recommended medicines suitable for Indian farmers"],
        "home_remedies": ["List of organic/home remedies using common ingredients"],
        "prevention": ["Prevention measures for future"]
      },
      "severity": "Severity level (Mild/Moderate/Severe)",
      "immediate_action": "What farmer should do immediately"
    }
    
    Focus on solutions that are:
    - Cost-effective for Indian farmers
    - Easily available in Indian markets
    - Organic and chemical-free options when possible
    - Specific to Indian agricultural conditions
    `;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Image,
          mimeType: req.file.mimetype,
        },
      },
    ]);

    const response = await result.response;
    const text = response.text();

    // Try to parse JSON response
    let analysisResult;
    try {
      analysisResult = JSON.parse(text);
    } catch (parseError) {
      // If JSON parsing fails, return the raw text
      analysisResult = {
        raw_analysis: text,
        message: "Analysis completed but format needs manual review"
      };
    }

    // Clean up uploaded file
    fs.unlinkSync(imagePath);

    res.json({
      success: true,
      data: analysisResult,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Disease detection error:', error);
    
    // Clean up file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({
      success: false,
      message: 'Error analyzing crop image',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

export const getDiseaseHistory = async (req: Request, res: Response) => {
  try {
    const farmerId = req.params.farmerId;
    
    // In a real app, you would fetch from database
    // For now, return mock data
    const history = [
      {
        id: 1,
        crop_name: "Tomato",
        disease_name: "Late Blight",
        detected_at: "2025-09-15T10:30:00Z",
        severity: "Moderate",
        treated: true
      },
      {
        id: 2,
        crop_name: "Wheat",
        disease_name: "Rust",
        detected_at: "2025-09-10T14:20:00Z",
        severity: "Mild",
        treated: false
      }
    ];

    res.json({
      success: true,
      data: history
    });

  } catch (error) {
    console.error('Get disease history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching disease detection history'
    });
  }
};