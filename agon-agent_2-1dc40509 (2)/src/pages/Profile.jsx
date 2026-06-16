import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiGet, apiSend } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { User, Save, Phone, MapPin, Calendar, AtSign, Coins, DollarSign, Gamepad2 } from 'lucide-react';

const COUNTRIES = ['Türkiye', 'Almanya', 'Amerika Birleşik Devletleri', 'Birleşik Krallık', 'Hollanda', 'Fransa', 'Azerbaycan', 'KKTC', 'Diğer'];

export default function Profile() {
  const { profile, refreshProfile } = useAuth();
  const { t } = useI18n();
  const [details, setDetails] = useState(null);
  const [stats, setStats] = useState({ games: 0, totalFood: 0 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');

  const [form, setForm] = useState({ username: '', full_name: '', phone: '', country: 'Türkiye', city: '', date_of_birth: '' });

  useEffect(() => {
    (async () => {
      try {
        const [d, board] = await Promise.all([apiGet('/api/register-details'), apiGet('/api/leaderboard')]);
        setDetails(d);
        const mine = (board || []).find((b) => b.user_id === profile?.id);
        if (mine) setStats({ games: mine.games, totalFood: mine.total_food });
        setForm({
          username: profile?.username || '',
          full_name: d.full_name || '',
          phone: d.phone || '',
          country: d.country || 'Türkiye',
          city: d.city || '',
          date_of_birth: d.date_of_birth || '',
        });
      } catch (e) { setErr(e.message); }
      finally { setLoading(false); }
    })();
  }, [profile?.id, profile?.username]);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(''); setErr('');
    try {
      await apiSend('/api/register-details', 'PUT', form);
      await refreshProfile();
      setMsg(t('profile.saved'));
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const set = (k, v) => setForm({ ...form, [k]: v });
  const inputCls = "w-full px-4 py-3 rounded-lg bg-void2 border border-cyan-500/20 focus:border-emerald-400/60 outline-none text-slate-100 transition";

  if (loading) return <div className="glass rounded-2xl p-8 text-center text-slate-500 animate-pulse">{t('profile.loading')}</div>;

  return (
    <div className="space-y-5 max-w-3xl">
      <h1 className="font-display text-2xl font-black text-slate-100 flex items-center gap-2"><User className="text-cyan-400" /> {t('profile.title')}</h1>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="glass rounded-2xl p-4 flex items-center gap-3"><Coins className="text-amber-400" size={26} /><div><div className="text-[11px] text-amber-300 uppercase font-bold">{t('profile.coin')}</div><div className="font-display text-xl font-black">{Math.floor(profile?.balance_coin ?? 0).toLocaleString()}</div></div></div>
        <div className="glass rounded-2xl p-4 flex items-center gap-3"><DollarSign className="text-emerald-400" size={26} /><div><div className="text-[11px] text-emerald-300 uppercase font-bold">{t('profile.balance')}</div><div className="font-display text-xl font-black">${Number(profile?.balance_real ?? 0).toFixed(2)}</div></div></div>
        <div className="glass rounded-2xl p-4 flex items-center gap-3"><Gamepad2 className="text-cyan-400" size={26} /><div><div className="text-[11px] text-cyan-300 uppercase font-bold">{t('profile.games')}</div><div className="font-display text-xl font-black">{stats.games}</div></div></div>
      </div>

      {msg && <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">{err}</div>}

      <form onSubmit={save} className="glass rounded-2xl p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-slate-100">{t('profile.personalInfo')}</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-1.5 uppercase"><AtSign size={13} /> {t('profile.username')}</label>
            <input value={form.username} onChange={(e) => set('username', e.target.value)} className={inputCls} maxLength={24} />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-1.5 uppercase"><User size={13} /> {t('profile.fullName')}</label>
            <input value={form.full_name} onChange={(e) => set('full_name', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-1.5 uppercase"><Phone size={13} /> {t('profile.phone')}</label>
            <input type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-1.5 uppercase"><Calendar size={13} /> {t('profile.dob')}</label>
            <input type="date" value={form.date_of_birth} onChange={(e) => set('date_of_birth', e.target.value)} className={inputCls} max={new Date().toISOString().split('T')[0]} />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-1.5 uppercase"><MapPin size={13} /> {t('profile.country')}</label>
            <select value={form.country} onChange={(e) => set('country', e.target.value)} className={inputCls}>
              {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-1.5 uppercase"><MapPin size={13} /> {t('profile.city')}</label>
            <input value={form.city} onChange={(e) => set('city', e.target.value)} className={inputCls} />
          </div>
        </div>
        <div className="text-xs text-slate-500">E-posta: <span className="text-slate-300">{profile?.email}</span></div>
        <button type="submit" disabled={busy} className="btn-neon px-6 py-3 rounded-lg flex items-center gap-2"><Save size={16} /> {busy ? t('profile.saving') : t('profile.save')}</button>
      </form>
    </div>
  );
}
