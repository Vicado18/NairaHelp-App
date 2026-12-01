import React, { useState } from 'react';
import { X, CreditCard, Building2, ShieldCheck, CheckCircle2, Lock, ArrowRight } from 'lucide-react';
import { formatNaira } from '../lib/currency.ts';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: any;
  onPaymentSuccess: (paymentResult: any) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  booking,
  onPaymentSuccess,
}) => {
  if (!isOpen || !booking) return null;

  const [paymentMethod, setPaymentMethod] = useState<'card' | 'transfer'>('card');
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [cardNumber, setCardNumber] = useState('5399 4100 8921 4402');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('821');
  const [errorMsg, setErrorMsg] = useState('');

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessing(true);
    setErrorMsg('');

    try {
      // 1. Initialize with server
      const initRes = await fetch('/api/payments/initialize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer demo-customer',
        },
        body: JSON.stringify({ bookingId: booking.id }),
      });
      const initData = await initRes.json();

      // 2. Verify server-side
      const verifyRes = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer demo-customer',
        },
        body: JSON.stringify({
          reference: initData.reference,
          bookingId: booking.id,
        }),
      });

      const verifyData = await verifyRes.json();

      if (verifyData.success) {
        setSuccess(true);
        setTimeout(() => {
          onPaymentSuccess(verifyData);
          onClose();
        }, 1500);
      } else {
        setErrorMsg('Payment verification failed. Please try again.');
      }
    } catch (err: any) {
      console.error('Payment error:', err);
      setErrorMsg(err.message || 'Payment processing error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div 
        className="w-full max-w-md bg-white dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-emerald-950 p-6 text-white text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full text-emerald-300 hover:text-white hover:bg-emerald-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-400 font-semibold mb-1">
            <Lock className="w-3.5 h-3.5" />
            <span>PAYSTACK ESCROW GATEWAY</span>
          </div>
          <h2 className="text-2xl font-black text-white">{formatNaira(booking.total)}</h2>
          <p className="text-xs text-emerald-200 mt-1">Booking #{booking.id}</p>
        </div>

        {/* Content */}
        <div className="p-6">
          {success ? (
            <div className="py-8 text-center space-y-3 animate-in zoom-in-90">
              <div className="w-14 h-14 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">Payment Confirmed!</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Your payment of {formatNaira(booking.total)} has been secured in Escrow. Your booking status is now confirmed.
              </p>
            </div>
          ) : (
            <form onSubmit={handlePay} className="space-y-4">
              {errorMsg && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs rounded-xl">
                  {errorMsg}
                </div>
              )}

              {/* Payment Method Switcher */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    paymentMethod === 'card'
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-300 ring-2 ring-emerald-600/20'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Debit Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('transfer')}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    paymentMethod === 'transfer'
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-300 ring-2 ring-emerald-600/20'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900'
                  }`}
                >
                  <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Bank Transfer</span>
                </button>
              </div>

              {paymentMethod === 'card' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Nigerian Card Number (Verve / Mastercard / Visa)
                    </label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="5399 0000 0000 0000"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl text-xs font-mono focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        Expiry Date
                      </label>
                      <input
                        type="text"
                        value={expiry}
                        onChange={(e) => setExpiry(e.target.value)}
                        placeholder="MM/YY"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl text-xs font-mono focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        CVV / CVC
                      </label>
                      <input
                        type="password"
                        maxLength={4}
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value)}
                        placeholder="123"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl text-xs font-mono focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                        required
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Beneficiary Bank:</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">Wema Bank / Paystack Escrow</span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Account Number:</span>
                    <span className="font-mono font-bold text-emerald-800 dark:text-emerald-400 text-sm">9920148812</span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Account Name:</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">NAIRAHELP / Escrow-PH</span>
                  </div>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-2">
                    Simulate bank transfer checkout by clicking "Complete Secure Payment" below.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={processing}
                className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs mt-4"
              >
                {processing ? (
                  <span>Authorizing with Paystack Escrow...</span>
                ) : (
                  <>
                    <span>Complete Secure Payment ({formatNaira(booking.total)})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-2 text-[10px] text-slate-400 text-center pt-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>256-Bit SSL Encrypted Escrow by Paystack Nigeria</span>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
