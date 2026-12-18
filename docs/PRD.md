# Product Requirements Document (PRD)
## TradeSkill — Trade Skill Certification Verification & Digital Badge Platform

---

### 1. Problem Statement
Vocational training institutes—such as Industrial Training Institutes (ITIs), polytechnics, and skill centers—traditionally issue paper certificates. Paper credentials are slow to validate across states, prone to loss or damage, and vulnerable to forgery. Small and medium employers lack a fast, zero-cost, login-free way to confirm whether a job applicant's electrician, welder, fitter, machinist, or mechanic certificate is authentic and unrevoked. Meanwhile, vocational graduates have no centralized digital portfolio or shareable badges to showcase verified competencies on LinkedIn, WhatsApp, or job applications.

### 2. Objectives
- **Eliminate Certificate Fraud:** Issue uniquely numbered credentials (`TSC-YYYY-NNNNNN`) signed with server-side `HMAC-SHA256` signatures (`CERT_HMAC_SECRET`) to detect database or document tampering.
- **Instant Public Verification:** Enable anyone (employers, recruiters, contractors) to verify certificates in under 1 second via Certificate ID or embedded QR code without creating an account.
- **Empower Vocational Institutes:** Provide approved institutes with single and CSV bulk issuance, QR-embedded PDF generation, digital badge minting, and revocation/reissuance lifecycle tools.
- **Student Digital Portfolios:** Give trainees a centralized portfolio to view credentials, download verifiable PDFs, and share Open Graph digital skill badges.
- **Centralized Governance:** Allow platform administrators to vet and approve institutes, audit verification traffic, remove fraudulent records, and monitor platform KPIs.

### 3. Scope

#### 3.1 In Scope
- Role-based web platform (`student`, `institute`, `admin`) plus login-free public verification & badge views.
- Public verification by Certificate ID, camera QR scan (`html5-qrcode`), or QR image upload (`VALID`, `REVOKED`, `TAMPERED`, `NOT_FOUND`).
- Server-side A4 PDF certificate rendering (`pdfkit` + `qrcode`) and crisp SVG/PNG digital badges.
- MongoDB binary image persistence (`<= 500 KB`) for institute logos and student profile photos.
- CSV bulk issuance (`<= 200` rows per batch), revocation with mandatory reason, and linked reissuance.
- Admin analytics dashboard (5 KPIs + Recharts trend, trade distribution, and result breakdown visualizations).

#### 3.2 Out of Scope
- Blockchain or distributed ledger storage.
- Integration with external government skill portals.
- Online skill examinations or proctoring.
- Native iOS/Android mobile apps.

### 4. Functional Requirements

| ID | Module | Requirement Description |
| --- | --- | --- |
| **FR-1** | Authentication & RBAC | Student and Institute registration (`admin` registration blocked publicly), JWT login, 12-round bcrypt password hashing, and strict role guards (`403` on unauthorized role). |
| **FR-2** | Institute Approval Gate | Newly registered institutes enter `pending` status; unapproved institutes cannot issue single or bulk certificates (`403 Forbidden`) until approved by Admin. |
| **FR-3** | Certificate Issuance | Approved institutes issue individual certificates or upload CSV batches; server assigns sequential `TSC-YYYY-NNNNNN` IDs, computes `HMAC-SHA256` signatures, and mints a linked `BDG-YYYY-NNNNNN` badge. |
| **FR-4** | PDF & QR Generation | `GET /api/verify/:certificateId/pdf` generates a landscape A4 certificate containing student/trade/institute details, HMAC fingerprint, and embedded QR pointing to `${PUBLIC_BASE_URL}/verify/:certificateId`. |
| **FR-5** | Public Verification | `GET /api/verify/:certificateId` verifies existence, validates HMAC via `crypto.timingSafeEqual`, checks revocation status, logs every verification in `VerificationLog`, and enforces stricter IP rate limiting. |
| **FR-6** | Revocation & Reissue | Institutes and Admins can revoke certificates with a mandatory reason; institutes can reissue superseded certificates with audit linkage (`reissuedFrom`). |
| **FR-7** | Student Portfolio & Badges | Students view certificates, download PDFs, edit skill profiles, upload photos, and share badges via `/badges/:badgeCode` with Open Graph meta tags, LinkedIn, WhatsApp, SVG, and PNG exports. |
| **FR-8** | Admin Governance & KPIs | Admins approve/reject institutes, block/unblock users, manage trade programs, inspect audit/verification logs, delete fraudulent certificates, and track platform KPIs. |

### 5. Non-Functional Requirements
- **Performance:** Public verification lookup uses unique MongoDB indexes (`certificateId`) targeting `< 1s` response times.
- **Security:** Helmet HTTP headers, strict `CLIENT_URL` CORS allowlist, Zod runtime schema validation (`400`), recursive NoSQL/XSS sanitization, `express-rate-limit` (stricter on public verification), timing-safe HMAC checks.
- **Responsiveness:** Mobile-first Tailwind CSS layout verified at `375px` and desktop viewports with zero horizontal overflow, plus loading, empty, and error states across every view.
- **Reliability:** Atomic sequential ID counters (`Counter` collection) prevent duplicate `TSC-YYYY-NNNNNN` collisions under concurrent requests; MongoDB media storage survives ephemeral container restarts.

### 6. Key Performance Indicators (KPIs)
1. **Issued Certificates** (total, active valid, and revoked counts)
2. **Verification Requests** (logged ID lookups and QR scans)
3. **Registered Institutes** (approved vs pending onboarding pipeline)
4. **Student Engagement Rate** (% of students active within the past 30 days)
5. **Employer Verification Usage Rate** (% of issued certificates verified at least once)
6. **Monthly Trends & Trade-Wise Distribution**

### 7. Assumptions & Constraints
- All seeded institutes, trainees, certificates, and verification logs represent synthetic demo data.
- Render free-tier hosting sleeps after ~15 minutes of inactivity, introducing a ~20–30s cold start on the first API call.
- Uploaded institute logos and student photos are limited to 500 KB and stored as MongoDB `Buffer` fields.
