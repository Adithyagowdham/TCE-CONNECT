import express from 'express';
import http from 'http';
import os from 'os';
import cors from 'cors';
import { Server } from 'socket.io';
import { ENV } from './config/env';
import { connectDB } from './config/db';
import { ensureAdminSeed } from './services/seedAdmin';
import { setupSockets } from './sockets/chatSocket';

import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import postRoutes from './routes/postRoutes';
import storyRoutes from './routes/storyRoutes';
import messageRoutes from './routes/messageRoutes';
import notificationRoutes from './routes/notificationRoutes';
import chatbotRoutes from './routes/chatbotRoutes';

function getLanAddresses(): string[] {
  const interfaces = os.networkInterfaces();
  const addresses: string[] = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        addresses.push(iface.address);
      }
    }
  }
  return addresses;
}

async function bootstrap() {
  await connectDB();
  await ensureAdminSeed();

  const app = express();
  const server = http.createServer(app);
  const corsOrigins = ENV.CORS_ORIGINS
    ? ENV.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
    : '*';

  const io = new Server(server, {
    cors: {
      origin: corsOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    },
  });

  app.set('io', io);
  setupSockets(io);

  app.use(cors({ origin: corsOrigins }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve locally uploaded images
  app.use('/uploads', express.static(ENV.UPLOADS_DIR));

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      app: 'TCE CONNECT',
      offline: true,
      lanIps: getLanAddresses(),
      timestamp: new Date().toISOString(),
    });
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/posts', postRoutes);
  app.use('/api/stories', storyRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/chatbot', chatbotRoutes);

  server.listen(ENV.PORT, '0.0.0.0', () => {
    const lanIps = getLanAddresses();
    console.log(`\n==================================================`);
    console.log(`  TCE CONNECT Backend Server Running (100% Offline)`);
    console.log(`  Local:   http://127.0.0.1:${ENV.PORT}`);
    lanIps.forEach((ip) => {
      console.log(`  LAN:     http://${ip}:${ENV.PORT}`);
    });
    console.log(`==================================================\n`);
  });
}

bootstrap();
