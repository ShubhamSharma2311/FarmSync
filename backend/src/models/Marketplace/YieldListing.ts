import mongoose, { Document, Schema } from 'mongoose';

interface IYieldListing extends Document {
  farmerId: mongoose.Types.ObjectId;
  cropName: string;
  variety?: string;
  quantity: number;
  pricePerUnit: number;
  totalPrice: number;
  location: {
    state: string;
    district: string;
    address: string;
  };
  description?: string;
  harvestDate: Date;
  images?: string[];
  quality: 'premium' | 'standard' | 'basic';
  organicCertified: boolean;
  status: 'available' | 'sold' | 'reserved';
  views: number;
  contactCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const yieldListingSchema = new Schema<IYieldListing>({
  farmerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  cropName: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  variety: {
    type: String,
    trim: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: function(v: number) {
        return v > 0;
      },
      message: 'Quantity must be greater than 0'
    }
  },
  pricePerUnit: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: function(v: number) {
        return v > 0;
      },
      message: 'Price per unit must be greater than 0'
    }
  },
  totalPrice: {
    type: Number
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
    address: {
      type: String,
      required: true,
      trim: true
    }
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  harvestDate: {
    type: Date,
    required: true,
    validate: {
      validator: function(v: Date) {
        return v <= new Date();
      },
      message: 'Harvest date cannot be in the future'
    }
  },
  images: [{
    type: String,
    validate: {
      validator: function(v: string) {
        return /\.(jpg|jpeg|png|webp)$/i.test(v);
      },
      message: 'Images must be valid image files'
    }
  }],
  quality: {
    type: String,
    enum: ['premium', 'standard', 'basic'],
    default: 'standard'
  },
  organicCertified: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['available', 'sold', 'reserved'],
    default: 'available'
  },
  views: {
    type: Number,
    default: 0
  },
  contactCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Calculate total price before saving
yieldListingSchema.pre('save', function(next) {
  this.totalPrice = this.quantity * this.pricePerUnit;
  next();
});

// Indexes for better search performance
yieldListingSchema.index({ cropName: 1, status: 1 });
yieldListingSchema.index({ 'location.state': 1, 'location.district': 1, status: 1 });
yieldListingSchema.index({ pricePerUnit: 1, status: 1 });
yieldListingSchema.index({ quality: 1, organicCertified: 1, status: 1 });
yieldListingSchema.index({ farmerId: 1, createdAt: -1 });
yieldListingSchema.index({ createdAt: -1, status: 1 });

export default mongoose.model<IYieldListing>('YieldListing', yieldListingSchema);