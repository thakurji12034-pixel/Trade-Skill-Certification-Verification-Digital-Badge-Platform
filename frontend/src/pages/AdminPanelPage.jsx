import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  ShieldCheck,
  Building2,
  Users,
  FileWarning,
  Trash2,
  Ban,
  CheckCircle2,
  XCircle,
  Plus,
} from 'lucide-react';
import { adminApi } from '../api/endpoints.js';
import { useToast } from '../context/ToastContext.jsx';
import { LoadingSkeleton, ErrorAlert } from '../components/StateViews.jsx';

const PIE_COLOR_MAP = {
  VALID: '#059669',
  REVOKED: '#DC2626',
  NOT_FOUND: '#64748B',
  TAMPERED: '#D97706',
};

export default function AdminPanelPage() {
  const { addToast } = useToast();
  const [tab, setTab] = useState('analytics');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [analytics, setAnalytics] = useState(null);
  const [institutes, setInstitutes] = useState([]);
  const [users, setUsers] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [logs, setLogs] = useState({ verificationLogs: [], auditLogs: [] });
  const [trades, setTrades] = useState([]);

  const [certSearch, setCertSearch] = useState('');
  const [newTrade, setNewTrade] = useState({
    name: '',
    code: '',
    sector: '',
    durationMonths: 12,
    nsqfLevel: 4,
  });

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [an, inst, usr, certs, lg, tr] = await Promise.all([
        adminApi.analytics(),
        adminApi.institutes(),
        adminApi.users(),
        adminApi.certificates({ search: certSearch }),
        adminApi.logs(),
        adminApi.trades(),
      ]);
      setAnalytics(an);
      setInstitutes(inst.institutes || []);
      setUsers(usr.users || []);
      setCertificates(certs.certificates || []);
      setLogs({ verificationLogs: lg.verificationLogs || [], auditLogs: lg.auditLogs || [] });
      setTrades(tr.programs || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin console');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleInstituteDecision = async (id, status) => {
    let rejectionReason = '';
    if (status === 'rejected') {
      rejectionReason = window.prompt('Enter rejection reason (min 3 chars):', 'Incomplete accreditation documents') || '';
      if (!rejectionReason.trim()) return;
    }
    try {
      await adminApi.decideInstitute(id, { status, rejectionReason });
      addToast(`Institute ${status}`, 'success');
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Action failed', 'error');
    }
  };

  const handleToggleUser = async (u) => {
    const next = u.status === 'active' ? 'blocked' : 'active';
    try {
      await adminApi.updateUserStatus(u._id, next);
      addToast(`${u.name} marked ${next}`, 'success');
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'User update failed', 'error');
    }
  };

  const handleRevokeCert = async (certId) => {
    const reason = window.prompt(`Enter admin revocation reason for ${certId}:`, 'Audit discrepancy detected');
    if (!reason || reason.trim().length < 5) return;
    try {
      await adminApi.revokeCertificate(certId, reason.trim());
      addToast(`Revoked ${certId}`, 'success');
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Revocation failed', 'error');
    }
  };

  const handleRemoveFraud = async (certId) => {
    try {
      await adminApi.removeFraud(certId);
      addToast(`Removed fraudulent certificate ${certId}`, 'success');
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Removal failed', 'error');
    }
  };

  const handleAddTrade = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createTrade(newTrade);
      addToast('Trade program added', 'success');
      setNewTrade({ name: '', code: '', sector: '', durationMonths: 12, nsqfLevel: 4 });
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to add trade', 'error');
    }
  };

  if (loading && !analytics) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 w-full">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-700" /> Admin Governance &amp; Analytics
          </h1>
          <p className="text-sm text-slate-600">
            Institute approvals, fraud certificate elimination, platform KPIs &amp; audit logs.
          </p>
        </div>
      </div>

      <ErrorAlert message={error} onRetry={loadAll} />

      {/* 5 Platform KPI Cards */}
      {analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-xs text-slate-500 font-semibold">Issued Certificates</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{analytics.kpis.issuedCertificates}</p>
            <p className="text-[11px] text-emerald-700 mt-0.5">{analytics.kpis.validCertificates} valid</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-xs text-slate-500 font-semibold">Verification Requests</p>
            <p className="text-2xl font-extrabold text-blue-900 mt-1">{analytics.kpis.verificationRequests}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Public + QR scans</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-xs text-slate-500 font-semibold">Registered Institutes</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{analytics.kpis.registeredInstitutes}</p>
            <p className="text-[11px] text-amber-700 font-semibold mt-0.5">
              {analytics.kpis.pendingInstitutes} pending approval
            </p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-xs text-slate-500 font-semibold">Student Engagement</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">{analytics.kpis.studentEngagementRate}%</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Active in 30 days</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm col-span-2 lg:col-span-1">
            <p className="text-xs text-slate-500 font-semibold">Employer Verify Usage</p>
            <p className="text-2xl font-extrabold text-blue-800 mt-1">{analytics.kpis.employerVerificationUsageRate}%</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Certs verified &ge; 1x</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          ['analytics', 'KPIs & Charts'],
          ['institutes', `Institutes (${institutes.length})`],
          ['certificates', 'Certificates & Fraud'],
          ['users', `Users (${users.length})`],
          ['logs', 'Verification & Audit Logs'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
              tab === id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Charts */}
      {tab === 'analytics' && analytics && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm min-w-0 overflow-hidden">
            <h2 className="font-bold text-slate-900 mb-3">Issuance &amp; Verification Trends (6 Months)</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="issued" name="Certificates Issued" stroke="#1E3A8A" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="verifications" name="Verifications" stroke="#059669" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm min-w-0 overflow-hidden">
            <h2 className="font-bold text-slate-900 mb-3">Verification Result Breakdown</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.verificationBreakdown}
                    dataKey="count"
                    nameKey="result"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                    label
                  >
                    {analytics.verificationBreakdown.map((entry, idx) => (
                      <Cell key={idx} fill={PIE_COLOR_MAP[entry.result] || '#1E3A8A'} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-12 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm min-w-0 overflow-hidden">
            <h2 className="font-bold text-slate-900 mb-3">Trade-Wise Certificate Distribution</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.tradeDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="trade" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="certificates" name="Issued Certificates" fill="#1E3A8A" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="verifications" name="Verifications" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Institutes */}
      {tab === 'institutes' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 overflow-x-auto">
          <h2 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-700" /> Institute Approvals &amp; Directory
          </h2>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-y border-slate-200">
              <tr>
                <th className="py-3 px-3">Institute</th>
                <th className="py-3 px-3">Code &amp; Location</th>
                <th className="py-3 px-3">Issued</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {institutes.map((inst) => (
                <tr key={inst._id}>
                  <td className="py-3 px-3">
                    <p className="font-bold text-slate-900">{inst.name}</p>
                    <p className="text-xs text-slate-500">{inst.contactEmail}</p>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600">
                    <span className="font-mono font-bold text-slate-800">{inst.registrationCode}</span> · {inst.city}, {inst.state}
                  </td>
                  <td className="py-3 px-3 font-semibold">{inst.certificatesCount}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                        inst.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : inst.status === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {inst.status}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex justify-end gap-2">
                      {inst.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleInstituteDecision(inst._id, 'approved')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                      )}
                      {inst.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => handleInstituteDecision(inst._id, 'rejected')}
                          className="px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Certificates & Fraud */}
      {tab === 'certificates' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4 overflow-x-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <FileWarning className="w-5 h-5 text-red-600" /> Certificate Monitor &amp; Fraud Removal
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={certSearch}
                onChange={(e) => setCertSearch(e.target.value)}
                placeholder="Search ID, student, trade..."
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={loadAll}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
              >
                Filter
              </button>
            </div>
          </div>

          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-y border-slate-200">
              <tr>
                <th className="py-3 px-3">Certificate ID</th>
                <th className="py-3 px-3">Student &amp; Trade</th>
                <th className="py-3 px-3">Institute</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Governance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {certificates.map((c) => (
                <tr key={c._id}>
                  <td className="py-3 px-3 font-mono text-xs font-bold">{c.certificateId}</td>
                  <td className="py-3 px-3">
                    <p className="font-semibold text-slate-900">{c.studentName}</p>
                    <p className="text-xs text-slate-500">{c.tradeName} ({c.grade})</p>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600">{c.institute?.name}</td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${c.status === 'valid' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                      {c.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex justify-end gap-2">
                      {c.status === 'valid' && (
                        <button
                          type="button"
                          onClick={() => handleRevokeCert(c.certificateId)}
                          className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold cursor-pointer"
                        >
                          Revoke
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveFraud(c.certificateId)}
                        className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Remove Fraud
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 4: Users & Trade Programs */}
      {tab === 'users' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 overflow-x-auto">
            <h2 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-700" /> Registered Students &amp; Institute Coordinators
            </h2>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-y border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Name &amp; Email</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {users.slice(0, 30).map((u) => (
                  <tr key={u._id}>
                    <td className="py-2.5 px-3">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-2.5 px-3 capitalize text-xs font-medium">{u.role}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${u.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleUser(u)}
                        className="px-3 py-1 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Ban className="w-3 h-3" /> {u.status === 'active' ? 'Block' : 'Unblock'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <h2 className="font-bold text-slate-900">Trade Programs ({trades.length})</h2>
            <form onSubmit={handleAddTrade} className="space-y-2.5 text-xs">
              <input required type="text" placeholder="Trade Name (e.g. Solar Technician)" value={newTrade.name} onChange={(e) => setNewTrade({ ...newTrade, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              <div className="grid grid-cols-2 gap-2">
                <input required type="text" placeholder="Code (SOLR)" value={newTrade.code} onChange={(e) => setNewTrade({ ...newTrade, code: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 font-mono" />
                <input required type="text" placeholder="Sector" value={newTrade.sector} onChange={(e) => setNewTrade({ ...newTrade, sector: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <button type="submit" className="w-full py-2 rounded-xl bg-slate-900 text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Add Trade Program
              </button>
            </form>
            <div className="space-y-1.5 max-h-60 overflow-y-auto text-xs">
              {trades.map((t) => (
                <div key={t._id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex justify-between">
                  <span className="font-semibold text-slate-800">{t.name}</span>
                  <span className="font-mono text-blue-800">{t.code}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Logs */}
      {tab === 'logs' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
            <h2 className="font-bold text-slate-900">Recent Public Verification Logs</h2>
            <div className="space-y-2 max-h-96 overflow-y-auto text-xs">
              {logs.verificationLogs.map((l) => (
                <div key={l._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-slate-900">{l.certificateId}</span>
                    <p className="text-slate-500">{l.method} · {new Date(l.createdAt).toLocaleString()}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full font-bold ${l.result === 'VALID' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                    {l.result}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
            <h2 className="font-bold text-slate-900">Security &amp; Governance Audit Trail</h2>
            <div className="space-y-2 max-h-96 overflow-y-auto text-xs">
              {logs.auditLogs.map((a) => (
                <div key={a._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{a.action}</span>
                    <span className="text-slate-500 font-normal">{new Date(a.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-slate-600 mt-0.5">{a.details}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
