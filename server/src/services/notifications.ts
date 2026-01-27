import { db } from '../db';
import { notifications, users } from '../db/schema';
import { eq, sql } from 'drizzle-orm';
import * as smsService from './sms';
import * as emailService from './email';

// Socket.io instance (will be set from server)
let io: any = null;

export function setSocketIO(socketIO: any) {
  io = socketIO;
}

export interface CreateNotificationData {
  userId: number;
  type: 'money_received' | 'money_sent' | 'airtime_purchased' | 'bill_paid' | 'kyc_approved' | 'kyc_rejected' | 'transfer_expired' | 'transfer_pending' | 'welcome';
  title: string;
  message: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
  sendSMS?: boolean;
  sendEmail?: boolean;
}

/**
 * Create a notification for a user
 */
export async function createNotification(data: CreateNotificationData): Promise<number | null> {
  try {
    const [notification] = await db.insert(notifications).values({
      userId: data.userId,
      type: data.type,
      title: data.title,
      message: data.message,
      actionUrl: data.actionUrl,
      metadata: data.metadata,
    }).returning({ id: notifications.id });

    // Emit real-time notification via Socket.io
    if (io) {
      const notificationData = {
        id: notification.id,
        type: data.type,
        title: data.title,
        message: data.message,
        actionUrl: data.actionUrl,
        createdAt: new Date().toISOString(),
        metadata: data.metadata,
      };

      io.to(`user_${data.userId}`).emit('notification', notificationData);
    }

    // Send SMS if requested
    if (data.sendSMS) {
      const [user] = await db.select().from(users).where(eq(users.id, data.userId));
      if (user?.phone) {
        await sendSMSForNotification(data.type, user.phone, data);
      }
    }

    // Send email if requested and user is diaspora
    if (data.sendEmail) {
      const [user] = await db.select().from(users).where(eq(users.id, data.userId));
      if (user?.email && user.userType === 'diaspora') {
        await sendEmailForNotification(data.type, user.email, user.name, data);
      }
    }

    return notification.id;
  } catch (error) {
    console.error('Create notification error:', error);
    return null;
  }
}

/**
 * Send SMS for specific notification types
 */
async function sendSMSForNotification(
  type: string,
  phone: string,
  data: CreateNotificationData
): Promise<void> {
  const metadata = data.metadata || {};

  switch (type) {
    case 'money_received':
      if (metadata.amount && metadata.sender) {
        await smsService.sendMoneyReceivedSMS(phone, metadata.amount, metadata.sender);
      }
      break;
    case 'money_sent':
      if (metadata.amount && metadata.recipient) {
        await smsService.sendMoneySentSMS(phone, metadata.amount, metadata.recipient);
      }
      break;
    case 'airtime_purchased':
      if (metadata.amount && metadata.network) {
        await smsService.sendAirtimeSMS(phone, metadata.amount, metadata.network);
      }
      break;
    case 'bill_paid':
      if (metadata.amount && metadata.provider && metadata.accountNumber) {
        await smsService.sendBillPaymentSMS(phone, metadata.amount, metadata.provider, metadata.accountNumber);
      }
      break;
    case 'kyc_approved':
      await smsService.sendKYCApprovedSMS(phone);
      break;
    case 'transfer_pending':
      if (metadata.amount && metadata.sender && metadata.claimLink) {
        await smsService.sendPendingTransferSMS(phone, metadata.amount, metadata.sender, metadata.claimLink);
      }
      break;
    case 'transfer_expired':
      if (metadata.amount && metadata.recipient) {
        await smsService.sendTransferExpiredSMS(phone, metadata.amount, metadata.recipient);
      }
      break;
    case 'welcome':
      if (metadata.name) {
        await smsService.sendWelcomeSMS(phone, metadata.name);
      }
      break;
  }
}

/**
 * Send email for specific notification types
 */
async function sendEmailForNotification(
  type: string,
  email: string,
  name: string,
  data: CreateNotificationData
): Promise<void> {
  const metadata = data.metadata || {};

  switch (type) {
    case 'welcome':
      await emailService.sendDiasporaWelcomeEmail(email, name);
      break;
    case 'money_sent':
      if (metadata.transaction) {
        await emailService.sendTransferReceiptEmail(email, name, metadata.transaction);
      }
      break;
    case 'kyc_approved':
      await emailService.sendKYCApprovedEmail(email, name);
      break;
    case 'transfer_expired':
      if (metadata.amount && metadata.recipientName && metadata.hoursLeft) {
        await emailService.sendPendingTransferExpiryEmail(
          email,
          name,
          metadata.amount,
          metadata.recipientName,
          metadata.hoursLeft
        );
      }
      break;
  }
}

/**
 * Mark notification as read
 */
export async function markNotificationAsRead(notificationId: number, userId: number): Promise<boolean> {
  try {
    const result = await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, notificationId))
      .where(eq(notifications.userId, userId));

    return result.rowCount > 0;
  } catch (error) {
    console.error('Mark notification read error:', error);
    return false;
  }
}

/**
 * Mark all notifications as read for a user
 */
export async function markAllNotificationsAsRead(userId: number): Promise<boolean> {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, userId))
      .where(eq(notifications.isRead, false));

    return true;
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    return false;
  }
}

/**
 * Get notifications for a user
 */
export async function getUserNotifications(userId: number, limit = 20, offset = 0) {
  try {
    const userNotifications = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(notifications.createdAt)
      .limit(limit)
      .offset(offset);

    const unreadCount = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .where(eq(notifications.isRead, false));

    return {
      notifications: userNotifications.reverse(), // Show newest first
      unreadCount: unreadCount[0]?.count || 0,
    };
  } catch (error) {
    console.error('Get user notifications error:', error);
    return { notifications: [], unreadCount: 0 };
  }
}

/**
 * Delete old read notifications (cleanup function)
 */
export async function cleanupOldNotifications(daysOld = 30): Promise<number> {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await db
      .delete(notifications)
      .where(eq(notifications.isRead, true))
      .where(sql`${notifications.createdAt} < ${cutoffDate}`);

    return result.rowCount;
  } catch (error) {
    console.error('Cleanup notifications error:', error);
    return 0;
  }
}

export default {
  createNotification,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getUserNotifications,
  cleanupOldNotifications,
};