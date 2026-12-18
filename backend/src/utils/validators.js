import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  role: z.enum(['student', 'institute'], {
    errorMap: () => ({ message: 'Role must be student or institute' }),
  }),
  phone: z.string().trim().max(20).optional().default(''),
  // Student optional fields
  tradeSpecialization: z.string().trim().max(100).optional().default(''),
  enrollmentNumber: z.string().trim().max(60).optional().default(''),
  city: z.string().trim().max(80).optional().default(''),
  state: z.string().trim().max(80).optional().default(''),
  // Institute optional/required-when-institute fields (validated further in controller)
  instituteName: z.string().trim().max(140).optional().default(''),
  registrationCode: z.string().trim().max(40).optional().default(''),
  instituteType: z.enum(['ITI', 'Polytechnic', 'Skill Center']).optional().default('ITI'),
  address: z.string().trim().max(200).optional().default(''),
  programs: z.array(z.string().trim()).optional().default([]),
  website: z.string().trim().max(160).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const studentProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(20).optional(),
  tradeSpecialization: z.string().trim().max(100).optional(),
  enrollmentNumber: z.string().trim().max(60).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  bio: z.string().trim().max(500).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  isPublicPortfolio: z.boolean().optional(),
});

export const instituteProfileSchema = z.object({
  name: z.string().trim().min(3).max(140).optional(),
  instituteType: z.enum(['ITI', 'Polytechnic', 'Skill Center']).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  state: z.string().trim().min(2).max(80).optional(),
  address: z.string().trim().max(200).optional(),
  programs: z.array(z.string().trim().min(1)).max(30).optional(),
  contactEmail: z.string().trim().email().optional(),
  contactPhone: z.string().trim().max(20).optional(),
  website: z.string().trim().max(160).optional(),
});

export const issueCertificateSchema = z.object({
  studentName: z.string().trim().min(2, 'Student name is required').max(100),
  studentEmail: z.string().trim().email('Valid student email is required'),
  enrollmentNumber: z.string().trim().max(60).optional().default(''),
  tradeName: z.string().trim().min(2, 'Trade program is required').max(100),
  nsqfLevel: z.coerce.number().int().min(1).max(8).optional().default(4),
  grade: z.enum(['Distinction', 'A+', 'A', 'B+', 'B', 'Pass']),
  assessmentScore: z.coerce.number().min(0).max(100).optional().default(82),
  issueDate: z.string().trim().optional(),
});

export const revokeCertificateSchema = z.object({
  reason: z.string().trim().min(5, 'Revocation reason must be at least 5 characters').max(300),
});

export const instituteDecisionSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  rejectionReason: z.string().trim().max(300).optional().default(''),
});

export const userStatusSchema = z.object({
  status: z.enum(['active', 'blocked']),
});

export const tradeProgramSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(16),
  sector: z.string().trim().min(2).max(80),
  durationMonths: z.coerce.number().int().min(3).max(36),
  nsqfLevel: z.coerce.number().int().min(1).max(8),
  description: z.string().trim().max(300).optional().default(''),
});
