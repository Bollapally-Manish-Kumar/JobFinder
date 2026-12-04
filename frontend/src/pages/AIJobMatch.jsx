import { safeUrl } from '../utils/safeUrl.js';
import { useState } from 'react';
import {
  Sparkles, Upload, FileText, Target, TrendingUp,
  CheckCircle, XCircle, AlertCircle, ExternalLink,
  Loader2, RefreshCw, File, Globe, MapPin, Brain,
  Award, Layers, Zap, Briefcase, Check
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

function AIJobMatch() {
  // Active prototype tab: 'resume-analysis' | 'jd-match' | 'db-match'
  const [activeTab, setActiveTab] = useState('resume-analysis');

  // Shared resume input state
  const [uploadMethod, setUploadMethod] = useState('text'); // 'text' | 'pdf'
  const [resumeText, setResumeText] = useState('');
  const [pdfFile, setPdfFile] = useState(null);

  // JD input state (for Tab 2: JD ↔ Resume Matcher)
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');

  // Loading & explicit on-screen error state (no silent fallbacks!)
  const [analyzing, setAnalyzing] = useState(false);
  const [errorBanner, setErrorBanner] = useState(null);

  // Results state per tab
  const [resumeAnalysisResult, setResumeAnalysisResult] = useState(null);
  const [jdMatchResult, setJdMatchResult] = useState(null);
  const [dbMatches, setDbMatches] = useState(null);
  const [dbResumeProfile, setDbResumeProfile] = useState(null);
  const [dbInfoMessage, setDbInfoMessage] = useState('');

  const clearError = () => setErrorBanner(null);

  const surfaceError = (error, defaultTitle = 'AI Request Failed') => {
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
      details: typeof details === 'string' ? details : details ? JSON.stringify(details) : null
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
      toast.success('Resume text loaded!');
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
    toast.success(`Selected PDF: ${file.name}`);
  };

  // ─── TAB 1: AI Resume Analysis Prototype ─────────────────────────────────
  const handleRunResumeAnalysis = async () => {
    clearError();

    if (uploadMethod === 'text') {
      if (!resumeText.trim() || resumeText.trim().length < 50) {
        setErrorBanner({
          title: 'Invalid Resume Input',
          message: 'Please enter or upload at least 50 characters of resume text before running analysis.',
          code: 'VALIDATION_ERROR'
        });
        toast.error('Resume text must be at least 50 characters.');
        return;
      }
    } else if (!pdfFile) {
      setErrorBanner({
        title: 'Missing PDF File',
        message: 'Please select a PDF resume file to analyze.',
        code: 'VALIDATION_ERROR'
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
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        if (response.data?.extractedText && !resumeText) {
          setResumeText(response.data.extractedText);
        }
      }

      if (response.data?.success && response.data?.analysis) {
        setResumeAnalysisResult(response.data.analysis);
        incrementUsageMetric('aiMatches');
        toast.success('AI Resume Analysis complete!');
      } else {
        throw new Error(response.data?.message || 'Invalid response from AI Resume Analyzer');
      }
    } catch (error) {
      surfaceError(error, 'AI Resume Analysis Failed');
    } finally {
      setAnalyzing(false);
    }
  };

  // ─── TAB 2: Direct JD ↔ Resume Matching Prototype ────────────────────────
  const handleRunJdMatch = async () => {
    clearError();

    if (uploadMethod === 'text' && (!resumeText.trim() || resumeText.trim().length < 50)) {
      setErrorBanner({
        title: 'Invalid Resume Input',
        message: 'Please enter at least 50 characters of resume text.',
        code: 'VALIDATION_ERROR'
      });
      toast.error('Resume text must be at least 50 characters.');
      return;
    }

    if (uploadMethod === 'pdf' && !pdfFile) {
      setErrorBanner({
        title: 'Missing PDF File',
        message: 'Please select a PDF resume file.',
        code: 'VALIDATION_ERROR'
      });
      toast.error('Please select a PDF resume.');
      return;
    }

    if (!jobDescription.trim() || jobDescription.trim().length < 30) {
      setErrorBanner({
        title: 'Invalid Job Description',
        message: 'Please paste a target Job Description (minimum 30 characters).',
        code: 'VALIDATION_ERROR'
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
          company: company.trim() || undefined
        });
      } else {
        const formData = new FormData();
        formData.append('resume', pdfFile);
        formData.append('jobDescription', jobDescription);
        if (jobTitle.trim()) formData.append('jobTitle', jobTitle.trim());
        if (company.trim()) formData.append('company', company.trim());

        response = await api.post('/ai/match-jd-pdf', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        if (response.data?.extractedText && !resumeText) {
          setResumeText(response.data.extractedText);
        }
      }

      if (response.data?.success && response.data?.match) {
        setJdMatchResult(response.data.match);
        incrementUsageMetric('aiMatches');
        toast.success(`JD Match Score: ${response.data.match.matchScore}%`);
      } else {
        throw new Error(response.data?.message || 'Invalid response from JD-Resume Matcher');
      }
    } catch (error) {
      surfaceError(error, 'JD-Resume Matching Failed');
    } finally {
      setAnalyzing(false);
    }
  };

  // ─── TAB 3: Database Job Matching ────────────────────────────────────────
  const handleRunDbMatch = async () => {
    clearError();
    setDbInfoMessage('');

    if (uploadMethod === 'text' && (!resumeText.trim() || resumeText.trim().length < 50)) {
      setErrorBanner({
        title: 'Invalid Resume Input',
        message: 'Please enter at least 50 characters of resume text.',
        code: 'VALIDATION_ERROR'
      });
      toast.error('Resume text must be at least 50 characters.');
      return;
    }

    if (uploadMethod === 'pdf' && !pdfFile) {
      setErrorBanner({
        title: 'Missing PDF File',
        message: 'Please select a PDF resume file.',
        code: 'VALIDATION_ERROR'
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
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      if (response.data?.success) {
        setDbMatches(response.data.matches || []);
        setDbResumeProfile(response.data.resumeProfile || null);
        if (response.data.message) setDbInfoMessage(response.data.message);
        incrementUsageMetric('aiMatches');
        toast.success(`Found ${(response.data.matches || []).length} matching jobs!`);
      } else {
        throw new Error(response.data?.message || 'Database job matching failed');
      }
    } catch (error) {
      surfaceError(error, 'Database Job Matching Failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-emerald-400';
    if (score >= 60) return 'text-[#868DFF]';
    return 'text-amber-400';
  };

  const getScoreBg = (score) => {
    if (score >= 80) return 'bg-emerald-500/15 border-emerald-500/50';
    if (score >= 60) return 'bg-primary-500/20 border-primary-500/50';
    return 'bg-amber-500/15 border-amber-500/50';
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-3 sm:py-5 md:py-8">
      <SEO
        title="AxonMatch™ AI Suite - Resume Analysis & JD Matching | GoAxonAI"
        description="Analyze your resume for ATS readiness, match directly against any Job Description, or discover top matching jobs in our database with Groq AI."
        keywords="AI resume analyzer, ATS score checker, JD resume matcher, AI job matching, GoAxonAI AxonMatch"
        url="https://www.goaxonai.in/ai-match"
      />

      {/* Header */}
      <div className="relative mb-6 rounded-3xl border border-dark-700/80 bg-gradient-to-b from-dark-800/90 to-dark-900/80 overflow-hidden p-5 sm:p-7 md:p-8 text-center">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-56 bg-primary-500/15 blur-3xl rounded-full pointer-events-none" />
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-500/15 border border-primary-500/30 text-primary-300 mb-3">
          <Sparkles className="w-4 h-4" />
          <span className="text-xs sm:text-sm font-medium">Groq AI Powered • Unlocked for All Users</span>
        </div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-[#F4F6FF] mb-2 tracking-tight relative">
          AxonMatch™ AI Intelligence Suite
        </h1>
        <p className="text-sm sm:text-base text-dark-400 relative max-w-2xl mx-auto">
          Evaluate ATS resume quality, benchmark your resume against any custom Job Description, or match with live database jobs.
        </p>

        {/* 3 Mode Switcher Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-6 max-w-3xl mx-auto bg-dark-900/80 p-1.5 rounded-2xl border border-dark-700/80">
          <button
            onClick={() => { setActiveTab('resume-analysis'); clearError(); }}
            className={`py-2.5 px-4 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all ${
              activeTab === 'resume-analysis'
                ? 'bg-gradient-to-r from-[#6870FF] to-[#5258E8] text-[#F4F6FF] shadow-lg shadow-primary-500/30'
                : 'text-dark-400 hover:text-[#F4F6FF] hover:bg-dark-800/70'
            }`}
          >
            <Brain className="w-4 h-4" />
            1. AI Resume Analyzer
          </button>
          <button
            onClick={() => { setActiveTab('jd-match'); clearError(); }}
            className={`py-2.5 px-4 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all ${
              activeTab === 'jd-match'
                ? 'bg-gradient-to-r from-[#6870FF] to-[#5258E8] text-[#F4F6FF] shadow-lg shadow-primary-500/30'
                : 'text-dark-400 hover:text-[#F4F6FF] hover:bg-dark-800/70'
            }`}
          >
            <Target className="w-4 h-4" />
            2. JD ↔ Resume Matcher
          </button>
          <button
            onClick={() => { setActiveTab('db-match'); clearError(); }}
            className={`py-2.5 px-4 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all ${
              activeTab === 'db-match'
                ? 'bg-gradient-to-r from-[#6870FF] to-[#5258E8] text-[#F4F6FF] shadow-lg shadow-primary-500/30'
                : 'text-dark-400 hover:text-[#F4F6FF] hover:bg-dark-800/70'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            3. Database Job Matcher
          </button>
        </div>
      </div>

      {/* Prominent On-Screen Error Banner (No Silent Fallback!) */}
      {errorBanner && (
        <div
          role="alert"
          data-testid="ai-error-banner"
          className="mb-6 p-5 rounded-2xl border-2 border-red-500/50 bg-red-950/40 text-red-100 shadow-xl shadow-red-950/30 animate-fade-in"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-red-500/20 border border-red-500/40 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-base text-red-200">{errorBanner.title}</h3>
                  {errorBanner.code && (
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-red-500/20 border border-red-500/30 text-red-300">
                      {errorBanner.code}
                    </span>
                  )}
                  {errorBanner.status && (
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-red-500/20 text-red-300">
                      HTTP {errorBanner.status}
                    </span>
                  )}
                </div>
                <p className="text-sm text-red-200/90 mt-1.5 leading-relaxed">{errorBanner.message}</p>
                {errorBanner.details && (
                  <pre className="mt-2 p-2.5 rounded-lg bg-black/40 border border-red-500/20 text-xs text-red-300 font-mono overflow-x-auto">
                    {errorBanner.details}
                  </pre>
                )}
              </div>
            </div>
            <button
              onClick={clearError}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Input Section */}
      <div className={`grid gap-6 mb-6 ${activeTab === 'jd-match' ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
        {/* Resume Card */}
        <div className="card p-5 md:p-6 border border-dark-700/80">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-lg font-bold text-[#F4F6FF] flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary-400" />
              Candidate Resume
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setUploadMethod('text');
                  setResumeText(SAMPLE_RESUME);
                  clearError();
                  toast.success('Sample resume loaded!');
                }}
                className="text-xs px-3 py-1.5 rounded-lg bg-primary-500/15 border border-primary-500/30 text-primary-300 hover:bg-primary-500/25 transition-colors"
              >
                Load Sample Resume
              </button>
            </div>
          </div>

          {/* Upload Method Toggle */}
          <div className="grid grid-cols-2 gap-2 mb-4 bg-dark-900/70 p-1 rounded-xl border border-dark-700/70">
            <button
              type="button"
              onClick={() => setUploadMethod('text')}
              className={`py-2 rounded-lg font-medium text-xs sm:text-sm flex items-center justify-center gap-2 transition-all ${
                uploadMethod === 'text'
                  ? 'bg-[#6870FF] text-[#F4F6FF] shadow-md shadow-primary-500/25'
                  : 'text-dark-400 hover:text-[#F4F6FF]'
              }`}
            >
              <FileText className="w-4 h-4" />
              Paste / Edit Text
            </button>
            <button
              type="button"
              onClick={() => setUploadMethod('pdf')}
              className={`py-2 rounded-lg font-medium text-xs sm:text-sm flex items-center justify-center gap-2 transition-all ${
                uploadMethod === 'pdf'
                  ? 'bg-[#6870FF] text-[#F4F6FF] shadow-md shadow-primary-500/25'
                  : 'text-dark-400 hover:text-[#F4F6FF]'
              }`}
            >
              <File className="w-4 h-4" />
              Upload PDF
            </button>
          </div>

          {uploadMethod === 'text' ? (
            <>
              <div className="flex justify-end mb-2">
                <label className="text-xs text-primary-300 hover:text-primary-200 cursor-pointer flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  Import .txt file
                  <input
                    type="file"
                    accept=".txt,text/plain"
                    onChange={handleTextFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <textarea
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your full resume text here (skills, work experience, projects, education)..."
                className="input w-full h-56 text-sm resize-none font-mono"
              />
              <div className="flex items-center justify-between mt-2 text-xs text-dark-400">
                <span>{resumeText.length} characters (min 50)</span>
                {resumeText.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setResumeText('')}
                    className="text-dark-400 hover:text-red-400"
                  >
                    Clear
                  </button>
                )}
              </div>
            </>
          ) : (
            <div>
              <label className="block w-full p-8 border-2 border-dashed border-dark-600 rounded-2xl hover:border-primary-500/70 bg-dark-900/40 transition-colors cursor-pointer text-center mb-4">
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handlePdfFileSelect}
                  className="hidden"
                />
                <File className="w-11 h-11 text-primary-400 mx-auto mb-3" />
                <p className="text-[#F4F6FF] font-medium mb-1">
                  {pdfFile ? pdfFile.name : 'Click to select a PDF resume'}
                </p>
                <p className="text-xs text-dark-400">Max size: 2MB • Text-based PDF</p>
              </label>

              {pdfFile && (
                <div className="bg-dark-900/80 border border-dark-700 rounded-xl p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <File className="w-6 h-6 text-primary-400" />
                    <div>
                      <p className="text-sm text-[#F4F6FF] font-medium">{pdfFile.name}</p>
                      <p className="text-xs text-dark-400">{(pdfFile.size / 1024).toFixed(1)} KB</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPdfFile(null)}
                    className="text-dark-400 hover:text-red-400"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Target Job Description Card (Only shown on Tab 2: JD ↔ Resume Matcher) */}
        {activeTab === 'jd-match' && (
          <div className="card p-5 md:p-6 border border-dark-700/80">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="text-lg font-bold text-[#F4F6FF] flex items-center gap-2">
                <Target className="w-5 h-5 text-primary-400" />
                Target Job Description
              </h2>
              <button
                type="button"
                onClick={() => {
                  setJobTitle('Senior Full-Stack AI Engineer');
                  setCompany('GoAxonAI');
                  setJobDescription(SAMPLE_JD);
                  clearError();
                  toast.success('Sample Job Description loaded!');
                }}
                className="text-xs px-3 py-1.5 rounded-lg bg-primary-500/15 border border-primary-500/30 text-primary-300 hover:bg-primary-500/25 transition-colors"
              >
                Load Sample JD
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 mb-3">
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Role Title (e.g. Full-Stack Engineer)"
                className="input py-2.5 text-sm"
              />
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company Name (optional)"
                className="input py-2.5 text-sm"
              />
            </div>

            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the target Job Description here (responsibilities, required skills, qualifications)..."
              className="input w-full h-56 text-sm resize-none font-mono"
            />
            <div className="flex items-center justify-between mt-2 text-xs text-dark-400">
              <span>{jobDescription.length} characters (min 30)</span>
              {jobDescription.length > 0 && (
                <button
                  type="button"
                  onClick={() => setJobDescription('')}
                  className="text-dark-400 hover:text-red-400"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Primary Action Button */}
      <div className="flex justify-center mb-8">
        {activeTab === 'resume-analysis' && (
          <button
            type="button"
            onClick={handleRunResumeAnalysis}
            disabled={analyzing}
            className="btn-primary px-8 py-3.5 text-base flex items-center gap-2.5 disabled:opacity-50"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Running Groq AI Resume Analysis...
              </>
            ) : (
              <>
                <Brain className="w-5 h-5" />
                Analyze Resume & Compute ATS Score
              </>
            )}
          </button>
        )}

        {activeTab === 'jd-match' && (
          <button
            type="button"
            onClick={handleRunJdMatch}
            disabled={analyzing}
            className="btn-primary px-8 py-3.5 text-base flex items-center gap-2.5 disabled:opacity-50"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Matching Resume with Job Description...
              </>
            ) : (
              <>
                <Target className="w-5 h-5" />
                Run JD ↔ Resume Match Analysis
              </>
            )}
          </button>
        )}

        {activeTab === 'db-match' && (
          <button
            type="button"
            onClick={handleRunDbMatch}
            disabled={analyzing}
            className="btn-primary px-8 py-3.5 text-base flex items-center gap-2.5 disabled:opacity-50"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Scanning Database Jobs with Groq AI...
              </>
            ) : (
              <>
                <Briefcase className="w-5 h-5" />
                Find Top 5 Matching Database Jobs
              </>
            )}
          </button>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 1 OUTPUT: AI RESUME ANALYSIS PROTOTYPE
         ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'resume-analysis' && resumeAnalysisResult && (
        <div className="space-y-6 animate-fade-in">
          {/* Top Overview Card: ATS Score + Executive Summary */}
          <div className="card p-6 border border-primary-500/30">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className={`w-28 h-28 rounded-3xl border-2 flex flex-col items-center justify-center flex-shrink-0 ${getScoreBg(resumeAnalysisResult.atsScore)}`}>
                <span className={`text-3xl font-black ${getScoreColor(resumeAnalysisResult.atsScore)}`}>
                  {resumeAnalysisResult.atsScore}
                </span>
                <span className="text-xs text-dark-300 font-semibold uppercase tracking-wider mt-0.5">
                  ATS Score
                </span>
              </div>

              <div className="flex-1 text-center md:text-left">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-2">
                  <h3 className="text-xl font-bold text-[#F4F6FF]">
                    {resumeAnalysisResult.profile?.name && resumeAnalysisResult.profile.name !== 'Not specified'
                      ? resumeAnalysisResult.profile.name
                      : 'AI Resume Evaluation Report'}
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-500/20 border border-primary-500/40 text-primary-300 capitalize">
                    {resumeAnalysisResult.profile?.experienceLevel || 'Candidate'} Level
                  </span>
                  {resumeAnalysisResult.profile?.yearsOfExperience > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs bg-dark-700 text-dark-200">
                      {resumeAnalysisResult.profile.yearsOfExperience}+ yrs exp
                    </span>
                  )}
                </div>
                <p className="text-dark-200 text-sm leading-relaxed">
                  {resumeAnalysisResult.summary}
                </p>
                {resumeAnalysisResult.profile?.education && resumeAnalysisResult.profile.education !== 'Not specified' && (
                  <p className="text-xs text-dark-400 mt-2">
                    Education: <span className="text-[#F4F6FF]">{resumeAnalysisResult.profile.education}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Section Scores Breakdown */}
          {resumeAnalysisResult.sectionScores && (
            <div className="card p-6 border border-dark-700/80">
              <h3 className="text-lg font-bold text-[#F4F6FF] mb-4 flex items-center gap-2">
                <Layers className="w-5 h-5 text-primary-400" />
                Section-by-Section Readiness
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(resumeAnalysisResult.sectionScores).map(([key, score]) => {
                  const labels = {
                    contactInfo: 'Contact & Links',
                    summary: 'Executive Summary',
                    skills: 'Technical Skills',
                    experience: 'Work Experience',
                    education: 'Education',
                    formatting: 'ATS Formatting'
                  };
                  return (
                    <div key={key} className="p-4 rounded-xl bg-dark-900/70 border border-dark-700/70">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium text-dark-200">{labels[key] || key}</span>
                        <span className={`text-sm font-bold ${getScoreColor(score)}`}>{score}%</span>
                      </div>
                      <div className="w-full h-2 bg-dark-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#6870FF] to-[#868DFF] rounded-full transition-all duration-500"
                          style={{ width: `${score}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Extracted Skills & Domains */}
          <div className="card p-6 border border-dark-700/80">
            <h3 className="text-lg font-bold text-[#F4F6FF] mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary-400" />
              Extracted Skills & Domain Profile
            </h3>
            <div className="grid md:grid-cols-2 gap-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-dark-400 mb-2.5">
                  Technical Skills ({resumeAnalysisResult.profile?.technicalSkills?.length || 0})
                </p>
                <div className="flex flex-wrap gap-2">
                  {resumeAnalysisResult.profile?.technicalSkills?.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-primary-500/15 border border-primary-500/35 text-primary-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-dark-400 mb-2.5">
                  Domains & Soft Skills
                </p>
                <div className="flex flex-wrap gap-2">
                  {resumeAnalysisResult.profile?.domains?.map((dom, idx) => (
                    <span
                      key={`dom-${idx}`}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-500/15 border border-emerald-500/30 text-emerald-300"
                    >
                      {dom}
                    </span>
                  ))}
                  {resumeAnalysisResult.profile?.softSkills?.map((sk, idx) => (
                    <span
                      key={`soft-${idx}`}
                      className="px-2.5 py-1 rounded-lg text-xs bg-dark-700/80 border border-dark-600 text-dark-200"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Strengths, Weaknesses & Actionable Recommendations */}
          <div className="grid md:grid-cols-3 gap-5">
            <div className="card p-5 border border-emerald-500/25">
              <h4 className="font-bold text-[#F4F6FF] mb-3 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                Key Strengths
              </h4>
              <ul className="space-y-2 text-sm text-dark-200">
                {resumeAnalysisResult.strengths?.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-5 border border-amber-500/25">
              <h4 className="font-bold text-[#F4F6FF] mb-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400" />
                Identified Gaps
              </h4>
              <ul className="space-y-2 text-sm text-dark-200">
                {resumeAnalysisResult.weaknesses?.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-amber-400 font-bold">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-5 border border-primary-500/30">
              <h4 className="font-bold text-[#F4F6FF] mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary-400" />
                Actionable Improvements
              </h4>
              <ul className="space-y-2 text-sm text-dark-200">
                {resumeAnalysisResult.recommendations?.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-primary-400 font-bold">{i + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 2 OUTPUT: DIRECT JD ↔ RESUME MATCHING PROTOTYPE
         ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'jd-match' && jdMatchResult && (
        <div className="space-y-6 animate-fade-in">
          <div className="card p-6 border border-primary-500/35">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className={`w-28 h-28 rounded-3xl border-2 flex flex-col items-center justify-center flex-shrink-0 ${getScoreBg(jdMatchResult.matchScore)}`}>
                <span className={`text-3xl font-black ${getScoreColor(jdMatchResult.matchScore)}`}>
                  {jdMatchResult.matchScore}%
                </span>
                <span className="text-xs text-dark-300 font-semibold uppercase tracking-wider mt-0.5">
                  JD Match
                </span>
              </div>

              <div className="flex-1 text-center md:text-left">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-2">
                  <h3 className="text-xl font-bold text-[#F4F6FF]">
                    {jdMatchResult.jdAnalysis?.roleTitle || jobTitle || 'Job-Resume Match Report'}
                  </h3>
                  <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-primary-500/20 border border-primary-500/40 text-primary-300">
                    {jdMatchResult.matchLevel?.replace('_', ' ')}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs bg-dark-700 text-dark-200">
                    Experience: {jdMatchResult.experienceAlignment}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs bg-dark-700 text-dark-200">
                    Keyword Coverage: {jdMatchResult.keywordCoverage}%
                  </span>
                </div>
                <p className="text-sm text-dark-200 leading-relaxed">{jdMatchResult.summary}</p>
              </div>
            </div>
          </div>

          {/* Matched vs Missing Skills */}
          <div className="grid md:grid-cols-2 gap-5">
            <div className="card p-5 border border-emerald-500/25">
              <h4 className="font-bold text-[#F4F6FF] mb-3 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                Matched Skills ({jdMatchResult.matchedSkills?.length || 0})
              </h4>
              <div className="flex flex-wrap gap-2">
                {jdMatchResult.matchedSkills?.length > 0 ? (
                  jdMatchResult.matchedSkills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center gap-1"
                    >
                      <CheckCircle className="w-3 h-3" />
                      {skill}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-dark-400">No direct skill overlaps detected.</p>
                )}
              </div>
            </div>

            <div className="card p-5 border border-red-500/25">
              <h4 className="font-bold text-[#F4F6FF] mb-3 flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-400" />
                Missing / Gap Skills ({jdMatchResult.missingSkills?.length || 0})
              </h4>
              <div className="flex flex-wrap gap-2">
                {jdMatchResult.missingSkills?.length > 0 ? (
                  jdMatchResult.missingSkills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-red-500/15 border border-red-500/30 text-red-300 flex items-center gap-1"
                    >
                      <XCircle className="w-3 h-3" />
                      {skill}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-emerald-400">All core required skills are covered!</p>
                )}
              </div>
            </div>
          </div>

          {/* Strengths for Role & Tailoring Recommendations */}
          <div className="grid md:grid-cols-2 gap-5">
            <div className="card p-5 border border-dark-700/80">
              <h4 className="font-bold text-[#F4F6FF] mb-3 flex items-center gap-2">
                <Award className="w-4 h-4 text-primary-400" />
                Why You Fit This Role
              </h4>
              <ul className="space-y-2 text-sm text-dark-200">
                {jdMatchResult.strengthsForRole?.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-5 border border-primary-500/30">
              <h4 className="font-bold text-[#F4F6FF] mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary-400" />
                How to Tailor Your Resume for This JD
              </h4>
              <ul className="space-y-2 text-sm text-dark-200">
                {jdMatchResult.recommendations?.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-primary-400 font-bold">{idx + 1}.</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 3 OUTPUT: DATABASE JOB MATCHER
         ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'db-match' && (
        <div className="space-y-6">
          {dbResumeProfile && (
            <div className="card p-5 md:p-6 border border-dark-700/80">
              <h2 className="text-lg font-semibold text-[#F4F6FF] mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                Extracted Candidate Profile
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-dark-400 uppercase font-semibold mb-2">Technical Skills</p>
                  <div className="flex flex-wrap gap-2">
                    {dbResumeProfile.technicalSkills?.map((skill, i) => (
                      <span key={i} className="px-2.5 py-1 bg-primary-500/15 border border-primary-500/30 text-primary-300 rounded-lg text-xs">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-dark-400 uppercase font-semibold mb-2">Experience Level</p>
                  <span className="px-3 py-1 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 rounded-full text-sm capitalize">
                    {dbResumeProfile.experienceLevel}
                  </span>
                </div>
              </div>
            </div>
          )}

          {dbMatches && (
            <div className="space-y-4">
              <h2 className="text-xl md:text-2xl font-bold text-[#F4F6FF] flex items-center gap-2">
                <Target className="w-6 h-6 text-primary-400" />
                Top {dbMatches.length} Matching Database Jobs
              </h2>

              {dbMatches.length === 0 ? (
                <div className="card p-8 text-center border border-dark-700">
                  <AlertCircle className="w-12 h-12 text-primary-400 mx-auto mb-3" />
                  <p className="text-[#F4F6FF] font-semibold mb-1">No Database Jobs Available to Match</p>
                  <p className="text-sm text-dark-400 max-w-lg mx-auto">
                    {dbInfoMessage || 'There are currently no scraped jobs in the database, or none matched. Switch to Tab 2 (JD ↔ Resume Matcher) to test matching against any job description immediately!'}
                  </p>
                </div>
              ) : (
                dbMatches.map((match) => (
                  <div key={match.job.id} className="card p-5 md:p-6 border border-dark-700/70 hover:border-primary-500/40 transition-all duration-300">
                    <div className="flex items-start gap-4">
                      <div className={`flex-shrink-0 w-16 h-16 rounded-2xl border-2 flex flex-col items-center justify-center shadow-lg ${getScoreBg(match.matchScore)}`}>
                        <span className={`text-2xl font-bold ${getScoreColor(match.matchScore)}`}>
                          {match.matchScore}%
                        </span>
                      </div>

                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h3 className="text-lg md:text-xl font-semibold text-[#F4F6FF]">
                              {match.job.title}
                            </h3>
                            <p className="text-primary-400">{match.job.company}</p>
                            <div className="flex items-center gap-3 mt-1 text-sm text-dark-400">
                              <span>{match.job.location}</span>
                              {match.job.isRemote && (
                                <span className="flex items-center gap-1 text-cyan-400">
                                  <Globe className="w-3 h-3" />
                                  Remote
                                </span>
                              )}
                              {match.job.isIndiaEligible && (
                                <span className="flex items-center gap-1 text-primary-300">
                                  <MapPin className="w-3 h-3" />
                                  India
                                </span>
                              )}
                            </div>
                          </div>
                          <a
                            href={safeUrl(match.job.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-primary text-sm flex items-center gap-2 rounded-xl"
                          >
                            Apply
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>

                        <div className="mt-4">
                          <p className="text-sm text-dark-400 mb-2">Why it matches</p>
                          <ul className="space-y-1">
                            {match.reasons?.map((reason, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-dark-200">
                                <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                                {reason}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {match.missingSkills?.length > 0 && (
                          <div className="mt-3">
                            <p className="text-sm text-dark-400 mb-2">Skills to improve</p>
                            <div className="flex flex-wrap gap-2">
                              {match.missingSkills.map((skill, i) => (
                                <span key={i} className="px-2.5 py-1 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-xs flex items-center gap-1">
                                  <XCircle className="w-3 h-3" />
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}

              <div className="text-center pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setDbMatches(null);
                    setDbResumeProfile(null);
                  }}
                  className="btn-secondary flex items-center gap-2 mx-auto"
                >
                  <RefreshCw className="w-4 h-4" />
                  Reset Results
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AIJobMatch;
