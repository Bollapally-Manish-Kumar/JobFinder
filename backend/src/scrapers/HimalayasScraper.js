/**
 * Himalayas Public Jobs API Connector
 * Free public JSON feed — NO API key, NO HTML scraping
 * Endpoint: https://himalayas.app/jobs/api
 */

import axios from 'axios';
import { stripHtml, saveNormalizedJobs } from './jobUtils.js';

const BASE_URL = 'https://himalayas.app/jobs/api';

export class HimalayasScraper {
  constructor() {
    this.name = 'Himalayas';
  }

  async scrape() {
    console.log(`[${this.name}] Fetching remote & APAC jobs from Himalayas API...`);

    try {
      const response = await axios.get(BASE_URL, {
        params: { limit: 50 },
        timeout: 20000
      });

      const jobs = response.data?.jobs || [];
      if (!Array.isArray(jobs) || jobs.length === 0) {
        return { found: 0, saved: 0, skipped: 0 };
      }

      const mapped = jobs.map((job) => {
        const restrictions = Array.isArray(job.locationRestrictions) && job.locationRestrictions.length > 0
          ? job.locationRestrictions.join(', ')
          : 'Remote Worldwide';

        const salary = job.minSalary && job.maxSalary
          ? `${job.currency || 'USD'} ${job.minSalary} - ${job.maxSalary}`
          : null;

        return {
          title: job.title,
          company: job.companyName || 'Unknown Company',
          location: restrictions,
          description: stripHtml(job.description || job.excerpt || ''),
          salary,
          url: job.applicationLink || job.guid,
          remote: true,
          postedAt: job.pubDate ? new Date(job.pubDate * 1000) : new Date()
        };
      });

      const { saved, skipped } = await saveNormalizedJobs(mapped, this.name);
      console.log(`[${this.name}] ✅ Found: ${mapped.length}, Saved: ${saved}, Skipped: ${skipped}`);
      return { found: mapped.length, saved, skipped };
    } catch (error) {
      console.error(`[${this.name}] ❌ Error: ${error.message}`);
      return { found: 0, saved: 0, skipped: 0 };
    }
  }
}

export default HimalayasScraper;
