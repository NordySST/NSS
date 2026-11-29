// Catálogos da Fase 3 (todos fictícios). Preços fixos; os números de regra ficam em balance.js.

// latas de energia "Raio"
var CANS = {
  classic: { icon: '🥫', color: '#ffd54f', mult: 1 },     // energia cheia
  skill: { icon: '🥫', color: '#4fc3f7', mult: 1.5 },     // + 1 numa habilidade escolhida (zera o declínio dela)
  social: { icon: '🥫', color: '#f48fb1', mult: 1.5 },    // + 3 em todas as relações
  bolt: { icon: '🥫', color: '#ab47bc', mult: 3 },        // + 3 em 3 relações e + 1 em 3 habilidades
};

// chuteiras: tier 0 Básica, 1 Pro, 2 Elite, 3 Super. bonus = habilidade -> pontos. dur = partidas.
// features: control (mira treme menos), swerve (curva no ar), header (cabeceio), sprint (arrancada)
var BOOTS = [
  { id: 'b0', tier: 0, price: 0, dur: 20, color: null, bonus: {}, f: [] },   // a do começo (cor escolhida)
  { id: 'b1', tier: 0, price: 12, dur: 18, color: '#e53935', bonus: { power: 1 }, f: [] },
  { id: 'b2', tier: 0, price: 15, dur: 18, color: '#1e88e5', bonus: { pace: 1 }, f: [] },
  { id: 'b3', tier: 0, price: 18, dur: 18, color: '#43a047', bonus: { technique: 1 }, f: [] },
  { id: 'b4', tier: 0, price: 22, dur: 20, color: '#fdd835', bonus: { vision: 1, freekick: 1 }, f: [] },
  { id: 'b5', tier: 0, price: 35, dur: 22, color: '#ffffff', bonus: { power: 1, pace: 1 }, f: ['control'] },
  { id: 'p1', tier: 1, price: 90, dur: 28, color: '#ff6d00', bonus: { power: 3, pace: 1 }, f: [] },
  { id: 'p2', tier: 1, price: 110, dur: 28, color: '#00acc1', bonus: { pace: 3, technique: 1 }, f: ['sprint'] },
  { id: 'p3', tier: 1, price: 130, dur: 28, color: '#8e24aa', bonus: { technique: 3, freekick: 1 }, f: ['control'] },
  { id: 'p4', tier: 1, price: 150, dur: 30, color: '#3949ab', bonus: { vision: 3, power: 1 }, f: [] },
  { id: 'p5', tier: 1, price: 200, dur: 30, color: '#c0ca33', bonus: { freekick: 3, technique: 2 }, f: ['header'] },
  { id: 'e1', tier: 2, price: 450, dur: 36, color: '#d81b60', bonus: { power: 5, pace: 3 }, f: ['swerve'] },
  { id: 'e2', tier: 2, price: 550, dur: 36, color: '#00897b', bonus: { pace: 5, technique: 3 }, f: ['sprint', 'control'] },
  { id: 'e3', tier: 2, price: 650, dur: 36, color: '#5e35b1', bonus: { technique: 5, freekick: 4 }, f: ['swerve', 'control'] },
  { id: 'e4', tier: 2, price: 800, dur: 38, color: '#f4511e', bonus: { vision: 5, power: 3, technique: 2 }, f: ['header'] },
  { id: 'e5', tier: 2, price: 1100, dur: 40, color: '#212121', bonus: { power: 4, pace: 4, technique: 4 }, f: ['swerve'] },
  { id: 's1', tier: 3, price: 2600, dur: 50, color: '#ffd700', bonus: { power: 8, pace: 6, technique: 5 }, f: ['swerve', 'control'] },
  { id: 's2', tier: 3, price: 3200, dur: 50, color: '#b0bec5', bonus: { pace: 8, technique: 7, vision: 5 }, f: ['sprint', 'control', 'swerve'] },
  { id: 's3', tier: 3, price: 4200, dur: 55, color: '#ff1744', bonus: { technique: 9, freekick: 9, power: 5 }, f: ['swerve', 'control', 'header'] },
  { id: 's4', tier: 3, price: 6000, dur: 60, color: '#00e5ff', bonus: { power: 10, pace: 10, technique: 10, vision: 10, freekick: 10 }, f: ['swerve', 'control', 'header', 'sprint'] },
];

// estilo de vida: lp = pontos de estilo de vida; rec = bônus de recuperação de energia (imóveis);
// wear = desgaste por partida (0 = não desgasta)
var LIFE = {
  items: [
    { id: 'tattoo', icon: '🐉', price: 15, lp: 2, wear: 0 },
    { id: 'phone', icon: '📱', price: 20, lp: 2, wear: 2 },
    { id: 'console', icon: '🎮', price: 35, lp: 3, wear: 2 },
    { id: 'music', icon: '🎧', price: 40, lp: 2, wear: 2 },
    { id: 'tv', icon: '📺', price: 70, lp: 3, wear: 1.5 },
    { id: 'tablet', icon: '📲', price: 90, lp: 3, wear: 2 },
    { id: 'pool', icon: '🎱', price: 150, lp: 4, wear: 1 },
    { id: 'arcade', icon: '🕹', price: 220, lp: 4, wear: 1.5 },
    { id: 'pinball', icon: '🎰', price: 300, lp: 4, wear: 1.5 },
    { id: 'suit', icon: '🤵', price: 350, lp: 5, wear: 2 },
    { id: 'laptop', icon: '💻', price: 400, lp: 4, wear: 2 },
    { id: 'jukebox', icon: '📻', price: 600, lp: 5, wear: 1 },
    { id: 'chain', icon: '⛓', price: 800, lp: 5, wear: 1 },
    { id: 'ring', icon: '💍', price: 1200, lp: 6, wear: 0.8 },
    { id: 'watch', icon: '⌚', price: 2000, lp: 7, wear: 1 },
    { id: 'theater', icon: '🎬', price: 3000, lp: 7, wear: 1.2 },
    { id: 'sculpture', icon: '🗿', price: 5000, lp: 8, wear: 0.5 },
    { id: 'antique', icon: '🪑', price: 7000, lp: 8, wear: 0.6 },
    { id: 'painting', icon: '🖼', price: 12000, lp: 10, wear: 0.4 },
  ],
  homes: [
    { id: 'flat', icon: '🏢', price: 300, lp: 6, rec: 3, wear: 1 },
    { id: 'bungalow', icon: '🛖', price: 700, lp: 8, rec: 4, wear: 1 },
    { id: 'house', icon: '🏠', price: 1500, lp: 10, rec: 5, wear: 1 },
    { id: 'chalet', icon: '🏔', price: 3000, lp: 12, rec: 6, wear: 1 },
    { id: 'townhouse', icon: '🏘', price: 5500, lp: 14, rec: 7, wear: 1 },
    { id: 'cottage', icon: '🌳', price: 9000, lp: 16, rec: 8, wear: 0.9 },
    { id: 'beach', icon: '🏖', price: 15000, lp: 18, rec: 9, wear: 0.9 },
    { id: 'villa', icon: '🏝', price: 25000, lp: 20, rec: 10, wear: 0.8 },
    { id: 'cafe', icon: '☕', price: 35000, lp: 18, rec: 6, wear: 1 },
    { id: 'mansion', icon: '🏰', price: 60000, lp: 28, rec: 12, wear: 0.7 },
    { id: 'stable', icon: '🐎', price: 20000, lp: 10, rec: 2, wear: 1, unlock: 'horses' },
  ],
  vehicles: [
    { id: 'scooter', icon: '🛵', price: 80, lp: 3, wear: 2 },
    { id: 'moto', icon: '🏍', price: 400, lp: 5, wear: 2 },
    { id: 'car', icon: '🚗', price: 900, lp: 6, wear: 1.5 },
    { id: 'sports', icon: '🏎', price: 6000, lp: 12, wear: 1.5 },
    { id: 'supercar', icon: '🚘', price: 18000, lp: 16, wear: 1.5 },
    { id: 'jetski', icon: '🌊', price: 3000, lp: 7, wear: 2 },
    { id: 'boat', icon: '🚤', price: 12000, lp: 12, wear: 1.2 },
    { id: 'yacht', icon: '🛥', price: 45000, lp: 22, wear: 1 },
    { id: 'heli', icon: '🚁', price: 70000, lp: 25, wear: 1 },
    { id: 'jet', icon: '🛩', price: 120000, lp: 30, wear: 0.8 },
  ],
};

// patrocinadores fictícios: pay = por partida; need = requisitos
var SPONSORS = [
  { id: 'fizz', icon: '🥤', name: 'Fizz Lima', pay: 2, dur: 20, need: { star: 2, life: 0, fans: 35 } },
  { id: 'cafe', icon: '☕', name: 'Café Serrano', pay: 4, dur: 25, need: { star: 4, life: 5, fans: 40 } },
  { id: 'pneu', icon: '🛞', name: 'Pneus Pista', pay: 8, dur: 25, need: { star: 8, life: 10, fans: 45 } },
  { id: 'otica', icon: '🕶', name: 'Óticas Lince', pay: 15, dur: 30, need: { star: 12, life: 18, fans: 50 } },
  { id: 'veste', icon: '👕', name: 'Veste Bem', pay: 30, dur: 30, need: { star: 18, life: 25, fans: 55 } },
  { id: 'polar', icon: '🍦', name: 'Sorvetes Polar', pay: 50, dur: 35, need: { star: 24, life: 30, fans: 55 } },
  { id: 'nimbus', icon: '💻', name: 'Tech Nimbus', pay: 90, dur: 40, need: { star: 32, life: 40, fans: 60 } },
  { id: 'trovao', icon: '🚙', name: 'Motores Trovão', pay: 150, dur: 40, need: { star: 42, life: 50, fans: 65 } },
  { id: 'pontual', icon: '⌚', name: 'Relojoaria Pontual', pay: 240, dur: 45, need: { star: 55, life: 60, fans: 70 } },
  { id: 'aurora', icon: '🏦', name: 'Banco Aurora', pay: 400, dur: 50, need: { star: 70, life: 75, fans: 75 } },
];

// staff: 3 níveis de agente e de preparador físico
var STAFF = {
  agent: [
    { lvl: 1, price: 60, dur: 50, pct: 0.10, signing: 1 },
    { lvl: 2, price: 500, dur: 100, pct: 0.20, signing: 2 },
    { lvl: 3, price: 2500, dur: 150, pct: 0.30, signing: 3 },
  ],
  trainer: [
    { lvl: 1, price: 50, dur: 50, trainCut: 0.10, rec: 5 },
    { lvl: 2, price: 450, dur: 100, trainCut: 0.20, rec: 10 },
    { lvl: 3, price: 2200, dur: 150, trainCut: 0.30, rec: 15 },
  ],
};
