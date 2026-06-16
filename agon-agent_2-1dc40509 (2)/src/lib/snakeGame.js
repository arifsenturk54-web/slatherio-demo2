// Self-contained slither-style game engine rendering to a canvas.
// Single-player vs AI bots locally, plus broadcasts position for realtime multiplayer overlay.
export function createGame(canvas, opts) {
  const ctx = canvas.getContext('2d');
  const WORLD = 3000;
  const cfg = {
    onFood: opts.onFood || (() => {}),
    onDeath: opts.onDeath || (() => {}),
    onTick: opts.onTick || (() => {}),
    onBoard: opts.onBoard || (() => {}),
    skin: opts.skin || { color: '#39ff8a', color2: '#1f9d6b' },
    username: opts.username || 'You',
    broadcast: opts.broadcast || (() => {}),
    // food units consumed per second while boosting (subtracted from net earnings)
    boostFoodCostPerSec: opts.boostFoodCostPerSec != null ? opts.boostFoodCostPerSec : 4,
    // 0 = passive (only eats food), 1 = very aggressive (actively hunts player)
    botAggression: opts.botAggression != null ? Math.max(0, Math.min(1, opts.botAggression)) : 0.5,
    botCount: opts.botCount != null ? opts.botCount : 8,
  };

  let remotePlayers = {}; // id -> {x,y,segments,color,name,len}
  const setRemotes = (obj) => { remotePlayers = obj; };

  const rand = (a, b) => a + Math.random() * (b - a);

  // Realistic-looking player names so bots blend in as real users.
  const NAME_POOL = [
    'xX_Viper_Xx', 'SnakeMaster', 'Kaan34', 'ProGamerTR', 'NightCrawler', 'Mehmet_06',
    'CobraKai', 'Slytherin', 'ZehirliYilan', 'Anaconda99', 'PythonKing', 'Aslan_Bey',
    'GreenMamba', 'Speedy', 'Boa_Constrictor', 'DragonSnake', 'Selin_x', 'EfeReis',
    'NeonHunter', 'VenomTR', 'SilentStrike', 'ShadowSerpent', 'Berkay__', 'Mira_Snake',
    'Toxic', 'WormLord', 'CanavarYilan', 'Emir2010', 'GlideKing', 'Hydra',
  ];
  function pickNames(n) {
    const pool = [...NAME_POOL];
    const out = [];
    for (let i = 0; i < n; i++) {
      if (!pool.length) { out.push('Player' + Math.floor(rand(100, 999))); continue; }
      const idx = Math.floor(rand(0, pool.length));
      out.push(pool.splice(idx, 1)[0]);
    }
    return out;
  }

  function makeSnake(isPlayer, name, color, color2) {
    const x = rand(400, WORLD - 400), y = rand(400, WORLD - 400);
    const segs = [];
    for (let i = 0; i < 12; i++) segs.push({ x, y });
    return { x, y, vx: 1, vy: 0, angle: rand(0, Math.PI * 2), segs, len: 12,
      speed: 2.4, color, color2, name, isPlayer, dead: false, boost: false,
      // per-bot personality: how aggressive this individual is (varies around global setting)
      aggro: isPlayer ? 0 : Math.max(0, Math.min(1, cfg.botAggression + rand(-0.2, 0.2))),
      retargetAt: 0,
      target: { x: rand(0, WORLD), y: rand(0, WORLD) } };
  }

  const player = makeSnake(true, cfg.username, cfg.skin.color, cfg.skin.color2);
  const botColors = [['#2de2e6','#1b9aa0'],['#ff2e97','#b01e6a'],['#ffd23f','#c89a1a'],['#a06bff','#6e3fc4'],['#ff7b3f','#c4521a'],['#39ff8a','#1f9d6b'],['#ff5fa2','#c41e6a'],['#5fd0ff','#2b8fb5']];
  const bots = [];
  const botNames = pickNames(cfg.botCount);
  for (let i = 0; i < cfg.botCount; i++) { const c = botColors[i % botColors.length]; bots.push(makeSnake(false, botNames[i], c[0], c[1])); }

  let foods = [];
  for (let i = 0; i < 500; i++) foods.push({ x: rand(0, WORLD), y: rand(0, WORLD), r: rand(4, 7), c: `hsl(${Math.floor(rand(120, 320))},90%,60%)` });

  const mouse = { x: canvas.width / 2, y: canvas.height / 2, down: false };
  const cam = { x: player.x, y: player.y, zoom: 1 };
  // As the snake grows, zoom the camera OUT so more of the arena is visible.
  function targetZoom() {
    const r = radiusOf(player);
    // r ranges ~5 (start) to ~23 (max). Map to zoom 1.0 -> 0.62
    const z = 1.15 - (r - 5) * 0.028;
    return Math.max(0.6, Math.min(1.15, z));
  }
  let running = true, foodEaten = 0, startTime = Date.now(), broadcastTick = 0;
  let boostFoodSpent = 0; // fractional food units burned while boosting
  let lastFrame = Date.now();
  const netFood = () => Math.max(0, foodEaten - Math.floor(boostFoodSpent));

  function onMove(e) {
    const rect = canvas.getBoundingClientRect();
    const cx = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    const cy = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
    mouse.x = cx; mouse.y = cy;
  }
  let manualBoost = false; // driven by the on-screen mobile button
  const isTouch = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const onDown = () => { mouse.down = true; };
  const onUp = () => { mouse.down = false; };
  const onTouchStart = (e) => { onMove(e); };
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('touchmove', onMove, { passive: true });
  // On desktop, holding the mouse boosts. On touch devices steering uses the
  // finger, and boost is handled by the dedicated on-screen button instead.
  if (!isTouch) {
    canvas.addEventListener('mousedown', onDown);
    canvas.addEventListener('mouseup', onUp);
  }
  canvas.addEventListener('touchstart', onTouchStart, { passive: true });

  function radiusOf(s) { return 5 + Math.min(18, s.len * 0.06); }

  // Steers a snake toward a target. Returns true if it collided with the world
  // wall (its head reached the boundary edge).
  function steer(s, tx, ty, boost) {
    const desired = Math.atan2(ty - s.y, tx - s.x);
    let diff = desired - s.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    s.angle += Math.max(-0.12, Math.min(0.12, diff));
    const sp = s.speed * (boost ? 1.9 : 1);
    s.x += Math.cos(s.angle) * sp;
    s.y += Math.sin(s.angle) * sp;
    const r = radiusOf(s);
    const margin = r; // treat the snake's body radius as the contact point
    let hitWall = false;
    if (s.x <= margin || s.x >= WORLD - margin || s.y <= margin || s.y >= WORLD - margin) {
      hitWall = true;
    }
    s.x = Math.max(margin, Math.min(WORLD - margin, s.x));
    s.y = Math.max(margin, Math.min(WORLD - margin, s.y));
    s.segs.unshift({ x: s.x, y: s.y });
    const maxSegs = Math.floor(s.len);
    while (s.segs.length > maxSegs) s.segs.pop();
    return hitWall;
  }

  function eatFoods(s) {
    const r = radiusOf(s) + 6;
    for (let i = foods.length - 1; i >= 0; i--) {
      const f = foods[i];
      const dx = f.x - s.x, dy = f.y - s.y;
      if (dx * dx + dy * dy < (r + f.r) * (r + f.r)) {
        foods.splice(i, 1);
        s.len += 1.4;
        foods.push({ x: rand(0, WORLD), y: rand(0, WORLD), r: rand(4, 7), c: `hsl(${Math.floor(rand(120, 320))},90%,60%)` });
        if (s.isPlayer) { foodEaten++; cfg.onFood(netFood()); }
      }
    }
  }

  function snakeHitOthers(s, others) {
    const r = radiusOf(s);
    for (const o of others) {
      if (o === s || o.dead) continue;
      for (let i = 4; i < o.segs.length; i += 2) {
        const seg = o.segs[i];
        const dx = seg.x - s.x, dy = seg.y - s.y;
        if (dx * dx + dy * dy < (r + radiusOf(o)) * (r + radiusOf(o)) * 0.6) return true;
      }
    }
    return false;
  }

  function explode(s) {
    for (let i = 0; i < s.segs.length; i += 2) {
      foods.push({ x: s.segs[i].x + rand(-10, 10), y: s.segs[i].y + rand(-10, 10), r: rand(5, 9), c: s.color });
    }
  }

  function loop() {
    if (!running) return;

    // player
    if (!player.dead) {
      const wx = cam.x + (mouse.x - canvas.width / 2) / cam.zoom;
      const wy = cam.y + (mouse.y - canvas.height / 2) / cam.zoom;
      const now = Date.now();
      const dt = Math.min(0.1, (now - lastFrame) / 1000);
      lastFrame = now;
      const boost = (mouse.down || manualBoost) && player.len > 14;
      if (boost) {
        player.len -= 0.06;
        boostFoodSpent += cfg.boostFoodCostPerSec * dt;
        cfg.onFood(netFood());
      }
      const hitWall = steer(player, wx, wy, boost);
      eatFoods(player);
      // DEATH: hitting the world wall OR another snake forfeits all earnings.
      if (hitWall || snakeHitOthers(player, bots)) {
        player.dead = true; explode(player); cfg.onDeath(hitWall ? 'wall' : 'snake');
      }
    }

    // bots AI
    const nowB = Date.now();
    for (const b of bots) {
      if (b.dead) continue;

      let tx, ty;
      let wantBoost = false;

      // distance to the (alive) player
      const pdx = player.x - b.x, pdy = player.y - b.y;
      const pDist = Math.sqrt(pdx * pdx + pdy * pdy);

      // Aggressive bots within hunting range try to intercept the player by
      // aiming slightly AHEAD of the player's head (cut-off maneuver).
      const huntRange = 260 + b.aggro * 520; // more aggressive => longer reach
      const hunting = !player.dead && b.aggro > 0.25 && pDist < huntRange && Math.random() < (0.4 + b.aggro * 0.6);

      if (hunting) {
        const lead = 40 + b.aggro * 90;
        tx = player.x + Math.cos(player.angle) * lead;
        ty = player.y + Math.sin(player.angle) * lead;
        // aggressive bots boost to close the gap when reasonably long
        wantBoost = b.aggro > 0.6 && b.len > 16 && pDist < huntRange * 0.7;
      } else {
        // wander toward food; occasionally re-pick a roam target
        let best = null, bd = 1e9;
        for (let i = Math.floor(rand(0, 7)); i < foods.length; i += 7) {
          const f = foods[i]; const dx = f.x - b.x, dy = f.y - b.y; const d = dx*dx+dy*dy;
          if (d < bd) { bd = d; best = f; }
        }
        if (nowB > b.retargetAt) { b.target = { x: rand(300, WORLD - 300), y: rand(300, WORLD - 300) }; b.retargetAt = nowB + rand(2500, 6000); }
        tx = best ? best.x : b.target.x;
        ty = best ? best.y : b.target.y;
      }

      // steer away from the wall when close to avoid suicidal bots
      const edge = 200;
      if (b.x < edge || b.x > WORLD - edge || b.y < edge || b.y > WORLD - edge) {
        tx = WORLD / 2; ty = WORLD / 2;
        wantBoost = false;
      }

      const canBoost = wantBoost && b.len > 16;
      if (canBoost) b.len -= 0.03;
      const botHitWall = steer(b, tx, ty, canBoost);
      eatFoods(b);
      if (botHitWall || snakeHitOthers(b, [player, ...bots])) {
        b.dead = true; explode(b); Object.assign(b, makeSnake(false, b.name, b.color, b.color2));
      }
    }

    // camera follow + smooth zoom
    cam.x += (player.x - cam.x) * 0.12;
    cam.y += (player.y - cam.y) * 0.12;
    cam.zoom += (targetZoom() - cam.zoom) * 0.04;

    // broadcast position ~ every 4 frames
    if (++broadcastTick % 4 === 0 && !player.dead) {
      cfg.broadcast({ x: player.x, y: player.y, angle: player.angle, len: player.len,
        segs: player.segs.filter((_, i) => i % 3 === 0).slice(0, 30), color: player.color, name: player.name });
    }

    render();
    // build live leaderboard (player + bots + remote real players) so bots blend in
    if (broadcastTick % 12 === 0) {
      const ranked = [];
      if (!player.dead) ranked.push({ name: player.name, len: Math.floor(player.len), me: true });
      for (const b of bots) if (!b.dead) ranked.push({ name: b.name, len: Math.floor(b.len), me: false });
      for (const id in remotePlayers) ranked.push({ name: remotePlayers[id].name || 'Oyuncu', len: Math.floor(remotePlayers[id].len || 12), me: false });
      ranked.sort((a, b) => b.len - a.len);
      cfg.onBoard && cfg.onBoard(ranked.slice(0, 6));
    }
    cfg.onTick({ length: Math.floor(player.len), food: netFood(), rawFood: foodEaten, boostSpent: Math.floor(boostFoodSpent), dead: player.dead, zoom: cam.zoom });
    requestAnimationFrame(loop);
  }

  function drawSnake(s, ox, oy, viewW, viewH) {
    const vw = viewW || canvas.width, vh = viewH || canvas.height;
    const r = radiusOf(s);
    for (let i = s.segs.length - 1; i >= 0; i--) {
      const seg = s.segs[i];
      const px = seg.x - ox, py = seg.y - oy;
      if (px < -40 || px > vw + 40 || py < -40 || py > vh + 40) continue;
      ctx.beginPath();
      ctx.fillStyle = i % 2 === 0 ? s.color : s.color2;
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // head + eyes
    const hx = s.x - ox, hy = s.y - oy;
    ctx.beginPath(); ctx.fillStyle = s.color; ctx.arc(hx, hy, r + 1, 0, Math.PI * 2); ctx.fill();
    const ex = Math.cos(s.angle) * r * 0.5, ey = Math.sin(s.angle) * r * 0.5;
    const perp = s.angle + Math.PI / 2;
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.fillStyle = '#fff';
      ctx.arc(hx + ex + Math.cos(perp) * r * 0.45 * sgn, hy + ey + Math.sin(perp) * r * 0.45 * sgn, r * 0.32, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.fillStyle = '#06140c';
      ctx.arc(hx + ex*1.2 + Math.cos(perp) * r * 0.45 * sgn, hy + ey*1.2 + Math.sin(perp) * r * 0.45 * sgn, r * 0.15, 0, Math.PI*2); ctx.fill();
    }
    // name
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = '12px Rajdhani'; ctx.textAlign = 'center';
    ctx.fillText(s.name, hx, hy - r - 8);
  }

  function render() {
    const z = cam.zoom;
    // clear in screen space first
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    // apply zoom around the canvas center for the world drawing
    ctx.setTransform(z, 0, 0, z, 0, 0);
    // visible world span depends on zoom
    const viewW = canvas.width / z, viewH = canvas.height / z;
    const ox = cam.x - viewW / 2, oy = cam.y - viewH / 2;
    // grid
    ctx.strokeStyle = 'rgba(45,226,230,0.06)'; ctx.lineWidth = 1;
    const gs = 60;
    const sx = -((ox % gs) + gs) % gs, sy = -((oy % gs) + gs) % gs;
    for (let x = sx; x < viewW; x += gs) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, viewH); ctx.stroke(); }
    for (let y = sy; y < viewH; y += gs) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(viewW, y); ctx.stroke(); }
    // lethal world border — glowing red danger wall
    ctx.save();
    ctx.shadowColor = 'rgba(255,46,151,0.9)';
    ctx.shadowBlur = 24;
    ctx.strokeStyle = 'rgba(255,46,151,0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(-ox, -oy, WORLD, WORLD);
    ctx.restore();
    // inner hazard hatch band so players see the kill zone
    ctx.strokeStyle = 'rgba(255,46,151,0.18)';
    ctx.lineWidth = 2;
    const band = 40;
    ctx.strokeRect(-ox + band, -oy + band, WORLD - band * 2, WORLD - band * 2);
    // foods
    for (const f of foods) {
      const px = f.x - ox, py = f.y - oy;
      if (px < -20 || px > viewW + 20 || py < -20 || py > viewH + 20) continue;
      ctx.beginPath(); ctx.fillStyle = f.c; ctx.shadowColor = f.c; ctx.shadowBlur = 8;
      ctx.arc(px, py, f.r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    }
    // remote players (multiplayer)
    for (const id in remotePlayers) {
      const rp = remotePlayers[id];
      if (!rp.segs) continue;
      const rr = 5 + Math.min(18, (rp.len || 12) * 0.06);
      for (let i = rp.segs.length - 1; i >= 0; i--) {
        const seg = rp.segs[i]; const px = seg.x - ox, py = seg.y - oy;
        if (px < -40 || px > viewW + 40 || py < -40 || py > viewH + 40) continue;
        ctx.beginPath(); ctx.fillStyle = i % 2 === 0 ? (rp.color || '#888') : '#555'; ctx.arc(px, py, rr, 0, Math.PI*2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '12px Rajdhani'; ctx.textAlign = 'center';
      ctx.fillText(rp.name || 'Oyuncu', rp.x - ox, rp.y - oy - rr - 8);
    }
    // bots + player
    for (const b of bots) if (!b.dead) drawSnake(b, ox, oy, viewW, viewH);
    if (!player.dead) drawSnake(player, ox, oy, viewW, viewH);

    // ===== MINIMAP (screen space) =====
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const mm = Math.max(72, Math.min(120, canvas.width * 0.13)), pad = 12;
    const mmx = canvas.width - mm - pad, mmy = canvas.height - mm - pad;
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = 'rgba(7,11,20,0.9)';
    ctx.strokeStyle = 'rgba(45,226,230,0.35)'; ctx.lineWidth = 1.5;
    ctx.fillRect(mmx, mmy, mm, mm);
    ctx.strokeRect(mmx, mmy, mm, mm);
    const sc = mm / WORLD;
    // bots as dim dots
    for (const b of bots) { if (b.dead) continue; ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(mmx + b.x * sc - 1, mmy + b.y * sc - 1, 2, 2); }
    for (const id in remotePlayers) { const rp = remotePlayers[id]; ctx.fillStyle = 'rgba(45,226,230,0.7)'; ctx.fillRect(mmx + rp.x * sc - 1, mmy + rp.y * sc - 1, 2, 2); }
    // player as bright dot
    if (!player.dead) { ctx.fillStyle = '#39ff8a'; ctx.beginPath(); ctx.arc(mmx + player.x * sc, mmy + player.y * sc, 2.8, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  }

  requestAnimationFrame(loop);

  return {
    setRemotes,
    setBoost: (on) => { manualBoost = !!on; },
    setAggression: (a) => {
      cfg.botAggression = Math.max(0, Math.min(1, a));
      for (const b of bots) b.aggro = Math.max(0, Math.min(1, cfg.botAggression + (Math.random() * 0.4 - 0.2)));
    },
    getStats: () => ({ food: netFood(), rawFood: foodEaten, boostSpent: Math.floor(boostFoodSpent), duration: Date.now() - startTime, length: Math.floor(player.len), dead: player.dead }),
    destroy: () => {
      running = false;
      manualBoost = false;
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('touchmove', onMove);
      canvas.removeEventListener('mousedown', onDown);
      canvas.removeEventListener('mouseup', onUp);
      canvas.removeEventListener('touchstart', onTouchStart);
    },
  };
}
