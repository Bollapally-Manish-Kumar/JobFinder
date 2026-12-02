/**
 * Greenhouse Public Job Board API Connector
 * Official public JSON API — NO API key, NO HTML scraping
 * Docs: https://developers.greenhouse.io/job-board.html
 */

import axios from 'axios';
import { ATS_COMPANIES } from './atsCompanies.js';
import { stripHtml, saveNormalizedJobs } from './jobUtils.js';

const BASE_URL = 'https://boards-api.greenhouse.io/v1/boards';
const MAX_JOBS_PER_COMPANY = 25;

export class GreenhouseScraper {
  constructor(companies = ATS_COMPANIES.greenhouse) {
    this.name = 'Greenhouse';
    this.companies = companies;
  }

  async fetchCompanyJobs({ slug, name }) {
    try {
      const response = await axios.get(`${BASE_URL}/${slug}/jobs`, {
        params: { content: 'true' },
        timeout: 15000
      });

      const jobs = response.data?.jobs || [];
      if (!Array.isArray(jobs) || jobs.length === 0) return [];

      // Prioritize India & Remote roles first, then fill up to MAX_JOBS_PER_COMPANY
      const sorted = [...jobs].sort((a, b) => {
        const locA = (a.location?.name || '').toLowerCase();
        const locB = (b.location?.name || '').toLowerCase();
        const scoreA = /india|bengaluru|bangalore|hyderabad|pune|mumbai|chennai|noida|gurgaon|remote/.test(locA) ? 1 : 0;
        const scoreB = /india|bengaluru|bangalore|hyderabad|pune|mumbai|chennai|noida|gurgaon|remote/.test(locB) ? 1 : 0;
        return scoreB - scoreA;
      });

      return sorted.slice(0, MAX_JOBS_PER_COMPANY).map((job) => ({
        title: job.title,
        company: name,
        location: job.location?.name || 'Remote / Global',
        description: stripHtml(job.content || ''),
        url: job.absolute_url,
        postedAt: job.updated_at ? new Date(job.updated_at) : new Date()
      }));
    } catch (error) {
      if (error.response?.status !== 404) {
        console.warn(`[${this.name}] Skipped ${name} (${slug}): ${error.response?.status || error.message}`);
      }
      return [];
    }
  }

  async scrape() {
    console.log(`[${this.name}] Syncing ${this.companies.length} public Greenhouse boards...`);
    const allJobs = [];

    for (const company of this.companies) {
      const jobs = await this.fetchCompanyJobs(company);
      allJobs.push(...jobs);
      await new Promise((r) => setTimeout(r, 250));
    }

    const { saved, skipped } = await saveNormalizedJobs(allJobs, this.name);
    console.log(`[${this.name}] ✅ Found: ${allJobs.length}, Saved: ${saved}, Skipped: ${skipped}`);
    return { found: allJobs.length, saved, skipped };
  }
}

export default GreenhouseScraper;
