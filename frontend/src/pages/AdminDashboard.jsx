/**
 * Admin Dashboard Page
 * Admin-only page for:
 * - QR code upload for payments
 * - Job upload with AI auto-fill
 * - Payment request management
 * - Scraping status monitoring
 */

import { safeUrl } from '../utils/safeUrl.js';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Upload, 
  Briefcase, 
  QrCode, 
  CheckCircle, 
  XCircle, 
  Clock,
  RefreshCw,
  Plus,
  Trash2,
  ExternalLink,
  Loader2,
  AlertCircle,
  Image,
  Database,
  Play,
  Shield,
  Users
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import paymentService from '../services/paymentService';
import useAuthStore from '../hooks/useAuthStore';

const ADMIN_EMAIL = 'admin@jobfinder.com';

function AdminDashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  
  // State
  const [activeTab, setActiveTab] = useState('jobs');
  const [loading, setLoading] = useState(false);
  const [unauthorized, setUnauthorized] = useState(false);
  
  // Job Upload State
  const [jobTitle, setJobTitle] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [creatingJob, setCreatingJob] = useState(false);
  const [adminJobs, setAdminJobs] = useState([]);
  
  // QR Upload State
  const [qrFile, setQrFile] = useState(null);
  const [qrPreview, setQrPreview] = useState(null);
  const [currentQrUrl, setCurrentQrUrl] = useState(null);
  const [uploadingQr, setUploadingQr] = useState(false);
  
  // Payment Requests State
  const [pendingRequests, setPendingRequests] = useState([]);
  const [processing, setProcessing] = useState(null);

  // Scraping Status State
  const [scrapingStatus, setScrapingStatus] = useState(null);
  const [triggeringScrape, setTriggeringScrape] = useState(false);

  // RBAC Users State
  const [rbacUsers, setRbacUsers] = useState([]);
  const [updatingUserId, setUpdatingUserId] = useState(null);

  // Check if user is admin (by role or email)
  const isAdmin = user?.role === 'ADMIN' || user?.email === ADMIN_EMAIL;

  // Check admin access
  useEffect(() => {
    if (user && !isAdmin) {
      setUnauthorized(true);
      toast.error('Access denied. Admin only.');
      setTimeout(() => navigate('/dashboard'), 2000);
    }
  }, [user, navigate, isAdmin]);

  // Fetch initial data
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
        fetchRbacUsers()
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
        resetQuota
      });
      if (response.data?.success) {
        toast.success(response.data.message);
        await fetchRbacUsers();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update user RBAC role');
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleTriggerScraping = async () => {
    setTriggeringScrape(true);
    try {
      await api.post('/admin/scraping/trigger');
      toast.success('Scraping started. Live status will update below.');
      await fetchScrapingStatus();
    } catch (error) {
      if (error.response?.status === 409) {
        toast('Scraping is already running.');
        await fetchScrapingStatus();
      } else {
        toast.error(error.response?.data?.message || 'Failed to trigger scraping');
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

  // GitHub raw URL for reliable QR image access
  const GITHUB_QR_URL = 'https://raw.githubusercontent.com/Bollapally-Manish-Kumar/JobFinder/main/backend/uploads/qr/payment-qr.jpg';

  const fetchQrData = async () => {
    try {
      const data = await paymentService.getPaymentQR();
      if (data.qrUrl) {
        setCurrentQrUrl(data.qrUrl.startsWith('http') ? data.qrUrl : GITHUB_QR_URL);
      } else {
        setCurrentQrUrl(GITHUB_QR_URL);
      }
    } catch (error) {
      console.error('Failed to fetch QR data:', error);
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

  // Job Creation with AI
  const handleCreateJob = async (e) => {
    e.preventDefault();
    
    if (!jobTitle.trim() || !jobUrl.trim()) {
      toast.error('Job title and URL are required');
      return;
    }

    try {
      new URL(jobUrl);
    } catch {
      toast.error('Please enter a valid URL');
      return;
    }

    setCreatingJob(true);
    
    try {
      const response = await api.post('/admin/jobs', {
        title: jobTitle.trim(),
        url: jobUrl.trim()
      });

      if (response.data.success) {
        toast.success('Job created with AI auto-fill!');
        setJobTitle('');
        setJobUrl('');
        fetchAdminJobs();
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.response?.data?.error || 'Failed to create job';
      toast.error(errorMsg);
    } finally {
      setCreatingJob(false);
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!confirm('Delete this job?')) return;
    
    try {
      await api.delete(`/admin/jobs/${jobId}`);
      toast.success('Job deleted');
      fetchAdminJobs();
    } catch (error) {
      toast.error('Failed to delete job');
    }
  };

  // QR Code Upload
  const handleQrFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }

    setQrFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => setQrPreview(e.target?.result);
    reader.readAsDataURL(file);
  };

  const handleUploadQr = async () => {
    if (!qrFile) {
      toast.error('Please select a QR code image');
      return;
    }

    setUploadingQr(true);

    try {
      const result = await paymentService.uploadQRCode(qrFile);
      toast.success('QR code uploaded successfully!');
      setQrFile(null);
      setQrPreview(null);
      fetchQrData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to upload QR code');
    } finally {
      setUploadingQr(false);
    }
  };

  // Payment Request Actions
  const handleApproveRequest = async (requestId) => {
    setProcessing(requestId);
    try {
      await paymentService.approveRequest(requestId);
      toast.success('Payment approved! User plan upgraded.');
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
      toast.success('Payment rejected');
      fetchPendingRequests();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to reject');
    } finally {
      setProcessing(null);
    }
  };

  // Unauthorized view
  if (unauthorized) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
          <p className="text-dark-400">Redirecting to dashboard...</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-white mb-6">Admin Dashboard</h1>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <button
          onClick={() => setActiveTab('jobs')}
          className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${
            activeTab === 'jobs' ? 'bg-primary-500 text-white' : 'bg-dark-700 text-dark-400'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          Job Upload
        </button>
        <button
          onClick={() => setActiveTab('scraping')}
          className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${
            activeTab === 'scraping' ? 'bg-primary-500 text-white' : 'bg-dark-700 text-dark-400'
          }`}
        >
          <Database className="w-4 h-4" />
          Scraping Status
        </button>
        <button
          onClick={() => setActiveTab('qr')}
          className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${
            activeTab === 'qr' ? 'bg-primary-500 text-white' : 'bg-dark-700 text-dark-400'
          }`}
        >
          <QrCode className="w-4 h-4" />
          QR Code
        </button>
        <button
          onClick={() => setActiveTab('payments')}
          className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${
            activeTab === 'payments' ? 'bg-primary-500 text-white' : 'bg-dark-700 text-dark-400'
          }`}
        >
          <Clock className="w-4 h-4" />
          Payments
          {pendingRequests.length > 0 && (
            <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
              {pendingRequests.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('rbac')}
          className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${
            activeTab === 'rbac' ? 'bg-primary-500 text-white' : 'bg-dark-700 text-dark-400'
          }`}
        >
          <Shield className="w-4 h-4" />
          RBAC & Users ({rbacUsers.length})
        </button>
      </div>

      {/* Scraping Status Tab */}
      {activeTab === 'scraping' && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Database className="w-5 h-5 text-primary-400" />
              Job Scraping Status
            </h2>
            <div className="flex gap-2">
              <button
                onClick={fetchScrapingStatus}
                className="btn-secondary px-3 py-2 flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              <button
                onClick={handleTriggerScraping}
                disabled={triggeringScrape || scrapingStatus?.runState?.isRunning}
                className="btn-primary px-4 py-2 flex items-center gap-2"
              >
                {triggeringScrape || scrapingStatus?.runState?.isRunning ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                {scrapingStatus?.runState?.isRunning ? 'Running...' : 'Run Now'}
              </button>
            </div>
          </div>

          {scrapingStatus ? (
            <div className="space-y-4">
              <div className={`rounded-lg p-4 border ${scrapingStatus.runState?.isRunning
                ? 'bg-blue-500/10 border-blue-500/30'
                : scrapingStatus.runState?.status === 'failed'
                ? 'bg-red-500/10 border-red-500/30'
                : scrapingStatus.runState?.status === 'succeeded'
                ? 'bg-green-500/10 border-green-500/30'
                : 'bg-dark-700/50 border-dark-600'
                }`}>
                <div className="flex flex-wrap items-center gap-3 justify-between">
                  <div>
                    <p className="text-sm text-dark-400">Current Run Status</p>
                    <p className={`text-lg font-semibold ${scrapingStatus.runState?.isRunning
                      ? 'text-blue-400'
                      : scrapingStatus.runState?.status === 'failed'
                      ? 'text-red-400'
                      : scrapingStatus.runState?.status === 'succeeded'
                      ? 'text-green-400'
                      : 'text-white'
                      }`}>
                      {scrapingStatus.runState?.isRunning ? 'Running' : (scrapingStatus.runState?.status || 'idle')}
                    </p>
                  </div>
                  <div className="text-sm text-dark-400 text-right">
                    {scrapingStatus.runState?.startedAt && (
                      <p>Started: <span className="text-white">{new Date(scrapingStatus.runState.startedAt).toLocaleString()}</span></p>
                    )}
                    {scrapingStatus.runState?.finishedAt && !scrapingStatus.runState?.isRunning && (
                      <p>Finished: <span className="text-white">{new Date(scrapingStatus.runState.finishedAt).toLocaleString()}</span></p>
                    )}
                    {scrapingStatus.runState?.triggerSource && (
                      <p>Trigger: <span className="text-white capitalize">{scrapingStatus.runState.triggerSource}</span></p>
                    )}
                  </div>
                </div>

                {scrapingStatus.runState?.lastResult && !scrapingStatus.runState?.isRunning && (
                  <p className="text-sm text-dark-300 mt-3">
                    Last run found <span className="text-white font-medium">{scrapingStatus.runState.lastResult.totalFound}</span> jobs and saved <span className="text-white font-medium">{scrapingStatus.runState.lastResult.totalSaved}</span> new jobs.
                  </p>
                )}

                {scrapingStatus.runState?.lastError && !scrapingStatus.runState?.isRunning && (
                  <p className="text-sm text-red-300 mt-3">Last error: {scrapingStatus.runState.lastError}</p>
                )}
              </div>

              {/* Overview Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-dark-700 rounded-lg p-4">
                  <p className="text-dark-400 text-sm">Total Jobs</p>
                  <p className="text-2xl font-bold text-white">{scrapingStatus.totalJobs?.toLocaleString()}</p>
                </div>
                <div className="bg-dark-700 rounded-lg p-4">
                  <p className="text-dark-400 text-sm">Last 24 Hours</p>
                  <p className="text-2xl font-bold text-green-400">+{scrapingStatus.jobsAddedLast24h}</p>
                </div>
                <div className="bg-dark-700 rounded-lg p-4">
                  <p className="text-dark-400 text-sm">Last 2 Hours</p>
                  <p className="text-2xl font-bold text-blue-400">+{scrapingStatus.jobsAddedLast2h}</p>
                </div>
                <div className="bg-dark-700 rounded-lg p-4">
                  <p className="text-dark-400 text-sm">Hours Since Sync</p>
                  <p className="text-2xl font-bold text-yellow-400">{scrapingStatus.hoursSinceLastSync}h</p>
                </div>
              </div>

              {/* Jobs by Source */}
              <div className="bg-dark-700 rounded-lg p-4">
                <p className="text-dark-400 text-sm mb-3">Jobs by Source</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {Object.entries(scrapingStatus.jobsBySource || {}).map(([source, count]) => (
                    <div key={source} className="bg-dark-600 rounded-lg px-3 py-2">
                      <p className="text-white font-medium">{source}</p>
                      <p className="text-dark-400 text-sm">{count} jobs</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Latest Job */}
              {scrapingStatus.latestJob && (
                <div className="bg-dark-700 rounded-lg p-4">
                  <p className="text-dark-400 text-sm mb-2">Most Recent Job</p>
                  <p className="text-white font-medium">{scrapingStatus.latestJob.title}</p>
                  <p className="text-dark-400 text-sm">
                    Source: {scrapingStatus.latestJob.source} • 
                    Added: {new Date(scrapingStatus.latestJob.addedAt).toLocaleString()}
                  </p>
                </div>
              )}

              {/* Schedule Info */}
              <div className="bg-dark-700/50 rounded-lg p-4 border border-dark-600">
                <p className="text-dark-400 text-sm">
                  <Clock className="w-4 h-4 inline mr-1" />
                  Next scheduled run: <span className="text-white">{scrapingStatus.nextScheduledRun}</span>
                </p>
                <p className="text-dark-400 text-sm mt-1">
                  Server time: {new Date(scrapingStatus.serverTime).toLocaleString()}
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-dark-400">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
              Loading scraping status...
            </div>
          )}
        </div>
      )}

      {/* Job Upload Tab */}
      {activeTab === 'jobs' && (
        <div className="space-y-6">
          {/* Create Job Form */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary-400" />
              Add New Job (AI Auto-Fill)
            </h2>
            
            <form onSubmit={handleCreateJob} className="space-y-4">
              <div>
                <label className="block text-sm text-dark-400 mb-1">Job Title *</label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g., Software Engineer"
                  className="input w-full"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm text-dark-400 mb-1">Job URL *</label>
                <input
                  type="url"
                  value={jobUrl}
                  onChange={(e) => setJobUrl(e.target.value)}
                  placeholder="https://company.com/careers/job-123"
                  className="input w-full"
                  required
                />
              </div>

              <div className="bg-dark-700/50 rounded-lg p-3 text-sm text-dark-400">
                <p className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-primary-400" />
                  AI will automatically fetch and fill: company, location, description, experience level, job type, and category.
                </p>
              </div>

              <button
                type="submit"
                disabled={creatingJob}
                className="btn-primary w-full flex items-center justify-center gap-2 py-3"
              >
                {creatingJob ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Creating with AI...
                  </>
                ) : (
                  <>
                    <Plus className="w-5 h-5" />
                    Create Job
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Admin Jobs List */}
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">
                Admin-Uploaded Jobs ({adminJobs.length})
              </h2>
              <button onClick={fetchAdminJobs} className="btn-secondary text-sm">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {adminJobs.length === 0 ? (
              <p className="text-dark-400 text-center py-8">No jobs uploaded yet</p>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {adminJobs.map((job) => (
                  <div key={job.id} className="bg-dark-700 rounded-lg p-4 flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="font-medium text-white">{job.title}</h3>
                      <p className="text-sm text-primary-400">{job.company}</p>
                      <p className="text-xs text-dark-500">{job.location}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={safeUrl(job.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-dark-400 hover:text-white"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => handleDeleteJob(job.id)}
                        className="p-2 text-dark-400 hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* QR Code Tab */}
      {activeTab === 'qr' && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <QrCode className="w-5 h-5 text-primary-400" />
            Payment QR Code
          </h2>

          {/* Current QR Code */}
          <div className="mb-6">
            <p className="text-sm text-dark-400 mb-2">Current QR Code:</p>
            <div className="bg-white rounded-lg p-4 inline-block">
              <img 
                src={currentQrUrl || GITHUB_QR_URL} 
                alt="Current Payment QR" 
                className="w-36 h-36 sm:w-44 sm:h-44 md:w-48 md:h-48 object-contain"
                onError={(e) => {
                  console.error('QR image failed to load:', e.target.src);
                  e.target.src = GITHUB_QR_URL;
                }}
              />
            </div>
          </div>

          {/* Upload New QR */}
          <div className="border-t border-dark-700 pt-6">
            <p className="text-sm text-dark-400 mb-4">Upload new QR code:</p>
            
            <label className="block w-full p-8 border-2 border-dashed border-dark-600 rounded-xl hover:border-primary-500 transition-colors cursor-pointer text-center mb-4">
              <input
                type="file"
                accept="image/*"
                onChange={handleQrFileSelect}
                className="hidden"
              />
              {qrPreview ? (
                <img src={qrPreview} alt="Preview" className="w-32 h-32 mx-auto object-contain" />
              ) : (
                <>
                  <Image className="w-12 h-12 text-dark-500 mx-auto mb-4" />
                  <p className="text-white font-medium mb-1">Click to select QR image</p>
                  <p className="text-sm text-dark-500">PNG, JPG, WebP • Max 5MB</p>
                </>
              )}
            </label>

            {qrFile && (
              <div className="flex items-center justify-between bg-dark-700 rounded-lg p-3 mb-4">
                <span className="text-white">{qrFile.name}</span>
                <button onClick={() => { setQrFile(null); setQrPreview(null); }} className="text-red-400">
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
            )}

            <button
              onClick={handleUploadQr}
              disabled={!qrFile || uploadingQr}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 disabled:opacity-50"
            >
              {uploadingQr ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5" />
                  Upload QR Code
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Payments Tab */}
      {activeTab === 'payments' && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-yellow-400" />
              Pending Payment Requests ({pendingRequests.length})
            </h2>
            <button onClick={fetchPendingRequests} className="btn-secondary text-sm">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {pendingRequests.length === 0 ? (
            <p className="text-dark-400 text-center py-8">No pending requests</p>
          ) : (
            <div className="space-y-4">
              {pendingRequests.map((request) => (
                <div key={request.id} className="bg-dark-700 rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-white">{request.user?.email}</p>
                      <p className="text-sm text-primary-400">{request.plan} • ₹{request.amount}</p>
                      {request.utr && (
                        <p className="text-xs text-dark-400 font-mono mt-1">UTR: {request.utr}</p>
                      )}
                      <p className="text-xs text-dark-500 mt-1">
                        {new Date(request.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApproveRequest(request.id)}
                        disabled={processing === request.id}
                        className="btn-primary text-sm flex items-center gap-1 px-3 py-2"
                      >
                        {processing === request.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle className="w-4 h-4" />
                        )}
                        Approve
                      </button>
                      <button
                        onClick={() => handleRejectRequest(request.id)}
                        disabled={processing === request.id}
                        className="bg-red-500/20 text-red-400 hover:bg-red-500/30 text-sm flex items-center gap-1 px-3 py-2 rounded-lg"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* RBAC & Users Management Tab */}
      {activeTab === 'rbac' && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-primary-400" />
                RBAC User & Role Management ({rbacUsers.length} Users)
              </h2>
              <p className="text-xs text-dark-400 mt-1">
                Assign ADMIN (full unrestricted access) or USER (tiered access) roles, change subscription plans, and reset AI usage quotas.
              </p>
            </div>
            <button onClick={fetchRbacUsers} className="btn-secondary text-sm flex items-center gap-1.5">
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>

          <div className="space-y-3">
            {rbacUsers.map((u) => (
              <div
                key={u.id}
                className="bg-dark-800/90 border border-dark-700 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{u.name || 'Unnamed User'}</span>
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded uppercase ${
                      u.role === 'ADMIN'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                    }`}>
                      {u.role}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-dark-700 text-dark-200">
                      Plan: {u.plan}
                    </span>
                  </div>
                  <p className="text-xs text-dark-400 mt-0.5">{u.email}</p>
                  <p className="text-xs text-dark-400 mt-1">
                    AI Quota Used: <strong className="text-white">{u.aiMatchCount || 0}</strong> • Joined {new Date(u.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Role Select */}
                  <select
                    value={u.role}
                    disabled={updatingUserId === u.id}
                    onChange={(e) => handleUpdateUserRbac(u.id, e.target.value, u.plan, false)}
                    className="input py-1.5 px-3 text-xs w-auto"
                  >
                    <option value="USER">Role: USER</option>
                    <option value="ADMIN">Role: ADMIN (Full Access)</option>
                  </select>

                  {/* Plan Select */}
                  <select
                    value={u.plan}
                    disabled={updatingUserId === u.id}
                    onChange={(e) => handleUpdateUserRbac(u.id, u.role, e.target.value, false)}
                    className="input py-1.5 px-3 text-xs w-auto"
                  >
                    <option value="BASIC">Plan: BASIC (5 AI)</option>
                    <option value="BASIC_PLUS">Plan: BASIC_PLUS (15 AI)</option>
                    <option value="AI">Plan: AI (50 AI)</option>
                    <option value="PRO_PLUS">Plan: PRO_PLUS (150 AI)</option>
                    <option value="ULTIMATE">Plan: ULTIMATE (Unlimited)</option>
                  </select>

                  {/* Reset Quota Button */}
                  <button
                    type="button"
                    disabled={updatingUserId === u.id}
                    onClick={() => handleUpdateUserRbac(u.id, u.role, u.plan, true)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    Reset Quota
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
