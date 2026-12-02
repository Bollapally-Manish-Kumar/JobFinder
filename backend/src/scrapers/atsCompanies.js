/**
 * Curated Registry of Companies with Official Public ATS JSON Feeds
 * 100% Free · No API Key · No HTML Scraping · Direct Company Career Links
 *
 * Add or remove slugs anytime — invalid/moved boards are skipped gracefully.
 */

export const ATS_COMPANIES = {
  // https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true
  greenhouse: [
    { slug: 'stripe', name: 'Stripe' },
    { slug: 'postman', name: 'Postman' },
    { slug: 'browserstack', name: 'BrowserStack' },
    { slug: 'razorpaysoftwareprivatelimited', name: 'Razorpay' },
    { slug: 'phonepe', name: 'PhonePe' },
    { slug: 'databricks', name: 'Databricks' },
    { slug: 'cloudflare', name: 'Cloudflare' },
    { slug: 'mongodb', name: 'MongoDB' },
    { slug: 'coinbase', name: 'Coinbase' },
    { slug: 'airbnb', name: 'Airbnb' },
    { slug: 'figma', name: 'Figma' },
    { slug: 'gitlab', name: 'GitLab' },
    { slug: 'rubrik', name: 'Rubrik' },
    { slug: 'twilio', name: 'Twilio' },
    { slug: 'discord', name: 'Discord' },
    { slug: 'zscaler', name: 'Zscaler' },
    { slug: 'freshworks', name: 'Freshworks' },
    { slug: 'chargebee', name: 'Chargebee' }
  ],

  // https://api.lever.co/v0/postings/{slug}?mode=json
  lever: [
    { slug: 'atlassian', name: 'Atlassian' },
    { slug: 'netflix', name: 'Netflix' },
    { slug: 'spotify', name: 'Spotify' },
    { slug: 'palantir', name: 'Palantir' },
    { slug: 'meesho', name: 'Meesho' },
    { slug: 'cred', name: 'CRED' },
    { slug: 'swiggy', name: 'Swiggy' },
    { slug: 'paytm', name: 'Paytm' },
    { slug: 'coupa', name: 'Coupa' },
    { slug: 'plaid', name: 'Plaid' }
  ],

  // https://api.ashbyhq.com/posting-api/job-board/{slug}
  ashby: [
    { slug: 'openai', name: 'OpenAI' },
    { slug: 'vercel', name: 'Vercel' },
    { slug: 'linear', name: 'Linear' },
    { slug: 'notion', name: 'Notion' },
    { slug: 'perplexity', name: 'Perplexity' },
    { slug: 'ramp', name: 'Ramp' },
    { slug: 'replit', name: 'Replit' },
    { slug: 'supabase', name: 'Supabase' }
  ],

  // https://api.smartrecruiters.com/v1/companies/{slug}/postings
  smartrecruiters: [
    { slug: 'Visa', name: 'Visa' },
    { slug: 'BoschGroup', name: 'Bosch' },
    { slug: 'ServiceNow', name: 'ServiceNow' },
    { slug: 'Eurofins', name: 'Eurofins' },
    { slug: 'PublicisGroupe', name: 'Publicis Groupe' },
    { slug: 'Sutherland', name: 'Sutherland' }
  ],

  // Official Workday CXS JSON API — Direct MNC India career portals (zero API key)
  // https://{tenant}.{wd}.myworkdayjobs.com/wday/cxs/{tenant}/{site}/jobs
  workday: [
    { tenant: 'nvidia', wd: 'wd5', site: 'NVIDIAExternalCareerSite', name: 'NVIDIA' },
    { tenant: 'adobe', wd: 'wd5', site: 'external_experienced', name: 'Adobe' },
    { tenant: 'pwc', wd: 'wd3', site: 'Global_Experienced_Careers', name: 'PwC' },
    { tenant: 'ms', wd: 'wd5', site: 'External', name: 'Morgan Stanley' },
    { tenant: 'intel', wd: 'wd1', site: 'External', name: 'Intel' },
    { tenant: 'target', wd: 'wd5', site: 'targetcareers', name: 'Target' },
    { tenant: 'mastercard', wd: 'wd1', site: 'CorporateCareers', name: 'Mastercard' },
    { tenant: 'qualcomm', wd: 'wd5', site: 'External', name: 'Qualcomm' },
    { tenant: 'salesforce', wd: 'wd12', site: 'External_Career_Site', name: 'Salesforce' },
    { tenant: 'walmart', wd: 'wd5', site: 'WalmartExternal', name: 'Walmart Global Tech' }
  ]
};

export default ATS_COMPANIES;
