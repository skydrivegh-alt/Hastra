// ============================================
// TESTING UTILITIES FOR SANDBOX APIS
// ============================================

/**
 * Stripe Test Card Numbers
 * Use these for testing Stripe payments in test mode
 */
export const STRIPE_TEST_CARDS = {
  // Successful payments
  success: {
    visa: '4242424242424242',
    visaDebit: '4000056655665556',
    mastercard: '5555555555554444',
    mastercardDebit: '5200828282828210',
    amex: '378282246310005',
    discover: '6011111111111117',
  },
  
  // Declined cards
  decline: {
    generic: '4000000000000002',
    insufficientFunds: '4000000000009995',
    lostCard: '4000000000009987',
    stolenCard: '4000000000009979',
    expiredCard: '4000000000000069',
    incorrectCvc: '4000000000000127',
    processingError: '4000000000000119',
  },
  
  // 3D Secure test cards
  threeDSecure: {
    authenticate: '4000002760003184',
    required: '4000002500003155',
    attempted: '4000008260003178',
    unsupported: '4242424242424242',
  },
  
  // International cards
  international: {
    uk: '4000008260000000',
    brazil: '4000000760000002',
    canada: '4000001240000000',
    mexico: '4000004840000008',
    australia: '4000000360000006',
    germany: '4000002760000016',
    nigeria: '4000005660000004',
    ghana: '4000002880000007',
  },
} as const;

/**
 * Paystack Test Mobile Money Numbers
 * Use these for testing Paystack MoMo transfers in test mode
 */
export const PAYSTACK_TEST_MOMO = {
  // Successful transfers
  success: {
    mtn: '0551234567',
    vodafone: '0501234567',
    airteltigo: '0261234567',
    telecel: '0271234567',
  },
  
  // Failed transfers
  decline: {
    insufficientBalance: '0559999999',
    invalidNumber: '0550000000',
    networkError: '0551111111',
  },
  
  // Specific test scenarios
  scenarios: {
    // Transfer succeeds but takes time to settle
    pendingSettlement: '0552222222',
    // Transfer requires OTP verification
    requiresOtp: '0553333333',
    // Transfer auto-reverses after success
    autoReverse: '0554444444',
  },
} as const;

/**
 * Paystack Test Bank Accounts
 */
export const PAYSTACK_TEST_BANKS = {
  success: {
    accountNumber: '0001234567',
    bankCode: '058', // GTBank
    accountName: 'Test Account',
  },
  decline: {
    accountNumber: '9999999999',
    bankCode: '058',
  },
} as const;

/**
 * Twilio Test Phone Numbers
 * These magic numbers have specific behaviors in test mode
 */
export const TWILIO_TEST_NUMBERS = {
  // Numbers that always succeed
  success: [
    '+15005550006', // Valid To number
    '+233500000001', // Ghana test number
  ],
  
  // Numbers that always fail
  fail: {
    invalid: '+15005550001', // Invalid number
    cannotRoute: '+15005550002', // Cannot route to number
    blacklisted: '+15005550004', // Number is blacklisted
    unverified: '+15005550009', // Not verified
  },
  
  // Magic numbers for specific behaviors
  scenarios: {
    queueDelay: '+15005550003', // Message queued with delay
    incapable: '+15005550009', // SMS-incapable
  },
} as const;

/**
 * SEON Test Patterns
 * Use these patterns to trigger specific fraud detection behaviors
 */
export const SEON_TEST_PATTERNS = {
  // Email patterns
  email: {
    lowRisk: 'user@gmail.com',
    mediumRisk: 'user@tempmail.com',
    highRisk: 'fraud@disposable.com',
    disposable: 'test@guerrillamail.com',
  },
  
  // Phone patterns
  phone: {
    valid: '+233241234567',
    invalid: '+0001234567',
    voip: '+1800VOIPNUMBER',
  },
  
  // Transaction amounts that trigger specific behaviors
  amounts: {
    lowRisk: 100, // < $100: Low risk
    mediumRisk: 5000, // $5,000-$9,999: Medium risk
    highRisk: 10000, // >= $10,000: High risk, blocked
  },
  
  // IP addresses
  ip: {
    residential: '41.204.34.1', // Ghana residential
    datacenter: '104.21.0.1', // Cloudflare datacenter
    tor: '185.220.101.1', // Known Tor exit
    vpn: '104.238.140.1', // Known VPN
  },
} as const;

/**
 * SmileID Test Patterns
 * Use these for testing ID verification flows
 */
export const SMILEID_TEST_PATTERNS = {
  // ID numbers
  idNumbers: {
    valid: 'GHA-123456789-0', // Valid Ghana Card
    invalid: '000000000000', // Invalid format
    notFound: 'GHA-999999999-9', // Not in registry
    expired: 'GHA-EXPIRED-001', // Expired document
    review: 'REVIEW123456789', // Triggers manual review
  },
  
  // Document types
  documentTypes: {
    ghanaCard: 'ghana_card',
    passport: 'passport',
    voterId: 'voter_id',
    driversLicense: 'drivers_license',
  },
  
  // Test images (base64 placeholder for test mode)
  images: {
    validSelfie: 'data:image/jpeg;base64,/9j/test_selfie_valid',
    validIdFront: 'data:image/jpeg;base64,/9j/test_id_front_valid',
    validIdBack: 'data:image/jpeg;base64,/9j/test_id_back_valid',
    blurrySelfie: 'data:image/jpeg;base64,/9j/test_selfie_blurry',
    noFace: 'data:image/jpeg;base64,/9j/test_selfie_no_face',
  },
  
  // Expected results
  results: {
    exactMatch: { code: '1012', text: 'Exact Match' },
    partialMatch: { code: '0810', text: 'Partial Match' },
    noMatch: { code: '1020', text: 'No Match' },
    poorQuality: { code: '0820', text: 'Captured Image Poor Quality' },
    documentExpired: { code: '0922', text: 'ID Document Expired' },
  },
} as const;

/**
 * Generate test webhook payloads
 */
export const generateWebhookPayloads = {
  /**
   * Generate Stripe payment_intent.succeeded webhook payload
   */
  stripePaymentSucceeded: (options: {
    paymentIntentId?: string;
    amount?: number;
    userId?: string;
    recipientPhone?: string;
  } = {}) => ({
    id: `evt_test_${Date.now()}`,
    type: 'payment_intent.succeeded',
    data: {
      object: {
        id: options.paymentIntentId || `pi_test_${Date.now()}`,
        amount: (options.amount || 1000) * 100, // Convert to cents
        currency: 'usd',
        status: 'succeeded',
        metadata: {
          userId: options.userId || '1',
          recipientPhone: options.recipientPhone || '+233241234567',
          amountGhs: '100.00',
          usdAmount: '10.00',
          rate: '10.00',
        },
      },
    },
  }),

  /**
   * Generate Paystack transfer.success webhook payload
   */
  paystackTransferSuccess: (options: {
    transferId?: number;
    reference?: string;
    amount?: number;
  } = {}) => ({
    event: 'transfer.success',
    data: {
      id: options.transferId || Math.floor(Math.random() * 1000000),
      reference: options.reference || `HSP_MOMO_${Date.now()}`,
      amount: (options.amount || 10000) * 100, // Convert to pesewas
      currency: 'GHS',
      status: 'success',
    },
  }),

  /**
   * Generate SmileID verification webhook payload
   */
  smileIdVerificationComplete: (options: {
    jobId?: string;
    userId?: string;
    resultCode?: string;
    confidence?: number;
  } = {}) => ({
    ResultCode: options.resultCode || '1012',
    ResultText: options.resultCode === '1012' ? 'Exact Match' : 'Verification Result',
    ConfidenceValue: options.confidence || 95,
    partner_params: {
      job_id: options.jobId || `test_job_${Date.now()}`,
      user_id: options.userId || '1',
      job_type: 5,
    },
    Actions: {
      Selfie_Actions: 'Passed',
      Document_Actions: 'Passed',
    },
  }),

  /**
   * Generate SEON fraud alert webhook payload
   */
  seonFraudAlert: (options: {
    userId?: string;
    score?: number;
    reasons?: string[];
  } = {}) => ({
    type: 'fraud.alert',
    data: {
      user_id: options.userId || '1',
      score: options.score || 85,
      reasons: options.reasons || ['High risk transaction', 'VPN detected'],
      timestamp: new Date().toISOString(),
    },
  }),
};

/**
 * Test data generators
 */
export const generateTestData = {
  /**
   * Generate a random Ghanaian phone number
   */
  ghanaPhone: (): string => {
    const prefixes = ['024', '054', '055', '059', '020', '050', '027', '057', '026', '056'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const number = Math.floor(Math.random() * 10000000).toString().padStart(7, '0');
    return `+233${prefix.substring(1)}${number}`;
  },

  /**
   * Generate a random email
   */
  email: (domain: string = 'test.hastrapay.com'): string => {
    const id = Math.random().toString(36).substring(2, 10);
    return `test_${id}@${domain}`;
  },

  /**
   * Generate a random transaction reference
   */
  transactionRef: (prefix: string = 'HSP'): string => {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
  },

  /**
   * Generate a random Ghana Card number
   */
  ghanaCardNumber: (): string => {
    const prefix = 'GHA';
    const number = Math.floor(Math.random() * 1000000000).toString().padStart(9, '0');
    const checkDigit = Math.floor(Math.random() * 10);
    return `${prefix}-${number}-${checkDigit}`;
  },
};

/**
 * Check if we're in test mode
 */
export function isTestMode(): boolean {
  return process.env.USE_TEST_APIS === 'true' || process.env.NODE_ENV === 'development';
}

/**
 * Get the appropriate API key based on test mode
 */
export function getStripeKey(): string {
  return isTestMode() 
    ? process.env.STRIPE_TEST_SECRET_KEY! 
    : process.env.STRIPE_LIVE_SECRET_KEY!;
}

export function getPaystackKey(): string {
  return isTestMode()
    ? process.env.PAYSTACK_TEST_SECRET_KEY!
    : process.env.PAYSTACK_LIVE_SECRET_KEY!;
}

export default {
  STRIPE_TEST_CARDS,
  PAYSTACK_TEST_MOMO,
  PAYSTACK_TEST_BANKS,
  TWILIO_TEST_NUMBERS,
  SEON_TEST_PATTERNS,
  SMILEID_TEST_PATTERNS,
  generateWebhookPayloads,
  generateTestData,
  isTestMode,
  getStripeKey,
  getPaystackKey,
};
