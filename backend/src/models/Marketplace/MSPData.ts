import mongoose, { Document, Schema } from 'mongoose';

interface IMSPData extends Document {
  cropName: string;
  variety?: string;
  mspPrice: number;
  marketPrice: number;
  state: string;
  district?: string;
  market: string;
  date: Date;
  unit: string;
  source: 'government' | 'market' | 'api';
  createdAt: Date;
  updatedAt: Date;
}

const mspDataSchema = new Schema<IMSPData>({
  cropName: {
    type: String,
    required: true,
    trim: true
  },
  variety: {
    type: String,
    trim: true
  },
  mspPrice: {
    type: Number,
    required: true,
    min: 0
  },
  marketPrice: {
    type: Number,
    required: true,
    min: 0
  },
  state: {
    type: String,
    required: true,
    trim: true
  },
  district: {
    type: String,
    trim: true
  },
  market: {
    type: String,
    required: true,
    trim: true
  },
  date: {
    type: Date,
    required: true
  },
  unit: {
    type: String,
    required: true,
    default: 'quintal'
  },
  source: {
    type: String,
    enum: ['government', 'market', 'api'],
    default: 'api'
  }
}, {
  timestamps: true
});

// Indexes for better performance
mspDataSchema.index({ cropName: 1, date: -1 });
mspDataSchema.index({ state: 1, district: 1, date: -1 });
mspDataSchema.index({ date: -1 });

export default mongoose.model<IMSPData>('MSPData', mspDataSchema);