import { Router } from 'express';
import {
  getStudentDashboard,
  updateStudentProfile,
  uploadStudentPhoto,
  markStudentNotificationsRead,
} from '../controllers/studentController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadImage } from '../middleware/upload.js';
import { studentProfileSchema } from '../utils/validators.js';

const router = Router();

router.use(protect, requireRole('student'));

router.get('/dashboard', getStudentDashboard);
router.put('/profile', validate(studentProfileSchema), updateStudentProfile);
router.post('/photo', uploadImage.single('photo'), uploadStudentPhoto);
router.patch('/notifications/read', markStudentNotificationsRead);

export default router;
