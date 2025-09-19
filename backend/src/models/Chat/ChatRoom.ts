import mongoose, { Document, Schema } from 'mongoose';

interface IChatRoom extends Document {
  farmerId: mongoose.Types.ObjectId;
  consumerId: mongoose.Types.ObjectId;
  listingId?: mongoose.Types.ObjectId;
  status: 'active' | 'closed' | 'blocked';
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const chatRoomSchema = new Schema<IChatRoom>({
  farmerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  consumerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  listingId: {
    type: Schema.Types.ObjectId,
    ref: 'YieldListing'
  },
  status: {
    type: String,
    enum: ['active', 'closed', 'blocked'],
    default: 'active'
  },
  lastMessageAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Compound index to ensure unique chat rooms between farmer and consumer
chatRoomSchema.index({ farmerId: 1, consumerId: 1 }, { unique: true });
chatRoomSchema.index({ status: 1, lastMessageAt: -1 });

export default mongoose.model<IChatRoom>('ChatRoom', chatRoomSchema);