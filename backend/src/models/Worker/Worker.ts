import mongoose, { Document, Schema } from 'mongoose';

export interface IWorker extends Document {
  userId: mongoose.Types.ObjectId; // Reference to User/AuthModel
  personalInfo: {
    name: string;
    phone: string;
    email?: string;
    age: number;
    gender: 'male' | 'female' | 'other';
    profileImage?: string;
    aadharNumber?: string;
    address: {
      village: string;
      district: string;
      state: string;
      pincode: string;
      fullAddress: string;
    };
  };
  workInfo: {
    category: 'farm-laborer' | 'tractor-operator' | 'harvester-operator' | 'irrigation-specialist' | 'pesticide-sprayer' | 'skilled-farmer' | 'other';
    specializations: string[]; // e.g., ['wheat-harvesting', 'cotton-picking', 'rice-transplanting']
    experience: number; // years
    skills: string[]; // e.g., ['tractor-driving', 'crop-cutting', 'seed-sowing']
    certifications?: string[]; // e.g., ['pesticide-license', 'machinery-operator']
    languages: string[]; // e.g., ['hindi', 'punjabi', 'english']
  };
  availability: {
    status: 'available' | 'busy' | 'not-available';
    currentLocation: {
      village: string;
      district: string;
      state: string;
      coordinates?: {
        latitude: number;
        longitude: number;
      };
    };
    workRadius: number; // km - how far willing to travel for work
    availableDates: {
      startDate: Date;
      endDate: Date;
    };
    workingHours: {
      startTime: string; // e.g., '06:00'
      endTime: string; // e.g., '18:00'
      flexibleTiming: boolean;
    };
    emergencyAvailable: boolean; // available for urgent work
  };
  pricing: {
    dailyRate: number; // per day in rupees
    hourlyRate?: number; // per hour in rupees
    seasonalRate?: number; // for seasonal contracts
    negotiable: boolean;
    currency: string;
    paymentTerms: 'daily' | 'weekly' | 'after-completion' | 'advance-partial';
  };
  equipment: [{
    type: string; // e.g., 'tractor', 'harvester', 'sprayer'
    model?: string;
    condition: 'excellent' | 'good' | 'fair';
    includesOperator: boolean;
    dailyRent?: number;
  }];
  ratings: {
    averageRating: number; // 0-5
    totalReviews: number;
    reliability: number; // 0-5
    skillLevel: number; // 0-5
    communication: number; // 0-5
  };
  workHistory: [{
    farmerId: mongoose.Types.ObjectId;
    jobType: string;
    workDates: {
      startDate: Date;
      endDate: Date;
    };
    location: {
      village: string;
      district: string;
      state: string;
    };
    earnings: number;
    rating: number;
    feedback?: string;
    completed: boolean;
  }];
  verificationStatus: {
    phoneVerified: boolean;
    aadharVerified: boolean;
    profileVerified: boolean;
    backgroundChecked: boolean;
    documentsUploaded: string[];
  };
  preferences: {
    preferredCrops: string[]; // crops they prefer to work with
    preferredSeasons: ('kharif' | 'rabi' | 'zaid')[];
    workTypes: string[]; // types of farm work they prefer
    transportationAvailable: boolean;
    accommodationRequired: boolean;
  };
  socialProof: {
    testimonials: [{
      farmerId: mongoose.Types.ObjectId;
      farmerName: string;
      comment: string;
      rating: number;
      date: Date;
    }];
    completedJobs: number;
    repeatClients: number;
    onTimeCompletion: number; // percentage
  };
  contactStats: {
    profileViews: number;
    contactsReceived: number;
    jobsCompleted: number;
    lastActive: Date;
  };
  status: 'active' | 'inactive' | 'suspended' | 'pending-verification';
  createdAt: Date;
  updatedAt: Date;
}

const workerSchema = new Schema<IWorker>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  personalInfo: {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      match: /^[+]?[\d\-\(\)\s]+$/
    },
    email: {
      type: String,
      lowercase: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },
    age: {
      type: Number,
      required: true,
      min: 16,
      max: 70
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      required: true
    },
    profileImage: String,
    aadharNumber: {
      type: String,
      match: /^\d{12}$/
    },
    address: {
      village: {
        type: String,
        required: true,
        trim: true
      },
      district: {
        type: String,
        required: true,
        trim: true
      },
      state: {
        type: String,
        required: true,
        trim: true
      },
      pincode: {
        type: String,
        required: true,
        match: /^\d{6}$/
      },
      fullAddress: {
        type: String,
        required: true,
        trim: true
      }
    }
  },
  workInfo: {
    category: {
      type: String,
      enum: ['farm-laborer', 'tractor-operator', 'harvester-operator', 'irrigation-specialist', 'pesticide-sprayer', 'skilled-farmer', 'other'],
      required: true
    },
    specializations: [{
      type: String,
      trim: true
    }],
    experience: {
      type: Number,
      required: true,
      min: 0,
      max: 50
    },
    skills: [{
      type: String,
      required: true,
      trim: true
    }],
    certifications: [String],
    languages: [{
      type: String,
      required: true,
      trim: true
    }]
  },
  availability: {
    status: {
      type: String,
      enum: ['available', 'busy', 'not-available'],
      default: 'available'
    },
    currentLocation: {
      village: {
        type: String,
        required: true,
        trim: true
      },
      district: {
        type: String,
        required: true,
        trim: true
      },
      state: {
        type: String,
        required: true,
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
    workRadius: {
      type: Number,
      required: true,
      min: 1,
      max: 500,
      default: 25
    },
    availableDates: {
      startDate: {
        type: Date,
        required: true
      },
      endDate: {
        type: Date,
        required: true
      }
    },
    workingHours: {
      startTime: {
        type: String,
        required: true,
        match: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
      },
      endTime: {
        type: String,
        required: true,
        match: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
      },
      flexibleTiming: {
        type: Boolean,
        default: true
      }
    },
    emergencyAvailable: {
      type: Boolean,
      default: false
    }
  },
  pricing: {
    dailyRate: {
      type: Number,
      required: true,
      min: 100,
      max: 10000
    },
    hourlyRate: {
      type: Number,
      min: 20,
      max: 1000
    },
    seasonalRate: Number,
    negotiable: {
      type: Boolean,
      default: true
    },
    currency: {
      type: String,
      default: 'INR'
    },
    paymentTerms: {
      type: String,
      enum: ['daily', 'weekly', 'after-completion', 'advance-partial'],
      default: 'daily'
    }
  },
  equipment: [{
    type: {
      type: String,
      required: true,
      trim: true
    },
    model: String,
    condition: {
      type: String,
      enum: ['excellent', 'good', 'fair'],
      required: true
    },
    includesOperator: {
      type: Boolean,
      default: true
    },
    dailyRent: Number
  }],
  ratings: {
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    totalReviews: {
      type: Number,
      default: 0
    },
    reliability: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    skillLevel: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    communication: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    }
  },
  workHistory: [{
    farmerId: {
      type: Schema.Types.ObjectId,
      ref: 'Farmer',
      required: true
    },
    jobType: {
      type: String,
      required: true,
      trim: true
    },
    workDates: {
      startDate: {
        type: Date,
        required: true
      },
      endDate: {
        type: Date,
        required: true
      }
    },
    location: {
      village: String,
      district: String,
      state: String
    },
    earnings: {
      type: Number,
      required: true,
      min: 0
    },
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    feedback: String,
    completed: {
      type: Boolean,
      default: false
    }
  }],
  verificationStatus: {
    phoneVerified: {
      type: Boolean,
      default: false
    },
    aadharVerified: {
      type: Boolean,
      default: false
    },
    profileVerified: {
      type: Boolean,
      default: false
    },
    backgroundChecked: {
      type: Boolean,
      default: false
    },
    documentsUploaded: [String]
  },
  preferences: {
    preferredCrops: [String],
    preferredSeasons: [{
      type: String,
      enum: ['kharif', 'rabi', 'zaid']
    }],
    workTypes: [String],
    transportationAvailable: {
      type: Boolean,
      default: false
    },
    accommodationRequired: {
      type: Boolean,
      default: false
    }
  },
  socialProof: {
    testimonials: [{
      farmerId: {
        type: Schema.Types.ObjectId,
        ref: 'Farmer'
      },
      farmerName: String,
      comment: String,
      rating: {
        type: Number,
        min: 1,
        max: 5
      },
      date: {
        type: Date,
        default: Date.now
      }
    }],
    completedJobs: {
      type: Number,
      default: 0
    },
    repeatClients: {
      type: Number,
      default: 0
    },
    onTimeCompletion: {
      type: Number,
      default: 100,
      min: 0,
      max: 100
    }
  },
  contactStats: {
    profileViews: {
      type: Number,
      default: 0
    },
    contactsReceived: {
      type: Number,
      default: 0
    },
    jobsCompleted: {
      type: Number,
      default: 0
    },
    lastActive: {
      type: Date,
      default: Date.now
    }
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'pending-verification'],
    default: 'pending-verification'
  }
}, {
  timestamps: true
});

// Indexes for efficient querying
workerSchema.index({ userId: 1 });
workerSchema.index({ 'availability.status': 1 });
workerSchema.index({ 'availability.currentLocation.district': 1, 'availability.currentLocation.state': 1 });
workerSchema.index({ 'workInfo.category': 1 });
workerSchema.index({ 'ratings.averageRating': -1 });
workerSchema.index({ 'personalInfo.phone': 1 });
workerSchema.index({ status: 1 });

// Text indexes for search
workerSchema.index({
  'personalInfo.name': 'text',
  'workInfo.skills': 'text',
  'workInfo.specializations': 'text'
});

// Geospatial index for location-based queries
workerSchema.index({ 'availability.currentLocation.coordinates': '2dsphere' });

export default mongoose.model<IWorker>('Worker', workerSchema);