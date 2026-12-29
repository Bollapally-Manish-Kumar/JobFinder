/**
 * AxonApply™ Workflow Engine Service
 * Implements the end-to-end AI job application workflow:
 *  - Canonical URL normalization & Portal Tier detection
 *  - Candidate Profile Readiness scoring
 *  - Smart Skip Logic (APPLY | SKIP | ASK_USER + reasonCodes)
 *  - 3-Tier Hybrid Form Filling (Deterministic -> Batched AI Classification -> Contextual AI Answers)
 *  - Human-in-the-Loop (HITL) Confidence & Sensitive Field Gating
 */

import { isHttpUrl } from '../utils/safeUrl.js';
import { generateCompletion } from '../utils/groqClient.js';
import { parseAIJson } from './aiService.js';

const TRACKING_QUERY_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'trk',
  'trkinfo',
  'ref',
  'refid',
  'source',
  'gh_src',
]);

const PORTAL_RULES = [
  {
    name: 'Greenhouse',
    tier: 1,
    mode: 'FULL',
    patterns: [/greenhouse\.io/i, /boards\.greenhouse/i],
    capabilities: ['Deterministic ATS Adapter', 'Direct PDF Attachment', 'AI Screening Answers'],
  },
  {
    name: 'Lever',
    tier: 1,
    mode: 'FULL',
    patterns: [/jobs\.lever\.co/i, /lever\.co/i],
    capabilities: ['Deterministic ATS Adapter', 'Direct PDF Attachment', 'AI Screening Answers'],
  },
  {
    name: 'Workable',
    tier: 1,
    mode: 'FULL',
    patterns: [/apply\.workable\.com/i, /workable\.com/i],
    capabilities: ['Deterministic ATS Adapter', 'Direct PDF Attachment', 'AI Screening Answers'],
  },
  {
    name: 'Ashby',
    tier: 1,
    mode: 'FULL',
    patterns: [/jobs\.ashbyhq\.com/i, /ashbyhq\.com/i],
    capabilities: ['Deterministic ATS Adapter', 'Direct PDF Attachment', 'AI Screening Answers'],
  },
  {
    name: 'SmartRecruiters',
    tier: 1,
    mode: 'FULL',
    patterns: [/smartrecruiters\.com/i],
    capabilities: ['Deterministic ATS Adapter', 'Direct PDF Attachment', 'AI Screening Answers'],
  },
  {
    name: 'Workday',
    tier: 2,
    mode: 'PARTIAL',
    patterns: [/myworkdayjobs\.com/i, /workday\.com/i],
    capabilities: ['Multi-Step Wizard Assist', 'Shadow-DOM Safe Injection', 'Manual Account/Login Gate'],
  },
  {
    name: 'Indeed',
    tier: 2,
    mode: 'PARTIAL',
    patterns: [/indeed\.com/i, /indeed\.co\.in/i],
    capabilities: ['Hybrid Step Fill', 'AI Screening Answers', 'Manual CAPTCHA/Login Gate'],
  },
  {
    name: 'Naukri',
    tier: 2,
    mode: 'PARTIAL',
    patterns: [/naukri\.com/i],
    capabilities: ['Hybrid Step Fill', 'AI Screening Answers', 'Manual OTP/Login Gate'],
  },
  {
    name: 'iCIMS',
    tier: 2,
    mode: 'PARTIAL',
    patterns: [/icims\.com/i],
    capabilities: ['Multi-Step Wizard Assist', 'AI Field Classifier', 'Manual Auth Gate'],
  },
  {
    name: 'LinkedIn',
    tier: 3,
    mode: 'ASSIST',
    patterns: [/linkedin\.com/i],
    capabilities: ['Strict Co-Pilot Assist Mode', 'Human-Paced Suggestions', 'ToS-Safe No Background Bot'],
  },
];

const SCAM_PATTERNS = [
  /registration\s+fee/i,
  /security\s+deposit/i,
  /pay\s+(?:a\s+)?(?:small\s+)?fee\s+to\s+apply/i,
  /wire\s+transfer/i,
  /send\s+money\s+for\s+(?:laptop|equipment|training)/i,
  /whatsapp\s+only.*(?:fee|deposit)/i,
  /crypto\s+payment\s+required/i,
];

const SENSITIVE_FIELD_PATTERNS = [
  /\bgender\b/i,
  /\bsex\b/i,
  /\brace\b/i,
  /\bethnicity\b/i,
  /\bveteran\b/i,
  /\bdisability\b/i,
  /\bdisabilities\b/i,
  /\bbackground\s+check\b/i,
  /\bcriminal\b/i,
  /\bnon[- ]?compete\b/i,
  /\blegal\s+attestation\b/i,
  /\bconsent\b/i,
  /\bdate\s+of\s+birth\b|\bdob\b/i,
  /\bpronouns\b/i,
];

const DETERMINISTIC_FIELD_RULES = [
  { key: 'firstName', patterns: [/^first\s*name$/i, /given\s*name/i] },
  { key: 'lastName', patterns: [/^last\s*name$/i, /family\s*name/i, /surname/i] },
  { key: 'fullName', patterns: [/full\s*name/i, /^your\s*name$/i, /^name$/i] },
  { key: 'email', patterns: [/e-?mail/i] },
  { key: 'phone', patterns: [/phone/i, /mobile/i, /contact\s*number/i, /telephone/i] },
  { key: 'linkedin', patterns: [/linkedin/i] },
  { key: 'github', patterns: [/github/i] },
  { key: 'portfolio', patterns: [/portfolio/i] },
  { key: 'website', patterns: [/website/i, /personal\s*site/i] },
  { key: 'city', patterns: [/^city$/i, /current\s*location/i, /^location$/i] },
  { key: 'state', patterns: [/^state$/i, /province/i] },
  { key: 'country', patterns: [/^country$/i] },
  { key: 'zipCode', patterns: [/zip/i, /postal\s*code/i, /pin\s*code/i] },
  { key: 'address', patterns: [/street\s*address/i, /^address$/i] },
  { key: 'currentCompany', patterns: [/current\s*company/i, /current\s*employer/i] },
  { key: 'currentTitle', patterns: [/current\s*(?:job\s*)?title/i, /current\s*role/i] },
  { key: 'experienceYears', patterns: [/years?\s*of\s*experience/i, /total\s*experience/i] },
  { key: 'expectedSalary', patterns: [/expected\s*(?:salary|ctc|compensation)/i, /desired\s*salary/i] },
  { key: 'currentSalary', patterns: [/current\s*(?:salary|ctc|compensation)/i] },
  { key: 'noticePeriod', patterns: [/notice\s*period/i, /how\s*soon\s*can\s*you\s*(?:start|join)/i] },
  { key: 'highestEducation', patterns: [/highest\s*(?:education|degree)/i, /degree/i] },
  { key: 'university', patterns: [/university/i, /college/i, /school/i, /institution/i] },
  { key: 'graduationYear', patterns: [/graduation\s*year/i, /year\s*of\s*graduation/i] },
  { key: 'major', patterns: [/major/i, /field\s*of\s*study/i, /specialization/i] },
  { key: 'gpa', patterns: [/\bgpa\b/i, /\bcgpa\b/i] },
  { key: 'skills', patterns: [/key\s*skills/i, /technical\s*skills/i, /^skills$/i] },
  { key: 'workAuthorization', patterns: [/work\s*authorization/i, /authorized\s*to\s*work/i, /visa\s*sponsorship/i] },
  { key: 'willingToRelocate', patterns: [/willing\s*to\s*relocate/i, /open\s*to\s*relocation/i] },
  { key: 'remotePreference', patterns: [/remote\s*preference/i, /work\s*mode/i] },
  { key: 'resume', patterns: [/resume/i, /\bcv\b/i] },
];

const OPEN_ENDED_PATTERNS = [
  /why\s+(?:do\s+you\s+want|are\s+you\s+interested|this\s+role|join)/i,
  /cover\s*letter/i,
  /tell\s+us\s+about\s+yourself/i,
  /describe\s+(?:a\s+)?(?:project|challenge|time)/i,
  /career\s*goals/i,
  /strengths/i,
  /additional\s+information/i,
  /what\s+excites\s+you/i,
];

export const ALLOWLISTED_PROFILE_SAVE_FIELDS = new Set([
  'phone',
  'city',
  'state',
  'country',
  'address',
  'zipCode',
  'linkedin',
  'github',
  'portfolio',
  'website',
  'currentCompany',
  'currentTitle',
  'experienceYears',
  'expectedSalary',
  'currentSalary',
  'noticePeriod',
  'highestEducation',
  'university',
  'graduationYear',
  'major',
  'gpa',
  'skills',
  'workAuthorization',
  'willingToRelocate',
  'remotePreference',
]);

/**
 * Strip tracking query parameters and normalize job URL for idempotent storage.
 */
export function normalizeJobUrl(rawUrl) {
  if (!isHttpUrl(rawUrl)) {
    return null;
  }
  const parsed = new URL(rawUrl.trim());
  for (const key of [...parsed.searchParams.keys()]) {
    if (TRACKING_QUERY_PARAMS.has(key.toLowerCase())) {
      parsed.searchParams.delete(key);
    }
  }
  parsed.hash = '';
  return parsed.toString().replace(/\/$/, '');
}

/**
 * Detect ATS / job portal tier and automation capabilities from URL.
 */
export function detectPortal(jobUrl) {
  const url = typeof jobUrl === 'string' ? jobUrl.trim() : '';
  for (const rule of PORTAL_RULES) {
    if (rule.patterns.some((re) => re.test(url))) {
      return {
        platform: rule.name,
        tier: rule.tier,
        mode: rule.mode,
        capabilities: rule.capabilities,
      };
    }
  }
  return {
    platform: 'Company Career Page',
    tier: 1,
    mode: 'FULL',
    capabilities: ['Generic Semantic Field Mapper', 'Direct PDF Attachment', 'AI Screening Answers'],
  };
}

/**
 * Compute candidate profile readiness for AxonApply™.
 */
export function computeProfileReadiness(user = {}) {
  const checks = [
    { key: 'name', label: 'Full Name', weight: 10, present: Boolean(user.name?.trim()) },
    { key: 'email', label: 'Email', weight: 10, present: Boolean(user.email?.trim()) },
    { key: 'phone', label: 'Phone Number', weight: 10, present: Boolean(user.phone?.trim()) },
    { key: 'city', label: 'Location / City', weight: 10, present: Boolean(user.city?.trim()) },
    { key: 'linkedin', label: 'LinkedIn Profile', weight: 10, present: Boolean(user.linkedin?.trim()) },
    { key: 'skills', label: 'Skills', weight: 10, present: Boolean(user.skills?.trim()) },
    { key: 'experienceYears', label: 'Years of Experience', weight: 10, present: user.experienceYears !== null && user.experienceYears !== undefined },
    { key: 'noticePeriod', label: 'Notice Period', weight: 5, present: Boolean(user.noticePeriod?.trim()) },
    { key: 'expectedSalary', label: 'Expected Salary', weight: 5, present: Boolean(user.expectedSalary?.trim()) },
    { key: 'resumeText', label: 'Uploaded Resume', weight: 20, present: Boolean(user.resumeText?.trim()) },
  ];

  const score = checks.reduce((sum, item) => sum + (item.present ? item.weight : 0), 0);
  const missingFields = checks.filter((c) => !c.present).map((c) => ({ key: c.key, label: c.label }));
  const completedFields = checks.filter((c) => c.present).map((c) => c.key);

  return {
    score,
    isReady: score >= 60 && Boolean(user.email),
    hasResume: Boolean(user.resumeText?.trim()),
    completedFields,
    missingFields,
  };
}

/**
 * Evaluate Smart Skip Logic & Pre-Apply Decision.
 */
export function evaluateSkipLogic({ jobDescription = '', portal, matchResult = null, existingEvent = null, profileReadiness }) {
  const reasonCodes = [];
  const warnings = [];
  let decision = 'APPLY';

  if (existingEvent && existingEvent.status === 'APPLIED') {
    decision = 'SKIP';
    reasonCodes.push('DUPLICATE_APPLICATION');
    warnings.push('You already applied to this exact job URL via AxonApply™.');
  }

  if (SCAM_PATTERNS.some((re) => re.test(jobDescription))) {
    decision = 'SKIP';
    reasonCodes.push('SCAM_OR_PAID_SIGNAL');
    warnings.push('Job description contains fee-charging or scam indicators.');
  }

  if (decision !== 'SKIP') {
    if (profileReadiness && !profileReadiness.hasResume) {
      decision = 'ASK_USER';
      reasonCodes.push('MISSING_RESUME');
      warnings.push('No resume uploaded yet. Upload a resume for higher accuracy and ATS matching.');
    }

    if (matchResult && typeof matchResult.matchScore === 'number' && matchResult.matchScore < 45) {
      decision = 'ASK_USER';
      reasonCodes.push('LOW_MATCH_SCORE');
      warnings.push(`Low JD match score (${matchResult.matchScore}%). Confirm if you still want to apply.`);
    }

    if (matchResult && matchResult.experienceAlignment === 'UNDERQUALIFIED') {
      decision = 'ASK_USER';
      reasonCodes.push('EXPERIENCE_GAP');
      warnings.push('Role requires more experience than listed in your profile.');
    }
  }

  if (portal?.mode === 'ASSIST') {
    reasonCodes.push('PORTAL_ASSIST_MODE');
    warnings.push(`${portal.platform} runs in human-paced Assist Mode to stay compliant with platform terms.`);
  }

  const summary =
    decision === 'SKIP'
      ? 'Recommended to skip this listing based on safety or duplicate checks.'
      : decision === 'ASK_USER'
      ? 'Proceed with human confirmation — review the flagged warnings before filling.'
      : 'Strong candidate to proceed with AxonApply™ Co-Pilot.';

  return {
    decision,
    reasonCodes,
    warnings,
    summary,
  };
}

/**
 * Extract canonical profile dictionary from Prisma User object.
 */
export function buildProfileMap(user = {}) {
  const nameParts = (user.name || '').trim().split(/\s+/).filter(Boolean);
  const firstName = nameParts[0] || '';
  const lastName = nameParts.slice(1).join(' ') || '';

  return {
    fullName: user.name || '',
    firstName,
    lastName,
    email: user.email || '',
    phone: user.phone || '',
    city: user.city || '',
    state: user.state || '',
    country: user.country || 'India',
    address: user.address || '',
    zipCode: user.zipCode || '',
    linkedin: user.linkedin || '',
    github: user.github || '',
    portfolio: user.portfolio || '',
    website: user.website || '',
    currentCompany: user.currentCompany || '',
    currentTitle: user.currentTitle || '',
    experienceYears: user.experienceYears !== null && user.experienceYears !== undefined ? String(user.experienceYears) : '',
    expectedSalary: user.expectedSalary || '',
    currentSalary: user.currentSalary || '',
    noticePeriod: user.noticePeriod || '',
    highestEducation: user.highestEducation || '',
    university: user.university || '',
    graduationYear: user.graduationYear ? String(user.graduationYear) : '',
    major: user.major || '',
    gpa: user.gpa || '',
    skills: user.skills || '',
    workAuthorization: user.workAuthorization || '',
    willingToRelocate:
      user.willingToRelocate === true ? 'Yes' : user.willingToRelocate === false ? 'No' : '',
    remotePreference: user.remotePreference || '',
    resume: user.resumeText ? 'Uploaded_Resume.pdf' : '',
  };
}

function isSensitiveField(label = '') {
  return SENSITIVE_FIELD_PATTERNS.some((re) => re.test(label));
}

function matchDeterministicField(field) {
  const haystack = `${field.label || ''} ${field.name || ''} ${field.placeholder || ''}`.trim();

  if (field.type === 'file' || /\bresume\b|\bcv\b/i.test(haystack)) {
    return { fieldType: 'resume', confidence: 0.98 };
  }
  if (field.type === 'email') {
    return { fieldType: 'email', confidence: 0.99 };
  }
  if (field.type === 'tel') {
    return { fieldType: 'phone', confidence: 0.98 };
  }

  for (const rule of DETERMINISTIC_FIELD_RULES) {
    if (rule.patterns.some((re) => re.test(field.label || '') || re.test(field.name || ''))) {
      return { fieldType: rule.key, confidence: 0.95 };
    }
  }

  return null;
}

function isOpenEndedField(field) {
  if (field.type === 'textarea') return true;
  const label = field.label || '';
  return OPEN_ENDED_PATTERNS.some((re) => re.test(label));
}

/**
 * Default batched field classifier backed by Groq LLM.
 */
async function defaultBatchClassifyFields(unknownFields) {
  if (!unknownFields.length) return {};

  const compact = unknownFields.map((f) => ({
    id: f.id,
    label: f.label,
    type: f.type || 'text',
    placeholder: f.placeholder || '',
  }));

  const prompt = `You are a form field classifier for job applications.
Classify each field into ONE known fieldType and assign a confidence score (0.0 to 1.0).
Known fieldTypes: firstName, lastName, fullName, email, phone, address, city, state, zipCode, country, linkedin, portfolio, github, website, experienceYears, currentCompany, currentTitle, expectedSalary, currentSalary, noticePeriod, highestEducation, university, graduationYear, major, gpa, skills, workAuthorization, willingToRelocate, remotePreference, coverLetter, whyInterested, whyCompany, customQuestion.

Input fields:
${JSON.stringify(compact)}

Return ONLY valid JSON array of objects:
[{"id":"<id>","fieldType":"<known_type>","confidence":0.9}]`;

  const raw = await generateCompletion(prompt, { temperature: 0.15, max_tokens: 500 });
  const parsed = parseAIJson(raw, 'batch field classification');
  const map = {};
  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (item && item.id) {
        map[item.id] = {
          fieldType: item.fieldType || 'customQuestion',
          confidence: typeof item.confidence === 'number' ? item.confidence : 0.5,
        };
      }
    }
  }
  return map;
}

/**
 * Default contextual answer generator backed by Groq LLM.
 */
async function defaultGenerateAnswer({ question, fieldType, jobContext, profile }) {
  const prompt = `You are helping a job applicant fill out a job application form truthfully.
Write a concise, natural, first-person answer grounded ONLY in the candidate's profile and the job context.
Never invent credentials, employers, or years of experience not present in the profile.
If the profile lacks critical facts to answer truthfully, respond with exactly: NEEDS_USER_INPUT

Candidate profile:
- Name: ${profile.fullName || 'Not provided'}
- Current Role: ${profile.currentTitle || 'Not provided'} at ${profile.currentCompany || 'Not provided'}
- Experience: ${profile.experienceYears || 'Not provided'} years
- Skills: ${profile.skills || 'Not provided'}
- Education: ${profile.highestEducation || ''} ${profile.major || ''} ${profile.university || ''}
- Location: ${profile.city || ''}, ${profile.country || ''}
- Notice Period: ${profile.noticePeriod || 'Not provided'}

Job context:
- Title: ${jobContext?.title || 'Target Role'}
- Company: ${jobContext?.company || 'Company'}
- Description excerpt: ${(jobContext?.description || '').slice(0, 500)}

Question (${fieldType || 'customQuestion'}): "${question}"

Answer (plain text only, 2-4 sentences max):`;

  const raw = await generateCompletion(prompt, { temperature: 0.5, max_tokens: 260 });
  return raw.trim().replace(/^["']|["']$/g, '');
}

/**
 * Generate a concise, tailored cover letter grounded in candidate profile/resume & JD.
 */
export async function generateTailoredCoverLetter({ user = {}, jobContext = {} }) {
  const profile = buildProfileMap(user);
  const resumeExcerpt = (user.resumeText || '').trim().slice(0, 2200);
  const jdExcerpt = (jobContext.description || '').trim().slice(0, 1800);

  const prompt = `Write a sharp, authentic, human-sounding cover letter (3 short paragraphs, max 220 words) for a job application.
Rules:
- Ground every claim ONLY in the candidate profile and resume below — never invent employers, metrics, or skills.
- Address the hiring team at ${jobContext.company || 'the company'} for the ${jobContext.title || 'target'} role.
- Connect the candidate's real skills and background to the job's key requirements.
- End with a clean, professional sign-off using the candidate's name (${profile.fullName || 'Candidate'}).
- Output ONLY the plain-text cover letter (no markdown headers or quotes).

Candidate Profile:
- Name: ${profile.fullName || 'Candidate'}
- Email: ${profile.email || ''}
- Current Role: ${profile.currentTitle || ''} ${profile.currentCompany ? `at ${profile.currentCompany}` : ''}
- Experience: ${profile.experienceYears || 'Not specified'} years
- Skills: ${profile.skills || ''}
- Location: ${profile.city || ''}, ${profile.country || ''}
${resumeExcerpt ? `\nResume Excerpt:\n${resumeExcerpt}` : ''}

Target Job:
- Title: ${jobContext.title || 'Target Role'}
- Company: ${jobContext.company || 'Company'}
- Location: ${jobContext.location || ''}
${jdExcerpt ? `\nJob Description:\n${jdExcerpt}` : ''}`;

  const raw = await generateCompletion(prompt, { temperature: 0.55, max_tokens: 450 });
  return raw.trim().replace(/^["']|["']$/g, '');
}

/**
 * Default ATS form schema used by 1-click AIApply Kit preparation when no custom DOM fields are supplied.
 */
export const DEFAULT_KIT_FIELDS = [
  { id: 'f_fullName', label: 'Full Name', type: 'text', required: true },
  { id: 'f_email', label: 'Email Address', type: 'email', required: true },
  { id: 'f_phone', label: 'Phone Number', type: 'tel', required: true },
  { id: 'f_city', label: 'Current Location', type: 'text', required: true },
  { id: 'f_linkedin', label: 'LinkedIn Profile URL', type: 'url', required: false },
  { id: 'f_experience', label: 'Years of Experience', type: 'text', required: true },
  { id: 'f_notice', label: 'Notice Period', type: 'text', required: true },
  { id: 'f_salary', label: 'Expected Salary', type: 'text', required: false },
  { id: 'f_resume', label: 'Resume / CV (PDF)', type: 'file', required: true },
  {
    id: 'f_whyInterested',
    label: 'Why are you interested in this role and company?',
    type: 'textarea',
    required: true,
  },
  {
    id: 'f_eeo',
    label: 'Voluntary EEO / Gender Disclosure (Optional Legal Attestation)',
    type: 'text',
    required: false,
  },
];

/**
 * Execute the 3-Tier Hybrid Form Filling Plan with Confidence & HITL Gating.
 */
export async function buildFormFillPlan({
  fields = [],
  user = {},
  jobContext = {},
  aiClassifyBatchFn = defaultBatchClassifyFields,
  aiAnswerFn = defaultGenerateAnswer,
}) {
  const profile = buildProfileMap(user);
  const results = [];
  const unknownFields = [];
  const aiErrors = [];

  // Pass 1: Sensitive gate detection & Tier 1 deterministic mapping
  for (const field of fields) {
    const normalizedField = {
      id: field.id || `field_${results.length + 1}`,
      label: field.label || field.name || 'Unnamed Field',
      type: field.type || 'text',
      required: Boolean(field.required),
      options: Array.isArray(field.options) ? field.options : [],
      placeholder: field.placeholder || '',
    };

    if (isSensitiveField(normalizedField.label)) {
      results.push({
        ...normalizedField,
        fieldType: 'sensitiveDisclosure',
        value: '',
        confidence: 1.0,
        tier: 'HITL_GATE',
        source: 'HUMAN_REQUIRED',
        badge: 'amber',
        status: 'NEEDS_REVIEW',
        requiresHumanReview: true,
        canSaveToProfile: false,
        reason: 'Sensitive / EEO / legal disclosure requires explicit human confirmation.',
      });
      continue;
    }

    const det = matchDeterministicField(normalizedField);
    if (det) {
      const value = profile[det.fieldType] || '';
      const missing = !value;
      results.push({
        ...normalizedField,
        fieldType: det.fieldType,
        value,
        confidence: det.confidence,
        tier: 'TIER_1_DETERMINISTIC',
        source: missing ? 'MISSING_PROFILE' : 'PROFILE',
        badge: missing ? 'amber' : 'green',
        status: missing ? 'NEEDS_REVIEW' : 'FILLED',
        requiresHumanReview: missing,
        canSaveToProfile: ALLOWLISTED_PROFILE_SAVE_FIELDS.has(det.fieldType),
        reason: missing
          ? `Missing "${det.fieldType}" in your GoAxonAI profile — fill once and save for reuse.`
          : 'Auto-filled from your verified GoAxonAI profile.',
      });
      continue;
    }

    if (isOpenEndedField(normalizedField)) {
      results.push({
        ...normalizedField,
        fieldType: 'customQuestion',
        _pendingAI: 'ANSWER',
      });
      continue;
    }

    const placeholderIndex = results.length;
    results.push({
      ...normalizedField,
      _pendingAI: 'CLASSIFY',
    });
    unknownFields.push({ ...normalizedField, _resultIndex: placeholderIndex });
  }

  // Pass 2: Tier 2 Batched AI Field Classification
  if (unknownFields.length > 0) {
    let classifiedMap = {};
    try {
      classifiedMap = await aiClassifyBatchFn(unknownFields);
    } catch (err) {
      aiErrors.push({
        stage: 'CLASSIFY_FIELDS',
        message: err?.message || 'AI field classification unavailable',
      });
    }

    for (const item of unknownFields) {
      const cls = classifiedMap[item.id] || { fieldType: 'customQuestion', confidence: 0.4 };
      const isProfileKey = Object.prototype.hasOwnProperty.call(profile, cls.fieldType);

      if (isProfileKey && cls.confidence >= 0.75) {
        const value = profile[cls.fieldType] || '';
        const missing = !value;
        results[item._resultIndex] = {
          id: item.id,
          label: item.label,
          type: item.type,
          required: item.required,
          options: item.options,
          placeholder: item.placeholder,
          fieldType: cls.fieldType,
          value,
          confidence: cls.confidence,
          tier: 'TIER_2_AI_CLASSIFY',
          source: missing ? 'MISSING_PROFILE' : 'PROFILE',
          badge: missing ? 'amber' : 'green',
          status: missing ? 'NEEDS_REVIEW' : 'FILLED',
          requiresHumanReview: missing,
          canSaveToProfile: ALLOWLISTED_PROFILE_SAVE_FIELDS.has(cls.fieldType),
          reason: missing
            ? `Mapped to "${cls.fieldType}", but value is missing in your profile.`
            : `AI mapped label to "${cls.fieldType}" (${Math.round(cls.confidence * 100)}% confidence).`,
        };
      } else {
        results[item._resultIndex] = {
          id: item.id,
          label: item.label,
          type: item.type,
          required: item.required,
          options: item.options,
          placeholder: item.placeholder,
          fieldType: cls.fieldType || 'customQuestion',
          confidence: cls.confidence,
          _pendingAI: 'ANSWER',
        };
      }
    }
  }

  // Pass 3: Tier 3 AI Contextual Answer Generation for open-ended / low-confidence questions
  for (let i = 0; i < results.length; i++) {
    const entry = results[i];
    if (entry._pendingAI !== 'ANSWER') continue;

    let answer = '';
    let needsInput = false;
    let reason = 'AI-drafted response grounded in your profile and JD — review before submitting.';

    try {
      const generated = await aiAnswerFn({
        question: entry.label,
        fieldType: entry.fieldType,
        jobContext,
        profile,
      });
      if (!generated || generated.includes('NEEDS_USER_INPUT')) {
        needsInput = true;
        reason = 'Profile lacks specific details for this question — please enter manually.';
      } else {
        answer = generated;
      }
    } catch (err) {
      needsInput = true;
      reason = `AI answer unavailable (${err?.message || 'service error'}) — please enter manually.`;
      aiErrors.push({ stage: 'ANSWER_QUESTION', fieldId: entry.id, message: err?.message });
    }

    const { _pendingAI, ...clean } = entry;
    results[i] = {
      ...clean,
      value: answer,
      confidence: needsInput ? 0.3 : 0.85,
      tier: 'TIER_3_AI_ANSWER',
      source: needsInput ? 'HUMAN_REQUIRED' : 'AI_GENERATED',
      badge: needsInput ? 'amber' : 'purple',
      status: needsInput ? 'NEEDS_REVIEW' : 'AI_DRAFTED',
      requiresHumanReview: needsInput,
      canSaveToProfile: false,
      reason,
    };
  }

  const stats = {
    total: results.length,
    autoFilled: results.filter((f) => f.badge === 'green').length,
    aiGenerated: results.filter((f) => f.badge === 'purple').length,
    needsReview: results.filter((f) => f.badge === 'amber').length,
    missingProfileKeys: results
      .filter((f) => f.source === 'MISSING_PROFILE')
      .map((f) => f.fieldType),
  };

  return {
    fields: results,
    stats,
    aiErrors,
    humanGates: {
      finalSubmitRequired: true,
      pendingReviewCount: stats.needsReview,
      message:
        stats.needsReview > 0
          ? `${stats.needsReview} field(s) require your review before final submission.`
          : 'All fields are populated. Review your answers and click Submit on the portal.',
    },
    readyForHumanSubmit: stats.needsReview === 0,
  };
}
