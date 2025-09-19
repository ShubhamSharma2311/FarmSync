import mongoose, { Document, Schema } from 'mongoose';

interface IYieldListing extends Document {
  farmerId: mongoose.Types.ObjectId;
  cropName: string;
  quantity: number;
  pricePerUnit: number;
  totalPrice: number;
  location: string;
  description?: string;
  harvestDate: Date;
  images?: string[];
  status: 'available' | 'sold' | 'reserved';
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
  quantity: {
    type: Number,
    required: true,
    min: 0
  },
  pricePerUnit: {
    type: Number,
    required: true,
    min: 0
  },
  totalPrice: {
    type: Number
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  harvestDate: {
    type: Date,
    required: true
  },
  images: [{
    type: String
  }],
  status: {
    type: String,
    enum: ['available', 'sold', 'reserved'],
    default: 'available'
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
yieldListingSchema.index({ location: 1, status: 1 });
yieldListingSchema.index({ pricePerUnit: 1, status: 1 });
yieldListingSchema.index({ farmerId: 1, createdAt: -1 });

export default mongoose.model<IYieldListing>('YieldListing', yieldListingSchema);