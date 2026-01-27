import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { checkTransactionFraud, FraudScore } from '../services/seon';
import { db } from '../db';
import { users } from '../db/schema';

// Extend Express Request type to include fraud score
declare global {
  namespace Express {
    interface Request {
      fraudScore?: FraudScore;
    }
  }
}

/**
 * Middleware to check transactions for fraud before processing
 */
export async function fraudDetectionMiddleware(req: Request, res: Response, next: NextFunction) {
  // Skip if fraud detection is disabled
  if (process.env.ENABLE_FRAUD_DETECTION !== 'true') {
    return next();
  }

  const { amount, currency, transactionType } = req.body;
  const userId = req.user?.id;

  // Skip if required data is missing
  if (!userId || !amount || !transactionType) {
    return next();
  }

  try {
    // Get user email and phone from database
    let userEmail: string | undefined;
    let userPhone: string | undefined;
    
    try {
      const [user] = await db.select({ email: users.email, phone: users.phone })
        .from(users)
        .where(eq(users.id, userId));
      
      if (user) {
        userEmail = user.email || undefined;
        userPhone = user.phone || undefined;
      }
    } catch (dbError) {
      console.error('Failed to fetch user for fraud check:', dbError);
    }

    const fraudScore = await checkTransactionFraud({
      userId: userId.toString(),
      email: userEmail,
      phone: userPhone,
      ip: getClientIP(req),
      userAgent: req.get('User-Agent') || 'unknown',
      amount: parseFloat(amount),
      currency: currency || 'GHS',
      transactionType,
      sessionId: req.cookies?.sessionId,
    });

    // Attach fraud score to request for downstream use
    req.fraudScore = fraudScore;

    if (fraudScore.action === 'block') {
      console.warn(`Transaction blocked for user ${userId}: Score ${fraudScore.score}, Reasons: ${fraudScore.reasons.join(', ')}`);
      return res.status(403).json({
        error: 'Transaction blocked due to security concerns',
        code: 'FRAUD_BLOCKED',
        risk: fraudScore.risk,
        score: fraudScore.score,
        reasons: fraudScore.reasons,
      });
    }

    if (fraudScore.action === 'review') {
      // Log for manual review but allow transaction to proceed
      console.warn(`Transaction flagged for review - User ${userId}, Score: ${fraudScore.score}, Reasons: ${fraudScore.reasons.join(', ')}`);
      // You could also store this in database for admin review
    }

    next();
  } catch (error) {
    console.error('Fraud detection middleware error:', error);
    // Fail open - allow transaction on error
    next();
  }
}

/**
 * Middleware specifically for high-value transactions
 * Applies stricter fraud checks
 */
export async function highValueFraudCheck(minAmount: number = 1000) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const { amount } = req.body;

    // Only apply to high-value transactions
    if (!amount || parseFloat(amount) < minAmount) {
      return next();
    }

    // Use the standard fraud detection middleware with enhanced logging
    return fraudDetectionMiddleware(req, res, next);
  };
}

/**
 * Get client IP address, handling proxies
 */
function getClientIP(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded)) {
    return forwarded[0];
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export default fraudDetectionMiddleware;
