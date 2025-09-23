import mongoose, { Document, Schema } from 'mongoose';

export interface IJobRequest extends Document {
  farmerId: mongoose.Types.ObjectId;
  jobId: string;
  jobDetails: {
    title: string;
    description: string;
    category: 'farm-laborer' | 'tractor-operator' | 'harvester-operator' | 'irrigation-specialist' | 'pesticide-sprayer' | 'skilled-farmer' | 'other';
    workType: string; // e.g., 'wheat-harvesting', 'cotton-picking'
    urgency: 'low' | 'medium' | 'high' | 'emergency';
    skillsRequired: string[];
    experienceRequired: number; // minimum years
  };
  location: {
    farmAddress: string;
    village: string;
    district: string;
    state: string;
    coordinates?: {
      latitude: number;
      longitude: number;
    };
    workRadius: number; // km - search radius for workers
  };
  schedule: {
    startDate: Date;
    endDate: Date;
    workingHours: {
      startTime: string;
      endTime: string;
      hoursPerDay: number;
    };
    flexibleDates: boolean;
    totalWorkDays: number;
  };
  compensation: {
    paymentType: 'daily' | 'hourly' | 'contract' | 'per-acre';
    rateOffered: number;
    totalBudget: number;
    paymentTerms: 'daily' | 'weekly' | 'after-completion' | 'advance-partial';
    negotiable: boolean;
    additionalBenefits: string[]; // e.g., ['meals', 'accommodation', 'transport']
  };
  requirements: {
    numberOfWorkers: number;
    equipmentProvided: boolean;
    equipmentRequired: string[];
    accommodationProvided: boolean;
    mealsProvided: boolean;
    transportProvided: boolean;
    specialRequirements: string[];
  };
  applications: [{
    workerId: mongoose.Types.ObjectId;
    appliedAt: Date;
    status: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
    workerRate: number;
    availability: {
      startDate: Date;
      endDate: Date;
    };
    message?: string;
    farmerResponse?: string;
    responseDate?: Date;
  }];
  selectedWorkers: [{
    workerId: mongoose.Types.ObjectId;
    agreedRate: number;
    startDate: Date;
    endDate: Date;
    status: 'confirmed' | 'in-progress' | 'completed' | 'cancelled';
  }];
  jobProgress: {
    status: 'draft' | 'posted' | 'in-progress' | 'completed' | 'cancelled';
    workStarted: boolean;
    workCompleted: boolean;
    completionDate?: Date;
    actualHoursWorked?: number;
    qualityRating?: number; // 1-5
    farmerSatisfaction?: number; // 1-5
  };
  communication: [{
    from: 'farmer' | 'worker';
    userId: mongoose.Types.ObjectId;
    message: string;
    timestamp: Date;
    messageType: 'text' | 'offer' | 'counter-offer' | 'acceptance' | 'update';
  }];
  reviews: {
    farmerReview?: {
      rating: number;
      comment: string;
      workQuality: number;
      punctuality: number;
      communication: number;
      wouldHireAgain: boolean;
    };
    workerReviews: [{
      workerId: mongoose.Types.ObjectId;
      rating: number;
      comment: string;
      treatmentRating: number;
      paymentOnTime: boolean;
      wouldWorkAgain: boolean;
    }];
  };
  metadata: {
    viewsCount: number;
    applicationsCount: number;
    source: 'app' | 'web' | 'referral';
    tags: string[];
  };
  createdAt: Date;
  updatedAt: Date;
}

const jobRequestSchema = new Schema<IJobRequest>({
  farmerId: {
    type: Schema.Types.ObjectId,
    ref: 'Farmer',
    required: true,
    index: true
  },
  jobId: {
    type: String,
    required: true,
    unique: true,
    default: () => `JOB-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`
  },
  jobDetails: {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },
    category: {
      type: String,
      enum: ['farm-laborer', 'tractor-operator', 'harvester-operator', 'irrigation-specialist', 'pesticide-sprayer', 'skilled-farmer', 'other'],
      required: true
    },
    workType: {
      type: String,
      required: true,
      trim: true
    },
    urgency: {
      type: String,
      enum: ['low', 'medium', 'high', 'emergency'],
      default: 'medium'
    },
    skillsRequired: [{
      type: String,
      trim: true
    }],
    experienceRequired: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  location: {
    farmAddress: {
      type: String,
      required: true,
      trim: true
    },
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
    },
    workRadius: {
      type: Number,
      default: 25,
      min: 1,
      max: 100
    }
  },
  schedule: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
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
      hoursPerDay: {
        type: Number,
        required: true,
        min: 1,
        max: 16
      }
    },
    flexibleDates: {
      type: Boolean,
      default: false
    },
    totalWorkDays: {
      type: Number,
      required: true,
      min: 1
    }
  },
  compensation: {
    paymentType: {
      type: String,
      enum: ['daily', 'hourly', 'contract', 'per-acre'],
      required: true
    },
    rateOffered: {
      type: Number,
      required: true,
      min: 0
    },
    totalBudget: {
      type: Number,
      required: true,
      min: 0
    },
    paymentTerms: {
      type: String,
      enum: ['daily', 'weekly', 'after-completion', 'advance-partial'],
      default: 'after-completion'
    },
    negotiable: {
      type: Boolean,
      default: true
    },
    additionalBenefits: [String]
  },
  requirements: {
    numberOfWorkers: {
      type: Number,
      required: true,
      min: 1,
      max: 50
    },
    equipmentProvided: {
      type: Boolean,
      default: false
    },
    equipmentRequired: [String],
    accommodationProvided: {
      type: Boolean,
      default: false
    },
    mealsProvided: {
      type: Boolean,
      default: false
    },
    transportProvided: {
      type: Boolean,
      default: false
    },
    specialRequirements: [String]
  },
  applications: [{
    workerId: {
      type: Schema.Types.ObjectId,
      ref: 'Worker',
      required: true
    },
    appliedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'withdrawn'],
      default: 'pending'
    },
    workerRate: {
      type: Number,
      required: true
    },
    availability: {
      startDate: Date,
      endDate: Date
    },
    message: String,
    farmerResponse: String,
    responseDate: Date
  }],
  selectedWorkers: [{
    workerId: {
      type: Schema.Types.ObjectId,
      ref: 'Worker',
      required: true
    },
    agreedRate: {
      type: Number,
      required: true
    },
    startDate: Date,
    endDate: Date,
    status: {
      type: String,
      enum: ['confirmed', 'in-progress', 'completed', 'cancelled'],
      default: 'confirmed'
    }
  }],
  jobProgress: {
    status: {
      type: String,
      enum: ['draft', 'posted', 'in-progress', 'completed', 'cancelled'],
      default: 'draft'
    },
    workStarted: {
      type: Boolean,
      default: false
    },
    workCompleted: {
      type: Boolean,
      default: false
    },
    completionDate: Date,
    actualHoursWorked: Number,
    qualityRating: {
      type: Number,
      min: 1,
      max: 5
    },
    farmerSatisfaction: {
      type: Number,
      min: 1,
      max: 5
    }
  },
  communication: [{
    from: {
      type: String,
      enum: ['farmer', 'worker'],
      required: true
    },
    userId: {
      type: Schema.Types.ObjectId,
      required: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    messageType: {
      type: String,
      enum: ['text', 'offer', 'counter-offer', 'acceptance', 'update'],
      default: 'text'
    }
  }],
  reviews: {
    farmerReview: {
      rating: {
        type: Number,
        min: 1,
        max: 5
      },
      comment: String,
      workQuality: {
        type: Number,
        min: 1,
        max: 5
      },
      punctuality: {
        type: Number,
        min: 1,
        max: 5
      },
      communication: {
        type: Number,
        min: 1,
        max: 5
      },
      wouldHireAgain: Boolean
    },
    workerReviews: [{
      workerId: {
        type: Schema.Types.ObjectId,
        ref: 'Worker'
      },
      rating: {
        type: Number,
        min: 1,
        max: 5
      },
      comment: String,
      treatmentRating: {
        type: Number,
        min: 1,
        max: 5
      },
      paymentOnTime: Boolean,
      wouldWorkAgain: Boolean
    }]
  },
  metadata: {
    viewsCount: {
      type: Number,
      default: 0
    },
    applicationsCount: {
      type: Number,
      default: 0
    },
    source: {
      type: String,
      enum: ['app', 'web', 'referral'],
      default: 'app'
    },
    tags: [String]
  }
}, {
  timestamps: true
});

// Indexes for better performance
jobRequestSchema.index({ farmerId: 1, createdAt: -1 });
jobRequestSchema.index({ 'location.district': 1, 'location.state': 1 });
jobRequestSchema.index({ 'jobDetails.category': 1 });
jobRequestSchema.index({ 'jobProgress.status': 1 });
jobRequestSchema.index({ 'schedule.startDate': 1 });
jobRequestSchema.index({ 'jobDetails.urgency': 1 });

// Text search index
jobRequestSchema.index({
  'jobDetails.title': 'text',
  'jobDetails.description': 'text',
  'jobDetails.skillsRequired': 'text'
});

// Geospatial index for location-based queries
jobRequestSchema.index({ 'location.coordinates': '2dsphere' });

export default mongoose.model<IJobRequest>('JobRequest', jobRequestSchema);