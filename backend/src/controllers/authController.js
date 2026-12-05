/**
 * Authentication Controller
 * Handles user registration, login, and profile management
 */

import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';
import prisma from '../utils/prisma.js';
import { asyncHandler } from '../middlewares/errorHandler.js';

/**
 * Constant-time string comparison for admin access key
 */
const timingSafeMatch = (a = '', b = '') => {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

/**
 * Parse comma-separated ADMIN_ALLOWED_EMAILS allowlist from env
 */
const getAllowedAdminEmails = () => {
  const raw = process.env.ADMIN_ALLOWED_EMAILS || '';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
};

/**
 * Generate JWT token for user
 */
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

/**
 * Register new user
 * POST /api/auth/register
 */
export const register = asyncHandler(async (req, res) => {
  // Check validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: errors.array()[0].msg,
      errors: errors.array()
    });
  }

  const { email, password, name } = req.body;

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email }
  });

  if (existingUser) {
    return res.status(400).json({ error: 'Email already registered' });
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  // Create user
  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      name: name ? name.trim() : null
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      plan: true,
      paymentVerified: true,
      createdAt: true
    }
  });

  // Generate token
  const token = generateToken(user.id);

  res.status(201).json({
    message: 'Registration successful',
    user,
    token
  });
});

/**
 * Login user
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  // Check validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: errors.array()[0].msg,
      errors: errors.array()
    });
  }

  const { email, password } = req.body;

  console.log('[Login] Attempting login for:', email);
  // Note: Never log actual passwords in production

  // Find user
  const user = await prisma.user.findUnique({
    where: { email }
  });

  console.log('[Login] User found:', user ? 'Yes' : 'No');

  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  // Check if user registered with Google (no password set)
  if (!user.password) {
    return res.status(401).json({ 
      error: 'This account uses Google Sign-In. Please login with Google.',
      authProvider: 'google'
    });
  }

  // Check password
  const isMatch = await bcrypt.compare(password, user.password);

  console.log('[Login] Password match:', isMatch);

  if (!isMatch) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  // Check if subscription expired - auto downgrade to BASIC
  if (user.paymentVerified && user.expiresAt && new Date() > user.expiresAt) {
    await prisma.user.update({
      where: { id: user.id },
      data: { plan: 'BASIC', paymentVerified: false }
    });
    user.plan = 'BASIC';
    user.paymentVerified = false;
  }

  // Generate token
  const token = generateToken(user.id);

  res.json({
    message: 'Login successful',
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      plan: user.plan,
      paymentVerified: user.paymentVerified,
      createdAt: user.createdAt
    },
    token
  });
});

/**
 * Admin Portal Config
 * GET /api/auth/admin-config
 */
export const getAdminLoginConfig = asyncHandler(async (req, res) => {
  res.json({
    requiresAccessKey: Boolean(process.env.ADMIN_ACCESS_KEY && process.env.ADMIN_ACCESS_KEY.trim())
  });
});

/**
 * Restricted Admin Login
 * POST /api/auth/admin-login
 * Only users with role === 'ADMIN' (and in ADMIN_ALLOWED_EMAILS if configured)
 * plus matching ADMIN_ACCESS_KEY (if configured) may authenticate here.
 */
export const adminLogin = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: errors.array()[0].msg,
      errors: errors.array()
    });
  }

  const { email, password, accessKey } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();

  // Check optional second-factor Admin Access Key first
  const configuredAccessKey = process.env.ADMIN_ACCESS_KEY?.trim();
  if (configuredAccessKey) {
    if (typeof accessKey !== 'string' || !timingSafeMatch(accessKey.trim(), configuredAccessKey)) {
      return res.status(403).json({
        error: 'Access denied. Invalid admin credentials or access key.'
      });
    }
  }

  // Enforce optional email allowlist (if ADMIN_ALLOWED_EMAILS is configured)
  const allowlist = getAllowedAdminEmails();
  if (allowlist.length > 0 && !allowlist.includes(normalizedEmail)) {
    return res.status(403).json({
      error: 'Access denied. This account is not authorized for the admin portal.'
    });
  }

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail }
  });

  if (!user || !user.password || user.role !== 'ADMIN') {
    return res.status(403).json({
      error: 'Access denied. Invalid admin credentials or insufficient privileges.'
    });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(403).json({
      error: 'Access denied. Invalid admin credentials or insufficient privileges.'
    });
  }

  const token = generateToken(user.id);

  res.json({
    message: 'Admin login successful',
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      plan: user.plan,
      paymentVerified: user.paymentVerified,
      createdAt: user.createdAt
    },
    token
  });
});

/**
 * Get current user profile
 * GET /api/auth/profile
 */
export const getProfile = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      plan: true,
      paymentVerified: true,
      paidAt: true,
      expiresAt: true,
      aiMatchCount: true,
      createdAt: true,
      // AxonApply profile fields
      phone: true,
      city: true,
      country: true,
      linkedin: true,
      portfolio: true,
      experienceYears: true,
      currentCompany: true,
      currentTitle: true,
      // Extended profile fields
      address: true,
      state: true,
      zipCode: true,
      gender: true,
      dateOfBirth: true,
      nationality: true,
      highestEducation: true,
      university: true,
      graduationYear: true,
      major: true,
      gpa: true,
      noticePeriod: true,
      expectedSalary: true,
      currentSalary: true,
      skills: true,
      workAuthorization: true,
      willingToRelocate: true,
      remotePreference: true,
      preferredLocations: true,
      preferredRoles: true,
      github: true,
      twitter: true,
      website: true,
      _count: {
        select: {
          savedJobs: true
        }
      }
    }
  });

  res.json({ user });
});

/**
 * Update user profile
 * PUT /api/auth/profile
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const { name } = req.body;

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: { name },
    select: {
      id: true,
      email: true,
      name: true,
      plan: true,
      paymentVerified: true,
      createdAt: true
    }
  });

  res.json({
    message: 'Profile updated',
    user
  });
});
