// Telas da Fase 3: Loja (latas e chuteiras), Vida (bens, patrocínios, staff), latas, patrocínio e parceira(o).
var FEAT_ICON = { control: '🎯', swerve: '↪', header: '🙆', sprint: '💨' };
var TIER_STARS = (t) => '★'.repeat(t + 1);

Object.assign(Screens, {
  canSvg(type, size = 64) {
    const c = CANS[type].color;
    return `<svg width="${size}" height="${size * 1.3}" viewBox="0 0 50 65"><rect x="8" y="6" width="34" height="54" rx="8" fill="${c}" stroke="#0006" stroke-width="2"/>
      <rect x="12" y="2" width="26" height="8" rx="3" fill="#cfd8dc"/><path d="M27 16 L18 36 H26 L22 52 L34 28 H26 L30 16 Z" fill="#fff" opacity=".9"/></svg>`;
  },
  canEffect(type) {
    return { classic: '⚡100', skill: '⚡100 🧠+1', social: '⚡100 ❤+3', bolt: '⚡100 ❤+3×3 🧠+1×3' }[type];
  },
  // compra durante o "passeio de compras com o time" conta como sucesso social
  shopTripCredit() {
    const p = G.player;
    if (!p.shopTrip) return;
    p.shopTrip = false;
    const d = Rel.add(G, 'team', BALANCE.socialShopping.gain); Rel.attend(G, 'team');
    setTimeout(() => UI.toast('🎽', '+' + Math.round(d)), 400);
  },
  buyFx(ok, sel, cost) {
    if (!ok) { UI.toast('🪙', '✖'); Sound.play('bad'); return; }
    Sound.play('coin'); Screens.shopTripCredit(); Save.write(G);
    UI.float('#hub-money', '−' + cost, false);
    if (sel) UI.float(sel, '✔', true);
  },

  // ================= LOJA =================
  shopTab: 'cans',
  shop(tab) {
    if (tab) Screens.shopTab = tab;
    const t = Screens.shopTab;
    UI.show(`
      ${Screens.topBar()}
      <div class="ctabs short">
        <button id="sh-cans" class="ctab ${t === 'cans' ? 'on' : ''}" data-tip="${STR.icons.cans}" onclick="Screens.shop('cans')">🥫</button>
        <button id="sh-boots" class="ctab ${t === 'boots' ? 'on' : ''}" data-tip="${STR.icons.boots}" onclick="Screens.shop('boots')">👟</button>
        ${G.player.shopTrip ? `<span class="trip" data-tip="${STR.icons.shopping}">🎽🛍</span>` : ''}
      </div>
      <div class="cbody">${t === 'cans' ? Screens.shopCans() : Screens.shopBoots()}</div>
      <button class="icon-btn back" onclick="Screens.hub()">◄</button>`, 'shop_' + t);
  },
  shopCans() {
    const p = G.player;
    return `<div class="cans">${Object.keys(CANS).map(k => `
      <div class="can-card" id="can-${k}" data-tip="${STR.cans[k]}">
        ${Screens.canSvg(k)}
        <div class="can-eff">${Screens.canEffect(k)}</div>
        <div class="can-stock">×${p.cans[k]}</div>
        <div class="can-price">🪙 ${Economy.canPrice(G, k)}</div>
        <div class="row-center"><button class="btn-sm" onclick="Screens.buyCan('${k}',1)">+1</button><button class="btn-sm" onclick="Screens.buyCan('${k}',5)">+5</button></div>
      </div>`).join('')}</div>`;
  },
  buyCan(k, n) {
    const cost = Economy.canPrice(G, k) * n, ok = Economy.buyCan(G, k, n);
    Screens.shop('cans'); Screens.buyFx(ok, '#can-' + k, cost);
  },
  bootCard(b) {
    const p = G.player, own = p.boots.find(x => x.id === b.id), eq = p.bootEq === b.id;
    const color = b.color || p.look.boot;
    const bonus = Object.entries(b.bonus).map(([k, v]) => `<span>${Drills.icons[k]}+${v}</span>`).join('') || '<span class="dim">·</span>';
    return `<div class="boot-card ${eq ? 'eq' : ''} tier${b.tier}" id="boot-${b.id}">
      <div class="boot-top"><span class="boot-sw" style="background:${color}">👟</span><span class="gold">${TIER_STARS(b.tier)}</span></div>
      <div class="boot-bonus">${bonus}</div>
      <div class="boot-feat">${b.f.map(f => `<span data-tip="${STR.feat[f]}">${FEAT_ICON[f]}</span>`).join('')}</div>
      ${own ? `<div class="boot-dur" data-tip="${STR.icons.durability}">⏳${UI.bar(own.dur, b.dur, '#80cbc4')}</div>` : `<div class="boot-dur" data-tip="${STR.icons.durability}">⏳ ${b.dur}</div>`}
      <div class="boot-btns">
        ${b.price ? `<button class="btn-sm" data-tip="${STR.icons.test}" onclick="Screens.testBoot('${b.id}')">▶</button>` : ''}
        ${own ? (eq ? '<span class="eq-mark">✔</span>' : `<button class="btn-sm" data-tip="${STR.icons.equip}" onclick="Boots.equip(G,'${b.id}');Save.write(G);Screens.shop('boots')">👟✔</button>`)
          + (own.dur < b.dur ? `<button class="btn-sm" data-tip="${STR.icons.repair}" onclick="Screens.repairBoot('${b.id}')">🔧${Boots.repairCost(G, b.id)}</button>` : '')
          : `<button class="btn-sm buy ${p.money >= b.price ? '' : 'off'}" data-tip="${STR.icons.buy}" onclick="Screens.buyBoot('${b.id}')">🪙${b.price}</button>`}
      </div></div>`;
  },
  shopBoots() {
    const list = BOOTS.filter(b => b.price > 0 || Boots.owns(G, b.id));
    return `<div class="boots-grid" id="tscroll">${list.map(Screens.bootCard).join('')}</div>`;
  },
  buyBoot(id) { const d = Boots.def(id), ok = Boots.buy(G, id); Screens.shop('boots'); Screens.buyFx(ok, '#boot-' + id, d.price); },
  repairBoot(id) { const c = Boots.repairCost(G, id), ok = Boots.repair(G, id); Screens.shop('boots'); Screens.buyFx(ok, '#boot-' + id, c); },
  // testar: um chute de prática com a chuteira, sem custo
  testBoot(id) {
    G.player.trialBoot = id;
    const host = UI.show('<div class="mg-host" id="mg-host"></div>', 'minigame').querySelector('#mg-host');
    UI.stage()._screen._stop = () => { host._stop && host._stop(); G.player.trialBoot = null; };
    Drills.run(host, Boots.has(G, 'swerve') ? 'freekick' : 'power', G, { practice: true }, () => { G.player.trialBoot = null; Screens.shop('boots'); });
  },

  // ================= VIDA =================
  lifeTab: 'items',
  life(tab) {
    if (tab) Screens.lifeTab = tab;
    const t = Screens.lifeTab, ls = Life.lifestyle(G);
    const tabs = [['items', '💍'], ['homes', '🏠'], ['vehicles', '🚗'], ['sponsors', '💼'], ['staff', '👔']];
    UI.show(`
      ${Screens.topBar()}
      <div class="ctabs short">${tabs.map(([k, i]) => `<button id="lf-${k}" class="ctab ${t === k ? 'on' : ''}" data-tip="${STR.icons[k]}" onclick="Screens.life('${k}')">${i}</button>`).join('')}
        <div id="lf-style" class="life-bar" data-tip="${STR.icons.lifestyle}">✨ ${UI.bar(ls, 100, '#ce93d8', 'life-bar')}<b>${ls}%</b></div></div>
      <div class="cbody">${t === 'sponsors' ? Screens.lifeSponsors() : t === 'staff' ? Screens.lifeStaff() : Screens.lifeGoods(t)}</div>
      <button class="icon-btn back" onclick="Screens.hub()">◄</button>`, 'life_' + t);
  },
  lifeGoods(cat) {
    const p = G.player;
    return `<div class="goods" id="tscroll">${LIFE[cat].map(d => {
      const o = p.owned[d.id];
      return `<div class="good ${o ? 'own' : ''} ${o && o.cond === 0 ? 'broken' : ''}" id="gd-${d.id}">
        <span class="good-ic">${d.icon}</span>
        <div class="good-fx"><span data-tip="${STR.icons.lifestyle}">✨+${d.lp}</span>${d.rec ? `<span data-tip="${STR.icons.recovery}">⚡+${d.rec}</span>` : ''}${d.unlock ? '<span>🔓🐎</span>' : ''}</div>
        ${o ? (d.wear ? `<div class="good-cond" data-tip="${STR.icons.durability}">${UI.bar(o.cond, 100, o.cond < 30 ? '#ff5252' : '#80cbc4')}</div>` : '<div class="good-cond">♾</div>') : ''}
        ${o ? (o.cond < 100 && d.wear ? `<button class="btn-sm" data-tip="${STR.icons.repair}" onclick="Screens.repairGood('${d.id}')">🔧${Life.repairCost(G, d.id)}</button>` : '<span class="eq-mark">✔</span>')
          : `<button class="btn-sm buy ${p.money >= d.price ? '' : 'off'}" data-tip="${STR.icons.buy}" onclick="Screens.buyGood('${d.id}')">🪙${Util.fmt(d.price)}</button>`}
      </div>`;
    }).join('')}</div>`;
  },
  buyGood(id) { const d = Life.def(id), l0 = Life.lifestyle(G), ok = Life.buy(G, id); Screens.life(); Screens.buyFx(ok, '#gd-' + id, d.price); if (ok) UI.animateBar('#life-bar', l0, Life.lifestyle(G), 100); },
  repairGood(id) { const c = Life.repairCost(G, id), l0 = Life.lifestyle(G), ok = Life.repair(G, id); Screens.life(); Screens.buyFx(ok, '#gd-' + id, c); if (ok) UI.animateBar('#life-bar', l0, Life.lifestyle(G), 100); },
  lifeSponsors() {
    const p = G.player, active = new Set(p.sponsors.map(s => s.id));
    const need = (s) => [['⭐', p.star, s.need.star], ['✨', Life.lifestyle(G), s.need.life], ['📣', Math.round(p.rel.fans), s.need.fans]]
      .map(([i, v, n]) => `<span class="${v >= n ? 'okc' : 'noc'}">${i}${n}</span>`).join('');
    return `<div class="goods" id="tscroll">${SPONSORS.map(s => {
      const a = p.sponsors.find(x => x.id === s.id);
      return `<div class="good spons ${a ? 'own' : ''}"><span class="good-ic">${s.icon}</span>
        <div class="good-fx"><span>🪙${s.pay}/👕</span><span>⏳${a ? a.left : s.dur}</span></div>
        <div class="need">${a ? `<span class="eq-mark">✔</span>` : need(s)}</div></div>`;
    }).join('')}</div>
    <div class="spons-rel" data-tip="${STR.icons.spons}">💲 ${UI.bar(p.rel.spons, 100, REL.spons.color)}<b>${Math.round(p.rel.spons)}%</b></div>`;
  },
  lifeStaff() {
    const p = G.player;
    const card = (type, d) => {
      const cur = p.staff[type], hired = cur && cur.lvl === d.lvl;
      const fx = type === 'agent' ? `<span>💵+${Math.round(d.pct * 100)}%</span><span>✍×${d.signing}</span><span>❗</span>` : `<span>🏃⚡−${Math.round(d.trainCut * 100)}%</span><span>⚡+${d.rec}</span>`;
      return `<div class="good staff ${hired ? 'own' : ''}" id="st-${type}-${d.lvl}"><span class="good-ic">${type === 'agent' ? '🕴' : '🏋'}</span><span class="gold">${'★'.repeat(d.lvl)}</span>
        <div class="good-fx">${fx}</div><div class="good-fx"><span>⏳${hired ? cur.left : d.dur}</span></div>
        ${hired ? '<span class="eq-mark">✔</span>' : `<button class="btn-sm buy ${p.money >= d.price ? '' : 'off'}" data-tip="${STR.icons.hire}" onclick="Screens.hire('${type}',${d.lvl})">🪙${Util.fmt(d.price)}</button>`}</div>`;
    };
    return `<div class="staff-rows"><div class="staff-row" data-tip="${STR.icons.agent}">${STAFF.agent.map(d => card('agent', d)).join('')}</div>
      <div class="staff-row" data-tip="${STR.icons.trainer}">${STAFF.trainer.map(d => card('trainer', d)).join('')}</div></div>`;
  },
  hire(type, lvl) {
    const d = STAFF[type][lvl - 1], go = () => { const ok = Staff.hire(G, type, lvl); Screens.life('staff'); Screens.buyFx(ok, `#st-${type}-${lvl}`, d.price); };
    if (G.player.staff[type]) UI.confirm(type === 'agent' ? '🕴🔁' : '🏋🔁', go); else go();
  },

  // ================= LATAS: beber =================
  drinkMenu(after) {
    const p = G.player;
    Screens._afterDrink = after;
    UI.popup(`<div class="drink-row">${Object.keys(CANS).map(k => `<button class="drink ${p.cans[k] ? '' : 'off'}" data-tip="${STR.cans[k]}" onclick="Screens.drink('${k}')">${Screens.canSvg(k, 48)}<b>×${p.cans[k]}</b><small>${Screens.canEffect(k)}</small></button>`).join('')}</div>
      <div class="row-center"><button class="btn-round" onclick="UI.closePopup()">✖</button><button class="btn-round main" onclick="UI.closePopup();Screens.shop('cans')">🛒</button></div>`);
  },
  drink(k, skill) {
    const p = G.player;
    if (!p.cans[k]) return;
    if (k === 'skill' && !skill) {
      UI.popup(`<div class="pop-icon">🧠+1</div><div class="drink-row">${SKILLS.map(s => `<button class="drink" data-tip="${STR.icons[s]}" onclick="Screens.drink('skill','${s}')"><span style="font-size:40px">${Drills.icons[s]}</span><b>${p.skills[s]}</b></button>`).join('')}</div>`);
      return;
    }
    const e0 = p.energy, out = Economy.drink(G, k, skill);
    Save.write(G); UI.closePopup(); Sound.play('good');
    const after = Screens._afterDrink; Screens._afterDrink = null;
    if (after) after(e0, out); else { Screens.hub(); UI.animateBar('#energy-bar', e0, p.energy, 100); }
  },

  // ================= EVENTOS PÓS-JOGO: patrocínio e parceira(o) =================
  postEvents(done) {
    const s = G.lastMatch, queue = [];
    if (s && s.bootBroke) queue.push(() => Screens.evPopup('👟💥', done2));
    if (s && s.spons && s.spons.lost) queue.push(() => Screens.evPopup(Sponsors.def(s.spons.lost).icon + '💔', done2));
    if (s && s.staffEnded && s.staffEnded.length) queue.push(() => Screens.evPopup(s.staffEnded.map(t => t === 'agent' ? '🕴' : '🏋').join('') + '👋', done2));
    if (s && s.lifeBroke && s.lifeBroke.length) queue.push(() => Screens.evPopup(s.lifeBroke.map(id => Life.def(id).icon).join('') + '🔧', done2));
    if (s && s.bribe) queue.push(() => Screens.evPopup(s.bribe.discovered ? (s.bribe.fired ? '💼🚨🚪' : '💼🚨') : s.bribe.paid ? '💼🪙+' + s.bribe.paid : '💼✖', done2));
    if (s && s.horses) queue.push(() => { UI.toast('🐎🏁', STR.icons.race); Screens._evNext(); });
    if (State.nextFixture(G) && League.date(G.world).kind === 'intl' && State.teamId(G) !== G.player.clubId) queue.push(() => Screens.evPopup('🌍✉ ' + COUNTRIES[G.player.country].flag, done2));
    const ev = Events.next(G);
    if (ev) queue.push(() => Screens.eventPopup(ev, Screens._evNext));
    const offer = Sponsors.maybeOffer(G);
    if (offer) queue.push(() => {
      UI.popup(`<div class="pop-icon">${offer.icon}</div><div class="spons-name">${Util.esc(offer.name)}</div>
        <div class="row-center">🪙 ${offer.pay}/👕 · ⏳ ${offer.dur}</div>
        <div class="row-center"><button class="btn-round" onclick="UI.closePopup();Screens._evNext()">✖</button>
        <button class="btn-round main" onclick="Sponsors.accept(G,'${offer.id}');Save.write(G);UI.closePopup();Sound.play('coin');Screens._evNext()">✔</button></div>`, { locked: true });
    });
    if (Partner.maybeEvent(G)) queue.push(() => {
      UI.popup(`<div class="pop-icon">💑</div><div class="row-center big">${G.player.gender === 'm' ? '👩' : '👨'}❤</div>
        <div class="row-center"><button class="btn-round" onclick="UI.closePopup();Screens._evNext()">✖</button>
        <button class="btn-round main" onclick="Partner.accept(G);Save.write(G);UI.closePopup();Sound.play('star');Screens._evNext()">✔</button></div>`, { locked: true });
    });
    let i = 0;
    function done2() { Screens._evNext(); }
    Screens._evNext = () => { if (i < queue.length) queue[i++](); else { Save.write(G); done && done(); } };
    Screens._evNext();
  },
  evPopup(icon, next) { UI.popup(`<div class="pop-icon">${icon}</div><button class="btn-main" onclick="UI.closePopup();Screens._evNext()">✔</button>`, { locked: true }); void next; },
});
