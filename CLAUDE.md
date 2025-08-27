# Siftly -> Gmail AI Assistant Plugin – Project Brief

## Goal

We want to build a **Gmail AI Assistant plugin** that helps users automatically analyze incoming emails, categorize them (e.g., Work, Personal, Friends, Promotions), and provide simple one-click actions like cleaning up spam or deleting all emails in the trash.

The long-term vision is to also provide a **web dashboard** where users can review statistics, manage categories, and customize rules. But initially, we will focus only on the **plugin version**.

---

## Core Features

1. **Email Categorization**
   - Automatically classify incoming emails into categories (Work, Personal, Friends, Spam, Promotions, etc.)
   - Leverage AI (LLM + lightweight classifiers) for semantic understanding.

2. **One-Click Actions**
   - Delete all emails in Trash.
   - Delete all Spam emails.
   - (Future) Archive or mute threads with a single click.

3. **Smart Notifications**
   - Highlight important emails.
   - Summarize long emails (optional future feature).

---

## Technical Stack

### Frontend

- **Chrome Extension / Gmail Add-on**
  - React + TypeScript for UI.
  - Tailwind CSS for lightweight styling.
  - Manifest V3 for Chrome extension compliance.
  - Gmail Add-on framework (Apps Script) as an alternative deployment.

### Backend

- **API & Processing**
  - Python (FastAPI) or Node.js (Express/NestJS) – for handling Gmail API requests and AI classification.
  - Gmail API for email access, actions, and metadata.
  - OAuth2 for secure user authentication.

- **AI Layer**
  - Use an LLM (OpenAI / Claude / Gemini) for email summarization and semantic classification.
  - Fine-tuned lightweight classifier (e.g., scikit-learn, TensorFlow Lite) for faster rule-based categorization.

### Database

- PostgreSQL or MongoDB (to store user preferences, category rules, usage logs).

### Hosting

- Backend: AWS Lambda or Vercel for serverless API hosting.
- Database: Supabase or AWS RDS.
- Authentication: Google OAuth2.

---

## Engineering Guidelines (Clean & Optimized Code)

- ** Code Quality**
  - Write clear, modular, and DRY code (small, single-responsiblity functions).
  - Use **TypeScript (strict mode)** for the extension and backend.
  - Follow SOLID principles where practicle; avoid prematrue abstractions.

- **Performance**
  - Bactch Gmail API calls (use `batchModify`/`batchDelet`), paginate (`pageToken`), and minimize network roadtrips.
  - Implement **caching** (in-memory or Redis, if used) for repeated lookups (labels, metadata).
  - Stream or chunk large payloads; avoid loading entire message bodies unless needed.

- **Security & Privacy**
  - Request **minimum OAuth scopes** (start with `gmail.readonly`, elevate to `gmail.modify` only for actions).
  - Never log email bodies or PII; mask tokens and identifiers in logs.
  - Store tokens encrypted at rest; rotate and refresh securely.
  - Comply with Google OAuth verification requirements.

- **Reliability**
  - Add **retries with exponential backoff** for Gmaio/API calls; handle rate limits gracefull.
  - Defensive error handling with typed errors; surface user-friendly message in UI.
  - Idempotent operations for bulk actions (spam/trash cleanup).

- **Testing & Tooling**
  - Unit test for classification logic and Gmail service wrappers.
  - Integration tests for OAuth + Gmail API happy paths.
  - Lint/format: **ESLint + Prettier** (CI-enforced).
  - Conventional commits; CI pipeline must run tests, type-check, and lint.

- **Observability**
  - Structured logging (no sensitive content); minimal telemetry (counts, durations, error codes).
  - Feature flags for risky changes (e.g., auto-delete vs dry-run).

- **Docs**
  - Clear README for setup (env vars, OAuth, scopes).
  - Inline JSDoc/TSDoc for public functions; brief architecture notes for extension ⇄ backend flow.

- **AI Usage**
  - Deterministic prompts; keep prompts short and grounded by message metadata.
  - Fall back to heuristic rules if AI is unavailable; never block critical user actions.

## Roadmap

1. **Phase 1 – Gmail Plugin**
   - Build Chrome Extension UI.
   - Connect to Gmail API via OAuth2.
   - Implement email categorization + one-click spam/trash deletion.
   - Deploy minimal backend for classification.

2. **Phase 2 – Web Dashboard**
   - Provide insights (category stats, trends).
   - Allow customization of categorization rules.
   - Add advanced AI features (summarization, priority inbox).

3. **Phase 3 – Monetization**
   - Free version with basic categorization.
   - Premium version with advanced AI features and analytics.

---

## Notes

- Focus first on **fast prototype as a Gmail extension**.
- Make sure Gmail API usage complies with Google’s OAuth and Workspace Marketplace requirements.
- Security is critical (scopes limited to necessary permissions only).
