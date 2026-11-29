// Seleção nacional: convocação, relações próprias (só mudam com atuações pela seleção).
var National = {
  eligible(g) {
    const N = BALANCE.national, p = g.player, c = g.world.clubs[p.clubId];
    return p.star >= N.minStar && (c.strength >= N.clubStrength || c.tier === 0);
  },
  called(g) { return National.eligible(g) && !!g.world.nations[g.player.country]; },
  nationId(g) { return g.world.nations[g.player.country]; },
};
