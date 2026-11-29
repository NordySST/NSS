// Service worker: guarda os arquivos para o jogo funcionar offline (PWA).
const CACHE = 'rag2-v4';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon.svg', './src/ui/style.css',
  './src/data/balance.js', './src/data/clubs.js', './src/data/items.js', './src/data/events.js', './src/data/i18n.js', './src/core/rng.js', './src/core/state.js',
  './src/save/save.js', './src/systems/league.js', './src/systems/energy.js', './src/systems/skills.js',
  './src/systems/progression.js', './src/systems/relationships.js', './src/systems/contract.js', './src/systems/transfers.js', './src/systems/career.js', './src/systems/economy.js', './src/systems/events.js', './src/systems/national.js', './src/systems/extras.js', './src/systems/endgame.js', './src/systems/match.js', './src/minigames/engine.js', './src/minigames/training.js',
  './src/match/moments.js', './src/ui/ui.js', './src/ui/screens.js', './src/ui/screens2.js', './src/ui/screens3.js', './src/ui/screens4.js', './src/main.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))));
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));
