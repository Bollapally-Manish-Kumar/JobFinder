/**
 * Jooble Official API Connector
 * Free official job aggregator API covering India & global listings
 * Docs: https://jooble.org/api/about
 * Requires JOOBLE_API_KEY in .env (gracefully skips when unset)
 */

import axios from 'axios';
import { stripHtml, saveNormalizedJobs } from './jobUtils.js';

const QUERIES = [
  { keywords: 'software engineer', location: 'India' },
  { keywords: 'full stack developer', location: 'Bengaluru' },
  { keywords: 'data analyst', location: 'India' }
];

export class JoobleScraper {
  constructor() {
    this.name = 'Jooble';
    this.apiKey = process.env.JOOBLE_API_KEY;
  }

  async searchQuery({ keywords, location }) {
    try {
      const response = await axios.post(
        `https://jooble.org/api/${this.apiKey}`,
        { keywords, location, page: 1 },
        { timeout: 20000 }
      );

      const jobs = response.data?.jobs || [];
      return jobs.map((job) => ({
        title: job.title,
        company: job.company || 'Unknown Company',
        location: job.location || location,
        description: stripHtml(job.snippet || ''),
        salary: job.salary || null,
        url: job.link,
        postedAt: job.updated ? new Date(job.updated) : new Date()
      }));
    } catch (error) {
      console.warn(`[${this.name}] Query "${keywords}" (${location}) failed: ${error.response?.status || error.message}`);
      return [];
    }
  }

  async scrape() {
    if (!this.apiKey) {
      console.log(`[${this.name}] ℹ️ Skipping — JOOBLE_API_KEY not configured in .env`);
      return { found: 0, saved: 0, skipped: 0 };
    }

    console.log(`[${this.name}] Syncing India openings via Jooble API...`);
    const allJobs = [];

    for (const q of QUERIES) {
      const jobs = await this.searchQuery(q);
      allJobs.push(...jobs);
      await new Promise((r) => setTimeout(r, 800));
    }

    const { saved, skipped } = await saveNormalizedJobs(allJobs, this.name);
    console.log(`[${this.name}] ✅ Found: ${allJobs.length}, Saved: ${saved}, Skipped: ${skipped}`);
    return { found: allJobs.length, saved, skipped };
  }
}

export default JoobleScraper;
