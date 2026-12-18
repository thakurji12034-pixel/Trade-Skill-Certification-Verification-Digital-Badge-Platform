import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <p className="font-semibold text-white">TradeSkill Verification Platform</p>
            <p className="text-xs text-slate-400">
              Tamper-evident vocational certificates &amp; digital skill badges for ITIs and skill centers.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
          <Link to="/verify" className="hover:text-white">Public Verification</Link>
          <Link to="/login" className="hover:text-white">Student &amp; Institute Login</Link>
          <Link to="/admin/login" className="hover:text-white">Admin Portal</Link>
        </div>
      </div>
    </footer>
  );
}
