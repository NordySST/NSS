// Acontecimentos entre partidas, suborno e lesões.
var Events = {
  // sorteia um acontecimento depois da partida (ou nenhum)
  next(g) {
    const E = BALANCE.events, p = g.player;
    if (RNG.chance(E.bribeChance) && !p.bribe) return { kind: 'bribe', amount: Math.max(BALANCE.bribe.amountMin, p.contract.wage * BALANCE.bribe.amountWages) };
    if (!RNG.chance(E.chancePerMatch)) return null;
    if (p.partner && p.rel.love < BALANCE.relationships.loveLowDilemma && RNG.chance(0.6)) return { kind: 'dilemma', ev: RNG.pick(EVENTS.loveLow) };
    const r = RNG.next();
    if (r < E.mandatoryShare) return { kind: 'mandatory', ev: RNG.pick(EVENTS.mandatory) };
    if (r < E.mandatoryShare + E.pressShare) return { kind: 'press', ev: EVENTS.press };
    const pool = EVENTS.dilemmas.filter(d => d.id !== 'trip' || p.partner);
    return { kind: 'dilemma', ev: RNG.pick(pool) };
  },
  // aplica os efeitos de uma opção (e o risco escondido)
  apply(g, fx, risk) {
    const p = g.player, out = { rel: {}, energy: 0, money: 0, injury: 0, skill: null };
    for (const [k, v] of Object.entries(fx || {})) {
      if (k === 'energy') out.energy = Energy.spend(g, -v) ;
      else if (k === 'money') {
        const m = v === 'wage2' ? p.contract.wage * 2 + 5 : v === 'lose' ? -Math.min(p.money, Math.max(5, Math.round(p.money * 0.1))) : v;
        p.money += m; out.money = m;
      } else if (k === 'love' && !p.partner) continue;
      else { out.rel[k] = Rel.add(g, k, v); Rel.attend(g, k); }
    }
    if (risk && RNG.chance(risk.p)) {
      if (risk.injury) out.injury = Injury.add(g, risk.injury);
      if (risk.skill) { const k = RNG.pick(SKILLS); const b = p.skills[k]; p.skills[k] = Math.max(0, b + risk.skill); out.skill = { k, d: p.skills[k] - b }; }
    }
    return out;
  },
  mandatory(g, ev) {
    Energy.spend(g, BALANCE.energy.eventCost);
    return Events.apply(g, ev.fx);
  },
};

var Injury = {
  add(g, n) { const [a, b] = BALANCE.injury.matches; const m = n || RNG.int(a, b); g.player.injury = Math.max(g.player.injury || 0, m); return m; },
  // risco de lesão num lance com empenho máximo e energia baixa
  momentRisk(g, effort) {
    const I = BALANCE.injury;
    if (effort === 3 && g.player.energy < I.energyBelow && RNG.chance(I.chance)) return Injury.add(g);
    return 0;
  },
  out(g) { return (g.player.injury || 0) > 0; },
};

var Bribe = {
  accept(g, amount) { g.player.bribe = { amount }; },
  // depois da partida: paga se o time perdeu; pode ser descoberto (punição enorme e possível demissão)
  settle(g, result) {
    const p = g.player, b = p.bribe, B = BALANCE.bribe;
    if (!b) return null;
    p.bribe = null;
    const out = { paid: 0, discovered: false, fired: false };
    if (RNG.chance(B.discover + (result >= 0 ? 0.15 : 0))) {
      out.discovered = true;
      ['boss', 'fans', 'spons'].forEach(k => Rel.add(g, k, -B.punish));
      p.sponsors = [];
      if (RNG.chance(B.fireChance)) {
        out.fired = true;
        const w = g.world, c = w.clubs[p.clubId];
        const lowest = w.countries[c.country].divisions[w.countries[c.country].divisions.length - 1];
        const to = RNG.pick(lowest.teams.filter(id => id !== p.clubId));
        p.clubId = to; p.contract = Contract.base(Math.max(1, Math.round(p.star / 2)));
        const N = BALANCE.relationships.newClub; p.rel.boss = N.boss - 20; p.rel.team = N.team; p.rel.fans = N.fans - 20;
        out.newClub = to;
      }
    } else if (result < 0) { p.money += b.amount; out.paid = b.amount; }
    return out;
  },
};
