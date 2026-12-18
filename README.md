# AI Placement & Skill Gap Analyzer

A full-stack, AI-powered placement preparation tool for students.

**Stack:** React + Vite + Tailwind (frontend) · Node.js + Express + MongoDB + JWT (backend) · OpenAI API (optional)

The authenticated **Resume** workspace supports private PDF/DOCX uploads, resume editing, two ATS-friendly layouts, PDF export, target-role analysis, and saved analysis history. Uploaded originals are stored in MongoDB and served only through authenticated endpoints.

---

## Quick Start

### 1. Configure the backend

```bash
cd backend
copy .env.example .env
```

Open `backend/.env` and fill in your real values:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/placement-analyzer
JWT_SECRET=any_long_random_string_here
JWT_EXPIRES_IN=7d

# Optional — app works without these (falls back to rule-based analysis / no avatar upload)
OPENAI_API_KEY=sk-...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...

NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

### 2. Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend (from project root)
cd ..
npm install
```

### 3. Run both servers

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
```
Server starts on http://localhost:5000

**Terminal 2 — Frontend:**
```bash
npm run dev
```
App opens on http://localhost:5173

> The Vite dev server proxies all `/api` requests to the backend automatically.

---

## Full Demo Flow

```
Landing → Register → Profile Setup (4 steps) → Dashboard
→ Take Assessment → View Result → AI Skill Analysis
→ Skill Gaps → Job Role Matching → Companies
→ Generate Roadmap → Mark Tasks → Progress Tracking
→ Retake Assessment → Before/After Comparison
→ Build/Upload Resume → Analyze Role Fit → Review Suggestions
→ Confirm Resume Skills → Complete Adaptive Skill Verification
→ Review Interview Preparation → Compare Verification Retakes
→ Logout → Login again (data persists from MongoDB)
```

### Resume API

All resume endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/resumes` | List the signed-in student's resumes and latest analysis summaries |
| `POST` | `/api/resumes` | Create a resume from structured content |
| `POST` | `/api/resumes/upload` | Upload and extract a PDF/DOCX (5 MB maximum) |
| `GET` | `/api/resumes/:resumeId` | Read one owned resume |
| `PUT` | `/api/resumes/:resumeId` | Update title, content, and template |
| `DELETE` | `/api/resumes/:resumeId` | Delete a resume while retaining its analysis reports |
| `GET` | `/api/resumes/:resumeId/original` | Download the private uploaded original |
| `GET` | `/api/resumes/:resumeId/export.pdf` | Export the current structured resume as PDF |
| `POST` | `/api/resumes/:resumeId/analyze` | Save a new analysis for `targetRole` |
| `GET` | `/api/resumes/analysis/history` | List saved reports; optionally filter with `?resumeId=` |
| `PATCH` | `/api/resumes/analysis/:analysisId/suggestions/:suggestionId` | Accept or reject an individual suggestion |
| `PUT` | `/api/resumes/:resumeId/skills/confirm` | Confirm a subset of skills extracted from the current resume version |
| `POST` | `/api/resumes/:resumeId/skill-verification/start` | Start separate adaptive assessments for 1–5 confirmed skills |
| `POST` | `/api/resumes/:resumeId/skill-verification/:assessmentId/answer` | Submit an answer to the current question |
| `POST` | `/api/resumes/:resumeId/skill-verification/:assessmentId/submit` | Finalize a skill assessment and receive its result |
| `GET` | `/api/resumes/:resumeId/skill-verification/:assessmentId` | Read an owned assessment (answer keys are withheld until completion) |
| `GET` | `/api/resumes/:resumeId/skill-verification/batch/:batchId` | Restore a multi-skill session |
| `GET` | `/api/resumes/:resumeId/skill-verification/history` | List assessment attempts for one resume |
| `GET` | `/api/resumes/verification/history` | List the signed-in student's skill verification history |
| `GET` | `/api/resumes/verification/dashboard` | Read the database-backed verification summary |

Analysis scores use fixed, visible section weights and are not represented as a company's ATS score. AI suggestions use the configured OpenAI provider when available; otherwise the report identifies its rule-based fallback. Profile skills, resume claims, and assessment results are reported separately.

### Resume Skill Verification

Extracted technical terms are grouped by category and remain untrusted until the student reviews and confirms them. Each confirmed skill gets its own adaptive quiz; answers are checked by the backend, with answer keys and explanations omitted from in-progress question responses. Question selection reuses the existing skill-specific question service and question bank, which avoids recently used questions when alternatives are available.

Completed attempts are stored as separate `SkillVerificationAttempt` records, including resume ID/version, selected skill, served questions, submitted answers, difficulty/topic results, and interview-preparation prompts. Resume content edits increment the version and clear skill confirmation; prior attempts and the existing placement assessment history are retained. The result bands are 0–39 Beginner, 40–59 Basic, 60–79 Intermediate, and 80–100 Strong. These are short-quiz indicators, not certifications or definitive judgments of ability. Assessment scores are never written back to the existing placement attempts.

No additional npm packages are required for skill verification. The existing resume upload/export dependencies are `mammoth`, `pdf-parse`, and `pdfkit`; question generation uses the existing optional `OPENAI_API_KEY` provider with the existing question bank as fallback.

Run backend unit and parsing tests with `npm test --prefix backend`; run the frontend production build with `npm run build`. The opt-in MongoDB API integration test runs only when `RUN_RESUME_INTEGRATION_TESTS=1` and `backend/.env` points to a loopback MongoDB instance; it creates and drops a uniquely named test database.

---

## Project Structure

```
placement-analyzer/
├── backend/
│   ├── config/
│   │   ├── db.js                  MongoDB connection
│   │   └── cloudinary.js          Cloudinary + multer upload config
│   ├── controllers/
│   │   ├── authController.js      Register, login, getMe
│   │   ├── profileController.js   Get/update profile, avatar upload/remove
│   │   ├── assessmentController.js Start, next question, submit, history
│   │   ├── analysisController.js  AI skill analysis (OpenAI + fallback)
│   │   ├── resumeController.js    Resume upload, editing, analysis, and export
│   │   ├── skillVerificationController.js  Resume skill verification APIs
│   │   ├── roadmapController.js   Build roadmap, toggle task
│   │   └── dashboardController.js Aggregated dashboard stats
│   ├── data/
│   │   ├── questions.js           60+ question bank (answers server-side only)
│   │   ├── resumeSkillCatalog.js  Categorized skill extraction and question mapping
│   │   ├── roles.js               5 target roles with skill requirements
│   │   └── roadmapTemplates.js    4-week progressive study plans per skill
│   ├── middleware/
│   │   ├── auth.js                JWT protect middleware
│   │   └── errorHandler.js        Global error handler
│   ├── models/
│   │   ├── User.js                bcrypt hashed password, avatar
│   │   ├── StudentProfile.js      CGPA, skills, projects, certs
│   │   ├── AssessmentAttempt.js   Full attempt with scores
│   │   ├── Resume.js              Structured resume, extracted text, private file data
│   │   ├── ResumeAnalysis.js      Immutable analysis history and suggestion decisions
│   │   ├── SkillVerificationAttempt.js  Versioned per-skill attempts and reports
│   │   ├── LearningRoadmap.js     4-week plan + doneTasks map
│   │   └── SkillAnalysis.js       Cached AI analysis per attempt
│   ├── routes/
│   │   ├── auth.js                POST /api/auth/register|login, GET /api/auth/me
│   │   ├── profile.js             GET|PUT /api/profile, POST|DELETE /api/profile/avatar
│   │   ├── assessment.js          GET /api/assessment/start|latest|history, POST /api/assessment/next|submit
│   │   ├── resumes.js             Authenticated resume and analysis endpoints
│   │   └── app.js                 GET /api/analysis|roadmap|dashboard, POST /api/roadmap/build|toggle
│   ├── services/
│   │   ├── aiService.js           OpenAI analysis + roadmap generation with fallback
│   │   ├── resumeAnalysisService.js Role-aware scoring and AI/rule-based suggestions
│   │   ├── resumePdfService.js    PDF rendering from structured resume content
│   │   └── skillVerificationService.js Adaptive selection and server-side scoring
│   ├── test/
│   │   ├── resumeAnalysis.test.js
│   │   ├── resumeParsing.test.js
│   │   ├── resumeSkillCatalog.test.js
│   │   ├── skillVerificationService.test.js
│   │   └── resumePersistence.integration.test.js
│   ├── utils/
│   │   ├── engine.js              Server-side scoring engine (mirrors frontend)
│   │   └── token.js               JWT sign utility
│   ├── .env                       Your real credentials (never commit)
│   ├── .env.example               Safe template to commit
│   └── server.js                  Express app entry point
│
└── src/
    ├── context/
    │   ├── AppContext.jsx          JWT session restore, backend + offline mode
    │   └── ToastContext.jsx        Global toast notification system
    ├── lib/
    │   ├── api.js                  Central fetch client (auth header, error handling)
    │   ├── engine.js               Client-side scoring (offline fallback)
    │   └── storage.js              localStorage helpers
    ├── pages/                      One file per screen
    └── components/                 UI primitives, charts, layout
```

---

## Security Notes

- Passwords are **bcrypt hashed** — never stored in plain text
- Skill-verification answer keys are withheld during an active assessment; completed reports include answer review for the authenticated owner. Scoring is server-side.
- All private routes are protected by **JWT middleware**
- Resume file data is stored privately in MongoDB; uploads and downloads require authentication and user ownership
- Resume uploads accept PDF/DOCX only, are limited to 5 MB, and are rate-limited
- API keys live in **backend `.env` only** — never in frontend code
- AI endpoints have **rate limiting** (5 req/min)
- Assessment submit has **rate limiting** (10 req/min)
- Resume analysis has **rate limiting** (5 req/min)
- Students can only access **their own data**

---

## Offline / Demo Mode

If the backend is not running, the app automatically falls back to:
- localStorage-based auth (demo account)
- Client-side question serving and scoring
- Rule-based AI analysis (no OpenAI call)
- Local roadmap generation

Resume persistence and skill verification require the authenticated backend; the app does not fabricate offline verification progress.

This means the app is **fully demonstrable** even without a MongoDB connection.

---

## Environment Variables Reference

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | ✅ Yes | MongoDB Atlas connection string |
| `JWT_SECRET` | ✅ Yes | Token signing secret |
| `JWT_EXPIRES_IN` | No | Token expiry (default: 7d) |
| `OPENAI_API_KEY` | No | AI analysis and question generation (falls back to rule-based analysis and the question bank) |
| `CLOUDINARY_CLOUD_NAME` | No | Avatar image storage |
| `CLOUDINARY_API_KEY` | No | Avatar image storage |
| `CLOUDINARY_API_SECRET` | No | Avatar image storage |
| `PORT` | No | Backend port (default: 5000) |
| `FRONTEND_URL` | No | CORS origin (default: http://localhost:5173) |

---

## Requires

- Node.js 20.16+ or 22.3+ (Node 21 is not supported by the current PDF parser)
- MongoDB Atlas free tier (or local MongoDB)

Resume processing adds the backend packages `mammoth` (DOCX extraction), `pdf-parse` (PDF extraction), and `pdfkit` (PDF export). No additional environment variables are required. The MongoDB persistence/authentication integration test is opt-in with `RUN_RESUME_INTEGRATION_TESTS=1` and only runs against a loopback MongoDB URI from `backend/.env`; it uses and removes a uniquely named test database.
