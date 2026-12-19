/* ================= MNEMÔNICOS, ANOTAÇÕES NAS LEIS E RESUMOS (com caneta) ================= */
let MN = { meus: [], notas: {}, fc: [] };
DOCS.mnemo = () => MN;
APPLY.mnemo = d => { if (d && Array.isArray(d.meus)) MN = Object.assign({ notas: {}, fc: [] }, d); };
let RS = { lista: [] };
DOCS.resumos = () => RS;
APPLY.resumos = d => { if (d && Array.isArray(d.lista)) RS = d; };

let MNB = null, _mnP = null; // mnemônicos prontos (data/mnemonicos.json)
function mnCarrega() {
  if (MNB) return Promise.resolve(MNB);
  return _mnP || (_mnP = fetch('data/mnemonicos.json').then(r => r.json()).catch(() => []).then(j => (MNB = j)));
}
const mnTodos = () => (MNB || []).concat(MN.meus);
const mnDe = (lei, k) => { if (!MNB) { mnCarrega().then(() => render()); return []; } return mnTodos().filter(m => m.lei === lei && String(m.k) === String(k)); };
const mnArt = m => { const x = String(m.k).match(/^(\d+)(?:-([A-Z]))?$/); return x ? artRot(m.lei, +x[1], x[2] || '') + ' ' + doLei(m.lei) : (LEI_NOME[m.lei] || m.lei || ''); };
// os seus mnemônicos: frente = o mnemônico + artigo + lei; verso = o que ele significa. Os prontos do app mantêm o formato antigo.
const mnFrente = m => m.meu ? `O que significa o mnemônico "${m.m}"? (${m.k ? mnArt(m) : (LEI_NOME[m.lei] || m.lei || 'geral')})` : `Mnemônico: ${m.t}${m.k ? ` (${mnArt(m)})` : ''}`;
const mnVerso = m => m.meu ? `**${m.t}**\n\n${m.e || m.m}`.trim() : `**${m.m}**\n\n${m.e || ''}`.trim();

// Cada mnemônico vira um flashcard do baralho "Mnemônicos" (uma vez só: se você apagar o cartão, ele não volta)
function mnSinc() {
  if (!MNB) return false;
  let n = 0; const t = Date.now();
  mnTodos().forEach((m, i) => {
    const key = 'mn:' + m.id, c = FC.cards.find(x => x.base === key);
    if (c) { if (m.meu && (c.f !== mnFrente(m) || c.b !== mnVerso(m))) { c.f = mnFrente(m); c.b = mnVerso(m); n++; } return; }
    if (MN.fc.includes(m.id)) return;
    FC.cards.push(fcNovo({ deck: 'Mnemônicos', f: mnFrente(m), b: mnVerso(m), tags: m.lei ? m.lei + ' ' + m.k : '', base: key, criado: t + i }));
    MN.fc.push(m.id); n++;
  });
  if (n) { save('flash'); save('mnemo'); }
  return n;
}

let MS = { lei: '', q: '', edit: null };
function mnCartao(m) {
  return `<div class="card stack mn" id="mn-${esc(m.id)}">
    <div class="row between"><b>${esc(m.t)}</b>${m.k ? `<button class="chip" data-act="mn-art" data-lei="${esc(m.lei)}" data-k="${esc(m.k)}">${esc(mnArt(m))}</button>` : `<span class="chip">${esc(LEI_NOME[m.lei] || m.lei || 'Geral')}</span>`}</div>
    <div class="mn-m">${esc(m.m)}</div>
    ${m.e ? `<div class="small ink2" style="line-height:1.5">${esc(m.e)}</div>` : ''}
    ${m.meu ? `<div class="row"><span class="small muted">Criado por você</span><button class="btn sm" data-act="mn-edita" data-id="${m.id}">Editar</button><button class="btn sm" data-act="mn-apaga" data-id="${m.id}">Excluir</button></div>` : ''}
  </div>`;
}
function mnForm(m) {
  m = m || { lei: MS.lei || 'CF', k: '', t: '', m: '', e: '' };
  const leis = Object.keys(LEI_NOME);
  return `<div class="stack">
    <label class="label">Lei</label><select id="mn-lei"><option value="">Geral (sem artigo)</option>${leis.map(l => `<option value="${l}" ${l === m.lei ? 'selected' : ''}>${esc(LEI_NOME[l])}</option>`).join('')}</select>
    <label class="label">Artigo (só o número, ex.: 244 ou 55-A)</label><input type="text" id="mn-k" value="${esc(m.k)}" inputmode="text">
    <label class="label">Assunto</label><input type="text" id="mn-t" value="${esc(m.t)}" placeholder="Ex.: Quando não se cita">
    <label class="label">Mnemônico</label><input type="text" id="mn-m" value="${esc(m.m)}" placeholder="Ex.: CULTO, LUTO 7, LUA DE MEL 3, LEITO">
    <label class="label">O que cada parte significa</label><textarea id="mn-e" rows="3">${esc(m.e)}</textarea>
  </div>`;
}
RENDER.mnemonicos = () => {
  if (!MNB) { mnCarrega().then(() => render()); return '<div class="empty">Carregando…</div>'; }
  mnSinc();
  const todos = mnTodos(), leis = [...new Set(todos.map(m => m.lei).filter(Boolean))];
  const q = norm(MS.q);
  const lista = todos.filter(m => (!MS.lei || m.lei === MS.lei) && (!q || norm(m.t + ' ' + m.m + ' ' + m.e + ' ' + m.k).includes(q)));
  return `<div class="stack">
  <div class="card stack"><div class="row between"><h2>Mnemônicos</h2><button class="btn primary sm" data-act="mn-novo">+ Criar o meu</button></div>
    <p class="small ink2" style="margin:0">${todos.length} mnemônicos (${MN.meus.length} seus). Todos entram sozinhos no baralho <b>Mnemônicos</b> dos flashcards. Na lei seca e nas explicações das questões, o artigo que tem mnemônico mostra o botão <b>Mnemônico</b>.</p>
    <input type="text" id="mn-q" placeholder="Buscar (ex.: hora certa, LIMPE, 244)" value="${esc(MS.q)}">
    <div class="row" style="gap:6px"><button class="st ${!MS.lei ? 'on' : ''}" data-act="mn-filtro" data-lei="">Todos</button>${leis.map(l => `<button class="st ${MS.lei === l ? 'on' : ''}" data-act="mn-filtro" data-lei="${l}">${esc(l === 'L10261' ? 'Estatuto SP' : l)}</button>`).join('')}</div>
  </div>
  ${lista.length ? lista.map(mnCartao).join('') : '<div class="empty">Nenhum mnemônico com esse filtro.</div>'}
  </div>`;
};
function mnAbreForm(m) {
  MS.edit = m ? m.id : null;
  abrirModal(`<h2>${m ? 'Editar mnemônico' : 'Novo mnemônico'}</h2>${mnForm(m)}<div class="row actions"><button class="btn" data-act="modal-x">Cancelar</button><button class="btn primary" data-act="mn-salva">Salvar</button></div>`);
}
function mnVerArt(lei, k) {
  lsCarregaLei(lei).then(mapa => {
    const a = mapa && mapa[k], ms = mnDe(lei, k), nota = MN.notas[lei + ':' + k];
    abrirModal(`<div class="stack"><h2>${esc(mnArt({ lei, k }))}</h2>
      ${a ? `<div class="art-t" style="max-height:45vh;overflow:auto">${lsTexto(a.t)}</div>` : '<div class="small muted">Texto não encontrado.</div>'}
      ${ms.map(m => `<div class="art-box"><b>💡 ${esc(m.t)}</b><div class="mn-m" style="margin:6px 0">${esc(m.m)}</div><div class="small">${esc(m.e || '')}</div></div>`).join('')}
      ${nota ? `<div class="nota"><b>Sua anotação</b><div>${esc(nota.t).replace(/\n/g, '<br>')}</div></div>` : ''}
      <div class="row actions"><button class="btn" data-act="modal-x">Fechar</button><button class="btn" data-act="an-edita" data-lei="${lei}" data-k="${esc(k)}">${nota ? 'Editar anotação' : 'Anotar'}</button><button class="btn" data-act="mn-novo" data-lei="${lei}" data-k="${esc(k)}">Criar mnemônico</button></div></div>`);
  });
}
// botões usados na lei seca e nas explicações
function mnBotoes(lei, k) {
  const ms = mnDe(lei, k), nota = MN.notas[lei + ':' + k];
  return `${ms.length ? `<button class="btn sm mn-b" data-act="mn-ver" data-lei="${lei}" data-k="${esc(k)}">💡 Mnemônico</button>` : ''}<button class="btn sm" data-act="an-edita" data-lei="${lei}" data-k="${esc(k)}">${nota ? '✎ Editar anotação' : '✎ Anotar'}</button>`;
}
function anNota(lei, k) { const n = MN.notas[lei + ':' + k]; return n ? `<div class="nota"><b>Sua anotação</b> <span class="small muted">${n.d.split('-').reverse().join('/')}</span><div>${esc(n.t).replace(/\n/g, '<br>')}</div></div>` : ''; }

const A_MN = {
  'mn-filtro': el => { MS.lei = el.dataset.lei; render(); },
  'mn-novo': el => { const m = el && el.dataset.lei ? { lei: el.dataset.lei, k: el.dataset.k || '', t: '', m: '', e: '' } : null; mnAbreForm(m); MS.edit = null; },
  'mn-edita': el => mnAbreForm(MN.meus.find(x => x.id === el.dataset.id)),
  'mn-salva': () => {
    const v = id => $(id).value.trim(), o = { lei: v('#mn-lei'), k: v('#mn-k').replace(/^art\.?\s*/i, '').replace(/[º°.]/g, '').toUpperCase(), t: v('#mn-t'), m: v('#mn-m'), e: v('#mn-e') };
    if (!o.m || !o.t) { toast('Preencha o assunto e o mnemônico.', 'azul'); return; }
    if (MS.edit) Object.assign(MN.meus.find(x => x.id === MS.edit), o);
    else MN.meus.push(Object.assign({ id: uid('m'), meu: true, criado: Date.now() }, o));
    save('mnemo'); if (MNB) mnSinc(); else mnCarrega().then(() => { mnSinc(); }); fecharModal(); toast(MS.edit ? 'Mnemônico atualizado.' : 'Mnemônico criado e enviado para os flashcards.'); MS.edit = null; render();
  },
  'mn-apaga': el => {
    if (!confirm('Excluir este mnemônico e o flashcard dele?')) return;
    const id = el.dataset.id; MN.meus = MN.meus.filter(x => x.id !== id); FC.cards = FC.cards.filter(c => c.base !== 'mn:' + id);
    save('mnemo'); save('flash'); render();
  },
  'mn-ver': el => mnVerArt(el.dataset.lei, el.dataset.k),
  'mn-art': el => mnVerArt(el.dataset.lei, el.dataset.k),
  'an-edita': el => {
    const key = el.dataset.lei + ':' + el.dataset.k, n = MN.notas[key];
    abrirModal(`<div class="stack"><h2>Anotação · ${esc(mnArt({ lei: el.dataset.lei, k: el.dataset.k }))}</h2><textarea id="an-t" rows="7" placeholder="Pegadinhas, ligação com outros artigos, jurisprudência…">${esc(n ? n.t : '')}</textarea>
      <div class="row actions"><button class="btn" data-act="modal-x">Cancelar</button>${n ? `<button class="btn" data-act="an-salva" data-key="${esc(key)}" data-apaga="1">Apagar</button>` : ''}<button class="btn primary" data-act="an-salva" data-key="${esc(key)}">Salvar</button></div></div>`);
    setTimeout(() => { const t = $('#an-t'); if (t) t.focus(); }, 50);
  },
  'an-salva': el => {
    const key = el.dataset.key, t = el.dataset.apaga ? '' : $('#an-t').value.trim();
    if (t) MN.notas[key] = { t, d: hoje() }; else delete MN.notas[key];
    save('mnemo'); fecharModal(); toast(t ? 'Anotação salva.' : 'Anotação apagada.'); render();
  }
};
Object.assign(A, A_MN);
document.addEventListener('input', e => { if (e.target.id === 'mn-q') { MS.q = e.target.value; clearTimeout(MS._t); MS._t = setTimeout(() => { const p = e.target.selectionStart; render(); const i = $('#mn-q'); if (i) { i.focus(); i.setSelectionRange(p, p); } }, 300); } });
// o baralho de mnemônicos é completado sempre que você abre os flashcards
(() => { const r = RENDER.flashcards; RENDER.flashcards = () => { if (!MNB) mnCarrega().then(() => { if (mnSinc() && aba === 'flashcards') render(); }); else mnSinc(); return r(); }; })();

/* ---------- RESUMOS (texto + desenho com a caneta) ---------- */
const RW = 1000, RPAG = 1300; // largura lógica do quadro e altura de cada página
let RZ = { id: null, cor: '#1f2937', larg: 3, ferr: 'caneta', soCaneta: false, desf: [] };
const RCORES = [['#1f2937', 'Preto'], ['#2563eb', 'Azul'], ['#dc2626', 'Vermelho'], ['#16a34a', 'Verde'], ['#facc15', 'Marca-texto']];
const rsAtual = () => RS.lista.find(r => r.id === RZ.id);
RENDER.resumos = () => {
  const r = rsAtual();
  if (r) return rsEditor(r);
  const notas = Object.entries(MN.notas).sort((a, b) => (b[1].d > a[1].d ? 1 : -1));
  const disc = id => { const d = P.disciplinas.find(x => x.id === id); return d ? d.nome : ''; };
  return `<div class="stack">
  <div class="card stack"><div class="row between"><h2>Resumos</h2><button class="btn primary sm" data-act="rs-novo">+ Novo resumo</button></div>
  <p class="small ink2" style="margin:0">Escreva e desenhe com a caneta do tablet (mapas mentais, esquemas, setas). Tudo fica salvo e sincroniza com a nuvem.</p></div>
  ${RS.lista.length ? RS.lista.slice().sort((a, b) => b.mod - a.mod).map(r => `<button class="card rs-item" data-act="rs-abre" data-id="${r.id}"><b>${esc(r.titulo || 'Sem título')}</b><span class="small muted">${disc(r.disc) ? esc(disc(r.disc)) + ' · ' : ''}${new Date(r.mod).toLocaleDateString('pt-BR')} · ${r.tracos.length} traço(s)${r.texto ? ' · texto' : ''}</span></button>`).join('') : '<div class="empty">Nenhum resumo ainda.</div>'}
  <div class="card stack"><h3>Anotações nas leis (${notas.length})</h3>
  ${notas.length ? notas.map(([k, n]) => { const [lei, art] = k.split(':'); return `<div style="border-top:1px solid var(--line);padding-top:8px"><button class="chip" data-act="mn-art" data-lei="${lei}" data-k="${esc(art)}">${esc(mnArt({ lei, k: art }))}</button><div class="small" style="margin-top:4px">${esc(n.t).replace(/\n/g, '<br>')}</div></div>`; }).join('') : '<p class="small muted" style="margin:0">Use o botão <b>✎ Anotar</b> em qualquer artigo da lei seca.</p>'}</div>
  </div>`;
};
function rsEditor(r) {
  return `<div class="stack">
  <div class="card stack"><div class="row between"><button class="btn sm" data-act="rs-volta">← Resumos</button><button class="btn sm" data-act="rs-apaga">Excluir</button></div>
    <input type="text" id="rs-tit" value="${esc(r.titulo)}" placeholder="Título (ex.: Citação no CPC)">
    <select id="rs-disc"><option value="">Matéria</option>${P.disciplinas.map(d => `<option value="${d.id}" ${d.id === r.disc ? 'selected' : ''}>${esc(d.nome)}</option>`).join('')}</select>
    <textarea id="rs-txt" rows="5" placeholder="Texto do resumo (opcional)">${esc(r.texto)}</textarea>
  </div>
  <div class="card stack rs-quadro">
    <div class="row rs-ferr" style="gap:6px">
      ${RCORES.map(([c, n]) => `<button class="rs-cor ${RZ.ferr === 'caneta' && RZ.cor === c ? 'on' : ''}" style="background:${c}" data-act="rs-cor" data-c="${c}" aria-label="${n}" title="${n}"></button>`).join('')}
      <button class="btn sm ${RZ.ferr === 'borracha' ? 'primary' : ''}" data-act="rs-borracha">Borracha</button>
      <select id="rs-larg" aria-label="Espessura">${[[2, 'Fina'], [3, 'Média'], [6, 'Grossa']].map(([v, n]) => `<option value="${v}" ${RZ.larg === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <button class="btn sm" data-act="rs-desfaz">Desfazer</button>
      <button class="btn sm ${RZ.soCaneta ? 'primary' : ''}" data-act="rs-socaneta" title="Ignora o toque do dedo e da mão: só a caneta desenha">Só caneta</button>
    </div>
    <canvas id="rs-cv" style="touch-action:${RZ.soCaneta ? 'pan-y' : 'none'}"></canvas>
    <div class="row between"><button class="btn sm" data-act="rs-pag">+ Página</button><button class="btn sm" data-act="rs-limpa">Limpar desenho</button></div>
  </div></div>`;
}
RENDER.resumos_depois = () => { if (rsAtual()) rsMonta(); };
function rsMonta() {
  const r = rsAtual(), cv = $('#rs-cv'); if (!cv) return;
  const cs = getComputedStyle(cv.parentElement), dpr = window.devicePixelRatio || 1, w = cv.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2, esc_ = w / RW, h = (r.pags || 1) * RPAG * esc_;
  cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr * esc_, 0, 0, dpr * esc_, 0, 0);
  const desenha = s => {
    ctx.globalAlpha = s.c === '#facc15' ? .4 : 1; ctx.strokeStyle = s.c; ctx.lineCap = ctx.lineJoin = 'round';
    const p = s.p; if (p.length < 3) return;
    if (p.length === 3) { ctx.beginPath(); ctx.fillStyle = s.c; ctx.arc(p[0], p[1], s.w * (p[2] || 50) / 100, 0, 7); ctx.fill(); return; }
    if (s.c === '#facc15') { ctx.beginPath(); ctx.lineWidth = s.w * 5; ctx.moveTo(p[0], p[1]); for (let i = 3; i < p.length; i += 3) ctx.lineTo(p[i], p[i + 1]); ctx.stroke(); return; } // marca-texto: um traço só, sem manchas nas emendas
    for (let i = 3; i < p.length; i += 3) { ctx.beginPath(); ctx.lineWidth = s.w * (.5 + (p[i + 2] || 50) / 100); ctx.moveTo(p[i - 3], p[i - 2]); ctx.lineTo(p[i], p[i + 1]); ctx.stroke(); }
  };
  const tudo = () => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore(); ctx.globalAlpha = .12; ctx.fillStyle = '#64748b'; for (let y = RPAG; y < (r.pags || 1) * RPAG; y += RPAG) ctx.fillRect(0, y, RW, 2); r.tracos.forEach(desenha); ctx.globalAlpha = 1; };
  tudo();
  let cur = null;
  const pt = e => { const b = cv.getBoundingClientRect(); return [Math.round((e.clientX - b.left) / esc_), Math.round((e.clientY - b.top) / esc_), Math.round((e.pointerType === 'pen' && e.pressure ? e.pressure : .5) * 100)]; };
  const pode = e => !(RZ.soCaneta && e.pointerType !== 'pen');
  const apaga = ([x, y]) => { const n = r.tracos.length; r.tracos = r.tracos.filter(s => { for (let i = 0; i < s.p.length; i += 3) if (Math.abs(s.p[i] - x) < 14 && Math.abs(s.p[i + 1] - y) < 14) return false; return true; }); if (r.tracos.length !== n) tudo(); };
  cv.onpointerdown = e => {
    if (e.pointerType === 'pen' && !RZ.soCaneta) { RZ.soCaneta = true; cv.style.touchAction = 'pan-y'; const b = document.querySelector('[data-act="rs-socaneta"]'); if (b) b.classList.add('primary'); }
    if (!pode(e)) return; e.preventDefault(); cv.setPointerCapture(e.pointerId);
    const p = pt(e); if (RZ.ferr === 'borracha') { cur = 'b'; apaga(p); return; }
    cur = { c: RZ.cor, w: RZ.larg, p: p.slice() }; desenha(cur);
  };
  cv.onpointermove = e => {
    if (!cur || !pode(e)) return; e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    evs.forEach(ev => { const p = pt(ev); if (cur === 'b') { apaga(p); return; } const n = cur.p.length; if (Math.abs(p[0] - cur.p[n - 3]) + Math.abs(p[1] - cur.p[n - 2]) < 2) return; cur.p.push(...p); if (cur.c === '#facc15') { tudo(); desenha(cur); } else desenha({ c: cur.c, w: cur.w, p: cur.p.slice(-6) }); });
  };
  const fim = () => { if (cur && cur !== 'b') { r.tracos.push(cur); RZ.desf.push(cur); } if (cur) { r.mod = Date.now(); save('resumos'); } cur = null; };
  cv.onpointerup = fim; cv.onpointercancel = fim; cv.onpointerleave = e => { if (e.pointerType !== 'pen') fim(); };
  rsMonta.redesenha = tudo;
}
let _rsRz; window.addEventListener('resize', () => { clearTimeout(_rsRz); _rsRz = setTimeout(() => { if (aba === 'resumos' && rsAtual()) rsMonta(); }, 200); });
const rsCampo = () => { const r = rsAtual(); if (!r) return; const t = $('#rs-tit'), x = $('#rs-txt'), d = $('#rs-disc'); if (t) r.titulo = t.value; if (x) r.texto = x.value; if (d) r.disc = d.value; r.mod = Date.now(); save('resumos'); };
document.addEventListener('input', e => { if (['rs-tit', 'rs-txt'].includes(e.target.id)) rsCampo(); });
document.addEventListener('change', e => { if (e.target.id === 'rs-disc') rsCampo(); if (e.target.id === 'rs-larg') RZ.larg = +e.target.value; });
Object.assign(A, {
  'rs-novo': () => { const r = { id: uid('r'), titulo: '', disc: '', texto: '', tracos: [], pags: 1, criado: Date.now(), mod: Date.now() }; RS.lista.push(r); RZ.id = r.id; RZ.desf = []; save('resumos'); render(); },
  'rs-abre': el => { RZ.id = el.dataset.id; RZ.desf = []; render(); window.scrollTo(0, 0); },
  'rs-volta': () => { rsCampo(); RZ.id = null; render(); },
  'rs-apaga': () => { if (!confirm('Excluir este resumo?')) return; RS.lista = RS.lista.filter(r => r.id !== RZ.id); RZ.id = null; save('resumos'); render(); },
  'rs-cor': el => { RZ.cor = el.dataset.c; RZ.ferr = 'caneta'; document.querySelectorAll('.rs-cor').forEach(b => b.classList.toggle('on', b === el)); const b = document.querySelector('[data-act="rs-borracha"]'); if (b) b.classList.remove('primary'); },
  'rs-borracha': el => { RZ.ferr = RZ.ferr === 'borracha' ? 'caneta' : 'borracha'; el.classList.toggle('primary', RZ.ferr === 'borracha'); document.querySelectorAll('.rs-cor').forEach(b => b.classList.toggle('on', RZ.ferr === 'caneta' && b.dataset.c === RZ.cor)); },
  'rs-socaneta': el => { RZ.soCaneta = !RZ.soCaneta; el.classList.toggle('primary', RZ.soCaneta); const cv = $('#rs-cv'); if (cv) cv.style.touchAction = RZ.soCaneta ? 'pan-y' : 'none'; },
  'rs-desfaz': () => { const r = rsAtual(); if (!r || !r.tracos.length) return; let u; while ((u = RZ.desf.pop()) && !r.tracos.includes(u)); r.tracos.splice(u ? r.tracos.indexOf(u) : r.tracos.length - 1, 1); r.mod = Date.now(); save('resumos'); rsMonta.redesenha(); },
  'rs-pag': () => { const r = rsAtual(); r.pags = (r.pags || 1) + 1; save('resumos'); rsMonta(); },
  'rs-limpa': () => { const r = rsAtual(); if (!r.tracos.length || !confirm('Apagar todo o desenho deste resumo?')) return; r.tracos = []; RZ.desf = []; r.mod = Date.now(); save('resumos'); rsMonta(); }
});
