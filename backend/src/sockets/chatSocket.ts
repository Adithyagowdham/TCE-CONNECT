import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env';

const onlineUsers = new Map<string, string>(); // userId -> socketId

export function setupSockets(io: Server): void {
  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication error'));
    }
    try {
      const decoded = jwt.verify(token, ENV.JWT_SECRET) as { userId: string };
      (socket as Socket & { userId?: string }).userId = decoded.userId;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const userId = (socket as Socket & { userId?: string }).userId;
    if (userId) {
      onlineUsers.set(userId, socket.id);
      socket.join(userId);
      io.emit('users:online', Array.from(onlineUsers.keys()));
    }

    socket.on('typing', ({ to }: { to: string }) => {
      if (to && userId) {
        io.to(to).emit('typing', { from: userId });
      }
    });

    socket.on('stop_typing', ({ to }: { to: string }) => {
      if (to && userId) {
        io.to(to).emit('stop_typing', { from: userId });
      }
    });

    socket.on('disconnect', () => {
      if (userId) {
        onlineUsers.delete(userId);
        io.emit('users:online', Array.from(onlineUsers.keys()));
      }
    });
  });
}
