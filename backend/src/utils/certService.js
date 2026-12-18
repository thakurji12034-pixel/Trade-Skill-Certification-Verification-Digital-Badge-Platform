import Counter from '../models/Counter.js';
import User from '../models/User.js';
import TradeProgram from '../models/TradeProgram.js';
import Certificate from '../models/Certificate.js';
import Badge from '../models/Badge.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';
import { signCertificatePayload } from './hmac.js';

export async function nextCertificateIds(issueDate = new Date()) {
  const year = new Date(issueDate).getUTCFullYear() || 2026;
  const counter = await Counter.findOneAndUpdate(
    { _id: `cert_${year}` },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  const padded = String(counter.seq).padStart(6, '0');
  return {
    certificateId: `TSC-${year}-${padded}`,
    badgeCode: `BDG-${year}-${padded}`,
  };
}

/**
 * Shared service to issue a Certificate + corresponding Digital Badge + Notification + AuditLog.
 * Used by single issuance, CSV bulk issuance, and reissuance.
 */
export async function createCertificateWithBadge({
  institute,
  actorUser,
  studentName,
  studentEmail,
  enrollmentNumber = '',
  tradeName,
  nsqfLevel,
  grade,
  assessmentScore = 82,
  issueDate,
  reissuedFrom = '',
}) {
  const parsedDate = issueDate ? new Date(issueDate) : new Date();
  const safeDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

  const { certificateId, badgeCode } = await nextCertificateIds(safeDate);
  const cleanEmail = String(studentEmail).trim().toLowerCase();

  const existingStudent = await User.findOne({ email: cleanEmail, role: 'student' }).select('_id name');
  const tradeDoc = await TradeProgram.findOne({
    name: { $regex: `^${String(tradeName).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
  });

  const resolvedTradeName = tradeDoc ? tradeDoc.name : String(tradeName).trim();
  const resolvedNsqf = nsqfLevel || tradeDoc?.nsqfLevel || 4;

  const signature = signCertificatePayload({
    certificateId,
    studentName,
    studentEmail: cleanEmail,
    instituteId: String(institute._id),
    tradeName: resolvedTradeName,
    issueDate: safeDate,
    grade,
  });

  const certificate = await Certificate.create({
    certificateId,
    student: existingStudent?._id || null,
    studentName: String(studentName).trim(),
    studentEmail: cleanEmail,
    enrollmentNumber: String(enrollmentNumber || '').trim(),
    institute: institute._id,
    tradeProgram: tradeDoc?._id || null,
    tradeName: resolvedTradeName,
    nsqfLevel: resolvedNsqf,
    issueDate: safeDate,
    grade,
    assessmentScore,
    status: 'valid',
    reissuedFrom,
    signature,
  });

  const badge = await Badge.create({
    badgeCode,
    certificate: certificate._id,
    certificateId,
    student: existingStudent?._id || null,
    studentEmail: cleanEmail,
    studentName: certificate.studentName,
    institute: institute._id,
    instituteName: institute.name,
    title: `Certified ${resolvedTradeName} (${grade})`,
    tradeName: resolvedTradeName,
    grade,
    nsqfLevel: resolvedNsqf,
    issuedAt: safeDate,
  });

  if (existingStudent) {
    await Notification.create({
      user: existingStudent._id,
      title: 'New Trade Certificate Issued',
      message: `${institute.name} issued ${certificateId} for ${resolvedTradeName} (${grade}).`,
      type: 'certificate',
      link: `/verify/${certificateId}`,
    });
  }

  await AuditLog.create({
    actor: actorUser?._id || institute.user,
    actorEmail: actorUser?.email || institute.contactEmail,
    actorRole: actorUser?.role || 'institute',
    action: reissuedFrom ? 'CERT_REISSUED' : 'CERT_ISSUED',
    targetType: 'Certificate',
    targetId: certificateId,
    details: `${resolvedTradeName} (${grade}) issued to ${cleanEmail} by ${institute.name}`,
  });

  return { certificate, badge };
}
