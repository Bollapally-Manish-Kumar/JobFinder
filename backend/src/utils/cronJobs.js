/**
 * Job Scraper Cron Jobs
 * Automatically scrapes jobs every 2 hours
 * Automatically deletes jobs older than 7 days
 */

import cron from 'node-cron';
import { runAllScrapers, runFreeUnlimitedSync, runQuotaManagedSync } from '../scrapers/runAll.js';
import { runTrackedScrapers } from './scrapingState.js';

/**
 * Initialize all cron jobs
 */
export function initializeCronJobs() {
  console.log('📅 Initializing cron jobs...');

  // Tier 1: Free unlimited ATS & public JSON feeds every 4 hours
  cron.schedule('0 */4 * * *', async () => {
    const timestamp = new Date().toISOString();
    console.log(`\n🔄 [${timestamp}] Starting scheduled Tier-1 ATS & public feed sync...`);

    try {
      await runTrackedScrapers(runFreeUnlimitedSync, 'scheduled-ats');
      console.log(`✅ [${timestamp}] Tier-1 job sync completed successfully`);
    } catch (error) {
      console.error(`❌ [${timestamp}] Tier-1 job sync failed:`, error.message);
    }
  }, {
    timezone: 'Asia/Kolkata'
  });

  console.log('✅ Cron job scheduled: Free ATS & public job sync every 4 hours');

  // Tier 2: Quota-managed aggregator APIs (Adzuna, JSearch, Jooble) once daily at 06:00 IST
  cron.schedule('0 6 * * *', async () => {
    const timestamp = new Date().toISOString();
    console.log(`\n🔄 [${timestamp}] Starting daily quota-managed aggregator sync...`);

    try {
      await runTrackedScrapers(runQuotaManagedSync, 'scheduled-quota');
      console.log(`✅ [${timestamp}] Daily aggregator sync completed successfully`);
    } catch (error) {
      console.error(`❌ [${timestamp}] Daily aggregator sync failed:`, error.message);
    }
  }, {
    timezone: 'Asia/Kolkata'
  });

  console.log('✅ Cron job scheduled: Quota-managed aggregator sync daily at 06:00 IST');

  // Delete unreferenced old jobs every day at midnight
  cron.schedule('0 0 * * *', async () => {
    const timestamp = new Date().toISOString();
    console.log(`\n🗑️ [${timestamp}] Starting old job cleanup...`);

    try {
      await deleteOldJobs();
      console.log(`✅ [${timestamp}] Old job cleanup completed successfully`);
    } catch (error) {
      console.error(`❌ [${timestamp}] Old job cleanup failed:`, error.message);
    }
  }, {
    timezone: 'Asia/Kolkata'
  });

  console.log('✅ Cron job scheduled: Cleanup stale unreferenced jobs older than 14 days (daily at midnight)');

  // Optional: Run immediately on startup if jobs are stale (older than 4 hours)
  checkAndRunIfStale();

  // Also clean up old jobs on startup
  deleteOldJobs();
}

/**
 * Delete unreferenced jobs older than 14 days (preserves jobs users have saved or applied to)
 */
async function deleteOldJobs() {
  try {
    const prisma = (await import('../utils/prisma.js')).default;

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 14);

    const deletedJobs = await prisma.job.deleteMany({
      where: {
        createdAt: { lt: cutoff },
        savedBy: { none: {} },
        applications: { none: {} }
      }
    });

    if (deletedJobs.count === 0) {
      console.log('✅ No stale unreferenced jobs to delete');
    } else {
      console.log(`🗑️ Deleted ${deletedJobs.count} unreferenced jobs older than 14 days`);
    }
  } catch (error) {
    console.error('❌ Error deleting old jobs:', error.message);
  }
}

/**
 * Check if jobs are stale and run sync if needed
 */
async function checkAndRunIfStale() {
  try {
    const prisma = (await import('../utils/prisma.js')).default;

    const latestJob = await prisma.job.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true }
    });

    if (!latestJob) {
      console.log('📭 No jobs found in database. Running initial sync...');
      await runTrackedScrapers(runAllScrapers, 'startup');
      return;
    }

    const hoursSinceLastSync = (Date.now() - latestJob.createdAt.getTime()) / (1000 * 60 * 60);

    if (hoursSinceLastSync > 4) {
      console.log(`⏰ Jobs are ${Math.floor(hoursSinceLastSync)}h old. Running Tier-1 refresh...`);
      await runTrackedScrapers(runFreeUnlimitedSync, 'stale-check');
    } else {
      const minutesSinceLastSync = Math.floor(hoursSinceLastSync * 60);
      console.log(`✅ Jobs are fresh (${minutesSinceLastSync} minutes old)`);
    }
  } catch (error) {
    console.error('❌ Error checking job staleness:', error.message);
  }
}

export default initializeCronJobs;
