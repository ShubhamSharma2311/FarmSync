import mongoose, { Document, Schema } from 'mongoose';

export interface ICropRecommendation extends Document {
  farmerId: mongoose.Types.ObjectId;
  requestId: string;
  location: {
    state: string;
    district: string;
    village?: string;
    coordinates?: {
      latitude: number;
      longitude: number;
    };
  };
  soilInfo: {
    soilType: 'clay' | 'sandy' | 'loam' | 'silt' | 'chalky' | 'peaty' | 'desert' | 'alluvial' | 'black' | 'red';
    ph: number;
    nutrientLevels?: {
      nitrogen: 'low' | 'medium' | 'high';
      phosphorus: 'low' | 'medium' | 'high';
      potassium: 'low' | 'medium' | 'high';
    };
    organicMatter?: number;
  };
  farmDetails: {
    landSize: number; // in acres
    irrigationType: 'rain-fed' | 'tube-well' | 'canal' | 'drip' | 'sprinkler';
    previousCrops: string[];
    budget: number; // in rupees
  };
  seasonInfo: {
    currentSeason: 'kharif' | 'rabi' | 'zaid';
    plantingMonth: string;
    expectedHarvestMonth?: string;
  };
  preferences: {
    cropType?: 'food-grain' | 'cash-crop' | 'commercial' | 'vegetable' | 'fruit';
    organicFarming?: boolean;
    marketPreference?: 'local' | 'export' | 'industrial';
    riskTolerance?: 'low' | 'medium' | 'high';
  };
  recommendations: [{
    cropName: string;
    variety: string;
    confidence: number; // 0-100%
    expectedYield: number; // quintals per acre
    estimatedRevenue: number; // rupees per acre
    investmentRequired: number; // rupees
    profitMargin: number; // percentage
    reasons: string[];
    advantages: string[];
    challenges: string[];
    cultivation: {
      seedingDate: string;
      harvestDate: string;
      growthDuration: number; // days
      waterRequirement: 'low' | 'medium' | 'high';
      laborRequirement: 'low' | 'medium' | 'high';
    };
    marketInfo: {
      currentMSP?: number;
      marketDemand: 'low' | 'medium' | 'high';
      exportPotential?: boolean;
    };
  }];
  aiAnalysis: {
    model: string;
    analysisDate: Date;
    weatherFactors: string[];
    soilSuitability: number; // 0-100%
    marketTrends: string[];
    riskAssessment: string[];
  };
  status: 'pending' | 'completed' | 'implemented' | 'cancelled';
  feedback?: {
    rating: number; // 1-5
    comments?: string;
    implemented?: boolean;
    actualYield?: number;
    actualRevenue?: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const cropRecommendationSchema = new Schema<ICropRecommendation>({
  farmerId: {
    type: Schema.Types.ObjectId,
    ref: 'Farmer',
    required: true,
    index: true
  },
  requestId: {
    type: String,
    required: true,
    unique: true,
    default: () => `CR-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  },
  location: {
    state: {
      type: String,
      required: true,
      trim: true
    },
    district: {
      type: String,
      required: true,
      trim: true
    },
    village: {
      type: String,
      trim: true
    },
    coordinates: {
      latitude: {
        type: Number,
        min: -90,
        max: 90
      },
      longitude: {
        type: Number,
        min: -180,
        max: 180
      }
    }
  },
  soilInfo: {
    soilType: {
      type: String,
      enum: ['clay', 'sandy', 'loam', 'silt', 'chalky', 'peaty', 'desert', 'alluvial', 'black', 'red'],
      required: true
    },
    ph: {
      type: Number,
      required: true,
      min: 0,
      max: 14
    },
    nutrientLevels: {
      nitrogen: {
        type: String,
        enum: ['low', 'medium', 'high']
      },
      phosphorus: {
        type: String,
        enum: ['low', 'medium', 'high']
      },
      potassium: {
        type: String,
        enum: ['low', 'medium', 'high']
      }
    },
    organicMatter: {
      type: Number,
      min: 0,
      max: 100
    }
  },
  farmDetails: {
    landSize: {
      type: Number,
      required: true,
      min: 0.1
    },
    irrigationType: {
      type: String,
      enum: ['rain-fed', 'tube-well', 'canal', 'drip', 'sprinkler'],
      required: true
    },
    previousCrops: [{
      type: String,
      trim: true
    }],
    budget: {
      type: Number,
      required: true,
      min: 0
    }
  },
  seasonInfo: {
    currentSeason: {
      type: String,
      enum: ['kharif', 'rabi', 'zaid'],
      required: true
    },
    plantingMonth: {
      type: String,
      required: true
    },
    expectedHarvestMonth: String
  },
  preferences: {
    cropType: {
      type: String,
      enum: ['food-grain', 'cash-crop', 'commercial', 'vegetable', 'fruit']
    },
    organicFarming: {
      type: Boolean,
      default: false
    },
    marketPreference: {
      type: String,
      enum: ['local', 'export', 'industrial']
    },
    riskTolerance: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium'
    }
  },
  recommendations: [{
    cropName: {
      type: String,
      required: true,
      trim: true
    },
    variety: {
      type: String,
      required: true,
      trim: true
    },
    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    expectedYield: {
      type: Number,
      required: true,
      min: 0
    },
    estimatedRevenue: {
      type: Number,
      required: true,
      min: 0
    },
    investmentRequired: {
      type: Number,
      required: true,
      min: 0
    },
    profitMargin: {
      type: Number,
      required: true
    },
    reasons: [{
      type: String,
      trim: true
    }],
    advantages: [{
      type: String,
      trim: true
    }],
    challenges: [{
      type: String,
      trim: true
    }],
    cultivation: {
      seedingDate: {
        type: String,
        required: true
      },
      harvestDate: {
        type: String,
        required: true
      },
      growthDuration: {
        type: Number,
        required: true,
        min: 1
      },
      waterRequirement: {
        type: String,
        enum: ['low', 'medium', 'high'],
        required: true
      },
      laborRequirement: {
        type: String,
        enum: ['low', 'medium', 'high'],
        required: true
      }
    },
    marketInfo: {
      currentMSP: Number,
      marketDemand: {
        type: String,
        enum: ['low', 'medium', 'high'],
        required: true
      },
      exportPotential: Boolean
    }
  }],
  aiAnalysis: {
    model: {
      type: String,
      default: 'gemini-2.5-flash'
    },
    analysisDate: {
      type: Date,
      default: Date.now
    },
    weatherFactors: [String],
    soilSuitability: {
      type: Number,
      min: 0,
      max: 100
    },
    marketTrends: [String],
    riskAssessment: [String]
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'implemented', 'cancelled'],
    default: 'pending'
  },
  feedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comments: String,
    implemented: Boolean,
    actualYield: Number,
    actualRevenue: Number
  }
}, {
  timestamps: true
});

// Indexes for better performance
cropRecommendationSchema.index({ farmerId: 1, createdAt: -1 });
cropRecommendationSchema.index({ 'location.state': 1, 'location.district': 1 });
cropRecommendationSchema.index({ status: 1 });
cropRecommendationSchema.index({ 'seasonInfo.currentSeason': 1 });

export default mongoose.model<ICropRecommendation>('CropRecommendation', cropRecommendationSchema);