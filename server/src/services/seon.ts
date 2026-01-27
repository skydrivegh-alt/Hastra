import axios from 'axios';

// ============================================
// SEON FRAUD DETECTION SERVICE
// ============================================

export interface FraudCheckData {
  userId: string;
  email?: string;
  phone?: string;
  ip: string;
  userAgent: string;
  amount?: number;
  currency?: string;
  transactionType: 'transfer' | 'withdrawal' | 'deposit' | 'airtime' | 'bill_payment';
  sessionId?: string;
  deviceFingerprint?: string;
}

export interface FraudScore {
  score: number; // 0-100, higher = more risky
  risk: 'low' | 'medium' | 'high';
  reasons: string[];
  action: 'allow' | 'review' | 'block';
  details?: {
    emailScore?: number;
    phoneScore?: number;
    ipScore?: number;
    deviceScore?: number;
  };
}

export interface UserFraudCheckData {
  email?: string;
  phone?: string;
  ip: string;
  userAgent: string;
  registrationType: 'diaspora' | 'local';
}

// Risk thresholds
const RISK_THRESHOLDS = {
  low: 30,
  medium: 60,
  high: 100,
};

// Test mode configuration
const TEST_MODE = process.env.USE_TEST_APIS === 'true';

/**
 * Check transaction for fraud using SEON API
 */
export async function checkTransactionFraud(data: FraudCheckData): Promise<FraudScore> {
  // If fraud detection is disabled, return safe default
  if (process.env.ENABLE_FRAUD_DETECTION !== 'true') {
    return createSafeDefault('Fraud detection disabled');
  }

  // In test mode, return mock responses based on amount
  if (TEST_MODE) {
    return getMockFraudScore(data);
  }

  try {
    const response = await axios.post(
      `${process.env.SEON_API_URL}/fraud`,
      {
        config: {
          ip: { include: 'flags,history,id' },
          email: { include: 'flags,history,id' },
          phone: { include: 'flags,history,id' },
          device_fingerprint: true,
          aml: false,
        },
        ip: data.ip,
        email: data.email,
        phone: data.phone,
        user_id: data.userId,
        session_id: data.sessionId,
        transaction_id: `txn_${Date.now()}`,
        transaction_amount: data.amount,
        transaction_currency: data.currency,
        user_agent: data.userAgent,
        device_hash: data.deviceFingerprint,
      },
      {
        headers: {
          'X-API-KEY': process.env.SEON_API_KEY!,
          'Content-Type': 'application/json',
        },
        timeout: 5000, // 5 second timeout
      }
    );

    const seonData = response.data.data;
    const score = seonData.fraud_score || 0;

    return {
      score,
      risk: getRiskLevel(score),
      reasons: extractReasons(seonData),
      action: getAction(score),
      details: {
        emailScore: seonData.email?.score,
        phoneScore: seonData.phone?.score,
        ipScore: seonData.ip?.score,
        deviceScore: seonData.device?.score,
      },
    };
  } catch (error) {
    console.error('SEON fraud check error:', error);
    // Fail open - allow transaction if fraud service is down
    return createSafeDefault('Fraud check service unavailable');
  }
}

/**
 * Check user registration for fraud patterns
 */
export async function checkUserFraud(data: UserFraudCheckData): Promise<FraudScore> {
  // If fraud detection is disabled, return safe default
  if (process.env.ENABLE_FRAUD_DETECTION !== 'true') {
    return createSafeDefault('Fraud detection disabled');
  }

  // In test mode, return mock responses
  if (TEST_MODE) {
    return getMockUserFraudScore(data);
  }

  try {
    const response = await axios.post(
      `${process.env.SEON_API_URL}/fraud`,
      {
        config: {
          ip: { include: 'flags,history,id' },
          email: { include: 'flags,history,id' },
          phone: { include: 'flags,history,id' },
        },
        ip: data.ip,
        email: data.email,
        phone: data.phone,
        user_agent: data.userAgent,
        action_type: 'registration',
      },
      {
        headers: {
          'X-API-KEY': process.env.SEON_API_KEY!,
          'Content-Type': 'application/json',
        },
        timeout: 5000,
      }
    );

    const seonData = response.data.data;
    const score = seonData.fraud_score || 0;

    return {
      score,
      risk: getRiskLevel(score),
      reasons: extractReasons(seonData),
      action: getAction(score),
      details: {
        emailScore: seonData.email?.score,
        phoneScore: seonData.phone?.score,
        ipScore: seonData.ip?.score,
      },
    };
  } catch (error) {
    console.error('SEON user fraud check error:', error);
    return createSafeDefault('Fraud check service unavailable');
  }
}

/**
 * Get email intelligence from SEON
 */
export async function checkEmailRisk(email: string): Promise<{ score: number; disposable: boolean; deliverable: boolean }> {
  if (TEST_MODE) {
    // Mock response for test mode
    const isTestDisposable = email.includes('temp') || email.includes('disposable');
    return {
      score: isTestDisposable ? 80 : 10,
      disposable: isTestDisposable,
      deliverable: !isTestDisposable,
    };
  }

  try {
    const response = await axios.get(
      `${process.env.SEON_API_URL}/email/${encodeURIComponent(email)}`,
      {
        headers: {
          'X-API-KEY': process.env.SEON_API_KEY!,
        },
        timeout: 5000,
      }
    );

    const data = response.data.data;
    return {
      score: data.score || 0,
      disposable: data.disposable || false,
      deliverable: data.deliverable !== false,
    };
  } catch (error) {
    console.error('SEON email check error:', error);
    return { score: 0, disposable: false, deliverable: true };
  }
}

/**
 * Get phone intelligence from SEON
 */
export async function checkPhoneRisk(phone: string): Promise<{ score: number; valid: boolean; carrier: string | null }> {
  if (TEST_MODE) {
    // Mock response for test mode
    const isTestInvalid = phone.startsWith('+0') || phone.length < 10;
    return {
      score: isTestInvalid ? 70 : 5,
      valid: !isTestInvalid,
      carrier: isTestInvalid ? null : 'Test Carrier',
    };
  }

  try {
    const response = await axios.get(
      `${process.env.SEON_API_URL}/phone/${encodeURIComponent(phone)}`,
      {
        headers: {
          'X-API-KEY': process.env.SEON_API_KEY!,
        },
        timeout: 5000,
      }
    );

    const data = response.data.data;
    return {
      score: data.score || 0,
      valid: data.valid !== false,
      carrier: data.carrier || null,
    };
  } catch (error) {
    console.error('SEON phone check error:', error);
    return { score: 0, valid: true, carrier: null };
  }
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function getRiskLevel(score: number): 'low' | 'medium' | 'high' {
  if (score < RISK_THRESHOLDS.low) return 'low';
  if (score < RISK_THRESHOLDS.medium) return 'medium';
  return 'high';
}

function getAction(score: number): 'allow' | 'review' | 'block' {
  if (score < RISK_THRESHOLDS.low) return 'allow';
  if (score < RISK_THRESHOLDS.medium) return 'review';
  return 'block';
}

function extractReasons(seonData: any): string[] {
  const reasons: string[] = [];

  if (seonData.email?.disposable) {
    reasons.push('Disposable email detected');
  }
  if (seonData.email?.score > 50) {
    reasons.push('High email risk score');
  }
  if (seonData.phone?.score > 50) {
    reasons.push('High phone risk score');
  }
  if (seonData.ip?.tor) {
    reasons.push('TOR network detected');
  }
  if (seonData.ip?.vpn) {
    reasons.push('VPN detected');
  }
  if (seonData.ip?.proxy) {
    reasons.push('Proxy detected');
  }
  if (seonData.ip?.datacenter) {
    reasons.push('Datacenter IP detected');
  }

  return reasons;
}

function createSafeDefault(message: string): FraudScore {
  return {
    score: 0,
    risk: 'low',
    reasons: [message],
    action: 'allow',
  };
}

/**
 * Mock fraud score for testing
 */
function getMockFraudScore(data: FraudCheckData): FraudScore {
  // Use test patterns to simulate different fraud scenarios
  const amount = data.amount || 0;

  // High-risk test: amounts over 9999
  if (amount > 9999) {
    return {
      score: 85,
      risk: 'high',
      reasons: ['Test: High transaction amount', 'Test: Review required'],
      action: 'block',
      details: { emailScore: 60, phoneScore: 40, ipScore: 85, deviceScore: 70 },
    };
  }

  // Medium-risk test: amounts between 5000-9999
  if (amount >= 5000) {
    return {
      score: 45,
      risk: 'medium',
      reasons: ['Test: Elevated transaction amount'],
      action: 'review',
      details: { emailScore: 30, phoneScore: 20, ipScore: 45, deviceScore: 35 },
    };
  }

  // Low-risk default
  return {
    score: 10,
    risk: 'low',
    reasons: ['Test: Normal transaction'],
    action: 'allow',
    details: { emailScore: 5, phoneScore: 5, ipScore: 10, deviceScore: 8 },
  };
}

/**
 * Mock user fraud score for testing
 */
function getMockUserFraudScore(data: UserFraudCheckData): FraudScore {
  // Test pattern: emails containing "fraud" trigger high risk
  if (data.email?.includes('fraud') || data.email?.includes('test-block')) {
    return {
      score: 90,
      risk: 'high',
      reasons: ['Test: Suspicious email pattern'],
      action: 'block',
    };
  }

  // Test pattern: emails containing "review" trigger medium risk
  if (data.email?.includes('review')) {
    return {
      score: 50,
      risk: 'medium',
      reasons: ['Test: Review required'],
      action: 'review',
    };
  }

  // Default: low risk
  return {
    score: 5,
    risk: 'low',
    reasons: ['Test: Normal registration'],
    action: 'allow',
  };
}

export default {
  checkTransactionFraud,
  checkUserFraud,
  checkEmailRisk,
  checkPhoneRisk,
};
