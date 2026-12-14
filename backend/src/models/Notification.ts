import mongoose, { Document, Schema } from 'mongoose';

export interface INotification extends Document {
  recipient: mongoose.Types.ObjectId;
  actor: mongoose.Types.ObjectId;
  type: 'like' | 'comment' | 'follow' | 'message' | 'verification';
  post?: mongoose.Types.ObjectId;
  text: string;
  read: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['like', 'comment', 'follow', 'message', 'verification'],
      required: true,
    },
    post: { type: Schema.Types.ObjectId, ref: 'Post' },
    text: { type: String, default: '' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'notifications' }
);

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);
