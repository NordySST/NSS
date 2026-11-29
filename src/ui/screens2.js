// Telas da Fase 2: Social (memória), Carreira (contrato, tabela, calendário, transferências) e Hi-Lo.
var COMP_ICON = { league: '🏆', ncup: '🏺', ccup: '🌐' };
var TIER_ICON = ['①', '②', '③', '④'];

Object.assign(Screens, {
  // ================= SOCIAL =================
  social(focus) {
    const p = G.player, cost = BALANCE.social.cost, can = p.energy >= cost;
    UI.show(`
      ${Screens.topBar()}
      <div class="social">
        ${Rel.KEYS.map(k => {
          const locked = k === 'love' && !p.partner;   // namorada(o) surge como acontecimento
          return `<div class="person ${focus === k ? 'focus' : ''} ${can && !locked ? '' : 'off'}" id="so-${k}" data-tip="${STR.icons[k]}" onclick="${locked ? `UI.toast('💑🔒','${STR.icons.partnerLocked}')` : `Screens.memory('${k}')`}">
          <span class="person-face" style="border-color:${REL[k].color}">${locked ? '🔒' : REL[k].face}</span>
          ${UI.vbar(locked ? 0 : p.rel[k], REL[k].color, 'sob-' + k, REL[k].icon, STR.icons[k])}
          <span class="tc-cost ${can ? '' : 'low'}">⚡${cost}</span>
          ${k === 'team' ? `<button class="trip-btn" id="so-trip" data-tip="${STR.icons.shopping}" onclick="event.stopPropagation();Screens.shopTrip()">🛍</button>` : ''}
        </div>`;
        }).join('')}
      </div>
      <div class="social-foot"><span class="happy" data-tip="${STR.icons.happiness}">😊 ${UI.bar(Rel.happiness(G), 100, '#f48fb1')}<b>${Rel.happiness(G)}%</b></span></div>
      <button class="icon-btn back" onclick="Screens.hub()">◄</button>`, 'social');
  },

  // variante "compras com o time": abre a loja; comprar ou reparar algo conta como sucesso com o time
  shopTrip() {
    const p = G.player, S = BALANCE.social;
    if (p.energy < S.cost) { UI.toast('⚡', STR.icons.energy); return; }
    Energy.spend(G, S.cost); p.shopTrip = true; Save.write(G);
    Screens.shop('boots');
  },

  // minigame da memória: 4×4, ícones aparecem ~2 s, viram, são embaralhados; ache 2 pares em 2 tentativas
  memory(k) {
    const p = G.player, S = BALANCE.social;
    if (p.energy < S.cost) { UI.float('#hub-energy', '⚡', false); UI.toast('⚡', STR.icons.energy); return; }
    const e0 = p.energy;
    Energy.spend(G, S.cost); Save.write(G);   // custa energia mesmo se falhar
    const icons = Social.newGrid();
    const backs = ['#ef5350', '#ab47bc', '#5c6bc0', '#29b6f6', '#26a69a', '#9ccc65', '#ffca28', '#ff7043', '#8d6e63', '#ec407a', '#7e57c2', '#42a5f5', '#66bb6a', '#d4e157', '#ffa726', '#78909c'];
    const slots = icons.map((_, i) => i);   // slots[card] = posição na grade
    const pos = (s) => ({ x: (s % 4) * 104, y: Math.floor(s / 4) * 104 });
    const scr = UI.show(`
      <div class="memory">
        <div class="mem-who">${REL[k].face}${UI.bar(p.rel[k], 100, REL[k].color, 'mem-bar')}</div>
        <div class="mem-grid" id="mem-grid">${icons.map((ic, i) => `<button class="mem-card show" id="mc-${i}" data-i="${i}" style="left:${pos(i).x}px;top:${pos(i).y}px;--back:${backs[i]}"><span>${ic}</span></button>`).join('')}</div>
        <svg class="mem-ring" id="mem-ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="ring-bg"/><circle cx="50" cy="50" r="42" class="ring-fg" id="ring-fg"/></svg>
        <div class="mem-tries" id="mem-tries">${'<span class="try"></span>'.repeat(2)}</div>
      </div>`, 'memory');
    const cards = [...scr.querySelectorAll('.mem-card')];
    let phase = 'show', open = [], tries = 0, pairs = 0, timer = null, done = false;
    const place = () => cards.forEach((c, i) => { const q = pos(slots[i]); c.style.left = q.x + 'px'; c.style.top = q.y + 'px'; });
    const finish = () => {
      if (done) return; done = true; clearTimeout(timer);
      const before = p.rel[k];
      const d = Social.apply(G, k, pairs);
      Save.write(G);
      Sound.play(pairs ? 'good' : 'bad');
      setTimeout(() => {
        Screens.social(k);
        UI.animateBar('#sob-' + k, before, p.rel[k], 100);
        UI.animateBar('#energy-bar', e0, p.energy, 100);
        void d;
      }, 700);
    };
    // 1) mostra os ícones
    setTimeout(() => {
      if (done) return;
      cards.forEach(c => c.classList.remove('show'));
      phase = 'shuffle';
      // 2) embaralha com animação
      let n = 0;
      const swap = () => {
        if (done) return;
        if (n++ >= S.swaps) {
          phase = 'play';
          scr.querySelector('#mem-grid').classList.add('ready');
          const ring = scr.querySelector('#ring-fg');
          ring.style.transition = `stroke-dashoffset ${S.tapSeconds}s linear`;
          requestAnimationFrame(() => ring.classList.add('run'));
          timer = setTimeout(finish, S.tapSeconds * 1000);
          return;
        }
        const a = RNG.int(0, 15); let b = RNG.int(0, 15); if (b === a) b = (a + 5) % 16;
        [slots[a], slots[b]] = [slots[b], slots[a]];
        cards[a].classList.add('moving'); cards[b].classList.add('moving');
        place();
        Sound.play('kick');
        setTimeout(() => { cards[a].classList.remove('moving'); cards[b].classList.remove('moving'); swap(); }, S.swapMs);
      };
      swap();
    }, S.showSeconds * 1000);
    // 3) toques: 2 tentativas (4 toques)
    cards.forEach(c => c.onclick = () => {
      if (phase !== 'play' || done || c.classList.contains('show') || open.length >= 2) return;
      c.classList.add('show'); open.push(c);
      if (open.length === 2) {
        tries++;
        const [x, y] = open;
        const ok = icons[+x.dataset.i] === icons[+y.dataset.i];
        scr.querySelectorAll('#mem-tries .try')[tries - 1].classList.add(ok ? 'ok' : 'bad');
        if (ok) { pairs++; x.classList.add('match'); y.classList.add('match'); Sound.play('good'); }
        setTimeout(() => {
          if (!ok) { x.classList.remove('show'); y.classList.remove('show'); }
          open = [];
          if (tries >= 2) finish();
        }, ok ? 300 : 650);
      }
    });
    UI.stage()._screen._stop = () => { done = true; clearTimeout(timer); };
  },

  // ================= CARREIRA =================
  careerTab: 'contract',
  tableSel: null,
  career(tab) {
    if (tab) Screens.careerTab = tab;
    const t = Screens.careerTab, p = G.player;
    const tabs = [['contract', '📄'], ['table', '📊'], ['calendar', '📅'], ['transfers', '✈'], ['national', '🌍', true], ['achievements', '🏆', true], ['retire', '🚪', true]];
    const badge = { contract: Contract.canRenegotiate(G).ok, transfers: (p.offers || []).length > 0 };
    UI.show(`
      ${Screens.topBar()}
      <div class="ctabs">${tabs.map(([k, i, locked]) => `<button id="ct-${k}" class="ctab ${t === k ? 'on' : ''} ${locked ? 'nav-locked' : ''}" data-tip="${STR.icons[k]}" onclick="${locked ? `UI.toast('🔒','${STR.icons.locked}')` : `Screens.career('${k}')`}">${i}${locked ? '<span class="lock">🔒</span>' : ''}${badge[k] ? '<span class="bang">!</span>' : ''}</button>`).join('')}</div>
      <div class="cbody">${Screens['car_' + t]()}</div>
      <button class="icon-btn back" onclick="Screens.hub()">◄</button>`, 'career_' + t);
  },

  contractCard(c, cls = '') {
    return `<div class="contract-card ${cls}">
      <div data-tip="${STR.icons.wage}">💵<b>${c.wage}</b></div>
      <div data-tip="${STR.icons.goalBonus}">⚽<b>${c.goalBonus}</b></div>
      <div data-tip="${STR.icons.assistBonus}">🅰<b>${c.assistBonus}</b></div>
      <div data-tip="${STR.icons.matchesLeft}">⏳<b>${c.matchesLeft}</b></div></div>`;
  },

  car_contract() {
    const p = G.player, can = Contract.canRenegotiate(G);
    const req = p.transferRequest;
    return `<div class="car-contract">
      <div class="cc-club">${UI.crest(State.club(G), 90)}<span class="gold">⭐ ${p.contract.star ?? 1}</span></div>
      <div id="cc-card">${Screens.contractCard(p.contract, 'big')}</div>
      <div class="cc-actions">
        <button id="cc-reneg" class="btn-big ${can.ok ? 'ready' : ''}" data-tip="${STR.icons.renegotiate}" onclick="Screens.renegotiate()">✍${can.ok ? '<span class="bang">!</span>' : ''}</button>
        <button id="cc-transfer" class="btn-big ${req ? 'off' : ''}" data-tip="${STR.icons.requestTransfer}" onclick="Screens.requestTransfer()">✈✋${req ? `<small>⏳${req.in}</small>` : ''}</button>
      </div></div>`;
  },
  renegotiate() {
    const c = Contract.canRenegotiate(G);
    if (!c.ok) {
      const b0 = G.player.rel.boss;
      Contract.askTooEarly(G); Save.write(G);
      UI.popup(`<div class="pop-icon">✍✖</div>
        <div class="need-row"><span class="${c.levelOk ? 'okc' : 'noc'}">⭐ ${c.needStar} ${c.levelOk ? '✔' : '✖'}</span>
        <span class="${c.bossOk ? 'okc' : 'noc'}">🧑‍🏫 ≥ ${c.needBoss}% ${c.bossOk ? '✔' : '✖'}</span></div>
        <div class="row-center">🧑‍🏫 <b class="noc">−${Math.round(b0 - G.player.rel.boss)}</b></div>
        <button class="btn-main" onclick="UI.closePopup();Screens.career('contract')">✔</button>`);
      return;
    }
    Screens.hilo();
  },
  requestTransfer() {
    if (G.player.transferRequest) return;
    UI.confirm('✈✋ 🧑‍🏫−' + BALANCE.relationships.transferRequestPenalty, () => {
      const b0 = G.player.rel.boss;
      Transfers.request(G); Save.write(G); Screens.career('contract');
      UI.float('#cc-transfer', '🧑‍🏫 ' + Math.round(G.player.rel.boss - b0), false);
    });
  },

  // ----- tabela -----
  car_table() {
    const p = G.player, w = G.world, club = State.club(G);
    const sel = Screens.tableSel = Screens.tableSel || { country: club.country, tier: club.tier, view: 'league' };
    const flags = Object.keys(w.countries).map(c => `<button class="flag sm ${sel.country === c ? 'on' : ''}" onclick="Screens.tableSel.country='${c}';Screens.career('table')">${COUNTRIES[c].flag}</button>`).join('');
    const views = [0, 1, 2, 3].map(t => `<button class="tierb ${sel.view === 'league' && sel.tier === t ? 'on' : ''}" onclick="Screens.tableSel.view='league';Screens.tableSel.tier=${t};Screens.career('table')">${TIER_ICON[t]}</button>`).join('')
      + `<button class="tierb ${sel.view === 'ncup' ? 'on' : ''}" data-tip="${STR.icons.ncup}" onclick="Screens.tableSel.view='ncup';Screens.career('table')">🏺</button>`
      + `<button class="tierb ${sel.view === 'ccup' ? 'on' : ''}" data-tip="${STR.icons.ccup}" onclick="Screens.tableSel.view='ccup';Screens.career('table')">🌐</button>`;
    let body;
    if (sel.view === 'league') {
      const div = w.countries[sel.country].divisions[sel.tier], tb = League.table(div), n = tb.length, slots = BALANCE.season.promotionSlots;
      body = `<table class="ltable"><thead><tr><th></th><th></th><th>👕</th><th>✅</th><th>➖</th><th>❌</th><th>±</th><th>⭐</th></tr></thead><tbody>${tb.map((r, i) => {
        const c = w.clubs[r.id], zone = sel.tier > 0 && i < slots ? 'up' : sel.tier < 3 && i >= n - slots ? 'down' : sel.tier === 0 && i < BALANCE.cups.continentalPerCountry ? 'cont' : '';
        return `<tr class="${r.id === p.clubId ? 'me' : ''} ${zone}"><td>${i + 1}</td><td class="tcl">${UI.crest(c, 26)}<span>${Util.esc(c.name)}</span></td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf - r.ga}</td><td><b>${r.pts}</b></td></tr>`;
      }).join('')}</tbody></table>`;
    } else if (sel.view === 'ncup') {
      body = Screens.cupRounds(w.countries[sel.country].cup.rounds, w.countries[sel.country].cup.winner);
    } else {
      const cc = w.ccup;
      body = `<div class="groups">${cc.groups.map(g => `<div class="group">${League.tableOf(g.teams, g.fixtures).map((r, i) => `<div class="grow ${r.id === p.clubId ? 'me' : ''}"><span>${i + 1}</span>${UI.crest(w.clubs[r.id], 22)}<span class="gflag">${COUNTRIES[w.clubs[r.id].country].flag}</span><b>${r.pts}</b></div>`).join('')}</div>`).join('')}</div>`
        + Screens.cupRounds(cc.ko, cc.winner);
    }
    return `<div class="car-table"><div class="tsel">${flags}<span class="sep"></span>${views}</div><div class="tscroll" id="tscroll">${body}</div></div>`;
  },
  cupRounds(rounds, winner) {
    const w = G.world, me = G.player.clubId;
    if (!rounds.length) return '<div class="empty-ico">⏳</div>';
    return `<div class="cup">${rounds.map((rd, i) => `<div class="cup-round"><div class="cr-head">${rounds.length - i <= 3 ? ['🏁', '½', '¼'][rounds.length - i - 1] || '' : ''}${i + 1}</div>${rd.map(f => `<div class="cup-f ${f.h === me || f.a === me ? 'me' : ''}">
      <span class="${f.w === f.h ? 'win' : ''}">${UI.crest(w.clubs[f.h], 22)}</span><b>${f.r ? f.r.join('×') + (f.pens ? '🥅' : '') : '–'}</b><span class="${f.w === f.a ? 'win' : ''}">${UI.crest(w.clubs[f.a], 22)}</span></div>`).join('')}</div>`).join('')}
      ${winner ? `<div class="cup-round"><div class="cr-head">🏆</div><div class="cup-f">${UI.crest(w.clubs[winner], 40)}</div></div>` : ''}</div>`;
  },

  // ----- calendário -----
  car_calendar() {
    const w = G.world, me = G.player.clubId, club = w.clubs[me];
    const rows = w.schedule.map((d, i) => {
      let f = null;
      if (d.kind === 'league') f = League.division(w, me).fixtures[d.round].find(x => x.h === me || x.a === me);
      else if (d.kind === 'ncup') { const rd = w.countries[club.country].cup.rounds[d.round]; f = rd && rd.find(x => x.h === me || x.a === me); if (!f && rd) return null; }
      else {
        const cc = w.ccup;
        if (!cc.teams.includes(me)) return null;
        const list = d.stage < 3 ? cc.groups.flatMap(g => g.fixtures[d.stage]) : cc.ko[d.stage - 3];
        f = list && list.find(x => x.h === me || x.a === me);
        if (!f && list) return null;
      }
      const cur = i === w.dateIdx;
      if (!f) return `<div class="cal-row ${cur ? 'cur' : ''} future"><span class="cal-ic">${COMP_ICON[d.kind]}</span><span class="cal-q">?</span></div>`;
      const home = f.h === me, opp = w.clubs[home ? f.a : f.h];
      let res = '', cls = '';
      if (f.r) { const a = home ? f.r[0] : f.r[1], b = home ? f.r[1] : f.r[0]; res = `${a}×${b}`; cls = a > b || (f.ko && f.w === me) ? 'w' : a < b || (f.ko && f.w && f.w !== me) ? 'l' : 'd'; }
      return `<div class="cal-row ${cur ? 'cur' : ''} ${cls}"><span class="cal-ic">${COMP_ICON[d.kind]}</span><span>${home ? '🏠' : '✈'}</span>${UI.crest(opp, 28)}<span class="cal-res">${res}</span></div>`;
    }).filter(Boolean);
    return `<div class="tscroll cal" id="tscroll">${rows.join('')}</div>`;
  },

  // ----- transferências -----
  car_transfers() {
    const p = G.player, w = G.world, offers = p.offers || [];
    if (!offers.length) return `<div class="empty-ico">✈ ⏳${p.transferRequest ? `<small>${p.transferRequest.in}</small>` : ''}</div>`;
    return `<div class="offers">${offers.map((o, i) => {
      const c = w.clubs[o.clubId];
      return `<div class="offer-card ${o.renew ? 'renew' : ''}">
        <div class="oc-club">${UI.crest(c, 64)}${o.renew ? '<span class="renew-ic">🔁</span>' : ''}</div>
        <div class="oc-info"><span>${COUNTRIES[c.country].flag}</span><span class="tier-ic">${TIER_ICON[c.tier]}</span>${UI.bar(c.strength, 100, '#66bb6a')}<b>${c.strength}</b></div>
        ${Screens.contractCard(o.contract)}
        <div class="oc-btns"><button class="btn-round" onclick="Screens.offer(${i}, false)">✖</button><button class="btn-round main" onclick="Screens.offer(${i}, true)">✔</button></div>
      </div>`;
    }).join('')}</div>`;
  },
  offer(i, yes) {
    if (yes) {
      const o = G.player.offers[i], moving = !o.renew;
      Transfers.accept(G, i);
      Save.write(G);
      if (moving) {
        // o novo clube pode não jogar na data atual
        if (!State.nextFixture(G)) Career.advance(G);
        Save.write(G);
        const c = State.club(G);
        UI.popup(`<div class="pop-icon">✍</div><div class="row-center">${UI.crest(c, 90)}</div>${Screens.contractCard(G.player.contract)}<button class="btn-main" onclick="UI.closePopup();Screens.hub()">✔</button>`, { locked: true });
        return;
      }
      UI.toast('✍');
    } else Transfers.decline(G, i);
    Save.write(G);
    Screens.career('transfers');
  },

  // ================= HI-LO =================
  hilo() {
    const p = G.player, H = BALANCE.contract.hilo, star = p.star;
    const S = Screens._hl = HiLo.start();
    const ladder = [1, 2, 3, 4, 5].map(n => { const b = Contract.ladderBonus(n, star); return { n, b }; });
    const render = (anim) => {
      UI.show(`
        <div class="hilo">
          <div class="hl-top" id="hl-boss" data-tip="${STR.icons.boss}">🧑‍🏫 ${UI.bar(p.rel.boss, 100, REL.boss.color, 'hl-bossbar')}<b>${Math.round(p.rel.boss)}%</b></div>
          <div class="hl-ladder" id="hl-ladder">${ladder.slice().reverse().map(({ n, b }) => `<div class="step ${S.correct >= n ? 'lit' : ''}"><span class="step-n">${n}</span>
            <span>${b.wage ? '💵+' + b.wage : ''} ${b.goal ? '⚽+' + b.goal : ''} ${b.assist ? '🅰+' + b.assist : ''}${!b.wage && !b.goal && !b.assist ? '·' : ''}</span></div>`).join('')}</div>
          <div class="hl-card ${anim || ''}" id="hl-card"><span>${S.card}</span></div>
          <div class="hl-arrows" id="hl-arrows"><button id="hl-up" onclick="Screens.hiloGuess('up')" ${S.over ? 'disabled' : ''}>▲</button><button id="hl-down" onclick="Screens.hiloGuess('down')" ${S.over ? 'disabled' : ''}>▼</button></div>
          <div class="hl-rounds">${[0, 1, 2, 3, 4].map(i => `<span class="try ${i < S.round ? 'ok' : i === S.round ? 'cur' : ''}"></span>`).join('')}</div>
          <button id="hl-stop" class="btn-main hl-stop" data-tip="${STR.icons.stop}" onclick="Screens.hiloEnd()">✋</button>
        </div>`, 'hilo');
    };
    Screens._hlRender = render;
    render();
    void H;
  },
  hiloGuess(dir) {
    const S = Screens._hl, b0 = G.player.rel.boss;
    const r = HiLo.guess(G, S, dir);
    Save.write(G);
    Sound.play(r === 'win' ? 'good' : r === 'lose' ? 'bad' : 'kick');
    Screens._hlRender(r === 'lose' ? 'shake' : 'flip');
    if (r === 'lose') { document.getElementById('hl-boss').classList.add('shake'); UI.float('#hl-boss', '−' + Math.round(b0 - G.player.rel.boss), false); }
    if (r === 'tie') UI.float('#hl-card', '=', true);
    if (S.over) setTimeout(Screens.hiloEnd, 900);
  },
  hiloEnd() {
    const S = Screens._hl; if (!S || S.ended) return; S.ended = true; S.over = true;
    const old = { ...G.player.contract };
    const c = Contract.fromHilo(G, S.correct);
    Contract.sign(G, c);
    Save.write(G);
    UI.popup(`<div class="pop-icon">✍</div><div class="cmp">${Screens.contractCard(old, 'old')}<span class="arrow">➜</span>${Screens.contractCard(c, 'new')}</div>
      <button class="btn-main" onclick="UI.closePopup();Screens.career('contract')">✔</button>`, { locked: true });
    Sound.play('coin');
  },
});
