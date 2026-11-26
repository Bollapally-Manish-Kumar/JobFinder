/**
 * PDF Resume Controller
 * Handles PDF upload, text extraction, and AI database job matching.
 * No silent fallback — surfaces errors directly to the client.
 */

import prisma from '../utils/prisma.js';
import { GROQ_MODEL } from '../utils/groqClient.js';
import { asyncHandler } from '../middlewares/errorHandler.js';
import { deleteFile } from '../middlewares/upload.js';
import { extractTextFromPDF, matchResumeWithDatabaseJobs } from '../services/aiService.js';
import { sendAIError } from './aiPrototypeController.js';

/**
 * Upload PDF and analyze for database job matching
 * POST /api/ai-match/upload-pdf
 */
export const uploadAndAnalyzePDF = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: 'No file uploaded',
      message: 'Please upload a PDF file (max 2MB)',
      code: 'MISSING_PDF_FILE'
    });
  }

  const filePath = req.file.path;
  console.log(`[PDF] 📄 Processing: ${req.file.originalname}`);

  try {
    const { text, pages } = await extractTextFromPDF(filePath);
    console.log(`[PDF] ✅ Extracted ${text.length} chars from ${pages} pages`);

    const jobs = await prisma.job.findMany({
      take: 100,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        company: true,
        location: true,
        description: true,
        url: true,
        source: true,
        salary: true,
        type: true,
        category: true,
        isRemote: true,
        isIndiaEligible: true,
        postedAt: true
      }
    });

    console.log(`[PDF] 🤖 Analyzing with Groq (${GROQ_MODEL})...`);
    const { resumeProfile, matches } = await matchResumeWithDatabaseJobs(text, jobs);

    res.json({
      success: true,
      resumeProfile,
      matches,
      analyzedJobs: jobs.length,
      extractedText: text,
      pdfInfo: {
        pages,
        textLength: text.length
      }
    });
  } catch (error) {
    return sendAIError(res, error, 'PDF Database Job Matching failed');
  } finally {
    try {
      await deleteFile(filePath);
      console.log('[PDF] 🗑️ Temp file deleted');
    } catch (e) {
      console.error('[PDF] Failed to delete temp file:', e.message);
    }
  }
});

/**
 * Get supported file types info
 * GET /api/ai-match/upload-info
 */
export const getUploadInfo = asyncHandler(async (req, res) => {
  res.json({
    supportedTypes: ['application/pdf'],
    maxSize: '2MB',
    maxSizeBytes: 2 * 1024 * 1024,
    tips: [
      'Upload a text-based PDF (not scanned images)',
      'Include your skills, experience, and education',
      'Keep resume under 3 pages for best results'
    ]
  });
});

export default {
  uploadAndAnalyzePDF,
  getUploadInfo
};
