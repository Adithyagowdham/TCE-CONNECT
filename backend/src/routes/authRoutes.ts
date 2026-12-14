import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { PasswordReset } from '../models/PasswordReset';
import { ENV } from '../config/env';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';
import { Notification } from '../models/Notification';
import { rateLimit } from 'express-rate-limit';
import {
  createPasswordResetOtp,
  createPasswordResetToken,
  hashPasswordResetValue,
  matchesPasswordResetHash,
} from '../services/passwordResetCrypto';
import {
  isPasswordResetConfigured,
  sendPasswordResetOtp,
} from '../services/passwordResetEmail';

const router = Router();
const passwordResetTtlMs = 10 * 60 * 1000;
const passwordResetResendDelayMs = 60 * 1000;
const passwordResetMaxAttempts = 5;
const tceEmailPattern = /^[a-zA-Z0-9._%+-]+@(?:student\.)?tce\.edu$/;
const genericResetRequestMessage =
  'If an account exists for that email, a password reset code will be sent.';

const passwordResetRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
});
const passwordResetVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});
const passwordResetCompletionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

function signToken(userId: string): string {
  return jwt.sign({ userId }, ENV.JWT_SECRET, { expiresIn: '30d' });
}

function getTceEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  return tceEmailPattern.test(email) ? email : null;
}

function isResetSecretConfigured(): boolean {
  return Buffer.byteLength(ENV.PASSWORD_RESET_SECRET, 'utf8') >= 32;
}

router.post('/forgot-password', passwordResetRequestLimiter, async (req, res: Response) => {
  const email = getTceEmail(req.body?.email);
  if (!email) {
    res.status(400).json({ message: 'Enter a valid @student.tce.edu or @tce.edu email address.' });
    return;
  }

  if (!isPasswordResetConfigured()) {
    res.status(503).json({
      message: 'Password reset email is not configured. Contact the administrator.',
    });
    return;
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      res.status(202).json({ message: genericResetRequestMessage });
      return;
    }

    const now = new Date();
    const existing = await PasswordReset.findOne({ userId: user._id }).select('requestedAt');
    if (existing && now.getTime() - existing.requestedAt.getTime() < passwordResetResendDelayMs) {
      res.status(202).json({ message: genericResetRequestMessage });
      return;
    }

    const otp = createPasswordResetOtp();
    const otpHash = hashPasswordResetValue(
      String(user._id),
      'otp',
      otp,
      ENV.PASSWORD_RESET_SECRET
    );
    const reset = await PasswordReset.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          otpHash,
          attempts: 0,
          requestedAt: now,
          expiresAt: new Date(now.getTime() + passwordResetTtlMs),
        },
        $unset: {
          verifiedAt: 1,
          resetTokenHash: 1,
          resetTokenExpiresAt: 1,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    try {
      await sendPasswordResetOtp(email, otp);
    } catch (error) {
      console.error('Password reset email delivery failed:', error);
      await PasswordReset.deleteOne({ _id: reset._id, otpHash });
      res.status(503).json({
        message: 'Unable to send the reset email. Check the email configuration and try again.',
      });
      return;
    }

    res.status(202).json({ message: genericResetRequestMessage });
  } catch (error) {
    console.error('Forgot-password request failed:', error);
    res.status(500).json({ message: 'Could not start password reset. Please try again later.' });
  }
});

router.post('/verify-reset-otp', passwordResetVerificationLimiter, async (req, res: Response) => {
  const email = getTceEmail(req.body?.email);
  const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
  if (!email || !/^\d{6}$/.test(otp)) {
    res.status(400).json({ message: 'Enter a valid TCE email and the 6-digit reset code.' });
    return;
  }

  if (!isResetSecretConfigured()) {
    res.status(503).json({ message: 'Password reset is not configured. Contact the administrator.' });
    return;
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      res.status(400).json({ message: 'Invalid or expired reset code.' });
      return;
    }

    const now = new Date();
    const challenge = await PasswordReset.findOneAndUpdate(
      {
        userId: user._id,
        expiresAt: { $gt: now },
        attempts: { $lt: passwordResetMaxAttempts },
        verifiedAt: { $exists: false },
      },
      { $inc: { attempts: 1 } },
      { new: true }
    );

    if (
      !challenge ||
      !matchesPasswordResetHash(
        challenge.otpHash,
        hashPasswordResetValue(String(user._id), 'otp', otp, ENV.PASSWORD_RESET_SECRET)
      )
    ) {
      res.status(400).json({ message: 'Invalid or expired reset code.' });
      return;
    }

    const resetToken = createPasswordResetToken();
    const resetTokenHash = hashPasswordResetValue(
      String(user._id),
      'token',
      resetToken,
      ENV.PASSWORD_RESET_SECRET
    );
    const result = await PasswordReset.updateOne(
      {
        _id: challenge._id,
        otpHash: challenge.otpHash,
        attempts: challenge.attempts,
        expiresAt: { $gt: now },
        verifiedAt: { $exists: false },
      },
      {
        $set: {
          verifiedAt: now,
          resetTokenHash,
          resetTokenExpiresAt: new Date(now.getTime() + passwordResetTtlMs),
          expiresAt: new Date(now.getTime() + passwordResetTtlMs),
        },
      }
    );

    if (result.modifiedCount !== 1) {
      res.status(400).json({ message: 'Invalid or expired reset code.' });
      return;
    }

    res.json({ resetToken, message: 'Code verified. You can now set a new password.' });
  } catch (error) {
    console.error('Password reset code verification failed:', error);
    res.status(500).json({ message: 'Could not verify the reset code. Please try again.' });
  }
});

router.post('/reset-password', passwordResetCompletionLimiter, async (req, res: Response) => {
  const email = getTceEmail(req.body?.email);
  const resetToken = typeof req.body?.resetToken === 'string' ? req.body.resetToken : '';
  const { newPassword, confirmPassword } = req.body || {};

  if (!email || !resetToken) {
    res.status(400).json({ message: 'The reset session is invalid or expired. Request a new code.' });
    return;
  }
  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    res.status(400).json({ message: 'Password must be at least 6 characters.' });
    return;
  }
  if (newPassword !== confirmPassword) {
    res.status(400).json({ message: 'Passwords do not match.' });
    return;
  }
  if (!isResetSecretConfigured()) {
    res.status(503).json({ message: 'Password reset is not configured. Contact the administrator.' });
    return;
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      res.status(400).json({ message: 'The reset session is invalid or expired. Request a new code.' });
      return;
    }

    const now = new Date();
    const reset = await PasswordReset.findOne({
      userId: user._id,
      expiresAt: { $gt: now },
      verifiedAt: { $exists: true },
      resetTokenExpiresAt: { $gt: now },
    });
    const candidateHash = hashPasswordResetValue(
      String(user._id),
      'token',
      resetToken,
      ENV.PASSWORD_RESET_SECRET
    );

    if (!reset || !matchesPasswordResetHash(reset.resetTokenHash || '', candidateHash)) {
      res.status(400).json({ message: 'The reset session is invalid or expired. Request a new code.' });
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const consumed = await PasswordReset.deleteOne({
      _id: reset._id,
      resetTokenHash: reset.resetTokenHash,
      resetTokenExpiresAt: { $gt: now },
    });
    if (consumed.deletedCount !== 1) {
      res.status(400).json({ message: 'The reset session is invalid or expired. Request a new code.' });
      return;
    }

    const updated = await User.updateOne({ _id: user._id }, { $set: { passwordHash } });
    if (updated.matchedCount !== 1) {
      res.status(404).json({ message: 'Account no longer exists.' });
      return;
    }

    res.json({ message: 'Password reset successfully. You can now sign in.' });
  } catch (error) {
    console.error('Password reset failed:', error);
    res.status(500).json({ message: 'Could not reset the password. Please try again.' });
  }
});

router.post('/register', async (req, res: Response) => {
  try {
    const {
      name,
      email,
      password,
      confirmPassword,
      registerNumber,
      department,
      academicYear,
      verificationCode,
    } = req.body;

    if (!name || !email || !password || !confirmPassword || !registerNumber || !department || !academicYear) {
      res.status(400).json({ message: 'All fields are required' });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (!/^[a-zA-Z0-9._%+-]+@(?:student\.)?tce\.edu$/.test(normalizedEmail)) {
      res.status(400).json({ message: 'Use an official @student.tce.edu or @tce.edu email address' });
      return;
    }

    if (password !== confirmPassword) {
      res.status(400).json({ message: 'Passwords do not match' });
      return;
    }

    if (String(password).length < 6) {
      res.status(400).json({ message: 'Password must be at least 6 characters' });
      return;
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(409).json({ message: 'An account with this email already exists' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const isCodeValid =
      verificationCode &&
      String(verificationCode).trim().toUpperCase() === ENV.COLLEGE_VERIFICATION_CODE.toUpperCase();

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      registerNumber: String(registerNumber).trim().toUpperCase(),
      department,
      academicYear,
      role: 'student',
      verificationStatus: isCodeValid ? 'approved' : 'pending',
    });

    const token = signToken(String(user._id));
    const userObj = user.toObject();
    delete (userObj as unknown as Record<string, unknown>).passwordHash;

    res.status(201).json({
      token,
      user: userObj,
      message: isCodeValid
        ? 'Registration successful and verified!'
        : 'Registration successful. Pending college/admin verification.',
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

router.post('/login', async (req, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required' });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      res.status(401).json({ message: 'Invalid email or password' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ message: 'Invalid email or password' });
      return;
    }

    const token = signToken(String(user._id));
    const userObj = user.toObject();
    delete (userObj as unknown as Record<string, unknown>).passwordHash;

    res.json({ token, user: userObj });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error during login' });
  }
});

router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ user: req.user });
});

router.post('/verify-code', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { code } = req.body;
    if (!code || String(code).trim().toUpperCase() !== ENV.COLLEGE_VERIFICATION_CODE.toUpperCase()) {
      res.status(400).json({ message: 'Invalid college verification code' });
      return;
    }

    const updated = await User.findByIdAndUpdate(
      req.user!._id,
      { verificationStatus: 'approved' },
      { new: true }
    ).select('-passwordHash');

    res.json({ user: updated, message: 'Account verified successfully!' });
  } catch {
    res.status(500).json({ message: 'Verification failed' });
  }
});

router.post('/change-password', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      res.status(400).json({ message: 'Valid current and new password (min 6 chars) required' });
      return;
    }

    const user = await User.findById(req.user!._id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      res.status(400).json({ message: 'Current password is incorrect' });
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } catch {
    res.status(500).json({ message: 'Failed to change password' });
  }
});

// Admin: list pending students
router.get('/admin/pending', authenticate, requireAdmin, async (_req: AuthRequest, res: Response) => {
  const pendingUsers = await User.find({ verificationStatus: 'pending', role: 'student' })
    .select('-passwordHash')
    .sort({ createdAt: -1 });
  res.json({ users: pendingUsers });
});

// Admin: approve or reject student
router.patch('/admin/verify/:userId', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body; // 'approved' | 'rejected'
    if (!['approved', 'rejected'].includes(status)) {
      res.status(400).json({ message: 'Invalid status' });
      return;
    }

    const updated = await User.findByIdAndUpdate(
      req.params.userId,
      { verificationStatus: status },
      { new: true }
    ).select('-passwordHash');

    if (!updated) {
      res.status(404).json({ message: 'Student not found' });
      return;
    }

    await Notification.create({
      recipient: updated._id,
      actor: req.user!._id,
      type: 'verification',
      text:
        status === 'approved'
          ? 'Your TCE student account has been approved by the administrator.'
          : 'Your TCE student verification was rejected. Contact admin@tce.edu.',
    });

    res.json({ user: updated });
  } catch {
    res.status(500).json({ message: 'Failed to update verification status' });
  }
});

export default router;
