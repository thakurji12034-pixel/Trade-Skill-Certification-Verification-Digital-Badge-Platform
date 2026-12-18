# TradeSkill — Trade Skill Certification Verification & Digital Badge Platform

A production-ready full-stack MERN platform enabling approved ITI colleges, polytechnics, and vocational skill centers to issue tamper-evident digital trade certificates and shareable skill badges—with instant, login-free public verification via Certificate ID or QR code.

---

## Live Deployment & Deliverable Links

- **Live Web App (Vercel):** https://tradeskill-two.vercel.app
- **Live REST API (Render):** https://tradeskill-api.onrender.com (Health check: https://tradeskill-api.onrender.com/api/health)
- **GitHub Repository:** https://github.com/thakurji12034-pixel/Trade-Skill-Certification-Verification-Digital-Badge-Platform
- **All Direct Submission Links (Copy-Ready):** [PROJECT_LINKS.md](https://github.com/thakurji12034-pixel/Trade-Skill-Certification-Verification-Digital-Badge-Platform/blob/main/PROJECT_LINKS.md) ([local](./PROJECT_LINKS.md))
- **Database:** MongoDB Atlas (`tradeskill` database)
- **Detailed Project Report (PDF, 43 Pages):** [Download TradeSkill_Project_Report.pdf](https://github.com/thakurji12034-pixel/Trade-Skill-Certification-Verification-Digital-Badge-Platform/raw/main/docs/report/TradeSkill_Project_Report.pdf) ([local](./docs/report/TradeSkill_Project_Report.pdf))
- **Detailed Project Report (DOCX):** [Download TradeSkill_Project_Report.docx](https://github.com/thakurji12034-pixel/Trade-Skill-Certification-Verification-Digital-Badge-Platform/raw/main/docs/report/TradeSkill_Project_Report.docx) ([local](./docs/report/TradeSkill_Project_Report.docx))
- **Project Explanation Video (Narrated MP4):** [Watch TradeSkill_Project_Explanation.mp4](https://github.com/thakurji12034-pixel/Trade-Skill-Certification-Verification-Digital-Badge-Platform/raw/main/docs/demo/TradeSkill_Project_Explanation.mp4) ([local](./docs/demo/TradeSkill_Project_Explanation.mp4))
- **Internship Experience & Feedback Video (Narrated MP4):** [Watch TradeSkill_Internship_Experience_and_Feedback.mp4](https://github.com/thakurji12034-pixel/Trade-Skill-Certification-Verification-Digital-Badge-Platform/raw/main/docs/demo/TradeSkill_Internship_Experience_and_Feedback.mp4) ([local](./docs/demo/TradeSkill_Internship_Experience_and_Feedback.mp4))
- **Sample Verified Certificate PDF:** [Download TSC-2026-000001 PDF](https://github.com/thakurji12034-pixel/Trade-Skill-Certification-Verification-Digital-Badge-Platform/raw/main/docs/report/sample_certificate_TSC-2026-000001.pdf) ([local](./docs/report/sample_certificate_TSC-2026-000001.pdf))

---

## Key Features

1. **Public Certificate Verification (No Login Required)**
   - Verify credentials in under 1 second via unique Certificate ID (`TSC-YYYY-NNNNNN`), live camera QR scan (`html5-qrcode`), or QR image upload.
   - Displays unambiguous **VALID**, **REVOKED**, **TAMPERED**, or **NOT FOUND** status, institute accreditation details, and HMAC signature fingerprint.
   - Server-side `PDFKit` + `QRCode` download for printable landscape A4 certificates.
2. **Anti-Forgery & Cryptographic Integrity**
   - Every issued certificate is signed server-side using `HMAC-SHA256` (`CERT_HMAC_SECRET`) over canonical fields and verified via `crypto.timingSafeEqual` to detect database tampering.
   - Stricter IP rate limiting (`express-rate-limit`) on public verification endpoints.
3. **Student Digital Portfolio & Open Graph Badges**
   - Students access all issued certificates, download QR-embedded PDFs, customize their skill profile & photo (`<= 500 KB` stored in MongoDB), and share public badge links (`/badges/:badgeCode`).
   - Dynamic SVG badges, client-side PNG badge export, LinkedIn/WhatsApp share shortcuts, and Open Graph HTML meta tags (`/api/badges/:badgeCode/share`).
4. **Institute Management & Bulk Issuance Panel**
   - Admin approval gate prevents unapproved (`pending`/`rejected`) institutes from issuing certificates (`403 Forbidden`).
   - Single certificate issuance, CSV bulk issuance (up to 200 rows per batch with template download), revocation with mandatory reason, linked reissuance, and MongoDB-backed logo upload (`<= 500 KB`).
5. **Admin Governance & Analytics**
   - Approve/reject institute registrations, block/unblock users, manage NSQF trade programs, revoke or permanently purge fraudulent certificates, and inspect audit/verification logs.
   - Interactive Recharts analytics covering 5 KPIs: Issued Certificates, Verification Requests, Registered Institutes, Student Engagement Rate, and Employer Verification Usage Rate.

---

## Tech Stack

- **Frontend:** React 18 (Vite), Tailwind CSS v4, React Router v6, Axios, Recharts, Lucide Icons, `html5-qrcode`, `qrcode`
- **Backend:** Node.js, Express.js (MVC), Mongoose ODM, Zod, `pdfkit`, `qrcode`, `csv-parse`, Multer (`<= 500 KB` MongoDB buffers)
- **Security:** `bcryptjs` (12 rounds), JWT RBAC (`student` / `institute` / `admin`), `HMAC-SHA256`, Helmet, strict CORS, Rate Limiting, input sanitization
- **Testing:** `node:test`, Supertest, `mongodb-memory-server`, Playwright headless Chromium E2E
- **Hosting:** Vercel (Frontend), Render (Backend), MongoDB Atlas (`tradeskill` database)

---

## Demo Credentials & Sample Certificate IDs

*(All seeded accounts, institutes, and certificates are synthetic demo data.)*

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@tradeskill.demo` | `Admin@TradeSkill2026` |
| **Approved Institute** | `institute@tradeskill.demo` | `TradeSkill@123` |
| **Student** | `student@tradeskill.demo` | `TradeSkill@123` |

**Sample Certificate IDs to Test Public Verification:**
- `TSC-2026-000001` (Valid)
- `TSC-2026-000002` (Valid)
- `TSC-2026-000005` (Revoked sample)

---

## Environment Variables (Names Only)

### Backend (`backend/.env`)
- `NODE_ENV`
- `PORT`
- `MONGODB_URI`
- `JWT_SECRET`
- `CERT_HMAC_SECRET`
- `JWT_EXPIRES_IN`
- `CLIENT_URL`
- `PUBLIC_BASE_URL`

### Frontend (`frontend/.env`)
- `VITE_API_URL`

---

## Local Setup, Seeding & Testing

1. **Backend:**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Fill MONGODB_URI, JWT_SECRET, CERT_HMAC_SECRET in .env
   npm run seed
   npm test
   npm run dev
   ```
2. **Frontend:**
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev
   ```

---

## Documentation & Screenshots
- [Product Requirements Document (PRD)](https://github.com/thakurji12034-pixel/Trade-Skill-Certification-Verification-Digital-Badge-Platform/blob/main/docs/PRD.md) ([local](./docs/PRD.md))
- [System Architecture & Database Design](https://github.com/thakurji12034-pixel/Trade-Skill-Certification-Verification-Digital-Badge-Platform/blob/main/docs/ARCHITECTURE.md) ([local](./docs/ARCHITECTURE.md))
- [43-Page Project Report (PDF)](https://github.com/thakurji12034-pixel/Trade-Skill-Certification-Verification-Digital-Badge-Platform/raw/main/docs/report/TradeSkill_Project_Report.pdf)
- [43-Page Project Report (DOCX)](https://github.com/thakurji12034-pixel/Trade-Skill-Certification-Verification-Digital-Badge-Platform/raw/main/docs/report/TradeSkill_Project_Report.docx)
- [Project Explanation Video (MP4)](https://github.com/thakurji12034-pixel/Trade-Skill-Certification-Verification-Digital-Badge-Platform/raw/main/docs/demo/TradeSkill_Project_Explanation.mp4)
- [Internship Experience & Feedback Video (MP4)](https://github.com/thakurji12034-pixel/Trade-Skill-Certification-Verification-Digital-Badge-Platform/raw/main/docs/demo/TradeSkill_Internship_Experience_and_Feedback.mp4)
- [Report Screenshots & Architecture Diagrams](./docs/report/images/)
