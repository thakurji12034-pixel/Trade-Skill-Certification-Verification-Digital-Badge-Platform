import Certificate from '../models/Certificate.js';
import Badge from '../models/Badge.js';
import Institute from '../models/Institute.js';
import TradeProgram from '../models/TradeProgram.js';
import VerificationLog from '../models/VerificationLog.js';
import { verifyCertificateSignature, hashIp } from '../utils/hmac.js';
import { generateCertificatePdf, buildVerifyUrl } from '../utils/pdfGenerator.js';

export async function getPublicStats(_req, res, next) {
  try {
    const [
      approvedInstitutes,
      totalCertificates,
      validCertificates,
      totalVerifications,
      tradePrograms,
      sampleValid,
      sampleRevoked,
    ] = await Promise.all([
      Institute.countDocuments({ status: 'approved' }),
      Certificate.countDocuments(),
      Certificate.countDocuments({ status: 'valid' }),
      VerificationLog.countDocuments(),
      TradeProgram.find({ isActive: true }).sort({ name: 1 }),
      Certificate.find({ status: 'valid' }).select('certificateId tradeName grade').limit(3),
      Certificate.findOne({ status: 'revoked' }).select('certificateId tradeName'),
    ]);

    return res.json({
      success: true,
      stats: {
        approvedInstitutes,
        totalCertificates,
        validCertificates,
        totalVerifications,
      },
      tradePrograms,
      sampleCertificates: [
        ...sampleValid.map((c) => ({ certificateId: c.certificateId, label: `${c.tradeName} (${c.grade})`, status: 'valid' })),
        ...(sampleRevoked
          ? [{ certificateId: sampleRevoked.certificateId, label: `${sampleRevoked.tradeName} (Revoked sample)`, status: 'revoked' }]
          : []),
      ],
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyCertificatePublic(req, res, next) {
  try {
    const rawId = String(req.params.certificateId || '').trim().toUpperCase();
    const method = ['ID_LOOKUP', 'QR_SCAN', 'API'].includes(req.query.method)
      ? req.query.method
      : 'ID_LOOKUP';

    if (!rawId) {
      return res.status(400).json({ success: false, message: 'Certificate ID is required' });
    }

    const cert = await Certificate.findOne({ certificateId: rawId }).populate(
      'institute',
      'name registrationCode instituteType city state status website contactEmail logoMime'
    );

    const ipHash = hashIp(req.ip);
    const ua = String(req.headers['user-agent'] || '').slice(0, 160);

    if (!cert) {
      await VerificationLog.create({
        certificateId: rawId,
        result: 'NOT_FOUND',
        method,
        verifierType: 'employer',
        ipHash,
        userAgent: ua,
      });
      return res.status(404).json({
        success: false,
        result: 'NOT_FOUND',
        authentic: false,
        certificateId: rawId,
        message: `No certificate matching "${rawId}" was found in the TradeSkill registry.`,
      });
    }

    const signatureValid = verifyCertificateSignature(cert);
    let result = 'VALID';
    let authentic = true;
    let message = 'Authentic trade skill certificate verified via server-side HMAC-SHA256 signature.';

    if (!signatureValid) {
      result = 'TAMPERED';
      authentic = false;
      message = 'SECURITY ALERT: Digital HMAC signature mismatch detected. Record integrity failed.';
    } else if (cert.status === 'revoked') {
      result = 'REVOKED';
      authentic = false;
      message = `This certificate was revoked: ${cert.revokeReason || 'Invalidated by authority'}`;
    }

    const [badge] = await Promise.all([
      Badge.findOne({ certificate: cert._id }).select('badgeCode title shareCount'),
      VerificationLog.create({
        certificateId: cert.certificateId,
        certificate: cert._id,
        institute: cert.institute?._id || null,
        result,
        method,
        verifierType: 'employer',
        ipHash,
        userAgent: ua,
      }),
      Certificate.updateOne({ _id: cert._id }, { $inc: { verificationCount: 1 } }),
    ]);

    return res.json({
      success: true,
      result,
      authentic,
      signatureValid,
      message,
      verifyUrl: buildVerifyUrl(cert.certificateId),
      certificate: {
        certificateId: cert.certificateId,
        studentName: cert.studentName,
        enrollmentNumber: cert.enrollmentNumber,
        tradeName: cert.tradeName,
        nsqfLevel: cert.nsqfLevel,
        grade: cert.grade,
        assessmentScore: cert.assessmentScore,
        issueDate: cert.issueDate,
        status: cert.status,
        revokeReason: cert.revokeReason,
        revokedAt: cert.revokedAt,
        reissuedFrom: cert.reissuedFrom,
        verificationCount: (cert.verificationCount || 0) + 1,
        signaturePreview: `${cert.signature.slice(0, 16)}...${cert.signature.slice(-8)}`,
      },
      institute: cert.institute ? cert.institute.toSafeJSON() : null,
      badge: badge || null,
    });
  } catch (err) {
    next(err);
  }
}

export async function downloadCertificatePdf(req, res, next) {
  try {
    const rawId = String(req.params.certificateId || '').trim().toUpperCase();
    const cert = await Certificate.findOne({ certificateId: rawId }).populate('institute');
    if (!cert) {
      return res.status(404).json({ success: false, message: 'Certificate not found' });
    }

    const pdfBuffer = await generateCertificatePdf({
      certificate: cert,
      institute: cert.institute,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="TradeSkill_${cert.certificateId}.pdf"`
    );
    return res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}
