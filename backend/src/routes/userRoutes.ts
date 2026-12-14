import { Router, Response } from 'express';
import { User } from '../models/User';
import { Follow } from '../models/Follow';
import { Post } from '../models/Post';
import { Notification } from '../models/Notification';
import { authenticate, requireVerified, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.get('/suggestions', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const followingDocs = await Follow.find({ follower: req.user!._id }).select('following');
    const followingIds = followingDocs.map((f) => f.following);

    const suggestions = await User.find({
      _id: { $nin: [req.user!._id, ...followingIds] },
      verificationStatus: 'approved',
    })
      .select('-passwordHash')
      .limit(6)
      .sort({ followersCount: -1 });

    res.json({ users: suggestions });
  } catch {
    res.status(500).json({ message: 'Failed to load suggestions' });
  }
});

router.get('/search', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const q = String(req.query.q || '').trim();
    const department = String(req.query.department || '').trim();

    const filter: Record<string, unknown> = { verificationStatus: 'approved' };
    if (department && department !== 'ALL') {
      filter.department = department;
    }
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { registerNumber: { $regex: q, $options: 'i' } },
        { department: { $regex: q, $options: 'i' } },
      ];
    }

    const users = await User.find(filter).select('-passwordHash').limit(30).sort({ name: 1 });
    res.json({ users });
  } catch {
    res.status(500).json({ message: 'Failed to search students' });
  }
});

router.get('/:id', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.params.id).select('-passwordHash');
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const isFollowing = await Follow.exists({ follower: req.user!._id, following: user._id });
    const posts = await Post.find({ author: user._id }).sort({ createdAt: -1 });

    res.json({ user, isFollowing: Boolean(isFollowing), posts });
  } catch {
    res.status(500).json({ message: 'Failed to load profile' });
  }
});

router.put('/profile', authenticate, requireVerified, upload.single('avatar'), async (req: AuthRequest, res: Response) => {
  try {
    const { name, bio, department, academicYear, isPrivate } = req.body;
    const updates: Record<string, unknown> = {};

    if (name) updates.name = String(name).trim();
    if (bio !== undefined) updates.bio = String(bio).trim();
    if (department) updates.department = department;
    if (academicYear) updates.academicYear = academicYear;
    if (isPrivate !== undefined) updates.isPrivate = isPrivate === 'true' || isPrivate === true;
    if (req.file) updates.avatarUrl = `/uploads/${req.file.filename}`;

    const updated = await User.findByIdAndUpdate(req.user!._id, updates, { new: true }).select('-passwordHash');
    res.json({ user: updated });
  } catch {
    res.status(500).json({ message: 'Failed to update profile' });
  }
});

router.post('/:id/follow', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const targetId = req.params.id;
    if (String(req.user!._id) === targetId) {
      res.status(400).json({ message: 'Cannot follow yourself' });
      return;
    }

    const existing = await Follow.findOne({ follower: req.user!._id, following: targetId });
    if (existing) {
      await existing.deleteOne();
      await User.findByIdAndUpdate(req.user!._id, { $inc: { followingCount: -1 } });
      await User.findByIdAndUpdate(targetId, { $inc: { followersCount: -1 } });
      res.json({ following: false });
      return;
    }

    await Follow.create({ follower: req.user!._id, following: targetId });
    await User.findByIdAndUpdate(req.user!._id, { $inc: { followingCount: 1 } });
    await User.findByIdAndUpdate(targetId, { $inc: { followersCount: 1 } });

    await Notification.create({
      recipient: targetId,
      actor: req.user!._id,
      type: 'follow',
      text: `${req.user!.name} started following you`,
    });

    res.json({ following: true });
  } catch {
    res.status(500).json({ message: 'Failed to toggle follow' });
  }
});

export default router;
