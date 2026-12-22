import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFormFillPlan,
  computeProfileReadiness,
  detectPortal,
  evaluateSkipLogic,
  normalizeJobUrl,
} from '../src/services/axonApplyWorkflowService.js';

test('normalizeJobUrl strips tracking params and rejects non-http URLs', () => {
  const cleaned = normalizeJobUrl(
    'https://boards.greenhouse.io/acme/jobs/12345/?utm_source=linkedin&gh_src=abc#apply'
  );
  assert.equal(cleaned, 'https://boards.greenhouse.io/acme/jobs/12345');
  assert.equal(normalizeJobUrl('javascript:alert(1)'), null);
  assert.equal(normalizeJobUrl('not-a-url'), null);
});

test('detectPortal classifies Tier 1, Tier 2, Tier 3, and generic career pages', () => {
  assert.equal(detectPortal('https://boards.greenhouse.io/stripe/jobs/1').tier, 1);
  assert.equal(detectPortal('https://boards.greenhouse.io/stripe/jobs/1').mode, 'FULL');

  assert.equal(detectPortal('https://company.myworkdayjobs.com/en-US/Careers/job/1').tier, 2);
  assert.equal(detectPortal('https://company.myworkdayjobs.com/en-US/Careers/job/1').mode, 'PARTIAL');

  assert.equal(detectPortal('https://www.linkedin.com/jobs/view/12345').tier, 3);
  assert.equal(detectPortal('https://www.linkedin.com/jobs/view/12345').mode, 'ASSIST');

  assert.equal(detectPortal('https://careers.example.com/roles/eng').platform, 'Company Career Page');
});

test('computeProfileReadiness scores profile fields and identifies missing items', () => {
  const ready = computeProfileReadiness({
    name: 'Aniketh Galla',
    email: 'aniketh@example.com',
    phone: '+91 9876543210',
    city: 'Hyderabad',
    linkedin: 'https://linkedin.com/in/aniketh',
    skills: 'React, Node.js',
    experienceYears: 2,
    noticePeriod: 'Immediate',
    expectedSalary: '15 LPA',
    resumeText: 'Experienced full-stack engineer with React and Node.js...',
  });
  assert.equal(ready.score, 100);
  assert.equal(ready.isReady, true);
  assert.equal(ready.missingFields.length, 0);

  const sparse = computeProfileReadiness({ email: 'a@b.com' });
  assert.equal(sparse.isReady, false);
  assert.equal(sparse.hasResume, false);
  assert.ok(sparse.missingFields.some((f) => f.key === 'resumeText'));
});

test('evaluateSkipLogic detects duplicates, scam signals, and borderline matches', () => {
  const dup = evaluateSkipLogic({
    jobDescription: 'Great software role',
    portal: detectPortal('https://boards.greenhouse.io/acme/jobs/1'),
    existingEvent: { status: 'APPLIED' },
    profileReadiness: { hasResume: true },
  });
  assert.equal(dup.decision, 'SKIP');
  assert.ok(dup.reasonCodes.includes('DUPLICATE_APPLICATION'));

  const scam = evaluateSkipLogic({
    jobDescription: 'Please pay a small registration fee to apply immediately.',
    portal: detectPortal('https://careers.example.com/job/1'),
    profileReadiness: { hasResume: true },
  });
  assert.equal(scam.decision, 'SKIP');
  assert.ok(scam.reasonCodes.includes('SCAM_OR_PAID_SIGNAL'));

  const lowMatch = evaluateSkipLogic({
    jobDescription: 'Senior Principal Kernel Engineer with 15 years C experience',
    portal: detectPortal('https://www.linkedin.com/jobs/view/99'),
    matchResult: { matchScore: 32, experienceAlignment: 'UNDERQUALIFIED' },
    profileReadiness: { hasResume: true },
  });
  assert.equal(lowMatch.decision, 'ASK_USER');
  assert.ok(lowMatch.reasonCodes.includes('LOW_MATCH_SCORE'));
  assert.ok(lowMatch.reasonCodes.includes('EXPERIENCE_GAP'));
  assert.ok(lowMatch.reasonCodes.includes('PORTAL_ASSIST_MODE'));
});

test('buildFormFillPlan runs 3-tier hybrid filling and enforces HITL gates', async () => {
  const plan = await buildFormFillPlan({
    user: {
      name: 'Aniketh Galla',
      email: 'aniketh@example.com',
      phone: '+91 9876543210',
      city: 'Bengaluru',
      skills: 'React, Node.js, PostgreSQL',
      resumeText: 'Full-stack engineer resume text...',
    },
    jobContext: {
      title: 'Full-Stack Engineer',
      company: 'GoAxonAI',
      description: 'Build React and Node.js AI tools.',
    },
    fields: [
      { id: 'f1', label: 'Full Name', type: 'text', required: true },
      { id: 'f2', label: 'Notice Period', type: 'text', required: true },
      { id: 'f3', label: 'Total Industry Tenure', type: 'text', required: false },
      { id: 'f4', label: 'Why are you interested in this role?', type: 'textarea', required: true },
      { id: 'f5', label: 'Voluntary Gender Disclosure', type: 'text', required: false },
    ],
    aiClassifyBatchFn: async () => ({
      f3: { fieldType: 'experienceYears', confidence: 0.9 },
    }),
    aiAnswerFn: async () => 'I am excited to build AI-powered web tools at GoAxonAI using React and Node.js.',
  });

  const byId = Object.fromEntries(plan.fields.map((f) => [f.id, f]));

  // Tier 1 deterministic filled
  assert.equal(byId.f1.value, 'Aniketh Galla');
  assert.equal(byId.f1.badge, 'green');
  assert.equal(byId.f1.tier, 'TIER_1_DETERMINISTIC');

  // Tier 1 missing profile field -> amber review
  assert.equal(byId.f2.source, 'MISSING_PROFILE');
  assert.equal(byId.f2.badge, 'amber');
  assert.equal(byId.f2.canSaveToProfile, true);

  // Tier 2 AI-classified field (missing experienceYears in profile -> amber)
  assert.equal(byId.f3.tier, 'TIER_2_AI_CLASSIFY');
  assert.equal(byId.f3.fieldType, 'experienceYears');
  assert.equal(byId.f3.badge, 'amber');

  // Tier 3 AI-drafted open-ended answer -> purple
  assert.equal(byId.f4.tier, 'TIER_3_AI_ANSWER');
  assert.equal(byId.f4.badge, 'purple');
  assert.ok(byId.f4.value.includes('GoAxonAI'));

  // Sensitive EEO gate -> mandatory HITL amber
  assert.equal(byId.f5.tier, 'HITL_GATE');
  assert.equal(byId.f5.badge, 'amber');
  assert.equal(byId.f5.requiresHumanReview, true);

  assert.equal(plan.humanGates.finalSubmitRequired, true);
  assert.equal(plan.readyForHumanSubmit, false);
});
