import Badge from '../models/Badge.js';
import { generateBadgeSvg } from '../utils/badgeGenerator.js';
import { buildVerifyUrl } from '../utils/pdfGenerator.js';

function getClientBase() {
  return (process.env.CLIENT_URL || process.env.PUBLIC_BASE_URL || 'http://localhost:5173').replace(
    /\/+$/,
    ''
  );
}

export async function getMyBadges(req, res, next) {
  try {
    const badges = await Badge.find({
      $or: [{ student: req.user._id }, { studentEmail: req.user.email }],
    })
      .populate('certificate', 'status grade assessmentScore issueDate verificationCount')
      .populate('institute', 'name city state registrationCode')
      .sort({ issuedAt: -1 });

    return res.json({ success: true, badges });
  } catch (err) {
    next(err);
  }
}

export async function getPublicBadge(req, res, next) {
  try {
    const badgeCode = String(req.params.badgeCode || '').trim().toUpperCase();
    const badge = await Badge.findOne({ badgeCode })
      .populate('certificate', 'status assessmentScore issueDate verificationCount revokeReason')
      .populate('institute', 'name city state registrationCode instituteType');

    if (!badge) {
      return res.status(404).json({ success: false, message: 'Digital badge not found' });
    }

    const clientBase = getClientBase();
    const badgeUrl = `${clientBase}/badges/${badge.badgeCode}`;
    const verifyUrl = buildVerifyUrl(badge.certificateId);

    return res.json({
      success: true,
      badge,
      verifyUrl,
      shareUrl: badgeUrl,
      og: {
        title: `${badge.title} — ${badge.studentName}`,
        description: `Verified vocational trade badge issued by ${badge.instituteName} (${badge.certificateId}).`,
        url: badgeUrl,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getBadgeImageSvg(req, res, next) {
  try {
    const badgeCode = String(req.params.badgeCode || '').trim().toUpperCase();
    const badge = await Badge.findOne({ badgeCode }).populate('certificate', 'status');
    if (!badge) {
      return res.status(404).send('Badge not found');
    }
    const svg = generateBadgeSvg({
      badgeCode: badge.badgeCode,
      certificateId: badge.certificateId,
      tradeName: badge.tradeName,
      grade: badge.grade,
      nsqfLevel: badge.nsqfLevel,
      studentName: badge.studentName,
      instituteName: badge.instituteName,
      issuedAt: badge.issuedAt,
      status: badge.certificate?.status || 'valid',
    });

    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.send(svg);
  } catch (err) {
    next(err);
  }
}

export async function getBadgeOpenGraphPage(req, res, next) {
  try {
    const badgeCode = String(req.params.badgeCode || '').trim().toUpperCase();
    const badge = await Badge.findOne({ badgeCode });
    const clientBase = getClientBase();
    const targetUrl = `${clientBase}/badges/${encodeURIComponent(badgeCode)}`;
    if (!badge) {
      return res.redirect(302, targetUrl);
    }

    const apiProto = req.headers['x-forwarded-proto'] || req.protocol;
    const apiHost = req.get('host');
    const svgUrl = `${apiProto}://${apiHost}/api/badges/${encodeURIComponent(badge.badgeCode)}/image.svg`;
    const esc = (s) =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const title = `${badge.title} — ${badge.studentName} | TradeSkill`;
    const desc = `Verified digital trade skill badge (${badge.certificateId}) awarded by ${badge.instituteName}.`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${esc(title)}</title>
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:image" content="${esc(svgUrl)}" />
  <meta property="og:url" content="${esc(targetUrl)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(desc)}" />
  <meta http-equiv="refresh" content="0; url=${esc(targetUrl)}" />
</head>
<body>
  <p>Redirecting to <a href="${esc(targetUrl)}">${esc(title)}</a>...</p>
</body>
</html>`);
  } catch (err) {
    next(err);
  }
}

export async function recordBadgeShare(req, res, next) {
  try {
    const badgeCode = String(req.params.badgeCode || '').trim().toUpperCase();
    const badge = await Badge.findOneAndUpdate(
      { badgeCode },
      { $inc: { shareCount: 1 } },
      { new: true }
    );
    if (!badge) {
      return res.status(404).json({ success: false, message: 'Badge not found' });
    }
    return res.json({ success: true, shareCount: badge.shareCount });
  } catch (err) {
    next(err);
  }
}
