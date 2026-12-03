/**
 * Manual administrator provisioning.
 * Credentials must be supplied through the environment.
 */

import bcrypt from 'bcryptjs';
import prisma from '../src/utils/prisma.js';

async function createAdmin() {
  try {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required.');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Invalid administrator email.');
    }

    if (password.length < 16 || Buffer.byteLength(password, 'utf8') > 72) {
      throw new Error('Password must be at least 16 characters and at most 72 bytes.');
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true }
    });

    if (existingUser) {
      throw new Error('Account already exists. No changes made.');
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name: 'Admin',
        authProvider: 'local',
        role: 'ADMIN'
      },
      select: { id: true }
    });

    console.log('Administrator account created successfully.');
  } catch (error) {
    console.error('Administrator provisioning failed. Check configuration and account availability.');
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();
