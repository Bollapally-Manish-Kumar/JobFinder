/**
 * Prisma Client Instance
 * Singleton pattern to prevent multiple connections in development
 * Configured for Neon serverless PostgreSQL
 */

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { PrismaClient } from '@prisma/client';
import { isHttpUrl } from './safeUrl.js';

// Ensure .env is loaded before PrismaClient is instantiated (ES module imports are hoisted)
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '..', '..', '.env') });
dotenv.config();

const globalForPrisma = globalThis;

// Central guard: job URLs are rendered as links, so only absolute http(s) URLs may be stored.
function assertJobUrl(data) {
  if (!data || typeof data !== 'object' || !('url' in data)) return;
  const v = data.url;
  const url = v && typeof v === 'object' && 'set' in v ? v.set : v;
  if (typeof url === 'string' && !isHttpUrl(url)) {
    throw new Error('Invalid job URL: only http(s) URLs are allowed');
  }
}

const createClient = () =>
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  }).$extends({
    query: {
      job: {
        create({ args, query }) { assertJobUrl(args.data); return query(args); },
        createMany({ args, query }) {
          (Array.isArray(args.data) ? args.data : [args.data]).forEach(assertJobUrl);
          return query(args);
        },
        update({ args, query }) { assertJobUrl(args.data); return query(args); },
        updateMany({ args, query }) { assertJobUrl(args.data); return query(args); },
        upsert({ args, query }) {
          assertJobUrl(args.create);
          assertJobUrl(args.update);
          return query(args);
        },
      },
    },
  });

export const prisma = globalForPrisma.prisma ?? createClient();

// Keep the connection alive and handle disconnections gracefully
if (process.env.NODE_ENV === 'production') {
  process.on('beforeExit', async () => {
    await prisma.$disconnect();
  });
}

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
