// Cavalos (exigem estábulo) e cassino.
var Horses = {
  price(stars) { return BALANCE.horses.price[stars - 1]; },
  buy(g, stars) {
    const p = g.player, c = Horses.price(stars);
    if (!Life.unlocked(g, 'horses') || p.money < c) return false;
    p.money -= c; p.horses.push({ id: Date.now() % 1e7 + RNG.int(0, 999), stars, energy: 60, wins: 0 });
    return true;
  },
  trainCost(h) { return h.stars >= 5 ? 0 : Math.round(Horses.price(h.stars + 1) * BALANCE.horses.trainCostPct); },
  train(g, i) {
    const h = g.player.horses[i], c = Horses.trainCost(h);
    if (!h || h.stars >= 5 || g.player.money < c) return false;
    g.player.money -= c; h.stars++; h.energy = Math.max(0, h.energy - 20);
    return true;
  },
  sell(g, i) {
    const h = g.player.horses[i]; if (!h) return 0;
    const v = Math.round(Horses.price(h.stars) * BALANCE.horses.sellPct);
    g.player.money += v; g.player.horses.splice(i, 1);
    return v;
  },
  // chance relativa: estrelas e energia (ideal entre 30% e 70%)
  power(h) {
    const [lo, hi] = BALANCE.horses.idealEnergy;
    const ef = h.energy < lo ? 0.6 + h.energy / lo * 0.4 : h.energy > hi ? 1 - (h.energy - hi) / 100 : 1;
    return h.stars * ef;
  },
  raceReady(g) { return g.player.horses.length > 0 && g.player.raceIn <= 0; },
  // corrida: cavalo do jogador contra 5 rivais. Retorna colocação e prêmio
  race(g, i) {
    const H = BALANCE.horses, h = g.player.horses[i];
    if (!h || !Horses.raceReady(g)) return null;
    const rivals = Array.from({ length: 5 }, () => ({ rival: true, p: RNG.range(1, 5) }));
    const field = rivals.concat([{ me: true, p: Horses.power(h) }]).map(x => ({ ...x, score: x.p * RNG.range(0.6, 1.4) }));
    field.sort((a, b) => b.score - a.score);
    const place = field.findIndex(x => x.me) + 1;
    const prize = place <= 3 ? H.prize[place - 1] * h.stars : 0;
    g.player.money += prize;
    if (place === 1) h.wins++;
    h.energy = Math.max(0, h.energy - H.raceDrain);
    g.player.raceIn = H.raceEvery;
    return { place, prize, order: field.map(x => (x.me ? 'me' : 'r')) };
  },
  // a cada partida: cavalos descansam; contador da próxima corrida
  tick(g) {
    const p = g.player;
    p.horses.forEach(h => { h.energy = Math.min(100, h.energy + BALANCE.horses.recover); });
    if (p.raceIn > 0) p.raceIn--;
    return Horses.raceReady(g);
  },
};

var Casino = {
  underage(g) { return g.player.age < BALANCE.casino.minAge; },
  // entrar com menos de 18: punição forte (uma vez por visita)
  enter(g) {
    g.player.casinoSession = { start: g.player.money };
    if (!Casino.underage(g)) return null;
    const P = BALANCE.casino.underagePenalty;
    return { boss: Rel.add(g, 'boss', -P.boss), fans: Rel.add(g, 'fans', -P.fans) };
  },
  // perdas grandes na sessão derrubam felicidade e namorada(o)
  leave(g) {
    const s = g.player.casinoSession; g.player.casinoSession = null;
    if (!s) return null;
    if (s.start - g.player.money > s.start * BALANCE.casino.bigLossPct) {
      const out = { fans: Rel.add(g, 'fans', -3) };
      if (g.player.partner) out.love = Rel.add(g, 'love', -10);
      return out;
    }
    return null;
  },
  bet(g, v) { if (v <= 0 || g.player.money < v) return false; g.player.money -= v; return true; },
  // ----- blackjack -----
  card() { return RNG.int(1, 13); },
  bjValue(hand) {
    let t = 0, aces = 0;
    hand.forEach(c => { const v = c > 10 ? 10 : c; if (c === 1) aces++; t += c === 1 ? 11 : v; });
    while (t > 21 && aces) { t -= 10; aces--; }
    return t;
  },
  bjStart(g, bet) { if (!Casino.bet(g, bet)) return null; return { bet, me: [Casino.card(), Casino.card()], dealer: [Casino.card(), Casino.card()], over: false, res: null }; },
  bjHit(s) { s.me.push(Casino.card()); if (Casino.bjValue(s.me) > 21) { s.over = true; s.res = 'lose'; } return s; },
  bjStand(g, s) {
    while (Casino.bjValue(s.dealer) < 17) s.dealer.push(Casino.card());
    const me = Casino.bjValue(s.me), d = Casino.bjValue(s.dealer);
    s.over = true;
    const bj = me === 21 && s.me.length === 2;
    s.res = d > 21 || me > d ? 'win' : me === d ? 'push' : 'lose';
    const pay = s.res === 'win' ? s.bet * (bj ? 2.5 : 2) : s.res === 'push' ? s.bet : 0;
    g.player.money += Math.round(pay); s.pay = Math.round(pay);
    return s;
  },
  // ----- roleta: aposta em cor, par/ímpar, metade ou número -----
  REDS: [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36],
  rouletteWins(bet, n) {
    if (typeof bet === 'number') return n === bet;
    if (n === 0) return false;
    return { red: Casino.REDS.includes(n), black: !Casino.REDS.includes(n), even: n % 2 === 0, odd: n % 2 === 1, low: n <= 18, high: n >= 19 }[bet];
  },
  roulette(g, bet, value) {
    if (!Casino.bet(g, value)) return null;
    const n = RNG.int(0, 36), win = Casino.rouletteWins(bet, n);
    const pay = win ? value * (typeof bet === 'number' ? 36 : 2) : 0;
    g.player.money += pay;
    if (win) g.player.rouletteWin = true;
    return { n, win, pay };
  },
  // ----- caça-níqueis -----
  SLOTS: ['🍒', '🍋', '🔔', '⭐', '💎', '7️⃣'],
  SLOT_PAY: { '🍒': 3, '🍋': 5, '🔔': 8, '⭐': 12, '💎': 25, '7️⃣': 50 },
  slots(g, value) {
    if (!Casino.bet(g, value)) return null;
    const r = [0, 1, 2].map(() => RNG.weighted(Casino.SLOTS, [30, 25, 18, 13, 9, 5]));
    let pay = 0;
    if (r[0] === r[1] && r[1] === r[2]) pay = value * Casino.SLOT_PAY[r[0]];
    else if (r[0] === r[1] || r[1] === r[2]) pay = value;   // par devolve a aposta
    g.player.money += pay;
    return { r, pay };
  },
};
