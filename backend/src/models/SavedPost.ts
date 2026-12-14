import mongoose, { Document, Schema } from 'mongoose';

export interface ISavedPost extends Document {
  user: mongoose.Types.ObjectId;
  post: mongoose.Types.ObjectId;
  createdAt: Date;
}

const SavedPostSchema = new Schema<ISavedPost>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    post: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
  },
  { timestamps: true, collection: 'savedPosts' }
);

SavedPostSchema.index({ user: 1, post: 1 }, { unique: true });

export const SavedPost = mongoose.model<ISavedPost>('SavedPost', SavedPostSchema);
