/**
 * Resume Builder Page - AI powered ATS PDF & LaTeX resume generator
 */

import { useState, useMemo } from 'react';
import { 
  FileText, 
  Sparkles, 
  Copy, 
  Check, 
  Download,
  Loader2,
  AlertCircle,
  Eye,
  Code
} from 'lucide-react';
import toast from 'react-hot-toast';
import resumeService from '../services/resumeService';
import useAuthStore from '../hooks/useAuthStore';
import SEO from '../components/SEO';
import { incrementUsageMetric } from '../utils/usageMetrics';
import { parseLatexResume, downloadResumePdfFromLatex } from '../utils/latexToPdf';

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

  // Generate resume
  const handleGenerate = async () => {
    setErrorBanner(null);
    if (!jobDescription.trim()) {
      toast.error('Please enter a job description');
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
        email: user?.email
      });
      
      setLatexCode(data.latex);
      setViewMode('preview');
      incrementUsageMetric('resumeBuilds');
      toast.success('Resume generated! Click "Download PDF" to save.');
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

  // Copy LaTeX to clipboard
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(latexCode);
      setCopied(true);
      toast.success('LaTeX copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy');
    }
  };

  // Download as PDF file directly
  const handleDownloadPdf = () => {
    if (!latexCode) return;
    try {
      downloadResumePdfFromLatex(latexCode, {
        name: user?.name,
        email: user?.email
      });
      toast.success('PDF resume downloaded!');
    } catch (err) {
      console.error('PDF generation failed:', err);
      toast.error('Failed to generate PDF: ' + err.message);
    }
  };

  // Download as .tex file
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
    toast.success('LaTeX (.tex) file downloaded!');
  };

  return (
    <div className="max-w-7xl mx-auto overflow-x-hidden">
      <SEO 
        title="AxonResume™ - AI Resume Builder | Download ATS-Optimized PDF Resumes"
        description="Build professional ATS-friendly resumes with AI. AxonResume™ generates tailored PDF and LaTeX resumes from any job description."
        keywords="AI resume builder, ATS PDF resume, LaTeX resume generator, professional resume maker, GoAxonAI AxonResume"
        url="https://www.goaxonai.in/resume-builder"
      />
      <div className="relative mb-6 md:mb-8 p-6 md:p-7 rounded-3xl border border-dark-700/70 bg-gradient-to-b from-dark-800/80 to-dark-900/50 overflow-hidden">
        <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-[520px] h-40 bg-primary-500/15 rounded-full blur-3xl pointer-events-none" />
        <h1 className="text-3xl md:text-4xl font-black text-[#F4F6FF] flex items-center justify-center gap-2 md:gap-3 tracking-tight relative">
          <FileText className="w-7 h-7 md:w-8 md:h-8 text-primary-500" />
          AxonResume™
        </h1>
        <p className="text-dark-300 mt-2 text-center relative max-w-2xl mx-auto">
          AI-powered ATS PDF & LaTeX resume generator. Tailored to your target job description in one click.
        </p>
      </div>

      {errorBanner && (
        <div className="mb-6 p-4 rounded-2xl border border-red-500/40 bg-red-500/10 text-red-200 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-300">
                {errorBanner.title} {errorBanner.status ? `(HTTP ${errorBanner.status})` : ''}
              </h3>
              <p className="text-sm text-red-200/90 mt-1">{errorBanner.message}</p>
            </div>
          </div>
          <button
            onClick={() => setErrorBanner(null)}
            className="text-xs px-2.5 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Input section */}
        <div className="card min-w-0 overflow-hidden p-5 md:p-6 border border-dark-700/70">
          <h2 className="text-lg font-semibold text-[#F4F6FF] mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary-400" />
            Job Description
          </h2>

          <div className="mb-4 rounded-xl border border-primary-500/30 bg-primary-500/10 px-4 py-3 text-xs text-primary-200">
            We use your profile details and uploaded resume text (if available) to personalize the generated PDF & LaTeX resume.
          </div>
          
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the job description here...

Example:
We are looking for a Software Engineer with 2+ years of experience in React, Node.js, and cloud technologies. The ideal candidate should have strong problem-solving skills..."
            className="input min-h-[320px] resize-none break-all [overflow-wrap:anywhere]"
            disabled={loading}
          />

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4">
            <span className="text-sm text-dark-400">
              {jobDescription.length} characters (min. 50)
            </span>
            <button
              onClick={handleGenerate}
              disabled={loading || jobDescription.length < 50}
              className="btn-primary w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating Resume...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Resume
                </>
              )}
            </button>
          </div>

          {/* Tips */}
          <div className="mt-6 p-4 bg-dark-800/70 border border-dark-700 rounded-xl">
            <h3 className="text-sm font-medium text-[#F4F6FF] mb-2 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-primary-500" />
              Tips for best results
            </h3>
            <ul className="text-sm text-dark-400 space-y-1">
              <li>• Include the full job description with required skills and qualifications</li>
              <li>• Download directly as a ready-to-submit ATS PDF or export the raw `.tex` source</li>
              <li>• Complete your Profile and upload your base resume for rich personalization</li>
            </ul>
          </div>
        </div>

        {/* Output section */}
        <div className="card min-w-0 overflow-hidden p-5 md:p-6 border border-dark-700/70">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-[#F4F6FF]">
                Generated Resume
              </h2>
              {latexCode && (
                <div className="flex items-center bg-dark-900/80 p-1 rounded-xl border border-dark-700 ml-2">
                  <button
                    type="button"
                    onClick={() => setViewMode('preview')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all ${
                      viewMode === 'preview'
                        ? 'bg-[#6870FF] text-[#F4F6FF]'
                        : 'text-dark-400 hover:text-[#F4F6FF]'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    PDF Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('latex')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all ${
                      viewMode === 'latex'
                        ? 'bg-[#6870FF] text-[#F4F6FF]'
                        : 'text-dark-400 hover:text-[#F4F6FF]'
                    }`}
                  >
                    <Code className="w-3.5 h-3.5" />
                    LaTeX Code
                  </button>
                </div>
              )}
            </div>

            {latexCode && (
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={handleDownloadPdf}
                  className="btn-primary py-1.5 px-4 text-xs sm:text-sm flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-xl"
                >
                  <Download className="w-4 h-4" />
                  Download PDF
                </button>
                <button
                  onClick={handleDownloadTex}
                  className="btn-secondary py-1.5 px-3 text-xs sm:text-sm flex items-center justify-center gap-1.5 rounded-xl"
                  title="Download raw LaTeX .tex file"
                >
                  <Code className="w-3.5 h-3.5" />
                  .tex
                </button>
                <button
                  onClick={handleCopy}
                  className="btn-secondary py-1.5 px-3 text-xs sm:text-sm flex items-center justify-center gap-1.5 rounded-xl"
                  title="Copy LaTeX source"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="flex items-center justify-center min-h-[360px]">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary-500 mx-auto mb-4" />
                <p className="text-dark-300">Generating your tailored resume...</p>
                <p className="text-sm text-dark-400 mt-1">Building ATS PDF & LaTeX structure</p>
              </div>
            </div>
          ) : latexCode ? (
            viewMode === 'preview' && parsedResume ? (
              /* Live Formatted Paper Preview */
              <div className="bg-[#F4F6FF] text-[#0B0B0F] rounded-2xl p-6 sm:p-8 shadow-2xl max-h-[540px] overflow-y-auto border border-primary-500/30">
                {/* Header */}
                <div className="text-center border-b-2 border-[#6870FF] pb-4 mb-5">
                  <h3 className="text-2xl font-black tracking-tight text-[#0B0B0F]">
                    {parsedResume.name}
                  </h3>
                  {parsedResume.title && (
                    <p className="text-sm font-semibold text-[#5258E8] mt-0.5">
                      {parsedResume.title}
                    </p>
                  )}
                  {parsedResume.contacts?.length > 0 && (
                    <p className="text-xs text-gray-600 mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                      {parsedResume.contacts.map((c, idx) => (
                        <span key={idx}>
                          {idx > 0 && <span className="mr-2 text-gray-400">•</span>}
                          {c}
                        </span>
                      ))}
                    </p>
                  )}
                </div>

                {/* Sections */}
                <div className="space-y-4">
                  {parsedResume.sections.map((sec, sIdx) => (
                    <div key={sIdx}>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#4146C8] border-b border-gray-300 pb-1 mb-2.5">
                        {sec.title}
                      </h4>
                      <div className="space-y-2.5 text-xs sm:text-sm text-gray-800">
                        {sec.entries.map((entry, eIdx) => {
                          if (entry.type === 'cventry') {
                            return (
                              <div key={eIdx} className="mb-2">
                                <div className="flex flex-wrap justify-between items-baseline gap-2">
                                  <span className="font-bold text-gray-900">
                                    {[entry.title, entry.organization].filter(Boolean).join(' — ')}
                                  </span>
                                  {(entry.date || entry.location) && (
                                    <span className="text-xs text-gray-500 font-medium">
                                      {[entry.date, entry.location].filter(Boolean).join(' | ')}
                                    </span>
                                  )}
                                </div>
                                {entry.grade && (
                                  <p className="text-xs italic text-gray-600">{entry.grade}</p>
                                )}
                                {entry.bullets?.length > 0 && (
                                  <ul className="list-disc list-inside space-y-1 mt-1 text-xs text-gray-700">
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
                                {entry.label && <strong className="text-gray-900">{entry.label}: </strong>}
                                <span className="text-gray-700">{entry.value}</span>
                              </p>
                            );
                          }
                          if (entry.type === 'bullets') {
                            return (
                              <ul key={eIdx} className="list-disc list-inside space-y-1 text-xs text-gray-700">
                                {entry.bullets.map((b, bIdx) => (
                                  <li key={bIdx}>{b}</li>
                                ))}
                              </ul>
                            );
                          }
                          return (
                            <p key={eIdx} className="text-xs leading-relaxed text-gray-700">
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
              /* Raw LaTeX Code View */
              <div className="relative">
                <pre className="w-full max-w-full bg-dark-900/90 border border-dark-700 rounded-xl p-4 overflow-auto max-h-[540px] text-xs sm:text-sm text-dark-200 font-mono">
                  {latexCode}
                </pre>
              </div>
            )
          ) : (
            <div className="flex items-center justify-center min-h-[360px] border-2 border-dashed border-dark-700 rounded-xl bg-dark-900/40">
              <div className="text-center">
                <FileText className="w-12 h-12 text-dark-500 mx-auto mb-4" />
                <p className="text-dark-300 font-medium">Your tailored PDF Resume will appear here</p>
                <p className="text-sm text-dark-400 mt-1">
                  Enter a job description and click Generate Resume
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ResumeBuilder;
