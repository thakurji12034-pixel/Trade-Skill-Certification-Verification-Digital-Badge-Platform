function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncate(str = '', max = 32) {
  const s = String(str).trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

export function generateBadgeSvg({
  badgeCode,
  certificateId,
  tradeName,
  grade,
  nsqfLevel = 4,
  studentName,
  instituteName,
  issuedAt,
  status = 'valid',
}) {
  const isRevoked = status === 'revoked';
  const accentStart = isRevoked ? '#991B1B' : '#0F766E';
  const accentEnd = isRevoked ? '#DC2626' : '#059669';
  const ribbonText = isRevoked ? 'REVOKED CREDENTIAL' : 'VERIFIED TRADE SKILL';
  const dateText = issuedAt ? new Date(issuedAt).toISOString().slice(0, 10) : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="520" viewBox="0 0 520 520" role="img" aria-label="${escapeXml(tradeName)} Digital Badge for ${escapeXml(studentName)}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0F172A"/>
      <stop offset="60%" stop-color="#1E3A8A"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
    <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${accentStart}"/>
      <stop offset="50%" stop-color="#F59E0B"/>
      <stop offset="100%" stop-color="${accentEnd}"/>
    </linearGradient>
    <linearGradient id="ribbonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${accentStart}"/>
      <stop offset="100%" stop-color="${accentEnd}"/>
    </linearGradient>
  </defs>

  <rect width="520" height="520" rx="36" fill="#F8FAFC"/>

  <!-- Outer Shield Polygon -->
  <polygon points="260,26 456,102 456,282 260,486 64,282 64,102" fill="url(#bgGrad)" stroke="url(#ringGrad)" stroke-width="10"/>
  <polygon points="260,44 438,113 438,275 260,464 82,275 82,113" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>

  <!-- Top Crest -->
  <circle cx="260" cy="116" r="38" fill="rgba(255,255,255,0.10)" stroke="#FBBF24" stroke-width="2.5"/>
  <path d="M242 117 L254 129 L279 102" fill="none" stroke="${isRevoked ? '#FCA5A5' : '#34D399'}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Status Ribbon -->
  <rect x="115" y="170" width="290" height="34" rx="17" fill="url(#ribbonGrad)"/>
  <text x="260" y="192" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="13.5" font-weight="700" letter-spacing="1.6" fill="#FFFFFF">${escapeXml(ribbonText)}</text>

  <!-- Trade Title -->
  <text x="260" y="236" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="24" font-weight="800" fill="#FFFFFF">${escapeXml(truncate(tradeName, 24))}</text>
  <text x="260" y="262" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="13.5" font-weight="600" fill="#FDE68A">NSQF Level ${escapeXml(String(nsqfLevel))} · Grade: ${escapeXml(grade)}</text>

  <!-- Divider -->
  <line x1="130" y1="278" x2="390" y2="278" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>

  <!-- Recipient & Institute -->
  <text x="260" y="302" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="11.5" fill="#93C5FD">AWARDED TO</text>
  <text x="260" y="326" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="18.5" font-weight="700" fill="#FFFFFF">${escapeXml(truncate(studentName, 28))}</text>
  <text x="260" y="352" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="12" fill="#CBD5E1">${escapeXml(truncate(instituteName, 34))}</text>

  <!-- Footer IDs -->
  <text x="260" y="382" text-anchor="middle" font-family="Consolas, monospace" font-size="11" font-weight="700" fill="#A7F3D0">${escapeXml(certificateId)} · ${escapeXml(badgeCode)}</text>
  <text x="260" y="402" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="10.5" fill="#94A3B8">Issued ${escapeXml(dateText)}</text>
</svg>`;
}
