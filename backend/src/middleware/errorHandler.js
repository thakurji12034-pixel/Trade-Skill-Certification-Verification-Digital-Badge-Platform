export function errorHandler(err, _req, res, _next) {
  if (err?.name === 'MulterError') {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds maximum allowed size'
        : err.message;
    return res.status(400).json({ success: false, message: msg });
  }
  if (err?.message?.includes('Only PNG') || err?.message?.includes('Only .csv')) {
    return res.status(400).json({ success: false, message: err.message });
  }
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'record';
    return res.status(409).json({ success: false, message: `Duplicate ${field} already exists` });
  }
  if (err?.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid resource identifier' });
  }
  const status = err.statusCode || 500;
  return res.status(status).json({
    success: false,
    message: err.message || 'Internal server error',
  });
}
