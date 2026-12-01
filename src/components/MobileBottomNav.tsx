import React from 'react';
import {
  Home,
  Compass,
  ClipboardList,
  MessageSquare,
  User,
  Briefcase,
  DollarSign,
  Wallet,
  Layers,
} from 'lucide-react';
import { UserRole } from '../types/index.ts';

interface MobileBottomNavProps {
  currentRole: UserRole;
  activeCustomerSubTab: 'home' | 'explore' | 'requests' | 'messages' | 'profile';
  setActiveCustomerSubTab: (tab: 'home' | 'explore' | 'requests' | 'messages' | 'profile') => void;
  activeProviderSubTab: 'dashboard' | 'jobs' | 'messages' | 'earnings' | 'profile';
  setActiveProviderSubTab: (tab: 'dashboard' | 'jobs' | 'messages' | 'earnings' | 'profile') => void;
  activeMainTab: 'customer' | 'provider' | 'finance' | 'admin' | 'api-docs';
  setActiveMainTab?: (tab: 'customer' | 'provider' | 'finance' | 'api-docs') => void;
  unreadMessagesCount?: number;
  isOnline?: boolean;
  offlineQueueCount?: number;
  onOpenOfflineQueue?: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentRole,
  activeCustomerSubTab,
  setActiveCustomerSubTab,
  activeProviderSubTab,
  setActiveProviderSubTab,
  activeMainTab,
  setActiveMainTab,
  unreadMessagesCount = 0,
  isOnline = true,
  offlineQueueCount = 0,
  onOpenOfflineQueue,
}) => {
  if (activeMainTab !== 'customer' && activeMainTab !== 'provider' && activeMainTab !== 'finance') {
    return null;
  }

  const isCustomer = currentRole !== 'provider';

  return (
    <nav
      aria-label="Primary Bottom Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF9F5]/95 dark:bg-[#0F1420]/95 backdrop-blur-xl border-t border-stone-300/80 dark:border-slate-800 px-2 py-1 transition-colors"
    >
      {/* Mobile Visual Queue Counter indicator when offline */}
      {!isOnline && (
        <div className="max-w-md mx-auto mb-1">
          <button
            type="button"
            onClick={onOpenOfflineQueue}
            className="w-full py-1 px-2.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-950 dark:text-amber-200 rounded-xl text-[10px] font-bold flex items-center justify-between cursor-pointer transition-colors shadow-2xs"
          >
            <span className="flex items-center gap-1.5">
              <Layers className="w-3 h-3 text-amber-700 dark:text-amber-400 animate-pulse" />
              <span>Offline Queue: <strong>{offlineQueueCount}</strong> pending sync</span>
            </span>
            <span className="underline font-black text-amber-800 dark:text-amber-300">Tap to manage</span>
          </button>
        </div>
      )}
      <div className="grid grid-cols-5 items-center max-w-md mx-auto">
        {isCustomer ? (
          <>
            <button
              type="button"
              onClick={() => {
                setActiveMainTab?.('customer');
                setActiveCustomerSubTab('home');
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors cursor-pointer ${
                activeMainTab === 'customer' && activeCustomerSubTab === 'home'
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Home
                className={`w-5 h-5 ${
                  activeMainTab === 'customer' && activeCustomerSubTab === 'home'
                    ? 'stroke-[2.4]'
                    : 'stroke-[1.8]'
                }`}
              />
              <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">Home</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMainTab?.('customer');
                setActiveCustomerSubTab('explore');
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors cursor-pointer ${
                activeMainTab === 'customer' && activeCustomerSubTab === 'explore'
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Compass
                className={`w-5 h-5 ${
                  activeMainTab === 'customer' && activeCustomerSubTab === 'explore'
                    ? 'stroke-[2.4]'
                    : 'stroke-[1.8]'
                }`}
              />
              <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">Services</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMainTab?.('finance')}
              className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors cursor-pointer ${
                activeMainTab === 'finance'
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Wallet
                className={`w-5 h-5 ${
                  activeMainTab === 'finance' ? 'stroke-[2.4]' : 'stroke-[1.8]'
                }`}
              />
              <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">Finance</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMainTab?.('customer');
                setActiveCustomerSubTab('requests');
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors relative cursor-pointer ${
                activeMainTab === 'customer' &&
                (activeCustomerSubTab === 'requests' || activeCustomerSubTab === 'messages')
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <ClipboardList
                className={`w-5 h-5 ${
                  activeMainTab === 'customer' &&
                  (activeCustomerSubTab === 'requests' || activeCustomerSubTab === 'messages')
                    ? 'stroke-[2.4]'
                    : 'stroke-[1.8]'
                }`}
              />
              <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">Activity</span>
              {unreadMessagesCount > 0 && (
                <span className="absolute top-1 right-3 min-w-[15px] h-[15px] px-1 bg-emerald-600 text-white rounded-full text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {unreadMessagesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMainTab?.('customer');
                setActiveCustomerSubTab('profile');
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors cursor-pointer ${
                activeMainTab === 'customer' && activeCustomerSubTab === 'profile'
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <User
                className={`w-5 h-5 ${
                  activeMainTab === 'customer' && activeCustomerSubTab === 'profile'
                    ? 'stroke-[2.4]'
                    : 'stroke-[1.8]'
                }`}
              />
              <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">Profile</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => {
                setActiveMainTab?.('provider');
                setActiveProviderSubTab('dashboard');
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors cursor-pointer ${
                activeMainTab === 'provider' && activeProviderSubTab === 'dashboard'
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Home
                className={`w-5 h-5 ${
                  activeMainTab === 'provider' && activeProviderSubTab === 'dashboard'
                    ? 'stroke-[2.4]'
                    : 'stroke-[1.8]'
                }`}
              />
              <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">Home</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMainTab?.('provider');
                setActiveProviderSubTab('jobs');
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors cursor-pointer ${
                activeMainTab === 'provider' && activeProviderSubTab === 'jobs'
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Briefcase
                className={`w-5 h-5 ${
                  activeMainTab === 'provider' && activeProviderSubTab === 'jobs'
                    ? 'stroke-[2.4]'
                    : 'stroke-[1.8]'
                }`}
              />
              <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">Jobs</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMainTab?.('finance')}
              className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors cursor-pointer ${
                activeMainTab === 'finance'
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Wallet
                className={`w-5 h-5 ${
                  activeMainTab === 'finance' ? 'stroke-[2.4]' : 'stroke-[1.8]'
                }`}
              />
              <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">Finance</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMainTab?.('provider');
                setActiveProviderSubTab('messages');
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors relative cursor-pointer ${
                activeMainTab === 'provider' &&
                (activeProviderSubTab === 'messages' || activeProviderSubTab === 'earnings')
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {activeProviderSubTab === 'earnings' ? (
                <DollarSign className="w-5 h-5 stroke-[2.4]" />
              ) : (
                <MessageSquare
                  className={`w-5 h-5 ${
                    activeMainTab === 'provider' && activeProviderSubTab === 'messages'
                      ? 'stroke-[2.4]'
                      : 'stroke-[1.8]'
                  }`}
                />
              )}
              <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">Messages</span>
              {unreadMessagesCount > 0 && (
                <span className="absolute top-1 right-3 min-w-[15px] h-[15px] px-1 bg-emerald-600 text-white rounded-full text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {unreadMessagesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMainTab?.('provider');
                setActiveProviderSubTab('profile');
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors cursor-pointer ${
                activeMainTab === 'provider' && activeProviderSubTab === 'profile'
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <User
                className={`w-5 h-5 ${
                  activeMainTab === 'provider' && activeProviderSubTab === 'profile'
                    ? 'stroke-[2.4]'
                    : 'stroke-[1.8]'
                }`}
              />
              <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">Profile</span>
            </button>
          </>
        )}
      </div>
    </nav>
  );
};
