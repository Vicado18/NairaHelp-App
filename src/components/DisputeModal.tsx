import React, { useState } from 'react';
import { X, AlertTriangle, ShieldCheck } from 'lucide-react';

interface DisputeModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: any;
  onDisputeOpened: () => void;
}

export const DisputeModal: React.FC<DisputeModalProps> = ({
  isOpen,
  onClose,
  booking,
  onDisputeOpened,
}) => {
  if (!isOpen || !booking) return null;

  const [reason, setReason] = useState('Provider did not show up or incomplete work');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    setSubmitting(true);
    try {
      await fetch('/api/disputes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer demo-customer',
        },
        body: JSON.stringify({
          bookingId: booking.id,
          reason,
          description,
        }),
      });
      onDisputeOpened();
      onClose();
    } catch (err) {
      console.error('Error opening dispute:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div 
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-rose-950 p-6 text-white text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full text-rose-300 hover:text-white hover:bg-rose-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="w-10 h-10 rounded-full bg-rose-800/80 text-rose-200 flex items-center justify-center mx-auto mb-2">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-lg">Open a Formal Dispute</h3>
          <p className="text-xs text-rose-200 mt-1">Escalate Booking #{booking.id} to NAIRAHELP Admin Resolution</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Select Primary Reason
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
            >
              <option value="Provider did not show up or incomplete work">Provider did not show up or incomplete work</option>
              <option value="Substandard workmanship / Damaged parts">Substandard workmanship / Damaged parts</option>
              <option value="Unauthorized price inflation / Cash demand">Unauthorized price inflation / Cash demand</option>
              <option value="Unprofessional or unsafe conduct">Unprofessional or unsafe conduct</option>
              <option value="Wrong service executed">Wrong service executed</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Detailed Explanation & Evidence
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="State what went wrong, what was agreed upon, and any evidence..."
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
              required
            />
          </div>

          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-800 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>
              Opening a dispute immediately pauses the provider's escrow payout. Our Port Harcourt resolution team will mediate and issue a refund or settlement within 24-48 hours.
            </span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'File Dispute'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
