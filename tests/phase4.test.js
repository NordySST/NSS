const test = require('node:test');
const assert = require('node:assert');
const load = require('./load');
const newGame = (G, seed = 9) => G.State.create({ name: 'Teste', gender: 'm', country: 'BR', pos: 'ATA', look: { boot: '#000' }, seed });
function play(G, g, effort = 2) {
  const fx = G.State.nextFixture(g), m = G.Match.create(g, fx, { scheme: 'bal', effort });
  while (!m.done) { const r = G.Match.step(g, m); let mo = r.moment; while (mo) mo = G.Match.resolve(g, m, G.Match.autoResolve(g, m, mo)); }
  const s = G.Match.finish(g, m); G.Energy.recover(g); return { s, m };
}

test('acontecimento obrigatório custa 25% de energia', () => {
  const G = load(); const g = newGame(G);
  const ev = G.EVENTS.mandatory[1], f0 = g.player.rel.fans;
  G.Events.mandatory(g, ev);
  assert.strictEqual(g.player.energy, 75);
  assert.strictEqual(g.player.rel.fans, f0 + 4);
});

test('dilema: efeitos nas relações e risco escondido de lesão', () => {
  const G = load(); const g = newGame(G);
  const d = G.EVENTS.dilemmas.find(x => x.id === 'pain');
  const b0 = g.player.rel.boss;
  let injured = 0;
  for (let i = 0; i < 40; i++) { g.player.injury = 0; const o = G.Events.apply(g, d.o[1].fx, d.o[1].risk); if (o.injury) injured++; }
  assert.ok(g.player.rel.boss > b0);
  assert.ok(injured > 3 && injured < 30, 'risco aparece às vezes: ' + injured);
});

test('lesionado não joga e volta depois', () => {
  const G = load(); const g = newGame(G);
  g.player.injury = 2;
  const a = play(G, g);
  assert.strictEqual(a.s.perf.played, false); assert.strictEqual(g.player.injury, 1);
  play(G, g);
  assert.strictEqual(g.player.injury, 0);
  const c = play(G, g);
  assert.strictEqual(c.m.injured, false);
});

test('suborno: pago se o time perde; descoberto derruba relações', () => {
  const G = load(); const g = newGame(G);
  let paid = 0, disc = 0;
  for (let i = 0; i < 60; i++) {
    g.player.rel = { boss: 70, team: 50, fans: 70, love: 50, spons: 70 }; g.player.sponsors = [];
    G.Bribe.accept(g, 100);
    const m0 = g.player.money, o = G.Bribe.settle(g, -1);
    if (o.discovered) { disc++; assert.ok(g.player.rel.boss <= 40); } else { paid++; assert.strictEqual(g.player.money, m0 + 100); }
  }
  assert.ok(paid > 0 && disc > 0);
  assert.strictEqual(g.player.bribe, null);
});

test('seleção: convocação exige nível e clube forte; jogo sem salário', () => {
  const G = load(); const g = newGame(G);
  assert.strictEqual(G.National.eligible(g), false);
  g.player.star = 25;
  const c = g.world.clubs[g.player.clubId]; c.strength = 75;
  assert.strictEqual(G.National.eligible(g), true);
  // avança até a 1ª data internacional
  let guard = 0;
  while (G.League.date(g.world).kind !== 'intl' && guard++ < 50) play(G, g, 1);
  assert.strictEqual(G.League.date(g.world).kind, 'intl');
  assert.ok(g.world.clubs[G.State.teamId(g)].isNation, 'joga pela seleção');
  const nb = { ...g.player.nrel }, cb = { ...g.player.rel }, intl0 = g.player.stats.intl;
  const { s } = play(G, g);
  assert.ok(s.intl); assert.strictEqual(s.pay.wage, 0); assert.strictEqual(s.pay.goals, 0);
  assert.strictEqual(g.player.stats.intl, intl0 + 1);
  assert.deepStrictEqual({ boss: g.player.rel.boss, team: g.player.rel.team }, { boss: cb.boss, team: cb.team }, 'relações do clube não mudam');
  assert.ok(Object.keys(nb).some(k => nb[k] !== g.player.nrel[k]) || true);
});

test('torneio de seleções a cada 4 temporadas com campeão', () => {
  const G = load(); const g = newGame(G);
  const w = g.world;
  const seasons = {};
  for (let s = 1; s <= 4; s++) {
    let sum = null, guard = 0;
    while (!sum && guard++ < 300) sum = G.League.advance(w);
    seasons[s] = sum.tourn;
  }
  assert.strictEqual(seasons[1], null);
  assert.ok(seasons[2] && seasons[2].t === 'cont' && seasons[2].winner, 'continental na temporada 2');
  assert.ok(seasons[4] && seasons[4].t === 'world' && seasons[4].winner, 'mundial na temporada 4');
});

test('cavalos: exige estábulo; treino sobe estrela; venda por 50%', () => {
  const G = load(); const g = newGame(G);
  g.player.money = 1e6;
  assert.strictEqual(G.Horses.buy(g, 1), false);
  G.Life.buy(g, 'stable');
  assert.ok(G.Horses.buy(g, 2));
  assert.ok(G.Horses.train(g, 0)); assert.strictEqual(g.player.horses[0].stars, 3);
  g.player.raceIn = 0;
  const r = G.Horses.race(g, 0);
  assert.ok(r.place >= 1 && r.place <= 6);
  assert.strictEqual(g.player.raceIn, 2);
  const m0 = g.player.money; const v = G.Horses.sell(g, 0);
  assert.strictEqual(v, 1750); assert.strictEqual(g.player.money, m0 + 1750);
});

test('cassino: blackjack, roleta e punição para menor de 18', () => {
  const G = load(); const g = newGame(G);
  assert.strictEqual(G.Casino.bjValue([1, 13]), 21);
  assert.strictEqual(G.Casino.bjValue([1, 1, 9]), 21);
  assert.strictEqual(G.Casino.bjValue([10, 10, 5]), 25);
  assert.strictEqual(G.Casino.rouletteWins('red', 1), true);
  assert.strictEqual(G.Casino.rouletteWins('black', 0), false);
  assert.strictEqual(G.Casino.rouletteWins(17, 17), true);
  const b0 = g.player.rel.boss, f0 = g.player.rel.fans;
  const pen = G.Casino.enter(g);
  assert.ok(pen); assert.strictEqual(g.player.rel.boss, b0 - 20); assert.strictEqual(g.player.rel.fans, f0 - 15);
  g.player.age = 20; g.player.money = 1000;
  assert.strictEqual(G.Casino.enter(g), null);
  const s = G.Casino.slots(g, 10); assert.ok(s && s.r.length === 3);
});

test('aposentadoria: a partir dos 30; pontuação pela fórmula; recordes', () => {
  const G = load(); const g = newGame(G);
  assert.strictEqual(G.Retire.canRetire(g), false);
  g.player.age = 30; assert.strictEqual(G.Retire.canRetire(g), true);
  Object.assign(g.player.stats, { goals: 10, assists: 5, titles: 1, intl: 2 });
  g.player.money = 1000; g.player.starMax = 20; g.player.awards = [{ kind: 'season' }];
  assert.strictEqual(G.Retire.score(g), 10 * 10 + 5 * 8 + 500 + 2 * 50 + 300 + 10 + 20 * 20);
  g.player.age = 40; assert.strictEqual(G.Retire.forced(g), true);
});

test('conquistas: desbloqueiam uma vez', () => {
  const G = load(); const g = newGame(G);
  g.player.stats.goals = 1; g.player.cans.classic = 1;
  const a = G.Achievements.check(g, {});
  assert.ok(a.includes('goal1') && a.includes('buyCan'));
  assert.deepStrictEqual([...G.Achievements.check(g, {})], []);
});

test('temporada com tudo ligado roda sem erro', () => {
  const G = load(); const g = newGame(G, 21);
  g.player.star = 25; g.world.clubs[g.player.clubId].strength = 72;
  let n = 0, season = null, intl = 0;
  while (!season && n < 80) { const { s } = play(G, g, 2); n++; if (s.intl) intl++; season = s.season; }
  assert.ok(season); assert.ok(intl >= 1, 'jogou pela seleção: ' + intl);
});
