import express from 'express';
import { eq } from 'drizzle-orm';
import { authenticateToken } from '../middleware/auth';
import { db } from '../db';
import { users, kycDocuments, fraudChecks, verificationJobs } from '../db/schema';
import * as seonService from '../services/seon';
import * as smileIdService from '../services/smileid';

const router = express.Router();

// ============================================
// FRAUD DETECTION ENDPOINTS
// ============================================

/**
 * POST /api/fraud/check-email
 * Check email risk score
 */
router.post('/check-email', authenticateToken, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const result = await seonService.checkEmailRisk(email);

    res.json({
      email,
      score: result.score,
      disposable: result.disposable,
      deliverable: result.deliverable,
      risk: result.score > 60 ? 'high' : result.score > 30 ? 'medium' : 'low',
    });
  } catch (error) {
    console.error('Email risk check error:', error);
    res.status(500).json({ error: 'Failed to check email risk' });
  }
});

/**
 * POST /api/fraud/check-phone
 * Check phone risk score
 */
router.post('/check-phone', authenticateToken, async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    const result = await seonService.checkPhoneRisk(phone);

    res.json({
      phone,
      score: result.score,
      valid: result.valid,
      carrier: result.carrier,
      risk: result.score > 60 ? 'high' : result.score > 30 ? 'medium' : 'low',
    });
  } catch (error) {
    console.error('Phone risk check error:', error);
    res.status(500).json({ error: 'Failed to check phone risk' });
  }
});

/**
 * POST /api/fraud/check-transaction
 * Pre-check a transaction for fraud
 */
router.post('/check-transaction', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { amount, currency, transactionType } = req.body;

    if (!amount || !transactionType) {
      return res.status(400).json({ error: 'Amount and transactionType are required' });
    }

    // Get user data for fraud check
    const [user] = await db.select().from(users).where(eq(users.id, userId));

    const result = await seonService.checkTransactionFraud({
      userId: userId.toString(),
      email: user?.email || undefined,
      phone: user?.phone || undefined,
      ip: req.ip || 'unknown',
      userAgent: req.get('User-Agent') || 'unknown',
      amount: parseFloat(amount),
      currency: currency || 'GHS',
      transactionType,
    });

    // Store fraud check result in database
    try {
      await db.insert(fraudChecks).values({
        userId,
        checkType: 'transaction',
        score: result.score,
        risk: result.risk,
        action: result.action,
        reasons: result.reasons,
        metadata: {
          amount,
          currency,
          transactionType,
          details: result.details,
        },
      });
    } catch (dbError) {
      console.error('Failed to store fraud check:', dbError);
    }

    res.json({
      score: result.score,
      risk: result.risk,
      action: result.action,
      reasons: result.reasons,
      allowed: result.action !== 'block',
      requiresReview: result.action === 'review',
    });
  } catch (error) {
    console.error('Transaction fraud check error:', error);
    res.status(500).json({ error: 'Failed to check transaction' });
  }
});

// ============================================
// ID VERIFICATION ENDPOINTS
// ============================================

/**
 * POST /api/fraud/verify-id
 * Submit ID verification request
 */
router.post('/verify-id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { idType, idNumber, firstName, lastName, dob, phone, selfieImage, idImage, idImageBack } = req.body;

    // Validation
    if (!idType || !idNumber) {
      return res.status(400).json({ error: 'ID type and number are required' });
    }

    // Check if user already has a pending verification
    const [existingJob] = await db
      .select()
      .from(verificationJobs)
      .where(eq(verificationJobs.userId, userId))
      .orderBy(verificationJobs.createdAt);

    if (existingJob && existingJob.status === 'pending') {
      return res.status(400).json({
        error: 'You already have a pending verification',
        jobId: existingJob.jobId,
      });
    }

    // Get user data for verification
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    const nameParts = user?.name?.split(' ') || [];

    // Submit to SmileID
    const result = await smileIdService.submitIDVerification({
      userId: userId.toString(),
      idType,
      idNumber,
      firstName: firstName || nameParts[0] || '',
      lastName: lastName || nameParts[1] || '',
      dob,
      phone: phone || user?.phone || undefined,
      selfieImage,
      idImage,
      idImageBack,
      country: 'GH',
    });

    // Store verification job in database
    await db.insert(verificationJobs).values({
      userId,
      jobId: result.jobId,
      status: result.status,
      idType,
      idNumber,
      confidence: result.confidence,
      resultCode: result.resultCode,
      resultText: result.message,
    });

    res.json({
      success: result.success,
      jobId: result.jobId,
      status: result.status,
      message: result.message,
      confidence: result.confidence,
    });
  } catch (error: any) {
    console.error('ID verification error:', error);
    res.status(500).json({ error: error.message || 'Failed to submit verification' });
  }
});

/**
 * POST /api/fraud/verify-biometric
 * Submit biometric KYC (selfie + document)
 */
router.post('/verify-biometric', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { selfieImage, idImage, idType, idNumber, firstName, lastName } = req.body;

    // Validation
    if (!selfieImage || !idImage || !idType) {
      return res.status(400).json({ error: 'Selfie image, ID image, and ID type are required' });
    }

    // Get user data for verification
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    const nameParts = user?.name?.split(' ') || [];

    // Submit to SmileID
    const result = await smileIdService.submitBiometricKYC({
      userId: userId.toString(),
      selfieImage,
      idImage,
      idType,
      idNumber,
      firstName: firstName || nameParts[0],
      lastName: lastName || nameParts[1],
      country: 'GH',
    });

    // Store verification job in database
    await db.insert(verificationJobs).values({
      userId,
      jobId: result.jobId,
      status: result.status,
      idType,
      idNumber,
      confidence: result.confidence,
      resultCode: result.resultCode,
      resultText: result.message,
      verificationType: 'biometric',
    });

    res.json({
      success: result.success,
      jobId: result.jobId,
      status: result.status,
      message: result.message,
    });
  } catch (error: any) {
    console.error('Biometric verification error:', error);
    res.status(500).json({ error: error.message || 'Failed to submit biometric verification' });
  }
});

/**
 * GET /api/fraud/verification-status/:jobId
 * Check verification job status
 */
router.get('/verification-status/:jobId', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;
    const { jobId } = req.params;

    // Check if this job belongs to the user
    const [job] = await db
      .select()
      .from(verificationJobs)
      .where(eq(verificationJobs.jobId, jobId));

    if (!job) {
      return res.status(404).json({ error: 'Verification job not found' });
    }

    if (job.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized to view this verification' });
    }

    // If already completed/failed, return stored result
    if (job.status === 'completed' || job.status === 'failed') {
      return res.json({
        jobId,
        status: job.status,
        confidence: job.confidence,
        message: job.resultText,
        match: job.confidence ? job.confidence >= 80 : false,
        completedAt: job.updatedAt,
      });
    }

    // Otherwise, check with SmileID
    const result = await smileIdService.getVerificationStatus(jobId, userId.toString());

    // Update job status in database
    if (result.status !== job.status) {
      await db.update(verificationJobs)
        .set({
          status: result.status,
          confidence: result.confidence,
          resultCode: result.resultCode,
          resultText: result.resultText,
          updatedAt: new Date(),
        })
        .where(eq(verificationJobs.jobId, jobId));

      // If verification completed successfully, update user KYC status
      if (result.status === 'completed' && result.match) {
        await db.update(users)
          .set({
            kycStatus: 'verified',
            updatedAt: new Date(),
          })
          .where(eq(users.id, userId));
      }
    }

    res.json({
      jobId,
      status: result.status,
      confidence: result.confidence,
      match: result.match,
      message: result.message,
      actions: result.actions,
    });
  } catch (error: any) {
    console.error('Verification status check error:', error);
    res.status(500).json({ error: error.message || 'Failed to check verification status' });
  }
});

/**
 * GET /api/fraud/my-verifications
 * Get user's verification history
 */
router.get('/my-verifications', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;

    const jobs = await db
      .select()
      .from(verificationJobs)
      .where(eq(verificationJobs.userId, userId))
      .orderBy(verificationJobs.createdAt);

    res.json({
      verifications: jobs.map(job => ({
        jobId: job.jobId,
        status: job.status,
        idType: job.idType,
        confidence: job.confidence,
        createdAt: job.createdAt,
        updatedAt: job.updatedAt,
      })),
    });
  } catch (error) {
    console.error('Get verifications error:', error);
    res.status(500).json({ error: 'Failed to get verification history' });
  }
});

/**
 * GET /api/fraud/risk-assessment
 * Get user's overall risk assessment
 */
router.get('/risk-assessment', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.id;

    // Get user data
    const [user] = await db.select().from(users).where(eq(users.id, userId));

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get recent fraud checks
    const recentChecks = await db
      .select()
      .from(fraudChecks)
      .where(eq(fraudChecks.userId, userId))
      .orderBy(fraudChecks.createdAt)
      .limit(10);

    // Calculate average risk score
    const avgScore = recentChecks.length > 0
      ? recentChecks.reduce((sum, c) => sum + (c.score || 0), 0) / recentChecks.length
      : 0;

    // Get verification status
    const [latestVerification] = await db
      .select()
      .from(verificationJobs)
      .where(eq(verificationJobs.userId, userId))
      .orderBy(verificationJobs.createdAt)
      .limit(1);

    res.json({
      userId,
      kycStatus: user.kycStatus,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      averageFraudScore: Math.round(avgScore),
      overallRisk: avgScore > 60 ? 'high' : avgScore > 30 ? 'medium' : 'low',
      recentChecksCount: recentChecks.length,
      latestVerification: latestVerification ? {
        status: latestVerification.status,
        confidence: latestVerification.confidence,
        date: latestVerification.createdAt,
      } : null,
      recommendations: generateRecommendations(user, avgScore, latestVerification),
    });
  } catch (error) {
    console.error('Risk assessment error:', error);
    res.status(500).json({ error: 'Failed to get risk assessment' });
  }
});

// ============================================
// HELPER FUNCTIONS
// ============================================

function generateRecommendations(user: any, avgScore: number, verification: any): string[] {
  const recommendations: string[] = [];

  if (!user.emailVerified) {
    recommendations.push('Verify your email address to improve your trust score');
  }
  if (!user.phoneVerified) {
    recommendations.push('Verify your phone number to improve your trust score');
  }
  if (user.kycStatus === 'none') {
    recommendations.push('Complete basic KYC verification to unlock higher transaction limits');
  }
  if (user.kycStatus === 'basic' && !verification) {
    recommendations.push('Submit ID verification to unlock all features');
  }
  if (avgScore > 30) {
    recommendations.push('Your account shows some risk indicators. Contact support if you need assistance.');
  }

  return recommendations;
}

export default router;
