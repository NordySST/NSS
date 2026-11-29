// Aposentadoria, pontuação final, recordes, prêmios de temporada e conquistas.
var Retire = {
  canRetire(g) { const p = g.player, R = BALANCE.retire; return p.age >= R.minAge || (p.seasonsPlayed || 0) >= 10; },
  forced(g) { return g.player.age >= BALANCE.retire.forcedAge; },
  wealth(g) {
    const p = g.player;
    const goods = Object.keys(p.owned).reduce((s, id) => s + (Life.def(id) ? Life.def(id).price : 0), 0);
    const horses = p.horses.reduce((s, h) => s + Horses.price(h.stars), 0);
    return p.money + goods + horses;
  },
  // gols×10 + assistências×8 + títulos×500 + jogos seleção×50 + prêmios×300 + patrimônio/100 + Star Rating máximo×20
  score(g) {
    const p = g.player, s = p.stats;
    return Math.round(s.goals * 10 + s.assists * 8 + s.titles * 500 + s.intl * 50 + (p.awards || []).length * 300 + Retire.wealth(g) / 100 + p.starMax * 20);
  },
  KEY: 'rag2_records',
  records() { try { return JSON.parse(localStorage.getItem(Retire.KEY) || '[]'); } catch (e) { return []; } },
  retire(g) {
    const p = g.player;
    if (p.retired) return p.finalScore;
    p.retired = true; p.finalScore = Retire.score(g);
    const rec = { name: p.name, score: p.finalScore, age: p.age, goals: p.stats.goals, titles: p.stats.titles, star: p.starMax, country: p.country, date: Date.now() };
    try {
      const list = Retire.records().concat([rec]).sort((a, b) => b.score - a.score).slice(0, 10);
      localStorage.setItem(Retire.KEY, JSON.stringify(list));
    } catch (e) { /* sem armazenamento */ }
    return p.finalScore;
  },
};

var Awards = {
  // prêmios de fim de temporada
  season(g, seasonStats) {
    const A = BALANCE.awards, p = g.player, out = [];
    const avg = seasonStats.ratings.length ? Util.avg(seasonStats.ratings) : 0;
    if (seasonStats.apps >= A.seasonMinApps && avg >= A.seasonAvg) out.push('season');
    if (p.star >= A.worldStar && avg >= A.worldAvg && seasonStats.apps >= A.seasonMinApps) out.push('world');
    out.forEach(k => p.awards.push({ kind: k, season: g.world.season - 1 }));
    return out;
  },
};

var Achievements = {
  rules: {
    contract: (g) => (g.player.clubHistory || []).length > 0 || (g.player.contract.star || 1) > 1,
    goal1: (g) => g.player.stats.goals >= 1, hattrick: (g, c) => c.match && c.match.perf.goals >= 3,
    pass5: (g, c) => c.match && c.match.passes >= 5, pass10: (g, c) => c.match && c.match.passes >= 10,
    assist1: (g) => g.player.stats.assists >= 1, assist3: (g, c) => c.match && c.match.perf.assists >= 3,
    motm1: (g) => g.player.stats.motm >= 1, motm10: (g) => g.player.stats.motm >= 10, motm25: (g) => g.player.stats.motm >= 25, motm50: (g) => g.player.stats.motm >= 50,
    perfect5: (g) => (g.player.perfectStreak || 0) >= 5,
    winLeague1: (g, c) => c.match && c.match.result > 0 && c.match.competition === 'league',
    winCup1: (g, c) => c.match && c.match.result > 0 && (c.match.competition === 'ncup' || c.match.competition === 'ccup'),
    cup: (g) => (g.player.trophies || []).some(t => t.kind !== 'league'), league: (g) => (g.player.trophies || []).some(t => t.kind === 'league' && t.tier === 0),
    lowerTitle: (g) => (g.player.trophies || []).some(t => t.kind === 'league' && t.tier > 0),
    win5: (g, c) => c.match && c.match.margin >= 5,
    goals20s: (g) => g.player.season.goals >= 20, passes200s: (g) => g.player.season.passes >= 200, assists20s: (g) => g.player.season.assists >= 20,
    goals50: (g) => g.player.stats.goals >= 50, goals100: (g) => g.player.stats.goals >= 100,
    buyCan: (g) => Object.values(g.player.cans).some(n => n > 0), buyBoots: (g) => g.player.boots.some(b => b.id !== 'b0'),
    buySuper: (g) => g.player.boots.some(b => Boots.def(b.id).tier === 3),
    allItems: (g) => LIFE.items.every(d => g.player.owned[d.id]), allHomes: (g) => LIFE.homes.every(d => g.player.owned[d.id]), allVehicles: (g) => LIFE.vehicles.every(d => g.player.owned[d.id]),
    life100: (g) => Life.lifestyle(g) >= 100, roulette: (g) => !!g.player.rouletteWin, partner: (g) => !!g.player.partner,
    rel100boss: (g) => g.player.rel.boss >= 100, rel100team: (g) => g.player.rel.team >= 100, rel100fans: (g) => g.player.rel.fans >= 100,
    rel100love: (g) => !!g.player.partner && g.player.rel.love >= 100, rel100spons: (g) => g.player.rel.spons >= 100,
    happy100: (g) => Rel.happiness(g) >= 100, trainer: (g) => !!g.player.staff.trainer, agent: (g) => !!g.player.staff.agent,
    national: (g) => g.player.stats.intl >= 1, worldBest: (g) => (g.player.awards || []).some(a => a.kind === 'world'),
  },
  // retorna as conquistas desbloqueadas agora
  check(g, ctx = {}) {
    const got = g.player.achievements = g.player.achievements || {}, out = [];
    for (const [id] of ACHIEVEMENTS) {
      if (got[id]) continue;
      const f = Achievements.rules[id];
      try { if (f && f(g, ctx)) { got[id] = { season: g.world.season }; out.push(id); } } catch (e) { /* ignora */ }
    }
    return out;
  },
};
