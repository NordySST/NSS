// Arquivo de balanceamento: TODOS os números do jogo ficam aqui.
// Valores da seção 24 da especificação + parâmetros detalhados da Fase 1.
var BALANCE = {
  start: {
    age: 16, money: 10, energy: 100, wage: 1, goalBonus: 1, assistBonus: 0, starRating: 1,
    skills: { pace: 8, power: 8, technique: 6, vision: 6, freekick: 4 },
    positionBonus: { ATA: { power: 3, freekick: 1 }, MEI: { vision: 3, technique: 1 } },
    rel: { boss: 55, team: 45, fans: 40, love: 50, spons: 40 },
    contractMatches: 34,
  },
  skills: {
    max: 60, softCap: 30, gain: { 3: 3, 2: 2, 1: 1 },
    decayAfterMatches: 8, decayAfterMatches28: 6, decayAfterMatches32: 4, decayEvery: 2,
    windFromLevel: 15,
    // mapeamento habilidade -> parâmetro (linear entre min e max conforme 0..60)
    map: {
      paceSpeed: [0.6, 1.4], paceDrain: [1.0, 0.6],
      passRange: [15, 45], ballSpeed: [0.7, 1.3],
      curveMax: [0.0, 1.0], aimShake: [1.0, 0.2],
    },
    visionMates: { base: 2, per: 20, max: 5 }, visionOffside: 25,
  },
  energy: {
    trainCost: 40, socialCost: 20, eventCost: 25, baseRecovery: 25, reserveThreshold: 45,
    effortMult: [0.6, 1.0, 1.5],
    matchDrainPerMin: 0.3,    // por minuto em campo, antes dos multiplicadores
    momentCost: 1.2,          // por lance, multiplicado pelo dreno do Pace
    lowEnergyShake: 0.8,      // tremido extra da mira com energia 0
  },
  relationships: {
    bossReserveBelow: 40, renegotiateMinBoss: 60, hiloFailPenalty: 4, askTooEarlyPenalty: 3,
    transferRequestPenalty: 10, decayPerMatch: 1.5,
    decayEnabled: true,          // quem não recebe atenção (Social) cai um pouco a cada partida
    captainBoss: 80, captainMatches: 5, captainLoseBelow: 60,
    boosFansBelow: 30, boosShake: 1.6,          // torcida baixa vaia em casa: mira treme mais
    loveLowDilemma: 20, sponsLoseBelow: 25,     // efeitos usados nas fases 3 e 4
    newClub: { boss: 60, team: 40, fans: 40 },
    happiness: { boss: 0.2, team: 0.2, fans: 0.2, love: 0.3, spons: 0.1, lifestyleWeight: 0.3, lifestyleStart: 50 },
  },
  passRating: { good: 15, great: 20, stunning: 30 },
  nrg: { classicBase: 2, priceGrowthPerStar: 0.06, capAtStar: 100, maxStock: 99, socialRel: 3, boltRel: 3, boltSkills: 3 },
  boots: { repairPct: 0.3, controlShake: 0.7, swervePerPx: 0.005, swerveMax: 1.3 },
  life: { repairPct: 0.25, homeExtraRec: 2, recCap: 25, maxLifestyle: 100, brokenAt: 0 },
  sponsors: { offerChance: 0.3, maxActive: 3, lifeWeight: 1 },
  partner: { lifestyle: 30, fans: 55, chance: 0.2, startLove: 65 },
  premium: { enabled: false },   // moeda premium opcional: desligada
  socialShopping: { gain: 8 },
  match: {
    momentsMin: 4, momentsMax: 8,
    effortMoments: [0.8, 1.0, 1.25],
    reserveMoments: 0.5,
    // probabilidade de cada tipo de lance por posição e esquema
    momentMix: {
      ATA: { intercept: 0.15, pass: 0.25, attack: 0.35, dribble: 0.13, heading: 0.12 },
      MEI: { intercept: 0.25, pass: 0.38, attack: 0.15, dribble: 0.15, heading: 0.07 },
    },
    schemeShift: 0.15,
    chancePerMin: 0.1, goalPerChance: 0.11, homeAdv: 1.08, strengthExp: 1.1,
    schemeAttack: { att: 1.15, def: 0.92 }, schemeDefend: { att: 0.88, def: 1.1 },
    // depois de um passe seu, chance do time fazer o gol (você ganha a assistência)
    passGoalChance: { simple: 0.03, good: 0.08, great: 0.13, stunning: 0.22 },
    assistGoalChance: 0.55,
    speeds: [1, 2, 4], msPerMinute: 260,
  },
  rating: {
    base: 6.0, goal: 1.1, assist: 0.8, passGood: 0.15, passGreat: 0.25, passStunning: 0.4,
    chance: 0.15, fail: -0.35, effort: [-0.2, 0, 0.25], win: 0.2, loss: -0.2,
  },
  relDelta: {
    boss: { effort: [-1, 1, 3], played: 1, pass: 0.8, wasted: -1.5, fail: -0.5 },
    team: { pass: 1, assist: 4, greedyShot: -3, lostBall: -1 },
    fans: { effort: [0, 1, 2], goal: 4, win: 5, draw: 1, loss: -3 },
  },
  star: { max: 100, xpBase: 20, xpPerLevel: 4, xpPerMatch: 2 },
  pay: { },
  // contrato base: depende SÓ do Star Rating atual
  contract: {
    wage: [1, 0.5, 1.35], goalBonus: [1, 0.25, 1.2], assistBonus: [0, 0.15, 1.2],   // [base, fator, expoente]
    matches: 34, renewAtZero: true,
    hilo: { rounds: 5, cardMin: 1, cardMax: 11,
      ladder: [null, { wage: 0, goal: 0, assist: 0 }, { wage: 1, goal: 0, assist: 0 }, { wage: 1, goal: 1, assist: 0 }, { wage: 2, goal: 1, assist: 1 }, { wage: 3, goal: 2, assist: 1 }],
      factorPerStars: 10 },
  },
  transfers: {
    midSeasonAfterRound: 16, offersMin: 0, offersMax: 3, foreignFromStar: 15,
    targetStrength: [22, 0.75], fansWeight: 0.12, spread: 12, requestDelay: [1, 3],
  },
  social: { cost: 20, grid: 16, showSeconds: 2, swaps: 6, swapMs: 380, tapSeconds: 9, gain: [1, 4, 8] },
  cups: {
    nationalAfter: [2, 6, 10, 15, 20, 25, 30], continentalAfter: [4, 8, 12, 17, 22, 27, 31], continentalPerCountry: 4,
  },
  season: { promotionSlots: 3, teamsPerDivision: 18, divisionsPerCountry: 4 },
  clubs: { strengthByTier: [[72, 92], [52, 72], [36, 54], [20, 38]] },
  minigame: {
    attempts: 3, effectBarPeriod: 1.1, effectBarTimeout: 2.2,
    pxPerM: 11, gravity: 9.8, rollDecel: 3.2, airDrag: 0.0015, spinAccel: 7.5, windMax: 3.2,
    kick: { base: 7, perPower: 21, loftFrom: 0.45, loft: 12 },
    goalWidth: 7.32, barHeight: 2.44,
    pace: { ballSpeed: [9, 17], startDist: [6, 13], fakeFrom: 35, inertiaFrom: 40 },
    power: { dist: [18, 40], gk: [0.35, 0.85] },
    technique: { dist: [12, 32], gap: [4.0, 1.3] },
    vision: { dist: [14, 38], moveFrom: 20, decoyFrom: 30, radius: 0.55 },
    freekick: { dist: [18, 30], gkFrom: 20, gk: [0.4, 0.85] },
  },
  events: { chancePerMatch: 0.35, bribeChance: 0.02, mandatoryShare: 0.3, pressShare: 0.15 },
  injury: { chance: 0.05, energyBelow: 35, matches: [1, 3] },
  bribe: { amountWages: 12, amountMin: 40, discover: 0.3, punish: 40, fireChance: 0.5 },
  national: { minStar: 20, clubStrength: 70, payOnlySponsors: true, intlAfter: [7, 17, 27], worldEvery: 4, worldOffset: 0, contOffset: 2 },
  awards: { seasonMinApps: 15, seasonAvg: 7.5, worldStar: 80, worldAvg: 8 },
  horses: { price: [400, 1200, 3500, 9000, 22000], trainCostPct: 0.6, sellPct: 0.5, raceEvery: 2, prize: [300, 150, 75], idealEnergy: [30, 70], raceDrain: 30, recover: 15 },
  captain: { dragRadius: 10 },
  dribble: { baseSpeed: 6.5, sprintBoost: 1.15, feintWindow: 0.35, feintFreeze: 0.7, goalY: 20 },
  heading: { shrinkTime: 1.3, minQuality: 0.3 },
  setPieces: { takerByTier: [40, 30, 20, 10], weight: 0.15 },
  casino: { minAge: 18, underagePenalty: { boss: 20, fans: 15 }, chips: [1, 5, 25, 100, 500], bigLossPct: 0.5 },
  retire: { minAge: 30, forcedAge: 40, slots: 3 },
};
