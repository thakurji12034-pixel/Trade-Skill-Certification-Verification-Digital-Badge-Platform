import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import Certificate from '../models/Certificate.js';
import Badge from '../models/Badge.js';
import Notification from '../models/Notification.js';

export async function getStudentDashboard(req, res, next) {
  try {
    const user = req.user;
    const profile = await StudentProfile.findOne({ user: user._id }).populate(
      'institute',
      'name city state registrationCode'
    );

    const certificates = await Certificate.find({
      $or: [{ student: user._id }, { studentEmail: user.email }],
    })
      .populate('institute', 'name registrationCode instituteType city state status logoMime')
      .sort({ issueDate: -1, createdAt: -1 });

    const certIds = certificates.map((c) => c._id);
    const badges = await Badge.find({ certificate: { $in: certIds } });
    const badgeByCert = Object.fromEntries(badges.map((b) => [String(b.certificate), b]));

    const enrichedCerts = certificates.map((c) => ({
      ...c.toObject(),
      badgeCode: badgeByCert[String(c._id)]?.badgeCode || null,
    }));

    const notifications = await Notification.find({ user: user._id })
      .sort({ createdAt: -1 })
      .limit(12);

    const stats = {
      totalCertificates: certificates.length,
      validCertificates: certificates.filter((c) => c.status === 'valid').length,
      revokedCertificates: certificates.filter((c) => c.status === 'revoked').length,
      badgesEarned: badges.length,
      totalVerifications: certificates.reduce((sum, c) => sum + (c.verificationCount || 0), 0),
    };

    return res.json({
      success: true,
      user: user.toSafeJSON(),
      profile,
      stats,
      certificates: enrichedCerts,
      notifications,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateStudentProfile(req, res, next) {
  try {
    const {
      name,
      phone,
      tradeSpecialization,
      enrollmentNumber,
      city,
      state,
      bio,
      skills,
      isPublicPortfolio,
    } = req.body;

    if (name !== undefined) req.user.name = name;
    if (phone !== undefined) req.user.phone = phone;
    await req.user.save();

    const updateFields = {};
    if (tradeSpecialization !== undefined) updateFields.tradeSpecialization = tradeSpecialization;
    if (enrollmentNumber !== undefined) updateFields.enrollmentNumber = enrollmentNumber;
    if (city !== undefined) updateFields.city = city;
    if (state !== undefined) updateFields.state = state;
    if (bio !== undefined) updateFields.bio = bio;
    if (skills !== undefined) updateFields.skills = skills;
    if (isPublicPortfolio !== undefined) updateFields.isPublicPortfolio = isPublicPortfolio;
    if (phone !== undefined) updateFields.contactPhone = phone;

    const profile = await StudentProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: updateFields },
      { upsert: true, new: true }
    ).populate('institute', 'name city state');

    return res.json({
      success: true,
      message: 'Skill profile updated',
      user: req.user.toSafeJSON(),
      profile,
    });
  } catch (err) {
    next(err);
  }
}

export async function uploadStudentPhoto(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Image file is required' });
    }
    await User.findByIdAndUpdate(req.user._id, {
      photoData: req.file.buffer,
      photoMime: req.file.mimetype,
    });
    const updated = await User.findById(req.user._id);
    return res.json({
      success: true,
      message: 'Profile photo uploaded',
      user: updated.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

export async function markStudentNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
}
