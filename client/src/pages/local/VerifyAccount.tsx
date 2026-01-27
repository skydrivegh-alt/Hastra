import { useState, useRef, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { CheckCircle, ArrowLeft, Camera, Upload, X, Eye, EyeOff, Clock } from 'lucide-react';
import LocalBottomNav from '../../components/local/LocalBottomNav';

interface KYCDocument {
  id: number;
  documentType: 'ghana_card' | 'passport';
  documentNumber: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  reviewedAt?: string;
  adminNotes?: string;
}

interface KYCStatus {
  kycStatus: 'unverified' | 'pending' | 'verified';
  dailyLimit: number;
  hasSubmittedKYC: boolean;
  latestSubmission: KYCDocument | null;
  allSubmissions: KYCDocument[];
}

const VerifyAccount = () => {
  const [currentStep, setCurrentStep] = useState<'type' | 'number' | 'document' | 'selfie' | 'review' | 'pending' | 'success'>('type');
  const [kycStatus, setKycStatus] = useState<KYCStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form data
  const [documentType, setDocumentType] = useState<'ghana_card' | 'passport'>('ghana_card');
  const [documentNumber, setDocumentNumber] = useState('');
  const [documentImage, setDocumentImage] = useState<File | null>(null);
  const [documentImagePreview, setDocumentImagePreview] = useState<string>('');
  const [selfieImage, setSelfieImage] = useState<File | null>(null);
  const [selfieImagePreview, setSelfieImagePreview] = useState<string>('');

  // Camera refs
  const documentVideoRef = useRef<HTMLVideoElement>(null);
  const selfieVideoRef = useRef<HTMLVideoElement>(null);
  const documentCanvasRef = useRef<HTMLCanvasElement>(null);
  const selfieCanvasRef = useRef<HTMLCanvasElement>(null);

  const [isDocumentCameraOpen, setIsDocumentCameraOpen] = useState(false);
  const [isSelfieCameraOpen, setIsSelfieCameraOpen] = useState(false);

  const { getAuthHeaders } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    loadKYCStatus();
  }, []);

  const loadKYCStatus = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/local/kyc-status`, {
        headers: getAuthHeaders(),
      });

      if (response.ok) {
        const data = await response.json();
        setKycStatus(data);

        // If already verified, show success screen
        if (data.kycStatus === 'verified') {
          setCurrentStep('success');
        }
        // If pending, show pending screen
        else if (data.kycStatus === 'pending') {
          setCurrentStep('pending');
        }
      }
    } catch (error) {
      console.error('Load KYC status error:', error);
    }
  };

  const startDocumentCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' } // Use back camera
      });
      if (documentVideoRef.current) {
        documentVideoRef.current.srcObject = stream;
        setIsDocumentCameraOpen(true);
      }
    } catch (error) {
      console.error('Camera access error:', error);
      setError('Camera access denied. Please allow camera permissions or upload a photo instead.');
    }
  };

  const startSelfieCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' } // Use front camera
      });
      if (selfieVideoRef.current) {
        selfieVideoRef.current.srcObject = stream;
        setIsSelfieCameraOpen(true);
      }
    } catch (error) {
      console.error('Camera access error:', error);
      setError('Camera access denied. Please allow camera permissions or upload a photo instead.');
    }
  };

  const captureDocumentPhoto = () => {
    if (documentVideoRef.current && documentCanvasRef.current) {
      const canvas = documentCanvasRef.current;
      const video = documentVideoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d')?.drawImage(video, 0, 0);

      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], 'document.jpg', { type: 'image/jpeg' });
          setDocumentImage(file);
          setDocumentImagePreview(canvas.toDataURL('image/jpeg'));
          stopDocumentCamera();
        }
      });
    }
  };

  const captureSelfiePhoto = () => {
    if (selfieVideoRef.current && selfieCanvasRef.current) {
      const canvas = selfieCanvasRef.current;
      const video = selfieVideoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d')?.drawImage(video, 0, 0);

      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], 'selfie.jpg', { type: 'image/jpeg' });
          setSelfieImage(file);
          setSelfieImagePreview(canvas.toDataURL('image/jpeg'));
          stopSelfieCamera();
        }
      });
    }
  };

  const stopDocumentCamera = () => {
    if (documentVideoRef.current?.srcObject) {
      const stream = documentVideoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      setIsDocumentCameraOpen(false);
    }
  };

  const stopSelfieCamera = () => {
    if (selfieVideoRef.current?.srcObject) {
      const stream = selfieVideoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      setIsSelfieCameraOpen(false);
    }
  };

  const handleDocumentFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setDocumentImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setDocumentImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSelfieFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelfieImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setSelfieImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const validateDocumentNumber = (number: string, type: string) => {
    if (type === 'ghana_card') {
      // Ghana Card format: XX123456789X
      return /^[A-Z]{2}\d{9}[A-Z]$/.test(number);
    } else {
      // Passport format: X12345678
      return /^[A-Z]\d{8}$/.test(number);
    }
  };

  const submitKYC = async () => {
    if (!documentImage || !selfieImage || !documentNumber) {
      setError('Please complete all required fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('documentType', documentType);
      formData.append('documentNumber', documentNumber);
      formData.append('documentImage', documentImage);
      formData.append('selfieImage', selfieImage);

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/local/submit-kyc`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setCurrentStep('pending');
        loadKYCStatus(); // Refresh status
      } else {
        setError(data.error || 'Failed to submit KYC');
      }
    } catch (error) {
      console.error('Submit KYC error:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const documentTypeOptions = [
    {
      type: 'ghana_card' as const,
      name: 'Ghana Card',
      description: 'National ID Card',
      recommended: true,
      example: 'GA123456789A'
    },
    {
      type: 'passport' as const,
      name: 'Passport',
      description: 'Ghanaian Passport',
      recommended: false,
      example: 'G12345678'
    }
  ];

  if (!kycStatus) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <div className="text-gray-600">Loading account status...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-green-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-green-600 via-green-700 to-green-800 text-white px-6 pt-12 pb-8">
        <div className="flex items-center mb-6">
          <button
            onClick={() => navigate('/local/dashboard')}
            className="p-3 bg-green-800/50 rounded-full mr-4"
          >
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-2xl font-bold">Verify Account</h1>
        </div>

        {/* Progress indicator */}
        <div className="flex items-center justify-center space-x-2 mb-4">
          {(['type', 'number', 'document', 'selfie', 'review'] as const).map((step, index) => (
            <div key={step} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                currentStep === step
                  ? 'bg-white text-green-600'
                  : index < (['type', 'number', 'document', 'selfie', 'review'] as const).indexOf(currentStep as 'type' | 'number' | 'document' | 'selfie' | 'review')
                  ? 'bg-green-400 text-white'
                  : 'bg-green-800 text-white'
              }`}>
                {index + 1}
              </div>
              {index < 4 && (
                <div className={`w-6 h-0.5 mx-1 ${
                  index < (['type', 'number', 'document', 'selfie', 'review'] as const).indexOf(currentStep as 'type' | 'number' | 'document' | 'selfie' | 'review')
                    ? 'bg-green-400'
                    : 'bg-green-800'
                }`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="px-6 pb-20">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
            <div className="flex items-center">
              <X className="text-red-600 mr-3" size={24} />
              <span className="text-red-800">{error}</span>
            </div>
          </div>
        )}

        {/* Step 1: Document Type */}
        {currentStep === 'type' && (
          <div className="pt-8 space-y-6">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-gray-800 mb-2">Choose Document Type</h2>
              <p className="text-xl text-gray-600">Select your preferred ID document</p>
            </div>

            <div className="space-y-4">
              {documentTypeOptions.map((option) => (
                <div
                  key={option.type}
                  onClick={() => {
                    setDocumentType(option.type);
                    setCurrentStep('number');
                  }}
                  className="bg-white rounded-2xl p-6 shadow-lg border-2 border-transparent hover:border-green-300 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h3 className="text-2xl font-bold text-gray-900">{option.name}</h3>
                        {option.recommended && (
                          <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                            Recommended
                          </span>
                        )}
                      </div>
                      <p className="text-lg text-gray-600 mt-1">{option.description}</p>
                      <p className="text-sm text-gray-500 mt-2">Example: {option.example}</p>
                    </div>
                    <div className="text-green-600">
                      <ArrowLeft className="w-8 h-8 rotate-180" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Document Number */}
        {currentStep === 'number' && (
          <div className="pt-8 space-y-6">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-gray-800 mb-2">
                {documentType === 'ghana_card' ? 'Ghana Card' : 'Passport'} Number
              </h2>
              <p className="text-xl text-gray-600">Enter your document number</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <label className="block text-xl font-medium text-gray-700 mb-4">
                Document Number
              </label>
              <input
                type="text"
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value.toUpperCase())}
                placeholder={documentType === 'ghana_card' ? 'GA123456789A' : 'G12345678'}
                className="w-full text-2xl p-4 border-2 border-gray-300 rounded-xl focus:border-green-500 focus:outline-none"
                maxLength={documentType === 'ghana_card' ? 12 : 9}
              />
              <p className="text-lg text-gray-600 mt-2">
                Format: {documentType === 'ghana_card' ? 'XX123456789X (12 characters)' : 'X12345678 (9 characters)'}
              </p>
            </div>

            <div className="flex space-x-4">
              <button
                onClick={() => setCurrentStep('type')}
                className="flex-1 bg-gray-300 text-gray-700 py-6 rounded-xl text-2xl font-bold hover:bg-gray-400"
              >
                Back
              </button>
              <button
                onClick={() => setCurrentStep('document')}
                disabled={!validateDocumentNumber(documentNumber, documentType)}
                className="flex-1 bg-green-600 text-white py-6 rounded-xl text-2xl font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Document Photo */}
        {currentStep === 'document' && (
          <div className="pt-8 space-y-6">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-gray-800 mb-2">Document Photo</h2>
              <p className="text-xl text-gray-600">Take a clear photo of your {documentType === 'ghana_card' ? 'Ghana Card' : 'passport'}</p>
            </div>

            {/* Camera View */}
            {isDocumentCameraOpen && (
              <div className="relative bg-black rounded-2xl overflow-hidden">
                <video
                  ref={documentVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-80 object-cover"
                />
                <canvas ref={documentCanvasRef} className="hidden" />

                <div className="absolute bottom-4 left-4 right-4 flex space-x-4">
                  <button
                    onClick={stopDocumentCamera}
                    className="flex-1 bg-red-600 text-white py-4 rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={captureDocumentPhoto}
                    className="flex-1 bg-green-600 text-white py-4 rounded-xl font-bold"
                  >
                    Capture
                  </button>
                </div>

                {/* Document overlay guide */}
                <div className="absolute inset-4 border-4 border-white/50 rounded-xl">
                  <div className="absolute top-2 left-2 text-white text-sm font-medium">
                    Position document here
                  </div>
                </div>
              </div>
            )}

            {/* Preview */}
            {documentImagePreview && !isDocumentCameraOpen && (
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <div className="text-center mb-4">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Document Preview</h3>
                  <img
                    src={documentImagePreview}
                    alt="Document"
                    className="w-full max-w-sm mx-auto rounded-xl shadow-lg"
                  />
                </div>

                <div className="flex space-x-4">
                  <button
                    onClick={() => {
                      setDocumentImage(null);
                      setDocumentImagePreview('');
                    }}
                    className="flex-1 bg-red-100 text-red-700 py-4 rounded-xl text-xl font-bold hover:bg-red-200"
                  >
                    Retake
                  </button>
                  <button
                    onClick={() => setCurrentStep('selfie')}
                    className="flex-1 bg-green-600 text-white py-4 rounded-xl text-xl font-bold hover:bg-green-700"
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {/* Initial options */}
            {!documentImagePreview && !isDocumentCameraOpen && (
              <div className="space-y-4">
                <button
                  onClick={startDocumentCamera}
                  className="w-full bg-green-600 text-white py-6 px-8 rounded-2xl text-2xl font-bold hover:bg-green-700 flex items-center justify-center space-x-3"
                >
                  <Camera size={32} />
                  <span>Take Photo</span>
                </button>

                <div className="text-center">
                  <label className="cursor-pointer">
                    <div className="bg-gray-100 hover:bg-gray-200 text-gray-700 py-6 px-8 rounded-2xl text-2xl font-bold transition-colors flex items-center justify-center space-x-3">
                      <Upload size={32} />
                      <span>Upload Photo</span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleDocumentFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}

            <button
              onClick={() => setCurrentStep('number')}
              className="w-full bg-gray-300 text-gray-700 py-4 rounded-xl text-xl font-bold hover:bg-gray-400"
            >
              Back
            </button>
          </div>
        )}

        {/* Step 4: Selfie */}
        {currentStep === 'selfie' && (
          <div className="pt-8 space-y-6">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-gray-800 mb-2">Take Selfie</h2>
              <p className="text-xl text-gray-600">We need a photo of you for verification</p>
            </div>

            {/* Camera View */}
            {isSelfieCameraOpen && (
              <div className="relative bg-black rounded-2xl overflow-hidden">
                <video
                  ref={selfieVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-80 object-cover"
                />
                <canvas ref={selfieCanvasRef} className="hidden" />

                <div className="absolute bottom-4 left-4 right-4 flex space-x-4">
                  <button
                    onClick={stopSelfieCamera}
                    className="flex-1 bg-red-600 text-white py-4 rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={captureSelfiePhoto}
                    className="flex-1 bg-green-600 text-white py-4 rounded-xl font-bold"
                  >
                    Capture
                  </button>
                </div>

                {/* Face overlay guide */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-48 h-64 border-4 border-white rounded-full opacity-50">
                    <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 text-white text-sm font-medium">
                      Position face here
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Preview */}
            {selfieImagePreview && !isSelfieCameraOpen && (
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <div className="text-center mb-4">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Selfie Preview</h3>
                  <img
                    src={selfieImagePreview}
                    alt="Selfie"
                    className="w-48 h-48 mx-auto rounded-full object-cover shadow-lg"
                  />
                </div>

                <div className="flex space-x-4">
                  <button
                    onClick={() => {
                      setSelfieImage(null);
                      setSelfieImagePreview('');
                    }}
                    className="flex-1 bg-red-100 text-red-700 py-4 rounded-xl text-xl font-bold hover:bg-red-200"
                  >
                    Retake
                  </button>
                  <button
                    onClick={() => setCurrentStep('review')}
                    className="flex-1 bg-green-600 text-white py-4 rounded-xl text-xl font-bold hover:bg-green-700"
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {/* Initial options */}
            {!selfieImagePreview && !isSelfieCameraOpen && (
              <div className="space-y-4">
                <button
                  onClick={startSelfieCamera}
                  className="w-full bg-green-600 text-white py-6 px-8 rounded-2xl text-2xl font-bold hover:bg-green-700 flex items-center justify-center space-x-3"
                >
                  <Camera size={32} />
                  <span>Take Selfie</span>
                </button>

                <div className="text-center">
                  <label className="cursor-pointer">
                    <div className="bg-gray-100 hover:bg-gray-200 text-gray-700 py-6 px-8 rounded-2xl text-2xl font-bold transition-colors flex items-center justify-center space-x-3">
                      <Upload size={32} />
                      <span>Upload Photo</span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSelfieFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}

            <button
              onClick={() => setCurrentStep('document')}
              className="w-full bg-gray-300 text-gray-700 py-4 rounded-xl text-xl font-bold hover:bg-gray-400"
            >
              Back
            </button>
          </div>
        )}

        {/* Step 5: Review & Submit */}
        {currentStep === 'review' && (
          <div className="pt-8 space-y-6">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-gray-800 mb-2">Review & Submit</h2>
              <p className="text-xl text-gray-600">Please check your information before submitting</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-lg space-y-4">
              <div className="flex justify-between py-3 border-b border-gray-200">
                <span className="text-xl text-gray-600">Document Type</span>
                <span className="text-xl font-semibold text-gray-900">
                  {documentType === 'ghana_card' ? 'Ghana Card' : 'Passport'}
                </span>
              </div>

              <div className="flex justify-between py-3 border-b border-gray-200">
                <span className="text-xl text-gray-600">Document Number</span>
                <span className="text-xl font-semibold text-gray-900 font-mono">{documentNumber}</span>
              </div>

              <div className="py-3 border-b border-gray-200">
                <div className="text-xl text-gray-600 mb-3">Document Photo</div>
                {documentImagePreview && (
                  <img
                    src={documentImagePreview}
                    alt="Document"
                    className="w-full max-w-xs mx-auto rounded-xl shadow-md"
                  />
                )}
              </div>

              <div className="py-3">
                <div className="text-xl text-gray-600 mb-3">Selfie Photo</div>
                {selfieImagePreview && (
                  <img
                    src={selfieImagePreview}
                    alt="Selfie"
                    className="w-32 h-32 mx-auto rounded-full object-cover shadow-md"
                  />
                )}
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <div className="text-blue-800 text-lg">
                <strong>Important:</strong> Your documents will be reviewed within 1-2 business days.
                You'll receive an SMS notification once your account is verified.
              </div>
            </div>

            <div className="flex space-x-4">
              <button
                onClick={() => setCurrentStep('selfie')}
                className="flex-1 bg-gray-300 text-gray-700 py-6 rounded-xl text-2xl font-bold hover:bg-gray-400"
              >
                Back
              </button>
              <button
                onClick={submitKYC}
                disabled={loading}
                className="flex-1 bg-green-600 text-white py-6 rounded-xl text-2xl font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Submitting...' : 'Submit for Verification'}
              </button>
            </div>
          </div>
        )}

        {/* Pending Screen */}
        {currentStep === 'pending' && (
          <div className="pt-8 text-center">
            <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Clock className="text-orange-600" size={40} />
            </div>

            <h2 className="text-3xl font-bold text-gray-800 mb-4">Under Review</h2>
            <p className="text-xl text-gray-600 mb-8">
              Your documents are being reviewed. Usually takes 1-2 business days.
            </p>

            <div className="bg-white rounded-2xl p-6 shadow-lg max-w-sm mx-auto mb-8">
              <div className="text-lg text-gray-600 mb-2">Current Daily Limit</div>
              <div className="text-4xl font-bold text-orange-600">₵{kycStatus.dailyLimit}</div>
              <div className="text-sm text-gray-500 mt-2">
                After verification: ₵10,000/day
              </div>
            </div>

            <button
              onClick={() => navigate('/local/dashboard')}
              className="bg-green-600 text-white px-8 py-4 rounded-xl text-xl font-bold hover:bg-green-700"
            >
              Back to Dashboard
            </button>
          </div>
        )}

        {/* Success Screen */}
        {currentStep === 'success' && (
          <div className="pt-8 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="text-green-600" size={40} />
            </div>

            <h2 className="text-3xl font-bold text-gray-800 mb-4">Account Verified!</h2>
            <p className="text-xl text-gray-600 mb-8">
              Congratulations! Your account has been successfully verified.
            </p>

            <div className="bg-white rounded-2xl p-6 shadow-lg max-w-sm mx-auto mb-8">
              <div className="text-lg text-gray-600 mb-2">New Daily Limit</div>
              <div className="text-4xl font-bold text-green-600">₵10,000</div>
              <div className="text-sm text-gray-500 mt-2">
                Previously: ₵500/day
              </div>
            </div>

            <button
              onClick={() => navigate('/local/dashboard')}
              className="bg-green-600 text-white px-8 py-4 rounded-xl text-xl font-bold hover:bg-green-700"
            >
              Continue
            </button>
          </div>
        )}
      </div>

      <LocalBottomNav activeTab="home" />
    </div>
  );
};

export default VerifyAccount;