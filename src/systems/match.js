// Simulador da partida (sem interface). Gera eventos minuto a minuto e pausa nos lances do jogador.
var Match = {
  create(g, fixture, opts) {
    const p = g.player, M = BALANCE.match;
    const teamId = State.teamId(g), intl = !!g.world.clubs[teamId].isNation;
    const mySide = fixture.h === teamId ? 0 : 1;
    const injured = Injury.out(g);   // lesionado: fica fora
    const reserve = !injured && (intl ? p.energy < BALANCE.energy.reserveThreshold : Energy.isReserve(g));
    const date = League.date(g.world);
    const m = {
      fixture: { h: fixture.h, a: fixture.a }, mySide, minute: 0, score: [0, 0], events: [],
      scheme: opts.scheme || p.scheme, effort: opts.effort || p.effort,
      reserve, onPitch: !reserve && !injured, enterAt: injured ? 999 : reserve ? 46 : 0, subbedOff: false, done: false,
      teamId, intl, injured, bribe: !!p.bribe, fxRef: fixture,
      weather: RNG.pick(['sun', 'sun', 'cloud', 'rain']),
      perf: { goals: 0, assists: 0, passes: { simple: 0, good: 0, great: 0, stunning: 0 }, chances: 0, fails: 0, wasted: 0, greedy: 0, lost: 0, effort: opts.effort || p.effort, played: false },
      moments: [], pending: null,
      competition: date ? date.kind : 'league', ko: !!fixture.ko, boos: !intl && Rel.boos(g, mySide === 0), captain: !!p.captain && !intl,
    };
    Match.planMoments(g, m);
    return m;
  },

  // quantos lances e em que minutos
  planMoments(g, m) {
    const M = BALANCE.match;
    let n = RNG.int(M.momentsMin, M.momentsMax) * M.effortMoments[m.effort - 1] * (0.85 + g.player.rel.team / 333);
    if (m.reserve) n *= M.reserveMoments;
    if (m.injured) { m.moments = []; return; }
    n = Math.max(1, Math.round(n));
    const from = Math.max(3, m.enterAt + 2), mins = new Set();
    let guard = 0;
    while (mins.size < n && guard++ < 500) mins.add(RNG.int(from, 88));
    m.moments = [...mins].sort((a, b) => a - b);
  },

  strengths(g, m) {
    const W = g.world, M = BALANCE.match;
    const s = [W.clubs[m.fixture.h].strength, W.clubs[m.fixture.a].strength];
    // o jogador também pesa um pouco na força do time
    const me = Util.avg(SKILLS.map(k => Skills.effective(g, k))) / 60 * 100;
    if (m.onPitch) s[m.mySide] = s[m.mySide] * 0.92 + me * 0.08;
    const att = s.slice(), def = s.slice();
    const sch = m.scheme === 'att' ? M.schemeAttack : m.scheme === 'def' ? M.schemeDefend : null;
    if (sch) { att[m.mySide] *= sch.att; def[m.mySide] *= sch.def; }
    att[0] *= M.homeAdv;
    return { att, def };
  },

  // cobrador oficial de bola parada: Bola Parada acima do limite da divisão
  isTaker(g, m) {
    const tier = Math.max(0, g.world.clubs[m.teamId].tier);
    return Skills.effective(g, 'freekick') >= BALANCE.setPieces.takerByTier[tier];
  },
  momentType(g, m) {
    const M = BALANCE.match;
    const mix = { ...M.momentMix[g.player.pos] };
    if (m.scheme === 'att') { mix.attack += M.schemeShift; mix.intercept = Math.max(0.05, mix.intercept - M.schemeShift); }
    if (m.scheme === 'def') { mix.intercept += M.schemeShift; mix.attack = Math.max(0.05, mix.attack - M.schemeShift); }
    if (Match.isTaker(g, m)) mix.setpiece = BALANCE.setPieces.weight;
    const keys = Object.keys(mix);
    return RNG.weighted(keys, keys.map(k => mix[k]));
  },

  ev(m, type, side, extra) { const e = { min: m.minute, type, side, ...extra }; m.events.push(e); return e; },

  // avança 1 minuto. Retorna { events, moment } — moment != null pausa para um lance jogável
  step(g, m) {
    if (m.done) return { events: [], moment: null };
    const start = m.events.length;
    m.minute++;
    const p = g.player;
    if (!m.onPitch && !m.subbedOff && !m.injured && m.minute >= m.enterAt && m.enterAt > 0) {
      m.onPitch = true; Match.ev(m, 'enter', m.mySide);
    }
    if (m.onPitch) {
      m.perf.played = true;
      Energy.spend(g, Energy.drainPerMinute(g, m.effort));
      if (p.energy <= 0) { m.onPitch = false; m.subbedOff = true; Match.ev(m, 'subOff', m.mySide); }
    }
    // jogo dos times
    const { att, def } = Match.strengths(g, m);
    for (let s = 0; s < 2; s++) {
      const ratio = att[s] / def[1 - s];
      if (RNG.chance(BALANCE.match.chancePerMin * Math.pow(ratio, BALANCE.match.strengthExp))) {
        if (RNG.chance(BALANCE.match.goalPerChance * Math.pow(ratio, 0.8))) { m.score[s]++; Match.ev(m, 'goal', s); }
        else Match.ev(m, RNG.chance(0.45) ? 'save' : 'shot', s);
      }
    }
    if (RNG.chance(0.012)) Match.ev(m, 'card', RNG.int(0, 1));
    if (RNG.chance(0.02)) Match.ev(m, 'foul', RNG.int(0, 1));
    if (m.minute === 45) Match.ev(m, 'half', -1);
    let moment = null;
    if (m.onPitch && m.moments.length && m.moments[0] <= m.minute) {
      m.moments.shift();
      moment = { type: Match.momentType(g, m) };
      m.pending = moment;
      Energy.spend(g, Energy.momentCost(g));
    }
    if (m.minute >= 90) { m.done = true; Match.ev(m, 'end', -1); }
    return { events: m.events.slice(start), moment };
  },

  passClass(distM, backwards) {
    const P = BALANCE.passRating;
    if (backwards || distM < P.good) return 'simple';
    if (distM >= P.stunning) return 'stunning';
    if (distM >= P.great) return 'great';
    return 'good';
  },

  // aplica o resultado de um lance jogável. Pode encadear outro lance (interceptação -> passe).
  // res: { type, ok, result?, dist?, backwards?, greedy? }
  resolve(g, m, res) {
    const pf = m.perf, s = m.mySide;
    m.pending = null;
    let next = null;
    if (res.type === 'intercept') {
      if (res.ok) { Match.ev(m, 'intercept', s, { mine: true }); next = { type: 'pass' }; }
      else { pf.fails++; Match.ev(m, 'missIntercept', s, { mine: true }); }
    } else if (res.type === 'pass') {
      if (res.ok) {
        const cls = Match.passClass(res.dist, res.backwards);
        pf.passes[cls]++;
        Match.ev(m, 'pass', s, { mine: true, cls });
        // o time aproveita o seu passe: às vezes vira gol com assistência sua
        if (!res.backwards && RNG.chance(BALANCE.match.passGoalChance[cls])) {
          m.score[s]++; pf.assists++; Match.ev(m, 'goal', s, { assist: true, mine: true });
        } else if (!res.backwards && RNG.chance(0.35)) next = { type: 'attack' };
      } else { pf.fails++; pf.lost++; Match.ev(m, 'lost', s, { mine: true }); }
    } else if (res.type === 'dribble') {
      if (res.ok) { Match.ev(m, 'dribble', s, { mine: true }); pf.chances++; next = { type: 'attack' }; }
      else { pf.fails++; pf.lost++; Match.ev(m, 'lost', s, { mine: true }); }
    } else if (res.type === 'heading' || res.type === 'setpiece' || res.type === 'attack') {
      if (res.greedy) pf.greedy++;
      if (res.result === 'goal') { m.score[s]++; pf.goals++; pf.chances++; Match.ev(m, 'goal', s, { mine: true }); }
      else if (res.result === 'assist') { m.score[s]++; pf.assists++; pf.chances++; Match.ev(m, 'goal', s, { assist: true, mine: true }); }
      else if (res.result === 'saved' || res.result === 'miss') { pf.chances++; pf.wasted++; Match.ev(m, res.result === 'saved' ? 'save' : 'shot', s, { mine: true }); }
      else { pf.fails++; pf.lost++; Match.ev(m, 'lost', s, { mine: true }); }
    }
    // empenho máximo com energia baixa: risco de lesão
    const inj = Injury.momentRisk(g, m.effort);
    if (inj) { m.onPitch = false; m.subbedOff = true; m.injuredNow = inj; Match.ev(m, 'injury', s, { mine: true }); next = null; }
    if (next) m.pending = next;
    return next;
  },

  // resolve automaticamente (simular até o fim)
  autoResolve(g, m, moment) {
    const pr = Skills.params(g), sk = Util.avg(SKILLS.map(k => Skills.effective(g, k))) / 60;
    if (moment.type === 'intercept') return { type: 'intercept', ok: RNG.chance(0.35 + sk * 0.4) };
    if (moment.type === 'pass') return { type: 'pass', ok: RNG.chance(0.55 + sk * 0.35), dist: RNG.range(8, pr.passRange) };
    if (moment.type === 'dribble') return { type: 'dribble', ok: RNG.chance(0.35 + sk * 0.4) };
    if (moment.type === 'heading' || moment.type === 'setpiece') { const r = RNG.next(); return { type: moment.type, result: r < 0.15 + sk * 0.25 ? 'goal' : r < 0.6 ? 'saved' : 'miss' }; }
    const r = RNG.next();
    return { type: 'attack', result: r < 0.12 + sk * 0.25 ? 'goal' : r < 0.2 + sk * 0.3 ? 'assist' : r < 0.6 ? 'saved' : 'lost' };
  },

  // fecha a partida: nota, relações, XP, pagamento, estatísticas, liga
  finish(g, m) {
    const p = g.player, W = g.world;
    const my = m.score[m.mySide], ot = m.score[1 - m.mySide];
    const result = Math.sign(my - ot);
    const fx = m.fxRef || League.fixtureFor(W, m.teamId);
    League.setResult(W, fx, m.score);
    const advanced = fx.ko ? fx.w === m.teamId : null;
    const rating = Progression.rating(m.perf, result);
    const deltas = Progression.relDeltas(m.perf, result);
    let relOut, decayed = {};
    if (m.intl) {
      // seleção: só mudam as relações da seleção
      relOut = {};
      for (const k in deltas) { const b = p.nrel[k]; p.nrel[k] = Util.clamp(b + deltas[k], 0, 100); relOut[k] = p.nrel[k] - b; }
    } else {
      relOut = Progression.applyRel(g, deltas);
      Object.keys(relOut).forEach(k => { if (deltas[k] > 0) Rel.attend(g, k); });   // boa atuação conta como atenção
      decayed = Rel.decay(g);
    }
    const xp = Progression.xpFrom(deltas, m.perf);
    const starBefore = p.star;
    const levels = Progression.addXp(g, xp);
    let pay = Progression.payment(g, m.perf);
    if (m.intl) {   // pela seleção não há salário nem bônus, só patrocínio
      const sub = pay.sponsors, ag = Math.round(sub * Staff.agentPct(g));
      pay = { wage: 0, goals: 0, assists: 0, sponsors: sub, agent: ag, total: sub + ag, intl: true };
    }
    p.money += pay.total;
    const passes = Object.values(m.perf.passes).reduce((a, b) => a + b, 0);
    p.stats.apps += m.perf.played ? 1 : 0; p.stats.goals += m.perf.goals; p.stats.assists += m.perf.assists; p.stats.passes += passes;
    p.season.apps += m.perf.played ? 1 : 0; p.season.goals += m.perf.goals; p.season.assists += m.perf.assists; p.season.passes += passes;
    if (m.intl && m.perf.played) p.stats.intl++;
    if (rating != null) p.season.ratings.push(rating);
    p.perfectStreak = rating != null && rating >= 9.5 ? (p.perfectStreak || 0) + 1 : 0;
    // craque do jogo: sua nota contra uma nota estimada dos outros
    const best = 6.5 + RNG.range(0, 1.6) + (result < 0 ? -0.5 : 0);
    const motm = rating != null && rating >= 7 && rating >= best;
    if (motm) p.stats.motm++;
    if (!m.intl) p.contract.matchesLeft = Math.max(0, p.contract.matchesLeft - 1);
    if (m.injured) p.injury = Math.max(0, p.injury - 1);
    const bribe = m.bribe ? Bribe.settle(g, result) : null;
    const skillDecay = Skills.tickDecay(g);
    const bootBroke = m.perf.played ? Boots.wear(g) : null;
    const lifeBroke = Life.wear(g);
    const spons = Sponsors.tick(g);
    const staffEnded = Staff.tick(g);
    const horses = Horses.tick(g);
    const captain = m.intl ? null : Rel.updateCaptain(g);
    const adv = Career.advance(g);
    const requested = Transfers.tick(g);
    Career.checkContract(g);
    const summary = {
      score: m.score.slice(), mySide: m.mySide, fixture: m.fixture, result, rating, motm,
      perf: m.perf, passes, deltas: relOut, relDecay: decayed, xp, levels, starBefore, starAfter: p.star, pay, decayed: skillDecay,
      season: adv.season, window: adv.window + requested, skipped: adv.skipped, captain, bootBroke, lifeBroke, spons, staffEnded,
      competition: m.competition, ko: m.ko, pens: !!fx.pens, advanced, intl: m.intl, injured: m.injured, injuredNow: m.injuredNow || 0,
      bribe, horses, margin: my - ot, reserve: m.reserve, subbedOff: m.subbedOff,
    };
    g.lastMatch = summary;
    summary.achievements = Achievements.check(g, { match: summary });
    return summary;
  },
};
