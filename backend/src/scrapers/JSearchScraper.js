/**
 * JSearch API Connector (RapidAPI — Google for Jobs aggregator)
 * Legally aggregates LinkedIn, Indeed, Naukri, Glassdoor, Wipro, TCS, Accenture, Infosys
 * Requires JSEARCH_API_KEY in .env (gracefully skips when unset)
 * Rate Limit: Quota-managed (run once daily via runQuotaManagedSync)
 */

import axios from 'axios';
import { saveNormalizedJobs } from './jobUtils.js';

const BASE_URL = 'https://jsearch.p.rapidapi.com/search';

const QUERIES = [
  'Software Engineer in India',
  'Frontend OR Full Stack Developer Bengaluru',
  'Wipro OR TCS OR Accenture OR Infosys software engineer India',
  'Data Analyst OR AI Engineer India'
];

export class JSearchScraper {
  constructor() {
    this.name = 'JSearch';
    this.apiKey = process.env.JSEARCH_API_KEY;
  }

  async searchQuery(query) {
    try {
      const response = await axios.get(BASE_URL, {
        headers: {
          'X-RapidAPI-Key': this.apiKey,
          'X-RapidAPI-Host': 'jsearch.p.rapidapi.com'
        },
        params: {
          query,
          page: '1',
          num_pages: '1',
          date_posted: 'week'
        },
        timeout: 25000
      });

      const results = response.data?.data || [];
      return results.map((job) => {
        const locationParts = [job.job_city, job.job_state, job.job_country].filter(Boolean);
        const salary = job.job_min_salary && job.job_max_salary
          ? `${job.job_salary_currency || ''} ${job.job_min_salary} - ${job.job_max_salary}`.trim()
          : null;

        return {
          title: job.job_title,
          company: job.employer_name || 'Unknown Company',
          location: locationParts.join(', ') || (job.job_is_remote ? 'Remote' : 'India'),
          description: job.job_description || '',
          salary,
          url: job.job_apply_link || job.job_google_link,
          remote: Boolean(job.job_is_remote),
          postedAt: job.job_posted_at_datetime_utc ? new Date(job.job_posted_at_datetime_utc) : new Date()
        };
      });
    } catch (error) {
      console.warn(`[${this.name}] Query "${query}" failed: ${error.response?.status || error.message}`);
      return [];
    }
  }

  async scrape() {
    if (!this.apiKey) {
      console.log(`[${this.name}] ℹ️ Skipping — JSEARCH_API_KEY not configured in .env`);
      return { found: 0, saved: 0, skipped: 0 };
    }

    console.log(`[${this.name}] Syncing India & MNC openings via Google Jobs (JSearch)...`);
    const allJobs = [];

    for (const query of QUERIES) {
      const jobs = await this.searchQuery(query);
      allJobs.push(...jobs);
      await new Promise((r) => setTimeout(r, 1000));
    }

    const { saved, skipped } = await saveNormalizedJobs(allJobs, this.name);
    console.log(`[${this.name}] ✅ Found: ${allJobs.length}, Saved: ${saved}, Skipped: ${skipped}`);
    return { found: allJobs.length, saved, skipped };
  }
}

export default JSearchScraper;
