import mongoose, { Document, Schema } from 'mongoose';

export interface IWorker extends Document {
  email: string;
  password: string;
  fullName?: string;
  contactNumber: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
  };
  workType: string;
  specialization: string;
  dailyRate: number;
  isAvailable: boolean;
  createdAt: Date;
}

const workerSchema = new Schema<IWorker>({
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  fullName: {
    type: String
  },
  contactNumber: {
    type: String,
    required: true
  },
  location: {
    latitude: {
      type: Number,
      default: 0
    },
    longitude: {
      type: Number,
      default: 0
    },
    address: {
      type: String,
      default: ''
    }
  },
  workType: {
    type: String,
    enum: ['Labor', 'Technical', 'Machinery', 'Supervision'],
    default: 'Labor'
  },
  specialization: {
    type: String,
    enum: ['Planting', 'Harvesting', 'Irrigation', 'Pest Control', 'General'],
    default: 'General'
  },
  dailyRate: {
    type: Number,
    default: 500
  },
  isAvailable: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

export default mongoose.model<IWorker>('Worker', workerSchema);