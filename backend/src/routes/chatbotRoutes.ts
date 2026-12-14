import { Router, Response } from 'express';
import { ChatbotHistory } from '../models/ChatbotHistory';
import { authenticate, requireVerified, AuthRequest } from '../middleware/auth';
import { askTceBuddy } from '../services/ollamaService';

const router = Router();

router.get('/history', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const history = await ChatbotHistory.find({ user: req.user!._id }).sort({ createdAt: 1 }).limit(100);
    res.json({ history });
  } catch {
    res.status(500).json({ message: 'Failed to load chatbot history' });
  }
});

router.post('/ask', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const prompt = String(req.body.prompt || '').trim();
    if (!prompt) {
      res.status(400).json({ message: 'Prompt is required' });
      return;
    }

    const previous = await ChatbotHistory.find({ user: req.user!._id }).sort({ createdAt: -1 }).limit(8);
    const orderedHistory = previous.reverse().map((h) => ({
      role: h.role,
      content: h.content,
    }));

    const userMsg = await ChatbotHistory.create({
      user: req.user!._id,
      role: 'user',
      content: prompt,
    });

    const { reply, source } = await askTceBuddy(orderedHistory, prompt);

    const botMsg = await ChatbotHistory.create({
      user: req.user!._id,
      role: 'assistant',
      content: reply,
      source,
    });

    res.json({ userMessage: userMsg, botMessage: botMsg, source });
  } catch {
    res.status(500).json({ message: 'TCE Buddy failed to respond' });
  }
});

router.delete('/history', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    await ChatbotHistory.deleteMany({ user: req.user!._id });
    res.json({ message: 'Chat history cleared' });
  } catch {
    res.status(500).json({ message: 'Failed to clear chat history' });
  }
});

export default router;
