import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  registerNumber: string;
  department: string;
  academicYear: string;
  bio: string;
  avatarUrl: string;
  role: 'student' | 'admin';
  verificationStatus: 'pending' | 'approved' | 'rejected';
  isPrivate: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-zA-Z0-9._%+-]+@(?:student\.)?tce\.edu$/, 'Use @student.tce.edu or @tce.edu email addresses'],
    },
    passwordHash: { type: String, required: true },
    registerNumber: { type: String, required: true, trim: true, uppercase: true },
    department: {
      type: String,
      required: true,
      enum: ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'IT', 'AI&DS', 'CSBS', 'ARCH', 'MCA', 'ADMIN'],
    },
    academicYear: {
      type: String,
      required: true,
      enum: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG', 'Staff/Admin'],
    },
    bio: { type: String, default: 'TCE Student', maxlength: 250 },
    avatarUrl: { type: String, default: '' },
    role: { type: String, enum: ['student', 'admin'], default: 'student' },
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    isPrivate: { type: Boolean, default: false },
    followersCount: { type: Number, default: 0 },
    followingCount: { type: Number, default: 0 },
    postsCount: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'users' }
);

UserSchema.index({ name: 'text', department: 'text', registerNumber: 'text' });

export const User = mongoose.model<IUser>('User', UserSchema);
