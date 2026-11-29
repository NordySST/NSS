// Estado único e serializável do jogo (GameState). Nada de estado escondido na interface.
var SAVE_VERSION = 3;
var SKILLS = ['pace', 'power', 'technique', 'vision', 'freekick'];

var State = {
  // cria uma carreira nova
  create(opts) {
    const B = BALANCE.start;
    const seed = opts.seed ?? Math.floor(Math.random() * 2 ** 31);
    RNG.seed(seed);
    const skills = { ...B.skills };
    const bonus = B.positionBonus[opts.pos] || {};
    for (const k in bonus) skills[k] += bonus[k];
    const world = League.createWorld(opts.country);
    const clubId = State.startClub(world, opts.country);
    const g = {
      saveVersion: SAVE_VERSION, seed, rng: 0, createdAt: Date.now(),
      player: {
        name: opts.name, gender: opts.gender, country: opts.country, look: opts.look, pos: opts.pos,
        age: B.age, clubId, skills,
        sinceTrain: Object.fromEntries(SKILLS.map(k => [k, 0])),
        lastStars: Object.fromEntries(SKILLS.map(k => [k, null])),
        energy: B.energy, money: B.money, star: B.starRating, xp: 0, starMax: B.starRating,
        rel: { ...B.rel },
        contract: { wage: B.wage, goalBonus: B.goalBonus, assistBonus: B.assistBonus, matchesLeft: B.contractMatches, star: B.starRating },
        attention: {}, captain: false, captainStreak: 0, offers: [], transferRequest: null, trophies: [],
        clubHistory: [], injury: 0, bribe: null, nrel: { boss: 50, team: 50, fans: 50 }, horses: [], raceIn: BALANCE.horses.raceEvery,
        achievements: {}, awards: [], retired: false, seasonsPlayed: 0, perfectStreak: 0,
        ...State.economyFields(opts.look),
        stats: { apps: 0, goals: 0, assists: 0, passes: 0, motm: 0, titles: 0, intl: 0 },
        season: { apps: 0, goals: 0, assists: 0, passes: 0, ratings: [] },
        scheme: 'bal', effort: 2, playedInARow: 0,
      },
      world,
      lastMatch: null,
      seen: {},
    };
    g.rng = RNG.state;
    return g;
  },

  // começa num clube semiprofissional (dos mais fracos) da divisão mais baixa do país
  startClub(world, country) {
    const divs = world.countries[country].divisions, lowest = divs[divs.length - 1];
    return RNG.pick(lowest.teams.slice().sort((a, b) => world.clubs[a].strength - world.clubs[b].strength).slice(0, 8));
  },
  // campos da Fase 3 (também usados na migração do save)
  economyFields(look) {
    return {
      cans: { classic: 0, skill: 0, social: 0, bolt: 0 },
      boots: [{ id: 'b0', dur: BOOTS[0].dur }], bootEq: 'b0',
      owned: {}, sponsors: [], staff: { agent: null, trainer: null }, partner: null,
    };
  },
  club(g, id) { return g.world.clubs[id ?? g.player.clubId]; },
  division(g) { return League.division(g.world, g.player.clubId); },
  // o jogador joga pela seleção nas datas internacionais em que está convocado
  teamId(g) {
    const d = League.date(g.world);
    if (d && d.kind === 'intl' && National.called(g)) return g.world.nations[g.player.country];
    return g.player.clubId;
  },
  nextFixture(g) { return League.fixtureFor(g.world, State.teamId(g)); },
};
