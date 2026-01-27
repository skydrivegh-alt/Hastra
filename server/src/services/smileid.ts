import axios from 'axios';
import crypto from 'crypto';

// ============================================
// SMILE ID VERIFICATION SERVICE
// ============================================

export interface IDVerificationData {
  userId: string;
  idType: 'ghana_card' | 'passport' | 'voter_id' | 'drivers_license';
  idNumber: string;
  firstName: string;
  lastName: string;
  dob?: string; // YYYY-MM-DD
  phone?: string;
  country?: string; // ISO 3166-1 alpha-2 code
  selfieImage?: string; // Base64 encoded
  idImage?: string; // Base64 encoded front
  idImageBack?: string; // Base64 encoded back (if applicable)
}

export interface VerificationResult {
  success: boolean;
  confidence: number; // 0-100
  match: boolean;
  message: string;
  jobId: string;
  status: 'pending' | 'completed' | 'failed' | 'in_progress';
  actions?: {
    selfieActions?: string;
    documentActions?: string;
  };
  resultCode?: string;
  resultText?: string;
}

export interface BiometricKYCData {
  userId: string;
  selfieImage: string; // Base64 encoded
  idImage: string; // Base64 encoded
  idType: 'ghana_card' | 'passport' | 'voter_id' | 'drivers_license';
  idNumber?: string;
  firstName?: string;
  lastName?: string;
  country?: string;
}

export interface DocumentVerificationResult {
  valid: boolean;
  documentType: string;
  documentNumber: string;
  fullName?: string;
  dob?: string;
  expiryDate?: string;
  country?: string;
  confidence: number;
  issues?: string[];
}

// Test mode configuration
const TEST_MODE = process.env.USE_TEST_APIS === 'true' || process.env.SMILE_ID_ENVIRONMENT === 'sandbox';
const SMILE_ID_BASE_URL = TEST_MODE 
  ? 'https://testapi.smileidentity.com/v1'
  : 'https://api.smileidentity.com/v1';

/**
 * Submit ID verification request to SmileID
 */
export async function submitIDVerification(data: IDVerificationData): Promise<VerificationResult> {
  // If verification is disabled, return mock success
  if (process.env.ENABLE_ID_VERIFICATION !== 'true') {
    return createMockSuccess(data.userId, 'ID verification disabled');
  }

  // In test mode, return mock responses
  if (TEST_MODE) {
    return getMockVerificationResult(data);
  }

  try {
    const timestamp = new Date().toISOString();
    const signature = generateSignature(timestamp);
    const partnerId = process.env.SMILE_ID_PARTNER_ID!;

    const response = await axios.post(
      `${SMILE_ID_BASE_URL}/id_verification`,
      {
        partner_id: partnerId,
        timestamp,
        signature,
        source_sdk: 'rest_api',
        source_sdk_version: '1.0.0',
        partner_params: {
          job_id: `kyc_${data.userId}_${Date.now()}`,
          user_id: data.userId,
          job_type: 5, // ID Verification
        },
        id_info: {
          country: data.country || 'GH',
          id_type: mapIdType(data.idType),
          id_number: data.idNumber,
          first_name: data.firstName,
          last_name: data.lastName,
          dob: data.dob,
          phone_number: data.phone,
        },
        // Include images if provided
        ...(data.selfieImage && { images: [{ image_type_id: 0, image: data.selfieImage }] }),
        ...(data.idImage && { images: [{ image_type_id: 1, image: data.idImage }] }),
      },
      {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 30000, // 30 second timeout for verification
      }
    );

    return {
      success: response.data.ResultCode === '0810' || response.data.ResultCode === '1012',
      confidence: response.data.ConfidenceValue || 0,
      match: response.data.ResultCode === '1012',
      message: response.data.ResultText || 'Verification submitted',
      jobId: response.data.job_id || `kyc_${data.userId}_${Date.now()}`,
      status: response.data.ResultCode === '0810' ? 'pending' : 'completed',
      resultCode: response.data.ResultCode,
      resultText: response.data.ResultText,
    };
  } catch (error: any) {
    console.error('SmileID verification error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error || 'ID verification service unavailable');
  }
}

/**
 * Submit biometric KYC (selfie + document verification)
 */
export async function submitBiometricKYC(data: BiometricKYCData): Promise<VerificationResult> {
  if (process.env.ENABLE_ID_VERIFICATION !== 'true') {
    return createMockSuccess(data.userId, 'ID verification disabled');
  }

  if (TEST_MODE) {
    return getMockBiometricResult(data);
  }

  try {
    const timestamp = new Date().toISOString();
    const signature = generateSignature(timestamp);
    const partnerId = process.env.SMILE_ID_PARTNER_ID!;
    const jobId = `bio_${data.userId}_${Date.now()}`;

    const response = await axios.post(
      `${SMILE_ID_BASE_URL}/upload`,
      {
        partner_id: partnerId,
        timestamp,
        signature,
        source_sdk: 'rest_api',
        source_sdk_version: '1.0.0',
        partner_params: {
          job_id: jobId,
          user_id: data.userId,
          job_type: 1, // Biometric KYC
        },
        images: [
          { image_type_id: 0, image: data.selfieImage }, // Selfie
          { image_type_id: 1, image: data.idImage }, // ID Front
        ],
        id_info: {
          country: data.country || 'GH',
          id_type: mapIdType(data.idType),
          id_number: data.idNumber,
          first_name: data.firstName,
          last_name: data.lastName,
        },
        callback_url: process.env.SMILE_ID_CALLBACK_URL,
      },
      {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 60000, // 60 second timeout
      }
    );

    return {
      success: true,
      confidence: 0,
      match: false,
      message: 'Biometric KYC submitted for processing',
      jobId,
      status: 'pending',
      resultCode: response.data.code,
      resultText: response.data.message,
    };
  } catch (error: any) {
    console.error('SmileID biometric KYC error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.error || 'Biometric KYC service unavailable');
  }
}

/**
 * Get verification job status from SmileID
 */
export async function getVerificationStatus(jobId: string, userId: string): Promise<VerificationResult> {
  if (TEST_MODE) {
    // Return completed status for test mode after a brief "processing" period
    return {
      success: true,
      confidence: 98,
      match: true,
      message: 'Test: Verification completed',
      jobId,
      status: 'completed',
      resultCode: '1012',
      resultText: 'Verification successful',
    };
  }

  try {
    const timestamp = new Date().toISOString();
    const signature = generateSignature(timestamp);
    const partnerId = process.env.SMILE_ID_PARTNER_ID!;

    const response = await axios.post(
      `${SMILE_ID_BASE_URL}/job_status`,
      {
        partner_id: partnerId,
        timestamp,
        signature,
        job_id: jobId,
        user_id: userId,
      },
      {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );

    const data = response.data;
    
    return {
      success: data.job_complete && (data.result?.ResultCode === '0810' || data.result?.ResultCode === '1012'),
      confidence: data.result?.ConfidenceValue || 0,
      match: data.result?.ResultCode === '1012',
      message: data.result?.ResultText || 'Status retrieved',
      jobId,
      status: data.job_complete ? 'completed' : 'in_progress',
      actions: {
        selfieActions: data.result?.Actions?.Selfie_Actions,
        documentActions: data.result?.Actions?.Document_Actions,
      },
      resultCode: data.result?.ResultCode,
      resultText: data.result?.ResultText,
    };
  } catch (error: any) {
    console.error('SmileID status check error:', error.response?.data || error.message);
    throw new Error('Failed to retrieve verification status');
  }
}

/**
 * Verify document OCR without biometrics
 */
export async function verifyDocument(
  idImage: string, 
  idType: string, 
  country: string = 'GH'
): Promise<DocumentVerificationResult> {
  if (TEST_MODE) {
    return getMockDocumentResult(idType);
  }

  try {
    const timestamp = new Date().toISOString();
    const signature = generateSignature(timestamp);
    const partnerId = process.env.SMILE_ID_PARTNER_ID!;

    const response = await axios.post(
      `${SMILE_ID_BASE_URL}/doc_verification`,
      {
        partner_id: partnerId,
        timestamp,
        signature,
        source_sdk: 'rest_api',
        source_sdk_version: '1.0.0',
        images: [{ image_type_id: 1, image: idImage }],
        id_info: {
          country,
          id_type: mapIdType(idType),
        },
      },
      {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    );

    const result = response.data;

    return {
      valid: result.ResultCode === '0810' || result.ResultCode === '1012',
      documentType: result.IDType || idType,
      documentNumber: result.IDNumber || '',
      fullName: result.FullName,
      dob: result.DOB,
      expiryDate: result.ExpiryDate,
      country: result.Country || country,
      confidence: result.ConfidenceValue || 0,
      issues: result.Actions?.Document_Actions ? [result.Actions.Document_Actions] : [],
    };
  } catch (error: any) {
    console.error('SmileID document verification error:', error.response?.data || error.message);
    throw new Error('Document verification failed');
  }
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Generate HMAC signature for SmileID API
 */
function generateSignature(timestamp: string): string {
  const partnerId = process.env.SMILE_ID_PARTNER_ID!;
  const apiKey = process.env.SMILE_ID_API_KEY!;
  const data = `${partnerId}:${timestamp}`;
  
  return crypto
    .createHmac('sha256', apiKey)
    .update(data)
    .digest('base64');
}

/**
 * Map internal ID types to SmileID types
 */
function mapIdType(idType: string): string {
  const mapping: { [key: string]: string } = {
    'ghana_card': 'GHANA_NATIONAL_ID',
    'passport': 'PASSPORT',
    'voter_id': 'VOTER_ID',
    'drivers_license': 'DRIVERS_LICENSE',
  };
  
  return mapping[idType] || idType.toUpperCase();
}

/**
 * Create mock success response
 */
function createMockSuccess(userId: string, message: string): VerificationResult {
  return {
    success: true,
    confidence: 100,
    match: true,
    message,
    jobId: `mock_${userId}_${Date.now()}`,
    status: 'completed',
  };
}

/**
 * Mock verification result for testing
 */
function getMockVerificationResult(data: IDVerificationData): VerificationResult {
  // Test patterns for different outcomes
  
  // Invalid ID numbers trigger failure
  if (data.idNumber.startsWith('000') || data.idNumber === 'INVALID') {
    return {
      success: false,
      confidence: 20,
      match: false,
      message: 'Test: Invalid ID number format',
      jobId: `test_fail_${data.userId}_${Date.now()}`,
      status: 'failed',
      resultCode: '1020',
      resultText: 'ID number not found in registry',
    };
  }

  // ID numbers starting with "REVIEW" trigger pending status
  if (data.idNumber.startsWith('REVIEW')) {
    return {
      success: true,
      confidence: 60,
      match: false,
      message: 'Test: Verification pending manual review',
      jobId: `test_review_${data.userId}_${Date.now()}`,
      status: 'pending',
      resultCode: '0810',
      resultText: 'Pending verification',
    };
  }

  // Default: successful verification
  return {
    success: true,
    confidence: 95,
    match: true,
    message: 'Test: ID verified successfully',
    jobId: `test_success_${data.userId}_${Date.now()}`,
    status: 'completed',
    resultCode: '1012',
    resultText: 'Exact match',
  };
}

/**
 * Mock biometric KYC result for testing
 */
function getMockBiometricResult(data: BiometricKYCData): VerificationResult {
  // Simulate async processing
  return {
    success: true,
    confidence: 0,
    match: false,
    message: 'Test: Biometric KYC submitted for processing',
    jobId: `test_bio_${data.userId}_${Date.now()}`,
    status: 'pending',
  };
}

/**
 * Mock document verification result
 */
function getMockDocumentResult(idType: string): DocumentVerificationResult {
  return {
    valid: true,
    documentType: idType,
    documentNumber: 'GHA-123456789-0',
    fullName: 'Test User',
    dob: '1990-01-15',
    expiryDate: '2030-01-15',
    country: 'GH',
    confidence: 92,
    issues: [],
  };
}

export default {
  submitIDVerification,
  submitBiometricKYC,
  getVerificationStatus,
  verifyDocument,
};
