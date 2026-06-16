import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import supabase from '../lib/supabase';
import { useI18n } from '../lib/i18n';
import LangSwitcher from './LangSwitcher';
import { Gamepad2, ShoppingBag, Wallet as WalletIcon, LayoutDashboard, Shield, LogOut, Coins, DollarSign, User } from 'lucide-react';

export default function Layout() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const loc = useLocation();
  const isAdmin = loc.pathname.startsWith('/admin');

  const logout = async () => { await supabase.auth.signOut(); navigate('/'); };

  const links = [
    { to: '/app', label: t('nav.panel'), icon: LayoutDashboard },
    { to: '/play', label: t('nav.play'), icon: Gamepad2 },
    { to: '/market', label: t('nav.market'), icon: ShoppingBag },
    { to: '/wallet', label: t('nav.wallet'), icon: WalletIcon },
    { to: '/profile', label: t('nav.profile'), icon: User },
  ];

  return (
    <div className="min-h-screen grid-bg">
      <header className="sticky top-0 z-40 glass border-b border-cyan-500/10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <NavLink to="/app" className="font-display text-xl font-black tracking-wider text-emerald-400 neon-text">
              NEON<span className="text-cyan-400">SERPENT</span>
            </NavLink>
            <nav className="hidden md:flex items-center gap-1">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition ${isActive && !isAdmin ? 'bg-emerald-400/15 text-emerald-300' : 'text-slate-400 hover:text-emerald-300 hover:bg-white/5'}`}>
                  <l.icon size={16} /> {l.label}
                </NavLink>
              ))}
              {profile?.is_admin && (
                <NavLink to="/admin" className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition ${isActive ? 'bg-magenta/15 text-pink-400' : 'text-pink-500/70 hover:text-pink-400 hover:bg-white/5'}`}>
                  <Shield size={16} /> {t('nav.admin')}
                </NavLink>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-3 text-sm">
              <span className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-400/10 text-amber-300 font-bold">
                <Coins size={15} /> {Math.floor(profile?.balance_coin ?? 0).toLocaleString()}
              </span>
              <span className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-400/10 text-emerald-300 font-bold">
                <DollarSign size={15} /> {Number(profile?.balance_real ?? 0).toFixed(2)}
              </span>
            </div>
            <LangSwitcher />
            <button onClick={logout} className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition" title={t('nav.logout')}>
              <LogOut size={18} />
            </button>
          </div>
        </div>
        {/* mobile nav */}
        <nav className="md:hidden flex items-center justify-around border-t border-white/5 px-2 py-1">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold ${isActive && !isAdmin ? 'text-emerald-300' : 'text-slate-500'}`}>
              <l.icon size={18} /> {l.label}
            </NavLink>
          ))}
          {profile?.is_admin && (
            <NavLink to="/admin" className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold ${isActive ? 'text-pink-400' : 'text-pink-500/60'}`}>
              <Shield size={18} /> {t('nav.admin')}
            </NavLink>
          )}
        </nav>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
