import { Router } from 'express';
import {
  getInstituteDashboard,
  updateInstituteProfile,
  uploadInstituteLogo,
  issueSingleCertificate,
  bulkIssueCertificatesCsv,
  revokeOwnedCertificate,
  reissueOwnedCertificate,
} from '../controllers/instituteController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadImage, uploadCsv } from '../middleware/upload.js';
import {
  instituteProfileSchema,
  issueCertificateSchema,
  revokeCertificateSchema,
} from '../utils/validators.js';

const router = Router();

router.use(protect, requireRole('institute'));

router.get('/dashboard', getInstituteDashboard);
router.put('/profile', validate(instituteProfileSchema), updateInstituteProfile);
router.post('/logo', uploadImage.single('logo'), uploadInstituteLogo);
router.post('/certificates', validate(issueCertificateSchema), issueSingleCertificate);
router.post('/certificates/bulk', uploadCsv.single('file'), bulkIssueCertificatesCsv);
router.patch('/certificates/:certificateId/revoke', validate(revokeCertificateSchema), revokeOwnedCertificate);
router.post('/certificates/:certificateId/reissue', reissueOwnedCertificate);

export default router;
