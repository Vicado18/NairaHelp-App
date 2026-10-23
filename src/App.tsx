import React, { useState, useEffect, useRef } from 'react';
import { User, ProviderProfile, Category, NotificationItem, Service, UserRole } from './types/index.ts';
import { Navbar } from './components/Navbar.tsx';
import { MobileBottomNav } from './components/MobileBottomNav.tsx';
import { NotificationDrawer } from './components/NotificationDrawer.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { AiAssistantModal } from './components/AiAssistantModal.tsx';
import { ProviderModal } from './components/ProviderModal.tsx';
import { BookingModal } from './components/BookingModal.tsx';
import { PaymentModal } from './components/PaymentModal.tsx';
import { ChatModal } from './components/ChatModal.tsx';
import { ReviewModal } from './components/ReviewModal.tsx';
import { DisputeModal } from './components/DisputeModal.tsx';
import { CustomerView } from './components/CustomerView.tsx';
import { ProviderView } from './components/ProviderView.tsx';
import { ApiDocsView } from './components/ApiDocsView.tsx';
import { AdminLoginGate } from './components/AdminLoginGate.tsx';
import { AdminRootDashboard } from './components/AdminRootDashboard.tsx';
import { WelcomePage } from './components/WelcomePage.tsx';
import { FinancialSuiteView } from './components/FinancialSuiteView.tsx';
import { ShareAppModal } from './components/ShareAppModal.tsx';
import { OfflineQueueModal } from './components/OfflineQueueModal.tsx';
import { markUserJustLoggedIn, saveConfirmedBookingToStorage } from './lib/upcomingBookings.ts';
import {
  getPendingQueueCount,
  subscribeToQueue,
  processOfflineSync,
  enqueueAction,
} from './lib/offlineQueue.ts';
import { Radio, X, MessageSquarePlus, WifiOff, Wifi, Share2, Layers, CheckCircle2 } from 'lucide-react';

export default function App() {
  // Route state for isolated /admin/* and /admin-access-secure-vicado-2025
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname);
  const [rootAdminToken, setRootAdminToken] = useState<string | null>(() => {
    const savedToken = localStorage.getItem('nairahelp_root_admin_jwt');
    const lastActive = Number(localStorage.getItem('nairahelp_root_admin_last_active') || 0);
    // 30 minutes inactivity expiration check
    if (savedToken && Date.now() - lastActive < 30 * 60 * 1000) {
      return savedToken;
    }
    return null;
  });

  // Live Network Online / Offline Detector + Interactive Simulation Toggle
  const [browserOnline, setBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulatedOffline, setSimulatedOffline] = useState<boolean>(false);
  const [justReconnected, setJustReconnected] = useState<boolean>(false);

  const isOnline = browserOnline && !simulatedOffline;

  useEffect(() => {
    const handleOnline = () => {
      setBrowserOnline(true);
      setJustReconnected(true);
      setTimeout(() => setJustReconnected(false), 3500);
    };
    const handleOffline = () => {
      setBrowserOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleToggleOnlineSimulation = () => {
    setSimulatedOffline((prev) => {
      const nextOffline = !prev;
      if (!nextOffline) {
        setJustReconnected(true);
        setTimeout(() => setJustReconnected(false), 3500);
      }
      return nextOffline;
    });
  };

  // Visual Offline Queue State & Auto-Sync
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(() => getPendingQueueCount());
  const [offlineQueueOpen, setOfflineQueueOpen] = useState<boolean>(false);
  const [offlineQueueNotice, setOfflineQueueNotice] = useState<string | null>(null);

  useEffect(() => {
    setOfflineQueueCount(getPendingQueueCount());
    const unsubscribe = subscribeToQueue((queue) => {
      const pending = queue.filter((i) => i.status === 'pending' || i.status === 'failed').length;
      setOfflineQueueCount(pending);
    });
    return () => unsubscribe();
  }, []);

  // When connection is restored, automatically trigger background sync
  useEffect(() => {
    if (isOnline && offlineQueueCount > 0) {
      processOfflineSync(getBearerHeader()).then((res) => {
        if (res.synced > 0) {
          setOfflineQueueNotice(`Real-time sync complete: ${res.synced} queued action(s) synced successfully!`);
          setTimeout(() => setOfflineQueueNotice(null), 5000);
          loadInitialData();
        }
      });
    }
  }, [isOnline]);

  const navigateToPath = (newPath: string) => {
    window.history.pushState({}, '', newPath);
    setCurrentPath(newPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onPopState = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Hidden Shield Trigger in Main Footer (3 rapid clicks OR 3-second long press)
  const footerClickTimestampsRef = useRef<number[]>([]);
  const footerLongPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleFooterShieldClick = () => {
    const now = Date.now();
    const recent = footerClickTimestampsRef.current.filter((t) => now - t < 1200);
    recent.push(now);
    footerClickTimestampsRef.current = recent;
    if (recent.length >= 3) {
      footerClickTimestampsRef.current = [];
      navigateToPath('/admin-access-secure-vicado-2025');
    }
  };

  const handleFooterShieldPressStart = () => {
    if (footerLongPressTimerRef.current) clearTimeout(footerLongPressTimerRef.current);
    footerLongPressTimerRef.current = setTimeout(() => {
      navigateToPath('/admin-access-secure-vicado-2025');
    }, 3000);
  };

  const handleFooterShieldPressEnd = () => {
    if (footerLongPressTimerRef.current) {
      clearTimeout(footerLongPressTimerRef.current);
      footerLongPressTimerRef.current = null;
    }
  };

  // Current user state (persisted so logging out cleanly takes user to WelcomePage)
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const loggedOutFlag = localStorage.getItem('nairahelp_logged_out');
    if (loggedOutFlag === 'true') {
      return null;
    }
    const savedUser = localStorage.getItem('nairahelp_active_user');
    if (savedUser) {
      try {
        return JSON.parse(savedUser);
      } catch {
        // fallback below
      }
    }
    return {
      id: 2,
      uid: 'user_demo_customer',
      email: 'vicadosmart22@gmail.com',
      fullName: 'Victor Smart',
      phone: '+234 814 793 5723',
      role: 'customer',
      avatarUrl: null,
      faceVerified: true,
      ninNumber: '70123456789',
      streetAddress: 'No. 24 Olu Obasanjo Road',
      postalCode: '500102',
      authProvider: 'google',
      city: 'Port Harcourt',
      neighborhood: 'GRA Phase 2',
      bankName: 'Access Bank',
      accountNumber: '0123456789',
      accountName: 'Victor Smart',
      atmCardLast4: '4321',
      atmCardExpiry: '08/28',
      atmCardHolderName: 'Victor Smart',
      isPhoneVerified: true,
      status: 'active',
      emailAlertsEnabled: true,
      createdAt: new Date().toISOString(),
    };
  });

  const [currentProvider, setCurrentProvider] = useState<ProviderProfile | null>(null);
  const [activeMainTab, setActiveMainTab] = useState<'customer' | 'provider' | 'finance' | 'api-docs'>(() =>
    currentUser?.role === 'provider' ? 'provider' : 'customer'
  );
  const [customerSubTab, setCustomerSubTab] = useState<'home' | 'explore' | 'requests' | 'messages' | 'profile'>('home');
  const [providerSubTab, setProviderSubTab] = useState<'dashboard' | 'jobs' | 'messages' | 'earnings' | 'profile'>('dashboard');
  const [selectedCity, setSelectedCity] = useState<string>('Port Harcourt');
  const [unreadMessagesCount, setUnreadMessagesCount] = useState<number>(0);

  // Data states & skeleton loading state
  const [categories, setCategories] = useState<Category[]>([]);
  const [providers, setProviders] = useState<ProviderProfile[]>([]);
  const [isLoadingProviders, setIsLoadingProviders] = useState<boolean>(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [globalSettings, setGlobalSettings] = useState<any>({
    supportEmail: 'vicadosmart22@gmail.com',
    supportPhone: '08147935723',
    supportWhatsapp: '+234 814 793 5723',
    emergencyContact: '+234 814 793 5723',
  });
  const [activeBroadcast, setActiveBroadcast] = useState<any | null>(null);
  const [dismissedBroadcastId, setDismissedBroadcastId] = useState<number | null>(null);

  // Customer Care Feedback Modal
  const [careModalOpen, setCareModalOpen] = useState(false);
  const [careCategory, setCareCategory] = useState('complaint');
  const [careSubject, setCareSubject] = useState('');
  const [careMessage, setCareMessage] = useState('');
  const [careSubmitted, setCareSubmitted] = useState(false);

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialRole, setAuthInitialRole] = useState<UserRole>('customer');
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [viewingProvider, setViewingProvider] = useState<ProviderProfile | null>(null);
  const [bookingModalState, setBookingModalState] = useState<{ provider: ProviderProfile; service: Service } | null>(null);
  const [paymentBooking, setPaymentBooking] = useState<any | null>(null);
  const [chatModalState, setChatModalState] = useState<{ bookingId: number; recipientName: string } | null>(null);
  const [reviewBooking, setReviewBooking] = useState<any | null>(null);
  const [disputeBooking, setDisputeBooking] = useState<any | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [inviteReferral, setInviteReferral] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('invitedBy') || (params.get('ref') === 'share' ? 'a Friend' : null);
    }
    return null;
  });

  const getBearerHeader = () => {
    const signedToken = localStorage.getItem('nairahelp_session_token');
    if (signedToken) return `Bearer ${signedToken}`;
    if (currentUser?.id) return `Bearer user-${currentUser.id}`;
    return currentUser?.role === 'provider' ? 'Bearer demo-provider' : 'Bearer demo-customer';
  };

  // Initial data loading
  const loadInitialData = async () => {
    setIsLoadingProviders(true);
    try {
      const authToken = getBearerHeader();

      const [catRes, provRes, notifRes, setRes, broadRes, convRes, meRes] = await Promise.all([
        fetch('/api/categories'),
        fetch('/api/providers'),
        fetch('/api/notifications', { headers: { Authorization: authToken } }),
        fetch('/api/public-settings'),
        fetch('/api/root-admin/public-latest-broadcast'),
        fetch('/api/conversations', { headers: { Authorization: authToken } }),
        currentUser ? fetch('/api/auth/me', { headers: { Authorization: authToken } }) : Promise.resolve(null),
      ]);

      const catData = await catRes.json();
      if (Array.isArray(catData)) setCategories(catData);

      const provData = await provRes.json();
      if (Array.isArray(provData)) {
        setProviders(provData);
        if (currentUser) {
          const matchedProv = provData.find((p: ProviderProfile) => p.userId === currentUser.id);
          if (matchedProv) setCurrentProvider(matchedProv);
        }
      }

      if (meRes && meRes.ok) {
        const meData = await meRes.json();
        if (meData.user) {
          setCurrentUser(meData.user);
          localStorage.setItem('nairahelp_active_user', JSON.stringify(meData.user));
        }
        if (meData.provider) {
          setCurrentProvider(meData.provider);
        }
      }

      const notifData = await notifRes.json();
      if (Array.isArray(notifData)) setNotifications(notifData);

      if (setRes.ok) {
        const sData = await setRes.json();
        setGlobalSettings(sData);
      }

      if (broadRes.ok) {
        const bData = await broadRes.json();
        if (bData.broadcast) setActiveBroadcast(bData.broadcast);
      }

      if (convRes.ok) {
        const cData = await convRes.json();
        if (Array.isArray(cData)) {
          const unreadSum = cData.reduce((acc: number, c: any) => acc + (c.unreadCount || 0), 0);
          setUnreadMessagesCount(unreadSum);
        }
      }
    } catch (err) {
      console.error('Error loading initial data:', err);
    } finally {
      setIsLoadingProviders(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, [currentPath, currentUser?.id, currentUser?.role]);

  const handleAuthSuccess = (user: User, provider?: ProviderProfile, sessionToken?: string) => {
    localStorage.removeItem('nairahelp_logged_out');
    localStorage.setItem('nairahelp_active_user', JSON.stringify(user));
    markUserJustLoggedIn();
    if (sessionToken) {
      localStorage.setItem('nairahelp_session_token', sessionToken);
    }
    setCurrentUser(user);
    if (provider) {
      setCurrentProvider(provider);
      setProviders((prev) => {
        const exists = prev.some((p) => p.id === provider.id);
        return exists ? prev.map((p) => (p.id === provider.id ? provider : p)) : [provider, ...prev];
      });
    }
    if (user.role === 'provider') {
      setActiveMainTab('provider');
      setProviderSubTab('dashboard');
    } else {
      setActiveMainTab('customer');
      setCustomerSubTab('home');
    }
    loadInitialData();
  };

  const handleUserProfileUpdated = (updatedUser: User, updatedProvider?: ProviderProfile | null) => {
    localStorage.setItem('nairahelp_active_user', JSON.stringify(updatedUser));
    setCurrentUser(updatedUser);
    if (updatedProvider) {
      setCurrentProvider(updatedProvider);
      setProviders((prev) => {
        const exists = prev.some((p) => p.id === updatedProvider.id);
        return exists
          ? prev.map((p) => (p.id === updatedProvider.id ? updatedProvider : p))
          : [updatedProvider, ...prev];
      });
    }
  };

  const handleSignOut = () => {
    localStorage.setItem('nairahelp_logged_out', 'true');
    localStorage.removeItem('nairahelp_active_user');
    localStorage.removeItem('nairahelp_session_token');
    setCurrentUser(null);
    setCurrentProvider(null);
    setActiveMainTab('customer');
    setCustomerSubTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMarkNotificationRead = async (id: number) => {
    try {
      const authToken = getBearerHeader();
      await fetch(`/api/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { Authorization: authToken },
      });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch (err) {
      console.error('Error marking notification read:', err);
    }
  };

  const handleStartBooking = (provider: ProviderProfile, serviceId?: number) => {
    const selectedService = provider.services?.find((s) => s.id === serviceId) || provider.services?.[0];
    if (selectedService) {
      setBookingModalState({ provider, service: selectedService });
    }
  };

  const handleBookingConfirmed = async (bookingData: any) => {
    try {
      const authToken = getBearerHeader();

      // If offline, store in offline queue and persist locally
      if (!isOnline) {
        const tempBookingId = Date.now();
        enqueueAction({
          type: 'booking',
          title: `Booking: ${bookingModalState?.service?.name || 'Local Service'}`,
          subtitle: `₦${Number(bookingData.total || 15000).toLocaleString()} with ${bookingModalState?.provider?.businessName || 'Verified Artisan'} · ${bookingData.location}`,
          badge: 'Booking',
          endpoint: '/api/bookings',
          method: 'POST',
          payload: bookingData,
          headers: { Authorization: authToken },
        });

        saveConfirmedBookingToStorage({
          id: tempBookingId,
          providerId: bookingModalState?.provider?.id || 1,
          providerName:
            bookingModalState?.provider?.businessName ||
            bookingModalState?.provider?.user?.fullName ||
            'Verified Artisan',
          providerAvatar: bookingModalState?.provider?.user?.avatarUrl || undefined,
          serviceName: bookingModalState?.service?.name || 'Local Service',
          scheduledDate: bookingData.scheduledAt?.split(' at ')?.[0] || 'Scheduled Date',
          scheduledTime: bookingData.scheduledAt?.split(' at ')?.[1] || 'Scheduled Time',
          subtotal: Number(bookingData.subtotal) || 15000,
          totalAmount: Number(bookingData.total) || 15750,
          status: 'confirmed',
          escrowStatus: 'paid_in_escrow',
          address:
            bookingData.location ||
            `${currentUser?.streetAddress || 'No. 24 Olu Obasanjo Road'}, ${currentUser?.neighborhood || 'GRA Phase 2'}`,
        });

        setBookingModalState(null);
        setOfflineQueueNotice('Booking saved & queued offline! Waiting to sync when connection returns.');
        setTimeout(() => setOfflineQueueNotice(null), 5000);
        return;
      }

      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authToken,
        },
        body: JSON.stringify(bookingData),
      });
      const newBooking = await res.json();
      if (newBooking && newBooking.id) {
        saveConfirmedBookingToStorage({
          id: newBooking.id,
          providerId: newBooking.providerId || bookingModalState?.provider?.id || 1,
          providerName:
            bookingModalState?.provider?.businessName ||
            bookingModalState?.provider?.user?.fullName ||
            'Verified Artisan',
          providerAvatar: bookingModalState?.provider?.user?.avatarUrl || undefined,
          serviceName: bookingModalState?.service?.name || 'Local Service',
          scheduledDate: newBooking.scheduledDate || bookingData.scheduledDate,
          scheduledTime: newBooking.scheduledTime || bookingData.scheduledTime,
          subtotal: Number(newBooking.subtotal) || Number(bookingData.subtotal) || 15000,
          totalAmount: Number(newBooking.totalAmount) || Number(bookingData.totalAmount) || 15750,
          status: 'confirmed',
          escrowStatus: 'paid_in_escrow',
          address:
            newBooking.address ||
            bookingData.address ||
            `${currentUser?.streetAddress || 'No. 24 Olu Obasanjo Road'}, ${currentUser?.neighborhood || 'GRA Phase 2'}`,
        });
      }
      setBookingModalState(null);
      setPaymentBooking(newBooking);
    } catch (err) {
      console.error('Error creating booking:', err);
    }
  };

  const handleAiParsedRequest = async (parsed: any) => {
    try {
      const authToken = getBearerHeader();
      const matchedCat = categories.find((c) => c.slug === parsed.categorySlug);
      await fetch('/api/service-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authToken,
        },
        body: JSON.stringify({
          categoryId: matchedCat?.id || 1,
          title: parsed.serviceTitle,
          description: `AI Diagnosed request for ${parsed.location}. Complexity: ${parsed.estimatedComplexity}`,
          location: parsed.location || 'Port Harcourt',
          preferredDate: '2026-10-06',
          preferredTime: '10:00 AM',
          budget: parsed.suggestedBudgetMin || 15000,
          urgency: parsed.urgency || 'normal',
        }),
      });

      setCustomerSubTab('requests');
      setActiveMainTab('customer');
    } catch (err) {
      console.error('Error submitting AI request:', err);
    }
  };

  const handleSubmitCustomerCare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!careSubject.trim() || !careMessage.trim()) return;
    try {
      await fetch('/api/customer-care', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser?.id || null,
          userName: currentUser?.fullName || 'Guest Customer',
          userEmail: currentUser?.email || 'customer@nairahelp.ng',
          userPhone: currentUser?.phone || '',
          category: careCategory,
          subject: careSubject,
          message: careMessage,
        }),
      });
      setCareSubmitted(true);
      setCareSubject('');
      setCareMessage('');
      setTimeout(() => {
        setCareSubmitted(false);
        setCareModalOpen(false);
      }, 1800);
    } catch (err) {
      console.error(err);
    }
  };

  // ------------------------------------------------------------------
  // ISOLATED ADMIN AUTHORIZATION & ROOT DASHBOARD ROUTING (/admin/*)
  // ------------------------------------------------------------------

  // 1. Secret Admin Login Gate Route: /admin-access-secure-vicado-2025
  if (currentPath === '/admin-access-secure-vicado-2025') {
    return (
      <AdminLoginGate
        mode="gate"
        onAuthorized={(token) => {
          setRootAdminToken(token);
          navigateToPath('/admin/overview');
        }}
        onExitToPublicApp={() => navigateToPath('/')}
      />
    );
  }

  // 2. Isolated /admin or /admin/* Route
  if (currentPath === '/admin' || currentPath.startsWith('/admin/')) {
    if (!rootAdminToken) {
      return (
        <AdminLoginGate
          mode="access_denied"
          onAuthorized={(token) => {
            setRootAdminToken(token);
            navigateToPath('/admin/overview');
          }}
          onExitToPublicApp={() => navigateToPath('/')}
        />
      );
    }

    const subModule = currentPath.replace('/admin/', '').replace('/admin', '') || 'overview';

    return (
      <AdminRootDashboard
        adminToken={rootAdminToken}
        initialModule={subModule}
        onNavigateSubRoute={(sub) => navigateToPath(sub)}
        onLogout={async () => {
          await fetch('/api/root-admin/auth/logout', { method: 'POST' }).catch(() => {});
          localStorage.removeItem('nairahelp_root_admin_jwt');
          localStorage.removeItem('nairahelp_root_admin_last_active');
          setRootAdminToken(null);
          navigateToPath('/');
        }}
      />
    );
  }

  // ------------------------------------------------------------------
  // PUBLIC MARKETPLACE & WELCOME PAGE LAYOUT
  // ------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-[#ECEBE6] text-slate-900 flex flex-col font-sans selection:bg-emerald-200 selection:text-emerald-950">
      {/* Live Network Offline / Reconnected Banner */}
      {/* Live Network Offline / Reconnected Banner with Visual Queue Counter */}
      {!isOnline && (
        <div className="bg-[#260C10] text-rose-100 px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-3 border-b border-rose-900 shadow-xs">
          <div className="flex items-center gap-2.5 max-w-4xl">
            <div className="p-1.5 rounded-full bg-rose-500/20 text-rose-400 shrink-0">
              <WifiOff className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-white">You are currently Offline:</span>{' '}
              <span className="text-rose-200">
                Cached mode active. Outgoing messages and booking updates are safely queued on this device and will sync automatically when back online.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Visual Queue Counter Button */}
            <button
              type="button"
              onClick={() => setOfflineQueueOpen(true)}
              title="Click to view and manage offline queue"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs shadow-xs transition-all cursor-pointer animate-in fade-in"
            >
              <Layers className="w-3.5 h-3.5 text-slate-950" />
              <span>Queue Counter:</span>
              <span className="px-1.5 py-0.2 rounded-full bg-slate-950 text-amber-300 font-black tabular-nums text-[11px]">
                {offlineQueueCount}
              </span>
              <span className="text-slate-800 text-[10px] font-semibold hidden sm:inline">
                {offlineQueueCount === 1 ? 'action waiting' : 'actions waiting'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleOnlineSimulation}
              className="text-xs font-semibold text-rose-200 hover:text-white underline cursor-pointer shrink-0 ml-1"
            >
              Reconnect Now
            </button>
          </div>
        </div>
      )}

      {/* Real-Time Sync Restored / Offline Notice Notification */}
      {offlineQueueNotice && (
        <div className="bg-emerald-900 text-white px-4 py-2 text-xs flex items-center justify-center gap-2 border-b border-emerald-700 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
          <span className="font-semibold">{offlineQueueNotice}</span>
        </div>
      )}

      {isOnline && justReconnected && (
        <div className="bg-emerald-900 text-white px-4 py-1.5 text-xs flex items-center justify-center gap-2 border-b border-emerald-700">
          <Wifi className="w-3.5 h-3.5 text-emerald-300" />
          <span className="font-semibold">Back Online — Real-time sync restored.</span>
        </div>
      )}

      {/* Live In-App Broadcast Banner (if sent by Root Admin) */}
      {activeBroadcast && dismissedBroadcastId !== activeBroadcast.id && (
        <div className="bg-emerald-950 text-white px-4 py-2 text-xs flex items-center justify-between border-b border-emerald-800">
          <div className="flex items-center gap-2 max-w-6xl mx-auto truncate">
            <Radio className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="font-bold text-emerald-300">{activeBroadcast.title}:</span>
            <span className="truncate text-emerald-100">{activeBroadcast.message}</span>
          </div>
          <button
            onClick={() => setDismissedBroadcastId(activeBroadcast.id)}
            className="text-emerald-300 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Live Friend Referral Welcome Banner */}
      {inviteReferral && (
        <div className="bg-[#16382D] text-[#FAF9F5] px-4 py-2.5 text-xs flex items-center justify-between border-b border-[#214F40]">
          <div className="flex items-center gap-2 max-w-6xl mx-auto truncate">
            <span className="p-1 rounded-full bg-emerald-600/30 text-emerald-300 shrink-0">
              <Share2 className="w-3.5 h-3.5" />
            </span>
            <span className="font-bold text-white shrink-0">Invited to NairaHelp:</span>
            <span className="text-emerald-100 truncate">
              Welcome! You were invited by <strong>{inviteReferral}</strong>. All services are 100% safeguarded by Paystack Escrow & NIN verification.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setInviteReferral(null)}
            className="text-emerald-300 hover:text-white p-1 cursor-pointer shrink-0 ml-2"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* WHEN LOGGED OUT: CLEAN DEDICATED WELCOME PAGE */}
      {!currentUser ? (
        <WelcomePage
          categories={categories}
          providers={providers}
          isLoadingProviders={isLoadingProviders}
          isOnline={isOnline}
          offlineQueueCount={offlineQueueCount}
          onOpenOfflineQueue={() => setOfflineQueueOpen(true)}
          onToggleOnlineSimulation={handleToggleOnlineSimulation}
          onOpenAuthWithRole={(role) => {
            setAuthInitialRole(role);
            setAuthModalOpen(true);
          }}
          onOpenShareApp={() => setShareModalOpen(true)}
        />
      ) : (
        <>
          {/* Authenticated Top Navbar */}
          <Navbar
            currentUser={currentUser}
            activeTab={activeMainTab}
            setActiveTab={setActiveMainTab}
            customerSubTab={customerSubTab}
            setCustomerSubTab={setCustomerSubTab}
            providerSubTab={providerSubTab}
            setProviderSubTab={setProviderSubTab}
            notifications={notifications}
            unreadMessagesCount={unreadMessagesCount}
            isOnline={isOnline}
            offlineQueueCount={offlineQueueCount}
            onOpenOfflineQueue={() => setOfflineQueueOpen(true)}
            onToggleOnlineSimulation={handleToggleOnlineSimulation}
            onOpenNotifications={() => setNotificationsOpen(true)}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenAiAssistant={() => setAiAssistantOpen(true)}
            onOpenShareApp={() => setShareModalOpen(true)}
            onSignOut={handleSignOut}
            selectedCity={selectedCity}
            setSelectedCity={setSelectedCity}
          />

          {/* Main Authenticated View Router */}
          <main className="flex-1">
            {activeMainTab === 'customer' && (
              <CustomerView
                currentUser={currentUser}
                categories={categories}
                providers={providers}
                isLoadingProviders={isLoadingProviders}
                isOnline={isOnline}
                unreadMessagesCount={unreadMessagesCount}
                onUnreadTotalChange={(total) => setUnreadMessagesCount(total)}
                onUserProfileUpdated={handleUserProfileUpdated}
                onOpenAiAssistant={() => setAiAssistantOpen(true)}
                onSelectProvider={(p) => setViewingProvider(p)}
                onBookProvider={handleStartBooking}
                onOpenChat={(bId, name) => setChatModalState({ bookingId: bId, recipientName: name })}
                onOpenReview={(b) => setReviewBooking(b)}
                onOpenDispute={(b) => setDisputeBooking(b)}
                onOpenPayment={(b) => setPaymentBooking(b)}
                onOpenFinanceTab={() => setActiveMainTab('finance')}
                onOpenShareApp={() => setShareModalOpen(true)}
                onRefreshProviders={loadInitialData}
                activeSubTab={customerSubTab}
                setActiveSubTab={setCustomerSubTab}
                selectedCity={selectedCity}
                setSelectedCity={setSelectedCity}
              />
            )}

            {activeMainTab === 'provider' && (
              <ProviderView
                currentUser={currentUser}
                provider={currentProvider || providers[0] || null}
                categories={categories}
                isOnline={isOnline}
                unreadMessagesCount={unreadMessagesCount}
                onUnreadTotalChange={(total) => setUnreadMessagesCount(total)}
                onUserProfileUpdated={handleUserProfileUpdated}
                onOpenChat={(bId, name) => setChatModalState({ bookingId: bId, recipientName: name })}
                activeSubTab={providerSubTab}
                setActiveSubTab={setProviderSubTab}
              />
            )}

            {activeMainTab === 'finance' && (
              <FinancialSuiteView currentUser={currentUser} isOnline={isOnline} />
            )}

            {activeMainTab === 'api-docs' && <ApiDocsView />}
          </main>

          {/* Mobile Bottom Navigation */}
          <MobileBottomNav
            currentRole={currentUser.role}
            activeCustomerSubTab={customerSubTab}
            setActiveCustomerSubTab={setCustomerSubTab}
            activeProviderSubTab={providerSubTab}
            setActiveProviderSubTab={setProviderSubTab}
            activeMainTab={activeMainTab}
            setActiveMainTab={setActiveMainTab}
            unreadMessagesCount={unreadMessagesCount}
            isOnline={isOnline}
            offlineQueueCount={offlineQueueCount}
            onOpenOfflineQueue={() => setOfflineQueueOpen(true)}
          />
        </>
      )}

      {/* Modals & Slide-overs */}
      <NotificationDrawer
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={notifications}
        onMarkAsRead={handleMarkNotificationRead}
        userEmail={currentUser?.email}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialRole={authInitialRole}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        onTriggerHiddenAdminGate={() => navigateToPath('/admin-access-secure-vicado-2025')}
      />

      <AiAssistantModal
        isOpen={aiAssistantOpen}
        onClose={() => setAiAssistantOpen(false)}
        categories={categories}
        onSubmitParsedRequest={handleAiParsedRequest}
      />

      <ProviderModal
        provider={viewingProvider}
        isOpen={!!viewingProvider}
        onClose={() => setViewingProvider(null)}
        onSelectServiceToBook={(prov, serv) => {
          setViewingProvider(null);
          setBookingModalState({ provider: prov, service: serv });
        }}
        onStartMessage={() => {
          setViewingProvider(null);
          setCustomerSubTab('messages');
        }}
      />

      <BookingModal
        isOpen={!!bookingModalState}
        onClose={() => setBookingModalState(null)}
        provider={bookingModalState?.provider || null}
        service={bookingModalState?.service || null}
        currentUser={currentUser}
        onBookingConfirmed={handleBookingConfirmed}
      />

      <PaymentModal
        isOpen={!!paymentBooking}
        onClose={() => setPaymentBooking(null)}
        booking={paymentBooking}
        onPaymentSuccess={() => {
          setCustomerSubTab('requests');
        }}
      />

      <ChatModal
        isOpen={!!chatModalState}
        onClose={() => setChatModalState(null)}
        bookingId={chatModalState?.bookingId || 1}
        recipientName={chatModalState?.recipientName || 'Provider'}
        currentUserId={currentUser?.id || 2}
        isOnline={isOnline}
      />

      <OfflineQueueModal
        isOpen={offlineQueueOpen}
        onClose={() => setOfflineQueueOpen(false)}
        isOnline={isOnline}
        onToggleOnlineSimulation={handleToggleOnlineSimulation}
        authHeader={getBearerHeader()}
        onSyncCompleted={() => {
          loadInitialData();
        }}
      />

      <ReviewModal
        isOpen={!!reviewBooking}
        onClose={() => setReviewBooking(null)}
        booking={reviewBooking}
        onSubmitReview={() => {
          loadInitialData();
        }}
      />

      <DisputeModal
        isOpen={!!disputeBooking}
        onClose={() => setDisputeBooking(null)}
        booking={disputeBooking}
        onDisputeOpened={() => {
          loadInitialData();
        }}
      />

      <ShareAppModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        senderName={currentUser?.fullName || 'Victor Smart'}
      />

      {/* Customer Care Support Ticket Modal */}
      {careModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                Contact NAIRAHELP Customer Care
              </h3>
              <button
                onClick={() => setCareModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {careSubmitted ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-semibold text-center">
                Your message has been delivered to our Customer Care Inbox!
              </div>
            ) : (
              <form onSubmit={handleSubmitCustomerCare} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={careCategory}
                    onChange={(e) => setCareCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="complaint">Service Complaint</option>
                    <option value="feedback">Platform Feedback</option>
                    <option value="billing">Payment / Escrow Inquiry</option>
                    <option value="urgent_support">Urgent Assistance</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Subject</label>
                  <input
                    type="text"
                    value={careSubject}
                    onChange={(e) => setCareSubject(e.target.value)}
                    placeholder="Brief summary of your issue or feedback"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Message</label>
                  <textarea
                    rows={3}
                    value={careMessage}
                    onChange={(e) => setCareMessage(e.target.value)}
                    placeholder="Provide details so our team can assist you..."
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold cursor-pointer"
                >
                  Send to Customer Care
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Clean, Well-Arranged iOS Website Footer (No additional physical address) */}
      <footer className="bg-[#FAF9F5] text-slate-700 border-t border-stone-300/80 py-10 px-4 sm:px-6 lg:px-8 relative">
        <div className="max-w-7xl mx-auto flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            {/* Column 1: Brand Identity */}
            <div className="space-y-1.5">
              <span className="font-extrabold text-base tracking-tight text-[#122B23]">
                NairaHelp
              </span>
              <p className="text-xs text-slate-600 max-w-xs leading-relaxed">
                Nigeria's verified local-services marketplace and Naira financial utility with 100% Paystack Escrow protection.
              </p>
            </div>

            {/* Column 2: Customer Care & Support */}
            <div className="space-y-1 text-xs">
              <h4 className="font-semibold text-[#122B23]">
                Customer Care & Support
              </h4>
              <p className="text-slate-600">
                Phone: <strong className="font-mono text-slate-900">{globalSettings.supportPhone || '08147935723'}</strong>
              </p>
              <p className="text-slate-600">
                Email: <strong className="font-mono text-slate-900">{globalSettings.supportEmail || 'vicadosmart22@gmail.com'}</strong>
              </p>
            </div>

            {/* Column 3: Support Action & Connection Status */}
            <div className="flex flex-col sm:flex-row md:flex-col items-start md:items-end justify-between gap-2.5">
              <button
                type="button"
                onClick={() => setCareModalOpen(true)}
                className="min-h-[38px] px-4 py-2 bg-[#E4E0D5] hover:bg-[#D8D3C5] text-[#122B23] rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ios-press"
              >
                <MessageSquarePlus className="w-3.5 h-3.5 text-[#9A5B25]" />
                <span>Customer Care & Feedback</span>
              </button>

              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isOnline ? 'bg-emerald-600' : 'bg-rose-500'
                  }`}
                />
                <span>Status: {isOnline ? 'Online' : 'Offline'}</span>
              </div>
            </div>
          </div>

          {/* Bottom Copyright Divider */}
          <div className="pt-5 border-t border-stone-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <span>&copy; {new Date().getFullYear()} NairaHelp. All rights reserved.</span>
            <span>Secured by Paystack Escrow & NIN Verification</span>
          </div>
        </div>

        {/* Hidden 30% Opacity Shield Icon 🛡️ in Bottom-Right Corner (3 clicks quickly OR 3-sec long press) */}
        <button
          type="button"
          onClick={handleFooterShieldClick}
          onMouseDown={handleFooterShieldPressStart}
          onMouseUp={handleFooterShieldPressEnd}
          onMouseLeave={handleFooterShieldPressEnd}
          onTouchStart={handleFooterShieldPressStart}
          onTouchEnd={handleFooterShieldPressEnd}
          className="fixed bottom-3 right-3 z-30 opacity-30 hover:opacity-40 transition-opacity select-none cursor-default text-base p-1.5"
          aria-label="Security Shield"
        >
          🛡️
        </button>
      </footer>
    </div>
  );
}
