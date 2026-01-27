import bcrypt from 'bcrypt';
import { db } from '../db';
import { users, wallets } from './schema';

async function seed() {
  console.log('Seeding data...');
  // Clear existing (optional, be careful in real env)
  // await db.delete(wallets);
  // await db.delete(users);

  const passwordHash = await bcrypt.hash('Password123', 12);

  // Admin
  const [admin] = await db.insert(users).values({
    userType: 'admin',
    email: 'admin@hastrapay.com',
    name: 'Admin User',
    passwordHash,
    kycStatus: 'verified',
  }).returning();

  // Diaspora users
  const [diaspora1] = await db.insert(users).values({
    userType: 'diaspora',
    email: 'diaspora1@example.com',
    name: 'Diaspora One',
    passwordHash,
    kycStatus: 'none',
  }).returning();

  const [diaspora2] = await db.insert(users).values({
    userType: 'diaspora',
    email: 'diaspora2@example.com',
    name: 'Diaspora Two',
    passwordHash,
    kycStatus: 'none',
  }).returning();

  // Local users
  const [local1] = await db.insert(users).values({
    userType: 'local',
    phone: '+233200000001',
    name: 'Local One',
    passwordHash,
    kycStatus: 'basic',
  }).returning();

  const [local2] = await db.insert(users).values({
    userType: 'local',
    phone: '+233200000002',
    name: 'Local Two',
    passwordHash,
    kycStatus: 'none',
  }).returning();

  const [local3] = await db.insert(users).values({
    userType: 'local',
    phone: '+233200000003',
    name: 'Local Three',
    passwordHash,
    kycStatus: 'none',
  }).returning();

  // Wallets - include balanceCents for the new wallet system
  await db.insert(wallets).values([
    { userId: admin.id, balance: '0', balanceCents: 0, currency: 'USD', dailyLimit: '0', dailyLimitCents: 0, isFrozen: false },
    { userId: diaspora1.id, balance: '2000', balanceCents: 200000, currency: 'USD', dailyLimit: '10000', dailyLimitCents: 1000000, isFrozen: false },
    { userId: diaspora2.id, balance: '1500', balanceCents: 150000, currency: 'USD', dailyLimit: '10000', dailyLimitCents: 1000000, isFrozen: false },
    { userId: local1.id, balance: '500', balanceCents: 50000, currency: 'GHS', dailyLimit: '500', dailyLimitCents: 50000, isFrozen: false },
    { userId: local2.id, balance: '300', balanceCents: 30000, currency: 'GHS', dailyLimit: '500', dailyLimitCents: 50000, isFrozen: false },
    { userId: local3.id, balance: '100', balanceCents: 10000, currency: 'GHS', dailyLimit: '500', dailyLimitCents: 50000, isFrozen: false },
  ]);

  console.log('Seed complete.');
}

seed().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});
