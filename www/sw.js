/* Service worker: funciona offline. Arquivos do app: cache primeiro; atualiza em segundo plano. */
const VERSAO = 'cc-v3.8.1';
const NUCLEO = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/questoes-base.js', 'js/editais.js', 'js/provas.js', 'js/nucleo.js', 'js/armazenamento.js', 'js/telas.js', 'js/flashcards.js', 'js/ajustes.js', 'js/gamificacao.js', 'js/conquistas.js', 'js/ordem.js', 'js/leiseca.js', 'js/materiais.js', 'js/cronograma.js', 'data/cronograma_tjsp.json', 'js/estatisticas.js', 'js/tesoura.js', 'js/mnemonicos.js', 'data/mnemonicos.json', 'data/leiseca_tjsp.json', 'data/edital_anpd.json', 'js/inicio.js', 'data/teoria.json', 'data/discursiva.json', 'data/flashcards.json', 'data/prova_mpes.json', 'q/index.json', 'icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSAO).then(c => c.addAll(NUCLEO)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Supabase e fontes passam direto
  e.respondWith(caches.open(VERSAO).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const rede = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || rede;
  }));
});
