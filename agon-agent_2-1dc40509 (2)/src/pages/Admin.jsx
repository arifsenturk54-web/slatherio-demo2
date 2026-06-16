import { useEffect, useState } from 'react';
import { apiGet, apiSend } from '../lib/api';
import { Shield, Users, ArrowUpFromLine, ArrowDownToLine, AlertTriangle, ShoppingBag, Settings, KeyRound, Coins, DollarSign, Search } from 'lucide-react';

const TABS = [
  { k: 'stats', label: 'Genel', icon: Shield },
  { k: 'users', label: 'Kullanıcılar', icon: Users },
  { k: 'withdrawals', label: 'Çekimler', icon: ArrowUpFromLine },
  { k: 'deposits', label: 'Yatırmalar', icon: ArrowDownToLine },
  { k: 'anticheat', label: 'Anti-Cheat', icon: AlertTriangle },
  { k: 'market', label: 'Market', icon: ShoppingBag },
  { k: 'settings', label: 'Ayarlar', icon: Settings },
  { k: 'api', label: 'CoinPayments', icon: KeyRound },
];

export default function Admin() {
  const [tab, setTab] = useState('stats');
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const flash = (m, e) => { if (e) { setErr(m); setMsg(''); } else { setMsg(m); setErr(''); } setTimeout(() => { setMsg(''); setErr(''); }, 4000); };

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-black text-slate-100 flex items-center gap-2"><Shield className="text-pink-400" /> Yönetim Paneli</h1>
      {msg && <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">{err}</div>}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t.k} onClick={() => setTab(t.k)} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition ${tab === t.k ? 'bg-pink-500/15 text-pink-300 neon-border' : 'glass text-slate-400 hover:text-slate-200'}`}>
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>
      <div>
        {tab === 'stats' && <Stats />}
        {tab === 'users' && <UsersTab flash={flash} />}
        {tab === 'withdrawals' && <WithdrawalsTab flash={flash} />}
        {tab === 'deposits' && <DepositsTab flash={flash} />}
        {tab === 'anticheat' && <AntiCheatTab />}
        {tab === 'market' && <MarketTab flash={flash} />}
        {tab === 'settings' && <SettingsTab flash={flash} />}
        {tab === 'api' && <ApiTab flash={flash} />}
      </div>
    </div>
  );
}

function Stats() {
  const [s, setS] = useState(null);
  useEffect(() => { apiGet('/api/admin?resource=stats').then(setS).catch(() => {}); }, []);
  if (!s) return <Loading />;
  const cards = [
    { label: 'Toplam Kullanıcı', value: s.users, icon: Users, color: 'text-cyan-400' },
    { label: 'Toplam Oyun', value: s.sessions, icon: Shield, color: 'text-emerald-400' },
    { label: 'Şüpheli Kullanıcı', value: s.flagged_users, icon: AlertTriangle, color: 'text-red-400' },
    { label: 'Toplam Yatırma', value: `$${Number(s.total_deposits).toFixed(2)}`, icon: ArrowDownToLine, color: 'text-emerald-400' },
    { label: 'Bekleyen Çekim', value: `$${Number(s.pending_withdrawals).toFixed(2)}`, icon: ArrowUpFromLine, color: 'text-amber-400' },
  ];
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {cards.map((c, i) => (
        <div key={i} className="glass rounded-2xl p-5">
          <c.icon className={`${c.color} mb-2`} size={24} />
          <div className="text-xs text-slate-400 uppercase font-bold">{c.label}</div>
          <div className="font-display text-2xl font-black text-slate-100">{c.value}</div>
        </div>
      ))}
    </div>
  );
}

function UsersTab({ flash }) {
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null);
  const load = () => apiGet('/api/admin?resource=users').then(setUsers).catch(() => {});
  useEffect(() => { load(); }, []);
  const filtered = users.filter((u) => !q || (u.username || '').toLowerCase().includes(q.toLowerCase()) || (u.email || '').toLowerCase().includes(q.toLowerCase()));

  const save = async (patch) => {
    try { await apiSend('/api/admin', 'POST', { action: 'update_user', user_id: edit.id, patch }); flash('Kullanıcı güncellendi.'); setEdit(null); load(); }
    catch (e) { flash(e.message, true); }
  };
  const adjust = async (coin, real) => {
    try { await apiSend('/api/admin', 'POST', { action: 'adjust_balance', user_id: edit.id, coin, real, note: 'Admin düzeltme' }); flash('Bakiye güncellendi.'); setEdit(null); load(); }
    catch (e) { flash(e.message, true); }
  };

  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex items-center gap-2 mb-4 max-w-sm">
        <Search size={16} className="text-slate-500" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kullanıcı ara..." className="flex-1 px-3 py-2 rounded-lg bg-void2 border border-cyan-500/20 outline-none text-sm" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-slate-400 text-left text-xs uppercase"><th className="py-2 px-2">Kullanıcı</th><th className="px-2">Coin</th><th className="px-2">Bakiye</th><th className="px-2">Bayrak</th><th className="px-2">Durum</th><th className="px-2"></th></tr></thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id} className="border-t border-white/5">
                <td className="py-2.5 px-2"><div className="text-slate-200 font-semibold">{u.username}{u.is_admin && <span className="ml-1 text-[10px] text-pink-400">ADMIN</span>}</div><div className="text-[11px] text-slate-500">{u.email}</div></td>
                <td className="px-2 text-amber-300 font-bold">{Math.floor(u.balance_coin).toLocaleString()}</td>
                <td className="px-2 text-emerald-300 font-bold">${Number(u.balance_real).toFixed(2)}</td>
                <td className="px-2">{u.cheat_flags > 0 ? <span className="text-red-400 font-bold">{u.cheat_flags}</span> : <span className="text-slate-600">0</span>}</td>
                <td className="px-2">{u.is_banned ? <span className="text-red-400">Engelli</span> : <span className="text-emerald-400">Aktif</span>}</td>
                <td className="px-2"><button onClick={() => setEdit(u)} className="text-cyan-400 hover:underline text-xs">Düzenle</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {edit && <EditUserModal user={edit} onClose={() => setEdit(null)} onSave={save} onAdjust={adjust} />}
    </div>
  );
}

function EditUserModal({ user, onClose, onSave, onAdjust }) {
  const [username, setUsername] = useState(user.username || '');
  const [coin, setCoin] = useState('');
  const [real, setReal] = useState('');
  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div className="glass rounded-2xl p-6 max-w-md w-full neon-border" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-display font-bold text-lg text-slate-100 mb-4">{user.username} düzenle</h3>
        {user.details && (
          <div className="mb-4 p-3 rounded-lg bg-void2 border border-white/5 text-xs space-y-1">
            <div className="text-slate-400 uppercase font-bold text-[10px] mb-1">Kişisel Bilgiler</div>
            {user.details.full_name && <div className="text-slate-300">Ad Soyad: <span className="text-slate-100">{user.details.full_name}</span></div>}
            {user.details.phone && <div className="text-slate-300">Telefon: <span className="text-slate-100">{user.details.phone}</span></div>}
            {(user.details.city || user.details.country) && <div className="text-slate-300">Konum: <span className="text-slate-100">{[user.details.city, user.details.country].filter(Boolean).join(', ')}</span></div>}
            {user.details.date_of_birth && <div className="text-slate-300">Doğum: <span className="text-slate-100">{user.details.date_of_birth}</span></div>}
            {user.email && <div className="text-slate-300">E-posta: <span className="text-slate-100">{user.email}</span></div>}
          </div>
        )}
        <label className="block text-xs font-semibold text-slate-400 mb-1 uppercase">Kullanıcı Adı</label>
        <input value={username} onChange={(e) => setUsername(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-void2 border border-cyan-500/20 outline-none mb-3 text-sm" />
        <div className="grid grid-cols-2 gap-2 mb-4">
          <button onClick={() => onSave({ is_banned: !user.is_banned })} className={`py-2 rounded-lg text-sm font-semibold ${user.is_banned ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'}`}>{user.is_banned ? 'Engeli Kaldır' : 'Engelle'}</button>
          <button onClick={() => onSave({ is_admin: !user.is_admin })} className="py-2 rounded-lg text-sm font-semibold bg-pink-500/15 text-pink-300">{user.is_admin ? 'Admin Kaldır' : 'Admin Yap'}</button>
        </div>
        <div className="border-t border-white/10 pt-4 mb-4">
          <p className="text-xs text-slate-400 uppercase font-bold mb-2">Bakiye Ekle/Çıkar (negatif olabilir)</p>
          <div className="grid grid-cols-2 gap-2 mb-2">
            <div className="flex items-center gap-1"><Coins size={14} className="text-amber-400" /><input type="number" value={coin} onChange={(e) => setCoin(e.target.value)} placeholder="Coin" className="w-full px-2 py-2 rounded-lg bg-void2 border border-cyan-500/20 outline-none text-sm" /></div>
            <div className="flex items-center gap-1"><DollarSign size={14} className="text-emerald-400" /><input type="number" value={real} onChange={(e) => setReal(e.target.value)} placeholder="USD" className="w-full px-2 py-2 rounded-lg bg-void2 border border-cyan-500/20 outline-none text-sm" /></div>
          </div>
          <button onClick={() => onAdjust(Number(coin) || 0, Number(real) || 0)} className="btn-neon w-full py-2 rounded-lg text-sm">Bakiye Uygula</button>
        </div>
        <div className="flex gap-2">
          <button onClick={() => onSave({ username })} className="btn-neon flex-1 py-2 rounded-lg text-sm">Kaydet</button>
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-white/15 text-slate-300 text-sm">Kapat</button>
        </div>
      </div>
    </div>
  );
}

function WithdrawalsTab({ flash }) {
  const [list, setList] = useState([]);
  const [txid, setTxid] = useState({});
  const load = () => apiGet('/api/admin?resource=withdrawals').then(setList).catch(() => {});
  useEffect(() => { load(); }, []);
  const process = async (id, approve) => {
    try { await apiSend('/api/admin', 'POST', { action: 'process_withdrawal', withdrawal_id: id, approve, txid: txid[id] }); flash(approve ? 'Çekim onaylandı.' : 'Çekim reddedildi, iade yapıldı.'); load(); }
    catch (e) { flash(e.message, true); }
  };
  return (
    <div className="glass rounded-2xl p-4 space-y-2">
      {list.length === 0 && <p className="text-slate-500 text-sm p-4">Çekim talebi yok.</p>}
      {list.map((w) => (
        <div key={w.id} className="flex items-center justify-between gap-3 flex-wrap py-3 px-3 rounded-lg bg-white/[0.02] border border-white/5">
          <div>
            <div className="text-slate-200 font-semibold">{w.user?.username || 'Kullanıcı'} — <span className="text-emerald-300">${Number(w.amount_usd).toFixed(2)}</span> {w.currency}</div>
            <div className="text-[11px] text-slate-500 break-all">{w.address}</div>
          </div>
          {w.status === 'pending' ? (
            <div className="flex items-center gap-2">
              <input value={txid[w.id] || ''} onChange={(e) => setTxid({ ...txid, [w.id]: e.target.value })} placeholder="TX ID (ops.)" className="px-2 py-1.5 rounded bg-void2 border border-cyan-500/20 outline-none text-xs w-32" />
              <button onClick={() => process(w.id, true)} className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs font-bold">Onayla</button>
              <button onClick={() => process(w.id, false)} className="px-3 py-1.5 rounded-lg bg-red-500/15 text-red-300 text-xs font-bold">Reddet</button>
            </div>
          ) : <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${w.status === 'completed' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-red-400/10 text-red-300'}`}>{w.status === 'completed' ? 'Ödendi' : 'Reddedildi'}</span>}
        </div>
      ))}
    </div>
  );
}

function DepositsTab({ flash }) {
  const [list, setList] = useState([]);
  const load = () => apiGet('/api/admin?resource=deposits').then(setList).catch(() => {});
  useEffect(() => { load(); }, []);
  const approve = async (id) => {
    try { await apiSend('/api/admin', 'POST', { action: 'approve_deposit', deposit_id: id }); flash('Yatırma onaylandı, bakiye eklendi.'); load(); }
    catch (e) { flash(e.message, true); }
  };
  return (
    <div className="glass rounded-2xl p-4 space-y-2">
      {list.length === 0 && <p className="text-slate-500 text-sm p-4">Yatırma kaydı yok.</p>}
      {list.map((d) => (
        <div key={d.id} className="flex items-center justify-between gap-3 flex-wrap py-3 px-3 rounded-lg bg-white/[0.02] border border-white/5">
          <div>
            <div className="text-slate-200 font-semibold">{d.user?.username || 'Kullanıcı'} — <span className="text-emerald-300">${Number(d.amount_usd).toFixed(2)}</span> {d.currency}</div>
            <div className="text-[11px] text-slate-500">{new Date(d.created_at).toLocaleString('tr-TR')} {d.cp_txn_id ? `• ${d.cp_txn_id}` : ''}</div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${d.status === 'completed' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-amber-400/10 text-amber-300'}`}>{d.status}</span>
            {d.status !== 'completed' && <button onClick={() => approve(d.id)} className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs font-bold">Manuel Onayla</button>}
          </div>
        </div>
      ))}
    </div>
  );
}

function AntiCheatTab() {
  const [list, setList] = useState([]);
  useEffect(() => { apiGet('/api/admin?resource=anticheat').then(setList).catch(() => {}); }, []);
  return (
    <div className="glass rounded-2xl p-4 space-y-2">
      {list.length === 0 && <p className="text-slate-500 text-sm p-4">Hiç şüpheli aktivite tespit edilmedi. 🎉</p>}
      {list.map((a) => (
        <div key={a.id} className="py-3 px-3 rounded-lg bg-red-500/[0.04] border border-red-500/20">
          <div className="flex items-center justify-between mb-1">
            <span className="text-slate-200 font-semibold flex items-center gap-2"><AlertTriangle size={14} className="text-red-400" /> {a.user?.username || 'Kullanıcı'}</span>
            <span className="text-[11px] text-slate-500">{new Date(a.created_at).toLocaleString('tr-TR')}</span>
          </div>
          <p className="text-xs text-red-300">{a.reason}</p>
          <p className="text-[11px] text-slate-500 mt-1">Bildirilen: {a.reported_food} yem → Kabul: {a.accepted_food} yem • Süre: {(a.duration_ms / 1000).toFixed(1)}sn</p>
        </div>
      ))}
    </div>
  );
}

function MarketTab({ flash }) {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const load = () => apiGet('/api/admin?resource=market').then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);
  const blank = { item_key: '', name: '', description: '', price_coin: 1000, color: '#39ff8a', color2: '#1f9d6b', pattern: 'solid', rarity: 'common', active: true };
  const save = async (item) => {
    try { await apiSend('/api/admin', 'POST', { action: 'save_market_item', item }); flash('Ürün kaydedildi.'); setEditing(null); load(); }
    catch (e) { flash(e.message, true); }
  };
  return (
    <div className="space-y-4">
      <button onClick={() => setEditing(blank)} className="btn-neon px-4 py-2 rounded-lg text-sm">+ Yeni Ürün</button>
      <div className="glass rounded-2xl p-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-slate-400 text-left text-xs uppercase"><th className="py-2 px-2">Renk</th><th className="px-2">Anahtar</th><th className="px-2">Ad</th><th className="px-2">Fiyat</th><th className="px-2">Nadirlik</th><th className="px-2">Aktif</th><th></th></tr></thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id} className="border-t border-white/5">
                <td className="py-2 px-2"><div className="w-6 h-6 rounded-full" style={{ background: `linear-gradient(135deg, ${it.color}, ${it.color2 || it.color})` }} /></td>
                <td className="px-2 text-slate-400 font-mono text-xs">{it.item_key}</td>
                <td className="px-2 text-slate-200">{it.name}</td>
                <td className="px-2 text-amber-300">{it.price_coin}</td>
                <td className="px-2 text-slate-300">{it.rarity}</td>
                <td className="px-2">{it.active ? <span className="text-emerald-400">✓</span> : <span className="text-red-400">✗</span>}</td>
                <td className="px-2"><button onClick={() => setEditing(it)} className="text-cyan-400 text-xs hover:underline">Düzenle</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <MarketModal item={editing} onClose={() => setEditing(null)} onSave={save} />}
    </div>
  );
}

function MarketModal({ item, onClose, onSave }) {
  const [f, setF] = useState(item);
  const set = (k, v) => setF({ ...f, [k]: v });
  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div className="glass rounded-2xl p-6 max-w-md w-full neon-border max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-display font-bold text-lg text-slate-100 mb-4">{item.id ? 'Ürün Düzenle' : 'Yeni Ürün'}</h3>
        <div className="space-y-3 text-sm">
          {!item.id && <Field label="Anahtar (item_key)" value={f.item_key} onChange={(v) => set('item_key', v.replace(/[^a-z0-9_]/gi, '_').toLowerCase())} />}
          <Field label="Ad" value={f.name} onChange={(v) => set('name', v)} />
          <Field label="Açıklama" value={f.description} onChange={(v) => set('description', v)} />
          <Field label="Fiyat (coin)" type="number" value={f.price_coin} onChange={(v) => set('price_coin', Number(v))} />
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs text-slate-400 mb-1">Ana Renk</label><input type="color" value={f.color} onChange={(e) => set('color', e.target.value)} className="w-full h-10 rounded bg-void2" /></div>
            <div><label className="block text-xs text-slate-400 mb-1">İkincil Renk</label><input type="color" value={f.color2} onChange={(e) => set('color2', e.target.value)} className="w-full h-10 rounded bg-void2" /></div>
          </div>
          <div><label className="block text-xs text-slate-400 mb-1">Nadirlik</label>
            <select value={f.rarity} onChange={(e) => set('rarity', e.target.value)} className="w-full px-3 py-2 rounded-lg bg-void2 border border-cyan-500/20 outline-none">
              <option value="common">Sıradan</option><option value="rare">Nadir</option><option value="epic">Epik</option><option value="legendary">Efsanevi</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-slate-300"><input type="checkbox" checked={f.active} onChange={(e) => set('active', e.target.checked)} /> Aktif (markette görünür)</label>
        </div>
        <div className="flex gap-2 mt-5">
          <button onClick={() => onSave(f)} disabled={!f.item_key || !f.name} className="btn-neon flex-1 py-2 rounded-lg text-sm">Kaydet</button>
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-white/15 text-slate-300 text-sm">Kapat</button>
        </div>
      </div>
    </div>
  );
}

function SettingsTab({ flash }) {
  const [s, setS] = useState(null);
  useEffect(() => { apiGet('/api/admin?resource=settings').then(setS).catch(() => {}); }, []);
  if (!s) return <Loading />;
  const fields = [
    { k: 'entry_fee_coin', label: 'Oyun Giriş Ücreti (coin)' },
    { k: 'coin_per_food', label: 'Yem Başına Coin' },
    { k: 'boost_food_cost_per_sec', label: 'Hızlanma Maliyeti (yem/sn)' },
    { k: 'coin_per_usd', label: 'Kur (coin = $1)' },
    { k: 'min_convert_coin', label: 'Min. Coin → $ Dönüşümü' },
    { k: 'min_real_to_coin_usd', label: 'Min. $ → Coin Dönüşümü ($)' },
    { k: 'min_withdraw_usd', label: 'Min. Çekim ($)' },
    { k: 'max_food_per_second', label: 'Anti-Cheat: Max Yem/sn' },
    { k: 'max_food_per_session', label: 'Anti-Cheat: Max Yem/Oyun' },
    { k: 'bot_count', label: 'Bot (Sahte Oyuncu) Sayısı' },
  ];
  const save = async () => {
    try { await apiSend('/api/admin', 'POST', { action: 'save_settings', settings: s }); flash('Ayarlar kaydedildi.'); }
    catch (e) { flash(e.message, true); }
  };
  const aggro = Number(s.bot_aggression ?? 0.5);
  const aggroLabel = aggro < 0.25 ? 'Pasif (sadece yem yer)' : aggro < 0.55 ? 'Dengeli' : aggro < 0.8 ? 'Saldırgan' : 'Çok Saldırgan (avlanır)';
  return (
    <div className="glass rounded-2xl p-6 max-w-lg space-y-3">
      <div className="p-4 rounded-xl bg-pink-500/[0.05] border border-pink-500/20">
        <label className="block text-xs font-semibold text-pink-300 mb-2 uppercase tracking-wide">Bot Saldırganlık Seviyesi: <span className="text-pink-200">{aggroLabel}</span> ({aggro.toFixed(2)})</label>
        <input type="range" min="0" max="1" step="0.05" value={aggro} onChange={(e) => setS({ ...s, bot_aggression: e.target.value })} className="w-full accent-pink-400" />
        <div className="flex justify-between text-[10px] text-slate-500 mt-1"><span>Pasif</span><span>Dengeli</span><span>Çok Saldırgan</span></div>
        <p className="text-[11px] text-slate-400 mt-2">Saldırgan botlar oyuncuyu aktif olarak avlar, önünü kesmeye çalışır ve hızlanır. Düşük değerde sadece yem toplarlar.</p>
      </div>
      {fields.map((f) => (
        <div key={f.k}>
          <label className="block text-xs font-semibold text-slate-400 mb-1 uppercase">{f.label}</label>
          <input type="number" value={s[f.k] ?? ''} onChange={(e) => setS({ ...s, [f.k]: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-void2 border border-cyan-500/20 outline-none text-sm" />
        </div>
      ))}
      <button onClick={save} className="btn-neon px-6 py-2.5 rounded-lg text-sm mt-2">Kaydet</button>
    </div>
  );
}

function ApiTab({ flash }) {
  const [s, setS] = useState(null);
  useEffect(() => { apiGet('/api/admin?resource=settings').then(setS).catch(() => {}); }, []);
  if (!s) return <Loading />;
  const fields = [
    { k: 'cp_public_key', label: 'CoinPayments Public Key' },
    { k: 'cp_private_key', label: 'CoinPayments Private Key', secret: true },
    { k: 'cp_merchant_id', label: 'Merchant ID (IPN doğrulama)' },
    { k: 'cp_ipn_secret', label: 'IPN Secret', secret: true },
    { k: 'cp_merchant_email', label: 'Merchant E-posta' },
  ];
  const save = async () => {
    const payload = {}; fields.forEach((f) => { payload[f.k] = s[f.k] || ''; });
    try { await apiSend('/api/admin', 'POST', { action: 'save_settings', settings: payload }); flash('API bilgileri kaydedildi.'); }
    catch (e) { flash(e.message, true); }
  };
  return (
    <div className="glass rounded-2xl p-6 max-w-lg space-y-3">
      <div className="p-3 rounded-lg bg-cyan-400/5 border border-cyan-500/20 text-xs text-cyan-200 mb-2">
        Bu bilgiler CoinPayments kontrol panelinizden alınır. IPN URL olarak hesabınıza <code className="text-emerald-300">/api/coinpayments-ipn</code> adresini girin. Ödeme onaylanınca üye bakiyesi otomatik artar.
      </div>
      {fields.map((f) => (
        <div key={f.k}>
          <label className="block text-xs font-semibold text-slate-400 mb-1 uppercase">{f.label}</label>
          <input type={f.secret ? 'password' : 'text'} value={s[f.k] ?? ''} onChange={(e) => setS({ ...s, [f.k]: e.target.value })} placeholder="..." className="w-full px-3 py-2 rounded-lg bg-void2 border border-cyan-500/20 outline-none text-sm font-mono" />
        </div>
      ))}
      <button onClick={save} className="btn-neon px-6 py-2.5 rounded-lg text-sm mt-2">API Bilgilerini Kaydet</button>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text' }) {
  return (
    <div>
      <label className="block text-xs text-slate-400 mb-1">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-void2 border border-cyan-500/20 outline-none" />
    </div>
  );
}

function Loading() { return <div className="glass rounded-2xl p-8 text-center text-slate-500 animate-pulse">Yükleniyor...</div>; }
