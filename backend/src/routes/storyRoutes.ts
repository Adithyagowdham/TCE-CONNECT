import { Router, Response } from 'express';
import { Story } from '../models/Story';
import { authenticate, requireVerified, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.get('/', authenticate, requireVerified, async (_req: AuthRequest, res: Response) => {
  try {
    const stories = await Story.find({ expiresAt: { $gt: new Date() } })
      .populate('author', 'name avatarUrl department')
      .sort({ createdAt: -1 });
    res.json({ stories });
  } catch {
    res.status(500).json({ message: 'Failed to load stories' });
  }
});

router.post('/', authenticate, requireVerified, upload.single('media'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ message: 'Story image is required' });
      return;
    }

    const story = await Story.create({
      author: req.user!._id,
      mediaUrl: `/uploads/${req.file.filename}`,
      caption: String(req.body.caption || '').trim(),
    });

    const populated = await Story.findById(story._id).populate('author', 'name avatarUrl department');
    res.status(201).json({ story: populated });
  } catch {
    res.status(500).json({ message: 'Failed to create story' });
  }
});

export default router;
