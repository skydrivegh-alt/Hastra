import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { eq, desc, sql } from 'drizzle-orm';
import authRoutes from './routes/auth';
import exchangeRoutes from './routes/exchange';
import diasporaRoutes from './routes/diaspora';
import localRoutes from './routes/local';
import userRoutes from './routes/user';
import adminRoutes from './routes/admin';
import webhookRoutes from './routes/webhooks';
import fraudRoutes from './routes/fraud';
import walletRoutes from './routes/wallet';
import { authenticateToken } from './middleware/auth';
import { isAdmin } from './middleware/isAdmin';
import { errorHandler } from './middleware/errorHandler';
import { fraudDetectionMiddleware } from './middleware/fraudDetection';
import { scheduleExpiryJob } from './jobs/expirePendingTransfers';
import { db } from './db';
import { transactions, notifications } from './db/schema';
import * as notificationService from './services/notifications';

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  }
});
const PORT = process.env.PORT || 5000;

// Set Socket.io instance for notifications (ensure io exists)
notificationService.setSocketIO(io);

// Socket.io connection handling
io.on('connection', (socket: any) => {
  console.log('User connected:', socket.id);

  // Join user-specific room for notifications
  socket.on('join', (userId: number) => {
    socket.join(`user_${userId}`);
    console.log(`User ${userId} joined notification room`);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Security headers
app.use(helmet({ contentSecurityPolicy: false }));

// Trust proxy for HTTPS enforcement
app.enable('trust proxy');

// Force HTTPS in production
app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'production' && req.headers['x-forwarded-proto'] !== 'https') {
    return res.redirect('https://' + req.headers.host + req.url);
  }
  return next();
});

// Parse cookies
app.use(cookieParser());

// CORS whitelist
const allowedOrigins = (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map(o => o.trim());

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, origin);
    }
    return callback(new Error('Not allowed by CORS'), origin);
  },
  credentials: true,
}));

// Body parsing
app.use(express.json());

// Rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50, // Increased for testing
  standardHeaders: true,
  legacyHeaders: false,
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'HastraPay server is running' });
});

// Public auth routes
app.use('/api/auth', authLimiter, authRoutes);

// Public exchange routes
app.use('/api', exchangeRoutes);

// Webhook routes (raw body for Stripe)
app.use('/api/webhooks', webhookRoutes);

// Protected routes - require authentication
app.use('/api/diaspora', apiLimiter, authenticateToken, diasporaRoutes);
app.use('/api/local', apiLimiter, authenticateToken, localRoutes);
app.use('/api/wallet', apiLimiter, walletRoutes); // Wallet routes (auth handled per-route)
app.use('/api/user', apiLimiter, authenticateToken, userRoutes);
app.use('/api/admin', apiLimiter, authenticateToken, isAdmin, adminRoutes);
app.use('/api/fraud', apiLimiter, authenticateToken, fraudRoutes);

// Transaction history (shared between both user types)
app.get('/api/transactions/history', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;
    const userType = req.user!.userType;

    // Query parameters
    const type = req.query.type as 'all' | 'sent' | 'received' || 'all';
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50); // Max 50
    const offset = parseInt(req.query.offset as string) || 0;

    let whereConditions = [sql`${transactions.senderId} = ${userId}`];

    // Filter by type
    if (type === 'sent') {
      whereConditions = [sql`${transactions.senderId} = ${userId}`];
    } else if (type === 'received') {
      whereConditions = [sql`${transactions.recipientId} = ${userId}`];
    } else if (type === 'all') {
      whereConditions = [
        sql`${transactions.senderId} = ${userId} OR ${transactions.recipientId} = ${userId}`
      ];
    }

    // Add status filter (only completed/refunded transactions)
    whereConditions.push(sql`${transactions.status} IN ('completed', 'refunded')`);

    // Get transactions with pagination
    const transactionsList = await db
      .select({
        id: transactions.id,
        type: transactions.type,
        amount: transactions.amount,
        currency: transactions.currency,
        fee: transactions.fee,
        status: transactions.status,
        senderId: transactions.senderId,
        recipientId: transactions.recipientId,
        recipientPhone: transactions.recipientPhone,
        createdAt: transactions.createdAt,
        completedAt: transactions.completedAt,
        // Include sender/recipient names for better display
        senderName: sql`CASE
          WHEN ${transactions.senderId} = ${userId} THEN 'You'
          ELSE (SELECT name FROM users WHERE id = ${transactions.senderId})
        END`,
        recipientName: sql`CASE
          WHEN ${transactions.recipientId} = ${userId} THEN 'You'
          WHEN ${transactions.recipientPhone} IS NOT NULL THEN ${transactions.recipientPhone}
          ELSE (SELECT name FROM users WHERE id = ${transactions.recipientId})
        END`,
      })
      .from(transactions)
      .where(sql.join(whereConditions, sql` AND `))
      .orderBy(desc(transactions.createdAt))
      .limit(limit)
      .offset(offset);

    // Get total count for pagination
    const totalResult = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(transactions)
      .where(sql.join(whereConditions, sql` AND `));

    const total = totalResult[0]?.count || 0;

    // Format response
    const formattedTransactions = transactionsList.map(tx => ({
      id: tx.id,
      type: tx.type,
      amount: parseFloat(tx.amount),
      currency: tx.currency,
      fee: parseFloat(tx.fee || '0'),
      status: tx.status,
      date: tx.createdAt.toISOString(),
      completedAt: tx.completedAt?.toISOString(),
      // Determine if user is sender or receiver
      direction: tx.senderId === userId ? 'sent' : 'received',
      counterpartyName: tx.direction === 'sent' ? tx.recipientName : tx.senderName,
      counterpartyPhone: tx.recipientPhone,
      // For diaspora users, show both USD and GHS amounts
      amountGhs: tx.currency === 'GHS' ? parseFloat(tx.amount) : null,
      amountUsd: tx.currency === 'USD' ? parseFloat(tx.amount) : null,
    }));

    res.json({
      transactions: formattedTransactions,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    });

  } catch (error) {
    console.error('Transaction history error:', error);
    res.status(500).json({ error: 'Failed to fetch transaction history' });
  }
});

// GET /api/notifications - Get user notifications
app.get('/api/notifications', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
    const offset = parseInt(req.query.offset as string) || 0;

    const result = await notificationService.getUserNotifications(userId, limit, offset);

    res.json({
      notifications: result.notifications.map(n => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        isRead: n.isRead,
        actionUrl: n.actionUrl,
        createdAt: n.createdAt.toISOString(),
        metadata: n.metadata,
      })),
      unreadCount: result.unreadCount,
      pagination: {
        limit,
        offset,
        hasMore: offset + limit < (result.notifications.length + offset),
      },
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// POST /api/notifications/:id/read - Mark notification as read
app.post('/api/notifications/:id/read', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;
    const notificationId = parseInt(req.params.id);

    if (isNaN(notificationId)) {
      return res.status(400).json({ error: 'Invalid notification ID' });
    }

    const success = await notificationService.markNotificationAsRead(notificationId, userId);

    if (success) {
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Notification not found or already read' });
    }
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

// POST /api/notifications/read-all - Mark all notifications as read
app.post('/api/notifications/read-all', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;

    const success = await notificationService.markAllNotificationsAsRead(userId);

    if (success) {
      res.json({ success: true });
    } else {
      res.status(500).json({ error: 'Failed to mark notifications as read' });
    }
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    res.status(500).json({ error: 'Failed to mark notifications as read' });
  }
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Centralized error handler
app.use(errorHandler);

// Start server
server.listen(PORT, () => {
  console.log(`HastraPay server running on port ${PORT}`);

  // Start scheduled jobs
  scheduleExpiryJob();
});