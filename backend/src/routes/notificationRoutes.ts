import { Router, Response } from 'express';
import { Notification } from '../models/Notification';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const notifications = await Notification.find({ recipient: req.user!._id })
      .populate('actor', 'name avatarUrl department')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ notifications });
  } catch {
    res.status(500).json({ message: 'Failed to load notifications' });
  }
});

router.post('/read-all', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await Notification.updateMany({ recipient: req.user!._id, read: false }, { $set: { read: true } });
    res.json({ message: 'All notifications marked as read' });
  } catch {
    res.status(500).json({ message: 'Failed to mark notifications read' });
  }
});

export default router;
