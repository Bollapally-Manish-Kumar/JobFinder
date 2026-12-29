/**
 * AdminPayments Page — UTR Verification & Payment Audit Ledger
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  X,
  RefreshCw,
  Shield,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import useAuthStore from '../hooks/useAuthStore';

function AdminPayments() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [pendingPayments, setPendingPayments] = useState([]);
  const [allPayments, setAllPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);
  const [activeTab, setActiveTab] = useState('pending');
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(null);
  const [unauthorized, setUnauthorized] = useState(false);

  useEffect(() => {
    if (user && user.role !== 'ADMIN') {
      setUnauthorized(true);
      toast.error('Access denied. Administrator role required.');
      setTimeout(() => navigate('/dashboard'), 2000);
    }
  }, [user, navigate]);

  const fetchPayments = async () => {
    if (user?.role !== 'ADMIN') return;

    setLoading(true);
    try {
      const [pendingRes, allRes] = await Promise.all([
        api.get('/payments/admin/pending'),
        api.get('/payments/admin/all'),
      ]);
      setPendingPayments(pendingRes.data.payments || []);
      setAllPayments(allRes.data.payments || []);
    } catch (error) {
      console.error('Error fetching payments:', error);
      if (error.response?.status === 403) {
        setUnauthorized(true);
        toast.error('Access denied. Administrator role required.');
        setTimeout(() => navigate('/dashboard'), 2000);
      } else {
        toast.error('Failed to fetch payments');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      fetchPayments();
    }
  }, [user]);

  const handleApprove = async (paymentId) => {
    setProcessing(paymentId);
    try {
      await api.post(`/payments/admin/approve/${paymentId}`);
      toast.success('UTR approved and user entitlement activated');
      fetchPayments();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to approve payment');
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (paymentId) => {
    setProcessing(paymentId);
    try {
      await api.post(`/payments/admin/reject/${paymentId}`, {
        reason: rejectReason || 'Payment could not be verified',
      });
      toast.success('Payment request rejected');
      setShowRejectModal(null);
      setRejectReason('');
      fetchPayments();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to reject payment');
    } finally {
      setProcessing(null);
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (unauthorized) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-2">
          <Shield className="w-8 h-8 text-red-400 mx-auto" />
          <h1 className="text-lg font-semibold text-[#F4F6FF]">Access Restricted</h1>
          <p className="text-xs text-[#8A8F98]">Redirecting to workspace...</p>
        </div>
      </div>
    );
  }

  const displayedList = activeTab === 'pending' ? pendingPayments : allPayments;
  const verifiedCount = allPayments.filter((p) => p.status === 'verified').length;
  const rejectedCount = allPayments.filter((p) => p.status === 'rejected').length;

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-white/[0.07]">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F6FF]">
            UTR Verification Ledger
          </h1>
          <p className="text-xs sm:text-sm text-[#8A8F98] mt-0.5">
            Review submitted 12-digit UPI reference numbers and manage plan activations.
          </p>
        </div>
        <button
          onClick={fetchPayments}
          disabled={loading}
          className="ws-btn-secondary py-1.5 px-3 text-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#6870FF]' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Horizontal Summary Strip */}
      <div className="ws-panel overflow-hidden grid grid-cols-3 divide-x divide-white/[0.07]">
        <div className="p-4">
          <span className="text-xs text-[#8A8F98] block">Pending review</span>
          <span className="text-2xl font-semibold text-amber-300 tabular-nums mt-0.5 block">
            {pendingPayments.length}
          </span>
        </div>
        <div className="p-4">
          <span className="text-xs text-[#8A8F98] block">Verified</span>
          <span className="text-2xl font-semibold text-emerald-400 tabular-nums mt-0.5 block">
            {verifiedCount}
          </span>
        </div>
        <div className="p-4">
          <span className="text-xs text-[#8A8F98] block">Rejected</span>
          <span className="text-2xl font-semibold text-[#8A8F98] tabular-nums mt-0.5 block">
            {rejectedCount}
          </span>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="ws-panel overflow-hidden">
        <div className="px-5 border-b border-white/[0.07] bg-[#0D0F14] flex items-center gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className={`py-3 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'pending'
                ? 'border-[#6870FF] text-[#F4F6FF]'
                : 'border-transparent text-[#8A8F98] hover:text-[#E6E8F0]'
            }`}
          >
            Pending ({pendingPayments.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`py-3 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'all'
                ? 'border-[#6870FF] text-[#F4F6FF]'
                : 'border-transparent text-[#8A8F98] hover:text-[#E6E8F0]'
            }`}
          >
            All transactions ({allPayments.length})
          </button>
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-5 h-5 text-[#6870FF] animate-spin" />
          </div>
        ) : displayedList.length === 0 ? (
          <div className="py-16 text-center space-y-1">
            <p className="text-sm font-medium text-[#E6E8F0]">
              {activeTab === 'pending' ? 'Queue clear' : 'No recorded transactions'}
            </p>
            <p className="text-xs text-[#8A8F98]">
              {activeTab === 'pending'
                ? 'No pending UTR submissions require verification.'
                : 'Submitted UPI payments will appear in this ledger.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead>
                <tr className="text-[#686D77] border-b border-white/[0.07] bg-[#0E1016]">
                  <th className="text-left font-medium px-5 py-2.5">Account</th>
                  <th className="text-left font-medium px-4 py-2.5">Tier &amp; amount</th>
                  <th className="text-left font-medium px-4 py-2.5">UTR reference</th>
                  <th className="text-left font-medium px-4 py-2.5">Submitted</th>
                  <th className="text-left font-medium px-4 py-2.5">Status</th>
                  <th className="text-right font-medium px-5 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {displayedList.map((payment) => (
                  <tr key={payment.id} className="hover:bg-white/[0.015]">
                    <td className="px-5 py-3">
                      <div className="font-medium text-[#F4F6FF]">
                        {payment.user?.name || 'Member'}
                      </div>
                      <div className="text-[#8A8F98] text-[11px]">{payment.user?.email}</div>
                      {payment.rejectionReason && (
                        <div className="text-red-300 text-[11px] mt-0.5">
                          Note: {payment.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-[#F4F6FF] font-medium">{payment.plan}</span>
                      <span className="text-[#8A8F98] font-mono ml-1.5 tabular-nums">
                        ₹{payment.amount}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[#CBD0DC] tabular-nums">
                      {payment.utr}
                    </td>
                    <td className="px-4 py-3 text-[#8A8F98] font-mono tabular-nums whitespace-nowrap">
                      {formatDate(payment.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[10px] border ${
                          payment.status === 'verified'
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : payment.status === 'rejected'
                            ? 'bg-red-500/10 border-red-500/30 text-red-300'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                        }`}
                      >
                        {payment.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      {payment.status === 'pending' && (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleApprove(payment.id)}
                            disabled={processing === payment.id}
                            className="ws-btn-contrast py-1 px-2.5 text-xs"
                          >
                            <Check className="w-3 h-3" />
                            <span>Approve</span>
                          </button>
                          <button
                            onClick={() => setShowRejectModal(payment.id)}
                            disabled={processing === payment.id}
                            className="ws-btn-secondary py-1 px-2.5 text-xs text-red-300"
                          >
                            <X className="w-3 h-3" />
                            <span>Reject</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject Reason Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4">
          <div className="bg-[#101218] border border-white/[0.1] rounded-xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-semibold text-[#F4F6FF]">Reject UTR Submission</h3>
            <p className="text-xs text-[#8A8F98]">
              Provide an optional note explaining why the UTR reference could not be verified.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for rejection (optional)..."
              className="ws-input text-xs"
              rows={3}
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setShowRejectModal(null);
                  setRejectReason('');
                }}
                className="ws-btn-secondary py-1.5 px-3 text-xs"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReject(showRejectModal)}
                disabled={Boolean(processing)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-red-500/90 hover:bg-red-500 text-white text-xs font-medium transition-colors"
              >
                {processing ? 'Rejecting...' : 'Confirm rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPayments;
