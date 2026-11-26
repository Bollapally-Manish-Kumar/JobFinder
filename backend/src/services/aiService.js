/**
 * GoAxonAI — Core AI Service Module (Tasks/Task1.txt)
 * Implements:
 *  1. AI Resume Analysis Prototype (analyzeResumePrototype)
 *  2. Job-Description Processing (processJobDescription)
 *  3. Job-Resume Matching Prototype (matchResumeWithJD)
 *  4. Database Job-Resume Matching (matchResumeWithDatabaseJobs)
 *  5. PDF Text Extraction (extractTextFromPDF)
 *
 * Strictly uses live Groq LLM completions — NO silent/fake fallback data.
 * Any configuration, network, rate-limit, or parsing failure throws an AIServiceError
 * so the API and frontend can display the exact failure on screen.
 */

import fs from 'fs';
import { generateCompletion, GROQ_MODEL } from '../utils/groqClient.js';

export class AIServiceError extends Error {
  constructor(message, { statusCode = 502, code = 'AI_SERVICE_ERROR', details = null } = {}) {
    super(message);
    this.name = 'AIServiceError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

/**
 * Ensure GROQ_API_KEY is configured before calling Groq
 */
export const ensureGroqConfigured = () => {
  if (!process.env.GROQ_API_KEY || !process.env.GROQ_API_KEY.trim()) {
    throw new AIServiceError(
      'GROQ_API_KEY is missing in backend environment (.env). Please configure GROQ_API_KEY to use AI features.',
      { statusCode: 503, code: 'AI_NOT_CONFIGURED' }
    );
  }
};

/**
 * Normalize Groq SDK / HTTP errors into AIServiceError with clear messages
 */
export const normalizeGroqError = (error, contextLabel = 'AI operation') => {
  if (error instanceof AIServiceError) {
    return error;
  }

  const status = error?.status || error?.statusCode;
  const rawMessage =
    error?.error?.error?.message ||
    error?.response?.data?.error?.message ||
    error?.message ||
    'Unknown Groq API error';

  if (status === 401 || /api key|unauthorized|invalid_api_key/i.test(rawMessage)) {
    return new AIServiceError(
      `Groq authentication failed during ${contextLabel}: ${rawMessage}`,
      { statusCode: 401, code: 'GROQ_AUTH_ERROR', details: rawMessage }
    );
  }

  if (status === 429 || /rate limit|too many requests/i.test(rawMessage)) {
    return new AIServiceError(
      `Groq rate limit reached during ${contextLabel}: ${rawMessage}`,
      { statusCode: 429, code: 'GROQ_RATE_LIMIT', details: rawMessage }
    );
  }

  return new AIServiceError(
    `${contextLabel} failed: ${rawMessage}`,
    { statusCode: status && status >= 400 && status < 600 ? status : 502, code: 'GROQ_EXECUTION_ERROR', details: rawMessage }
  );
};

/**
 * Parse JSON object or array from LLM response text strictly (no fake fallback)
 */
export const parseAIJson = (rawText, contextLabel = 'AI response') => {
  if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
    throw new AIServiceError(
      `Groq returned an empty response for ${contextLabel}.`,
      { statusCode: 502, code: 'AI_EMPTY_RESPONSE' }
    );
  }

  // Strip <think>...</think> blocks if model includes reasoning tags, and markdown code fences
  let cleaned = rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Attempt to locate outermost JSON object or array
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');

    let candidate = null;
    if (firstBrace !== -1 && lastBrace > firstBrace && (firstBracket === -1 || firstBrace < firstBracket)) {
      candidate = cleaned.slice(firstBrace, lastBrace + 1);
    } else if (firstBracket !== -1 && lastBracket > firstBracket) {
      candidate = cleaned.slice(firstBracket, lastBracket + 1);
    }

    if (candidate) {
      try {
        return JSON.parse(candidate);
      } catch (innerErr) {
        throw new AIServiceError(
          `Failed to parse structured JSON from Groq for ${contextLabel}: ${innerErr.message}`,
          { statusCode: 502, code: 'AI_INVALID_JSON', details: cleaned.slice(0, 500) }
        );
      }
    }

    throw new AIServiceError(
      `Groq did not return valid JSON for ${contextLabel}.`,
      { statusCode: 502, code: 'AI_INVALID_JSON', details: cleaned.slice(0, 500) }
    );
  }
};

// Dynamic import for pdf-parse
let pdfParse = null;
const getPdfParser = async () => {
  if (!pdfParse) {
    const module = await import('pdf-parse');
    pdfParse = module.default || module;
  }
  return pdfParse;
};

/**
 * Extract plain text from an uploaded PDF file
 */
export const extractTextFromPDF = async (filePath) => {
  try {
    const pdf = await getPdfParser();
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdf(dataBuffer);

    const text = (data.text || '')
      .replace(/\s+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (!text || text.length < 50) {
      throw new AIServiceError(
        'Could not extract sufficient text from the uploaded PDF (minimum 50 characters required). Please upload a text-based PDF rather than a scanned image.',
        { statusCode: 400, code: 'INVALID_PDF_TEXT' }
      );
    }

    return {
      text,
      pages: data.numpages || 1,
      info: data.info || {}
    };
  } catch (error) {
    if (error instanceof AIServiceError) throw error;
    throw new AIServiceError(
      `Failed to read PDF file: ${error.message}`,
      { statusCode: 400, code: 'PDF_PARSE_ERROR', details: error.message }
    );
  }
};

/**
 * Compute match level string from numeric score (0-100)
 */
export const getMatchLevel = (score) => {
  if (score >= 90) return 'PERFECT_MATCH';
  if (score >= 75) return 'STRONG_MATCH';
  if (score >= 60) return 'GOOD_MATCH';
  if (score >= 40) return 'PARTIAL_MATCH';
  return 'WEAK_MATCH';
};

/**
 * 1. AI Resume Analysis Prototype
 * Analyzes a resume for ATS readiness, section quality, extracted skills, strengths, weaknesses, and actionable improvements.
 */
export const analyzeResumePrototype = async (resumeText) => {
  if (!resumeText || typeof resumeText !== 'string' || resumeText.trim().length < 50) {
    throw new AIServiceError(
      'Please provide a valid resume text (minimum 50 characters).',
      { statusCode: 400, code: 'INVALID_RESUME_INPUT' }
    );
  }

  ensureGroqConfigured();

  const prompt = `You are an expert ATS (Applicant Tracking System) evaluator and technical career coach.
Analyze the following candidate resume thoroughly and return a detailed JSON evaluation.

=== CANDIDATE RESUME ===
${resumeText.substring(0, 6000)}

Return ONLY a valid JSON object with this exact structure (no markdown fences, no commentary):
{
  "atsScore": 82,
  "summary": "2-3 sentence executive summary of the candidate's profile and overall resume quality.",
  "profile": {
    "name": "Candidate Name or Not specified",
    "email": "Email or Not specified",
    "phone": "Phone or Not specified",
    "experienceLevel": "entry|junior|mid|senior",
    "yearsOfExperience": 2,
    "education": "Highest degree & institution found",
    "technicalSkills": ["Skill1", "Skill2"],
    "softSkills": ["Skill1", "Skill2"],
    "domains": ["Web Development", "AI/ML"],
    "keywords": ["Keyword1", "Keyword2"]
  },
  "sectionScores": {
    "contactInfo": 90,
    "summary": 75,
    "skills": 85,
    "experience": 80,
    "education": 85,
    "formatting": 80
  },
  "strengths": [
    "Specific strength 1 supported by the resume",
    "Specific strength 2 supported by the resume",
    "Specific strength 3 supported by the resume"
  ],
  "weaknesses": [
    "Specific gap or weakness 1",
    "Specific gap or weakness 2"
  ],
  "recommendations": [
    "Concrete actionable improvement 1",
    "Concrete actionable improvement 2",
    "Concrete actionable improvement 3"
  ]
}`;

  try {
    const rawResponse = await generateCompletion(prompt, {
      temperature: 0.2,
      max_tokens: 2048
    });

    const parsed = parseAIJson(rawResponse, 'Resume Analysis');

    const atsScore = Number(parsed.atsScore);
    if (!Number.isFinite(atsScore)) {
      throw new AIServiceError(
        'Groq response did not include a valid numeric atsScore.',
        { statusCode: 502, code: 'AI_SCHEMA_ERROR', details: parsed }
      );
    }

    return {
      atsScore: Math.min(100, Math.max(0, Math.round(atsScore))),
      summary: parsed.summary || '',
      profile: {
        name: parsed.profile?.name || 'Not specified',
        email: parsed.profile?.email || 'Not specified',
        phone: parsed.profile?.phone || 'Not specified',
        experienceLevel: parsed.profile?.experienceLevel || 'entry',
        yearsOfExperience: Number(parsed.profile?.yearsOfExperience) || 0,
        education: parsed.profile?.education || 'Not specified',
        technicalSkills: Array.isArray(parsed.profile?.technicalSkills) ? parsed.profile.technicalSkills : [],
        softSkills: Array.isArray(parsed.profile?.softSkills) ? parsed.profile.softSkills : [],
        domains: Array.isArray(parsed.profile?.domains) ? parsed.profile.domains : [],
        keywords: Array.isArray(parsed.profile?.keywords) ? parsed.profile.keywords : []
      },
      sectionScores: {
        contactInfo: Math.min(100, Math.max(0, Number(parsed.sectionScores?.contactInfo) || 0)),
        summary: Math.min(100, Math.max(0, Number(parsed.sectionScores?.summary) || 0)),
        skills: Math.min(100, Math.max(0, Number(parsed.sectionScores?.skills) || 0)),
        experience: Math.min(100, Math.max(0, Number(parsed.sectionScores?.experience) || 0)),
        education: Math.min(100, Math.max(0, Number(parsed.sectionScores?.education) || 0)),
        formatting: Math.min(100, Math.max(0, Number(parsed.sectionScores?.formatting) || 0))
      },
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
      weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      model: GROQ_MODEL
    };
  } catch (error) {
    throw normalizeGroqError(error, 'AI Resume Analysis');
  }
};

/**
 * 2. Job-Description Processing
 * Extracts structured requirements, skills, responsibilities, and keywords from a raw Job Description.
 */
export const processJobDescription = async (jobDescription) => {
  if (!jobDescription || typeof jobDescription !== 'string' || jobDescription.trim().length < 30) {
    throw new AIServiceError(
      'Please provide a valid job description (minimum 30 characters).',
      { statusCode: 400, code: 'INVALID_JD_INPUT' }
    );
  }

  ensureGroqConfigured();

  const prompt = `You are a technical recruiter and job description parser.
Analyze the following job description and extract its structured requirements.

=== JOB DESCRIPTION ===
${jobDescription.substring(0, 5000)}

Return ONLY a valid JSON object with this exact structure (no markdown fences, no explanation):
{
  "roleTitle": "Extracted role title",
  "experienceLevel": "entry|junior|mid|senior",
  "requiredSkills": ["Skill1", "Skill2"],
  "preferredSkills": ["Skill3", "Skill4"],
  "responsibilities": ["Key responsibility 1", "Key responsibility 2"],
  "keywords": ["Keyword1", "Keyword2"],
  "summary": "1-2 sentence summary of the role and core expectations"
}`;

  try {
    const rawResponse = await generateCompletion(prompt, {
      temperature: 0.2,
      max_tokens: 1536
    });

    const parsed = parseAIJson(rawResponse, 'Job Description Processing');

    return {
      roleTitle: parsed.roleTitle || 'Target Role',
      experienceLevel: parsed.experienceLevel || 'Not specified',
      requiredSkills: Array.isArray(parsed.requiredSkills) ? parsed.requiredSkills : [],
      preferredSkills: Array.isArray(parsed.preferredSkills) ? parsed.preferredSkills : [],
      responsibilities: Array.isArray(parsed.responsibilities) ? parsed.responsibilities : [],
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords : [],
      summary: parsed.summary || '',
      model: GROQ_MODEL
    };
  } catch (error) {
    throw normalizeGroqError(error, 'Job Description Processing');
  }
};

/**
 * 3. Direct Job-Description ↔ Resume Matching Prototype
 * Compares any candidate resume against a target Job Description and returns a deep compatibility report.
 */
export const matchResumeWithJD = async (resumeText, jobDescription, jobMeta = {}) => {
  if (!resumeText || typeof resumeText !== 'string' || resumeText.trim().length < 50) {
    throw new AIServiceError(
      'Please provide a valid resume text (minimum 50 characters).',
      { statusCode: 400, code: 'INVALID_RESUME_INPUT' }
    );
  }

  if (!jobDescription || typeof jobDescription !== 'string' || jobDescription.trim().length < 30) {
    throw new AIServiceError(
      'Please provide a valid job description (minimum 30 characters).',
      { statusCode: 400, code: 'INVALID_JD_INPUT' }
    );
  }

  ensureGroqConfigured();

  const metaHeader = [
    jobMeta.jobTitle ? `Job Title: ${jobMeta.jobTitle}` : null,
    jobMeta.company ? `Company: ${jobMeta.company}` : null,
    jobMeta.location ? `Location: ${jobMeta.location}` : null
  ].filter(Boolean).join('\n');

  const prompt = `You are an expert technical recruiter and ATS matching engine.
Compare the candidate's resume against the target job description and compute an accurate compatibility analysis.

=== TARGET JOB DESCRIPTION ===
${metaHeader ? `${metaHeader}\n` : ''}${jobDescription.substring(0, 4500)}

=== CANDIDATE RESUME ===
${resumeText.substring(0, 4500)}

Return ONLY a valid JSON object with this exact structure (no markdown fences, no commentary):
{
  "matchScore": 84,
  "matchLevel": "PERFECT_MATCH|STRONG_MATCH|GOOD_MATCH|PARTIAL_MATCH|WEAK_MATCH",
  "summary": "2-3 sentence executive summary explaining why the candidate fits or where gaps exist.",
  "matchedSkills": ["Skill1", "Skill2"],
  "missingSkills": ["MissingSkill1", "MissingSkill2"],
  "keywordCoverage": 78,
  "experienceAlignment": "EXCEEDS|MEETS|BELOW",
  "strengthsForRole": [
    "Specific reason 1 this candidate is strong for this role",
    "Specific reason 2 this candidate is strong for this role"
  ],
  "recommendations": [
    "Specific actionable tip 1 to tailor the resume for this JD",
    "Specific actionable tip 2 to tailor the resume for this JD"
  ],
  "jdAnalysis": {
    "roleTitle": "Detected Role Title",
    "experienceLevel": "entry|junior|mid|senior",
    "requiredSkills": ["ReqSkill1", "ReqSkill2"],
    "preferredSkills": ["PrefSkill1"]
  }
}`;

  try {
    const rawResponse = await generateCompletion(prompt, {
      temperature: 0.2,
      max_tokens: 2048
    });

    const parsed = parseAIJson(rawResponse, 'Job-Resume Matching');
    const rawScore = Number(parsed.matchScore ?? parsed.score);

    if (!Number.isFinite(rawScore)) {
      throw new AIServiceError(
        'Groq response did not include a valid numeric matchScore.',
        { statusCode: 502, code: 'AI_SCHEMA_ERROR', details: parsed }
      );
    }

    const matchScore = Math.min(100, Math.max(0, Math.round(rawScore)));

    return {
      matchScore,
      score: matchScore, // backward compatibility alias for JobDetailModal
      matchLevel: parsed.matchLevel || getMatchLevel(matchScore),
      level: parsed.matchLevel || getMatchLevel(matchScore), // backward compatibility alias
      summary: parsed.summary || '',
      matchedSkills: Array.isArray(parsed.matchedSkills) ? parsed.matchedSkills : [],
      skillsMatched: Array.isArray(parsed.matchedSkills) ? parsed.matchedSkills : [], // alias
      missingSkills: Array.isArray(parsed.missingSkills) ? parsed.missingSkills : [],
      skillsMissing: Array.isArray(parsed.missingSkills) ? parsed.missingSkills : [], // alias
      keywordCoverage: Math.min(100, Math.max(0, Number(parsed.keywordCoverage) || matchScore)),
      experienceAlignment: parsed.experienceAlignment || 'MEETS',
      experienceMatch: parsed.experienceAlignment || 'MEETS', // alias
      strengthsForRole: Array.isArray(parsed.strengthsForRole) ? parsed.strengthsForRole : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      jdAnalysis: {
        roleTitle: parsed.jdAnalysis?.roleTitle || jobMeta.jobTitle || 'Target Role',
        experienceLevel: parsed.jdAnalysis?.experienceLevel || 'Not specified',
        requiredSkills: Array.isArray(parsed.jdAnalysis?.requiredSkills) ? parsed.jdAnalysis.requiredSkills : [],
        preferredSkills: Array.isArray(parsed.jdAnalysis?.preferredSkills) ? parsed.jdAnalysis.preferredSkills : []
      },
      model: GROQ_MODEL
    };
  } catch (error) {
    throw normalizeGroqError(error, 'Job-Resume Matching');
  }
};

/**
 * 4. Match Resume Against Database Jobs
 * Extracts candidate profile and ranks the top 5 matching jobs from the database using Groq.
 * Throws AIServiceError if Groq fails (no silent fake fallback).
 */
export const matchResumeWithDatabaseJobs = async (resumeText, jobs) => {
  if (!resumeText || typeof resumeText !== 'string' || resumeText.trim().length < 50) {
    throw new AIServiceError(
      'Please provide a valid resume text (minimum 50 characters).',
      { statusCode: 400, code: 'INVALID_RESUME_INPUT' }
    );
  }

  ensureGroqConfigured();

  // Step 1: Extract structured profile from resume
  const skillsPrompt = `Analyze this resume and extract key candidate information.

RESUME:
${resumeText.substring(0, 4000)}

Return ONLY a valid JSON object with this exact structure (no markdown fences, no explanation):
{
  "name": "Candidate name if found",
  "email": "Email if found",
  "phone": "Phone if found",
  "technicalSkills": ["skill1", "skill2"],
  "softSkills": ["communication", "teamwork"],
  "experienceLevel": "entry|junior|mid|senior",
  "yearsOfExperience": 2,
  "domains": ["web", "mobile", "data"],
  "education": "Highest degree",
  "keywords": ["keyword1", "keyword2"]
}`;

  try {
    const skillsText = await generateCompletion(skillsPrompt, {
      temperature: 0.2,
      max_tokens: 1024
    });

    const resumeProfile = parseAIJson(skillsText, 'Resume Profile Extraction');

    if (!Array.isArray(jobs) || jobs.length === 0) {
      return {
        resumeProfile,
        matches: []
      };
    }

    // Step 2: Summarize jobs for ranking
    const jobSummaries = jobs.map((j, i) =>
      `[${i}] ${j.title} at ${j.company} | ${j.location} | ${j.type || 'FULL_TIME'} | ${(j.description || '').substring(0, 180)}`
    ).join('\n');

    const matchPrompt = `You are a job matching expert. Find the TOP 5 best matching jobs for this candidate.

CANDIDATE PROFILE:
- Technical Skills: ${(resumeProfile.technicalSkills || []).join(', ')}
- Experience Level: ${resumeProfile.experienceLevel || 'entry'}
- Domains: ${(resumeProfile.domains || []).join(', ')}
- Keywords: ${(resumeProfile.keywords || []).join(', ')}

AVAILABLE JOBS (${jobs.length} total):
${jobSummaries.substring(0, 8000)}

Return ONLY a valid JSON array of up to 5 objects with this exact structure (no markdown fences, no explanation):
[
  {
    "jobIndex": 0,
    "matchScore": 85,
    "reasons": ["Strong skills match", "Experience level aligns"],
    "missingSkills": ["Kubernetes", "AWS"],
    "advice": "Highlight your backend experience in your summary"
  }
]`;

    const matchText = await generateCompletion(matchPrompt, {
      temperature: 0.2,
      max_tokens: 2048
    });

    const matchResults = parseAIJson(matchText, 'Database Job Matching');

    if (!Array.isArray(matchResults)) {
      throw new AIServiceError(
        'Groq did not return a JSON array of job matches.',
        { statusCode: 502, code: 'AI_SCHEMA_ERROR', details: matchResults }
      );
    }

    const matches = matchResults
      .filter((m) => Number.isInteger(Number(m.jobIndex)) && Number(m.jobIndex) >= 0 && Number(m.jobIndex) < jobs.length)
      .slice(0, 5)
      .map((m) => ({
        job: jobs[Number(m.jobIndex)],
        matchScore: Math.min(100, Math.max(0, Math.round(Number(m.matchScore) || 0))),
        reasons: Array.isArray(m.reasons) ? m.reasons : [],
        missingSkills: Array.isArray(m.missingSkills) ? m.missingSkills : [],
        advice: m.advice || ''
      }))
      .sort((a, b) => b.matchScore - a.matchScore);

    return {
      resumeProfile,
      matches
    };
  } catch (error) {
    throw normalizeGroqError(error, 'Database Job Matching');
  }
};

export default {
  AIServiceError,
  ensureGroqConfigured,
  normalizeGroqError,
  parseAIJson,
  extractTextFromPDF,
  analyzeResumePrototype,
  processJobDescription,
  matchResumeWithJD,
  matchResumeWithDatabaseJobs
};
