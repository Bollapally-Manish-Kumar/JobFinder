/**
 * AI Prototype Controller (Tasks/Task1.txt)
 * Exposes endpoints for:
 *  - GET  /api/ai/status             — Health & configuration status of AI module
 *  - POST /api/ai/analyze-resume     — AI Resume Analysis Prototype (text)
 *  - POST /api/ai/analyze-resume-pdf — AI Resume Analysis Prototype (PDF upload)
 *  - POST /api/ai/parse-jd           — Job-Description Processing
 *  - POST /api/ai/match-jd           — Job-Resume Matching Prototype (text)
 *  - POST /api/ai/match-jd-pdf       — Job-Resume Matching Prototype (PDF upload)
 */

import { GROQ_MODEL } from '../utils/groqClient.js';
import { deleteFile } from '../middlewares/upload.js';
import {
  AIServiceError,
  extractTextFromPDF,
  analyzeResumePrototype,
  processJobDescription,
  matchResumeWithJD
} from '../services/aiService.js';

/**
 * Standardized error responder so the frontend can surface the exact error on screen
 */
export const sendAIError = (res, error, fallbackTitle = 'AI request failed') => {
  console.error(`[AI Error] ${fallbackTitle}:`, error);

  if (error instanceof AIServiceError) {
    return res.status(error.statusCode || 502).json({
      success: false,
      error: fallbackTitle,
      message: error.message,
      code: error.code || 'AI_SERVICE_ERROR',
      details: error.details || null
    });
  }

  const status = error?.status || error?.statusCode || 500;
  return res.status(status >= 400 && status < 600 ? status : 500).json({
    success: false,
    error: fallbackTitle,
    message: error?.message || fallbackTitle,
    code: 'UNEXPECTED_AI_ERROR',
    details: null
  });
};

/**
 * GET /api/ai/status
 */
export const getAIStatus = async (req, res) => {
  const configured = Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim());
  res.json({
    success: true,
    configured,
    provider: 'groq',
    model: GROQ_MODEL,
    fallbackEnabled: false,
    endpoints: [
      'GET  /api/ai/status',
      'POST /api/ai/analyze-resume',
      'POST /api/ai/analyze-resume-pdf',
      'POST /api/ai/parse-jd',
      'POST /api/ai/match-jd',
      'POST /api/ai/match-jd-pdf',
      'POST /api/ai/answer-question',
      'POST /api/ai/classify-field'
    ]
  });
};

/**
 * POST /api/ai/analyze-resume
 * Body: { resumeText }
 */
export const analyzeResume = async (req, res) => {
  try {
    const { resumeText } = req.body;
    const analysis = await analyzeResumePrototype(resumeText);

    res.json({
      success: true,
      analysis
    });
  } catch (error) {
    return sendAIError(res, error, 'AI Resume Analysis failed');
  }
};

/**
 * POST /api/ai/analyze-resume-pdf
 * Multipart form-data: resume (PDF file)
 */
export const analyzeResumePDF = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: 'No file uploaded',
      message: 'Please upload a PDF file (max 2MB).',
      code: 'MISSING_PDF_FILE'
    });
  }

  const filePath = req.file.path;
  try {
    const { text, pages } = await extractTextFromPDF(filePath);
    const analysis = await analyzeResumePrototype(text);

    res.json({
      success: true,
      analysis,
      extractedText: text,
      pdfInfo: {
        fileName: req.file.originalname,
        pages,
        textLength: text.length
      }
    });
  } catch (error) {
    return sendAIError(res, error, 'PDF Resume Analysis failed');
  } finally {
    try {
      await deleteFile(filePath);
    } catch (cleanupErr) {
      console.error('[AI PDF] Failed to delete temp PDF:', cleanupErr.message);
    }
  }
};

/**
 * POST /api/ai/parse-jd
 * Body: { jobDescription }
 */
export const parseJobDescription = async (req, res) => {
  try {
    const { jobDescription } = req.body;
    const jdAnalysis = await processJobDescription(jobDescription);

    res.json({
      success: true,
      jdAnalysis
    });
  } catch (error) {
    return sendAIError(res, error, 'Job Description Processing failed');
  }
};

/**
 * POST /api/ai/match-jd
 * Body: { resumeText, jobDescription, jobTitle?, company?, location? }
 */
export const matchResumeToJD = async (req, res) => {
  try {
    const { resumeText, jobDescription, jobTitle, company, location } = req.body;
    const match = await matchResumeWithJD(resumeText, jobDescription, {
      jobTitle,
      company,
      location
    });

    res.json({
      success: true,
      match
    });
  } catch (error) {
    return sendAIError(res, error, 'JD-Resume Matching failed');
  }
};

/**
 * POST /api/ai/match-jd-pdf
 * Multipart form-data: resume (PDF file), jobDescription, jobTitle?, company?
 */
export const matchResumePDFToJD = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: 'No file uploaded',
      message: 'Please upload a resume PDF file (max 2MB).',
      code: 'MISSING_PDF_FILE'
    });
  }

  const filePath = req.file.path;
  try {
    const { jobDescription, jobTitle, company, location } = req.body;
    const { text, pages } = await extractTextFromPDF(filePath);
    const match = await matchResumeWithJD(text, jobDescription, {
      jobTitle,
      company,
      location
    });

    res.json({
      success: true,
      match,
      extractedText: text,
      pdfInfo: {
        fileName: req.file.originalname,
        pages,
        textLength: text.length
      }
    });
  } catch (error) {
    return sendAIError(res, error, 'PDF JD-Resume Matching failed');
  } finally {
    try {
      await deleteFile(filePath);
    } catch (cleanupErr) {
      console.error('[AI PDF] Failed to delete temp PDF:', cleanupErr.message);
    }
  }
};

export default {
  getAIStatus,
  analyzeResume,
  analyzeResumePDF,
  parseJobDescription,
  matchResumeToJD,
  matchResumePDFToJD
};
