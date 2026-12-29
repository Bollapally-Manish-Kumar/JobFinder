/**
 * AIJobMatch Page (AxonMatch™) — Asymmetric Diagnostic & Role Comparison Workbench
 */

import { safeUrl } from '../utils/safeUrl.js';
import { useState } from 'react';
import {
  Upload,
  FileText,
  AlertCircle,
  ExternalLink,
  Loader2,
  RefreshCw,
  File,
  Globe,
  MapPin,
  X,
  Check,
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import SEO from '../components/SEO';
import { incrementUsageMetric } from '../utils/usageMetrics';

const SAMPLE_RESUME = `Aniketh Galla
Email: aniketh.galla@example.com | Phone: +91 98765 43210 | Location: Hyderabad, India
LinkedIn: linkedin.com/in/anikethgalla | GitHub: github.com/anikethgalla

PROFESSIONAL SUMMARY
Full-Stack Software Engineer with 2+ years of experience building scalable web applications and AI-powered microservices using React, Node.js, TypeScript, Express, PostgreSQL, and Python. Proven track record of integrating LLM APIs (Groq, OpenAI, Gemini) and optimizing REST API latency by 40%.

TECHNICAL SKILLS
Languages: JavaScript (ES6+), TypeScript, Python, SQL, HTML5, CSS3
Frontend: React 18, Vite, Tailwind CSS, Zustand, Redux, Next.js
Backend: Node.js, Express.js, Prisma ORM, REST APIs, JWT Auth
Databases & Cloud: PostgreSQL, MongoDB, Redis, Docker, AWS (EC2, S3), Git
AI & ML: Groq SDK, Prompt Engineering, RAG Pipelines, NLP Text Extraction

WORK EXPERIENCE
Software Engineer | TechNova Solutions (2024 – Present)
• Architected and deployed an AI-assisted recruitment platform using React, Node.js, Express, and PostgreSQL serving 10,000+ monthly users.
• Built automated PDF resume parsing and LLM-driven job-resume matching endpoints, reducing candidate screening time by 65%.
• Implemented JWT authentication, role-based access control, and rate limiting for production security.

Full-Stack Developer Intern | CloudScale Labs (2023 – 2024)
• Developed responsive analytics dashboards with React and Tailwind CSS, improving Lighthouse performance score to 96.
• Designed Prisma schemas and optimized PostgreSQL queries for high-throughput job ingestion pipelines.

EDUCATION
B.Tech in Computer Science and Engineering | 2020 – 2024 | GPA: 8.8/10`;

const SAMPLE_JD = `Role: Senior Full-Stack AI Engineer
Company: GoAxonAI
Location: Bangalore / Remote (India)

About the Role:
We are looking for a Full-Stack AI Engineer to build and scale our AI-powered career intelligence platform. You will design and integrate LLM-driven resume analysis, job-description processing, and intelligent job-resume matching microservices.

Key Responsibilities:
- Design and implement RESTful APIs in Node.js and Express for AI resume evaluation and job matching.
- Build modern, responsive user interfaces using React 18 and Tailwind CSS.
- Integrate and optimize Large Language Models (Groq, Llama, Qwen, OpenAI) with structured JSON outputs.
- Work with PostgreSQL and Prisma ORM to store candidate profiles, job listings, and application telemetry.
- Write automated unit and integration tests and maintain technical API documentation.

Required Skills:
- 2+ years of experience with JavaScript/TypeScript, React, Node.js, and Express.
- Hands-on experience with PostgreSQL, Prisma ORM, and REST API design.
- Experience integrating LLM APIs (Groq, OpenAI, or Gemini) and prompt engineering.
- Strong understanding of Git, Docker, and cloud deployment (AWS/Vercel/Render).

Preferred Skills:
- Experience with Kubernetes, Redis caching, and GraphQL.
- Familiarity with Chrome Extensions or browser automation.`;

const MODE_SPEC = {
  'resume-analysis': {
    label: 'Resume audit',
    cta: 'Run ATS audit',
    runningText: 'Auditing resume structure...',
    idleTitle: 'ATS & Structural Resume Audit',
    idleSummary:
      'Evaluates your resume across six parsing dimensions, extracts your recognized technical taxonomy, and surfaces concrete rewrite instructions.',
    metrics: [
      ['Overall ATS score', 'Composite 0–100 parseability and impact rating'],
      ['Section readiness', 'Granular breakdown across contact, summary, skills, experience, education, and formatting'],
      ['Skill extraction', 'Categorized technical stack, domain signals, and interpersonal attributes'],
      ['Revision plan', 'Prioritized gaps and specific line-level improvements'],
    ],
  },
  'jd-match': {
    label: 'Role comparison',
    cta: 'Compare against role',
    runningText: 'Benchmarking resume against role...',
    idleTitle: 'Direct Role & JD Benchmark',
    idleSummary:
      'Benchmarks your resume directly against a target job specification to quantify skill overlap, keyword coverage, seniority fit, and missing requirements.',
    metrics: [
      ['Alignment score', 'Weighted match score and qualification tier'],
      ['Keyword coverage', 'Percentage of critical domain and tooling terms represented'],
      ['Skill differential', 'Side-by-side verified overlaps vs. unaddressed requirements'],
      ['Tailoring actions', 'Specific adjustments to position your experience for this posting'],
    ],
  },
  'db-match': {
    label: 'Catalog match',
    cta: 'Rank matching roles',
    runningText: 'Scanning live job catalog...',
    idleTitle: 'Live Catalog Ranking',
    idleSummary:
      'Extracts your candidate profile and ranks the strongest matching openings currently active in the GoAxonAI job database.',
    metrics: [
      ['Profile extraction', 'Infers primary technical stack and seniority band from your resume'],
      ['Top 5 ranking', 'Selects highest-fit active openings with transparent match percentages'],
      ['Fit rationale', 'Explains specific experience overlaps for each ranked opening'],
      ['Skill delta', 'Highlights any secondary requirements to review before applying'],
    ],
  },
};

function AIJobMatch() {
  const [activeTab, setActiveTab] = useState('resume-analysis');

  const [uploadMethod, setUploadMethod] = useState('text'); // 'text' | 'pdf'
  const [resumeText, setResumeText] = useState('');
  const [pdfFile, setPdfFile] = useState(null);

  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [errorBanner, setErrorBanner] = useState(null);

  const [resumeAnalysisResult, setResumeAnalysisResult] = useState(null);
  const [jdMatchResult, setJdMatchResult] = useState(null);
  const [dbMatches, setDbMatches] = useState(null);
  const [dbResumeProfile, setDbResumeProfile] = useState(null);
  const [dbInfoMessage, setDbInfoMessage] = useState('');

  const clearError = () => setErrorBanner(null);

  const surfaceError = (error, defaultTitle = 'Diagnostic request failed') => {
    console.error('[AxonMatch Error]:', error);
    const errData = error?.response?.data;
    const status = error?.response?.status;
    const title = errData?.error || defaultTitle;
    const message =
      errData?.message ||
      error?.message ||
      'An unexpected error occurred while communicating with the AI service.';
    const code = errData?.code || (status ? `HTTP_${status}` : 'AI_ERROR');
    const details = errData?.details || null;

    setErrorBanner({
      title,
      message,
      code,
      status,
      details: typeof details === 'string' ? details : details ? JSON.stringify(details) : null,
    });

    toast.error(`${title}: ${message}`, { duration: 5000 });
  };

  const handleTextFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'text/plain' && !file.name.endsWith('.txt')) {
      toast.error('Please upload a .txt file');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setResumeText(event.target?.result || '');
      clearError();
      toast.success('Resume text imported');
    };
    reader.readAsText(file);
  };

  const handlePdfFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('PDF size must be under 2MB');
      return;
    }

    setPdfFile(file);
    clearError();
    toast.success(`Attached ${file.name}`);
  };

  const handleRunResumeAnalysis = async () => {
    clearError();

    if (uploadMethod === 'text') {
      if (!resumeText.trim() || resumeText.trim().length < 50) {
        setErrorBanner({
          title: 'Invalid Resume Input',
          message: 'Enter or import at least 50 characters of resume text before running the audit.',
          code: 'VALIDATION_ERROR',
        });
        toast.error('Resume text must be at least 50 characters.');
        return;
      }
    } else if (!pdfFile) {
      setErrorBanner({
        title: 'Missing PDF File',
        message: 'Select a PDF resume file to analyze.',
        code: 'VALIDATION_ERROR',
      });
      toast.error('Please select a PDF file.');
      return;
    }

    setAnalyzing(true);
    setResumeAnalysisResult(null);

    try {
      let response;
      if (uploadMethod === 'text') {
        response = await api.post('/ai/analyze-resume', { resumeText });
      } else {
        const formData = new FormData();
        formData.append('resume', pdfFile);
        response = await api.post('/ai/analyze-resume-pdf', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (response.data?.extractedText && !resumeText) {
          setResumeText(response.data.extractedText);
        }
      }

      if (response.data?.success && response.data?.analysis) {
        setResumeAnalysisResult(response.data.analysis);
        incrementUsageMetric('aiMatches');
        toast.success('Resume audit complete');
      } else {
        throw new Error(response.data?.message || 'Invalid response from resume analyzer');
      }
    } catch (error) {
      surfaceError(error, 'Resume Audit Failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRunJdMatch = async () => {
    clearError();

    if (uploadMethod === 'text' && (!resumeText.trim() || resumeText.trim().length < 50)) {
      setErrorBanner({
        title: 'Invalid Resume Input',
        message: 'Enter at least 50 characters of resume text.',
        code: 'VALIDATION_ERROR',
      });
      toast.error('Resume text must be at least 50 characters.');
      return;
    }

    if (uploadMethod === 'pdf' && !pdfFile) {
      setErrorBanner({
        title: 'Missing PDF File',
        message: 'Select a PDF resume file.',
        code: 'VALIDATION_ERROR',
      });
      toast.error('Please select a PDF resume.');
      return;
    }

    if (!jobDescription.trim() || jobDescription.trim().length < 30) {
      setErrorBanner({
        title: 'Invalid Job Description',
        message: 'Paste a target job description (minimum 30 characters).',
        code: 'VALIDATION_ERROR',
      });
      toast.error('Job description must be at least 30 characters.');
      return;
    }

    setAnalyzing(true);
    setJdMatchResult(null);

    try {
      let response;
      if (uploadMethod === 'text') {
        response = await api.post('/ai/match-jd', {
          resumeText,
          jobDescription,
          jobTitle: jobTitle.trim() || undefined,
          company: company.trim() || undefined,
        });
      } else {
        const formData = new FormData();
        formData.append('resume', pdfFile);
        formData.append('jobDescription', jobDescription);
        if (jobTitle.trim()) formData.append('jobTitle', jobTitle.trim());
        if (company.trim()) formData.append('company', company.trim());

        response = await api.post('/ai/match-jd-pdf', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (response.data?.extractedText && !resumeText) {
          setResumeText(response.data.extractedText);
        }
      }

      if (response.data?.success && response.data?.match) {
        setJdMatchResult(response.data.match);
        incrementUsageMetric('aiMatches');
        toast.success(`Role alignment: ${response.data.match.matchScore}%`);
      } else {
        throw new Error(response.data?.message || 'Invalid response from role matcher');
      }
    } catch (error) {
      surfaceError(error, 'Role Comparison Failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRunDbMatch = async () => {
    clearError();
    setDbInfoMessage('');

    if (uploadMethod === 'text' && (!resumeText.trim() || resumeText.trim().length < 50)) {
      setErrorBanner({
        title: 'Invalid Resume Input',
        message: 'Enter at least 50 characters of resume text.',
        code: 'VALIDATION_ERROR',
      });
      toast.error('Resume text must be at least 50 characters.');
      return;
    }

    if (uploadMethod === 'pdf' && !pdfFile) {
      setErrorBanner({
        title: 'Missing PDF File',
        message: 'Select a PDF resume file.',
        code: 'VALIDATION_ERROR',
      });
      toast.error('Please select a PDF file.');
      return;
    }

    setAnalyzing(true);
    setDbMatches(null);

    try {
      let response;
      if (uploadMethod === 'text') {
        response = await api.post('/ai-match/analyze', { resumeText });
      } else {
        const formData = new FormData();
        formData.append('resume', pdfFile);
        response = await api.post('/ai-match/upload-pdf', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      if (response.data?.success) {
        setDbMatches(response.data.matches || []);
        setDbResumeProfile(response.data.resumeProfile || null);
        if (response.data.message) setDbInfoMessage(response.data.message);
        incrementUsageMetric('aiMatches');
        toast.success(`Ranked ${(response.data.matches || []).length} matching roles`);
      } else {
        throw new Error(response.data?.message || 'Catalog matching failed');
      }
    } catch (error) {
      surfaceError(error, 'Catalog Matching Failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const getScoreTone = (score) => {
    if (score >= 80) return { text: 'text-emerald-400', bar: 'bg-emerald-400' };
    if (score >= 60) return { text: 'text-[#868DFF]', bar: 'bg-[#6870FF]' };
    return { text: 'text-amber-400', bar: 'bg-amber-400' };
  };

  const triggerActiveAction = () => {
    if (activeTab === 'resume-analysis') return handleRunResumeAnalysis();
    if (activeTab === 'jd-match') return handleRunJdMatch();
    return handleRunDbMatch();
  };

  const currentSpec = MODE_SPEC[activeTab];
  const hasActiveResult =
    (activeTab === 'resume-analysis' && Boolean(resumeAnalysisResult)) ||
    (activeTab === 'jd-match' && Boolean(jdMatchResult)) ||
    (activeTab === 'db-match' && Boolean(dbMatches));

  return (
    <div className="space-y-5 pb-10">
      <SEO
        title="AxonMatch™ — Resume Audit & Role Alignment | GoAxonAI"
        description="Audit your resume for ATS readiness, compare directly against any job description, or rank top matching roles from our live job catalog."
        keywords="AI resume analyzer, ATS score checker, JD resume matcher, AI job matching, GoAxonAI AxonMatch"
        url="https://www.goaxonai.in/ai-match"
      />

      {/* Page Header & Unnumbered Mode Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-3 border-b border-white/[0.07]">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F6FF]">
            AxonMatch Diagnostics
          </h1>
          <p className="text-xs sm:text-sm text-[#8A8F98] mt-0.5">
            Audit resume parseability, benchmark against a specific role specification, or rank live openings.
          </p>
        </div>

        {/* Clean Segmented Tool Switcher */}
        <div className="inline-flex items-center bg-[#101218] p-0.5 rounded-lg border border-white/[0.08] self-start md:self-auto">
          {Object.entries(MODE_SPEC).map(([id, spec]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                clearError();
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                activeTab === id
                  ? 'bg-white/[0.09] text-[#F4F6FF]'
                  : 'text-[#8A8F98] hover:text-[#E6E8F0]'
              }`}
            >
              {spec.label}
            </button>
          ))}
        </div>
      </div>

      {/* Explicit Error Alert */}
      {errorBanner && (
        <div
          role="alert"
          data-testid="ai-error-banner"
          className="p-4 rounded-xl border border-red-500/35 bg-red-950/30 text-red-100 flex items-start justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-xs sm:text-sm text-red-200">{errorBanner.title}</h3>
                {errorBanner.code && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-red-500/15 border border-red-500/25 text-red-300">
                    {errorBanner.code}
                  </span>
                )}
                {errorBanner.status && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-red-500/15 text-red-300">
                    HTTP {errorBanner.status}
                  </span>
                )}
              </div>
              <p className="text-xs text-red-200/90 leading-relaxed">{errorBanner.message}</p>
              {errorBanner.details && (
                <pre className="mt-2 p-2.5 rounded-lg bg-black/40 border border-red-500/20 text-[11px] text-red-300 font-mono overflow-x-auto">
                  {errorBanner.details}
                </pre>
              )}
            </div>
          </div>
          <button
            onClick={clearError}
            className="text-xs font-medium px-2.5 py-1 rounded-md bg-red-500/15 hover:bg-red-500/25 text-red-200 transition-colors flex-shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Asymmetric 5:7 Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 5 Cols: Input Dossier */}
        <div className="lg:col-span-5 ws-panel overflow-hidden divide-y divide-white/[0.07]">
          {/* Candidate Resume Section */}
          <div className="p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-semibold text-[#F4F6FF]">Candidate resume</h2>
                <button
                  type="button"
                  onClick={() => {
                    setUploadMethod('text');
                    setResumeText(SAMPLE_RESUME);
                    clearError();
                    toast.success('Sample resume loaded');
                  }}
                  className="text-[11px] text-[#868DFF] hover:underline"
                >
                  Load sample
                </button>
              </div>

              {/* Compact Text / PDF Switcher */}
              <div className="inline-flex items-center bg-[#0C0E13] p-0.5 rounded-md border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setUploadMethod('text')}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                    uploadMethod === 'text'
                      ? 'bg-white/[0.09] text-[#F4F6FF]'
                      : 'text-[#8A8F98] hover:text-[#E6E8F0]'
                  }`}
                >
                  Text
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMethod('pdf')}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                    uploadMethod === 'pdf'
                      ? 'bg-white/[0.09] text-[#F4F6FF]'
                      : 'text-[#8A8F98] hover:text-[#E6E8F0]'
                  }`}
                >
                  PDF
                </button>
              </div>
            </div>

            {uploadMethod === 'text' ? (
              <div className="space-y-2">
                <textarea
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Paste full resume text (summary, technical skills, work history, education)..."
                  className={`ws-input font-mono text-xs leading-relaxed resize-none ${
                    activeTab === 'jd-match' ? 'h-48' : 'h-64'
                  }`}
                />
                <div className="flex items-center justify-between text-[11px] text-[#686D77]">
                  <span className="font-mono tabular-nums">{resumeText.length} chars (50 min)</span>
                  <div className="flex items-center gap-3">
                    <label className="text-[#AEB4C2] hover:text-white cursor-pointer inline-flex items-center gap-1">
                      <Upload className="w-3 h-3" />
                      <span>Import .txt</span>
                      <input
                        type="file"
                        accept=".txt,text/plain"
                        onChange={handleTextFileUpload}
                        className="hidden"
                      />
                    </label>
                    {resumeText.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setResumeText('')}
                        className="text-[#686D77] hover:text-red-400"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <label className="block w-full p-6 border border-dashed border-white/[0.14] rounded-lg hover:border-[#6870FF]/60 bg-[#0C0E13] transition-colors cursor-pointer text-center">
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handlePdfFileSelect}
                    className="hidden"
                  />
                  <File className="w-6 h-6 text-[#AEB4C2] mx-auto mb-2" />
                  <p className="text-xs font-medium text-[#F4F6FF]">
                    {pdfFile ? pdfFile.name : 'Select PDF resume'}
                  </p>
                  <p className="text-[11px] text-[#686D77] mt-0.5">
                    Text-based PDF · Max 2 MB
                  </p>
                </label>

                {pdfFile && (
                  <div className="bg-[#0C0E13] border border-white/[0.08] rounded-lg px-3 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-[#6870FF] flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs text-[#F4F6FF] font-medium truncate">{pdfFile.name}</p>
                        <p className="text-[10px] font-mono text-[#686D77]">
                          {(pdfFile.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPdfFile(null)}
                      className="p-1 text-[#686D77] hover:text-red-400"
                      aria-label="Remove PDF"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Target Job Specification (Active on Role Comparison tab) */}
          {activeTab === 'jd-match' && (
            <div className="p-4 sm:p-5 space-y-3 bg-[#0E1016]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[#F4F6FF]">Target role specification</h2>
                <button
                  type="button"
                  onClick={() => {
                    setJobTitle('Senior Full-Stack AI Engineer');
                    setCompany('GoAxonAI');
                    setJobDescription(SAMPLE_JD);
                    clearError();
                    toast.success('Sample role loaded');
                  }}
                  className="text-[11px] text-[#868DFF] hover:underline"
                >
                  Load sample JD
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Role title (optional)"
                  className="ws-input py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Company (optional)"
                  className="ws-input py-1.5 text-xs"
                />
              </div>

              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste job description, responsibilities, and required qualifications..."
                className="ws-input h-44 text-xs font-mono leading-relaxed resize-none"
              />

              <div className="flex items-center justify-between text-[11px] text-[#686D77]">
                <span className="font-mono tabular-nums">{jobDescription.length} chars (30 min)</span>
                {jobDescription.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setJobDescription('')}
                    className="text-[#686D77] hover:text-red-400"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="p-4 bg-[#0C0E13]">
            <button
              type="button"
              onClick={triggerActiveAction}
              disabled={analyzing}
              className="ws-btn-contrast w-full py-2.5 text-xs"
            >
              {analyzing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{analyzing ? currentSpec.runningText : currentSpec.cta}</span>
            </button>
          </div>
        </div>

        {/* Right 7 Cols: Diagnostic Report Sheet */}
        <div className="lg:col-span-7 ws-panel overflow-hidden min-h-[460px]">
          {analyzing ? (
            <div className="py-28 px-8 text-center space-y-3">
              <Loader2 className="w-6 h-6 text-[#6870FF] animate-spin mx-auto" />
              <h3 className="text-sm font-semibold text-[#F4F6FF]">{currentSpec.runningText}</h3>
              <p className="text-xs text-[#8A8F98] max-w-sm mx-auto">
                Extracting structured attributes and computing alignment scores.
              </p>
            </div>
          ) : !hasActiveResult ? (
            /* Structured Diagnostic Preview when Idle */
            <div className="p-6 sm:p-8 space-y-6">
              <div className="space-y-1.5">
                <p className="text-xs font-mono text-[#686D77]">Diagnostic specification</p>
                <h2 className="text-lg font-semibold text-[#F4F6FF] tracking-tight">
                  {currentSpec.idleTitle}
                </h2>
                <p className="text-xs sm:text-sm text-[#8A8F98] leading-relaxed max-w-xl">
                  {currentSpec.idleSummary}
                </p>
              </div>

              <div className="border-t border-white/[0.07] divide-y divide-white/[0.06]">
                {currentSpec.metrics.map(([name, desc]) => (
                  <div key={name} className="py-3.5 grid sm:grid-cols-12 gap-1 sm:gap-4">
                    <span className="sm:col-span-4 text-xs font-medium text-[#E6E8F0]">
                      {name}
                    </span>
                    <span className="sm:col-span-8 text-xs text-[#8A8F98] leading-relaxed">
                      {desc}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* ─── TAB 1 REPORT: RESUME AUDIT ─── */}
          {!analyzing && activeTab === 'resume-analysis' && resumeAnalysisResult && (
            <div className="divide-y divide-white/[0.07] animate-fade-in">
              {/* Top Score & Executive Summary */}
              <div className="p-6 space-y-4 bg-[#0D0F14]">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono text-[#8A8F98]">Evaluation report</p>
                    <h2 className="text-lg font-semibold text-[#F4F6FF] mt-0.5">
                      {resumeAnalysisResult.profile?.name &&
                      resumeAnalysisResult.profile.name !== 'Not specified'
                        ? resumeAnalysisResult.profile.name
                        : 'Candidate Dossier'}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-[#8A8F98]">
                      <span className="capitalize text-[#CBD0DC]">
                        {resumeAnalysisResult.profile?.experienceLevel || 'Candidate'} band
                      </span>
                      {resumeAnalysisResult.profile?.yearsOfExperience > 0 && (
                        <>
                          <span>·</span>
                          <span className="tabular-nums">
                            {resumeAnalysisResult.profile.yearsOfExperience}+ yrs experience
                          </span>
                        </>
                      )}
                      {resumeAnalysisResult.profile?.education &&
                        resumeAnalysisResult.profile.education !== 'Not specified' && (
                          <>
                            <span>·</span>
                            <span className="truncate max-w-xs">
                              {resumeAnalysisResult.profile.education}
                            </span>
                          </>
                        )}
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <div className="flex items-baseline sm:justify-end gap-1.5">
                      <span
                        className={`text-3xl font-semibold tracking-tight tabular-nums ${
                          getScoreTone(resumeAnalysisResult.atsScore).text
                        }`}
                      >
                        {resumeAnalysisResult.atsScore}
                      </span>
                      <span className="text-xs font-mono text-[#686D77]">/ 100 ATS</span>
                    </div>
                    <div className="w-36 h-1.5 rounded-full bg-white/[0.07] overflow-hidden mt-1.5 sm:ml-auto">
                      <div
                        className={`h-full rounded-full ${
                          getScoreTone(resumeAnalysisResult.atsScore).bar
                        }`}
                        style={{ width: `${resumeAnalysisResult.atsScore}%` }}
                      />
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#CBD0DC] leading-relaxed">
                  {resumeAnalysisResult.summary}
                </p>
              </div>

              {/* Section Readiness Table */}
              {resumeAnalysisResult.sectionScores && (
                <div className="p-6 space-y-3">
                  <h3 className="text-xs font-semibold text-[#F4F6FF]">Section readiness</h3>
                  <div className="grid sm:grid-cols-2 gap-x-8 gap-y-3">
                    {Object.entries(resumeAnalysisResult.sectionScores).map(([key, score]) => {
                      const labels = {
                        contactInfo: 'Contact & links',
                        summary: 'Executive summary',
                        skills: 'Technical taxonomy',
                        experience: 'Work experience',
                        education: 'Education',
                        formatting: 'ATS formatting',
                      };
                      const tone = getScoreTone(score);
                      return (
                        <div key={key} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#AEB4C2]">{labels[key] || key}</span>
                            <span className={`font-mono font-medium tabular-nums ${tone.text}`}>
                              {score}%
                            </span>
                          </div>
                          <div className="h-1 w-full bg-white/[0.06] rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${tone.bar}`}
                              style={{ width: `${score}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Extracted Taxonomy */}
              <div className="p-6 grid md:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#F4F6FF]">Technical skills</span>
                    <span className="font-mono text-[#686D77]">
                      {resumeAnalysisResult.profile?.technicalSkills?.length || 0}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {resumeAnalysisResult.profile?.technicalSkills?.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded text-[11px] bg-white/[0.04] border border-white/[0.07] text-[#E6E8F0]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <span className="text-xs font-semibold text-[#F4F6FF] block">
                    Domains & attributes
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {resumeAnalysisResult.profile?.domains?.map((dom, idx) => (
                      <span
                        key={`dom-${idx}`}
                        className="px-2 py-0.5 rounded text-[11px] bg-[#6870FF]/10 border border-[#6870FF]/30 text-[#C9CEFF]"
                      >
                        {dom}
                      </span>
                    ))}
                    {resumeAnalysisResult.profile?.softSkills?.map((sk, idx) => (
                      <span
                        key={`soft-${idx}`}
                        className="px-2 py-0.5 rounded text-[11px] bg-white/[0.03] border border-white/[0.06] text-[#AEB4C2]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Findings Matrix (Hairline Separated — Zero Rainbow Card Borders) */}
              <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.07]">
                <div className="p-5 space-y-2.5">
                  <h4 className="text-xs font-semibold text-[#F4F6FF] flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Strengths
                  </h4>
                  <ul className="space-y-2 text-xs text-[#AEB4C2] leading-relaxed">
                    {resumeAnalysisResult.strengths?.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 space-y-2.5">
                  <h4 className="text-xs font-semibold text-[#F4F6FF] flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    Identified gaps
                  </h4>
                  <ul className="space-y-2 text-xs text-[#AEB4C2] leading-relaxed">
                    {resumeAnalysisResult.weaknesses?.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-amber-400 font-mono">–</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 space-y-2.5">
                  <h4 className="text-xs font-semibold text-[#F4F6FF] flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#6870FF]" />
                    Revision plan
                  </h4>
                  <ul className="space-y-2 text-xs text-[#AEB4C2] leading-relaxed">
                    {resumeAnalysisResult.recommendations?.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[#868DFF] font-mono text-[11px]">{i + 1}.</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 2 REPORT: ROLE COMPARISON ─── */}
          {!analyzing && activeTab === 'jd-match' && jdMatchResult && (
            <div className="divide-y divide-white/[0.07] animate-fade-in">
              <div className="p-6 space-y-4 bg-[#0D0F14]">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono text-[#8A8F98]">Role comparison report</p>
                    <h2 className="text-lg font-semibold text-[#F4F6FF] mt-0.5">
                      {jdMatchResult.jdAnalysis?.roleTitle || jobTitle || 'Target Role Benchmark'}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-[#8A8F98]">
                      <span className="text-[#CBD0DC] font-medium">
                        {jdMatchResult.matchLevel?.replace('_', ' ')}
                      </span>
                      <span>·</span>
                      <span>Experience: {jdMatchResult.experienceAlignment}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">
                        Keyword coverage: {jdMatchResult.keywordCoverage}%
                      </span>
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <div className="flex items-baseline sm:justify-end gap-1">
                      <span
                        className={`text-3xl font-semibold tracking-tight tabular-nums ${
                          getScoreTone(jdMatchResult.matchScore).text
                        }`}
                      >
                        {jdMatchResult.matchScore}%
                      </span>
                      <span className="text-xs font-mono text-[#686D77]">fit</span>
                    </div>
                    <div className="w-36 h-1.5 rounded-full bg-white/[0.07] overflow-hidden mt-1.5 sm:ml-auto">
                      <div
                        className={`h-full rounded-full ${
                          getScoreTone(jdMatchResult.matchScore).bar
                        }`}
                        style={{ width: `${jdMatchResult.matchScore}%` }}
                      />
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#CBD0DC] leading-relaxed">
                  {jdMatchResult.summary}
                </p>
              </div>

              {/* Skill Differential */}
              <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.07]">
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#F4F6FF]">Verified overlaps</span>
                    <span className="font-mono text-[#686D77]">
                      {jdMatchResult.matchedSkills?.length || 0}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {jdMatchResult.matchedSkills?.length > 0 ? (
                      jdMatchResult.matchedSkills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] bg-white/[0.04] border border-white/[0.07] text-[#E6E8F0]"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          {skill}
                        </span>
                      ))
                    ) : (
                      <p className="text-xs text-[#8A8F98]">No direct skill overlaps detected.</p>
                    )}
                  </div>
                </div>

                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#F4F6FF]">Unaddressed requirements</span>
                    <span className="font-mono text-[#686D77]">
                      {jdMatchResult.missingSkills?.length || 0}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {jdMatchResult.missingSkills?.length > 0 ? (
                      jdMatchResult.missingSkills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] bg-white/[0.03] border border-white/[0.07] text-[#AEB4C2]"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                          {skill}
                        </span>
                      ))
                    ) : (
                      <p className="text-xs text-emerald-400">All core requirements represented.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Alignment Evidence & Tailoring */}
              <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.07]">
                <div className="p-5 space-y-2.5">
                  <h4 className="text-xs font-semibold text-[#F4F6FF]">Alignment evidence</h4>
                  <ul className="space-y-2 text-xs text-[#AEB4C2] leading-relaxed">
                    {jdMatchResult.strengthsForRole?.map((reason, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 space-y-2.5">
                  <h4 className="text-xs font-semibold text-[#F4F6FF]">Tailoring actions</h4>
                  <ul className="space-y-2 text-xs text-[#AEB4C2] leading-relaxed">
                    {jdMatchResult.recommendations?.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-[#868DFF] font-mono text-[11px]">{idx + 1}.</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 3 REPORT: CATALOG MATCH ─── */}
          {!analyzing && activeTab === 'db-match' && dbMatches && (
            <div className="divide-y divide-white/[0.07] animate-fade-in">
              {/* Extracted Profile Strip */}
              <div className="p-5 bg-[#0D0F14] flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-sm font-semibold text-[#F4F6FF]">
                      Top {dbMatches.length} catalog matches
                    </h2>
                    {dbResumeProfile?.experienceLevel && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.05] text-[#CBD0DC] capitalize">
                        {dbResumeProfile.experienceLevel}
                      </span>
                    )}
                  </div>
                  {dbResumeProfile?.technicalSkills?.length > 0 && (
                    <p className="text-xs text-[#8A8F98] truncate max-w-xl">
                      Indexed stack: {dbResumeProfile.technicalSkills.slice(0, 8).join(', ')}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDbMatches(null);
                    setDbResumeProfile(null);
                  }}
                  className="ws-btn-ghost text-xs"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              {dbMatches.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <p className="text-sm font-medium text-[#E6E8F0]">No matching catalog openings</p>
                  <p className="text-xs text-[#8A8F98] max-w-md mx-auto leading-relaxed">
                    {dbInfoMessage ||
                      'No active database roles matched above threshold. Use Role Comparison to benchmark directly against any external job posting.'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {dbMatches.map((match, rankIdx) => {
                    const tone = getScoreTone(match.matchScore);
                    return (
                      <div key={match.job.id} className="p-5 space-y-3 hover:bg-white/[0.015]">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3.5 min-w-0">
                            <div className="w-12 pt-0.5 flex-shrink-0">
                              <span
                                className={`text-lg font-semibold font-mono tabular-nums ${tone.text}`}
                              >
                                {match.matchScore}%
                              </span>
                              <span className="block text-[10px] font-mono text-[#686D77]">
                                #{rankIdx + 1}
                              </span>
                            </div>

                            <div className="min-w-0">
                              <h3 className="text-sm sm:text-base font-semibold text-[#F4F6FF] leading-snug">
                                {match.job.title}
                              </h3>
                              <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-[#8A8F98]">
                                <span className="text-[#CBD0DC] font-medium">{match.job.company}</span>
                                <span>·</span>
                                <span>{match.job.location}</span>
                                {match.job.isRemote && (
                                  <span className="inline-flex items-center gap-1 text-[#868DFF]">
                                    <Globe className="w-3 h-3" /> Remote
                                  </span>
                                )}
                                {match.job.isIndiaEligible && (
                                  <span className="inline-flex items-center gap-1 text-[#AEB4C2]">
                                    <MapPin className="w-3 h-3" /> India
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <a
                            href={safeUrl(match.job.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ws-btn-secondary py-1.5 px-3 text-xs flex-shrink-0"
                          >
                            <span>Apply</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>

                        {match.reasons?.length > 0 && (
                          <ul className="pl-16 space-y-1 text-xs text-[#AEB4C2]">
                            {match.reasons.map((reason, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                                <span>{reason}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {match.missingSkills?.length > 0 && (
                          <div className="pl-16 flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-[11px] text-[#686D77] mr-1">Gaps:</span>
                            {match.missingSkills.map((skill, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 bg-white/[0.03] border border-white/[0.07] text-[#AEB4C2] rounded text-[11px]"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AIJobMatch;
