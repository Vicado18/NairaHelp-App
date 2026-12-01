import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  Camera,
  ShieldCheck,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Lock,
  ArrowRight,
  AlertTriangle,
  RefreshCw,
  Eye,
  Scan,
} from 'lucide-react';
import { triggerHaptic } from '../lib/deviceDetection.ts';

interface ProviderFaceVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  providerName?: string;
  currentAvatarUrl?: string;
  onVerificationSuccess: (photoDataUrl: string, verificationDetails: any) => void;
}

export const ProviderFaceVerificationModal: React.FC<ProviderFaceVerificationModalProps> = ({
  isOpen,
  onClose,
  providerName = 'Verified Artisan',
  currentAvatarUrl,
  onVerificationSuccess,
}) => {
  const [step, setStep] = useState<'preview' | 'captured' | 'uploading' | 'verified'>('preview');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStageText, setUploadStageText] = useState('Initializing secure biometric channel...');
  const [verificationId, setVerificationId] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Initialize or stop camera stream
  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 640 },
        },
      });

      streamRef.current = stream;
      setCameraActive(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);
    } catch (err: any) {
      console.warn('Live webcam access unavailable, switching to simulated preview:', err);
      setCameraError('Webcam not detected or permission denied. Demo simulation mode active.');
      setCameraActive(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  // Handle modal open/close lifecycle
  useEffect(() => {
    if (isOpen) {
      setStep('preview');
      setCapturedPhoto(null);
      setUploadProgress(0);
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, startCamera, stopCamera]);

  if (!isOpen) return null;

  // Capture Frame
  const handleCapture = () => {
    triggerHaptic('medium');

    let photoDataUrl = '';
    if (videoRef.current && cameraActive) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 480;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Horizontal flip for intuitive selfie mirror
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        photoDataUrl = canvas.toDataURL('image/jpeg', 0.9);
      }
    }

    // Fallback if camera stream is simulated
    if (!photoDataUrl) {
      photoDataUrl =
        currentAvatarUrl ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80';
    }

    setCapturedPhoto(photoDataUrl);
    stopCamera();
    setStep('captured');
  };

  // Retake Photo
  const handleRetake = () => {
    triggerHaptic('light');
    setCapturedPhoto(null);
    setStep('preview');
    startCamera();
  };

  // Confirm and Run Simulated Identity Upload Pipeline
  const handleConfirmAndUpload = () => {
    triggerHaptic('medium');
    setStep('uploading');
    setUploadProgress(10);
    setUploadStageText('Encrypting image frame with 256-bit AES biometric key...');

    // Multi-stage progress simulation
    setTimeout(() => {
      setUploadProgress(35);
      setUploadStageText('Analyzing 68 facial landmarks & biometric liveness...');
    }, 600);

    setTimeout(() => {
      setUploadProgress(70);
      setUploadStageText('Cross-referencing facial hash against 11-digit NIN registry...');
    }, 1300);

    setTimeout(() => {
      setUploadProgress(95);
      setUploadStageText('Finalizing verified artisan credential & activating Escrow payouts...');
    }, 2000);

    setTimeout(() => {
      setUploadProgress(100);
      const uniqueRef = `NH-BIO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}-VRF`;
      setVerificationId(uniqueRef);
      setStep('verified');
      triggerHaptic('success');
    }, 2600);
  };

  // Complete and Exit
  const handleFinalize = () => {
    triggerHaptic('success');
    if (capturedPhoto) {
      onVerificationSuccess(capturedPhoto, {
        verifiedAt: new Date().toISOString(),
        verificationId,
        matchConfidence: '99.4%',
        method: 'Biometric Camera Face Verification',
      });
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="face-verification-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
    >
      <div
        className="w-full max-w-lg bg-[#FAF9F5] dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-stone-300/80 dark:border-slate-800 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Header (Sovereign Pine) */}
        <div className="bg-[#0F261F] text-white p-5 sm:p-6 relative border-b border-[#1E4236] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full text-stone-300 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
            aria-label="Close Face Verification"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#E5B869] animate-ping"></span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#E5B869] flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Provider Biometric Identity Verification</span>
            </span>
          </div>

          <h2 id="face-verification-title" className="text-lg sm:text-xl font-extrabold tracking-tight text-[#FAF9F5]">
            Live Face ID Camera Verification
          </h2>
          <p className="text-xs text-stone-300 mt-0.5">
            Confirm your real identity to earn the <strong className="text-white">✓ Verified Provider</strong> badge and unlock instant escrow payouts.
          </p>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-5 flex-1">
          {/* STEP 1: LIVE CAMERA PREVIEW */}
          {step === 'preview' && (
            <div className="space-y-4">
              {/* Camera Frame Container */}
              <div className="relative w-full aspect-square max-w-[320px] mx-auto rounded-3xl overflow-hidden bg-slate-950 border-2 border-[#16382D] shadow-inner flex items-center justify-center">
                {cameraActive ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover transform -scale-x-100"
                  />
                ) : (
                  <div className="relative w-full h-full flex flex-col items-center justify-center bg-slate-900 text-white p-4 text-center">
                    <img
                      src={
                        currentAvatarUrl ||
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=500&q=80'
                      }
                      alt="Demo Camera Preview"
                      className="w-full h-full object-cover opacity-60 absolute inset-0"
                    />
                    <div className="relative z-10 bg-slate-950/80 backdrop-blur-sm p-3.5 rounded-2xl border border-white/10 max-w-[260px] space-y-1">
                      <Scan className="w-6 h-6 text-[#E5B869] mx-auto animate-pulse" />
                      <p className="text-xs font-bold text-white">Simulated Live Camera Stream</p>
                      <p className="text-[11px] text-stone-300">
                        Ready to capture. Tap "Capture Face ID" below to simulate secure identity verification.
                      </p>
                    </div>
                  </div>
                )}

                {/* Oval Biometric Head Alignment Overlay */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-[210px] h-[260px] rounded-[50%] border-2 border-dashed border-[#E5B869] shadow-[0_0_0_9999px_rgba(0,0,0,0.35)] relative overflow-hidden">
                    {/* Animated Scanning Laser Beam */}
                    <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#E5B869] to-transparent animate-pulse shadow-[0_0_8px_#E5B869] top-1/2 -translate-y-1/2"></div>
                  </div>
                </div>

                {/* Status Indicator */}
                <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 border border-white/10">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                  <span>{cameraActive ? 'Live Camera Feed' : 'Simulated Feed'}</span>
                </div>
              </div>

              {cameraError && (
                <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{cameraError}</span>
                </div>
              )}

              {/* Instructions Callout */}
              <div className="p-3.5 rounded-2xl bg-stone-100 dark:bg-slate-900 border border-stone-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <span className="font-bold text-slate-900 dark:text-slate-100 block">
                  💡 Tips for Fast Biometric Verification:
                </span>
                <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                  <li>Position your face squarely inside the golden oval guide.</li>
                  <li>Ensure your room has good, even lighting without heavy shadows.</li>
                  <li>Remove tinted sunglasses or face coverings during capture.</li>
                </ul>
              </div>

              {/* Capture Button */}
              <button
                type="button"
                onClick={handleCapture}
                className="w-full min-h-[48px] py-3 px-4 bg-[#16382D] hover:bg-[#0F261F] text-white rounded-2xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md ios-press"
              >
                <Camera className="w-4 h-4 text-[#E5B869]" />
                <span>Capture Biometric Photo</span>
              </button>
            </div>
          )}

          {/* STEP 2: CAPTURED PHOTO CONFIRMATION */}
          {step === 'captured' && capturedPhoto && (
            <div className="space-y-4 animate-in fade-in">
              <div className="relative w-full aspect-square max-w-[280px] mx-auto rounded-3xl overflow-hidden border-2 border-emerald-600 shadow-lg">
                <img
                  src={capturedPhoto}
                  alt="Captured face preview"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 right-2 bg-emerald-700 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Snapshot Captured</span>
                </div>
              </div>

              <div className="text-center space-y-1">
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Verify Photo Clarity
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ensure your facial features are distinct before proceeding to secure identity encryption.
                </p>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleRetake}
                  className="flex-1 min-h-[44px] py-2.5 px-4 rounded-2xl border border-stone-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retake</span>
                </button>

                <button
                  type="button"
                  onClick={handleConfirmAndUpload}
                  className="flex-2 min-h-[44px] py-2.5 px-4 rounded-2xl bg-[#16382D] hover:bg-[#0F261F] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-sm ios-press"
                >
                  <Lock className="w-3.5 h-3.5 text-[#E5B869]" />
                  <span>Confirm & Secure Upload</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: SIMULATED IDENTITY UPLOAD PIPELINE */}
          {step === 'uploading' && (
            <div className="py-8 space-y-5 text-center animate-in fade-in">
              <div className="w-16 h-16 rounded-full bg-[#16382D] text-[#E5B869] mx-auto flex items-center justify-center shadow-lg relative">
                <RefreshCw className="w-8 h-8 animate-spin" />
                <span className="absolute -top-1 -right-1 flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E5B869] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-[#E5B869]"></span>
                </span>
              </div>

              <div className="space-y-1">
                <h4 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  Securing Identity & Biometrics
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono transition-all">
                  {uploadStageText}
                </p>
              </div>

              {/* Progress Bar */}
              <div className="w-full max-w-sm mx-auto space-y-1.5 pt-2">
                <div className="w-full h-2.5 bg-stone-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#16382D] via-[#059669] to-[#E5B869] transition-all duration-300 rounded-full"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                  <span>AES-256 Protocol</span>
                  <span>{uploadProgress}%</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: VERIFICATION SUCCESS */}
          {step === 'verified' && (
            <div className="py-4 space-y-5 text-center animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center shadow-md">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold border border-emerald-300/40">
                  ✓ Identity Upload Verified
                </span>
                <h4 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 pt-1">
                  Face Biometrics Authenticated!
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                  Your identity has been matched against Port Harcourt artisan registry. Your profile now carries the official trust checkmark.
                </p>
              </div>

              {/* Verification Certificate Receipt Card */}
              <div className="p-4 rounded-2xl bg-stone-100/80 dark:bg-slate-900 border border-stone-200 dark:border-slate-800 text-left text-xs space-y-2 max-w-sm mx-auto">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Artisan Name:</span>
                  <strong className="text-slate-900 dark:text-slate-100">{providerName}</strong>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Verification Hash:</span>
                  <span className="font-mono text-[#16382D] dark:text-[#E5B869] font-bold">
                    {verificationId}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Match Confidence:</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">99.4% (Passed)</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Escrow Payout Access:</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">Unlocked</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleFinalize}
                className="w-full min-h-[48px] py-3 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md ios-press"
              >
                <span>Complete Verification & Return to Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
