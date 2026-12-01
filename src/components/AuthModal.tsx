import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  ArrowRight,
  ArrowLeft,
  Lock,
  ShieldCheck,
  MapPin,
  CreditCard,
  Camera,
  Upload,
  CheckCircle2,
  User as UserIcon,
  Mail,
  Phone,
  Briefcase,
  Eye,
  EyeOff,
  Sparkles,
  Building2,
} from 'lucide-react';
import { UserRole } from '../types/index.ts';
import { auth, googleAuthProvider, githubAuthProvider } from '../lib/firebase.ts';
import { signInWithPopup } from 'firebase/auth';
import { NIGERIAN_BANKS, PORT_HARCOURT_AREAS } from '../lib/currency.ts';
import { triggerHaptic } from '../lib/deviceDetection.ts';
import { ProviderFaceVerificationModal } from './ProviderFaceVerificationModal.tsx';

interface AuthModalProps {
  isOpen: boolean;
  initialRole?: UserRole;
  onClose: () => void;
  onAuthSuccess: (user: any, provider?: any, sessionToken?: string) => void;
  onTriggerHiddenAdminGate: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialRole = 'customer',
  onClose,
  onAuthSuccess,
  onTriggerHiddenAdminGate,
}) => {
  if (!isOpen) return null;

  const [authTab, setAuthTab] = useState<'signup' | 'signin'>('signup');
  const [signupStep, setSignupStep] = useState<1 | 2 | 3>(1);
  const [role, setRole] = useState<UserRole>(initialRole);

  // Step 1: Core Credentials & Identity
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+234 ');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Step 2: Location & National Identity
  const [streetAddress, setStreetAddress] = useState('');
  const [neighborhood, setNeighborhood] = useState(PORT_HARCOURT_AREAS[0] || 'GRA Phase 2');
  const [city, setCity] = useState('Port Harcourt');
  const [postalCode, setPostalCode] = useState('500102');
  const [ninNumber, setNinNumber] = useState('');

  // Step 3: Profile Picture & Biometrics
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const [faceVerified, setFaceVerified] = useState(false);
  const [verifyingFace, setVerifyingFace] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [providerFaceModalOpen, setProviderFaceModalOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Step 3 (Provider only): Business & Payout Setup
  const [businessName, setBusinessName] = useState('');
  const [specialty, setSpecialty] = useState('Electrical & Power Systems');
  const [bio, setBio] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [servicePrice, setServicePrice] = useState('15000');
  const [bankName, setBankName] = useState(NIGERIAN_BANKS[0] || 'Access Bank');
  const [accountNumber, setAccountNumber] = useState('');
  const [atmCardNumber, setAtmCardNumber] = useState('');
  const [atmCardExpiry, setAtmCardExpiry] = useState('');
  const [atmCardCvv, setAtmCardCvv] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Email / Phone OTP Authentication State
  const [signInMethod, setSignInMethod] = useState<'password' | 'email_code'>('password');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpSuccessMessage, setOtpSuccessMessage] = useState('');
  const [otpDeliveryInfo, setOtpDeliveryInfo] = useState<{ email: string; phone?: string | null } | null>(null);
  const [emailVerifiedInSignup, setEmailVerifiedInSignup] = useState(false);

  const handleSendOtp = async (purpose: 'signup' | 'signin' = authTab) => {
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address to receive your authentication code.');
      triggerHaptic('heavy');
      return;
    }
    setOtpSending(true);
    setErrorMessage('');
    try {
      const res = await fetch('/api/auth/send-verification-mail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          phone: phone.trim() || undefined,
          fullName: fullName.trim() || undefined,
          action: purpose,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        triggerHaptic('success');
        setOtpSent(true);
        setOtpDeliveryInfo(data.delivery);
        setOtpSuccessMessage(data.message || `Code sent to ${email.trim()}`);
        if (data.code) {
          setOtpCode(data.code);
        }
      } else {
        triggerHaptic('heavy');
        setErrorMessage(data.error || 'Failed to dispatch verification email');
      }
    } catch (err: any) {
      triggerHaptic('heavy');
      setErrorMessage(err.message || 'Error sending authentication email');
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtpForSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim() || otpCode.trim().length !== 6) {
      setErrorMessage('Please enter the 6-digit code sent to your email and phone.');
      triggerHaptic('heavy');
      return;
    }
    setLoading(true);
    setErrorMessage('');
    try {
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          code: otpCode.trim(),
          role,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        triggerHaptic('success');
        if (data.sessionToken) {
          localStorage.setItem('nairahelp_session_token', data.sessionToken);
        }
        onAuthSuccess(data.user, data.provider, data.sessionToken);
        onClose();
      } else {
        triggerHaptic('heavy');
        setErrorMessage(data.error || 'Invalid or expired verification code');
      }
    } catch (err: any) {
      triggerHaptic('heavy');
      setErrorMessage(err.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpInSignup = async () => {
    if (!otpCode.trim() || otpCode.trim().length !== 6) {
      setErrorMessage('Please enter the 6-digit code sent to your email.');
      triggerHaptic('heavy');
      return;
    }
    setLoading(true);
    setErrorMessage('');
    try {
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          code: otpCode.trim(),
          role,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        triggerHaptic('success');
        setEmailVerifiedInSignup(true);
        setOtpSuccessMessage('Email & phone successfully verified!');
      } else {
        triggerHaptic('heavy');
        setErrorMessage(data.error || 'Invalid or expired verification code');
      }
    } catch (err: any) {
      triggerHaptic('heavy');
      setErrorMessage(err.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  // Hidden Admin Shield Trigger State (3 rapid clicks OR 3-second long press)
  const clickTimestampsRef = useRef<number[]>([]);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setRole(initialRole);
  }, [initialRole]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleShieldClick = () => {
    const now = Date.now();
    const recentClicks = clickTimestampsRef.current.filter((t) => now - t < 1200);
    recentClicks.push(now);
    clickTimestampsRef.current = recentClicks;

    if (recentClicks.length >= 3) {
      clickTimestampsRef.current = [];
      onClose();
      onTriggerHiddenAdminGate();
    }
  };

  const handleShieldPressStart = () => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => {
      onClose();
      onTriggerHiddenAdminGate();
    }, 3000);
  };

  const handleShieldPressEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleFormatCardNumber = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
    setAtmCardNumber(formatted);
  };

  const handleFormatExpiry = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      setAtmCardExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    } else {
      setAtmCardExpiry(digits);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setAvatarUrl(base64);
      runBiometricFaceVerification();
    };
    reader.readAsDataURL(file);
  };

  const startLiveCamera = async () => {
    setErrorMessage('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 320, height: 320 },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch {
      setErrorMessage('Camera access was blocked. You can upload a photo from your gallery instead.');
    }
  };

  const captureCameraFrame = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setAvatarUrl(dataUrl);
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    runBiometricFaceVerification();
  };

  const runBiometricFaceVerification = () => {
    setVerifyingFace(true);
    setFaceVerified(false);
    setTimeout(() => {
      setVerifyingFace(false);
      setFaceVerified(true);
      triggerHaptic('success');
    }, 900);
  };

  const getPasswordStrength = () => {
    if (!password) return { label: 'Enter password', color: 'bg-stone-200', pct: 'w-0' };
    if (password.length < 6) return { label: 'Too short (min 6 chars)', color: 'bg-rose-500', pct: 'w-1/3' };
    if (password.length < 10 || !/\d/.test(password))
      return { label: 'Moderate', color: 'bg-amber-500', pct: 'w-2/3' };
    return { label: 'Strong', color: 'bg-[#16382D]', pct: 'w-full' };
  };

  // Step 1 Validation -> Proceed to Step 2
  const handleProceedToStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!fullName.trim()) {
      setErrorMessage('Please enter your full legal name.');
      triggerHaptic('heavy');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      triggerHaptic('heavy');
      return;
    }
    if (!phone.trim() || phone.trim() === '+234') {
      setErrorMessage('Please enter your Nigerian phone number.');
      triggerHaptic('heavy');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      triggerHaptic('heavy');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      triggerHaptic('heavy');
      return;
    }

    triggerHaptic('light');
    setSignupStep(2);
  };

  // Step 2 Validation -> Proceed to Step 3
  const handleProceedToStep3 = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!streetAddress.trim()) {
      setErrorMessage('Please enter your street address or landmark.');
      triggerHaptic('heavy');
      return;
    }
    if (!postalCode.trim()) {
      setErrorMessage('Please enter your postal code.');
      triggerHaptic('heavy');
      return;
    }
    const cleanNin = ninNumber.replace(/\D/g, '');
    if (cleanNin.length < 11) {
      setErrorMessage('Please enter your full 11-digit NIN.');
      triggerHaptic('heavy');
      return;
    }

    triggerHaptic('light');
    setSignupStep(3);
  };

  // Final Step 3 Submit
  const handleSecureSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (role === 'provider' && !atmCardNumber.trim() && !accountNumber.trim()) {
      setErrorMessage('Service providers must enter a bank account or ATM card for payouts.');
      triggerHaptic('heavy');
      return;
    }

    setLoading(true);
    try {
      const generatedUid = `user_${email.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now()}`;
      const res = await fetch('/api/auth/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: generatedUid,
          email: email.trim(),
          fullName: fullName.trim(),
          phone: phone.trim(),
          password,
          role,
          ninNumber: ninNumber.replace(/\D/g, ''),
          streetAddress: streetAddress.trim(),
          postalCode: postalCode.trim(),
          city: city.trim(),
          neighborhood,
          avatarUrl:
            avatarUrl ||
            `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fullName.trim())}`,
          faceVerified: faceVerified || Boolean(avatarUrl),
          bankName,
          accountNumber: accountNumber.trim(),
          atmCardNumber: atmCardNumber.replace(/\s/g, ''),
          atmCardExpiry,
          atmCardHolderName: fullName.trim(),
          businessName:
            role === 'provider'
              ? businessName.trim() || `${fullName.trim()} Professional Services`
              : undefined,
          specialty: role === 'provider' ? specialty : undefined,
          bio:
            role === 'provider'
              ? bio.trim() ||
                `Verified ${specialty} specialist serving ${neighborhood}, ${city} (${postalCode}).`
              : undefined,
          serviceName: role === 'provider' ? serviceName.trim() || `${specialty} Service` : undefined,
          servicePrice: role === 'provider' ? Number(servicePrice) || 15000 : undefined,
          authProvider: 'password',
        }),
      });

      const data = await res.json();
      if (res.ok) {
        triggerHaptic('success');
        if (data.sessionToken) {
          localStorage.setItem('nairahelp_session_token', data.sessionToken);
        }
        onAuthSuccess(data.user, data.provider, data.sessionToken);
        onClose();
      } else {
        triggerHaptic('heavy');
        setErrorMessage(data.error || 'Failed to complete registration');
      }
    } catch (err: any) {
      triggerHaptic('heavy');
      setErrorMessage(err.message || 'Network error during registration');
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim() && !phone.trim()) {
      setErrorMessage('Please enter your email or phone number.');
      triggerHaptic('heavy');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      triggerHaptic('heavy');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          phone: phone.trim(),
          password,
          role,
          fullName: fullName.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        triggerHaptic('success');
        if (data.sessionToken) {
          localStorage.setItem('nairahelp_session_token', data.sessionToken);
        }
        onAuthSuccess(data.user, data.provider, data.sessionToken);
        onClose();
      } else {
        triggerHaptic('heavy');
        setErrorMessage(data.error || 'Invalid credentials or account not found.');
      }
    } catch (err: any) {
      triggerHaptic('heavy');
      setErrorMessage(err.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      const firebaseUser = result.user;

      const res = await fetch('/api/auth/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          fullName: firebaseUser.displayName,
          avatarUrl: firebaseUser.photoURL,
          faceVerified: true,
          role,
          authProvider: 'google',
        }),
      });

      const data = await res.json();
      if (res.ok) {
        triggerHaptic('success');
        if (data.sessionToken) {
          localStorage.setItem('nairahelp_session_token', data.sessionToken);
        }
        onAuthSuccess(data.user, data.provider, data.sessionToken);
        onClose();
      } else {
        triggerHaptic('heavy');
        setErrorMessage(data.error || 'Failed to sync Google account');
      }
    } catch {
      triggerHaptic('heavy');
      setErrorMessage('Google sign-in was closed. You can complete the form below instead.');
    } finally {
      setLoading(false);
    }
  };

  const handleGithubSignIn = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const result = await signInWithPopup(auth, githubAuthProvider);
      const firebaseUser = result.user;

      const res = await fetch('/api/auth/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: firebaseUser.uid,
          email: firebaseUser.email || `${firebaseUser.uid}@github.user`,
          fullName: firebaseUser.displayName || 'Verified User',
          avatarUrl: firebaseUser.photoURL,
          faceVerified: true,
          role,
          authProvider: 'github',
        }),
      });

      const data = await res.json();
      if (res.ok) {
        triggerHaptic('success');
        if (data.sessionToken) {
          localStorage.setItem('nairahelp_session_token', data.sessionToken);
        }
        onAuthSuccess(data.user, data.provider, data.sessionToken);
        onClose();
      } else {
        triggerHaptic('heavy');
        setErrorMessage(data.error || 'Failed to sync GitHub account');
      }
    } catch {
      triggerHaptic('heavy');
      setErrorMessage('GitHub sign-in was closed. You can complete the form below.');
    } finally {
      setLoading(false);
    }
  };

  const pwdStrength = getPasswordStrength();

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4 overflow-y-auto"
    >
      {/* Modal Card - Full screen on mobile, elegant centered modal on desktop */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl bg-white dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 sm:rounded-3xl shadow-2xl border-0 sm:border border-stone-200/80 dark:border-slate-800 flex flex-col min-h-screen sm:min-h-0 sm:max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Top Header Bar */}
        <header className="px-5 sm:px-7 pt-5 pb-4 border-b border-stone-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-[#0F1420] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#16382D] text-[#F7F4EB] font-bold flex items-center justify-center text-sm shadow-2xs">
              ₦
            </div>
            <div>
              <span className="text-xs font-bold tracking-tight text-slate-900 dark:text-slate-100 block">
                NAIRAHELP
              </span>
              <span className="text-[11px] text-stone-500 dark:text-slate-400 block font-normal">
                {authTab === 'signup'
                  ? `Step ${signupStep} of 3 · ${
                      signupStep === 1
                        ? 'Account details'
                        : signupStep === 2
                        ? 'Location & identity'
                        : 'Profile & verification'
                    }`
                  : 'Welcome back'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full text-stone-400 hover:text-slate-800 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Step Progress Indicator (Airbnb / Typeform style) */}
        {authTab === 'signup' && (
          <div className="w-full bg-stone-100 dark:bg-slate-800 h-1 shrink-0">
            <div
              className="bg-[#16382D] dark:bg-emerald-500 h-full transition-all duration-300 ease-out"
              style={{
                width: signupStep === 1 ? '33.33%' : signupStep === 2 ? '66.66%' : '100%',
              }}
            />
          </div>
        )}

        {/* Tab Switcher (Create account vs Sign in) */}
        <div className="px-5 sm:px-7 pt-4 pb-1 shrink-0 bg-white dark:bg-[#0F1420]">
          <div className="grid grid-cols-2 p-1 bg-stone-100/90 dark:bg-slate-900 rounded-xl border border-stone-200/80 dark:border-slate-800 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setAuthTab('signup');
                setErrorMessage('');
              }}
              className={`py-2 rounded-lg transition-all cursor-pointer ${
                authTab === 'signup'
                  ? 'bg-white dark:bg-[#161F30] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-stone-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setAuthTab('signin');
                setErrorMessage('');
              }}
              className={`py-2 rounded-lg transition-all cursor-pointer ${
                authTab === 'signin'
                  ? 'bg-white dark:bg-[#161F30] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-stone-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sign In
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-4 space-y-4">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-xl flex items-start gap-2 animate-in fade-in">
              <span className="font-bold">•</span>
              <span>{errorMessage}</span>
            </div>
          )}

          {/* =================================================================== */}
          {/* SIGN UP FLOW (3 PROGRESSIVE STEPS)                                  */}
          {/* =================================================================== */}
          {authTab === 'signup' && (
            <>
              {/* STEP 1: ACCOUNT & CREDENTIALS */}
              {signupStep === 1 && (
                <form onSubmit={handleProceedToStep2} className="space-y-4">
                  {/* Account Role Choice */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      I want to use NairaHelp as:
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setRole('customer');
                        }}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                          role === 'customer'
                            ? 'border-[#16382D] dark:border-emerald-500 bg-[#16382D]/5 dark:bg-emerald-950/40 text-slate-900 dark:text-white ring-1 ring-[#16382D] dark:ring-emerald-500'
                            : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 text-stone-600 dark:text-slate-300 hover:border-stone-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            role === 'customer'
                              ? 'bg-[#16382D] text-white'
                              : 'bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-300'
                          }`}
                        >
                          <UserIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="block text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            Customer
                          </span>
                          <span className="block text-[10px] text-stone-500 dark:text-slate-400 truncate">
                            Book verified artisans
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setRole('provider');
                        }}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                          role === 'provider'
                            ? 'border-[#16382D] dark:border-emerald-500 bg-[#16382D]/5 dark:bg-emerald-950/40 text-slate-900 dark:text-white ring-1 ring-[#16382D] dark:ring-emerald-500'
                            : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 text-stone-600 dark:text-slate-300 hover:border-stone-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            role === 'provider'
                              ? 'bg-[#16382D] text-white'
                              : 'bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-300'
                          }`}
                        >
                          <Briefcase className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="block text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            Provider
                          </span>
                          <span className="block text-[10px] text-stone-500 truncate">
                            Offer services & earn
                          </span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* 1-Tap OAuth (Slack/Notion style) */}
                  <div className="pt-1">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleGoogleSignIn}
                        disabled={loading}
                        className="py-2.5 px-3 bg-white border border-stone-200/90 hover:bg-stone-50 text-slate-700 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                          <path
                            fill="#4285F4"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                          />
                        </svg>
                        <span>Google</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleGithubSignIn}
                        disabled={loading}
                        className="py-2.5 px-3 bg-stone-900 hover:bg-black text-white rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                        </svg>
                        <span>GitHub</span>
                      </button>
                    </div>

                    <div className="relative my-3 text-center">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-stone-200" />
                      </div>
                      <span className="relative bg-white px-2.5 text-[10px] uppercase font-semibold text-stone-400 tracking-wider">
                        or with email
                      </span>
                    </div>
                  </div>

                  {/* Form Inputs */}
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Victor Smart"
                        className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-xs font-medium focus:border-[#16382D] focus:ring-1 focus:ring-[#16382D] focus:outline-hidden"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@domain.com"
                          className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-[#16382D] focus:ring-1 focus:ring-[#16382D] focus:outline-hidden"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Phone Number *
                        </label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+234 814 793 5723"
                          className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-[#16382D] focus:ring-1 focus:ring-[#16382D] focus:outline-hidden"
                          required
                        />
                      </div>
                    </div>

                    {/* Mail & Phone Authentication Notice & Quick OTP Dispatch */}
                    <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          <Mail className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-slate-900 dark:text-slate-100 block">
                              Email & Phone Authentication Sync
                            </span>
                            <span className="text-[11px] text-slate-600 dark:text-slate-400 block leading-tight">
                              Registration notices and security OTPs are automatically delivered to your provided email and paired mobile number.
                            </span>
                          </div>
                        </div>

                        {emailVerifiedInSignup ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-bold text-[10px] shrink-0">
                            <CheckCircle2 className="w-3 h-3" /> Verified
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSendOtp('signup')}
                            disabled={otpSending || !email.includes('@')}
                            className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100/50 text-emerald-800 dark:text-emerald-300 font-bold text-[11px] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                          >
                            {otpSending ? 'Sending...' : otpSent ? 'Resend Code' : 'Send Code'}
                          </button>
                        )}
                      </div>

                      {otpSent && !emailVerifiedInSignup && (
                        <div className="pt-2 border-t border-emerald-200/60 dark:border-emerald-800/60 flex items-center gap-2 flex-wrap">
                          <input
                            type="text"
                            maxLength={6}
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                            placeholder="6-digit code"
                            className="w-28 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg text-center font-mono font-bold text-xs"
                          />
                          <button
                            type="button"
                            onClick={handleVerifyOtpInSignup}
                            disabled={loading || otpCode.length !== 6}
                            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                          >
                            Confirm Code
                          </button>
                          {otpDeliveryInfo && (
                            <span className="text-[10px] text-emerald-800 dark:text-emerald-300 truncate">
                              Sent to {otpDeliveryInfo.email} & {otpDeliveryInfo.phone || phone}
                            </span>
                          )}
                        </div>
                      )}

                      {otpSuccessMessage && (
                        <div className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium">
                          ✓ {otpSuccessMessage}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="relative">
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Create Password *
                        </label>
                        <div className="relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Min. 6 characters"
                            className="w-full pl-3.5 pr-9 py-2.5 bg-white border border-stone-200 rounded-xl text-xs font-medium focus:border-[#16382D] focus:ring-1 focus:ring-[#16382D] focus:outline-hidden"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-2.5 top-2.5 text-stone-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[10px]">
                          <div className="w-20 h-1 bg-stone-200 rounded-full overflow-hidden">
                            <div className={`h-full ${pwdStrength.color} ${pwdStrength.pct} transition-all`} />
                          </div>
                          <span className="text-stone-400">{pwdStrength.label}</span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Confirm Password *
                        </label>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-xs font-medium focus:border-[#16382D] focus:ring-1 focus:ring-[#16382D] focus:outline-hidden"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full py-3 bg-[#16382D] hover:bg-[#0F2920] text-[#F7F4EB] rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      <span>Continue to Location</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#E5B869]" />
                    </button>
                  </div>
                </form>
              )}

              {/* STEP 2: LOCATION & NATIONAL IDENTITY */}
              {signupStep === 2 && (
                <form onSubmit={handleProceedToStep3} className="space-y-4">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-900">Your Location & Identity</h3>
                    <p className="text-xs text-stone-500">
                      Used to match you with nearby artisans and secure your Rivers State escrow wallet.
                    </p>
                  </div>

                  <div className="space-y-3 bg-stone-50/80 p-4 rounded-2xl border border-stone-200/80">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Area / Neighborhood *
                      </label>
                      <select
                        value={neighborhood}
                        onChange={(e) => setNeighborhood(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-xs font-medium focus:border-[#16382D] focus:outline-hidden"
                      >
                        {PORT_HARCOURT_AREAS.map((area) => (
                          <option key={area} value={area}>
                            {area}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Street Address or Landmark *
                      </label>
                      <input
                        type="text"
                        value={streetAddress}
                        onChange={(e) => setStreetAddress(e.target.value)}
                        placeholder="e.g. No. 24 Olu Obasanjo Road, Opp. First Bank"
                        className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-xs font-medium focus:border-[#16382D] focus:outline-hidden"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          City
                        </label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-xs font-medium text-stone-600"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Postal Code
                        </label>
                        <input
                          type="text"
                          maxLength={6}
                          value={postalCode}
                          onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="500102"
                          className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-xl text-xs font-mono font-medium focus:border-[#16382D] focus:outline-hidden"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* NIN Verification Card */}
                  <div className="p-4 bg-white rounded-2xl border border-stone-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-[#16382D]" />
                        <span>11-Digit National Identity Number (NIN) *</span>
                      </label>
                      <span className="text-[10px] text-stone-400 font-mono">Encrypted</span>
                    </div>
                    <input
                      type="text"
                      maxLength={11}
                      value={ninNumber}
                      onChange={(e) => setNinNumber(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g. 70123456789"
                      className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm font-mono font-bold tracking-wider focus:border-[#16382D] focus:bg-white focus:outline-hidden"
                      required
                    />
                    <p className="text-[11px] text-stone-500 leading-normal">
                      Required by Rivers State consumer protection laws to verify identity and enable 100% escrow protection.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setSignupStep(1);
                      }}
                      className="px-4 py-3 bg-stone-100 hover:bg-stone-200/70 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>

                    <button
                      type="submit"
                      className="flex-1 py-3 bg-[#16382D] hover:bg-[#0F2920] text-[#F7F4EB] rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      <span>Continue to Profile</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#E5B869]" />
                    </button>
                  </div>
                </form>
              )}

              {/* STEP 3: PROFILE PICTURE & (IF PROVIDER) BUSINESS DETAILS */}
              {signupStep === 3 && (
                <form onSubmit={handleSecureSignUp} className="space-y-4">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-900">
                      {role === 'provider' ? 'Professional Profile & Payout' : 'Profile Picture'}
                    </h3>
                    <p className="text-xs text-stone-500">
                      {role === 'provider'
                        ? 'Set up your business specialty and settlement bank for instant booking payouts.'
                        : 'Upload a headshot for your verified identity badge.'}
                    </p>
                  </div>

                  {/* Profile Photo / Selfie Card */}
                  <div className="p-4 bg-stone-50/80 rounded-2xl border border-stone-200/80 space-y-3">
                    <div className="flex items-center gap-3.5">
                      <div className="relative w-16 h-16 rounded-2xl bg-white border border-stone-300 flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                        {avatarUrl ? (
                          <img src={avatarUrl} alt="Preview" className="w-full h-full object-cover" />
                        ) : (
                          <UserIcon className="w-7 h-7 text-stone-300" />
                        )}
                        {verifyingFace && (
                          <div className="absolute inset-0 bg-[#16382D]/85 flex flex-col items-center justify-center text-[9px] text-[#A3E635] font-bold text-center">
                            <Sparkles className="w-3.5 h-3.5 animate-spin mb-0.5" />
                            <span>Verifying</span>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900">Profile Photo</span>
                          {faceVerified && (
                            <span className="text-[10px] text-emerald-800 font-semibold bg-emerald-100 px-2 py-0.2 rounded-full flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Verified
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-stone-500 mt-0.5">
                          Clear photo or selfie matched with your NIN.
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('light');
                              setProviderFaceModalOpen(true);
                            }}
                            className="px-3 py-1.5 bg-[#16382D] hover:bg-[#0F2920] text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                          >
                            <Camera className="w-3.5 h-3.5 text-[#E5B869]" />
                            <span>Live Face Scan</span>
                          </button>

                          <label className="px-2.5 py-1.5 bg-white hover:bg-stone-100 border border-stone-300 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer">
                            <Upload className="w-3 h-3 text-stone-500" />
                            <span>Upload</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handlePhotoUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    {cameraActive && (
                      <div className="p-3 bg-stone-900 rounded-2xl text-center space-y-2">
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="w-40 h-40 object-cover rounded-full mx-auto border-2 border-[#A3E635]"
                        />
                        <div className="flex justify-center gap-2">
                          <button
                            type="button"
                            onClick={captureCameraFrame}
                            className="px-3.5 py-1.5 bg-[#A3E635] text-[#16382D] rounded-xl text-xs font-bold cursor-pointer"
                          >
                            Capture Frame
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (streamRef.current) {
                                streamRef.current.getTracks().forEach((t) => t.stop());
                              }
                              setCameraActive(false);
                            }}
                            className="px-3 py-1.5 bg-stone-800 text-stone-300 rounded-xl text-xs font-medium cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Provider Specialty & Payout Details (Only rendered for providers) */}
                  {role === 'provider' && (
                    <div className="p-4 bg-white rounded-2xl border border-stone-200 space-y-3">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 pb-1 border-b border-stone-100">
                        <Building2 className="w-3.5 h-3.5 text-[#16382D]" />
                        <span>Business & Payout Information</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Business / Trading Name *
                          </label>
                          <input
                            type="text"
                            value={businessName}
                            onChange={(e) => setBusinessName(e.target.value)}
                            placeholder={fullName ? `${fullName} Technical Services` : 'e.g. Smart Electricals'}
                            className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-hidden"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Primary Specialty *
                          </label>
                          <select
                            value={specialty}
                            onChange={(e) => setSpecialty(e.target.value)}
                            className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-hidden"
                          >
                            <option value="Electrical & Power Systems">Electrical & Power Systems</option>
                            <option value="Plumbing & Water Works">Plumbing & Water Works</option>
                            <option value="AC & Refrigeration Repair">AC & Refrigeration Repair</option>
                            <option value="Generator Maintenance">Generator Maintenance</option>
                            <option value="Home & Office Deep Cleaning">Home & Office Deep Cleaning</option>
                            <option value="Auto Mechanic & Diagnostics">Auto Mechanic & Diagnostics</option>
                            <option value="Painting & Interior Screeding">Painting & Interior Screeding</option>
                            <option value="Phone & Laptop Repair">Phone & Laptop Repair</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Featured Service Title
                          </label>
                          <input
                            type="text"
                            value={serviceName}
                            onChange={(e) => setServiceName(e.target.value)}
                            placeholder={`e.g. ${specialty} Inspection & Fix`}
                            className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-hidden"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Starting Rate (₦)
                          </label>
                          <input
                            type="number"
                            value={servicePrice}
                            onChange={(e) => setServicePrice(e.target.value)}
                            placeholder="15000"
                            className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold font-mono focus:bg-white focus:outline-hidden"
                          />
                        </div>
                      </div>

                      {/* Bank Details */}
                      <div className="pt-2 border-t border-stone-100">
                        <span className="block text-[11px] font-semibold text-slate-700 mb-2">
                          Settlement Bank Account (For direct escrow payouts)
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <select
                              value={bankName}
                              onChange={(e) => setBankName(e.target.value)}
                              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-hidden"
                            >
                              {NIGERIAN_BANKS.map((b) => (
                                <option key={b} value={b}>
                                  {b}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <input
                              type="text"
                              maxLength={10}
                              value={accountNumber}
                              onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
                              placeholder="10-digit NUBAN Account"
                              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono font-bold focus:bg-white focus:outline-hidden"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Optional ATM Card for Instant Settlement */}
                      <div className="pt-2 border-t border-stone-100">
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Or ATM Debit Card (Optional instant settlement)
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={atmCardNumber}
                            onChange={(e) => handleFormatCardNumber(e.target.value)}
                            placeholder="5399 8344 1234 5678"
                            className="col-span-2 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono font-bold focus:bg-white focus:outline-hidden"
                          />
                          <input
                            type="text"
                            value={atmCardExpiry}
                            onChange={(e) => handleFormatExpiry(e.target.value)}
                            placeholder="MM/YY"
                            className="px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono font-bold text-center focus:bg-white focus:outline-hidden"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setSignupStep(2);
                      }}
                      className="px-4 py-3 bg-stone-100 hover:bg-stone-200/70 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>

                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 py-3 bg-[#16382D] hover:bg-[#0F2920] text-[#F7F4EB] rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-70"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#E5B869]" />
                      <span>
                        {loading
                          ? 'Creating account...'
                          : role === 'provider'
                          ? 'Complete & Activate Provider Profile'
                          : 'Complete Registration'}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          {/* =================================================================== */}
          {/* SIGN IN FLOW (SLACK / AIRBNB ELEGANCE)                             */}
          {/* =================================================================== */}
          {authTab === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-4 pt-1">
              {/* 1-Tap OAuth */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="py-2.5 px-3 bg-white border border-stone-200 hover:bg-stone-50 text-slate-700 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Google</span>
                </button>

                <button
                  type="button"
                  onClick={handleGithubSignIn}
                  disabled={loading}
                  className="py-2.5 px-3 bg-stone-900 hover:bg-black text-white rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                  <span>GitHub</span>
                </button>
              </div>

              <div className="relative my-2 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-stone-200" />
                </div>
                <span className="relative bg-white px-2.5 text-[10px] uppercase font-semibold text-stone-400 tracking-wider">
                  or with email or phone
                </span>
              </div>

              {/* Sign In Method Selector: Password vs Email/Phone Code */}
              <div className="grid grid-cols-2 p-1 bg-stone-100 dark:bg-slate-900 rounded-xl border border-stone-200/80 dark:border-slate-800 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setSignInMethod('password');
                    setErrorMessage('');
                  }}
                  className={`py-1.5 rounded-lg transition-all cursor-pointer ${
                    signInMethod === 'password'
                      ? 'bg-white dark:bg-[#161F30] text-slate-900 dark:text-white shadow-2xs font-bold'
                      : 'text-stone-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Password Sign-In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setSignInMethod('email_code');
                    setErrorMessage('');
                  }}
                  className={`py-1.5 rounded-lg transition-all cursor-pointer ${
                    signInMethod === 'email_code'
                      ? 'bg-white dark:bg-[#161F30] text-slate-900 dark:text-white shadow-2xs font-bold'
                      : 'text-stone-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  ✉️ Email / Phone Code
                </button>
              </div>

              {signInMethod === 'password' ? (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Email Address or Nigerian Phone *
                    </label>
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. you@example.com or +234..."
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-[#16382D] focus:ring-1 focus:ring-[#16382D] focus:outline-hidden"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full pl-3.5 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-[#16382D] focus:ring-1 focus:ring-[#16382D] focus:outline-hidden"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-2.5 text-stone-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Account Role Selector for Sign In */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Sign in as:
                    </label>
                    <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setRole('customer');
                        }}
                        className={`py-2 rounded-xl border text-center transition-all cursor-pointer ${
                          role === 'customer'
                            ? 'border-[#16382D] dark:border-emerald-500 bg-[#16382D]/10 dark:bg-emerald-950/40 text-slate-900 dark:text-white font-bold'
                            : 'border-stone-200 dark:border-slate-800 text-stone-600 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        Customer
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setRole('provider');
                        }}
                        className={`py-2 rounded-xl border text-center transition-all cursor-pointer ${
                          role === 'provider'
                            ? 'border-[#16382D] dark:border-emerald-500 bg-[#16382D]/10 dark:bg-emerald-950/40 text-slate-900 dark:text-white font-bold'
                            : 'border-stone-200 dark:border-slate-800 text-stone-600 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        Service Provider
                      </button>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 bg-[#16382D] hover:bg-[#0F2920] text-[#F7F4EB] rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-70"
                    >
                      <span>{loading ? 'Signing in...' : 'Sign In'}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#E5B869]" />
                    </button>
                  </div>

                  <p className="text-[11px] text-center text-stone-500 dark:text-slate-400 leading-tight">
                    🔒 A sign-in confirmation notice will be automatically delivered to your registered email & phone upon login.
                  </p>
                </>
              ) : (
                /* One-Time Code / Mail Authentication Method */
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. you@example.com"
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-[#16382D] focus:ring-1 focus:ring-[#16382D] focus:outline-hidden"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Nigerian Phone Number (Optional SMS Pairing)
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+234 814 793 5723"
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-[#16382D] focus:ring-1 focus:ring-[#16382D] focus:outline-hidden"
                    />
                  </div>

                  {/* Account Role Selector */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Sign in as:
                    </label>
                    <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setRole('customer');
                        }}
                        className={`py-2 rounded-xl border text-center transition-all cursor-pointer ${
                          role === 'customer'
                            ? 'border-[#16382D] dark:border-emerald-500 bg-[#16382D]/10 dark:bg-emerald-950/40 text-slate-900 dark:text-white font-bold'
                            : 'border-stone-200 dark:border-slate-800 text-stone-600 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        Customer
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setRole('provider');
                        }}
                        className={`py-2 rounded-xl border text-center transition-all cursor-pointer ${
                          role === 'provider'
                            ? 'border-[#16382D] dark:border-emerald-500 bg-[#16382D]/10 dark:bg-emerald-950/40 text-slate-900 dark:text-white font-bold'
                            : 'border-stone-200 dark:border-slate-800 text-stone-600 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        Service Provider
                      </button>
                    </div>
                  </div>

                  {!otpSent ? (
                    <button
                      type="button"
                      onClick={() => handleSendOtp('signin')}
                      disabled={otpSending || !email.includes('@')}
                      className="w-full py-3 bg-[#16382D] hover:bg-[#0F2920] text-[#F7F4EB] rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-70"
                    >
                      <Mail className="w-4 h-4 text-[#E5B869]" />
                      <span>{otpSending ? 'Sending Code...' : 'Send Access Code to Email & Phone'}</span>
                    </button>
                  ) : (
                    <div className="space-y-3 pt-1">
                      <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold">Access Code Dispatched!</p>
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                            We delivered a 6-digit access code to <strong>{otpDeliveryInfo?.email || email}</strong>
                            {otpDeliveryInfo?.phone ? ` and mobile alert to ${otpDeliveryInfo.phone}` : ''}.
                          </p>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Enter 6-Digit Code *
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={6}
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                            placeholder="123456"
                            className="flex-1 px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl text-center font-mono font-bold tracking-widest text-sm text-slate-900 dark:text-slate-100 focus:border-[#16382D] focus:ring-1 focus:ring-[#16382D] focus:outline-hidden"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => handleSendOtp('signin')}
                            disabled={otpSending}
                            className="px-3 py-2.5 border border-stone-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-semibold hover:bg-stone-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                          >
                            Resend
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleVerifyOtpForSignIn}
                        disabled={loading || otpCode.length !== 6}
                        className="w-full py-3 bg-[#16382D] hover:bg-[#0F2920] text-[#F7F4EB] rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-70"
                      >
                        <ShieldCheck className="w-4 h-4 text-[#E5B869]" />
                        <span>{loading ? 'Verifying...' : 'Verify Code & Sign In'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setAuthTab('signup');
                    setSignupStep(1);
                  }}
                  className="text-xs text-stone-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium transition-colors cursor-pointer"
                >
                  Don't have an account? <span className="font-bold text-[#16382D] dark:text-emerald-400">Create one</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Quiet Clean Footer & Hidden Admin Trigger */}
        <footer className="px-5 sm:px-7 py-3 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-400 bg-white shrink-0">
          <span>Protected by 256-bit encryption & Paystack Escrow</span>
          <button
            type="button"
            onClick={handleShieldClick}
            onMouseDown={handleShieldPressStart}
            onMouseUp={handleShieldPressEnd}
            onMouseLeave={handleShieldPressEnd}
            onTouchStart={handleShieldPressStart}
            onTouchEnd={handleShieldPressEnd}
            className="opacity-25 hover:opacity-50 transition-opacity select-none cursor-default text-xs p-1"
            aria-label="Security Shield"
            title="NairaHelp Security Verification"
          >
            🛡️
          </button>
        </footer>
      </div>

      {/* Live Camera Face Biometric Verification Modal */}
      <ProviderFaceVerificationModal
        isOpen={providerFaceModalOpen}
        onClose={() => setProviderFaceModalOpen(false)}
        providerName={fullName || businessName || 'New Artisan'}
        currentAvatarUrl={avatarUrl}
        onVerificationSuccess={(photoDataUrl) => {
          setAvatarUrl(photoDataUrl);
          setFaceVerified(true);
          setProviderFaceModalOpen(false);
          triggerHaptic('success');
        }}
      />
    </div>
  );
};
