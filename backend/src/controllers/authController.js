import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import Institute from '../models/Institute.js';
import Certificate from '../models/Certificate.js';
import Badge from '../models/Badge.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export async function register(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      tradeSpecialization,
      enrollmentNumber,
      city,
      state,
      instituteName,
      registrationCode,
      instituteType,
      address,
      programs,
      website,
    } = req.body;

    const cleanEmail = email.toLowerCase();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email is already registered' });
    }

    if (role === 'institute') {
      if (!instituteName || instituteName.trim().length < 3) {
        return res.status(400).json({ success: false, message: 'Institute name is required' });
      }
      if (!registrationCode || registrationCode.trim().length < 3) {
        return res.status(400).json({ success: false, message: 'Institute registration code is required' });
      }
      if (!city || !state) {
        return res.status(400).json({ success: false, message: 'Institute city and state are required' });
      }
      const dupCode = await Institute.findOne({ registrationCode: registrationCode.trim().toUpperCase() });
      if (dupCode) {
        return res.status(409).json({ success: false, message: 'Institute registration code already exists' });
      }
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email: cleanEmail,
      passwordHash,
      role,
      phone: phone || '',
    });

    let studentProfile = null;
    let institute = null;

    if (role === 'student') {
      studentProfile = await StudentProfile.create({
        user: user._id,
        tradeSpecialization: tradeSpecialization || '',
        enrollmentNumber: enrollmentNumber || '',
        city: city || '',
        state: state || '',
        contactPhone: phone || '',
      });

      // Automatically link any certificates & badges issued earlier to this email
      await Certificate.updateMany({ studentEmail: cleanEmail, student: null }, { student: user._id });
      await Badge.updateMany({ studentEmail: cleanEmail, student: null }, { student: user._id });
    } else if (role === 'institute') {
      institute = await Institute.create({
        user: user._id,
        name: instituteName.trim(),
        registrationCode: registrationCode.trim().toUpperCase(),
        instituteType: instituteType || 'ITI',
        city: city.trim(),
        state: state.trim(),
        address: address || '',
        programs: programs?.length ? programs : ['Electrician', 'Fitter'],
        contactEmail: cleanEmail,
        contactPhone: phone || '',
        website: website || '',
        status: 'pending',
      });

      const admins = await User.find({ role: 'admin', status: 'active' }).select('_id');
      if (admins.length) {
        await Notification.insertMany(
          admins.map((a) => ({
            user: a._id,
            title: 'New Institute Approval Request',
            message: `${institute.name} (${institute.registrationCode}) registered and awaits approval.`,
            type: 'approval',
            link: '/admin',
          }))
        );
      }
    }

    await AuditLog.create({
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'USER_REGISTERED',
      targetType: role === 'institute' ? 'Institute' : 'User',
      targetId: String(institute?._id || user._id),
      details: `${user.email} registered as ${role}`,
    });

    const token = signToken(user);
    return res.status(201).json({
      success: true,
      token,
      user: user.toSafeJSON(),
      studentProfile,
      institute: institute ? institute.toSafeJSON() : null,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    if (user.status === 'blocked') {
      return res.status(403).json({ success: false, message: 'Account has been blocked by administrator' });
    }
    const ok = await user.comparePassword(password);
    if (!ok) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    user.lastActiveAt = new Date();
    await user.save();

    let studentProfile = null;
    let institute = null;
    if (user.role === 'student') {
      studentProfile = await StudentProfile.findOne({ user: user._id }).populate('institute', 'name city state');
    } else if (user.role === 'institute') {
      institute = await Institute.findOne({ user: user._id });
    }

    const token = signToken(user);
    return res.json({
      success: true,
      token,
      user: user.toSafeJSON(),
      studentProfile,
      institute: institute ? institute.toSafeJSON() : null,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const user = req.user;
    let studentProfile = null;
    let institute = null;
    if (user.role === 'student') {
      studentProfile = await StudentProfile.findOne({ user: user._id }).populate('institute', 'name city state');
    } else if (user.role === 'institute') {
      institute = await Institute.findOne({ user: user._id });
    }
    const unreadNotifications = await Notification.countDocuments({ user: user._id, isRead: false });
    return res.json({
      success: true,
      user: user.toSafeJSON(),
      studentProfile,
      institute: institute ? institute.toSafeJSON() : null,
      unreadNotifications,
    });
  } catch (err) {
    next(err);
  }
}
