/**
 * Run All Legal API & Direct ATS Job Ingestion Connectors
 * Delegates to the Concurrent Job Ingestion Engine (src/services/jobIngestionEngine.js)
 */

import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '..', '..', '.env') });

import {
  runTier1ConcurrentSync,
  runTier2QuotaSync,
  runWorkdaySync,
  runIngestion
} from '../services/jobIngestionEngine.js';

export const runFreeUnlimitedSync = runTier1ConcurrentSync;
export const runQuotaManagedSync = runTier2QuotaSync;
export { runWorkdaySync };

export async function runAllScrapers({ mode = 'all', forceQuota = false } = {}) {
  return runIngestion({ mode, forceQuota });
}

// Run if called directly: node src/scrapers/runAll.js [all|tier1|workday|quota]
if (process.argv[1] && process.argv[1].includes('runAll')) {
  const mode = process.argv[2] || 'all';
  runAllScrapers({ mode, forceQuota: mode === 'all' || mode === 'quota' })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Fatal error:', err);
      process.exit(1);
    });
}

export default runAllScrapers;
