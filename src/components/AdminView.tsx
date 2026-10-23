import React, { useState, useEffect } from 'react';
import { User, DisputeItem, VerificationRequest } from '../types/index.ts';
import { 
  ShieldCheck, 
  Users, 
  DollarSign, 
  AlertTriangle, 
  FileCheck, 
  Settings, 
  TrendingUp, 
  CheckCircle2, 
  XCircle, 
  Search, 
  Activity,
  ArrowRight,
  Percent,
  Sliders,
  RefreshCw
} from 'lucide-react';
import { formatNaira } from '../lib/currency.ts';

interface AdminViewProps {
  currentUser: User | null;
}

export const AdminView: React.FC<AdminViewProps> = ({ currentUser }) => {
  const [activeTab, setActiveTab] = useState<'metrics' | 'verifications' | 'disputes' | 'users' | 'settings'>('metrics');
  const [metrics, setMetrics] = useState<any>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [verifications, setVerifications] = useState<any[]>([]);
  const [disputesList, setDisputesList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Settings
  const [platformFee, setPlatformFee] = useState(5);
  const [savedSettings, setSavedSettings] = useState(false);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      // 1. Metrics
      const mRes = await fetch('/api/admin/metrics', {
        headers: { Authorization: 'Bearer demo-admin' },
      });
      const mData = await mRes.json();
      setMetrics(mData);
      if (mData.platformFeePercentage) setPlatformFee(mData.platformFeePercentage);

      // 2. Users
      const uRes = await fetch('/api/admin/users', {
        headers: { Authorization: 'Bearer demo-admin' },
      });
      const uData = await uRes.json();
      if (Array.isArray(uData)) setUsersList(uData);

      // 3. Verifications
      const vRes = await fetch('/api/admin/verifications', {
        headers: { Authorization: 'Bearer demo-admin' },
      });
      const vData = await vRes.json();
      if (Array.isArray(vData)) setVerifications(vData);

      // 4. Disputes
      const dRes = await fetch('/api/admin/disputes', {
        headers: { Authorization: 'Bearer demo-admin' },
      });
      const dData = await dRes.json();
      if (Array.isArray(dData)) setDisputesList(dData);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleToggleUserStatus = async (userId: number, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      await fetch(`/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer demo-admin',
        },
        body: JSON.stringify({ status: newStatus }),
      });
      fetchAdminData();
    } catch (err) {
      console.error('Error toggling user status:', err);
    }
  };

  const handleResolveVerification = async (reqId: number, status: 'approved' | 'rejected') => {
    try {
      await fetch(`/api/admin/verifications/${reqId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer demo-admin',
        },
        body: JSON.stringify({ status }),
      });
      fetchAdminData();
    } catch (err) {
      console.error('Error resolving verification:', err);
    }
  };

  const handleResolveDispute = async (disputeId: number, action: 'release_provider' | 'refund_customer') => {
    try {
      await fetch(`/api/admin/disputes/${disputeId}/resolve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer demo-admin',
        },
        body: JSON.stringify({
          action,
          resolution: action === 'release_provider' ? 'Funds released to provider after mediation' : 'Customer refunded due to non-fulfillment',
        }),
      });
      fetchAdminData();
    } catch (err) {
      console.error('Error resolving dispute:', err);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer demo-admin',
        },
        body: JSON.stringify({ platformFeePercentage: platformFee }),
      });
      setSavedSettings(true);
      setTimeout(() => setSavedSettings(false), 2500);
      fetchAdminData();
    } catch (err) {
      console.error('Error saving settings:', err);
    }
  };

  return (
    <div className="pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      {/* Header */}
      <div className="bg-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 border border-emerald-500/30">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Role: System Administrator (RBAC)
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">NAIRAHELP Admin Operations</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Port Harcourt, Nigeria Service Marketplace Governance & Auditing
          </p>
        </div>

        <button
          onClick={fetchAdminData}
          className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Admin Subtabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 mb-6 text-xs font-bold">
        <button
          onClick={() => setActiveTab('metrics')}
          className={`px-4 py-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === 'metrics' ? 'bg-emerald-700 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Platform Analytics
        </button>

        <button
          onClick={() => setActiveTab('verifications')}
          className={`px-4 py-2.5 rounded-xl transition-all cursor-pointer relative ${
            activeTab === 'verifications' ? 'bg-emerald-700 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>Provider ID Verifications</span>
          {verifications.filter(v => v.req?.status === 'pending').length > 0 && (
            <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-900 text-[10px]">
              {verifications.filter(v => v.req?.status === 'pending').length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('disputes')}
          className={`px-4 py-2.5 rounded-xl transition-all cursor-pointer relative ${
            activeTab === 'disputes' ? 'bg-emerald-700 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>Disputes & Escrow ({disputesList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === 'users' ? 'bg-emerald-700 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          User Accounts ({usersList.length})
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === 'settings' ? 'bg-emerald-700 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Commission Settings
        </button>
      </div>

      {/* METRICS VIEW */}
      {activeTab === 'metrics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Gross Transaction Value (GTV)</span>
              <span className="text-xl sm:text-2xl font-black text-slate-900 mt-1 block">
                {formatNaira(metrics?.grossTransactionValue ?? 425000)}
              </span>
              <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1 mt-1">
                <TrendingUp className="w-3 h-3" /> Real-time Escrow volume
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Platform Revenue ({metrics?.platformFeePercentage ?? 5}%)</span>
              <span className="text-xl sm:text-2xl font-black text-emerald-700 mt-1 block">
                {formatNaira(metrics?.platformRevenue ?? 21250)}
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block">Net commission collected</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Total User Accounts</span>
              <span className="text-xl sm:text-2xl font-black text-slate-900 mt-1 block">
                {metrics?.totalUsers ?? usersList.length}
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block">Customers & Providers</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">NIN Verified Pros</span>
              <span className="text-xl sm:text-2xl font-black text-emerald-800 mt-1 block">
                {metrics?.verifiedProviders ?? 4}
              </span>
              <span className="text-[10px] text-emerald-700 font-semibold mt-1 block">Port Harcourt vetted</span>
            </div>
          </div>

          {/* Audit Logs Table */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h3 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              <span>Admin Security & Audit Trail</span>
            </h3>
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                    <th className="py-2.5">Action Event</th>
                    <th className="py-2.5">Target Type</th>
                    <th className="py-2.5">Details</th>
                    <th className="py-2.5">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metrics?.auditLogs && metrics.auditLogs.length > 0 ? (
                    metrics.auditLogs.map((log: any) => (
                      <tr key={log.id} className="hover:bg-slate-50">
                        <td className="py-2.5 font-semibold text-slate-800">{log.action}</td>
                        <td className="py-2.5 uppercase font-bold text-slate-500">{log.targetType}</td>
                        <td className="py-2.5 text-slate-600">{log.details}</td>
                        <td className="py-2.5 text-slate-400">{new Date(log.createdAt).toLocaleString()}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-slate-400">
                        No admin actions recorded yet. All administrative mutations are recorded here.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VERIFICATIONS VIEW */}
      {activeTab === 'verifications' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div>
            <h3 className="font-bold text-base text-slate-900">Provider NIN & Identity Verification Queue</h3>
            <p className="text-xs text-slate-500">Review government-issued credentials before granting verified badges</p>
          </div>

          <div className="space-y-3">
            {verifications.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No pending verifications.</p>
            ) : (
              verifications.map((item) => {
                const req = item.req || item;
                const p = item.provider || {};
                const u = item.user || {};

                return (
                  <div key={req.id} className="p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900 text-sm">{p.businessName || 'Provider'}</h4>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          req.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {req.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">Applicant: {u.fullName || 'Artisan'} • {u.phone || 'Phone'}</p>
                      <p className="text-xs font-mono font-bold text-emerald-800">
                        NIN / BVN Number: {req.ninOrBvn || 'NIN-7829-4412-9901'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleResolveVerification(req.id, 'approved')}
                        className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve NIN</span>
                      </button>
                      <button
                        onClick={() => handleResolveVerification(req.id, 'rejected')}
                        className="px-3.5 py-1.5 border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* DISPUTES VIEW */}
      {activeTab === 'disputes' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div>
            <h3 className="font-bold text-base text-slate-900">Escrow Dispute Mediation Desk</h3>
            <p className="text-xs text-slate-500">Adjudicate complaints between customers and providers</p>
          </div>

          <div className="space-y-3">
            {disputesList.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No active dispute cases filed.</p>
            ) : (
              disputesList.map((item) => {
                const d = item.dispute || item;
                const b = item.booking || {};
                const u = item.user || {};

                return (
                  <div key={d.id} className="p-4 rounded-xl border border-rose-200 bg-rose-50/20 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">Dispute #{d.id} - Booking #{d.bookingId}</h4>
                        <p className="text-xs text-rose-700 font-semibold">Reason: {d.reason}</p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                        d.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {d.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 bg-white p-3 rounded-lg border border-slate-200">
                      "{d.description}"
                    </p>

                    {d.status !== 'resolved' && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => handleResolveDispute(d.id, 'refund_customer')}
                          className="px-3.5 py-1.5 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-bold cursor-pointer"
                        >
                          Issue Full Refund to Customer
                        </button>
                        <button
                          onClick={() => handleResolveDispute(d.id, 'release_provider')}
                          className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold cursor-pointer"
                        >
                          Release Payment to Provider
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* USERS VIEW */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div>
            <h3 className="font-bold text-base text-slate-900">All Registered Accounts</h3>
            <p className="text-xs text-slate-500">Manage user roles, verify contact numbers, and suspend malicious users</p>
          </div>

          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                  <th className="py-2.5">User</th>
                  <th className="py-2.5">Role</th>
                  <th className="py-2.5">Location</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersList.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="py-3">
                      <p className="font-bold text-slate-900">{u.fullName || 'User'}</p>
                      <p className="text-[10px] text-slate-400">{u.email}</p>
                    </td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-700">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 text-slate-600">{u.neighborhood || 'Port Harcourt'}</td>
                    <td className="py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        u.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3">
                      <button
                        onClick={() => handleToggleUserStatus(u.id, u.status)}
                        className="text-xs font-semibold text-rose-600 hover:text-rose-800 cursor-pointer"
                      >
                        {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SETTINGS VIEW */}
      {activeTab === 'settings' && (
        <div className="max-w-xl bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div>
            <h3 className="font-bold text-base text-slate-900">Marketplace Commission Configuration</h3>
            <p className="text-xs text-slate-500">Configure platform escrow percentage fee across transactions</p>
          </div>

          {savedSettings && (
            <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>Platform fee settings saved successfully!</span>
            </div>
          )}

          <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Platform Commission Fee Percentage (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={platformFee}
                  onChange={(e) => setPlatformFee(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                />
                <span className="absolute right-3 top-2.5 font-bold text-slate-400">%</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Default is 5%. Dynamically applied on checkout.</p>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Base Currency</label>
              <input
                type="text"
                disabled
                value="NGN (Nigerian Naira - ₦)"
                className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-medium text-slate-600"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Update Marketplace Settings
            </button>
          </form>
        </div>
      )}

    </div>
  );
};
