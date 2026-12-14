import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto';

export function createPasswordResetOtp(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export function createPasswordResetToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashPasswordResetValue(
  userId: string,
  purpose: 'otp' | 'token',
  value: string,
  secret: string
): string {
  return createHmac('sha256', secret)
    .update(`${userId}:${purpose}:${value}`)
    .digest('hex');
}

export function matchesPasswordResetHash(expectedHash: string, candidateHash: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(expectedHash) || !/^[a-f0-9]{64}$/i.test(candidateHash)) {
    return false;
  }

  return timingSafeEqual(Buffer.from(expectedHash, 'hex'), Buffer.from(candidateHash, 'hex'));
}
