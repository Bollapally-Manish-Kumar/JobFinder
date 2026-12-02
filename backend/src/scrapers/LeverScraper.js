/**
 * Lever Public Postings API Connector
 * Official public JSON API — NO API key, NO HTML scraping
 * Docs: https://github.com/lever/postings-api
 */

import axios from 'axios';
import { ATS_COMPANIES } from './atsCompanies.js';
import { stripHtml, saveNormalizedJobs } from './jobUtils.js';

const BASE_URL = 'https://api.lever.co/v0/postings';
const MAX_JOBS_PER_COMPANY = 25;

export class LeverScraper {
  constructor(companies = ATS_COMPANIES.lever) {
    this.name = 'Lever';
    this.companies = companies;
  }

  async fetchCompanyJobs({ slug, name }) {
    try {
      const response = await axios.get(`${BASE_URL}/${slug}`, {
        params: { mode: 'json' },
        timeout: 15000
      });

      const jobs = response.data || [];
      if (!Array.isArray(jobs) || jobs.length === 0) return [];

      const sorted = [...jobs].sort((a, b) => {
        const locA = (a.categories?.location || '').toLowerCase();
        const locB = (b.categories?.location || '').toLowerCase();
        const scoreA = /india|bengaluru|bangalore|hyderabad|pune|mumbai|chennai|remote/.test(locA) ? 1 : 0;
        const scoreB = /india|bengaluru|bangalore|hyderabad|pune|mumbai|chennai|remote/.test(locB) ? 1 : 0;
        return scoreB - scoreA;
      });

      return sorted.slice(0, MAX_JOBS_PER_COMPANY).map((job) => ({
        title: job.text,
        company: name,
        location: job.categories?.location || job.workplaceType || 'Remote / Global',
        description: stripHtml(job.descriptionPlain || job.description || ''),
        url: job.hostedUrl || job.applyUrl,
        remote: job.workplaceType === 'remote',
        postedAt: job.createdAt ? new Date(job.createdAt) : new Date()
      }));
    } catch (error) {
      if (error.response?.status !== 404) {
        console.warn(`[${this.name}] Skipped ${name} (${slug}): ${error.response?.status || error.message}`);
      }
      return [];
    }
  }

  async scrape() {
    console.log(`[${this.name}] Syncing ${this.companies.length} public Lever boards...`);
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

export default LeverScraper;
