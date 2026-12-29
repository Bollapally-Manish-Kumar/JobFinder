/**
 * AI Job Match Routes
 * Unlocked for all authenticated users
 */

import express from 'express';
import { analyzeResumeMatch, checkAccess } from '../controllers/aiMatchController.js';
import { uploadAndAnalyzePDF, getUploadInfo } from '../controllers/pdfResumeController.js';
import { authenticate } from '../middlewares/auth.js';
import { enforceAIQuota } from '../middleware/rbac.js';
import { uploadPDF, handleUploadError } from '../middlewares/upload.js';

const router = express.Router();

// All routes require authentication (unlocked for all logged-in users)
router.use(authenticate);

// Check if user has access to AI Match feature
router.get('/check-access', checkAccess);

// Get upload info (supported types, max size)
router.get('/upload-info', getUploadInfo);

// Analyze resume text and match with database jobs
router.post('/analyze', enforceAIQuota, analyzeResumeMatch);

// Upload PDF resume and match with database jobs
router.post(
  '/upload-pdf',
  enforceAIQuota,
  uploadPDF.single('resume'),
  handleUploadError,
  uploadAndAnalyzePDF
);

export default router;
