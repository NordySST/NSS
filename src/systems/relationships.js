// Relacionamentos (0–100): técnico, time, torcida, namorada(o) e patrocinadores.
var Rel = {
  KEYS: ['boss', 'team', 'fans', 'love', 'spons'],
  // felicidade = média ponderada das relações + estilo de vida
  happiness(g) {
    const H = BALANCE.relationships.happiness, r = g.player.rel;
    const rel = Rel.KEYS.reduce((s, k) => s + (k === 'love' && !g.player.partner ? 50 : r[k]) * H[k], 0);
    const life = typeof Life !== 'undefined' ? Life.lifestyle(g) : H.lifestyleStart;
    return Math.round(rel * (1 - H.lifestyleWeight) + life * H.lifestyleWeight);
  },
  set(g, k, v) { const b = g.player.rel[k]; g.player.rel[k] = Util.clamp(v, 0, 100); return g.player.rel[k] - b; },
  add(g, k, d) { return Rel.set(g, k, g.player.rel[k] + d); },
  attend(g, k) { g.player.attention = g.player.attention || {}; g.player.attention[k] = true; },
  // quem não recebeu atenção desde a última partida cai um pouco
  decay(g) {
    const R = BALANCE.relationships, out = {};
    if (!R.decayEnabled) return out;
    const att = g.player.attention || {};
    Rel.KEYS.forEach(k => { if (!att[k] && (k !== 'love' || g.player.partner)) out[k] = Rel.add(g, k, -R.decayPerMatch); });
    g.player.attention = {};
    return out;
  },
  // capitania: técnico alto e sustentado
  updateCaptain(g) {
    const R = BALANCE.relationships, p = g.player;
    if (p.rel.boss >= R.captainBoss) p.captainStreak = (p.captainStreak || 0) + 1; else p.captainStreak = 0;
    const was = !!p.captain;
    if (!p.captain && p.captainStreak >= R.captainMatches) p.captain = true;
    if (p.captain && p.rel.boss < R.captainLoseBelow) p.captain = false;
    return p.captain && !was ? 'new' : !p.captain && was ? 'lost' : null;
  },
  // torcida baixa vaia nos jogos em casa
  boos(g, home) { return home && g.player.rel.fans < BALANCE.relationships.boosFansBelow; },
};

// Minigame social (memória): regras puras
var Social = {
  icons: ['⚽', '🎧', '🍕', '🎮', '📱', '🚗', '🎸', '🏀'],
  newGrid() { return RNG.shuffle(Social.icons.concat(Social.icons)); },
  gainFor(pairs) { return BALANCE.social.gain[Util.clamp(pairs, 0, 2)]; },
  apply(g, k, pairs) {
    const gain = Social.gainFor(pairs);
    const d = Rel.add(g, k, gain);
    Rel.attend(g, k);
    return d;
  },
};
