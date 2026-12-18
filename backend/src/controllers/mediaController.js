import Institute from '../models/Institute.js';
import User from '../models/User.js';

export async function getInstituteLogo(req, res, next) {
  try {
    const inst = await Institute.findById(req.params.id).select('+logoData logoMime name');
    if (inst?.logoData && inst.logoMime) {
      res.setHeader('Content-Type', inst.logoMime);
      res.setHeader('Cache-Control', 'public, max-age=600');
      return res.send(inst.logoData);
    }
    const initials = String(inst?.name || 'TS')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="20" fill="#1E3A8A"/><text x="60" y="72" text-anchor="middle" font-family="Arial,sans-serif" font-size="38" font-weight="700" fill="#FFFFFF">${initials || 'TS'}</text></svg>`;
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.send(Buffer.from(svg, 'utf8'));
  } catch (err) {
    next(err);
  }
}

export async function getUserPhoto(req, res, next) {
  try {
    const user = await User.findById(req.params.id).select('+photoData photoMime name');
    if (user?.photoData && user.photoMime) {
      res.setHeader('Content-Type', user.photoMime);
      res.setHeader('Cache-Control', 'public, max-age=600');
      return res.send(user.photoData);
    }
    const initials = String(user?.name || 'ST')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="60" fill="#0F766E"/><text x="60" y="72" text-anchor="middle" font-family="Arial,sans-serif" font-size="38" font-weight="700" fill="#FFFFFF">${initials || 'ST'}</text></svg>`;
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.send(Buffer.from(svg, 'utf8'));
  } catch (err) {
    next(err);
  }
}
