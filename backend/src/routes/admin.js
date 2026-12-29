/**
 * Admin Routes
 * Protected routes for admin operations
 */

import express from 'express';
import { authenticate, requireAdmin } from '../middlewares/auth.js';
import {
  createJobWithAI,
  bulkCreateJobs,
  getAdminJobs,
  deleteJob
} from '../controllers/adminJobController.js';
import { runAllScrapers } from '../scrapers/runAll.js';
import { ingestFromBoardUrl, getIngestionTelemetry } from '../services/jobIngestionEngine.js';
import prisma from '../utils/prisma.js';
import { getScrapingState, runTrackedScrapers } from '../utils/scrapingState.js';

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(requireAdmin);

// =============================================
// SCRAPING STATUS & CONTROL
// =============================================

// Get scraping status
router.get('/scraping/status', async (req, res) => {
  try {
    // Get total jobs count
    const totalJobs = await prisma.job.count();
    
    // Get jobs by source
    const jobsBySource = await prisma.job.groupBy({
      by: ['source'],
      _count: { id: true }
    });
    
    // Get latest job
    const latestJob = await prisma.job.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true, source: true, title: true }
    });
    
    // Get jobs added in last 24 hours
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentJobs = await prisma.job.count({
      where: { createdAt: { gte: last24h } }
    });
    
    // Get jobs added in last 2 hours
    const last2h = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const veryRecentJobs = await prisma.job.count({
      where: { createdAt: { gte: last2h } }
    });
    
    const hoursSinceLastSync = latestJob 
      ? ((Date.now() - latestJob.createdAt.getTime()) / (1000 * 60 * 60)).toFixed(2)
      : 'N/A';

    const scrapingRunState = getScrapingState();
    
    res.json({
      success: true,
      status: {
        totalJobs,
        jobsBySource: jobsBySource.reduce((acc, item) => {
          acc[item.source || 'Unknown'] = item._count.id;
          return acc;
        }, {}),
        latestJob: latestJob ? {
          title: latestJob.title,
          source: latestJob.source,
          addedAt: latestJob.createdAt
        } : null,
        hoursSinceLastSync,
        jobsAddedLast24h: recentJobs,
        jobsAddedLast2h: veryRecentJobs,
        nextScheduledRun: 'Tier-1 ATS + Workday every 4h · Quota APIs daily 06:00 IST',
        serverTime: new Date().toISOString(),
        runState: scrapingRunState,
        engineTelemetry: getIngestionTelemetry()
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get scraping status', message: error.message });
  }
});

// Manually trigger job ingestion (supports mode: 'all' | 'tier1' | 'workday' | 'quota')
router.post('/scraping/trigger', async (req, res) => {
  try {
    const currentState = getScrapingState();
    if (currentState.isRunning) {
      return res.status(409).json({
        success: false,
        error: 'Job ingestion already running',
        status: currentState
      });
    }

    const allowedModes = ['all', 'tier1', 'workday', 'quota'];
    const mode = allowedModes.includes(req.body?.mode) ? req.body.mode : 'all';

    res.json({
      success: true,
      message: `Job ingestion (${mode}) started in background.`,
      mode,
      startedAt: new Date().toISOString()
    });

    runTrackedScrapers(
      () => runAllScrapers({ mode, forceQuota: mode === 'quota' || Boolean(req.body?.forceQuota) }),
      `manual-${mode}`
    )
      .then(({ result }) => {
        console.log(`✅ Manual ingestion (${mode}) completed. Saved ${result?.totalSaved || 0} jobs.`);
      })
      .catch((err) => {
        console.error(`❌ Manual ingestion (${mode}) failed:`, err.message);
      });
  } catch (error) {
    res.status(500).json({ error: 'Failed to trigger job ingestion', message: error.message });
  }
});

// On-demand ATS board ingestion — paste any Greenhouse, Lever, Ashby, SmartRecruiters, or Workday URL
router.post('/ingest-board', async (req, res) => {
  try {
    const { url, companyName } = req.body || {};
    if (!url || typeof url !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Career portal URL is required (Greenhouse, Lever, Ashby, SmartRecruiters, or Workday).'
      });
    }

    const summary = await ingestFromBoardUrl(url, companyName || '');
    res.json({
      success: true,
      message: `Ingested ${summary.saved} new jobs from ${summary.company} (${summary.provider}).`,
      summary
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message || 'Failed to ingest board URL'
    });
  }
});

// =============================================
// JOB MANAGEMENT
// =============================================

// Create a single job with AI auto-fill
router.post('/jobs', createJobWithAI);

// Bulk create jobs
router.post('/jobs/bulk', bulkCreateJobs);

// Get all admin-uploaded jobs
router.get('/jobs', getAdminJobs);

// Delete a job
router.delete('/jobs/:jobId', deleteJob);

// =============================================
// RBAC USER & ROLE MANAGEMENT (ADMIN ONLY)
// =============================================

// Get all users with RBAC role, plan, and usage stats
router.get('/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        plan: true,
        paymentVerified: true,
        aiMatchCount: true,
        createdAt: true
      }
    });

    res.json({
      success: true,
      users,
      count: users.length
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users', message: error.message });
  }
});

// Update a user's RBAC role, plan, or reset AI quota
router.put('/users/:userId/role', async (req, res) => {
  try {
    const { userId } = req.params;
    const { role, plan, resetQuota } = req.body;

    const validRoles = ['USER', 'ADMIN'];
    const validPlans = ['BASIC', 'BASIC_PLUS', 'AI', 'PRO_PLUS', 'ULTIMATE'];

    const data = {};
    if (role && validRoles.includes(role)) data.role = role;
    if (plan && validPlans.includes(plan)) {
      data.plan = plan;
      data.paymentVerified = plan !== 'BASIC';
    }
    if (resetQuota) {
      data.aiMatchCount = 0;
      data.aiMatchResetAt = new Date();
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        plan: true,
        paymentVerified: true,
        aiMatchCount: true,
        createdAt: true
      }
    });

    res.json({
      success: true,
      message: `Updated ${updatedUser.email} to role=${updatedUser.role}, plan=${updatedUser.plan}`,
      user: updatedUser
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update user RBAC role', message: error.message });
  }
});

export default router;
