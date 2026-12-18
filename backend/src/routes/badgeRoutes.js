import { Router } from 'express';
import {
  getMyBadges,
  getPublicBadge,
  getBadgeImageSvg,
  getBadgeOpenGraphPage,
  recordBadgeShare,
} from '../controllers/badgeController.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/my', protect, requireRole('student'), getMyBadges);
router.get('/:badgeCode/image.svg', getBadgeImageSvg);
router.get('/:badgeCode/share', getBadgeOpenGraphPage);
router.post('/:badgeCode/share', recordBadgeShare);
router.get('/:badgeCode', getPublicBadge);

export default router;
