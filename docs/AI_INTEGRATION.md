# GoAxonAI — AI Integration & API Technical Documentation

_Deliverable for `Tasks/Task1.txt` — AI Resume Analysis Prototype, Job-Resume Matching Prototype, and AI Backend Integration API_

---

## 1. Visual Design & Color Palette

The application uses the **Deep Black & Violet Blue** color system defined in `color_pallete.jpeg`:

| Swatch Name | Hex Code | Usage |
| :--- | :--- | :--- |
| **Deep Black** | `#0B0B0F` | Primary application canvas, sidebar, and page background (`bg-dark-900`) |
| **Violet Blue** | `#6870FF` | Primary brand accent, buttons, active highlights, glows, and badges (`primary-500`) |
| **Soft White** | `#F4F6FF` | Primary foreground typography and high-contrast surfaces (`dark-50`) |
| **Cool Gray** | `#8A8F98` | Secondary text, input placeholders, muted icons, and subtle borders (`dark-400`) |

---

## 2. AI Module Architecture

```
GoAxonAI_main/backend/src/
├── utils/
│   └── groqClient.js               # Lazy-initialized Groq SDK client (qwen/qwen3.8-27b & openai/gpt-oss-20b)
├── services/
│   └── aiService.js                # Core AI Module: Resume Analysis, JD Processing, JD-Resume Matching, PDF Extraction
├── controllers/
│   ├── aiPrototypeController.js    # Handlers for /api/ai/status, /analyze-resume, /parse-jd, /match-jd
│   ├── aiMatchController.js        # Handlers for /api/ai-match/analyze & /check-access
│   ├── pdfResumeController.js      # Handlers for /api/ai-match/upload-pdf
│   ├── jobMatchController.js       # Handlers for /api/jobs/:id/details & /generate-latex
│   └── resumeController.js         # Handler for /api/resume/generate
└── routes/
    ├── ai.js                       # Mounted at /api/ai
    ├── aiMatchRoutes.js            # Mounted at /api/ai-match
    └── resume.js                   # Mounted at /api/resume
```

### Error Handling Policy (No Silent Fallbacks)
- All AI endpoints execute live requests against the Groq API (`GROQ_API_KEY`).
- **No fake or hardcoded fallback data is returned on failure.** If the API key is missing, rate-limited, or returns malformed data, `aiService.js` throws an `AIServiceError` containing `statusCode`, `code`, `message`, and `details`.
- The frontend (`AIJobMatch.jsx` and `ResumeBuilder.jsx`) catches any error response and renders a prominent **on-screen Error Alert Banner** with the exact error code, HTTP status, and message.

---

## 3. AI API Endpoints Reference

All `/api/ai/*`, `/api/ai-match/*`, and `/api/resume/*` endpoints are **unlocked for all authenticated users** (pass `Authorization: Bearer <JWT_TOKEN>`).

### 3.1 `GET /api/ai/status`
Returns the health and configuration status of the AI service.

**Response (`200 OK`):**
```json
{
  "success": true,
  "configured": true,
  "provider": "groq",
  "model": "qwen/qwen3.8-27b",
  "fallbackEnabled": false,
  "endpoints": [
    "GET  /api/ai/status",
    "POST /api/ai/analyze-resume",
    "POST /api/ai/analyze-resume-pdf",
    "POST /api/ai/parse-jd",
    "POST /api/ai/match-jd",
    "POST /api/ai/match-jd-pdf",
    "POST /api/ai/answer-question",
    "POST /api/ai/classify-field"
  ]
}
```

---

### 3.2 `POST /api/ai/analyze-resume` (AI Resume Analysis Prototype)
Analyzes resume text for ATS compatibility, section scores, skills, strengths, gaps, and improvements.

**Request Body:**
```json
{
  "resumeText": "Full candidate resume text (minimum 50 characters)..."
}
```

**Response (`200 OK`):**
```json
{
  "success": true,
  "analysis": {
    "atsScore": 85,
    "summary": "Strong Full-Stack Engineer profile with clear technical skills and quantified impact.",
    "profile": {
      "name": "Aniketh Galla",
      "email": "aniketh@example.com",
      "phone": "+91 9876543210",
      "experienceLevel": "junior",
      "yearsOfExperience": 2,
      "education": "B.Tech in Computer Science",
      "technicalSkills": ["JavaScript", "TypeScript", "React", "Node.js", "PostgreSQL"],
      "softSkills": ["Problem Solving"],
      "domains": ["Web Development", "AI/ML"],
      "keywords": ["REST APIs", "Prisma", "LLM"]
    },
    "sectionScores": {
      "contactInfo": 95,
      "summary": 85,
      "skills": 90,
      "experience": 82,
      "education": 85,
      "formatting": 80
    },
    "strengths": ["Quantified engineering impact", "Modern full-stack and AI skillset"],
    "weaknesses": ["Could include more cloud architecture details"],
    "recommendations": ["Add links to deployed projects", "Highlight testing frameworks used"],
    "model": "qwen/qwen3.8-27b"
  }
}
```

---

### 3.3 `POST /api/ai/analyze-resume-pdf`
Multipart PDF upload version of the AI Resume Analysis Prototype (`form-data` field `resume`).

---

### 3.4 `POST /api/ai/parse-jd` (Job-Description Processing)
Extracts structured requirements, skills, responsibilities, and keywords from raw job description text.

**Request Body:**
```json
{
  "jobDescription": "Full job description text (minimum 30 characters)..."
}
```

**Response (`200 OK`):**
```json
{
  "success": true,
  "jdAnalysis": {
    "roleTitle": "Full-Stack AI Engineer",
    "experienceLevel": "mid",
    "requiredSkills": ["JavaScript", "React", "Node.js", "Express", "PostgreSQL"],
    "preferredSkills": ["Kubernetes", "AWS", "Redis"],
    "responsibilities": ["Build AI resume analysis and job-matching endpoints"],
    "keywords": ["LLM", "Prisma", "REST API"],
    "summary": "Full-Stack AI Engineer role focused on React, Node.js, and LLM integrations.",
    "model": "qwen/qwen3.8-27b"
  }
}
```

---

### 3.5 `POST /api/ai/match-jd` (Direct JD ↔ Resume Matching Prototype)
Matches a candidate's resume text directly against any target Job Description.

**Request Body:**
```json
{
  "resumeText": "Candidate resume text...",
  "jobDescription": "Target job description text...",
  "jobTitle": "Full-Stack AI Engineer",
  "company": "GoAxonAI"
}
```

**Response (`200 OK`):**
```json
{
  "success": true,
  "match": {
    "matchScore": 86,
    "matchLevel": "STRONG_MATCH",
    "summary": "Candidate meets all core full-stack and AI integration requirements.",
    "matchedSkills": ["JavaScript", "React", "Node.js", "Express", "PostgreSQL"],
    "missingSkills": ["Kubernetes", "Redis"],
    "keywordCoverage": 82,
    "experienceAlignment": "MEETS",
    "strengthsForRole": ["Direct experience building Groq LLM and Prisma APIs"],
    "recommendations": ["Mention any container orchestration or caching experience"],
    "jdAnalysis": {
      "roleTitle": "Full-Stack AI Engineer",
      "experienceLevel": "mid",
      "requiredSkills": ["JavaScript", "React", "Node.js", "Express", "PostgreSQL"],
      "preferredSkills": ["Kubernetes", "AWS", "Redis"]
    },
    "model": "qwen/qwen3.8-27b"
  }
}
```

---

### 3.6 `POST /api/ai/match-jd-pdf`
Multipart PDF upload version of the JD ↔ Resume Matching Prototype (`form-data` fields: `resume` (PDF file), `jobDescription`, optional `jobTitle`, `company`).

---

## 4. How to Run & Test Locally

### 4.1 Backend Setup & Tests
```powershell
cd C:\Aniketh\Coding\GoAxonAI\GoAxonAI_main\backend
npm install
npm run db:generate
npm run db:push
npm test
npm run dev
```
- Backend runs on: `http://localhost:5000`

### 4.2 Frontend Setup
```powershell
cd C:\Aniketh\Coding\GoAxonAI\GoAxonAI_main\frontend
npm install
npm run dev
```
- Frontend runs on: `http://localhost:5173`
