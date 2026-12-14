import mongoose, { Document, Schema } from 'mongoose';

export interface IMessage extends Document {
  sender: mongoose.Types.ObjectId;
  receiver: mongoose.Types.ObjectId;
  text: string;
  imageUrl: string;
  read: boolean;
  createdAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    receiver: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    text: { type: String, default: '', maxlength: 2000 },
    imageUrl: { type: String, default: '' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'messages' }
);

MessageSchema.index({ sender: 1, receiver: 1, createdAt: 1 });

export const Message = mongoose.model<IMessage>('Message', MessageSchema);
