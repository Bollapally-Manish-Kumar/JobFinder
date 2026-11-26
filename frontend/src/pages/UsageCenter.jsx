import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  BarChart3,
  HelpCircle,
  Send,
  Bot,
  Shield,
  Lock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  UserCheck,
  FileText
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import useAuthStore from '../hooks/useAuthStore';
import SEO from '../components/SEO';
import { readUsageStats } from '../utils/usageMetrics';

const PERMISSION_LABELS = {
  'jobs:read': { label: 'View & Search Job Listings', category: 'Jobs & Map' },
  'jobs:save': { label: 'Bookmark & Save Jobs', category: 'Jobs & Map' },
  'jobs:map_view': { label: 'Interactive Bangalore & Global Job Map', category: 'Jobs & Map' },
  'jobs:create': { label: 'Create Jobs with AI Auto-Fill', category: 'Admin Operations' },
  'jobs:delete': { label: 'Delete Database Job Listings', category: 'Admin Operations' },
  'jobs:scrape_trigger': { label: 'Trigger Manual Job Scrapers', category: 'Admin Operations' },
  'ai:resume_analyze': { label: 'Groq AI Resume Analyzer & ATS Score', category: 'AI Suite' },
  'ai:jd_match': { label: 'Groq AI Direct JD ↔ Resume Matcher', category: 'AI Suite' },
  'ai:db_match': { label: 'Groq AI Database Job Matcher', category: 'AI Suite' },
  'resume:generate_pdf': { label: 'AxonResume™ Tailored PDF Generator', category: 'AI Suite' },
  'resume:generate_latex': { label: 'AxonResume™ Raw LaTeX Source Export', category: 'AI Suite' },
  'applications:track': { label: 'End-to-End Application Tracker', category: 'Account' },
  'admin:dashboard': { label: 'Access Admin Control Panel', category: 'Admin Operations' },
  'admin:users_manage': { label: 'View All Registered Users', category: 'Admin Operations' },
  'admin:roles_assign': { label: 'Assign USER / ADMIN RBAC Roles & Tiers', category: 'Admin Operations' },
  'admin:payments_verify': { label: 'Approve / Reject UPI Payment Requests', category: 'Admin Operations' },
  'admin:qr_manage': { label: 'Manage Payment QR Settings', category: 'Admin Operations' }
};

function UsageCenter() {
  const { user, updateUser } = useAuthStore();
  const [openFaq, setOpenFaq] = useState(-1);
  const [usageStats, setUsageStats] = useState(() => readUsageStats());
  const [rbacData, setRbacData] = useState(null);
  const [policyOverview, setPolicyOverview] = useState(null);
  const [loadingRbac, setLoadingRbac] = useState(true);
  const [switching, setSwitching] = useState(false);

  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    {
      id: 1,
      role: 'bot',
      text: 'Hi! I am Axon RBAC & Usage Assistant. Ask me about ADMIN vs USER permissions, RBAC terms, quotas, AxonMatch, or AxonResume.',
    },
  ]);

  const fetchRbacProfile = async () => {
    setLoadingRbac(true);
    try {
      const res = await api.get('/auth/rbac');
      if (res.data?.success) {
        setRbacData(res.data.rbac);
        setPolicyOverview(res.data.policyOverview);
        if (res.data.user) {
          updateUser(res.data.user);
        }
      }
    } catch (error) {
      console.error('Failed to load RBAC profile:', error);
    } finally {
      setLoadingRbac(false);
    }
  };

  useEffect(() => {
    fetchRbacProfile();
    const syncUsageStats = () => setUsageStats(readUsageStats());
    syncUsageStats();
    window.addEventListener('focus', syncUsageStats);
    window.addEventListener('storage', syncUsageStats);
    window.addEventListener('goaxonai:usage-updated', syncUsageStats);

    return () => {
      window.removeEventListener('focus', syncUsageStats);
      window.removeEventListener('storage', syncUsageStats);
      window.removeEventListener('goaxonai:usage-updated', syncUsageStats);
    };
  }, []);

  const handleSwitchRoleOrPlan = async (targetRole, targetPlan, resetQuota = false) => {
    setSwitching(true);
    try {
      const res = await api.post('/auth/switch-role', {
        role: targetRole,
        plan: targetPlan,
        resetQuota
      });
      if (res.data?.success) {
        setRbacData(res.data.rbac);
        updateUser(res.data.user);
        toast.success(res.data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update RBAC role');
    } finally {
      setSwitching(false);
    }
  };

  const activeRole = rbacData?.role || user?.role || 'USER';
  const activePlan = rbacData?.plan || user?.plan || 'BASIC';
  const grantedPermissions = new Set(rbacData?.permissions || []);
  const allPermissions = Object.keys(PERMISSION_LABELS);

  const aiLimit = rbacData?.quotas?.aiMatchesLimit ?? (activeRole === 'ADMIN' ? 'Unlimited' : 5);
  const aiUsed = rbacData?.quotas?.aiMatchesUsed ?? user?.aiMatchCount ?? usageStats.aiMatches;
  const resumeLimit = rbacData?.quotas?.resumeBuildsLimit ?? (activeRole === 'ADMIN' ? 'Unlimited' : 3);
  const trackedLimit = rbacData?.quotas?.trackedAppsLimit ?? (activeRole === 'ADMIN' ? 'Unlimited' : 100);

  const getUsagePercent = (value, limit) => {
    if (limit === 'Unlimited') return value > 0 ? 20 : 0;
    if (!limit || limit <= 0) return 0;
    return Math.min(100, Math.round((value / limit) * 100));
  };

  const faqItems = [
    {
      q: 'What is the difference between ADMIN and USER roles in GoAxonAI?',
      a: 'ADMIN has full unrestricted access across all 17 system permissions, unlimited AI quotas, scraper triggers, job creation/deletion, payment verification, and user role assignment. USER has read-only access to jobs/map and tiered quotas for AI tools with zero access to /api/admin/* endpoints.',
    },
    {
      q: 'How are USER AI quotas enforced?',
      a: 'Each USER plan has a defined RBAC quota (BASIC: 5 AI ops, BASIC_PLUS: 15, AI: 50, PRO_PLUS: 150, ULTIMATE: Unlimited). The enforceAIQuota middleware verifies remaining quota before executing Groq AI operations.',
    },
    {
      q: 'Will AxonApply auto-submit applications?',
      a: 'No. GoAxonAI only assists with filling. Submission always requires your explicit click.',
    },
  ];

  const suggestionPrompts = [
    'What permissions do Admins get?',
    'What are the USER RBAC terms?',
    'How do I switch between ADMIN and USER?',
    'What does Unlimited quota mean?',
  ];

  const getBotReply = (rawQuestion) => {
    const question = String(rawQuestion || '').toLowerCase();
    if (question.includes('admin')) {
      return 'Admins hold the ADMIN role with all 17 permissions granted, including unlimited Groq AI operations, manual scraper control, AI job upload/deletion, UPI payment approval, and User RBAC management.';
    }
    if (question.includes('user') || question.includes('term') || question.includes('rbac')) {
      return 'Standard Users (USER role) can browse jobs, explore the Job Map, track applications, and run AI Resume Analysis & JD Matching within their plan tier quota, but are blocked from all /api/admin/* endpoints with HTTP 403.';
    }
    if (question.includes('switch')) {
      return 'Use the Role & Tier Simulator right at the top of this page (or the button at the bottom of the left sidebar) to switch between ADMIN and USER tiers anytime.';
    }
    if (question.includes('unlimited')) {
      return 'Unlimited means there is no hard cap on AI Resume Analyses, JD Matches, or PDF Resume builds. Both ADMINs and ULTIMATE tier users receive Unlimited quotas.';
    }
    return 'I can help explain ADMIN vs USER permissions, RBAC terms of access, plan quotas, AxonMatch, and AxonResume.';
  };

  const sendChatMessage = (messageText) => {
    const text = String(messageText || '').trim();
    if (!text) return;
    setChatMessages((prev) => [
      ...prev,
      { id: Date.now(), role: 'user', text },
      { id: Date.now() + 1, role: 'bot', text: getBotReply(text) }
    ]);
    setChatInput('');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <SEO
        title="RBAC Policy, Usage & Trust Center | GoAxonAI"
        description="Inspect your active Role-Based Access Control (RBAC) permissions, ADMIN vs USER access terms, and feature usage quotas."
        noIndex={true}
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-[#F4F6FF] flex items-center gap-2.5">
            <Shield className="w-7 h-7 text-primary-400" />
            RBAC Policy, Usage & Trust Center
          </h1>
          <p className="text-dark-400 text-sm mt-1">
            Role-Based Access Control (RBAC) governance, live permission matrix, and quota enforcement for Admins & Users.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-wider border flex items-center gap-1.5 ${
            activeRole === 'ADMIN'
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'bg-primary-500/20 text-primary-300 border-primary-500/40'
          }`}>
            <UserCheck className="w-4 h-4" />
            Active Role: {activeRole} ({activePlan})
          </span>
          <button
            type="button"
            onClick={fetchRbacProfile}
            className="btn-secondary py-1.5 px-3 text-xs flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingRbac ? 'animate-spin' : ''}`} />
            Sync
          </button>
        </div>
      </div>

      {/* Live RBAC Role & Tier Switcher Card */}
      <div className="card p-5 md:p-6 border border-primary-500/35 bg-gradient-to-r from-dark-800/90 to-dark-900/90">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#F4F6FF] flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary-400" />
              Live RBAC Role & Tier Simulator
            </h2>
            <p className="text-xs sm:text-sm text-dark-300 mt-1">
              Switch your live session between <strong className="text-emerald-300">ADMIN (Full Unrestricted Access)</strong> and <strong className="text-primary-300">USER (Tiered Quotas & Admin Restricted)</strong> to test RBAC enforcement across the app.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={switching}
              onClick={() => handleSwitchRoleOrPlan('ADMIN', 'ULTIMATE', false)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                activeRole === 'ADMIN'
                  ? 'bg-emerald-500 text-black border-emerald-400 shadow-lg shadow-emerald-500/25'
                  : 'bg-dark-900 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/20'
              }`}
            >
              👑 ADMIN (Full Access)
            </button>
            <button
              type="button"
              disabled={switching}
              onClick={() => handleSwitchRoleOrPlan('USER', 'BASIC', false)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                activeRole === 'USER' && activePlan === 'BASIC'
                  ? 'bg-[#6870FF] text-[#F4F6FF] border-primary-400 shadow-lg shadow-primary-500/25'
                  : 'bg-dark-900 text-dark-200 border-dark-700 hover:border-primary-500/40'
              }`}
            >
              👤 USER • BASIC (5 AI Quota)
            </button>
            <button
              type="button"
              disabled={switching}
              onClick={() => handleSwitchRoleOrPlan('USER', 'AI', false)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                activeRole === 'USER' && activePlan === 'AI'
                  ? 'bg-[#6870FF] text-[#F4F6FF] border-primary-400 shadow-lg shadow-primary-500/25'
                  : 'bg-dark-900 text-dark-200 border-dark-700 hover:border-primary-500/40'
              }`}
            >
              👤 USER • AI Tier (50 Quota)
            </button>
            <button
              type="button"
              disabled={switching}
              onClick={() => handleSwitchRoleOrPlan('USER', 'ULTIMATE', false)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                activeRole === 'USER' && activePlan === 'ULTIMATE'
                  ? 'bg-[#6870FF] text-[#F4F6FF] border-primary-400 shadow-lg shadow-primary-500/25'
                  : 'bg-dark-900 text-dark-200 border-dark-700 hover:border-primary-500/40'
              }`}
            >
              👤 USER • ULTIMATE
            </button>
            <button
              type="button"
              disabled={switching}
              onClick={() => handleSwitchRoleOrPlan(activeRole, activePlan, true)}
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-dark-800 hover:bg-dark-700 text-dark-300 border border-dark-600"
              title="Reset AI usage counter to 0"
            >
              Reset Quota Counter
            </button>
          </div>
        </div>
      </div>

      {/* RBAC Permissions Matrix & Quotas Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left 7 cols: Granular RBAC Permissions Matrix */}
        <div className="lg:col-span-7 card p-5 md:p-6 border border-dark-700/80">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base md:text-lg font-bold text-[#F4F6FF] flex items-center gap-2">
              <Lock className="w-4 h-4 text-primary-400" />
              Active RBAC Permissions Matrix ({grantedPermissions.size} / {allPermissions.length} Granted)
            </h2>
            {activeRole === 'ADMIN' && (
              <Link
                to="/admin-dashboard"
                className="text-xs font-bold px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30"
              >
                Open Admin Panel →
              </Link>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-2.5">
            {allPermissions.map((permKey) => {
              const info = PERMISSION_LABELS[permKey];
              const isGranted = activeRole === 'ADMIN' || grantedPermissions.has(permKey);
              return (
                <div
                  key={permKey}
                  className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                    isGranted
                      ? 'bg-dark-900/70 border-emerald-500/25 text-[#F4F6FF]'
                      : 'bg-dark-900/30 border-red-500/20 text-dark-400 opacity-75'
                  }`}
                >
                  {isGranted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold leading-snug">{info.label}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <code className="text-[10px] font-mono text-primary-300 bg-primary-500/10 px-1.5 py-0.5 rounded">
                        {permKey}
                      </code>
                      <span className="text-[10px] text-dark-400">{info.category}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 5 cols: Active Role Quotas & RBAC Terms */}
        <div className="lg:col-span-5 space-y-6">
          {/* Quota Snapshot */}
          <div className="card p-5 border border-dark-700/80">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[#F4F6FF] font-bold text-base inline-flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary-400" />
                Role Quota Enforcement
              </h2>
              <span className="text-xs px-2.5 py-1 rounded-full bg-primary-500/15 border border-primary-500/30 text-primary-300 font-semibold">
                {rbacData?.label || `${activeRole} • ${activePlan}`}
              </span>
            </div>

            <div className="space-y-4">
              {[
                { key: 'aiMatches', label: 'Groq AI Resume & JD Operations', value: aiUsed, limit: aiLimit },
                { key: 'resumeBuilds', label: 'AxonResume™ PDF / LaTeX Builds', value: usageStats.resumeBuilds, limit: resumeLimit },
                { key: 'trackedApps', label: 'Tracked Applications Capacity', value: usageStats.trackedApps, limit: trackedLimit },
              ].map((item) => {
                const pct = getUsagePercent(item.value, item.limit);
                return (
                  <div key={item.key}>
                    <div className="flex items-center justify-between mb-1.5 text-xs sm:text-sm">
                      <span className="text-dark-200 font-medium">{item.label}</span>
                      <span className="text-primary-300 font-semibold">
                        {item.limit === 'Unlimited' ? `${item.value} / ∞ Unlimited` : `${item.value} / ${item.limit}`}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-dark-700 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#6870FF] to-[#868DFF] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RBAC Terms & Governance Policies */}
          <div className="card p-5 border border-dark-700/80">
            <h3 className="text-[#F4F6FF] font-bold text-base mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary-400" />
              RBAC Terms of Access & Governance
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                <p className="font-bold text-emerald-300 uppercase tracking-wider mb-1.5">
                  👑 ADMIN Role Terms (Full System Access)
                </p>
                <ul className="space-y-1 text-dark-200 list-disc list-inside">
                  {(policyOverview?.adminTerms || [
                    'Full read/write/delete privileges across all job listings and AI scrapers.',
                    'Unrestricted, unlimited access to Groq AI Resume Analyzer, JD Matcher, and PDF/LaTeX Resume Generator.',
                    'Authorized to view all users, assign USER/ADMIN roles, modify subscription tiers, and reset usage quotas.',
                    'Authorized to approve or reject UPI payment verification requests.'
                  ]).map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 rounded-xl bg-primary-500/10 border border-primary-500/25">
                <p className="font-bold text-primary-300 uppercase tracking-wider mb-1.5">
                  👤 USER Role Terms (Standard & Tiered Access)
                </p>
                <ul className="space-y-1 text-dark-200 list-disc list-inside">
                  {(policyOverview?.userTerms || [
                    'Standard Users (USER role) have read-only access to the Job Dashboard and Interactive Job Map.',
                    'Users cannot create, modify, or delete database job listings, trigger background scrapers, or access Admin endpoints.',
                    'AI usage quotas are governed by the active User Plan tier (BASIC: 5, BASIC_PLUS: 15, AI: 50, PRO_PLUS: 150, ULTIMATE: Unlimited).',
                    'Attempting to access administrative routes (/api/admin/*) with a USER token is rejected with HTTP 403.'
                  ]).map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom FAQ & Assistant */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5 border border-dark-700/70">
          <h3 className="text-[#F4F6FF] font-semibold mb-3 inline-flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-primary-400" />
            RBAC & Platform FAQ
          </h3>
          <div className="space-y-2">
            {faqItems.map((item, idx) => (
              <button
                key={item.q}
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="w-full text-left rounded-xl border border-dark-700 bg-dark-800/40 px-3.5 py-2.5 hover:border-dark-600 transition-colors"
              >
                <p className="text-sm font-medium text-[#F4F6FF]">{item.q}</p>
                {openFaq === idx && <p className="text-xs text-dark-300 mt-1.5 leading-relaxed">{item.a}</p>}
              </button>
            ))}
          </div>
        </div>

        <div className="card p-5 border border-dark-700/70">
          <div className="flex items-center gap-2 mb-3">
            <Bot className="w-4 h-4 text-primary-400" />
            <p className="text-sm text-[#F4F6FF] font-semibold">RBAC & Usage Assistant</p>
          </div>

          <div className="max-h-44 overflow-y-auto space-y-2 mb-3 pr-1">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'bot' && <Bot className="w-4 h-4 text-primary-400 mt-0.5 shrink-0" />}
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-primary-500/20 border border-primary-500/40 text-primary-100'
                      : 'bg-dark-800 border border-dark-700 text-dark-200'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {suggestionPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendChatMessage(prompt)}
                className="text-[11px] px-2.5 py-1 rounded-full bg-dark-800 border border-dark-700 text-dark-300 hover:text-white"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendChatMessage(chatInput);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about RBAC roles, permissions, or quotas..."
              className="input py-2 text-xs"
            />
            <button type="submit" className="btn-primary py-2 px-3 rounded-xl">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default UsageCenter;
