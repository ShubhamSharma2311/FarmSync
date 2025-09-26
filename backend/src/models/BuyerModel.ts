import mongoose, { Document, Schema } from 'mongoose';

export interface IBuyer extends Document {
  email: string;
  password: string;
  fullName: string;
  contactNumber: string;
  address: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  preferences: {
    productTypes: string[]; // Types of products they're interested in
    maxDistance: number; // Maximum distance willing to travel (km)
  };
  isActive: boolean;
  createdAt: Date;
}

const buyerSchema = new Schema<IBuyer>({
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
    type: String,
    required: true
  },
  contactNumber: {
    type: String,
    required: true
  },
  address: {
    street: {
      type: String,
      default: ''
    },
    city: {
      type: String,
      default: ''
    },
    state: {
      type: String,
      default: ''
    },
    pincode: {
      type: String,
      default: ''
    }
  },
  preferences: {
    productTypes: [{
      type: String,
      enum: ['Vegetables', 'Fruits', 'Grains', 'Dairy', 'Organic', 'Seeds']
    }],
    maxDistance: {
      type: Number,
      default: 50 // Default 50km
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

export default mongoose.model<IBuyer>('Buyer', buyerSchema);