/**
 * AdminDashboard Page — Administrative Operations Console
 */

import { safeUrl } from '../utils/safeUrl.js';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload,
  Check,
  X,
  RefreshCw,
  Plus,
  Trash2,
  ExternalLink,
  Loader2,
  AlertCircle,
  Image,
  Play,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import paymentService from '../services/paymentService';
import useAuthStore from '../hooks/useAuthStore';

function AdminDashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('jobs');
  const [loading, setLoading] = useState(false);
  const [unauthorized, setUnauthorized] = useState(false);

  const [jobTitle, setJobTitle] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [creatingJob, setCreatingJob] = useState(false);
  const [adminJobs, setAdminJobs] = useState([]);

  const [qrFile, setQrFile] = useState(null);
  const [qrPreview, setQrPreview] = useState(null);
  const [currentQrUrl, setCurrentQrUrl] = useState(null);
  const [uploadingQr, setUploadingQr] = useState(false);

  const [pendingRequests, setPendingRequests] = useState([]);
  const [processing, setProcessing] = useState(null);

  const [scrapingStatus, setScrapingStatus] = useState(null);
  const [triggeringScrape, setTriggeringScrape] = useState(false);

  const [rbacUsers, setRbacUsers] = useState([]);
  const [updatingUserId, setUpdatingUserId] = useState(null);

  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    if (user && !isAdmin) {
      setUnauthorized(true);
      toast.error('Access denied. Administrator role required.');
      setTimeout(() => navigate('/dashboard'), 2000);
    }
  }, [user, navigate, isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      fetchData();
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    if (!scrapingStatus?.runState?.isRunning) return;

    const pollId = setInterval(fetchScrapingStatus, 4000);
    return () => clearInterval(pollId);
  }, [isAdmin, scrapingStatus?.runState?.isRunning]);

  const fetchData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchAdminJobs(),
        fetchQrData(),
        fetchPendingRequests(),
        fetchScrapingStatus(),
        fetchRbacUsers(),
      ]);
    } finally {
      setLoading(false);
    }
  };

  const fetchScrapingStatus = async () => {
    try {
      const response = await api.get('/admin/scraping/status');
      setScrapingStatus(response.data.status);
    } catch (error) {
      console.error('Failed to fetch scraping status:', error);
    }
  };

  const fetchRbacUsers = async () => {
    try {
      const response = await api.get('/admin/users');
      setRbacUsers(response.data.users || []);
    } catch (error) {
      console.error('Failed to fetch RBAC users:', error);
    }
  };

  const handleUpdateUserRbac = async (targetUserId, newRole, newPlan, resetQuota = false) => {
    setUpdatingUserId(targetUserId);
    try {
      const response = await api.put(`/admin/users/${targetUserId}/role`, {
        role: newRole,
        plan: newPlan,
        resetQuota,
      });
      if (response.data?.success) {
        toast.success(response.data.message);
        await fetchRbacUsers();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update user role');
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleTriggerScraping = async () => {
    setTriggeringScrape(true);
    try {
      await api.post('/admin/scraping/trigger');
      toast.success('Ingestion worker triggered');
      await fetchScrapingStatus();
    } catch (error) {
      if (error.response?.status === 409) {
        toast('Scraper worker is already running');
        await fetchScrapingStatus();
      } else {
        toast.error(error.response?.data?.message || 'Failed to trigger scraper');
      }
    } finally {
      setTriggeringScrape(false);
    }
  };

  const fetchAdminJobs = async () => {
    try {
      const response = await api.get('/admin/jobs');
      setAdminJobs(response.data.jobs || []);
    } catch (error) {
      console.error('Failed to fetch admin jobs:', error);
    }
  };

  const GITHUB_QR_URL =
    'https://raw.githubusercontent.com/Bollapally-Manish-Kumar/JobFinder/main/backend/uploads/qr/payment-qr.jpg';

  const fetchQrData = async () => {
    try {
      const data = await paymentService.getPaymentQR();
      if (data.qrUrl) {
        setCurrentQrUrl(data.qrUrl.startsWith('http') ? data.qrUrl : GITHUB_QR_URL);
      } else {
        setCurrentQrUrl(GITHUB_QR_URL);
      }
    } catch {
      setCurrentQrUrl(GITHUB_QR_URL);
    }
  };

  const fetchPendingRequests = async () => {
    try {
      const data = await paymentService.getPendingRequests();
      setPendingRequests(data.requests || []);
    } catch (error) {
      console.error('Failed to fetch pending requests:', error);
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!jobTitle.trim() || !jobUrl.trim()) {
      toast.error('Role title and URL are required');
      return;
    }

    try {
      new URL(jobUrl);
    } catch {
      toast.error('Enter a valid URL');
      return;
    }

    setCreatingJob(true);
    try {
      const response = await api.post('/admin/jobs', {
        title: jobTitle.trim(),
        url: jobUrl.trim(),
      });

      if (response.data.success) {
        toast.success('Job published with AI metadata extraction');
        setJobTitle('');
        setJobUrl('');
        fetchAdminJobs();
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || error.response?.data?.error || 'Failed to publish job'
      );
    } finally {
      setCreatingJob(false);
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!confirm('Remove this job posting?')) return;
    try {
      await api.delete(`/admin/jobs/${jobId}`);
      toast.success('Job removed');
      fetchAdminJobs();
    } catch {
      toast.error('Failed to remove job');
    }
  };

  const handleQrFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }

    setQrFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setQrPreview(ev.target?.result);
    reader.readAsDataURL(file);
  };

  const handleUploadQr = async () => {
    if (!qrFile) {
      toast.error('Select a QR code image');
      return;
    }

    setUploadingQr(true);
    try {
      await paymentService.uploadQRCode(qrFile);
      toast.success('Payment QR updated');
      setQrFile(null);
      setQrPreview(null);
      fetchQrData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to upload QR code');
    } finally {
      setUploadingQr(false);
    }
  };

  const handleApproveRequest = async (requestId) => {
    setProcessing(requestId);
    try {
      await paymentService.approveRequest(requestId);
      toast.success('UTR approved and user entitlement upgraded');
      fetchPendingRequests();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to approve');
    } finally {
      setProcessing(null);
    }
  };

  const handleRejectRequest = async (requestId) => {
    const reason = prompt('Rejection reason (optional):');
    setProcessing(requestId);
    try {
      await paymentService.rejectRequest(requestId, reason || 'Payment could not be verified');
      toast.success('UTR request rejected');
      fetchPendingRequests();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to reject');
    } finally {
      setProcessing(null);
    }
  };

  if (unauthorized) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-red-400 mx-auto" />
          <h1 className="text-lg font-semibold text-[#F4F6FF]">Access Restricted</h1>
          <p className="text-xs text-[#8A8F98]">Redirecting to workspace...</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-[#6870FF]" />
      </div>
    );
  }

  const tabs = [
    { id: 'jobs', label: `Catalog Curation (${adminJobs.length})` },
    { id: 'scraping', label: 'Ingestion Workers' },
    {
      id: 'payments',
      label: 'UTR Verification',
      count: pendingRequests.length,
    },
    { id: 'qr', label: 'UPI QR Asset' },
    { id: 'rbac', label: `Users & RBAC (${rbacUsers.length})` },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Header & Underline Tabs */}
      <div className="border-b border-white/[0.07]">
        <div className="flex items-center justify-between gap-4 pb-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F6FF]">
              Operations Console
            </h1>
            <p className="text-xs sm:text-sm text-[#8A8F98] mt-0.5">
              Catalog curation, scraper orchestration, UTR verification, and user role governance.
            </p>
          </div>
          <button onClick={fetchData} className="ws-btn-secondary py-1.5 px-3 text-xs">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync all</span>
          </button>
        </div>

        <div className="flex items-center gap-6 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition-colors inline-flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'border-[#6870FF] text-[#F4F6FF]'
                  : 'border-transparent text-[#8A8F98] hover:text-[#E6E8F0]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-[10px]">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ─── TAB 1: CATALOG CURATION ─── */}
      {activeTab === 'jobs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleCreateJob} className="lg:col-span-5 ws-panel p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#F4F6FF]">Publish Job (AI Auto-Fill)</h2>
              <p className="text-xs text-[#8A8F98] mt-0.5">
                Provide a title and canonical URL; metadata, company, location, and description are extracted automatically.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#AEB4C2] mb-1.5">
                  Role title *
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Senior Backend Engineer"
                  className="ws-input"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#AEB4C2] mb-1.5">
                  Canonical posting URL *
                </label>
                <input
                  type="url"
                  value={jobUrl}
                  onChange={(e) => setJobUrl(e.target.value)}
                  placeholder="https://careers.company.com/jobs/123"
                  className="ws-input"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingJob}
              className="ws-btn-contrast w-full py-2.5 text-xs"
            >
              {creatingJob ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Extracting &amp; publishing...</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Publish posting</span>
                </>
              )}
            </button>
          </form>

          <div className="lg:col-span-7 ws-panel overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.07] bg-[#0D0F14] flex items-center justify-between">
              <h2 className="text-xs font-semibold text-[#F4F6FF]">
                Curated Postings ({adminJobs.length})
              </h2>
              <button onClick={fetchAdminJobs} className="ws-btn-ghost text-xs">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {adminJobs.length === 0 ? (
              <p className="text-xs text-[#8A8F98] text-center py-12">
                No manually published jobs yet.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06] max-h-[480px] overflow-y-auto custom-sidebar-scroll">
                {adminJobs.map((job) => (
                  <div
                    key={job.id}
                    className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-white/[0.015]"
                  >
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-medium text-[#F4F6FF] truncate">
                        {job.title}
                      </h3>
                      <p className="text-xs text-[#8A8F98] truncate">
                        {job.company} · {job.location}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <a
                        href={safeUrl(job.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded text-[#8A8F98] hover:text-white hover:bg-white/[0.05]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        onClick={() => handleDeleteJob(job.id)}
                        className="p-1.5 rounded text-[#686D77] hover:text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 2: INGESTION WORKERS ─── */}
      {activeTab === 'scraping' && (
        <div className="space-y-5">
          <div className="ws-panel overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.07] bg-[#0D0F14] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    scrapingStatus?.runState?.isRunning
                      ? 'bg-[#6870FF] animate-pulse'
                      : scrapingStatus?.runState?.status === 'failed'
                      ? 'bg-red-400'
                      : 'bg-emerald-400'
                  }`}
                />
                <h2 className="text-sm font-semibold text-[#F4F6FF]">
                  Worker state:{' '}
                  <span className="font-mono font-normal text-[#CBD0DC]">
                    {scrapingStatus?.runState?.isRunning
                      ? 'RUNNING'
                      : (scrapingStatus?.runState?.status || 'idle').toUpperCase()}
                  </span>
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={fetchScrapingStatus}
                  className="ws-btn-secondary py-1.5 px-3 text-xs"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
                <button
                  onClick={handleTriggerScraping}
                  disabled={triggeringScrape || scrapingStatus?.runState?.isRunning}
                  className="ws-btn-contrast py-1.5 px-3.5 text-xs"
                >
                  {triggeringScrape || scrapingStatus?.runState?.isRunning ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3 h-3 fill-current" />
                  )}
                  <span>
                    {scrapingStatus?.runState?.isRunning ? 'Running...' : 'Trigger sync'}
                  </span>
                </button>
              </div>
            </div>

            {scrapingStatus ? (
              <div className="divide-y divide-white/[0.07]">
                {/* Metrics Strip */}
                <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/[0.07]">
                  <div className="p-4">
                    <span className="text-xs text-[#8A8F98] block">Catalog size</span>
                    <span className="text-2xl font-semibold text-[#F4F6FF] tabular-nums mt-0.5 block">
                      {scrapingStatus.totalJobs?.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-4">
                    <span className="text-xs text-[#8A8F98] block">Ingested (24h)</span>
                    <span className="text-2xl font-semibold text-emerald-400 tabular-nums mt-0.5 block">
                      +{scrapingStatus.jobsAddedLast24h}
                    </span>
                  </div>
                  <div className="p-4">
                    <span className="text-xs text-[#8A8F98] block">Ingested (2h)</span>
                    <span className="text-2xl font-semibold text-[#868DFF] tabular-nums mt-0.5 block">
                      +{scrapingStatus.jobsAddedLast2h}
                    </span>
                  </div>
                  <div className="p-4">
                    <span className="text-xs text-[#8A8F98] block">Last sync age</span>
                    <span className="text-2xl font-semibold text-[#F4F6FF] tabular-nums mt-0.5 block">
                      {scrapingStatus.hoursSinceLastSync}h
                    </span>
                  </div>
                </div>

                {/* Source Breakdown */}
                <div className="p-5 space-y-3">
                  <h3 className="text-xs font-semibold text-[#F4F6FF]">Source distribution</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {Object.entries(scrapingStatus.jobsBySource || {}).map(([source, count]) => (
                      <div
                        key={source}
                        className="px-3 py-2 rounded-lg bg-[#0C0E13] border border-white/[0.07] flex items-center justify-between text-xs"
                      >
                        <span className="text-[#CBD0DC] truncate">{source}</span>
                        <span className="font-mono text-[#8A8F98] tabular-nums ml-2">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Schedule Metadata */}
                <div className="px-5 py-3 bg-[#0C0E13] flex flex-wrap items-center justify-between gap-2 text-xs text-[#8A8F98]">
                  <span>
                    Next scheduled run:{' '}
                    <strong className="text-[#E6E8F0] font-mono font-normal">
                      {scrapingStatus.nextScheduledRun}
                    </strong>
                  </span>
                  {scrapingStatus.runState?.lastResult && (
                    <span>
                      Last batch: {scrapingStatus.runState.lastResult.totalFound} discovered ·{' '}
                      {scrapingStatus.runState.lastResult.totalSaved} saved
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center">
                <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#6870FF]" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 3: UTR PAYMENTS ─── */}
      {activeTab === 'payments' && (
        <div className="ws-panel overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.07] bg-[#0D0F14] flex items-center justify-between">
            <h2 className="text-xs font-semibold text-[#F4F6FF]">
              Pending UTR Requests ({pendingRequests.length})
            </h2>
            <button onClick={fetchPendingRequests} className="ws-btn-ghost text-xs">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {pendingRequests.length === 0 ? (
            <p className="text-xs text-[#8A8F98] text-center py-12">
              All UTR verification requests have been processed.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {pendingRequests.map((request) => (
                <div
                  key={request.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.015]"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-medium text-[#F4F6FF]">
                        {request.user?.email}
                      </span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#6870FF]/15 border border-[#6870FF]/35 text-[#C9CEFF]">
                        {request.plan} · ₹{request.amount}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#8A8F98]">
                      {request.utr && <span className="font-mono">UTR: {request.utr}</span>}
                      <span>·</span>
                      <span className="tabular-nums">
                        {new Date(request.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleApproveRequest(request.id)}
                      disabled={processing === request.id}
                      className="ws-btn-contrast py-1.5 px-3 text-xs"
                    >
                      {processing === request.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>Approve</span>
                    </button>
                    <button
                      onClick={() => handleRejectRequest(request.id)}
                      disabled={processing === request.id}
                      className="ws-btn-secondary py-1.5 px-3 text-xs text-red-300 hover:border-red-500/40"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 4: QR ASSET ─── */}
      {activeTab === 'qr' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-5 ws-panel p-5 space-y-3">
            <h2 className="text-xs font-semibold text-[#F4F6FF]">Active UPI QR Asset</h2>
            <div className="bg-white rounded-lg p-4 inline-block">
              <img
                src={currentQrUrl || GITHUB_QR_URL}
                alt="Active Payment QR"
                className="w-44 h-44 object-contain"
                onError={(e) => {
                  e.target.src = GITHUB_QR_URL;
                }}
              />
            </div>
          </div>

          <div className="md:col-span-7 ws-panel p-5 space-y-4">
            <div>
              <h2 className="text-xs font-semibold text-[#F4F6FF]">Replace QR Image</h2>
              <p className="text-xs text-[#8A8F98] mt-0.5">
                PNG, JPG, or WebP up to 5 MB. Served immediately in the UPI checkout sheet.
              </p>
            </div>

            <label className="block w-full p-8 border border-dashed border-white/[0.14] rounded-lg hover:border-[#6870FF]/60 bg-[#0C0E13] transition-colors cursor-pointer text-center">
              <input
                type="file"
                accept="image/*"
                onChange={handleQrFileSelect}
                className="hidden"
              />
              {qrPreview ? (
                <img src={qrPreview} alt="Preview" className="w-32 h-32 mx-auto object-contain" />
              ) : (
                <div className="space-y-1.5">
                  <Image className="w-6 h-6 text-[#8A8F98] mx-auto" />
                  <p className="text-xs font-medium text-[#F4F6FF]">Select replacement QR image</p>
                </div>
              )}
            </label>

            {qrFile && (
              <div className="flex items-center justify-between bg-[#0C0E13] border border-white/[0.08] rounded-lg px-3 py-2 text-xs">
                <span className="text-[#F4F6FF] truncate">{qrFile.name}</span>
                <button
                  onClick={() => {
                    setQrFile(null);
                    setQrPreview(null);
                  }}
                  className="text-[#8A8F98] hover:text-red-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              onClick={handleUploadQr}
              disabled={!qrFile || uploadingQr}
              className="ws-btn-contrast w-full py-2.5 text-xs"
            >
              {uploadingQr ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploadingQr ? 'Uploading...' : 'Publish QR asset'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ─── TAB 5: RBAC & USERS ─── */}
      {activeTab === 'rbac' && (
        <div className="ws-panel overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.07] bg-[#0D0F14] flex items-center justify-between">
            <div>
              <h2 className="text-xs font-semibold text-[#F4F6FF]">
                User Directory &amp; Role Assignment ({rbacUsers.length})
              </h2>
              <p className="text-xs text-[#8A8F98] mt-0.5">
                Modify RBAC roles, override plan entitlements, or reset metered AI counters.
              </p>
            </div>
            <button onClick={fetchRbacUsers} className="ws-btn-secondary py-1.5 px-3 text-xs">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {rbacUsers.map((u) => (
              <div
                key={u.id}
                className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-white/[0.015]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-[#F4F6FF]">
                      {u.name || 'Unnamed User'}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                        u.role === 'ADMIN'
                          ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                          : 'bg-white/[0.04] text-[#CBD0DC] border-white/[0.08]'
                      }`}
                    >
                      {u.role}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.04] text-[#8A8F98]">
                      {u.plan}
                    </span>
                  </div>
                  <p className="text-xs text-[#8A8F98] mt-0.5">
                    {u.email} · Quota used:{' '}
                    <strong className="text-[#F4F6FF] font-mono font-normal">
                      {u.aiMatchCount || 0}
                    </strong>{' '}
                    · Joined {new Date(u.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={u.role}
                    disabled={updatingUserId === u.id}
                    onChange={(e) => handleUpdateUserRbac(u.id, e.target.value, u.plan, false)}
                    className="ws-input py-1.5 px-2.5 text-xs w-auto"
                  >
                    <option value="USER">Role: USER</option>
                    <option value="ADMIN">Role: ADMIN</option>
                  </select>

                  <select
                    value={u.plan}
                    disabled={updatingUserId === u.id}
                    onChange={(e) => handleUpdateUserRbac(u.id, u.role, e.target.value, false)}
                    className="ws-input py-1.5 px-2.5 text-xs w-auto"
                  >
                    <option value="BASIC">BASIC (1 AI operation / 30 days)</option>
                    <option value="BASIC_PLUS">BASIC_PLUS (3 AI operations / 30 days)</option>
                    <option value="AI">AI (5 AI operations / 30 days)</option>
                    <option value="PRO_PLUS">PRO_PLUS (6 AI operations / 30 days)</option>
                    <option value="ULTIMATE">ULTIMATE (∞)</option>
                  </select>

                  <button
                    type="button"
                    disabled={updatingUserId === u.id}
                    onClick={() => handleUpdateUserRbac(u.id, u.role, u.plan, true)}
                    className="ws-btn-secondary py-1.5 px-3 text-xs"
                  >
                    Reset quota
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
