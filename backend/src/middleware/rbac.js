/**
 * Role-Based Access Control (RBAC) Policy & Middleware
 * Defines permissions, quotas, and access terms for ADMIN vs USER roles.
 */

import prisma from '../utils/prisma.js';

export const AI_QUOTA_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export const isAIQuotaWindowExpired = (resetAt, now = new Date()) =>
  Boolean(resetAt) && now.getTime() - new Date(resetAt).getTime() >= AI_QUOTA_WINDOW_MS;

export const getUserForAIQuota = async (userId, { startWindow = true } = {}) => {
  const select = {
    id: true,
    email: true,
    role: true,
    plan: true,
    aiMatchCount: true,
    aiMatchResetAt: true
  };
  const user = await prisma.user.findUnique({ where: { id: userId }, select });
  if (!user) return null;

  const now = new Date();
  const expired = isAIQuotaWindowExpired(user.aiMatchResetAt, now);
  const uninitialized = !user.aiMatchResetAt && startWindow;
  if (!expired && !uninitialized) return user;

  const where = expired
    ? { id: userId, aiMatchResetAt: { lte: new Date(now.getTime() - AI_QUOTA_WINDOW_MS) } }
    : { id: userId, aiMatchResetAt: null };
  const reset = await prisma.user.updateMany({
    where,
    data: { aiMatchCount: 0, aiMatchResetAt: now }
  });

  if (reset.count > 0) {
    return { ...user, aiMatchCount: 0, aiMatchResetAt: now };
  }

  return prisma.user.findUnique({ where: { id: userId }, select });
};

export const ROLES = {
  ADMIN: 'ADMIN',
  USER: 'USER'
};

// Detailed RBAC permissions catalog
export const PERMISSIONS = {
  // Job permissions
  JOBS_READ: 'jobs:read',
  JOBS_SAVE: 'jobs:save',
  JOBS_MAP_VIEW: 'jobs:map_view',
  JOBS_CREATE: 'jobs:create',
  JOBS_DELETE: 'jobs:delete',
  JOBS_SCRAPE_TRIGGER: 'jobs:scrape_trigger',

  // AI & Resume permissions
  AI_RESUME_ANALYZE: 'ai:resume_analyze',
  AI_JD_MATCH: 'ai:jd_match',
  AI_DB_MATCH: 'ai:db_match',
  RESUME_GENERATE_PDF: 'resume:generate_pdf',
  RESUME_GENERATE_LATEX: 'resume:generate_latex',

  // Application tracking
  APPLICATIONS_TRACK: 'applications:track',

  // Admin-only system permissions
  ADMIN_DASHBOARD: 'admin:dashboard',
  ADMIN_USERS_MANAGE: 'admin:users_manage',
  ADMIN_ROLES_ASSIGN: 'admin:roles_assign',
  ADMIN_PAYMENTS_VERIFY: 'admin:payments_verify',
  ADMIN_QR_MANAGE: 'admin:qr_manage'
};

// Role & Plan quota and permission definitions
export const RBAC_POLICY = {
  ADMIN: {
    role: 'ADMIN',
    label: 'System Administrator',
    description: 'Full unrestricted access to all AI engines, job scrapers, payment verification, and user RBAC management.',
    permissions: Object.values(PERMISSIONS),
    quotas: {
      aiMatchesLimit: 'Unlimited',
      resumeBuildsLimit: 'Unlimited',
      trackedAppsLimit: 'Unlimited',
      rateLimitBypass: true
    },
    terms: [
      'Full read/write/delete privileges across all job listings and AI scrapers.',
      'Unrestricted, unlimited access to Groq AI Resume Analyzer, JD Matcher, and PDF/LaTeX Resume Generator.',
      'Authorized to view all users, assign USER/ADMIN roles, modify subscription tiers, and reset usage quotas.',
      'Authorized to approve or reject UPI/UTR payment verification requests and update system QR settings.'
    ]
  },
  USER_PLANS: {
    BASIC: {
      plan: 'BASIC',
      label: 'Standard User (Free Tier)',
      permissions: [
        PERMISSIONS.JOBS_READ,
        PERMISSIONS.JOBS_SAVE,
        PERMISSIONS.JOBS_MAP_VIEW,
        PERMISSIONS.AI_RESUME_ANALYZE,
        PERMISSIONS.AI_JD_MATCH,
        PERMISSIONS.AI_DB_MATCH,
        PERMISSIONS.RESUME_GENERATE_PDF,
        PERMISSIONS.APPLICATIONS_TRACK
      ],
      quotas: {
        aiMatchesLimit: 1,
        resumeBuildsLimit: 3,
        trackedAppsLimit: 100,
        rateLimitBypass: false
      }
    },
    BASIC_PLUS: {
      plan: 'BASIC_PLUS',
      label: 'Verified User (Basic Plus • ₹10/mo)',
      permissions: [
        PERMISSIONS.JOBS_READ,
        PERMISSIONS.JOBS_SAVE,
        PERMISSIONS.JOBS_MAP_VIEW,
        PERMISSIONS.AI_RESUME_ANALYZE,
        PERMISSIONS.AI_JD_MATCH,
        PERMISSIONS.AI_DB_MATCH,
        PERMISSIONS.RESUME_GENERATE_PDF,
        PERMISSIONS.RESUME_GENERATE_LATEX,
        PERMISSIONS.APPLICATIONS_TRACK
      ],
      quotas: {
        aiMatchesLimit: 3,
        resumeBuildsLimit: 25,
        trackedAppsLimit: 300,
        rateLimitBypass: false
      }
    },
    AI: {
      plan: 'AI',
      label: 'AI Tier User (₹20/mo)',
      permissions: [
        PERMISSIONS.JOBS_READ,
        PERMISSIONS.JOBS_SAVE,
        PERMISSIONS.JOBS_MAP_VIEW,
        PERMISSIONS.AI_RESUME_ANALYZE,
        PERMISSIONS.AI_JD_MATCH,
        PERMISSIONS.AI_DB_MATCH,
        PERMISSIONS.RESUME_GENERATE_PDF,
        PERMISSIONS.RESUME_GENERATE_LATEX,
        PERMISSIONS.APPLICATIONS_TRACK
      ],
      quotas: {
        aiMatchesLimit: 5,
        resumeBuildsLimit: 40,
        trackedAppsLimit: 500,
        rateLimitBypass: false
      }
    },
    PRO_PLUS: {
      plan: 'PRO_PLUS',
      label: 'Pro Plus User (₹30/mo)',
      permissions: [
        PERMISSIONS.JOBS_READ,
        PERMISSIONS.JOBS_SAVE,
        PERMISSIONS.JOBS_MAP_VIEW,
        PERMISSIONS.AI_RESUME_ANALYZE,
        PERMISSIONS.AI_JD_MATCH,
        PERMISSIONS.AI_DB_MATCH,
        PERMISSIONS.RESUME_GENERATE_PDF,
        PERMISSIONS.RESUME_GENERATE_LATEX,
        PERMISSIONS.APPLICATIONS_TRACK
      ],
      quotas: {
        aiMatchesLimit: 6,
        resumeBuildsLimit: 75,
        trackedAppsLimit: 1000,
        rateLimitBypass: false
      }
    },
    ULTIMATE: {
      plan: 'ULTIMATE',
      label: 'Ultimate User (₹50/mo)',
      permissions: [
        PERMISSIONS.JOBS_READ,
        PERMISSIONS.JOBS_SAVE,
        PERMISSIONS.JOBS_MAP_VIEW,
        PERMISSIONS.AI_RESUME_ANALYZE,
        PERMISSIONS.AI_JD_MATCH,
        PERMISSIONS.AI_DB_MATCH,
        PERMISSIONS.RESUME_GENERATE_PDF,
        PERMISSIONS.RESUME_GENERATE_LATEX,
        PERMISSIONS.APPLICATIONS_TRACK
      ],
      quotas: {
        aiMatchesLimit: 'Unlimited',
        resumeBuildsLimit: 'Unlimited',
        trackedAppsLimit: 'Unlimited',
        rateLimitBypass: false
      }
    }
  },
  USER_TERMS: [
    'Standard Users (USER role) have read-only access to the Job Dashboard and Interactive Job Map.',
    'Users cannot create, modify, or delete database job listings, trigger background scrapers, or access Admin endpoints.',
    'AI usage quotas (AI Resume Analysis, JD Matching, and PDF/LaTeX Resume Generation) are governed by the active User Plan tier.',
    'Attempting to access administrative routes (/api/admin/*) with a USER token is logged and rejected with HTTP 403 (RBAC_ADMIN_REQUIRED).'
  ]
};

/**
 * Compute full RBAC context for a user object
 */
export const getUserRBACProfile = (user) => {
  if (!user) return null;

  const isAdmin = user.role === ROLES.ADMIN;
  if (isAdmin) {
    return {
      role: ROLES.ADMIN,
      plan: user.plan || 'ULTIMATE',
      label: RBAC_POLICY.ADMIN.label,
      description: RBAC_POLICY.ADMIN.description,
      permissions: RBAC_POLICY.ADMIN.permissions,
      quotas: {
        ...RBAC_POLICY.ADMIN.quotas,
        aiMatchesUsed: user.aiMatchCount || 0,
        aiMatchesRemaining: 'Unlimited'
      },
      terms: RBAC_POLICY.ADMIN.terms,
      allCatalogPermissions: Object.values(PERMISSIONS)
    };
  }

  const planKey = user.plan && RBAC_POLICY.USER_PLANS[user.plan] ? user.plan : 'BASIC';
  const planPolicy = RBAC_POLICY.USER_PLANS[planKey];
  const used = user.aiMatchCount || 0;
  const limit = planPolicy.quotas.aiMatchesLimit;
  const remaining = limit === 'Unlimited' ? 'Unlimited' : Math.max(0, limit - used);

  return {
    role: ROLES.USER,
    plan: planKey,
    label: planPolicy.label,
    description: 'Tiered user access governed by GoAxonAI Role-Based Access Control (RBAC) policy.',
    permissions: planPolicy.permissions,
    quotas: {
      ...planPolicy.quotas,
      aiMatchesUsed: used,
      aiMatchesRemaining: remaining
    },
    terms: RBAC_POLICY.USER_TERMS,
    allCatalogPermissions: Object.values(PERMISSIONS)
  };
};

/**
 * Middleware: Require a specific RBAC permission
 */
export const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }

    const rbac = getUserRBACProfile(req.user);
    if (!rbac.permissions.includes(permission)) {
      return res.status(403).json({
        error: 'RBAC Permission Denied',
        message: `Your current role (${rbac.role} • ${rbac.plan}) does not grant the '${permission}' permission.`,
        code: 'RBAC_PERMISSION_DENIED',
        requiredPermission: permission,
        currentRole: rbac.role,
        currentPlan: rbac.plan
      });
    }

    req.rbac = rbac;
    next();
  };
};

/**
 * Middleware: Enforce AI quota for USER role while giving ADMIN (and ULTIMATE) unlimited access
 */
export const enforceAIQuota = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Fetch fresh user aiMatchCount
    const freshUser = await getUserForAIQuota(req.user.id);

    if (!freshUser) {
      return res.status(401).json({ error: 'User not found' });
    }

    const rbac = getUserRBACProfile(freshUser);
    req.rbac = rbac;

    // Admins always have unlimited access
    if (rbac.role === ROLES.ADMIN || rbac.quotas.aiMatchesLimit === 'Unlimited') {
      return next();
    }

    const reservation = await prisma.user.updateMany({
      where: {
        id: freshUser.id,
        aiMatchCount: { lt: rbac.quotas.aiMatchesLimit }
      },
      data: { aiMatchCount: { increment: 1 } }
    });

    if (reservation.count === 0) {
      const latestUser = await prisma.user.findUnique({
        where: { id: freshUser.id },
        select: {
          id: true,
          email: true,
          role: true,
          plan: true,
          aiMatchCount: true,
          aiMatchResetAt: true
        }
      });
      const latestRbac = getUserRBACProfile(latestUser || freshUser);
      req.rbac = latestRbac;

      return res.status(403).json({
        success: false,
        error: 'RBAC Quota Limit Reached',
        message: `You have used all ${latestRbac.quotas.aiMatchesLimit} AI operations allowed for your ${latestRbac.label}. Upgrade your plan to unlock higher limits.`,
        code: 'RBAC_QUOTA_EXCEEDED',
        currentRole: latestRbac.role,
        currentPlan: latestRbac.plan,
        quotas: latestRbac.quotas
      });
    }

    req.rbac = getUserRBACProfile({
      ...freshUser,
      aiMatchCount: freshUser.aiMatchCount + 1
    });

    next();
  } catch (error) {
    next(error);
  }
};

export default {
  ROLES,
  PERMISSIONS,
  RBAC_POLICY,
  AI_QUOTA_WINDOW_MS,
  isAIQuotaWindowExpired,
  getUserForAIQuota,
  getUserRBACProfile,
  requirePermission,
  enforceAIQuota
};
