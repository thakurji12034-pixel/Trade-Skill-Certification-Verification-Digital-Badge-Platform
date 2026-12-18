import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Download,
  ExternalLink,
  Share2,
  UserCheck,
  Bell,
  Edit3,
  Camera,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { studentApi, mediaUrls } from '../api/endpoints.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { LoadingSkeleton, ErrorAlert, EmptyState } from '../components/StateViews.jsx';

export default function StudentDashboardPage() {
  const { refreshMe } = useAuth();
  const { addToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    tradeSpecialization: '',
    enrollmentNumber: '',
    city: '',
    state: '',
    bio: '',
    skillsText: '',
  });

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studentApi.dashboard();
      setData(res);
      setForm({
        name: res.user?.name || '',
        phone: res.user?.phone || '',
        tradeSpecialization: res.profile?.tradeSpecialization || '',
        enrollmentNumber: res.profile?.enrollmentNumber || '',
        city: res.profile?.city || '',
        state: res.profile?.state || '',
        bio: res.profile?.bio || '',
        skillsText: (res.profile?.skills || []).join(', '),
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load student dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const skills = form.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await studentApi.updateProfile({
        name: form.name,
        phone: form.phone,
        tradeSpecialization: form.tradeSpecialization,
        enrollmentNumber: form.enrollmentNumber,
        city: form.city,
        state: form.state,
        bio: form.bio,
        skills,
      });
      await refreshMe();
      await loadDashboard();
      setEditOpen(false);
      addToast('Skill profile updated', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      addToast('Photo must be 500 KB or smaller', 'error');
      return;
    }
    try {
      await studentApi.uploadPhoto(file);
      addToast('Profile photo updated', 'success');
      loadDashboard();
    } catch (err) {
      addToast(err.response?.data?.message || 'Photo upload failed', 'error');
    }
  };

  const copyVerifyLink = (certificateId) => {
    const url = `${window.location.origin}/verify/${certificateId}`;
    navigator.clipboard?.writeText(url);
    addToast(`Copied verification link for ${certificateId}`, 'success');
  };

  const markRead = async () => {
    await studentApi.markNotificationsRead();
    loadDashboard();
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      <ErrorAlert message={error} onRetry={loadDashboard} />

      {data && (
        <>
          {/* Profile Header Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start sm:items-center gap-4">
              <div className="relative shrink-0">
                <img
                  src={`${mediaUrls.userPhoto(data.user._id)}?v=${data.user.updatedAt || ''}`}
                  alt={data.user.name}
                  className="w-16 h-16 rounded-2xl object-cover border border-slate-200 bg-slate-100"
                />
                <label
                  title="Upload photo (max 500 KB)"
                  className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center cursor-pointer shadow hover:bg-blue-800"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handlePhotoUpload} />
                </label>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{data.user.name}</h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-xs font-semibold">
                    {data.profile?.tradeSpecialization || 'Trade Trainee'}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-0.5">
                  {data.user.email}
                  {data.profile?.enrollmentNumber ? ` · Reg: ${data.profile.enrollmentNumber}` : ''}
                  {data.profile?.city ? ` · ${data.profile.city}, ${data.profile.state}` : ''}
                </p>
                {data.profile?.bio && <p className="text-xs text-slate-500 mt-1.5 max-w-2xl">{data.profile.bio}</p>}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setEditOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                {editOpen ? 'Close Editor' : 'Edit Skill Profile'}
              </button>
              <Link
                to="/badges"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold"
              >
                <Award className="w-4 h-4 text-amber-300" />
                Badge Gallery
              </Link>
            </div>
          </div>

          {/* Inline Profile Editor */}
          {editOpen && (
            <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-blue-200 shadow-sm p-5 sm:p-6 space-y-4">
              <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-blue-700" /> Update Skill Profile
              </h2>
              <div className="grid sm:grid-cols-3 gap-3.5">
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Full Name"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  value={form.tradeSpecialization}
                  onChange={(e) => setForm({ ...form, tradeSpecialization: e.target.value })}
                  placeholder="Trade Specialization"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  value={form.enrollmentNumber}
                  onChange={(e) => setForm({ ...form, enrollmentNumber: e.target.value })}
                  placeholder="Enrollment Number"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="City"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  placeholder="State"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Contact Phone"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <input
                type="text"
                value={form.skillsText}
                onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
                placeholder="Skills (comma-separated, e.g. Industrial Wiring, PLC Basics, Safety)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <textarea
                rows={2}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Short vocational bio for employers"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Skill Profile'}
              </button>
            </form>
          )}

          {/* KPI Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">Total Certificates</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{data.stats.totalCertificates}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">Active &amp; Valid</p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">{data.stats.validCertificates}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">Digital Badges</p>
              <p className="text-2xl font-extrabold text-blue-800 mt-1">{data.stats.badgesEarned}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">Employer Verifications</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{data.stats.totalVerifications}</p>
            </div>
          </div>

          {/* Notifications + Certificates Grid */}
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-4">
              <h2 className="text-lg font-bold text-slate-900">Issued Certificates Portfolio</h2>
              {data.certificates.length === 0 ? (
                <EmptyState
                  title="No certificates issued yet"
                  subtitle="When an approved institute issues a credential to your email, it appears here automatically."
                />
              ) : (
                <div className="space-y-3.5">
                  {data.certificates.map((cert) => (
                    <div
                      key={cert._id}
                      className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-800">
                            {cert.certificateId}
                          </span>
                          {cert.status === 'valid' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> VALID
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 text-xs font-bold">
                              <XCircle className="w-3.5 h-3.5" /> REVOKED
                            </span>
                          )}
                          <span className="text-xs text-slate-500">
                            Grade {cert.grade} ({cert.assessmentScore}%)
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">{cert.tradeName}</h3>
                        <p className="text-xs text-slate-600">
                          Issued by <strong>{cert.institute?.name}</strong> ({cert.institute?.city}) on{' '}
                          {new Date(cert.issueDate).toISOString().slice(0, 10)} · {cert.verificationCount} employer checks
                        </p>
                        {cert.status === 'revoked' && cert.revokeReason && (
                          <p className="text-xs text-red-700 font-medium">Reason: {cert.revokeReason}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 shrink-0">
                        <a
                          href={mediaUrls.certificatePdf(cert.certificateId)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                        >
                          <Download className="w-3.5 h-3.5" /> PDF
                        </a>
                        {cert.badgeCode && (
                          <Link
                            to={`/badges/${cert.badgeCode}`}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold"
                          >
                            <Award className="w-3.5 h-3.5 text-amber-300" /> Badge
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => copyVerifyLink(cert.certificateId)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" /> Copy Link
                        </button>
                        <Link
                          to={`/verify/${cert.certificateId}`}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Verify
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Notifications */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-blue-700" /> Notifications
                </h2>
                {data.notifications?.some((n) => !n.isRead) && (
                  <button type="button" onClick={markRead} className="text-xs text-blue-700 font-semibold hover:underline cursor-pointer">
                    Mark all read
                  </button>
                )}
              </div>
              {data.notifications?.length === 0 ? (
                <p className="text-xs text-slate-500">No notifications yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.notifications.map((n) => (
                    <div
                      key={n._id}
                      className={`p-3 rounded-xl border text-xs ${
                        n.isRead ? 'bg-slate-50 border-slate-200' : 'bg-blue-50 border-blue-200'
                      }`}
                    >
                      <p className="font-bold text-slate-900">{n.title}</p>
                      <p className="text-slate-600 mt-0.5">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
