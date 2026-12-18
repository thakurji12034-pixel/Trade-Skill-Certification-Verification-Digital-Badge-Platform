import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import Institute from '../models/Institute.js';
import TradeProgram from '../models/TradeProgram.js';
import Certificate from '../models/Certificate.js';
import Badge from '../models/Badge.js';
import VerificationLog from '../models/VerificationLog.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';
import Counter from '../models/Counter.js';
import { signCertificatePayload, hashIp } from '../utils/hmac.js';

const TRADES = [
  {
    name: 'Electrician',
    code: 'ELEC',
    sector: 'Electrical & Power',
    durationMonths: 24,
    nsqfLevel: 4,
    description: 'Industrial & domestic wiring, switchgear, transformers, and motor maintenance.',
  },
  {
    name: 'Welder',
    code: 'WELD',
    sector: 'Fabrication & Metallurgy',
    durationMonths: 12,
    nsqfLevel: 3,
    description: 'ARC, MIG, TIG welding, structural fabrication, and non-destructive inspection.',
  },
  {
    name: 'Fitter',
    code: 'FITT',
    sector: 'Mechanical Manufacturing',
    durationMonths: 24,
    nsqfLevel: 4,
    description: 'Precision bench fitting, lathe setup, assembly tolerances, and hydraulics.',
  },
  {
    name: 'Machinist',
    code: 'MACH',
    sector: 'Precision Engineering',
    durationMonths: 24,
    nsqfLevel: 5,
    description: 'CNC turning, milling, grinding operations, and metrology calibration.',
  },
  {
    name: 'Mechanic Motor Vehicle',
    code: 'MMV',
    sector: 'Automotive Service',
    durationMonths: 24,
    nsqfLevel: 4,
    description: 'IC engine diagnostics, EV powertrain basics, transmission, and OBD scanning.',
  },
  {
    name: 'Plumber',
    code: 'PLUM',
    sector: 'Construction & Sanitation',
    durationMonths: 12,
    nsqfLevel: 3,
    description: 'Pipe fitting, pressurized water distribution, sanitary systems, and solar heating.',
  },
  {
    name: 'COPA',
    code: 'COPA',
    sector: 'IT & Office Systems',
    durationMonths: 12,
    nsqfLevel: 4,
    description: 'Computer Operator and Programming Assistant: networking, SQL, web, and office suites.',
  },
  {
    name: 'Draughtsman',
    code: 'DRFT',
    sector: 'CAD & Civil Design',
    durationMonths: 24,
    nsqfLevel: 5,
    description: '2D/3D CAD engineering drawings, structural blueprints, and BOM preparation.',
  },
];

const INSTITUTES_DATA = [
  {
    email: 'institute@tradeskill.demo',
    contactName: 'Demo Coordinator One',
    name: 'Bharat Kaushal Demo ITI',
    registrationCode: 'TS-ITI-DL01',
    instituteType: 'ITI',
    city: 'New Delhi',
    state: 'Delhi',
    status: 'approved',
    programs: ['Electrician', 'Fitter', 'Welder', 'COPA', 'Draughtsman'],
  },
  {
    email: 'deccan.iti@tradeskill.demo',
    contactName: 'Demo Coordinator Two',
    name: 'Deccan Technical Training Center',
    registrationCode: 'TS-ITI-MH02',
    instituteType: 'Skill Center',
    city: 'Pune',
    state: 'Maharashtra',
    status: 'approved',
    programs: ['Machinist', 'Mechanic Motor Vehicle', 'Electrician', 'COPA'],
  },
  {
    email: 'narmada.poly@tradeskill.demo',
    contactName: 'Demo Coordinator Three',
    name: 'Narmada Skill Polytechnic',
    registrationCode: 'TS-PLY-MP03',
    instituteType: 'Polytechnic',
    city: 'Bhopal',
    state: 'Madhya Pradesh',
    status: 'approved',
    programs: ['Draughtsman', 'Fitter', 'Plumber', 'Electrician'],
  },
  {
    email: 'ganga.voc@tradeskill.demo',
    contactName: 'Demo Coordinator Four',
    name: 'Ganga Vocational Academy',
    registrationCode: 'TS-ITI-UP04',
    instituteType: 'ITI',
    city: 'Kanpur',
    state: 'Uttar Pradesh',
    status: 'approved',
    programs: ['Welder', 'Fitter', 'Electrician', 'Plumber'],
  },
  {
    email: 'kaveri.hub@tradeskill.demo',
    contactName: 'Demo Coordinator Five',
    name: 'Kaveri Industrial Skill Hub',
    registrationCode: 'TS-SKL-TN05',
    instituteType: 'Skill Center',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    status: 'approved',
    programs: ['Machinist', 'Fitter', 'Mechanic Motor Vehicle', 'COPA'],
  },
  {
    email: 'aravalli.tech@tradeskill.demo',
    contactName: 'Demo Coordinator Six',
    name: 'Aravalli Trade Polytechnic',
    registrationCode: 'TS-PLY-RJ06',
    instituteType: 'Polytechnic',
    city: 'Jaipur',
    state: 'Rajasthan',
    status: 'approved',
    programs: ['Electrician', 'Draughtsman', 'Plumber', 'Welder'],
  },
  {
    email: 'sabarmati.iti@tradeskill.demo',
    contactName: 'Demo Coordinator Seven',
    name: 'Sabarmati Technical ITI',
    registrationCode: 'TS-ITI-GJ07',
    instituteType: 'ITI',
    city: 'Ahmedabad',
    state: 'Gujarat',
    status: 'approved',
    programs: ['Machinist', 'Welder', 'Electrician', 'Fitter'],
  },
  {
    email: 'kalinga.skill@tradeskill.demo',
    contactName: 'Demo Coordinator Eight',
    name: 'Kalinga Precision Skill Center',
    registrationCode: 'TS-SKL-OD08',
    instituteType: 'Skill Center',
    city: 'Bhubaneswar',
    state: 'Odisha',
    status: 'approved',
    programs: ['Welder', 'Fitter', 'Mechanic Motor Vehicle', 'Plumber'],
  },
  {
    email: 'vindhya.iti@tradeskill.demo',
    contactName: 'Demo Coordinator Nine',
    name: 'Vindhya Crafts & Trade Institute',
    registrationCode: 'TS-ITI-MP09',
    instituteType: 'ITI',
    city: 'Indore',
    state: 'Madhya Pradesh',
    status: 'approved',
    programs: ['COPA', 'Draughtsman', 'Electrician', 'Machinist'],
  },
  // Pending approval institutes
  {
    email: 'yamuna.pending@tradeskill.demo',
    contactName: 'Pending Coordinator A',
    name: 'Yamuna Regional Trade Center',
    registrationCode: 'TS-ITI-HR10',
    instituteType: 'ITI',
    city: 'Faridabad',
    state: 'Haryana',
    status: 'pending',
    programs: ['Electrician', 'Welder', 'Fitter'],
  },
  {
    email: 'konkan.pending@tradeskill.demo',
    contactName: 'Pending Coordinator B',
    name: 'Konkan Maritime & Mechanical Skill Hub',
    registrationCode: 'TS-SKL-MH11',
    instituteType: 'Skill Center',
    city: 'Thane',
    state: 'Maharashtra',
    status: 'pending',
    programs: ['Mechanic Motor Vehicle', 'Machinist'],
  },
  {
    email: 'godavari.pending@tradeskill.demo',
    contactName: 'Pending Coordinator C',
    name: 'Godavari Vocational Polytechnic',
    registrationCode: 'TS-PLY-TS12',
    instituteType: 'Polytechnic',
    city: 'Warangal',
    state: 'Telangana',
    status: 'pending',
    programs: ['COPA', 'Draughtsman', 'Electrician'],
  },
];

const FIRST_NAMES = [
  'Aarush', 'Bhavesh', 'Charan', 'Deepak', 'Eshaan', 'Farhan', 'Gaurav', 'Harsh', 'Ishita',
  'Jatin', 'Kiran', 'Lokesh', 'Manish', 'Nikhil', 'Omkar', 'Prashant', 'Raghav', 'Sandeep',
  'Tarun', 'Uday', 'Vikash', 'Yash', 'Zaid', 'Anjali', 'Divya', 'kavita', 'Megha', 'Neha',
  'Pooja', 'Ritika', 'Sakshi', 'Tanvi', 'Varun', 'Nitin', 'Pankaj', 'Saurabh', 'Tushar',
  'Hemant', 'Kunal', 'Mayank', 'Pranav', 'Ritesh', 'Shubham', 'Sumit', 'Vivek',
];
const LAST_NAMES = [
  'Verma', 'Kushwaha', 'Maurya', 'Prajapati', 'Chauhan', 'Saini', 'Yadav', 'Bisht', 'Patel',
  'Kulkarni', 'Nair', 'Reddy', 'Das', 'Behera', 'Sahu', 'Tiwari', 'Solanki', 'Rathore',
  'Garg', 'Joshi', 'Kamble', 'Gaikwad', 'Shetty', 'Bansal', 'Choudhary',
];
const CITIES = [
  ['New Delhi', 'Delhi'],
  ['Pune', 'Maharashtra'],
  ['Bhopal', 'Madhya Pradesh'],
  ['Kanpur', 'Uttar Pradesh'],
  ['Coimbatore', 'Tamil Nadu'],
  ['Jaipur', 'Rajasthan'],
  ['Ahmedabad', 'Gujarat'],
  ['Bhubaneswar', 'Odisha'],
  ['Indore', 'Madhya Pradesh'],
];
const GRADES = ['Distinction', 'A+', 'A', 'B+', 'B', 'Pass'];

export async function seedDatabase() {
  await Promise.all([
    User.deleteMany({}),
    StudentProfile.deleteMany({}),
    Institute.deleteMany({}),
    TradeProgram.deleteMany({}),
    Certificate.deleteMany({}),
    Badge.deleteMany({}),
    VerificationLog.deleteMany({}),
    Notification.deleteMany({}),
    AuditLog.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  const adminPass = await bcrypt.hash('Admin@TradeSkill2026', 12);
  const demoPass = await bcrypt.hash('TradeSkill@123', 12);

  const adminUser = await User.create({
    name: 'Platform Administrator',
    email: 'admin@tradeskill.demo',
    passwordHash: adminPass,
    role: 'admin',
    phone: '+91-9810000001',
  });

  const tradeDocs = await TradeProgram.insertMany(TRADES);
  const tradeByName = Object.fromEntries(tradeDocs.map((t) => [t.name, t]));

  const approvedInstitutes = [];
  for (let i = 0; i < INSTITUTES_DATA.length; i += 1) {
    const item = INSTITUTES_DATA[i];
    const u = await User.create({
      name: item.contactName,
      email: item.email,
      passwordHash: demoPass,
      role: 'institute',
      phone: `+91-9820000${String(10 + i).padStart(3, '0')}`,
    });
    const inst = await Institute.create({
      user: u._id,
      name: item.name,
      registrationCode: item.registrationCode,
      instituteType: item.instituteType,
      city: item.city,
      state: item.state,
      address: `Industrial Training Campus, Sector ${i + 2}, ${item.city}`,
      programs: item.programs,
      contactEmail: item.email,
      contactPhone: `+91-9820000${String(10 + i).padStart(3, '0')}`,
      website: `https://${item.registrationCode.toLowerCase()}.tradeskill.demo`,
      status: item.status,
      approvedAt: item.status === 'approved' ? new Date(Date.now() - 120 * 86400000) : null,
    });
    if (item.status === 'approved') {
      approvedInstitutes.push(inst);
    }
  }

  // Create 45 synthetic demo students
  const students = [];
  for (let i = 0; i < 45; i += 1) {
    const isPrimaryDemo = i === 0;
    const rawFirst = FIRST_NAMES[i % FIRST_NAMES.length];
    const first = rawFirst.charAt(0).toUpperCase() + rawFirst.slice(1);
    const last = LAST_NAMES[i % LAST_NAMES.length];
    const fullName = isPrimaryDemo ? 'Aarav Demo Trainee' : `${first} ${last}`;
    const email = isPrimaryDemo
      ? 'student@tradeskill.demo'
      : `trainee${String(i + 1).padStart(2, '0')}@tradeskill.demo`;

    const primaryInst = approvedInstitutes[i % approvedInstitutes.length];
    const tradeName = primaryInst.programs[i % primaryInst.programs.length];
    const [city, state] = CITIES[i % CITIES.length];
    const lastActiveAt =
      i < 36
        ? new Date(Date.now() - (i % 20) * 86400000)
        : new Date(Date.now() - 55 * 86400000);

    const user = await User.create({
      name: fullName,
      email,
      passwordHash: demoPass,
      role: 'student',
      phone: `+91-9710000${String(100 + i).padStart(3, '0')}`,
      lastActiveAt,
    });

    await StudentProfile.create({
      user: user._id,
      tradeSpecialization: tradeName,
      institute: primaryInst._id,
      enrollmentNumber: `TS-ENR-2026-${String(i + 1).padStart(3, '0')}`,
      city,
      state,
      bio: `NSQF certified trainee specializing in ${tradeName} practices and safety standards.`,
      skills: [tradeName, 'Industrial Safety', 'Blueprint Reading'],
      contactPhone: user.phone,
      isPublicPortfolio: true,
    });

    students.push({ user, primaryInst, tradeName, enrollmentNumber: `TS-ENR-2026-${String(i + 1).padStart(3, '0')}` });
  }

  // Issue 162 certificates across last 6 months (realistic spread + 6 revoked)
  const now = new Date();
  const certsToInsert = [];
  const badgesToInsert = [];
  const verificationLogs = [];
  let seq = 0;

  for (let idx = 0; idx < 162; idx += 1) {
    seq += 1;
    const st = students[idx % students.length];
    const inst = idx % 4 === 0 ? st.primaryInst : approvedInstitutes[idx % approvedInstitutes.length];
    const tradeName = inst.programs[idx % inst.programs.length];
    const tradeDoc = tradeByName[tradeName];
    const monthOffset = idx % 6; // spread across 6 months
    const dayOffset = (idx * 3) % 25 + 1;
    const issueDate = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthOffset, dayOffset)
    );
    const year = issueDate.getUTCFullYear();
    const certificateId = `TSC-${year}-${String(seq).padStart(6, '0')}`;
    const badgeCode = `BDG-${year}-${String(seq).padStart(6, '0')}`;
    const grade = GRADES[idx % GRADES.length];
    const assessmentScore =
      grade === 'Distinction'
        ? 92
        : grade === 'A+'
        ? 87
        : grade === 'A'
        ? 81
        : grade === 'B+'
        ? 74
        : grade === 'B'
        ? 67
        : 58;

    const isRevoked = [5, 24, 53, 88, 121, 149].includes(seq);
    const revokeReason = isRevoked
      ? seq === 5
        ? 'Duplicate enrollment entry corrected via reissue'
        : 'Practical assessment verification discrepancy'
      : '';

    const signature = signCertificatePayload({
      certificateId,
      studentName: st.user.name,
      studentEmail: st.user.email,
      instituteId: String(inst._id),
      tradeName,
      issueDate,
      grade,
    });

    const verCount = idx < 115 ? (idx % 4) + 1 : 0;

    certsToInsert.push({
      certificateId,
      student: st.user._id,
      studentName: st.user.name,
      studentEmail: st.user.email,
      enrollmentNumber: st.enrollmentNumber,
      institute: inst._id,
      tradeProgram: tradeDoc?._id || null,
      tradeName,
      nsqfLevel: tradeDoc?.nsqfLevel || 4,
      issueDate,
      grade,
      assessmentScore,
      status: isRevoked ? 'revoked' : 'valid',
      revokeReason,
      revokedAt: isRevoked ? new Date(issueDate.getTime() + 5 * 86400000) : null,
      signature,
      verificationCount: verCount,
    });

    badgesToInsert.push({
      badgeCode,
      certificateId,
      student: st.user._id,
      studentEmail: st.user.email,
      studentName: st.user.name,
      institute: inst._id,
      instituteName: inst.name,
      title: `Certified ${tradeName} (${grade})`,
      tradeName,
      grade,
      nsqfLevel: tradeDoc?.nsqfLevel || 4,
      issuedAt: issueDate,
      shareCount: idx % 5,
    });
  }

  const insertedCerts = await Certificate.insertMany(certsToInsert);
  for (let i = 0; i < badgesToInsert.length; i += 1) {
    badgesToInsert[i].certificate = insertedCerts[i]._id;
  }
  await Badge.insertMany(badgesToInsert);

  // Sync Counter so newly issued certificates continue sequentially without collision
  const byYear = {};
  for (const c of certsToInsert) {
    const y = new Date(c.issueDate).getUTCFullYear();
    const num = Number(c.certificateId.split('-')[2]);
    byYear[y] = Math.max(byYear[y] || 0, num);
  }
  for (const [y, maxSeq] of Object.entries(byYear)) {
    await Counter.findOneAndUpdate(
      { _id: `cert_${y}` },
      { seq: maxSeq },
      { upsert: true }
    );
  }

  // Create VerificationLogs matching counts + NOT_FOUND queries over 6 months
  for (let i = 0; i < insertedCerts.length; i += 1) {
    const c = insertedCerts[i];
    for (let v = 0; v < c.verificationCount; v += 1) {
      const logDate = new Date(
        Math.min(Date.now() - 3600000, new Date(c.issueDate).getTime() + (v + 1) * 3 * 86400000)
      );
      verificationLogs.push({
        certificateId: c.certificateId,
        certificate: c._id,
        institute: c.institute,
        result: c.status === 'revoked' ? 'REVOKED' : 'VALID',
        method: v % 2 === 0 ? 'QR_SCAN' : 'ID_LOOKUP',
        verifierType: 'employer',
        ipHash: hashIp(`10.10.${i % 20}.${v + 1}`),
        createdAt: logDate,
        updatedAt: logDate,
      });
    }
  }
  for (let n = 0; n < 14; n += 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (n % 6), 12));
    verificationLogs.push({
      certificateId: `TSC-2026-9990${String(n).padStart(2, '0')}`,
      certificate: null,
      institute: null,
      result: 'NOT_FOUND',
      method: 'ID_LOOKUP',
      verifierType: 'employer',
      ipHash: hashIp(`10.20.0.${n + 1}`),
      createdAt: d,
      updatedAt: d,
    });
  }
  await VerificationLog.insertMany(verificationLogs);

  await Notification.insertMany([
    {
      user: students[0].user._id,
      title: 'Digital Portfolio Active',
      message: `Your certificates including ${insertedCerts[0].certificateId} are verified and ready to share.`,
      type: 'certificate',
      link: `/verify/${insertedCerts[0].certificateId}`,
    },
    {
      user: adminUser._id,
      title: '3 Institutes Pending Review',
      message: '3 newly registered vocational institutes are awaiting admin approval.',
      type: 'approval',
      link: '/admin',
    },
  ]);

  await AuditLog.create([
    {
      actor: adminUser._id,
      actorEmail: adminUser.email,
      actorRole: 'admin',
      action: 'SEED_INITIALIZED',
      targetType: 'System',
      targetId: 'tradeskill',
      details: `Seeded ${approvedInstitutes.length} approved + 3 pending institutes, ${students.length} students, ${insertedCerts.length} certificates.`,
    },
  ]);

  return {
    adminCount: 1,
    institutesCount: INSTITUTES_DATA.length,
    approvedInstitutesCount: approvedInstitutes.length,
    pendingInstitutesCount: INSTITUTES_DATA.length - approvedInstitutes.length,
    studentsCount: students.length,
    tradeProgramsCount: tradeDocs.length,
    certificatesCount: insertedCerts.length,
    badgesCount: badgesToInsert.length,
    verificationLogsCount: verificationLogs.length,
    sampleValidIds: [insertedCerts[0].certificateId, insertedCerts[1].certificateId],
    sampleRevokedId: insertedCerts.find((c) => c.status === 'revoked')?.certificateId,
  };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
) {
  connectDB(process.env.MONGODB_URI)
    .then(() => seedDatabase())
    .then((summary) => {
      console.log('Seed completed successfully:', summary);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
