import mongoose, { Document, Schema } from 'mongoose';

export interface IPasswordReset extends Document {
  userId: mongoose.Types.ObjectId;
  otpHash: string;
  attempts: number;
  requestedAt: Date;
  expiresAt: Date;
  verifiedAt?: Date;
  resetTokenHash?: string;
  resetTokenExpiresAt?: Date;
}

const PasswordResetSchema = new Schema<IPasswordReset>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    otpHash: { type: String, required: true },
    attempts: { type: Number, required: true, default: 0 },
    requestedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true, expires: 0 },
    verifiedAt: { type: Date },
    resetTokenHash: { type: String },
    resetTokenExpiresAt: { type: Date },
  },
  { timestamps: true, collection: 'password_resets' }
);

export const PasswordReset = mongoose.model<IPasswordReset>('PasswordReset', PasswordResetSchema);
