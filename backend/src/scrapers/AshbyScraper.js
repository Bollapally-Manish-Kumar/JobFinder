/**
 * Ashby Public Job Board API Connector
 * Official public JSON API — NO API key, NO HTML scraping
 */

import axios from 'axios';
import { ATS_COMPANIES } from './atsCompanies.js';
import { stripHtml, saveNormalizedJobs } from './jobUtils.js';

const BASE_URL = 'https://api.ashbyhq.com/posting-api/job-board';
const MAX_JOBS_PER_COMPANY = 20;

export class AshbyScraper {
  constructor(companies = ATS_COMPANIES.ashby) {
    this.name = 'Ashby';
    this.companies = companies;
  }

  async fetchCompanyJobs({ slug, name }) {
    try {
      const response = await axios.get(`${BASE_URL}/${slug}`, {
        timeout: 15000
      });

      const jobs = response.data?.jobs || [];
      if (!Array.isArray(jobs) || jobs.length === 0) return [];

      return jobs.slice(0, MAX_JOBS_PER_COMPANY).map((job) => ({
        title: job.title,
        company: name,
        location: job.location || (job.isRemote ? 'Remote' : 'Global'),
        description: stripHtml(job.descriptionPlain || job.descriptionHtml || ''),
        url: job.jobUrl || job.applyUrl,
        remote: Boolean(job.isRemote),
        postedAt: job.publishedAt ? new Date(job.publishedAt) : new Date()
      }));
    } catch (error) {
      if (error.response?.status !== 404) {
        console.warn(`[${this.name}] Skipped ${name} (${slug}): ${error.response?.status || error.message}`);
      }
      return [];
    }
  }

  async scrape() {
    console.log(`[${this.name}] Syncing ${this.companies.length} public Ashby boards...`);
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

export default AshbyScraper;
