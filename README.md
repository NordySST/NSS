# Rumo à Glória

Jogo de carreira de futebol para celular: você controla **um único atleta**, começa aos 16 anos num clube
semiprofissional da divisão mais baixa e tenta virar uma estrela. Tela cheia, paisagem, quase sem texto
(ícones, barras e números) e botão **?** com ajuda em todas as telas. Todos os clubes e marcas são fictícios.

## Status: Fases 1 e 2

### Fase 1 (núcleo)

- Criação do jogador (nome, gênero, país, aparência, posição)
- Hub com Star Rating, dinheiro, energia, relacionamentos (técnico, time, torcida) e próximo jogo
- Energia: treino custa 40%, recuperação de 25% após cada partida, abaixo de 45% começa no banco
- 5 treinos (minigames) com 3 tentativas e estrelas: Velocidade, Força, Técnica, Visão e Bola parada;
  vento a partir do nível 15, teto suave em 30, declínio de habilidade sem treino, modo Prática
- Controle de chute: arrastar a partir da bola (direção e força, com trajetória pontilhada) → soltar →
  tocar na barra de efeito para curvar
- Partida simulada com linha do tempo de ícones, esquema (⚔ ⚖ 🛡), empenho (1–3 ❤), intervalo e
  lances jogáveis: interceptação, passe no meio-campo (com classificação Simples/Bom/Ótimo/Espetacular,
  impedimento visível com Visão 25+) e jogada de ataque
- Fim de jogo: nota (estrelas), Craque do Jogo, reação de técnico/time/torcida, pagamento animado, manchete
- Star Rating sobe com a combinação de técnico + time + torcida
- Liga com 4 divisões × 18 clubes, turno e returno, acesso/rebaixamento de 3
- 3 slots de save (versionado), PWA instalável e offline

### Fase 2 (relações e contrato)

- 5 relacionamentos (técnico, time, torcida, namorada(o), patrocinadores) que caem sem atenção; boas
  atuações contam como atenção para técnico, time e torcida; felicidade
- Social: minigame da memória (4×4, embaralha, 2 pares em 2 tentativas; +8/+4/+1; custa 20% de energia)
- Titular/reserva (técnico abaixo de 40% ou energia baixa), capitania (técnico ≥ 80% por 5 jogos),
  vaias em casa com torcida abaixo de 30% (mira treme mais)
- Contrato (salário, bônus por gol/assistência, partidas restantes) baseado só no Star Rating;
  renegociação Hi-Lo com escada de bônus, erro custa 4% do técnico, ✋ para aceitar; renovação ao vencer
- Transferências: propostas no fim da temporada e na janela do meio, pedido de transferência (técnico −10%),
  ao mudar de clube técnico/time/torcida reiniciam em 60/40/40
- 6 países × 4 divisões × 18 clubes, tabela com acesso/rebaixamento de 3, copa nacional (mata-mata com
  todas as divisões, pênaltis no empate) e copa continental (top 4 de cada país, grupos + mata-mata)
- Carreira: abas Contrato, Tabela (por país/divisão e copas), Calendário e Transferências
- Save versão 2 com migração automática dos saves da Fase 1

### Fase 3 (economia e vida)

- Latas de energia **Raio** (nome original): Clássica (energia cheia), Foco (+1 numa habilidade e zera o
  declínio), Social (+3 em todas as relações) e Turbo (+3 em 3 relações e +1 em 3 habilidades). O preço
  sobe com o Star Rating; estoque até 99. Bebe no hub, durante a partida ou no intervalo.
- 20 chuteiras em 4 categorias: bônus nos atributos (valor efetivo = base + chuteira, até 60),
  durabilidade com reparo, botão ▶ testar, 🎯 controle (mira treme menos), ↪ curva no ar (deslizar o dedo
  com a bola voando), cor no boneco
- Estilo de vida: itens, imóveis e veículos com desgaste e 🔧 reparo; imóveis aumentam a recuperação de
  energia depois do jogo; o estábulo libera os cavalos (Fase 4)
- 10 patrocinadores fictícios com requisitos de ⭐ nível, ✨ estilo de vida e 📣 torcida; pagam por jogo;
  relação com patrocinadores abaixo de 25% faz perder um
- Staff: agente (+10/20/30% no pagamento, luvas ao trocar de clube, aviso de renegociação) e preparador
  (treino −10/20/30% de energia, recuperação +5/10/15)
- Namorada(o) surge como acontecimento com estilo de vida e torcida altos; dá para terminar no perfil
- Social: variante "compras com o time" (comprar ou reparar algo conta como sucesso com o time)
- Moeda premium opcional desligada; save versão 3 com migração

### Fase 4 (profundidade)

- Acontecimentos entre partidas: obrigatórios (fotos, autógrafos, palestra, mudança, entrevista; custam 25% de
  energia), dilemas com duas opções (ícones ↑/↓ e riscos escondidos ❔), entrevista coletiva (🙏 😎 🔥),
  dilemas negativos com namorada(o) abaixo de 20%, suborno raro (paga se o time perder; se descoberto, técnico,
  torcida e patrocinadores despencam e pode haver demissão)
- Lesões: risco em lances com empenho máximo e energia baixa, e em alguns dilemas; o jogador fica fora 1–3 jogos
- Seleção: 16 seleções, 3 datas internacionais por temporada, torneio continental e mundial a cada 4 temporadas
  (grupos, semifinal e final); convocação exige Star Rating e clube forte; relações próprias da seleção; sem
  salário, só patrocínio
- Novos lances: drible (guiar com o dedo, toque duplo finta), cabeceio (círculo que encolhe + direção),
  bola parada para o cobrador oficial (falta com barreira, pênalti, escanteio), capitão arrasta companheiros
  antes do chute, replay do gol com linha do tempo
- Extras: cavalos (exigem estábulo; comprar, treinar, vender, corridas a cada 2 partidas) e cassino
  (blackjack, roleta, caça-níqueis; menor de 18 anos é punido; perdas grandes derrubam felicidade)
- Fim de carreira: aposentar aos 30+ ou depois de 10 temporadas, obrigatório aos 40; pontuação final
  (gols×10 + assistências×8 + títulos×500 + jogos pela seleção×50 + prêmios×300 + patrimônio/100 +
  Star Rating máximo×20); recordes (top 10); prêmios de temporada e Melhor Jogador do Mundo
- 42 conquistas com aviso de medalha

A fase seguinte (polimento de interface) segue a especificação.

## Como jogar

- **Jogar agora (versão publicada):** https://claude.ai/artifact/HNa4DThspxVgRF1W4ejLQs
  (página privada: só abre para quem tiver acesso; para outras pessoas, compartilhe pelo menu da página)
- **No navegador:** abra `index.html` (ou sirva a pasta por HTTP para usar como PWA instalável/offline).
- **Arquivo único:** `python3 tools/build.py` gera `dist/rumo-a-gloria.html`.

## Testes

`npm test` (ou `node --test tests/*.test.js`) roda os testes unitários dos sistemas: energia, ganho de
habilidade, declínio, pagamento, Star Rating, classificação de passe, tabela, calendário, copas, temporada
completa, relações, capitania, renegociação e Hi-Lo, transferências e migração do save.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `src/data` | `balance.js` (todos os números do jogo), clubes/países, textos pt-BR e ajuda |
| `src/core` | RNG com semente, estado do jogo (`GameState`) |
| `src/save` | Save versionado com 3 slots |
| `src/systems` | Energia, habilidades, liga, partida, nota/relacionamentos/Star Rating/pagamento |
| `src/minigames` | Física da bola, controle de chute e os 5 treinos |
| `src/match` | Lances jogáveis da partida (interceptação, passe, ataque, drible, cabeceio, bola parada, replay) |
| `src/ui` | Palco 16:9, componentes, ajuda "?", som e telas |
| `tests` | Testes unitários (node:test) |
