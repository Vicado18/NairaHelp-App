import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Send,
  Check,
  CheckCheck,
  Phone,
  ShieldCheck,
  ArrowLeft,
  MessageSquare,
  Clock,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { User } from '../types/index.ts';
import { enqueueAction } from '../lib/offlineQueue.ts';

interface MessagesScreenProps {
  currentUser: User | null;
  authRole: 'customer' | 'provider';
  isOnline: boolean;
  initialBookingId?: number | null;
  onUnreadTotalChange?: (totalUnread: number) => void;
}

export const MessagesScreen: React.FC<MessagesScreenProps> = ({
  currentUser,
  authRole,
  isOnline,
  initialBookingId = null,
  onUnreadTotalChange,
}) => {
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConv, setActiveConv] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'unread' | 'received' | 'sent'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [loadingConvs, setLoadingConvs] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const authHeader =
    authRole === 'provider' ? 'Bearer demo-provider' : 'Bearer demo-customer';
  const currentUserId = currentUser?.id || (authRole === 'provider' ? 3 : 2);

  const fetchConversations = async () => {
    try {
      const res = await fetch('/api/conversations', {
        headers: { Authorization: authHeader },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) {
        setConversations(data);
        const totalUnread = data.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
        if (onUnreadTotalChange) {
          onUnreadTotalChange(totalUnread);
        }

        if (!activeConv && data.length > 0) {
          const matched = initialBookingId
            ? data.find((c) => c.bookingId === initialBookingId)
            : null;
          setActiveConv(matched || data[0]);
        } else if (activeConv) {
          const refreshed = data.find((c) => c.id === activeConv.id);
          if (refreshed) setActiveConv(refreshed);
        }
      }
    } catch (err) {
      console.error('Error loading conversations:', err);
    } finally {
      setLoadingConvs(false);
    }
  };

  const fetchThreadMessages = async (bookingId: number) => {
    try {
      const res = await fetch(`/api/messages?bookingId=${bookingId}`, {
        headers: { Authorization: authHeader },
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setMessages(data);
      }
    } catch (err) {
      console.error('Error loading thread messages:', err);
    }
  };

  const markConversationRead = async (conv: any) => {
    if (!conv || !conv.unreadCount) return;
    try {
      await fetch('/api/messages/mark-read', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify({ conversationId: conv.id, bookingId: conv.bookingId }),
      });
      fetchConversations();
      if (conv.bookingId) {
        fetchThreadMessages(conv.bookingId);
      }
    } catch (err) {
      console.error('Error marking read:', err);
    }
  };

  useEffect(() => {
    setLoadingConvs(true);
    fetchConversations();
    const interval = setInterval(fetchConversations, 5000);
    return () => clearInterval(interval);
  }, [authRole]);

  useEffect(() => {
    if (activeConv?.bookingId) {
      fetchThreadMessages(activeConv.bookingId);
      if (activeConv.unreadCount > 0) {
        markConversationRead(activeConv);
      }
      const interval = setInterval(() => {
        fetchThreadMessages(activeConv.bookingId);
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [activeConv?.id, activeConv?.bookingId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSelectConversation = (conv: any) => {
    setActiveConv(conv);
    setMobileShowThread(true);
    if (conv.unreadCount > 0) {
      markConversationRead(conv);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeConv?.bookingId) return;

    const text = messageInput.trim();
    setMessageInput('');

    // Optimistic append
    const isQueued = !isOnline;
    const optimisticMsg = {
      id: Date.now(),
      senderId: currentUserId,
      message: text,
      readAt: null,
      createdAt: new Date().toISOString(),
      isOfflineQueued: isQueued,
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    if (!isOnline) {
      enqueueAction({
        type: 'message',
        title: `Message to ${activeConv.counterpartName || 'Contact'}`,
        subtitle: `“${text}”`,
        badge: 'Message',
        endpoint: '/api/messages',
        method: 'POST',
        payload: {
          bookingId: activeConv.bookingId,
          message: text,
        },
        headers: { Authorization: authHeader },
      });
      return;
    }

    try {
      await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify({
          bookingId: activeConv.bookingId,
          message: text,
        }),
      });
      await fetchThreadMessages(activeConv.bookingId);
      await fetchConversations();
    } catch (err) {
      console.error('Error sending message:', err);
    }
  };

  // Filter conversations by WhatsApp-style tabs: All, Unread, Received, Sent Before
  const filteredConversations = conversations.filter((conv) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = (conv.counterpartName || '').toLowerCase().includes(q);
      const matchService = (conv.serviceName || '').toLowerCase().includes(q);
      const matchLast = (conv.lastMessage?.text || '').toLowerCase().includes(q);
      if (!matchName && !matchService && !matchLast) return false;
    }

    if (filterMode === 'unread') {
      return (conv.unreadCount || 0) > 0;
    }
    if (filterMode === 'received') {
      return conv.lastMessage && conv.lastMessage.senderId !== currentUserId;
    }
    if (filterMode === 'sent') {
      return conv.lastMessage && conv.lastMessage.senderId === currentUserId;
    }
    return true;
  });

  const formatTime = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const totalUnreadCount = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Screen Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Messages & Direct Communications
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time encrypted chat threads with read receipts, sent history, and unread indicators
          </p>
        </div>

        {/* Status Indicator Legend */}
        <div className="flex items-center gap-4 text-xs text-slate-600 bg-white px-3.5 py-2 rounded-xl border border-slate-200">
          <span className="flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-slate-400" />
            <span>Sent</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="flex items-center gap-1.5">
            <CheckCheck className="w-3.5 h-3.5 text-sky-500" />
            <span>Read</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Unread ({totalUnreadCount})</span>
          </span>
        </div>
      </div>

      {/* Main Split-Pane WhatsApp Interface */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[640px]">
        {/* LEFT PANE: Conversation List & Filter Tabs */}
        <div
          className={`lg:col-span-4 border-r border-slate-200 flex flex-col h-full ${
            mobileShowThread ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Left Header */}
          <div className="p-3.5 bg-slate-50 border-b border-slate-200 space-y-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats, names, or messages..."
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
              />
            </div>

            {/* Interactive Filter Tabs: All, Unread, Received, Sent Before */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filterMode === 'all'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({conversations.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('unread')}
                className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filterMode === 'unread'
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Unread ({totalUnreadCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('received')}
                className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filterMode === 'received'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Received
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('sent')}
                className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filterMode === 'sent'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sent Before
              </button>
            </div>
          </div>

          {/* Conversation Threads List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loadingConvs && conversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Loading conversations...
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  No chats match "{filterMode}"
                </p>
                <p className="text-[11px] text-slate-400">
                  Switch filter tabs above to view all conversations.
                </p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = activeConv?.id === conv.id;
                const lastIsMe = conv.lastMessage?.senderId === currentUserId;
                const hasUnread = (conv.unreadCount || 0) > 0;

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => handleSelectConversation(conv)}
                    className={`w-full p-3.5 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50/90 border-l-4 border-l-emerald-600'
                        : hasUnread
                        ? 'bg-emerald-50/30 hover:bg-slate-50'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    {/* Avatar with Online Indicator Dot */}
                    <div className="relative shrink-0">
                      <div className="w-11 h-11 rounded-full bg-emerald-900 text-white font-bold text-sm flex items-center justify-center">
                        {(conv.counterpartName || 'P').charAt(0)}
                      </div>
                      <span
                        className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                          isOnline ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        title={isOnline ? 'Online' : 'Offline'}
                      />
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4
                          className={`text-xs truncate ${
                            hasUnread ? 'font-black text-slate-900' : 'font-bold text-slate-800'
                          }`}
                        >
                          {conv.counterpartName}
                        </h4>
                        <span
                          className={`text-[10px] shrink-0 tabular-nums ${
                            hasUnread ? 'font-bold text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {formatTime(conv.updatedAt)}
                        </span>
                      </div>

                      <p className="text-[11px] text-emerald-700 font-medium truncate">
                        {conv.serviceName}
                      </p>

                      {/* Last Message Preview with Sent / Received / Unread Indicator */}
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <div className="flex items-center gap-1 min-w-0">
                          {conv.lastMessage ? (
                            <>
                              {lastIsMe ? (
                                conv.lastMessage.readAt ? (
                                  <CheckCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                                ) : (
                                  <Check className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                )
                              ) : (
                                <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                                  Incoming:
                                </span>
                              )}
                              <span
                                className={`text-xs truncate ${
                                  hasUnread
                                    ? 'font-bold text-slate-900'
                                    : 'text-slate-500'
                                }`}
                              >
                                {conv.lastMessage.text}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400 italic">
                              Tap to start messaging
                            </span>
                          )}
                        </div>

                        {/* Unread Counter Badge */}
                        {hasUnread && (
                          <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT PANE: Active WhatsApp Conversation Stream */}
        <div
          className={`lg:col-span-8 flex flex-col h-full bg-[#EFEAE2] ${
            !mobileShowThread ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {activeConv ? (
            <>
              {/* Chat Header */}
              <div className="px-4 py-3 bg-emerald-950 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    className="lg:hidden p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-emerald-900 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="relative shrink-0">
                    <div className="w-9 h-9 rounded-full bg-emerald-800 flex items-center justify-center font-bold text-xs">
                      {(activeConv.counterpartName || 'U').charAt(0)}
                    </div>
                    <span
                      className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border border-emerald-950 ${
                        isOnline ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm truncate">
                        {activeConv.counterpartName}
                      </h3>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    </div>
                    <p className="text-[11px] text-emerald-300 truncate">
                      {isOnline ? 'Online · Active on NAIRAHELP' : 'Offline · Messages queued'} ·{' '}
                      {activeConv.serviceName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="hidden sm:inline-flex items-center gap-1.5 text-emerald-200 font-mono text-[11px]">
                    <Phone className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{activeConv.counterpartPhone}</span>
                  </span>
                </div>
              </div>

              {/* Escrow Security Notice Strip */}
              <div className="bg-amber-50/95 border-b border-amber-200/80 px-4 py-1.5 text-[11px] text-amber-900 flex items-center justify-between">
                <span>
                  End-to-end logged under NAIRAHELP Escrow Protection · Order #{activeConv.bookingId}
                </span>
                <span className="font-semibold capitalize">
                  Status: {(activeConv.bookingStatus || 'scheduled').replace(/_/g, ' ')}
                </span>
              </div>

              {/* Messages Scroll Container */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="inline-block bg-white/90 px-4 py-2.5 rounded-xl text-xs text-slate-600 shadow-2xs">
                      No messages in this thread yet. Say hello to confirm job schedule or gate directions!
                    </div>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isSentByMe = m.senderId === currentUserId;
                    const isRead = !!m.readAt;

                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${
                          isSentByMe ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[78%] sm:max-w-[68%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed shadow-2xs ${
                            isSentByMe
                              ? 'bg-[#D9FDD3] text-slate-900 rounded-br-xs'
                              : 'bg-white text-slate-900 rounded-bl-xs'
                          }`}
                        >
                          {/* Sender label & direction tag */}
                          <div className="flex items-center justify-between gap-3 mb-0.5 text-[10px] font-semibold">
                            <span
                              className={
                                isSentByMe ? 'text-emerald-800' : 'text-teal-700'
                              }
                            >
                              {isSentByMe ? 'You (Sent)' : `${activeConv.counterpartName} (Received)`}
                            </span>
                          </div>

                          <p className="text-slate-900 break-words">{m.message}</p>

                          {/* Bottom Timestamp + WhatsApp Tick Indicators */}
                          <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-slate-500 tabular-nums">
                            <span>{formatTime(m.createdAt)}</span>
                            {isSentByMe ? (
                              m.isOfflineQueued ? (
                                <span
                                  className="inline-flex items-center gap-1 text-amber-700 font-semibold"
                                  title="Queued offline waiting to sync"
                                >
                                  <Clock className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                                  <span>Queued to Sync</span>
                                </span>
                              ) : isRead ? (
                                <span
                                  className="inline-flex items-center gap-0.5 text-sky-600 font-semibold"
                                  title="Read by recipient"
                                >
                                  <CheckCheck className="w-3.5 h-3.5 text-sky-500" />
                                  <span>Read</span>
                                </span>
                              ) : (
                                <span
                                  className="inline-flex items-center gap-0.5 text-slate-500"
                                  title="Sent & Delivered"
                                >
                                  <CheckCheck className="w-3.5 h-3.5 text-slate-400" />
                                  <span>Sent</span>
                                </span>
                              )
                            ) : (
                              <span className="text-emerald-700 font-medium">
                                · Received
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Composer Footer */}
              <form
                onSubmit={handleSendMessage}
                className="p-3 bg-[#F0F2F5] border-t border-slate-200 flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder={
                    isOnline
                      ? `Message ${activeConv.counterpartName}...`
                      : 'You are offline — message will be queued...'
                  }
                  className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                />
                <button
                  type="submit"
                  disabled={!messageInput.trim()}
                  className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
              <MessageSquare className="w-10 h-10 text-slate-400 mb-2" />
              <p className="text-sm font-bold text-slate-700">
                Select a conversation to view messages
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                All sent, received, and unread messages with your service providers or customers appear here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
