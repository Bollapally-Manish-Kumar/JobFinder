# AxonApply™ — End-to-End AI Job Application Workflow

> **Objective:** Design a complete, ethical, and low-friction workflow that moves a job seeker from discovering a job to submitting a high-quality application with minimal manual effort—while keeping the user firmly in control.

---

## 1. End-to-End Workflow Diagram (Flowchart)

```mermaid
flowchart TD
    %% Entry Points
    A1["1A. In-App Discovery\n(GoAxonAI Feed / AI Job Match / Saved Jobs)"] --> B["2. Pre-Flight Check\n(Auth, Ultimate Plan, Profile & Resume Vault Sync)"]
    A2["1B. Direct Browser Discovery\n(Greenhouse, Lever, Workable, Indeed, Naukri, LinkedIn)"] --> B

    B -->|Profile or Extension Incomplete| B1["Prompt Quick Setup\n(Upload PDF Resume -> AI Auto-Fill Profile\n& Connect Chrome Extension)"]
    B1 --> B
    B -->|Ready| C["3. JD Extraction & Eligibility Analysis\n(POST /api/ai/parse-jd + /api/ai/match-jd)"]

    %% Decision & Skip Logic
    C --> D{"4. AI Skip Logic &\nFit Decision"}
    D -->|SKIP: Scam / Paid Post /\nDuplicate URL / Blacklisted| D1["Log SKIPPED Event\n(POST /api/axon-apply/events)\nShow Reason Codes"]
    D -->|ASK_USER: Borderline Fit\nor Missing Key Requirement| D2["Human Gate: Confirm Proceed?\n(Show Match Score & Skill Gaps)"]
    D2 -->|User Declines| D1
    D2 -->|User Proceeds| E
    D -->|APPLY: Strong Match| E["5. Resume Intelligence\nSelect Best Resume from Vault\n(or Generate Tailored LaTeX/PDF)"]

    %% Portal Detection & Form Inspection
    E --> F["6. Portal Detection & DOM Extraction\n(Tier 1 ATS Adapter / Tier 2 Hybrid / Tier 3 Assist)"]
    F --> G{"Login / CAPTCHA /\n2FA Wall?"}
    G -->|Yes| G1["Hard Stop: Pause Automation\nUser Completes Auth or CAPTCHA Manually"]
    G1 --> F
    G -->|No| H["7. Hybrid Form-Filling Engine\n- Tier 1: Deterministic Selector Mapping\n- Tier 2: AI Field Classification (/api/ai/classify-field)\n- Tier 3: Contextual AI Answers (/api/ai/answer-question)\n- File Injection: Attach Selected Resume PDF"]

    %% Confidence & Validation Loop
    H --> I{"8. Post-Fill Validation &\nConfidence Check"}
    I -->|Low Confidence < 0.75,\nMissing Data, or Legal/EEO Field| I1["Human-in-the-Loop Drawer\nUser Edits / Confirms Field\n(Optional: Save to Profile & Q&A Bank)"]
    I1 --> H
    I -->|Multi-Page Form: Next Step?| I2["Click / Assist 'Next' ->\nSave Step State & Re-Inspect DOM"]
    I2 --> F
    I -->|All Required Fields Valid| J["9. Mandatory Human Review Gate\nHighlight Filled Fields (Green / Amber / Purple)\nUser Reviews & Clicks Final 'Submit'"]

    %% Submission & Outcome Handling
    J --> K{"10. Submission Outcome"}
    K -->|Confirmation Detected| L["11. Post-Apply Sync\nLog APPLIED to AxonApplyEvent & MyApplications\nStore Resume Version, Timestamp & Match Score"]
    K -->|Validation / Network / Portal Error| K1["Error Recovery Handler\nSurface Exact Error & Highlight Failed Fields\nOffer 1-Click Retry or Manual Completion"]
    K1 --> J
```

### System Architecture Interaction Overview

```mermaid
sequenceDiagram
    actor User
    participant WebApp as GoAxonAI Web App (React)
    participant Ext as AxonApply™ Chrome Extension (MV3)
    participant API as GoAxonAI Backend (Express + Prisma)
    participant AI as Groq LLM Engine (aiService / aiQuestion)
    participant Portal as External Job Portal (ATS)

    User->>WebApp: Upload Resume & Connect Extension
    WebApp->>Ext: window.postMessage(AXONAPPLY_CONNECT + JWT + Profile)
    Ext-->>WebApp: AXONAPPLY_CONNECTED_ACK

    User->>Portal: Opens Job Application Page (or clicks AxonApply™ in WebApp)
    Ext->>Portal: Extract JD text & DOM form schema
    Ext->>API: POST /api/ai/parse-jd & /api/ai/match-jd
    API->>AI: Analyze JD, score fit, run Skip Logic
    AI-->>API: Structured JD + Match Score + Decision
    API-->>Ext: Fit report + Best Resume recommendation

    Ext->>Ext: Tier 1 Deterministic Fill (known ATS fields + Resume PDF)
    Ext->>API: POST /api/ai/classify-field (ambiguous labels)
    Ext->>API: POST /api/ai/answer-question (open-ended questions)
    API->>AI: Classify & generate grounded candidate answers
    AI-->>API: Field mappings + confidence scores + draft answers
    API-->>Ext: Structured fill payload

    Ext->>Portal: Inject values (React/Vue-safe events) & highlight confidence
    Ext->>User: Open Co-Pilot Review Drawer (pause before Submit)
    User->>Portal: Reviews answers, resolves amber fields, clicks final "Submit"
    Ext->>API: POST /api/axon-apply/events (status: APPLIED, resumeVersion, reasonCodes)
    API-->>WebApp: Real-time update in MyApplications & Apply History
```

---

## 2. Step-by-Step Workflow Explanation

### Step 1: Application Initiation (Dual Entry Points)
Users can start an application from wherever they discover a role:
- **In-App Initiation (GoAxonAI Platform):** From the Job Feed, Saved Jobs, or AI Job Match page, the user clicks **"AxonApply™"** on a job card. The backend logs a `PENDING` `AxonApplyEvent`, pre-selects the best matching resume, and opens the external job URL with context passed to the extension.
- **Direct Browser Initiation (External Portals):** While browsing Greenhouse, Lever, Workable, Indeed, Naukri, LinkedIn, or company career pages directly, the AxonApply™ Chrome Extension detects an application form on the page and displays a non-intrusive floating **"Fill with AxonApply™"** pill.

### Step 2: User Information Collection & Processing
To minimize repetitive data entry, AxonApply™ builds a **Unified Candidate Knowledge Profile** stored in PostgreSQL (Prisma `User` model) and synced securely to the extension via the `AXONAPPLY_CONNECT` handshake:
- **Structured Profile Data:** Personal info, location, work history, education, notice period, current/expected salary, work authorization, relocation/remote preferences, and portfolio links (LinkedIn, GitHub, website).
- **Resume-First Auto-Onboarding:** When a user uploads a PDF resume, `POST /api/ai/analyze-resume-pdf` extracts text (`pdf-parse`) and uses the LLM to auto-populate structured profile fields—reducing onboarding to under 2 minutes.
- **Multi-Version Resume Vault:** Users maintain role-specific resumes (e.g., *Frontend*, *Full-Stack*, *AI/ML*) or generate tailored LaTeX/PDF resumes on demand via `/api/jobs/:id/generate-latex`.
- **Learned Q&A Memory:** Whenever a user answers a new screening question in the extension drawer, they can toggle **"Save for future applications"** so the answer is reused on similar questions later.

### Step 3: Job Description Understanding & Eligibility Analysis
Before touching any form fields, the extension extracts the Job Description (JD) and sends it to the backend:
- **JD Parsing (`POST /api/ai/parse-jd`):** Extracts normalized role title, seniority level, required vs. preferred skills, responsibilities, location/remote rules, and ATS keywords.
- **Resume ↔ JD Matching (`POST /api/ai/match-jd`):** Computes a `matchScore`, `matchedSkills`, `missingSkills`, and `experienceAlignment`.

### Step 4: Smart Skip Logic & Pre-Apply Decision
To prevent spam and protect the user from low-quality or risky postings, AxonApply™ evaluates a decision state (`APPLY`, `SKIP`, or `ASK_USER`) with explicit `reasonCodes`:
- **`SKIP`:** Automatically flags duplicate applications (via `(userId, jobUrl)` idempotency), scam signals, paid/fee-charging job posts, expired listings, or user-blacklisted companies.
- **`ASK_USER`:** Pauses when fit is borderline (e.g., match score below user threshold, hard experience mismatch, or relocation conflict) and lets the user decide whether to proceed.
- **`APPLY`:** Proceeds directly to resume selection and form filling.

### Step 5: Resume Intelligence
AxonApply™ compares the parsed JD against every resume in the user's vault and automatically selects the highest-scoring version. If the user is on the Ultimate plan and wants higher ATS alignment, they can trigger a one-click tailored PDF resume before attaching it.

### Step 6: Portal Detection & Format Handling
Different job portals behave very differently, so AxonApply™ uses a **3-Tier Portal Strategy**:

| Support Tier | Target Platforms | Handling Strategy |
| :--- | :--- | :--- |
| **Tier 1: Full Support (Dedicated Adapters)** | Greenhouse, Lever, Workable, Ashby, Standard Company Career Pages | Deterministic CSS/attribute adapters for near-instant, high-accuracy filling, backed by AI for custom screening questions. |
| **Tier 2: Partial Support (Hybrid Multi-Step)** | Indeed, Naukri, Workday, iCIMS, Taleo | Uses `MutationObserver` for dynamic React/Shadow-DOM widgets, stepped page-by-page filling, and user handoff for account creation/login. |
| **Tier 3: Assist Mode (Strict Co-Pilot)** | LinkedIn Easy Apply, Protected Enterprise Portals | Strictly human-paced co-pilot (side-panel suggestions & explicit click-to-fill per screen). No background scraping or stealth automation, respecting platform ToS. |
| **Edge Formats** | Google Forms, Typeform, Email-to-Apply | Generic semantic DOM classifier for custom forms; pre-drafted tailored email + PDF attachment for `mailto:` roles. |

### Step 7: Automated Form Filling (3-Tier Hybrid Engine)
Inside the extension content script, form fields are extracted into a compact, PII-free DOM schema (`label`, `aria-label`, `placeholder`, `name`, `type`, `options`, `required`) and filled in three progressive layers:
1. **Deterministic Mapping (Zero Latency / Zero Cost):** Standard fields (`email`, `phone`, `firstName`, `lastName`, `linkedin`, `github`) and known ATS selectors are filled instantly from local synced profile data.
2. **AI Semantic Field Classification (`POST /api/ai/classify-field`):** Unrecognized or oddly worded labels (e.g., *"Total relevant industry tenure"*) are classified into canonical profile keys with a `confidence` score (`0.0–1.0`).
3. **Contextual AI Answer Generation (`POST /api/ai/answer-question`):** Open-ended questions (*"Why do you want to join us?"*, *"Describe a challenging project"*, cover letters) are answered in first person, grounded strictly in the candidate's profile and JD context.
4. **Framework-Safe DOM Injection:** Uses native `HTMLInputElement.prototype.value` setters + dispatched `input`, `change`, and `blur` events so React/Angular/Vue controlled inputs update cleanly, and uses the `DataTransfer` API to attach the chosen PDF resume to `<input type="file">`.

### Step 8: Human-in-the-Loop (HITL) Approval & Intervention Gates
AxonApply™ is intentionally designed as an **AI Co-Pilot**, not a silent auto-spammer. Human intervention is **mandatory** at five specific gates:
1. **Final Submission ("You Click Submit"):** AxonApply™ never auto-clicks the final Submit button. The user reviews the filled form and triggers submission, preserving legal compliance and accuracy.
2. **Security & Identity Walls:** Login/sign-up, OTP/2FA, CAPTCHAs, and Cloudflare Turnstile are **never** bypassed. The extension pauses and prompts the user to complete them.
3. **Low-Confidence or Missing Fields (`confidence < 0.75`):** Highlighted in **amber** inside the side-drawer so the user can verify or enter the value (with 1-click "Save to Profile").
4. **Sensitive / Legal / Demographic Disclosures:** EEO questions (gender, ethnicity, disability, veteran status), legal attestations, non-compete clauses, and salary expectations (when not pre-configured) always require explicit user confirmation.
5. **Borderline Eligibility (`ASK_USER`):** User approves overriding a soft skip warning.

### Step 9: Error Handling, Missing Information & Failure Recovery
Aligned with GoAxonAI's **No Silent Fallbacks** policy (`AIServiceError`), every issue is surfaced clearly with actionable recovery:
- **Missing Profile Data:** Detected before or during fill → inline prompt in the side-drawer → syncs back to the user's GoAxonAI profile (`PATCH /api/profile`) so it is never asked twice.
- **Form Validation Failures:** Post-fill verification checks HTML5 `checkValidity()`, missing required inputs, and visible portal error banners; failed fields are highlighted in **red** with a jump-to-field button.
- **AI / API Outages or Rate Limits (429/5xx):** Retries with exponential backoff; if the LLM remains unavailable, Tier 1 deterministic profile fields still fill normally while open-ended fields are flagged for manual input with an explicit error banner.
- **Auth Token Expiry:** Extension detects `401 Unauthorized`, sets status to `reconnect_required`, and prompts a 1-click reconnect from `/axon-apply`.
- **Mid-Flow Page Reload / Crash:** Multi-step progress is checkpointed locally per `jobUrl` and logged as `PENDING` in `AxonApplyEvent`, allowing seamless resume without duplicate submissions.

### Step 10: Post-Application Tracking & Final User Experience
Once the user clicks **Submit** and the extension detects the confirmation state (URL pattern, thank-you DOM text, or manual "Mark as Applied" click):
- The extension posts an idempotent update to `POST /api/axon-apply/events` (`status: APPLIED`, `resumeVersion`, `platform`, `appliedAt`).
- The job automatically syncs into **My Applications** with status tracking (`APPLIED → INTERVIEW → OFFER / REJECTED`), match score, and the exact resume version used.

#### What the Final User Experience Looks Like
- **Setup (< 2 minutes):** Upload resume → AI builds profile → Install Chrome Extension → Click **Connect Extension**.
- **Per-Job Flow (< 30 seconds):** Open job → Click **AxonApply™** → Sleek dark-mode Co-Pilot drawer (`#0B0B0F` Deep Black / `#6870FF` Violet Blue) displays a live checklist:
  - `✓ JD Analyzed (88% Match)`
  - `✓ Best Resume Attached (FullStack_v3.pdf)`
  - `✓ 14/15 Fields Auto-Filled`
  - `⚠ 1 Field Needs Review ("Expected Joining Date")`
- **Visual Confidence Badges on Page:**
  - **Green Outline:** High-confidence profile match.
  - **Purple Outline:** AI-generated open-ended response (editable inline).
  - **Amber Outline:** Low confidence / missing data / legal disclosure requiring human input.
- **Submit & Forget:** User clicks **Submit** → Toast confirms *"Application logged to GoAxonAI"* → Move straight to the next matched role.

---

## 3. AI Components & Technologies Required

### 3.1 Existing GoAxonAI Stack (Already Built / Partially Integrated)

| Component | Technology / Module | Role in AxonApply™ Workflow |
| :--- | :--- | :--- |
| **LLM Inference Engine** | Groq SDK (`backend/src/utils/groqClient.js`) — `qwen/qwen3.8-27b` & `openai/gpt-oss-20b` | Ultra-low-latency structured JSON extraction, field classification, and natural first-person answer generation. |
| **Resume & JD Intelligence** | `backend/src/services/aiService.js` + `aiPrototypeController.js` (`/api/ai/analyze-resume-pdf`, `/api/ai/parse-jd`, `/api/ai/match-jd`) | Extracts PDF text (`pdf-parse`), parses JD requirements, computes ATS & match scores, and identifies skill gaps. |
| **Form Field & Q&A AI** | `backend/src/controllers/aiQuestionController.js` (`/api/ai/classify-field`, `/api/ai/answer-question`) | Classifies unknown form labels into canonical profile keys with confidence scores; drafts grounded answers for open-ended questions. |
| **Application Event Store** | PostgreSQL + Prisma (`User`, `Job`, `JobApplication`, `AxonApplyEvent`) & `axonApplyController.js` | Stores extended candidate profile, idempotent per-URL apply events, decision codes (`APPLY`/`SKIP`/`ASK_USER`), and audit history. |
| **Tailored Resume Engine** | `jobMatchController.js` (`/api/jobs/:id/generate-latex`) + `latexToPdf.js` | Generates JD-tailored LaTeX/PDF resumes for high-priority roles. |
| **Browser Co-Pilot Runtime** | Chrome Extension (Manifest V3) + `window.postMessage` bridge (`AxonApply.jsx`) | Runs inside the user's own authenticated browser session; reads DOM, injects values, attaches PDFs, and renders the HITL review drawer. |

### 3.2 Recommended Next-Generation AI & Engineering Additions

| Component | Proposed Technology | Purpose |
| :--- | :--- | :--- |
| **Semantic Q&A Memory (RAG)** | `pgvector` (PostgreSQL extension) + lightweight text embeddings | Retrieves the user's previously approved answers to similar screening questions, cutting LLM calls, latency, and repetition. |
| **Strict Structured Output Schemas** | JSON Schema / Zod validation on LLM responses | Guarantees deterministic `fieldType`, `confidence`, and dropdown `selectedOption` outputs without JSON parse failures. |
| **Accessibility-Tree DOM Serializer** | Lightweight content-script extractor (`role`, `aria-label`, `<label for>`, fieldset legend) | Produces clean, token-efficient form representations across React, Shadow DOM, and nested iframes. |
| **Dropdown & Combobox Semantic Matcher** | Fast small-model / embedding similarity matcher | Maps candidate values (e.g., `"B.Tech CS"`, `"India"`) to exact portal `<option>` text (e.g., `"Bachelor of Technology"`, `"IN (+91)"`). |
| **Batch Field Classification Endpoint** | `POST /api/ai/classify-fields-batch` | Classifies all unknown fields on a page in **one** LLM call instead of N sequential requests, reducing fill latency from ~8s to < 1.5s. |
| **Scam & Quality Classifier** | Rule-based heuristics + lightweight LLM classifier | Detects fee-charging posts, fake recruiters, and expired/referral-only jobs for Skip Logic. |

---

## 4. Possible Challenges & Proposed Solutions

| # | Challenge | Impact | Proposed Solution |
| :--- | :--- | :--- | :--- |
| **1** | **Fragmented & Frequently Changing ATS DOMs** (Workday, Greenhouse, Lever, custom portals) | Hardcoded CSS selectors break silently when portals update their UI. | Use a **3-tier fallback stack**: lightweight versioned ATS adapters → ARIA/label accessibility-tree heuristics → batched LLM semantic field classification. Add telemetry to detect adapter drop-offs early. |
| **2** | **React / Angular / Vue Controlled Inputs & Shadow DOM** | Setting `element.value = "..."` directly gets overwritten on form submit or ignored by SPA state. | Use native `Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set`, dispatch `input`/`change`/`blur` events with `{ bubbles: true, composed: true }`, and traverse open Shadow Roots recursively. |
| **3** | **Anti-Bot Systems, CAPTCHAs & Portal ToS Restrictions** (LinkedIn, Cloudflare, Workday) | Automated submission can trigger account bans, IP blocks, or legal/ToS violations. | Enforce **ethical human-in-the-loop design**: run strictly inside the user's browser session, never store third-party credentials, never bypass CAPTCHAs, enforce Assist Mode on LinkedIn, and require manual final Submit. |
| **4** | **AI Hallucinations & Inaccurate Claims** | Fabricating years of experience, visas, or skills damages candidate credibility and causes interview rejection. | Ground all prompts strictly in the candidate's verified profile + resume text; instruct the model to return `NEEDS_USER_INPUT` rather than guessing; highlight all AI-generated text in purple and low-confidence fields (`< 0.75`) in amber for mandatory review. |
| **5** | **Custom Searchable Dropdowns & File Uploads** | Non-native `<div>`-based dropdowns (e.g., React-Select, Workday picklists) and `<input type="file">` resist standard filling. | For file inputs, construct a `File` object and assign via `DataTransfer` API. For custom comboboxes, simulate click → type query → wait via `MutationObserver` → match option text semantically; fall back to amber manual highlight if options don't resolve. |
| **6** | **Multi-Page Application Wizards & State Loss** | Navigating across 4–6 pages (e.g., Workday) can lose context or re-trigger redundant API calls. | Persist per-tab application state in `chrome.storage.session` keyed by canonical `jobUrl`, cache JD analysis + resume selection for the session, and re-run only the form-fill stage on each wizard step. |
| **7** | **LLM Latency & API Cost at Scale** | Calling `/api/ai/classify-field` once per input field (20+ fields) creates slow UX and high token usage. | Fill standard fields locally (Tier 1), batch all remaining unknown fields into a single `/api/ai/classify-fields-batch` call, cache common ATS field mappings, and reuse `pgvector` Q&A memory before invoking the LLM. |
| **8** | **Data Privacy & PII Exposure** | Candidate resumes contain sensitive PII (phone, address, DOB, salary, demographics). | Never send raw credentials; strip unnecessary PII from field-classification requests (send labels only); encrypt data in transit (HTTPS + short-lived JWT); allow one-click extension disconnect and local storage wipe. |
| **9** | **Duplicate Applications & Tracking Drift** | Users applying across multiple portals may accidentally re-apply to the same role or lose track of which resume was sent. | Enforce idempotency via Prisma's `@@unique([userId, jobUrl])` on `AxonApplyEvent`, normalize URLs (strip UTM/tracking query params), warn the user immediately if already applied, and log exact `resumeVersion` on every submission. |

---

## 5. Implementation Roadmap (Incremental Rollout)

1. **Phase 1 — Core Co-Pilot (MVP):** Profile sync (`AXONAPPLY_CONNECT`), Tier 1 adapters (Greenhouse, Lever, Workable), PDF resume attachment, `/api/ai/classify-field` + `/api/ai/answer-question`, mandatory human review drawer, and `AxonApplyEvent` logging.
2. **Phase 2 — Intelligence & Speed:** Batched field classification (`/api/ai/classify-fields-batch`), Resume Vault auto-selection via `/api/ai/match-jd`, Skip Logic reason codes, and inline "Save Missing Field to Profile" write-back.
3. **Phase 3 — Scale & Memory:** `pgvector` Learned Q&A Memory, Tier 2 multi-step wizard support (Workday, Indeed, Naukri), LinkedIn Assist Mode side-panel, and post-apply analytics in `MyApplications`.
