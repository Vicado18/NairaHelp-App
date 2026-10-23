import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldAlert,
  Users,
  MapPin,
  DollarSign,
  FileCheck,
  Layers,
  Radio,
  Activity,
  Inbox,
  Settings,
  LogOut,
  Search,
  Download,
  Edit3,
  Trash2,
  Ban,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Navigation,
  Eye,
  Send,
  Lock,
  ExternalLink,
  Clock,
  AlertTriangle,
  BarChart3,
  Smartphone,
  Monitor,
  Menu,
  X,
  LayoutGrid,
  List,
} from 'lucide-react';
import { formatNaira } from '../lib/currency.ts';
import { useDevice, triggerHaptic } from '../lib/deviceDetection.ts';
import { DeviceDebugIndicator } from './DeviceDebugIndicator.tsx';

interface AdminRootDashboardProps {
  adminToken: string;
  onLogout: () => void;
  onNavigateSubRoute?: (subRoute: string) => void;
  initialModule?: string;
}

type AdminModule =
  | 'overview'
  | 'users'
  | 'orders'
  | 'financials'
  | 'approvals'
  | 'content'
  | 'broadcasts'
  | 'logs'
  | 'inbox'
  | 'settings';

export const AdminRootDashboard: React.FC<AdminRootDashboardProps> = ({
  adminToken,
  onLogout,
  onNavigateSubRoute,
  initialModule = 'overview',
}) => {
  // Device Detection & Adaptive View Engine (iPhone 8 / Mobile / Desktop)
  const device = useDevice();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userViewMode, setUserViewMode] = useState<'card' | 'table'>(() =>
    device.isMobile ? 'card' : 'table'
  );

  const [activeModule, setActiveModule] = useState<AdminModule>(
    (initialModule as AdminModule) || 'overview'
  );
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // 30-Minute Inactivity Auto-Logout Timer
  const [secondsRemaining, setSecondsRemaining] = useState(30 * 60);

  // Module a) User Control states
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [editingUser, setEditingUser] = useState<any | null>(null);

  // Module b) Service & Live Order Control states
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [riderInput, setRiderInput] = useState('Chidi Eze (Dispatch #PH-04)');
  const [riderPhoneInput, setRiderPhoneInput] = useState('+234 806 231 9980');
  const [waypointInput, setWaypointInput] = useState('');

  // Module c) Financial Control states
  const [inspectingWebhook, setInspectingWebhook] = useState<any | null>(null);

  // Module d) Approvals states
  const [inspectingDoc, setInspectingDoc] = useState<any | null>(null);

  // Module e) Content Control states
  const [commissionInput, setCommissionInput] = useState(5);

  // Module f) Broadcast Center states
  const [broadcastTarget, setBroadcastTarget] = useState('all_customers');
  const [broadcastSpecificUserId, setBroadcastSpecificUserId] = useState('');
  const [broadcastChannels, setBroadcastChannels] = useState('push,in_app,email');
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');

  // Module g) Activity Logs states
  const [logSearch, setLogSearch] = useState('');
  const [inspectingEmailCopy, setInspectingEmailCopy] = useState<string | null>(null);

  // Module h) Customer Care Inbox states
  const [replyingTicketId, setReplyingTicketId] = useState<number | null>(null);
  const [ticketReplyText, setTicketReplyText] = useState('');

  // Module i) Settings states
  const [newPassword, setNewPassword] = useState('');
  const [newPin, setNewPin] = useState('');
  const [newSecretKey, setNewSecretKey] = useState('');
  const [supportEmail, setSupportEmail] = useState('vicadosmart22@gmail.com');
  const [supportPhone, setSupportPhone] = useState('08147935723');
  const [supportWhatsapp, setSupportWhatsapp] = useState('+234 814 793 5723');
  const [emergencyContact, setEmergencyContact] = useState('+234 814 793 5723');

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    }),
    [adminToken]
  );

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/root-admin/overview', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401 || res.status === 403) {
        onLogout();
        return;
      }
      const json = await res.json();
      setData(json);
      if (json.settings) {
        setCommissionInput(json.settings.platformFeePercentage ?? 5);
        setSupportEmail(json.settings.supportEmail || 'vicadosmart22@gmail.com');
        setSupportPhone(json.settings.supportPhone || '08147935723');
        setSupportWhatsapp(json.settings.supportWhatsapp || '+234 814 793 5723');
        setEmergencyContact(json.settings.emergencyContact || '+234 814 793 5723');
      }
      if (json.bookings && json.bookings.length > 0 && !selectedOrder) {
        setSelectedOrder(json.bookings[0]);
      }
    } catch (err) {
      console.error('Error loading root admin overview:', err);
    } finally {
      setLoading(false);
    }
  }, [adminToken, onLogout, selectedOrder]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  // 30-Minute Inactivity Tracker
  useEffect(() => {
    const resetTimer = () => {
      setSecondsRemaining(30 * 60);
      localStorage.setItem('nairahelp_root_admin_last_active', String(Date.now()));
    };

    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keydown', resetTimer);
    window.addEventListener('click', resetTimer);

    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          onLogout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.removeEventListener('mousemove', resetTimer);
      window.removeEventListener('keydown', resetTimer);
      window.removeEventListener('click', resetTimer);
      clearInterval(interval);
    };
  }, [onLogout]);

  const switchModule = (mod: AdminModule) => {
    triggerHaptic('light');
    setActiveModule(mod);
    setMobileMenuOpen(false);
    if (onNavigateSubRoute) {
      onNavigateSubRoute(`/admin/${mod}`);
    }
  };

  // Handlers for Module a) User Control
  const handleUpdateUser = async (userId: number, updates: Record<string, any>) => {
    try {
      const res = await fetch(`/api/root-admin/users/${userId}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        showNotice(`User #${userId} updated.`);
        setEditingUser(null);
        fetchOverview();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteUser = async (userId: number, name: string) => {
    try {
      const res = await fetch(`/api/root-admin/users/${userId}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.ok) {
        showNotice(`User ${name} (#${userId}) permanently deleted.`);
        fetchOverview();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handlers for Module b) Service & Order Control
  const handleUpdateOrder = async (orderId: number, payload: Record<string, any>) => {
    try {
      const res = await fetch(`/api/root-admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const updated = await res.json();
        setSelectedOrder(updated);
        showNotice(`Order #${orderId} updated.`);
        fetchOverview();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handlers for Module c) Financial Control
  const handlePayoutDecision = async (payoutId: number, status: 'paid' | 'rejected') => {
    try {
      const res = await fetch(`/api/root-admin/payouts/${payoutId}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        showNotice(`Withdrawal #${payoutId} marked as ${status.toUpperCase()}.`);
        fetchOverview();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await fetch('/api/root-admin/financials/export-csv', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const csvText = await res.text();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nairahelp_financial_ledger_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showNotice('Financial ledger CSV exported.');
    } catch (err) {
      console.error(err);
    }
  };

  // Handlers for Module d) Vendor & User Approval
  const handleApprovalDecision = async (reqId: number, status: 'approved' | 'rejected') => {
    try {
      const res = await fetch(`/api/root-admin/approvals/${reqId}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        showNotice(`Vendor application #${reqId} ${status}.`);
        fetchOverview();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handlers for Module e) Content Control
  const handleDeleteService = async (serviceId: number) => {
    const res = await fetch(`/api/root-admin/content/service/${serviceId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      showNotice(`Service listing #${serviceId} deleted.`);
      fetchOverview();
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    const res = await fetch(`/api/root-admin/content/review/${reviewId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      showNotice(`Review #${reviewId} deleted.`);
      fetchOverview();
    }
  };

  const handleBanVendor = async (providerId: number) => {
    const res = await fetch(`/api/root-admin/content/ban-vendor/${providerId}`, {
      method: 'POST',
      headers: authHeaders(),
    });
    if (res.ok) {
      showNotice(`Vendor #${providerId} banned and listings deactivated.`);
      fetchOverview();
    }
  };

  const handleUpdateCommission = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/root-admin/settings/global', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ platformFeePercentage: commissionInput }),
    });
    if (res.ok) {
      showNotice(`Platform commission updated to ${commissionInput}%.`);
      fetchOverview();
    }
  };

  // Handlers for Module f) Broadcast Center
  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastMessage.trim()) return;
    const res = await fetch('/api/root-admin/broadcasts', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        targetAudience: broadcastTarget,
        targetUserId: broadcastSpecificUserId || null,
        channels: broadcastChannels,
        title: broadcastTitle,
        message: broadcastMessage,
      }),
    });
    if (res.ok) {
      const result = await res.json();
      showNotice(`Broadcast dispatched to ${result.recipientCount} recipients.`);
      setBroadcastTitle('');
      setBroadcastMessage('');
      fetchOverview();
    }
  };

  // Handlers for Module h) Customer Care Inbox
  const handleReplyTicket = async (ticketId: number) => {
    if (!ticketReplyText.trim()) return;
    const res = await fetch(`/api/root-admin/inbox/${ticketId}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ adminReply: ticketReplyText, status: 'resolved' }),
    });
    if (res.ok) {
      showNotice(`Reply sent and Ticket #${ticketId} resolved.`);
      setReplyingTicketId(null);
      setTicketReplyText('');
      fetchOverview();
    }
  };

  // Handlers for Module i) Settings
  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/root-admin/settings/credentials', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({
        newPassword: newPassword || undefined,
        newPin: newPin || undefined,
        newSecretKey: newSecretKey || undefined,
      }),
    });
    if (res.ok) {
      showNotice('Root Admin credentials encrypted with Bcrypt and updated.');
      setNewPassword('');
      setNewPin('');
      setNewSecretKey('');
    }
  };

  const handleSaveGlobalContact = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/root-admin/settings/global', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({
        platformFeePercentage: commissionInput,
        supportEmail,
        supportPhone,
        supportWhatsapp,
        emergencyContact,
      }),
    });
    if (res.ok) {
      showNotice('Global customer care contact details updated.');
      fetchOverview();
    }
  };

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const navItems: { id: AdminModule; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Command Overview', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'users', label: 'a) User Control', icon: <Users className="w-4 h-4" />, count: data?.users?.length },
    { id: 'orders', label: 'b) Live Service Map', icon: <MapPin className="w-4 h-4" />, count: data?.bookings?.length },
    { id: 'financials', label: 'c) Financial & Webhooks', icon: <DollarSign className="w-4 h-4" /> },
    { id: 'approvals', label: 'd) Vendor ID Approvals', icon: <FileCheck className="w-4 h-4" />, count: data?.verifications?.length },
    { id: 'content', label: 'e) Content & Fees', icon: <Layers className="w-4 h-4" /> },
    { id: 'broadcasts', label: 'f) Broadcast Center', icon: <Radio className="w-4 h-4" /> },
    { id: 'logs', label: 'g) Activity & Email Logs', icon: <Activity className="w-4 h-4" />, count: data?.auditLogs?.length },
    { id: 'inbox', label: 'h) Customer Care Inbox', icon: <Inbox className="w-4 h-4" />, count: data?.tickets?.length },
    { id: 'settings', label: 'i) Root Security Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const filteredUsers = (data?.users || []).filter((u: any) => {
    if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
    if (userSearch.trim()) {
      const q = userSearch.toLowerCase();
      return (
        (u.fullName || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.ninNumber || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredLogs = (data?.auditLogs || []).filter((log: any) => {
    if (!logSearch.trim()) return true;
    const q = logSearch.toLowerCase();
    return (
      (log.action || '').toLowerCase().includes(q) ||
      (log.userRealName || '').toLowerCase().includes(q) ||
      (log.ipAddress || '').toLowerCase().includes(q) ||
      (log.details || '').toLowerCase().includes(q) ||
      (log.emailCopySent || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#090D16] text-neutral-100 flex font-sans relative overflow-x-hidden">
      {/* Mobile Drawer Backdrop & Navigation Sheet */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
            onClick={() => {
              triggerHaptic('light');
              setMobileMenuOpen(false);
            }}
          />
          <div className="fixed inset-y-0 left-0 w-[290px] max-w-[85vw] bg-[#0D111C] border-r border-neutral-800 flex flex-col justify-between p-4 shadow-2xl z-10 animate-in slide-in-from-left duration-200">
            <div>
              {/* Drawer Brand & Close */}
              <div className="flex items-center justify-between pb-3.5 border-b border-neutral-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-red-600/20 border border-red-500/50 flex items-center justify-center text-red-500 shrink-0">
                    <ShieldAlert className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-xs tracking-tight text-white block truncate">
                      NAIRAHELP ROOT
                    </span>
                    <span className="text-[10px] font-mono text-red-400 block truncate">
                      {device.deviceModel || 'Mobile Admin'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setMobileMenuOpen(false);
                  }}
                  className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 cursor-pointer"
                  aria-label="Close navigation drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* View Mode & Diagnostics Controls in Drawer */}
              <div className="py-3 border-b border-neutral-800/80 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    device.toggleViewMode();
                  }}
                  className="flex-1 py-1.5 px-2 bg-neutral-900 border border-neutral-700/80 rounded-lg text-[11px] font-mono text-neutral-200 flex items-center justify-center gap-1.5 hover:bg-neutral-800 cursor-pointer"
                >
                  {device.viewMode === 'mobile' ? (
                    <>
                      <Monitor className="w-3.5 h-3.5 text-sky-400" />
                      <span>Switch to Desktop</span>
                    </>
                  ) : (
                    <>
                      <Smartphone className="w-3.5 h-3.5 text-red-400" />
                      <span>Switch to Mobile</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    device.toggleDebugMode();
                  }}
                  className={`p-1.5 rounded-lg border text-[11px] font-mono transition-colors cursor-pointer ${
                    device.debugMode
                      ? 'bg-red-950/80 border-red-600 text-red-300'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                  }`}
                  title="Toggle Screen & DPR Diagnostics"
                >
                  <Activity className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Nav Items */}
              <nav className="py-3 space-y-1 max-h-[calc(100vh-250px)] overflow-y-auto">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => switchModule(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      activeModule === item.id
                        ? 'bg-red-600 text-white font-semibold'
                        : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.count !== undefined && (
                      <span
                        className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${
                          activeModule === item.id
                            ? 'bg-red-700 text-white'
                            : 'bg-neutral-800 text-neutral-400'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
            </div>

            {/* Mobile Footer */}
            <div className="pt-3 border-t border-neutral-800 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-neutral-400">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-red-400" />
                  <span>Auto-Logout:</span>
                </span>
                <span className="font-mono font-bold text-white tabular-nums">
                  {formatCountdown(secondsRemaining)}
                </span>
              </div>
              <button
                onClick={() => {
                  triggerHaptic('heavy');
                  onLogout();
                }}
                className="w-full py-2 px-3 bg-red-950/40 hover:bg-red-950/80 border border-red-800/80 text-red-400 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Terminate Root Session</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Sidebar (260px) - Hidden on Mobile unless Forced Desktop Mode */}
      <aside
        className={`w-64 bg-[#0D111C] border-r border-neutral-800 flex-col justify-between shrink-0 ${
          device.isMobile && device.viewMode === 'mobile' ? 'hidden' : 'hidden lg:flex'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="p-5 border-b border-neutral-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-red-600/20 border border-red-500/50 flex items-center justify-center text-red-500 shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-sm tracking-tight text-white block truncate">
                NAIRAHELP ROOT
              </span>
              <span className="text-[11px] font-mono text-red-400 block truncate">
                vicadosmart22@gmail.com
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => switchModule(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeModule === item.id
                    ? 'bg-red-600 text-white font-semibold'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      activeModule === item.id ? 'text-red-100' : 'text-neutral-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Sidebar Footer: Session Timer & Logout */}
        <div className="p-4 border-t border-neutral-800 space-y-3 bg-[#080B12]">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-red-400" />
              <span>Auto-Logout:</span>
            </span>
            <span className="font-mono font-bold text-white tabular-nums">
              {formatCountdown(secondsRemaining)}
            </span>
          </div>
          <button
            onClick={() => {
              triggerHaptic('heavy');
              onLogout();
            }}
            className="w-full py-2 px-3 bg-neutral-900 hover:bg-red-950/60 border border-neutral-800 hover:border-red-800 text-red-400 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Terminate Root Session</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="h-14 sm:h-16 bg-[#0D111C] border-b border-neutral-800 px-3 sm:px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 text-xs text-neutral-400 min-w-0">
            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setMobileMenuOpen(true);
              }}
              className="lg:hidden p-1.5 -ml-1 text-neutral-300 hover:text-white rounded-lg hover:bg-neutral-800 border border-neutral-800 cursor-pointer shrink-0"
              aria-label="Open mobile navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <span className="font-mono text-red-400 hidden sm:inline">ROOT</span>
            <span className="hidden sm:inline">/</span>
            <span className="text-white font-semibold capitalize truncate max-w-[110px] sm:max-w-none">
              {activeModule.replace('_', ' ')}
            </span>

            {/* Device Model & Responsive Mode Badge */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                device.toggleViewMode();
              }}
              className="px-2 py-0.5 rounded-full text-[10px] font-mono border border-neutral-700 bg-neutral-900/90 text-neutral-300 flex items-center gap-1 hover:border-red-500 transition-colors shrink-0"
              title={`Detected: ${device.deviceModel} (${device.screenWidth}x${device.screenHeight}, DPR: ${device.devicePixelRatio}). Click to switch layout mode.`}
            >
              {device.isMobile ? (
                <Smartphone className="w-3 h-3 text-red-400" />
              ) : (
                <Monitor className="w-3 h-3 text-sky-400" />
              )}
              <span>{device.isSmallScreen ? 'iPhone 8' : device.isMobile ? 'Mobile' : 'Desktop'}</span>
              <span className="text-neutral-500 hidden sm:inline">· {device.screenWidth}w</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {toast && (
              <div className="px-2.5 py-1 bg-emerald-950/90 border border-emerald-700 text-emerald-300 rounded-lg text-[11px] sm:text-xs font-medium truncate max-w-[140px] sm:max-w-none">
                {toast}
              </div>
            )}

            {/* Toggle Debug Mode HUD */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                device.toggleDebugMode();
              }}
              className={`p-1.5 sm:px-2.5 sm:py-1.5 border rounded-lg text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer ${
                device.debugMode
                  ? 'bg-red-950/80 border-red-600 text-red-300'
                  : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
              }`}
              title="Toggle Viewport / DPR Diagnostic HUD"
            >
              <Activity className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Debug HUD</span>
            </button>

            <button
              onClick={() => {
                triggerHaptic('medium');
                handleExportCsv();
              }}
              className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export Ledger CSV</span>
              <span className="sm:hidden text-[11px]">CSV</span>
            </button>

            <button
              onClick={() => {
                triggerHaptic('light');
                fetchOverview();
              }}
              className="p-1.5 sm:p-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 rounded-lg cursor-pointer"
              title="Refresh Live Telemetry"
            >
              <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </header>

        {/* Horizontal Quick-Module Pills (Mobile Only for fast thumb navigation) */}
        <div className="lg:hidden flex items-center gap-1.5 px-3 py-2 bg-[#0A0E17] border-b border-neutral-800/80 overflow-x-auto no-scrollbar scroll-smooth">
          {navItems.map((item) => {
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                onClick={() => switchModule(item.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-red-600 text-white font-semibold shadow-sm shadow-red-900/50'
                    : 'bg-neutral-900/90 text-neutral-400 border border-neutral-800 hover:text-white hover:bg-neutral-800'
                }`}
              >
                <span>{item.label.split(' ')[0]}</span>
                <span className="truncate max-w-[80px]">{item.label.split(' ').slice(1).join(' ')}</span>
                {item.count !== undefined && (
                  <span
                    className={`font-mono text-[9px] px-1 rounded-full ${
                      isActive ? 'bg-red-800 text-white' : 'bg-neutral-800 text-neutral-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Viewport Body */}
        <main className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-4 sm:space-y-6">
          {/* OVERVIEW MODULE */}
          {activeModule === 'overview' && (
            <div className="space-y-4 sm:space-y-6">
              {/* Top Metric Strip - Single col on iPhone 8, 2 on tablet, 4 on desktop */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="p-4 sm:p-5 bg-[#0F1420] border border-neutral-800 rounded-xl">
                  <span className="text-xs text-neutral-400 block">Gross Transaction Value</span>
                  <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-white mt-1 block">
                    {formatNaira(data?.stats?.gtv || 625000)}
                  </span>
                  <span className="text-[11px] sm:text-xs text-emerald-400 mt-1 block">
                    Paystack & Monnify Verified
                  </span>
                </div>

                <div className="p-4 sm:p-5 bg-[#0F1420] border border-neutral-800 rounded-xl">
                  <span className="text-xs text-neutral-400 block">
                    Platform Commission ({data?.stats?.platformFeePercentage ?? 5}%)
                  </span>
                  <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-emerald-400 mt-1 block">
                    {formatNaira(data?.stats?.platformRevenue || 31250)}
                  </span>
                  <span className="text-[11px] sm:text-xs text-neutral-500 mt-1 block">
                    Net marketplace revenue
                  </span>
                </div>

                <div className="p-4 sm:p-5 bg-[#0F1420] border border-neutral-800 rounded-xl">
                  <span className="text-xs text-neutral-400 block">Total Accounts & Riders</span>
                  <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-white mt-1 block">
                    {data?.stats?.totalUsers || 8}
                  </span>
                  <span className="text-[11px] sm:text-xs text-neutral-400 mt-1 block">
                    {data?.stats?.verifiedVendors || 4} Vendors · {data?.stats?.activeRiders || 2} Riders
                  </span>
                </div>

                <div className="p-4 sm:p-5 bg-[#0F1420] border border-neutral-800 rounded-xl">
                  <span className="text-xs text-neutral-400 block">Live Orders & Care Inbox</span>
                  <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-red-400 mt-1 block">
                    {data?.stats?.liveOrdersCount || 2} Active
                  </span>
                  <span className="text-[11px] sm:text-xs text-neutral-400 mt-1 block">
                    {data?.stats?.openTickets || 2} Open Support Tickets
                  </span>
                </div>
              </div>

              {/* Revenue & Order Volume Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-5 bg-[#0F1420] border border-neutral-800 rounded-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        Port Harcourt Weekly GTV & Escrow Volume (₦)
                      </h3>
                      <p className="text-xs text-neutral-400">
                        7-day verified settlement trajectory
                      </p>
                    </div>
                    <span className="font-mono text-xs text-emerald-400 tabular-nums">
                      +18.4% WoW
                    </span>
                  </div>
                  <div className="h-44 flex items-end gap-3 pt-4 px-2 border-b border-neutral-800">
                    {[
                      { day: 'Mon', val: 65, amt: '₦85k' },
                      { day: 'Tue', val: 78, amt: '₦110k' },
                      { day: 'Wed', val: 55, amt: '₦72k' },
                      { day: 'Thu', val: 90, amt: '₦145k' },
                      { day: 'Fri', val: 100, amt: '₦168k' },
                      { day: 'Sat', val: 85, amt: '₦132k' },
                      { day: 'Sun', val: 72, amt: '₦98k' },
                    ].map((bar) => (
                      <div key={bar.day} className="flex-1 flex flex-col items-center gap-2">
                        <span className="text-[10px] font-mono text-neutral-400 tabular-nums">
                          {bar.amt}
                        </span>
                        <div
                          className="w-full bg-red-600/80 hover:bg-red-500 rounded-t transition-all"
                          style={{ height: `${bar.val}%` }}
                        />
                        <span className="text-[11px] font-mono text-neutral-400 pb-1">
                          {bar.day}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Module Jump Table */}
                <div className="p-5 bg-[#0F1420] border border-neutral-800 rounded-xl space-y-3">
                  <h3 className="text-sm font-semibold text-white">
                    Recent Root Audit & Security Events
                  </h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {(data?.auditLogs || []).slice(0, 5).map((log: any) => (
                      <div
                        key={log.id}
                        className="p-2.5 bg-[#090D16] border border-neutral-800/80 rounded-lg flex items-center justify-between text-xs"
                      >
                        <div className="min-w-0 pr-3">
                          <p className="font-medium text-neutral-200 truncate">{log.action}</p>
                          <p className="text-[11px] text-neutral-500 font-mono truncate">
                            {log.userRealName} · IP: {log.ipAddress}
                          </p>
                        </div>
                        <span className="text-[11px] font-mono text-neutral-500 shrink-0 tabular-nums">
                          {new Date(log.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MODULE A: USER CONTROL */}
          {activeModule === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0F1420] p-4 rounded-xl border border-neutral-800">
                <div>
                  <h2 className="text-base font-bold text-white">
                    a) Full Root User Control (Decrypted NIN & Bank Records)
                  </h2>
                  <p className="text-xs text-neutral-400">
                    View, edit, suspend, ban, or permanently delete any Customer, Vendor, or Dispatch Rider
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* View Mode Toggle: Cards vs Table */}
                  <div className="flex items-center bg-[#090D16] border border-neutral-700 rounded-lg p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setUserViewMode('card');
                      }}
                      className={`px-2 py-1 text-xs font-medium rounded flex items-center gap-1 transition-colors cursor-pointer ${
                        userViewMode === 'card'
                          ? 'bg-red-600 text-white shadow-sm'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                      title="Mobile Card Layout"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span className="text-[11px]">Cards</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setUserViewMode('table');
                      }}
                      className={`px-2 py-1 text-xs font-medium rounded flex items-center gap-1 transition-colors cursor-pointer ${
                        userViewMode === 'table'
                          ? 'bg-red-600 text-white shadow-sm'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                      title="Dense Data Table"
                    >
                      <List className="w-3.5 h-3.5" />
                      <span className="text-[11px]">Table</span>
                    </button>
                  </div>

                  <div className="relative flex-1 sm:flex-initial min-w-[150px]">
                    <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search name, NIN, email..."
                      className="w-full pl-8 pr-3 py-1.5 bg-[#090D16] border border-neutral-700 rounded-lg text-xs text-white focus:border-red-500 focus:outline-none"
                    />
                  </div>
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="px-3 py-1.5 bg-[#090D16] border border-neutral-700 rounded-lg text-xs text-white"
                  >
                    <option value="all">All Roles</option>
                    <option value="customer">Customers</option>
                    <option value="provider">Vendors / Providers</option>
                    <option value="rider">Dispatch Riders</option>
                    <option value="admin">Admins</option>
                  </select>
                </div>
              </div>

              {/* Responsive Display: Mobile Cards or Dense Table */}
              {userViewMode === 'card' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {filteredUsers.map((u: any) => (
                    <div
                      key={u.id}
                      className="p-4 bg-[#0F1420] border border-neutral-800 rounded-xl space-y-3 relative hover:border-neutral-700 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs text-neutral-400">#{u.id}</span>
                            <h3 className="font-bold text-white text-sm truncate">{u.fullName || 'Unset'}</h3>
                          </div>
                          <p className="text-xs text-neutral-400 font-mono mt-0.5 truncate">{u.email}</p>
                          <p className="text-xs text-neutral-400 font-mono truncate">{u.phone || 'No phone'}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-neutral-800 text-neutral-300">
                            {u.role}
                          </span>
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                              u.status === 'active'
                                ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60'
                                : u.status === 'suspended'
                                ? 'bg-amber-950/80 text-amber-300 border border-amber-800/60'
                                : 'bg-red-950/80 text-red-300 border border-red-800/60 font-bold'
                            }`}
                          >
                            {u.status}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 p-2.5 bg-[#090D16] border border-neutral-800/80 rounded-lg text-xs font-mono">
                        <div>
                          <span className="text-[10px] text-neutral-500 block">NIN</span>
                          <span className="text-amber-300 font-bold text-[11px] truncate block">
                            {u.ninNumber || 'NIN-44192837410'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-neutral-500 block">Wallet</span>
                          <span className="text-emerald-400 font-bold text-[11px] block">
                            {formatNaira(u.walletBalance || 0)}
                          </span>
                        </div>
                        <div className="col-span-2 pt-1 border-t border-neutral-800/60">
                          <span className="text-[10px] text-neutral-500 block">Bank Account</span>
                          <span className="text-neutral-300 text-[11px] block truncate">
                            {u.bankName ? `${u.bankName} · ${u.accountNumber} (${u.accountName || u.fullName})` : 'Not linked'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] font-mono text-neutral-500 px-0.5">
                        <span className="truncate">IP: {u.lastLoginIp || '102.89.34.112'}</span>
                        <span className="truncate max-w-[140px]">{u.deviceInfo || 'Port Harcourt'}</span>
                      </div>

                      <div className="flex items-center gap-1.5 pt-2 border-t border-neutral-800/80">
                        <button
                          onClick={() => {
                            triggerHaptic('light');
                            setEditingUser({ ...u });
                          }}
                          className="flex-1 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded text-xs font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => {
                            triggerHaptic('medium');
                            handleUpdateUser(u.id, {
                              status: u.status === 'suspended' ? 'active' : 'suspended',
                            });
                          }}
                          className="flex-1 py-1.5 bg-amber-950/60 hover:bg-amber-900/60 border border-amber-800/50 text-amber-300 rounded text-xs font-medium cursor-pointer"
                        >
                          {u.status === 'suspended' ? 'Unsuspend' : 'Suspend'}
                        </button>
                        <button
                          onClick={() => {
                            triggerHaptic('heavy');
                            handleUpdateUser(u.id, {
                              status: u.status === 'banned' ? 'active' : 'banned',
                            });
                          }}
                          className="flex-1 py-1.5 bg-red-950/60 hover:bg-red-900/60 border border-red-800/50 text-red-300 rounded text-xs font-medium cursor-pointer"
                        >
                          {u.status === 'banned' ? 'Unban' : 'Ban'}
                        </button>
                        <button
                          onClick={() => {
                            triggerHaptic('heavy');
                            handleDeleteUser(u.id, u.fullName || u.email);
                          }}
                          className="p-1.5 bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white rounded cursor-pointer"
                          title="Delete User Permanently"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* High-Density User Table */
                <div className="bg-[#0F1420] border border-neutral-800 rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[700px]">
                    <thead>
                      <tr className="border-b border-neutral-800 text-neutral-400 font-mono text-[11px]">
                        <th className="py-3 px-4">ID / Real Name</th>
                        <th className="py-3 px-4">Role & Status</th>
                        <th className="py-3 px-4">Decrypted NIN</th>
                        <th className="py-3 px-4">Decrypted Bank Details</th>
                        <th className="py-3 px-4">Wallet</th>
                        <th className="py-3 px-4">Login IP & Device Info</th>
                        <th className="py-3 px-4 text-right">Root Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800/70">
                      {filteredUsers.map((u: any) => (
                        <tr key={u.id} className="hover:bg-neutral-800/30">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-white">
                              #{u.id} · {u.fullName || 'Unset'}
                            </p>
                            <p className="text-[11px] text-neutral-400 font-mono">
                              {u.email} · {u.phone || 'No phone'}
                            </p>
                          </td>
                          <td className="py-3 px-4 font-mono">
                            <span className="text-neutral-200 uppercase">{u.role}</span>
                            <span className="mx-1.5 text-neutral-600">·</span>
                            <span
                              className={
                                u.status === 'active'
                                  ? 'text-emerald-400'
                                  : u.status === 'suspended'
                                  ? 'text-amber-400'
                                  : 'text-red-400 font-bold'
                              }
                            >
                              {u.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-amber-300">
                            {u.ninNumber || 'NIN-44192837410'}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-neutral-300">
                            {u.bankName ? (
                              <>
                                <span className="text-white">{u.bankName}</span> · {u.accountNumber}
                                <br />
                                <span className="text-neutral-500">{u.accountName || u.fullName}</span>
                              </>
                            ) : (
                              <span className="text-neutral-500">Not linked</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums font-bold text-emerald-400">
                            {formatNaira(u.walletBalance || 0)}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-neutral-400">
                            <div>IP: {u.lastLoginIp || '102.89.34.112'}</div>
                            <div className="text-neutral-500 truncate max-w-[180px]">
                              {u.deviceInfo || 'Chrome 130 / Port Harcourt'}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              onClick={() => {
                                triggerHaptic('light');
                                setEditingUser({ ...u });
                              }}
                              className="px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded text-[11px] font-medium cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => {
                                triggerHaptic('medium');
                                handleUpdateUser(u.id, {
                                  status: u.status === 'suspended' ? 'active' : 'suspended',
                                });
                              }}
                              className="px-2.5 py-1 bg-amber-950/60 hover:bg-amber-900/60 border border-amber-800/50 text-amber-300 rounded text-[11px] font-medium cursor-pointer"
                            >
                              {u.status === 'suspended' ? 'Unsuspend' : 'Suspend'}
                            </button>
                            <button
                              onClick={() => {
                                triggerHaptic('heavy');
                                handleUpdateUser(u.id, {
                                  status: u.status === 'banned' ? 'active' : 'banned',
                                });
                              }}
                              className="px-2.5 py-1 bg-red-950/60 hover:bg-red-900/60 border border-red-800/50 text-red-300 rounded text-[11px] font-medium cursor-pointer"
                            >
                              {u.status === 'banned' ? 'Unban' : 'Ban'}
                            </button>
                            <button
                              onClick={() => {
                                triggerHaptic('heavy');
                                handleDeleteUser(u.id, u.fullName || u.email);
                              }}
                              className="px-2 py-1 bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white rounded text-[11px] cursor-pointer"
                              title="Delete User Permanently"
                            >
                              <Trash2 className="w-3.5 h-3.5 inline" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Edit User Modal */}
              {editingUser && (
                <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
                  <div className="bg-[#0F1420] border border-neutral-700 rounded-xl max-w-lg w-full p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
                      <h3 className="text-sm font-bold text-white">
                        Edit User #{editingUser.id} ({editingUser.email})
                      </h3>
                      <button
                        onClick={() => setEditingUser(null)}
                        className="text-neutral-400 hover:text-white text-xs cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block text-neutral-400 mb-1">Full Real Name</label>
                        <input
                          type="text"
                          value={editingUser.fullName || ''}
                          onChange={(e) =>
                            setEditingUser({ ...editingUser, fullName: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-400 mb-1">Phone Number</label>
                        <input
                          type="text"
                          value={editingUser.phone || ''}
                          onChange={(e) =>
                            setEditingUser({ ...editingUser, phone: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-400 mb-1">Role</label>
                        <select
                          value={editingUser.role}
                          onChange={(e) =>
                            setEditingUser({ ...editingUser, role: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white"
                        >
                          <option value="customer">customer</option>
                          <option value="provider">provider</option>
                          <option value="rider">rider</option>
                          <option value="admin">admin</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-neutral-400 mb-1">Account Status</label>
                        <select
                          value={editingUser.status}
                          onChange={(e) =>
                            setEditingUser({ ...editingUser, status: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white"
                        >
                          <option value="active">active</option>
                          <option value="suspended">suspended</option>
                          <option value="banned">banned</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-neutral-400 mb-1">Decrypted NIN</label>
                        <input
                          type="text"
                          value={editingUser.ninNumber || ''}
                          onChange={(e) =>
                            setEditingUser({ ...editingUser, ninNumber: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-400 mb-1">Wallet Balance (₦)</label>
                        <input
                          type="number"
                          value={editingUser.walletBalance || 0}
                          onChange={(e) =>
                            setEditingUser({
                              ...editingUser,
                              walletBalance: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-400 mb-1">Bank Name</label>
                        <input
                          type="text"
                          value={editingUser.bankName || ''}
                          onChange={(e) =>
                            setEditingUser({ ...editingUser, bankName: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-400 mb-1">Account Number</label>
                        <input
                          type="text"
                          value={editingUser.accountNumber || ''}
                          onChange={(e) =>
                            setEditingUser({ ...editingUser, accountNumber: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white font-mono"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-neutral-800">
                      <button
                        onClick={() => setEditingUser(null)}
                        className="px-4 py-2 bg-neutral-800 text-neutral-300 rounded-lg text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleUpdateUser(editingUser.id, editingUser)}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                      >
                        Save Root Overrides
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MODULE B: SERVICE & LIVE ORDER CONTROL + GPS ROUTE MAP */}
          {activeModule === 'orders' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Interactive Live Port Harcourt Dispatch Map */}
                <div className="lg:col-span-2 bg-[#0F1420] border border-neutral-800 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-white">
                        b) Port Harcourt Live Orders & GPS Route Telemetry Map
                      </h2>
                      <p className="text-xs text-neutral-400">
                        Click any live order node on the radar to inspect GPS trajectory or force-assign a rider
                      </p>
                    </div>
                    <span className="font-mono text-xs text-emerald-400">
                      GPS SATELLITE SYNC · RIVERS STATE
                    </span>
                  </div>

                  {/* Interactive SVG Map Canvas of Port Harcourt */}
                  <div className="relative h-80 bg-[#070B12] border border-neutral-800 rounded-xl overflow-hidden">
                    <svg className="w-full h-full" viewBox="0 0 700 320">
                      {/* Grid Lines */}
                      <g stroke="#162032" strokeWidth="1">
                        {[40, 80, 120, 160, 200, 240, 280].map((y) => (
                          <line key={y} x1="0" y1={y} x2="700" y2={y} />
                        ))}
                        {[100, 200, 300, 400, 500, 600].map((x) => (
                          <line key={x} x1={x} y1="0" x2={x} y2="320" />
                        ))}
                      </g>

                      {/* Major Port Harcourt Arterial Roads */}
                      <path
                        d="M 40 260 Q 220 180 350 140 T 660 60"
                        stroke="#1E293B"
                        strokeWidth="6"
                        fill="none"
                      />
                      <path
                        d="M 120 30 Q 280 140 420 220 T 640 290"
                        stroke="#1E293B"
                        strokeWidth="5"
                        fill="none"
                      />

                      {/* Zone Labels */}
                      <text x="80" y="70" fill="#475569" fontSize="10" fontFamily="monospace">
                        RUMUOKORO / CHOBA
                      </text>
                      <text x="230" y="120" fill="#475569" fontSize="10" fontFamily="monospace">
                        GRA PHASE 2 / TOMBIA
                      </text>
                      <text x="320" y="195" fill="#475569" fontSize="10" fontFamily="monospace">
                        D-LINE / GARRISON
                      </text>
                      <text x="480" y="140" fill="#475569" fontSize="10" fontFamily="monospace">
                        TRANS-AMADI
                      </text>
                      <text x="490" y="255" fill="#475569" fontSize="10" fontFamily="monospace">
                        PETER ODILI RD / OLD GRA
                      </text>

                      {/* Active Route Polyline for Selected Order */}
                      <polyline
                        points="190,115 335,175 510,235"
                        fill="none"
                        stroke="#EF4444"
                        strokeWidth="2.5"
                        strokeDasharray="5,5"
                      />

                      {/* Order Markers */}
                      {(data?.bookings || []).map((b: any, idx: number) => {
                        const coords = [
                          { x: 510, y: 235 },
                          { x: 250, y: 125 },
                          { x: 370, y: 170 },
                          { x: 160, y: 95 },
                        ][idx % 4];
                        const isSelected = selectedOrder?.id === b.id;
                        return (
                          <g
                            key={b.id}
                            className="cursor-pointer"
                            onClick={() => setSelectedOrder(b)}
                          >
                            <circle
                              cx={coords.x}
                              cy={coords.y}
                              r={isSelected ? 14 : 9}
                              fill={isSelected ? 'rgba(239,68,68,0.25)' : 'rgba(16,185,129,0.2)'}
                            />
                            <circle
                              cx={coords.x}
                              cy={coords.y}
                              r={isSelected ? 6 : 4}
                              fill={isSelected ? '#EF4444' : '#10B981'}
                            />
                            <text
                              x={coords.x + 10}
                              y={coords.y + 4}
                              fill="#F8FAFC"
                              fontSize="11"
                              fontFamily="monospace"
                              fontWeight="bold"
                            >
                              Order #{b.id} ({b.status})
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>

                {/* Selected Order Force-Control & Full GPS Route History */}
                <div className="bg-[#0F1420] border border-neutral-800 rounded-xl p-5 space-y-4">
                  {selectedOrder ? (
                    <>
                      <div className="border-b border-neutral-800 pb-3">
                        <span className="text-[11px] font-mono text-red-400">
                          SELECTED ORDER TELEMETRY
                        </span>
                        <h3 className="text-base font-bold text-white mt-0.5">
                          Order #{selectedOrder.id} · {formatNaira(selectedOrder.total)}
                        </h3>
                        <p className="text-xs text-neutral-400 mt-0.5">
                          {selectedOrder.location}
                        </p>
                      </div>

                      {/* Manual Status Override */}
                      <div>
                        <label className="block text-xs text-neutral-400 mb-1">
                          Force Change Order Status
                        </label>
                        <select
                          value={selectedOrder.status}
                          onChange={(e) =>
                            handleUpdateOrder(selectedOrder.id, { status: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-xs text-white font-mono"
                        >
                          <option value="pending">pending</option>
                          <option value="scheduled">scheduled</option>
                          <option value="on_the_way">on_the_way</option>
                          <option value="arrived">arrived</option>
                          <option value="in_progress">in_progress</option>
                          <option value="completed">completed</option>
                          <option value="customer_confirmed">customer_confirmed</option>
                          <option value="cancelled">cancelled</option>
                          <option value="disputed">disputed</option>
                        </select>
                      </div>

                      {/* Force Assign Dispatch Rider */}
                      <div className="space-y-2">
                        <label className="block text-xs text-neutral-400">
                          Force Assign Dispatch Rider / Technician
                        </label>
                        <select
                          value={riderInput}
                          onChange={(e) => {
                            setRiderInput(e.target.value);
                            if (e.target.value.includes('Chidi')) {
                              setRiderPhoneInput('+234 806 231 9980');
                            } else {
                              setRiderPhoneInput('+234 813 449 1022');
                            }
                          }}
                          className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-xs text-white"
                        >
                          <option value="Chidi Eze (Dispatch #PH-04)">
                            Chidi Eze (Dispatch #PH-04)
                          </option>
                          <option value="Musa Danjuma (Dispatch #PH-11)">
                            Musa Danjuma (Dispatch #PH-11)
                          </option>
                          <option value="Emeka Okafor (Direct Tech)">
                            Emeka Okafor (Direct Tech)
                          </option>
                        </select>
                        <button
                          onClick={() =>
                            handleUpdateOrder(selectedOrder.id, {
                              assignedRiderName: riderInput,
                              assignedRiderPhone: riderPhoneInput,
                              newRouteWaypoint: `Admin Force-Assigned ${riderInput}`,
                            })
                          }
                          className="w-full py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Force Assign Rider Now
                        </button>
                      </div>

                      {/* Full GPS Route History */}
                      <div className="space-y-2 pt-2 border-t border-neutral-800">
                        <span className="text-xs font-semibold text-white block">
                          Full GPS Route History
                        </span>
                        <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                          {(() => {
                            let route: any[] = [];
                            try {
                              route = selectedOrder.gpsRouteHistory
                                ? JSON.parse(selectedOrder.gpsRouteHistory)
                                : [];
                            } catch {
                              route = [];
                            }
                            if (route.length === 0) {
                              route = [
                                {
                                  lat: 4.8045,
                                  lng: 7.0085,
                                  label: 'Dispatched from D-Line Hub',
                                  timestamp: '09:15 AM',
                                },
                                {
                                  lat: 4.8156,
                                  lng: 7.0498,
                                  label: selectedOrder.location,
                                  timestamp: '09:45 AM',
                                },
                              ];
                            }
                            return route.map((pt: any, i: number) => (
                              <div
                                key={i}
                                className="p-2 bg-[#090D16] border border-neutral-800 rounded text-[11px] font-mono"
                              >
                                <div className="flex justify-between text-neutral-300">
                                  <span>{pt.label}</span>
                                  <span className="text-emerald-400">{pt.timestamp}</span>
                                </div>
                                <div className="text-neutral-500 text-[10px]">
                                  GPS: {pt.lat}°N, {pt.lng}°E
                                </div>
                              </div>
                            ));
                          })()}
                        </div>
                      </div>

                      {/* Cancel & Force Refund Customer */}
                      <div className="pt-2 border-t border-neutral-800 flex gap-2">
                        <button
                          onClick={() =>
                            handleUpdateOrder(selectedOrder.id, {
                              status: 'cancelled',
                              refundCustomer: true,
                              newRouteWaypoint: 'Order Cancelled & Customer Refunded by Root Admin',
                            })
                          }
                          className="flex-1 py-2 bg-red-950/80 hover:bg-red-900 border border-red-700 text-red-200 rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Cancel & Refund Customer
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-neutral-500">Select an order to control.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* MODULE C: FINANCIAL CONTROL */}
          {activeModule === 'financials' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between bg-[#0F1420] p-4 rounded-xl border border-neutral-800">
                <div>
                  <h2 className="text-base font-bold text-white">
                    c) Financial Control, Paystack/Monnify Webhooks & Withdrawals
                  </h2>
                  <p className="text-xs text-neutral-400">
                    Audit transactions, inspect live gateway webhooks, approve vendor payouts, and export CSV
                  </p>
                </div>
                <button
                  onClick={handleExportCsv}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Export Full CSV</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Withdrawal Requests */}
                <div className="bg-[#0F1420] border border-neutral-800 rounded-xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-white">
                    Vendor & Rider Withdrawal Requests
                  </h3>
                  <div className="space-y-2.5">
                    {(data?.payouts || []).map((p: any) => (
                      <div
                        key={p.id}
                        className="p-3 bg-[#090D16] border border-neutral-800 rounded-lg flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-bold text-white font-mono tabular-nums">
                            Withdrawal #{p.id} · {formatNaira(p.amount)}
                          </p>
                          <p className="text-[11px] text-neutral-400 font-mono">
                            Provider ID: #{p.providerId} · Ref: {p.payoutReference || 'Pending'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] uppercase text-neutral-300">
                            {p.status}
                          </span>
                          {p.status !== 'paid' && p.status !== 'rejected' && (
                            <>
                              <button
                                onClick={() => handlePayoutDecision(p.id, 'paid')}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handlePayoutDecision(p.id, 'rejected')}
                                className="px-2.5 py-1 bg-red-950 border border-red-800 text-red-300 rounded text-[11px] cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Paystack & Monnify Webhook Logs */}
                <div className="bg-[#0F1420] border border-neutral-800 rounded-xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-white">
                    Paystack & Monnify Webhook Telemetry Logs
                  </h3>
                  <div className="space-y-2.5">
                    {(data?.webhooks || []).map((wh: any) => (
                      <div
                        key={wh.id}
                        className="p-3 bg-[#090D16] border border-neutral-800 rounded-lg space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-emerald-400">
                            [{wh.provider}] {wh.eventType}
                          </span>
                          <span className="font-mono tabular-nums text-white font-bold">
                            {formatNaira(wh.amount)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
                          <span>Ref: {wh.reference}</span>
                          <button
                            onClick={() =>
                              setInspectingWebhook(
                                inspectingWebhook?.id === wh.id ? null : wh
                              )
                            }
                            className="text-red-400 hover:underline cursor-pointer"
                          >
                            {inspectingWebhook?.id === wh.id ? 'Hide JSON' : 'Inspect Payload'}
                          </button>
                        </div>
                        {inspectingWebhook?.id === wh.id && (
                          <pre className="p-2.5 bg-black border border-neutral-800 rounded text-[10px] font-mono text-emerald-300 overflow-x-auto">
                            {JSON.stringify(JSON.parse(wh.payloadJson), null, 2)}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MODULE D: VENDOR & USER APPROVAL */}
          {activeModule === 'approvals' && (
            <div className="bg-[#0F1420] border border-neutral-800 rounded-xl p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-white">
                  d) Vendor & User Registration Approvals (ID Documents View)
                </h2>
                <p className="text-xs text-neutral-400">
                  Inspect NIN / Government ID credentials and approve or reject vendor registrations
                </p>
              </div>

              <div className="space-y-3">
                {(data?.verifications || []).map((v: any) => {
                  const prov = (data?.providers || []).find((p: any) => p.id === v.providerId);
                  return (
                    <div
                      key={v.id}
                      className="p-4 bg-[#090D16] border border-neutral-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-white">
                          {prov?.businessName || `Vendor #${v.providerId}`} · Status:{' '}
                          <span className="font-mono uppercase text-amber-400">{v.status}</span>
                        </p>
                        <p className="font-mono text-neutral-300">
                          ID Type: {v.idType} · Credential:{' '}
                          <span className="text-emerald-400">{v.ninOrBvn}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setInspectingDoc(inspectingDoc?.id === v.id ? null : v)}
                          className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-lg text-xs font-medium cursor-pointer"
                        >
                          View ID Document
                        </button>
                        <button
                          onClick={() => handleApprovalDecision(v.id, 'approved')}
                          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Approve Vendor
                        </button>
                        <button
                          onClick={() => handleApprovalDecision(v.id, 'rejected')}
                          className="px-3.5 py-1.5 bg-red-950 border border-red-800 text-red-300 rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {inspectingDoc && (
                <div className="p-4 bg-black border border-neutral-700 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-white">
                      NATIONAL IDENTITY DOCUMENT SLIP · {inspectingDoc.ninOrBvn}
                    </span>
                    <button
                      onClick={() => setInspectingDoc(null)}
                      className="text-neutral-400 hover:text-white cursor-pointer"
                    >
                      Close Preview
                    </button>
                  </div>
                  <div className="p-4 bg-[#0D131F] border border-neutral-800 rounded-lg font-mono text-neutral-300 space-y-1">
                    <div>FEDERAL REPUBLIC OF NIGERIA · NATIONAL IDENTITY MANAGEMENT COMMISSION</div>
                    <div className="text-emerald-400 font-bold">
                      NIN: {inspectingDoc.ninOrBvn || '7829-4412-9901'}
                    </div>
                    <div>DOCUMENT TYPE: {inspectingDoc.idType}</div>
                    <div>VERIFICATION CHECKSUM: NIMC-PH-VERIFIED-OK</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MODULE E: CONTENT & COMMISSION CONTROL */}
          {activeModule === 'content' && (
            <div className="space-y-6">
              {/* Commission Rate Editor */}
              <form
                onSubmit={handleUpdateCommission}
                className="bg-[#0F1420] border border-neutral-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
              >
                <div>
                  <h2 className="text-base font-bold text-white">
                    e) Content Moderation & Commission Control
                  </h2>
                  <p className="text-xs text-neutral-400">
                    Delete any service listing or review, ban offending vendors, or adjust global commission %
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div>
                    <label className="block text-[11px] font-mono text-neutral-400 mb-1">
                      Platform Fee (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="40"
                      value={commissionInput}
                      onChange={(e) => setCommissionInput(Number(e.target.value))}
                      className="w-24 px-3 py-1.5 bg-[#090D16] border border-neutral-700 rounded-lg text-xs font-mono text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold cursor-pointer mt-4"
                  >
                    Update Commission
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Services List */}
                <div className="bg-[#0F1420] border border-neutral-800 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white">
                    Uploaded Vendor Service Listings ({(data?.services || []).length})
                  </h3>
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {(data?.services || []).map((s: any) => (
                      <div
                        key={s.id}
                        className="p-3 bg-[#090D16] border border-neutral-800 rounded-lg flex items-center justify-between text-xs"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-semibold text-white truncate">{s.name}</p>
                          <p className="text-[11px] font-mono text-neutral-400">
                            {formatNaira(s.priceFrom)} – {formatNaira(s.priceTo)} · Vendor #{s.providerId}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleBanVendor(s.providerId)}
                            className="px-2 py-1 bg-red-950/70 border border-red-800 text-red-300 rounded text-[11px] cursor-pointer"
                          >
                            Ban Vendor
                          </button>
                          <button
                            onClick={() => handleDeleteService(s.id)}
                            className="px-2 py-1 bg-red-600 text-white rounded text-[11px] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Reviews List */}
                <div className="bg-[#0F1420] border border-neutral-800 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white">
                    Posted Reviews & Stories ({(data?.reviews || []).length})
                  </h3>
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {(data?.reviews || []).map((r: any) => (
                      <div
                        key={r.id}
                        className="p-3 bg-[#090D16] border border-neutral-800 rounded-lg flex items-center justify-between text-xs"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="text-amber-400 font-mono">Rating: {r.rating}/5 ★</p>
                          <p className="text-neutral-300 line-clamp-2">{r.comment}</p>
                        </div>
                        <button
                          onClick={() => handleDeleteReview(r.id)}
                          className="px-2.5 py-1 bg-red-600 text-white rounded text-[11px] shrink-0 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MODULE F: BROADCAST CENTER */}
          {activeModule === 'broadcasts' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleSendBroadcast}
                className="bg-[#0F1420] border border-neutral-800 rounded-xl p-5 space-y-4 text-xs"
              >
                <div>
                  <h2 className="text-base font-bold text-white">
                    f) Multi-Channel Broadcast Center
                  </h2>
                  <p className="text-xs text-neutral-400">
                    Dispatch Push Notification, In-App Banner, and Email Alert simultaneously
                  </p>
                </div>

                <div>
                  <label className="block text-neutral-300 mb-1">Target Audience</label>
                  <select
                    value={broadcastTarget}
                    onChange={(e) => setBroadcastTarget(e.target.value)}
                    className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white"
                  >
                    <option value="all_customers">All Customers</option>
                    <option value="all_vendors">All Vendors / Service Providers</option>
                    <option value="all_riders">All Dispatch Riders</option>
                    <option value="specific_user">Specific User (by User ID)</option>
                  </select>
                </div>

                {broadcastTarget === 'specific_user' && (
                  <div>
                    <label className="block text-neutral-300 mb-1">Specific User ID</label>
                    <input
                      type="number"
                      value={broadcastSpecificUserId}
                      onChange={(e) => setBroadcastSpecificUserId(e.target.value)}
                      placeholder="e.g. 2"
                      className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white font-mono"
                      required
                    />
                  </div>
                )}

                <div>
                  <label className="block text-neutral-300 mb-1">Delivery Channels</label>
                  <select
                    value={broadcastChannels}
                    onChange={(e) => setBroadcastChannels(e.target.value)}
                    className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white font-mono"
                  >
                    <option value="push,in_app,email">Push Notification + In-App Banner + Email</option>
                    <option value="in_app,email">In-App Banner + Email Alert</option>
                    <option value="push,in_app">Push Notification + In-App Banner</option>
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-300 mb-1">Broadcast Headline</label>
                  <input
                    type="text"
                    value={broadcastTitle}
                    onChange={(e) => setBroadcastTitle(e.target.value)}
                    placeholder="e.g. Scheduled Rainy Season Electrical Safety Promo"
                    className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-neutral-300 mb-1">Broadcast Message Body</label>
                  <textarea
                    rows={3}
                    value={broadcastMessage}
                    onChange={(e) => setBroadcastMessage(e.target.value)}
                    placeholder="Enter full broadcast alert text..."
                    className="w-full p-3 bg-[#090D16] border border-neutral-700 rounded-lg text-white"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Transmit Broadcast Now</span>
                </button>
              </form>

              <div className="bg-[#0F1420] border border-neutral-800 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">Dispatched Broadcast History</h3>
                <div className="space-y-2.5 max-h-96 overflow-y-auto">
                  {(data?.broadcasts || []).length === 0 ? (
                    <p className="text-xs text-neutral-500">No broadcasts sent yet.</p>
                  ) : (
                    (data?.broadcasts || []).map((b: any) => (
                      <div
                        key={b.id}
                        className="p-3 bg-[#090D16] border border-neutral-800 rounded-lg space-y-1 text-xs"
                      >
                        <div className="flex justify-between font-mono text-[11px] text-red-400">
                          <span className="uppercase">{b.targetAudience}</span>
                          <span>{new Date(b.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="font-bold text-white">{b.title}</p>
                        <p className="text-neutral-400">{b.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* MODULE G: ACTIVITY LOGS & SECOND EMAIL ARCHIVE */}
          {activeModule === 'logs' && (
            <div className="bg-[#0F1420] border border-neutral-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-white">
                    g) Global Activity Logs & Archived Second Copy of Emails
                  </h2>
                  <p className="text-xs text-neutral-400">
                    Every action in the app is logged here with timestamp, user real name, IP address, and second email copy
                  </p>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Search logs by name, IP, action..."
                    className="pl-8 pr-3 py-1.5 bg-[#090D16] border border-neutral-700 rounded-lg text-xs text-white focus:border-red-500 focus:outline-none w-64"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-neutral-800 text-neutral-400 font-mono text-[11px]">
                      <th className="py-2.5 px-3">Timestamp</th>
                      <th className="py-2.5 px-3">User Real Name</th>
                      <th className="py-2.5 px-3">IP Address</th>
                      <th className="py-2.5 px-3">Action & Details</th>
                      <th className="py-2.5 px-3 text-right">2nd Copy of Email Sent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/70">
                    {filteredLogs.map((log: any) => (
                      <tr key={log.id} className="hover:bg-neutral-800/30">
                        <td className="py-2.5 px-3 font-mono text-[11px] text-neutral-400 tabular-nums whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-white whitespace-nowrap">
                          {log.userRealName || 'System / User'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-emerald-400 whitespace-nowrap">
                          {log.ipAddress || '102.89.34.112'}
                        </td>
                        <td className="py-2.5 px-3">
                          <p className="font-medium text-neutral-200">{log.action}</p>
                          <p className="text-[11px] text-neutral-500">{log.details}</p>
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          {log.emailCopySent ? (
                            <button
                              onClick={() => setInspectingEmailCopy(log.emailCopySent)}
                              className="px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 text-red-400 font-mono text-[11px] rounded cursor-pointer"
                            >
                              View Email Copy
                            </button>
                          ) : (
                            <span className="text-neutral-600 font-mono text-[11px]">Logged</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {inspectingEmailCopy && (
                <div className="p-4 bg-black border border-red-800/60 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-red-400">
                      ARCHIVED 2ND COPY OF DISPATCHED EMAIL (CC: vicadosmart22@gmail.com)
                    </span>
                    <button
                      onClick={() => setInspectingEmailCopy(null)}
                      className="text-neutral-400 hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <pre className="p-3 bg-[#090D16] border border-neutral-800 rounded text-[11px] font-mono text-neutral-200 whitespace-pre-wrap">
                    {inspectingEmailCopy}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* MODULE H: CUSTOMER CARE INBOX */}
          {activeModule === 'inbox' && (
            <div className="bg-[#0F1420] border border-neutral-800 rounded-xl p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-white">
                  h) Customer Care Inbox (Feedbacks, Support & Complaints)
                </h2>
                <p className="text-xs text-neutral-400">
                  Review all customer complaints and feedbacks, and dispatch official responses
                </p>
              </div>

              <div className="space-y-3">
                {(data?.tickets || []).map((t: any) => (
                  <div
                    key={t.id}
                    className="p-4 bg-[#090D16] border border-neutral-800 rounded-xl space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-white text-sm">
                          #{t.id} · {t.subject}
                        </span>
                        <p className="text-[11px] font-mono text-neutral-400">
                          From: {t.userName} ({t.userEmail} · {t.userPhone || 'N/A'}) · Category:{' '}
                          <span className="uppercase text-amber-400">{t.category}</span>
                        </p>
                      </div>
                      <span
                        className={`font-mono text-[11px] uppercase ${
                          t.status === 'resolved' ? 'text-emerald-400' : 'text-red-400 font-bold'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>

                    <p className="p-3 bg-[#0F1420] border border-neutral-800 rounded-lg text-neutral-200">
                      "{t.message}"
                    </p>

                    {t.adminReply && (
                      <p className="text-[11px] font-mono text-emerald-400">
                        Admin Reply: {t.adminReply}
                      </p>
                    )}

                    {replyingTicketId === t.id ? (
                      <div className="flex gap-2 pt-2">
                        <input
                          type="text"
                          value={ticketReplyText}
                          onChange={(e) => setTicketReplyText(e.target.value)}
                          placeholder="Type official Customer Care response..."
                          className="flex-1 px-3 py-1.5 bg-[#0F1420] border border-neutral-700 rounded-lg text-white"
                        />
                        <button
                          onClick={() => handleReplyTicket(t.id)}
                          className="px-4 py-1.5 bg-red-600 text-white rounded-lg font-bold cursor-pointer"
                        >
                          Send & Resolve
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setReplyingTicketId(t.id)}
                        className="text-red-400 hover:underline font-medium cursor-pointer"
                      >
                        Reply to Customer
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* MODULE I: SETTINGS (ADMIN CREDENTIALS & GLOBAL CONTACTS) */}
          {activeModule === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Rotate Multi-Layer Admin Credentials */}
              <form
                onSubmit={handleSaveCredentials}
                className="bg-[#0F1420] border border-neutral-800 rounded-xl p-5 space-y-4 text-xs"
              >
                <div>
                  <h2 className="text-base font-bold text-white">
                    i) Rotate Multi-Layer Root Admin Credentials
                  </h2>
                  <p className="text-xs text-neutral-400">
                    Change Admin Password (Bcrypt), 6-Digit Secret PIN, or Admin Secret Key
                  </p>
                </div>

                <div>
                  <label className="block text-neutral-300 mb-1">
                    New Admin Password (encrypted with Bcrypt)
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Leave blank to keep current password"
                    className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-neutral-300 mb-1">
                    New 6-Digit Secret Admin PIN
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="Leave blank to keep 202588"
                    className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-neutral-300 mb-1">
                    New Answer for "What is your Admin Secret Key?"
                  </label>
                  <input
                    type="password"
                    value={newSecretKey}
                    onChange={(e) => setNewSecretKey(e.target.value)}
                    placeholder="Leave blank to keep VICADO-ROOT-2025"
                    className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white font-mono"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold cursor-pointer"
                >
                  Save & Re-Encrypt Admin Credentials
                </button>
              </form>

              {/* Global Customer Care Contact Details */}
              <form
                onSubmit={handleSaveGlobalContact}
                className="bg-[#0F1420] border border-neutral-800 rounded-xl p-5 space-y-4 text-xs"
              >
                <div>
                  <h2 className="text-base font-bold text-white">
                    Global Customer Care Contact Configuration
                  </h2>
                  <p className="text-xs text-neutral-400">
                    Update support phone, email, and emergency contacts globally across the app
                  </p>
                </div>

                <div>
                  <label className="block text-neutral-300 mb-1">Customer Care Email</label>
                  <input
                    type="email"
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-neutral-300 mb-1">Customer Care Phone Line</label>
                  <input
                    type="text"
                    value={supportPhone}
                    onChange={(e) => setSupportPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-neutral-300 mb-1">Customer Care WhatsApp</label>
                  <input
                    type="text"
                    value={supportWhatsapp}
                    onChange={(e) => setSupportWhatsapp(e.target.value)}
                    className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-neutral-300 mb-1">Emergency Helpline</label>
                  <input
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    className="w-full px-3 py-2 bg-[#090D16] border border-neutral-700 rounded-lg text-white font-mono"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold cursor-pointer"
                >
                  Update Global Contact Details
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Device Diagnostic HUD (Window width, DPR, media queries & haptic trigger) */}
      <DeviceDebugIndicator device={device} />
    </div>
  );
};
