import { Router } from 'express';
import { getInstituteLogo, getUserPhoto } from '../controllers/mediaController.js';

const router = Router();

router.get('/institute/:id/logo', getInstituteLogo);
router.get('/user/:id/photo', getUserPhoto);

export default router;
