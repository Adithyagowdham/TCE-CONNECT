import mongoose, { Document, Schema } from 'mongoose';

export interface IPost extends Document {
  author: mongoose.Types.ObjectId;
  caption: string;
  imageUrl: string;
  hashtags: string[];
  department: string;
  likesCount: number;
  commentsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const PostSchema = new Schema<IPost>(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    caption: { type: String, default: '', maxlength: 2200 },
    imageUrl: { type: String, default: '' },
    hashtags: [{ type: String, lowercase: true, trim: true }],
    department: { type: String, default: 'CSE', index: true },
    likesCount: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'posts' }
);

PostSchema.index({ caption: 'text', hashtags: 'text' });
PostSchema.index({ createdAt: -1 });

export const Post = mongoose.model<IPost>('Post', PostSchema);
