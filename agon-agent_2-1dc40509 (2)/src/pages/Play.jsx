import { useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiGet, apiSend } from '../lib/api';
import supabase from '../lib/supabase';
import { createGame } from '../lib/snakeGame';
import { skinStyle } from '../lib/skins';
import { useI18n } from '../lib/i18n';
import { Gamepad2, Coins, Ruler, AlertTriangle, Trophy, Skull, Zap, Maximize2, Minimize2 } from 'lucide-react';

export default function Play() {
  const { profile, refreshProfile } = useAuth();
  const { t } = useI18n();
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const gameRef = useRef(null);
  const channelRef = useRef(null);
  const sessionRef = useRef(null);
  const startRef = useRef(0);
  const foodRef = useRef(0);
  const endingRef = useRef(false);
  const deathReasonRef = useRef('snake');

  const [phase, setPhase] = useState('idle'); // idle | playing | dead
  const [econ, setEcon] = useState(null);
  const [market, setMarket] = useState([]);
  const [hud, setHud] = useState({ length: 0, food: 0, boostSpent: 0 });
  const [boosting, setBoosting] = useState(false);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(1);
  const [board, setBoard] = useState([]);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [e, m] = await Promise.all([apiGet('/api/economy'), apiGet('/api/market')]);
        setEcon(e); setMarket(m);
      } catch (e) { console.error(e); }
    })();
  }, []);

  const resize = useCallback(() => {
    const c = canvasRef.current; if (!c) return;
    const wrap = c.parentElement;
    c.width = wrap.clientWidth; c.height = wrap.clientHeight;
  }, []);

  useEffect(() => {
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);
    return () => { window.removeEventListener('resize', resize); window.removeEventListener('orientationchange', resize); };
  }, [resize]);

  // Fullscreen handling
  const toggleFullscreen = useCallback(async () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      } else {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      }
    } catch (e) { console.warn('fullscreen error:', e.message); }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
      // recalc canvas size after layout settles
      setTimeout(resize, 80);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, [resize]);

  // outcome: 'cashout' | 'death'
  const endGame = useCallback(async (outcome) => {
    if (!sessionRef.current || endingRef.current) return;
    endingRef.current = true;
    const duration = Date.now() - startRef.current;
    const food = foodRef.current;
    setBusy(true);
    try {
      const r = await apiSend('/api/game', 'POST', {
        action: 'end', session_id: sessionRef.current,
        food_eaten: food, duration_ms: duration, outcome,
      });
      setResult({ ...r, outcome, deathReason: deathReasonRef.current });
      await refreshProfile();
    } catch (e) { setErr(e.message); }
    finally {
      setBusy(false);
      sessionRef.current = null;
      if (gameRef.current) { gameRef.current.destroy(); gameRef.current = null; }
      if (channelRef.current) { supabase.removeChannel(channelRef.current); channelRef.current = null; }
      setBoosting(false);
      setPhase('dead');
    }
  }, [refreshProfile]);

  const start = useCallback(async () => {
    setErr(''); setResult(null); setBusy(true); endingRef.current = false;
    try {
      const r = await apiSend('/api/game', 'POST', { action: 'start' });
      sessionRef.current = r.session_id;
      startRef.current = Date.now();
      foodRef.current = 0;
      await refreshProfile();
      setPhase('playing');
      setTimeout(() => {
        resize();
        const skin = skinStyle(profile?.active_skin || 'default', market);

        const channel = supabase.channel('arena-room', { config: { broadcast: { self: false } } });
        const remotes = {};
        channel.on('broadcast', { event: 'pos' }, ({ payload }) => {
          if (payload.id === profile.id) return;
          remotes[payload.id] = payload;
          if (gameRef.current) gameRef.current.setRemotes(remotes);
        });
        channel.on('presence', { event: 'sync' }, () => {
          const state = channel.presenceState();
          // count real presences + simulated players (bots) so the arena feels alive
          const real = Object.keys(state).length || 1;
          setOnline(real + (econ?.bot_count ?? 8));
          const ids = new Set(Object.values(state).flat().map((p) => p.user_id));
          for (const id in remotes) if (!ids.has(id)) delete remotes[id];
        });
        channel.subscribe(async (status) => {
          if (status === 'SUBSCRIBED') await channel.track({ user_id: profile.id, username: profile.username });
        });
        channelRef.current = channel;

        gameRef.current = createGame(canvasRef.current, {
          skin, username: profile?.username || 'Sen',
          boostFoodCostPerSec: econ?.boost_food_cost_per_sec ?? 4,
          botAggression: econ?.bot_aggression ?? 0.5,
          botCount: econ?.bot_count ?? 8,
          onFood: (n) => { foodRef.current = n; },
          onTick: (s) => setHud({ length: s.length, food: s.food, boostSpent: s.boostSpent }),
          onBoard: (b) => setBoard(b),
          onDeath: (reason) => { deathReasonRef.current = reason || 'snake'; endGame('death'); },
          broadcast: (data) => { channel.send({ type: 'broadcast', event: 'pos', payload: { ...data, id: profile.id } }); },
        });
      }, 60);
    } catch (e) { setErr(e.message); setPhase('idle'); }
    finally { setBusy(false); }
  }, [profile, market, econ, resize, refreshProfile, endGame]);

  const cashOut = useCallback(() => { endGame('cashout'); }, [endGame]);

  // mobile boost button -> simulate pointer hold on the game
  const setGameBoost = useCallback((on) => {
    setBoosting(on);
    if (gameRef.current?.setBoost) gameRef.current.setBoost(on);
  }, []);

  useEffect(() => () => {
    if (gameRef.current) gameRef.current.destroy();
    if (channelRef.current) supabase.removeChannel(channelRef.current);
  }, []);

  const coinPerFood = econ?.coin_per_food ?? 5;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-xl sm:text-2xl font-black text-slate-100 flex items-center gap-2"><Gamepad2 className="text-emerald-400" /> {t('game.arena')}</h1>
        <div className="flex items-center gap-2 text-sm">
          <span className="px-3 py-1.5 rounded-lg bg-cyan-400/10 text-cyan-300 font-bold">● {online} {t('game.online')}</span>
          <span className="px-3 py-1.5 rounded-lg bg-amber-400/10 text-amber-300 font-bold flex items-center gap-1"><Coins size={14} /> {Math.floor(profile?.balance_coin ?? 0).toLocaleString()}</span>
        </div>
      </div>

      {err && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">{err}</div>}

      <div
        ref={stageRef}
        className="relative rounded-2xl overflow-hidden neon-border select-none bg-[#070b14]"
        style={isFullscreen ? { height: '100vh', width: '100vw', borderRadius: 0 } : { height: 'calc(100dvh - 230px)', minHeight: 380 }}
      >
        <canvas ref={canvasRef} className="w-full h-full block touch-none" />

        {/* Fullscreen toggle — always visible */}
        <button
          onClick={toggleFullscreen}
          className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/50 backdrop-blur border border-cyan-500/20 text-cyan-200 text-xs font-semibold hover:bg-black/70 transition"
          title={isFullscreen ? t('game.exitFullscreen') : t('game.fullscreen')}
        >
          {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          <span className="hidden sm:inline">{isFullscreen ? t('game.exitFullscreen') : t('game.fullscreen')}</span>
        </button>

        {phase === 'playing' && (
          <>
            <div className="absolute top-3 left-3 flex flex-col gap-1.5">
              <Badge icon={Ruler} label={t('game.length')} value={hud.length} />
              <Badge icon={Coins} label={t('game.netFood')} value={hud.food} accent="amber" />
              {hud.boostSpent > 0 && <Badge icon={Zap} label={t('game.boostCost')} value={`-${hud.boostSpent}`} accent="red" />}
            </div>
            <div className="absolute top-3 right-3 flex flex-col items-end gap-2">
              <div className="px-3 py-1.5 rounded-lg bg-emerald-400/10 text-emerald-300 font-bold text-sm backdrop-blur bg-black/40">
                ≈ +{hud.food * coinPerFood} {t('game.coins')}
              </div>
              <button onClick={cashOut} disabled={busy} className="btn-neon px-4 py-2.5 rounded-lg text-sm font-bold">{t('game.cashout')}</button>
            </div>

            {/* Compact in-game leaderboard (top 3) — collapsible to keep it small */}
            {board.length > 0 && (
              <div className="absolute top-[120px] left-3 w-32 rounded-lg bg-black/40 backdrop-blur border border-cyan-500/10 overflow-hidden text-[10px]">
                <div className="px-2 py-1 font-bold uppercase tracking-wide text-cyan-300/90 flex items-center gap-1 border-b border-white/5">
                  <Trophy size={9} /> {t('game.ranking')}
                </div>
                {board.slice(0, 3).map((p, i) => (
                  <div key={i} className={`flex items-center justify-between px-2 py-0.5 ${p.me ? 'text-emerald-300 font-bold' : 'text-slate-300'}`}>
                    <span className="truncate max-w-[78px] flex items-center gap-1">
                      <span className={i === 0 ? 'text-amber-400' : 'text-slate-500'}>{i + 1}.</span>
                      {p.name}
                    </span>
                    <span className="text-slate-400 tabular-nums">{p.len}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Mobile boost button — bottom LEFT so it never overlaps the minimap (bottom right) */}
            <button
              onPointerDown={(e) => { e.preventDefault(); setGameBoost(true); }}
              onPointerUp={() => setGameBoost(false)}
              onPointerLeave={() => setGameBoost(false)}
              onPointerCancel={() => setGameBoost(false)}
              className={`md:hidden absolute bottom-5 left-5 w-[72px] h-[72px] rounded-full flex flex-col items-center justify-center font-display font-black text-[10px] transition active:scale-95 z-10 ${boosting ? 'bg-cyan-400 text-black shadow-[0_0_30px_rgba(45,226,230,0.7)]' : 'bg-cyan-500/25 text-cyan-200 border-2 border-cyan-400/40'}`}
              style={{ touchAction: 'none' }}
            >
              <Zap size={24} /> {t('game.boostBtn')}
            </button>

            <div className="hidden md:block absolute bottom-3 left-1/2 -translate-x-1/2 text-xs text-slate-400 bg-black/40 px-3 py-1.5 rounded-lg">
              {t('game.hintDesktop')}
            </div>
            <div className="md:hidden absolute top-[120px] right-3 text-[10px] text-slate-400 bg-black/40 px-2 py-1 rounded-lg max-w-[40%] text-right">
              {t('game.hintMobile')}
            </div>
          </>
        )}

        {phase === 'idle' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="glass rounded-2xl p-6 sm:p-8 max-w-sm w-full text-center">
              <Gamepad2 className="mx-auto text-emerald-400 mb-3" size={40} />
              <h2 className="font-display text-2xl font-bold text-slate-100 mb-1">{t('game.enterArena')}</h2>
              <p className="text-slate-400 text-sm mb-2">{t('game.entryFee')} <span className="text-amber-300 font-bold">{econ?.entry_fee_coin ?? '...'} {t('game.coins')}</span></p>
              <p className="text-slate-500 text-xs mb-5 leading-relaxed">
                {t('game.idleDesc1')} +{coinPerFood} {t('game.coins')}. <span className="text-cyan-300">{t('game.cashout')}</span> {t('game.idleDesc2')}
                <span className="text-red-300"> {t('game.idleDesc3')}</span>
              </p>
              <button onClick={start} disabled={busy || !econ} className="btn-neon w-full py-3 rounded-xl text-lg">
                {busy ? t('game.starting') : `${t('game.playFor')} (${econ?.entry_fee_coin ?? ''} ${t('game.coins')})`}
              </button>
            </div>
          </div>
        )}

        {phase === 'dead' && result && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="glass rounded-2xl p-6 sm:p-8 max-w-sm w-full text-center">
              {result.outcome === 'death' ? (
                <>
                  <Skull className="mx-auto text-red-400 mb-3" size={40} />
                  <h2 className="font-display text-2xl font-bold text-slate-100 mb-2">{t('game.died')}</h2>
                  <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30">
                    <p className="text-red-300 text-sm font-semibold">{result.deathReason === 'wall' ? t('game.diedWall') : t('game.diedSnake')} {t('game.diedZeroed')}</p>
                    <p className="text-slate-500 text-xs mt-1">{t('game.eaten')}: {result.valid_food} • {t('game.earned')}: 0 {t('game.coins')}</p>
                  </div>
                </>
              ) : (
                <>
                  <Trophy className="mx-auto text-amber-400 mb-3" size={40} />
                  <h2 className="font-display text-2xl font-bold text-slate-100 mb-3">{t('game.cashedOut')}</h2>
                  {result.flagged && (
                    <div className="mb-3 p-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2 justify-center">
                      <AlertTriangle size={14} /> {t('game.cheatDetected')}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3 mb-6">
                    <div className="bg-white/5 rounded-xl p-3"><div className="text-xs text-slate-400">{t('game.netFood')}</div><div className="font-display text-2xl font-black text-cyan-300">{result.valid_food}</div></div>
                    <div className="bg-white/5 rounded-xl p-3"><div className="text-xs text-slate-400">{t('game.earned')}</div><div className="font-display text-2xl font-black text-emerald-400">+{result.coins_earned}</div></div>
                  </div>
                </>
              )}
              <div className="flex gap-3">
                <button onClick={() => setPhase('idle')} className="flex-1 py-3 rounded-xl border border-cyan-400/30 text-cyan-300 hover:bg-cyan-400/10 transition font-semibold">{t('game.menu')}</button>
                <button onClick={start} disabled={busy} className="btn-neon flex-1 py-3 rounded-xl">{t('game.replay')}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Badge({ icon: Icon, label, value, accent = 'cyan' }) {
  const colors = { cyan: 'text-cyan-300', amber: 'text-amber-300', red: 'text-red-300' };
  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg backdrop-blur ${colors[accent]} bg-black/40`}>
      <Icon size={14} />
      <span className="text-[11px] hidden sm:inline">{label}</span>
      <span className="font-display font-black text-sm">{value}</span>
    </div>
  );
}
