import mongoose, { Document, Schema } from 'mongoose';

interface IMessage extends Document {
  chatRoomId: mongoose.Types.ObjectId;
  senderId: mongoose.Types.ObjectId;
  message: string;
  messageType: 'text' | 'image' | 'location' | 'contact' | 'offer';
  metadata?: {
    fileName?: string;
    fileSize?: number;
    coordinates?: {
      lat: number;
      lng: number;
    };
    offerDetails?: {
      quantity: number;
      pricePerUnit: number;
      totalAmount: number;
    };
  };
  readBy: {
    userId: mongoose.Types.ObjectId;
    readAt: Date;
  }[];
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>({
  chatRoomId: {
    type: Schema.Types.ObjectId,
    ref: 'ChatRoom',
    required: true
  },
  senderId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  message: {
    type: String,
    required: true
  },
  messageType: {
    type: String,
    enum: ['text', 'image', 'location', 'contact', 'offer'],
    default: 'text'
  },
  metadata: {
    fileName: String,
    fileSize: Number,
    coordinates: {
      lat: Number,
      lng: Number
    },
    offerDetails: {
      quantity: Number,
      pricePerUnit: Number,
      totalAmount: Number
    }
  },
  readBy: [{
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }],
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes for better performance
messageSchema.index({ chatRoomId: 1, createdAt: -1 });
messageSchema.index({ senderId: 1 });

export default mongoose.model<IMessage>('Message', messageSchema);