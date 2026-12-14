import bcrypt from 'bcryptjs';
import { User } from '../models/User';

export async function ensureAdminSeed(): Promise<void> {
  const adminEmail = 'admin@tce.edu';
  const existing = await User.findOne({ email: adminEmail });
  if (!existing) {
    const passwordHash = await bcrypt.hash('TceAdmin@2026', 12);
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
    console.log('[Seed] Default admin account created: admin@tce.edu / TceAdmin@2026');
  }
}
