/* ================= armazenamento no aparelho (IndexedDB) + sincronização opcional (Supabase) ================= */
const ST = { timers: {}, status: 'carregando' };
const STATUS_TXT = { carregando: 'Carregando…', local: 'Salvo no aparelho', nuvem: 'Sincronizado', salvando: 'Salvando…', sinc: 'Sincronizando…', offline: 'Salvo no aparelho · sem internet', erro: 'Erro ao salvar. Exporte um backup.', erroSync: 'Salvo no aparelho · falha na sincronização' };
function setStatus(s) {
  ST.status = s;
  const el = $('#status'); if (!el) return;
  el.className = 'status ' + (s === 'nuvem' ? 'nuvem' : /erro/i.test(s) ? 'erro' : s === 'salvando' || s === 'sinc' ? 'salvando' : '');
  el.innerHTML = '<i></i><span>' + (STATUS_TXT[s] || s) + '</span>';
}

const IDB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('sem IndexedDB'));
      const r = indexedDB.open('caderno-concursos', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('docs');
      r.onsuccess = () => { IDB.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  tx(mode) { return IDB.db.transaction('docs', mode).objectStore('docs'); },
  set(k, v) { return new Promise((res, rej) => { const q = IDB.tx('readwrite').put(v, k); q.onsuccess = () => res(); q.onerror = () => rej(q.error); }); },
  all() {
    return new Promise((res, rej) => {
      const out = {}; const q = IDB.tx('readonly').openCursor();
      q.onsuccess = () => { const c = q.result; if (c) { out[c.key] = c.value; c.continue(); } else res(out); };
      q.onerror = () => rej(q.error);
    });
  }
};
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
let SMETA = lsGet('sync_meta', {}); // { nome: { synced: iso, dirty: bool, t: ms } }
const saveMeta = () => lsSet('sync_meta', SMETA);

function save(name) {
  clearTimeout(ST.timers[name]);
  setStatus('salvando');
  ST.pend = ST.pend || new Set(); ST.pend.add(name);
  ST.timers[name] = setTimeout(() => flush(name), 400);
}
async function flush(name) {
  if (ST.pend) ST.pend.delete(name);
  const data = JSON.parse(JSON.stringify(DOCS[name]()));
  const t = Date.now();
  try {
    if (IDB.db) await IDB.set(name, { data, t });
    else localStorage.setItem('ce_' + name, JSON.stringify(data));
    SMETA[name] = Object.assign(SMETA[name] || {}, { dirty: true, t }); saveMeta();
    if (CLD.db) { try { await CLD.db.doc(`data/users/${CLD.uid}/${name}`).set(data); } catch (e) { console.warn('claude db', name, e); } }
    setStatus(CLD.db ? 'nuvem' : SYNC.ativo() ? (navigator.onLine ? 'salvando' : 'offline') : 'local');
    SYNC.agendar();
  } catch (e) { console.warn('save', name, e); setStatus('erro'); }
}
async function flushTudo() { const p = [...(ST.pend || [])]; p.forEach(n => clearTimeout(ST.timers[n])); await Promise.all(p.map(flush)); }

async function carregarLocal() {
  try { await IDB.open(); } catch (e) { console.warn('IndexedDB indisponível, usando localStorage', e); }
  let docs = {};
  if (IDB.db) docs = await IDB.all();
  for (const name of Object.keys(DOCS)) {
    try {
      if (docs[name]) { APPLY[name](docs[name].data); continue; }
      const l = localStorage.getItem('ce_' + name); // migração de versões antigas / do navegador
      if (l) { APPLY[name](JSON.parse(l)); if (IDB.db) await IDB.set(name, { data: JSON.parse(l), t: Date.now() }); }
    } catch (e) { console.warn('carregar', name, e); }
  }
  await carregarClaude();
  setStatus(CLD.db ? 'nuvem' : SYNC.ativo() ? 'offline' : 'local');
}
/* Quando o app abre dentro do claude.ai, os dados ficam salvos na sua conta Claude
   (os mesmos documentos do caderno antigo, que são lidos e convertidos automaticamente). */
const CLD = { db: null, uid: null };
async function carregarClaude() {
  try {
    if (!(window.claude && window.claude.use)) return;
    const to = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('timeout')), ms))]);
    const [db, user] = await to(Promise.all([claude.use('db'), claude.use('user')]), 6000);
    const id = user ? await user.id() : null; if (!db || !id) return;
    CLD.db = db; CLD.uid = id; STATUS_TXT.nuvem = 'Salvo na sua conta';
    for (const name of Object.keys(DOCS)) {
      try {
        const snap = await to(db.doc(`data/users/${id}/${name}`).get(), 8000);
        if (snap.exists) { const d = snap.data(); APPLY[name](d); if (IDB.db) await IDB.set(name, { data: d, t: Date.now() }); }
        else ST.subir = (ST.subir || []).concat(name);
      } catch (e) { console.warn('claude db leitura', name, e); }
    }
  } catch (e) { console.warn('claude db', e); CLD.db = null; }
}

/* ---------- sincronização (Supabase, via REST, sem bibliotecas) ---------- */
const SYNC_SQL = `create table if not exists public.docs (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, name)
);
alter table public.docs enable row level security;
create policy "dono le e grava" on public.docs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);`;
const SYNC = {
  cfg: lsGet('sync_cfg', { url: '', key: '', email: '', access: '', refresh: '', exp: 0, uid: '', ult: '' }),
  busy: false, timer: null, erro: '',
  ativo() { return !!(SYNC.cfg.url && SYNC.cfg.key && SYNC.cfg.access); },
  salvaCfg() { lsSet('sync_cfg', SYNC.cfg); },
  base() { return SYNC.cfg.url.replace(/\/+$/, ''); },
  async auth(path, body) {
    const r = await fetch(SYNC.base() + '/auth/v1/' + path, { method: 'POST', headers: { apikey: SYNC.cfg.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error_description || j.msg || j.message || ('HTTP ' + r.status));
    return j;
  },
  guardaToken(j) {
    if (!j.access_token) throw new Error('Conta criada. Confirme o e-mail que o Supabase enviou e depois toque em Entrar.');
    Object.assign(SYNC.cfg, { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, uid: (j.user && j.user.id) || SYNC.cfg.uid }); SYNC.salvaCfg();
  },
  async entrar(email, senha) { SYNC.cfg.email = email; SYNC.guardaToken(await SYNC.auth('token?grant_type=password', { email, password: senha })); },
  async criarConta(email, senha) { SYNC.cfg.email = email; SYNC.guardaToken(await SYNC.auth('signup', { email, password: senha })); },
  sair() { Object.assign(SYNC.cfg, { access: '', refresh: '', exp: 0, uid: '' }); SYNC.salvaCfg(); setStatus('local'); },
  async renovar() { SYNC.guardaToken(await SYNC.auth('token?grant_type=refresh_token', { refresh_token: SYNC.cfg.refresh })); },
  async rest(path, opt = {}, tentou) {
    if (Date.now() > SYNC.cfg.exp - 60000) await SYNC.renovar();
    const r = await fetch(SYNC.base() + '/rest/v1/' + path, Object.assign({}, opt, { headers: Object.assign({ apikey: SYNC.cfg.key, Authorization: 'Bearer ' + SYNC.cfg.access, 'Content-Type': 'application/json' }, opt.headers || {}) }));
    if (r.status === 401 && !tentou) { await SYNC.renovar(); return SYNC.rest(path, opt, true); }
    if (!r.ok) { const t = await r.text(); throw new Error('HTTP ' + r.status + ' ' + t.slice(0, 160)); }
    return r.status === 204 ? null : r.json();
  },
  agendar() { if (!SYNC.ativo()) return; clearTimeout(SYNC.timer); SYNC.timer = setTimeout(() => SYNC.sincronizar(), 4000); },
  async sincronizar(forcar) {
    if (!SYNC.ativo() || SYNC.busy) return false;
    if (!navigator.onLine) { setStatus('offline'); return false; }
    SYNC.busy = true; setStatus('sinc'); let mudou = false;
    try {
      const rem = await SYNC.rest('docs?select=name,updated_at');
      const rmap = Object.fromEntries((rem || []).map(x => [x.name, x.updated_at]));
      const nomes = Object.keys(DOCS);
      // primeira sincronização deste aparelho: se a nuvem já tem dados, ela prevalece (não sobrescreve com o plano vazio de um aparelho novo)
      const primeira = !Object.values(SMETA).some(m => m && m.synced) && Object.keys(rmap).length > 0;
      // 1. baixar o que mudou em outro aparelho
      const puxar = nomes.filter(n => rmap[n] && rmap[n] !== (SMETA[n] || {}).synced);
      for (const n of puxar) {
        const m = SMETA[n] || {};
        if (!primeira && m.dirty && m.t > Date.parse(rmap[n])) continue; // a edição local é mais nova: será enviada
        const [row] = await SYNC.rest('docs?select=data,updated_at&name=eq.' + encodeURIComponent(n));
        if (!row) continue;
        APPLY[n](row.data); if (IDB.db) await IDB.set(n, { data: row.data, t: Date.parse(row.updated_at) });
        SMETA[n] = { synced: row.updated_at, dirty: false, t: Date.parse(row.updated_at) }; mudou = true;
      }
      // 2. enviar o que mudou aqui (ou nunca foi enviado)
      const enviar = nomes.filter(n => (SMETA[n] || {}).dirty || !rmap[n] || forcar === 'tudo');
      for (const n of enviar) {
        const body = { name: n, data: DOCS[n](), updated_at: new Date().toISOString() }; if (SYNC.cfg.uid) body.user_id = SYNC.cfg.uid;
        const r = await SYNC.rest('docs?on_conflict=user_id,name', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify(body) });
        const up = (r && r[0] && r[0].updated_at) || body.updated_at;
        SMETA[n] = { synced: up, dirty: false, t: Date.parse(up) };
      }
      saveMeta(); SYNC.cfg.ult = new Date().toISOString(); SYNC.salvaCfg(); SYNC.erro = '';
      setStatus('nuvem');
    } catch (e) { console.warn('sync', e); SYNC.erro = e.message || String(e); setStatus('erroSync'); }
    finally { SYNC.busy = false; }
    if (mudou) render();
    return mudou;
  }
};
window.addEventListener('online', () => SYNC.agendar());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { flushTudo().then(() => SYNC.sincronizar()); } });
setInterval(() => { if (SYNC.ativo() && Object.values(SMETA).some(m => m.dirty)) SYNC.sincronizar(); }, 120000);
