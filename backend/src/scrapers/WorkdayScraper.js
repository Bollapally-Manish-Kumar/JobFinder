/**
 * Workday CXS Public JSON Connector
 * Direct official MNC career portals (NVIDIA, Adobe, PwC, Morgan Stanley, Intel, etc.)
 * NO API key · NO HTML scraping · Polite rate-limiting with 429 backoff
 */

import axios from 'axios';
import { ATS_COMPANIES } from './atsCompanies.js';
import { saveNormalizedJobs } from './jobUtils.js';

const MAX_JOBS_PER_COMPANY = 20;
const REQUEST_SPACING_MS = 2000;

export class WorkdayScraper {
  constructor(companies = ATS_COMPANIES.workday) {
    this.name = 'Workday';
    this.companies = companies;
  }

  async fetchCompanyJobs({ tenant, wd, site, name }, attempt = 1) {
    const endpoint = `https://${tenant}.${wd}.myworkdayjobs.com/wday/cxs/${tenant}/${site}/jobs`;
    const basePortalUrl = `https://${tenant}.${wd}.myworkdayjobs.com/en-US/${site}`;

    try {
      const response = await axios.post(
        endpoint,
        {
          appliedFacets: {},
          limit: MAX_JOBS_PER_COMPANY,
          offset: 0,
          searchText: 'India'
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          timeout: 15000
        }
      );

      const postings = response.data?.jobPostings || [];
      if (!Array.isArray(postings) || postings.length === 0) return [];

      return postings
        .filter((p) => p.title && p.externalPath)
        .map((job) => {
          const locationText = job.locationsText || 'India';
          const isRemote = /remote/i.test(locationText);
          return {
            title: job.title,
            company: name,
            location: locationText.includes('India') || isRemote ? locationText : `${locationText} (India)`,
            description: `${job.title} at ${name}. Location: ${locationText}. Posted: ${job.postedOn || 'Recently'}. Direct official ${name} career portal opening.`,
            url: `${basePortalUrl}${job.externalPath}`,
            remote: isRemote,
            postedAt: new Date()
          };
        });
    } catch (error) {
      const status = error.response?.status;
      if (status === 429 && attempt < 2) {
        await new Promise((r) => setTimeout(r, 3500));
        return this.fetchCompanyJobs({ tenant, wd, site, name }, attempt + 1);
      }
      console.warn(`[${this.name}] Skipped ${name} (${tenant}): ${status || error.message}`);
      return [];
    }
  }

  async scrape() {
    console.log(`[${this.name}] Syncing ${this.companies.length} MNC Workday CXS India career portals...`);
    const allJobs = [];

    for (const company of this.companies) {
      const jobs = await this.fetchCompanyJobs(company);
      allJobs.push(...jobs);
      // Polite spacing prevents Workday burst 429s
      await new Promise((r) => setTimeout(r, REQUEST_SPACING_MS));
    }

    const { saved, skipped } = await saveNormalizedJobs(allJobs, this.name);
    console.log(`[${this.name}] ✅ Found: ${allJobs.length}, Saved: ${saved}, Skipped: ${skipped}`);
    return { found: allJobs.length, saved, skipped };
  }
}

export default WorkdayScraper;
