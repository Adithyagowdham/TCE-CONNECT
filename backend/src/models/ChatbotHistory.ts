import mongoose, { Document, Schema } from 'mongoose';

export interface IChatbotHistory extends Document {
  user: mongoose.Types.ObjectId;
  role: 'user' | 'assistant';
  content: string;
  source: 'ollama' | 'rule-based';
  createdAt: Date;
}

const ChatbotHistorySchema = new Schema<IChatbotHistory>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    source: { type: String, enum: ['ollama', 'rule-based'], default: 'ollama' },
  },
  { timestamps: true, collection: 'chatbotHistory' }
);

export const ChatbotHistory = mongoose.model<IChatbotHistory>('ChatbotHistory', ChatbotHistorySchema);
