import React, { useState, useEffect } from 'react';
import {
  X,
  Share2,
  Copy,
  Check,
  QrCode,
  MessageCircle,
  Mail,
  Send,
  Smartphone,
  ShieldCheck,
  Sparkles,
  Info,
  ExternalLink,
  Globe,
  AlertCircle,
} from 'lucide-react';

interface ShareAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  senderName?: string;
}

// The official public shared URL for this applet (bypasses Google IAM 403 auth bridge)
export const OFFICIAL_PUBLIC_APP_URL =
  'https://ais-pre-daxjtmys2ipyj3lra5zkct-55232140067.europe-west3.run.app';

export function resolvePublicShareUrl(senderName = 'Victor Smart'): string {
  if (typeof window === 'undefined') {
    return `${OFFICIAL_PUBLIC_APP_URL}/?ref=share&invitedBy=${encodeURIComponent(senderName)}`;
  }

  let origin = window.location.origin;

  // CRITICAL FIX: The internal development URL (ais-dev-...) requires the developer's
  // Google account and redirects external users to aistudio.google.com/applet-auth-bridge
  // causing a "403 That's an error. We're sorry, but you do not have access to this page."
  // Converting 'ais-dev-' to 'ais-pre-' resolves to the official unauthenticated public container.
  if (origin.includes('ais-dev-')) {
    origin = origin.replace('ais-dev-', 'ais-pre-');
  } else if (origin.includes('localhost') || origin.includes('127.0.0.1') || origin.includes('aistudio.google.com')) {
    origin = OFFICIAL_PUBLIC_APP_URL;
  }

  return `${origin}/?ref=share&invitedBy=${encodeURIComponent(senderName)}`;
}

export const ShareAppModal: React.FC<ShareAppModalProps> = ({
  isOpen,
  onClose,
  senderName = 'Victor Smart',
}) => {
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [nativeShareAvailable, setNativeShareAvailable] = useState(false);
  const [qrLoaded, setQrLoaded] = useState(false);

  useEffect(() => {
    const publicUrl = resolvePublicShareUrl(senderName);
    setShareUrl(publicUrl);
    setNativeShareAvailable(typeof navigator !== 'undefined' && Boolean(navigator.share));
  }, [senderName, isOpen]);

  if (!isOpen) return null;

  const shareMessage = `Join me on NairaHelp — Nigeria's trusted escrow marketplace for verified artisans and skilled pros in Port Harcourt! Every job is 100% safeguarded by NIN/Face ID & Paystack Escrow: ${shareUrl}`;

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      // Reliable document.execCommand fallback
      const textArea = document.createElement('textarea');
      textArea.value = shareUrl;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'NairaHelp — Verified Local Artisans & Escrow Protection',
          text: `Check out NairaHelp with me! Verified artisans, NIN protection & Paystack Escrow in Port Harcourt:`,
          url: shareUrl,
        });
      } catch (err) {
        // User cancelled or share dismissed
      }
    }
  };

  const handleWhatsAppShare = () => {
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleSmsShare = () => {
    const smsUrl = `sms:?body=${encodeURIComponent(shareMessage)}`;
    window.location.href = smsUrl;
  };

  const handleEmailShare = () => {
    const subject = encodeURIComponent('Invitation to NairaHelp — Nigeria’s Verified Services Marketplace');
    const body = encodeURIComponent(
      `Hello,\n\nI'm using NairaHelp to book verified technicians, electricians, plumbers, and artisans in Port Harcourt with 100% Paystack Escrow safety.\n\nOpen this link to try it out (no sign-in required to browse):\n${shareUrl}\n\nBest regards,\n${senderName}`
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=2&color=16-56-45&data=${encodeURIComponent(
    shareUrl
  )}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-[#16382D] text-white p-5 sm:p-6 flex items-start justify-between">
          <div className="space-y-1 pr-6">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 text-[11px] font-bold border border-emerald-500/30">
              <Globe className="w-3 h-3" />
              <span>Public Access Link (100% Free For Friends)</span>
            </div>
            <h3 className="text-xl font-bold tracking-tight text-white">
              Public Link for Friends & Family
            </h3>
            <p className="text-xs text-emerald-100/90 leading-relaxed">
              Anyone with this link can freely open and test NairaHelp without Google permission or 403 errors.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1.5 rounded-full text-emerald-200 hover:text-white hover:bg-emerald-800/60 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Solved 403 Notice */}
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-emerald-900">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>403 Access Error Solved</span>
            </div>
            <p className="text-[11px] text-emerald-800 leading-relaxed">
              Google blocks external users when they click internal development links (<code className="bg-emerald-100 px-1 py-0.5 rounded text-emerald-900 font-mono">ais-dev-...</code>). This modal now generates the <strong>Public Preview Link</strong> (<code className="bg-emerald-100 px-1 py-0.5 rounded text-emerald-900 font-mono">ais-pre-...</code>) which opens smoothly on your friend's phone without requiring permission.
            </p>
          </div>

          {/* Public Working Link Display with 1-Tap Copy */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
              <span>Public Share Link</span>
              <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                <Check className="w-3 h-3 text-emerald-600" />
                Public & Unrestricted
              </span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-mono select-all focus:outline-none focus:ring-2 focus:ring-[#16382D]"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className={`min-h-[42px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  copied
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-[#16382D] hover:bg-[#1f4a3d] text-white shadow-xs'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
            {copied && (
              <p className="text-[11px] font-semibold text-emerald-700 animate-in fade-in duration-200">
                ✓ Public link copied to your clipboard. Paste into WhatsApp or SMS for your friend!
              </p>
            )}
          </div>

          {/* Quick Share Buttons */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-700">Send Direct via Messaging App</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="min-h-[44px] p-2.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 text-emerald-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors ios-press"
              >
                <MessageCircle className="w-4 h-4 text-emerald-700" />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handleSmsShare}
                className="min-h-[44px] p-2.5 rounded-2xl bg-stone-50 hover:bg-stone-100 border border-stone-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors ios-press"
              >
                <Smartphone className="w-4 h-4 text-slate-700" />
                <span>SMS / Text</span>
              </button>

              <button
                type="button"
                onClick={handleEmailShare}
                className="min-h-[44px] p-2.5 rounded-2xl bg-stone-50 hover:bg-stone-100 border border-stone-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors ios-press"
              >
                <Mail className="w-4 h-4 text-slate-700" />
                <span>Email</span>
              </button>
            </div>

            {nativeShareAvailable && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full min-h-[42px] mt-2 rounded-2xl bg-[#16382D]/10 hover:bg-[#16382D]/15 border border-[#16382D]/20 text-[#16382D] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors ios-press"
              >
                <Share2 className="w-4 h-4" />
                <span>Open Phone Share Sheet</span>
              </button>
            )}
          </div>

          {/* Real Scannable QR Code */}
          <div className="p-4 rounded-2xl bg-[#FAF9F5] border border-stone-200 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-28 h-28 bg-white p-2 rounded-xl border border-stone-200/90 shadow-xs flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src={qrApiUrl}
                alt="Scan to open NairaHelp on mobile"
                onLoad={() => setQrLoaded(true)}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="space-y-1 text-center sm:text-left min-w-0">
              <p className="text-xs font-bold text-slate-800 flex items-center justify-center sm:justify-start gap-1.5">
                <QrCode className="w-3.5 h-3.5 text-emerald-700" />
                <span>Scan with Phone Camera</span>
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                Your friend can point their iPhone or Android camera directly at this QR code to immediately launch NairaHelp without typing.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between">
          <span className="text-[11px] text-stone-500 font-medium">
            NairaHelp · Public Escrow Marketplace
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
