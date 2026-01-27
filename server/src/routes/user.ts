import express from 'express';
import bcrypt from 'bcrypt';
import sgMail from '@sendgrid/mail';
import { eq } from 'drizzle-orm';
import { authenticateToken } from '../middleware/auth';
import { db } from '../db';
import { users, wallets, verificationCodes } from '../db/schema';
import * as smsService from '../services/sms';

const router = express.Router();

// Middleware is already applied at mount level, but keep type safety
router.use(authenticateToken);

// GET /api/user/profile
router.get('/profile', async (req, res) => {
  try {
    const userId = req.user!.id;

    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user || user.isDeleted) {
      return res.status(404).json({ error: 'User not found' });
    }

    const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        userType: user.userType,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
        kycStatus: user.kycStatus,
        language: user.language,
        smsNotifications: user.smsNotifications,
        emailNotifications: user.emailNotifications,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      wallet: wallet
        ? {
            balance: parseFloat(wallet.balance),
            dailyLimit: parseFloat(wallet.dailyLimit),
            currency: wallet.currency,
          }
        : null,
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// PUT /api/user/profile
router.put('/profile', async (req, res) => {
  try {
    const userId = req.user!.id;
    const { name, email, phone, language, smsNotifications, emailNotifications } = req.body;

    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user || user.isDeleted) {
      return res.status(404).json({ error: 'User not found' });
    }

    const updates: any = {};
    const verificationMessages: string[] = [];

    if (name && name !== user.name) {
      if (typeof name !== 'string' || name.trim().length < 2) {
        return res.status(400).json({ error: 'Name must be at least 2 characters' });
      }
      updates.name = name.trim();
    }

    // Language preference
    if (language && ['en', 'twi', 'ga'].includes(language)) {
      updates.language = language;
    }

    if (typeof smsNotifications === 'boolean') {
      updates.smsNotifications = smsNotifications;
    }

    if (typeof emailNotifications === 'boolean') {
      updates.emailNotifications = emailNotifications;
    }

    // Handle email updates for diaspora users
    if (email && req.user!.userType === 'diaspora' && email !== user.email) {
      const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Invalid email format' });
      }

      // Ensure email is unique
      const [existing] = await db.select().from(users).where(eq(users.email, email));
      if (existing && existing.id !== user.id) {
        return res.status(400).json({ error: 'Email already in use' });
      }

      updates.email = email;
      updates.emailVerified = false;

      // Send verification code
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

      // Upsert verification code
      await db.delete(verificationCodes).where(eq(verificationCodes.email, email));
      await db.insert(verificationCodes).values({
        email,
        code,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      });

      await sgMail.send({
        to: email,
        from: process.env.FROM_EMAIL || 'noreply@hastrapay.com',
        subject: 'Verify your new email',
        text: `Your verification code is: ${code}`,
      });

      verificationMessages.push('Verification code sent to new email.');
    }

    // Handle phone updates for local users
    if (phone && req.user!.userType === 'local' && phone !== user.phone) {
      let formattedPhone = phone;
      if (phone.startsWith('0') && phone.length === 10) {
        formattedPhone = '+233' + phone.substring(1);
      }

      const phoneRegex = /^\\+233\\d{9}$/;
      if (!phoneRegex.test(formattedPhone)) {
        return res.status(400).json({ error: 'Invalid phone format. Use 024xxxxxxx or +23324xxxxxxx' });
      }

      const [existingPhone] = await db.select().from(users).where(eq(users.phone, formattedPhone));
      if (existingPhone && existingPhone.id !== user.id) {
        return res.status(400).json({ error: 'Phone already in use' });
      }

      updates.phone = formattedPhone;
      updates.phoneVerified = false;

      // Send verification code via SMS (reuse verificationCodes table)
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      await db.delete(verificationCodes).where(eq(verificationCodes.email, formattedPhone));
      await db.insert(verificationCodes).values({
        email: formattedPhone,
        code,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      });
      await smsService.sendVerificationSMS(formattedPhone, code);

      verificationMessages.push('Verification code sent to new phone.');
    }

    if (Object.keys(updates).length > 0) {
      updates.updatedAt = new Date();
      await db.update(users).set(updates).where(eq(users.id, userId));
    }

    res.json({
      success: true,
      message: verificationMessages.join(' ') || 'Profile updated successfully',
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// POST /api/user/change-password
router.post('/change-password', async (req, res) => {
  try {
    const userId = req.user!.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new passwords are required' });
    }

    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      return res.status(400).json({ error: 'New password must be at least 8 characters and include a letter and number' });
    }

    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user || user.isDeleted) {
      return res.status(404).json({ error: 'User not found' });
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await db.update(users).set({ passwordHash: newHash, updatedAt: new Date() }).where(eq(users.id, userId));

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// DELETE /api/user/account (soft delete)
router.delete('/account', async (req, res) => {
  try {
    const userId = req.user!.id;
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ error: 'Password is required to delete account' });
    }

    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user || user.isDeleted) {
      return res.status(404).json({ error: 'User not found' });
    }

    const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
    const balance = wallet ? parseFloat(wallet.balance) : 0;
    if (balance > 0) {
      return res.status(400).json({ error: 'Please withdraw your full balance before deleting your account' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(400).json({ error: 'Incorrect password' });
    }

    await db.update(users)
      .set({ isDeleted: true, emailNotifications: false, smsNotifications: false, updatedAt: new Date() })
      .where(eq(users.id, userId));

    if (wallet) {
      await db.update(wallets).set({ isFrozen: true, updatedAt: new Date() }).where(eq(wallets.id, wallet.id));
    }

    res.json({ success: true, message: 'Account deleted. We are sad to see you go.' });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

export default router;
