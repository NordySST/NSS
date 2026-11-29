// Avanço da carreira: datas do calendário, jogos em que o clube não joga, fim de temporada e títulos.
var Career = {
  // avança o calendário depois do jogo do jogador e pula datas em que o clube dele não joga
  advance(g) {
    const out = { season: null, skipped: 0, window: 0 };
    const w = g.world, p = g.player;
    const step = () => {
      const d = League.date(w);
      const tierBefore = w.clubs[p.clubId].tier;
      const s = League.advance(w);
      if (d.kind === 'league' && d.round === BALANCE.transfers.midSeasonAfterRound) out.window += Transfers.window(g);
      if (s) out.season = Career.seasonEnd(g, s, tierBefore);
    };
    step();
    let guard = 0;
    while (!State.nextFixture(g) && guard++ < 100) { out.skipped++; step(); }
    return out;
  },

  seasonEnd(g, s, tierBefore) {
    const p = g.player, w = g.world, club = w.clubs[p.clubId], code = club.country;
    const table = s.finalTables[code][tierBefore];
    const pos = table.indexOf(p.clubId) + 1;
    const trophies = [];
    if (s.champions[code][tierBefore] === p.clubId) trophies.push({ kind: 'league', tier: tierBefore });
    if (s.cups[code] === p.clubId) trophies.push({ kind: 'ncup' });
    if (s.continental === p.clubId) trophies.push({ kind: 'ccup' });
    trophies.forEach(t => { p.stats.titles++; (p.trophies = p.trophies || []).push({ ...t, season: s.season, clubId: p.clubId }); });
    const moved = s.moves.find(([id]) => id === p.clubId);
    const awards = Awards.season(g, p.season);
    p.age++;
    p.seasonsPlayed = (p.seasonsPlayed || 0) + 1;
    p.season = { apps: 0, goals: 0, assists: 0, passes: 0, ratings: [] };
    const tourn = s.tourn && s.tourn.winner === w.nations[p.country] && p.stats.intl > 0 ? s.tourn.t : null;
    if (tourn) { p.stats.titles++; (p.trophies = p.trophies || []).push({ kind: tourn, season: s.season, clubId: w.nations[p.country] }); trophies.push({ kind: tourn }); }
    const offers = Transfers.window(g);
    return { season: s.season, pos, tier: tierBefore, trophies, awards, moved: moved ? (moved[1] < tierBefore ? 'up' : 'down') : null, offers, age: p.age, forcedRetire: Retire.forced(g) };
  },

  // contrato acabou: o clube oferece renovação pelo valor base; se ignorar, renova sozinho no próximo jogo
  checkContract(g) {
    const p = g.player;
    if (p.contract.matchesLeft > 0) return false;
    if (!(p.offers || []).some(o => o.renew)) (p.offers = p.offers || []).unshift({ clubId: p.clubId, renew: true, contract: Contract.base(p.star) });
    return true;
  },
  autoRenewIfExpired(g) {
    const p = g.player;
    if (p.contract.matchesLeft > 0) return false;
    Contract.sign(g, Contract.base(p.star));
    p.offers = (p.offers || []).filter(o => !o.renew);
    return true;
  },
  // selo "!" no botão Carreira
  pending(g) {
    const p = g.player;
    // o "!" de renegociação só aparece com agente
    return (p.offers || []).length > 0 || (!!p.staff.agent && Contract.canRenegotiate(g).ok);
  },
};
