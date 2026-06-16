import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiGet, apiSend } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { Coins, DollarSign, ArrowRightLeft, ArrowDownToLine, ArrowUpFromLine, Copy, Check } from 'lucide-react';

const CURRENCIES = ['USDT.TRC20', 'USDT.ERC20', 'BTC', 'ETH', 'LTC', 'TRX', 'BNB.BSC'];

export default function Wallet() {
  const { profile, refreshProfile } = useAuth();
  const { t: tr, lang } = useI18n();
  const locale = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', ru: 'ru-RU' }[lang] || 'tr-TR';
  const [econ, setEcon] = useState(null);
  const [tx, setTx] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('convert');
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // forms
  const [convertAmt, setConvertAmt] = useState('');
  const [convertDir, setConvertDir] = useState('coin_to_real'); // or real_to_coin
  const [depAmt, setDepAmt] = useState('20');
  const [depCur, setDepCur] = useState('USDT.TRC20');
  const [depResult, setDepResult] = useState(null);
  const [wdAmt, setWdAmt] = useState('');
  const [wdCur, setWdCur] = useState('USDT.TRC20');
  const [wdAddr, setWdAddr] = useState('');

  const load = async () => {
    try {
      const [e, t, d, w] = await Promise.all([
        apiGet('/api/economy'), apiGet('/api/transactions'), apiGet('/api/deposit'), apiGet('/api/withdrawals'),
      ]);
      setEcon(e); setTx(t); setDeposits(d); setWithdrawals(w);
    } catch (e) { setErr(e.message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const flash = (m, isErr) => { if (isErr) { setErr(m); setMsg(''); } else { setMsg(m); setErr(''); } setTimeout(() => { setMsg(''); setErr(''); }, 5000); };

  const convert = async () => {
    setBusy(true);
    try {
      if (convertDir === 'coin_to_real') {
        const r = await apiSend('/api/economy', 'POST', { direction: 'coin_to_real', coin_amount: Number(convertAmt) });
        flash(`${r.coins.toLocaleString()} coin → $${r.usd.toFixed(2)} ${tr('wallet.convertedMsg')}`);
      } else {
        const r = await apiSend('/api/economy', 'POST', { direction: 'real_to_coin', usd_amount: Number(convertAmt) });
        flash(`$${r.usd.toFixed(2)} → ${r.coins.toLocaleString()} coin ${tr('wallet.convertedMsg')}`);
      }
      setConvertAmt(''); await refreshProfile(); await load();
    }
    catch (e) { flash(e.message, true); } finally { setBusy(false); }
  };

  const deposit = async () => {
    setBusy(true); setDepResult(null);
    try {
      const r = await apiSend('/api/deposit', 'POST', { amount_usd: Number(depAmt), currency: depCur });
      if (r.configured === false) flash(r.message, true);
      else { setDepResult(r); flash(tr('wallet.depositCreated')); }
      await load();
    } catch (e) { flash(e.message, true); } finally { setBusy(false); }
  };

  const withdraw = async () => {
    setBusy(true);
    try { await apiSend('/api/withdrawals', 'POST', { amount_usd: Number(wdAmt), currency: wdCur, address: wdAddr }); flash(tr('wallet.withdrawCreated')); setWdAmt(''); setWdAddr(''); await refreshProfile(); await load(); }
    catch (e) { flash(e.message, true); } finally { setBusy(false); }
  };

  const copy = (t) => { navigator.clipboard.writeText(t); setCopied(true); setTimeout(() => setCopied(false), 1500); };

  const tabs = [
    { k: 'convert', label: tr('wallet.tabConvert'), icon: ArrowRightLeft },
    { k: 'deposit', label: tr('wallet.tabDeposit'), icon: ArrowDownToLine },
    { k: 'withdraw', label: tr('wallet.tabWithdraw'), icon: ArrowUpFromLine },
  ];

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-black text-slate-100 flex items-center gap-2"><DollarSign className="text-emerald-400" /> {tr('wallet.title')}</h1>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="glass rounded-2xl p-5 flex items-center justify-between">
          <div><div className="text-xs text-amber-300 font-bold uppercase">{tr('wallet.gameCoin')}</div><div className="font-display text-3xl font-black">{Math.floor(profile?.balance_coin ?? 0).toLocaleString()}</div></div>
          <Coins className="text-amber-400" size={36} />
        </div>
        <div className="glass rounded-2xl p-5 flex items-center justify-between">
          <div><div className="text-xs text-emerald-300 font-bold uppercase">{tr('wallet.realBalance')}</div><div className="font-display text-3xl font-black">${Number(profile?.balance_real ?? 0).toFixed(2)}</div></div>
          <DollarSign className="text-emerald-400" size={36} />
        </div>
      </div>

      {msg && <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">{err}</div>}

      <div className="glass rounded-2xl overflow-hidden">
        <div className="flex border-b border-white/10">
          {tabs.map((t) => (
            <button key={t.k} onClick={() => setTab(t.k)} className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition ${tab === t.k ? 'bg-emerald-400/10 text-emerald-300' : 'text-slate-400 hover:bg-white/5'}`}>
              <t.icon size={16} /> {t.label}
            </button>
          ))}
        </div>
        <div className="p-6">
          {tab === 'convert' && (
            <div className="max-w-md">
              <div className="flex gap-2 mb-5 p-1 rounded-xl bg-void2 border border-white/5">
                <button onClick={() => { setConvertDir('coin_to_real'); setConvertAmt(''); }} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${convertDir === 'coin_to_real' ? 'bg-emerald-400/15 text-emerald-300' : 'text-slate-400 hover:text-slate-200'}`}>
                  {tr('wallet.coinToReal')}
                </button>
                <button onClick={() => { setConvertDir('real_to_coin'); setConvertAmt(''); }} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${convertDir === 'real_to_coin' ? 'bg-amber-400/15 text-amber-300' : 'text-slate-400 hover:text-slate-200'}`}>
                  {tr('wallet.realToCoin')}
                </button>
              </div>

              {convertDir === 'coin_to_real' ? (
                <>
                  <p className="text-slate-400 text-sm mb-4">{tr('wallet.rate')}: <span className="text-emerald-300 font-bold">{econ?.coin_per_usd ?? '...'} coin = $1</span> • {tr('wallet.min')}: {econ?.min_convert_coin ?? '...'} coin</p>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase">{tr('wallet.coinToConvert')}</label>
                  <input type="number" value={convertAmt} onChange={(e) => setConvertAmt(e.target.value)} placeholder="5000" className="w-full px-4 py-3 rounded-lg bg-void2 border border-cyan-500/20 focus:border-emerald-400/60 outline-none mb-2" />
                  {convertAmt > 0 && econ && <p className="text-sm text-slate-400 mb-4">{tr('wallet.youGet')}: <span className="text-emerald-400 font-bold">${(Number(convertAmt) / econ.coin_per_usd).toFixed(2)}</span></p>}
                  <button onClick={convert} disabled={busy || !convertAmt} className="btn-neon px-6 py-3 rounded-lg">{tr('wallet.convert')}</button>
                </>
              ) : (
                <>
                  <p className="text-slate-400 text-sm mb-4">{tr('wallet.rate')}: <span className="text-amber-300 font-bold">$1 = {econ?.coin_per_usd ?? '...'} coin</span> • {tr('wallet.min')}: ${econ?.min_real_to_coin_usd ?? '...'}</p>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase">{tr('wallet.amountToConvert')}</label>
                  <input type="number" step="0.01" value={convertAmt} onChange={(e) => setConvertAmt(e.target.value)} placeholder="5.00" className="w-full px-4 py-3 rounded-lg bg-void2 border border-cyan-500/20 focus:border-amber-400/60 outline-none mb-2" />
                  {convertAmt > 0 && econ && <p className="text-sm text-slate-400 mb-4">{tr('wallet.youGet')}: <span className="text-amber-400 font-bold">{Math.floor(Number(convertAmt) * econ.coin_per_usd).toLocaleString()} coin</span></p>}
                  <button onClick={convert} disabled={busy || !convertAmt} className="btn-neon px-6 py-3 rounded-lg">{tr('wallet.convert')}</button>
                </>
              )}
            </div>
          )}

          {tab === 'deposit' && (
            <div className="max-w-md">
              <p className="text-slate-400 text-sm mb-4">{tr('wallet.depositInfo')}</p>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase">{tr('wallet.amountUsd')}</label>
                  <input type="number" value={depAmt} onChange={(e) => setDepAmt(e.target.value)} className="w-full px-4 py-3 rounded-lg bg-void2 border border-cyan-500/20 focus:border-emerald-400/60 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase">{tr('wallet.currency')}</label>
                  <select value={depCur} onChange={(e) => setDepCur(e.target.value)} className="w-full px-4 py-3 rounded-lg bg-void2 border border-cyan-500/20 focus:border-emerald-400/60 outline-none">
                    {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <button onClick={deposit} disabled={busy} className="btn-neon px-6 py-3 rounded-lg">{tr('wallet.createPayment')}</button>
              {depResult && (
                <div className="mt-5 p-4 rounded-xl bg-void2 border border-emerald-500/30">
                  <p className="text-xs text-slate-400 mb-1">{tr('wallet.sendExactly')} <span className="text-emerald-300 font-bold">{depResult.amount} {depCur}</span></p>
                  <div className="flex items-center gap-2 mb-3">
                    <code className="flex-1 text-xs text-cyan-300 bg-black/40 px-3 py-2 rounded break-all">{depResult.address}</code>
                    <button onClick={() => copy(depResult.address)} className="p-2 rounded bg-white/5 hover:bg-white/10">{copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}</button>
                  </div>
                  {depResult.qrcode_url && <img src={depResult.qrcode_url} alt="QR" className="w-32 h-32 rounded-lg bg-white p-1 mb-2" />}
                  {depResult.checkout_url && <a href={depResult.checkout_url} target="_blank" rel="noreferrer" className="text-cyan-400 text-sm hover:underline">{tr('wallet.openCheckout')}</a>}
                </div>
              )}
            </div>
          )}

          {tab === 'withdraw' && (
            <div className="max-w-md">
              <p className="text-slate-400 text-sm mb-4">{tr('wallet.withdrawInfo')} {tr('wallet.min')}: <span className="text-emerald-300 font-bold">${econ?.min_withdraw_usd ?? '...'}</span></p>
              <div className="space-y-3 mb-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase">{tr('wallet.amountUsd')}</label>
                    <input type="number" value={wdAmt} onChange={(e) => setWdAmt(e.target.value)} className="w-full px-4 py-3 rounded-lg bg-void2 border border-cyan-500/20 focus:border-emerald-400/60 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase">{tr('wallet.currency')}</label>
                    <select value={wdCur} onChange={(e) => setWdCur(e.target.value)} className="w-full px-4 py-3 rounded-lg bg-void2 border border-cyan-500/20 focus:border-emerald-400/60 outline-none">
                      {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase">{tr('wallet.walletAddress')}</label>
                  <input value={wdAddr} onChange={(e) => setWdAddr(e.target.value)} placeholder={tr('wallet.pasteAddress')} className="w-full px-4 py-3 rounded-lg bg-void2 border border-cyan-500/20 focus:border-emerald-400/60 outline-none" />
                </div>
              </div>
              <button onClick={withdraw} disabled={busy || !wdAmt || !wdAddr} className="btn-neon px-6 py-3 rounded-lg">{tr('wallet.requestWithdraw')}</button>

              {withdrawals.length > 0 && (
                <div className="mt-6">
                  <h4 className="text-sm font-semibold text-slate-300 mb-2">{tr('wallet.withdrawRequests')}</h4>
                  <div className="space-y-2">
                    {withdrawals.map((w) => (
                      <div key={w.id} className="flex items-center justify-between text-sm py-2 px-3 rounded-lg bg-white/[0.02]">
                        <span>${Number(w.amount_usd).toFixed(2)} • {w.currency}</span>
                        <StatusPill status={w.status} tr={tr} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <h3 className="font-display font-bold text-lg text-slate-100 mb-4">{tr('wallet.txHistory')}</h3>
        {loading ? <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-8 rounded bg-white/5 animate-pulse" />)}</div>
          : tx.length === 0 ? <p className="text-slate-500 text-sm">{tr('wallet.noTx')}</p> : (
          <div className="space-y-1 max-h-80 overflow-y-auto">
            {tx.map((t) => (
              <div key={t.id} className="flex items-center justify-between py-2 px-2 text-sm border-b border-white/5 last:border-0">
                <div><div className="text-slate-200">{t.note || t.type}</div><div className="text-[11px] text-slate-500">{new Date(t.created_at).toLocaleString(locale)}</div></div>
                <div className="text-right">
                  {t.amount_coin !== 0 && <div className={`font-bold ${t.amount_coin > 0 ? 'text-emerald-400' : 'text-red-400'}`}>{t.amount_coin > 0 ? '+' : ''}{t.amount_coin} c</div>}
                  {Number(t.amount_real) !== 0 && <div className={`font-bold ${t.amount_real > 0 ? 'text-emerald-400' : 'text-red-400'}`}>{t.amount_real > 0 ? '+' : ''}${Number(t.amount_real).toFixed(2)}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatusPill({ status, tr }) {
  const map = {
    pending: 'bg-amber-400/10 text-amber-300', completed: 'bg-emerald-400/10 text-emerald-300',
    rejected: 'bg-red-400/10 text-red-300', processing: 'bg-cyan-400/10 text-cyan-300',
    created: 'bg-slate-400/10 text-slate-300', cancelled: 'bg-red-400/10 text-red-300', unconfigured: 'bg-slate-400/10 text-slate-300', error: 'bg-red-400/10 text-red-300',
  };
  const keys = { pending: 'wallet.stPending', completed: 'wallet.stCompleted', rejected: 'wallet.stRejected', processing: 'wallet.stProcessing', created: 'wallet.stCreated', cancelled: 'wallet.stCancelled', unconfigured: 'wallet.stUnconfigured', error: 'wallet.stError' };
  return <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${map[status] || 'bg-slate-400/10 text-slate-300'}`}>{keys[status] ? tr(keys[status]) : status}</span>;
}
