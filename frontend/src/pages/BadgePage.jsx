import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Award,
  Copy,
  Download,
  ExternalLink,
  Share2,
  ShieldCheck,
  Image as ImageIcon,
} from 'lucide-react';
import { badgeApi, mediaUrls } from '../api/endpoints.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { LoadingSkeleton, ErrorAlert, EmptyState } from '../components/StateViews.jsx';

export default function BadgePage() {
  const { badgeCode } = useParams();
  const { user } = useAuth();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [publicBadge, setPublicBadge] = useState(null);
  const [shareMeta, setShareMeta] = useState(null);
  const [myBadges, setMyBadges] = useState([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        if (badgeCode) {
          const res = await badgeApi.getPublic(badgeCode);
          setPublicBadge(res.badge);
          setShareMeta(res);
          // Dynamically apply Open Graph tags on client navigation
          document.title = `${res.badge.title} — ${res.badge.studentName} | TradeSkill`;
          const setMeta = (prop, content) => {
            let tag = document.querySelector(`meta[property="${prop}"]`);
            if (!tag) {
              tag = document.createElement('meta');
              tag.setAttribute('property', prop);
              document.head.appendChild(tag);
            }
            tag.setAttribute('content', content);
          };
          setMeta('og:title', res.og.title);
          setMeta('og:description', res.og.description);
          setMeta('og:image', mediaUrls.badgeSvg(res.badge.badgeCode));
          setMeta('og:url', window.location.href);
        } else if (user?.role === 'student') {
          const res = await badgeApi.myBadges();
          setMyBadges(res.badges || []);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load digital badge');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [badgeCode, user]);

  const copyBadgeUrl = (code) => {
    const url = `${window.location.origin}/badges/${code}`;
    navigator.clipboard?.writeText(url);
    badgeApi.recordShare(code).catch(() => {});
    addToast('Shareable badge link copied to clipboard', 'success');
  };

  const downloadPngFromSvg = async (code) => {
    try {
      const svgUrl = mediaUrls.badgeSvg(code);
      const res = await fetch(svgUrl);
      const svgText = await res.text();
      const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 520;
        canvas.height = 520;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `TradeSkill_Badge_${code}.png`;
        a.click();
      };
      img.src = url;
    } catch {
      addToast('Failed to export PNG badge', 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10 w-full">
        <LoadingSkeleton rows={3} />
      </div>
    );
  }

  // Public single badge view
  if (badgeCode) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 w-full space-y-6">
        <ErrorAlert message={error} />
        {publicBadge && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 grid md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-5 flex flex-col items-center">
              <img
                src={mediaUrls.badgeSvg(publicBadge.badgeCode)}
                alt={publicBadge.title}
                className="w-full max-w-[340px] rounded-3xl shadow-md border border-slate-200"
              />
            </div>

            <div className="md:col-span-7 space-y-5">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  Verified Digital Skill Badge · {publicBadge.badgeCode}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
                  {publicBadge.title}
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Awarded to <strong className="text-slate-900">{publicBadge.studentName}</strong> by{' '}
                  <strong className="text-blue-900">{publicBadge.instituteName}</strong>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Certificate ID</p>
                  <p className="font-mono font-bold text-slate-900 mt-0.5">{publicBadge.certificateId}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">NSQF &amp; Status</p>
                  <p className="font-bold text-emerald-700 mt-0.5">
                    Level {publicBadge.nsqfLevel} · {publicBadge.certificate?.status?.toUpperCase() || 'VALID'}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Share &amp; Export Credentials
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => copyBadgeUrl(publicBadge.badgeCode)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
                  >
                    <Copy className="w-4 h-4" /> Copy Badge Link
                  </button>
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                      mediaUrls.badgeOgShare(publicBadge.badgeCode)
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => badgeApi.recordShare(publicBadge.badgeCode).catch(() => {})}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0A66C2] hover:opacity-90 text-white text-sm font-semibold"
                  >
                    <Share2 className="w-4 h-4" /> Share on LinkedIn
                  </a>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Verify my ${publicBadge.title} credential issued by ${publicBadge.instituteName}: ${window.location.href}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => badgeApi.recordShare(publicBadge.badgeCode).catch(() => {})}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
                  >
                    <Share2 className="w-4 h-4" /> WhatsApp
                  </a>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => downloadPngFromSvg(publicBadge.badgeCode)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4" /> Download PNG
                  </button>
                  <a
                    href={mediaUrls.badgeSvg(publicBadge.badgeCode)}
                    download={`TradeSkill_Badge_${publicBadge.badgeCode}.svg`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold"
                  >
                    <Download className="w-4 h-4" /> Download SVG
                  </a>
                  <Link
                    to={`/verify/${publicBadge.certificateId}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 hover:bg-blue-100 text-xs font-semibold"
                  >
                    <ExternalLink className="w-4 h-4" /> Verify Original Certificate
                  </Link>
                </div>
              </div>

              {shareMeta?.og && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">Open Graph Preview Enabled:</span>{' '}
                  {shareMeta.og.title}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Student badge gallery view
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-6 h-6 text-amber-600" /> Digital Skill Badges Gallery
          </h1>
          <p className="text-sm text-slate-600">
            Share verified vocational skill emblems on LinkedIn, WhatsApp, or job applications.
          </p>
        </div>
        <Link to="/student" className="text-sm font-semibold text-blue-800 hover:underline">
          ← Back to Certificates Portfolio
        </Link>
      </div>

      <ErrorAlert message={error} />

      {myBadges.length === 0 ? (
        <EmptyState
          title="No digital badges earned yet"
          subtitle="Badges are automatically minted whenever an approved institute issues your certificate."
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {myBadges.map((b) => (
            <div key={b._id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between space-y-4">
              <div className="flex flex-col items-center">
                <img
                  src={mediaUrls.badgeSvg(b.badgeCode)}
                  alt={b.title}
                  className="w-56 h-56 rounded-2xl border border-slate-200"
                />
                <h2 className="font-bold text-slate-900 text-center mt-3">{b.title}</h2>
                <p className="text-xs text-slate-500 text-center mt-0.5">
                  {b.instituteName} · {b.certificateId}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  to={`/badges/${b.badgeCode}`}
                  className="flex-1 text-center py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold"
                >
                  Open Share Page
                </Link>
                <button
                  type="button"
                  onClick={() => copyBadgeUrl(b.badgeCode)}
                  className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Copy Link
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
