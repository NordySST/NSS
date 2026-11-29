// Lances jogáveis da partida: interceptação, passe, ataque, drible, cabeceio e bola parada.
// Você controla só o seu jogador; companheiros e adversários são robôs.
var Moments = {
  TYPE_ICON: { intercept: '🛡', pass: '🔁', attack: '⚽', dribble: '💨', heading: '🙆', setpiece: '🎯' },

  run(host, type, g, ctxInfo, onDone) {
    const pr = Skills.params(g), look = { ...g.player.look, boot: Boots.color(g) };
    if (ctxInfo.boos) pr.shake *= BALANCE.relationships.boosShake;   // vaias da torcida em casa
    const q = Util.clamp(ctxInfo.oppStrength / 100, 0.15, 0.95);   // dificuldade vem da força do adversário
    const myColors = ctxInfo.myColors, oppColors = ctxInfo.oppColors;
    host.innerHTML = `
      <canvas id="mm-canvas" width="${MG.W}" height="${MG.H}"></canvas>
      <div class="mg-hud"><div class="mm-type">${Moments.TYPE_ICON[type]}</div>
        <div class="mg-speed">${UI.speedPicker()}</div></div>
      <div id="mm-cards" class="mm-cards"></div>`;
    const cv = host.querySelector('#mm-canvas'), ctx = cv.getContext('2d');
    let S, kc = null, loop, done = false, stamp = null, flash = null;
    const input = { down: false, target: null, lastTap: 0 };
    const rec = [];   // quadros para o replay

    const finish = (res, icon) => {
      if (done) return;
      done = true;
      const good = res.ok || res.result === 'goal' || res.result === 'assist';
      flash = { icon: icon || (good ? '✔' : '✖'), t: 1.3 };
      Sound.play(res.result === 'goal' || res.result === 'assist' ? 'goal' : good ? 'good' : 'bad');
      const end = () => { loop.stop(); onDone(res); };
      // depois de um gol: botão de replay por 5 s
      if ((res.result === 'goal' || res.result === 'assist') && rec.length > 10) setTimeout(() => Moments.offerReplay(host, rec, S, ctxInfo, look, end), 1300);
      else setTimeout(end, 1500);
    };

    // ---------- montar cena ----------
    if (type === 'intercept') { S = Drills.setup.pace(Util.clamp(q * 60, 5, 55), BALANCE.minigame); S.t = 0; S.state = 'play'; }
    else if (type === 'pass') S = Moments.setupPass(pr, q);
    else if (type === 'dribble') S = Moments.setupDribble(pr, q, g);
    else if (type === 'heading') S = Moments.setupHeading(pr, q);
    else if (type === 'setpiece') S = Moments.setupSetPiece(pr, q);
    else S = Moments.setupAttack(pr, q);
    S.type = type;
    const goalScene = ['attack', 'heading', 'setpiece'].includes(type);
    MG.debug = { get S() { return S; }, get kc() { return kc; } };
    if (!S.pace && !S.dribble && !S.heading) {
      kc = MG.KickControl({ pr, onKick: (ang, power, curve) => { MG.kick(S.ball, ang, power, curve, pr); S.kicked = true; S.from = { x: S.ball.x, y: S.ball.y }; S.cardsEl && (S.cardsEl.innerHTML = ''); Sound.play('kick'); } });
    }

    // atalhos de passe (cartões na base)
    if ((type === 'pass' || type === 'attack' || S.sub === 'corner') && S.mates.length) {
      const el = host.querySelector('#mm-cards');
      S.cardsEl = el;
      const cards = S.mates.slice().sort((a, b) => Moments.openness(S, b) - Moments.openness(S, a)).slice(0, 3);
      el.innerHTML = cards.map(m => `<button class="mate-card" data-i="${S.mates.indexOf(m)}" data-tip="${STR.icons.passes}"><span class="mc-shirt" style="background:${myColors[0]};color:${myColors[1]}">${m.num}</span></button>`).join('');
      el.querySelectorAll('.mate-card').forEach(b => b.onclick = () => {
        if (S.kicked || done) return;
        const m = S.mates[+b.dataset.i];
        kc.kickTo({ x: m.x, y: m.y - 0.5 }, S.ball);
      });
    }

    // ---------- entrada ----------
    cv.addEventListener('pointerdown', (e) => {
      if (done) return;
      const p = MG.pointer(cv, e); cv.setPointerCapture(e.pointerId);
      const wpt = MG.toWorld(S.cam, p.sx, p.sy);
      if (S.pace) { input.down = true; input.target = wpt; return; }
      if (S.dribble) {
        const now = performance.now();
        if (now - input.lastTap < BALANCE.dribble.feintWindow * 1000) Moments.feint(S);   // toque duplo: finta
        input.lastTap = now; input.down = true; input.target = wpt; return;
      }
      if (S.heading) { Moments.header(S, wpt, pr, g); return; }
      if (S.kicked && S.ball.moving && pr.swerve) { S.sw = p.sx; return; }   // chuteira com curva: desliza o dedo com a bola no ar
      // capitão: arrasta companheiros antes do chute
      if (ctxInfo.captain && !S.kicked && kc.phase === 'idle') {
        const m = S.mates.find(mm => Math.hypot(mm.x - wpt.x, mm.y - wpt.y) < 1.6);
        if (m) { S.dragMate = m; return; }
      }
      kc.down(p, MG.toScreen(S.cam, S.ball.x, S.ball.y));
    });
    cv.addEventListener('pointermove', (e) => {
      const p = MG.pointer(cv, e), wpt = MG.toWorld(S.cam, p.sx, p.sy);
      if (S.pace || S.dribble) { if (input.down) input.target = wpt; return; }
      if (S.sw != null) { const B = BALANCE.boots; S.ball.spin = Util.clamp(S.ball.spin + (p.sx - S.sw) * B.swervePerPx, -B.swerveMax, B.swerveMax); S.sw = p.sx; return; }
      if (S.dragMate) {
        const m = S.dragMate, R = BALANCE.captain.dragRadius, dx = wpt.x - m.ox, dy = wpt.y - m.oy, d = Math.hypot(dx, dy);
        const k = d > R ? R / d : 1;
        m.x = m.hx = m.ox + dx * k; m.y = m.hy = Math.max(1, m.oy + dy * k);
        return;
      }
      kc && kc.move(p);
    });
    const up = () => { input.down = false; if (S) { S.sw = null; S.dragMate = null; } kc && kc.up(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

    // ---------- física ----------
    let frame = 0;
    const step = (dt) => {
      S.t = (S.t || 0) + dt;
      if (S.pace) {
        if (!done) Drills.stepPace(S, pr, input, dt, (ok) => { S.state = 'end'; finish({ type: 'intercept', ok }); });
        return;
      }
      if (!S.pace && frame++ % 2 === 0 && rec.length < 900) rec.push(Moments.snap(S));
      if (S.dribble) return Moments.stepDribble(S, dt, q, pr, input, done, finish);
      if (S.heading) return Moments.stepHeading(S, dt, q, done, finish);
      Moments.stepWorld(S, dt, q, pr);
      if (S.gk) MG.stepGK(S.gk, S.ball, dt);
      if (done) return;
      const b = S.ball;
      const failRes = type === 'pass' ? { type, ok: false } : { type, result: 'lost' };
      // marcação chega antes do chute
      if (!S.kicked && S.presser && Math.hypot(S.presser.x - b.x, S.presser.y - b.y) < 0.9) return finish(failRes);
      if (!S.kicked) return;
      // barreira e adversários interceptam bola baixa
      for (const o of S.opps) if (MG.hits(b, o, o.wall ? 0.35 : 0.45, o.wall ? 1.85 : 1.9) && Math.hypot(b.x - S.from.x, b.y - S.from.y) > 1.5) {
        b.vx *= -0.2; b.vy *= -0.2;
        return finish(S.setpiece ? { type, result: 'miss' } : failRes);
      }
      // companheiro recebe
      for (const m of S.mates) {
        if (Math.hypot(b.x - m.x, b.y - m.y) < 1.0 && b.z < (S.sub === 'corner' ? 2.4 : 1.8) && Math.hypot(b.x - S.from.x, b.y - S.from.y) > 2) {
          b.moving = false; b.vx = b.vy = b.vz = 0;
          if (m.offside) { m.showFlag = true; return finish(failRes, '🚩'); }
          const dist = Math.hypot(m.x - S.from.x, m.y - S.from.y);
          if (type === 'pass') {
            const backwards = m.y > S.from.y + 1;
            stamp = { text: STR.passWords[Match.passClass(dist, backwards)], t: 1.6 };
            return finish({ type, ok: true, dist, backwards });
          }
          // ataque/escanteio: o companheiro finaliza
          const chance = BALANCE.match.assistGoalChance * (1.1 - q * 0.5) * (m.y < 12 ? 1.1 : 0.8) * (S.sub === 'corner' ? 0.8 : 1);
          const scored = RNG.chance(chance);
          return finish({ type, result: scored ? 'assist' : 'saved' }, scored ? '✔' : '🧤');
        }
      }
      if (goalScene) {
        const r = MG.goalCheck(b, S.gk);
        if (r) {
          const greedy = type === 'attack' && S.from.y > 25 && S.mates.some(m => m.y < S.from.y - 6 && Moments.openness(S, m) > 3);
          return finish({ type, result: r === 'goal' ? 'goal' : r === 'saved' ? 'saved' : 'miss', greedy }, r === 'goal' ? '✔' : r === 'saved' ? '🧤' : '✖');
        }
      }
      if (!b.moving || Math.abs(b.x) > 36 || b.y > S.cam.cy + 40 || b.y < -3) return finish(type === 'pass' ? { type, ok: false } : { type, result: 'miss' });
    };

    // ---------- desenho ----------
    const draw = (dt) => {
      kc && kc.update(dt);
      if (S.dribble) S.cam.cy = S.me.y - 9;   // câmera acompanha o drible
      MG.drawPitch(ctx, S.cam, { goal: goalScene || S.dribble, half: type === 'pass' });
      if (S.pace) Drills.drawPace(ctx, S, look);
      else {
        Moments.drawScene(ctx, S, { myColors, oppColors, look, pr, captain: ctxInfo.captain && !S.kicked && !S.dribble && !S.heading });
        if (goalScene || S.dribble) MG.drawGoal(ctx, S.cam, 'front');
        if (S.heading) Moments.drawHeading(ctx, S);
        if (kc) {
          if (!S.kicked && kc.phase === 'idle') Drills.drawHint(ctx, S.cam, S.ball, S.t || 0);
          MG.drawAim(ctx, S.cam, S.ball, kc);
          MG.drawEffectBar(ctx, kc);
        }
        if (!S.kicked && S.presser) Moments.drawPressure(ctx, S);
      }
      if (stamp) { stamp.t -= dt; MG.drawStamp(ctx, stamp.text, stamp.t); if (stamp.t <= 0) stamp = null; }
      if (flash) { flash.t -= dt; MG.drawIconBig(ctx, flash.icon, flash.t); if (flash.t <= 0) flash = null; }
    };
    loop = MG.loop(step, draw);
    host._stop = () => { done = true; loop.stop(); };
  },

  drawScene(ctx, S, o) {
    const items = [];
    S.opps.forEach(op => items.push({ y: op.y, d: () => MG.drawPlayer(ctx, S.cam, op.x, op.y, { shirt: o.oppColors[0], trim: o.oppColors[1], skin: '#c98b5e', hair: '#1b1b1b', ring: op.frozen > 0 ? '#90a4ae' : null }) }));
    const best = S.mates.length ? Moments.bestMate(S) : null;
    S.mates.forEach(m => items.push({ y: m.y, d: () => MG.drawPlayer(ctx, S.cam, m.x, m.y, { shirt: o.myColors[0], trim: o.myColors[1], skin: '#e8b48f', hair: '#4b2e1a', balloon: !S.kicked && m === best && !S.heading, flag: (o.pr.seeOffside && m.offside) || m.showFlag, ring: o.captain ? '#ffd54f88' : null }) }));
    if (S.gk) items.push({ y: S.gk.y, d: () => MG.drawPlayer(ctx, S.cam, S.gk.x, S.gk.y, { shirt: '#fdd835', skin: '#e8b48f', hair: '#4b2e1a' }) });
    items.push({ y: S.me.y, d: () => MG.drawPlayer(ctx, S.cam, S.me.x, S.me.y, { shirt: o.myColors[0], trim: o.myColors[1], skin: o.look.skin, hair: o.look.hair, boot: o.look.boot, ring: '#ffeb3b' }) });
    items.push({ y: S.ball.y, d: () => MG.drawBall(ctx, S.cam, S.ball) });
    items.sort((a, b) => a.y - b.y).forEach(i => i.d());
  },

  // ---------- cenas ----------
  setupPass(pr, q) {
    const me = { x: RNG.range(-12, 12), y: 44 };
    const ball = MG.ball(me.x, me.y - 0.8);
    const lastLine = RNG.range(14, 20);   // linha do último defensor (impedimento)
    const mates = [];
    for (let i = 0; i < pr.mates; i++) {
      const fwd = i < 2 ? RNG.range(12, 30) : RNG.range(-4, 22);
      const x = Util.clamp(me.x + RNG.range(-24, 24), -30, 30), y = Util.clamp(me.y - fwd, 8, 52);
      mates.push({ x, y, hx: x, hy: y, ox: x, oy: y, num: [7, 8, 9, 10, 11][i], offside: false });
    }
    if (RNG.chance(0.45)) { const m = mates[0]; m.y = m.hy = lastLine - RNG.range(1.5, 4); m.offside = true; }
    const opps = mates.map((m, i) => ({ x: (m.x + me.x) / 2 + RNG.range(-4, 4), y: (m.y + me.y) / 2 + RNG.range(-3, 3), mark: i, ph: RNG.range(0, 6) }));
    opps.push({ x: me.x + RNG.range(-6, 6), y: me.y - 9, presser: true, ph: 0 });
    const S = { ball, me, mates, opps, lastLine, cam: MG.fit(-34, me.y - 40, 34, me.y + 6), t: 0 };
    S.presser = opps[opps.length - 1];
    return S;
  },
  setupAttack(pr, q) {
    const me = { x: RNG.range(-14, 14), y: RNG.range(17, 26) };
    const ball = MG.ball(me.x, me.y - 0.8);
    const mates = [];
    const nm = Math.max(1, Math.min(2, pr.mates - 2));
    for (let i = 0; i < nm; i++) { const x = RNG.range(-10, 10), y = RNG.range(7, 13); mates.push({ x, y, hx: x, hy: y, ox: x, oy: y, num: [9, 11][i] }); }
    const opps = [];
    const nd = q > 0.55 ? 3 : 2;
    for (let i = 0; i < nd; i++) opps.push({ x: me.x + RNG.range(-8, 8), y: RNG.range(6, me.y - 4), mark: i % mates.length, ph: RNG.range(0, 6) });
    opps.push({ x: me.x + RNG.range(-5, 5), y: me.y - 7, presser: true, ph: 0 });
    const S = { ball, me, mates, opps, gk: MG.gk(Util.clamp(q * 0.9 + 0.1, 0.2, 0.9)), cam: MG.fit(-24, -4, 24, me.y + 7), t: 0 };
    S.presser = opps[opps.length - 1];
    return S;
  },
  // bola parada: falta (barreira), pênalti ou escanteio
  setupSetPiece(pr, q) {
    const sub = RNG.weighted(['freekick', 'penalty', 'corner'], [5, 2, 3]);
    const gk = MG.gk(Util.clamp(q * 0.9 + 0.1, 0.2, 0.9));
    if (sub === 'penalty') {
      const ball = MG.ball(0, 11);
      return { sub, setpiece: true, ball, me: { x: -0.6, y: 12.3 }, mates: [], opps: [], gk, cam: MG.fit(-14, -3, 14, 16), t: 0 };
    }
    if (sub === 'freekick') {
      const d = RNG.range(18, 28), ball = MG.ball(RNG.range(-10, 10), d);
      const ang = Math.atan2(-ball.y, -ball.x), n = q > 0.6 ? 5 : 4;
      const wx = ball.x + Math.cos(ang) * 9.15, wy = ball.y + Math.sin(ang) * 9.15, opps = [];
      for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; opps.push({ x: wx - Math.sin(ang) * k * 0.6, y: wy + Math.cos(ang) * k * 0.6, wall: true }); }
      return { sub, setpiece: true, ball, me: { x: ball.x - 0.7, y: ball.y + 1.2 }, mates: [], opps, gk, cam: MG.fit(-22, -5, 22, d + 6), t: 0 };
    }
    const sx = RNG.chance(0.5) ? 1 : -1, ball = MG.ball(sx * 33.5, 0.8);
    const mates = [0, 1, 2].map(i => { const x = RNG.range(-7, 7), y = RNG.range(5, 12); return { x, y, hx: x, hy: y, ox: x, oy: y, num: [5, 9, 4][i] }; });
    const opps = mates.map((m, i) => ({ x: m.x + RNG.range(-1.5, 1.5), y: m.y - RNG.range(0.5, 1.5), mark: i, ph: RNG.range(0, 6) }));
    return { sub, setpiece: true, ball, me: { x: ball.x + sx * 0.6, y: 1.6 }, mates, opps, gk, cam: MG.fit(-36, -4, 36, 22), t: 0 };
  },
  // drible: corre para o gol desviando dos marcadores
  setupDribble(pr, q, g) {
    const me = { x: RNG.range(-6, 6), y: 46 };
    const n = q > 0.55 ? 4 : 3, opps = [];
    for (let i = 0; i < n; i++) opps.push({ x: RNG.range(-16, 16), y: 40 - i * 5 - RNG.range(0, 3), frozen: 0 });
    const D = BALANCE.dribble;
    return { dribble: true, me, ball: MG.ball(me.x, me.y - 0.9), mates: [], opps, cam: MG.fit(-26, me.y - 30, 26, me.y + 8), t: 0,
      speed: D.baseSpeed * pr.runSpeed * (Boots.has(g, 'sprint') ? D.sprintBoost : 1) };
  },
  // cabeceio: o cruzamento chega; tocar quando o círculo encolher até o anel, no lugar do gol para onde mirar
  setupHeading(pr, q) {
    const me = { x: RNG.range(-6, 6), y: RNG.range(7, 11) };
    const side = RNG.chance(0.5) ? 1 : -1;
    const start = { x: side * 30, y: RNG.range(4, 12) };
    const opps = [0, 1].map(() => ({ x: me.x + RNG.range(-2.5, 2.5), y: me.y + RNG.range(-2, 1.5), still: true }));
    return { heading: { start, land: { x: me.x, y: me.y - 0.5 }, T: BALANCE.heading.shrinkTime, u: 0, done: false }, me, ball: MG.ball(start.x, start.y), mates: [], opps, gk: MG.gk(Util.clamp(q * 0.9 + 0.1, 0.2, 0.9)), cam: MG.fit(-30, -4, 30, 18), t: 0 };
  },

  // ---------- passos especiais ----------
  stepDribble(S, dt, q, pr, input, done, finish) {
    const D = BALANCE.dribble, me = S.me;
    if (done) return;
    me.y -= S.speed * dt;
    if (input.down && input.target) me.x += Util.clamp(input.target.x - me.x, -5 * dt, 5 * dt);
    me.x = Util.clamp(me.x, -30, 30);
    S.ball.x = me.x + 0.3; S.ball.y = me.y - 0.9;
    const sp = 3 + q * 3;
    for (const o of S.opps) {
      if (o.frozen > 0) { o.frozen -= dt; continue; }
      const tx = me.x, ty = me.y - 1;
      const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
      if (d < 12 && d > 0.05) { o.x += dx / d * sp * dt; o.y += dy / d * sp * 0.6 * dt; }
      if (d < 0.9) return finish({ type: 'dribble', ok: false });
    }
    if (me.y <= D.goalY) finish({ type: 'dribble', ok: true });
  },
  feint(S) {
    const near = S.opps.filter(o => o.frozen <= 0).sort((a, b) => Math.hypot(a.x - S.me.x, a.y - S.me.y) - Math.hypot(b.x - S.me.x, b.y - S.me.y))[0];
    if (near && Math.hypot(near.x - S.me.x, near.y - S.me.y) < 6) { near.frozen = BALANCE.dribble.feintFreeze; Sound.play('kick'); }
  },
  stepHeading(S, dt, q, done, finish) {
    const H = S.heading, b = S.ball;
    if (!H.done) {
      H.u += dt / H.T;
      const u = Math.min(H.u, 1.3);
      b.x = H.start.x + (H.land.x - H.start.x) * u; b.y = H.start.y + (H.land.y - H.start.y) * u;
      b.z = 2 + Math.sin(Math.min(u, 1) * Math.PI) * 4;
      if (H.u > 1.3 && !done) finish({ type: 'heading', result: 'miss' });   // passou da hora
      return;
    }
    MG.stepGK(S.gk, b, dt);
    MG.stepBall(b, null);
    if (done) return;
    const r = MG.goalCheck(b, S.gk);
    if (r) return finish({ type: 'heading', result: r === 'goal' ? 'goal' : r === 'saved' ? 'saved' : 'miss' }, r === 'goal' ? '✔' : r === 'saved' ? '🧤' : '✖');
    if (!b.moving || b.y < -3) finish({ type: 'heading', result: 'miss' });
  },
  // cabeçada: qualidade pelo tempo do toque; direção pelo ponto tocado
  header(S, target, pr, g) {
    const H = S.heading;
    if (H.done) return;
    H.done = true;
    const quality = Util.clamp(1 - Math.abs(H.u - 1) / 0.35, 0, 1);
    const b = S.ball;
    b.x = H.land.x; b.y = H.land.y; b.z = 1.9;
    if (quality < BALANCE.heading.minQuality) { b.vx = RNG.range(-4, 4); b.vy = 3; b.vz = 1; b.moving = true; return; }
    const sd = (1 - quality) * 0.3 + (Boots.has(g, 'header') ? 0 : 0.06);
    const ang = Math.atan2(target.y - b.y, target.x - b.x) + RNG.gauss(0, sd);
    const sp = (11 + quality * 5) * pr.ballSpeed;
    b.vx = Math.cos(ang) * sp; b.vy = Math.sin(ang) * sp; b.vz = -0.5; b.moving = true;
    Sound.play('kick');
  },
  drawHeading(ctx, S) {
    const H = S.heading; if (H.done) return;
    const s = MG.toScreen(S.cam, H.land.x, H.land.y), r0 = 0.9 * S.cam.ppm;
    const r = r0 * (1 + 3 * Math.max(0, 1 - H.u));
    ctx.strokeStyle = '#ffeb3b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(s[0], s[1], r0, r0 * MG.TILT, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(s[0], s[1], r, r * MG.TILT, 0, 0, 7); ctx.stroke();
    // alvo no gol: mostra onde tocar
    const a = MG.toScreen(S.cam, -3.66, 0, 1), b = MG.toScreen(S.cam, 3.66, 0, 1);
    ctx.fillStyle = 'rgba(255,235,59,.18)'; ctx.fillRect(a[0], a[1] - 22, b[0] - a[0], 30);
  },

  // movimento dos robôs
  stepWorld(S, dt, q, pr) {
    const b = S.ball, oppSpeed = 2.2 + q * 3.2;
    const move = (o, tx, ty, sp) => { const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy); if (d > 0.05) { const k = Math.min(sp * dt, d) / d; o.x += dx * k; o.y += dy * k; } };
    S.opps.forEach(o => {
      if (o.wall || o.still) return;
      if (o.presser) {
        // a marcação demora um pouco e depois aperta: esperar demais custa a bola
        const sp = S.t < 1.8 ? 0.4 : oppSpeed * 0.75;
        if (!S.kicked) move(o, S.ball.x, S.ball.y, sp); else move(o, b.x, b.y, oppSpeed * 0.5);
        return;
      }
      const m = S.mates[o.mark] || S.mates[0];
      if (!m) return;
      // fecha a linha de passe, mas oscila (esperar pode abrir espaço)
      const k = 0.45 + 0.3 * Math.sin(S.t * 0.9 + o.ph);
      let tx = S.me.x + (m.x - S.me.x) * k, ty = S.me.y + (m.y - S.me.y) * k;
      if (S.sub === 'corner') { tx = m.x + Math.sin(S.t + o.ph) * 1.2; ty = m.y - 0.8; }
      if (S.kicked && Math.hypot(b.x - o.x, b.y - o.y) < 6) { tx = b.x; ty = b.y; }
      move(o, tx, ty, oppSpeed * (S.kicked ? 1 : 0.6));
    });
    S.mates.forEach(m => {
      if (S.kicked && b.moving && Math.hypot(b.x - m.x, b.y - m.y) < 6) {   // vai buscar a bola quando ela chega perto
        const v2 = b.vx * b.vx + b.vy * b.vy || 1;
        const t = Util.clamp(((m.x - b.x) * b.vx + (m.y - b.y) * b.vy) / v2, 0, 1.2);
        move(m, b.x + b.vx * t, b.y + b.vy * t, 5);
      } else if (!S.kicked && !S.dragMate) {
        move(m, m.hx + Math.sin(S.t * 0.7 + m.num) * 1.5, m.hy + Math.cos(S.t * 0.5 + m.num) * 1.0, 1.5);
      }
    });
    if (S.kicked) MG.stepBall(b, null);
  },

  // ---------- replay ----------
  snap(S) {
    const P = (o) => [o.x, o.y];
    return { b: [S.ball.x, S.ball.y, S.ball.z], me: P(S.me), m: S.mates.map(P), o: S.opps.map(P), gk: S.gk ? P(S.gk) : null };
  },
  offerReplay(host, rec, S, ctxInfo, look, end) {
    const btn = document.createElement('button');
    btn.className = 'replay-btn'; btn.textContent = '⟲'; btn.dataset.tip = STR.icons.replay;
    host.appendChild(btn);
    const timer = setTimeout(() => { btn.remove(); end(); }, 5000);
    btn.onclick = () => { clearTimeout(timer); btn.remove(); Moments.replay(host, rec, S, ctxInfo, look, end); };
  },
  // replay com arraste na linha do tempo
  replay(host, rec, S, ctxInfo, look, end) {
    const ov = document.createElement('div'); ov.className = 'replay';
    ov.innerHTML = `<canvas width="${MG.W}" height="${MG.H}"></canvas><div class="replay-bar"><input type="range" min="0" max="${rec.length - 1}" value="0" id="rp-range"><button class="btn-round main" id="rp-ok">✔</button></div>`;
    host.appendChild(ov);
    const cv = ov.querySelector('canvas'), ctx = cv.getContext('2d'), range = ov.querySelector('#rp-range');
    let i = 0, playing = true, raf;
    const drawAt = (k) => {
      const f = rec[k];
      MG.drawPitch(ctx, S.cam, { goal: true });
      const items = [];
      f.o.forEach(([x, y]) => items.push({ y, d: () => MG.drawPlayer(ctx, S.cam, x, y, { shirt: ctxInfo.oppColors[0], trim: ctxInfo.oppColors[1], skin: '#c98b5e', hair: '#1b1b1b' }) }));
      f.m.forEach(([x, y]) => items.push({ y, d: () => MG.drawPlayer(ctx, S.cam, x, y, { shirt: ctxInfo.myColors[0], trim: ctxInfo.myColors[1], skin: '#e8b48f', hair: '#4b2e1a' }) }));
      if (f.gk) items.push({ y: f.gk[1], d: () => MG.drawPlayer(ctx, S.cam, f.gk[0], f.gk[1], { shirt: '#fdd835', skin: '#e8b48f', hair: '#4b2e1a' }) });
      items.push({ y: f.me[1], d: () => MG.drawPlayer(ctx, S.cam, f.me[0], f.me[1], { shirt: ctxInfo.myColors[0], trim: ctxInfo.myColors[1], skin: look.skin, hair: look.hair, boot: look.boot, ring: '#ffeb3b' }) });
      items.push({ y: f.b[1], d: () => MG.drawBall(ctx, S.cam, { x: f.b[0], y: f.b[1], z: f.b[2] }) });
      items.sort((a, b) => a.y - b.y).forEach(x => x.d());
      MG.drawGoal(ctx, S.cam, 'front');
      ctx.fillStyle = '#ff5252'; ctx.beginPath(); ctx.arc(30, 30, 9, 0, 7); ctx.fill();
    };
    const tick = () => { if (playing) { i = Math.min(rec.length - 1, i + 1); range.value = i; } drawAt(+range.value); raf = requestAnimationFrame(tick); };
    range.addEventListener('input', () => { playing = false; i = +range.value; });
    ov.querySelector('#rp-ok').onclick = () => { cancelAnimationFrame(raf); ov.remove(); end(); };
    raf = requestAnimationFrame(tick);
  },

  openness(S, m) { return Math.min(...S.opps.map(o => Moments.segDist(o, S.me, m)), 20); },
  bestMate(S) {
    let best = null, bs = -1e9;
    S.mates.forEach(m => { const sc = Moments.openness(S, m) * 2 - m.y * 0.15 - (m.offside ? 50 : 0); if (sc > bs) { bs = sc; best = m; } });
    return best;
  },
  segDist(p, a, b) {
    const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1;
    const t = Util.clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / l2, 0, 1);
    return Math.hypot(p.x - (a.x + vx * t), p.y - (a.y + vy * t));
  },
  drawPressure(ctx, S) {
    const d = Math.hypot(S.presser.x - S.ball.x, S.presser.y - S.ball.y);
    const k = Util.clamp(1 - (d - 0.9) / 9, 0, 1);
    const s = MG.toScreen(S.cam, S.me.x, S.me.y);
    ctx.strokeStyle = k > 0.6 ? '#ff5252' : '#ffeb3b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(s[0], s[1] - 50, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); ctx.stroke();
  },
};
