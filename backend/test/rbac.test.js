import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AI_QUOTA_WINDOW_MS,
  getUserRBACProfile,
  isAIQuotaWindowExpired,
  RBAC_POLICY
} from '../src/middleware/rbac.js';

test('AI match limits match the published plan quotas', () => {
  assert.equal(RBAC_POLICY.USER_PLANS.BASIC.quotas.aiMatchesLimit, 1);
  assert.equal(RBAC_POLICY.USER_PLANS.BASIC_PLUS.quotas.aiMatchesLimit, 3);
  assert.equal(RBAC_POLICY.USER_PLANS.AI.quotas.aiMatchesLimit, 5);
  assert.equal(RBAC_POLICY.USER_PLANS.PRO_PLUS.quotas.aiMatchesLimit, 6);
  assert.equal(RBAC_POLICY.USER_PLANS.ULTIMATE.quotas.aiMatchesLimit, 'Unlimited');
});

test('free-tier quota status reports no remaining matches once used', () => {
  const profile = getUserRBACProfile({
    role: 'USER',
    plan: 'BASIC',
    aiMatchCount: 1
  });

  assert.equal(profile.quotas.aiMatchesLimit, 1);
  assert.equal(profile.quotas.aiMatchesRemaining, 0);
});

test('AI quota window expires after 30 days', () => {
  const now = new Date('2026-12-29T00:00:00.000Z');

  assert.equal(isAIQuotaWindowExpired(new Date(now.getTime() - AI_QUOTA_WINDOW_MS + 1), now), false);
  assert.equal(isAIQuotaWindowExpired(new Date(now.getTime() - AI_QUOTA_WINDOW_MS), now), true);
});
