import { Router } from 'express';
import {
  getAdminAnalytics,
  listInstitutesAdmin,
  decideInstituteAdmin,
  listUsersAdmin,
  updateUserStatusAdmin,
  listCertificatesAdmin,
  adminRevokeCertificate,
  removeFraudulentCertificate,
  listAuditAndVerificationLogs,
  listTradePrograms,
  createTradeProgram,
  deleteStudentOrCascadeUserAdmin,
} from '../controllers/adminController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  instituteDecisionSchema,
  userStatusSchema,
  revokeCertificateSchema,
  tradeProgramSchema,
} from '../utils/validators.js';

const router = Router();

router.use(protect, requireRole('admin'));

router.get('/analytics', getAdminAnalytics);
router.get('/institutes', listInstitutesAdmin);
router.patch('/institutes/:id/decision', validate(instituteDecisionSchema), decideInstituteAdmin);
router.get('/users', listUsersAdmin);
router.patch('/users/:id/status', validate(userStatusSchema), updateUserStatusAdmin);
router.delete('/users/:id', deleteStudentOrCascadeUserAdmin);
router.get('/certificates', listCertificatesAdmin);
router.patch('/certificates/:certificateId/revoke', validate(revokeCertificateSchema), adminRevokeCertificate);
router.delete('/certificates/:certificateId/fraud', removeFraudulentCertificate);
router.get('/logs', listAuditAndVerificationLogs);
router.get('/trades', listTradePrograms);
router.post('/trades', validate(tradeProgramSchema), createTradeProgram);

export default router;
