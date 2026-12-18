import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

export function buildVerifyUrl(certificateId) {
  const base = (
    process.env.PUBLIC_BASE_URL ||
    process.env.CLIENT_URL ||
    'http://localhost:5173'
  ).replace(/\/+$/, '');
  return `${base}/verify/${encodeURIComponent(certificateId)}`;
}

export async function generateCertificatePdf({ certificate, institute }) {
  const verifyUrl = buildVerifyUrl(certificate.certificateId);
  const qrBuffer = await QRCode.toBuffer(verifyUrl, {
    type: 'png',
    width: 240,
    margin: 1,
    color: { dark: '#0F172A', light: '#FFFFFF' },
  });

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 36,
      info: {
        Title: `TradeSkill Certificate ${certificate.certificateId}`,
        Author: institute?.name || 'TradeSkill Verification Platform',
        Subject: `${certificate.tradeName} Certification - ${certificate.studentName}`,
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const w = doc.page.width;
    const h = doc.page.height;

    // Outer & inner decorative borders
    doc.rect(20, 20, w - 40, h - 40).lineWidth(4).stroke('#1E3A8A');
    doc.rect(28, 28, w - 56, h - 56).lineWidth(1.5).stroke('#D97706');

    // Header navy band
    doc.rect(36, 36, w - 72, 74).fill('#0F172A');
    doc
      .fillColor('#FBBF24')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text('TRADESKILL VERIFIED DIGITAL CREDENTIAL', 54, 48, { align: 'left' });
    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(22)
      .text('CERTIFICATE OF TRADE SKILL PROFICIENCY', 54, 68, { align: 'left' });

    doc
      .fillColor(certificate.status === 'revoked' ? '#FCA5A5' : '#34D399')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(
        certificate.status === 'revoked' ? 'STATUS: REVOKED' : 'STATUS: VERIFIED & ACTIVE',
        w - 260,
        66,
        { width: 196, align: 'right' }
      );

    // Body copy
    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(13)
      .text('This is to certify that', 54, 138, { align: 'center', width: w - 108 });

    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(30)
      .text(certificate.studentName, 54, 164, { align: 'center', width: w - 108 });

    if (certificate.enrollmentNumber) {
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(11)
        .text(`Enrollment / Roll No: ${certificate.enrollmentNumber}`, 54, 204, {
          align: 'center',
          width: w - 108,
        });
    }

    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(13)
      .text(
        'has successfully completed the vocational trade assessment and demonstrated practical competence in',
        72,
        232,
        { align: 'center', width: w - 144 }
      );

    doc
      .fillColor('#1E3A8A')
      .font('Helvetica-Bold')
      .fontSize(24)
      .text(certificate.tradeName.toUpperCase(), 54, 260, { align: 'center', width: w - 108 });

    doc
      .fillColor('#0F766E')
      .font('Helvetica-Bold')
      .fontSize(14)
      .text(
        `Grade Awarded: ${certificate.grade}   |   Score: ${certificate.assessmentScore}%   |   NSQF Level ${certificate.nsqfLevel}`,
        54,
        296,
        { align: 'center', width: w - 108 }
      );

    // Revoked banner if revoked
    if (certificate.status === 'revoked') {
      doc.save();
      doc.rect(140, 326, w - 280, 34).fill('#FEF2F2').stroke('#DC2626');
      doc
        .fillColor('#B91C1C')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(
          `REVOKED: ${certificate.revokeReason || 'Invalidated by issuing authority'}`,
          150,
          337,
          { align: 'center', width: w - 300 }
        );
      doc.restore();
    }

    // Bottom info boxes & QR
    const boxY = 382;
    doc.rect(54, boxY, 470, 146).fill('#F8FAFC').stroke('#CBD5E1');

    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text('Issuing Vocational Institute', 72, boxY + 14);
    doc
      .fillColor('#1E3A8A')
      .font('Helvetica-Bold')
      .fontSize(14)
      .text(institute?.name || 'Approved Institute', 72, boxY + 32, { width: 430 });
    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(10.5)
      .text(
        `Reg Code: ${institute?.registrationCode || 'N/A'}  ·  Type: ${institute?.instituteType || 'ITI'}  ·  Location: ${institute?.city || ''}, ${institute?.state || ''}`,
        72,
        boxY + 54,
        { width: 430 }
      );

    const issueStr = new Date(certificate.issueDate).toISOString().slice(0, 10);
    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(`Certificate ID: ${certificate.certificateId}`, 72, boxY + 86);
    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(10.5)
      .text(`Issue Date: ${issueStr}`, 72, boxY + 104);
    doc
      .fillColor('#64748B')
      .font('Courier')
      .fontSize(8.5)
      .text(`HMAC-SHA256: ${certificate.signature.slice(0, 36)}...`, 72, boxY + 122, {
        width: 430,
      });

    // QR Code Block
    const qrX = w - 234;
    doc.rect(qrX, boxY, 180, 146).fill('#FFFFFF').stroke('#CBD5E1');
    doc.image(qrBuffer, qrX + 35, boxY + 10, { width: 110, height: 110 });
    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text('Scan to Verify Authenticity', qrX + 10, boxY + 126, {
        width: 160,
        align: 'center',
      });

    doc.end();
  });
}
