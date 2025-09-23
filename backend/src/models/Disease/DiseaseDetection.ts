import mongoose, { Document, Schema } from 'mongoose';

interface IDiseaseDetection extends Document {
  farmerId: mongoose.Types.ObjectId;
  cropName: string;
  diseaseName: string;
  confidence: 'High' | 'Medium' | 'Low';
  severity: 'Mild' | 'Moderate' | 'Severe' | 'Healthy';
  symptoms: string[];
  imageUrl: string;
  originalFileName: string;
  analysisResult: {
    crop_name: string;
    disease_name: string;
    confidence: string;
    symptoms: string[];
    treatment: {
      medicines: string[];
      home_remedies: string[];
      prevention: string[];
    };
    severity: string;
    immediate_action: string;
    raw_analysis?: string;
  };
  treatment: {
    medicines: string[];
    homeRemedies: string[];
    prevention: string[];
    immediateAction: string;
  };
  status: 'detected' | 'treated' | 'monitoring' | 'resolved';
  treatmentApplied?: {
    date: Date;
    method: string;
    notes: string;
  };
  followUpRequired: boolean;
  location?: {
    state: string;
    district: string;
    village?: string;
  };
  cropDetails?: {
    variety: string;
    plantingDate: Date;
    fieldSize: number;
    stage: 'seedling' | 'vegetative' | 'flowering' | 'fruiting' | 'harvest';
  };
  weatherConditions?: {
    temperature: number;
    humidity: number;
    rainfall: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const diseaseDetectionSchema = new Schema<IDiseaseDetection>({
  farmerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  cropName: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  diseaseName: {
    type: String,
    required: true,
    trim: true
  },
  confidence: {
    type: String,
    enum: ['High', 'Medium', 'Low'],
    required: true
  },
  severity: {
    type: String,
    enum: ['Mild', 'Moderate', 'Severe', 'Healthy'],
    required: true
  },
  symptoms: [{
    type: String,
    trim: true
  }],
  imageUrl: {
    type: String,
    required: true
  },
  originalFileName: {
    type: String,
    required: true
  },
  analysisResult: {
    crop_name: String,
    disease_name: String,
    confidence: String,
    symptoms: [String],
    treatment: {
      medicines: [String],
      home_remedies: [String],
      prevention: [String]
    },
    severity: String,
    immediate_action: String,
    raw_analysis: String
  },
  treatment: {
    medicines: [{
      type: String,
      trim: true
    }],
    homeRemedies: [{
      type: String,
      trim: true
    }],
    prevention: [{
      type: String,
      trim: true
    }],
    immediateAction: {
      type: String,
      trim: true
    }
  },
  status: {
    type: String,
    enum: ['detected', 'treated', 'monitoring', 'resolved'],
    default: 'detected'
  },
  treatmentApplied: {
    date: Date,
    method: String,
    notes: String
  },
  followUpRequired: {
    type: Boolean,
    default: true
  },
  location: {
    state: {
      type: String,
      trim: true
    },
    district: {
      type: String,
      trim: true
    },
    village: {
      type: String,
      trim: true
    }
  },
  cropDetails: {
    variety: String,
    plantingDate: Date,
    fieldSize: Number,
    stage: {
      type: String,
      enum: ['seedling', 'vegetative', 'flowering', 'fruiting', 'harvest']
    }
  },
  weatherConditions: {
    temperature: Number,
    humidity: Number,
    rainfall: String
  }
}, {
  timestamps: true
});

// Indexes for better performance
diseaseDetectionSchema.index({ farmerId: 1, createdAt: -1 });
diseaseDetectionSchema.index({ cropName: 1, diseaseName: 1 });
diseaseDetectionSchema.index({ severity: 1, status: 1 });
diseaseDetectionSchema.index({ createdAt: -1 });
diseaseDetectionSchema.index({ 'location.state': 1, 'location.district': 1 });

export default mongoose.model<IDiseaseDetection>('DiseaseDetection', diseaseDetectionSchema);