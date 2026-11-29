// Telas da Fase 4: acontecimentos, seleção, conquistas, aposentadoria, extras (cavalos e cassino) e recordes.
var REL_ICON = { boss: '🧑‍🏫', team: '🎽', fans: '📣', love: '💗', spons: '💲', energy: '⚡', money: '🪙' };

Object.assign(Screens, {
  // ícones de efeito de uma opção (↑/↓ e valor)
  fxIcons(fx) {
    return Object.entries(fx).map(([k, v]) => {
      if (k === 'love' && !G.player.partner) return '';
      const val = v === 'wage2' ? '+' : v === 'lose' ? '−' : (v > 0 ? '↑' : '↓') + Math.abs(v);
      const good = v === 'wage2' || (typeof v === 'number' && v > 0);
      return `<span class="${good ? 'okc' : 'noc'}">${REL_ICON[k] || k}${val}</span>`;
    }).join(' ');
  },
  showFx(out) {
    const parts = [];
    for (const [k, v] of Object.entries(out.rel || {})) if (Math.round(v)) parts.push(`${REL_ICON[k]}${v > 0 ? '+' : ''}${Math.round(v)}`);
    if (out.energy) parts.push('⚡' + Math.round(out.energy));
    if (out.money) parts.push('🪙' + (out.money > 0 ? '+' : '') + out.money);
    if (out.injury) parts.push('✚' + out.injury);
    if (out.skill) parts.push(Drills.icons[out.skill.k] + out.skill.d);
    if (parts.length) UI.toast(parts.join(' '));
  },

  // ----- acontecimento depois da partida -----
  eventPopup(e, next) {
    const close = () => { UI.closePopup(); Save.write(G); next(); };
    Screens._evClose = close;
    if (e.kind === 'mandatory') {
      UI.popup(`<div class="pop-icon">${e.ev.icon}</div><div class="ev-text">${Util.esc(e.ev.text)}</div>
        <div class="row-center">⚡−${BALANCE.energy.eventCost} ${Screens.fxIcons(e.ev.fx)}</div>
        <button class="btn-main" onclick="Screens.showFx(Events.mandatory(G, Screens._ev.ev));Screens._evClose()">✔</button>`, { locked: true });
    } else if (e.kind === 'bribe') {
      UI.popup(`<div class="pop-icon">💼🕶</div><div class="ev-text">${STR.events.bribe}</div><div class="row-center big">🪙${e.amount}</div>
        <div class="row-center"><button class="btn-round main" onclick="Screens._evClose()">✖</button>
        <button class="btn-round danger-btn" onclick="Bribe.accept(G, ${e.amount});Screens._evClose()">✔</button></div>`, { locked: true });
    } else {
      UI.popup(`<div class="pop-icon">${e.ev.icon}</div><div class="ev-text">${Util.esc(e.ev.text)}</div>
        <div class="ev-opts">${e.ev.o.map((o, i) => `<button class="ev-opt" onclick="Screens.showFx(Events.apply(G, Screens._ev.ev.o[${i}].fx, Screens._ev.ev.o[${i}].risk));Screens._evClose()"><span class="ev-oi">${o.icon}</span><span>${Screens.fxIcons(o.fx)}</span>${o.risk ? '<span class="risk">❔</span>' : ''}</button>`).join('')}</div>`, { locked: true });
    }
    Screens._ev = e;
  },

  // ----- conquistas -----
  toastAchievements(list) {
    (list || []).forEach((id, i) => setTimeout(() => { UI.toast('🏅' + ACHIEVEMENTS.find(a => a[0] === id)[1], STR.ach[id]); Sound.play('star'); }, 600 + i * 1400));
  },
  car_achievements() {
    const got = G.player.achievements || {};
    return `<div class="ach-grid" id="tscroll">${ACHIEVEMENTS.map(([id, icon]) => `<div class="ach ${got[id] ? 'got' : ''}" data-tip="${STR.ach[id]}"><span>${icon}</span></div>`).join('')}</div>
      <div class="ach-count">🏅 ${Object.keys(got).length}/${ACHIEVEMENTS.length}</div>`;
  },

  // ----- seleção -----
  car_national() {
    const p = G.player, w = G.world, nid = w.nations[p.country], nat = w.clubs[nid];
    const el = National.eligible(G), N = BALANCE.national, club = w.clubs[p.clubId];
    const next = w.schedule.slice(w.dateIdx).find(d => d.kind === 'intl');
    const tr = w.tourn && w.tourn.season === w.season ? w.tourn : null;
    return `<div class="car-national">
      <div class="nat-left">${UI.crest(nat, 110)}<div class="nat-status ${el ? 'okc' : 'noc'}">${el ? '✔' : '✖'}</div>
        <div class="need-row small"><span class="${p.star >= N.minStar ? 'okc' : 'noc'}">⭐${N.minStar}</span><span class="${club.strength >= N.clubStrength || club.tier === 0 ? 'okc' : 'noc'}">🏟${N.clubStrength} / ①</span></div>
        <div class="row-center">👕 ${p.stats.intl}</div></div>
      <div class="nat-rels">${['boss', 'team', 'fans'].map(k => `<div class="ps-rel" data-tip="${STR.icons[k]}"><span>${REL[k].icon}${COUNTRIES[p.country].flag}</span>${UI.bar(p.nrel[k], 100, REL[k].color)}<b>${Math.round(p.nrel[k])}</b></div>`).join('')}
        <div class="row-center">${next ? `📅 ${w.schedule.indexOf(next) + 1} ${next.t === 'world' ? '🌍🏆' : next.t === 'cont' ? '🌐🏆' : '🤝'}` : ''}</div>
        ${tr ? `<div class="groups four">${tr.groups.map(gr => `<div class="group">${League.tableOf(gr.teams, gr.fixtures).map((r, i) => `<div class="grow ${r.id === nid ? 'me' : ''}"><span>${i + 1}</span>${UI.crest(w.clubs[r.id], 22)}<b>${r.pts}</b></div>`).join('')}</div>`).join('')}</div>${tr.winner ? `<div class="row-center">🏆 ${UI.crest(w.clubs[tr.winner], 40)}</div>` : ''}` : ''}
      </div></div>`;
  },

  // ----- aposentadoria -----
  car_retire() {
    const can = Retire.canRetire(G), p = G.player;
    return `<div class="car-retire"><div class="pop-icon">🚪</div>
      <div class="row-center">🎂 ${p.age} · 📅 ${p.seasonsPlayed || 0}</div>
      <div class="row-center big">🏆 ${Util.fmt(Retire.score(G))}</div>
      <button id="ret-btn" class="btn-main ${can ? '' : 'off'}" onclick="${can ? `UI.confirm('🚪', () => Screens.retire())` : `UI.toast('🔒', STR.icons.retireLocked)`}">🚪✔</button></div>`;
  },
  retire() {
    Retire.retire(G); Save.write(G);
    Screens.finalScreen();
  },
  finalScreen() {
    const p = G.player, s = p.stats;
    UI.show(`<div class="final"><div class="final-trophy">🏆</div>
      <div class="final-name">${UI.avatar(p.look, 70, p.gender)}<b>${Util.esc(p.name)}</b></div>
      <div class="final-score">${Util.fmt(p.finalScore || Retire.score(G))}</div>
      <div class="final-stats">${[['⚽', s.goals], ['🅰', s.assists], ['🏆', s.titles], ['🌍', s.intl], ['🎖', (p.awards || []).length], ['⭐', p.starMax], ['💰', Util.fmt(Retire.wealth(G))]].map(([i, v]) => `<span>${i}<b>${v}</b></span>`).join('')}</div>
      <div class="row-center"><button class="btn-main" onclick="Screens.records()">🏆📋</button><button class="btn-main" onclick="Screens.menu()">✔</button></div></div>`, 'final');
    Sound.play('star');
  },
  records() {
    const list = Retire.records();
    UI.show(`<div class="records"><div class="pop-icon">🏆</div>
      <div class="rec-list">${list.map((r, i) => `<div class="rec"><span class="rec-pos">${i + 1}</span><span>${COUNTRIES[r.country] ? COUNTRIES[r.country].flag : ''}</span><b>${Util.esc(r.name)}</b><span>⚽${r.goals}</span><span>🏆${r.titles}</span><span class="gold">⭐${r.star}</span><b class="rec-score">${Util.fmt(r.score)}</b></div>`).join('') || '<div class="empty-ico">📋</div>'}</div>
      <button class="icon-btn back" onclick="Screens.menu()">◄</button></div>`, 'records');
  },

  // ================= EXTRAS =================
  extras() {
    const has = Life.unlocked(G, 'horses');
    UI.show(`${Screens.topBar()}
      <div class="extras">
        <button id="ex-horses" class="ex-card ${has ? '' : 'off'}" data-tip="${STR.icons.horses}" onclick="${has ? 'Screens.horses()' : `UI.toast('🐎🔒','${STR.icons.needStable}')`}">🐎${has ? '' : '<span class="lock">🔒</span>'}${has && Horses.raceReady(G) ? '<span class="bang">!</span>' : ''}</button>
        <button id="ex-casino" class="ex-card" data-tip="${STR.icons.casino}" onclick="Screens.casino()">🎰</button>
      </div>
      <button class="icon-btn back" onclick="Screens.hub()">◄</button>`, 'extras');
  },

  // ----- cavalos -----
  horses() {
    const p = G.player, ready = Horses.raceReady(G);
    UI.show(`${Screens.topBar()}
      <div class="horses">
        <div class="horse-list">${p.horses.map((h, i) => `<div class="horse" id="hz-${i}">
          <span class="h-ic">🐎</span><span class="gold">${'★'.repeat(h.stars)}${'☆'.repeat(5 - h.stars)}</span>
          <div class="h-en" data-tip="${STR.icons.energy}">⚡${UI.bar(h.energy, 100, h.energy >= 30 && h.energy <= 70 ? '#69f0ae' : '#ffca28')}</div>
          <div class="row-center small">🏆${h.wins}</div>
          <div class="row-center">${h.stars < 5 ? `<button class="btn-sm" data-tip="${STR.icons.trainHorse}" onclick="Screens.horseAct('train',${i})">⬆🪙${Horses.trainCost(h)}</button>` : ''}
          <button class="btn-sm" data-tip="${STR.icons.sell}" onclick="UI.confirm('🐎🪙', () => Screens.horseAct('sell',${i}))">🪙${Math.round(Horses.price(h.stars) * BALANCE.horses.sellPct)}</button>
          ${ready ? `<button class="btn-sm buy" data-tip="${STR.icons.race}" onclick="Screens.race(${i})">🏁</button>` : ''}</div></div>`).join('')}
        </div>
        <div class="horse-shop">${[1, 2, 3, 4, 5].map(s => `<button class="btn-sm buy ${p.money >= Horses.price(s) ? '' : 'off'}" onclick="Screens.horseAct('buy',${s})"><span class="gold">${'★'.repeat(s)}</span> 🪙${Util.fmt(Horses.price(s))}</button>`).join('')}</div>
        <div class="race-in">🏁 ${ready ? '✔' : '⏳' + p.raceIn}</div>
      </div>
      <button class="icon-btn back" onclick="Screens.extras()">◄</button>`, 'horses');
  },
  horseAct(a, x) {
    const ok = a === 'buy' ? Horses.buy(G, x) : a === 'train' ? Horses.train(G, x) : Horses.sell(G, x);
    Save.write(G); Sound.play(ok ? 'coin' : 'bad'); Screens.horses();
  },
  // corrida animada (vista lateral)
  race(i) {
    const res = Horses.race(G, i);
    if (!res) return;
    Save.write(G);
    const order = res.order;   // posição final de cada pista (me / r)
    const lanes = RNG.shuffle([0, 1, 2, 3, 4, 5]);
    UI.show(`<div class="race"><canvas id="race-cv" width="${MG.W}" height="${MG.H}"></canvas></div>`, 'race');
    const cv = document.getElementById('race-cv'), ctx = cv.getContext('2d');
    // velocidade de cada cavalo para chegar na ordem do resultado
    const runners = order.map((who, place) => ({ who, lane: lanes[place], speed: 1 - place * 0.035 + RNG.range(-0.01, 0.01), x: 60 }));
    let t = 0, last = 0, ended = false;
    const frame = (now) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
      ctx.fillStyle = '#5d8a3a'; ctx.fillRect(0, 0, MG.W, MG.H);
      for (let l = 0; l < 6; l++) { ctx.fillStyle = l % 2 ? '#c8a165' : '#b98f55'; ctx.fillRect(0, 80 + l * 70, MG.W, 70); }
      ctx.fillStyle = '#fff'; ctx.fillRect(MG.W - 80, 80, 8, 420);
      runners.forEach(r => {
        r.x = Math.min(MG.W - 110, 60 + t * 190 * r.speed + Math.sin(t * 6 + r.lane) * 4);
        ctx.font = '50px sans-serif'; ctx.textAlign = 'center'; ctx.save(); ctx.translate(r.x, 135 + r.lane * 70); ctx.scale(-1, 1); ctx.fillText('🐎', 0, 0); ctx.restore();
        if (r.who === 'me') { ctx.strokeStyle = '#ffeb3b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x, 118 + r.lane * 70, 32, 0, 7); ctx.stroke(); }
      });
      if (runners.every(r => r.x >= MG.W - 110) || t > 6) {
        if (!ended) { ended = true; setTimeout(() => { Screens.horses(); UI.popup(`<div class="pop-icon">${res.place <= 3 ? ['🥇', '🥈', '🥉'][res.place - 1] : '🐎'}</div><div class="row-center big">${res.place}º</div>${res.prize ? `<div class="row-center money">🪙+${res.prize}</div>` : ''}<button class="btn-main" onclick="UI.closePopup()">✔</button>`); Sound.play(res.place === 1 ? 'star' : 'coin'); }, 600); }
        return;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  },

  // ----- cassino -----
  casino() {
    const pen = Casino.enter(G);
    Save.write(G);
    Screens.casinoHome();
    if (pen) {
      Sound.play('bad');
      UI.popup(`<div class="pop-icon">🔞📰</div><div class="ev-text">${STR.events.underage}</div><div class="row-center"><span class="noc">🧑‍🏫${Math.round(pen.boss)}</span><span class="noc">📣${Math.round(pen.fans)}</span></div><button class="btn-main" onclick="UI.closePopup()">✔</button>`);
    }
  },
  casinoHome() {
    UI.show(`${Screens.topBar()}
      <div class="extras">
        <button id="cs-bj" class="ex-card" data-tip="Blackjack" onclick="Screens.blackjack()">🃏</button>
        <button id="cs-rl" class="ex-card" data-tip="Roleta" onclick="Screens.roulette()">🎡</button>
        <button id="cs-sl" class="ex-card" data-tip="Caça-níqueis" onclick="Screens.slots()">🎰</button>
      </div>
      <button class="icon-btn back" onclick="Screens.leaveCasino()">◄</button>`, 'casino');
  },
  leaveCasino() {
    const out = Casino.leave(G); Save.write(G);
    Screens.extras();
    if (out) UI.toast('😞', Object.entries(out).map(([k, v]) => REL_ICON[k] + Math.round(v)).join(' '));
  },
  chipBar() {
    const v = Screens._chip = Screens._chip || 1;
    return `<div class="chips" id="chips">${BALANCE.casino.chips.map(c => `<button class="chip ${v === c ? 'on' : ''} ${G.player.money >= c ? '' : 'off'}" onclick="Screens._chip=${c};this.parentNode.querySelectorAll('.chip').forEach(b=>b.classList.remove('on'));this.classList.add('on')">${c}</button>`).join('')}</div>`;
  },
  cardFace(c) { return ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][c]; },
  blackjack(s) {
    const st = s || null;
    const hand = (h, hide) => h.map((c, i) => `<span class="pcard ${hide && i === 1 ? 'back' : ''}">${hide && i === 1 ? '' : Screens.cardFace(c)}</span>`).join('');
    UI.show(`${Screens.topBar()}
      <div class="bj">
        ${st ? `<div class="bj-row">🏦 ${hand(st.dealer, !st.over)} <b>${st.over ? Casino.bjValue(st.dealer) : ''}</b></div>
        <div class="bj-row">🧑 ${hand(st.me)} <b>${Casino.bjValue(st.me)}</b></div>
        ${st.over ? `<div class="row-center big">${st.res === 'win' ? '✔ 🪙+' + st.pay : st.res === 'push' ? '=' : '✖'}</div>` : `<div class="row-center"><button class="btn-main" onclick="Screens.blackjack(Casino.bjHit(Screens._bj))">➕</button><button class="btn-main" onclick="Screens.blackjack(Casino.bjStand(G, Screens._bj))">✋</button></div>`}` : ''}
        ${!st || st.over ? `${Screens.chipBar()}<button class="btn-main" onclick="Screens.bjDeal()">🃏▶</button>` : ''}
      </div>
      <button class="icon-btn back" onclick="Screens.casinoHome()">◄</button>`, 'casino');
    Screens._bj = st;
    if (st && st.over) Save.write(G);
  },
  bjDeal() { const s = Casino.bjStart(G, Screens._chip || 1); if (!s) return UI.toast('🪙✖'); Sound.play('kick'); Screens.blackjack(s); },
  roulette(res) {
    const sel = Screens._rbet ?? 'red';
    const opt = (b, label, cls) => `<button class="rbet ${cls || ''} ${sel === b ? 'on' : ''}" onclick="Screens._rbet=${typeof b === 'number' ? b : `'${b}'`};Screens.roulette()">${label}</button>`;
    UI.show(`${Screens.topBar()}
      <div class="rl">
        <div class="rl-wheel ${res ? 'spin' : ''}">${res ? `<b class="${res.n === 0 ? 'g' : Casino.REDS.includes(res.n) ? 'r' : 'k'}">${res.n}</b>` : '🎡'}</div>
        ${res ? `<div class="row-center big">${res.win ? '✔ 🪙+' + res.pay : '✖'}</div>` : ''}
        <div class="rl-bets">${opt('red', '🔴', 'red')}${opt('black', '⚫', 'black')}${opt('even', '2️⃣')}${opt('odd', '1️⃣')}${opt('low', '⬇')}${opt('high', '⬆')}</div>
        <div class="rl-nums">${Array.from({ length: 37 }, (_, n) => opt(n, n, n === 0 ? 'g' : Casino.REDS.includes(n) ? 'r' : 'k')).join('')}</div>
        ${Screens.chipBar()}<button class="btn-main" onclick="Screens.spin()">🎡▶</button>
      </div>
      <button class="icon-btn back" onclick="Screens.casinoHome()">◄</button>`, 'casino');
  },
  spin() { const r = Casino.roulette(G, Screens._rbet ?? 'red', Screens._chip || 1); if (!r) return UI.toast('🪙✖'); Save.write(G); Sound.play(r.win ? 'coin' : 'bad'); Screens.roulette(r); Screens.toastAchievements(Achievements.check(G)); },
  slots(res) {
    UI.show(`${Screens.topBar()}
      <div class="sl">
        <div class="reels">${(res ? res.r : ['❔', '❔', '❔']).map((s, i) => `<span class="reel ${res ? 'roll' : ''}" style="animation-delay:${i * 0.15}s">${s}</span>`).join('')}</div>
        ${res ? `<div class="row-center big">${res.pay ? '🪙+' + res.pay : '✖'}</div>` : ''}
        <div class="pay-table">${Casino.SLOTS.map(s => `<span>${s}${s}${s} ×${Casino.SLOT_PAY[s]}</span>`).join('')}</div>
        ${Screens.chipBar()}<button class="btn-main" onclick="Screens.pull()">🎰▶</button>
      </div>
      <button class="icon-btn back" onclick="Screens.casinoHome()">◄</button>`, 'casino');
  },
  pull() { const r = Casino.slots(G, Screens._chip || 1); if (!r) return UI.toast('🪙✖'); Save.write(G); Sound.play(r.pay ? 'coin' : 'kick'); Screens.slots(r); },
});
