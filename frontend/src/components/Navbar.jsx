import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShieldCheck, Menu, X, LogOut, Award, Building2, UserCheck, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition ${
      isActive ? 'bg-blue-900/60 text-white' : 'text-slate-200 hover:text-white hover:bg-white/10'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-slate-900 text-white border-b border-slate-800 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 shrink-0" onClick={() => setOpen(false)}>
          <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center shadow">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight block leading-none">TradeSkill</span>
            <span className="text-[11px] text-blue-200 block mt-0.5">Verified Trade Credentials</span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1.5" aria-label="Primary navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/verify" className={navLinkClass}>
            Verify Certificate
          </NavLink>
          {user?.role === 'student' && (
            <>
              <NavLink to="/student" className={navLinkClass}>
                My Portfolio
              </NavLink>
              <NavLink to="/badges" className={navLinkClass}>
                My Badges
              </NavLink>
            </>
          )}
          {user?.role === 'institute' && (
            <NavLink to="/institute" className={navLinkClass}>
              Institute Panel
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Panel
            </NavLink>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          {!user ? (
            <>
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-200 hover:text-white hover:bg-white/10"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm"
              >
                Register
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-blue-200 capitalize">
                {user.role}: {user.name.split(' ')[0]}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-slate-800 hover:bg-slate-700 text-slate-100"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          className="md:hidden p-2 rounded-lg hover:bg-slate-800"
          aria-label="Toggle navigation menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="md:hidden border-t border-slate-800 bg-slate-900 px-4 py-3 space-y-1.5">
          <Link to="/" onClick={() => setOpen(false)} className="block px-3 py-2.5 rounded-lg hover:bg-slate-800 text-sm font-medium">
            Home
          </Link>
          <Link to="/verify" onClick={() => setOpen(false)} className="block px-3 py-2.5 rounded-lg bg-emerald-700/30 border border-emerald-600/40 text-emerald-200 text-sm font-semibold">
            Verify a Certificate (ID / QR)
          </Link>
          {user?.role === 'student' && (
            <>
              <Link to="/student" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2.5 rounded-lg hover:bg-slate-800 text-sm">
                <UserCheck className="w-4 h-4 text-blue-300" /> Student Dashboard
              </Link>
              <Link to="/badges" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2.5 rounded-lg hover:bg-slate-800 text-sm">
                <Award className="w-4 h-4 text-amber-300" /> Digital Badges
              </Link>
            </>
          )}
          {user?.role === 'institute' && (
            <Link to="/institute" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2.5 rounded-lg hover:bg-slate-800 text-sm">
              <Building2 className="w-4 h-4 text-blue-300" /> Institute Panel
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link to="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2.5 rounded-lg hover:bg-slate-800 text-sm">
              <LayoutDashboard className="w-4 h-4 text-emerald-300" /> Admin Panel
            </Link>
          )}
          <div className="pt-2 border-t border-slate-800 flex flex-col gap-2">
            {!user ? (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="block text-center py-2.5 rounded-lg bg-slate-800 text-sm font-medium">
                  Sign In
                </Link>
                <Link to="/register" onClick={() => setOpen(false)} className="block text-center py-2.5 rounded-lg bg-emerald-600 text-sm font-semibold">
                  Register (Student / Institute)
                </Link>
              </>
            ) : (
              <button type="button" onClick={handleLogout} className="w-full py-2.5 rounded-lg bg-red-700/80 text-white text-sm font-semibold">
                Logout ({user.name})
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
