import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import Institute from '../models/Institute.js';
import Certificate from '../models/Certificate.js';
import Badge from '../models/Badge.js';
import VerificationLog from '../models/VerificationLog.js';
import TradeProgram from '../models/TradeProgram.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';
import { escapeRegex } from '../middleware/sanitize.js';

function getLastSixMonths() {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push(d.toISOString().slice(0, 7));
  }
  return months;
}

export async function getAdminAnalytics(_req, res, next) {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const months = getLastSixMonths();
    const sixMonthsStart = new Date(`${months[0]}-01T00:00:00.000Z`);

    const [
      issuedCertificates,
      validCertificates,
      revokedCertificates,
      verifiedAtLeastOnce,
      verificationRequests,
      registeredInstitutes,
      approvedInstitutes,
      pendingInstitutes,
      totalStudents,
      activeStudents30d,
      monthlyCertAgg,
      monthlyVerifyAgg,
      tradeAgg,
      verifyResultAgg,
    ] = await Promise.all([
      Certificate.countDocuments(),
      Certificate.countDocuments({ status: 'valid' }),
      Certificate.countDocuments({ status: 'revoked' }),
      Certificate.countDocuments({ verificationCount: { $gt: 0 } }),
      VerificationLog.countDocuments(),
      Institute.countDocuments(),
      Institute.countDocuments({ status: 'approved' }),
      Institute.countDocuments({ status: 'pending' }),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'student', status: 'active', lastActiveAt: { $gte: thirtyDaysAgo } }),
      Certificate.aggregate([
        { $match: { issueDate: { $gte: sixMonthsStart } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$issueDate' } },
            count: { $sum: 1 },
          },
        },
      ]),
      VerificationLog.aggregate([
        { $match: { createdAt: { $gte: sixMonthsStart } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
      ]),
      Certificate.aggregate([
        {
          $group: {
            _id: '$tradeName',
            certificates: { $sum: 1 },
            verifications: { $sum: '$verificationCount' },
          },
        },
        { $sort: { certificates: -1 } },
        { $limit: 10 },
      ]),
      VerificationLog.aggregate([
        {
          $group: {
            _id: '$result',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const certByMonth = Object.fromEntries(monthlyCertAgg.map((r) => [r._id, r.count]));
    const verifyByMonth = Object.fromEntries(monthlyVerifyAgg.map((r) => [r._id, r.count]));

    const monthlyTrends = months.map((m) => ({
      month: m,
      issued: certByMonth[m] || 0,
      verifications: verifyByMonth[m] || 0,
    }));

    const studentEngagementRate = totalStudents
      ? Math.round((activeStudents30d / totalStudents) * 100)
      : 0;
    const employerVerificationUsageRate = issuedCertificates
      ? Math.round((verifiedAtLeastOnce / issuedCertificates) * 100)
      : 0;

    return res.json({
      success: true,
      kpis: {
        issuedCertificates,
        validCertificates,
        revokedCertificates,
        verificationRequests,
        registeredInstitutes,
        approvedInstitutes,
        pendingInstitutes,
        totalStudents,
        studentEngagementRate,
        employerVerificationUsageRate,
      },
      monthlyTrends,
      tradeDistribution: tradeAgg.map((t) => ({
        trade: t._id,
        certificates: t.certificates,
        verifications: t.verifications,
      })),
      verificationBreakdown: verifyResultAgg.map((v) => ({
        result: v._id,
        count: v.count,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function listInstitutesAdmin(req, res, next) {
  try {
    const { status, search = '' } = req.query;
    const query = {};
    if (['pending', 'approved', 'rejected'].includes(status)) {
      query.status = status;
    }
    if (search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [{ name: rx }, { registrationCode: rx }, { city: rx }, { state: rx }];
    }
    const institutes = await Institute.find(query)
      .populate('user', 'name email status')
      .sort({ createdAt: -1 });

    const counts = await Certificate.aggregate([
      { $group: { _id: '$institute', count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));

    return res.json({
      success: true,
      institutes: institutes.map((inst) => ({
        ...inst.toSafeJSON(),
        certificatesCount: countMap[String(inst._id)] || 0,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function decideInstituteAdmin(req, res, next) {
  try {
    const inst = await Institute.findById(req.params.id);
    if (!inst) {
      return res.status(404).json({ success: false, message: 'Institute not found' });
    }
    const { status, rejectionReason } = req.body;
    if (status === 'rejected' && (!rejectionReason || rejectionReason.length < 3)) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required' });
    }

    inst.status = status;
    inst.rejectionReason = status === 'rejected' ? rejectionReason : '';
    inst.approvedAt = status === 'approved' ? new Date() : null;
    await inst.save();

    await Notification.create({
      user: inst.user,
      title: `Institute Registration ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      message:
        status === 'approved'
          ? `${inst.name} is now approved to issue verified trade certificates.`
          : `${inst.name} was rejected: ${inst.rejectionReason}`,
      type: 'approval',
      link: '/institute',
    });

    await AuditLog.create({
      actor: req.user._id,
      actorEmail: req.user.email,
      actorRole: 'admin',
      action: status === 'approved' ? 'INSTITUTE_APPROVED' : 'INSTITUTE_REJECTED',
      targetType: 'Institute',
      targetId: String(inst._id),
      details: `${inst.name} (${inst.registrationCode}) -> ${status}`,
    });

    return res.json({
      success: true,
      message: `Institute ${status}`,
      institute: inst.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

export async function listUsersAdmin(req, res, next) {
  try {
    const { role, status, search = '' } = req.query;
    const query = { role: { $ne: 'admin' } };
    if (role === 'student' || role === 'institute') query.role = role;
    if (status === 'active' || status === 'blocked') query.status = status;
    if (search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [{ name: rx }, { email: rx }];
    }
    const users = await User.find(query).sort({ createdAt: -1 }).limit(100);
    return res.json({
      success: true,
      users: users.map((u) => u.toSafeJSON()),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUserStatusAdmin(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (user.role === 'admin') {
      return res.status(400).json({ success: false, message: 'Cannot modify admin account status' });
    }
    user.status = req.body.status;
    await user.save();

    await AuditLog.create({
      actor: req.user._id,
      actorEmail: req.user.email,
      actorRole: 'admin',
      action: user.status === 'blocked' ? 'USER_BLOCKED' : 'USER_UNBLOCKED',
      targetType: 'User',
      targetId: String(user._id),
      details: `${user.email} status set to ${user.status}`,
    });

    return res.json({ success: true, user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
}

export async function listCertificatesAdmin(req, res, next) {
  try {
    const { status, search = '', page = 1, limit = 20 } = req.query;
    const query = {};
    if (status === 'valid' || status === 'revoked') query.status = status;
    if (search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [
        { certificateId: rx },
        { studentName: rx },
        { studentEmail: rx },
        { tradeName: rx },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(50, Math.max(1, Number(limit) || 20));
    const [total, certificates] = await Promise.all([
      Certificate.countDocuments(query),
      Certificate.find(query)
        .populate('institute', 'name registrationCode city state')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * pageLimit)
        .limit(pageLimit),
    ]);

    return res.json({
      success: true,
      certificates,
      pagination: {
        page: pageNum,
        limit: pageLimit,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageLimit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function adminRevokeCertificate(req, res, next) {
  try {
    const cert = await Certificate.findOne({
      certificateId: String(req.params.certificateId).toUpperCase(),
    });
    if (!cert) {
      return res.status(404).json({ success: false, message: 'Certificate not found' });
    }
    cert.status = 'revoked';
    cert.revokeReason = req.body.reason;
    cert.revokedAt = new Date();
    await cert.save();

    await AuditLog.create({
      actor: req.user._id,
      actorEmail: req.user.email,
      actorRole: 'admin',
      action: 'ADMIN_CERT_REVOKED',
      targetType: 'Certificate',
      targetId: cert.certificateId,
      details: cert.revokeReason,
    });

    return res.json({ success: true, message: 'Certificate revoked by administrator', certificate: cert });
  } catch (err) {
    next(err);
  }
}

export async function removeFraudulentCertificate(req, res, next) {
  try {
    const cert = await Certificate.findOne({
      certificateId: String(req.params.certificateId).toUpperCase(),
    });
    if (!cert) {
      return res.status(404).json({ success: false, message: 'Certificate not found' });
    }

    await Promise.all([
      Badge.deleteMany({ certificate: cert._id }),
      VerificationLog.deleteMany({ certificate: cert._id }),
      Certificate.deleteOne({ _id: cert._id }),
      AuditLog.create({
        actor: req.user._id,
        actorEmail: req.user.email,
        actorRole: 'admin',
        action: 'FRAUD_CERT_REMOVED',
        targetType: 'Certificate',
        targetId: cert.certificateId,
        details: `Fraudulent certificate removed (${cert.studentEmail}, ${cert.tradeName})`,
      }),
    ]);

    return res.json({
      success: true,
      message: `Fraudulent certificate ${cert.certificateId} permanently removed`,
    });
  } catch (err) {
    next(err);
  }
}

export async function listAuditAndVerificationLogs(_req, res, next) {
  try {
    const [verificationLogs, auditLogs] = await Promise.all([
      VerificationLog.find()
        .populate('institute', 'name registrationCode')
        .sort({ createdAt: -1 })
        .limit(40),
      AuditLog.find().sort({ createdAt: -1 }).limit(40),
    ]);
    return res.json({ success: true, verificationLogs, auditLogs });
  } catch (err) {
    next(err);
  }
}

export async function listTradePrograms(_req, res, next) {
  try {
    const programs = await TradeProgram.find().sort({ name: 1 });
    return res.json({ success: true, programs });
  } catch (err) {
    next(err);
  }
}

export async function createTradeProgram(req, res, next) {
  try {
    const program = await TradeProgram.create({
      ...req.body,
      code: req.body.code.toUpperCase(),
    });
    await AuditLog.create({
      actor: req.user._id,
      actorEmail: req.user.email,
      actorRole: 'admin',
      action: 'TRADE_PROGRAM_CREATED',
      targetType: 'TradeProgram',
      targetId: program.code,
      details: `Created trade ${program.name}`,
    });
    return res.status(201).json({ success: true, program });
  } catch (err) {
    next(err);
  }
}

export async function deleteStudentOrCascadeUserAdmin(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role === 'admin') {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    await Promise.all([
      StudentProfile.deleteMany({ user: user._id }),
      Notification.deleteMany({ user: user._id }),
      User.deleteOne({ _id: user._id }),
    ]);
    return res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    next(err);
  }
}
