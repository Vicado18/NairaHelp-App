import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Lock,
  KeyRound,
  Mail,
  Smartphone,
  HelpCircle,
  ArrowRight,
  AlertOctagon,
  Eye,
  EyeOff,
  Terminal,
  RefreshCw,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { triggerHaptic } from '../lib/deviceDetection.ts';

interface AdminLoginGateProps {
  mode: 'gate' | 'access_denied';
  onAuthorized: (token: string, adminInfo: { email: string; phone: string; lastLoginIp: string }) => void;
  onExitToPublicApp: () => void;
  onEnterGateFromDenied?: () => void;
}

export const AdminLoginGate: React.FC<AdminLoginGateProps> = ({
  mode,
  onAuthorized,
  onExitToPublicApp,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [email, setEmail] = useState('vicadosmart22@gmail.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pin, setPin] = useState('');
  const [otp, setOtp] = useState('');
  const [dispatchedOtpPreview, setDispatchedOtpPreview] = useState<string | null>(null);
  const [secretKey, setSecretKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<string | null>(null);
  const [showTestReference, setShowTestReference] = useState(true);

  useEffect(() => {
    fetch('/api/root-admin/auth/status')
      .then((r) => r.json())
      .then((data) => {
        if (data.failedAttempts) setFailedAttempts(data.failedAttempts);
        if (data.isLocked && data.lockedUntil) setLockedUntil(data.lockedUntil);
      })
      .catch(() => {});
  }, []);

  if (mode === 'access_denied') {
    return (
      <div className="min-h-screen bg-[#050507] text-neutral-100 flex flex-col items-center justify-center p-6 font-sans select-none">
        <div className="w-full max-w-md border border-red-900/60 bg-[#0B0C10] p-8 rounded-xl text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-red-950/80 border border-red-700/60 flex items-center justify-center mx-auto text-red-500">
            <AlertOctagon className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-mono tracking-widest text-red-500 uppercase">
              HTTP 403 · RESTRICTED PERIMETER
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Access Denied - Authorized Personnel Only
            </h1>
            <p className="text-xs text-neutral-400 leading-relaxed">
              This administrative node is isolated from public traffic. Unauthorized access attempts are logged with your IP address and reported to Root Security.
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={onExitToPublicApp}
              className="w-full py-2.5 px-4 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              Return to Public Marketplace
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isLocked = !!(lockedUntil && new Date(lockedUntil) > new Date());

  const handleEmergencyUnlock = async () => {
    setLoading(true);
    setError('');
    try {
      await fetch('/api/root-admin/auth/emergency-reset-lock', { method: 'POST' });
      setLockedUntil(null);
      setFailedAttempts(0);
      setStep(1);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 1 Handler
  const handleStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/root-admin/auth/step1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        triggerHaptic('heavy');
        setError(data.error || 'Step 1 verification failed');
        if (data.failedAttempts !== undefined) setFailedAttempts(data.failedAttempts);
        if (data.lockedUntil) setLockedUntil(data.lockedUntil);
        return;
      }
      triggerHaptic('medium');
      setStep(2);
    } catch (err: any) {
      triggerHaptic('heavy');
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 2 Handler
  const handleStep2 = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/root-admin/auth/step2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        triggerHaptic('heavy');
        setError(data.error || 'Step 2 PIN verification failed');
        if (data.failedAttempts !== undefined) setFailedAttempts(data.failedAttempts);
        if (data.lockedUntil) setLockedUntil(data.lockedUntil);
        return;
      }
      if (data.otpDispatchPreview) {
        setDispatchedOtpPreview(data.otpDispatchPreview);
      }
      triggerHaptic('medium');
      setStep(3);
    } catch (err: any) {
      triggerHaptic('heavy');
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 3 Handler
  const handleStep3 = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/root-admin/auth/step3', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        triggerHaptic('heavy');
        setError(data.error || 'Step 3 OTP verification failed');
        if (data.failedAttempts !== undefined) setFailedAttempts(data.failedAttempts);
        if (data.lockedUntil) setLockedUntil(data.lockedUntil);
        return;
      }
      triggerHaptic('medium');
      setStep(4);
    } catch (err: any) {
      triggerHaptic('heavy');
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 4 Handler
  const handleStep4 = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/root-admin/auth/step4', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secretKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        triggerHaptic('heavy');
        setError(data.error || 'Step 4 Secret Key verification failed');
        if (data.failedAttempts !== undefined) setFailedAttempts(data.failedAttempts);
        if (data.lockedUntil) setLockedUntil(data.lockedUntil);
        return;
      }

      // Save in localStorage + httpOnly cookie (already set by server) + last activity timestamp
      localStorage.setItem('nairahelp_root_admin_jwt', data.token);
      localStorage.setItem('nairahelp_root_admin_last_active', String(Date.now()));
      localStorage.setItem('nairahelp_root_admin_info', JSON.stringify(data.admin));

      triggerHaptic('success');
      onAuthorized(data.token, data.admin);
    } catch (err: any) {
      triggerHaptic('heavy');
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050507] text-neutral-100 flex flex-col justify-between p-4 sm:p-8 font-sans">
      {/* Top Bar */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between border-b border-red-950/60 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-red-600/20 border border-red-600/50 flex items-center justify-center text-red-500">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <span className="font-mono text-xs tracking-wider text-red-500 font-semibold">
            ROOT AUTHORIZATION GATE · /admin-access-secure-vicado-2025
          </span>
        </div>
        <button
          onClick={onExitToPublicApp}
          className="text-xs text-neutral-400 hover:text-white flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-800 hover:border-neutral-700 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit to Public App</span>
        </button>
      </div>

      {/* Main Center Gate Card */}
      <div className="my-8 max-w-md w-full mx-auto">
        <div className="bg-[#0B0D13] border border-red-900/50 rounded-xl overflow-hidden shadow-2xl">
          {/* Red Shield Header */}
          <div className="p-6 bg-gradient-to-b from-red-950/50 to-[#0B0D13] border-b border-red-900/40 text-center">
            <div className="w-16 h-16 rounded-2xl bg-red-600/15 border-2 border-red-600 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-red-950/50">
              <ShieldAlert className="w-9 h-9 text-red-500" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              Restricted Root Admin Gate
            </h1>
            <p className="text-xs text-red-400/90 mt-1 font-mono">
              Authorized Personnel Only · 4-Layer Verification
            </p>

            {/* 4-Step Progress Bar */}
            <div className="grid grid-cols-4 gap-2 mt-5">
              {[1, 2, 3, 4].map((s) => (
                <div key={s} className="space-y-1">
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      step > s
                        ? 'bg-emerald-500'
                        : step === s
                        ? 'bg-red-500'
                        : 'bg-neutral-800'
                    }`}
                  />
                  <span
                    className={`block text-[10px] font-mono ${
                      step === s ? 'text-red-400 font-bold' : 'text-neutral-500'
                    }`}
                  >
                    STEP 0{s}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Gate Body */}
          <div className="p-6 space-y-5">
            {isLocked ? (
              <div className="p-4 bg-red-950/60 border border-red-700 rounded-lg text-center space-y-3">
                <AlertOctagon className="w-10 h-10 text-red-500 mx-auto" />
                <h3 className="text-sm font-bold text-red-200">
                  ACCOUNT LOCKED FOR 30 MINUTES
                </h3>
                <p className="text-xs text-red-300/90 leading-relaxed">
                  3 consecutive failed authorization attempts were detected. Account is locked until{' '}
                  <span className="font-mono font-bold">
                    {new Date(lockedUntil!).toLocaleTimeString()}
                  </span>{' '}
                  and a critical security alert has been dispatched to{' '}
                  <span className="font-mono underline">vicadosmart22@gmail.com</span>.
                </p>
                <button
                  type="button"
                  onClick={handleEmergencyUnlock}
                  disabled={loading}
                  className="mt-2 w-full py-2 px-3 bg-neutral-900 hover:bg-neutral-800 border border-red-500/40 text-red-300 rounded-lg text-xs font-mono cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset 30m Lockout (Sandbox Testing Override)</span>
                </button>
              </div>
            ) : (
              <>
                {error && (
                  <div className="p-3 bg-red-950/70 border border-red-700/80 rounded-lg text-xs text-red-200 flex items-start gap-2">
                    <AlertOctagon className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">{error}</p>
                      <p className="text-[11px] text-red-400 font-mono mt-0.5">
                        Failed Strike Counter: {failedAttempts}/3 (3 strikes = 30m lockout)
                      </p>
                    </div>
                  </div>
                )}

                {/* STEP 1: Email + Bcrypt Password */}
                {step === 1 && (
                  <form onSubmit={handleStep1} className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-neutral-400 border-b border-neutral-800 pb-2">
                      <span className="font-semibold text-white">
                        Step 1: Encrypted Credentials
                      </span>
                      <span className="font-mono text-[11px] text-red-400">Bcrypt Hash Check</span>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                        Super Admin Email
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-[#12151E] border border-neutral-800 rounded-lg text-xs text-white font-mono focus:border-red-500 focus:outline-none"
                          placeholder="vicadosmart22@gmail.com"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                        Admin Password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-neutral-500 absolute left-3 top-2.5" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-9 pr-9 py-2 bg-[#12151E] border border-neutral-800 rounded-lg text-xs text-white font-mono focus:border-red-500 focus:outline-none"
                          placeholder="Enter encrypted admin password"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-2.5 text-neutral-500 hover:text-neutral-300 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold tracking-wide transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{loading ? 'Verifying Bcrypt Hash...' : 'Verify Step 1 & Continue'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}

                {/* STEP 2: 6-Digit Secret Admin PIN */}
                {step === 2 && (
                  <form onSubmit={handleStep2} className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-neutral-400 border-b border-neutral-800 pb-2">
                      <span className="font-semibold text-white">
                        Step 2: Secret Admin PIN
                      </span>
                      <span className="font-mono text-[11px] text-red-400">6-Digit Vault PIN</span>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                        Enter 6-Digit Secret Admin PIN
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-neutral-500 absolute left-3 top-3" />
                        <input
                          type="password"
                          maxLength={6}
                          value={pin}
                          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                          className="w-full pl-9 pr-3 py-2.5 bg-[#12151E] border border-neutral-800 rounded-lg text-center tracking-[0.5em] text-base font-mono font-bold text-white focus:border-red-500 focus:outline-none"
                          placeholder="••••••"
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || pin.length !== 6}
                      className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{loading ? 'Dispatching Dual OTP...' : 'Verify PIN & Dispatch OTP'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}

                {/* STEP 3: Dual OTP Verification (Email + Phone) */}
                {step === 3 && (
                  <form onSubmit={handleStep3} className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-neutral-400 border-b border-neutral-800 pb-2">
                      <span className="font-semibold text-white">
                        Step 3: Dual-Channel OTP
                      </span>
                      <span className="font-mono text-[11px] text-emerald-400">Dispatched</span>
                    </div>

                    <div className="p-3 bg-neutral-900 border border-neutral-800 rounded-lg text-xs space-y-1.5">
                      <div className="flex items-center gap-2 text-neutral-300">
                        <Mail className="w-3.5 h-3.5 text-red-400 shrink-0" />
                        <span className="font-mono text-[11px]">Email: vicadosmart22@gmail.com</span>
                      </div>
                      <div className="flex items-center gap-2 text-neutral-300">
                        <Smartphone className="w-3.5 h-3.5 text-red-400 shrink-0" />
                        <span className="font-mono text-[11px]">SMS: 08147935723</span>
                      </div>
                      {dispatchedOtpPreview && (
                        <div className="mt-2 pt-2 border-t border-neutral-800 flex items-center justify-between text-[11px] text-amber-300 font-mono">
                          <span>Live Outbox OTP Code:</span>
                          <button
                            type="button"
                            onClick={() => setOtp(dispatchedOtpPreview)}
                            className="px-2 py-0.5 bg-amber-500/20 border border-amber-500/40 rounded font-bold hover:bg-amber-500/30 cursor-pointer"
                          >
                            {dispatchedOtpPreview} (Click to Fill)
                          </button>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                        Enter 6-Digit Verification OTP
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                        className="w-full px-3 py-2.5 bg-[#12151E] border border-neutral-800 rounded-lg text-center tracking-[0.5em] text-base font-mono font-bold text-white focus:border-red-500 focus:outline-none"
                        placeholder="000000"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading || otp.length < 6}
                      className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{loading ? 'Verifying OTP...' : 'Verify OTP & Proceed to Step 4'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}

                {/* STEP 4: Security Question */}
                {step === 4 && (
                  <form onSubmit={handleStep4} className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-neutral-400 border-b border-neutral-800 pb-2">
                      <span className="font-semibold text-white">
                        Step 4: Final Security Challenge
                      </span>
                      <span className="font-mono text-[11px] text-red-400">Root Key</span>
                    </div>

                    <div className="p-3 bg-red-950/30 border border-red-900/50 rounded-lg">
                      <p className="text-xs text-neutral-300 flex items-center gap-1.5 font-semibold">
                        <HelpCircle className="w-4 h-4 text-red-400 shrink-0" />
                        <span>Security Question: "What is your Admin Secret Key?"</span>
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                        Admin Secret Key
                      </label>
                      <input
                        type="password"
                        value={secretKey}
                        onChange={(e) => setSecretKey(e.target.value)}
                        className="w-full px-3 py-2.5 bg-[#12151E] border border-neutral-800 rounded-lg text-xs font-mono text-white focus:border-red-500 focus:outline-none"
                        placeholder="Enter Admin Secret Key"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{loading ? 'Authorizing Root Session...' : 'Unlock Full Root Control'}</span>
                    </button>
                  </form>
                )}
              </>
            )}

            {/* Super Admin Sandbox Reference Card (for easy testing of all 4 steps) */}
            <div className="pt-4 border-t border-neutral-800/80">
              <button
                type="button"
                onClick={() => setShowTestReference(!showTestReference)}
                className="w-full flex items-center justify-between text-[11px] font-mono text-neutral-400 hover:text-neutral-200 cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-red-500" />
                  <span>Super Admin Sandbox Credentials</span>
                </span>
                <span>{showTestReference ? 'Hide' : 'Show'}</span>
              </button>

              {showTestReference && (
                <div className="mt-2.5 p-3 bg-[#07080C] border border-neutral-800 rounded-lg text-[11px] font-mono text-neutral-300 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Step 1 Email:</span>
                    <span className="text-white">vicadosmart22@gmail.com</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Step 1 Password:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEmail('vicadosmart22@gmail.com');
                        setPassword('VicadoAdmin@2025');
                      }}
                      className="text-red-400 hover:underline cursor-pointer"
                    >
                      VicadoAdmin@2025 (Auto-fill)
                    </button>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Step 2 6-Digit PIN:</span>
                    <button
                      type="button"
                      onClick={() => setPin('202588')}
                      className="text-red-400 hover:underline cursor-pointer"
                    >
                      202588 (Auto-fill)
                    </button>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Step 3 Dual OTP:</span>
                    <span className="text-neutral-400">Sent to Email & 08147935723</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Step 4 Secret Key:</span>
                    <button
                      type="button"
                      onClick={() => setSecretKey('VICADO-ROOT-2025')}
                      className="text-red-400 hover:underline cursor-pointer"
                    >
                      VICADO-ROOT-2025 (Auto-fill)
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-5xl w-full mx-auto text-center text-[11px] font-mono text-neutral-600 border-t border-neutral-900 pt-4">
        NAIRAHELP ISOLATED ROOT SECURITY · SESSION AUTO-EXPIRES AFTER 30M INACTIVITY · IP AUDIT ACTIVE
      </div>
    </div>
  );
};
