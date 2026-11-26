/**
 * AI Job Match Controller
 * Uses Groq API via aiService to analyze resume and match with database jobs.
 * No silent fallback — surfaces errors clearly to the client.
 */

import prisma from '../utils/prisma.js';
import { GROQ_MODEL } from '../utils/groqClient.js';
import { matchResumeWithDatabaseJobs } from '../services/aiService.js';
import { sendAIError } from './aiPrototypeController.js';

/**
 * Analyze resume and match with top jobs from database
 * POST /api/ai-match/analyze
 */
export const analyzeResumeMatch = async (req, res) => {
  try {
    const { resumeText } = req.body;

    console.log(`[AI Match] 🚀 Starting database job match using Groq (${GROQ_MODEL})...`);

    // Fetch jobs from database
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
        isRemote: true,
        isIndiaEligible: true,
        postedAt: true
      }
    });

    const { resumeProfile, matches } = await matchResumeWithDatabaseJobs(resumeText, jobs);

    if (jobs.length === 0) {
      return res.json({
        success: true,
        resumeProfile,
        matches: [],
        analyzedJobs: 0,
        message: 'No jobs currently in the database to compare against. Use the JD ↔ Resume Matcher tab to match against any custom Job Description!'
      });
    }

    console.log(`[AI Match] ✅ Found ${matches.length} matches across ${jobs.length} jobs`);

    res.json({
      success: true,
      resumeProfile,
      matches,
      analyzedJobs: jobs.length
    });
  } catch (error) {
    return sendAIError(res, error, 'Database Job Matching failed');
  }
};

/**
 * Check if user has access to AI Match feature
 * Unlocked for all logged-in users!
 * GET /api/ai-match/check-access
 */
export const checkAccess = async (req, res) => {
  try {
    const user = req.user;

    res.json({
      hasAccess: true,
      plan: user?.plan || 'BASIC',
      isAdmin: user?.role === 'ADMIN',
      paymentVerified: Boolean(user?.paymentVerified)
    });
  } catch (error) {
    console.error('[AI Match] Check access error:', error);
    res.status(500).json({ error: 'Failed to check access' });
  }
};
