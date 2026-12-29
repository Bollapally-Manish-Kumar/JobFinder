/**
 * Authentication Routes
 * Handles user registration, login, profile, and Google OAuth
 */

import express from 'express';
import { body } from 'express-validator';
import passport from 'passport';
import { register, login, adminLogin, getAdminLoginConfig, getProfile, updateProfile } from '../controllers/authController.js';
import { authenticate } from '../middlewares/auth.js';
import { getUserForAIQuota, getUserRBACProfile, RBAC_POLICY } from '../middleware/rbac.js';
import prisma from '../utils/prisma.js';

const router = express.Router();

const getFrontendUrl = () => process.env.FRONTEND_URL || 'http://localhost:5173';

// Validation rules
const registerValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('name')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 2 })
    .withMessage('Name must be at least 2 characters if provided')
];

const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

// =====================
// Local Auth Routes
// =====================
router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);
router.get('/admin-config', getAdminLoginConfig);
router.post('/admin-login', loginValidation, adminLogin);
router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, updateProfile);

// =====================
// RBAC Profile & Role Switcher Routes
// =====================

/**
 * GET /api/auth/rbac
 * Returns the current user's RBAC role, granted permissions, quotas, and policy terms
 */
router.get('/rbac', authenticate, async (req, res) => {
  try {
    const freshUser = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        plan: true,
        paymentVerified: true,
        aiMatchCount: true
      }
    });
    const quotaUser = await getUserForAIQuota(req.user.id, { startWindow: false });
    const rbac = getUserRBACProfile({ ...freshUser, ...quotaUser });
    res.json({
      success: true,
      user: freshUser,
      rbac,
      policyOverview: {
        adminTerms: RBAC_POLICY.ADMIN.terms,
        userTerms: RBAC_POLICY.USER_TERMS
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load RBAC profile', message: error.message });
  }
});

/**
 * POST /api/auth/switch-role
 * Permanently disabled — self-service role escalation is forbidden.
 * Authorized admins must sign in via the restricted /admins endpoint.
 */
router.post('/switch-role', authenticate, (req, res) => {
  return res.status(403).json({
    error: 'Self-service role switching is disabled.',
    message: 'Authorized administrators must sign in via /admins.'
  });
});

// =====================
// Google OAuth Routes
// =====================

/**
 * GET /api/auth/google/status
 * Check whether Google OAuth credentials are configured on the backend
 */
router.get('/google/status', (req, res) => {
  const configured = Boolean(
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    !process.env.GOOGLE_CLIENT_ID.includes('your-google-client-id')
  );
  res.json({
    configured,
    message: configured
      ? 'Google OAuth is configured'
      : 'Google OAuth is not configured on the backend (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are missing in backend/.env).'
  });
});

/**
 * GET /api/auth/google
 * Initiates Google OAuth flow - redirects user to Google login
 */
router.get('/google', (req, res, next) => {
  const FRONTEND_URL = getFrontendUrl();
  const isConfigured = Boolean(
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    !process.env.GOOGLE_CLIENT_ID.includes('your-google-client-id')
  );

  if (!isConfigured) {
    return res.redirect(`${FRONTEND_URL}/login?error=google_not_configured`);
  }

  passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false
  })(req, res, next);
});

/**
 * GET /api/auth/google/callback
 * Google OAuth callback - receives auth code, exchanges for token
 */
router.get('/google/callback', (req, res, next) => {
  const FRONTEND_URL = getFrontendUrl();

  passport.authenticate('google', {
    session: false,
    failureRedirect: `${FRONTEND_URL}/login?error=google_auth_failed`
  }, (err, data) => {
    if (err || !data) {
      console.error('[Google OAuth] Callback error:', err);
      return res.redirect(`${FRONTEND_URL}/login?error=google_auth_failed`);
    }

    const { token } = data;
    if (!token) {
      return res.redirect(`${FRONTEND_URL}/login?error=token_generation_failed`);
    }

    console.log('[Google OAuth] Success - redirecting with token');
    res.redirect(`${FRONTEND_URL}/oauth-success?token=${token}`);
  })(req, res, next);
});

export default router;
