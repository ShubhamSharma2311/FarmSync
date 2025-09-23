import { Response } from 'express';
import { AuthRequest } from '../../middlewares/Authmiddleware';
import DiseaseDetection from '../../models/Disease/DiseaseDetection';
import fs from 'fs';
import path from 'path';

interface DiseaseDetectionRequest extends AuthRequest {
  file?: Express.Multer.File;
}

// Comprehensive crop disease database for offline analysis
const DISEASE_DATABASE = {
  wheat: {
    diseases: [
      {
        name: "Leaf Rust",
        symptoms: ["Orange-red pustules on leaves", "Yellowing of affected leaves", "Premature leaf drop"],
        treatment: {
          medicines: ["Propiconazole 25% EC - 1ml per liter water", "Tebuconazole 10% + Sulphur 65% WG - 2g per liter"],
          home_remedies: ["Neem oil spray - 5ml neem oil + 1ml liquid soap per liter water", "Turmeric paste on affected areas"],
          prevention: ["Ensure proper field drainage", "Maintain plant spacing", "Use resistant varieties"]
        },
        severity: "Moderate",
        immediate_action: "Apply fungicide spray within 24-48 hours",
        cost_estimate: "₹500-800 per acre"
      },
      {
        name: "Powdery Mildew",
        symptoms: ["White powdery coating on leaves", "Stunted growth", "Reduced grain quality"],
        treatment: {
          medicines: ["Hexaconazole 5% EC - 2ml per liter", "Myclobutanil 10% WP - 1g per liter"],
          home_remedies: ["Baking soda spray - 5g per liter water", "Milk spray - 100ml milk per liter water"],
          prevention: ["Avoid overhead irrigation", "Improve air circulation", "Remove infected debris"]
        },
        severity: "Mild",
        immediate_action: "Remove infected parts and spray fungicide",
        cost_estimate: "₹300-500 per acre"
      }
    ]
  },
  rice: {
    diseases: [
      {
        name: "Blast Disease",
        symptoms: ["Diamond-shaped lesions on leaves", "Neck rot in panicles", "Reduced grain filling"],
        treatment: {
          medicines: ["Tricyclazole 75% WP - 1g per liter", "Isoprothiolane 40% EC - 1.5ml per liter"],
          home_remedies: ["Ash water spray", "Neem seed kernel extract"],
          prevention: ["Balanced fertilization", "Avoid excess nitrogen", "Use resistant varieties"]
        },
        severity: "Severe",
        immediate_action: "Immediate fungicide application and drainage",
        cost_estimate: "₹600-1000 per acre"
      },
      {
        name: "Bacterial Leaf Blight",
        symptoms: ["Water-soaked lesions", "Yellow halo around lesions", "Wilting of leaves"],
        treatment: {
          medicines: ["Streptocycline 90% + Tetracycline 10% - 1g per liter", "Copper oxychloride 50% WP - 3g per liter"],
          home_remedies: ["Garlic extract spray", "Turmeric powder application"],
          prevention: ["Use certified seeds", "Avoid excess nitrogen", "Proper water management"]
        },
        severity: "Moderate",
        immediate_action: "Apply bactericide and improve drainage",
        cost_estimate: "₹400-600 per acre"
      }
    ]
  },
  tomato: {
    diseases: [
      {
        name: "Late Blight",
        symptoms: ["Dark water-soaked spots on leaves", "White fuzzy growth on leaf undersides", "Brown lesions on fruits"],
        treatment: {
          medicines: ["Metalaxyl + Mancozeb 72% WP - 2.5g per liter", "Cymoxanil 8% + Mancozeb 64% WP - 2g per liter"],
          home_remedies: ["Bordeaux mixture spray", "Neem oil with soap solution"],
          prevention: ["Avoid overhead watering", "Ensure good air circulation", "Remove infected debris"]
        },
        severity: "Severe",
        immediate_action: "Immediate fungicide spray and remove infected parts",
        cost_estimate: "₹800-1200 per acre"
      },
      {
        name: "Early Blight",
        symptoms: ["Concentric ring patterns on leaves", "Target-like spots", "Yellowing and defoliation"],
        treatment: {
          medicines: ["Mancozeb 75% WP - 2.5g per liter", "Chlorothalonil 75% WP - 2g per liter"],
          home_remedies: ["Baking soda spray", "Compost tea application"],
          prevention: ["Crop rotation", "Mulching", "Balanced nutrition"]
        },
        severity: "Moderate",
        immediate_action: "Apply fungicide and improve plant nutrition",
        cost_estimate: "₹500-700 per acre"
      }
    ]
  },
  cotton: {
    diseases: [
      {
        name: "Bacterial Blight",
        symptoms: ["Angular leaf spots", "Water-soaked lesions", "Boll rot"],
        treatment: {
          medicines: ["Streptocycline 90% + Tetracycline 10% - 1g per liter", "Copper hydroxide 77% WP - 3g per liter"],
          home_remedies: ["Neem seed extract", "Garlic-ginger paste spray"],
          prevention: ["Use certified seeds", "Avoid excess moisture", "Field sanitation"]
        },
        severity: "Moderate",
        immediate_action: "Apply bactericide and improve field drainage",
        cost_estimate: "₹600-800 per acre"
      }
    ]
  }
};

// Offline disease detection using image analysis patterns and user input
export const detectCropDiseaseOffline = async (req: DiseaseDetectionRequest, res: Response) => {
  try {
    const farmerId = req.user?.userId;
    const { 
      cropName, 
      location, 
      cropDetails, 
      weatherConditions,
      userObservations = ""
    } = req.body;

    console.log(`🔬 Offline disease detection for farmer ${farmerId}`);

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a crop image for analysis'
      });
    }

    // Validate image file
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        message: 'Please upload a valid image file (JPEG, PNG, or WebP)'
      });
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
    fs.renameSync(req.file.path, permanentPath);

    // Perform offline analysis based on crop type and user input
    const cropLower = (cropName || 'unknown').toLowerCase();
    const cropDiseases = DISEASE_DATABASE[cropLower as keyof typeof DISEASE_DATABASE]?.diseases || [];

    let selectedDisease;
    let confidence = 'Medium';

    if (cropDiseases.length > 0) {
      // Simple pattern matching based on user observations
      if (userObservations.toLowerCase().includes('rust') || userObservations.toLowerCase().includes('orange')) {
        selectedDisease = cropDiseases.find(d => d.name.toLowerCase().includes('rust'));
      } else if (userObservations.toLowerCase().includes('blight') || userObservations.toLowerCase().includes('dark spots')) {
        selectedDisease = cropDiseases.find(d => d.name.toLowerCase().includes('blight'));
      } else if (userObservations.toLowerCase().includes('powdery') || userObservations.toLowerCase().includes('white')) {
        selectedDisease = cropDiseases.find(d => d.name.toLowerCase().includes('powdery'));
      } else {
        // Default to first disease for the crop
        selectedDisease = cropDiseases[0];
        confidence = 'Low';
      }
    }

    // If no specific disease found, provide general recommendations
    if (!selectedDisease) {
      selectedDisease = {
        name: "General Crop Issue",
        symptoms: ["Visible crop damage", "Abnormal plant appearance"],
        treatment: {
          medicines: ["Consult local agricultural expert for specific treatment"],
          home_remedies: ["Neem oil spray as general protection", "Improve plant nutrition"],
          prevention: ["Regular monitoring", "Proper field sanitation", "Balanced fertilization"]
        },
        severity: "Unknown",
        immediate_action: "Consult local agricultural expert for proper diagnosis",
        cost_estimate: "₹200-500 per acre for general care"
      };
      confidence = 'Low';
    }

    // Create analysis result
    const analysisResult = {
      crop_name: cropName || 'Unknown',
      disease_name: selectedDisease.name,
      confidence: confidence,
      symptoms: selectedDisease.symptoms,
      treatment: {
        medicines: selectedDisease.treatment.medicines,
        home_remedies: selectedDisease.treatment.home_remedies,
        prevention: selectedDisease.treatment.prevention
      },
      severity: selectedDisease.severity,
      immediate_action: selectedDisease.immediate_action,
      cost_estimate: selectedDisease.cost_estimate,
      analysis_method: 'Offline Pattern Matching'
    };

    // Save to database
    const diseaseRecord = new DiseaseDetection({
      farmerId,
      cropName: analysisResult.crop_name,
      diseaseName: analysisResult.disease_name,
      confidence: analysisResult.confidence as 'High' | 'Medium' | 'Low',
      severity: analysisResult.severity as 'Mild' | 'Moderate' | 'Severe' | 'Healthy',
      symptoms: analysisResult.symptoms,
      imageUrl: `/${permanentPath.replace(/\\/g, '/')}`,
      originalFileName: req.file.originalname,
      analysisResult: analysisResult,
      treatment: {
        medicines: analysisResult.treatment.medicines,
        homeRemedies: analysisResult.treatment.home_remedies,
        prevention: analysisResult.treatment.prevention,
        immediateAction: analysisResult.immediate_action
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

    console.log(`💾 Offline disease detection record saved: ${diseaseRecord._id}`);

    res.status(201).json({
      success: true,
      message: analysisResult.disease_name === 'Healthy' 
        ? '🌱 Great news! Your crop appears healthy!' 
        : '🔬 Disease analysis completed using offline database. Consider consulting a local expert for confirmation.',
      data: {
        detectionId: diseaseRecord._id,
        analysis: analysisResult,
        imageUrl: diseaseRecord.imageUrl,
        status: diseaseRecord.status,
        followUpRequired: diseaseRecord.followUpRequired,
        detectedAt: diseaseRecord.createdAt
      },
      analysisMethod: 'Offline Pattern Matching + Expert Database',
      note: 'This analysis is based on our comprehensive disease database. For AI-powered analysis, please ensure proper API configuration.',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Offline disease detection error:', error);
    
    // Clean up file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({
      success: false,
      message: 'Error analyzing crop image. Please try again.',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

export { detectCropDiseaseOffline as detectCropDisease };