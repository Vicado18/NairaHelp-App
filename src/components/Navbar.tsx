import React, { useState } from 'react';
import { User, NotificationItem } from '../types/index.ts';
import {
  Bell,
  User as UserIcon,
  Sparkles,
  LogOut,
  ChevronDown,
  Menu,
  X,
  MessageSquare,
  Share2,
  Layers,
} from 'lucide-react';

interface NavbarProps {
  currentUser: User | null;
  activeTab: 'customer' | 'provider' | 'finance' | 'api-docs';
  setActiveTab: (tab: 'customer' | 'provider' | 'finance' | 'api-docs') => void;
  customerSubTab: 'home' | 'explore' | 'requests' | 'messages' | 'profile';
  setCustomerSubTab: (tab: 'home' | 'explore' | 'requests' | 'messages' | 'profile') => void;
  providerSubTab: 'dashboard' | 'jobs' | 'messages' | 'earnings' | 'profile';
  setProviderSubTab: (tab: 'dashboard' | 'jobs' | 'messages' | 'earnings' | 'profile') => void;
  notifications: NotificationItem[];
  unreadMessagesCount?: number;
  isOnline: boolean;
  offlineQueueCount?: number;
  onOpenOfflineQueue?: () => void;
  onToggleOnlineSimulation?: () => void;
  onOpenNotifications: () => void;
  onOpenAuth: () => void;
  onOpenAiAssistant: () => void;
  onOpenShareApp?: () => void;
  onSignOut: () => void;
  selectedCity: string;
  setSelectedCity: (city: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  activeTab,
  setActiveTab,
  customerSubTab,
  setCustomerSubTab,
  providerSubTab,
  setProviderSubTab,
  notifications,
  unreadMessagesCount = 0,
  isOnline,
  offlineQueueCount = 0,
  onOpenOfflineQueue,
  onToggleOnlineSimulation,
  onOpenNotifications,
  onOpenAuth,
  onOpenAiAssistant,
  onOpenShareApp,
  onSignOut,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const isProviderAccount = currentUser?.role === 'provider';

  const getRoleDisplayLabel = (role?: string) => {
    switch (role) {
      case 'provider':
        return 'Service Provider';
      case 'admin':
        return 'Administrator';
      case 'customer':
      default:
        return 'Customer';
    }
  };

  const handleOpenProfile = () => {
    if (isProviderAccount) {
      setActiveTab('provider');
      setProviderSubTab('profile');
    } else {
      setActiveTab('customer');
      setCustomerSubTab('profile');
    }
    setUserDropdownOpen(false);
  };

  const handleOpenMessages = () => {
    if (isProviderAccount) {
      setActiveTab('provider');
      setProviderSubTab('messages');
    } else {
      setActiveTab('customer');
      setCustomerSubTab('messages');
    }
    setUserDropdownOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F5]/90 backdrop-blur-xl border-b border-stone-300/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Zone 1: Single Text Wordmark (Strict Top Bar Contract) */}
          <button
            type="button"
            onClick={() => {
              if (isProviderAccount) {
                setActiveTab('provider');
                setProviderSubTab('dashboard');
              } else {
                setActiveTab('customer');
                setCustomerSubTab('home');
              }
            }}
            className="text-lg font-extrabold tracking-tight text-[#122B23] cursor-pointer whitespace-nowrap"
          >
            NairaHelp
          </button>

          {/* Zone 2: Clean 5-Item Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold">
            {isProviderAccount ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('provider');
                    setProviderSubTab('dashboard');
                  }}
                  className={`py-1 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'provider' && providerSubTab === 'dashboard'
                      ? 'text-emerald-700 border-b-2 border-emerald-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Home
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('provider');
                    setProviderSubTab('jobs');
                  }}
                  className={`py-1 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'provider' && providerSubTab === 'jobs'
                      ? 'text-emerald-700 border-b-2 border-emerald-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Jobs
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('finance')}
                  className={`py-1 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'finance'
                      ? 'text-emerald-700 border-b-2 border-emerald-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Finance & Grants
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('provider');
                    setProviderSubTab('messages');
                  }}
                  className={`py-1 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                    activeTab === 'provider' && providerSubTab === 'messages'
                      ? 'text-emerald-700 border-b-2 border-emerald-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Messages</span>
                  {unreadMessagesCount > 0 && (
                    <span className="font-mono tabular-nums text-emerald-700">
                      ({unreadMessagesCount})
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('provider');
                    setProviderSubTab('earnings');
                  }}
                  className={`py-1 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'provider' && providerSubTab === 'earnings'
                      ? 'text-emerald-700 border-b-2 border-emerald-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Payouts
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('customer');
                    setCustomerSubTab('home');
                  }}
                  className={`py-1 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'customer' && customerSubTab === 'home'
                      ? 'text-emerald-700 border-b-2 border-emerald-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Home
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('customer');
                    setCustomerSubTab('explore');
                  }}
                  className={`py-1 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'customer' && customerSubTab === 'explore'
                      ? 'text-emerald-700 border-b-2 border-emerald-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Services
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('finance')}
                  className={`py-1 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'finance'
                      ? 'text-emerald-700 border-b-2 border-emerald-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Finance & Grants
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('customer');
                    setCustomerSubTab('requests');
                  }}
                  className={`py-1 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'customer' && customerSubTab === 'requests'
                      ? 'text-emerald-700 border-b-2 border-emerald-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Activity
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('customer');
                    setCustomerSubTab('messages');
                  }}
                  className={`py-1 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                    activeTab === 'customer' && customerSubTab === 'messages'
                      ? 'text-emerald-700 border-b-2 border-emerald-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Messages</span>
                  {unreadMessagesCount > 0 && (
                    <span className="font-mono tabular-nums text-emerald-700">
                      ({unreadMessagesCount})
                    </span>
                  )}
                </button>
              </>
            )}
          </nav>

          {/* Zone 3: Online Status + Primary Actions */}
          <div className="flex items-center gap-2">
            {/* Live Network Connection Indicator */}
            <button
              type="button"
              onClick={onToggleOnlineSimulation}
              title="Connection status (Tap to test Online/Offline mode)"
              className="min-h-[36px] flex items-center gap-1.5 px-2.5 py-1 rounded-xl hover:bg-slate-100 text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isOnline ? 'bg-emerald-600' : 'bg-rose-500'
                }`}
              />
              <span
                className={`text-xs font-semibold ${
                  isOnline ? 'text-slate-700' : 'text-rose-600'
                }`}
              >
                {isOnline ? 'Online' : 'Offline'}
              </span>
            </button>

            {/* Offline Visual Queue Counter Pill in Navbar */}
            {!isOnline && (
              <button
                type="button"
                onClick={onOpenOfflineQueue}
                title="View pending offline actions waiting to sync"
                className="min-h-[36px] flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-900 transition-colors cursor-pointer whitespace-nowrap animate-in fade-in"
              >
                <Layers className="w-3.5 h-3.5 text-amber-700 animate-pulse" />
                <span className="text-xs font-bold hidden sm:inline">Queue:</span>
                <span className="min-w-[18px] h-[18px] px-1 bg-amber-600 text-white rounded-full text-[10px] font-black flex items-center justify-center tabular-nums">
                  {offlineQueueCount}
                </span>
                <span className="text-[10px] text-amber-800 font-medium hidden md:inline">waiting</span>
              </button>
            )}

            {!isProviderAccount && (
              <button
                type="button"
                onClick={onOpenAiAssistant}
                className="hidden sm:flex min-h-[36px] items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#16382D] hover:bg-[#0F2920] text-[#F7F4EB] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ios-press"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E5B869]" />
                <span>Smart Match</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenShareApp}
              title="Share NairaHelp with a friend"
              className="min-h-[40px] px-2.5 py-1.5 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-stone-200/70 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-emerald-800" />
              <span className="hidden md:inline">Share</span>
            </button>

            <button
              type="button"
              onClick={onOpenNotifications}
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 hover:bg-stone-200/70 transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-[#C87D3B] text-white rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                </span>
              )}
            </button>

            {currentUser ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="min-h-[40px] flex items-center gap-2 py-1 px-2.5 rounded-xl hover:bg-stone-200/70 transition-colors cursor-pointer border border-stone-300/80"
                >
                  <div className="relative">
                    <div className="w-6 h-6 rounded-full bg-[#16382D] text-[#F7F4EB] font-bold text-xs flex items-center justify-center">
                      {(currentUser.fullName || currentUser.email).charAt(0).toUpperCase()}
                    </div>
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                        isOnline ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    />
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-slate-800 truncate max-w-[110px]">
                    {currentUser.fullName || currentUser.email.split('@')[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {/* Top-Right Profile Sheet Dropdown: Strictly shows user email + signed-in role underneath */}
                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50">
                    <div className="px-4 py-3 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {currentUser.fullName || 'Verified Member'}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {currentUser.email}
                      </p>
                      <p className="text-[11px] font-medium text-slate-600 truncate mt-1">
                        {getRoleDisplayLabel(currentUser.role)} · Wallet:{' '}
                        {currentUser.accountName || currentUser.fullName || 'Synced'}
                      </p>
                    </div>

                    <div className="py-1">
                      <button
                        type="button"
                        onClick={handleOpenProfile}
                        className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                      >
                        <UserIcon className="w-4 h-4 text-slate-500" />
                        <span>Profile & Wallet Settings</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenMessages}
                        className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <MessageSquare className="w-4 h-4 text-slate-500" />
                          <span>Messages</span>
                        </span>
                        {unreadMessagesCount > 0 && (
                          <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                            {unreadMessagesCount}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          onOpenShareApp?.();
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                      >
                        <Share2 className="w-4 h-4 text-emerald-700" />
                        <span>Share App with Friend</span>
                      </button>
                    </div>

                    <div className="border-t border-slate-100 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          onSignOut();
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Action Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-3 border-t border-slate-100 flex flex-col gap-1">
            {!isProviderAccount && (
              <button
                type="button"
                onClick={() => {
                  onOpenAiAssistant();
                  setMobileMenuOpen(false);
                }}
                className="px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Smart Service Matcher</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveTab('finance');
                setMobileMenuOpen(false);
              }}
              className="px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Financial Hub, Budget & Verified Grants
            </button>
            <button
              type="button"
              onClick={() => {
                handleOpenMessages();
                setMobileMenuOpen(false);
              }}
              className="px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Messages {unreadMessagesCount > 0 ? `(${unreadMessagesCount} unread)` : ''}
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
