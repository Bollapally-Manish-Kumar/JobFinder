/**
 * AI Routes - Groq-powered endpoints for GoAxonAI (Tasks/Task1.txt)
 * Unlocked for all authenticated users.
 *
 * GET  /api/ai/status             — Check AI configuration status
 * POST /api/ai/analyze-resume     — AI Resume Analysis Prototype (text)
 * POST /api/ai/analyze-resume-pdf — AI Resume Analysis Prototype (PDF upload)
 * POST /api/ai/parse-jd           — Job-Description Processing
 * POST /api/ai/match-jd           — Direct JD ↔ Resume Matching Prototype (text)
 * POST /api/ai/match-jd-pdf       — Direct JD ↔ Resume Matching Prototype (PDF upload)
 * POST /api/ai/answer-question    — Generate human-like answer for AxonApply
 * POST /api/ai/classify-field     — Classify an unknown form field for AxonApply
 */

import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import { enforceAIQuota, requirePermission, PERMISSIONS } from '../middleware/rbac.js';
import { uploadPDF, handleUploadError } from '../middlewares/upload.js';
import { answerQuestion, classifyField } from '../controllers/aiQuestionController.js';
import {
  getAIStatus,
  analyzeResume,
  analyzeResumePDF,
  parseJobDescription,
  matchResumeToJD,
  matchResumePDFToJD
} from '../controllers/aiPrototypeController.js';

const router = Router();

// All AI routes require authentication (unlocked for all logged-in users)
router.use(authenticate);

// Status check
router.get('/status', getAIStatus);

// Task 1: AI Resume Analysis Prototype (RBAC permission + quota check)
router.post('/analyze-resume', requirePermission(PERMISSIONS.AI_RESUME_ANALYZE), enforceAIQuota, analyzeResume);
router.post(
  '/analyze-resume-pdf',
  requirePermission(PERMISSIONS.AI_RESUME_ANALYZE),
  enforceAIQuota,
  uploadPDF.single('resume'),
  handleUploadError,
  analyzeResumePDF
);

// Task 1: Job-Description Processing & JD-Resume Matching Prototype (RBAC permission + quota check)
router.post('/parse-jd', requirePermission(PERMISSIONS.AI_JD_MATCH), enforceAIQuota, parseJobDescription);
router.post('/match-jd', requirePermission(PERMISSIONS.AI_JD_MATCH), enforceAIQuota, matchResumeToJD);
router.post(
  '/match-jd-pdf',
  requirePermission(PERMISSIONS.AI_JD_MATCH),
  enforceAIQuota,
  uploadPDF.single('resume'),
  handleUploadError,
  matchResumePDFToJD
);

// AxonApply form helper endpoints
router.post('/answer-question', enforceAIQuota, answerQuestion);
router.post('/classify-field', enforceAIQuota, classifyField);

export default router;
