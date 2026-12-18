import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Search,
  QrCode,
  Award,
  Building2,
  CheckCircle2,
  FileCheck2,
  Lock,
  ArrowRight,
  Wrench,
} from 'lucide-react';
import { verifyApi } from '../api/endpoints.js';

export default function HomePage() {
  const [certInput, setCertInput] = useState('');
  const [overview, setOverview] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    verifyApi
      .overview()
      .then((res) => setOverview(res))
      .catch(() => {});
  }, []);

  const handleVerifySubmit = (e) => {
    e.preventDefault();
    const cleaned = certInput.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/verify/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="flex flex-col">
      {/* Hero with Prominent Verify Box */}
      <section className="trust-navy text-white py-14 sm:py-20 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold">
              <Lock className="w-3.5 h-3.5" />
              HMAC-SHA256 Tamper-Evident Vocational Credentials
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Instant Verification for Skilled Trade Certificates &amp; Badges
            </h1>
            <p className="text-blue-100 text-base sm:text-lg max-w-2xl leading-relaxed">
              Empowering ITIs, polytechnics, and skill centers to issue verifiable PDF certificates and
              shareable digital badges—so employers can confirm authenticity in under a second without logging in.
            </p>

            {/* Prominent Verify Box */}
            <form
              onSubmit={handleVerifySubmit}
              className="bg-white p-2.5 sm:p-3 rounded-2xl shadow-xl border border-slate-200 flex flex-col sm:flex-row gap-2.5 max-w-2xl"
            >
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={certInput}
                  onChange={(e) => setCertInput(e.target.value)}
                  placeholder="Enter Certificate ID (e.g. TSC-2026-000001)"
                  aria-label="Certificate ID"
                  className="w-full pl-11 pr-3 py-3 rounded-xl text-slate-900 placeholder-slate-400 bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 text-sm sm:text-base font-medium"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 shrink-0 shadow cursor-pointer"
              >
                Verify a Certificate
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick Sample IDs + QR Link */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-blue-100">
              <span className="font-semibold text-white">Try sample IDs:</span>
              {(overview?.sampleCertificates || [
                { certificateId: 'TSC-2026-000001', status: 'valid' },
                { certificateId: 'TSC-2026-000002', status: 'valid' },
                { certificateId: 'TSC-2026-000005', status: 'revoked' },
              ]).map((s) => (
                <button
                  key={s.certificateId}
                  type="button"
                  onClick={() => navigate(`/verify/${s.certificateId}`)}
                  className={`px-2.5 py-1 rounded-lg border font-mono transition cursor-pointer ${
                    s.status === 'revoked'
                      ? 'bg-red-900/40 border-red-400/50 text-red-100 hover:bg-red-900/70'
                      : 'bg-white/10 border-white/25 text-white hover:bg-white/20'
                  }`}
                >
                  {s.certificateId} {s.status === 'revoked' ? '(Revoked)' : ''}
                </button>
              ))}
              <Link
                to="/verify?scan=1"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-300/40 text-amber-100 hover:bg-amber-400/30 font-semibold"
              >
                <QrCode className="w-3.5 h-3.5" /> Scan QR Code
              </Link>
            </div>
          </div>

          {/* Right Live Stats Card */}
          <div className="lg:col-span-5">
            <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-lg text-white">Live Registry Snapshot</h2>
                <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                  Real-time Atlas DB
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3.5">
                <div className="bg-slate-950/40 rounded-xl p-4 border border-white/10">
                  <p className="text-xs text-blue-200">Verified Certificates</p>
                  <p className="text-2xl sm:text-3xl font-extrabold mt-1">
                    {overview?.stats?.validCertificates ?? '156+'}
                  </p>
                </div>
                <div className="bg-slate-950/40 rounded-xl p-4 border border-white/10">
                  <p className="text-xs text-blue-200">Approved Institutes</p>
                  <p className="text-2xl sm:text-3xl font-extrabold mt-1">
                    {overview?.stats?.approvedInstitutes ?? '9+'}
                  </p>
                </div>
                <div className="bg-slate-950/40 rounded-xl p-4 border border-white/10">
                  <p className="text-xs text-blue-200">Employer Checks</p>
                  <p className="text-2xl sm:text-3xl font-extrabold mt-1">
                    {overview?.stats?.totalVerifications ?? '200+'}
                  </p>
                </div>
                <div className="bg-slate-950/40 rounded-xl p-4 border border-white/10">
                  <p className="text-xs text-blue-200">Lookup Speed</p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-emerald-300 mt-1">&lt; 1s</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link
                  to="/register?role=student"
                  className="flex-1 text-center py-2.5 px-3 rounded-xl bg-white text-slate-900 font-semibold text-sm hover:bg-slate-100"
                >
                  Student Portfolio
                </Link>
                <Link
                  to="/register?role=institute"
                  className="flex-1 text-center py-2.5 px-3 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-500"
                >
                  Institute Onboarding
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 w-full">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            End-to-End Trust for Vocational Credentials
          </h2>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">
            Eliminating paper certificate forgery for ITI graduates, training centers, and hiring employers.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-800 flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-slate-900">1. Approved Institutes Issue</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Admin-verified ITIs and skill centers issue certificates individually or in bulk via CSV, generating
              unique <span className="font-mono text-slate-800">TSC-YYYY-NNNNNN</span> IDs and HMAC signatures.
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-slate-900">2. Students Share Portfolios</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Graduates download QR-embedded PDF certificates and share digital skill badges directly on LinkedIn,
              WhatsApp, or job applications.
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <FileCheck2 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-slate-900">3. Instant Employer Verification</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Employers scan the certificate QR code or enter the ID on the public portal to verify authenticity,
              institute status, and revocation records immediately.
            </p>
          </div>
        </div>
      </section>

      {/* Supported Trade Programs */}
      {overview?.tradePrograms?.length > 0 && (
        <section className="bg-white border-t border-slate-200 py-12 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">NSQF Trade Programs Supported</h2>
                <p className="text-sm text-slate-500">Standardized vocational streams across Indian training centers</p>
              </div>
              <Link to="/verify" className="text-sm font-semibold text-blue-800 hover:underline inline-flex items-center gap-1">
                Verify Now <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {overview.tradePrograms.map((t) => (
                <div key={t._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-300 transition">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-900">
                      {t.code}
                    </span>
                    <span className="text-xs text-emerald-700 font-semibold">NSQF L{t.nsqfLevel}</span>
                  </div>
                  <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-slate-500" />
                    {t.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">{t.sector} · {t.durationMonths} months</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
