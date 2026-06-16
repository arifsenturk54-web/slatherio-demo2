import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import supabase from '../lib/supabase';
import { apiSend } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../lib/i18n';
import LangSwitcher from '../components/LangSwitcher';

const COUNTRIES = ['Türkiye', 'Almanya', 'Amerika Birleşik Devletleri', 'Birleşik Krallık', 'Hollanda', 'Fransa', 'Azerbaycan', 'KKTC', 'Diğer'];

export default function Login() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // extended signup fields
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('Türkiye');
  const [city, setCity] = useState('');
  const [dob, setDob] = useState('');
  const [agree, setAgree] = useState(false);

  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useI18n();

  useEffect(() => { if (user) navigate('/app'); }, [user, navigate]);

  const validateSignup = () => {
    if (!username.trim() || username.trim().length < 3) return t('login.errUsername');
    if (!fullName.trim()) return t('login.errFullName');
    if (!phone.trim() || phone.replace(/\D/g, '').length < 7) return t('login.errPhone');
    if (!city.trim()) return t('login.errCity');
    if (!dob) return t('login.errDob');
    // age check >= 18
    const age = (Date.now() - new Date(dob).getTime()) / (365.25 * 24 * 3600 * 1000);
    if (isNaN(age)) return t('login.errDobValid');
    if (age < 18) return t('login.errAge');
    if (!agree) return t('login.errTerms');
    return null;
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setMsg(''); 

    if (isSignUp) {
      const v = validateSignup();
      if (v) { setErr(v); return; }
    }

    setBusy(true);
    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName.trim(), username: username.trim() } },
        });
        if (error) throw error;
        setMsg(t('login.success'));
        // If a session is returned immediately, persist extended details
        if (data.session) {
          try {
            await apiSend('/api/register-details', 'POST', {
              username: username.trim(),
              full_name: fullName.trim(),
              phone: phone.trim(),
              country, city: city.trim(),
              date_of_birth: dob,
            });
          } catch (e2) { console.warn('details save deferred:', e2.message); }
        } else {
          // Email confirmation flow: stash details to save on first login
          localStorage.setItem('pending_details', JSON.stringify({
            username: username.trim(), full_name: fullName.trim(), phone: phone.trim(), country, city: city.trim(), date_of_birth: dob,
          }));
          setMsg(t('login.successEmail'));
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (e) {
      setErr(e.message || t('login.genericErr'));
    } finally { setBusy(false); }
  };

  const inputCls = "w-full px-4 py-3 rounded-lg bg-void2 border border-cyan-500/20 focus:border-emerald-400/60 outline-none text-slate-100 transition";

  return (
    <div className="min-h-screen grid-bg flex items-center justify-center px-4 py-10 relative">
      <div className="absolute top-4 right-4"><LangSwitcher /></div>
      <div className="w-full max-w-md">
        <Link to="/" className="block text-center font-display text-3xl font-black tracking-wider text-emerald-400 neon-text mb-8">
          NEON<span className="text-cyan-400">SERPENT</span>
        </Link>
        <div className="glass rounded-2xl p-7 sm:p-8 neon-border">
          <h1 className="font-display text-2xl font-bold mb-1 text-slate-100">{isSignUp ? t('login.createAccount') : t('login.signin')}</h1>
          <p className="text-slate-400 text-sm mb-6">{isSignUp ? t('login.signupSub') : t('login.signinSub')}</p>
          {err && <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">{err}</div>}
          {msg && <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">{msg}</div>}

          <form onSubmit={submit} className="space-y-4">
            {isSignUp && (
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">{t('login.username')}</label>
                <input type="text" required value={username} onChange={(e) => setUsername(e.target.value)} className={inputCls} placeholder="yilankral" maxLength={24} />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">{t('login.email')}</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="oyuncu@email.com" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">{t('login.password')}</label>
              <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} placeholder="••••••" />
            </div>

            {isSignUp && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">{t('login.fullName')}</label>
                  <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputCls} placeholder="Ahmet Yılmaz" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">{t('login.phone')}</label>
                  <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} placeholder="+90 5xx xxx xx xx" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">{t('login.country')}</label>
                    <select value={country} onChange={(e) => setCountry(e.target.value)} className={inputCls}>
                      {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">{t('login.city')}</label>
                    <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} className={inputCls} placeholder="İstanbul" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">{t('login.dob')}</label>
                  <input type="date" required value={dob} onChange={(e) => setDob(e.target.value)} className={inputCls} max={new Date().toISOString().split('T')[0]} />
                </div>
                <label className="flex items-start gap-2 text-xs text-slate-400 cursor-pointer">
                  <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 accent-emerald-400" />
                  <span>{t('login.terms')}</span>
                </label>
              </>
            )}

            <button type="submit" disabled={busy} className="btn-neon w-full py-3 rounded-lg">
              {busy ? t('login.wait') : isSignUp ? t('login.signupBtn') : t('login.signinBtn')}
            </button>
          </form>

          <p className="text-center text-sm text-slate-400 mt-6">
            {isSignUp ? t('login.haveAccount') : t('login.noAccount')}{' '}
            <button onClick={() => { setIsSignUp(!isSignUp); setErr(''); setMsg(''); }} className="text-emerald-400 font-semibold hover:underline">
              {isSignUp ? t('login.goSignin') : t('login.goSignup')}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
