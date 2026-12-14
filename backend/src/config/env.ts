import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const ENV = {
  PORT: Number(process.env.PORT) || 5000,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tce_connect',
  UPLOADS_DIR: process.env.UPLOADS_DIR || path.resolve(__dirname, '../../uploads'),
  CORS_ORIGINS: process.env.CORS_ORIGINS || '',
  JWT_SECRET: process.env.JWT_SECRET || 'tce_connect_offline_super_secret_key_2026',
  PASSWORD_RESET_SECRET: process.env.PASSWORD_RESET_SECRET || '',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_SECURE: process.env.SMTP_SECURE === 'true',
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || process.env.SMTP_USER || '',
  OLLAMA_URL: process.env.OLLAMA_URL || 'http://127.0.0.1:11434',
  OLLAMA_MODEL: process.env.OLLAMA_MODEL || 'llama3.2',
  COLLEGE_VERIFICATION_CODE: process.env.COLLEGE_VERIFICATION_CODE || 'TCE-2026-VERIFY',
};
