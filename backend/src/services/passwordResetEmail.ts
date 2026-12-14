import nodemailer from 'nodemailer';
import { ENV } from '../config/env';

export function isSmtpConfigured(): boolean {
  return Boolean(
    ENV.SMTP_HOST &&
      ENV.SMTP_USER &&
      ENV.SMTP_PASS &&
      ENV.SMTP_FROM
  );
}

export function isPasswordResetConfigured(): boolean {
  return isSmtpConfigured() && Buffer.byteLength(ENV.PASSWORD_RESET_SECRET, 'utf8') >= 32;
}

export async function sendPasswordResetOtp(email: string, otp: string): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: ENV.SMTP_HOST,
    port: ENV.SMTP_PORT,
    secure: ENV.SMTP_SECURE,
    auth: {
      user: ENV.SMTP_USER,
      pass: ENV.SMTP_PASS,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
  });

  await transporter.sendMail({
    from: ENV.SMTP_FROM,
    to: email,
    subject: 'TCE CONNECT password reset code',
    text: `Your TCE CONNECT password reset code is ${otp}. It expires in 10 minutes. If you did not request this, ignore this email.`,
  });
}
