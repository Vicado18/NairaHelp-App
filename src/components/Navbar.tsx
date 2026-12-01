import React, { useState } from 'react';
import { User, NotificationItem, Category, ProviderProfile } from '../types/index.ts';
import { ThemeToggle } from '../lib/theme.tsx';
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
  Search,
} from 'lucide-react';
import { NavSearchDropdown } from './NavSearchDropdown.tsx';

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
  categories?: Category[];
  providers?: ProviderProfile[];
  onSelectCategory?: (categorySlug: string) => void;
  onSelectService?: (serviceName: string, categorySlug?: string) => void;
  onSelectProvider?: (provider: ProviderProfile) => void;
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
  categories = [],
  providers = [],
  onSelectCategory,
  onSelectService,
  onSelectProvider,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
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
    <header className="sticky top-0 z-40 bg-[#FAF9F5]/90 dark:bg-[#0F1420]/95 backdrop-blur-xl border-b border-stone-300/80 dark:border-slate-800 transition-colors">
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
            className="text-lg font-extrabold tracking-tight text-[#122B23] dark:text-[#34D399] cursor-pointer whitespace-nowrap shrink-0"
          >
            NairaHelp
          </button>

          {/* Real-time Search Suggestion Dropdown (Desktop & Tablet) */}
          <div className="hidden sm:block flex-1 max-w-xs md:max-w-sm lg:max-w-md mx-3">
            <NavSearchDropdown
              categories={categories}
              providers={providers}
              onSelectCategory={(slug) => {
                setActiveTab('customer');
                setCustomerSubTab('explore');
                onSelectCategory?.(slug);
              }}
              onSelectService={(servName, catSlug) => {
                setActiveTab('customer');
                setCustomerSubTab('explore');
                onSelectService?.(servName, catSlug);
              }}
              onSelectProvider={(prov) => {
                onSelectProvider?.(prov);
              }}
            />
          </div>

          {/* Zone 2: Clean 5-Item Navigation Links */}
          <nav className="hidden lg:flex items-center gap-5 text-xs font-semibold shrink-0">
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
                      ? 'text-emerald-700 dark:text-emerald-400 border-b-2 border-emerald-700 dark:border-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
                      ? 'text-emerald-700 dark:text-emerald-400 border-b-2 border-emerald-700 dark:border-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Jobs
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('finance')}
                  className={`py-1 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'finance'
                      ? 'text-emerald-700 dark:text-emerald-400 border-b-2 border-emerald-700 dark:border-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
                      ? 'text-emerald-700 dark:text-emerald-400 border-b-2 border-emerald-700 dark:border-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>Messages</span>
                  {unreadMessagesCount > 0 && (
                    <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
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
                      ? 'text-emerald-700 dark:text-emerald-400 border-b-2 border-emerald-700 dark:border-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
                      ? 'text-emerald-700 dark:text-emerald-400 border-b-2 border-emerald-700 dark:border-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
                      ? 'text-emerald-700 dark:text-emerald-400 border-b-2 border-emerald-700 dark:border-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Services
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('finance')}
                  className={`py-1 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'finance'
                      ? 'text-emerald-700 dark:text-emerald-400 border-b-2 border-emerald-700 dark:border-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
                      ? 'text-emerald-700 dark:text-emerald-400 border-b-2 border-emerald-700 dark:border-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
                      ? 'text-emerald-700 dark:text-emerald-400 border-b-2 border-emerald-700 dark:border-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>Messages</span>
                  {unreadMessagesCount > 0 && (
                    <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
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
              className="min-h-[40px] px-2.5 py-1.5 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-stone-200/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
              <span className="hidden md:inline">Share</span>
            </button>

            {/* Global Theme Toggle Button */}
            <ThemeToggle />

            <button
              type="button"
              onClick={onOpenNotifications}
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 hover:bg-stone-200/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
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
                  className="min-h-[40px] flex items-center gap-2 py-1 px-2.5 rounded-xl hover:bg-stone-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer border border-stone-300/80 dark:border-slate-700/80"
                >
                  <div className="relative">
                    <div className="w-6 h-6 rounded-full bg-[#16382D] dark:bg-emerald-700 text-[#F7F4EB] font-bold text-xs flex items-center justify-center">
                      {(currentUser.fullName || currentUser.email).charAt(0).toUpperCase()}
                    </div>
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-900 ${
                        isOnline ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    />
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[110px]">
                    {currentUser.fullName || currentUser.email.split('@')[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                </button>

                {/* Top-Right Profile Sheet Dropdown */}
                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#0F1420] rounded-2xl shadow-xl border border-slate-200/90 dark:border-slate-800 py-2 z-50">
                    <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/80">
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {currentUser.fullName || 'Verified Member'}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {currentUser.email}
                      </p>
                      <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400 truncate mt-1">
                        {getRoleDisplayLabel(currentUser.role)} · Wallet:{' '}
                        {currentUser.accountName || currentUser.fullName || 'Synced'}
                      </p>
                    </div>

                    <div className="py-1">
                      <button
                        type="button"
                        onClick={handleOpenProfile}
                        className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center gap-2.5 cursor-pointer"
                      >
                        <UserIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        <span>Profile & Wallet Settings</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenMessages}
                        className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <MessageSquare className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                          <span>Messages</span>
                        </span>
                        {unreadMessagesCount > 0 && (
                          <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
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
                        className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center gap-2.5 cursor-pointer"
                      >
                        <Share2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                        <span>Share App with Friend</span>
                      </button>
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-800/80 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          onSignOut();
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2.5 cursor-pointer"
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

            {/* Mobile Real-Time Search Button */}
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(!mobileSearchOpen);
                if (mobileMenuOpen) setMobileMenuOpen(false);
              }}
              className="sm:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 hover:bg-stone-200/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Search"
              title="Search categories & services"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Real-Time Search Dropdown Row */}
        {mobileSearchOpen && (
          <div className="sm:hidden py-2 px-1 border-t border-stone-200/80 dark:border-slate-800 animate-in fade-in slide-in-from-top-2 duration-150">
            <NavSearchDropdown
              categories={categories}
              providers={providers}
              onSelectCategory={(slug) => {
                setMobileSearchOpen(false);
                setActiveTab('customer');
                setCustomerSubTab('explore');
                onSelectCategory?.(slug);
              }}
              onSelectService={(servName, catSlug) => {
                setMobileSearchOpen(false);
                setActiveTab('customer');
                setCustomerSubTab('explore');
                onSelectService?.(servName, catSlug);
              }}
              onSelectProvider={(prov) => {
                setMobileSearchOpen(false);
                onSelectProvider?.(prov);
              }}
            />
          </div>
        )}

        {/* Mobile Action Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-col gap-2">
            {/* Mobile Drawer Real-Time Search */}
            <div className="pb-1 sm:hidden">
              <NavSearchDropdown
                categories={categories}
                providers={providers}
                onSelectCategory={(slug) => {
                  setMobileMenuOpen(false);
                  setActiveTab('customer');
                  setCustomerSubTab('explore');
                  onSelectCategory?.(slug);
                }}
                onSelectService={(servName, catSlug) => {
                  setMobileMenuOpen(false);
                  setActiveTab('customer');
                  setCustomerSubTab('explore');
                  onSelectService?.(servName, catSlug);
                }}
                onSelectProvider={(prov) => {
                  setMobileMenuOpen(false);
                  onSelectProvider?.(prov);
                }}
              />
            </div>

            {!isProviderAccount && (
              <button
                type="button"
                onClick={() => {
                  onOpenAiAssistant();
                  setMobileMenuOpen(false);
                }}
                className="px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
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
              className="px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Financial Hub, Budget & Verified Grants
            </button>
            <button
              type="button"
              onClick={() => {
                handleOpenMessages();
                setMobileMenuOpen(false);
              }}
              className="px-3 py-2.5 rounded-xl text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Messages {unreadMessagesCount > 0 ? `(${unreadMessagesCount} unread)` : ''}
            </button>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 px-1">
              <ThemeToggle variant="labeled" />
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
