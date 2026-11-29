// Mundo: 6 países × 4 divisões, copa nacional (mata-mata) e copa continental (grupos + mata-mata).
// O tempo avança por "datas" do calendário; cada data é uma rodada de liga ou uma fase de copa.
var League = {
  // ---------- criação ----------
  createWorld(playerCountry) {
    const S = BALANCE.season;
    const w = { playerCountry, clubs: {}, countries: {}, season: 1, dateIdx: 0, schedule: [], ccup: null, history: [] };
    let id = 1;
    for (const code of Object.keys(COUNTRIES)) {
      const C = COUNTRIES[code], mult = COUNTRY_STRENGTH[code] || 1;
      const names = League.cityNames(code, S.divisionsPerCountry * S.teamsPerDivision);
      const divisions = [];
      let ni = 0;
      for (let tier = 0; tier < S.divisionsPerCountry; tier++) {
        const [lo, hi] = BALANCE.clubs.strengthByTier[tier];
        const teams = [];
        for (let k = 0; k < S.teamsPerDivision; k++) {
          const city = names[ni++];
          const pre = RNG.pick(C.prefix);
          const [c1, c2] = RNG.pick(CREST_COLORS);
          w.clubs[id] = {
            id, name: (pre ? pre + ' ' : '') + city, city, short: League.shortName(city), c1, c2,
            shape: RNG.pick(CREST_SHAPES), tier, country: code,
            strength: Math.round(RNG.range(lo, hi) * mult),
          };
          teams.push(id++);
        }
        divisions.push({ tier, name: C.leagues[tier], teams, fixtures: League.fixtures(teams) });
      }
      w.countries[code] = { divisions, cup: null };
    }
    // seleções (clubes especiais: isNation)
    w.nations = {};
    for (const [code, str] of Object.entries(NATIONS)) {
      const [c1, c2] = NATION_COLORS[code] || ['#fff', '#000'];
      const nm = COUNTRIES[code] ? COUNTRIES[code].name : NATION_NAMES[code][0];
      w.clubs[id] = { id, name: nm, short: code, c1, c2, shape: 'round', tier: -1, isNation: true, country: code, strength: str };
      w.nations[code] = id++;
    }
    League.newSeasonCups(w, null);
    w.schedule = League.buildSchedule(w.season);
    return w;
  },

  cityNames(code, n) {
    const base = RNG.shuffle(COUNTRIES[code].cities), out = [], used = new Set();
    base.forEach(c => { if (out.length < n && !used.has(c)) { used.add(c); out.push(c); } });
    const [a, b] = CITY_SYLLABLES[code] || CITY_SYLLABLES.BR;
    let guard = 0;
    while (out.length < n && guard++ < 5000) {
      const c = RNG.pick(a) + RNG.pick(b);
      if (!used.has(c)) { used.add(c); out.push(c); }
    }
    return out;
  },
  shortName(city) {
    const words = city.replace(/[^A-Za-zÀ-ú ]/g, ' ').split(' ').filter(w => w.length > 2);
    if (words.length > 1) return (words[0][0] + words[1][0] + words[1][1]).toUpperCase();
    return city.replace(/[^A-Za-zÀ-ú]/g, '').slice(0, 3).toUpperCase();
  },

  // turno e returno (método do círculo)
  fixtures(ids) {
    const arr = RNG.shuffle(ids);
    const n = arr.length, rounds = [];
    for (let r = 0; r < n - 1; r++) {
      const rd = [];
      for (let i = 0; i < n / 2; i++) {
        const a = arr[i], b = arr[n - 1 - i];
        rd.push(r % 2 === 0 ? { h: a, a: b, r: null } : { h: b, a: a, r: null });
      }
      rounds.push(rd);
      arr.splice(1, 0, arr.pop());
    }
    return rounds.concat(rounds.map(rd => rd.map(m => ({ h: m.a, a: m.h, r: null }))));
  },

  // calendário: 34 rodadas de liga com as fases das copas intercaladas
  buildSchedule(season = 1) {
    const C = BALANCE.cups, N = BALANCE.national, sch = [];
    const rounds = (BALANCE.season.teamsPerDivision - 1) * 2;
    for (let r = 0; r < rounds; r++) {
      sch.push({ kind: 'league', round: r });
      const nc = C.nationalAfter.indexOf(r); if (nc >= 0) sch.push({ kind: 'ncup', round: nc });
      const cc = C.continentalAfter.indexOf(r); if (cc >= 0) sch.push({ kind: 'ccup', stage: cc });
      const it = N.intlAfter.indexOf(r); if (it >= 0) sch.push({ kind: 'intl', t: 'friendly', stage: it });
    }
    // torneio de seleções a cada 4 temporadas (mundial e continental intercalados), no fim da temporada
    const t = season % N.worldEvery === N.worldOffset ? 'world' : season % N.worldEvery === N.contOffset ? 'cont' : null;
    if (t) for (let s = 0; s < 5; s++) sch.push({ kind: 'intl', t, stage: s });
    return sch;
  },

  // ---------- copas ----------
  newSeasonCups(w, finalTables) {
    for (const code of Object.keys(w.countries)) w.countries[code].cup = League.newNationalCup(w, code);
    // continental: os 4 primeiros da 1ª divisão de cada país (1ª temporada: os 4 mais fortes)
    const teams = [];
    for (const code of Object.keys(w.countries)) {
      const top = finalTables ? finalTables[code].slice(0, BALANCE.cups.continentalPerCountry).map(r => r.id)
        : w.countries[code].divisions[0].teams.slice().sort((a, b) => w.clubs[b].strength - w.clubs[a].strength).slice(0, BALANCE.cups.continentalPerCountry);
      teams.push(...top);
    }
    w.ccup = League.newContinentalCup(teams);
  },
  newNationalCup(w, code) {
    // todas as divisões: rodada preliminar com os mais fracos até sobrar uma potência de 2
    const all = w.countries[code].divisions.flatMap(d => d.teams);
    let size = 1; while (size * 2 <= all.length) size *= 2;
    const extra = all.length - size;   // times a mais que jogam a preliminar
    const sorted = all.slice().sort((a, b) => w.clubs[a].strength - w.clubs[b].strength);
    const prelim = RNG.shuffle(sorted.slice(0, extra * 2));
    const byes = sorted.slice(extra * 2);
    const rounds = [];
    if (extra > 0) rounds.push(League.pairUp(prelim));
    return { rounds, alive: byes.slice(), pending: extra > 0 ? [] : null, winner: null, byes };
  },
  pairUp(ids) {
    const s = RNG.shuffle(ids), out = [];
    for (let i = 0; i + 1 < s.length; i += 2) out.push({ h: s[i], a: s[i + 1], r: null, ko: true, w: null });
    return out;
  },
  newContinentalCup(teams) {
    const t = RNG.shuffle(teams), groups = [];
    for (let i = 0; i < t.length; i += 4) {
      const g = t.slice(i, i + 4);
      // turno único: 3 datas
      groups.push({ teams: g, fixtures: [
        [{ h: g[0], a: g[1], r: null }, { h: g[2], a: g[3], r: null }],
        [{ h: g[3], a: g[0], r: null }, { h: g[1], a: g[2], r: null }],
        [{ h: g[0], a: g[2], r: null }, { h: g[3], a: g[1], r: null }],
      ] });
    }
    return { teams, groups, ko: [], winner: null };
  },

  // jogos da data atual (lista de fixtures) por país ou continental
  dateFixtures(w, date = w.schedule[w.dateIdx]) {
    if (!date) return [];
    if (date.kind === 'league') return Object.values(w.countries).flatMap(c => c.divisions.flatMap(d => d.fixtures[date.round] || []));
    if (date.kind === 'ncup') return Object.values(w.countries).flatMap(c => League.ncupRound(w, c.cup, date.round));
    if (date.kind === 'intl') return League.intlFixtures(w, date);
    const cc = w.ccup;
    if (date.stage < 3) return cc.groups.flatMap(g => g.fixtures[date.stage]);
    return League.ccupKoRound(w, date.stage - 3);
  },

  // monta a rodada da copa nacional quando ela chega
  ncupRound(w, cup, idx) {
    if (cup.rounds[idx]) return cup.rounds[idx];
    if (cup.winner) return [];
    // vencedores da rodada anterior + times que entraram direto
    const prev = cup.rounds[idx - 1];
    const winners = prev ? prev.map(f => f.w) : [];
    let entrants = winners;
    if (cup.byes) { entrants = winners.concat(cup.byes); cup.byes = null; }
    if (entrants.length < 2) { cup.winner = entrants[0] || null; return []; }
    cup.rounds[idx] = League.pairUp(entrants);
    return cup.rounds[idx];
  },
  ccupKoRound(w, k) {
    const cc = w.ccup;
    if (cc.ko[k]) return cc.ko[k];
    if (cc.winner) return [];
    let entrants;
    if (k === 0) {
      // 2 primeiros de cada grupo + melhores terceiros até 16
      const tables = cc.groups.map(g => League.tableOf(g.teams, g.fixtures));
      const firsts = tables.flatMap(tb => tb.slice(0, 2).map(r => r.id));
      const thirds = tables.map(tb => tb[2]).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga)).map(r => r.id);
      let size = 1; while (size * 2 <= firsts.length + thirds.length) size *= 2;
      entrants = firsts.concat(thirds).slice(0, Math.min(size, 16));
    } else entrants = cc.ko[k - 1].map(f => f.w);
    if (entrants.length < 2) { cc.winner = entrants[0] || null; return []; }
    cc.ko[k] = League.pairUp(entrants);
    return cc.ko[k];
  },

  // jogos de seleções: amistosos/eliminatórias em pares; torneio com 4 grupos, semifinal e final
  intlFixtures(w, date) {
    if (date.fx) return date.fx;
    const ids = Object.values(w.nations);
    if (date.t === 'friendly') { date.fx = League.pairUp(ids).map(f => ({ ...f, ko: false, w: null })); return date.fx; }
    if (date.stage === 0 || !w.tourn || w.tourn.season !== w.season) {
      const s = RNG.shuffle(ids), groups = [];
      for (let i = 0; i < s.length; i += 4) {
        const g = s.slice(i, i + 4);
        groups.push({ teams: g, fixtures: [[{ h: g[0], a: g[1], r: null }, { h: g[2], a: g[3], r: null }], [{ h: g[3], a: g[0], r: null }, { h: g[1], a: g[2], r: null }], [{ h: g[0], a: g[2], r: null }, { h: g[3], a: g[1], r: null }]] });
      }
      w.tourn = { season: w.season, t: date.t, groups, sf: null, final: null, winner: null };
    }
    const T = w.tourn;
    if (date.stage < 3) date.fx = T.groups.flatMap(g => g.fixtures[date.stage]);
    else if (date.stage === 3) { const win = T.groups.map(g => League.tableOf(g.teams, g.fixtures)[0].id); T.sf = [{ h: win[0], a: win[1], r: null, ko: true, w: null }, { h: win[2], a: win[3], r: null, ko: true, w: null }]; date.fx = T.sf; }
    else { T.final = [{ h: T.sf[0].w, a: T.sf[1].w, r: null, ko: true, w: null }]; date.fx = T.final; }
    return date.fx;
  },

  // ---------- jogos ----------
  poisson(l) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= RNG.next(); } while (p > L); return k - 1; },
  quickResult(w, f) {
    const sh = w.clubs[f.h].strength, sa = w.clubs[f.a].strength, r = sh / sa;
    return [League.poisson(1.3 * Math.pow(r, 1.1) * BALANCE.match.homeAdv), League.poisson(1.1 * Math.pow(1 / r, 1.1))];
  },
  // mata-mata empatado: pênaltis (decididos pela força)
  koWinner(w, f) {
    if (f.r[0] !== f.r[1]) return f.r[0] > f.r[1] ? f.h : f.a;
    const sh = w.clubs[f.h].strength, sa = w.clubs[f.a].strength;
    f.pens = true;
    return RNG.chance(0.5 + (sh - sa) / 200) ? f.h : f.a;
  },
  setResult(w, f, score) {
    f.r = score.slice();
    if (f.ko) f.w = League.koWinner(w, f);
  },

  // ---------- consultas ----------
  date(w) { return w.schedule[w.dateIdx]; },
  division(w, clubId) { const c = w.clubs[clubId]; return w.countries[c.country].divisions[c.tier]; },
  fixtureFor(w, clubId) { return League.dateFixtures(w).find(f => f.h === clubId || f.a === clubId) || null; },
  roundsInSeason() { return (BALANCE.season.teamsPerDivision - 1) * 2; },
  competition(w, date = League.date(w)) { return date ? date.kind : null; },

  tableOf(teams, fixtures) {
    const rows = {};
    teams.forEach(id => rows[id] = { id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
    fixtures.forEach(rd => rd.forEach(m => {
      if (!m.r) return;
      const [gh, ga] = m.r, H = rows[m.h], A = rows[m.a];
      if (!H || !A) return;
      H.p++; A.p++; H.gf += gh; H.ga += ga; A.gf += ga; A.ga += gh;
      if (gh > ga) { H.w++; A.l++; H.pts += 3; }
      else if (gh < ga) { A.w++; H.l++; A.pts += 3; }
      else { H.d++; A.d++; H.pts++; A.pts++; }
    }));
    return Object.values(rows).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || x.id - y.id);
  },
  table(div) { return League.tableOf(div.teams, div.fixtures); },

  // ---------- avanço do tempo ----------
  // completa a data atual (o jogo do jogador já deve ter resultado) e avança. Retorna o resumo da temporada se acabou.
  advance(w) {
    League.dateFixtures(w).forEach(f => { if (!f.r) League.setResult(w, f, League.quickResult(w, f)); });
    const d = League.date(w);
    // copa terminou nesta data?
    if (d.kind === 'ncup') Object.values(w.countries).forEach(c => { const rd = c.cup.rounds[d.round]; if (rd && rd.length === 1 && rd[0].w) c.cup.winner = rd[0].w; });
    if (d.kind === 'ccup' && d.stage >= 3) { const rd = w.ccup.ko[d.stage - 3]; if (rd && rd.length === 1 && rd[0].w) w.ccup.winner = rd[0].w; }
    if (d.kind === 'intl' && d.t !== 'friendly' && d.stage === 4 && w.tourn) w.tourn.winner = w.tourn.final[0].w;
    w.dateIdx++;
    if (w.dateIdx >= w.schedule.length) return League.endSeason(w);
    return null;
  },

  // acesso e rebaixamento, campeões, nova temporada
  endSeason(w) {
    const slots = BALANCE.season.promotionSlots;
    const summary = { season: w.season, champions: {}, cups: {}, continental: w.ccup.winner, moves: [] };
    const finalTables = {};
    for (const [code, c] of Object.entries(w.countries)) {
      const tables = c.divisions.map(d => League.table(d));
      finalTables[code] = tables[0];
      summary.champions[code] = tables.map(tb => tb[0].id);
      summary.cups[code] = c.cup.winner;
      tables.forEach((tb, tier) => {
        if (tier > 0) tb.slice(0, slots).forEach(r => summary.moves.push([r.id, tier - 1]));
        if (tier < tables.length - 1) tb.slice(-slots).forEach(r => summary.moves.push([r.id, tier + 1]));
      });
    }
    summary.finalTables = {};
    for (const [code, c] of Object.entries(w.countries)) summary.finalTables[code] = c.divisions.map(d => League.table(d).map(r => r.id));
    summary.moves.forEach(([id, t]) => { w.clubs[id].tier = t; });
    for (const [code, c] of Object.entries(w.countries)) {
      c.divisions.forEach((d, tier) => {
        d.teams = Object.values(w.clubs).filter(x => x.country === code && x.tier === tier).map(x => x.id);
        d.fixtures = League.fixtures(d.teams);
      });
    }
    // força dos clubes acompanha a divisão aos poucos
    Object.values(w.clubs).forEach(cl => {
      if (cl.isNation) return;
      const [lo, hi] = BALANCE.clubs.strengthByTier[cl.tier], mid = (lo + hi) / 2 * (COUNTRY_STRENGTH[cl.country] || 1);
      cl.strength = Math.round(Util.clamp(cl.strength + (mid - cl.strength) * 0.15 + RNG.range(-2, 2), 10, 99));
    });
    League.newSeasonCups(w, finalTables);
    w.history.push({ season: w.season, champions: summary.champions, cups: summary.cups, continental: summary.continental });
    summary.tourn = w.tourn && w.tourn.season === w.season ? { t: w.tourn.t, winner: w.tourn.winner } : null;
    w.season++; w.dateIdx = 0;
    w.schedule = League.buildSchedule(w.season);
    return summary;
  },
};
