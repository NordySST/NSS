// Transferências: propostas de outros clubes (fim de temporada, janela do meio e pedido do jogador).
var Transfers = {
  // nível de clube que se interessa: depende de Star Rating, torcida e valor de mercado
  targetStrength(g) {
    const T = BALANCE.transfers, p = g.player;
    const value = Progression.marketValue(g);
    return T.targetStrength[0] + p.star * T.targetStrength[1] + (p.rel.fans - 50) * T.fansWeight + Math.log10(1 + value) * 2;
  },
  generate(g, n) {
    const T = BALANCE.transfers, p = g.player, w = g.world;
    const target = Transfers.targetStrength(g);
    const foreign = p.star >= T.foreignFromStar;
    const taken = new Set((p.offers || []).map(o => o.clubId));
    const cands = Object.values(w.clubs).filter(c => !c.isNation && c.id !== p.clubId && !taken.has(c.id) && (foreign || c.country === p.country)
      && Math.abs(c.strength - target) < T.spread);
    const picks = RNG.shuffle(cands).slice(0, n);
    p.offers = p.offers || [];
    picks.forEach(c => {
      const b = Contract.base(p.star);
      const k = 0.9 + RNG.next() * 0.3 + (c.strength - target) / 100;
      p.offers.push({ clubId: c.id, contract: { ...b, wage: Math.max(1, Math.round(b.wage * k)), goalBonus: Math.max(1, Math.round(b.goalBonus * k)), matchesLeft: RNG.pick([34, 51, 68]) } });
    });
    return picks.length;
  },
  window(g) { return Transfers.generate(g, RNG.int(BALANCE.transfers.offersMin, BALANCE.transfers.offersMax)); },
  accept(g, idx) {
    const p = g.player, o = p.offers[idx];
    if (!o) return false;
    if (o.renew) { Contract.sign(g, o.contract); p.offers = p.offers.filter(x => x !== o); return true; }
    p.clubId = o.clubId;
    Contract.sign(g, o.contract);
    // luvas: com agente, recebe um múltiplo do salário ao assinar
    o.signingFee = o.contract.wage * Staff.signingMult(g);
    p.money += o.signingFee;
    g.lastSigning = o.signingFee;
    const N = BALANCE.relationships.newClub;
    p.rel.boss = N.boss; p.rel.team = N.team; p.rel.fans = N.fans;
    p.captain = false; p.captainStreak = 0;
    p.offers = [];
    p.transferRequest = null;
    p.clubHistory = (p.clubHistory || []).concat([{ season: g.world.season, clubId: o.clubId }]);
    return true;
  },
  decline(g, idx) { g.player.offers.splice(idx, 1); },
  // pedir transferência: técnico −10 e a lista abre em 1–3 partidas
  request(g) {
    const p = g.player, R = BALANCE.transfers.requestDelay;
    if (p.transferRequest) return false;
    Rel.add(g, 'boss', -BALANCE.relationships.transferRequestPenalty);
    p.transferRequest = { in: RNG.int(R[0], R[1]) };
    return true;
  },
  // chamado a cada partida
  tick(g) {
    const p = g.player;
    if (p.transferRequest && --p.transferRequest.in <= 0) { p.transferRequest = null; return Transfers.generate(g, RNG.int(2, 3)); }
    return 0;
  },
};
