import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  getPublicStats,
  verifyCertificatePublic,
  downloadCertificatePdf,
} from '../controllers/verifyController.js';

const router = Router();

const verifyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: Number(process.env.VERIFY_RATE_LIMIT_MAX || (process.env.NODE_ENV === 'test' ? 18 : 30)),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many verification requests from this IP. Please wait a minute and retry.',
  },
});

router.get('/overview', getPublicStats);
router.get('/:certificateId/pdf', verifyLimiter, downloadCertificatePdf);
router.get('/:certificateId', verifyLimiter, verifyCertificatePublic);

export default router;
