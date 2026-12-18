import fs from 'node:fs';
import path from 'node:path';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_tradeskill_suite_64_characters_minimum_ok';
process.env.CERT_HMAC_SECRET = 'test_hmac_secret_key_for_tradeskill_suite_64_characters_minimum_ok';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.PUBLIC_BASE_URL = 'http://localhost:5173';
process.env.VERIFY_RATE_LIMIT_MAX = '25';

const { default: app } = await import('../src/app.js');
const { seedDatabase } = await import('../src/seed/seedData.js');
const { default: Certificate } = await import('../src/models/Certificate.js');
const { default: VerificationLog } = await import('../src/models/VerificationLog.js');

let mongod;
let adminToken;
let instituteToken;
let studentToken;
let pendingInstituteToken;
let pendingInstituteId;
let issuedCertId;
let issuedBadgeCode;
let sampleRevokedId;

const testDbDir = path.resolve('.tmp_mongo_test');

describe('TradeSkill API Integration Suite', () => {
  before(async () => {
    fs.rmSync(testDbDir, { recursive: true, force: true });
    fs.mkdirSync(testDbDir, { recursive: true });
    mongod = await MongoMemoryServer.create({ instance: { dbPath: testDbDir } });
    await mongoose.connect(mongod.getUri());
    const summary = await seedDatabase();
    sampleRevokedId = summary.sampleRevokedId;
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
    fs.rmSync(testDbDir, { recursive: true, force: true });
  });

  it('API-01: GET /api/health returns 200 healthy', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'healthy');
  });

  it('API-02: Unauthenticated protected routes return 401 and seeded logins work', async () => {
    const unauth = await request(app).get('/api/admin/analytics');
    assert.equal(unauth.status, 401);

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@tradeskill.demo', password: 'Admin@TradeSkill2026' });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.token;

    const instLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'institute@tradeskill.demo', password: 'TradeSkill@123' });
    assert.equal(instLogin.status, 200);
    instituteToken = instLogin.body.token;

    const stuLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'student@tradeskill.demo', password: 'TradeSkill@123' });
    assert.equal(stuLogin.status, 200);
    studentToken = stuLogin.body.token;
  });

  it('API-03: Zod rejects invalid signup/login payloads and blocks admin registration', async () => {
    const badEmail = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-email', password: '123', role: 'student' });
    assert.equal(badEmail.status, 400);

    const tryAdminRole = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Sneaky Admin',
        email: 'sneaky@tradeskill.demo',
        password: 'Password123',
        role: 'admin',
      });
    assert.equal(tryAdminRole.status, 400);
  });

  it('API-04: RBAC enforces 403 across student, institute, and admin boundaries', async () => {
    const stuToAdmin = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(stuToAdmin.status, 403);

    const stuToInst = await request(app)
      .get('/api/institute/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(stuToInst.status, 403);

    const instToAdmin = await request(app)
      .get('/api/admin/institutes')
      .set('Authorization', `Bearer ${instituteToken}`);
    assert.equal(instToAdmin.status, 403);
  });

  it('API-05: Unapproved pending institute is blocked (403) until approved by admin', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test Coordinator',
        email: 'fresh.iti@tradeskill.demo',
        password: 'Password123',
        role: 'institute',
        instituteName: 'Fresh Skill Demo ITI',
        registrationCode: 'TS-ITI-TEST99',
        instituteType: 'ITI',
        city: 'Surat',
        state: 'Gujarat',
        programs: ['Electrician', 'Fitter'],
      });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.institute.status, 'pending');
    pendingInstituteToken = reg.body.token;
    pendingInstituteId = reg.body.institute._id;

    const blockedIssue = await request(app)
      .post('/api/institute/certificates')
      .set('Authorization', `Bearer ${pendingInstituteToken}`)
      .send({
        studentName: 'Test Trainee',
        studentEmail: 'student@tradeskill.demo',
        tradeName: 'Electrician',
        grade: 'A+',
        assessmentScore: 88,
      });
    assert.equal(blockedIssue.status, 403);

    // Admin approves the institute
    const approve = await request(app)
      .patch(`/api/admin/institutes/${pendingInstituteId}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved' });
    assert.equal(approve.status, 200);
    assert.equal(approve.body.institute.status, 'approved');
  });

  it('API-06: Approved institute issues single certificate + generates PDF, QR, and SVG badge', async () => {
    const issue = await request(app)
      .post('/api/institute/certificates')
      .set('Authorization', `Bearer ${pendingInstituteToken}`)
      .send({
        studentName: 'Aarav Demo Trainee',
        studentEmail: 'student@tradeskill.demo',
        enrollmentNumber: 'TS-ENR-TEST-01',
        tradeName: 'Electrician',
        nsqfLevel: 4,
        grade: 'Distinction',
        assessmentScore: 95,
      });
    assert.equal(issue.status, 201);
    assert.match(issue.body.certificate.certificateId, /^TSC-\d{4}-\d{6}$/);
    issuedCertId = issue.body.certificate.certificateId;
    issuedBadgeCode = issue.body.badge.badgeCode;

    // Download PDF with QR
    const pdfRes = await request(app).get(`/api/verify/${issuedCertId}/pdf`);
    assert.equal(pdfRes.status, 200);
    assert.match(pdfRes.headers['content-type'], /application\/pdf/);
    assert.equal(pdfRes.body.slice(0, 4).toString(), '%PDF');

    // Public SVG Badge + OG share HTML
    const svgRes = await request(app).get(`/api/badges/${issuedBadgeCode}/image.svg`);
    assert.equal(svgRes.status, 200);
    assert.match(svgRes.headers['content-type'], /image\/svg\+xml/);
    const svgBody = svgRes.text || svgRes.body.toString('utf8');
    assert.match(svgBody, /Electrician/);

    const ogRes = await request(app).get(`/api/badges/${issuedBadgeCode}/share`);
    assert.equal(ogRes.status, 200);
    assert.match(ogRes.text, /og:title/);
  });

  it('API-07: CSV bulk issuance creates multiple verified certificates', async () => {
    const csvData = [
      'studentName,studentEmail,enrollmentNumber,tradeName,grade,assessmentScore',
      'Demo Learner Alpha,alpha@tradeskill.demo,TS-CSV-01,Welder,A+,89',
      'Demo Learner Beta,beta@tradeskill.demo,TS-CSV-02,Fitter,Distinction,93',
    ].join('\n');

    const bulk = await request(app)
      .post('/api/institute/certificates/bulk')
      .set('Authorization', `Bearer ${pendingInstituteToken}`)
      .attach('file', Buffer.from(csvData, 'utf8'), 'batch.csv');

    assert.equal(bulk.status, 201);
    assert.equal(bulk.body.issuedCount, 2);
    assert.equal(bulk.body.failedCount, 0);
  });

  it('API-08: Public verification handles VALID, REVOKED, NOT_FOUND and logs each check', async () => {
    const beforeCount = await VerificationLog.countDocuments();

    const validRes = await request(app).get(`/api/verify/${issuedCertId}?method=QR_SCAN`);
    assert.equal(validRes.status, 200);
    assert.equal(validRes.body.result, 'VALID');
    assert.equal(validRes.body.authentic, true);

    const revokedRes = await request(app).get(`/api/verify/${sampleRevokedId}`);
    assert.equal(revokedRes.status, 200);
    assert.equal(revokedRes.body.result, 'REVOKED');
    assert.equal(revokedRes.body.authentic, false);

    const missingRes = await request(app).get('/api/verify/TSC-2026-000999999');
    assert.equal(missingRes.status, 404);
    assert.equal(missingRes.body.result, 'NOT_FOUND');

    const afterCount = await VerificationLog.countDocuments();
    assert.equal(afterCount, beforeCount + 3);
  });

  it('API-09: HMAC signature detects unauthorized database record tampering', async () => {
    await Certificate.updateOne(
      { certificateId: issuedCertId },
      { $set: { grade: 'Pass', assessmentScore: 40 } }
    );
    const tampered = await request(app).get(`/api/verify/${issuedCertId}`);
    assert.equal(tampered.status, 200);
    assert.equal(tampered.body.result, 'TAMPERED');
    assert.equal(tampered.body.authentic, false);
    assert.equal(tampered.body.signatureValid, false);
  });

  it('API-10: Institute revoke + reissue and Admin analytics + fraud removal work cleanly', async () => {
    const reissue = await request(app)
      .post(`/api/institute/certificates/${issuedCertId}/reissue`)
      .set('Authorization', `Bearer ${pendingInstituteToken}`)
      .send({ grade: 'Distinction', assessmentScore: 96 });
    assert.equal(reissue.status, 201);
    const replacementId = reissue.body.certificate.certificateId;
    assert.equal(reissue.body.certificate.reissuedFrom, issuedCertId);

    const analytics = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(analytics.status, 200);
    assert.ok(analytics.body.kpis.issuedCertificates >= 164);
    assert.ok(analytics.body.monthlyTrends.length === 6);

    const removeFraud = await request(app)
      .delete(`/api/admin/certificates/${replacementId}/fraud`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(removeFraud.status, 200);

    const verifyRemoved = await request(app).get(`/api/verify/${replacementId}`);
    assert.equal(verifyRemoved.status, 404);
  });

  it('API-11: Public verification endpoint enforces stricter rate limiting (429)', async () => {
    let saw429 = false;
    for (let i = 0; i < 30; i += 1) {
      const r = await request(app).get('/api/verify/TSC-2026-000001');
      if (r.status === 429) {
        saw429 = true;
        break;
      }
    }
    assert.equal(saw429, true);
  });
});
