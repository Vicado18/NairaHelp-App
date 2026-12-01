import React, { useState, useEffect } from 'react';
import { User, ProviderProfile, Category } from '../types/index.ts';
import { MessagesScreen } from './MessagesScreen.tsx';
import {
  IosLargeHeader,
  IosSegmentedControl,
  IosGroupedSection,
  IosEmptyState,
  IosDisclosureGroup,
} from './ui/IosPrimitives.tsx';
import {
  Sparkles,
  CheckCircle2,
  MessageSquare,
  Copy,
  Check,
  Wallet,
  Plus,
  Trash2,
  Save,
  Camera,
  ArrowRight,
  ShieldCheck,
  Lock,
  Scan,
} from 'lucide-react';
import { formatNaira, NIGERIAN_BANKS, PORT_HARCOURT_AREAS } from '../lib/currency.ts';
import { ProviderEarningsD3Chart } from './ProviderEarningsD3Chart.tsx';
import { ProviderFaceVerificationModal } from './ProviderFaceVerificationModal.tsx';

interface ProviderViewProps {
  currentUser: User | null;
  provider: ProviderProfile | null;
  categories?: Category[];
  isOnline?: boolean;
  unreadMessagesCount?: number;
  onUnreadTotalChange?: (total: number) => void;
  onUserProfileUpdated?: (user: User, provider?: ProviderProfile | null) => void;
  onOpenChat: (bookingId: number, recipientName: string) => void;
  activeSubTab: 'dashboard' | 'jobs' | 'messages' | 'earnings' | 'profile';
  setActiveSubTab: (tab: 'dashboard' | 'jobs' | 'messages' | 'earnings' | 'profile') => void;
}

export const ProviderView: React.FC<ProviderViewProps> = ({
  currentUser,
  provider,
  categories = [],
  isOnline = true,
  unreadMessagesCount = 0,
  onUnreadTotalChange,
  onUserProfileUpdated,
  onOpenChat,
  activeSubTab,
  setActiveSubTab,
}) => {
  const [jobs, setJobs] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Editable Provider Profile & Wallet Sync State
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [ninNumber, setNinNumber] = useState(currentUser?.ninNumber || '');
  const [streetAddress, setStreetAddress] = useState(currentUser?.streetAddress || '');
  const [postalCode, setPostalCode] = useState(currentUser?.postalCode || '500102');
  const [city, setCity] = useState(currentUser?.city || 'Port Harcourt');
  const [neighborhood, setNeighborhood] = useState(
    currentUser?.neighborhood || PORT_HARCOURT_AREAS[0] || 'GRA Phase 2'
  );
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatarUrl || '');
  const [faceVerified, setFaceVerified] = useState(Boolean(currentUser?.faceVerified ?? true));
  const [faceModalOpen, setFaceModalOpen] = useState(false);

  const [businessName, setBusinessName] = useState(provider?.businessName || '');
  const [specialty, setSpecialty] = useState(provider?.specialty || 'Electrical & Power Systems');
  const [bio, setBio] = useState(provider?.bio || '');

  // Bank & ATM Card Settlement States (Wallet Name always synced with real fullName)
  const [bankName, setBankName] = useState(
    provider?.bankName || currentUser?.bankName || 'Access Bank'
  );
  const [accountNumber, setAccountNumber] = useState(
    provider?.accountNumber || currentUser?.accountNumber || '0123456789'
  );
  const [accountName, setAccountName] = useState(
    provider?.accountName || currentUser?.fullName || provider?.businessName || ''
  );
  const [atmCardNumber, setAtmCardNumber] = useState(
    provider?.atmCardLast4
      ? `**** **** **** ${provider.atmCardLast4}`
      : currentUser?.atmCardLast4
      ? `**** **** **** ${currentUser.atmCardLast4}`
      : ''
  );
  const [atmCardExpiry, setAtmCardExpiry] = useState(
    provider?.atmCardExpiry || currentUser?.atmCardExpiry || '08/28'
  );

  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [bankUpdating, setBankUpdating] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawSuccess, setWithdrawSuccess] = useState(false);

  // Provider Services Management State (So customers can book them immediately)
  const [newServiceName, setNewServiceName] = useState('');
  const [newServicePriceFrom, setNewServicePriceFrom] = useState('15000');
  const [newServiceCategoryId, setNewServiceCategoryId] = useState<number>(1);
  const [addingService, setAddingService] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedToast, setProfileSavedToast] = useState(false);

  // AI Business Assistant states
  const [promoService, setPromoService] = useState('Electrical Inspection & Socket Fix');
  const [discountPercent, setDiscountPercent] = useState('15%');
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiMarketing, setAiMarketing] = useState<any>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.fullName || '');
      setEmail(currentUser.email || '');
      setPhone(currentUser.phone || '');
      setNinNumber(currentUser.ninNumber || '');
      setStreetAddress(currentUser.streetAddress || '');
      setPostalCode(currentUser.postalCode || '500102');
      setCity(currentUser.city || 'Port Harcourt');
      setNeighborhood(currentUser.neighborhood || PORT_HARCOURT_AREAS[0] || 'GRA Phase 2');
      setAvatarUrl(currentUser.avatarUrl || '');
      setFaceVerified(Boolean(currentUser.faceVerified ?? true));
    }
    if (provider) {
      setBusinessName(provider.businessName || '');
      setSpecialty(provider.specialty || 'Electrical & Power Systems');
      setBio(provider.bio || '');
      setBankName(provider.bankName || currentUser?.bankName || 'Access Bank');
      setAccountNumber(provider.accountNumber || currentUser?.accountNumber || '0123456789');
      setAccountName(provider.accountName || currentUser?.fullName || provider.businessName || '');
      if (provider.atmCardLast4) {
        setAtmCardNumber(`**** **** **** ${provider.atmCardLast4}`);
      }
      if (provider.atmCardExpiry) {
        setAtmCardExpiry(provider.atmCardExpiry);
      }
    }
  }, [currentUser, provider]);

  const authHeader =
    localStorage.getItem('nairahelp_session_token')
      ? `Bearer ${localStorage.getItem('nairahelp_session_token')}`
      : currentUser?.id
      ? `Bearer user-${currentUser.id}`
      : 'Bearer demo-provider';

  const fetchProviderData = async () => {
    setLoading(true);
    try {
      const bRes = await fetch('/api/bookings?mode=provider', {
        headers: { Authorization: authHeader },
      });
      const bData = await bRes.json();
      if (Array.isArray(bData)) setJobs(bData);

      const eRes = await fetch('/api/earnings', {
        headers: { Authorization: authHeader },
      });
      if (eRes.ok) {
        const eData = await eRes.json();
        setEarnings(eData);
      }
    } catch (err) {
      console.error('Error fetching provider data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProviderData();
  }, [activeSubTab, currentUser?.id]);

  const handleUpdateJobStatus = async (bookingId: number, status: string) => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        fetchProviderData();
      }
    } catch (err) {
      console.error('Error updating job status:', err);
    }
  };

  const handleSaveProviderProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setSavingProfile(true);
    setProfileSavedToast(false);

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify({
          userId: currentUser.id,
          fullName,
          email,
          phone,
          ninNumber,
          streetAddress,
          postalCode,
          city,
          neighborhood,
          avatarUrl,
          faceVerified,
          businessName,
          specialty,
          bio,
          bankName,
          accountNumber,
          atmCardNumber: atmCardNumber.includes('*') ? undefined : atmCardNumber,
          atmCardExpiry,
          atmCardHolderName: fullName,
        }),
      });

      const data = await res.json();
      if (res.ok && data.user) {
        setAccountName(data.user.fullName || fullName);
        setProfileSavedToast(true);
        if (onUserProfileUpdated) {
          onUserProfileUpdated(data.user, data.provider);
        }
        setTimeout(() => setProfileSavedToast(false), 3500);
      }
    } catch (err) {
      console.error('Error updating provider profile:', err);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddBookableService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName.trim() || !provider) return;
    setAddingService(true);
    try {
      const res = await fetch('/api/provider/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify({
          providerId: provider.id,
          categoryId: newServiceCategoryId,
          name: newServiceName.trim(),
          description: `Verified ${specialty} service by ${businessName} in ${neighborhood}, ${city}.`,
          priceFrom: Number(newServicePriceFrom) || 10000,
          priceTo: (Number(newServicePriceFrom) || 10000) * 2,
          duration: '1 - 2 hours',
        }),
      });
      if (res.ok) {
        setNewServiceName('');
        if (currentUser && onUserProfileUpdated) {
          const pRes = await fetch(`/api/providers/${provider.id}`);
          if (pRes.ok) {
            const updatedProv = await pRes.json();
            onUserProfileUpdated(currentUser, updatedProv);
          }
        }
      }
    } catch (err) {
      console.error('Error adding service:', err);
    } finally {
      setAddingService(false);
    }
  };

  const handleDeleteService = async (serviceId: number) => {
    if (!provider) return;
    try {
      const res = await fetch(`/api/provider/services/${serviceId}`, {
        method: 'DELETE',
        headers: { Authorization: authHeader },
      });
      if (res.ok && currentUser && onUserProfileUpdated) {
        const pRes = await fetch(`/api/providers/${provider.id}`);
        if (pRes.ok) {
          const updatedProv = await pRes.json();
          onUserProfileUpdated(currentUser, updatedProv);
        }
      }
    } catch (err) {
      console.error('Error deleting service:', err);
    }
  };

  const handleUpdateBank = async (e: React.FormEvent) => {
    e.preventDefault();
    setBankUpdating(true);
    try {
      const res = await fetch('/api/payouts/update-bank', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify({
          bankName,
          accountNumber,
          accountName: fullName || accountName,
          atmCardNumber: atmCardNumber.includes('*') ? undefined : atmCardNumber,
          atmCardExpiry,
          atmCardHolderName: fullName || accountName,
        }),
      });
      if (res.ok) {
        fetchProviderData();
      }
    } finally {
      setBankUpdating(false);
    }
  };

  const handleRequestWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(withdrawAmount);
    if (!amt || amt < 1000) return;
    setWithdrawing(true);
    try {
      const res = await fetch('/api/payouts/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify({ amount: amt }),
      });
      if (res.ok) {
        setWithdrawSuccess(true);
        setWithdrawAmount('');
        fetchProviderData();
        setTimeout(() => setWithdrawSuccess(false), 3500);
      }
    } finally {
      setWithdrawing(false);
    }
  };

  const handleGenerateAiPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneratingAi(true);
    try {
      const res = await fetch('/api/ai/provider-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: businessName || provider?.businessName || 'Verified Service Pro',
          categoryName: specialty,
          city,
          neighborhood,
          serviceName: promoService,
          discountOffer: discountPercent,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiMarketing(data);
      }
    } finally {
      setGeneratingAi(false);
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarUrl(reader.result as string);
      setFaceVerified(true);
    };
    reader.readAsDataURL(file);
  };

  const handleFaceVerificationSuccess = async (photoDataUrl: string) => {
    setAvatarUrl(photoDataUrl);
    setFaceVerified(true);
    setFaceModalOpen(false);
    try {
      const res = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify({
          fullName,
          avatarUrl: photoDataUrl,
          faceVerified: true,
          ninNumber,
          streetAddress,
          neighborhood,
          city,
          postalCode,
        }),
      });
      if (res.ok && currentUser && onUserProfileUpdated) {
        const updated = await res.json();
        onUserProfileUpdated(updated.user, provider);
      }
    } catch (err) {
      console.error('Error persisting face verification to profile:', err);
    }
  };

  const availableBalance = earnings?.availableBalance ?? provider?.availableBalance ?? 0;
  const escrowBalance = earnings?.pendingEscrow ?? 0;
  const totalEarned = earnings?.totalEarned ?? 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 space-y-6">
      {/* iOS Segmented Control Navigation */}
      <IosSegmentedControl
        ariaLabel="Provider Sections"
        value={activeSubTab}
        onChange={(val) => setActiveSubTab(val)}
        options={[
          { value: 'dashboard', label: 'Home' },
          { value: 'jobs', label: 'Jobs', count: jobs.length },
          { value: 'messages', label: 'Messages', count: unreadMessagesCount },
          { value: 'earnings', label: 'Payouts' },
          { value: 'profile', label: 'Profile & Services' },
        ]}
      />

      {/* ================================================================= */}
      {/* TAB 1: PROVIDER HOME DASHBOARD (iOS HIERARCHY)                    */}
      {/* ================================================================= */}
      {activeSubTab === 'dashboard' && (
        <div className="space-y-6">
          <IosLargeHeader
            kicker={`${neighborhood}, ${city} · Active & Bookable`}
            title={businessName || fullName || 'Provider Workspace'}
            subtitle={`Wallet Holder: ${fullName || accountName} · Specialty: ${specialty}`}
          />

          {/* Primary Financial Summary Card (Matured Sovereign Pine & Terracotta Bronze Settlement Card) */}
          <div className="bg-[#0F261F] text-white rounded-3xl border border-[#1E4236] p-5 sm:p-6 space-y-5 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1E4236]">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#E5B869]">
                  🏦 Available Settlement Balance · {bankName} ({accountNumber})
                </p>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#FAF9F5] font-mono tabular-nums">
                    {formatNaira(availableBalance)}
                  </span>
                  <span className="text-xs text-stone-300 font-semibold font-mono tabular-nums">
                    +{formatNaira(escrowBalance)} in Escrow
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveSubTab('earnings')}
                className="min-h-[46px] px-5 py-2.5 bg-[#C87D3B] hover:bg-[#B56D2E] text-white rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer ios-press whitespace-nowrap shadow-sm"
              >
                <Wallet className="w-4 h-4" />
                <span>Withdraw Payout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* 3-Column Metric Row */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#18382E] border border-white/10">
                <span className="text-[11px] text-stone-300 block">💰 Total Earned</span>
                <span className="text-base sm:text-lg font-bold text-white font-mono tabular-nums mt-0.5 block">
                  {formatNaira(totalEarned)}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#18382E] border border-white/10">
                <span className="text-[11px] text-stone-300 block">🛠️ Active Services</span>
                <span className="text-base sm:text-lg font-bold text-white font-mono tabular-nums mt-0.5 block">
                  {provider?.services?.length || 1} Bookable
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#18382E] border border-white/10">
                <span className="text-[11px] text-stone-300 block">⭐ Rating</span>
                <span className="text-base sm:text-lg font-bold text-[#E5B869] font-mono tabular-nums mt-0.5 block">
                  {Number(provider?.rating || 5.0).toFixed(1)} ★
                </span>
              </div>
            </div>
          </div>

          {/* Biometric Verification Status & Action Banner */}
          <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#161F30] border border-stone-200/90 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  faceVerified
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                    : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                }`}
              >
                {faceVerified ? (
                  <ShieldCheck className="w-6 h-6" />
                ) : (
                  <Scan className="w-6 h-6 animate-pulse" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {faceVerified
                      ? 'NIMC Biometric Face ID Verified'
                      : 'Live Face Verification Required'}
                  </h3>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      faceVerified
                        ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                        : 'bg-amber-50 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                    }`}
                  >
                    {faceVerified ? '✓ Identity Sealed' : 'Action Required'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {faceVerified
                    ? 'Your face biometrics are verified against your 11-digit NIN. You have unlocked 100% instant escrow payouts.'
                    : 'Complete a live camera face scan to activate your verified provider checkmark and instant withdrawals.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFaceModalOpen(true)}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all shrink-0 shadow-xs ${
                faceVerified
                  ? 'bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                  : 'bg-emerald-700 hover:bg-emerald-800 text-white'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>{faceVerified ? 'Review Biometrics' : 'Start Live Face Scan'}</span>
            </button>
          </div>

          {/* D3-based Bar Chart: Monthly Earnings Performance vs Last Month */}
          <ProviderEarningsD3Chart earningsData={earnings} />

          {/* Collapsible "How NairaHelp Works" Cards for Providers */}
          <div className="bg-[#E4E0D5] rounded-3xl p-4 sm:p-5 border border-stone-300/90 space-y-3">
            <div className="px-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9A5B25]">
                🛡️ Simple & Protected
              </p>
              <h2 className="text-base font-extrabold text-[#122B23]">How NairaHelp Works</h2>
              <p className="text-xs text-slate-700">
                What NairaHelp does, what you can do, and how every Naira is safeguarded.
              </p>
            </div>

            <IosDisclosureGroup
              defaultOpenId={null}
              variant="cards"
              items={[
                {
                  id: 'prov-how-01',
                  index: '01',
                  emoji: '🪪',
                  icon: <ShieldCheck className="w-4 h-4" />,
                  iconBg: 'bg-[#1F513F]',
                  title: 'Verify Identity & Wallet',
                  subheading: 'Sign up with NIN, Address & Face ID',
                  description:
                    'Your real full name automatically syncs with your NairaHelp profile, escrow wallet, and settlement bank account.',
                  details: ['11-Digit NIN', 'Biometric Face ID', 'Synced NUBAN Holder'],
                  actionLabel: 'Edit Profile & Services',
                  onAction: () => setActiveSubTab('profile'),
                },
                {
                  id: 'prov-how-02',
                  index: '02',
                  emoji: '🔒',
                  icon: <Lock className="w-4 h-4" />,
                  iconBg: 'bg-[#B86B2B]',
                  title: 'Escrow-Protected Booking',
                  subheading: 'Book a provider and fund Escrow safely',
                  description:
                    'Your payment is held securely in NairaHelp Escrow while the verified professional travels to your address and completes the job.',
                  details: ['Guaranteed Customer Deposit', 'Clear Dispatch Status'],
                  actionLabel: 'View Active Job Orders',
                  onAction: () => setActiveSubTab('jobs'),
                },
                {
                  id: 'prov-how-03',
                  index: '03',
                  emoji: '💸',
                  icon: <CheckCircle2 className="w-4 h-4" />,
                  iconBg: 'bg-[#1E4E68]',
                  title: 'Approve Work & Track Naira',
                  subheading: 'Release payout and plan your monthly budget',
                  description:
                    'Confirm job completion to release payment, chat with read receipts, and use the Financial Hub to track income, savings, and grants.',
                  details: ['Instant Bank Settlement', 'SME Grants & Loans'],
                  actionLabel: 'Manage Payouts',
                  onAction: () => setActiveSubTab('earnings'),
                },
              ]}
            />
          </div>

          {/* Active Jobs Preview (iOS Grouped List) */}
          <IosGroupedSection
            header="Recent Customer Job Orders"
            rightHeaderAction={
              <button
                type="button"
                onClick={() => setActiveSubTab('jobs')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
              >
                All Jobs ({jobs.length})
              </button>
            }
          >
            {jobs.length === 0 ? (
              <div className="p-6 text-center space-y-1.5">
                <p className="text-xs font-semibold text-slate-800">
                  Your account is live and bookable
                </p>
                <p className="text-xs text-slate-500">
                  New customer bookings from the marketplace will appear here automatically.
                </p>
              </div>
            ) : (
              jobs.slice(0, 4).map((job) => (
                <div
                  key={job.id}
                  onClick={() => setActiveSubTab('jobs')}
                  className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {job.service?.name || 'Service Dispatch'}
                    </p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {job.address}, {job.neighborhood} · {job.scheduledDate}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                      {formatNaira(job.providerAmount || job.totalAmount)}
                    </p>
                    <p className="text-[11px] text-emerald-700 font-medium">
                      {job.status.replace(/_/g, ' ')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </IosGroupedSection>

          {/* AI Business Growth Assistant */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-emerald-700">Growth Tool</p>
                <h3 className="text-base font-bold text-slate-900">
                  WhatsApp & Client Promo Generator
                </h3>
              </div>
              <Sparkles className="w-4 h-4 text-emerald-700" />
            </div>

            <form
              onSubmit={handleGenerateAiPromo}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <input
                type="text"
                value={promoService}
                onChange={(e) => setPromoService(e.target.value)}
                placeholder="Featured service name"
                className="sm:col-span-2 min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900"
              />
              <button
                type="submit"
                disabled={generatingAi}
                className="min-h-[42px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold cursor-pointer ios-press"
              >
                {generatingAi ? 'Drafting...' : 'Generate Copy'}
              </button>
            </form>

            {aiMarketing && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">WhatsApp Broadcast Copy</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(aiMarketing.whatsappBroadcast, 'wa')}
                    className="text-emerald-700 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'wa' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'wa' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <p className="text-slate-700 leading-relaxed">{aiMarketing.whatsappBroadcast}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: JOBS & DISPATCH                                            */}
      {/* ================================================================= */}
      {activeSubTab === 'jobs' && (
        <div className="space-y-5">
          <IosLargeHeader
            kicker="Dispatch & Escrow Completion"
            title="Customer Jobs"
            subtitle="Update job progress as you travel and complete work to unlock your escrow payout."
          />

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 animate-pulse"
                >
                  <div className="h-4 bg-slate-200 rounded w-1/2" />
                  <div className="h-3 bg-slate-100 rounded w-1/3" />
                  <div className="h-9 bg-slate-200 rounded-xl w-full" />
                </div>
              ))}
            </div>
          ) : jobs.length === 0 ? (
            <IosEmptyState
              title="No active job orders yet"
              description="Make sure your services and pricing are up to date under Profile & Services."
              actionLabel="Manage My Services"
              onAction={() => setActiveSubTab('profile')}
            />
          ) : (
            <div className="space-y-4">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 border-b border-slate-100 pb-3">
                    <div>
                      <span className="font-semibold text-emerald-700">
                        {job.status.replace(/_/g, ' ')}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>Order #{job.id}</span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {job.scheduledDate} at {job.scheduledTime}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-slate-800">
                      Net Payout: {formatNaira(job.providerAmount || job.totalAmount)}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-slate-900">
                        {job.service?.name || 'Customer Booking'}
                      </h3>
                      <p className="text-xs text-slate-600">
                        Location: <strong className="text-slate-900">{job.address}</strong>,{' '}
                        {job.neighborhood}
                      </p>
                      {job.notes && <p className="text-xs text-slate-500">“{job.notes}”</p>}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenChat(job.id, 'Customer')}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Message Customer</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      {job.status === 'accepted' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateJobStatus(job.id, 'provider_en_route')}
                          className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer ios-press"
                        >
                          Mark On My Way
                        </button>
                      )}
                      {job.status === 'provider_en_route' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateJobStatus(job.id, 'in_progress')}
                          className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer ios-press"
                        >
                          Start Work
                        </button>
                      )}
                      {(job.status === 'in_progress' || job.status === 'accepted') && (
                        <button
                          type="button"
                          onClick={() => handleUpdateJobStatus(job.id, 'completed_by_provider')}
                          className="min-h-[38px] px-4 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer ios-press"
                        >
                          Mark Work Completed
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: MESSAGES                                                   */}
      {/* ================================================================= */}
      {activeSubTab === 'messages' && (
        <div className="space-y-4">
          <IosLargeHeader
            kicker="Client Communications"
            title="Messages"
            subtitle="Coordinate arrival times and job specifications with your customers."
          />
          <MessagesScreen
            currentUser={currentUser}
            authRole="provider"
            isOnline={isOnline}
            onUnreadTotalChange={onUnreadTotalChange}
          />
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: EARNINGS & PAYOUTS                                         */}
      {/* ================================================================= */}
      {activeSubTab === 'earnings' && (
        <div className="space-y-6">
          <IosLargeHeader
            kicker="Escrow Settlement & NUBAN"
            title="Earnings & Payouts"
            subtitle={`Synced Wallet & Account Holder: ${fullName || accountName}`}
          />

          {/* D3-based Monthly Performance Breakdown */}
          <ProviderEarningsD3Chart earningsData={earnings} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Withdraw Funds Card */}
            <form
              onSubmit={handleRequestWithdrawal}
              className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4"
            >
              <div>
                <span className="text-xs text-slate-500">Available for Instant Withdrawal</span>
                <p className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums mt-0.5">
                  {formatNaira(availableBalance)}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Amount to Withdraw (₦)
                </label>
                <input
                  type="number"
                  min={1000}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="e.g. 25000"
                  className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900"
                  required
                />
              </div>

              {withdrawSuccess && (
                <p className="text-xs font-semibold text-emerald-700">
                  Withdrawal request submitted to your verified bank account!
                </p>
              )}

              <button
                type="submit"
                disabled={withdrawing}
                className="w-full min-h-[44px] py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold cursor-pointer ios-press"
              >
                {withdrawing ? 'Processing Payout...' : 'Withdraw to Bank Account'}
              </button>
            </form>

            {/* Settlement Bank & ATM Card Form */}
            <form
              onSubmit={handleUpdateBank}
              className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-3.5"
            >
              <h3 className="text-sm font-bold text-slate-900">
                Settlement Bank & ATM Card
              </h3>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nigerian Bank
                </label>
                <select
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900"
                >
                  {NIGERIAN_BANKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    NUBAN Account Number
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    value={accountNumber}
                    onChange={(e) =>
                      setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))
                    }
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    ATM Card Number
                  </label>
                  <input
                    type="text"
                    value={atmCardNumber}
                    onChange={(e) => setAtmCardNumber(e.target.value)}
                    placeholder="5399 **** **** 4321"
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={bankUpdating}
                className="w-full min-h-[42px] py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold cursor-pointer ios-press"
              >
                {bankUpdating ? 'Updating Settlement Info...' : 'Save Settlement Details'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: PROFILE, BOOKABLE SERVICES & WALLET SYNC                   */}
      {/* ================================================================= */}
      {activeSubTab === 'profile' && (
        <div className="space-y-6">
          <IosLargeHeader
            kicker="Live Marketplace Profile"
            title="Profile & Bookable Services"
            subtitle="Edit your profile, specialty, address, and bookable services. All changes go live immediately."
          />

          {/* Bookable Services Manager */}
          <IosGroupedSection
            header="My Active Bookable Services"
            footer="Customers can book any service listed here immediately with Paystack Escrow."
          >
            <div className="divide-y divide-slate-100">
              {(provider?.services || []).map((s) => (
                <div
                  key={s.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{s.name}</p>
                    <p className="text-xs text-slate-500">
                      Starting from{' '}
                      <strong className="font-mono text-slate-800">
                        {formatNaira(s.priceFrom)}
                      </strong>{' '}
                      · {s.duration || '1 - 2 hours'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteService(s.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                    aria-label="Remove service"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <form
                onSubmit={handleAddBookableService}
                className="p-4 bg-slate-50/70 grid grid-cols-1 sm:grid-cols-4 gap-3"
              >
                <input
                  type="text"
                  value={newServiceName}
                  onChange={(e) => setNewServiceName(e.target.value)}
                  placeholder="New service title (e.g. Inverter Installation)"
                  className="sm:col-span-2 min-h-[40px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm"
                  required
                />
                <input
                  type="number"
                  value={newServicePriceFrom}
                  onChange={(e) => setNewServicePriceFrom(e.target.value)}
                  placeholder="Price (₦)"
                  className="min-h-[40px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-mono"
                  required
                />
                <button
                  type="submit"
                  disabled={addingService}
                  className="min-h-[40px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ios-press"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{addingService ? 'Adding...' : 'Add Service'}</span>
                </button>
              </form>
            </div>
          </IosGroupedSection>

          {/* Provider Identity, Business & Wallet Sync Form */}
          <form onSubmit={handleSaveProviderProfile} className="space-y-6">
            <div className="bg-white dark:bg-[#161F30] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <img
                    src={
                      avatarUrl ||
                      `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                        fullName || businessName || 'Provider'
                      )}`
                    }
                    alt={fullName}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setFaceModalOpen(true)}
                    title="Live Biometric Face Scan"
                    className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-700 text-white flex items-center justify-center cursor-pointer shadow-sm hover:bg-emerald-800 transition-colors"
                  >
                    <Scan className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                      {businessName || fullName}
                    </h3>
                    {faceVerified && (
                      <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 border border-emerald-200 dark:border-emerald-800">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Face ID Verified
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    Wallet & Settlement Holder: <strong>{fullName}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFaceModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                >
                  <Camera className="w-3.5 h-3.5 text-[#E5B869]" />
                  <span>Live Face Scan</span>
                </button>
                <label className="px-3.5 py-2 rounded-xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer border border-stone-200 dark:border-slate-700 transition-colors">
                  <span>Upload File</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <IosGroupedSection header="Business & Personal Identity">
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Full Name (Syncs with Wallet)
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Business / Trade Name
                  </label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Primary Specialty
                  </label>
                  <input
                    type="text"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    11-Digit NIN
                  </label>
                  <input
                    type="text"
                    maxLength={11}
                    value={ninNumber}
                    onChange={(e) => setNinNumber(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Professional Bio
                  </label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Street Address
                  </label>
                  <input
                    type="text"
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900"
                  />
                </div>
              </div>
            </IosGroupedSection>

            {profileSavedToast && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Provider profile, active services, and wallet name synced!</span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full sm:w-auto min-h-[46px] px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer ios-press"
            >
              <Save className="w-4 h-4" />
              <span>{savingProfile ? 'Saving Changes...' : 'Save Profile & Sync Wallet'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Live Camera Face Biometric Verification Modal */}
      <ProviderFaceVerificationModal
        isOpen={faceModalOpen}
        onClose={() => setFaceModalOpen(false)}
        providerName={businessName || fullName || 'Verified Artisan'}
        currentAvatarUrl={avatarUrl}
        onVerificationSuccess={handleFaceVerificationSuccess}
      />
    </div>
  );
};
