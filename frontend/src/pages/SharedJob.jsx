/**
 * SharedJob — Editorial Public Role Dossier
 * Harmonized with GoAxonAI's Swiss-Geometric landing aesthetic
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  Briefcase,
  ExternalLink,
  Clock,
  Share2,
  LogIn,
  Globe,
  ArrowLeft,
  Loader2,
  Lock,
  FileText,
  FileCode,
  Download,
  Copy,
  Check,
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import useAuthStore from '../hooks/useAuthStore';
import Navbar from '../components/Navbar';
import SEO from '../components/SEO';
import jobService from '../services/jobService';
import { downloadResumePdfFromLatex } from '../utils/latexToPdf';

const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
const API_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

const MATCH_LEVELS = {
  PERFECT_MATCH: { color: 'text-emerald-400', bar: 'bg-emerald-400', label: 'Exceptional fit' },
  STRONG_MATCH: { color: 'text-emerald-400', bar: 'bg-emerald-400', label: 'Strong fit' },
  GOOD_MATCH: { color: 'text-[#868DFF]', bar: 'bg-[#6870FF]', label: 'Good fit' },
  PARTIAL_MATCH: { color: 'text-amber-400', bar: 'bg-amber-400', label: 'Partial fit' },
  WEAK_MATCH: { color: 'text-red-400', bar: 'bg-red-400', label: 'Low alignment' },
};

function stripHtml(html) {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#\d+;/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getFreshness(postedAt) {
  if (!postedAt) return null;
  const diff = (Date.now() - new Date(postedAt)) / (1000 * 60 * 60);
  const days = Math.floor(diff / 24);
  if (diff < 24) return { text: 'Posted today', dot: 'bg-emerald-400' };
  if (days === 1) return { text: 'Posted yesterday', dot: 'bg-emerald-400' };
  if (days <= 7) return { text: `Posted ${days}d ago`, dot: 'bg-[#6870FF]' };
  if (days <= 30) return { text: `Posted ${Math.ceil(days / 7)}w ago`, dot: 'bg-[#686D77]' };
  return null;
}

export default function SharedJob() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [match, setMatch] = useState(null);
  const [aiUsage, setAiUsage] = useState(null);
  const [generatingLatex, setGeneratingLatex] = useState(false);
  const [latexCode, setLatexCode] = useState(null);
  const [copiedLatex, setCopiedLatex] = useState(false);

  useEffect(() => {
    const fetchJob = async () => {
      try {
        const res = await axios.get(`${API_URL}/jobs/${id}`);
        setJob(res.data.job || res.data);
      } catch {
        setError('This role is no longer active or could not be located.');
      } finally {
        setLoading(false);
      }
    };
    fetchJob();
  }, [id]);

  useEffect(() => {
    const fetchPremiumDetails = async () => {
      if (!isAuthenticated) {
        setMatch(null);
        setAiUsage(null);
        setLatexCode(null);
        return;
      }

      setDetailsLoading(true);
      try {
        const data = await jobService.getJobDetails(id);
        setMatch(data.match || null);
        setAiUsage(data.aiUsage || null);
      } catch (err) {
        console.error('Failed to fetch premium job details:', err);
      } finally {
        setDetailsLoading(false);
      }
    };

    fetchPremiumDetails();
  }, [id, isAuthenticated]);

  const handleApply = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/jobs/${id}` } } });
      return;
    }
    if (job?.url) window.open(job.url, '_blank', 'noopener,noreferrer');
  };

  const handleShare = () => {
    const url = `${window.location.origin}/jobs/${id}`;
    navigator.clipboard.writeText(url).then(() => toast.success('Share link copied'));
  };

  const handleGenerateLatex = async () => {
    setGeneratingLatex(true);
    try {
      const data = await jobService.generateLatexResume(id);
      setLatexCode(data.latex);
      toast.success('Tailored resume compiled');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate resume');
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
    if (!latexCode || !job) return;
    const blob = new Blob([latexCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resume_${job.company?.replace(/\s+/g, '_')}_${job.title?.replace(/\s+/g, '_')}.tex`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('LaTeX (.tex) downloaded');
  };

  const downloadPdf = () => {
    if (!latexCode || !job) return;
    try {
      const fileName = `Resume_${job.company?.replace(/\s+/g, '_') || 'Tailored'}.pdf`;
      downloadResumePdfFromLatex(latexCode, { name: user?.name, email: user?.email }, fileName);
      toast.success('Tailored PDF downloaded');
    } catch (err) {
      toast.error('Failed to export PDF: ' + err.message);
    }
  };

  const renderMatchAnalysis = () => {
    if (!isAuthenticated) {
      return (
        <div className="space-y-3">
          <p className="text-xs text-[#8A8F98] leading-relaxed">
            Sign in to evaluate your resume alignment, matched skills, and missing qualifications for this posting.
          </p>
          <Link
            to="/login"
            state={{ from: { pathname: `/jobs/${id}` } }}
            className="ws-btn-secondary w-full text-xs py-2"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign in to inspect fit</span>
          </Link>
        </div>
      );
    }

    if (detailsLoading) {
      return (
        <div className="flex items-center gap-2 text-xs text-[#8A8F98] py-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6870FF]" />
          <span>Computing alignment...</span>
        </div>
      );
    }

    if (!match) {
      return (
        <p className="text-xs text-[#8A8F98]">
          Attach a base resume in your profile to run role diagnostics.
        </p>
      );
    }

    if (match.accessDenied) {
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#E6E8F0]">
            <Lock className="w-3.5 h-3.5 text-[#8A8F98]" />
            <span>Quota reached</span>
          </div>
          <p className="text-xs text-[#8A8F98] leading-relaxed">{match.message}</p>
          <Link to="/payment" className="ws-btn-primary w-full text-xs py-2">
            View plans
          </Link>
        </div>
      );
    }

    if (match.resumeRequired) {
      return (
        <div className="space-y-3">
          <p className="text-xs text-[#8A8F98] leading-relaxed">{match.message}</p>
          <Link to="/profile" className="ws-btn-secondary w-full text-xs py-2">
            <FileText className="w-3.5 h-3.5" />
            <span>Attach base resume</span>
          </Link>
        </div>
      );
    }

    if (match.error) {
      return <p className="text-xs text-red-300">{match.message}</p>;
    }

    const levelInfo = MATCH_LEVELS[match.level] || MATCH_LEVELS.PARTIAL_MATCH;

    return (
      <div className="space-y-4">
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <span className="text-2xl font-semibold text-[#F4F6FF] tabular-nums">
              {match.score}%
            </span>
            <span className={`text-xs font-medium ${levelInfo.color}`}>{levelInfo.label}</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className={`h-full rounded-full ${levelInfo.bar}`}
              style={{ width: `${match.score}%` }}
            />
          </div>
          {aiUsage && (
            <p className="text-[11px] font-mono text-[#686D77] mt-2">
              Quota: {aiUsage.used} / {aiUsage.limit === Infinity ? '∞' : aiUsage.limit}
            </p>
          )}
        </div>

        {match.summary && (
          <p className="text-xs text-[#AEB4C2] leading-relaxed">{match.summary}</p>
        )}

        {match.skillsMatched?.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
            <span className="text-[11px] font-medium text-[#E6E8F0] block">Verified skills</span>
            <div className="flex flex-wrap gap-1.5">
              {match.skillsMatched.map((skill, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] rounded bg-white/[0.04] border border-white/[0.07] text-[#E6E8F0]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {match.skillsMissing?.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
            <span className="text-[11px] font-medium text-[#E6E8F0] block">Gaps to address</span>
            <div className="flex flex-wrap gap-1.5">
              {match.skillsMissing.map((skill, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] rounded bg-white/[0.03] border border-white/[0.07] text-[#AEB4C2]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const freshness = job ? getFreshness(job.postedAt) : null;
  const cleanDesc = job ? stripHtml(job.description) : '';

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-[#F4F6FF] flex flex-col">
      {job && (
        <SEO
          title={`${job.title} at ${job.company} | GoAxonAI`}
          description={cleanDesc.slice(0, 155)}
          canonical={`https://www.goaxonai.in/jobs/${id}`}
        />
      )}

      <Navbar />

      <main className="flex-1 pt-24 pb-16">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          {/* Back link */}
          <div className="mb-6">
            <Link
              to={isAuthenticated ? '/dashboard' : '/'}
              className="inline-flex items-center gap-1.5 text-xs text-[#8A8F98] hover:text-[#F4F6FF] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isAuthenticated ? 'Back to job feed' : 'GoAxonAI home'}</span>
            </Link>
          </div>

          {loading ? (
            <div className="space-y-4 py-8">
              <div className="h-4 w-32 rounded skeleton" />
              <div className="h-10 w-2/3 rounded skeleton" />
              <div className="h-5 w-48 rounded skeleton" />
              <div className="h-64 w-full rounded-xl skeleton mt-6" />
            </div>
          ) : error ? (
            <div className="ws-panel py-20 px-6 text-center max-w-xl mx-auto my-8 space-y-3">
              <h1 className="text-lg font-semibold text-[#F4F6FF]">Posting unavailable</h1>
              <p className="text-xs sm:text-sm text-[#8A8F98]">{error}</p>
              <div className="pt-2">
                <Link
                  to={isAuthenticated ? '/dashboard' : '/'}
                  className="ws-btn-contrast text-xs py-2 px-4"
                >
                  {isAuthenticated ? 'Return to job feed' : 'Explore GoAxonAI'}
                </Link>
              </div>
            </div>
          ) : (
            job && (
              <div className="space-y-8">
                {/* Editorial Header */}
                <div className="pb-7 border-b border-white/[0.08] space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#8A8F98]">
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[#CBD0DC]">
                      {job.source}
                    </span>
                    {freshness && (
                      <span className="inline-flex items-center gap-1.5 text-[#CBD0DC]">
                        <span className={`w-1.5 h-1.5 rounded-full ${freshness.dot}`} />
                        {freshness.text}
                      </span>
                    )}
                    {job.isRemote && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[#CBD0DC]">
                        <Globe className="w-3 h-3 text-[#6870FF]" /> Remote
                      </span>
                    )}
                    {job.isIndiaEligible && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[#CBD0DC]">
                        <MapPin className="w-3 h-3 text-[#8A8F98]" /> India
                      </span>
                    )}
                  </div>

                  <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#F4F6FF] leading-tight max-w-4xl">
                    {job.title}
                  </h1>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#AEB4C2]">
                    <span className="font-semibold text-[#F4F6FF]">{job.company}</span>
                    {job.location && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#8A8F98]">
                        <MapPin className="w-3.5 h-3.5 text-[#686D77]" />
                        {job.location}
                      </span>
                    )}
                    {job.experience && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#8A8F98]">
                        <Briefcase className="w-3.5 h-3.5 text-[#686D77]" />
                        {job.experience}
                      </span>
                    )}
                    {(job.jobType || job.type) && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#8A8F98]">
                        <Clock className="w-3.5 h-3.5 text-[#686D77]" />
                        {(job.jobType || job.type).replace('_', ' ')}
                      </span>
                    )}
                    {job.salary && (
                      <span className="text-xs font-mono text-emerald-400 tabular-nums">
                        {job.salary}
                      </span>
                    )}
                  </div>
                </div>

                {/* Asymmetric 8:4 Specification & Action Rail */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  {/* Left 8 Cols: Description & Skills */}
                  <div className="lg:col-span-8 space-y-8">
                    <section className="space-y-3">
                      <h2 className="text-xs font-semibold text-[#8A8F98]">Role specification</h2>
                      {job.description ? (
                        <div className="text-sm text-[#CBD0DC] leading-7 whitespace-pre-line max-w-prose">
                          {cleanDesc}
                        </div>
                      ) : (
                        <p className="text-sm text-[#8A8F98]">
                          Full posting specification is hosted directly on the employer career portal.
                        </p>
                      )}
                    </section>

                    {job.tags && job.tags.length > 0 && (
                      <section className="pt-6 border-t border-white/[0.07] space-y-3">
                        <h2 className="text-xs font-semibold text-[#8A8F98]">
                          Referenced technologies &amp; domains
                        </h2>
                        <div className="flex flex-wrap gap-1.5">
                          {job.tags.map((tag, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.08] text-xs text-[#E6E8F0]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </section>
                    )}
                  </div>

                  {/* Right 4 Cols: Sticky Action & Intelligence Rail */}
                  <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
                    {/* Primary Action Panel */}
                    <div className="ws-panel p-5 space-y-3">
                      <button
                        onClick={handleApply}
                        className="ws-btn-contrast w-full py-2.5 text-xs"
                      >
                        {isAuthenticated ? (
                          <>
                            <span>Apply on employer portal</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </>
                        ) : (
                          <>
                            <span>Sign in to apply</span>
                            <LogIn className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>

                      <button
                        onClick={handleShare}
                        className="ws-btn-secondary w-full py-2 text-xs"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Copy share link</span>
                      </button>
                    </div>

                    {/* Fit Diagnostic */}
                    <div className="ws-panel p-5 space-y-3">
                      <h3 className="text-xs font-semibold text-[#F4F6FF]">Fit Diagnostic</h3>
                      {renderMatchAnalysis()}
                    </div>

                    {/* Tailored Resume Export */}
                    <div className="ws-panel p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold text-[#F4F6FF] flex items-center gap-1.5">
                          <FileCode className="w-3.5 h-3.5 text-[#6870FF]" />
                          Tailored Resume
                        </h3>
                        <span className="text-[10px] font-mono text-[#8A8F98]">PDF + .tex</span>
                      </div>
                      <p className="text-xs text-[#8A8F98] leading-relaxed">
                        Generate an ATS-clean PDF or LaTeX source tailored to this posting.
                      </p>

                      {!isAuthenticated ? (
                        <Link
                          to="/login"
                          state={{ from: { pathname: `/jobs/${id}` } }}
                          className="ws-btn-secondary w-full text-xs py-2"
                        >
                          Sign in to generate
                        </Link>
                      ) : !latexCode ? (
                        <button
                          onClick={handleGenerateLatex}
                          disabled={generatingLatex}
                          className="ws-btn-primary w-full text-xs py-2"
                        >
                          {generatingLatex ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Compiling...</span>
                            </>
                          ) : (
                            <span>Generate tailored resume</span>
                          )}
                        </button>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={downloadPdf}
                              className="ws-btn-primary flex-1 text-xs py-1.5"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </button>
                            <button
                              onClick={downloadLatex}
                              className="ws-btn-secondary text-xs py-1.5 px-2.5 font-mono"
                            >
                              .tex
                            </button>
                            <button
                              onClick={copyLatexToClipboard}
                              className="ws-btn-secondary text-xs py-1.5 px-2.5"
                            >
                              {copiedLatex ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {!isAuthenticated && (
                      <div className="p-4 rounded-xl border border-white/[0.07] bg-[#101218] space-y-2">
                        <p className="text-xs font-medium text-[#F4F6FF]">
                          Search 50+ verified career sources
                        </p>
                        <p className="text-xs text-[#8A8F98] leading-relaxed">
                          Create a free GoAxonAI workspace to benchmark your resume, typeset ATS documents, and track every application.
                        </p>
                        <div className="pt-1">
                          <Link
                            to="/register"
                            className="text-xs font-semibold text-[#868DFF] hover:underline"
                          >
                            Create free account
                          </Link>
                        </div>
                      </div>
                    )}
                  </aside>
                </div>
              </div>
            )
          )}
        </div>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-white/[0.07] py-8 bg-[#0D0F14]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#686D77]">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="GoAxonAI" className="w-5 h-5 rounded" />
            <span className="text-[#CBD0DC] font-medium">GoAxonAI</span>
            <span>·</span>
            <span>Career intelligence &amp; assisted applications</span>
          </div>
          <div className="flex flex-wrap gap-5">
            <Link to="/" className="hover:text-[#F4F6FF] transition-colors">
              Home
            </Link>
            <Link to="/ai-match" className="hover:text-[#F4F6FF] transition-colors">
              AxonMatch
            </Link>
            <Link to="/resume-builder" className="hover:text-[#F4F6FF] transition-colors">
              AxonResume
            </Link>
            <Link to="/disclaimer" className="hover:text-[#F4F6FF] transition-colors">
              Disclaimer
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
