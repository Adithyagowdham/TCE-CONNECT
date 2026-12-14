import { Router, Response } from 'express';
import { Message } from '../models/Message';
import { User } from '../models/User';
import { Notification } from '../models/Notification';
import { authenticate, requireVerified, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.get('/conversations', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const myId = req.user!._id;
    const messages = await Message.find({
      $or: [{ sender: myId }, { receiver: myId }],
    }).sort({ createdAt: -1 });

    const partnerIds = new Set<string>();
    const lastMessageMap = new Map<string, any>();

    for (const m of messages) {
      const partnerId = String(m.sender) === String(myId) ? String(m.receiver) : String(m.sender);
      if (!partnerIds.has(partnerId)) {
        partnerIds.add(partnerId);
        lastMessageMap.set(partnerId, m);
      }
    }

    const partners = await User.find({ _id: { $in: Array.from(partnerIds) } }).select(
      'name avatarUrl department academicYear'
    );

    const conversations = partners.map((p) => ({
      user: p,
      lastMessage: lastMessageMap.get(String(p._id)),
    }));

    res.json({ conversations });
  } catch {
    res.status(500).json({ message: 'Failed to load conversations' });
  }
});

router.get('/:partnerId', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const myId = req.user!._id;
    const partnerId = req.params.partnerId;

    const messages = await Message.find({
      $or: [
        { sender: myId, receiver: partnerId },
        { sender: partnerId, receiver: myId },
      ],
    }).sort({ createdAt: 1 });

    await Message.updateMany(
      { sender: partnerId, receiver: myId, read: false },
      { $set: { read: true } }
    );

    res.json({ messages });
  } catch {
    res.status(500).json({ message: 'Failed to load messages' });
  }
});

router.post('/:partnerId', authenticate, requireVerified, upload.single('image'), async (req: AuthRequest, res: Response) => {
  try {
    const myId = req.user!._id;
    const partnerId = req.params.partnerId;
    const text = String(req.body.text || '').trim();
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : '';

    if (!text && !imageUrl) {
      res.status(400).json({ message: 'Message text or image is required' });
      return;
    }

    const message = await Message.create({
      sender: myId,
      receiver: partnerId,
      text,
      imageUrl,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(partnerId).emit('message:new', message);
      io.to(String(myId)).emit('message:new', message);
    }

    await Notification.create({
      recipient: partnerId,
      actor: myId,
      type: 'message',
      text: `${req.user!.name} sent you a message`,
    });

    res.status(201).json({ message });
  } catch {
    res.status(500).json({ message: 'Failed to send message' });
  }
});

export default router;
