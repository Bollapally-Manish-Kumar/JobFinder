/**
 * Automated Unit & Live Integration Tests for GoAxonAI AI Module (Tasks/Task1.txt)
 * Verifies:
 *  1. Input validation and explicit AIServiceError propagation (no silent fallback)
 *  2. JSON extraction parser (parseAIJson)
 *  3. Live Groq AI Resume Analysis Prototype (analyzeResumePrototype)
 *  4. Live Groq Job-Description Processing (processJobDescription)
 *  5. Live Groq Job-Resume Matching Prototype (matchResumeWithJD)
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '..', '.env') });
const groqIntegrationSkip = process.env.GROQ_API_KEY?.trim()
  ? false
  : 'GROQ_API_KEY is not configured';

import {
  AIServiceError,
  parseAIJson,
  analyzeResumePrototype,
  processJobDescription,
  matchResumeWithJD
} from '../src/services/aiService.js';

const SAMPLE_RESUME = `
Aniketh Galla
Email: aniketh@example.com | Phone: +91 9876543210 | Hyderabad, India
Summary: Full-Stack Software Engineer with 2 years of experience building React, Node.js, Express, PostgreSQL, and Groq AI applications.
Technical Skills: JavaScript, TypeScript, React, Node.js, Express, PostgreSQL, Prisma, Docker, Git, Python
Experience:
Software Engineer at TechNova (2024 - Present)
- Built AI resume analysis and job-matching REST APIs using Node.js, Express, Prisma, and Groq LLM.
- Designed responsive React + Tailwind CSS interfaces.
Education:
B.Tech in Computer Science (2020 - 2024)
`;

const SAMPLE_JD = `
Role: Full-Stack AI Engineer
We are seeking a Full-Stack Engineer experienced in React, Node.js, Express, PostgreSQL, and LLM API integration (Groq/OpenAI).
Responsibilities:
- Build AI resume analysis and job-resume matching endpoints.
- Optimize PostgreSQL queries using Prisma ORM.
Required Skills: JavaScript, React, Node.js, Express, PostgreSQL, REST APIs.
Preferred Skills: Kubernetes, AWS, Redis.
`;

test('parseAIJson parses valid JSON and strips markdown fences', () => {
  const raw = '```json\n{"atsScore": 88, "skills": ["React", "Node.js"]}\n```';
  const parsed = parseAIJson(raw, 'unit test');
  assert.equal(parsed.atsScore, 88);
  assert.deepEqual(parsed.skills, ['React', 'Node.js']);
});

test('parseAIJson throws AIServiceError on invalid non-JSON text (no silent fallback)', () => {
  assert.throws(
    () => parseAIJson('This is plain text with no JSON at all.', 'unit test'),
    (err) => err instanceof AIServiceError && err.code === 'AI_INVALID_JSON'
  );
});

test('analyzeResumePrototype rejects short/empty resume text with 400 AIServiceError', async () => {
  await assert.rejects(
    () => analyzeResumePrototype('Too short'),
    (err) => err instanceof AIServiceError && err.statusCode === 400 && err.code === 'INVALID_RESUME_INPUT'
  );
});

test('processJobDescription rejects short/empty JD with 400 AIServiceError', async () => {
  await assert.rejects(
    () => processJobDescription('Short JD'),
    (err) => err instanceof AIServiceError && err.statusCode === 400 && err.code === 'INVALID_JD_INPUT'
  );
});

test('analyzeResumePrototype performs live Groq AI resume analysis', { skip: groqIntegrationSkip }, async () => {
  const result = await analyzeResumePrototype(SAMPLE_RESUME);
  assert.equal(typeof result.atsScore, 'number');
  assert.ok(result.atsScore >= 0 && result.atsScore <= 100, 'atsScore must be between 0 and 100');
  assert.ok(Array.isArray(result.profile.technicalSkills), 'technicalSkills must be an array');
  assert.ok(result.profile.technicalSkills.length > 0, 'technicalSkills should not be empty');
  assert.ok(Array.isArray(result.strengths) && result.strengths.length > 0, 'strengths should not be empty');
  assert.ok(Array.isArray(result.recommendations) && result.recommendations.length > 0, 'recommendations should not be empty');
});

test('processJobDescription extracts structured requirements via live Groq AI', { skip: groqIntegrationSkip }, async () => {
  const jdResult = await processJobDescription(SAMPLE_JD);
  assert.equal(typeof jdResult.roleTitle, 'string');
  assert.ok(Array.isArray(jdResult.requiredSkills) && jdResult.requiredSkills.length > 0, 'requiredSkills should be extracted');
  assert.ok(Array.isArray(jdResult.responsibilities), 'responsibilities must be an array');
});

test('matchResumeWithJD computes live Groq JD-to-Resume match score and skill gaps', { skip: groqIntegrationSkip }, async () => {
  const match = await matchResumeWithJD(SAMPLE_RESUME, SAMPLE_JD, {
    jobTitle: 'Full-Stack AI Engineer',
    company: 'GoAxonAI'
  });
  assert.equal(typeof match.matchScore, 'number');
  assert.ok(match.matchScore >= 0 && match.matchScore <= 100, 'matchScore must be 0-100');
  assert.ok(Array.isArray(match.matchedSkills) && match.matchedSkills.length > 0, 'matchedSkills should be non-empty');
  assert.ok(Array.isArray(match.missingSkills), 'missingSkills must be an array');
  assert.ok(Array.isArray(match.recommendations) && match.recommendations.length > 0, 'recommendations should be non-empty');
});
