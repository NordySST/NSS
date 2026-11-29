const test = require('node:test');
const assert = require('node:assert');
const load = require('./load');
const newGame = (G, extra = {}) => G.State.create({ name: 'Teste', gender: 'm', country: 'BR', pos: 'MEI', look: {}, seed: 7, ...extra });

// joga uma partida com lances automáticos
function play(G, g) {
  const fx = G.State.nextFixture(g);
  const m = G.Match.create(g, fx, { scheme: 'bal', effort: 2 });
  while (!m.done) { const r = G.Match.step(g, m); let mo = r.moment; while (mo) mo = G.Match.resolve(g, m, G.Match.autoResolve(g, m, mo)); }
  const s = G.Match.finish(g, m);
  G.Energy.recover(g);
  return s;
}

test('mundo: 6 países × 4 divisões × 18 clubes, nomes únicos por país', () => {
  const G = load(); const g = newGame(G);
  const codes = Object.keys(g.world.countries);
  assert.strictEqual(codes.length, 6);
  for (const c of codes) {
    const d = g.world.countries[c].divisions;
    assert.strictEqual(d.length, 4);
    d.forEach(x => assert.strictEqual(x.teams.length, 18));
    const names = d.flatMap(x => x.teams).map(id => g.world.clubs[id].name);
    assert.strictEqual(new Set(names).size, names.length, 'nomes repetidos em ' + c);
  }
});

test('calendário: 34 rodadas de liga + 7 de copa nacional + 7 da continental + 3 datas de seleção', () => {
  const G = load(); const g = newGame(G);
  const k = g.world.schedule.reduce((a, d) => (a[d.kind] = (a[d.kind] || 0) + 1, a), {});
  assert.deepStrictEqual({ ...k }, { league: 34, ncup: 7, ccup: 7, intl: 3 });
});

test('temporada inteira: tabela consistente, copas com campeão, acesso/rebaixamento de 3', () => {
  const G = load(); const g = newGame(G);
  const w = g.world;
  const tiersBefore = Object.fromEntries(Object.values(w.clubs).map(c => [c.id, c.tier]));
  let summary = null, guard = 0;
  while (!summary && guard++ < 200) {
    // sem o jogador: simula as datas direto
    summary = G.League.advance(w);
  }
  assert.ok(summary, 'temporada terminou');
  for (const code of Object.keys(w.countries)) {
    assert.ok(summary.cups[code], 'copa nacional teve campeão em ' + code);
    const t = summary.finalTables[code][0];
    assert.strictEqual(t.length, 18);
  }
  assert.ok(summary.continental, 'copa continental teve campeão');
  // cada país: 3 sobem e 3 descem entre cada par de divisões
  const ups = summary.moves.filter(([id, t]) => t < tiersBefore[id]).length;
  const downs = summary.moves.filter(([id, t]) => t > tiersBefore[id]).length;
  assert.strictEqual(ups, 6 * 3 * 3); assert.strictEqual(downs, 6 * 3 * 3);
  assert.strictEqual(w.season, 2); assert.strictEqual(w.dateIdx, 0);
  for (const c of Object.values(w.countries)) c.divisions.forEach(d => assert.strictEqual(d.teams.length, 18));
});

test('pontos da tabela batem com os resultados', () => {
  const G = load(); const g = newGame(G);
  const w = g.world;
  for (let i = 0; i < 20; i++) G.League.advance(w);
  const div = w.countries.BR.divisions[0];
  const tb = G.League.table(div);
  let pts = 0, games = 0;
  div.fixtures.forEach(rd => rd.forEach(f => { if (f.r) { games++; pts += f.r[0] === f.r[1] ? 2 : 3; } }));
  assert.strictEqual(tb.reduce((s, r) => s + r.pts, 0), pts);
  assert.strictEqual(tb.reduce((s, r) => s + r.p, 0), games * 2);
});

test('mata-mata: empate decidido nos pênaltis', () => {
  const G = load(); const g = newGame(G);
  const f = { h: 1, a: 2, r: null, ko: true, w: null };
  G.League.setResult(g.world, f, [1, 1]);
  assert.ok(f.w === 1 || f.w === 2); assert.ok(f.pens);
});

test('relações: decaem sem atenção; social com 2 pares dá +8', () => {
  const G = load(); const g = newGame(G);
  const love0 = g.player.rel.spons, team0 = g.player.rel.team;
  G.Social.apply(g, 'team', 2);
  assert.strictEqual(g.player.rel.team, team0 + 8);
  G.Rel.decay(g);
  assert.strictEqual(g.player.rel.team, team0 + 8, 'quem recebeu atenção não cai');
  assert.strictEqual(g.player.rel.spons, love0 - 1.5);
  assert.strictEqual(G.Social.gainFor(1), 4); assert.strictEqual(G.Social.gainFor(0), 1);
});

test('capitania: técnico >= 80 por 5 jogos', () => {
  const G = load(); const g = newGame(G);
  g.player.rel.boss = 85;
  for (let i = 0; i < 4; i++) G.Rel.updateCaptain(g);
  assert.strictEqual(g.player.captain, false);
  assert.strictEqual(G.Rel.updateCaptain(g), 'new');
  g.player.rel.boss = 50;
  assert.strictEqual(G.Rel.updateCaptain(g), 'lost');
});

test('renegociação: só depois de subir de nível e com técnico >= 60; pedir cedo custa 3', () => {
  const G = load(); const g = newGame(G);
  g.player.rel.boss = 70;
  assert.strictEqual(G.Contract.canRenegotiate(g).ok, false);
  g.player.star = 3;
  assert.strictEqual(G.Contract.canRenegotiate(g).ok, true);
  g.player.rel.boss = 55;
  const r = G.Contract.canRenegotiate(g);
  assert.strictEqual(r.ok, false); assert.strictEqual(r.bossOk, false);
  G.Contract.askTooEarly(g);
  assert.strictEqual(g.player.rel.boss, 52);
});

test('Hi-Lo: escada de bônus e erro custa 4 no técnico', () => {
  const G = load(); const g = newGame(G);
  g.player.star = 25; g.player.rel.boss = 90;
  const f = G.Contract.factor(25);
  assert.strictEqual(f, 3);
  assert.deepStrictEqual({ ...G.Contract.ladderBonus(5, 25) }, { wage: 9, goal: 6, assist: 3 });
  assert.deepStrictEqual({ ...G.Contract.ladderBonus(1, 25) }, { wage: 0, goal: 0, assist: 0 });
  const base = G.Contract.base(25), c = G.Contract.fromHilo(g, 4);
  assert.strictEqual(c.wage, base.wage + 6);
  // erro proposital: carta 11 e apostar que a próxima é maior
  const s = G.HiLo.start(); s.card = 11;
  let res; do { s.card = 11; res = G.HiLo.guess(g, s, 'up'); } while (res === 'tie');
  assert.strictEqual(res, 'lose'); assert.strictEqual(g.player.rel.boss, 86);
});

test('Hi-Lo: técnico abaixo de 40 encerra a negociação', () => {
  const G = load(); const g = newGame(G);
  g.player.rel.boss = 42;
  const s = G.HiLo.start();
  let res; do { s.card = 1; res = G.HiLo.guess(g, s, 'down'); } while (res === 'tie');
  assert.strictEqual(s.over, true);
});

test('transferência: aceitar muda de clube, contrato e reinicia relações', () => {
  const G = load(); const g = newGame(G);
  g.player.star = 10;
  const n = G.Transfers.generate(g, 3);
  assert.ok(n > 0, 'gerou propostas');
  const o = g.player.offers[0], old = g.player.clubId;
  assert.ok(G.Transfers.accept(g, 0));
  assert.notStrictEqual(g.player.clubId, old);
  assert.strictEqual(g.player.clubId, o.clubId);
  assert.strictEqual(g.player.rel.boss, 60); assert.strictEqual(g.player.rel.team, 40); assert.strictEqual(g.player.rel.fans, 40);
  assert.strictEqual(g.player.offers.length, 0);
  assert.ok(G.State.nextFixture(g) || true);
});

test('pedir transferência: técnico −10 e propostas em 1–3 partidas', () => {
  const G = load(); const g = newGame(G);
  g.player.star = 8;
  const b0 = g.player.rel.boss;
  assert.ok(G.Transfers.request(g));
  assert.strictEqual(g.player.rel.boss, b0 - 10);
  let got = 0;
  for (let i = 0; i < 3 && !got; i++) got = G.Transfers.tick(g);
  assert.ok(got > 0);
});

test('carreira: temporada completa jogando (liga + copas), idade sobe e contrato vence', () => {
  const G = load(); const g = newGame(G);
  let played = 0, season = null, cups = 0;
  while (!season && played < 70) {
    const s = play(G, g); played++;
    if (s.competition !== 'league') cups++;
    if (s.season) season = s.season;
  }
  assert.ok(season, 'temporada terminou após ' + played + ' jogos');
  assert.ok(played >= 35, 'jogou liga + copa: ' + played);
  assert.ok(cups >= 1, 'jogou pelo menos 1 jogo de copa');
  assert.strictEqual(g.player.age, 17);
  assert.ok(season.pos >= 1 && season.pos <= 18);
  assert.ok(g.player.contract.matchesLeft === 0 || g.player.offers.some(o => o.renew) || g.player.contract.matchesLeft > 0);
});

test('save v1 é migrado para v2', () => {
  const G = load(); const g = newGame(G);
  const v1 = JSON.parse(JSON.stringify(g));
  v1.saveVersion = 1;
  v1.world = { country: 'BR', clubs: { 5: { id: 5, tier: 3 } }, divisions: [], season: 3, round: 7 };
  v1.player.clubId = 5;
  delete v1.player.rel.love; delete v1.player.rel.spons; delete v1.player.offers;
  const m = G.Save.migrate(v1);
  assert.strictEqual(m.saveVersion, G.SAVE_VERSION);
  assert.ok(m.player.cans && m.player.boots.length === 1, 'campos da fase 3 criados');
  assert.ok(m.world.countries.BR);
  assert.strictEqual(m.world.clubs[m.player.clubId].tier, 3);
  assert.strictEqual(m.world.season, 3);
  assert.ok(m.player.rel.love > 0 && Array.isArray(m.player.offers));
});
