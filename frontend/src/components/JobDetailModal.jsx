/**
 * Job Detail Modal - Structured Job Dossier & Candidate Fit Inspector
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  MapPin,
  Briefcase,
  Clock,
  DollarSign,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Loader2,
  AlertCircle,
  Lock,
  FileText,
  FileCode,
  Download,
  Copy,
  Globe,
  Check,
} from 'lucide-react';
import toast from 'react-hot-toast';
import jobService from '../services/jobService';
import useAuthStore from '../hooks/useAuthStore';
import { downloadResumePdfFromLatex } from '../utils/latexToPdf';

const MATCH_LEVELS = {
  PERFECT_MATCH: {
    color: 'text-emerald-400',
    bar: 'bg-emerald-400',
    dot: 'bg-emerald-400',
    label: 'Exceptional fit',
  },
  STRONG_MATCH: {
    color: 'text-emerald-400',
    bar: 'bg-emerald-400',
    dot: 'bg-emerald-400',
    label: 'Strong fit',
  },
  GOOD_MATCH: {
    color: 'text-[#868DFF]',
    bar: 'bg-[#6870FF]',
    dot: 'bg-[#6870FF]',
    label: 'Good fit',
  },
  PARTIAL_MATCH: {
    color: 'text-amber-400',
    bar: 'bg-amber-400',
    dot: 'bg-amber-400',
    label: 'Partial fit',
  },
  WEAK_MATCH: {
    color: 'text-red-400',
    bar: 'bg-red-400',
    dot: 'bg-red-400',
    label: 'Low alignment',
  },
};

function JobDetailModal({ jobId, onClose, onSaveToggle, isSaved: initialSaved }) {
  const [loading, setLoading] = useState(true);
  const [job, setJob] = useState(null);
  const [match, setMatch] = useState(null);
  const [aiUsage, setAiUsage] = useState(null);
  const [isSaved, setIsSaved] = useState(initialSaved);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [generatingLatex, setGeneratingLatex] = useState(false);
  const [latexCode, setLatexCode] = useState(null);
  const [copiedLatex, setCopiedLatex] = useState(false);

  const { user } = useAuthStore();
  const canGenerateTailoredResume =
    user?.role === 'ADMIN' || (user?.plan === 'ULTIMATE' && user?.paymentVerified);

  useEffect(() => {
    if (jobId) {
      fetchJobDetails();
    }
  }, [jobId]);

  const fetchJobDetails = async () => {
    setLoading(true);
    setError(null);
    setLatexCode(null);
    try {
      const data = await jobService.getJobDetails(jobId);
      setJob(data.job);
      setMatch(data.match);
      setAiUsage(data.aiUsage);
      setIsSaved(data.userStatus?.isSaved ?? initialSaved ?? false);
    } catch (err) {
      console.error('Failed to load job details:', err);
      setError(err.response?.data?.message || 'Failed to load job details');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToggle = async () => {
    setSaving(true);
    try {
      if (isSaved) {
        await jobService.unsaveJob(jobId);
        toast.success('Removed from saved shortlist');
      } else {
        await jobService.saveJob(jobId);
        toast.success('Saved to shortlist');
      }
      setIsSaved(!isSaved);
      onSaveToggle?.(jobId, !isSaved);
    } catch {
      toast.error('Failed to update saved status');
    } finally {
      setSaving(false);
    }
  };

  const handleApply = () => {
    if (job?.url) {
      window.open(job.url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleGenerateLatex = async () => {
    setGeneratingLatex(true);
    try {
      const data = await jobService.generateLatexResume(jobId);
      setLatexCode(data.latex);
      toast.success('Tailored resume generated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate tailored resume');
    } finally {
      setGeneratingLatex(false);
    }
  };

  const copyLatexToClipboard = () => {
    if (latexCode) {
      navigator.clipboard.writeText(latexCode);
      setCopiedLatex(true);
      toast.success('LaTeX source copied');
      setTimeout(() => setCopiedLatex(false), 1800);
    }
  };

  const downloadLatex = () => {
    if (latexCode) {
      const blob = new Blob([latexCode], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `resume_${job?.company?.replace(/\s+/g, '_')}_${job?.title?.replace(/\s+/g, '_')}.tex`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('LaTeX (.tex) downloaded');
    }
  };

  const downloadPdfResume = () => {
    if (latexCode) {
      try {
        const fileName = `Resume_${job?.company?.replace(/\s+/g, '_') || 'Tailored'}.pdf`;
        downloadResumePdfFromLatex(latexCode, { name: user?.name, email: user?.email }, fileName);
        toast.success('Tailored PDF downloaded');
      } catch (err) {
        toast.error('Failed to generate PDF: ' + err.message);
      }
    }
  };

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const renderMatchPanel = () => {
    if (!match) return null;

    if (match.accessDenied) {
      return (
        <div className="p-4 rounded-lg bg-[#0C0E13] border border-white/[0.07] space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#F4F6FF]">
            <Lock className="w-3.5 h-3.5 text-[#8A8F98]" />
            Resume Fit Diagnostic Locked
          </div>
          <p className="text-xs text-[#8A8F98] leading-relaxed">{match.message}</p>
          <Link to="/payment" className="ws-btn-primary w-full text-xs py-2">
            View AI Plans
          </Link>
        </div>
      );
    }

    if (match.resumeRequired) {
      return (
        <div className="p-4 rounded-lg bg-[#0C0E13] border border-white/[0.07] space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#F4F6FF]">
            <FileText className="w-3.5 h-3.5 text-[#6870FF]" />
            Base Resume Required
          </div>
          <p className="text-xs text-[#8A8F98] leading-relaxed">{match.message}</p>
          <Link to="/profile" className="ws-btn-secondary w-full text-xs py-2">
            Upload Resume in Profile
          </Link>
        </div>
      );
    }

    if (match.error) {
      return (
        <div className="p-4 rounded-lg bg-red-500/5 border border-red-500/20 text-xs text-red-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          <span>{match.message}</span>
        </div>
      );
    }

    const levelInfo = MATCH_LEVELS[match.level] || MATCH_LEVELS.PARTIAL_MATCH;

    return (
      <div className="space-y-4">
        {/* Tabular Score Header */}
        <div className="p-4 rounded-lg bg-[#0C0E13] border border-white/[0.07]">
          <div className="flex items-baseline justify-between gap-2 mb-2">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-semibold tracking-tight text-[#F4F6FF] tabular-nums">
                {match.score}%
              </span>
              <span className="text-xs text-[#8A8F98]">alignment</span>
            </div>
            <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${levelInfo.color}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${levelInfo.dot}`} />
              {levelInfo.label}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className={`h-full rounded-full ${levelInfo.bar} transition-all duration-500`}
              style={{ width: `${Math.min(100, Math.max(0, match.score))}%` }}
            />
          </div>
          {match.summary && (
            <p className="text-xs text-[#AEB4C2] leading-relaxed mt-3">{match.summary}</p>
          )}
        </div>

        {/* Matched Skills */}
        {match.skillsMatched?.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#E6E8F0]">Verified skills</span>
              <span className="text-[#686D77] font-mono">{match.skillsMatched.length}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {match.skillsMatched.map((skill, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 px-2 py-1 text-[11px] rounded-md bg-white/[0.04] text-[#E6E8F0] border border-white/[0.07]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Missing Skills */}
        {match.skillsMissing?.length > 0 && (
          <div className="space-y-2 pt-3 border-t border-white/[0.06]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#E6E8F0]">Gaps to address</span>
              <span className="text-[#686D77] font-mono">{match.skillsMissing.length}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {match.skillsMissing.map((skill, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 px-2 py-1 text-[11px] rounded-md bg-white/[0.03] text-[#AEB4C2] border border-white/[0.07]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Recommendations */}
        {match.recommendations?.length > 0 && (
          <div className="space-y-2 pt-3 border-t border-white/[0.06]">
            <span className="text-xs font-medium text-[#E6E8F0] block">Tailoring guidance</span>
            <ul className="space-y-1.5">
              {match.recommendations.map((rec, i) => (
                <li key={i} className="text-xs text-[#8A8F98] leading-relaxed flex items-start gap-2">
                  <span className="text-[#6870FF] font-mono text-[10px] mt-0.5">{i + 1}.</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="fixed inset-0 bg-black/75" onClick={onClose} />

      <div className="relative min-h-screen flex items-start justify-center p-0 sm:p-6">
        <div className="relative w-full max-w-6xl bg-[#0F1117] sm:rounded-xl shadow-2xl border-0 sm:border border-white/[0.09] min-h-screen sm:min-h-0 sm:max-h-[90vh] flex flex-col overflow-hidden">
          {/* Top Dossier Bar */}
          <div className="sticky top-0 z-10 bg-[#0F1117] border-b border-white/[0.07] px-5 py-3.5 flex items-center justify-between gap-4 flex-shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xs font-medium text-[#8A8F98] truncate">
                {job ? `${job.company} · ${job.source || 'Direct'}` : 'Role specification'}
              </span>
              {job?.postedAt && (
                <span className="text-xs text-[#5E636E] hidden sm:inline">
                  · Posted {new Date(job.postedAt).toLocaleDateString()}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {job && (
                <>
                  <button
                    onClick={handleSaveToggle}
                    disabled={saving}
                    className={`ws-btn-secondary py-1.5 px-3 text-xs ${
                      isSaved ? 'border-[#6870FF]/50 text-[#C9CEFF]' : ''
                    }`}
                  >
                    {saving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isSaved ? (
                      <BookmarkCheck className="w-3.5 h-3.5 text-[#6870FF]" />
                    ) : (
                      <Bookmark className="w-3.5 h-3.5" />
                    )}
                    <span>{isSaved ? 'Saved' : 'Save'}</span>
                  </button>
                  <button
                    onClick={handleApply}
                    className="ws-btn-contrast py-1.5 px-3.5 text-xs"
                  >
                    <span>Apply on portal</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                onClick={onClose}
                className="p-1.5 rounded-md hover:bg-white/[0.06] text-[#8A8F98] hover:text-white transition-colors ml-1"
                title="Close (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="overflow-y-auto flex-1">
            {loading ? (
              <div className="flex items-center justify-center py-24">
                <Loader2 className="w-6 h-6 text-[#6870FF] animate-spin" />
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center py-24 px-4 text-center">
                <AlertCircle className="w-8 h-8 text-red-400 mb-3" />
                <p className="text-sm text-[#AEB4C2]">{error}</p>
                <button onClick={fetchJobDetails} className="mt-4 ws-btn-secondary text-xs">
                  Retry
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.07]">
                {/* Left 8 Cols: Job Specification & Description */}
                <div className="lg:col-span-8 p-5 sm:p-7 space-y-6">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F6FF] leading-snug">
                      {job.title}
                    </h1>
                    <p className="text-sm font-medium text-[#868DFF] mt-1">{job.company}</p>

                    <div className="flex flex-wrap items-center gap-2 mt-4">
                      {job.location && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.07] text-xs text-[#CBD0DC]">
                          <MapPin className="w-3.5 h-3.5 text-[#8A8F98]" />
                          {job.location}
                        </span>
                      )}
                      {job.type && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.07] text-xs text-[#CBD0DC]">
                          <Briefcase className="w-3.5 h-3.5 text-[#8A8F98]" />
                          {job.type.replace('_', ' ')}
                        </span>
                      )}
                      {job.experience && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.07] text-xs text-[#CBD0DC]">
                          <Clock className="w-3.5 h-3.5 text-[#8A8F98]" />
                          {job.experience}
                        </span>
                      )}
                      {job.salary && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-xs font-medium text-emerald-300 tabular-nums">
                          <DollarSign className="w-3.5 h-3.5" />
                          {job.salary}
                        </span>
                      )}
                      {job.isRemote && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.07] text-xs text-[#CBD0DC]">
                          <Globe className="w-3.5 h-3.5 text-[#6870FF]" />
                          Remote
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-5 border-t border-white/[0.07]">
                    <h2 className="text-xs font-medium text-[#8A8F98] mb-3">Role description</h2>
                    <div
                      className="prose prose-invert prose-sm max-w-none text-[#CBD0DC] leading-relaxed
                        prose-p:my-2.5 prose-strong:text-[#F4F6FF] prose-ul:my-2 prose-li:my-1
                        prose-headings:text-[#F4F6FF] prose-headings:font-semibold prose-headings:mt-5 prose-headings:mb-2"
                      dangerouslySetInnerHTML={{
                        __html:
                          job.description ||
                          '<p>Full job specification is hosted on the employer portal. Select "Apply on portal" to review complete details.</p>',
                      }}
                    />
                  </div>
                </div>

                {/* Right 4 Cols: Tailored Resume & Fit Diagnostics */}
                <div className="lg:col-span-4 p-5 sm:p-6 bg-[#0C0E13]/50 space-y-6">
                  {/* Tailored Resume Generator */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#F4F6FF] flex items-center gap-2">
                        <FileCode className="w-4 h-4 text-[#6870FF]" />
                        Tailored Resume
                      </h3>
                      <span className="text-[10px] font-mono text-[#8A8F98] px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.07]">
                        PDF + .tex
                      </span>
                    </div>
                    <p className="text-xs text-[#8A8F98] leading-relaxed">
                      Compile an ATS-ready PDF and LaTeX source calibrated specifically for this posting.
                    </p>

                    {!latexCode && canGenerateTailoredResume ? (
                      <button
                        onClick={handleGenerateLatex}
                        disabled={generatingLatex}
                        className="ws-btn-primary w-full text-xs py-2.5"
                      >
                        {generatingLatex ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Compiling tailored resume...
                          </>
                        ) : (
                          <>
                            <FileCode className="w-3.5 h-3.5" />
                            Generate tailored resume
                          </>
                        )}
                      </button>
                    ) : !latexCode ? (
                      <Link
                        to="/payment"
                        className="ws-btn-secondary w-full text-xs py-2.5 justify-center"
                      >
                        Upgrade to Ultimate to generate
                      </Link>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={downloadPdfResume}
                            className="ws-btn-primary flex-1 text-xs py-2"
                          >
                            <Download className="w-3.5 h-3.5" />
                            PDF
                          </button>
                          <button
                            onClick={downloadLatex}
                            className="ws-btn-secondary text-xs py-2 px-2.5 font-mono"
                          >
                            .tex
                          </button>
                          <button
                            onClick={copyLatexToClipboard}
                            className="ws-btn-secondary text-xs py-2 px-2.5"
                            title="Copy LaTeX"
                          >
                            {copiedLatex ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <div className="bg-[#090A0E] rounded-lg p-2.5 max-h-28 overflow-y-auto border border-white/[0.06]">
                          <pre className="text-[10px] text-[#8A8F98] font-mono whitespace-pre-wrap break-words">
                            {latexCode.substring(0, 480)}...
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Fit Diagnostic */}
                  <div className="pt-5 border-t border-white/[0.07] space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#F4F6FF]">Fit Diagnostic</h3>
                      {aiUsage && (
                        <span className="text-[11px] font-mono text-[#686D77]">
                          {aiUsage.isUnlimited ? 'Unlimited' : `${aiUsage.used}/${aiUsage.limit} quota`}
                        </span>
                      )}
                    </div>
                    {renderMatchPanel()}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default JobDetailModal;
