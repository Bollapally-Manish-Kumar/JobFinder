/**
 * AxonApply™ — Queue Triage & Application Kit Workbench
 */

import { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Shield,
  Chrome,
  AlertTriangle,
  ExternalLink,
  Plus,
  RefreshCw,
  ClipboardCheck,
  Clock,
  Copy,
  Check,
  Loader2,
  Bookmark,
  Upload,
  Download,
  Play,
  SkipForward,
  Search,
  Globe,
  X,
} from 'lucide-react';
import useAuthStore from '../hooks/useAuthStore';
import SEO from '../components/SEO';
import { safeUrl } from '../utils/safeUrl';
import profileService from '../services/profileService';
import {
  getAxonApplySummary,
  prepareAxonApplyKit,
  fillAxonApplyForm,
  completeAxonApplyWorkflow,
  logAxonApplyEvent,
} from '../services/axonApplyService';

function AxonApply() {
  const { user, token, refreshUser } = useAuthStore();
  const resumeInputRef = useRef(null);

  const [loadingSummary, setLoadingSummary] = useState(true);
  const [summary, setSummary] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('not_connected');
  const [uploadingResume, setUploadingResume] = useState(false);

  const [leftTab, setLeftTab] = useState('queue'); // 'queue' | 'history'
  const [queueSearch, setQueueSearch] = useState('');
  const [queueFilter, setQueueFilter] = useState('QUEUED'); // QUEUED | ALL | APPLIED | SKIPPED

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customJob, setCustomJob] = useState({
    jobTitle: '',
    company: '',
    location: '',
    jobUrl: '',
    jobDescription: '',
  });

  const [preparingKit, setPreparingKit] = useState(false);
  const [activeKit, setActiveKit] = useState(null);
  const [kitTab, setKitTab] = useState('form'); // 'form' | 'coverLetter' | 'match'
  const [filledFields, setFilledFields] = useState([]);
  const [coverLetterText, setCoverLetterText] = useState('');
  const [newQuestionLabel, setNewQuestionLabel] = useState('');
  const [addingQuestion, setAddingQuestion] = useState(false);
  const [saveToProfileEnabled, setSaveToProfileEnabled] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const fetchSummary = async () => {
    try {
      setLoadingSummary(true);
      const data = await getAxonApplySummary();
      setSummary(data);
      return data;
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to load AxonApply workspace');
      return null;
    } finally {
      setLoadingSummary(false);
    }
  };

  useEffect(() => {
    if (token) {
      refreshUser();
      fetchSummary();
    }
  }, [token]);

  useEffect(() => {
    const handler = (event) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      if (event?.data?.type === 'AXONAPPLY_CONNECTED_ACK') {
        setConnectionStatus('connected');
        toast.success('AxonApply Chrome Extension connected');
      }
      if (event?.data?.type === 'AXONAPPLY_ERROR') {
        setConnectionStatus('error');
        toast.error(event.data.error || 'Extension error. Refresh and reconnect.');
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  const connectExtension = () => {
    if (!user || !token) return;
    const nameParts = (user.name || '').trim().split(/\s+/);
    const payload = {
      authToken: token,
      profile: {
        fullName: user.name || '',
        firstName: nameParts[0] || '',
        lastName: nameParts.slice(1).join(' ') || '',
        email: user.email || '',
        phone: user.phone || '',
        city: user.city || '',
        state: user.state || '',
        country: user.country || 'India',
        experienceYears: user.experienceYears ?? undefined,
        currentCompany: user.currentCompany || '',
        currentTitle: user.currentTitle || '',
        expectedSalary: user.expectedSalary || '',
        noticePeriod: user.noticePeriod || '',
        skills: user.skills || '',
        linkedin: user.linkedin || '',
        portfolio: user.portfolio || '',
        github: user.github || '',
      },
    };
    window.postMessage({ type: 'AXONAPPLY_CONNECT', payload }, window.location.origin);
    toast('Profile sync dispatched to Chrome Extension');
  };

  const handleInlineResumeUpload = async (file) => {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }
    setUploadingResume(true);
    try {
      await profileService.uploadResume(file);
      await refreshUser();
      await fetchSummary();
      toast.success(`Resume "${file.name}" indexed`);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.response?.data?.error || 'Resume upload failed');
    } finally {
      setUploadingResume(false);
    }
  };

  const filteredQueue = useMemo(() => {
    const list = summary?.quickJobs || [];
    return list.filter((job) => {
      if (queueFilter === 'QUEUED' && (job.queueStatus === 'APPLIED' || job.queueStatus === 'SKIPPED')) {
        return false;
      }
      if (queueFilter === 'APPLIED' && job.queueStatus !== 'APPLIED') return false;
      if (queueFilter === 'SKIPPED' && job.queueStatus !== 'SKIPPED') return false;
      if (queueSearch.trim()) {
        const q = queueSearch.toLowerCase();
        return (
          job.title.toLowerCase().includes(q) ||
          job.company.toLowerCase().includes(q) ||
          (job.location || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [summary, queueFilter, queueSearch]);

  const handlePrepareKit = async (jobPayload) => {
    setPreparingKit(true);
    setShowCustomForm(false);
    try {
      const data = await prepareAxonApplyKit(jobPayload);
      setActiveKit(data);
      setFilledFields(data.formPlan?.fields || []);
      setCoverLetterText(data.coverLetter || '');
      setKitTab('form');
      toast.success(`Prepared application kit for ${data.job.company}`);
      fetchSummary();
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to prepare application kit');
    } finally {
      setPreparingKit(false);
    }
  };

  const handleStartQueue = () => {
    const nextJob = (summary?.quickJobs || []).find(
      (j) => j.queueStatus !== 'APPLIED' && j.queueStatus !== 'SKIPPED'
    );
    if (!nextJob) {
      toast('No pending roles in your queue');
      return;
    }
    handlePrepareKit({
      jobId: nextJob.id,
      jobTitle: nextJob.title,
      company: nextJob.company,
      location: nextJob.location,
      jobUrl: nextJob.url,
      jobDescription: nextJob.description,
    });
  };

  const advanceToNextInQueue = (latestSummary, excludeUrl) => {
    const jobs = latestSummary?.quickJobs || summary?.quickJobs || [];
    const nextJob = jobs.find(
      (j) =>
        j.queueStatus !== 'APPLIED' &&
        j.queueStatus !== 'SKIPPED' &&
        j.url !== excludeUrl
    );
    if (nextJob) {
      handlePrepareKit({
        jobId: nextJob.id,
        jobTitle: nextJob.title,
        company: nextJob.company,
        location: nextJob.location,
        jobUrl: nextJob.url,
        jobDescription: nextJob.description,
      });
    } else {
      setActiveKit(null);
      toast.success('All queued roles processed');
    }
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    if (!customJob.jobTitle.trim() || !customJob.company.trim() || !customJob.jobUrl.trim()) {
      toast.error('Enter role title, company, and portal URL');
      return;
    }
    handlePrepareKit(customJob);
  };

  const handleAddCustomQuestion = async () => {
    const label = newQuestionLabel.trim();
    if (!label || !activeKit) return;
    setAddingQuestion(true);
    try {
      const customField = {
        id: `f_custom_${Date.now()}`,
        label,
        type: 'textarea',
        required: true,
      };
      const data = await fillAxonApplyForm({
        jobContext: {
          title: activeKit.job.title,
          company: activeKit.job.company,
          location: activeKit.job.location,
          description: activeKit.job.description,
        },
        fields: [customField],
      });
      if (data.fields?.length) {
        setFilledFields((prev) => [...prev, ...data.fields]);
        setNewQuestionLabel('');
        toast.success('Drafted answer for custom prompt');
      }
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to draft answer');
    } finally {
      setAddingQuestion(false);
    }
  };

  const handleFieldValueChange = (fieldId, nextValue) => {
    setFilledFields((prev) =>
      prev.map((f) => {
        if (f.id !== fieldId) return f;
        const resolved = Boolean(nextValue && String(nextValue).trim());
        return {
          ...f,
          value: nextValue,
          status: resolved ? 'USER_VERIFIED' : 'NEEDS_REVIEW',
          badge: resolved ? (f.source === 'AI_GENERATED' ? 'purple' : 'green') : 'amber',
        };
      })
    );
  };

  const copyText = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text || '');
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      toast.error('Copy failed');
    }
  };

  const downloadCoverLetter = () => {
    if (!coverLetterText || !activeKit) return;
    const blob = new Blob([coverLetterText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Cover_Letter_${activeKit.job.company.replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSkipAndNext = async () => {
    if (!activeKit) return;
    setSubmitting(true);
    try {
      await logAxonApplyEvent({
        jobTitle: activeKit.job.title,
        company: activeKit.job.company,
        platform: activeKit.portal.platform,
        jobUrl: activeKit.job.url,
        status: 'SKIPPED',
        decision: 'SKIP',
        reasonCodes: activeKit.skipDecision?.reasonCodes || ['USER_SKIPPED'],
      });
      toast('Role skipped');
      const fresh = await fetchSummary();
      advanceToNextInQueue(fresh, activeKit.job.url);
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to skip job');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkSubmittedAndNext = async () => {
    if (!activeKit) return;
    setSubmitting(true);
    try {
      const saveProfileFields = {};
      if (saveToProfileEnabled) {
        for (const f of filledFields) {
          if (f.canSaveToProfile && f.value && String(f.value).trim()) {
            saveProfileFields[f.fieldType] = String(f.value).trim();
          }
        }
      }

      const data = await completeAxonApplyWorkflow({
        jobId: activeKit.job.id || undefined,
        jobTitle: activeKit.job.title,
        company: activeKit.job.company,
        platform: activeKit.portal.platform,
        jobUrl: activeKit.job.url,
        resumeVersion: activeKit.resumeRecommendation?.selectedVersion || 'Primary Uploaded Resume (PDF)',
        decision: activeKit.skipDecision?.decision || 'APPLY',
        reasonCodes: activeKit.skipDecision?.reasonCodes || [],
        notes: 'Submitted via AxonApply 1-Click Kit',
        saveProfileFields,
      });

      toast.success(
        data.savedProfileKeys?.length
          ? `Logged submission & updated ${data.savedProfileKeys.length} profile attribute(s)`
          : `Logged submission to ${activeKit.job.company}`
      );
      refreshUser();
      const fresh = await fetchSummary();
      advanceToNextInQueue(fresh, activeKit.job.url);
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to log application');
    } finally {
      setSubmitting(false);
    }
  };

  const queuedCount = (summary?.quickJobs || []).filter(
    (j) => j.queueStatus !== 'APPLIED' && j.queueStatus !== 'SKIPPED'
  ).length;

  const readinessScore = summary?.profileReadiness?.score ?? 0;

  return (
    <div className="space-y-4 pb-8">
      <SEO
        title="AxonApply™ — Application Co-Pilot & Triage Workbench | GoAxonAI"
        description="Prepare tailored cover letters, fit scores, and screening answers across your job queue while keeping final submission under your control."
        url="https://www.goaxonai.in/axon-apply"
      />

      {/* Top Workbench Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-3 border-b border-white/[0.07]">
        <div>
          <div className="flex items-baseline gap-3">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F6FF]">
              AxonApply
            </h1>
            <span className="text-xs font-mono text-[#8A8F98] tabular-nums">
              {queuedCount} queued · {summary?.stats?.total ?? 0} logged
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#8A8F98] mt-0.5">
            Assemble screening answers, tailored cover letters, and role fit diagnostics before you submit on the employer portal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Profile Readiness Link */}
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#101218] border border-white/[0.08] hover:border-white/[0.16] text-xs text-[#CBD0DC] transition-colors"
            title="Update profile attributes"
          >
            <span className="text-[#8A8F98]">Profile</span>
            <span className="font-mono font-medium text-[#F4F6FF] tabular-nums">{readinessScore}%</span>
          </Link>

          {/* Extension Bridge Control */}
          <div className="inline-flex items-center rounded-lg bg-[#101218] border border-white/[0.08] overflow-hidden">
            <button
              type="button"
              onClick={connectExtension}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E6E8F0] hover:bg-white/[0.04] transition-colors"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  connectionStatus === 'connected'
                    ? 'bg-emerald-400'
                    : connectionStatus === 'error'
                    ? 'bg-red-400'
                    : 'bg-[#686D77]'
                }`}
              />
              <Chrome className="w-3.5 h-3.5 text-[#8A8F98]" />
              <span>{connectionStatus === 'connected' ? 'Extension synced' : 'Sync extension'}</span>
            </button>
            <Link
              to="/axonapply/install"
              className="px-2.5 py-1.5 border-l border-white/[0.08] text-[11px] text-[#8A8F98] hover:text-[#F4F6FF] hover:bg-white/[0.04] transition-colors"
            >
              Setup
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setShowCustomForm((v) => !v)}
            className={`ws-btn-secondary py-1.5 px-3 text-xs ${
              showCustomForm ? 'border-[#6870FF]/50 text-[#F4F6FF]' : ''
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-[#8A8F98]" />
            <span>External URL</span>
          </button>

          <button
            type="button"
            onClick={handleStartQueue}
            disabled={preparingKit || queuedCount === 0}
            className="ws-btn-contrast py-1.5 px-3.5 text-xs"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Run queue ({queuedCount})</span>
          </button>
        </div>
      </div>

      {/* Missing Resume Inline Notice */}
      {!loadingSummary && !summary?.profileReadiness?.hasResume && (
        <div className="ws-panel border-l-2 border-l-[#6870FF] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-[#F4F6FF]">
              Base resume PDF not attached
            </p>
            <p className="text-xs text-[#8A8F98]">
              Upload your PDF resume so AxonApply can verify role alignment, cite real experience in cover letters, and fill technical screening fields.
            </p>
          </div>
          <div className="flex-shrink-0">
            <input
              ref={resumeInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => handleInlineResumeUpload(e.target.files?.[0])}
            />
            <button
              type="button"
              disabled={uploadingResume}
              onClick={() => resumeInputRef.current?.click()}
              className="ws-btn-primary py-1.5 px-3.5 text-xs"
            >
              {uploadingResume ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploadingResume ? 'Indexing...' : 'Attach PDF resume'}</span>
            </button>
          </div>
        </div>
      )}

      {/* External Job URL Drawer */}
      {showCustomForm && (
        <form onSubmit={handleCustomSubmit} className="ws-panel p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-[#F4F6FF]">
              Prepare kit for external posting
            </h2>
            <button
              type="button"
              onClick={() => setShowCustomForm(false)}
              className="text-[#8A8F98] hover:text-white p-1"
              aria-label="Close external URL form"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              placeholder="Role title *"
              value={customJob.jobTitle}
              onChange={(e) => setCustomJob((p) => ({ ...p, jobTitle: e.target.value }))}
              className="ws-input py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Company *"
              value={customJob.company}
              onChange={(e) => setCustomJob((p) => ({ ...p, company: e.target.value }))}
              className="ws-input py-2 text-xs"
            />
            <input
              type="url"
              required
              placeholder="Application URL (https://...) *"
              value={customJob.jobUrl}
              onChange={(e) => setCustomJob((p) => ({ ...p, jobUrl: e.target.value }))}
              className="ws-input py-2 text-xs"
            />
          </div>
          <textarea
            rows={3}
            placeholder="Paste job description (optional — enables fit scoring and tailored cover letter)"
            value={customJob.jobDescription}
            onChange={(e) => setCustomJob((p) => ({ ...p, jobDescription: e.target.value }))}
            className="ws-input py-2 text-xs resize-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCustomForm(false)}
              className="ws-btn-secondary py-1.5 px-3 text-xs"
            >
              Cancel
            </button>
            <button type="submit" disabled={preparingKit} className="ws-btn-primary py-1.5 px-4 text-xs">
              {preparingKit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Prepare kit</span>
            </button>
          </div>
        </form>
      )}

      {/* Unified Two-Pane Workbench */}
      <div className="ws-panel overflow-hidden grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-white/[0.07] min-h-[600px]">
        {/* Left 5 Cols: Queue & Activity Ledger */}
        <div className="xl:col-span-5 flex flex-col bg-[#0E1016]">
          {/* Underline Tabs + Refresh */}
          <div className="px-4 border-b border-white/[0.07] flex items-center justify-between bg-[#101218]">
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setLeftTab('queue')}
                className={`py-3 text-xs font-medium border-b-2 transition-colors ${
                  leftTab === 'queue'
                    ? 'border-[#6870FF] text-[#F4F6FF]'
                    : 'border-transparent text-[#8A8F98] hover:text-[#E6E8F0]'
                }`}
              >
                Queue <span className="font-mono text-[11px] ml-1 text-[#686D77]">{queuedCount}</span>
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('history')}
                className={`py-3 text-xs font-medium border-b-2 transition-colors ${
                  leftTab === 'history'
                    ? 'border-[#6870FF] text-[#F4F6FF]'
                    : 'border-transparent text-[#8A8F98] hover:text-[#E6E8F0]'
                }`}
              >
                Activity log{' '}
                <span className="font-mono text-[11px] ml-1 text-[#686D77]">
                  {summary?.stats?.total ?? 0}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={fetchSummary}
              className="p-1.5 rounded-md text-[#8A8F98] hover:text-[#F4F6FF] hover:bg-white/[0.05]"
              title="Refresh queue"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingSummary ? 'animate-spin text-[#6870FF]' : ''}`} />
            </button>
          </div>

          {/* Search & Status Filter Strip */}
          {leftTab === 'queue' && (
            <div className="p-3 border-b border-white/[0.07] space-y-2 bg-[#0F1117]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#686D77] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={queueSearch}
                  onChange={(e) => setQueueSearch(e.target.value)}
                  placeholder="Filter by title, company, or location..."
                  className="ws-input pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
              <div className="flex items-center gap-1">
                {[
                  { id: 'QUEUED', label: 'Queued' },
                  { id: 'ALL', label: 'All' },
                  { id: 'APPLIED', label: 'Applied' },
                  { id: 'SKIPPED', label: 'Skipped' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setQueueFilter(f.id)}
                    className={`text-[11px] font-medium px-2.5 py-1 rounded transition-colors ${
                      queueFilter === f.id
                        ? 'bg-white/[0.09] text-[#F4F6FF]'
                        : 'text-[#8A8F98] hover:text-[#E6E8F0] hover:bg-white/[0.03]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Queue / History Rows */}
          <div className="flex-1 overflow-y-auto max-h-[580px] divide-y divide-white/[0.06] custom-sidebar-scroll">
            {leftTab === 'queue' ? (
              filteredQueue.length === 0 ? (
                <div className="py-16 px-6 text-center space-y-2">
                  <p className="text-sm font-medium text-[#E6E8F0]">No roles in this view</p>
                  <p className="text-xs text-[#8A8F98]">
                    Save roles from the feed or paste an external posting URL to build a kit.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowCustomForm(true)}
                    className="ws-btn-secondary text-xs py-1.5 px-3 mt-2"
                  >
                    Add external URL
                  </button>
                </div>
              ) : (
                filteredQueue.map((job) => {
                  const isSelected =
                    activeKit?.job?.id === job.id || activeKit?.job?.url === job.url;
                  const statusDot =
                    job.queueStatus === 'APPLIED'
                      ? 'bg-emerald-400'
                      : job.queueStatus === 'SKIPPED'
                      ? 'bg-[#686D77]'
                      : 'bg-[#6870FF]';

                  return (
                    <div
                      key={job.id}
                      className={`relative px-4 py-3.5 transition-colors ${
                        isSelected ? 'bg-[#6870FF]/[0.08]' : 'hover:bg-white/[0.025]'
                      }`}
                    >
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 inset-y-0 w-[2px] bg-[#6870FF]"
                        />
                      )}

                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-[#F4F6FF] truncate">
                            {job.title}
                          </div>
                          <div className="text-xs text-[#8A8F98] truncate mt-0.5">
                            {job.company} · {job.location || 'Remote'}
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#AEB4C2] flex-shrink-0">
                          <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
                          <span className="capitalize">{job.queueStatus.toLowerCase()}</span>
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-[11px] text-[#686D77]">
                          {job.saved && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/[0.04] text-[#AEB4C2]">
                              <Bookmark className="w-2.5 h-2.5 text-[#6870FF]" /> Shortlisted
                            </span>
                          )}
                          <span className="font-mono text-[10px]">
                            {job.portal?.platform || job.source}
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={preparingKit}
                          onClick={() =>
                            handlePrepareKit({
                              jobId: job.id,
                              jobTitle: job.title,
                              company: job.company,
                              location: job.location,
                              jobUrl: job.url,
                              jobDescription: job.description,
                            })
                          }
                          className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                            isSelected
                              ? 'bg-[#6870FF] text-white'
                              : 'bg-white/[0.06] hover:bg-white/[0.12] text-[#F4F6FF]'
                          }`}
                        >
                          {isSelected ? 'Rebuild kit' : 'Prepare kit'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )
            ) : (summary?.events || []).length === 0 ? (
              <div className="py-16 px-6 text-center space-y-1.5">
                <Clock className="w-5 h-5 mx-auto text-[#5E636E]" />
                <p className="text-xs text-[#8A8F98]">No recorded application events yet.</p>
              </div>
            ) : (
              (summary?.events || []).map((ev) => (
                <div key={ev.id} className="px-4 py-3 space-y-1 hover:bg-white/[0.02]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#F4F6FF] truncate">{ev.jobTitle}</div>
                      <div className="text-[11px] text-[#8A8F98] truncate">
                        {ev.company} · {ev.platform}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                        ev.status === 'APPLIED'
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                          : ev.status === 'SKIPPED'
                          ? 'border-white/[0.08] bg-white/[0.03] text-[#8A8F98]'
                          : 'border-[#6870FF]/30 bg-[#6870FF]/10 text-[#C9CEFF]'
                      }`}
                    >
                      {ev.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#686D77]">
                    <span className="truncate">{ev.resumeVersion || 'Base profile'}</span>
                    <a
                      href={safeUrl(ev.jobUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#AEB4C2] hover:text-white inline-flex items-center gap-1 flex-shrink-0"
                    >
                      Portal <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right 7 Cols: Application Kit Inspector */}
        <div className="xl:col-span-7 flex flex-col bg-[#101218]">
          {preparingKit ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-3">
              <Loader2 className="w-6 h-6 text-[#6870FF] animate-spin" />
              <h3 className="text-sm font-semibold text-[#F4F6FF]">
                Assembling application kit
              </h3>
              <p className="text-xs text-[#8A8F98] max-w-sm leading-relaxed">
                Evaluating role requirements, drafting tailored cover letter, and mapping profile answers to portal screening fields.
              </p>
            </div>
          ) : !activeKit ? (
            <div className="flex-1 flex flex-col justify-between p-6 sm:p-8">
              <div className="max-w-lg space-y-4 my-auto">
                <div className="space-y-1.5">
                  <p className="text-xs font-mono text-[#686D77]">Inspector idle</p>
                  <h2 className="text-lg font-semibold text-[#F4F6FF] tracking-tight">
                    Select a queued role to assemble an application kit
                  </h2>
                  <p className="text-xs sm:text-sm text-[#8A8F98] leading-relaxed">
                    Each kit pre-fills standard screening prompts from your verified profile, drafts a role-specific cover letter, and flags qualification gaps before you open the portal.
                  </p>
                </div>

                <div className="grid sm:grid-cols-3 gap-3 pt-2">
                  {[
                    {
                      title: 'Form mapping',
                      desc: 'Auto-populates contact, links, experience, and custom screening answers.',
                    },
                    {
                      title: 'Tailored letter',
                      desc: 'Grounded strictly in your uploaded resume and target role description.',
                    },
                    {
                      title: 'Human verification',
                      desc: 'Nothing is auto-submitted; you review and submit directly on the portal.',
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="p-3 rounded-lg bg-[#0C0E13] border border-white/[0.06] space-y-1"
                    >
                      <p className="text-xs font-medium text-[#E6E8F0]">{item.title}</p>
                      <p className="text-[11px] text-[#8A8F98] leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleStartQueue}
                    disabled={queuedCount === 0}
                    className="ws-btn-primary text-xs py-2 px-4"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Prepare next role ({queuedCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCustomForm(true)}
                    className="ws-btn-secondary text-xs py-2 px-3.5"
                  >
                    Paste external URL
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Active Kit Header */}
              <div className="px-5 pt-4 pb-0 border-b border-white/[0.07] bg-[#0D0F14]">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-[#F4F6FF] truncate">
                      {activeKit.job.title}
                    </h2>
                    <p className="text-xs text-[#8A8F98] mt-0.5">
                      {activeKit.job.company} · {activeKit.portal.platform} ·{' '}
                      <span className="font-mono text-[11px]">
                        Tier {activeKit.portal.tier} ({activeKit.portal.mode})
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {activeKit.matchResult && (
                      <span className="px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.08] text-[#F4F6FF] text-xs font-mono tabular-nums">
                        {activeKit.matchResult.matchScore}% fit
                      </span>
                    )}
                    <span
                      className={`px-2.5 py-1 rounded-md text-xs font-mono border ${
                        activeKit.skipDecision.decision === 'APPLY'
                          ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                          : activeKit.skipDecision.decision === 'SKIP'
                          ? 'bg-red-500/10 text-red-300 border-red-500/30'
                          : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      {activeKit.skipDecision.decision}
                    </span>
                  </div>
                </div>

                {/* Underline Sub-Tabs */}
                <div className="flex items-center gap-6">
                  {[
                    { id: 'form', label: `Form fields (${filledFields.length})` },
                    { id: 'coverLetter', label: 'Cover letter' },
                    { id: 'match', label: 'Fit & risk check' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setKitTab(t.id)}
                      className={`py-2.5 text-xs font-medium border-b-2 transition-colors ${
                        kitTab === t.id
                          ? 'border-[#6870FF] text-[#F4F6FF]'
                          : 'border-transparent text-[#8A8F98] hover:text-[#E6E8F0]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Kit Tab Body */}
              <div className="flex-1 p-5 max-h-[500px] overflow-y-auto space-y-4 custom-sidebar-scroll">
                {kitTab === 'form' && (
                  <>
                    {/* Custom Screening Question Input */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newQuestionLabel}
                        onChange={(e) => setNewQuestionLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomQuestion();
                          }
                        }}
                        placeholder="Paste an extra screening question from the portal to draft a response..."
                        className="ws-input py-2 text-xs flex-1"
                      />
                      <button
                        type="button"
                        disabled={addingQuestion || !newQuestionLabel.trim()}
                        onClick={handleAddCustomQuestion}
                        className="ws-btn-secondary py-2 px-3 text-xs flex-shrink-0"
                      >
                        {addingQuestion ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                        <span>Draft</span>
                      </button>
                    </div>

                    {/* Structured Form Fields */}
                    <div className="divide-y divide-white/[0.06] border border-white/[0.07] rounded-lg bg-[#0C0E13] overflow-hidden">
                      {filledFields.map((field) => {
                        const provenance =
                          field.badge === 'green'
                            ? { dot: 'bg-emerald-400', text: 'Profile' }
                            : field.badge === 'purple'
                            ? { dot: 'bg-[#6870FF]', text: 'AI draft' }
                            : { dot: 'bg-amber-400', text: 'Review needed' };

                        return (
                          <div key={field.id} className="p-3.5 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-xs font-medium text-[#E6E8F0]">
                                {field.label}
                                {field.required && <span className="text-red-400 ml-1">*</span>}
                              </label>
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#8A8F98]">
                                  <span className={`w-1.5 h-1.5 rounded-full ${provenance.dot}`} />
                                  {provenance.text}
                                </span>
                                {field.value && (
                                  <button
                                    type="button"
                                    onClick={() => copyText(field.id, field.value)}
                                    className="p-1 rounded hover:bg-white/[0.06] text-[#8A8F98] hover:text-white transition-colors"
                                    title="Copy field value"
                                  >
                                    {copiedId === field.id ? (
                                      <Check className="w-3 h-3 text-emerald-400" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>

                            {field.type === 'textarea' ? (
                              <textarea
                                rows={3}
                                value={field.value}
                                onChange={(e) => handleFieldValueChange(field.id, e.target.value)}
                                className="ws-input py-2 text-xs bg-[#101218]"
                              />
                            ) : (
                              <input
                                type="text"
                                value={field.value}
                                onChange={(e) => handleFieldValueChange(field.id, e.target.value)}
                                placeholder={field.reason}
                                className="ws-input py-1.5 text-xs bg-[#101218]"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <label className="flex items-center gap-2 text-xs text-[#8A8F98] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={saveToProfileEnabled}
                        onChange={(e) => setSaveToProfileEnabled(e.target.checked)}
                        className="accent-[#6870FF] rounded"
                      />
                      <span>Sync newly verified fields back to my profile</span>
                    </label>
                  </>
                )}

                {kitTab === 'coverLetter' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-[#8A8F98]">
                        Drafted for <strong className="text-[#F4F6FF] font-medium">{activeKit.job.company}</strong>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyText('coverLetter', coverLetterText)}
                          className="ws-btn-secondary py-1.5 px-2.5 text-xs"
                        >
                          {copiedId === 'coverLetter' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>Copy</span>
                        </button>
                        <button
                          type="button"
                          onClick={downloadCoverLetter}
                          className="ws-btn-secondary py-1.5 px-2.5 text-xs"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>.txt</span>
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={13}
                      value={coverLetterText}
                      onChange={(e) => setCoverLetterText(e.target.value)}
                      placeholder="Tailored cover letter..."
                      className="ws-input p-4 text-xs sm:text-sm leading-relaxed bg-[#0C0E13]"
                    />
                  </div>
                )}

                {kitTab === 'match' && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-[#0C0E13] border border-white/[0.07] space-y-2">
                      <p className="text-xs sm:text-sm font-medium text-[#F4F6FF]">
                        {activeKit.skipDecision.summary}
                      </p>
                      {activeKit.skipDecision.warnings?.map((w, i) => (
                        <div key={i} className="text-xs text-amber-300/90 flex items-start gap-2 pt-1">
                          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-amber-400" />
                          <span>{w}</span>
                        </div>
                      ))}
                    </div>

                    {activeKit.matchResult ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-4 rounded-lg bg-[#0C0E13] border border-white/[0.07] space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#E6E8F0]">Matched skills</span>
                            <span className="font-mono text-[#686D77]">
                              {(activeKit.matchResult.matchedSkills || []).length}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {(activeKit.matchResult.matchedSkills || []).map((s) => (
                              <span
                                key={s}
                                className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.07] text-[#E6E8F0]"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="p-4 rounded-lg bg-[#0C0E13] border border-white/[0.07] space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#E6E8F0]">Missing skills</span>
                            <span className="font-mono text-[#686D77]">
                              {(activeKit.matchResult.missingSkills || []).length}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {(activeKit.matchResult.missingSkills || []).map((s) => (
                              <span
                                key={s}
                                className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded bg-white/[0.03] border border-white/[0.07] text-[#AEB4C2]"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-lg bg-[#0C0E13] border border-white/[0.07] text-xs text-[#8A8F98]">
                        Attach a base resume PDF and select a posting with a full description to compute detailed skill alignment.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Human-in-the-Loop Verification Bar */}
              <div className="px-5 py-3.5 border-t border-white/[0.07] bg-[#0D0F14] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[#8A8F98]">
                  <Shield className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                  <span>Manual submission gate — review answers and submit on portal</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSkipAndNext}
                    className="ws-btn-secondary py-1.5 px-3 text-xs"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    <span>Skip</span>
                  </button>

                  <a
                    href={safeUrl(activeKit.job.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ws-btn-secondary py-1.5 px-3.5 text-xs border-[#6870FF]/40 text-[#C9CEFF]"
                  >
                    <span>Open portal</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleMarkSubmittedAndNext}
                    className="ws-btn-contrast py-1.5 px-3.5 text-xs"
                  >
                    {submitting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ClipboardCheck className="w-3.5 h-3.5" />
                    )}
                    <span>Confirm submitted</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AxonApply;
