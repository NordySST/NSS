const test = require('node:test');
const assert = require('node:assert');
const load = require('./load');
const newGame = (G) => G.State.create({ name: 'Teste', gender: 'm', country: 'BR', pos: 'ATA', look: { boot: '#000' }, seed: 5 });

test('latas: preço cresce com o Star Rating e efeitos', () => {
  const G = load(); const g = newGame(G);
  assert.strictEqual(G.Economy.canPrice(g, 'classic'), 2, '~2 no nível 1');
  g.player.star = 40;
  assert.ok(G.Economy.canPrice(g, 'classic') > 2);
  assert.ok(Math.abs(G.Economy.canPrice(g, 'bolt') - G.Economy.canPrice(g, 'classic') * 3) <= 1, 'Turbo custa 3×');
  g.player.star = 1; g.player.money = 100;
  assert.ok(G.Economy.buyCan(g, 'classic', 2));
  assert.strictEqual(g.player.money, 96); assert.strictEqual(g.player.cans.classic, 2);
  g.player.energy = 20;
  G.Economy.drink(g, 'classic');
  assert.strictEqual(g.player.energy, 100); assert.strictEqual(g.player.cans.classic, 1);
  // lata Foco: +1 na habilidade e zera o declínio
  g.player.cans.skill = 1; g.player.sinceTrain.vision = 7; const v = g.player.skills.vision;
  G.Economy.drink(g, 'skill', 'vision');
  assert.strictEqual(g.player.skills.vision, v + 1); assert.strictEqual(g.player.sinceTrain.vision, 0);
  // lata Social: +3 em todas (menos namorada(o) sem parceira(o))
  g.player.cans.social = 1; const t = g.player.rel.team;
  G.Economy.drink(g, 'social');
  assert.strictEqual(g.player.rel.team, t + 3);
});

test('estoque máximo de latas: 99', () => {
  const G = load(); const g = newGame(G);
  g.player.money = 1e6; g.player.cans.classic = 98;
  assert.ok(G.Economy.buyCan(g, 'classic', 1));
  assert.strictEqual(G.Economy.buyCan(g, 'classic', 1), false);
});

test('chuteira altera o atributo efetivo (limitado a 60) e a mira', () => {
  const G = load(); const g = newGame(G);
  g.player.money = 1e6;
  const base = g.player.skills.power, eff0 = G.Skills.effective(g, 'power'), shake0 = G.Skills.params(g).shake;
  assert.strictEqual(eff0, base);
  assert.ok(G.Boots.buy(g, 'p1'));   // +3 força, +1 velocidade
  assert.strictEqual(G.Skills.effective(g, 'power'), base + 3);
  assert.ok(G.Boots.buy(g, 'p3'));   // controle
  assert.ok(G.Skills.params(g).shake < shake0, 'controle reduz o tremido');
  g.player.skills.power = 59; G.Boots.equip(g, 'p1');
  assert.strictEqual(G.Skills.effective(g, 'power'), 60);
  assert.ok(G.Boots.buy(g, 'e1'));
  assert.strictEqual(G.Skills.params(g).swerve, true, 'Elite com curva no ar');
});

test('chuteira desgasta, pode ser reparada e some ao zerar', () => {
  const G = load(); const g = newGame(G);
  g.player.money = 1000;
  G.Boots.buy(g, 'b1');
  const own = g.player.boots.find(b => b.id === 'b1');
  for (let i = 0; i < 5; i++) G.Boots.wear(g);
  assert.strictEqual(own.dur, 13);
  const c = G.Boots.repairCost(g, 'b1');
  assert.ok(c > 0 && G.Boots.repair(g, 'b1'));
  assert.strictEqual(own.dur, 18);
  let broke = null; for (let i = 0; i < 18 && !broke; i++) broke = G.Boots.wear(g);
  assert.strictEqual(broke, 'b1');
  assert.ok(!G.Boots.owns(g, 'b1'));
});

test('estilo de vida: soma dos bens, desgaste e reparo; tatuagem não desgasta', () => {
  const G = load(); const g = newGame(G);
  g.player.money = 1e6;
  assert.strictEqual(G.Life.lifestyle(g), 0);
  G.Life.buy(g, 'tattoo'); G.Life.buy(g, 'car');
  assert.strictEqual(G.Life.lifestyle(g), 2 + 6);
  for (let i = 0; i < 80; i++) G.Life.wear(g);
  assert.strictEqual(g.player.owned.tattoo.cond, 100);
  assert.strictEqual(g.player.owned.car.cond, 0);
  assert.strictEqual(G.Life.lifestyle(g), 2, 'quebrado não conta');
  assert.ok(G.Life.repair(g, 'car'));
  assert.strictEqual(G.Life.lifestyle(g), 8);
});

test('imóveis e preparador aumentam a recuperação; preparador barateia o treino', () => {
  const G = load(); const g = newGame(G);
  g.player.money = 1e6;
  assert.strictEqual(G.Energy.recoveryAmount(g), 25);
  G.Life.buy(g, 'house');   // +5
  assert.strictEqual(G.Energy.recoveryAmount(g), 30);
  G.Life.buy(g, 'flat');    // outro imóvel +2
  assert.strictEqual(G.Energy.recoveryAmount(g), 32);
  G.Staff.hire(g, 'trainer', 2);   // +10 recuperação, treino −20%
  assert.strictEqual(G.Energy.recoveryAmount(g), 42);
  assert.strictEqual(G.Energy.trainCost(g), 32);
});

test('patrocínio: requisitos dependem do estilo de vida; paga por jogo; perde com relação baixa', () => {
  const G = load(); const g = newGame(G);
  g.player.star = 12; g.player.rel.fans = 60; g.player.money = 1e6;
  const life0 = G.Sponsors.eligible(g).map(s => s.id);
  assert.ok(!life0.includes('otica'), 'sem estilo de vida não recebe Óticas Lince');
  G.Life.buy(g, 'house'); G.Life.buy(g, 'car'); G.Life.buy(g, 'watch');
  assert.ok(G.Sponsors.eligible(g).some(s => s.id === 'otica'), 'com estilo de vida passa a receber');
  G.Sponsors.accept(g, 'otica'); G.Sponsors.accept(g, 'fizz');
  assert.strictEqual(G.Progression.payment(g, { goals: 0, assists: 0 }).sponsors, 17);
  g.player.rel.spons = 10;
  const t = G.Sponsors.tick(g);
  assert.ok(t.lost); assert.strictEqual(g.player.sponsors.length, 1);
});

test('agente: % no pagamento, luvas na transferência e fim de contrato do staff', () => {
  const G = load(); const g = newGame(G);
  g.player.money = 1e6; g.player.star = 10;
  G.Staff.hire(g, 'agent', 2);   // +20%, luvas 2×
  g.player.contract.wage = 10; g.player.contract.goalBonus = 5;
  const pay = G.Progression.payment(g, { goals: 2, assists: 0 });
  assert.strictEqual(pay.agent, 4); assert.strictEqual(pay.total, 24);
  G.Transfers.generate(g, 2);
  const m0 = g.player.money, w = g.player.offers[0].contract.wage;
  G.Transfers.accept(g, 0);
  assert.strictEqual(g.player.money, m0 + w * 2);
  g.player.staff.agent.left = 1; assert.deepStrictEqual([...G.Staff.tick(g)], ['agent']);
  assert.strictEqual(g.player.staff.agent, null);
});

test('parceira(o): surge com estilo de vida e torcida altos', () => {
  const G = load(); const g = newGame(G);
  assert.strictEqual(G.Partner.eligible(g), false);
  g.player.money = 1e6; g.player.rel.fans = 70;
  ['house', 'car', 'watch', 'suit', 'tv'].forEach(id => G.Life.buy(g, id));
  assert.ok(G.Life.lifestyle(g) >= 30);
  assert.strictEqual(G.Partner.eligible(g), true);
  G.Partner.accept(g);
  assert.ok(g.player.partner); assert.strictEqual(g.player.rel.love, 65);
  const h = G.Rel.happiness(g); assert.ok(h > 0);
});

test('partida aplica desgaste e paga patrocínio', () => {
  const G = load(); const g = newGame(G);
  g.player.money = 1e6; G.Boots.buy(g, 'b2'); G.Sponsors.accept(g, 'fizz');
  const dur0 = g.player.boots.find(b => b.id === 'b2').dur, m0 = g.player.money;
  const fx = G.State.nextFixture(g), m = G.Match.create(g, fx, { scheme: 'bal', effort: 1 });
  while (!m.done) { const r = G.Match.step(g, m); let mo = r.moment; while (mo) mo = G.Match.resolve(g, m, G.Match.autoResolve(g, m, mo)); }
  const s = G.Match.finish(g, m);
  assert.strictEqual(g.player.boots.find(b => b.id === 'b2').dur, dur0 - 1);
  assert.strictEqual(s.pay.sponsors, 2);
  assert.ok(g.player.money >= m0 + s.pay.total);
});
