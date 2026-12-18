import crypto from 'node:crypto';

function getSecret() {
  const secret = process.env.CERT_HMAC_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('CERT_HMAC_SECRET is required for certificate signing');
  }
  return secret;
}

export function buildCanonicalPayload({
  certificateId,
  studentName,
  studentEmail,
  instituteId,
  tradeName,
  issueDate,
  grade,
}) {
  const dateStr = new Date(issueDate).toISOString().slice(0, 10);
  return [
    String(certificateId || '').trim().toUpperCase(),
    String(studentName || '').trim(),
    String(studentEmail || '').trim().toLowerCase(),
    String(instituteId || '').trim(),
    String(tradeName || '').trim(),
    dateStr,
    String(grade || '').trim(),
  ].join('|');
}

export function signCertificatePayload(data) {
  const payload = buildCanonicalPayload(data);
  return crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
}

export function verifyCertificateSignature(cert) {
  const expected = signCertificatePayload({
    certificateId: cert.certificateId,
    studentName: cert.studentName,
    studentEmail: cert.studentEmail,
    instituteId: cert.institute?._id ? String(cert.institute._id) : String(cert.institute),
    tradeName: cert.tradeName,
    issueDate: cert.issueDate,
    grade: cert.grade,
  });

  const provided = String(cert.signature || '');
  if (provided.length !== expected.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(provided, 'hex'));
  } catch {
    return false;
  }
}

export function hashIp(ip = '') {
  return crypto
    .createHash('sha256')
    .update(String(ip || 'unknown'))
    .digest('hex')
    .slice(0, 16);
}
