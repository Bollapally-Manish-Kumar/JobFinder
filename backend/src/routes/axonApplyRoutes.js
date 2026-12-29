/**
 * AxonApply™ Routes
 * Handles both Chrome extension event tracking and the interactive AxonApply™ Workflow API
 */

import express from 'express';
import { authenticate } from '../middlewares/auth.js';
import { enforceAIQuota } from '../middleware/rbac.js';
import {
  completeAxonApplyWorkflow,
  fillAxonApplyForm,
  getAxonApplyEvents,
  getAxonApplySummary,
  prepareAxonApplyKit,
  runAxonApplyPreflight,
  upsertAxonApplyEvent,
} from '../controllers/axonApplyController.js';

const router = express.Router();

router.use(authenticate);

// Workspace summary (profile readiness, stats, recent history, quick jobs)
router.get('/summary', getAxonApplySummary);

// Interactive AI-Assisted Workflow endpoints
router.post('/prepare-kit', enforceAIQuota, prepareAxonApplyKit);
router.post('/preflight', enforceAIQuota, runAxonApplyPreflight);
router.post('/fill-form', enforceAIQuota, fillAxonApplyForm);
router.post('/complete', completeAxonApplyWorkflow);

// Extension event tracking (idempotent by userId + jobUrl)
router.get('/events', getAxonApplyEvents);
router.post('/events', upsertAxonApplyEvent);

export default router;
