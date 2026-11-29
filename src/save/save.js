// Save versionado com 3 slots (localStorage). Autosave após partida, compra e evento.
var Save = {
  key(slot) { return 'rag2_slot_' + slot; },
  write(g) {
    if (!g) return false;
    g.rng = RNG.state;
    try { localStorage.setItem(Save.key(g.slot), JSON.stringify(g)); return true; } catch (e) { return false; }
  },
  read(slot) {
    try {
      const raw = localStorage.getItem(Save.key(slot));
      if (!raw) return null;
      return Save.migrate(JSON.parse(raw));
    } catch (e) { return null; }
  },
  remove(slot) { try { localStorage.removeItem(Save.key(slot)); } catch (e) { /* ignora */ } },
  list() { return [0, 1, 2].map(i => Save.read(i)); },
  // migração entre versões do save
  migrate(g) {
    if (!g || !g.saveVersion) return null;
    if (g.saveVersion < 2) Save.v1to2(g);
    if (g.saveVersion < 3) { const e = State.economyFields(g.player.look); for (const k in e) if (g.player[k] === undefined) g.player[k] = e[k]; delete g.player.lifestyle; }
    g.saveVersion = SAVE_VERSION;
    return g;
  },
  // v1 tinha só 1 país e sem copas: gera o mundo novo e mantém o jogador (mesma divisão)
  v1to2(g) {
    const p = g.player, oldTier = g.world.clubs[p.clubId].tier;
    RNG.seed(g.rng || g.seed);
    const w = League.createWorld(p.country);
    const div = w.countries[p.country].divisions[oldTier];
    p.clubId = RNG.pick(div.teams);
    w.season = g.world.season || 1;
    g.world = w;
    const B = BALANCE.start;
    p.rel = { love: B.rel.love, spons: B.rel.spons, ...p.rel };
    p.contract.star = p.contract.star ?? p.star;
    Object.assign(p, { attention: {}, captain: false, captainStreak: 0, offers: [], transferRequest: null, trophies: [], clubHistory: [], lifestyle: BALANCE.relationships.happiness.lifestyleStart, ...p });
    g.rng = RNG.state;
  },
  load(slot) {
    const g = Save.read(slot);
    if (g) RNG.seed(g.rng || g.seed);
    return g;
  },
};
