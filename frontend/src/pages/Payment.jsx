/**
 * Payment Page — Architectural Pricing Matrix, Subscription Status & UPI Verification
 */

import { useState, useEffect } from 'react';
import {
  Check,
  Smartphone,
  Shield,
  Loader2,
  Copy,
  ExternalLink,
  AlertCircle,
  Clock,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import paymentService from '../services/paymentService';
import { BACKEND_BASE_URL } from '../services/api';
import useAuthStore from '../hooks/useAuthStore';
import SEO from '../components/SEO';

const PLANS = {
  BASIC_PLUS: {
    id: 'BASIC_PLUS',
    name: 'Basic Plus',
    price: 10,
    quotaSummary: '3 AI operations / 30 days',
    description: 'Essential full-catalog access and resume generation for focused searches.',
    features: [
      '3 AI operations across matching, resume, and AxonApply',
      'Full unlocked job feed access',
      'AxonResume builder access',
      'Shortlist & pipeline tracking',
      'Verified member status',
    ],
  },
  AI: {
    id: 'AI',
    name: 'AI Pro',
    price: 20,
    recommended: true,
    quotaSummary: '5 AI operations / 30 days',
    description: 'Deeper skill-gap diagnostics and tailored recommendations across roles.',
    features: [
      '5 AI operations across matching, resume, and AxonApply',
      'Everything in Basic Plus',
      'Detailed match score breakdown',
      'Skill gap & keyword coverage insights',
      'Tailored rewrite recommendations',
    ],
  },
  PRO_PLUS: {
    id: 'PRO_PLUS',
    name: 'Pro Plus',
    price: 30,
    tag: 'Extended',
    quotaSummary: '6 AI operations / 30 days',
    description: 'Higher evaluation ceiling with priority support and early feature access.',
    features: [
      '6 AI operations across matching, resume, and AxonApply',
      'Everything in AI Pro',
      'Priority verification & support',
      'Extended pipeline analytics',
      'Early access to workflow tools',
    ],
  },
  ULTIMATE: {
    id: 'ULTIMATE',
    name: 'Ultimate',
    price: 50,
    tag: 'Unmetered',
    quotaSummary: 'Unlimited AI + LaTeX source',
    description: 'Unrestricted diagnostics and job-specific PDF & LaTeX typesetting.',
    features: [
      'Unlimited AI role evaluations',
      'Everything in Pro Plus',
      'Full LaTeX (.tex) resume generator',
      'Per-posting tailored PDF resumes',
      'Single-column ATS typesetting',
      'Priority inference queue',
    ],
  },
};

function Payment() {
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [utr, setUtr] = useState('');
  const [subscription, setSubscription] = useState(null);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [upiDetails, setUpiDetails] = useState(null);
  const [qrData, setQrData] = useState(null);
  const [qrImageError, setQrImageError] = useState(false);

  const { user } = useAuthStore();

  useEffect(() => {
    fetchSubscription();
    fetchHistory();
    fetchUpiDetails();
    fetchQRData();
  }, []);

  const fetchQRData = async () => {
    try {
      const data = await paymentService.getPaymentQR();
      setQrData(data);
    } catch (error) {
      console.error('Failed to fetch QR data:', error);
      setQrData({
        qrUrl: '/uploads/qr/payment-qr.jpg',
        upiId: '9030405493@upi',
      });
    }
  };

  const fetchUpiDetails = async () => {
    try {
      const data = await paymentService.getUpiDetails();
      setUpiDetails(data);
    } catch (error) {
      console.error('Failed to fetch UPI details:', error);
    }
  };

  const fetchSubscription = async () => {
    try {
      const data = await paymentService.getSubscriptionStatus();
      setSubscription(data.subscription);
    } catch (error) {
      console.error('Failed to fetch subscription:', error);
    }
  };

  const fetchHistory = async () => {
    try {
      const data = await paymentService.getPaymentHistory();
      setPaymentHistory(data.payments || []);
    } catch (error) {
      console.error('Failed to fetch history:', error);
    }
  };

  const handleSelectPlan = (planId) => {
    setSelectedPlan(planId);
    setShowPaymentModal(true);
    setUtr('');
    setQrImageError(false);
  };

  const resolvedUpiId = qrData?.upiId || upiDetails?.upiId || '9030405493@upi';

  const copyUpiId = () => {
    navigator.clipboard.writeText(resolvedUpiId);
    toast.success('UPI ID copied');
  };

  const openUpiApp = () => {
    const plan = PLANS[selectedPlan];
    if (!plan) return;
    const upiLink = paymentService.generateUpiLink(
      resolvedUpiId,
      upiDetails?.name || 'GoAxon AI',
      plan.price,
      `GoAxon AI ${plan.name} Plan`
    );
    window.location.href = upiLink;
  };

  const handleSubmitUTR = async () => {
    if (!utr.trim()) {
      toast.error('Enter your 12-digit UTR number');
      return;
    }

    if (!/^\d{12}$/.test(utr.trim())) {
      toast.error('UTR must be exactly 12 digits');
      return;
    }

    setLoading(true);
    try {
      const plan = PLANS[selectedPlan];
      const result = await paymentService.submitUTR(utr.trim(), selectedPlan, plan.price);

      if (result.success) {
        toast.success(result.message, { duration: 5000 });
        setShowPaymentModal(false);
        setUtr('');
        fetchHistory();
      }
    } catch (error) {
      const errorMsg = error.response?.data?.error || 'Payment submission failed';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const currentPlan = user?.plan || 'BASIC';
  const isAdmin = user?.role === 'ADMIN';
  const isPaid = isAdmin || (user?.paymentVerified && currentPlan !== 'BASIC');
  const hasPendingPayment = paymentHistory.some((p) => p.status === 'pending');
  const planDetails = selectedPlan ? PLANS[selectedPlan] : null;

  const GITHUB_QR_URL =
    'https://raw.githubusercontent.com/Bollapally-Manish-Kumar/JobFinder/main/backend/uploads/qr/payment-qr.jpg';
  const fullQrUrl = qrData?.qrUrl
    ? /^https?:\/\//i.test(qrData.qrUrl)
      ? qrData.qrUrl
      : `${BACKEND_BASE_URL}${qrData.qrUrl.startsWith('/') ? '' : '/'}${qrData.qrUrl}`
    : GITHUB_QR_URL;

  const paymentModalContent = showPaymentModal && planDetails && (
    <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4">
      <div className="bg-[#101218] border border-white/[0.1] rounded-xl max-w-md w-full overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between bg-[#0D0F14]">
          <div>
            <p className="text-[11px] font-mono text-[#8A8F98]">UPI Checkout · 30 days</p>
            <h2 className="text-base font-semibold text-[#F4F6FF] mt-0.5">
              {planDetails.name} — ₹{planDetails.price}
            </h2>
          </div>
          <button
            onClick={() => setShowPaymentModal(false)}
            className="p-1.5 rounded-md text-[#8A8F98] hover:text-white hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Step 1 */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F6FF]">
              <span className="w-5 h-5 rounded bg-white/[0.08] font-mono text-[11px] flex items-center justify-center text-[#E6E8F0]">
                1
              </span>
              <span>Transfer ₹{planDetails.price} via UPI</span>
            </div>

            {!qrImageError && (
              <div className="bg-white rounded-lg p-3.5 flex flex-col items-center mx-auto max-w-[210px]">
                <img
                  src={fullQrUrl}
                  alt="UPI Payment QR"
                  className="w-40 h-40 object-contain"
                  onError={() => setQrImageError(true)}
                />
                <span className="text-[11px] text-zinc-700 font-medium mt-1.5 tabular-nums">
                  Scan with any UPI app · ₹{planDetails.price}
                </span>
              </div>
            )}

            {/* Always show copyable UPI ID */}
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0C0E13] border border-white/[0.08]">
              <div className="min-w-0">
                <span className="text-[10px] text-[#686D77] block">UPI ID</span>
                <span className="text-xs font-mono text-[#F4F6FF] truncate block">
                  {resolvedUpiId}
                </span>
              </div>
              <button
                type="button"
                onClick={copyUpiId}
                className="ws-btn-ghost text-xs flex-shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
            </div>

            <button
              type="button"
              onClick={openUpiApp}
              className="ws-btn-secondary w-full py-2 text-xs"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Open UPI app</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>

          {/* Step 2 */}
          <div className="pt-4 border-t border-white/[0.07] space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F6FF]">
              <span className="w-5 h-5 rounded bg-white/[0.08] font-mono text-[11px] flex items-center justify-center text-[#E6E8F0]">
                2
              </span>
              <span>Submit 12-digit UTR reference</span>
            </div>

            <p className="text-xs text-[#8A8F98] leading-relaxed flex items-start gap-2">
              <AlertCircle className="w-3.5 h-3.5 text-[#686D77] flex-shrink-0 mt-0.5" />
              <span>
                Copy the 12-digit UTR / UPI reference number from your payment receipt so an administrator can activate your plan.
              </span>
            </p>

            <input
              type="text"
              placeholder="000000000000"
              value={utr}
              onChange={(e) => setUtr(e.target.value.replace(/\D/g, '').slice(0, 12))}
              className="ws-input font-mono tracking-[0.2em] text-center text-base py-2.5 tabular-nums"
              maxLength={12}
              autoFocus
            />

            <button
              onClick={handleSubmitUTR}
              disabled={loading || utr.trim().length !== 12}
              className="ws-btn-contrast w-full py-2.5 text-xs"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{loading ? 'Submitting UTR...' : 'Submit for verification'}</span>
            </button>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-white/[0.07] bg-[#0D0F14] flex items-center justify-center gap-1.5 text-[11px] text-[#686D77]">
          <Clock className="w-3.5 h-3.5" />
          <span>Typical verification time: under 60 minutes</span>
        </div>
      </div>
    </div>
  );

  const pendingNotice = hasPendingPayment && (
    <div className="ws-panel border-l-2 border-l-amber-400 px-4 py-3 flex items-center gap-3">
      <Clock className="w-4 h-4 text-amber-400 flex-shrink-0" />
      <div>
        <p className="text-xs font-semibold text-[#F4F6FF]">UTR verification in progress</p>
        <p className="text-xs text-[#8A8F98]">
          Your submitted payment reference is queued for administrator review (typically within 1 hour).
        </p>
      </div>
    </div>
  );

  const historyLedger = paymentHistory.length > 0 && (
    <div className="ws-panel overflow-hidden">
      <div className="px-5 py-3.5 border-b border-white/[0.07] bg-[#0D0F14]">
        <h2 className="text-sm font-semibold text-[#F4F6FF]">Billing Ledger</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-[#686D77] border-b border-white/[0.07] bg-[#0E1016]">
              <th className="px-5 py-2.5 text-left font-medium">Date</th>
              <th className="px-4 py-2.5 text-left font-medium">Tier</th>
              <th className="px-4 py-2.5 text-left font-medium">Amount</th>
              <th className="px-4 py-2.5 text-left font-medium">Status</th>
              <th className="px-5 py-2.5 text-right font-medium">UTR reference</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {paymentHistory.map((payment) => (
              <tr key={payment.id} className="hover:bg-white/[0.015]">
                <td className="px-5 py-3 text-[#CBD0DC] tabular-nums">
                  {new Date(payment.createdAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </td>
                <td className="px-4 py-3 text-[#F4F6FF] font-medium">
                  {PLANS[payment.plan]?.name || payment.plan}
                </td>
                <td className="px-4 py-3 text-[#F4F6FF] font-mono tabular-nums">
                  ₹{payment.amount}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono border ${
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
                <td className="px-5 py-3 text-right text-[#8A8F98] font-mono tabular-nums">
                  {payment.utr || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  /* ─── ACTIVE SUBSCRIBER VIEW ─── */
  if (isPaid && subscription?.isActive) {
    const upgradeTiers = Object.entries(PLANS).filter(([planId]) => {
      const planOrder = ['BASIC', 'BASIC_PLUS', 'AI', 'PRO_PLUS', 'ULTIMATE'];
      return planOrder.indexOf(planId) > planOrder.indexOf(currentPlan);
    });

    return (
      <div className="space-y-6 pb-10">
        <SEO
          title="Subscription & Billing | GoAxonAI"
          description="Manage your active GoAxonAI subscription and billing history."
          url="https://www.goaxonai.in/payment"
          noIndex={true}
        />

        <div className="pb-3 border-b border-white/[0.07]">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F6FF]">
            Subscription &amp; Billing
          </h1>
          <p className="text-xs sm:text-sm text-[#8A8F98] mt-0.5">
            Active plan entitlement, renewal window, and verified UPI transactions.
          </p>
        </div>

        {pendingNotice}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Active Subscription Specification */}
          <div className="lg:col-span-7 ws-panel overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.07] bg-[#0D0F14] flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono text-[#8A8F98]">Current entitlement</span>
                <h2 className="text-base font-semibold text-[#F4F6FF] mt-0.5">
                  {PLANS[currentPlan]?.name || currentPlan}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-xs font-medium text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Active
              </span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-white/[0.07] border-b border-white/[0.07]">
              <div className="p-4">
                <span className="text-[11px] text-[#686D77] block">Activated</span>
                <span className="text-xs sm:text-sm font-medium text-[#F4F6FF] tabular-nums mt-0.5 block">
                  {subscription.paidAt
                    ? new Date(subscription.paidAt).toLocaleDateString()
                    : '—'}
                </span>
              </div>
              <div className="p-4">
                <span className="text-[11px] text-[#686D77] block">Valid until</span>
                <span className="text-xs sm:text-sm font-medium text-[#F4F6FF] tabular-nums mt-0.5 block">
                  {subscription.expiresAt
                    ? new Date(subscription.expiresAt).toLocaleDateString()
                    : '—'}
                </span>
              </div>
              <div className="p-4">
                <span className="text-[11px] text-[#686D77] block">Remaining</span>
                <span className="text-xs sm:text-sm font-semibold text-[#868DFF] tabular-nums mt-0.5 block">
                  {subscription.daysRemaining} days
                </span>
              </div>
            </div>

            <div className="p-5 space-y-2.5">
              <span className="text-xs font-medium text-[#8A8F98] block">Included capabilities</span>
              <ul className="grid sm:grid-cols-2 gap-2">
                {(PLANS[currentPlan]?.features || []).map((feature, index) => (
                  <li key={index} className="flex items-center gap-2 text-xs text-[#CBD0DC]">
                    <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Upgrade Options */}
          {upgradeTiers.length > 0 && (
            <div className="lg:col-span-5 ws-panel overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/[0.07] bg-[#0D0F14]">
                <h3 className="text-xs font-semibold text-[#F4F6FF]">Available upgrades</h3>
              </div>
              <div className="divide-y divide-white/[0.06]">
                {upgradeTiers.map(([planId, plan]) => (
                  <div
                    key={planId}
                    className="p-4 flex items-center justify-between gap-4 hover:bg-white/[0.015]"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-[#F4F6FF]">{plan.name}</h4>
                        <span className="text-xs font-mono text-[#8A8F98] tabular-nums">
                          ₹{plan.price}/mo
                        </span>
                      </div>
                      <p className="text-xs text-[#8A8F98] mt-0.5">{plan.quotaSummary}</p>
                    </div>
                    <button
                      onClick={() => handleSelectPlan(planId)}
                      className="ws-btn-secondary py-1.5 px-3 text-xs flex-shrink-0"
                    >
                      Upgrade
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {historyLedger}
        {paymentModalContent}
      </div>
    );
  }

  /* ─── STANDARD PRICING MATRIX VIEW ─── */
  return (
    <div className="space-y-6 pb-10">
      <SEO
        title="Plans & Billing | GoAxonAI"
        description="Transparent monthly plans for GoAxonAI job discovery, resume diagnostics, and LaTeX resume generation. Pay via UPI with zero auto-debit."
        keywords="pricing, plans, subscription, AI job matching, resume builder, GoAxonAI pricing"
        url="https://www.goaxonai.in/payment"
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-white/[0.07]">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F6FF]">
            Plans &amp; Billing
          </h1>
          <p className="text-xs sm:text-sm text-[#8A8F98] mt-0.5">
            30-day access passes paid via UPI · No recurring auto-debit · Administrator verified.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 text-xs text-[#8A8F98]">
          <span>Current tier:</span>
          <span className="font-mono text-[#F4F6FF] px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08]">
            {currentPlan}
          </span>
        </div>
      </div>

      {pendingNotice}

      {/* Architectural 4-Column Pricing Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        {Object.entries(PLANS).map(([planId, plan]) => {
          const isFeatured = Boolean(plan.recommended);

          return (
            <div
              key={planId}
              className={`rounded-xl p-5 flex flex-col justify-between transition-colors ${
                isFeatured
                  ? 'bg-[#131622] border border-[#6870FF]/55 shadow-[0_1px_0_0_rgba(104,112,255,0.25)_inset]'
                  : 'bg-[#101218] border border-white/[0.08] hover:border-white/[0.14]'
              }`}
            >
              <div className="space-y-4">
                {/* Tier Name + Non-Overlapping Tag */}
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-[#F4F6FF]">{plan.name}</h2>
                  {isFeatured ? (
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#6870FF]/20 border border-[#6870FF]/40 text-[#C9CEFF]">
                      Recommended
                    </span>
                  ) : plan.tag ? (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[#8A8F98]">
                      {plan.tag}
                    </span>
                  ) : null}
                </div>

                {/* Tabular Price */}
                <div className="pb-4 border-b border-white/[0.07]">
                  <div className="flex items-baseline gap-1">
                    <span className="text-sm text-[#8A8F98]">₹</span>
                    <span className="text-3xl font-semibold tracking-tight text-[#F4F6FF] tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-xs text-[#686D77]">/ 30 days</span>
                  </div>
                  <p className="text-xs font-mono text-[#868DFF] mt-1.5">{plan.quotaSummary}</p>
                  <p className="text-xs text-[#8A8F98] mt-1.5 leading-relaxed">
                    {plan.description}
                  </p>
                </div>

                {/* Feature Checklist */}
                <ul className="space-y-2 text-xs">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-2 text-[#CBD0DC]">
                      <Check className="w-3.5 h-3.5 text-[#6870FF] flex-shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6">
                <button
                  type="button"
                  onClick={() => handleSelectPlan(planId)}
                  className={
                    isFeatured
                      ? 'ws-btn-contrast w-full py-2.5 text-xs'
                      : 'ws-btn-secondary w-full py-2.5 text-xs hover:border-[#6870FF]/50'
                  }
                >
                  <span>Select {plan.name} · ₹{plan.price}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Note */}
      <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-[#686D77] pt-1">
        <span className="inline-flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-emerald-400" />
          Direct UPI transfer with manual UTR verification — zero stored card details.
        </span>
        <span>All prices in INR (₹) inclusive of taxes.</span>
      </div>

      {historyLedger}
      {paymentModalContent}
    </div>
  );
}

export default Payment;
