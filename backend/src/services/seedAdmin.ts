import bcrypt from 'bcryptjs';
import { User } from '../models/User';

export async function ensureAdminSeed(): Promise<void> {
  const isProduction = process.env.NODE_ENV === 'production';
  const adminEmail = (process.env.ADMIN_EMAIL || (isProduction ? '' : 'admin@tce.edu'))
    .trim()
    .toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || (isProduction ? '' : 'TceAdmin@2026');

  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be configured in production.');
  }
  if (isProduction && adminPassword.trim().length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters in production.');
  }

  const existing = await User.findOne({ email: adminEmail });
  if (!existing) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await User.create({
      name: 'TCE Administrator',
      email: adminEmail,
      passwordHash,
      registerNumber: 'TCE-ADMIN-01',
      department: 'ADMIN',
      academicYear: 'Staff/Admin',
      bio: 'Official Thiagarajar College of Engineering Campus Administrator',
      role: 'admin',
      verificationStatus: 'approved',
    });
    console.log(`[Seed] Admin account created: ${adminEmail}`);
  }
}
