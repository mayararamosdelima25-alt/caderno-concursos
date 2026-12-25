/* Biblioteca de materiais da ANPD: data/materiais.json (índice + âncoras por subitem), mat/<id>.json (texto por página),
   mat/img/<id>/<n>.jpg (slides) e pdf/<id>.pdf (arquivo original). Leitor de texto, visualizador de PDF (pdf.js) e "abrir fora do app". */
const MAT = { d: null, por: {}, txt: {}, carregando: false, erro: false, pdf: null, _lib: null };
let MATV = { id: '', p: 1, q: '', volta: '', vista: 'txt', np: 0 };
const MAT_TIPO = { pdf: 'PDF', ocr: 'PDF escaneado (OCR)', mht: 'página web salva', txt: 'texto colado (sem PDF)', lei: 'lei seca', web: 'site (abre no navegador)' };
function matCarrega() {
  if (MAT.d || MAT.carregando) return; MAT.carregando = true;
  fetch('data/materiais.json').then(r => r.json()).then(d => { MAT.d = d; d.m.forEach(m => { MAT.por[m.id] = m; }); MAT.carregando = false; if (['leiseca', 'plano', 'hoje'].includes(aba)) render(); })
    .catch(() => { MAT.carregando = false; MAT.erro = true; });
}
const matAnc = sid => (MAT.d && MAT.d.a[sid]) || [];
const matCurto = t => { const s = String(t).split(' — ')[0].split(' · ')[0]; return s.length > 42 ? s.slice(0, 40) + '…' : s; };
const matVistaPadrao = m => (m.pdf && m.k !== 'mht' && m.k !== 'txt') || !m.n ? 'pdf' : 'txt';
const matBtnAbre = (m, p, rot, cls) => m.k === 'web' ? `<a class="${cls}" href="${esc(m.url)}" target="_blank" rel="noopener" style="cursor:pointer;text-decoration:none">${rot}</a>` : m.l ? `<button class="${cls}" data-act="mat-lei" data-l="${m.l}">${rot}</button>` : `<button class="${cls}" data-act="mat-abre" data-m="${m.id}" data-p="${p || 1}" data-v="${matVistaPadrao(m)}" style="cursor:pointer">${rot}</button>`;
// "Onde estudar" de um subitem: material + página mais aderente
function matSubLinks(sid) {
  matCarrega(); const a = matAnc(sid); if (!a.length) return '';
  return `<div class="small" style="margin-top:4px;display:flex;flex-wrap:wrap;gap:4px;align-items:center"><span class="muted">Onde estudar:</span>${a.slice(0, 5).map(([id, p]) => { const m = MAT.por[id]; return m ? matBtnAbre(m, p, m.k === 'web' ? `${esc(matCurto(m.t.split(' — ').slice(-1)[0]))} · site` : `${esc(matCurto(m.t))} · p. ${p}`, 'chip') : ''; }).join('')}</div>`;
}
function matLinha(m) {
  const tipo = MAT_TIPO[m.k] || m.k;
  const bts = m.l ? `<button class="btn sm" data-act="mat-lei" data-l="${m.l}">Abrir lei</button>`
    : `${m.n && !m.pdf ? `<button class="btn sm" data-act="mat-abre" data-m="${m.id}" data-v="txt">Texto</button>` : ''}${m.pdf ? `<button class="btn sm" data-act="mat-abre" data-m="${m.id}" data-v="pdf">PDF</button>` : ''}${m.url ? `<a class="btn sm" href="${esc(m.url)}" target="_blank" rel="noopener">Site</a>` : ''}`;
  return `<div class="row between" style="gap:8px;border-top:1px solid var(--line);padding-top:6px;align-items:flex-start"><span class="small" style="flex:1;min-width:0"><b>${esc(m.t)}</b> <span class="muted">· ${esc(tipo)}${m.n ? ' · ' + m.n + ' p.' : ''}</span></span><span class="row" style="gap:4px;flex-wrap:nowrap">${bts}</span></div>`;
}
// Card "Materiais recomendados" na ficha do bloco
function matBlocoHtml(b) {
  matCarrega();
  if (!MAT.d) return `<div class="card stack"><div class="label">Materiais recomendados</div><div class="small muted">${MAT.erro ? 'Não consegui carregar a biblioteca de materiais.' : 'Carregando…'}</div></div>`;
  const ms = MAT.d.m.filter(m => m.b.includes(b.id)), leis = [...new Set(b.subs.filter(s => s.lei).map(s => s.lei))].filter(l => LEI_ARQ[l]);
  if (!ms.length && !leis.length) return `<div class="card stack"><div class="label">Materiais recomendados</div><div class="small muted">Nenhum material da sua base cobre este bloco. Use a ficha acima e as fontes indicadas.</div></div>`;
  const n = m => b.subs.reduce((a, s) => a + matAnc(s.id).filter(x => x[0] === m.id).length, 0);
  ms.sort((x, y) => (y.l ? 1 : 0) - (x.l ? 1 : 0) || n(y) - n(x));
  return `<div class="card stack"><div class="label">Materiais recomendados</div>
    <div class="small muted">Ordem: lei seca primeiro, depois o material com mais subitens deste bloco. Em cada subitem abaixo, "Onde estudar" abre a página exata.</div>
    ${ms.map(matLinha).join('')}
    ${leis.length ? `<div class="small" style="border-top:1px solid var(--line);padding-top:6px"><b>Lei completa</b> <span class="muted">(leitura livre; só os artigos dos subitens contam no bloco)</span></div><div class="row" style="gap:6px">${leis.map(l => `<button class="chip" data-act="mat-lei" data-l="${l}" style="cursor:pointer">${esc(LEI_NOME[l] || l)}</button>`).join('')}</div>` : ''}</div>`;
}
// Botão do Plano (só itens da ANPD, que têm it.a)
function matBtnPlano(sid) {
  matCarrega(); const a = matAnc(sid)[0]; if (!a) return ''; const m = MAT.por[a[0]]; if (!m) return '';
  if (m.k === 'web') return matBtnAbre(m, 1, 'Material', 'btn sm ghost');
  return `<button class="btn sm ghost" data-act="mat-abre" data-m="${m.id}" data-p="${a[1]}" data-v="${matVistaPadrao(m)}" data-vb="${AP.sub[sid] ? AP.sub[sid].b.id : ''}" title="${esc(m.t)}, p. ${a[1]}">Material</button>`;
}
function matPdfLib() {
  if (window.pdfjsLib) return Promise.resolve();
  return MAT._lib || (MAT._lib = new Promise((ok, er) => { const s = document.createElement('script'); s.src = 'lib/pdf.min.js'; s.onload = ok; s.onerror = er; document.head.appendChild(s); }));
}
async function matPdfDesenha() {
  const cv = document.getElementById('mat-cv'), err = document.getElementById('mat-pdferr'); if (!cv) return;
  const id = MATV.id;
  try {
    await matPdfLib(); if (!window.pdfjsLib) throw new Error('pdf.js');
    if (!MAT.pdf || MAT.pdf.id !== id) { pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js'; MAT.pdf = { id, doc: await pdfjsLib.getDocument('pdf/' + id + '.pdf').promise }; }
    if (MATV.id !== id || !document.getElementById('mat-cv')) return;
    const doc = MAT.pdf.doc; MATV.np = doc.numPages; MATV.p = Math.min(Math.max(1, MATV.p), doc.numPages);
    const pg = await doc.getPage(MATV.p), larg = Math.max(280, cv.parentElement.clientWidth || 360), v0 = pg.getViewport({ scale: 1 }), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vp = pg.getViewport({ scale: larg / v0.width * dpr });
    cv.width = vp.width; cv.height = vp.height; cv.style.width = larg + 'px';
    await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    const l = document.getElementById('mat-np'); if (l) l.textContent = MATV.p + ' / ' + doc.numPages;
    if (err) err.textContent = '';
  } catch (e) { if (err) err.textContent = 'Não consegui mostrar o PDF aqui. Use "Abrir fora do app".'; }
}
async function matFora(id) {
  const url = 'pdf/' + id + '.pdf', Cap = window.Capacitor, FS_ = Cap && Cap.Plugins && Cap.Plugins.Filesystem, Sh = Cap && Cap.Plugins && Cap.Plugins.Share, FO = Cap && Cap.Plugins && Cap.Plugins.FileOpener;
  if (FS_ && (FO || Sh) && Cap.isNativePlatform && Cap.isNativePlatform()) {
    try {
      toast('Preparando o PDF…', 'azul');
      const b = await (await fetch(url)).blob();
      const b64 = await new Promise((ok, er) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = er; r.readAsDataURL(b); });
      const nome = id + '.pdf'; await FS_.writeFile({ path: nome, data: b64, directory: 'CACHE' });
      const u = await FS_.getUri({ path: nome, directory: 'CACHE' });
      // "Abrir com" (ACTION_VIEW): o Android oferece "Sempre", e o app escolhido vira o padrão para PDFs
      let aberto = false;
      if (FO) { try { await FO.open({ filePath: u.uri, contentType: 'application/pdf', openWithDefault: true }); aberto = true; } catch (e) { if (/cancel/i.test(String(e && (e.message || e)))) return; } }
      if (!aberto && Sh) await Sh.share({ title: (MAT.por[id] || {}).t || nome, url: u.uri, dialogTitle: 'Abrir o PDF com…' });
    } catch (e) { if (!/cancel/i.test(String(e && (e.message || e)))) toast('Não consegui abrir fora do app.', 'azul'); }
  } else window.open(url, '_blank', 'noopener');
}
function matHtml() {
  matCarrega(); const m = MAT.por[MATV.id];
  if (m && m.pdf) MATV.vista = 'pdf'; // documento com PDF: só PDF (o texto extraído fica para busca e âncoras)
  if (!m) return `<div class="empty">${MAT.d ? 'Material não encontrado.' : 'Carregando…'}</div>`;
  if (MATV.vista === 'txt' && m.n && !MAT.txt[m.id]) { fetch('mat/' + m.id + '.json').then(r => r.json()).then(j => { MAT.txt[m.id] = j.p; if (LSU.modo === 'mat') render(); }).catch(() => { MAT.txt[m.id] = []; render(); }); }
  const pags = MAT.txt[m.id], N = MATV.vista === 'pdf' ? (MATV.np || m.n || 1) : (m.n || 1); MATV.p = Math.min(Math.max(1, MATV.p), N);
  const usos = Object.entries(MAT.d.a).filter(([, l]) => l.some(x => x[0] === m.id)).map(([sid, l]) => ({ sid, p: l.find(x => x[0] === m.id)[1], x: AP.sub[sid] })).filter(u => u.x);
  const nav = `<div class="row between" style="gap:6px"><button class="btn sm" data-act="mat-pg" data-d="-1" ${MATV.p <= 1 ? 'disabled' : ''}>← Anterior</button><span class="small num" id="mat-np">${MATV.p} / ${MATV.vista === 'pdf' && !MATV.np ? '…' : N}</span><button class="btn sm" data-act="mat-pg" data-d="1" ${MATV.p >= N && (MATV.vista !== 'pdf' || MATV.np) ? 'disabled' : ''}>Próxima →</button></div>`;
  let corpo = '';
  if (MATV.vista === 'pdf') { corpo = `<div class="card stack">${nav}<div style="overflow:auto;background:#fff;border-radius:8px"><canvas id="mat-cv" style="display:block;max-width:100%"></canvas></div><div class="small muted" id="mat-pdferr"></div>${nav}</div>`; setTimeout(matPdfDesenha, 0); }
  else if (!pags) corpo = '<div class="empty">Carregando o texto…</div>';
  else if (MATV.q.trim()) {
    const toks = norm(MATV.q).split(/\s+/).filter(Boolean), r = [];
    pags.forEach((t, i) => { const n = norm(t); if (toks.every(k => n.includes(k))) { const j = Math.max(0, n.indexOf(toks[0]) - 80); r.push({ p: i + 1, s: t.slice(j, j + 220) }); } });
    corpo = `<div class="card stack"><div class="row between"><span class="small muted">${r.length} página(s) com "${esc(MATV.q)}"</span><button class="btn sm" data-act="mat-busca" data-limpa="1">Limpar busca</button></div>${r.slice(0, 80).map(x => `<button class="ls-u" data-act="mat-ir" data-p="${x.p}" style="text-align:left"><span class="sp"><b>p. ${x.p}</b> <span class="small muted">…${esc(x.s)}…</span></span></button>`).join('') || '<div class="small muted">Nada encontrado.</div>'}</div>`;
  } else {
    const t = pags[MATV.p - 1] || '';
    corpo = `<div class="card stack">${nav}${m.img ? `<img src="mat/img/${m.id}/${MATV.p}.jpg" alt="Slide ${MATV.p}" style="width:100%;border-radius:8px;border:1px solid var(--line)" loading="lazy">` : ''}<div class="small" style="white-space:pre-wrap;line-height:1.55;overflow-wrap:anywhere">${t.trim() ? esc(t) : '<span class="muted">(página sem texto extraível — veja no PDF)</span>'}</div>${nav}</div>`;
  }
  return `<div class="stack">
  <div class="card stack"><div class="row between"><button class="btn sm" data-act="mat-volta">← ${MATV.volta && AP.bloco[MATV.volta] ? esc(AP.bloco[MATV.volta].tit.slice(0, 34)) : 'Edital ANPD'}</button><span class="small muted">${esc(MAT_TIPO[m.k] || m.k)}</span></div>
    <h2 style="margin:0">${esc(m.t)}</h2>
    <div class="row" style="gap:6px;flex-wrap:wrap">${m.pdf ? `<button class="btn sm" data-act="mat-fora" data-m="${m.id}">Abrir fora do app</button><span class="small muted">Na 1ª vez, escolha seu app de notas e toque em "Sempre".</span>` : ''}${m.url ? `<a class="btn sm" href="${esc(m.url)}" target="_blank" rel="noopener">Site oficial</a>` : ''}</div>
    ${MATV.vista === 'txt' && m.n ? `<div class="row" style="gap:6px"><input id="mat-q" type="search" placeholder="Buscar neste material" value="${esc(MATV.q)}" style="flex:1"><button class="btn sm" data-act="mat-busca">Buscar</button></div>` : ''}
    ${m.k === 'txt' ? '<div class="small muted">Sem PDF: você enviou este material como texto colado. A numeração é de trechos do texto, não de páginas do livro.</div>' : ''}
    ${usos.length ? `<details><summary class="small"><b>Onde este material cobre o edital</b> (${usos.length} subitens)</summary><div class="stack" style="gap:4px;margin-top:6px">${usos.map(u => `<button class="ls-u" data-act="mat-ir" data-p="${u.p}" style="text-align:left"><span class="sp small"><b>p. ${u.p}</b> · ${esc(u.x.b.tit)} › ${esc(u.x.s.t)}</span></button>`).join('')}</div></details>` : ''}
  </div>${corpo}</div>`;
}
Object.assign(A, {
  'mat-abre': el => { const m = MAT.por[el.dataset.m]; if (m && m.l) { A['mat-lei']({ dataset: { l: m.l } }); return; } MATV = { id: el.dataset.m, p: +el.dataset.p || 1, q: '', volta: el.dataset.vb || (LSU.modo === 'anpd' || LSU.modo === 'mat' ? (LSU.apB || MATV.volta || '') : ''), vista: el.dataset.v || (m ? matVistaPadrao(m) : 'txt'), np: 0 }; LSU.modo = 'mat'; LSU.unid = null; if (aba !== 'leiseca') irPara('leiseca'); else render(); window.scrollTo(0, 0); },
  'mat-pg': el => { MATV.p += +el.dataset.d; render(); window.scrollTo(0, 0); },
  'mat-ir': el => { MATV.p = +el.dataset.p; MATV.q = ''; render(); window.scrollTo(0, 0); },
  'mat-vista': el => { MATV.vista = el.dataset.v; render(); },
  'mat-busca': el => { const i = document.getElementById('mat-q'); MATV.q = el.dataset.limpa ? '' : (i ? i.value : ''); render(); },
  'mat-volta': () => { LSU.modo = 'anpd'; if (MATV.volta && AP.bloco[MATV.volta]) LSU.apB = MATV.volta; render(); window.scrollTo(0, 0); },
  'mat-fora': el => matFora(el.dataset.m),
  'mat-lei': el => { LSU.modo = 'bib'; LSU.lei = el.dataset.l; LSU.q = ''; LSU.unid = null; if (aba !== 'leiseca') irPara('leiseca'); else render(); window.scrollTo(0, 0); }
});
