// Contrato: salário, bônus por gol/assistência e duração. Propostas dependem só do Star Rating atual.
var Contract = {
  curve(star, [base, f, e]) { return Math.round(base + f * Math.pow(Math.max(0, star - 1), e)); },
  base(star) {
    const C = BALANCE.contract;
    return { wage: Contract.curve(star, C.wage), goalBonus: Contract.curve(star, C.goalBonus), assistBonus: Contract.curve(star, C.assistBonus), matchesLeft: C.matches, star };
  },
  // pode renegociar? subiu de nível desde o último contrato E técnico >= 60
  canRenegotiate(g) {
    const p = g.player, need = BALANCE.relationships.renegotiateMinBoss;
    const levelOk = p.star > (p.contract.star ?? 1), bossOk = p.rel.boss >= need;
    return { ok: levelOk && bossOk, levelOk, bossOk, needStar: (p.contract.star ?? 1) + 1, needBoss: need };
  },
  // pedir sem poder: técnico −3
  askTooEarly(g) { return Rel.add(g, 'boss', -BALANCE.relationships.askTooEarlyPenalty); },
  factor(star) { return Math.max(1, Math.round(star / BALANCE.contract.hilo.factorPerStars)); },
  ladderBonus(correct, star) {
    const L = BALANCE.contract.hilo.ladder[Util.clamp(correct, 1, 5)] || { wage: 0, goal: 0, assist: 0 };
    const f = Contract.factor(star);
    return { wage: L.wage * f, goal: L.goal * f, assist: L.assist * f };
  },
  fromHilo(g, correct) {
    const b = Contract.base(g.player.star), bonus = correct > 0 ? Contract.ladderBonus(correct, g.player.star) : { wage: 0, goal: 0, assist: 0 };
    return { ...b, wage: b.wage + bonus.wage, goalBonus: b.goalBonus + bonus.goal, assistBonus: b.assistBonus + bonus.assist };
  },
  sign(g, c) { g.player.contract = { ...c }; },
};

// Hi-Lo: carta de 1 a 11; acertar se a próxima é maior ou menor. Até 5 rodadas.
var HiLo = {
  start() {
    const H = BALANCE.contract.hilo;
    return { card: RNG.int(H.cardMin, H.cardMax), round: 0, correct: 0, over: false, last: null };
  },
  // dir: 'up' | 'down'. Retorna 'win' | 'lose' | 'tie'
  guess(g, s, dir) {
    const H = BALANCE.contract.hilo;
    if (s.over) return null;
    const next = RNG.int(H.cardMin, H.cardMax);
    const prev = s.card;
    s.card = next;
    if (next === prev) { s.last = 'tie'; return 'tie'; }   // empate: sem ganho nem perda
    s.round++;
    const ok = dir === 'up' ? next > prev : next < prev;
    if (ok) s.correct++;
    else Rel.add(g, 'boss', -BALANCE.relationships.hiloFailPenalty);
    s.last = ok ? 'win' : 'lose';
    if (s.round >= H.rounds || g.player.rel.boss < BALANCE.relationships.bossReserveBelow) s.over = true;
    return s.last;
  },
};
