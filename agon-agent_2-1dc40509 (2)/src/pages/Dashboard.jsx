import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { apiGet } from '../lib/api';
import { Coins, DollarSign, Gamepad2, Trophy, ShoppingBag, Wallet, Crown } from 'lucide-react';
import { useI18n } from '../lib/i18n';

export default function Dashboard() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const [board, setBoard] = useState([]);
  const [tx, setTx] = useState([]);
  const [econ, setEcon] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [b, t, e] = await Promise.all([
          apiGet('/api/leaderboard'),
          apiGet('/api/transactions'),
          apiGet('/api/economy'),
        ]);
        setBoard(b); setTx(t.slice(0, 8)); setEcon(e);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-black text-slate-100">{t('dash.welcome')}, <span className="text-emerald-400 neon-text">{profile?.username}</span></h1>
        <p className="text-slate-400">{t('dash.subtitle')}</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 text-amber-300 mb-2"><Coins size={18} /><span className="text-xs font-bold uppercase tracking-wide">{t('dash.gameCoin')}</span></div>
          <div className="font-display text-3xl font-black text-slate-100">{Math.floor(profile?.balance_coin ?? 0).toLocaleString()}</div>
        </div>
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 text-emerald-300 mb-2"><DollarSign size={18} /><span className="text-xs font-bold uppercase tracking-wide">{t('dash.realBalance')}</span></div>
          <div className="font-display text-3xl font-black text-slate-100">${Number(profile?.balance_real ?? 0).toFixed(2)}</div>
        </div>
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 text-cyan-300 mb-2"><Gamepad2 size={18} /><span className="text-xs font-bold uppercase tracking-wide">Giriş Ücreti</span></div>
          <div className="font-display text-3xl font-black text-slate-100">{econ?.entry_fee_coin ?? '...'}<span className="text-sm text-slate-500"> coin</span></div>
        </div>
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 text-pink-300 mb-2"><Coins size={18} /><span className="text-xs font-bold uppercase tracking-wide">Yem Başı</span></div>
          <div className="font-display text-3xl font-black text-slate-100">+{econ?.coin_per_food ?? '...'}<span className="text-sm text-slate-500"> coin</span></div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Link to="/play" className="glass rounded-2xl p-6 hover:neon-border transition group">
          <Gamepad2 className="text-emerald-400 mb-3 group-hover:scale-110 transition" size={30} />
          <h3 className="font-display font-bold text-lg text-slate-100">{t('dash.play')}</h3>
          <p className="text-slate-400 text-sm">{t('dash.playDesc')}</p>
        </Link>
        <Link to="/market" className="glass rounded-2xl p-6 hover:neon-border transition group">
          <ShoppingBag className="text-cyan-400 mb-3 group-hover:scale-110 transition" size={30} />
          <h3 className="font-display font-bold text-lg text-slate-100">{t('dash.market')}</h3>
          <p className="text-slate-400 text-sm">{t('dash.marketDesc')}</p>
        </Link>
        <Link to="/wallet" className="glass rounded-2xl p-6 hover:neon-border transition group">
          <Wallet className="text-pink-400 mb-3 group-hover:scale-110 transition" size={30} />
          <h3 className="font-display font-bold text-lg text-slate-100">{t('dash.wallet')}</h3>
          <p className="text-slate-400 text-sm">{t('dash.walletDesc')}</p>
        </Link>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="glass rounded-2xl p-6">
          <h3 className="font-display font-bold text-lg text-slate-100 mb-4 flex items-center gap-2"><Trophy className="text-amber-400" size={20} /> {t('dash.leaderboard')}</h3>
          {loading ? <Skel /> : board.length === 0 ? <p className="text-slate-500 text-sm">{t('dash.noData')}</p> : (
            <div className="space-y-2">
              {board.slice(0, 8).map((u, i) => (
                <div key={u.user_id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-white/[0.02]">
                  <div className="flex items-center gap-3">
                    <span className={`font-display font-black w-6 ${i === 0 ? 'text-amber-400' : i === 1 ? 'text-slate-300' : i === 2 ? 'text-orange-400' : 'text-slate-600'}`}>{i + 1}</span>
                    <span className="text-slate-200 font-semibold flex items-center gap-1">{i === 0 && <Crown size={14} className="text-amber-400" />}{u.username}</span>
                  </div>
                  <span className="text-emerald-400 font-bold">{u.total_coins.toLocaleString()} coin</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="glass rounded-2xl p-6">
          <h3 className="font-display font-bold text-lg text-slate-100 mb-4">{t('dash.recentTx')}</h3>
          {loading ? <Skel /> : tx.length === 0 ? <p className="text-slate-500 text-sm">{t('dash.noTx')}</p> : (
            <div className="space-y-2">
              {tx.map((txItem) => (
                <div key={txItem.id} className="flex items-center justify-between py-2 text-sm border-b border-white/5 last:border-0">
                  <span className="text-slate-300">{txItem.note || txItem.type}</span>
                  <span className={`font-bold ${(txItem.amount_coin > 0 || txItem.amount_real > 0) ? 'text-emerald-400' : 'text-red-400'}`}>
                    {txItem.amount_coin !== 0 ? `${txItem.amount_coin > 0 ? '+' : ''}${txItem.amount_coin} c` : `${txItem.amount_real > 0 ? '+' : ''}$${Number(txItem.amount_real).toFixed(2)}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Skel() {
  return <div className="space-y-2">{[...Array(4)].map((_, i) => <div key={i} className="h-9 rounded-lg bg-white/5 animate-pulse" />)}</div>;
}
