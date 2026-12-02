/**
 * SmartRecruiters Public Posting API Connector
 * Official public JSON API for enterprises & MNCs — NO API key, NO HTML scraping
 * Docs: https://developers.smartrecruiters.com/reference/getpostings
 */

import axios from 'axios';
import { ATS_COMPANIES } from './atsCompanies.js';
import { saveNormalizedJobs } from './jobUtils.js';

const BASE_URL = 'https://api.smartrecruiters.com/v1/companies';
const MAX_JOBS_PER_COMPANY = 25;

export class SmartRecruitersScraper {
  constructor(companies = ATS_COMPANIES.smartrecruiters) {
    this.name = 'SmartRecruiters';
    this.companies = companies;
  }

  async fetchCompanyJobs({ slug, name }) {
    try {
      // Request India-located roles first; fallback to general global postings if few India roles
      let postings = [];
      try {
        const indiaRes = await axios.get(`${BASE_URL}/${slug}/postings`, {
          params: { country: 'in', limit: MAX_JOBS_PER_COMPANY },
          timeout: 15000
        });
        postings = indiaRes.data?.content || [];
      } catch {
        // Fallback below
      }

      if (postings.length < 5) {
        const globalRes = await axios.get(`${BASE_URL}/${slug}/postings`, {
          params: { limit: MAX_JOBS_PER_COMPANY },
          timeout: 15000
        });
        const globalPostings = globalRes.data?.content || [];
        const seenIds = new Set(postings.map((p) => p.id));
        for (const p of globalPostings) {
          if (!seenIds.has(p.id) && postings.length < MAX_JOBS_PER_COMPANY) {
            postings.push(p);
          }
        }
      }

      return postings.map((job) => {
        const city = job.location?.city;
        const country = job.location?.country?.toUpperCase();
        const locationStr = [city, country].filter(Boolean).join(', ') || 'Global';
        const refUrl = `https://jobs.smartrecruiters.com/${slug}/${job.id}`;

        return {
          title: job.name,
          company: job.company?.name || name,
          location: job.location?.remote ? `${locationStr} (Remote)` : locationStr,
          description: `${job.name} at ${job.company?.name || name} (${job.department?.label || 'Engineering & Operations'}). Experience level: ${job.experienceLevel?.label || 'Not specified'}.`,
          experience: job.experienceLevel?.label || null,
          url: refUrl,
          remote: Boolean(job.location?.remote),
          postedAt: job.releasedDate ? new Date(job.releasedDate) : new Date()
        };
      });
    } catch (error) {
      if (error.response?.status !== 404) {
        console.warn(`[${this.name}] Skipped ${name} (${slug}): ${error.response?.status || error.message}`);
      }
      return [];
    }
  }

  async scrape() {
    console.log(`[${this.name}] Syncing ${this.companies.length} SmartRecruiters MNC boards...`);
    const allJobs = [];

    for (const company of this.companies) {
      const jobs = await this.fetchCompanyJobs(company);
      allJobs.push(...jobs);
      await new Promise((r) => setTimeout(r, 300));
    }

    const { saved, skipped } = await saveNormalizedJobs(allJobs, this.name);
    console.log(`[${this.name}] ✅ Found: ${allJobs.length}, Saved: ${saved}, Skipped: ${skipped}`);
    return { found: allJobs.length, saved, skipped };
  }
}

export default SmartRecruitersScraper;
