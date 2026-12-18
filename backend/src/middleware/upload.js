import multer from 'multer';

const ALLOWED_IMG_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']);

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 500 * 1024 }, // 500 KB max
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMG_MIMES.has(file.mimetype)) {
      return cb(new Error('Only PNG, JPEG, WebP, or SVG images up to 500 KB are allowed'));
    }
    cb(null, true);
  },
});

export const uploadCsv = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB max CSV
  fileFilter: (_req, file, cb) => {
    const ok =
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.originalname.toLowerCase().endsWith('.csv');
    if (!ok) {
      return cb(new Error('Only .csv files are accepted for bulk certificate issuance'));
    }
    cb(null, true);
  },
});
