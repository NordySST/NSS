// Economia e vida: latas de energia, chuteiras, estilo de vida, patrocínios, staff e parceira(o).
var Economy = {
  // ----- latas "Raio" -----
  canPrice(g, type) {
    const N = BALANCE.nrg, star = Math.min(g.player.star, N.capAtStar);
    return Math.max(1, Math.round(N.classicBase * (1 + N.priceGrowthPerStar * (star - 1)) * CANS[type].mult));
  },
  buyCan(g, type, n = 1) {
    const p = g.player, cost = Economy.canPrice(g, type) * n;
    if (p.money < cost || p.cans[type] + n > BALANCE.nrg.maxStock) return false;
    p.money -= cost; p.cans[type] += n;
    return true;
  },
  // bebe uma lata: energia cheia + efeito extra. skill = habilidade escolhida (lata Foco)
  drink(g, type, skill) {
    const p = g.player, N = BALANCE.nrg;
    if (!p.cans[type]) return null;
    p.cans[type]--;
    const out = { energy: 100 - p.energy, rel: {}, skills: {} };
    p.energy = 100;
    const addSkill = (k) => { if (p.skills[k] < BALANCE.skills.max) { p.skills[k]++; out.skills[k] = 1; } p.sinceTrain[k] = 0; };
    if (type === 'skill') addSkill(skill || Util.lowestKey(p.skills, SKILLS));
    if (type === 'social') Rel.KEYS.forEach(k => { if (k !== 'love' || p.partner) { out.rel[k] = Rel.add(g, k, N.socialRel); Rel.attend(g, k); } });
    if (type === 'bolt') {
      Rel.KEYS.filter(k => k !== 'love' || p.partner).sort((a, b) => p.rel[a] - p.rel[b]).slice(0, 3).forEach(k => { out.rel[k] = Rel.add(g, k, N.boltRel); Rel.attend(g, k); });
      SKILLS.slice().sort((a, b) => p.skills[a] - p.skills[b]).slice(0, N.boltSkills).forEach(addSkill);
    }
    return out;
  },
};

var Boots = {
  def(id) { return BOOTS.find(b => b.id === id); },
  equipped(g) { const p = g.player; const id = p.trialBoot || p.bootEq; if (!id) return null; const own = p.boots.find(b => b.id === id); return own || p.trialBoot ? { ...Boots.def(id), dur: own ? own.dur : 99 } : null; },
  bonus(g) { const e = Boots.equipped(g); return e && e.dur > 0 ? e.bonus : {}; },
  has(g, feature) { const e = Boots.equipped(g); return !!(e && e.dur > 0 && e.f.includes(feature)); },
  color(g) { const e = Boots.equipped(g); return e && e.color ? e.color : g.player.look.boot; },
  owns(g, id) { return g.player.boots.some(b => b.id === id); },
  buy(g, id) {
    const p = g.player, d = Boots.def(id);
    if (!d || p.money < d.price || Boots.owns(g, id)) return false;
    p.money -= d.price; p.boots.push({ id, dur: d.dur }); p.bootEq = id;
    return true;
  },
  equip(g, id) { if (Boots.owns(g, id)) { g.player.bootEq = id; return true; } return false; },
  // desgaste por partida; ao zerar a chuteira some
  wear(g) {
    const p = g.player, own = p.boots.find(b => b.id === p.bootEq);
    if (!own) return null;
    own.dur--;
    if (own.dur <= 0) { p.boots = p.boots.filter(b => b !== own); p.bootEq = p.boots[0] ? p.boots[0].id : null; return own.id; }
    return null;
  },
  repairCost(g, id) {
    const own = g.player.boots.find(b => b.id === id), d = Boots.def(id);
    if (!own) return 0;
    const base = d.price || 10;
    return Math.max(1, Math.round(base * BALANCE.boots.repairPct * (1 - own.dur / d.dur)));
  },
  repair(g, id) {
    const own = g.player.boots.find(b => b.id === id), c = Boots.repairCost(g, id);
    if (!own || own.dur >= Boots.def(id).dur || g.player.money < c) return false;
    g.player.money -= c; own.dur = Boots.def(id).dur;
    return true;
  },
};

var Life = {
  all() { return ['items', 'homes', 'vehicles'].flatMap(cat => LIFE[cat].map(x => ({ ...x, cat }))); },
  def(id) { return Life.all().find(x => x.id === id); },
  owns(g, id) { return !!g.player.owned[id]; },
  // estilo de vida = soma dos pontos dos bens (itens gastos valem menos; quebrados não valem)
  lifestyle(g) {
    let s = 0;
    for (const [id, o] of Object.entries(g.player.owned)) {
      const d = Life.def(id); if (!d) continue;
      if (o.cond > BALANCE.life.brokenAt) s += d.lp * (0.5 + 0.5 * o.cond / 100);
    }
    return Math.round(Math.min(BALANCE.life.maxLifestyle, s));
  },
  buy(g, id) {
    const p = g.player, d = Life.def(id);
    if (!d || p.money < d.price || p.owned[id]) return false;
    p.money -= d.price; p.owned[id] = { cond: 100 };
    return true;
  },
  wear(g) {
    const broke = [];
    for (const [id, o] of Object.entries(g.player.owned)) {
      const d = Life.def(id); if (!d || !d.wear) continue;
      const was = o.cond;
      o.cond = Math.max(0, o.cond - d.wear);
      if (was > 0 && o.cond === 0) broke.push(id);
    }
    return broke;
  },
  repairCost(g, id) { const o = g.player.owned[id], d = Life.def(id); return o ? Math.max(1, Math.round(d.price * BALANCE.life.repairPct * (1 - o.cond / 100))) : 0; },
  repair(g, id) {
    const o = g.player.owned[id], c = Life.repairCost(g, id);
    if (!o || o.cond >= 100 || g.player.money < c) return false;
    g.player.money -= c; o.cond = 100;
    return true;
  },
  // imóveis aumentam a recuperação de energia depois do jogo (o melhor conta inteiro, os outros um pouco)
  recoveryBonus(g) {
    const L = BALANCE.life;
    const recs = Object.entries(g.player.owned).map(([id, o]) => ({ d: Life.def(id), o })).filter(x => x.d && x.d.rec && x.o.cond > 0).map(x => x.d.rec).sort((a, b) => b - a);
    if (!recs.length) return 0;
    return Math.min(L.recCap, recs[0] + (recs.length - 1) * L.homeExtraRec);
  },
  unlocked(g, what) { return Object.keys(g.player.owned).some(id => { const d = Life.def(id); return d && d.unlock === what; }); },
};

var Sponsors = {
  def(id) { return SPONSORS.find(s => s.id === id); },
  meets(g, s) { const p = g.player; return p.star >= s.need.star && Life.lifestyle(g) >= s.need.life && p.rel.fans >= s.need.fans; },
  eligible(g) { const act = new Set(g.player.sponsors.map(s => s.id)); return SPONSORS.filter(s => !act.has(s.id) && Sponsors.meets(g, s)); },
  // depois de cada partida pode chegar uma proposta (mais provável com estilo de vida alto)
  maybeOffer(g) {
    const S = BALANCE.sponsors;
    if (g.player.sponsors.length >= S.maxActive) return null;
    const el = Sponsors.eligible(g);
    if (!el.length) return null;
    const chance = S.offerChance * (0.6 + Life.lifestyle(g) / 100 * S.lifeWeight);
    if (!RNG.chance(chance)) return null;
    return el.sort((a, b) => b.pay - a.pay)[0];
  },
  accept(g, id) { const s = Sponsors.def(id); g.player.sponsors.push({ id, left: s.dur }); },
  pay(g) { return g.player.sponsors.reduce((t, s) => t + Sponsors.def(s.id).pay, 0); },
  // fim de contratos; relação com patrocinadores abaixo de 25% faz perder um
  tick(g) {
    const p = g.player, out = { ended: [], lost: null };
    p.sponsors.forEach(s => s.left--);
    out.ended = p.sponsors.filter(s => s.left <= 0).map(s => s.id);
    p.sponsors = p.sponsors.filter(s => s.left > 0);
    if (p.sponsors.length && p.rel.spons < BALANCE.relationships.sponsLoseBelow) {
      const lost = RNG.pick(p.sponsors); p.sponsors = p.sponsors.filter(s => s !== lost); out.lost = lost.id;
    }
    return out;
  },
};

var Staff = {
  get(g, type) { const s = g.player.staff[type]; return s ? { ...STAFF[type][s.lvl - 1], left: s.left } : null; },
  hire(g, type, lvl) {
    const d = STAFF[type][lvl - 1], p = g.player;
    if (!d || p.money < d.price) return false;
    p.money -= d.price; p.staff[type] = { lvl, left: d.dur };
    return true;
  },
  tick(g) {
    const out = [];
    for (const t of ['agent', 'trainer']) {
      const s = g.player.staff[t];
      if (s && --s.left <= 0) { g.player.staff[t] = null; out.push(t); }
    }
    return out;
  },
  agentPct(g) { const a = Staff.get(g, 'agent'); return a ? a.pct : 0; },
  signingMult(g) { const a = Staff.get(g, 'agent'); return a ? a.signing : 0; },
  trainCut(g) { const t = Staff.get(g, 'trainer'); return t ? t.trainCut : 0; },
  recBonus(g) { const t = Staff.get(g, 'trainer'); return t ? t.rec : 0; },
};

var Partner = {
  eligible(g) { const P = BALANCE.partner, p = g.player; return !p.partner && Life.lifestyle(g) >= P.lifestyle && p.rel.fans >= P.fans; },
  maybeEvent(g) { return Partner.eligible(g) && RNG.chance(BALANCE.partner.chance); },
  accept(g) { const p = g.player; p.partner = { since: g.world.season, gender: p.gender === 'm' ? 'f' : 'm' }; p.rel.love = BALANCE.partner.startLove; },
  end(g) { const p = g.player; p.partner = null; p.rel.love = 50; },
};

Util.lowestKey = (obj, keys) => keys.slice().sort((a, b) => obj[a] - obj[b])[0];
