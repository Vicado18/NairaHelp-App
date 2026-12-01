import React, { useState, useEffect } from 'react';
import { X, Send, ShieldAlert, CheckCheck, User, Clock } from 'lucide-react';
import { enqueueAction } from '../lib/offlineQueue.ts';

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingId: number;
  recipientName: string;
  currentUserId: number;
  isOnline?: boolean;
}

export const ChatModal: React.FC<ChatModalProps> = ({
  isOpen,
  onClose,
  bookingId,
  recipientName,
  currentUserId,
  isOnline = true,
}) => {
  if (!isOpen) return null;

  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/messages?bookingId=${bookingId}`, {
        headers: { Authorization: 'Bearer demo-customer' },
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setMessages(data);
      }
    } catch (err) {
      console.error('Error fetching chat:', err);
    }
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 4000);
    return () => clearInterval(interval);
  }, [bookingId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const messageText = inputText.trim();
    setInputText('');

    const optimisticMsg = {
      id: Date.now(),
      senderId: currentUserId,
      message: messageText,
      createdAt: new Date().toISOString(),
      isOfflineQueued: !isOnline,
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    if (!isOnline) {
      enqueueAction({
        type: 'message',
        title: `Message to ${recipientName}`,
        subtitle: `“${messageText}”`,
        badge: 'Message',
        endpoint: '/api/messages',
        method: 'POST',
        payload: {
          bookingId,
          message: messageText,
        },
      });
      return;
    }

    try {
      await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer demo-customer',
        },
        body: JSON.stringify({
          bookingId,
          message: messageText,
        }),
      });
      fetchMessages();
    } catch (err) {
      console.error('Error sending message:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div 
        className="w-full max-w-lg bg-white dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden h-[540px] flex flex-col animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 bg-emerald-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-800 flex items-center justify-center font-bold text-xs">
              {recipientName.charAt(0)}
            </div>
            <div>
              <h3 className="font-bold text-sm leading-tight">{recipientName}</h3>
              <p className="text-[10px] text-emerald-300">Booking #{bookingId} • Active Thread</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-emerald-300 hover:text-white hover:bg-emerald-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Safety banner */}
        <div className="bg-amber-50 dark:bg-amber-950/40 px-4 py-2 border-b border-amber-100 dark:border-amber-900/40 flex items-center gap-2 text-[11px] text-amber-900 dark:text-amber-300">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>Keep all conversations and payments inside NAIRAHELP to stay protected by our Escrow Guarantee.</span>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 dark:bg-[#0B0F19]">
          {messages.length === 0 ? (
            <div className="text-center py-12 text-slate-400 dark:text-slate-500">
              <p className="text-xs">No messages yet. Send a message to confirm arrival time or landmark directions.</p>
            </div>
          ) : (
            messages.map((m) => {
              const isMe = m.senderId === currentUserId;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[75%] p-3 rounded-2xl text-xs leading-relaxed ${
                      isMe
                        ? 'bg-emerald-700 text-white rounded-br-xs'
                        : 'bg-white dark:bg-[#161F30] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-xs shadow-2xs'
                    }`}
                  >
                    <p>{m.message}</p>
                  </div>
                  <div className="flex items-center gap-1 mt-1 px-1 text-[9px] text-slate-400 dark:text-slate-500">
                    <span>
                      {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {m.isOfflineQueued && (
                      <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-semibold">
                        <Clock className="w-2.5 h-2.5 animate-pulse" />
                        <span>Queued</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Input Footer */}
        <form onSubmit={handleSend} className="p-3 bg-white dark:bg-[#0F1420] border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type a message (e.g. I am waiting by the gate)..."
            className="flex-1 px-3 py-2.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
          />
          <button
            type="submit"
            className="p-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
