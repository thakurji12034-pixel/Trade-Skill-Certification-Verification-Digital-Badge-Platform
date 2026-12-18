import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Eye, EyeOff, AlertCircle, Building2, GraduationCap, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const TRADE_OPTIONS = [
  'Electrician',
  'Welder',
  'Fitter',
  'Machinist',
  'Mechanic Motor Vehicle',
  'Plumber',
  'COPA',
  'Draughtsman',
];

export default function AuthPage({ adminPortal = false }) {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isRegisterPath = location.pathname === '/register' && !adminPortal;
  const [mode, setMode] = useState(isRegisterPath ? 'register' : 'login');
  const [role, setRole] = useState(searchParams.get('role') === 'institute' ? 'institute' : 'student');

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    tradeSpecialization: 'Electrician',
    enrollmentNumber: '',
    city: '',
    state: '',
    instituteName: '',
    registrationCode: '',
    instituteType: 'ITI',
    programs: ['Electrician', 'Fitter'],
  });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { user, login, register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    setMode(location.pathname === '/register' && !adminPortal ? 'register' : 'login');
    setError('');
  }, [location.pathname, adminPortal]);

  useEffect(() => {
    if (user) {
      const dest =
        user.role === 'admin' ? '/admin' : user.role === 'institute' ? '/institute' : '/student';
      navigate(dest, { replace: true });
    }
  }, [user, navigate]);

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const toggleProgram = (prog) => {
    setForm((f) => {
      const exists = f.programs.includes(prog);
      const next = exists ? f.programs.filter((p) => p !== prog) : [...f.programs, prog];
      return { ...f, programs: next.length ? next : [prog] };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (mode === 'register') {
      if (form.name.trim().length < 2) {
        setError('Full name is required (at least 2 characters).');
        return;
      }
      if (role === 'institute') {
        if (form.instituteName.trim().length < 3 || !form.registrationCode.trim() || !form.city.trim() || !form.state.trim()) {
          setError('Institute name, registration code, city, and state are required.');
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      let data;
      if (mode === 'login') {
        data = await login({ email: form.email.trim(), password: form.password });
      } else {
        data = await register({
          ...form,
          name: form.name.trim(),
          email: form.email.trim(),
          role,
        });
      }
      addToast(`Welcome, ${data.user.name}!`, 'success');
      const dest =
        data.user.role === 'admin'
          ? '/admin'
          : data.user.role === 'institute'
          ? '/institute'
          : '/student';
      navigate(dest, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email, password) => {
    setMode('login');
    setError('');
    setForm((f) => ({ ...f, email, password }));
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 w-full">
      <div className="grid md:grid-cols-12 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Left Info Column */}
        <div className="md:col-span-5 trust-navy text-white p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-200 text-xs font-semibold">
              {adminPortal ? <Lock className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              {adminPortal ? 'Restricted Administrator Access' : 'TradeSkill Identity Portal'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              {adminPortal
                ? 'Platform Governance & Fraud Control'
                : 'Your Verified Vocational Skill Identity'}
            </h1>
            <p className="text-sm text-blue-100 leading-relaxed">
              {adminPortal
                ? 'Approve ITI/polytechnic centers, monitor certificate issuance, inspect logs, and remove fraudulent records.'
                : 'Students access verified certificates & digital badges. Approved vocational institutes issue PDF/QR credentials.'}
            </p>
          </div>

          <div className="bg-slate-950/35 border border-white/15 rounded-2xl p-4 space-y-2.5 text-xs">
            <p className="font-bold text-amber-300 uppercase tracking-wider">Quick Demo Accounts</p>
            {!adminPortal ? (
              <div className="grid gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('student@tradeskill.demo', 'TradeSkill@123')}
                  className="text-left px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 transition cursor-pointer"
                >
                  <div className="font-bold text-white">Student Demo (Aarav Demo Trainee)</div>
                  <div className="text-blue-200 font-mono">student@tradeskill.demo</div>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('institute@tradeskill.demo', 'TradeSkill@123')}
                  className="text-left px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 transition cursor-pointer"
                >
                  <div className="font-bold text-white">Institute Demo (Bharat Kaushal Demo ITI)</div>
                  <div className="text-blue-200 font-mono">institute@tradeskill.demo</div>
                </button>
                <Link to="/admin/login" className="text-blue-200 hover:text-white underline pt-1">
                  Go to separate Admin Login →
                </Link>
              </div>
            ) : (
              <div className="grid gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('admin@tradeskill.demo', 'Admin@TradeSkill2026')}
                  className="text-left px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 transition cursor-pointer"
                >
                  <div className="font-bold text-white">Admin Demo (Platform Administrator)</div>
                  <div className="text-blue-200 font-mono">admin@tradeskill.demo</div>
                </button>
                <Link to="/login" className="text-blue-200 hover:text-white underline pt-1">
                  ← Back to Student / Institute Login
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Right Form Column */}
        <div className="md:col-span-7 p-6 sm:p-8">
          {!adminPortal && (
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`py-2 rounded-lg text-sm font-semibold cursor-pointer ${
                  mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`py-2 rounded-lg text-sm font-semibold cursor-pointer ${
                  mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {adminPortal && (
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-900">Administrator Sign In</h2>
              <p className="text-sm text-slate-500">Use administrator credentials to manage approvals &amp; security.</p>
            </div>
          )}

          {error && (
            <div role="alert" className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && !adminPortal && (
              <>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Register As
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRole('student')}
                      className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer ${
                        role === 'student'
                          ? 'border-blue-700 bg-blue-50 text-blue-900 font-semibold'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <GraduationCap className="w-5 h-5" />
                      <span className="text-sm">Student / Trainee</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('institute')}
                      className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer ${
                        role === 'institute'
                          ? 'border-blue-700 bg-blue-50 text-blue-900 font-semibold'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <Building2 className="w-5 h-5" />
                      <span className="text-sm">Vocational Institute</span>
                    </button>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {role === 'institute' ? 'Coordinator Name' : 'Full Name'}
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setField('name', e.target.value)}
                      placeholder="Enter full name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                    <input
                      type="text"
                      value={form.phone}
                      onChange={(e) => setField('phone', e.target.value)}
                      placeholder="+91-98..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-700 focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setField('password', e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-700 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && role === 'student' && !adminPortal && (
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Trade Specialization</label>
                  <select
                    value={form.tradeSpecialization}
                    onChange={(e) => setField('tradeSpecialization', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {TRADE_OPTIONS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Enrollment Number</label>
                  <input
                    type="text"
                    value={form.enrollmentNumber}
                    onChange={(e) => setField('enrollmentNumber', e.target.value)}
                    placeholder="e.g. TS-ENR-2026-101"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            )}

            {mode === 'register' && role === 'institute' && !adminPortal && (
              <div className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <p className="text-xs font-bold text-slate-700">Institute Details (Requires Admin Approval)</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={form.instituteName}
                    onChange={(e) => setField('instituteName', e.target.value)}
                    placeholder="Institute Name (e.g. Metro Demo ITI)"
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                  <input
                    type="text"
                    value={form.registrationCode}
                    onChange={(e) => setField('registrationCode', e.target.value)}
                    placeholder="Reg Code (e.g. TS-ITI-901)"
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white font-mono"
                  />
                  <select
                    value={form.instituteType}
                    onChange={(e) => setField('instituteType', e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="ITI">ITI</option>
                    <option value="Polytechnic">Polytechnic</option>
                    <option value="Skill Center">Skill Center</option>
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={form.city}
                      onChange={(e) => setField('city', e.target.value)}
                      placeholder="City"
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    />
                    <input
                      type="text"
                      value={form.state}
                      onChange={(e) => setField('state', e.target.value)}
                      placeholder="State"
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    />
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-600 mb-1.5">Programs Offered:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {TRADE_OPTIONS.map((prog) => {
                      const active = form.programs.includes(prog);
                      return (
                        <button
                          key={prog}
                          type="button"
                          onClick={() => toggleProgram(prog)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                            active
                              ? 'bg-blue-800 text-white border-blue-800'
                              : 'bg-white text-slate-600 border-slate-300'
                          }`}
                        >
                          {prog}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-blue-900 text-white font-bold text-sm sm:text-base cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : role === 'institute'
                ? 'Submit Institute Registration'
                : 'Create Student Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
