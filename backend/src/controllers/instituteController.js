import { parse } from 'csv-parse/sync';
import Institute from '../models/Institute.js';
import Certificate from '../models/Certificate.js';
import Badge from '../models/Badge.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';
import TradeProgram from '../models/TradeProgram.js';
import { createCertificateWithBadge } from '../utils/certService.js';
import { issueCertificateSchema } from '../utils/validators.js';
import { escapeRegex } from '../middleware/sanitize.js';

async function getOwnedInstitute(userId) {
  return Institute.findOne({ user: userId });
}

export async function getInstituteDashboard(req, res, next) {
  try {
    const institute = await getOwnedInstitute(req.user._id);
    if (!institute) {
      return res.status(404).json({ success: false, message: 'Institute profile not found' });
    }

    const { status, search = '', page = 1, limit = 15 } = req.query;
    const query = { institute: institute._id };
    if (status === 'valid' || status === 'revoked') {
      query.status = status;
    }
    if (search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [
        { certificateId: rx },
        { studentName: rx },
        { studentEmail: rx },
        { tradeName: rx },
        { enrollmentNumber: rx },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(50, Math.max(1, Number(limit) || 15));

    const [totalFiltered, certificates, allStats] = await Promise.all([
      Certificate.countDocuments(query),
      Certificate.find(query)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * pageLimit)
        .limit(pageLimit),
      Certificate.aggregate([
        { $match: { institute: institute._id } },
        {
          $group: {
            _id: null,
            totalIssued: { $sum: 1 },
            validCount: { $sum: { $cond: [{ $eq: ['$status', 'valid'] }, 1, 0] } },
            revokedCount: { $sum: { $cond: [{ $eq: ['$status', 'revoked'] }, 1, 0] } },
            totalVerifications: { $sum: '$verificationCount' },
          },
        },
      ]),
    ]);

    const certIds = certificates.map((c) => c._id);
    const badges = await Badge.find({ certificate: { $in: certIds } }).select('certificate badgeCode');
    const badgeMap = Object.fromEntries(badges.map((b) => [String(b.certificate), b.badgeCode]));

    const tradePrograms = await TradeProgram.find({ isActive: true }).sort({ name: 1 });

    const stats = allStats[0] || {
      totalIssued: 0,
      validCount: 0,
      revokedCount: 0,
      totalVerifications: 0,
    };

    return res.json({
      success: true,
      institute: institute.toSafeJSON(),
      stats,
      tradePrograms,
      certificates: certificates.map((c) => ({
        ...c.toObject(),
        badgeCode: badgeMap[String(c._id)] || null,
      })),
      pagination: {
        page: pageNum,
        limit: pageLimit,
        total: totalFiltered,
        totalPages: Math.max(1, Math.ceil(totalFiltered / pageLimit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateInstituteProfile(req, res, next) {
  try {
    const institute = await getOwnedInstitute(req.user._id);
    if (!institute) {
      return res.status(404).json({ success: false, message: 'Institute profile not found' });
    }
    const fields = [
      'name',
      'instituteType',
      'city',
      'state',
      'address',
      'programs',
      'contactEmail',
      'contactPhone',
      'website',
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) institute[f] = req.body[f];
    }
    await institute.save();
    return res.json({
      success: true,
      message: 'Institute profile updated',
      institute: institute.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

export async function uploadInstituteLogo(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Logo image file is required' });
    }
    const institute = await getOwnedInstitute(req.user._id);
    if (!institute) {
      return res.status(404).json({ success: false, message: 'Institute not found' });
    }
    institute.logoData = req.file.buffer;
    institute.logoMime = req.file.mimetype;
    await institute.save();
    return res.json({
      success: true,
      message: 'Institute logo uploaded',
      institute: institute.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

export async function issueSingleCertificate(req, res, next) {
  try {
    const institute = await getOwnedInstitute(req.user._id);
    if (!institute) {
      return res.status(404).json({ success: false, message: 'Institute profile not found' });
    }
    if (institute.status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Institute must be approved by an administrator before issuing certificates',
      });
    }

    const { certificate, badge } = await createCertificateWithBadge({
      institute,
      actorUser: req.user,
      ...req.body,
    });

    return res.status(201).json({
      success: true,
      message: `Certificate ${certificate.certificateId} issued successfully`,
      certificate: { ...certificate.toObject(), badgeCode: badge.badgeCode },
      badge,
    });
  } catch (err) {
    next(err);
  }
}

export async function bulkIssueCertificatesCsv(req, res, next) {
  try {
    const institute = await getOwnedInstitute(req.user._id);
    if (!institute) {
      return res.status(404).json({ success: false, message: 'Institute profile not found' });
    }
    if (institute.status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Institute must be approved by an administrator before bulk issuing certificates',
      });
    }
    if (!req.file?.buffer) {
      return res.status(400).json({ success: false, message: 'CSV file is required' });
    }

    const csvText = req.file.buffer.toString('utf8').replace(/^\uFEFF/, '');
    let rows;
    try {
      rows = parse(csvText, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });
    } catch {
      return res.status(400).json({ success: false, message: 'Invalid CSV syntax' });
    }

    if (!rows.length) {
      return res.status(400).json({ success: false, message: 'CSV file contains no rows' });
    }
    if (rows.length > 200) {
      return res.status(400).json({ success: false, message: 'Maximum 200 rows allowed per CSV batch' });
    }

    const issuedCertificates = [];
    const errors = [];

    for (let idx = 0; idx < rows.length; idx += 1) {
      const raw = rows[idx];
      const parsed = issueCertificateSchema.safeParse({
        studentName: raw.studentName || raw.student_name || raw.name,
        studentEmail: raw.studentEmail || raw.student_email || raw.email,
        enrollmentNumber: raw.enrollmentNumber || raw.enrollment_number || '',
        tradeName: raw.tradeName || raw.trade || raw.trade_name,
        nsqfLevel: raw.nsqfLevel || raw.nsqf_level || 4,
        grade: raw.grade || 'A',
        assessmentScore: raw.assessmentScore || raw.score || 80,
        issueDate: raw.issueDate || raw.issue_date,
      });

      if (!parsed.success) {
        errors.push({
          row: idx + 2,
          message: parsed.error.issues[0]?.message || 'Invalid row data',
        });
        continue;
      }

      const { certificate, badge } = await createCertificateWithBadge({
        institute,
        actorUser: req.user,
        ...parsed.data,
      });
      issuedCertificates.push({
        certificateId: certificate.certificateId,
        badgeCode: badge.badgeCode,
        studentName: certificate.studentName,
        tradeName: certificate.tradeName,
        grade: certificate.grade,
      });
    }

    await AuditLog.create({
      actor: req.user._id,
      actorEmail: req.user.email,
      actorRole: 'institute',
      action: 'CERT_BULK_ISSUED',
      targetType: 'Institute',
      targetId: String(institute._id),
      details: `Bulk CSV issued ${issuedCertificates.length} certificates (${errors.length} failed)`,
    });

    return res.status(issuedCertificates.length ? 201 : 400).json({
      success: issuedCertificates.length > 0,
      issuedCount: issuedCertificates.length,
      failedCount: errors.length,
      issuedCertificates,
      errors,
    });
  } catch (err) {
    next(err);
  }
}

export async function revokeOwnedCertificate(req, res, next) {
  try {
    const institute = await getOwnedInstitute(req.user._id);
    if (!institute) {
      return res.status(404).json({ success: false, message: 'Institute profile not found' });
    }
    const cert = await Certificate.findOne({
      certificateId: String(req.params.certificateId).toUpperCase(),
      institute: institute._id,
    });
    if (!cert) {
      return res.status(404).json({ success: false, message: 'Certificate not found for this institute' });
    }
    if (cert.status === 'revoked') {
      return res.status(400).json({ success: false, message: 'Certificate is already revoked' });
    }

    cert.status = 'revoked';
    cert.revokeReason = req.body.reason;
    cert.revokedAt = new Date();
    await cert.save();

    if (cert.student) {
      await Notification.create({
        user: cert.student,
        title: `Certificate ${cert.certificateId} Revoked`,
        message: `Reason: ${cert.revokeReason}`,
        type: 'revoke',
        link: `/verify/${cert.certificateId}`,
      });
    }

    await AuditLog.create({
      actor: req.user._id,
      actorEmail: req.user.email,
      actorRole: 'institute',
      action: 'CERT_REVOKED',
      targetType: 'Certificate',
      targetId: cert.certificateId,
      details: cert.revokeReason,
    });

    return res.json({ success: true, message: 'Certificate revoked', certificate: cert });
  } catch (err) {
    next(err);
  }
}

export async function reissueOwnedCertificate(req, res, next) {
  try {
    const institute = await getOwnedInstitute(req.user._id);
    if (!institute || institute.status !== 'approved') {
      return res.status(403).json({ success: false, message: 'Approved institute access required' });
    }
    const original = await Certificate.findOne({
      certificateId: String(req.params.certificateId).toUpperCase(),
      institute: institute._id,
    });
    if (!original) {
      return res.status(404).json({ success: false, message: 'Original certificate not found' });
    }

    if (original.status !== 'revoked') {
      original.status = 'revoked';
      original.revokeReason = 'Superseded by reissued certificate';
      original.revokedAt = new Date();
      await original.save();
    }

    const { certificate, badge } = await createCertificateWithBadge({
      institute,
      actorUser: req.user,
      studentName: req.body.studentName || original.studentName,
      studentEmail: req.body.studentEmail || original.studentEmail,
      enrollmentNumber: req.body.enrollmentNumber ?? original.enrollmentNumber,
      tradeName: req.body.tradeName || original.tradeName,
      nsqfLevel: req.body.nsqfLevel || original.nsqfLevel,
      grade: req.body.grade || original.grade,
      assessmentScore: req.body.assessmentScore ?? original.assessmentScore,
      issueDate: req.body.issueDate || new Date(),
      reissuedFrom: original.certificateId,
    });

    return res.status(201).json({
      success: true,
      message: `Reissued ${certificate.certificateId} replacing ${original.certificateId}`,
      certificate: { ...certificate.toObject(), badgeCode: badge.badgeCode },
      badge,
    });
  } catch (err) {
    next(err);
  }
}
