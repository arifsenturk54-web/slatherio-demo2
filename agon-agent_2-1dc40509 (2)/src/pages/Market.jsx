import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiGet, apiSend } from '../lib/api';
import SnakePreview from '../components/SnakePreview';
import { useI18n } from '../lib/i18n';
import { ShoppingBag, Coins, Check, Sparkles } from 'lucide-react';

const RARITY = {
  common: { key: 'market.rarityCommon', color: 'text-slate-300 border-slate-500/30' },
  rare: { key: 'market.rarityRare', color: 'text-cyan-300 border-cyan-500/40' },
  epic: { key: 'market.rarityEpic', color: 'text-purple-300 border-purple-500/40' },
  legendary: { key: 'market.rarityLegendary', color: 'text-amber-300 border-amber-500/40' },
};

export default function Market() {
  const { profile, refreshProfile, setProfile } = useAuth();
  const { t } = useI18n();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');

  const load = async () => {
    try { setItems(await apiGet('/api/market')); }
    catch (e) { setErr(e.message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const buy = async (item) => {
    setErr(''); setMsg(''); setBusy(item.item_key);
    try {
      await apiSend('/api/market', 'POST', { item_key: item.item_key });
      setMsg(`${item.name} ${t('market.bought')}`);
      await refreshProfile(); await load();
    } catch (e) { setErr(e.message); } finally { setBusy(''); }
  };

  const equip = async (item) => {
    setErr(''); setMsg(''); setBusy(item.item_key);
    try {
      const p = await apiSend('/api/profile', 'PUT', { active_skin: item.item_key });
      setProfile(p); setMsg(`${item.name} ${t('market.equippedMsg')}`);
    } catch (e) { setErr(e.message); } finally { setBusy(''); }
  };

  const equipDefault = async () => {
    const p = await apiSend('/api/profile', 'PUT', { active_skin: 'default' });
    setProfile(p); setMsg(t('market.defaultEquipped'));
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-black text-slate-100 flex items-center gap-2"><ShoppingBag className="text-cyan-400" /> {t('market.title')}</h1>
          <p className="text-slate-400 text-sm">{t('market.subtitle')}</p>
        </div>
        <span className="px-4 py-2 rounded-lg bg-amber-400/10 text-amber-300 font-bold flex items-center gap-1"><Coins size={16} /> {Math.floor(profile?.balance_coin ?? 0).toLocaleString()} coin</span>
      </div>

      {msg && <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">{err}</div>}

      <div className="glass rounded-xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SnakePreview color="#39ff8a" color2="#1f9d6b" size={48} />
          <div><div className="font-semibold text-slate-200">{t('market.defaultSkin')}</div><div className="text-xs text-slate-500">{t('market.default')} • {t('market.free')}</div></div>
        </div>
        {profile?.active_skin === 'default'
          ? <span className="text-emerald-400 text-sm font-bold flex items-center gap-1"><Check size={16} /> {t('market.equipped')}</span>
          : <button onClick={equipDefault} className="px-4 py-2 rounded-lg border border-cyan-400/30 text-cyan-300 text-sm hover:bg-cyan-400/10">{t('market.equip')}</button>}
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(6)].map((_, i) => <div key={i} className="glass rounded-2xl h-56 animate-pulse" />)}</div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => {
            const r = RARITY[item.rarity] || RARITY.common;
            const equipped = profile?.active_skin === item.item_key;
            return (
              <div key={item.item_key} className={`glass rounded-2xl p-5 border ${r.color} flex flex-col`}>
                <div className="flex items-start justify-between mb-3">
                  <span className={`text-[10px] font-bold uppercase tracking-widest ${r.color.split(' ')[0]}`}>{t(r.key)}</span>
                  {item.rarity === 'legendary' && <Sparkles size={16} className="text-amber-400" />}
                </div>
                <div className="flex justify-center mb-3"><SnakePreview color={item.color} color2={item.color2 || item.color} size={72} /></div>
                <h3 className="font-display font-bold text-slate-100">{item.name}</h3>
                <p className="text-slate-400 text-xs mb-4 flex-1">{item.description}</p>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 text-amber-300 font-bold"><Coins size={15} /> {item.price_coin.toLocaleString()}</span>
                  {item.owned ? (
                    equipped
                      ? <span className="text-emerald-400 text-sm font-bold flex items-center gap-1"><Check size={16} /> {t('market.equipped')}</span>
                      : <button onClick={() => equip(item)} disabled={busy === item.item_key} className="px-4 py-2 rounded-lg border border-cyan-400/30 text-cyan-300 text-sm hover:bg-cyan-400/10">{t('market.equip')}</button>
                  ) : (
                    <button onClick={() => buy(item)} disabled={busy === item.item_key} className="btn-neon px-4 py-2 rounded-lg text-sm">{busy === item.item_key ? '...' : t('market.buy')}</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
