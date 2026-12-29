/**
 * ResumeBuilder Page (AxonResume™) — Editorial Typesetting Studio (PDF & LaTeX)
 */

import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Copy,
  Check,
  Download,
  Loader2,
  AlertCircle,
  Code,
  FileText,
} from 'lucide-react';
import toast from 'react-hot-toast';
import resumeService from '../services/resumeService';
import useAuthStore from '../hooks/useAuthStore';
import SEO from '../components/SEO';
import { incrementUsageMetric } from '../utils/usageMetrics';
import { parseLatexResume, downloadResumePdfFromLatex } from '../utils/latexToPdf';

const SAMPLE_TARGET_JD = `Senior Full-Stack Engineer — Core Platform
Responsibilities:
- Architect and ship low-latency REST and streaming services using Node.js, TypeScript, and PostgreSQL.
- Build high-craft frontend workflows in React 18 and Tailwind CSS with strict accessibility and performance budgets.
- Design and evaluate LLM pipelines with structured schema validation, caching, and observability.
Qualifications:
- 2+ years building production web applications in JavaScript/TypeScript, React, and Node.js.
- Strong foundation in relational data modeling (PostgreSQL / Prisma), Docker, and CI/CD automation.`;

function ResumeBuilder() {
  const [jobDescription, setJobDescription] = useState('');
  const [latexCode, setLatexCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorBanner, setErrorBanner] = useState(null);
  const [viewMode, setViewMode] = useState('preview'); // 'preview' | 'latex'

  const { user } = useAuthStore();

  const parsedResume = useMemo(() => {
    if (!latexCode) return null;
    try {
      return parseLatexResume(latexCode, { name: user?.name, email: user?.email });
    } catch (e) {
      console.error('Failed to parse LaTeX for preview:', e);
      return null;
    }
  }, [latexCode, user]);

  const handleGenerate = async () => {
    setErrorBanner(null);
    if (!jobDescription.trim()) {
      toast.error('Enter a target job description');
      return;
    }

    if (jobDescription.length < 50) {
      toast.error('Job description must be at least 50 characters');
      return;
    }

    setLoading(true);
    setLatexCode('');

    try {
      const data = await resumeService.generateResume(jobDescription, {
        name: user?.name,
        email: user?.email,
      });

      setLatexCode(data.latex);
      setViewMode('preview');
      incrementUsageMetric('resumeBuilds');
      toast.success('Resume typeset and ready for export');
    } catch (error) {
      const errData = error.response?.data;
      const title = errData?.error || 'Failed to generate resume';
      const detail = errData?.message || error.message || 'Unknown error occurred';
      setErrorBanner({ title, message: detail, status: error.response?.status });
      toast.error(`${title}: ${detail}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(latexCode);
      setCopied(true);
      toast.success('LaTeX source copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy');
    }
  };

  const handleDownloadPdf = () => {
    if (!latexCode) return;
    try {
      downloadResumePdfFromLatex(latexCode, {
        name: user?.name,
        email: user?.email,
      });
      toast.success('PDF resume downloaded');
    } catch (err) {
      console.error('PDF generation failed:', err);
      toast.error('Failed to generate PDF: ' + err.message);
    }
  };

  const handleDownloadTex = () => {
    const blob = new Blob([latexCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'resume.tex';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('LaTeX (.tex) downloaded');
  };

  return (
    <div className="space-y-5 pb-10">
      <SEO
        title="AxonResume™ — ATS PDF & LaTeX Typesetting Studio | GoAxonAI"
        description="Typeset ATS-clean PDF and LaTeX resumes tailored to any target job specification."
        keywords="AI resume builder, ATS PDF resume, LaTeX resume generator, professional resume maker, GoAxonAI AxonResume"
        url="https://www.goaxonai.in/resume-builder"
      />

      {/* Studio Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-white/[0.07]">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F6FF]">
            AxonResume Studio
          </h1>
          <p className="text-xs sm:text-sm text-[#8A8F98] mt-0.5">
            Typeset an ATS-structured PDF and raw LaTeX document calibrated to a target role description.
          </p>
        </div>

        <div className="text-xs text-[#8A8F98] flex items-center gap-2">
          <span>Candidate source:</span>
          <Link
            to="/profile"
            className="text-[#E6E8F0] hover:text-[#6870FF] font-medium underline underline-offset-4 decoration-white/20"
          >
            {user?.name || 'Profile dossier'}
          </Link>
        </div>
      </div>

      {errorBanner && (
        <div className="p-4 rounded-xl border border-red-500/35 bg-red-950/30 text-red-200 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs sm:text-sm font-semibold text-red-200">
                {errorBanner.title} {errorBanner.status ? `(HTTP ${errorBanner.status})` : ''}
              </h3>
              <p className="text-xs text-red-200/90 mt-1">{errorBanner.message}</p>
            </div>
          </div>
          <button
            onClick={() => setErrorBanner(null)}
            className="text-xs px-2.5 py-1 rounded-md bg-red-500/15 hover:bg-red-500/25 text-red-200"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 5:7 Typesetting Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 5 Cols: Target Job Specification Editor */}
        <div className="lg:col-span-5 ws-panel overflow-hidden divide-y divide-white/[0.07]">
          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="jd-editor"
                className="text-xs font-semibold text-[#F4F6FF]"
              >
                Target job specification
              </label>
              <button
                type="button"
                onClick={() => setJobDescription(SAMPLE_TARGET_JD)}
                className="text-[11px] text-[#868DFF] hover:underline"
              >
                Insert sample JD
              </button>
            </div>

            <textarea
              id="jd-editor"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the complete job description, required technical stack, and core responsibilities..."
              className="ws-input min-h-[310px] text-xs sm:text-[13px] leading-relaxed resize-y break-words"
              disabled={loading}
            />

            <div className="flex items-center justify-between text-[11px] text-[#686D77]">
              <span className="font-mono tabular-nums">
                {jobDescription.length} chars (50 min)
              </span>
              {jobDescription.length > 0 && (
                <button
                  type="button"
                  onClick={() => setJobDescription('')}
                  className="hover:text-red-400 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="p-4 bg-[#0C0E13] space-y-3">
            <button
              onClick={handleGenerate}
              disabled={loading || jobDescription.length < 50}
              className="ws-btn-contrast w-full py-2.5 text-xs"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{loading ? 'Typesetting document...' : 'Typeset tailored resume'}</span>
            </button>

            <p className="text-[11px] text-[#686D77] leading-relaxed">
              Combines your saved profile attributes and uploaded base resume text with the target posting&apos;s terminology. Export directly to ATS-clean PDF or Overleaf-ready <code className="font-mono text-[#AEB4C2]">.tex</code>.
            </p>
          </div>
        </div>

        {/* Right 7 Cols: Document Easel & Paper Stage */}
        <div className="lg:col-span-7 ws-panel overflow-hidden flex flex-col min-h-[540px]">
          {/* Frame Toolbar */}
          <div className="px-4 py-2.5 border-b border-white/[0.07] bg-[#0D0F14] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#CBD0DC]">Document output</span>
              {latexCode && (
                <div className="inline-flex items-center bg-[#141720] p-0.5 rounded-md border border-white/[0.08] ml-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('preview')}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                      viewMode === 'preview'
                        ? 'bg-white/[0.1] text-[#F4F6FF]'
                        : 'text-[#8A8F98] hover:text-[#E6E8F0]'
                    }`}
                  >
                    Paper preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('latex')}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors ${
                      viewMode === 'latex'
                        ? 'bg-white/[0.1] text-[#F4F6FF]'
                        : 'text-[#8A8F98] hover:text-[#E6E8F0]'
                    }`}
                  >
                    .tex source
                  </button>
                </div>
              )}
            </div>

            {latexCode && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleCopy}
                  className="ws-btn-secondary py-1 px-2.5 text-xs"
                  title="Copy LaTeX source"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleDownloadTex}
                  className="ws-btn-secondary py-1 px-2.5 text-xs font-mono"
                  title="Download raw LaTeX file"
                >
                  <Code className="w-3.5 h-3.5" />
                  <span>.tex</span>
                </button>
                <button
                  onClick={handleDownloadPdf}
                  className="ws-btn-primary py-1 px-3 text-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export PDF</span>
                </button>
              </div>
            )}
          </div>

          {/* Easel Stage */}
          <div className="flex-1 bg-[#090A0E] p-4 sm:p-6 flex flex-col justify-center">
            {loading ? (
              <div className="text-center py-20 space-y-2.5">
                <Loader2 className="w-6 h-6 animate-spin text-[#6870FF] mx-auto" />
                <p className="text-xs font-medium text-[#E6E8F0]">
                  Compiling LaTeX &amp; PDF layout...
                </p>
                <p className="text-[11px] text-[#686D77]">
                  Structuring experience bullets for single-column ATS parsing
                </p>
              </div>
            ) : latexCode ? (
              viewMode === 'preview' && parsedResume ? (
                /* Authentic Executive Typeset Paper Sheet */
                <div className="bg-[#FAFAFC] text-[#111318] rounded-md p-6 sm:p-9 shadow-2xl max-h-[580px] overflow-y-auto border border-white/10 mx-auto w-full max-w-2xl">
                  {/* Document Header */}
                  <div className="border-b border-zinc-300 pb-3.5 mb-4">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-950">
                      {parsedResume.name}
                    </h2>
                    {parsedResume.title && (
                      <p className="text-xs sm:text-sm font-medium text-zinc-700 mt-0.5">
                        {parsedResume.title}
                      </p>
                    )}
                    {parsedResume.contacts?.length > 0 && (
                      <p className="text-[11px] text-zinc-600 mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        {parsedResume.contacts.map((c, idx) => (
                          <span key={idx}>
                            {idx > 0 && <span className="mr-2 text-zinc-400">·</span>}
                            {c}
                          </span>
                        ))}
                      </p>
                    )}
                  </div>

                  {/* Document Sections */}
                  <div className="space-y-4">
                    {parsedResume.sections.map((sec, sIdx) => (
                      <div key={sIdx}>
                        <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-200 pb-1 mb-2">
                          {sec.title}
                        </h3>
                        <div className="space-y-2.5 text-xs text-zinc-800">
                          {sec.entries.map((entry, eIdx) => {
                            if (entry.type === 'cventry') {
                              return (
                                <div key={eIdx} className="mb-1.5">
                                  <div className="flex flex-wrap justify-between items-baseline gap-2">
                                    <span className="font-semibold text-zinc-950">
                                      {[entry.title, entry.organization]
                                        .filter(Boolean)
                                        .join(' — ')}
                                    </span>
                                    {(entry.date || entry.location) && (
                                      <span className="text-[11px] text-zinc-500 tabular-nums">
                                        {[entry.date, entry.location].filter(Boolean).join(' · ')}
                                      </span>
                                    )}
                                  </div>
                                  {entry.grade && (
                                    <p className="text-[11px] italic text-zinc-600">
                                      {entry.grade}
                                    </p>
                                  )}
                                  {entry.bullets?.length > 0 && (
                                    <ul className="list-disc list-outside ml-4 space-y-1 mt-1 text-xs text-zinc-700 leading-relaxed">
                                      {entry.bullets.map((b, bIdx) => (
                                        <li key={bIdx}>{b}</li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              );
                            }
                            if (entry.type === 'kv') {
                              return (
                                <p key={eIdx} className="text-xs leading-relaxed">
                                  {entry.label && (
                                    <strong className="font-semibold text-zinc-950">
                                      {entry.label}:{' '}
                                    </strong>
                                  )}
                                  <span className="text-zinc-700">{entry.value}</span>
                                </p>
                              );
                            }
                            if (entry.type === 'bullets') {
                              return (
                                <ul
                                  key={eIdx}
                                  className="list-disc list-outside ml-4 space-y-1 text-xs text-zinc-700 leading-relaxed"
                                >
                                  {entry.bullets.map((b, bIdx) => (
                                    <li key={bIdx}>{b}</li>
                                  ))}
                                </ul>
                              );
                            }
                            return (
                              <p key={eIdx} className="text-xs leading-relaxed text-zinc-700">
                                {entry.text}
                              </p>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                /* Raw LaTeX Source View */
                <pre className="w-full bg-[#0D0F14] border border-white/[0.07] rounded-lg p-4 overflow-auto max-h-[580px] text-xs text-[#CBD0DC] font-mono leading-relaxed">
                  {latexCode}
                </pre>
              )
            ) : (
              /* Architectural Paper Wireframe Empty State */
              <div className="mx-auto w-full max-w-md py-8 px-6 rounded-lg border border-white/[0.06] bg-[#0D0F14] space-y-5">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                  <div className="space-y-1.5">
                    <div className="h-3 w-36 rounded bg-white/[0.08]" />
                    <div className="h-2 w-52 rounded bg-white/[0.04]" />
                  </div>
                  <FileText className="w-4 h-4 text-[#5E636E]" />
                </div>

                <div className="space-y-3">
                  <div className="h-2 w-24 rounded bg-white/[0.07]" />
                  <div className="space-y-1.5">
                    <div className="h-2 w-full rounded bg-white/[0.04]" />
                    <div className="h-2 w-11/12 rounded bg-white/[0.04]" />
                    <div className="h-2 w-4/5 rounded bg-white/[0.04]" />
                  </div>
                </div>

                <div className="pt-2 border-t border-white/[0.05] text-center">
                  <p className="text-xs font-medium text-[#CBD0DC]">
                    Awaiting target job specification
                  </p>
                  <p className="text-[11px] text-[#686D77] mt-0.5">
                    Paste a role description on the left to typeset a tailored single-column resume.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResumeBuilder;
