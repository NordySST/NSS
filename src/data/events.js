// Acontecimentos entre partidas. fx: mudanças nas relações (boss, team, fans, love, spons), energy, money.
// risk: risco escondido { p: chance, injury: partidas fora, skill: -pontos }
var EVENTS = {
  // obrigatórios: custam energia (BALANCE.energy.eventCost) e dão um pouco de torcida/patrocínio
  mandatory: [
    { id: 'photo', icon: '📸', text: 'Sessão de fotos para o clube.', fx: { spons: 3, fans: 1 } },
    { id: 'autograph', icon: '✍', text: 'Tarde de autógrafos com a torcida.', fx: { fans: 4 } },
    { id: 'school', icon: '🏫', text: 'Palestra numa escola.', fx: { fans: 3, boss: 1 } },
    { id: 'moving', icon: '📦', text: 'Dia de mudança de casa.', fx: { love: 2 } },
    { id: 'interview', icon: '🎙', text: 'Entrevista para a TV.', fx: { spons: 2, fans: 2 } },
  ],
  // dilemas: 2 opções, cada uma com ícones de efeito; algumas com risco escondido
  dilemmas: [
    { id: 'party', icon: '🎉', text: 'Festa do time na véspera do jogo.', o: [
      { icon: '🎉', fx: { team: 5, boss: -5 }, risk: { p: 0.15, injury: 1 } },
      { icon: '🛏', fx: { boss: 3, team: -4 } }] },
    { id: 'extra', icon: '🏋', text: 'O técnico propõe treino extra puxado.', o: [
      { icon: '💪', fx: { boss: 5, energy: -15 }, risk: { p: 0.1, injury: 1 } },
      { icon: '🙅', fx: { boss: -4 } }] },
    { id: 'fanfight', icon: '📣', text: 'Torcedores protestam contra o elenco.', o: [
      { icon: '🗣', fx: { fans: 4, team: -3 } },
      { icon: '🤐', fx: { team: 3, fans: -3 } }] },
    { id: 'charity', icon: '🎗', text: 'Convite para jogo beneficente.', o: [
      { icon: '⚽', fx: { fans: 4, spons: 3, energy: -15 }, risk: { p: 0.08, injury: 2 } },
      { icon: '🙅', fx: { fans: -2 } }] },
    { id: 'ad', icon: '📺', text: 'Comercial na TV no dia de folga.', o: [
      { icon: '🎬', fx: { spons: 6, love: -3, money: 'wage2' } },
      { icon: '🏠', fx: { love: 4, spons: -3 } }] },
    { id: 'rival', icon: '😠', text: 'Provocação de um rival nas redes.', o: [
      { icon: '🔥', fx: { fans: 5, boss: -3 } },
      { icon: '🙏', fx: { boss: 2, fans: -1 } }] },
    { id: 'mate', icon: '🤕', text: 'Um colega pede ajuda para treinar.', o: [
      { icon: '🤝', fx: { team: 5, energy: -10 } },
      { icon: '🙅', fx: { team: -3 } }] },
    { id: 'trip', icon: '✈', text: 'Viagem romântica no fim de semana.', o: [
      { icon: '💑', fx: { love: 7, boss: -2, energy: -10 } },
      { icon: '⚽', fx: { boss: 2, love: -5 } }] },
    { id: 'pain', icon: '🦵', text: 'Dor na coxa antes do jogo.', o: [
      { icon: '🩺', fx: { boss: -2 } },
      { icon: '😤', fx: { boss: 3 }, risk: { p: 0.35, injury: 2, skill: -3 } }] },
    { id: 'gamble', icon: '🃏', text: 'Colegas chamam para jogar cartas a dinheiro.', o: [
      { icon: '🃏', fx: { team: 4, money: 'lose' } },
      { icon: '🙅', fx: { team: -2 } }] },
  ],
  // relação com namorada(o) abaixo de 20%: dilemas negativos que derrubam o técnico
  loveLow: [
    { id: 'fight', icon: '💔', text: 'Briga em casa antes da viagem.', o: [
      { icon: '🏠', fx: { love: 6, boss: -6 } },
      { icon: '🚌', fx: { love: -6, boss: -2 } }] },
    { id: 'tabloid', icon: '📰', text: 'Fofoca sobre o casal nos jornais.', o: [
      { icon: '🗣', fx: { love: 4, boss: -4, fans: -2 } },
      { icon: '🤐', fx: { love: -5, boss: -3 } }] },
  ],
  // entrevista coletiva: humilde / confiante / polêmico
  press: { icon: '🎤', text: 'Entrevista coletiva depois do treino.', o: [
    { icon: '🙏', fx: { boss: 3, team: 2, fans: -1 } },
    { icon: '😎', fx: { fans: 3, spons: 2, team: -1 } },
    { icon: '🔥', fx: { fans: 5, boss: -5, team: -3, spons: 1 } }] },
};

// seleções (além dos 6 países das ligas): força
var NATIONS = {
  BR: 88, EN: 86, ES: 87, IT: 84, DE: 85, AR: 86,
  FR: 87, PT: 83, NL: 81, BE: 80, UY: 77, MX: 74, US: 72, JP: 73, NG: 71, HR: 78,
};
var NATION_COLORS = {
  BR: ['#fdd835', '#2e7d32'], EN: ['#ffffff', '#c62828'], ES: ['#c62828', '#fdd835'], IT: ['#1565c0', '#ffffff'], DE: ['#ffffff', '#111111'],
  AR: ['#81d4fa', '#ffffff'], FR: ['#283593', '#ffffff'], PT: ['#b71c1c', '#2e7d32'], NL: ['#ef6c00', '#ffffff'], BE: ['#c62828', '#111111'],
  UY: ['#4fc3f7', '#111111'], MX: ['#2e7d32', '#ffffff'], US: ['#ffffff', '#1a237e'], JP: ['#1a237e', '#ffffff'], NG: ['#2e7d32', '#ffffff'], HR: ['#ffffff', '#c62828'],
};
var NATION_NAMES = { FR: ['França', '🇫🇷'], PT: ['Portugal', '🇵🇹'], NL: ['Holanda', '🇳🇱'], BE: ['Bélgica', '🇧🇪'], UY: ['Uruguai', '🇺🇾'], MX: ['México', '🇲🇽'], US: ['Estados Unidos', '🇺🇸'], JP: ['Japão', '🇯🇵'], NG: ['Nigéria', '🇳🇬'], HR: ['Croácia', '🇭🇷'] };

// conquistas: id, ícone e regra (avaliada em Achievements.check)
var ACHIEVEMENTS = [
  ['contract', '✍'], ['goal1', '⚽'], ['hattrick', '🎩'], ['pass5', '🔁'], ['pass10', '🔁🔁'], ['assist1', '🅰'], ['assist3', '🅰🅰🅰'],
  ['motm1', '🏅'], ['motm10', '🏅10'], ['motm25', '🏅25'], ['motm50', '🏅50'], ['perfect5', '💯'],
  ['winLeague1', '✅'], ['winCup1', '🏺✅'], ['cup', '🏺'], ['league', '🏆'], ['lowerTitle', '🥉'], ['win5', '5️⃣'],
  ['goals20s', '⚽20'], ['passes200s', '🔁200'], ['assists20s', '🅰20'], ['goals50', '⚽50'], ['goals100', '⚽100'],
  ['buyCan', '🥫'], ['buyBoots', '👟'], ['buySuper', '👟✨'], ['allItems', '💍'], ['allHomes', '🏠'], ['allVehicles', '🚗'],
  ['life100', '✨'], ['roulette', '🎡'], ['partner', '💑'], ['rel100boss', '🧑‍🏫'], ['rel100team', '🎽'], ['rel100fans', '📣'],
  ['rel100love', '💗'], ['rel100spons', '💲'], ['happy100', '😊'], ['trainer', '🏋'], ['agent', '🕴'], ['national', '🌍'], ['worldBest', '👑'],
];
