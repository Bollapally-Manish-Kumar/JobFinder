/**
 * AxonApply™ Controller
 * Handles extension-based apply tracking AND the full AI-Assisted AxonApply™ Workflow:
 *  - GET  /api/axon-apply/summary    — Profile readiness, stats, recent events, saved/recent jobs
 *  - POST /api/axon-apply/preflight  — Portal detection, duplicate check, JD + Resume AI fit, Skip Logic
 *  - POST /api/axon-apply/fill-form  — 3-Tier Hybrid form filling + HITL confidence gating
 *  - POST /api/axon-apply/complete   — Human-confirmed submit sync + optional profile field write-back
 *  - GET  /api/axon-apply/events     — Extension event history
 *  - POST /api/axon-apply/events     — Extension event upsert
 */

import prisma from '../utils/prisma.js';
import { processJobDescription, matchResumeWithJD } from '../services/aiService.js';
import {
  ALLOWLISTED_PROFILE_SAVE_FIELDS,
  DEFAULT_KIT_FIELDS,
  buildFormFillPlan,
  computeProfileReadiness,
  detectPortal,
  evaluateSkipLogic,
  generateTailoredCoverLetter,
  normalizeJobUrl,
} from '../services/axonApplyWorkflowService.js';

const VALID_STATUSES = ['APPLIED', 'SKIPPED', 'PENDING'];
const VALID_DECISIONS = ['APPLY', 'SKIP', 'ASK_USER'];

/**
 * Get AxonApply events for current user
 * GET /api/axon-apply/events
 */
export const getAxonApplyEvents = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status, limit = 100 } = req.query;

    const where = { userId };
    if (status && VALID_STATUSES.includes(status.toUpperCase())) {
      where.status = status.toUpperCase();
    }

    const events = await prisma.axonApplyEvent.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      take: Math.min(Number(limit) || 100, 500),
    });

    res.json({ success: true, events });
  } catch (error) {
    console.error('Get AxonApply events error:', error);
    res.status(500).json({ error: 'Failed to fetch AxonApply events' });
  }
};

/**
 * Log or update an AxonApply event (idempotent by userId + jobUrl)
 * POST /api/axon-apply/events
 */
export const upsertAxonApplyEvent = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      jobTitle,
      company,
      platform,
      jobUrl,
      resumeVersion,
      status = 'PENDING',
      decision,
      reasonCodes,
      notes,
    } = req.body;

    if (!jobTitle || !company || !platform || !jobUrl) {
      return res.status(400).json({
        error: 'jobTitle, company, platform, and jobUrl are required',
      });
    }

    const canonicalUrl = normalizeJobUrl(jobUrl);
    if (!canonicalUrl) {
      return res.status(400).json({
        error: 'jobUrl must be a valid http(s) URL',
      });
    }

    const normalizedStatus = status.toUpperCase();
    if (!VALID_STATUSES.includes(normalizedStatus)) {
      return res.status(400).json({
        error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    let normalizedDecision = decision;
    if (decision) {
      normalizedDecision = decision.toUpperCase();
      if (!VALID_DECISIONS.includes(normalizedDecision)) {
        return res.status(400).json({
          error: `Invalid decision. Must be one of: ${VALID_DECISIONS.join(', ')}`,
        });
      }
    }

    const event = await prisma.axonApplyEvent.upsert({
      where: { userId_jobUrl: { userId, jobUrl: canonicalUrl } },
      update: {
        jobTitle,
        company,
        platform,
        resumeVersion,
        status: normalizedStatus,
        decision: normalizedDecision,
        reasonCodes,
        notes,
        appliedAt: normalizedStatus === 'APPLIED' ? new Date() : undefined,
      },
      create: {
        userId,
        jobTitle,
        company,
        platform,
        jobUrl: canonicalUrl,
        resumeVersion,
        status: normalizedStatus,
        decision: normalizedDecision,
        reasonCodes,
        notes,
        appliedAt: normalizedStatus === 'APPLIED' ? new Date() : undefined,
      },
    });

    res.status(201).json({
      success: true,
      message: 'AxonApply event logged',
      event,
    });
  } catch (error) {
    console.error('Upsert AxonApply event error:', error);
    res.status(500).json({ error: 'Failed to log AxonApply event' });
  }
};

/**
 * Get AxonApply™ workspace summary (profile readiness, apply stats, history, quick-launch jobs)
 * GET /api/axon-apply/summary
 */
export const getAxonApplySummary = async (req, res) => {
  try {
    const userId = req.user.id;

    const [user, events, savedJobs, recentJobs] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.axonApplyEvent.findMany({
        where: { userId },
        orderBy: { updatedAt: 'desc' },
        take: 30,
      }),
      prisma.savedJob.findMany({
        where: { userId },
        include: { job: true },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.job.findMany({
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
    ]);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const profileReadiness = computeProfileReadiness(user);
    const stats = {
      total: events.length,
      applied: events.filter((e) => e.status === 'APPLIED').length,
      pending: events.filter((e) => e.status === 'PENDING').length,
      skipped: events.filter((e) => e.status === 'SKIPPED').length,
    };

    const eventByUrl = new Map(events.map((e) => [e.jobUrl, e]));

    // Merge saved jobs first, then recent jobs without duplicates, annotated with queue status
    const seenIds = new Set();
    const quickJobs = [];
    for (const s of savedJobs) {
      if (s.job && !seenIds.has(s.job.id)) {
        seenIds.add(s.job.id);
        const canonical = normalizeJobUrl(s.job.url) || s.job.url;
        const ev = eventByUrl.get(canonical);
        quickJobs.push({
          id: s.job.id,
          title: s.job.title,
          company: s.job.company,
          location: s.job.location,
          salary: s.job.salary || null,
          type: s.job.type || null,
          url: s.job.url,
          description: s.job.description || '',
          source: s.job.source,
          saved: true,
          queueStatus: ev?.status || 'QUEUED',
          portal: detectPortal(s.job.url),
        });
      }
    }
    for (const j of recentJobs) {
      if (!seenIds.has(j.id) && quickJobs.length < 24) {
        seenIds.add(j.id);
        const canonical = normalizeJobUrl(j.url) || j.url;
        const ev = eventByUrl.get(canonical);
        quickJobs.push({
          id: j.id,
          title: j.title,
          company: j.company,
          location: j.location,
          salary: j.salary || null,
          type: j.type || null,
          url: j.url,
          description: j.description || '',
          source: j.source,
          saved: false,
          queueStatus: ev?.status || 'QUEUED',
          portal: detectPortal(j.url),
        });
      }
    }

    res.json({
      success: true,
      profileReadiness,
      stats,
      events,
      quickJobs,
    });
  } catch (error) {
    console.error('Get AxonApply summary error:', error);
    res.status(500).json({ error: 'Failed to load AxonApply summary' });
  }
};

/**
 * One-Click AIApply-style Application Kit Generator
 * Combines Pre-Flight (JD match + Skip Logic) + Tailored Cover Letter + 3-Tier Hybrid Form Fill in one call.
 * POST /api/axon-apply/prepare-kit
 */
export const prepareAxonApplyKit = async (req, res) => {
  try {
    const userId = req.user.id;
    let { jobId, jobTitle, company, jobUrl, location, jobDescription, fields } = req.body;

    if (jobId) {
      const dbJob = await prisma.job.findUnique({ where: { id: jobId } });
      if (dbJob) {
        jobTitle = jobTitle || dbJob.title;
        company = company || dbJob.company;
        jobUrl = jobUrl || dbJob.url;
        location = location || dbJob.location;
        jobDescription = jobDescription || dbJob.description || '';
      }
    }

    if (!jobTitle || !company || !jobUrl) {
      return res.status(400).json({
        error: 'jobTitle, company, and jobUrl are required to prepare an application kit',
      });
    }

    const canonicalUrl = normalizeJobUrl(jobUrl);
    if (!canonicalUrl) {
      return res.status(400).json({ error: 'Please provide a valid http(s) job URL' });
    }

    const [user, existingEvent] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.axonApplyEvent.findUnique({
        where: { userId_jobUrl: { userId, jobUrl: canonicalUrl } },
      }),
    ]);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const portal = detectPortal(canonicalUrl);
    const profileReadiness = computeProfileReadiness(user);
    const trimmedJD = (jobDescription || '').trim();
    const jobContext = {
      title: jobTitle,
      company,
      location: location || '',
      description: trimmedJD,
    };

    const aiWarnings = [];

    // Run JD/Resume Match, Tailored Cover Letter, and 3-Tier Form Fill in parallel for fast AIApply UX
    const [matchOutcome, coverLetterOutcome, formPlan] = await Promise.all([
      (async () => {
        if (trimmedJD.length < 30) return { jdAnalysis: null, matchResult: null };
        try {
          if (user.resumeText && user.resumeText.trim().length >= 50) {
            const matchResult = await matchResumeWithJD(user.resumeText, trimmedJD, {
              jobTitle,
              company,
              location,
            });
            return { jdAnalysis: matchResult.jdAnalysis || null, matchResult };
          }
          const jdAnalysis = await processJobDescription(trimmedJD);
          return { jdAnalysis, matchResult: null };
        } catch (err) {
          aiWarnings.push({ stage: 'MATCH_JD', message: err?.message || 'JD matching unavailable' });
          return { jdAnalysis: null, matchResult: null };
        }
      })(),
      (async () => {
        try {
          return await generateTailoredCoverLetter({ user, jobContext });
        } catch (err) {
          aiWarnings.push({ stage: 'COVER_LETTER', message: err?.message || 'Cover letter generation unavailable' });
          return '';
        }
      })(),
      buildFormFillPlan({
        fields: Array.isArray(fields) && fields.length > 0 ? fields : DEFAULT_KIT_FIELDS,
        user,
        jobContext,
      }),
    ]);

    const skipDecision = evaluateSkipLogic({
      jobDescription: trimmedJD,
      portal,
      matchResult: matchOutcome.matchResult,
      existingEvent,
      profileReadiness,
    });

    const resumeRecommendation = user.resumeText
      ? {
          selectedVersion: 'Primary Uploaded Resume (PDF)',
          uploadedAt: user.resumeUploadedAt,
          tailorSuggested: Boolean(matchOutcome.matchResult && matchOutcome.matchResult.matchScore < 75),
          matchScore: matchOutcome.matchResult?.matchScore ?? null,
        }
      : {
          selectedVersion: null,
          uploadedAt: null,
          tailorSuggested: true,
          matchScore: null,
        };

    const nextStatus =
      existingEvent?.status === 'APPLIED'
        ? 'APPLIED'
        : skipDecision.decision === 'SKIP'
        ? 'SKIPPED'
        : 'PENDING';

    const event = await prisma.axonApplyEvent.upsert({
      where: { userId_jobUrl: { userId, jobUrl: canonicalUrl } },
      update: {
        jobTitle,
        company,
        platform: portal.platform,
        resumeVersion: resumeRecommendation.selectedVersion,
        status: nextStatus,
        decision: skipDecision.decision,
        reasonCodes: skipDecision.reasonCodes,
      },
      create: {
        userId,
        jobTitle,
        company,
        platform: portal.platform,
        jobUrl: canonicalUrl,
        resumeVersion: resumeRecommendation.selectedVersion,
        status: nextStatus,
        decision: skipDecision.decision,
        reasonCodes: skipDecision.reasonCodes,
      },
    });

    res.json({
      success: true,
      job: {
        id: jobId || null,
        title: jobTitle,
        company,
        location: location || '',
        url: canonicalUrl,
        description: trimmedJD,
      },
      portal,
      profileReadiness,
      jdAnalysis: matchOutcome.jdAnalysis,
      matchResult: matchOutcome.matchResult,
      skipDecision,
      resumeRecommendation,
      coverLetter: coverLetterOutcome,
      formPlan,
      event,
      aiWarnings,
    });
  } catch (error) {
    console.error('AxonApply prepare-kit error:', error);
    res.status(500).json({ error: 'Failed to prepare AxonApply application kit' });
  }
};

/**
 * Run AxonApply™ Pre-Flight Analysis (Steps 2-5 of workflow)
 * POST /api/axon-apply/preflight
 */
export const runAxonApplyPreflight = async (req, res) => {
  try {
    const userId = req.user.id;
    let { jobId, jobTitle, company, jobUrl, location, jobDescription } = req.body;

    // Optionally hydrate from DB Job if jobId is supplied
    if (jobId) {
      const dbJob = await prisma.job.findUnique({ where: { id: jobId } });
      if (dbJob) {
        jobTitle = jobTitle || dbJob.title;
        company = company || dbJob.company;
        jobUrl = jobUrl || dbJob.url;
        location = location || dbJob.location;
        jobDescription = jobDescription || dbJob.description || '';
      }
    }

    if (!jobTitle || !company || !jobUrl) {
      return res.status(400).json({
        error: 'jobTitle, company, and jobUrl are required for pre-flight analysis',
      });
    }

    const canonicalUrl = normalizeJobUrl(jobUrl);
    if (!canonicalUrl) {
      return res.status(400).json({
        error: 'Please provide a valid http(s) job URL',
      });
    }

    const [user, existingEvent] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.axonApplyEvent.findUnique({
        where: { userId_jobUrl: { userId, jobUrl: canonicalUrl } },
      }),
    ]);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const portal = detectPortal(canonicalUrl);
    const profileReadiness = computeProfileReadiness(user);

    let jdAnalysis = null;
    let matchResult = null;
    let aiWarning = null;

    const trimmedJD = (jobDescription || '').trim();
    if (trimmedJD.length >= 30) {
      try {
        if (user.resumeText && user.resumeText.trim().length >= 50) {
          matchResult = await matchResumeWithJD(user.resumeText, trimmedJD, {
            jobTitle,
            company,
            location,
          });
          jdAnalysis = matchResult.jdAnalysis || null;
        } else {
          jdAnalysis = await processJobDescription(trimmedJD);
        }
      } catch (aiErr) {
        aiWarning = {
          code: aiErr.code || 'AI_PREFLIGHT_ERROR',
          message: aiErr.message || 'AI JD analysis temporarily unavailable.',
        };
      }
    }

    const skipDecision = evaluateSkipLogic({
      jobDescription: trimmedJD,
      portal,
      matchResult,
      existingEvent,
      profileReadiness,
    });

    const resumeRecommendation = user.resumeText
      ? {
          selectedVersion: 'Primary Uploaded Resume (PDF)',
          uploadedAt: user.resumeUploadedAt,
          tailorSuggested: Boolean(matchResult && matchResult.matchScore < 75),
          matchScore: matchResult?.matchScore ?? null,
        }
      : {
          selectedVersion: null,
          uploadedAt: null,
          tailorSuggested: true,
          matchScore: null,
        };

    // Upsert initial workflow event (never overwrite an already APPLIED status)
    const nextStatus =
      existingEvent?.status === 'APPLIED'
        ? 'APPLIED'
        : skipDecision.decision === 'SKIP'
        ? 'SKIPPED'
        : 'PENDING';

    const event = await prisma.axonApplyEvent.upsert({
      where: { userId_jobUrl: { userId, jobUrl: canonicalUrl } },
      update: {
        jobTitle,
        company,
        platform: portal.platform,
        resumeVersion: resumeRecommendation.selectedVersion,
        status: nextStatus,
        decision: skipDecision.decision,
        reasonCodes: skipDecision.reasonCodes,
      },
      create: {
        userId,
        jobTitle,
        company,
        platform: portal.platform,
        jobUrl: canonicalUrl,
        resumeVersion: resumeRecommendation.selectedVersion,
        status: nextStatus,
        decision: skipDecision.decision,
        reasonCodes: skipDecision.reasonCodes,
      },
    });

    res.json({
      success: true,
      canonicalUrl,
      portal,
      profileReadiness,
      jdAnalysis,
      matchResult,
      skipDecision,
      resumeRecommendation,
      event,
      aiWarning,
    });
  } catch (error) {
    console.error('AxonApply preflight error:', error);
    res.status(500).json({ error: 'Failed to run AxonApply pre-flight analysis' });
  }
};

/**
 * Run 3-Tier Hybrid Form Filling Plan (Steps 7-8 of workflow)
 * POST /api/axon-apply/fill-form
 */
export const fillAxonApplyForm = async (req, res) => {
  try {
    const userId = req.user.id;
    const { jobContext = {}, fields } = req.body;

    if (!Array.isArray(fields) || fields.length === 0) {
      return res.status(400).json({
        error: 'fields array (non-empty) is required',
      });
    }

    if (fields.length > 50) {
      return res.status(400).json({
        error: 'A maximum of 50 form fields can be processed per request',
      });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const plan = await buildFormFillPlan({
      fields,
      user,
      jobContext,
    });

    res.json({
      success: true,
      ...plan,
    });
  } catch (error) {
    console.error('AxonApply fill-form error:', error);
    res.status(500).json({ error: 'Failed to generate form fill plan' });
  }
};

/**
 * Finalize Human-Confirmed Submission & Sync Profile / MyApplications (Step 10)
 * POST /api/axon-apply/complete
 */
export const completeAxonApplyWorkflow = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      jobId,
      jobTitle,
      company,
      platform,
      jobUrl,
      resumeVersion = 'Primary Uploaded Resume (PDF)',
      decision = 'APPLY',
      reasonCodes = [],
      notes = '',
      saveProfileFields = {},
    } = req.body;

    if (!jobTitle || !company || !jobUrl) {
      return res.status(400).json({
        error: 'jobTitle, company, and jobUrl are required',
      });
    }

    const canonicalUrl = normalizeJobUrl(jobUrl);
    if (!canonicalUrl) {
      return res.status(400).json({ error: 'Invalid http(s) jobUrl' });
    }

    const resolvedPlatform = platform || detectPortal(canonicalUrl).platform;

    // Persist any newly answered allowlisted profile fields back to User profile
    const profileUpdate = {};
    if (saveProfileFields && typeof saveProfileFields === 'object') {
      for (const [key, val] of Object.entries(saveProfileFields)) {
        if (!ALLOWLISTED_PROFILE_SAVE_FIELDS.has(key)) continue;
        if (val === undefined || val === null || String(val).trim() === '') continue;

        if (key === 'experienceYears' || key === 'graduationYear') {
          const num = parseInt(String(val), 10);
          if (Number.isFinite(num)) profileUpdate[key] = num;
        } else if (key === 'willingToRelocate') {
          profileUpdate[key] = /^(true|yes|1)$/i.test(String(val).trim());
        } else {
          profileUpdate[key] = String(val).trim();
        }
      }
    }

    let savedProfileKeys = [];
    if (Object.keys(profileUpdate).length > 0) {
      await prisma.user.update({
        where: { id: userId },
        data: profileUpdate,
      });
      savedProfileKeys = Object.keys(profileUpdate);
    }

    // Upsert AxonApplyEvent as APPLIED
    const event = await prisma.axonApplyEvent.upsert({
      where: { userId_jobUrl: { userId, jobUrl: canonicalUrl } },
      update: {
        jobTitle,
        company,
        platform: resolvedPlatform,
        resumeVersion,
        status: 'APPLIED',
        decision: VALID_DECISIONS.includes(String(decision).toUpperCase())
          ? String(decision).toUpperCase()
          : 'APPLY',
        reasonCodes,
        notes,
        appliedAt: new Date(),
      },
      create: {
        userId,
        jobTitle,
        company,
        platform: resolvedPlatform,
        jobUrl: canonicalUrl,
        resumeVersion,
        status: 'APPLIED',
        decision: VALID_DECISIONS.includes(String(decision).toUpperCase())
          ? String(decision).toUpperCase()
          : 'APPLY',
        reasonCodes,
        notes,
        appliedAt: new Date(),
      },
    });

    // If linked to an in-app DB Job, also sync into JobApplication ("My Applications")
    let syncedApplication = null;
    if (jobId) {
      const dbJob = await prisma.job.findUnique({ where: { id: jobId } });
      if (dbJob) {
        syncedApplication = await prisma.jobApplication.upsert({
          where: { userId_jobId: { userId, jobId } },
          update: {
            status: 'APPLIED',
            notes: notes || `Applied via AxonApply™ (${resolvedPlatform})`,
          },
          create: {
            userId,
            jobId,
            status: 'APPLIED',
            notes: notes || `Applied via AxonApply™ (${resolvedPlatform})`,
          },
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Application logged and synced to GoAxonAI',
      event,
      syncedApplication,
      savedProfileKeys,
    });
  } catch (error) {
    console.error('Complete AxonApply workflow error:', error);
    res.status(500).json({ error: 'Failed to finalize AxonApply workflow' });
  }
};
