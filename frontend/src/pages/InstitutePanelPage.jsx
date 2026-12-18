import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  PlusCircle,
  Upload,
  FileSpreadsheet,
  Search,
  Download,
  Award,
  Ban,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Camera,
} from 'lucide-react';
import { instituteApi, mediaUrls } from '../api/endpoints.js';
import { useToast } from '../context/ToastContext.jsx';
import { LoadingSkeleton, ErrorAlert, EmptyState } from '../components/StateViews.jsx';

const GRADES = ['Distinction', 'A+', 'A', 'B+', 'B', 'Pass'];

export default function InstitutePanelPage() {
  const { addToast } = useToast();
  const [tab, setTab] = useState('records');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dash, setDash] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Single issue form
  const [issueForm, setIssueForm] = useState({
    studentName: '',
    studentEmail: '',
    enrollmentNumber: '',
    tradeName: 'Electrician',
    nsqfLevel: 4,
    grade: 'A+',
    assessmentScore: 86,
    issueDate: new Date().toISOString().slice(0, 10),
  });
  const [issuing, setIssuing] = useState(false);

  // CSV bulk upload
  const [csvFile, setCsvFile] = useState(null);
  const [bulkResult, setBulkResult] = useState(null);
  const [bulking, setBulking] = useState(false);

  // Revoke modal state
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [revokeReason, setRevokeReason] = useState('');

  // Profile form
  const [profileForm, setProfileForm] = useState({
    name: '',
    city: '',
    state: '',
    address: '',
    contactEmail: '',
    contactPhone: '',
    website: '',
  });

  const loadData = async (q = search, st = statusFilter) => {
    setLoading(true);
    setError('');
    try {
      const res = await instituteApi.dashboard({ search: q, status: st || undefined });
      setDash(res);
      setProfileForm({
        name: res.institute.name || '',
        city: res.institute.city || '',
        state: res.institute.state || '',
        address: res.institute.address || '',
        contactEmail: res.institute.contactEmail || '',
        contactPhone: res.institute.contactPhone || '',
        website: res.institute.website || '',
      });
      if (res.tradePrograms?.length && !issueForm.tradeName) {
        setIssueForm((f) => ({ ...f, tradeName: res.tradePrograms[0].name }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load institute dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const isApproved = dash?.institute?.status === 'approved';

  const handleIssueSingle = async (e) => {
    e.preventDefault();
    setIssuing(true);
    try {
      const res = await instituteApi.issueSingle(issueForm);
      addToast(res.message, 'success');
      setIssueForm((f) => ({ ...f, studentName: '', studentEmail: '', enrollmentNumber: '' }));
      await loadData();
      setTab('records');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to issue certificate', 'error');
    } finally {
      setIssuing(false);
    }
  };

  const handleBulkCsv = async (e) => {
    e.preventDefault();
    if (!csvFile) {
      addToast('Please select a CSV file first', 'error');
      return;
    }
    setBulking(true);
    try {
      const res = await instituteApi.bulkIssue(csvFile);
      setBulkResult(res);
      addToast(`Issued ${res.issuedCount} certificates (${res.failedCount} failed)`, 'success');
      await loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'CSV upload failed', 'error');
    } finally {
      setBulking(false);
    }
  };

  const downloadCsvTemplate = () => {
    const csv = [
      'studentName,studentEmail,enrollmentNumber,tradeName,grade,assessmentScore,issueDate',
      `Demo Candidate One,candidate1@tradeskill.demo,TS-BATCH-01,Electrician,A+,88,${new Date().toISOString().slice(0, 10)}`,
      `Demo Candidate Two,candidate2@tradeskill.demo,TS-BATCH-02,Welder,Distinction,94,${new Date().toISOString().slice(0, 10)}`,
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tradeskill_bulk_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRevoke = async (e) => {
    e.preventDefault();
    if (!revokeTarget) return;
    try {
      await instituteApi.revoke(revokeTarget.certificateId, revokeReason);
      addToast(`Revoked ${revokeTarget.certificateId}`, 'success');
      setRevokeTarget(null);
      setRevokeReason('');
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Revocation failed', 'error');
    }
  };

  const handleReissue = async (cert) => {
    try {
      const res = await instituteApi.reissue(cert.certificateId, {});
      addToast(res.message, 'success');
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Reissue failed', 'error');
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      addToast('Logo must be 500 KB or smaller', 'error');
      return;
    }
    try {
      await instituteApi.uploadLogo(file);
      addToast('Institute logo updated', 'success');
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Logo upload failed', 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await instituteApi.updateProfile(profileForm);
      addToast('Institute profile saved', 'success');
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update institute profile', 'error');
    }
  };

  if (loading && !dash) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      <ErrorAlert message={error} onRetry={loadData} />

      {dash && (
        <>
          {/* Approval Banner */}
          {dash.institute.status !== 'approved' && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">
                  Institute Status: <span className="uppercase">{dash.institute.status}</span>
                </p>
                <p className="mt-0.5">
                  {dash.institute.status === 'pending'
                    ? 'Certificate issuance and bulk CSV uploads are locked until an administrator approves your institute.'
                    : `Registration rejected: ${dash.institute.rejectionReason || 'Contact administrator.'}`}
                </p>
              </div>
            </div>
          )}

          {/* Institute Header */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <img
                  src={`${mediaUrls.instituteLogo(dash.institute._id)}?v=${dash.institute.updatedAt || ''}`}
                  alt={dash.institute.name}
                  className="w-16 h-16 rounded-2xl object-cover border border-slate-200 bg-white"
                />
                <label
                  title="Upload Institute Logo (max 500 KB)"
                  className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center cursor-pointer shadow hover:bg-blue-800"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={handleLogoUpload} />
                </label>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{dash.institute.name}</h1>
                  {isApproved && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  <span className="font-mono">{dash.institute.registrationCode}</span> · {dash.institute.instituteType} ·{' '}
                  {dash.institute.city}, {dash.institute.state}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTab('issue')}
                disabled={!isApproved}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" /> Issue Certificate
              </button>
              <button
                type="button"
                onClick={() => setTab('bulk')}
                disabled={!isApproved}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-800 hover:bg-blue-900 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
              >
                <Upload className="w-4 h-4" /> Bulk CSV Upload
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs text-slate-500 font-semibold">Total Issued</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{dash.stats.totalIssued}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs text-slate-500 font-semibold">Active Valid</p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">{dash.stats.validCount}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs text-slate-500 font-semibold">Revoked</p>
              <p className="text-2xl font-extrabold text-red-700 mt-1">{dash.stats.revokedCount}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs text-slate-500 font-semibold">Total Verifications</p>
              <p className="text-2xl font-extrabold text-blue-900 mt-1">{dash.stats.totalVerifications}</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
            {[
              ['records', 'Manage Records'],
              ['issue', 'Issue Certificate'],
              ['bulk', 'Bulk CSV Upload'],
              ['profile', 'Institute Profile'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
                  tab === id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Tab 1: Records */}
          {tab === 'records' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search Certificate ID, student name, email, or trade..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    loadData(search, e.target.value);
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="">All Statuses</option>
                  <option value="valid">Valid</option>
                  <option value="revoked">Revoked</option>
                </select>
                <button
                  type="button"
                  onClick={() => loadData(search, statusFilter)}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
                >
                  Search
                </button>
              </div>

              {dash.certificates.length === 0 ? (
                <EmptyState title="No certificates matching filter" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-y border-slate-200">
                      <tr>
                        <th className="py-3 px-3">Certificate ID</th>
                        <th className="py-3 px-3">Student</th>
                        <th className="py-3 px-3">Trade &amp; Grade</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-3">Issue Date</th>
                        <th className="py-3 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {dash.certificates.map((c) => (
                        <tr key={c._id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-3 font-mono text-xs font-bold text-slate-900">{c.certificateId}</td>
                          <td className="py-3 px-3">
                            <p className="font-semibold text-slate-900">{c.studentName}</p>
                            <p className="text-xs text-slate-500">{c.studentEmail}</p>
                          </td>
                          <td className="py-3 px-3">
                            <p className="font-medium text-slate-800">{c.tradeName}</p>
                            <p className="text-xs text-slate-500">{c.grade} ({c.assessmentScore}%)</p>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                                c.status === 'valid'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {c.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-600">
                            {new Date(c.issueDate).toISOString().slice(0, 10)}
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex justify-end gap-1.5 flex-wrap">
                              <a
                                href={mediaUrls.certificatePdf(c.certificateId)}
                                className="p-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700"
                                title="Download PDF"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                              {c.badgeCode && (
                                <Link
                                  to={`/badges/${c.badgeCode}`}
                                  className="p-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100"
                                  title="View Badge"
                                >
                                  <Award className="w-3.5 h-3.5" />
                                </Link>
                              )}
                              {c.status === 'valid' && (
                                <button
                                  type="button"
                                  onClick={() => setRevokeTarget(c)}
                                  className="px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Ban className="w-3 h-3" /> Revoke
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleReissue(c)}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-300 text-slate-800 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" /> Reissue
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Single Issue */}
          {tab === 'issue' && (
            <form onSubmit={handleIssueSingle} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-w-2xl space-y-4">
              <h2 className="font-bold text-lg text-slate-900">Issue New Verified Certificate &amp; Digital Badge</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Student Full Name</label>
                  <input
                    required
                    type="text"
                    value={issueForm.studentName}
                    onChange={(e) => setIssueForm({ ...issueForm, studentName: e.target.value })}
                    placeholder="e.g. Rohan Demo Trainee"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Student Email</label>
                  <input
                    required
                    type="email"
                    value={issueForm.studentEmail}
                    onChange={(e) => setIssueForm({ ...issueForm, studentEmail: e.target.value })}
                    placeholder="student@tradeskill.demo"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Enrollment Number</label>
                  <input
                    type="text"
                    value={issueForm.enrollmentNumber}
                    onChange={(e) => setIssueForm({ ...issueForm, enrollmentNumber: e.target.value })}
                    placeholder="TS-ENR-2026-205"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Trade Program</label>
                  <select
                    value={issueForm.tradeName}
                    onChange={(e) => setIssueForm({ ...issueForm, tradeName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {(dash.tradePrograms || []).map((t) => (
                      <option key={t._id} value={t.name}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Grade Awarded</label>
                  <select
                    value={issueForm.grade}
                    onChange={(e) => setIssueForm({ ...issueForm, grade: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assessment Score (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={issueForm.assessmentScore}
                    onChange={(e) => setIssueForm({ ...issueForm, assessmentScore: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Issue Date</label>
                  <input
                    type="date"
                    value={issueForm.issueDate}
                    onChange={(e) => setIssueForm({ ...issueForm, issueDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={!isApproved || issuing}
                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm cursor-pointer"
              >
                {issuing ? 'Signing & Issuing...' : 'Issue Signed Certificate & Badge'}
              </button>
            </form>
          )}

          {/* Tab 3: Bulk CSV */}
          {tab === 'bulk' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-w-3xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-blue-700" /> Bulk Certificate Issuance (CSV)
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Upload up to 200 rows per batch. Every row gets a unique ID, HMAC signature, PDF &amp; Badge.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={downloadCsvTemplate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer shrink-0"
                >
                  <Download className="w-4 h-4" /> Sample CSV Template
                </button>
              </div>

              <form onSubmit={handleBulkCsv} className="space-y-4">
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                  className="block w-full text-sm text-slate-700 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:bg-blue-50 file:text-blue-800 file:font-semibold hover:file:bg-blue-100 border border-dashed border-slate-300 rounded-2xl p-4"
                />
                <button
                  type="submit"
                  disabled={!isApproved || bulking}
                  className="px-6 py-3 rounded-xl bg-blue-800 hover:bg-blue-900 disabled:opacity-50 text-white font-bold text-sm cursor-pointer"
                >
                  {bulking ? 'Processing Batch...' : 'Upload & Issue Certificates'}
                </button>
              </form>

              {bulkResult && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <p className="font-bold text-slate-900">
                    Batch Summary: {bulkResult.issuedCount} issued, {bulkResult.failedCount} failed
                  </p>
                  {bulkResult.issuedCertificates?.map((ic) => (
                    <div key={ic.certificateId} className="flex justify-between py-1 border-b border-slate-200">
                      <span className="font-mono font-bold text-emerald-700">{ic.certificateId}</span>
                      <span>{ic.studentName} · {ic.tradeName} ({ic.grade})</span>
                    </div>
                  ))}
                  {bulkResult.errors?.map((er, i) => (
                    <p key={i} className="text-red-700">Row {er.row}: {er.message}</p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 4: Profile */}
          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-w-2xl space-y-4">
              <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-blue-700" /> Institute Profile Settings
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  placeholder="Institute Name"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="email"
                  value={profileForm.contactEmail}
                  onChange={(e) => setProfileForm({ ...profileForm, contactEmail: e.target.value })}
                  placeholder="Contact Email"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                  placeholder="City"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  value={profileForm.state}
                  onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                  placeholder="State"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  value={profileForm.contactPhone}
                  onChange={(e) => setProfileForm({ ...profileForm, contactPhone: e.target.value })}
                  placeholder="Phone"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  value={profileForm.website}
                  onChange={(e) => setProfileForm({ ...profileForm, website: e.target.value })}
                  placeholder="Website"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <input
                type="text"
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                placeholder="Campus Address"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-blue-900 text-white text-sm font-bold cursor-pointer"
              >
                Save Institute Profile
              </button>
            </form>
          )}

          {/* Revoke Modal */}
          {revokeTarget && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
              <form onSubmit={handleRevoke} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
                <h3 className="font-bold text-lg text-slate-900">
                  Revoke Certificate {revokeTarget.certificateId}
                </h3>
                <p className="text-xs text-slate-600">
                  Revoking immediately updates public verification status to REVOKED for employers.
                </p>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  placeholder="Enter revocation reason (minimum 5 characters)..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRevokeTarget(null);
                      setRevokeReason('');
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer"
                  >
                    Confirm Revocation
                  </button>
                </div>
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
}
