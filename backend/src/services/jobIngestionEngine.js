/**
 * GoAxonAI Concurrent Job Ingestion Engine
 *
 * Upgrades sequential scraping into a structured, telemetry-backed ingestion pipeline:
 *  - Concurrent worker pool for fast unlimited ATS & public JSON feeds (4x faster)
 *  - Polite-spaced queue for MNC Workday CXS career portals (NVIDIA, Adobe, PwC, etc.)
 *  - Quota-protected daily lane for capped aggregator APIs (Adzuna, JSearch, Jooble)
 *  - Smart URL Auto-Detector to ingest any Greenhouse, Lever, Ashby, SmartRecruiters,
 *    or Workday career portal on demand from a single URL
 */

import { GreenhouseScraper } from '../scrapers/GreenhouseScraper.js';
import { LeverScraper } from '../scrapers/LeverScraper.js';
import { AshbyScraper } from '../scrapers/AshbyScraper.js';
import { SmartRecruitersScraper } from '../scrapers/SmartRecruitersScraper.js';
import { WorkdayScraper } from '../scrapers/WorkdayScraper.js';
import { HimalayasScraper } from '../scrapers/HimalayasScraper.js';
import { ArbeitnowScraper } from '../scrapers/ArbeitnowScraper.js';
import { RemotiveScraper } from '../scrapers/RemotiveAPIScraper.js';
import { TheMuseScraper } from '../scrapers/TheMuseScraper.js';
import { JobicyScraper } from '../scrapers/JobicyScraper.js';
import { AdzunaScraper } from '../scrapers/AdzunaScraper.js';
import { JSearchScraper } from '../scrapers/JSearchScraper.js';
import { JoobleScraper } from '../scrapers/JoobleScraper.js';

const connectorTelemetry = new Map();
let lastQuotaSyncDate = null;

/**
 * Lightweight concurrent worker pool (zero external deps)
 */
async function runWithConcurrency(items, concurrency, workerFn) {
  const results = new Array(items.length);
  let cursor = 0;

  async function worker() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await workerFn(items[idx], idx);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

/**
 * Execute a single connector and record structured telemetry
 */
async function runConnector(connector) {
  const startedAt = Date.now();
  try {
    const fn = connector.run || connector.scrape;
    const res = await fn.call(connector);
    const durationMs = Date.now() - startedAt;

    const record = {
      source: connector.name,
      status: 'ok',
      found: res?.found || 0,
      saved: res?.saved || 0,
      skipped: res?.skipped || 0,
      durationMs,
      lastRunAt: new Date().toISOString(),
      error: null
    };
    connectorTelemetry.set(connector.name, record);
    return record;
  } catch (error) {
    const durationMs = Date.now() - startedAt;
    const record = {
      source: connector.name,
      status: 'error',
      found: 0,
      saved: 0,
      skipped: 0,
      durationMs,
      lastRunAt: new Date().toISOString(),
      error: error.message
    };
    connectorTelemetry.set(connector.name, record);
    console.error(`❌ [${connector.name}] Ingestion failed (${durationMs}ms):`, error.message);
    return record;
  }
}

function summarize(results, label, totalDurationMs) {
  const totalFound = results.reduce((acc, r) => acc + (r.found || 0), 0);
  const totalSaved = results.reduce((acc, r) => acc + (r.saved || 0), 0);

  console.log('\n═══════════════════════════════════════════════════');
  console.log(`📊 INGESTION SUMMARY — ${label} (${(totalDurationMs / 1000).toFixed(1)}s)`);
  console.log('═══════════════════════════════════════════════════');
  console.log('Source           | Found | Saved | Time   | Status');
  console.log('-----------------|-------|-------|--------|-------');
  for (const r of results) {
    const timeStr = `${(r.durationMs / 1000).toFixed(1)}s`.padStart(6);
    console.log(
      `${r.source.padEnd(16)} | ${String(r.found).padStart(5)} | ${String(r.saved).padStart(5)} | ${timeStr} | ${r.status === 'ok' ? '✅ OK' : '❌ ERR'}`
    );
  }
  console.log('-----------------|-------|-------|--------|-------');
  console.log(`${'TOTAL'.padEnd(16)} | ${String(totalFound).padStart(5)} | ${String(totalSaved).padStart(5)} |`);
  console.log('═══════════════════════════════════════════════════\n');

  return { results, totalFound, totalSaved, durationMs: totalDurationMs };
}

/**
 * Tier 1: Fast concurrent ATS & public JSON feeds (concurrency = 4)
 */
export async function runTier1ConcurrentSync() {
  const startedAt = Date.now();
  const fastConnectors = [
    new GreenhouseScraper(),
    new LeverScraper(),
    new AshbyScraper(),
    new SmartRecruitersScraper(),
    new HimalayasScraper(),
    new ArbeitnowScraper(),
    new RemotiveScraper(),
    new TheMuseScraper(),
    new JobicyScraper()
  ];

  const fastResults = await runWithConcurrency(fastConnectors, 4, runConnector);
  const workdayResult = await runConnector(new WorkdayScraper());
  return summarize([...fastResults, workdayResult], 'Tier-1 Concurrent ATS + Workday MNCs', Date.now() - startedAt);
}

/**
 * Dedicated MNC Workday CXS sync
 */
export async function runWorkdaySync() {
  const startedAt = Date.now();
  const result = await runConnector(new WorkdayScraper());
  return summarize([result], 'MNC Workday CXS Portals', Date.now() - startedAt);
}

/**
 * Tier 2: Quota-managed aggregator APIs (Adzuna, JSearch, Jooble)
 */
export async function runTier2QuotaSync() {
  const startedAt = Date.now();
  const quotaConnectors = [
    new AdzunaScraper(),
    new JSearchScraper(),
    new JoobleScraper()
  ];
  const results = await runWithConcurrency(quotaConnectors, 2, runConnector);
  lastQuotaSyncDate = new Date().toISOString().slice(0, 10);
  return summarize(results, 'Tier-2 Quota-Managed Aggregators', Date.now() - startedAt);
}

/**
 * Run ingestion by mode: 'all' | 'tier1' | 'workday' | 'quota'
 */
export async function runIngestion({ mode = 'all', forceQuota = false } = {}) {
  if (mode === 'tier1') return runTier1ConcurrentSync();
  if (mode === 'workday') return runWorkdaySync();
  if (mode === 'quota') return runTier2QuotaSync();

  const tier1 = await runTier1ConcurrentSync();
  const today = new Date().toISOString().slice(0, 10);

  if (forceQuota || lastQuotaSyncDate !== today) {
    const tier2 = await runTier2QuotaSync();
    return {
      results: [...tier1.results, ...tier2.results],
      totalFound: tier1.totalFound + tier2.totalFound,
      totalSaved: tier1.totalSaved + tier2.totalSaved,
      durationMs: tier1.durationMs + tier2.durationMs
    };
  }

  return tier1;
}

/**
 * Parse any public ATS career portal URL and ingest its live jobs on demand.
 * Supported URL patterns:
 *  - Greenhouse:      https://boards.greenhouse.io/{slug}  | https://job-boards.greenhouse.io/{slug}
 *  - Lever:           https://jobs.lever.co/{slug}
 *  - Ashby:           https://jobs.ashbyhq.com/{slug}
 *  - SmartRecruiters: https://jobs.smartrecruiters.com/{slug}
 *  - Workday:         https://{tenant}.{wd}.myworkdayjobs.com/(en-US/)?{site}
 */
export function parseAtsBoardUrl(rawUrl, companyNameOverride = '') {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw new Error('Invalid URL. Provide a valid https:// careers portal URL.');
  }

  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname.split('/').filter(Boolean);
  const titleCase = (s) =>
    s
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim();

  // Greenhouse
  if (host.includes('greenhouse.io') && segments[0]) {
    const slug = segments[0];
    return { provider: 'greenhouse', slug, name: companyNameOverride || titleCase(slug) };
  }

  // Lever
  if (host.includes('lever.co') && segments[0]) {
    const slug = segments[0];
    return { provider: 'lever', slug, name: companyNameOverride || titleCase(slug) };
  }

  // Ashby
  if (host.includes('ashbyhq.com') && segments[0]) {
    const slug = segments[0];
    return { provider: 'ashby', slug, name: companyNameOverride || titleCase(slug) };
  }

  // SmartRecruiters
  if (host.includes('smartrecruiters.com') && segments[0]) {
    const slug = segments[0];
    return { provider: 'smartrecruiters', slug, name: companyNameOverride || titleCase(slug) };
  }

  // Workday
  const wdMatch = host.match(/^([a-z0-9-]+)\.(wd\d+)\.myworkdayjobs\.com$/);
  if (wdMatch) {
    const tenant = wdMatch[1];
    const wd = wdMatch[2];
    const site = segments[0]?.match(/^[a-z]{2}-[A-Z]{2}$/) ? segments[1] : segments[0];
    if (!site) {
      throw new Error('Could not detect Workday site path (e.g. /External or /NVIDIAExternalCareerSite).');
    }
    return {
      provider: 'workday',
      tenant,
      wd,
      site,
      name: companyNameOverride || titleCase(tenant)
    };
  }

  throw new Error(
    'Unsupported career portal URL. Supported providers: Greenhouse, Lever, Ashby, SmartRecruiters, and Workday.'
  );
}

/**
 * Ingest live jobs immediately from any supported company career portal URL
 */
export async function ingestFromBoardUrl(careerUrl, companyNameOverride = '') {
  const board = parseAtsBoardUrl(careerUrl, companyNameOverride);

  let scraper;
  if (board.provider === 'greenhouse') {
    scraper = new GreenhouseScraper([{ slug: board.slug, name: board.name }]);
  } else if (board.provider === 'lever') {
    scraper = new LeverScraper([{ slug: board.slug, name: board.name }]);
  } else if (board.provider === 'ashby') {
    scraper = new AshbyScraper([{ slug: board.slug, name: board.name }]);
  } else if (board.provider === 'smartrecruiters') {
    scraper = new SmartRecruitersScraper([{ slug: board.slug, name: board.name }]);
  } else if (board.provider === 'workday') {
    scraper = new WorkdayScraper([
      { tenant: board.tenant, wd: board.wd, site: board.site, name: board.name }
    ]);
  }

  const startedAt = Date.now();
  const result = await scraper.scrape();
  return {
    provider: board.provider,
    company: board.name,
    found: result.found || 0,
    saved: result.saved || 0,
    skipped: result.skipped || 0,
    durationMs: Date.now() - startedAt
  };
}

/**
 * Return live per-connector telemetry snapshot
 */
export function getIngestionTelemetry() {
  return Array.from(connectorTelemetry.values());
}

export default {
  runTier1ConcurrentSync,
  runWorkdaySync,
  runTier2QuotaSync,
  runIngestion,
  parseAtsBoardUrl,
  ingestFromBoardUrl,
  getIngestionTelemetry
};
