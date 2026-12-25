/* ================= cálculos derivados ================= */
const discById = id => P.disciplinas.find(d => d.id === id);
const curto = d => (d && (d.curto || (d.nome.length > 16 ? d.nome.slice(0, 15) + '…' : d.nome))) || '';
const DISC_EXTRA = { peg: { id: 'peg', nome: 'Pegadinhas de prova', curto: 'Pegadinhas', cor: 7, topicos: [] } }; // matérias só de estudo (fora do Plano/ciclo)
const discNome = id => (discById(id) || DISC_EXTRA[id] || { nome: id || '—' }).nome;
const discCor = id => { const d = discById(id) || DISC_EXTRA[id]; return d ? `var(--s${d.cor})` : 'var(--s0)'; };
const blocoById = id => P.ciclo.blocos.find(b => b.id === id);
function minPorBloco() {
  const m = {};
  SES.forEach(s => { if (s.conta && s.bloco && s.ciclo === P.ciclo.numero) m[s.bloco] = (m[s.bloco] || 0) + (s.min || 0); });
  return m;
}
function totalCiclo() { return P.ciclo.blocos.reduce((a, b) => a + (+b.min || 0), 0); }
function feitoCiclo() { const m = minPorBloco(); return P.ciclo.blocos.reduce((a, b) => a + Math.min(m[b.id] || 0, +b.min || 0), 0); }
function proximoBloco() { const m = minPorBloco(); return P.ciclo.blocos.find(b => (m[b.id] || 0) < (+b.min || 0)) || null; }
function verificarCiclo() {
  const bl = P.ciclo.blocos; if (!bl.length) return false;
  const m = minPorBloco();
  if (bl.every(b => (m[b.id] || 0) >= (+b.min || 0))) { P.ciclo.concluidos++; P.ciclo.numero++; save('plano'); return true; }
  return false;
}
function faseAtual() {
  const w = Math.floor(difDias(hoje(), P.cfg.inicio) / 7); let acc = 0;
  if (w < 0) return { i: 0, sem: 0, de: P.fases[0].semanas, antes: -w };
  for (let i = 0; i < P.fases.length; i++) { const s = P.fases[i].semanas; if (!s || w < acc + s) return { i, sem: w - acc + 1, de: s }; acc += s; }
  return { i: P.fases.length - 1, sem: 0, de: 0 };
}
function minPorDia() { const m = {}; SES.forEach(s => { m[s.data] = (m[s.data] || 0) + (s.min || 0); }); return m; }
function minHoje() { return minPorDia()[hoje()] || 0; }
function sequencia() {
  const m = minPorDia(); let d = hoje(); let n = 0;
  if (!m[d]) d = addDias(d, -1);
  for (let i = 0; i < 400; i++) {
    if (parseISO(d).getDay() === 0) { d = addDias(d, -1); continue; } // domingo é descanso
    if (m[d]) { n++; d = addDias(d, -1); } else break;
  }
  return n;
}
function todasRevisoes() {
  const out = [];
  SES.forEach(s => (s.revs || []).forEach(r => out.push({ ...r, sid: s.id, disc: s.disc, topico: s.topico, sdata: s.data })));
  return out;
}
const bancoTodas = () => QB.filter(q => discById(q.disc)).concat(BANCO); // questões-base de matérias fora do plano (ex.: Contabilidade) ficam de fora
function statsQuestoes() {
  const por = {}; let ac = 0, er = 0;
  SES.forEach(s => { const a = +s.ac || 0, e = +s.er || 0; if (a || e) { (por[s.disc] = por[s.disc] || { ac: 0, er: 0 }); por[s.disc].ac += a; por[s.disc].er += e; ac += a; er += e; } });
  return { por, ac, er };
}

/* ================= tooltip ================= */
(function () {
  const tip = $('#tip');
  const show = (t, e) => { tip.textContent = t; tip.classList.add('on'); const r = t.length; const x = Math.min(window.innerWidth - 250, Math.max(8, e.clientX + 12)); tip.style.left = x + 'px'; tip.style.top = Math.max(8, e.clientY - 40) + 'px'; };
  document.addEventListener('mouseover', e => { const t = e.target.closest('[data-tip]'); if (t) show(t.dataset.tip, e); else tip.classList.remove('on'); });
  document.addEventListener('mousemove', e => { if (tip.classList.contains('on')) { const t = e.target.closest('[data-tip]'); if (t) show(t.dataset.tip, e); } });
  document.addEventListener('touchstart', e => { const t = e.target.closest('[data-tip]'); if (t) { const p = e.touches[0]; show(t.dataset.tip, p); setTimeout(() => tip.classList.remove('on'), 1800); } }, { passive: true });
})();

/* ================= modal ================= */
function abrirModal(html) { $('#modal-box').innerHTML = html; $('#modal').classList.add('on'); }
function fecharModal() { $('#modal').classList.remove('on'); $('#modal-box').innerHTML = ''; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') fecharModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharModal(); });

/* ================= cronômetro ================= */
let T = { on: false, run: false, t0: 0, acc: 0, disc: '', bloco: '' };
try { const t = localStorage.getItem('ce_timer'); if (t) T = Object.assign(T, JSON.parse(t)); } catch (e) { }
const saveT = () => { try { localStorage.setItem('ce_timer', JSON.stringify(T)); } catch (e) { } };
const tMs = () => T.acc + (T.run ? Date.now() - T.t0 : 0);
const fmtRel = ms => { const s = Math.floor(ms / 1000); return z2(Math.floor(s / 3600)) + ':' + z2(Math.floor(s % 3600 / 60)) + ':' + z2(s % 60); };
function renderTimer() {
  const el = $('#timer'); el.classList.toggle('on', T.on);
  if (!T.on) return;
  const b = blocoById(T.bloco);
  $('#timer-in').innerHTML = `<span class="clock" id="clock">${fmtRel(tMs())}</span>
    <span class="sp small">${esc(discNome(T.disc))}${b ? ' · ' + esc(b.foco) : ''}</span>
    <button class="btn sm" data-act="t-pausa">${T.run ? 'Pausar' : 'Retomar'}</button>
    <button class="btn sm primary" data-act="t-para">Parar e registrar</button>
    <button class="btn sm" data-act="t-cancela">Descartar</button>`;
}
setInterval(() => { const c = $('#clock'); if (c && T.on) c.textContent = fmtRel(tMs()); }, 1000);
function iniciarTimer(disc, bloco) {
  if (T.on && !confirm_('Já existe um cronômetro ativo. Substituir?')) return;
  T = { on: true, run: true, t0: Date.now(), acc: 0, disc, bloco: bloco || '' }; saveT(); renderTimer();
}
const confirm_ = () => true; // confirm() é bloqueado no frame; a substituição é imediata

/* ================= roteador ================= */
const ABAS = [['hoje', 'Hoje'], ['plano', 'Plano'], ['teoria', 'Teoria'], ['questoes', 'Questões'], ['flashcards', 'Flashcards'], ['mnemonicos', 'Mnemônicos'], ['resumos', 'Resumos'], ['caderno', 'Caderno de erros'], ['discursiva', 'Discursiva'], ['simulados', 'Simulados e provas'], ['revisoes', 'Revisões'], ['historico', 'Histórico'], ['estatisticas', 'Estatísticas'], ['edital', 'Concursos e edital'], ['ajustes', 'Ajustes']];
const RENDER = {};
let aba = 'hoje';
function irPara(a) { if (location.hash !== '#' + a) location.hash = '#' + a; else render(); }
function render() {
  const h = (location.hash || '#hoje').slice(1);
  aba = RENDER[h] ? h : 'hoje';
  $('#tabs').innerHTML = ABAS.map(([k, n]) => `<button class="tab" data-tab="${k}" ${k === aba ? 'aria-current="page"' : ''}>${n}</button>`).join('');
  const st = $('#view').scrollTop;
  $('#view').innerHTML = RENDER[aba]();
  $('#subtitulo').textContent = (P.edital.orgao || '') + ' · ' + ({ pre: 'pré-edital', pub: 'edital publicado', insc: 'inscrições abertas', prova: 'provas', fim: 'encerrado' }[P.edital.status] || '');
  $('#titulo').textContent = P.edital.cargo || 'Caderno de estudos';
  $('#conc-sel').innerHTML = P.concursos ? `<select id="conc-troca" style="width:auto;min-height:32px;padding:2px 8px;font-size:.85rem" aria-label="Concurso em foco">${Object.entries(P.concursos).map(([k, c]) => `<option value="${k}" ${k === P.ativo ? 'selected' : ''}>Foco: ${esc(c.nome)}</option>`).join('')}</select>` : '';
  renderTimer();
  const rm = RENDER[aba + '_depois']; if (rm) rm();
}
window.addEventListener('hashchange', () => { window.scrollTo(0, 0); render(); });
/* ================= componentes visuais ================= */
function dial() {
  const bl = P.ciclo.blocos, tot = totalCiclo(), m = minPorBloco();
  const cx = 120, cy = 120, r = 82, w = 16, gap = 2.4;
  const pol = (a, rr) => [cx + rr * Math.cos(a * Math.PI / 180), cy + rr * Math.sin(a * Math.PI / 180)];
  const arc = (a0, a1) => { const [x0, y0] = pol(a0, r), [x1, y1] = pol(a1, r); return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${(a1 - a0) > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; };
  let ang = -90, body = '';
  if (tot > 0) bl.forEach(b => {
    const span = 360 * (+b.min || 0) / tot; const a0 = ang + (bl.length > 1 ? gap / 2 : 0), a1 = ang + span - (bl.length > 1 ? gap / 2 : 0.01); ang += span;
    if (a1 <= a0) return;
    const feito = m[b.id] || 0;
    body += `<path d="${arc(a0, a1)}" stroke="var(--line)" stroke-width="${w}" fill="none" data-tip="${esc(b.foco)}: ${fmtMin(feito)} de ${fmtMin(b.min)}"/>`;
    const f = Math.min(1, feito / (+b.min || 1));
    if (f > 0) body += `<path d="${arc(a0, Math.max(a0 + .05, a0 + (a1 - a0) * f))}" stroke="${discCor(b.disc)}" stroke-width="${w}" fill="none" data-tip="${esc(b.foco)}: ${fmtMin(feito)} de ${fmtMin(b.min)}"/>`;
  });
  let ticks = '';
  for (let i = 0; i < 60; i++) { const a = i * 6 - 90; const [x0, y0] = pol(a, 99), [x1, y1] = pol(a, i % 5 === 0 ? 106 : 102.5); ticks += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="var(--muted)" stroke-width="${i % 5 === 0 ? 1.3 : .7}" opacity=".55"/>`; }
  const feito = feitoCiclo();
  return `<svg class="dial" viewBox="0 0 240 240" role="img" aria-label="Ciclo ${P.ciclo.numero}: ${fmtMin(feito)} de ${fmtMin(tot)}">
    ${ticks}${body}
    <text x="120" y="102" text-anchor="middle" font-size="11" letter-spacing="1.5" style="fill:var(--muted);font-family:var(--body);font-weight:700">CICLO ${P.ciclo.numero}</text>
    <text x="120" y="136" text-anchor="middle" font-size="34" font-weight="600" class="num">${fmtMin(feito)}</text>
    <text x="120" y="156" text-anchor="middle" font-size="12" style="fill:var(--muted);font-family:var(--body)">de ${fmtMin(tot)}</text>
  </svg>`;
}
function colunas(items, { meta, h = 150, num = false } = {}) {
  const max = Math.max(1, meta ? meta * 1.25 : 0, ...items.map(i => i.v));
  const linha = meta ? `<div class="meta-line" style="bottom:${(meta / max * (h - 8)).toFixed(1)}px"><em>meta ${fmtMin(meta)}</em></div>` : '';
  return `<div class="cols" style="height:${h}px">${linha}${items.map(i => `<div class="col ${i.hoje ? 'hoje' : ''}" data-tip="${esc(i.tip)}">${num ? `<span class="n">${i.v || ''}</span>` : ''}<div class="b" style="height:${(i.v / max * (h - 8)).toFixed(1)}px;${i.c ? '--c:' + i.c : ''}"></div></div>`).join('')}</div>
  <div class="cols-lbl">${items.map(i => `<span>${esc(i.label)}</span>`).join('')}</div>`;
}
function tabela(cab, linhas) {
  return `<details><summary>Ver como tabela</summary><div class="scroll-x"><table><thead><tr>${cab.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map(c => `<td class="num">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
}
const optsDisc = (sel, extra = '') => extra + P.disciplinas.map(d => `<option value="${d.id}" ${d.id === sel ? 'selected' : ''}>${esc(d.nome)}</option>`).join('');
const relDia = s => { const n = difDias(s, hoje()); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : n > 0 ? `em ${n} dias` : `há ${-n} dias`; };

/* ================= HOJE ================= */
RENDER.hoje = () => {
  const mh = minHoje(), meta = +P.cfg.metaDia || 135;
  const nb = proximoBloco(), seq = sequencia();
  const revs = todasRevisoes().filter(r => !r.feita && r.due <= hoje());
  const dow = DIAS_LONGOS[new Date().getDay()];
  const ini = segunda(hoje()); const m = minPorDia();
  const semana = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDias(ini, i); return { label: DIAS[(i + 1) % 7], v: m[d] || 0, tip: `${DIAS_LONGOS[(i + 1) % 7]} ${fmtDataCurta(d)}: ${fmtMin(m[d] || 0)}`, hoje: d === hoje(), c: 'var(--accent)' }; });
  const totSem = semana.reduce((a, s) => a + s.v, 0), metaSem = meta * (P.cfg.diasEstudo || []).length;
  const marcos = (P.edital.marcos || []).filter(x => x.data && difDias(x.data, hoje()) >= -1).sort((a, b) => a.data < b.data ? -1 : 1).slice(0, 3);
  const fa = faseAtual(), fs = P.fases[fa.i], aplicada = P.ciclo.faseAplicada === fs.id;
  const cdh = CD.itens.filter(x => cdConta(x) && !x.dom && x.prox <= hoje()).length;
  return `<div class="stack">
  ${cardConcursos()}
  <div class="grid g3">
    <div class="card tile"><div class="label">Hoje · ${dow}</div><div class="big">${fmtMin(mh)}</div><div class="bar" style="margin-top:8px"><i style="width:${Math.min(100, pct(mh, meta))}%"></i></div><div class="sub">meta ${fmtMin(meta)}${mh >= meta ? ' · batida' : ''}</div></div>
    <div class="card tile"><div class="label">Ofensiva</div><div class="big">${seq}</div><div class="sub">${seq === 1 ? "dia" : "dias"} com pelo menos 10 XP</div></div>
    <div class="card tile"><div class="label">Ciclos completos</div><div class="big">${P.ciclo.concluidos}</div><div class="sub">${pct(feitoCiclo(), totalCiclo())}% do ciclo ${P.ciclo.numero}</div></div>
  </div>
  <div class="card"><div class="row between" style="align-items:flex-start"><div><div class="label">Fase atual</div><h3 style="margin-top:4px">${esc(fs.nome)}${fa.antes ? ` · começa em ${difDias(P.cfg.inicio, hoje())} dia${difDias(P.cfg.inicio, hoje()) > 1 ? 's' : ''}` : fa.de ? ` · semana ${fa.sem} de ${fa.de}` : ''}</h3><div class="small muted" style="margin-top:4px">${esc(fs.desc)}</div></div>${aplicada ? '<span class="chip good">no ciclo</span>' : `<button class="btn sm primary" data-act="fase-aplica" data-id="${fs.id}">Aplicar ao ciclo</button>`}</div></div>
  <div class="grid g2">
    <div class="card">
      <div class="row between"><h2>${typeof crOn === 'function' && crOn() && P.crono.base ? (P.crono.base === hoje() ? 'Ciclo de hoje' : 'Ciclo de ' + fmtDataCurta(P.crono.base)) : 'Ciclo ' + P.ciclo.numero}</h2><button class="btn sm" data-go="plano">${typeof crOn === 'function' && crOn() ? 'Ver Plano' : 'Editar ciclo'}</button></div>
      ${dial()}
      <div class="legend" style="margin-top:10px">${P.disciplinas.filter(d => P.ciclo.blocos.some(b => b.disc === d.id)).map(d => `<span><i class="dot" style="--c:var(--s${d.cor})"></i>${esc(d.nome)}</span>`).join('')}</div>
    </div>
    <div class="stack">
      <div class="card">
        <div class="label">Próximo bloco</div>
        ${nb ? `<h2 style="margin:6px 0 4px"><i class="dot" style="--c:${discCor(nb.disc)};margin-right:8px"></i>${esc(nb.foco)}</h2>
          ${proxTopicoHtml(nb.disc)}<p class="muted small">${esc(discNome(nb.disc))} · faltam ${fmtMin(nb.min - (minPorBloco()[nb.id] || 0))} de ${fmtMin(nb.min)}</p>
          <div class="row"><button class="btn primary" data-act="t-inicia" data-disc="${nb.disc}" data-bloco="${nb.id}">Iniciar cronômetro</button><button class="btn" data-act="reg" data-disc="${nb.disc}" data-bloco="${nb.id}">Registrar manualmente</button></div>`
      : `<p class="muted">Não há blocos no ciclo. Monte o ciclo na aba Plano.</p><button class="btn" data-go="plano">Ir para Plano</button>`}
      </div>
      ${cardEscolherBloco()}
      <div class="card">
        <div class="row between"><div class="label">Caderno de erros</div><button class="btn sm" data-go="caderno">Abrir</button></div>
        <p style="margin:6px 0 0">${cdh ? `<span class="big" style="font-size:1.6rem">${cdh}</span> <span class="muted">questão(ões) para revisar hoje</span>` : `<span class="muted">${CD.itens.length ? 'Nada para revisar hoje.' : 'Vazio. Erros das abas Questões e Simulados entram aqui.'}</span>`}</p>
      </div>
      <div class="card">
        <div class="row between"><div class="label">Revisões para hoje</div><button class="btn sm" data-go="revisoes">Ver todas</button></div>
        ${revs.length ? `<p style="margin:6px 0 0"><span class="big" style="font-size:1.6rem">${revs.length}</span> <span class="muted">pendente${revs.length > 1 ? 's' : ''}${revs.some(r => r.due < hoje()) ? ', algumas atrasadas' : ''}</span></p>` : `<p class="muted" style="margin:6px 0 0">Nenhuma revisão pendente.</p>`}
      </div>
      <div class="card">
        <div class="row between"><div class="label">Semana</div><span class="small muted num">${fmtMin(totSem)} de ${fmtMin(metaSem)}</span></div>
        ${colunas(semana, { meta, h: 110 })}
      </div>
    </div>
  </div>
  <div class="card">
    <div class="row between"><h3>Datas que importam</h3><button class="btn sm" data-go="edital">Editar</button></div>
    ${marcos.length ? marcos.map(x => { const n = difDias(x.data, hoje()); return `<div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line)"><div style="min-width:0"><div>${esc(x.nome)}</div><div class="small muted">${fmtData(x.data)} · ${x.conf ? 'confirmada' : 'previsão'}</div></div><span class="chip ${n < 0 ? 'bad' : n <= 30 ? 'warn' : ''}">${n < 0 ? 'passou' : n === 0 ? 'hoje' : n + ' dias'}</span></div>`; }).join('') : '<p class="muted">Sem datas futuras cadastradas.</p>'}
  </div>
  </div>`;
};

/* ================= PLANO ================= */
function pesos() {
  const ds = P.disciplinas.filter(d => d.id !== 'rev' && (+d.imp || 0) > 0.5);
  const w = ds.map(d => Math.max(.1, (+d.imp || 1) * (3.5 - (+d.conh || 1))));
  const t = w.reduce((a, b) => a + b, 0) || 1;
  const o = {}; ds.forEach((d, i) => o[d.id] = w[i] / t); return o;
}
RENDER.plano = () => {
  const m = minPorBloco(), tot = totalCiclo(), feito = feitoCiclo(), pe = pesos();
  const bl = P.ciclo.blocos; const faA = faseAtual();
  const fasesHtml = `<div class="stack"><h2>Fases</h2>${P.fases.map((f, i) => { const tt = f.blocos.reduce((a, b) => a + b.min, 0), ap = P.ciclo.faseAplicada === f.id; return `<div class="card" style="${faA.i === i ? 'border-color:var(--accent)' : ''}"><div class="row between"><div class="row"><b>${esc(f.nome)}</b><span class="chip">${f.semanas ? f.semanas + ' semanas' : 'até o edital'}</span>${faA.i === i ? '<span class="chip on">agora</span>' : ''}</div><button class="btn sm ${ap ? '' : 'primary'}" data-act="fase-aplica" data-id="${f.id}">${ap ? 'Reaplicar' : 'Aplicar ao ciclo'}</button></div><div class="small ink2" style="margin-top:6px">${esc(f.desc)}</div><div class="small muted num" style="margin-top:4px">${f.blocos.length} blocos · ${fmtMin(tt)} por ciclo</div></div>`; }).join('')}
    <label class="f" style="max-width:240px">Início do estudo (define as datas das fases)<input type="date" data-b="cfg.inicio" value="${P.cfg.inicio}"></label><p class="small muted" style="margin:0">Aplicar uma fase substitui os blocos do ciclo e começa um ciclo novo. Você decide quando trocar.</p></div>`;
  return `<div class="stack">
  ${fasesHtml}
  <div class="grid g3">
    <div class="card tile"><div class="label">Ciclos completos</div><div class="big">${P.ciclo.concluidos}</div><div class="sub">em andamento: ciclo ${P.ciclo.numero}</div></div>
    <div class="card tile"><div class="label">Progresso do ciclo</div><div class="big">${fmtMin(feito)}</div><div class="bar" style="margin-top:8px"><i style="width:${pct(feito, tot)}%"></i></div><div class="sub">de ${fmtMin(tot)} (${bl.length} blocos)</div></div>
    <div class="card tile"><div class="label">Ritmo previsto</div><div class="big">${(P.cfg.diasEstudo || []).length && tot ? (tot / ((+P.cfg.metaDia || 135) * P.cfg.diasEstudo.length)).toFixed(1).replace('.', ',') : '—'}</div><div class="sub">semanas por ciclo com a meta atual</div></div>
  </div>
  <div class="grid g2">
    <div class="card"><h2>Mostrador</h2>${dial()}</div>
    <div class="stack">
      <div class="hint">O ciclo é uma fila de blocos. Cada dia você faz o próximo bloco incompleto, sem amarrar matéria a dia da semana. Se faltar um dia, a fila só continua.</div>
      <div class="row"><button class="btn" data-act="bloco-add">Adicionar bloco</button><button class="btn" data-act="ciclo-recomeca">Recomeçar ciclo</button></div>
    </div>
  </div>
  <div class="stack">
    <h2>Sequência do ciclo</h2>
    ${bl.map((b, i) => { const f = m[b.id] || 0; return `<div class="card" style="--c:${discCor(b.disc)};border-left:4px solid var(--c)">
      <div class="fields">
        <label class="f">Disciplina<select data-b="ciclo.blocos.${i}.disc" data-re>${optsDisc(b.disc)}</select></label>
        <label class="f wide">Foco do bloco<input type="text" data-b="ciclo.blocos.${i}.foco" value="${esc(b.foco)}"></label>
        <label class="f">Minutos<input type="number" min="15" step="15" data-t="n" data-re data-b="ciclo.blocos.${i}.min" value="${b.min}"></label>
      </div>
      <div class="row" style="margin-top:10px"><div class="bar sp" style="min-width:120px"><i style="width:${Math.min(100, pct(f, b.min))}%"></i></div><span class="small num muted">${fmtMin(f)} / ${fmtMin(b.min)}</span></div>
      <div class="row" style="margin-top:10px"><button class="btn sm" data-act="bloco-sobe" data-i="${i}" ${i === 0 ? 'disabled' : ''}>Subir</button><button class="btn sm" data-act="bloco-desce" data-i="${i}" ${i === bl.length - 1 ? 'disabled' : ''}>Descer</button><button class="btn sm" data-act="bloco-dup" data-i="${i}">Duplicar</button><button class="btn sm danger" data-act="bloco-rm" data-i="${i}">Remover</button><span class="sp"></span><button class="btn sm primary" data-act="t-inicia" data-disc="${b.disc}" data-bloco="${b.id}">Estudar</button></div>
    </div>`; }).join('') || '<div class="empty">Nenhum bloco. Adicione um ou gere o ciclo pelos pesos abaixo.</div>'}
  </div>
  <div class="card stack">
    <h2>Gerar ciclo pelos pesos</h2>
    <p class="muted small" style="margin:0">Peso = importância × (3,5 − conhecimento). Quanto mais importante e menos dominada, mais tempo no ciclo. Substitui os blocos atuais e reinicia o progresso do ciclo.</p>
    <div class="fields">
      <label class="f">Total do ciclo (minutos)<input type="number" id="g-total" min="60" step="15" value="${tot || 1080}"></label>
      <label class="f">Tamanho máximo do bloco (min)<input type="number" id="g-bloco" min="30" step="15" value="135"></label>
      <label class="f">Incluir bloco de revisão geral<select id="g-rev"><option value="1">Sim</option><option value="0">Não</option></select></label>
    </div>
    <div class="row"><button class="btn primary" data-act="gerar">Gerar ciclo</button><span class="small muted" id="g-msg"></span></div>
  </div>
  <div class="stack">
    <h2>Disciplinas e pesos</h2>
    ${P.disciplinas.map((d, i) => { const f = d.topicos.filter(t => t.feito).length; return `<div class="card" style="--c:var(--s${d.cor})">
      <div class="row between"><div class="row" style="min-width:0"><i class="dot"></i><input type="text" data-b="disciplinas.${i}.nome" value="${esc(d.nome)}" style="min-width:180px"></div>${d.id !== 'rev' ? `<span class="chip">${Math.round((pe[d.id] || 0) * 100)}% do ciclo</span>` : '<span class="chip">fora dos pesos</span>'}</div>
      ${d.id !== 'rev' ? `<div class="grid g2" style="margin-top:10px">
        <label class="f">Importância na prova: <span class="num val">${d.imp}</span><input type="range" min="0.5" max="3" step="0.5" data-t="n" data-re data-b="disciplinas.${i}.imp" value="${d.imp}"></label>
        <label class="f">Meu conhecimento: <span class="num val">${d.conh}</span><input type="range" min="0.5" max="3" step="0.5" data-t="n" data-re data-b="disciplinas.${i}.conh" value="${d.conh}"></label>
      </div>` : ''}
      <details data-tp="${i}" ${TOPEN[i] ? 'open' : ''}><summary>Tópicos (${f}/${d.topicos.length})</summary>
        <div class="stack" style="gap:8px;margin-top:8px">${d.topicos.map((t, j) => `<div class="card" style="padding:8px;background:var(--paper)"><div class="row"><input type="checkbox" data-t="b" data-b="disciplinas.${i}.topicos.${j}.feito" ${t.feito ? 'checked' : ''} aria-label="Concluído"><input type="text" class="sp" data-b="disciplinas.${i}.topicos.${j}.nome" value="${esc(t.nome)}"></div><div class="row" style="margin-top:6px"><span class="sp"></span><button class="btn sm" data-act="top-sobe" data-i="${i}" data-j="${j}" ${j === 0 ? 'disabled' : ''} aria-label="Subir">↑</button><button class="btn sm" data-act="top-desce" data-i="${i}" data-j="${j}" ${j === d.topicos.length - 1 ? 'disabled' : ''} aria-label="Descer">↓</button><button class="btn sm ghost danger" data-act="top-rm" data-i="${i}" data-j="${j}">Remover</button></div></div>`).join('') || '<span class="muted small">Sem tópicos.</span>'}
        <div class="row"><input type="text" id="nt-${i}" placeholder="Novo tópico" class="sp"><button class="btn sm" data-act="top-add" data-i="${i}">Adicionar</button></div>
        ${ORDEM_MAT[d.id] ? `<div class="row" style="margin-top:6px"><button class="btn sm" data-act="top-ordem-mat" data-disc="${d.id}">Reordenar pela sequência da ${ORDEM_MAT[d.id].fonte}</button></div>` : ''}<details><summary class="small">Colar uma ordem própria (lista de aulas, sumário de apostila ou playlist)</summary><div class="stack" style="margin-top:6px"><p class="small ink2" style="margin:0">Cole ou digite uma lista, um item por linha (por exemplo, o sumário de uma apostila nova ou as aulas de um curso). O app limpa numeração e durações. Cada linha vira um tópico, nessa ordem, e a aba Hoje mostra o próximo.</p><textarea id="nl-${i}" rows="7" placeholder="Aula 01 - Princípios Fundamentais&#10;Aula 02 - Direitos e Garantias Fundamentais&#10;..."></textarea><label class="f">Como aplicar<select id="nlm-${i}"><option value="frente">Playlist primeiro, tópicos atuais depois (recomendado)</option><option value="subst">Só a playlist (tópicos atuais que não estão nela são removidos)</option></select></label><button class="btn sm" data-act="top-lista" data-i="${i}">Aplicar ordem</button><span class="small muted">Tópicos com o mesmo nome mantêm o status (visto ou não) e a prioridade.</span></div></details></div>
      </details>
      ${d.id !== 'rev' ? `<div class="row" style="margin-top:8px"><button class="btn sm danger" data-act="disc-rm" data-i="${i}">Remover disciplina</button></div>` : ''}
    </div>`; }).join('')}
    <div class="card"><div class="row"><input type="text" id="nd-nome" placeholder="Nova disciplina (ex.: Estatística)" class="sp"><button class="btn" data-act="disc-add">Adicionar disciplina</button></div></div>
  </div>
  <div class="card stack">
    <h2>Metas e revisões</h2>
    <div class="fields">
      <label class="f">Meta diária (minutos)<input type="number" min="15" step="15" data-t="n" data-re data-b="cfg.metaDia" value="${P.cfg.metaDia}"></label>
    </div>
    <div><div class="label" style="margin-bottom:6px">Dias de estudo</div><div class="row">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button class="chip ${(P.cfg.diasEstudo || []).includes(d) ? 'on' : ''}" data-act="dia-toggle" data-d="${d}" style="cursor:pointer">${DIAS[d]}</button>`).join('')}</div></div>
    <div><div class="label" style="margin-bottom:6px">Intervalos de revisão padrão (dias)</div><div class="row">${(P.cfg.rev || []).map((n, k) => `<span class="chip on">${n}d <button class="btn sm ghost" style="min-height:20px;padding:0 4px;border:0" data-act="rev-rm" data-k="${k}" aria-label="Remover">×</button></span>`).join('')}<input type="number" id="rev-novo" min="1" placeholder="dias" style="width:84px"><button class="btn sm" data-act="rev-add">Adicionar</button></div></div>
  </div>
  </div>`;
};

/* ================= REGISTRO DE ESTUDO ================= */
const CATS = ['Teoria', 'Questões', 'Revisão', 'Leitura de lei', 'Resumo ou mapa', 'Simulado'];
let RV = [];
function abrirRegistro(pre = {}) {
  const ed = pre.id ? SES.find(s => s.id === pre.id) : null;
  const s = ed || { data: hoje(), cat: pre.cat || 'Teoria', disc: pre.disc || (P.disciplinas[0] || {}).id, bloco: pre.bloco || '', min: pre.min || 0, topico: pre.topico || '', material: pre.material || '', fim: false, ac: pre.ac ?? '', er: pre.er ?? '', p0: '', p1: '', nota: pre.nota || '', conta: true };
  if (!ed && !pre.bloco) { const nb = proximoBloco(); if (nb && !pre.disc) { s.bloco = nb.id; s.disc = nb.disc; } }
  if (!ed && /^cr-/.test(s.bloco) && !s.topico && typeof crItemDeId === 'function') { const it = crItemDeId(s.bloco); if (it) s.topico = it.t.split(' — ')[0].slice(0, 140); }
  RV = (P.cfg.rev || []).slice();
  const h = Math.floor((s.min || 0) / 60), mi = (s.min || 0) % 60;
  abrirModal(`<div class="stack" data-sid="${ed ? ed.id : ''}">
    <div class="row between"><h2>${ed ? 'Editar estudo' : 'Registro de estudo'}</h2><button class="btn sm ghost" data-act="modal-x">Fechar</button></div>
    <div class="fields">
      <label class="f">Data<input type="date" id="r-data" value="${s.data}"></label>
      <label class="f">Categoria<select id="r-cat">${CATS.map(c => `<option ${c === s.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="f">Disciplina<select id="r-disc">${optsDisc(s.disc)}</select></label>
      <label class="f">Bloco do ciclo<select id="r-bloco"><option value="">Fora do ciclo</option>${(typeof crItemDeId === 'function' && /^cr-/.test(s.bloco) && !P.ciclo.blocos.some(b => b.id === s.bloco) && crItemDeId(s.bloco) ? [{ id: s.bloco, foco: 'Plano ' + fmtDataCurta(s.bloco.slice(3, 13)) + ' · ' + crItemDeId(s.bloco).t }] : []).concat(P.ciclo.blocos).map(b => `<option value="${b.id}" ${b.id === s.bloco ? 'selected' : ''}>${esc(b.foco)}</option>`).join('')}</select></label>
      <label class="f">Horas<input type="number" id="r-h" min="0" value="${h}"></label>
      <label class="f">Minutos<input type="number" id="r-m" min="0" max="59" value="${mi}"></label>
      <label class="f wide">Tópico<input type="text" id="r-top" list="r-tops" value="${esc(s.topico)}" placeholder="Escolha da lista ou digite"><datalist id="r-tops"></datalist></label>
      <label class="f wide">Material<input type="text" id="r-mat" value="${esc(s.material)}" placeholder="Ex.: Lei 13.709, aula 3, guia da ANPD"></label>
      <label class="f">Questões certas<input type="number" id="r-ac" min="0" value="${s.ac}"></label>
      <label class="f">Questões erradas<input type="number" id="r-er" min="0" value="${s.er}"></label>
      <label class="f">Página inicial<input type="number" id="r-p0" min="0" value="${s.p0}"></label>
      <label class="f">Página final<input type="number" id="r-p1" min="0" value="${s.p1}"></label>
    </div>
    <label class="chk"><input type="checkbox" id="r-fim" ${s.fim ? 'checked' : ''}>Teoria finalizada neste tópico</label>
    <label class="chk"><input type="checkbox" id="r-conta" ${s.conta ? 'checked' : ''}>Contabilizar no ciclo</label>
    ${ed ? '' : `<div class="card" style="background:var(--paper)"><label class="chk"><input type="checkbox" id="r-rev" checked>Programar revisões</label>
      <div class="row" id="r-chips" style="margin-top:8px"></div></div>`}
    <label class="f">Comentários<textarea id="r-nota">${esc(s.nota)}</textarea></label>
    <div class="row actions"><button class="btn primary" data-act="reg-salva">Salvar</button><button class="btn" data-act="modal-x">Cancelar</button>${ed ? '<button class="btn danger" data-act="reg-del">Excluir</button>' : ''}</div>
  </div>`);
  refreshTopicos(); refreshChips();
}
function refreshTopicos() {
  const dl = $('#r-tops'), sel = $('#r-disc'); if (!dl || !sel) return;
  const d = discById(sel.value); dl.innerHTML = (d ? d.topicos : []).map(t => `<option value="${esc(t.nome)}"></option>`).join('');
}
function refreshChips() {
  const c = $('#r-chips'); if (!c) return;
  c.innerHTML = RV.sort((a, b) => a - b).map((n, k) => `<span class="chip on">${n}d <button class="btn sm ghost" style="min-height:20px;padding:0 4px;border:0" data-act="rv-rm" data-k="${k}" aria-label="Remover">×</button></span>`).join('') + `<input type="number" id="rv-novo" min="1" placeholder="dias" style="width:78px"><button class="btn sm" data-act="rv-add">Adicionar</button>`;
}
function salvarRegistro() {
  try { salvarRegistro_(); } catch (e) { console.error(e); alert_('Erro ao salvar: ' + (e && e.message ? e.message : e) + '. Tire um print desta mensagem.'); }
}
function salvarRegistro_() {
  const box = $('#modal-box [data-sid]'); const sid = box.dataset.sid;
  const g = id => $('#' + id);
  const min = (+g('r-h').value || 0) * 60 + (+g('r-m').value || 0);
  if (min <= 0) { alert_('Informe o tempo de estudo.'); return; }
  const data = g('r-data').value || hoje();
  const topNome = g('r-top').value.trim(); const disc = g('r-disc').value;
  const d = discById(disc); const tp = d && d.topicos.find(t => norm(t.nome) === norm(topNome));
  const o = { data, cat: g('r-cat').value, disc, bloco: g('r-bloco').value, min, topico: topNome, topicoId: tp ? tp.id : '', material: g('r-mat').value.trim(), fim: g('r-fim').checked, ac: g('r-ac').value, er: g('r-er').value, p0: g('r-p0').value, p1: g('r-p1').value, nota: g('r-nota').value, conta: g('r-conta').checked };
  if (o.fim && tp) { tp.feito = true; }
  if (sid) { const s = SES.find(x => x.id === sid); Object.assign(s, o); }
  else {
    const s = { id: uid('s'), ciclo: P.ciclo.numero, ...o, hora: new Date().toTimeString().slice(0, 5), revs: [] };
    if (g('r-rev') && g('r-rev').checked) s.revs = RV.map(n => ({ id: uid('r'), int: n, due: addDias(data, n), feita: null }));
    SES.push(s);
  }
  SES.sort((a, b) => a.data < b.data ? 1 : a.data > b.data ? -1 : 0);
  verificarCiclo(); save('sessoes'); save('plano'); fecharModal(); render();
}
let MSG = '';
function alert_(t) { let e = $('#modal-msg'); if (!e) { const bt = $('#modal-box [data-act="reg-salva"]'); const row = bt ? bt.parentElement : $('#modal-box'); row.insertAdjacentHTML('beforebegin', '<div class="hint warn" id="modal-msg" role="alert"></div>'); e = $('#modal-msg'); } e.textContent = t; try { e.scrollIntoView({ block: 'center' }); } catch (_) {} }

/* ================= REVISÕES ================= */
RENDER.revisoes = () => {
  const all = todasRevisoes(); const h = hoje();
  const pend = all.filter(r => !r.feita).sort((a, b) => a.due < b.due ? -1 : 1);
  const atras = pend.filter(r => r.due < h), hj = pend.filter(r => r.due === h), prox = pend.filter(r => r.due > h && r.due <= addDias(h, 14)), mais = pend.filter(r => r.due > addDias(h, 14));
  const feitas = all.filter(r => r.feita).sort((a, b) => a.feita < b.feita ? 1 : -1).slice(0, 8);
  const item = (r, acoes = true) => `<div class="card" style="--c:${discCor(r.disc)};border-left:4px solid var(--c)">
    <div class="row between"><div style="min-width:0"><div><b>${esc(r.topico || 'Sem tópico')}</b></div><div class="small muted">${esc(discNome(r.disc))} · estudado em ${fmtDataCurta(r.sdata)} · revisão de ${r.int === 'extra' ? 'reforço' : r.int + ' dia' + (r.int > 1 ? 's' : '')}</div></div>
    <span class="chip ${r.feita ? 'good' : r.due < h ? 'bad' : r.due === h ? 'warn' : ''}">${r.feita ? 'feita ' + fmtDataCurta(r.feita) : relDia(r.due)}</span></div>
    ${acoes ? `<div class="row" style="margin-top:10px"><button class="btn sm primary" data-act="rev-ok" data-sid="${r.sid}" data-rid="${r.id}">Lembrei bem</button><button class="btn sm" data-act="rev-duvida" data-sid="${r.sid}" data-rid="${r.id}">Com dúvida (+3 dias)</button><button class="btn sm" data-act="rev-adia" data-sid="${r.sid}" data-rid="${r.id}">Adiar 1 dia</button></div>` : ''}</div>`;
  const sec = (t, l, ac = true) => l.length ? `<div class="stack"><h3>${t} <span class="muted num">(${l.length})</span></h3>${l.map(r => item(r, ac)).join('')}</div>` : '';
  const cal = [...Array(14)].map((_, i) => { const d = addDias(h, i); const n = pend.filter(r => r.due === d || (i === 0 && r.due < h)).length; return { label: DIAS[parseISO(d).getDay()], v: n, tip: `${fmtDataCurta(d)}: ${n} revisão(ões)`, hoje: i === 0, c: 'var(--accent)' }; });
  return `<div class="stack">
    <div class="grid g3"><div class="card tile"><div class="label">Atrasadas</div><div class="big" style="${atras.length ? 'color:var(--bad)' : ''}">${atras.length}</div></div><div class="card tile"><div class="label">Hoje</div><div class="big">${hj.length}</div></div><div class="card tile"><div class="label">Próximos 14 dias</div><div class="big">${prox.length}</div></div></div>
    <div class="card"><div class="label">Carga dos próximos 14 dias</div>${colunas(cal, { h: 90 })}</div>
    ${!all.length ? '<div class="empty">As revisões aparecem aqui quando você registra um estudo com "Programar revisões" marcado. Intervalos padrão: ' + (P.cfg.rev || []).join(', ') + ' dias.</div>' : ''}
    ${sec('Atrasadas', atras)}${sec('Hoje', hj)}${sec('Próximos 14 dias', prox)}${sec('Mais adiante', mais.slice(0, 10))}${sec('Feitas recentemente', feitas, false)}
  </div>`;
};

/* ================= HISTÓRICO ================= */
let TOPEN = {};
let HF = { disc: '', cat: '', per: '30' };
RENDER.historico = () => {
  const h = hoje();
  let l = SES.filter(s => (!HF.disc || s.disc === HF.disc) && (!HF.cat || s.cat === HF.cat) && (HF.per === 'all' || difDias(h, s.data) < +HF.per));
  const total = l.reduce((a, s) => a + (s.min || 0), 0);
  const por = {}; l.forEach(s => { (por[s.data] = por[s.data] || []).push(s); });
  const dias = Object.keys(por).sort().reverse();
  return `<div class="stack">
    <div class="card"><div class="fields">
      <label class="f">Disciplina<select data-hf="disc"><option value="">Todas</option>${optsDisc(HF.disc)}</select></label>
      <label class="f">Categoria<select data-hf="cat"><option value="">Todas</option>${CATS.map(c => `<option ${c === HF.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="f">Período<select data-hf="per">${[['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['90', 'Últimos 90 dias'], ['all', 'Tudo']].map(([v, n]) => `<option value="${v}" ${HF.per === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    </div><div class="row between" style="margin-top:10px"><span class="muted small num">${l.length} registro(s) · ${fmtMin(total)}</span><button class="btn primary" data-act="reg">Registrar estudo</button></div></div>
    ${dias.map(d => { const ss = por[d]; return `<div class="card"><div class="row between"><h3>${DIAS_LONGOS[parseISO(d).getDay()]}, ${fmtDataCurta(d)}</h3><span class="chip num">${fmtMin(ss.reduce((a, s) => a + s.min, 0))}</span></div>
      ${ss.map(s => `<div class="row" style="padding:8px 0;border-top:1px solid var(--line);align-items:flex-start"><i class="dot" style="--c:${discCor(s.disc)};margin-top:8px"></i><div class="sp" style="min-width:0"><div><b>${esc(s.topico || discNome(s.disc))}</b> <span class="chip">${esc(s.cat)}</span></div><div class="small muted">${esc(discNome(s.disc))} · ${fmtMin(s.min)}${(+s.ac || +s.er) ? ` · ${+s.ac || 0} certas, ${+s.er || 0} erradas (${pct(+s.ac || 0, (+s.ac || 0) + (+s.er || 0))}%)` : ''}${s.material ? ' · ' + esc(s.material) : ''}${s.conta && s.bloco ? '' : ' · fora do ciclo'}</div>${s.nota ? `<div class="small ink2">${esc(s.nota)}</div>` : ''}</div><button class="btn sm" data-act="reg" data-id="${s.id}">Editar</button></div>`).join('')}</div>`; }).join('') || '<div class="empty">Nenhum registro neste filtro.</div>'}
    <div class="card row between"><span class="small muted">Backup, importação dos dados da versão antiga e sincronização ficam em Ajustes.</span><button class="btn sm" data-go="ajustes">Abrir Ajustes</button></div>
  </div>`;
};
/* ================= ESTATÍSTICAS ================= */
function linha(pts, ymax = 100) {
  if (pts.length < 2) return '<div class="empty">Dados insuficientes ainda. São necessários pelo menos dois pontos.</div>';
  const W = 600, H = 150, p = 10;
  const xs = i => p + (W - 2 * p) * i / (pts.length - 1), ys = v => H - p - (H - 2 * p) * v / ymax;
  const grid = [0, 50, 100].map(v => `<line x1="${p}" x2="${W - p}" y1="${ys(v)}" y2="${ys(v)}" stroke="var(--line)" stroke-width="1" ${v === 50 ? 'stroke-dasharray="3 4"' : ''}/>`).join('');
  const path = pts.map((q, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)} ${ys(q.y).toFixed(1)}`).join(' ');
  const area = `${path} L${xs(pts.length - 1).toFixed(1)} ${ys(0)} L${xs(0).toFixed(1)} ${ys(0)} Z`;
  const dots = pts.map((q, i) => `<circle cx="${xs(i).toFixed(1)}" cy="${ys(q.y).toFixed(1)}" r="${i === pts.length - 1 ? 5 : 3.5}" fill="var(--accent)" stroke="var(--card)" stroke-width="2"/><circle cx="${xs(i).toFixed(1)}" cy="${ys(q.y).toFixed(1)}" r="14" fill="transparent" data-tip="${esc(q.tip)}"/>`).join('');
  return `<div style="display:flex;gap:8px"><div class="small muted num" style="display:flex;flex-direction:column;justify-content:space-between;padding:4px 0">${[100, 50, 0].map(v => `<span>${v}%</span>`).join('')}</div>
  <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img">${grid}<path d="${area}" fill="var(--accent)" opacity=".1"/><path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>${dots}</svg></div>
  <div class="row between small muted" style="padding-left:34px"><span>${esc(pts[0].x)}</span><span>${esc(pts[pts.length - 1].x)}</span></div>`;
}
RENDER.estatisticas = () => {
  const h = hoje(), meta = +P.cfg.metaDia || 135, m = minPorDia();
  const totMin = SES.reduce((a, s) => a + (s.min || 0), 0), dias = Object.keys(m).length;
  const q = statsQuestoes(), nq = q.ac + q.er;
  const sims = SIM.tentativas;
  const d14 = [...Array(14)].map((_, i) => { const d = addDias(h, i - 13); return { label: z2(parseISO(d).getDate()), v: m[d] || 0, tip: `${DIAS[parseISO(d).getDay()]} ${fmtDataCurta(d)}: ${fmtMin(m[d] || 0)}`, hoje: d === h, c: 'var(--accent)' }; });
  const seg0 = segunda(addDias(h, -7 * 11));
  const sem = [...Array(12)].map((_, i) => { const ini = addDias(seg0, i * 7); let v = 0; for (let k = 0; k < 7; k++) v += m[addDias(ini, k)] || 0; return { label: fmtDataCurta(ini).slice(0, 2), v, tip: `Semana de ${fmtDataCurta(ini)}: ${fmtMin(v)}`, hoje: ini === segunda(h), c: 'var(--accent)' }; });
  const metaSem = meta * (P.cfg.diasEstudo || []).length;
  const hs = segunda(addDias(h, -7 * 14)); let heat = '';
  for (let w = 0; w < 15; w++) for (let k = 0; k < 7; k++) { const d = addDias(hs, w * 7 + k); const v = m[d] || 0; const fut = d > h; const l = !v ? 0 : v < meta * .5 ? 1 : v < meta * .9 ? 2 : v < meta * 1.2 ? 3 : 4; heat += `<i data-l="${l}" class="${fut ? 'fut' : ''}" ${fut ? '' : `data-tip="${fmtDataCurta(d)}: ${fmtMin(v)}"`}></i>`; }
  // distribuição real x plano
  const real = {}; SES.forEach(s => { real[s.disc] = (real[s.disc] || 0) + s.min; });
  const plan = {}; P.ciclo.blocos.forEach(b => { plan[b.disc] = (plan[b.disc] || 0) + (+b.min || 0); });
  const tplan = totalCiclo();
  const dist = P.disciplinas.filter(d => real[d.id] || plan[d.id]).map(d => ({ d, r: real[d.id] || 0, pr: pct(real[d.id] || 0, totMin), pp: pct(plan[d.id] || 0, tplan) }));
  // questões por disciplina
  const qd = P.disciplinas.filter(d => q.por[d.id]).map(d => { const a = q.por[d.id].ac, e = q.por[d.id].er; return { d, a, e, p: pct(a, a + e) }; });
  // evolução semanal de acertos
  const evo = []; let aa = 0, ee = 0;
  const semanas = [...new Set(SES.filter(s => (+s.ac || 0) + (+s.er || 0) > 0).map(s => segunda(s.data)))].sort();
  semanas.forEach(w => { SES.filter(s => segunda(s.data) === w).forEach(s => { aa += +s.ac || 0; ee += +s.er || 0; }); evo.push({ y: pct(aa, aa + ee), x: fmtDataCurta(w), tip: `Semana de ${fmtDataCurta(w)}: ${pct(aa, aa + ee)}% acumulado (${aa + ee} questões)` }); });
  const simPts = sims.slice(-12).map(s => ({ y: s.pct, x: fmtDataCurta(s.data), tip: `${fmtDataCurta(s.data)}: ${s.pct}% (${s.ac}/${s.n})` }));
  return `<div class="stack">
  <div class="grid g4">
    <div class="card tile"><div class="label">Tempo total</div><div class="big">${fmtHoras(totMin)}</div><div class="sub">${SES.length} registros</div></div>
    <div class="card tile"><div class="label">Dias estudados</div><div class="big">${dias}</div><div class="sub">média ${dias ? fmtMin(totMin / dias) : '—'} por dia</div></div>
    <div class="card tile"><div class="label">Questões</div><div class="big">${nq}</div><div class="sub">${nq ? pct(q.ac, nq) + '% de acerto' : 'nenhuma registrada'}</div></div>
    <div class="card tile"><div class="label">Simulados</div><div class="big">${sims.length}</div><div class="sub">${sims.length ? 'média ' + Math.round(sims.reduce((a, s) => a + s.pct, 0) / sims.length) + '%' : 'nenhum feito'}</div></div>
  </div>
  <div class="grid g2">
    <div class="card"><h3>Minutos por dia, últimos 14 dias</h3>${colunas(d14, { meta })}${tabela(['Dia', 'Minutos'], d14.map(x => [x.tip.split(':')[0], x.v]))}</div>
    <div class="card"><h3>Horas por semana, últimas 12</h3>${colunas(sem, { meta: metaSem })}</div>
  </div>
  <div class="card"><h3>Constância, últimas 15 semanas</h3><div class="heat" style="margin-top:8px">${heat}</div><div class="small muted" style="margin-top:8px">Cada quadrado é um dia (segunda a domingo, de cima para baixo). Quanto mais escuro, mais perto ou acima da meta diária.</div></div>
  <div class="grid g2">
    <div class="card"><h3>Tempo por disciplina: real e plano</h3><p class="small muted">A barra é a fatia real do seu tempo. O traço é a fatia prevista no ciclo.</p>
      ${dist.length ? dist.map(x => `<div class="hbar" style="--c:var(--s${x.d.cor})"><span><i class="dot" style="--c:var(--s${x.d.cor})"></i> ${esc(curto(x.d))}</span><div class="bar" data-tip="${esc(x.d.nome)}: ${fmtMin(x.r)} (${x.pr}%), plano ${x.pp}%"><i style="width:${x.pr}%"></i><s style="left:${Math.min(99, x.pp)}%"></s></div><span class="num small">${fmtHoras(x.r)}</span></div>`).join('') + tabela(['Disciplina', 'Real', 'Plano'], dist.map(x => [x.d.nome, x.pr + '% (' + fmtMin(x.r) + ')', x.pp + '%'])) : '<div class="empty">Registre estudos para ver a distribuição.</div>'}
    </div>
    <div class="card"><h3>Cobertura do conteúdo</h3>
      <div class="label" style="margin:4px 0 4px">Por disciplina</div>
      ${P.disciplinas.filter(d => d.topicos.length).map(d => { const f = d.topicos.filter(t => t.feito).length; return `<div class="hbar" style="--c:var(--s${d.cor})"><span><i class="dot" style="--c:var(--s${d.cor})"></i> ${esc(curto(d))}</span><div class="bar" data-tip="${f} de ${d.topicos.length} tópicos"><i style="width:${pct(f, d.topicos.length)}%"></i></div><span class="num small">${f}/${d.topicos.length}</span></div>`; }).join('')}
      <p class="small muted" style="margin-top:8px">Um tópico conta como coberto quando você marca "teoria finalizada" no registro ou o marca na aba Plano.</p>
    </div>
  </div>
  <div class="grid g2">
    <div class="card"><h3>Acertos por disciplina</h3>
      ${qd.length ? qd.map(x => `<div class="hbar" style="--c:var(--s${x.d.cor})"><span><i class="dot" style="--c:var(--s${x.d.cor})"></i> ${esc(curto(x.d))}</span><div class="bar" data-tip="${x.a} certas, ${x.e} erradas"><i style="width:${x.p}%"></i></div><span class="num small">${x.p}% <span class="muted">(${x.a + x.e})</span></span></div>`).join('') : '<div class="empty">Registre questões (certas e erradas) para ver o desempenho.</div>'}
    </div>
    <div class="card"><h3>Evolução do acerto</h3><p class="small muted">Percentual acumulado, por semana.</p>${linha(evo)}</div>
  </div>
  <div class="card"><h3>Simulados: aproveitamento</h3>${linha(simPts)}</div>
  </div>`;
};

/* ================= SIMULADOS ================= */
let SU = { view: 'home', run: null, res: null, filtro: 'erros', msg: '' };
const letras = 'ABCDE';
function elegiveis(cfg) {
  return bancoTodas().filter(q => cfg.discs.includes(q.disc) && (cfg.tipo === 'all' || q.tipo === cfg.tipo) &&
    (cfg.orig === 'all' || (cfg.orig === 'orig' ? q.orig : cfg.orig === 'imp' ? !q.orig : (SIM.resp[q.id] && SIM.resp[q.id].ult === 'err'))));
}
function sBloco(q, sel, rev) {
  const alts = q.tipo === 'CE' ? [['C', 'Certo'], ['E', 'Errado']] : q.alts.map((t, i) => [letras[i], t]);
  return `<div class="q-enun">${esc(q.enun)}</div><div class="small muted" style="margin:6px 0 10px">${esc(discNome(q.disc))} · ${esc(q.top || '')} · ${esc(q.banca || '')}</div>
  ${alts.map(([l, t]) => { let c = sel === l ? 'sel' : ''; if (rev) { if (l === q.resp) c = 'ok'; else if (sel === l) c = 'no'; else c = ''; } return `<div class="alt ${c}" data-tq="s:${esc(String(q.id))}" ${rev ? '' : `data-act="sim-ans" data-l="${l}" role="button" tabindex="0"`}><b>${q.tipo === 'CE' ? '' : l + ')'}</b><span>${esc(t)}</span></div>`; }).join('')}`;
}
RENDER.simulados = () => {
  if (SU.view === 'run') return simRun();
  if (SU.view === 'res') return simRes();
  if (SU.view === 'prova' && PV.id) return pvHtml();
  const tot = bancoTodas(), nOrig = tot.filter(q => q.orig).length, nImp = tot.length - nOrig;
  const erros = tot.filter(q => SIM.resp[q.id] && SIM.resp[q.id].ult === 'err').length;
  return `<div class="stack">
  <div class="card stack"><h2>Novo simulado</h2>
    <div><div class="label" style="margin-bottom:6px">Disciplinas</div><div class="row">${P.disciplinas.filter(d => tot.some(q => q.disc === d.id)).map(d => `<label class="chip on" style="cursor:pointer"><input type="checkbox" class="sm-d" value="${d.id}" checked style="width:14px;height:14px"><i class="dot" style="--c:var(--s${d.cor})"></i>${esc(d.nome)} <span class="muted">(${tot.filter(q => q.disc === d.id).length})</span></label>`).join('')}</div></div>
    <div class="fields">
      <label class="f">Estilo<select id="sm-tipo"><option value="all">Todos</option><option value="CE">Certo ou Errado</option><option value="ME">Múltipla escolha</option></select></label>
      <label class="f">Origem<select id="sm-orig"><option value="all">Todas</option><option value="orig">Originais do caderno</option><option value="imp">Importadas por mim (${nImp})</option><option value="err">Só as que errei (${erros})</option></select></label>
      <label class="f">Quantidade<input type="number" id="sm-n" min="1" max="100" value="20"></label>
      <label class="f">Tempo (min, 0 = livre)<input type="number" id="sm-t" min="0" value="30"></label>
      <label class="f">Pontuação<select id="sm-modo"><option value="simples">Simples: acerto = 1</option><option value="ceb">Cebraspe: errado anula um certo</option></select></label>
    </div>
    <label class="chk"><input type="checkbox" id="sm-reg" checked>Registrar o simulado no histórico e no ciclo</label>
    <div class="row"><button class="btn primary" data-act="sim-start">Começar</button><span class="small muted">${SU.msg ? esc(SU.msg) : ''}</span></div>
  </div>
  <div class="card stack"><h3>Provas anteriores na íntegra</h3>
    <p class="small muted" style="margin:0">As provas do concurso ativo aparecem primeiro. Cebraspe: itens Certo/Errado com nota líquida (cada erro anula um acerto).</p>
    ${provasOrdem().map(p => { const st = CD.provas[p.id]; return `<div class="row between" style="border-top:1px solid var(--line);padding-top:8px"><div style="min-width:0"><b>${esc(p.nome)}</b> ${p.conc && p.conc !== 'outros' ? `<span class="chip">${p.conc === 'anpd' ? 'ANPD' : 'TJSP'}</span>` : ''}<div class="small muted">${esc(p.desc)}${st ? ` · ${Object.keys(st.resp).length} respondidas` : ''}</div></div><button class="btn sm primary" data-act="pv-abre" data-id="${p.id}">${st ? 'Continuar' : 'Fazer a prova'}</button></div>`; }).join('')}
    <p class="small muted" style="margin:0">Para incluir outra prova, envie o PDF da prova e do gabarito no chat.</p>
  </div>
  <div class="card"><h3>Seus simulados</h3>
    ${SIM.tentativas.length ? `<div class="scroll-x"><table><thead><tr><th>Data</th><th>Questões</th><th>Acertos</th><th>Aproveit.</th><th>Nota</th><th>Tempo</th></tr></thead><tbody>${SIM.tentativas.slice().reverse().slice(0, 15).map(s => `<tr><td>${fmtDataCurta(s.data)}</td><td class="num">${s.n}</td><td class="num">${s.ac}</td><td class="num">${s.pct}%</td><td class="num">${s.nota}</td><td class="num">${fmtMin(s.min)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Nenhum simulado ainda.</div>'}
  </div>
  <div class="card stack"><h3>Banco de questões</h3>
    <p class="small ink2" style="margin:0">O caderno traz ${nOrig} questões originais, escritas no estilo das bancas, com gabarito comentado e referência ao artigo. Não são cópias de provas. Para treinar com questões de provas reais, cole as suas abaixo.</p>
    <div class="row"><button class="btn" data-act="q-form">Adicionar uma questão</button><button class="btn" data-act="imp-form">Importar várias (JSON)</button></div>
    <div id="q-area"></div>
    ${BANCO.length ? `<details><summary>Questões importadas (${BANCO.length})</summary><div class="stack" style="margin-top:8px">${BANCO.map(q => `<div class="row" style="align-items:flex-start"><span class="chip">${esc(discNome(q.disc))}</span><span class="sp small">${esc(q.enun.slice(0, 140))}${q.enun.length > 140 ? '…' : ''}</span><button class="btn sm danger" data-act="q-del" data-id="${q.id}">Excluir</button></div>`).join('')}</div></details>` : ''}
  </div>
  </div>`;
};
function simRun() {
  const r = SU.run, q = r.qs[r.i];
  return `<div class="stack"><div class="card stack">
    <div class="row between"><b class="num">Questão ${r.i + 1} de ${r.qs.length}</b><span class="chip num" id="sim-clock">${r.limite ? '' : 'sem limite'}</span></div>
    ${sBloco(q, r.resp[q.id], false)}
    <div class="row"><button class="btn" data-act="sim-ant" ${r.i === 0 ? 'disabled' : ''}>Anterior</button><button class="btn" data-act="sim-limpa">Deixar em branco</button><button class="btn" data-act="sim-prox" ${r.i === r.qs.length - 1 ? 'disabled' : ''}>Próxima</button><span class="sp"></span><button class="btn primary" data-act="sim-fim">Finalizar</button></div>
    <div class="dots">${r.qs.map((x, k) => `<button data-act="sim-vai" data-k="${k}" class="${k === r.i ? 'cur' : ''} ${r.resp[x.id] ? 'done' : ''}">${k + 1}</button>`).join('')}</div>
  </div></div>`;
}
function simRes() {
  const s = SU.res, flt = s.qs.filter((q, i) => SU.filtro === 'todas' || s.resp[q.id] !== q.resp);
  return `<div class="stack">
  <div class="grid g4">
    <div class="card tile"><div class="label">Acertos</div><div class="big" style="color:var(--good)">${s.ac}</div></div>
    <div class="card tile"><div class="label">Erros</div><div class="big" style="color:var(--bad)">${s.er}</div></div>
    <div class="card tile"><div class="label">Em branco</div><div class="big">${s.br}</div></div>
    <div class="card tile"><div class="label">${s.modo === 'ceb' ? 'Nota líquida' : 'Aproveitamento'}</div><div class="big">${s.modo === 'ceb' ? s.nota : s.pct + '%'}</div><div class="sub">${s.modo === 'ceb' ? s.pct + '% de acerto bruto' : 'tempo ' + fmtMin(s.min)}</div></div>
  </div>
  <div class="card"><h3>Por disciplina</h3>${Object.entries(s.porDisc).map(([d, v]) => `<div class="hbar" style="--c:${discCor(d)}"><span><i class="dot" style="--c:${discCor(d)}"></i> ${esc(curto(discById(d) || { nome: d }))}</span><div class="bar"><i style="width:${pct(v.ac, v.n)}%"></i></div><span class="num small">${v.ac}/${v.n}</span></div>`).join('')}</div>
  <div class="row"><button class="btn ${SU.filtro === 'erros' ? 'primary' : ''}" data-act="sim-filtro" data-f="erros">Só erros e brancos</button><button class="btn ${SU.filtro === 'todas' ? 'primary' : ''}" data-act="sim-filtro" data-f="todas">Todas</button><span class="sp"></span><button class="btn" data-act="sim-refaz">Refazer os erros</button><button class="btn" data-act="sim-novo">Novo simulado</button></div>
  ${flt.map(q => { const i = s.qs.indexOf(q); const sel = s.resp[q.id]; return `<div class="card stack"><div class="row between"><b>Questão ${i + 1}</b><span class="chip ${sel === q.resp ? 'good' : sel ? 'bad' : 'warn'}">${sel === q.resp ? 'certa' : sel ? 'errada' : 'em branco'}</span></div>${sBloco(q, sel, true)}<div class="hint"><b>Gabarito: ${q.tipo === 'CE' ? (q.resp === 'C' ? 'Certo' : 'Errado') : q.resp}.</b> ${esc(q.com || '')}${artigosHtml(q.com, discNome(q.disc))}</div></div>`; }).join('') || '<div class="empty">Nada para revisar neste filtro.</div>'}
  </div>`;
}
RENDER.simulados_depois = () => { simTick(); };
let simInt = null;
function simTick() {
  clearInterval(simInt);
  if (SU.view !== 'run' || !SU.run || !SU.run.limite) return;
  const upd = () => {
    const r = SU.run; if (!r || SU.view !== 'run') { clearInterval(simInt); return; }
    const resta = r.limite - Math.floor((Date.now() - r.t0) / 1000);
    const el = $('#sim-clock'); if (el) el.textContent = resta > 0 ? 'resta ' + fmtRel(resta * 1000).slice(3) : 'tempo esgotado';
    if (resta <= 0) { clearInterval(simInt); finalizarSim(); }
  };
  upd(); simInt = setInterval(upd, 1000);
}
function iniciarSim(qs, limMin, modo, reg) {
  SU.run = { qs, i: 0, resp: {}, t0: Date.now(), limite: limMin * 60, modo, reg }; SU.view = 'run'; render();
}
function finalizarSim() {
  const r = SU.run; if (!r) return; clearInterval(simInt);
  let ac = 0, er = 0, br = 0, nota = 0; const porDisc = {};
  r.qs.forEach(q => {
    const x = r.resp[q.id]; const pd = (porDisc[q.disc] = porDisc[q.disc] || { ac: 0, er: 0, n: 0 }); pd.n++;
    const rs = (SIM.resp[q.id] = SIM.resp[q.id] || { ok: 0, err: 0, ult: '' });
    if (!x) { br++; return; }
    if (x === q.resp) { ac++; pd.ac++; rs.ok++; rs.ult = 'ok'; nota += 1; } else { er++; pd.er++; rs.err++; rs.ult = 'err'; cdDeSim(q, x); if (r.modo === 'ceb' && q.tipo === 'CE') nota -= 1; }
  });
  const n = r.qs.length, min = Math.max(1, Math.round((Date.now() - r.t0) / 60000));
  const res = { id: uid('t'), data: hoje(), n, ac, er, br, pct: pct(ac, n), nota: Math.round(nota * 10) / 10, min, modo: r.modo, porDisc };
  SIM.tentativas.push(res);
  if (r.reg) {
    const rb = P.ciclo.blocos.find(b => b.disc === 'rev' && ((minPorBloco()[b.id] || 0) < b.min)) || P.ciclo.blocos.find(b => b.disc === 'rev');
    Object.entries(porDisc).forEach(([d, v]) => SES.push({ id: uid('s'), ciclo: P.ciclo.numero, data: hoje(), cat: 'Simulado', disc: d, bloco: rb ? rb.id : '', min: Math.max(1, Math.round(min * v.n / n)), topico: 'Simulado', topicoId: '', material: 'Simulado do caderno', fim: false, ac: String(v.ac), er: String(v.er), p0: '', p1: '', nota: '', conta: !!rb, revs: [] }));
    SES.sort((a, b) => a.data < b.data ? 1 : a.data > b.data ? -1 : 0); verificarCiclo(); save('sessoes'); save('plano');
  }
  save('simulados');
  SU.res = { ...res, qs: r.qs, resp: Object.assign({}, r.resp) }; SU.view = 'res'; SU.filtro = 'erros'; SU.run = null; render();
}
/* ================= EDITAL ================= */
function normasHtml() { // normas citadas no edital da ANPD (Cargo 3): quais já têm texto na Lei seca
  const tem = id => id && typeof LEI_ARQ !== 'undefined' && LEI_ARQ[id];
  const falta = NORMAS_ANPD.filter(n => !tem(n[1])), ok = NORMAS_ANPD.filter(n => tem(n[1]));
  return `<div class="card stack"><h2>Normas do edital</h2><p class="small muted" style="margin:0">${ok.length} de ${NORMAS_ANPD.length} já têm o texto na Lei seca do app. As demais precisam ser baixadas (fonte oficial indicada).</p>
    <div class="stack" style="gap:6px">${falta.map(n => `<div class="row" style="gap:8px;align-items:flex-start"><span class="chip bad">falta</span><span class="small"><b>${esc(n[0])}</b><br><span class="muted">${esc(n[2])} · onde baixar: ${esc(n[3])}</span></span></div>`).join('')}</div>
    <details><summary class="small">Já no app (${ok.length})</summary><div class="small muted" style="margin-top:6px">${ok.map(n => esc(n[0])).join(' · ')}</div></details></div>`;
}
const STATUS = [['pre', 'Pré-edital (aguardando publicação)'], ['pub', 'Edital publicado'], ['insc', 'Inscrições abertas'], ['prova', 'Provas em andamento'], ['fim', 'Encerrado']];
RENDER.edital = () => {
  const E = P.edital;
  const inp = (path, lbl, v, extra = '') => `<label class="f ${extra}">${lbl}<input type="text" data-b="edital.${path}" value="${esc(v)}"></label>`;
  const ta = (path, lbl, v) => `<label class="f wide">${lbl}<textarea data-b="edital.${path}">${esc(v)}</textarea></label>`;
  return `<div class="stack">
  <div class="card"><div class="row between"><div><div class="label">Editando o edital de</div><h2>${esc(concAtivo().nome || E.cargo)}</h2></div><div class="row">${Object.entries(P.concursos || {}).filter(([k]) => k !== P.ativo).map(([k, c]) => `<button class="btn sm" data-act="conc-troca" data-id="${k}">Ver ${esc(c.curto)}</button>`).join('')}</div></div><p class="small muted" style="margin:6px 0 0">Cada concurso guarda o próprio edital, as próprias fases e os pesos das disciplinas. Trocar o foco não apaga nada: português, constitucional e administrativo servem para os dois.</p></div>
  ${E.status === 'pre' ? '<div class="hint warn">Ainda não há edital. Os campos abaixo trazem o que já é público (autorização, vagas, remuneração) e as datas são previsões. Quando o edital sair, preencha as regras reais e use "Aplicar ao plano" para ajustar o ciclo.</div>' : ''}
  <div class="card stack"><h2>Dados gerais</h2><div class="fields">
    ${inp('orgao', 'Órgão', E.orgao, 'wide')}${inp('cargo', 'Cargo', E.cargo, 'wide')}${inp('banca', 'Banca', E.banca)}
    <label class="f">Situação<select data-b="edital.status" data-re>${STATUS.map(([v, n]) => `<option value="${v}" ${E.status === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    ${inp('link', 'Link do edital', E.link, 'wide')}${inp('taxa', 'Taxa de inscrição', E.taxa)}${inp('cidades', 'Cidades de prova', E.cidades)}
    ${ta('vagas', 'Vagas', E.vagas)}${ta('vagasDist', 'Distribuição das vagas', E.vagasDist)}${ta('remun', 'Remuneração e benefícios', E.remun)}${ta('requisitos', 'Requisitos e formação aceita', E.requisitos)}
  </div></div>
  <div class="card stack"><div class="row between"><h2>Datas</h2><button class="btn sm" data-act="ed-add" data-k="marcos">Adicionar data</button></div>
    ${E.marcos.map((x, i) => `<div class="card" style="background:var(--paper)"><div class="fields">
      <label class="f wide">Evento<input type="text" data-b="edital.marcos.${i}.nome" value="${esc(x.nome)}"></label>
      <label class="f">Data<input type="date" data-b="edital.marcos.${i}.data" value="${x.data || ''}"></label>
      <label class="f">Fonte<input type="text" data-b="edital.marcos.${i}.fonte" value="${esc(x.fonte || '')}"></label>
      <label class="chk"><input type="checkbox" data-t="b" data-b="edital.marcos.${i}.conf" ${x.conf ? 'checked' : ''}>Data confirmada</label></div>
      <div class="row" style="margin-top:8px"><button class="btn sm danger" data-act="ed-rm" data-k="marcos" data-i="${i}">Remover</button></div></div>`).join('') || '<div class="empty">Sem datas.</div>'}
  </div>
  <div class="card stack"><div class="row between"><h2>Etapas e notas</h2><button class="btn sm" data-act="ed-add" data-k="etapas">Adicionar etapa</button></div>
    ${E.etapas.map((x, i) => `<div class="card" style="background:var(--paper)"><div class="fields">
      <label class="f">Etapa<input type="text" data-b="edital.etapas.${i}.nome" value="${esc(x.nome)}"></label>
      <label class="f">Caráter<input type="text" data-b="edital.etapas.${i}.carater" value="${esc(x.carater)}"></label>
      <label class="f">Nota mínima<input type="text" data-b="edital.etapas.${i}.nota" value="${esc(x.nota)}"></label>
      <label class="f wide">Observações<input type="text" data-b="edital.etapas.${i}.obs" value="${esc(x.obs)}"></label></div>
      <div class="row" style="margin-top:8px"><button class="btn sm danger" data-act="ed-rm" data-k="etapas" data-i="${i}">Remover</button></div></div>`).join('')}
    ${ta('regras', 'Regras gerais (critérios de eliminação, nota de corte, curso de formação, reserva de vagas)', E.regras)}
  </div>
  <div class="card stack"><div class="row between"><h2>Disciplinas do edital</h2><div class="row"><button class="btn sm" data-act="ed-disc-plano">Copiar do plano</button><button class="btn sm" data-act="ed-add" data-k="disciplinas">Adicionar</button></div></div>
    <p class="small muted" style="margin:0">Cole o conteúdo programático de cada disciplina, um tópico por linha. "Aplicar ao plano" cria as disciplinas e os tópicos para você acompanhar a cobertura.</p>
    ${E.disciplinas.map((x, i) => `<div class="card" style="background:var(--paper)"><div class="fields">
      <label class="f wide">Disciplina<input type="text" data-b="edital.disciplinas.${i}.nome" value="${esc(x.nome)}"></label>
      <label class="f">Nº de questões<input type="number" data-t="n" data-b="edital.disciplinas.${i}.q" value="${x.q ?? ''}"></label>
      <label class="f">Peso<input type="number" data-t="n" step="0.5" data-b="edital.disciplinas.${i}.peso" value="${x.peso ?? ''}"></label>
      <label class="f wide">Conteúdo programático (um tópico por linha)<textarea data-b="edital.disciplinas.${i}.conteudo">${esc(x.conteudo || '')}</textarea></label></div>
      <div class="row" style="margin-top:8px"><button class="btn sm danger" data-act="ed-rm" data-k="disciplinas" data-i="${i}">Remover</button></div></div>`).join('') || '<div class="empty">Ainda sem disciplinas do edital.</div>'}
    <div class="row"><button class="btn primary" data-act="ed-aplica">Aplicar ao plano</button><span class="small muted" id="ed-msg"></span></div>
  </div>
  ${P.ativo === 'anpd' ? normasHtml() : ''}
  <div class="card stack"><h2>${E.status === 'pre' ? 'Quando o edital sair, verificar' : 'Pendências do edital'}</h2>
    ${E.check.map((c, i) => `<div class="row"><label class="chk sp"><input type="checkbox" data-t="b" data-b="edital.check.${i}.f" ${c.f ? 'checked' : ''}>${esc(c.t)}</label></div>`).join('')}
  </div>
  </div>`;
};
/* ================= DISCURSIVA ================= */
const EIXOS = ['ANPD · Crianças e adolescentes, ECA Digital', 'ANPD · Tratamento de dados pelo Poder Público', 'ANPD · IA, perfilamento e tecnologias emergentes', 'ANPD · Direitos dos titulares e biometria', 'TJSP · questões discursivas e certidões', 'Prova real · MPES Economista (FGV)', 'Redação dissertativa', 'Prova real · CEBRASPE TI (SEFAZ-CE 2021, TCE-PR 2016)', 'ANPD · Redação (conhecimentos básicos, 20 linhas)', 'ANPD · Situação-problema (específicos, 20 linhas)'];
const COMANDO = 'Com base na LGPD e na legislação aplicável, redija um texto de até 30 linhas que relate os fatos relevantes, enquadre a conduta, fundamente a análise e indique a medida ou sanção cabível, justificando.';
const CASOS = [
  { id: 'dc-01', eixo: 0, titulo: 'Jogo online infantil', enun: 'Uma plataforma de jogos voltada a crianças de 9 a 13 anos coleta localização precisa, identificador do dispositivo e histórico de comportamento para recomendar compras dentro do aplicativo. O cadastro exige apenas que a criança declare a idade. Não há pedido de consentimento a pais ou responsáveis, e a política de privacidade usa linguagem técnica, com mais de dez páginas.',
    pontos: ['Dados de criança: tratamento no melhor interesse (LGPD, art. 14, caput)', 'Falta de consentimento específico e em destaque de ao menos um dos pais ou do responsável (art. 14, §1º)', 'Autodeclaração de idade não basta: o controlador deve fazer esforços razoáveis para verificar o consentimento (art. 14, §5º)', 'Informações em linguagem simples, clara e acessível (art. 14, §6º) e princípio da transparência (art. 6º, VI)', 'Minimização: localização precisa e histórico comportamental são excessivos para a finalidade (art. 6º, I, II e III)', 'ECA Digital: safety by design e verificação de idade (conferir os dispositivos vigentes)', 'Dosimetria: natureza e gravidade, dados de crianças, vantagem auferida, boa-fé, cooperação, reincidência e medidas corretivas (art. 52, §1º)', 'Solução: advertência com prazo, bloqueio ou eliminação dos dados sem base, multa simples e, se necessário, suspensão da atividade (art. 52)'] },
  { id: 'dc-02', eixo: 0, titulo: 'Rede social e adolescentes', enun: 'Uma rede social permite que adolescentes de 14 anos criem perfis públicos por padrão, com geolocalização ativada e publicidade segmentada por perfil comportamental. Os ajustes de privacidade ficam escondidos em quatro níveis de menu.',
    pontos: ['Tratamento de dados de adolescentes no melhor interesse (art. 14, caput)', 'Privacidade desde a concepção e por padrão: medidas de segurança e proteção desde o projeto (art. 46, §2º)', 'Configuração pública e geolocalização ativas por padrão contrariam adequação e necessidade (art. 6º, II e III)', 'Perfilamento comportamental para publicidade: base legal e transparência (arts. 7º, 9º e 12, §2º)', 'ECA Digital: vedações e deveres de proteção de menores nas plataformas (conferir os dispositivos vigentes)', 'Direitos do titular: acesso facilitado e informação clara (arts. 9º e 18)', 'Dosimetria: gravidade, número de afetados, condição econômica do agente e reincidência (art. 52, §1º)', 'Solução: determinação de mudança do padrão, advertência com prazo e multa simples, com publicização da infração se confirmada'] },
  { id: 'dc-03', eixo: 1, titulo: 'Prefeitura e empresa de marketing', enun: 'Uma prefeitura repassa a uma empresa de marketing a base de beneficiários de um programa social, com CPF, endereço, renda e composição familiar, para uma suposta pesquisa de satisfação. Não há convênio, e a finalidade não foi divulgada aos titulares.',
    pontos: ['Tratamento pelo Poder Público deve atender à finalidade pública e ao interesse público (art. 23, caput)', 'Dever de informar as hipóteses de tratamento, com base legal, finalidade e procedimentos (art. 23, I)', 'Uso compartilhado deve atender a finalidades específicas de políticas públicas (art. 26)', 'Comunicação a pessoa de direito privado depende, em regra, de consentimento ou de hipótese legal de dispensa (art. 27)', 'Finalidade comercial é incompatível com a coleta original; princípios da finalidade e da necessidade (art. 6º, I e III)', 'Encarregado e registro das operações (arts. 23, III e 37)', 'Sanções aplicáveis ao Poder Público: advertência, publicização, bloqueio, eliminação e suspensão; sem multa (art. 52, §3º)', 'Responsabilização do agente público e do operador (art. 42; Lei 8.112/1990; Lei 8.429/1992)'] },
  { id: 'dc-04', eixo: 1, titulo: 'Hospital público e transparência', enun: 'Um hospital público estadual divulga em seu site uma lista com nome, CPF e CID de pacientes atendidos, a pretexto de cumprir a Lei de Acesso à Informação. Após reclamações, descobre-se que a lista ficou disponível por seis meses.',
    pontos: ['Dados de saúde são dados pessoais sensíveis (art. 5º, II) com hipóteses restritas de tratamento (art. 11)', 'Transparência não autoriza divulgar dados pessoais sensíveis sem necessidade: compatibilização entre LAI e LGPD', 'Princípios da necessidade, finalidade e adequação (art. 6º, I, II e III)', 'Falha de segurança e incidente: dever de adotar medidas de proteção e de comunicar a ANPD e os titulares (arts. 46 e 48)', 'Responsabilidade do controlador e dever de reparar danos (arts. 42 e 43)', 'Solução imediata: retirada do conteúdo, avaliação do incidente, comunicação e plano de adequação', 'Sanções aplicáveis ao Poder Público, sem multa (art. 52, §3º)', 'Dosimetria: gravidade, natureza dos dados, duração da exposição, cooperação e medidas corretivas (art. 52, §1º)'] },
  { id: 'dc-05', eixo: 2, titulo: 'Crédito negado por algoritmo', enun: 'Um banco passa a negar crédito de forma automática com um modelo de inteligência artificial que usa dados de redes sociais e padrões de navegação dos clientes. Ao pedir explicações, um cliente recebe apenas a resposta de que "o sistema decidiu".',
    pontos: ['Decisão unicamente automatizada que afeta interesses do titular: direito à revisão (art. 20, caput)', 'Dever de informar critérios e procedimentos, observados os segredos comercial e industrial (art. 20, §1º)', 'Perfilamento: dados usados para formar perfil comportamental são dados pessoais (art. 12, §2º)', 'Base legal: proteção do crédito ou legítimo interesse, com avaliação de necessidade e balanceamento (arts. 7º, X e 10)', 'Não discriminação e transparência (art. 6º, VI e IX)', 'Relatório de impacto à proteção de dados (art. 38) e governança (art. 50)', 'Dosimetria: gravidade, número de afetados, vantagem econômica e boas práticas (art. 52, §1º)', 'Solução: advertência com prazo, determinação de explicação e de revisão e, se persistir, multa simples'] },
  { id: 'dc-06', eixo: 2, titulo: 'Dados de suporte e IA generativa', enun: 'Uma empresa de tecnologia reaproveita conversas de atendimento ao cliente para treinar um modelo de IA generativa e para publicidade preditiva. A política de privacidade informa apenas que os dados são usados para "melhorar o atendimento".',
    pontos: ['Princípio da finalidade: propósitos legítimos, específicos, explícitos e informados; vedado tratamento posterior incompatível (art. 6º, I)', 'Uso secundário: avaliar compatibilidade com a finalidade original ou obter nova base legal', 'Transparência: informação clara sobre o novo uso (arts. 6º, VI e 9º)', 'Base legal: legítimo interesse exige teste de necessidade e balanceamento; consentimento novo, quando cabível (arts. 7º e 10)', 'Direito de oposição e de informação sobre o tratamento (art. 18, §2º)', 'Anonimização e seus limites quando houver reversão com esforços razoáveis (art. 12)', 'Dosimetria: natureza dos dados, escala, boa-fé e medidas corretivas (art. 52, §1º)', 'Solução: advertência com prazo, suspensão do uso secundário até a adequação e, se houver reincidência, multa simples'] },
  { id: 'dc-07', eixo: 3, titulo: 'Academia e reconhecimento facial', enun: 'Uma rede de academias exige reconhecimento facial para entrada e guarda os modelos biométricos por tempo indeterminado. Uma cliente pede a exclusão dos seus dados e recebe, após 45 dias, resposta negativa sem justificativa.',
    pontos: ['Biometria vinculada a pessoa natural é dado sensível (art. 5º, II) e exige hipótese do art. 11', 'Necessidade: existência de alternativa menos intrusiva; consentimento específico e destacado ou outra hipótese legal (art. 11)', 'Retenção por tempo indeterminado viola necessidade e término do tratamento (arts. 6º, III, 15 e 16)', 'Direito à eliminação dos dados tratados com consentimento, salvo hipóteses do art. 16 (art. 18, VI)', 'Resposta tardia e sem motivação: prazos e dever de atender sem custo (art. 18, §§3º e 5º e art. 19)', 'Relatório de impacto e segurança reforçada para dados sensíveis (arts. 38 e 46)', 'Dosimetria: natureza sensível, número de titulares e boa-fé (art. 52, §1º)', 'Solução: determinar exclusão e política de retenção, advertência com prazo e multa simples se houver descumprimento'] },
  { id: 'dc-08', eixo: 3, titulo: 'Lista de clientes suspeitos', enun: 'Uma rede de supermercados usa câmeras com reconhecimento facial para identificar "clientes suspeitos" e compartilha a lista com lojas parceiras. Um cliente incluído por engano pede acesso e correção do registro, e a rede nega por "razões de segurança".',
    pontos: ['Reconhecimento facial: dado biométrico sensível (art. 5º, II) e necessidade de hipótese do art. 11', 'Lista de suspeitos sem critério claro: risco de discriminação e violação à não discriminação (art. 6º, IX)', 'Direitos de acesso e correção de dados inexatos (art. 18, II e III)', 'Decisões automatizadas e direito de revisão (art. 20)', 'Compartilhamento com terceiros: informação ao titular e responsabilidade solidária (arts. 18, VII e 42)', 'Segurança pública e defesa nacional excluídas apenas nos casos do art. 4º, III; não se aplica a varejo privado', 'Relatório de impacto e governança (arts. 38 e 50)', 'Solução: correção imediata, adequação do sistema, advertência com prazo, multa simples e, se grave, suspensão do tratamento'] }
];
const CMD_OJ = 'Na qualidade de Oficial de Justiça, redija a certidão do ocorrido (ou o texto pedido), indicando o procedimento adotado e o fundamento legal de cada providência. Até 30 linhas.';
CASOS.push(
  { id: 'dc-t1', eixo: 4, disc: 'nscgj', titulo: 'Citação por hora certa em condomínio', comando: CMD_OJ, enun: 'Você recebe mandado de citação de João, réu em ação de cobrança. Na segunda-feira, às 9h, e na terça-feira, às 18h30, procura-o no apartamento onde reside, em condomínio com portaria. Nas duas vezes o porteiro informa, pelo interfone, que "o morador mandou dizer que não está", embora o carro dele esteja na garagem.',
    pontos: ['Registrar as duas diligências com lugar, dia e hora (CPC, art. 154, I, e art. 252)', 'Fundamentar a suspeita de ocultação com fatos concretos (recado do morador, carro na garagem)', 'Intimar o porteiro de que voltará no dia útil imediato, em hora designada: válido em condomínio com controle de acesso (art. 252, parágrafo único)', 'Retornar no dia e hora marcados independentemente de novo despacho (art. 253, caput)', 'Ausente o citando, dar a citação por feita e deixar a contrafé com quem estiver presente, declarando o nome (art. 253, §§1º e 3º)', 'Certificar que a citação é válida ainda que a pessoa intimada se recuse a receber o mandado (art. 253, §2º)', 'Mencionar a advertência de nomeação de curador especial em caso de revelia (arts. 253, §4º, e 72, II)', 'Linguagem objetiva e impessoal, em ordem cronológica; a certidão tem fé pública'] },
  { id: 'dc-t2', eixo: 4, disc: 'nscgj', titulo: 'Penhora com portas fechadas', comando: CMD_OJ, enun: 'Em cumprimento de mandado de penhora e avaliação, você chega à casa do executado às 10h. Ele fala pela janela que não abrirá a porta, que "ninguém vai levar nada" e tranca o portão. Há uma televisão de grandes dimensões e um veículo visíveis na garagem.',
    pontos: ['Certificar a recusa e o fechamento das portas, com dia, hora e testemunhas, se houver (CPC, art. 154, I)', 'Comunicar ao juiz e pedir ordem de arrombamento (art. 846, caput)', 'Cumprimento por dois oficiais, arrombando portas, móveis e gavetas onde se presumam estar os bens (art. 846, §1º)', 'Auto circunstanciado assinado por duas testemunhas presentes à diligência (art. 846, §1º)', 'Requisição de força policial, se necessário, com auto de resistência quando houver (art. 846, §§2º a 4º)', 'Respeitar o horário diurno para ingresso em residência (CF, art. 5º, XI; CPC, art. 212, §2º)', 'Observar ordem preferencial e impenhorabilidades (arts. 833 e 835), nomeando depositário (arts. 838 e 840)', 'Avaliar os bens com vistoria e laudo (arts. 870 e 872); se houver violência ou ameaça, enquadrar a resistência (CP, art. 329)'] },
  { id: 'dc-t3', eixo: 4, disc: 'nscgj', titulo: 'Executado não encontrado: arresto', comando: CMD_OJ, enun: 'Mandado de citação para pagamento em 3 dias, com ordem de penhora e avaliação. No endereço, uma vizinha informa que o executado "viaja muito", mas que o depósito de materiais nos fundos é dele. Você encontra no local mercadorias e uma máquina industrial.',
    pontos: ['Não encontrado o executado, arrestar tantos bens quantos bastem para garantir a execução (CPC, art. 830, caput)', 'Nos 10 dias seguintes, procurar o executado duas vezes, em dias distintos (art. 830, §1º)', 'Havendo suspeita de ocultação, realizar a citação com hora certa, certificando pormenorizadamente (art. 830, §1º)', 'Frustrada a citação, informar para que o exequente requeira citação por edital (art. 830, §2º)', 'Conversão do arresto em penhora após o prazo de pagamento (art. 830, §3º)', 'Descrever os bens, nomear depositário e lavrar o auto (arts. 838 e 839)', 'Cuidar de impenhorabilidades, como instrumentos de trabalho (art. 833, V)', 'Avaliação com vistoria e laudo (arts. 870 e 872)'] },
  { id: 'dc-m1', eixo: 5, disc: 'econ', titulo: 'MPES · LDO e proposta orçamentária', comando: 'Elabore um texto dissertativo que contemple os itens a) e b) do enunciado.', enun: 'Durante a elaboração da proposta orçamentária anual do Ministério Público do Estado do Espírito Santo, a equipe técnica identificou a necessidade de compatibilizar novas demandas institucionais com as metas fiscais e as prioridades estabelecidas para o exercício seguinte. Nesse contexto, a Lei de Diretrizes Orçamentárias (LDO) desempenha papel fundamental na articulação entre o planejamento governamental e a elaboração do orçamento anual.\n\na) explique a função da LDO na elaboração da proposta orçamentária anual do MPES, destacando sua relação com o Plano Plurianual (PPA) e com a Lei Orçamentária Anual (LOA); e\nb) indique e explique brevemente dois conteúdos ou matérias que, nos termos da Constituição Federal e da Lei de Responsabilidade Fiscal, devem constar da LDO.\n\n(Prova Discursiva 1, MPES Agente Técnico Economista, FGV. Os pontos esperados abaixo são meus, não da banca.)',
    pontos: ['LDO faz a ponte entre o PPA (planejamento de médio prazo) e a LOA (orçamento anual) (CF, art. 165)', 'Compreende metas e prioridades da Administração, incluindo despesas de capital do exercício seguinte, e orienta a elaboração da LOA (CF, art. 165, §2º)', 'Dispõe sobre alterações na legislação tributária e a política das agências financeiras oficiais de fomento (CF, art. 165, §2º)', 'O MP elabora sua proposta orçamentária dentro dos limites estabelecidos na LDO (CF, art. 127, §3º)', 'LRF, art. 4º: equilíbrio entre receitas e despesas; critérios e forma de limitação de empenho', 'LRF, art. 4º, §1º: Anexo de Metas Fiscais (resultado primário, nominal, dívida para três exercícios)', 'LRF, art. 4º, §3º: Anexo de Riscos Fiscais (passivos contingentes e outros riscos)', 'Texto organizado em a) e b), com fundamentação legal'] },
  { id: 'dc-m2', eixo: 5, disc: 'econ', titulo: 'MPES · resultado primário ajustado e dívida/PIB', comando: 'Elabore um texto dissertativo respondendo aos itens a) e b) do enunciado.', enun: 'Durante a elaboração de nota técnica destinada a subsidiar o planejamento orçamentário do MPES, a equipe econômica analisa o cenário macrofiscal e seus possíveis efeitos sobre as receitas públicas e a sustentabilidade fiscal. Observou-se que o resultado primário apurado em determinado exercício pode refletir efeitos temporários do ciclo econômico, dificultando a identificação da orientação discricionária da política fiscal e a avaliação de seus impactos sobre a trajetória da dívida pública.\n\na) diferencie o resultado primário observado (não ajustado ao ciclo) do resultado primário ciclicamente ajustado, indicando por que este último pode ser mais informativo para avaliar a orientação discricionária da política fiscal; e\nb) explique as condições necessárias para a estabilização da relação dívida/PIB, destacando o papel da diferença entre a taxa real de juros e a taxa real de crescimento do PIB. Em seguida, comente como a hipótese de equivalência ricardiana influencia a análise de cortes de tributos financiados por emissão de dívida pública.\n\n(Prova Discursiva 2, MPES Agente Técnico Economista, FGV. Os pontos esperados abaixo são meus, não da banca.)',
    pontos: ['Primário observado = receitas menos despesas não financeiras, afetado por estabilizadores automáticos e receitas extraordinárias', 'Ciclicamente ajustado remove o efeito do hiato do produto (e, idealmente, eventos não recorrentes): isola a postura discricionária', 'Variação do primário ajustado indica política expansionista ou contracionista', 'Dinâmica: Δd ≈ (r − g)/(1 + g) · d − s, com s = superávit primário em % do PIB', 'Se r > g, estabilizar exige superávit primário s* ≈ (r − g)/(1 + g) · d; se r < g, a dívida pode se estabilizar até com déficit primário', 'Equivalência ricardiana: agentes antecipam tributos futuros e poupam o corte de impostos; consumo e demanda agregada não mudam', 'Limites da hipótese: restrição de liquidez, horizonte finito, miopia, tributos distorcivos', 'Texto organizado em a) e b), com conceitos definidos'] }
);

const RUB = [['fatos', 'Fatos', 'Resumiu o caso com as suas palavras e identificou agentes, dados e finalidade.'], ['norma', 'Enquadramento legal', 'Citou a norma e os dispositivos que incidem (LGPD, ECA Digital, CF).'], ['fund', 'Fundamentação', 'Apontou princípios violados, base legal ausente ou inadequada e direitos afetados.'], ['dosi', 'Dosimetria e solução', 'Indicou a medida ou sanção cabível e justificou com os critérios do art. 52, §1º.'], ['conc', 'Conclusão', 'Respondeu de forma objetiva ao comando da questão.'], ['port', 'Língua portuguesa', 'Texto coeso, norma-padrão, sem copiar o enunciado e dentro do limite de linhas.']];
const ESQ = '1. Fatos\n\n2. Enquadramento legal\n\n3. Fundamentação\n\n4. Dosimetria e solução\n\n5. Conclusão\n';
let DSU = { view: 'home', caso: null, t0: 0, texto: '', rub: {}, pts: [], reg: true, eixo: -1, ver: null, msg: '' };
const todosCasos = () => CASOS.concat(DS.casos || []);
let DSX = null, DSXload = false;
function dsCarrega() {
  if (DSX || DSXload) return; DSXload = true;
  fetch('data/discursiva.json').then(r => r.json()).then(j => { DSX = j; (j.casos || []).forEach(c => { if (!CASOS.some(x => x.id === c.id)) CASOS.push(c); }); if (aba === 'discursiva') render(); }).catch(() => { DSX = { guias: [], modelos: {}, casos: [] }; });
}
const dsMao = t => !!(t && (t.mao || /^\(escrito à mão\)/.test(t.texto || '')));
const DS_CORTE = 9; // correção detalhada abaixo de 9/10 → refazer
const dsPalavras = t => dsMao(t) ? 'à mão' : t.palavras;
// casos a refazer: a tentativa mais recente do caso tem nota de correção < 9 (a mais recente primeiro)
function dsRefazer() {
  const ult = {}; (DS.tentativas || []).forEach((t, k) => { const u = ult[t.casoId]; if (!u || t.data > u.t.data || (t.data === u.t.data && k > u.k)) ult[t.casoId] = { t, k }; });
  return Object.values(ult).map(u => u.t).filter(t => typeof t.nf === 'number' && t.nf < DS_CORTE).sort((a, b) => a.data < b.data ? 1 : -1);
}
function dsNfHtml(t) { return typeof t.nf === 'number' ? `<span class="chip ${t.nf < DS_CORTE ? 'bad' : 'good'} num">${String(t.nf).replace('.', ',')}/10${t.nf < DS_CORTE ? ' · refazer' : ''}</span>` : '<span class="muted small">—</span>'; }
const dsModelo = c => c && ((DSX && DSX.modelos[c.id]) || c.modelo || '');
let DSG = {};
function dsEstudo() {
  const c = todosCasos().find(x => x.id === DSU.caso); const m = dsModelo(c);
  return `<div class="stack"><div class="card stack"><div class="row between"><div><div class="label">${esc(EIXOS[c.eixo] || '')} · resolução comentada</div><h2>${esc(c.titulo)}</h2></div><button class="btn sm" data-act="ds-sai">Voltar</button></div>
    <p class="q-enun" style="margin:0">${esc(c.enun)}</p><div class="hint"><b>Comando.</b> ${esc(c.comando || COMANDO)}</div>
    <div class="label">O que o corretor procura (espelho)</div><ol class="small" style="margin:0;padding-left:20px">${c.pontos.map(p => `<li style="margin:3px 0">${esc(p)}</li>`).join('')}</ol>
    ${m ? `<div class="label">Resposta-modelo</div><div class="card" style="background:var(--paper);white-space:pre-wrap;line-height:1.6;font-family:Georgia,serif">${esc(m)}</div><p class="small muted" style="margin:0">Resposta escrita por mim para treino, não é padrão oficial da banca. Repare na estrutura: cada parágrafo responde, fundamenta com artigo e aplica ao caso.</p>` : '<div class="empty">Este caso não tem resposta-modelo.</div>'}
    <div class="row"><button class="btn primary" data-act="ds-treina" data-id="${c.id}">Agora treinar este caso</button></div></div></div>`;
}
RENDER.discursiva = () => {
  dsCarrega();
  if (DSU.view === 'estudo') return dsEstudo();
  if (DSU.view === 'treino') return dsTreino();
  if (DSU.view === 'auto') return dsAuto();
  if (DSU.view === 'ver') return dsVer();
  const casos = todosCasos().filter(c => DSU.eixo < 0 || c.eixo === DSU.eixo);
  const tent = DS.tentativas;
  return `<div class="stack">
  <div class="card stack"><h2>Teoria: como resolver discursivas</h2>
    <p class="small ink2" style="margin:0">Leia na ordem. O primeiro guia traz o que o edital do TJSP diz sobre a prova (2 questões, 40 pontos, mínimo 24).</p>
    ${DSX ? DSX.guias.map(g => `<div class="card" style="background:var(--paper)"><div class="row between"><b>${esc(g.titulo)}</b><button class="btn sm" data-act="ds-guia" data-id="${g.id}">${DSG[g.id] ? 'Fechar' : 'Ler'}</button></div>${DSG[g.id] ? `<div style="margin-top:8px;line-height:1.55">${md(g.md)}</div>` : ''}</div>`).join('') : '<div class="empty">Carregando…</div>'}
  </div>
  <div class="card stack"><div class="row between"><h2>Casos para treino</h2><div class="row"><select id="ds-eixo" data-ds="eixo" style="width:auto"><option value="-1">Todos os eixos</option>${EIXOS.map((e, i) => `<option value="${i}" ${DSU.eixo === i ? 'selected' : ''}>${e}</option>`).join('')}</select></div></div>
    <p class="small muted" style="margin:0">Casos e questões para treino, com espelho de correção e resposta-modelo. Para o TJSP, escreva à mão com tempo marcado (cerca de 30 min por questão) e use "Escrevi à mão" para autoavaliar. ${DSU.msg ? '<b>' + esc(DSU.msg) + '</b>' : ''}</p>
    ${casos.map(c => `<div class="card" style="background:var(--paper)"><div class="row between"><div><b>${esc(c.titulo)}</b><div class="small muted">${esc(EIXOS[c.eixo] || '')}${CASOS.includes(c) ? '' : ' · meu caso'} · ${tent.filter(t => t.casoId === c.id).length} tentativa(s)</div></div><div class="row"><button class="btn sm" data-act="ds-estudo" data-id="${c.id}">Resolução comentada</button><button class="btn primary sm" data-act="ds-treina" data-id="${c.id}">Treinar</button></div></div></div>`).join('')}
    <details><summary>Adicionar um caso meu</summary><div class="stack" style="margin-top:8px">
      <div class="fields"><label class="f">Eixo<select id="dc-eixo">${EIXOS.map((e, i) => `<option value="${i}">${e}</option>`).join('')}</select></label><label class="f">Título<input type="text" id="dc-tit"></label>
      <label class="f wide">Enunciado<textarea id="dc-enun"></textarea></label><label class="f wide">Pontos esperados (um por linha)<textarea id="dc-pts"></textarea></label></div>
      <div class="row"><button class="btn" data-act="ds-caso-add">Salvar caso</button></div></div></details>
  </div>
  ${(() => { const rf = dsRefazer(); return rf.length ? `<div class="card stack" style="border-left:4px solid var(--bad)"><h3 style="margin:0">Para refazer (correção abaixo de ${DS_CORTE})</h3><p class="small muted" style="margin:0">Aparecem também no próximo dia de discursiva do Plano. Saem da lista quando a nova tentativa tiver correção ${DS_CORTE} ou mais.</p>${rf.map(t => `<div class="row between"><span><b>${esc(t.titulo)}</b> <span class="small muted">· ${fmtDataCurta(t.data)} · ${String(t.nf).replace('.', ',')}/10</span></span><button class="btn primary sm" data-act="ds-treina" data-id="${t.casoId}">Refazer</button></div>`).join('')}</div>` : ''; })()}
  <div class="card"><h3>Suas tentativas</h3>${tent.length ? `<div class="scroll-x"><table><thead><tr><th>Data</th><th>Caso</th><th>Rubrica</th><th>Pontos</th><th>Correção</th><th>Palavras</th><th></th></tr></thead><tbody>${tent.slice().reverse().slice(0, 20).map(t => `<tr><td>${fmtDataCurta(t.data)}</td><td>${esc(t.titulo)}</td><td class="num">${t.nota}%</td><td class="num">${t.cob}%</td><td>${dsNfHtml(t)}</td><td class="num">${dsPalavras(t)}</td><td><button class="btn sm" data-act="ds-ver" data-id="${t.id}">Ver</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Nenhuma tentativa ainda. Comece pelo caso 1.</div>'}</div>
  </div>`;
};
function dsTreino() {
  const c = todosCasos().find(x => x.id === DSU.caso); const w = DSU.texto.trim() ? DSU.texto.trim().split(/\s+/).length : 0;
  return `<div class="stack"><div class="card stack">
    <div class="row between"><div><div class="label">${esc(EIXOS[c.eixo] || '')}</div><h2>${esc(c.titulo)}</h2></div><span class="chip num" id="ds-clock">00:00:00</span></div>
    <p class="q-enun" style="margin:0">${esc(c.enun)}</p>
    <div class="hint"><b>Comando.</b> ${esc(c.comando || COMANDO)}</div>
    <textarea id="ds-txt" style="min-height:320px;line-height:1.55" placeholder="Escreva aqui. Dica: use as cinco partes (fatos, enquadramento, fundamentação, dosimetria e solução, conclusão).">${esc(DSU.texto)}</textarea>
    <div class="row between"><span class="small muted num" id="ds-cont">${w} palavras · ~${Math.round(w / 11)} linhas</span><button class="btn sm" data-act="ds-esq">Inserir esqueleto</button></div>
    <div class="row"><button class="btn primary" data-act="ds-fim">Finalizar e autoavaliar</button><button class="btn" data-act="ds-fim" data-mao="1">Escrevi à mão: só autoavaliar</button><button class="btn" data-act="ds-sai">Sair sem salvar</button></div>
  </div></div>`;
}
function dsAuto() {
  const c = todosCasos().find(x => x.id === DSU.caso); const w = DSU.texto.trim() ? DSU.texto.trim().split(/\s+/).length : 0;
  return `<div class="stack">
  <div class="card stack"><h2>Autoavaliação: ${esc(c.titulo)}</h2><div class="small muted num">${dsMao(DSU) ? 'escrita à mão' : `${w} palavras · ~${Math.round(w / 11)} linhas`} · ${fmtMin(Math.max(1, Math.round((Date.now() - DSU.t0) / 60000)))}</div>
    <div class="label">Pontos esperados: marque os que você cobriu</div>
    ${c.pontos.map((p, i) => `<label class="chk"><input type="checkbox" data-act="ds-pt" data-i="${i}" ${DSU.pts.includes(i) ? 'checked' : ''}><span>${esc(p)}</span></label>`).join('')}</div>
  <div class="card stack"><div class="label">Rubrica: 0 ausente, 1 parcial, 2 completo</div>
    ${RUB.map(([k, n, d]) => `<div><b>${n}</b><div class="small muted">${d}</div><div class="row" style="margin-top:4px">${[0, 1, 2].map(v => `<button class="chip ${DSU.rub[k] === v ? 'on' : ''}" data-act="ds-rub" data-k="${k}" data-v="${v}" style="cursor:pointer;min-width:44px;justify-content:center">${v}</button>`).join('')}</div></div>`).join('')}
    ${dsNfForm(DSU.nf, DSU.nfObs)}
    <label class="chk"><input type="checkbox" id="ds-reg" ${DSU.reg ? 'checked' : ''}>Registrar no histórico e no ciclo</label>
    ${c.ceb ? dsCebHtml(c) : ''}
    <div class="row"><button class="btn primary" data-act="ds-salva">Salvar tentativa</button><button class="btn" data-act="ds-volta">Voltar ao texto</button></div></div>
  ${dsModelo(c) ? `<details class="card"><summary style="margin:0">Comparar com a resposta-modelo</summary><div style="white-space:pre-wrap;line-height:1.6;margin-top:8px;font-family:Georgia,serif">${esc(dsModelo(c))}</div></details>` : ''}
  </div>`;
}
function dsNfForm(nf, obs) {
  return `<div class="card stack" style="background:var(--paper)"><b>Nota da correção detalhada (opcional)</b><div class="small muted">A nota de uma correção mais minuciosa (ex.: a do Claude, com português e conteúdo), de 0 a 10. Abaixo de ${DS_CORTE}, a questão entra na lista para refazer. Pode lançar depois, em "Ver".</div>
    <div class="fields"><label class="f">Nota (0 a 10)<input type="text" inputmode="decimal" id="ds-nf" value="${typeof nf === 'number' ? String(nf).replace('.', ',') : ''}" placeholder="Ex.: 3,3"></label><label class="f wide">O que a correção apontou<textarea id="ds-nfobs" placeholder="Principais erros de português e de conteúdo, para lembrar na próxima tentativa">${esc(obs || '')}</textarea></label></div></div>`;
}
function dsLeNf() { const e = $('#ds-nf'); if (!e) return {}; const v = e.value.trim().replace(',', '.'), n = v === '' ? undefined : Math.max(0, Math.min(10, Math.round(+v * 10) / 10)); return { nf: Number.isFinite(n) ? n : undefined, nfObs: ($('#ds-nfobs') || {}).value || '' }; }
function dsCeb(c) { const nc = 20 * (DSU.pts.length / Math.max(1, c.pontos.length)), tl = Math.max(1, +DSU.tl || 20), ne = +DSU.ne || 0; return { nc: Math.round(nc * 100) / 100, nota: Math.max(0, Math.round((nc - 4 * ne / tl) * 100) / 100), desc: Math.round(4 * ne / tl * 100) / 100 }; }
function dsCebHtml(c) { const r = dsCeb(c); return `<div class="card stack" style="background:var(--paper)"><b>Nota estimada no padrão Cebraspe</b><div class="small muted">NPD = NC − 4 × NE ÷ TL. NC aqui = 20 × fração dos aspectos do espelho que você marcou acima (estimativa; o corretor dá faixas por aspecto).</div>
    <div class="fields"><label class="f">Erros de língua (NE)<input type="number" id="ds-ne" min="0" value="${DSU.ne || 0}"></label><label class="f">Linhas escritas (TL, máx. 20)<input type="number" id="ds-tl" min="1" max="20" value="${DSU.tl || 20}"></label></div>
    <div class="row"><button class="btn sm" data-act="ds-ceb">Calcular</button><span class="num"><b>${r.nota}</b> de 20 · NC ${r.nc} − desconto ${r.desc}</span></div>
    <div class="small muted">Aprovação na ANPD: soma das duas peças ≥ 20 de 40. A discursiva vale 3× na classificação.</div></div>`; }
function dsVer() {
  const t = DS.tentativas.find(x => x.id === DSU.ver); const c = todosCasos().find(x => x.id === t.casoId);
  return `<div class="stack"><div class="card stack"><div class="row between"><h2>${esc(t.titulo)}</h2><button class="btn sm" data-act="ds-sai">Voltar</button></div>
    <div class="small muted">${fmtData(t.data)} · rubrica ${t.nota}% (app) · pontos ${t.cob}% (app) · ${dsMao(t) ? 'escrita à mão' : t.palavras + ' palavras'}</div>
    <div class="row" style="gap:8px"><span class="small"><b>Correção detalhada:</b></span>${dsNfHtml(t)}</div>
    <div class="card" style="background:var(--paper);white-space:pre-wrap">${esc(t.texto)}</div>
    ${c ? `<div class="label">Pontos esperados</div>${c.pontos.map((p, i) => `<div class="row" style="align-items:flex-start"><span class="chip ${(t.pts || []).includes(i) ? 'good' : 'warn'}">${(t.pts || []).includes(i) ? 'coberto' : 'faltou'}</span><span class="sp small">${esc(p)}</span></div>`).join('')}` : ''}
    ${dsModelo(c) ? `<details><summary>Resposta-modelo</summary><div class="card" style="background:var(--paper);white-space:pre-wrap;line-height:1.6;margin-top:8px">${esc(dsModelo(c))}</div></details>` : ''}
    ${dsNfForm(t.nf, t.nfObs)}<div class="row"><button class="btn primary sm" data-act="ds-nf-salva" data-id="${t.id}">Salvar nota da correção</button></div>
    <div class="row"><button class="btn danger sm" data-act="ds-del" data-id="${t.id}">Excluir tentativa</button></div></div></div>`;
}
RENDER.discursiva_depois = () => { clearInterval(dsInt); if (DSU.view !== 'treino') return; const upd = () => { const e = $('#ds-clock'); if (e) e.textContent = fmtRel(Date.now() - DSU.t0); else clearInterval(dsInt); }; upd(); dsInt = setInterval(upd, 1000); };
let dsInt = null;
const A_DS = {
  'ds-treina': (el) => { DSU = Object.assign(DSU, { view: 'treino', caso: el.dataset.id, t0: Date.now(), texto: '', rub: {}, pts: [], reg: true, msg: '', ne: 0, tl: 20, mao: false, nf: undefined, nfObs: '' }); if (aba !== 'discursiva') { irPara('discursiva'); window.scrollTo(0, 0); return; } render(); },
  'ds-esq': () => { const t = $('#ds-txt'); if (!t.value.trim()) { t.value = ESQ; DSU.texto = ESQ; } },
  'ds-fim': (el) => { DSU.mao = !!el.dataset.mao; DSU.texto = el.dataset.mao ? '(escrito à mão)\n' + $('#ds-txt').value : $('#ds-txt').value; DSU.view = 'auto'; render(); },
  'ds-estudo': (el) => { DSU.caso = el.dataset.id; DSU.view = 'estudo'; render(); window.scrollTo(0, 0); },
  'ds-guia': (el) => { DSG[el.dataset.id] = !DSG[el.dataset.id]; render(); },
  'ds-volta': () => { DSU.view = 'treino'; render(); },
  'ds-sai': () => { DSU.view = 'home'; render(); },
  'ds-pt': (el) => { const i = +el.dataset.i; DSU.pts = el.checked ? [...new Set(DSU.pts.concat(i))] : DSU.pts.filter(x => x !== i); },
  'ds-rub': (el) => { DSU.rub[el.dataset.k] = +el.dataset.v; render(); },
  'ds-ceb': () => { DSU.ne = +$('#ds-ne').value || 0; DSU.tl = Math.min(20, Math.max(1, +$('#ds-tl').value || 20)); render(); },
  'ds-salva': () => {
    const c = todosCasos().find(x => x.id === DSU.caso); DSU.reg = $('#ds-reg').checked;
    const soma = RUB.reduce((a, [k]) => a + (DSU.rub[k] || 0), 0), w = DSU.texto.trim() ? DSU.texto.trim().split(/\s+/).length : 0;
    const min = Math.max(1, Math.round((Date.now() - DSU.t0) / 60000));
    const nfv = dsLeNf(), mao = dsMao(DSU);
    DS.tentativas.push({ id: uid('d'), data: hoje(), casoId: c.id, titulo: c.titulo, eixo: c.eixo, texto: DSU.texto, palavras: mao ? null : w, mao: mao ? 1 : undefined, nf: nfv.nf, nfObs: nfv.nfObs || undefined, min, rub: Object.assign({}, DSU.rub), pts: DSU.pts.slice(), nota: Math.round(100 * soma / (RUB.length * 2)), cob: pct(DSU.pts.length, c.pontos.length), ceb: c.ceb ? dsCeb(c).nota : undefined });
    if (DSU.reg) {
      const mm = minPorBloco(); const bl = P.ciclo.blocos.find(b => /^Discursiva/.test(b.foco) && (mm[b.id] || 0) < b.min);
      SES.push({ id: uid('s'), ciclo: P.ciclo.numero, data: hoje(), cat: 'Discursiva', disc: c.disc || 'lgpd', bloco: bl ? bl.id : '', min, topico: c.titulo, topicoId: '', material: 'Caso de treino', fim: false, ac: '', er: '', p0: '', p1: '', nota: '', conta: !!bl, revs: [] });
      SES.sort((a, b) => a.data < b.data ? 1 : a.data > b.data ? -1 : 0); verificarCiclo(); save('sessoes'); save('plano');
    }
    save('discursiva'); DSU.view = 'home'; DSU.msg = 'Tentativa salva.'; render();
  },
  'ds-nf-salva': (el) => { const t = DS.tentativas.find(x => x.id === el.dataset.id); if (!t) return; const v = dsLeNf(); t.nf = v.nf; t.nfObs = v.nfObs || undefined; if (dsMao(t)) { t.mao = 1; t.palavras = null; } save('discursiva'); toast(typeof t.nf === 'number' ? (t.nf < DS_CORTE ? `Nota ${String(t.nf).replace('.', ',')}: entrou na lista para refazer.` : 'Nota salva.') : 'Nota removida.', 'azul'); render(); },
  'ds-ver': (el) => { DSU.ver = el.dataset.id; DSU.view = 'ver'; render(); },
  'ds-del': (el) => { DS.tentativas = DS.tentativas.filter(t => t.id !== el.dataset.id); save('discursiva'); DSU.view = 'home'; render(); },
  'ds-caso-add': () => { const tit = $('#dc-tit').value.trim(), en = $('#dc-enun').value.trim(); if (!tit || !en) return; DS.casos.push({ id: uid('dc'), eixo: +$('#dc-eixo').value, titulo: tit, enun: en, pontos: $('#dc-pts').value.split('\n').map(s => s.trim()).filter(Boolean) }); save('discursiva'); render(); }
};
/* ================= QUESTÕES (banco por tema) ================= */
const QFONTE = {
  trf: 'Estratégia Concursos · Questões recentes de Direito Administrativo para o TRF-3 (com comentários)',
  por: 'Prof. Ferraz · Exercícios de Português por assunto (gabarito do próprio material)',
  oab: 'Saraiva · 11.000 questões comentadas (Coleção Passe em Concursos)',
  anp: 'Elsevier · Macroeconomia: questões ANPEC 2003–2012 (2ª ed.)',
  fcc: 'Estratégia Concursos · Provas comentadas FCC (Contabilidade), Prof. Julio Cardozo',
  dir: 'Direção Concursos · LGPD (Erick Alves e Sergio Machado)',
  ver: 'Veirano Advogados · Privacy Series, cap. 13',
  ceb: 'Estratégia Concursos · 20 questões mais difíceis do Cebraspe (Contabilidade Geral)',
  mat: 'Estratégia Concursos · 50 questões comentadas de Matemática Financeira (Cesgranrio/BB)',
  ves: 'Vestcon · Questões com gabaritos comentados: Microeconomia (Hélio Socolik)',
  dec: 'Décio Terror · 100 questões CEBRASPE comentadas (Língua Portuguesa)',
  dal: 'Victor Dalton · 500 questões de Informática CESPE comentadas (Aula 00: Redes e Navegadores)',
  tqi: 'Tiago Queiroz · 1001 questões de Informática CESPE (2012), gabarito do material',
  fab: 'Prof. Fabiano Abreu · 111 questões VUNESP de Informática (PC-SP 2018); resoluções do Prof. Arthur Lima (Direção Concursos)',
  fsj: 'Prof. Fabiano Abreu · Simulado TJ-SP 2024 de Informática, comentado (estilo VUNESP)',
  pcs: 'Direção Concursos · Prova VUNESP resolvida de Informática (PC-SP), Prof. Arthur Lima',
  fgv: 'Rômulo Passos · Simulado FGV, caderno de questões de Informática',
  pgd: 'CEBRASPE · PGDF 2019 (Analista Jurídico/TI), gabarito e justificativas oficiais',
  agr: 'Direção Concursos · Agências Reguladoras (Erick Alves), questões CEBRASPE comentadas'
};
const QDISC = (m) => /^LGPD/.test(m) ? 'lgpd' : /^Raciocínio Lógico/.test(m) ? 'rl' : m === 'Gestão Pública' ? 'gespub' : /^Gestão de Riscos/.test(m) ? 'riscos' : m === 'Políticas Públicas' ? 'polpub' : /^Ética no Serviço/.test(m) ? 'etica' : /^Metodologia/.test(m) ? 'metod' : /^Regulação/.test(m) ? (P.disciplinas && P.disciplinas.some(d => d.id === 'reg') ? 'reg' : 'adm') : m === 'Informática' ? (P.disciplinas && P.disciplinas.some(d => d.id === 'info') ? 'info' : 'rev') : m === 'Direito Civil' ? 'civil' : m === 'Direito Penal' ? 'penal' : m === 'Direito Processual Penal' ? 'ppenal' : m === 'Direito Processual Civil' ? 'pcivil' : /^Matemática Fin/.test(m) ? 'matfin' : m === 'Direito Constitucional' ? 'const' : m === 'Direito Administrativo' ? 'adm' : m === 'Língua Portuguesa' ? 'port' :
  m === 'Contabilidade Geral' ? 'cont' : /^Economia|^Matemática Fin/.test(m) ? 'econ' : /^Direito Financeiro/.test(m) ? 'reg' : /^ECA/.test(m) ? 'radar' : 'rev';
let QZ = {
  view: 'home', idx: null, carregando: '', erro: '', dados: {}, txt: '', m: '', banca: '', bancas: null, bconc: '', obs: '', tipo: '', status: '', tema: '', n: 10, modo: 'imediato', ordem: 'relev',
  res: null, run: null, fim: null, achadas: null, msg: '', ms: [], ts: [], verTop: false, porTop: false, tn: {}
};
// filtros múltiplos: QZ.ms = matérias; QZ.ts = tópicos 'matéria||tópico' ('||tópico' = em qualquer matéria).
// QZ.m / QZ.tema continuam aceitos (atalhos de outras telas) e são convertidos aqui.
function qNormSel() {
  if (QZ.m) { QZ.ms = [QZ.m]; QZ.ts = QZ.ts.filter(k => k.startsWith(QZ.m + '||') || k.startsWith('||')); }
  if (QZ.tema) { QZ.ts = [(QZ.m || '') + '||' + QZ.tema]; if (!QZ.m) QZ.ms = []; }
  QZ.m = ''; QZ.tema = '';
}
const qNE = () => P.qne || (P.qne = []); // tópicos marcados como "ainda não estudados" ('matéria||tópico')

const qPfx = id => String(id).slice(0, 3);
const qHist = id => (QST[qPfx(id)] || {})[id];
const qAlvo = q => Array.isArray(q.x) ? 'ME' : 'CE';
const qEhCerta = (q, r) => qAlvo(q) === 'ME' ? r === q.g : r === q.g;

async function qCarrega(slugs) {
  const falta = slugs.filter(s => !QZ.dados[s]);
  if (!falta.length) return true;
  QZ.erro = '';
  let k = 0;
  for (const s of falta) {
    QZ.carregando = `Carregando o banco (${++k}/${falta.length})…`; if (aba === 'questoes') render();
    try {
      const r = await fetch('q/' + s + '.json'); if (!r.ok) throw new Error('HTTP ' + r.status);
      const arr = await r.json();
      arr.forEach(q => { q._n = norm([q.t, q.s, q.m, q.h, q.e, Array.isArray(q.x) ? q.x.join(' ') : ''].join(' ').replace(/[\ue000-\ue007]/g, '')); q._t = norm((q.t || '') + ' ' + (q.s || '')); });
      QZ.dados[s] = arr.filter(q => !q.sem); // sem: depende de texto/tabela/figura ausente na fonte
    } catch (e) { QZ.erro = 'Não consegui carregar o banco de questões (' + (e.message || e) + '). Atualize a página e tente de novo.'; QZ.carregando = ''; return false; }
  }
  QZ.carregando = ''; return true;
}
async function qIndice() {
  if (QZ.idx) return;
  try { const r = await fetch('q/index.json'); QZ.idx = await r.json(); }
  catch (e) { QZ.erro = 'Não consegui carregar o índice do banco de questões. Atualize a página.'; }
  if (aba === 'questoes') render();
}
function qTodas() { return Object.values(QZ.dados).flat(); }
function qFiltra() {
  const susp = new Set(P.qsusp || []);
  const toks = norm(QZ.txt).split(/\s+/).filter(Boolean);
  const phrase = norm(QZ.txt);
  let L = qTodas().filter(q => !susp.has(q.i));
  qNormSel();
  if (QZ.ms.length) { const ms = new Set(QZ.ms); L = L.filter(q => ms.has(q.m)); }
  if (QZ.ts.length) { // matéria com tópicos marcados → só esses tópicos; matéria sem tópico marcado → inteira
    const ts = new Set(QZ.ts), glob = QZ.ts.some(k => k.startsWith('||')), mt = new Set(QZ.ts.map(k => k.split('||')[0]).filter(Boolean));
    L = L.filter(q => ts.has(q.m + '||' + q.t) || ts.has('||' + q.t) || (!glob && !mt.has(q.m)));
  }
  if (qNE().length && !QZ.verNE) { const ne = new Set(qNE()), ts = new Set(QZ.ts); L = L.filter(q => { const k = q.m + '||' + q.t; return !ne.has(k) || ts.has(k) || ts.has('||' + q.t); }); }
  qBancaPadrao(); if (QZ.bancas && QZ.bancas.length) { const bs = new Set(QZ.bancas); L = L.filter(q => bs.has(q.b || '—')); }
  if (QZ.obs === 'ocultar') L = L.filter(q => !q.ob);
  if (QZ.obs === 'gn') L = L.filter(q => !q.gn);
  if (QZ.tipo) L = L.filter(q => qAlvo(q) === QZ.tipo);
  const exq = QZ.status === 'erro' ? qErrIds() : null;
  if (QZ.status) L = L.filter(q => { const h = qHist(q.i); if (QZ.status === 'nova') return !h; if (QZ.status === 'erro') return h && !h[2] && !exq.has(q.i); if (QZ.status === 'acerto') return h && h[2]; return true; });
  if (toks.length) {
    L = L.filter(q => toks.every(t => q._n.includes(t)));
    // relevância: frase exata no tema > no texto > tokens no tema
    L.forEach(q => { q._s = (q._t.includes(phrase) ? 4 : 0) + (q._n.includes(phrase) ? 2 : 0) + toks.filter(t => q._t.includes(t)).length; });
    L = L.slice().sort((a, b) => b._s - a._s);
  }
  return L;
}
function qResumo(L) {
  const porTema = {};
  const ex = qErrIds();
  L.forEach(q => { const k = q.m + '||' + q.t; const o = porTema[k] || (porTema[k] = { m: q.m, t: q.t, n: 0, a: 0, e: 0 }); o.n++; const h = qHist(q.i); if (h && !ex.has(q.i)) { o.a += h[0]; o.e += h[1]; } });
  return Object.values(porTema).sort((a, b) => b.n - a.n);
}
function qStatsGerais() {
  let a = 0, e = 0, q = 0;
  const ex = qErrIds(); QPFX.forEach(p => Object.entries(QST[p]).forEach(([id, h]) => { if (ex.has(id)) return; a += h[0]; e += h[1]; q++; }));
  return { a, e, q };
}
function qMateriaSelect() {
  const idx = QZ.idx; if (!idx) return '';
  return `<option value="">Todas as matérias</option>${idx.m.map(x => `<option value="${esc(x.m)}" ${QZ.m === x.m ? 'selected' : ''}>${esc(x.m)} (${x.n})</option>`).join('')}`;
}
function qFonteLinha(q) {
  const pre = qPfx(q.i);
  return `${esc(q.h || '')}${q.p ? ` · ${esc(QFONTE[pre] || '')}, p. ${q.p} do PDF` : ''}`;
}
function qH(t) {
  return esc(t || '').replace(/\ue000/g, '<b class="gr">').replace(/\ue001/g, '</b>').replace(/\ue002/g, '<i>').replace(/\ue003/g, '</i>').replace(/\ue004/g, '<sup class="ln">').replace(/\ue005/g, '</sup>').replace(/\ue006/g, '<u>').replace(/\ue007/g, '</u>');
}
function qExpl(q) { return qExpl0(q) + artigosHtml((q.r || ''), q.m, q.a || q.h); }
function qExpl0(q) {
  return (q.gn ? `<div class="hint warn small" style="margin-top:8px"><b>Gabarito e comentário do app, não oficiais.</b> A fonte não traz gabarito oficial para esta questão; a resposta foi resolvida pelo app. Se discordar, marque "Questão com erro" no caderno.</div>` : '')
    + (q.r ? `<div class="small" style="margin-top:8px;line-height:1.5"><b>Por que está certa:</b> <span style="white-space:pre-line">${esc(q.r)}</span></div>` : '')
    + (q.nt ? `<div class="small" style="margin-top:6px;line-height:1.5"><b>Nota do app:</b> ${esc(q.nt)}</div>` : '')
    + (q.ia ? `<div class="small" style="margin-top:8px;line-height:1.5;border-left:3px solid var(--line);padding-left:8px"><b>Comentário da IA:</b> <span style="white-space:pre-line">${esc(q.ia)}</span></div>` : '');
}
function qBloco(q, sel, rev, act) {
  const me = Array.isArray(q.x);
  const alts = me ? q.x.map((t, i) => [i, t, 'ABCDE'[i]]) : [['C', 'Certo', 'C'], ['E', 'Errado', 'E']];
  const cert = q.g;
  return `${q.f === 'ia-compreensao' ? `<div class="hint small" style="margin-bottom:8px;border-left:4px solid var(--accent)"><b>Questão de compreensão feita pela IA</b>, não é questão de banca. Testa se você entendeu a ficha "${esc(q.s)}" e como ela se liga a outros tópicos do edital ANPD.</div>` : ''}${q.ob ? `<div class="hint warn small" style="margin-bottom:8px"><b>Questão desatualizada.</b> ${esc(q.ob)}</div>` : ''}${q.bt ? `<details open class="q-bt"><summary>Texto-base</summary><div>${qH(q.bt)}</div></details>` : ''}<div class="q-enun">${qH(q.e)}</div>
  <div class="small muted" style="margin:6px 0 10px">${esc(q.m)} · ${esc(q.t)}${q.s ? ' · ' + esc(q.s) : ''}${q.b ? ' · ' + esc(q.b) : ''}${q.a ? ' · ' + q.a : ''}</div>
  ${alts.map(([k, t, l]) => { let c = !rev && sel === k ? 'sel' : ''; if (rev) { if (k === cert) c = 'ok'; else if (sel === k) c = 'no'; } return `<div class="alt ${c}" data-tq="q:${QZ.run ? QZ.run.id : ''}:${esc(q.i)}" ${rev ? '' : `data-act="${act}" data-k="${k}" role="button" tabindex="0"`}><b>${l}</b><span>${me ? qH(t) : ''}${me ? '' : esc(t)}</span></div>`; }).join('')}`;
}

RENDER.questoes = () => {
  if (!QZ.idx && !QZ.erro) qIndice();
  if (QZ.view === 'run') return qRun();
  if (QZ.view === 'fim') return qFim();
  const g = qStatsGerais();
  const idx = QZ.idx;
  const L = QZ.achadas;
  const bancas = idx ? [...new Set([...(idx.m || []).flatMap(e => Object.keys(e.b || {})), ...Object.values(QZ.dados).flat().map(q => q.b)].filter(Boolean))].sort() : [];
  const temasDatalist = idx ? [...new Set(idx.t.map(x => x[1]))].sort().map(t => `<option value="${esc(t)}"></option>`).join('') : '';
  const resumo = L ? qResumo(L) : [];
  const total = idx ? idx.m.reduce((s, x) => s + x.n, 0) : 0;
  return `<div class="stack">
  <div class="card stack">
    <div class="row between"><h2>Questões por tema</h2><span class="chip num">${total ? total.toLocaleString('pt-BR') + ' questões' : '…'}</span></div>
    <p class="small ink2" style="margin:0">Digite o tema que quer treinar. A busca ignora acentos e procura no tema, no enunciado e nas alternativas. Exemplos: <i>poder de polícia</i>, <i>crase</i>, <i>legítimo interesse</i>, <i>fluxo de caixa</i>, <i>juros compostos</i>.</p>
    ${QZ.erro ? `<div class="hint warn">${esc(QZ.erro)}</div>` : ''}
    <label class="f">Tema ou palavra-chave<input type="search" id="qz-q" list="qz-tl" value="${esc(QZ.txt)}" placeholder="Ex.: poder de polícia" autocomplete="off"><datalist id="qz-tl">${temasDatalist}</datalist></label>
    ${qSelHtml()}
    ${qBancaChips(bancas)}
    <div class="fields">
      <label class="f">Questões desatualizadas<select id="qz-ob"><option value="">Mostrar com aviso</option><option value="ocultar" ${QZ.obs === 'ocultar' ? 'selected' : ''}>Ocultar desatualizadas</option><option value="gn" ${QZ.obs === 'gn' ? 'selected' : ''}>Ocultar também as de gabarito do app</option></select></label>
      <label class="f">Estilo<select id="qz-t"><option value="">Todos</option><option value="CE" ${QZ.tipo === 'CE' ? 'selected' : ''}>Certo ou Errado</option><option value="ME" ${QZ.tipo === 'ME' ? 'selected' : ''}>Múltipla escolha</option></select></label>
      <label class="f">Situação<select id="qz-s"><option value="">Todas</option><option value="nova" ${QZ.status === 'nova' ? 'selected' : ''}>Ainda não fiz</option><option value="erro" ${QZ.status === 'erro' ? 'selected' : ''}>Errei na última vez</option><option value="acerto" ${QZ.status === 'acerto' ? 'selected' : ''}>Acertei na última vez</option></select></label>
      <label class="f">Quantas praticar<input type="number" id="qz-n" min="1" max="100" value="${QZ.n}"></label>
      <label class="f">Cronômetro<select id="qz-crono"><option value="off" ${QZ.crono === 'off' ? 'selected' : ''}>Desligado</option><option value="livre" ${QZ.crono === 'livre' ? 'selected' : ''}>Mostrar o tempo</option><option value="lim" ${QZ.crono === 'lim' ? 'selected' : ''}>Com meta de tempo por questão</option></select></label>
      <label class="f">Meta por questão (min)<input type="number" id="qz-lim" min="0.5" max="15" step="0.5" value="${QZ.lim || 3}"></label>
      <label class="f">Contagem da nota<select id="qz-nota"><option value="padrao" ${QZ.nota !== 'cebraspe' ? 'selected' : ''}>Padrão (acertos e erros)</option><option value="cebraspe" ${QZ.nota === 'cebraspe' ? 'selected' : ''}>Cebraspe (cada erro anula um acerto)</option></select></label>
      <label class="f">Correção<select id="qz-modo"><option value="imediato" ${QZ.modo === 'imediato' ? 'selected' : ''}>Imediata, a cada questão</option><option value="final" ${QZ.modo === 'final' ? 'selected' : ''}>Só no final</option></select></label>
      <label class="f">Ordem<select id="qz-ord"><option value="relev" ${QZ.ordem === 'relev' ? 'selected' : ''}>Mais relevantes primeiro (sorteio entre iguais)</option><option value="sorteio" ${QZ.ordem === 'sorteio' ? 'selected' : ''}>Sorteio total</option><option value="material" ${QZ.ordem === 'material' ? 'selected' : ''}>Ordem do material</option></select></label>
    </div>
    <div class="row"><button class="btn primary" data-act="qz-busca" ${QZ.carregando ? 'disabled' : ''}>Buscar</button>${L && L.length ? `<button class="btn" data-act="qz-pratica">Praticar ${qPorTopAtivo() ? 'até ' + qTotalPorTop() : Math.min(QZ.n, L.length)} de ${L.length}</button>` : ''}<span class="small muted">${esc(QZ.carregando || QZ.msg)}</span></div>
  </div>
  ${L ? `<div class="card stack"><h3>${L.length.toLocaleString('pt-BR')} questões encontradas</h3>
    ${L.length ? `<div class="small muted">Temas encontrados. Toque para treinar só aquele tema.</div>
    <div class="stack" style="gap:6px">${resumo.slice(0, 14).map((r, i) => `<div class="row between" style="padding:8px 0;border-top:1px solid var(--line)"><div style="min-width:0"><div><b>${esc(r.t)}</b></div><div class="small muted">${esc(r.m)} · ${r.n} questões${(r.a + r.e) ? ` · seu acerto ${pct(r.a, r.a + r.e)}%` : ''}</div></div><button class="btn sm" data-act="qz-tema" data-m="${esc(r.m)}" data-t="${esc(r.t)}">Treinar</button></div>`).join('')}</div>
    ${resumo.length > 14 ? `<span class="small muted">e mais ${resumo.length - 14} temas. Refine a busca para ver outros.</span>` : ''}` : `<div class="empty">Nada encontrado. Tente uma palavra mais curta ou troque a matéria para "Todas".</div>`}</div>` : ''}
  <div class="card stack"><h3>Navegar por matéria e tema</h3>
    ${idx ? idx.m.map(mm => { const ts = idx.t.filter(x => x[0] === mm.m); return `<details><summary>${esc(mm.m)} <span class="muted num">(${mm.n})</span></summary><div class="stack" style="gap:4px;margin-top:6px">${ts.map(x => `<div class="row between" style="padding:6px 0;border-top:1px solid var(--line)"><span class="small">${esc(x[1])} <span class="muted num">(${x[2]})</span></span><button class="btn sm" data-act="qz-tema" data-m="${esc(mm.m)}" data-t="${esc(x[1])}">Treinar</button></div>`).join('')}</div></details>`; }).join('') : '<div class="empty">Carregando índice…</div>'}
  </div>
  <div class="card stack"><h3>Seu desempenho neste banco</h3>
    <div class="grid g3"><div class="card tile"><div class="label">Questões feitas</div><div class="big">${g.q}</div></div><div class="card tile"><div class="label">Acertos</div><div class="big" style="color:var(--good)">${g.a}</div></div><div class="card tile"><div class="label">Aproveitamento</div><div class="big">${pct(g.a, g.a + g.e)}%</div></div></div>
  </div>
  <div class="card stack"><h3>De onde vêm as questões</h3>
    <p class="small ink2" style="margin:0">Cada questão traz enunciado, alternativas e gabarito conferidos com o PDF de origem. O comentário do autor não foi copiado: a fonte mostra o livro e a página do PDF onde está a resolução. O tema segue o capítulo do próprio livro quando ele existe. Nos demais, uma regra por palavras-chave atribui o tema, então pode haver erro de classificação.</p>
    ${Object.entries(QFONTE).map(([k, v]) => `<div class="small">· ${esc(v)}</div>`).join('')}
  </div>
  </div>`;
};
RENDER.questoes_depois = () => { };

function qLeFiltros() {
  const g = id => { const e = $('#' + id); return e ? e.value : ''; };
  QZ.txt = g('qz-q').trim(); QZ.obs = g('qz-ob'); QZ.tipo = g('qz-t'); QZ.status = g('qz-s');
  QZ.n = Math.max(1, Math.min(100, +g('qz-n') || 10)); QZ.modo = g('qz-modo') || 'imediato'; QZ.ordem = g('qz-ord') || 'relev'; QZ.crono = g('qz-crono') || 'off'; QZ.lim = Math.max(.5, +g('qz-lim') || 3); lsSet('qz_crono', { crono: QZ.crono, lim: QZ.lim });
  if (g('qz-nota')) { QZ.nota = g('qz-nota'); lsSet('qz_nota', { nota: QZ.nota }); }
  document.querySelectorAll('#view input[data-tn]').forEach(e => { QZ.tn[e.dataset.tn] = Math.max(0, Math.min(100, Math.round(+e.value) || 0)); });
}
async function qBusca(manter) {
  if (!manter) qLeFiltros(); QZ.msg = '';
  if (!QZ.idx) { await qIndice(); if (!QZ.idx) return; }
  qNormSel();
  const slugs = QZ.ms.length ? QZ.idx.m.filter(x => QZ.ms.includes(x.m)).map(x => x.s) : QZ.idx.m.map(x => x.s);
  const ok = await qCarrega(slugs); if (!ok) { render(); return; }
  QZ.achadas = qFiltra();
  if (!QZ.achadas.length && QZ.bancas && QZ.bancas.length) { const bs = QZ.bancas; QZ.bancas = []; const n = qFiltra().length; QZ.bancas = bs; if (n) QZ.msg = `Nenhuma questão de ${bs.join(', ')} nesta busca. Há ${n} de outras bancas: toque em "Todas" nas bancas.`; }
  render();
}
function qEmbaralhaBlocos(a) { const B = []; a.forEach(q => { const u = B[B.length - 1]; if (u && q.bt && q.m === 'Língua Portuguesa' && u[0].bt === q.bt) u.push(q); else B.push([q]); }); return qEmbaralha(B).flat(); }
function qEmbaralha(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; }
// Grupos de seleção por tópico: cada tópico marcado vira um grupo; matéria marcada sem tópico vira o grupo 'matéria||*'.
function qGrupos() {
  qNormSel(); const G = QZ.ts.slice(); const mt = new Set(QZ.ts.map(k => k.split('||')[0]).filter(Boolean));
  if (!QZ.ts.some(k => k.startsWith('||'))) QZ.ms.forEach(m => { if (!mt.has(m)) G.push(m + '||*'); });
  return G;
}
const qNoGrupo = (q, k) => k.startsWith('||') ? q.t === k.slice(2) : k.endsWith('||*') ? q.m === k.slice(0, -3) : (q.m + '||' + q.t) === k;
function qPorTopAtivo() { return QZ.porTop && qGrupos().length > 0; }
function qTotalPorTop() { return qGrupos().reduce((s, k) => s + (QZ.tn[k] === undefined ? 5 : QZ.tn[k]), 0); }
function qOrdena(qs) {
  if (QZ.ordem === 'sorteio') return qEmbaralha(qs);
  if (QZ.ordem === 'relev') { const g = {}; qs.forEach(q => { (g[q._s || 0] = g[q._s || 0] || []).push(q); }); return Object.keys(g).map(Number).sort((a, b) => b - a).flatMap(k => qEmbaralha(g[k])); }
  if (QZ.ordem === 'material') return qs.slice().sort((a, b) => (a.f === b.f ? a.p - b.p : 0));
  return qs;
}
// Português: questões que dividem o mesmo texto-base vêm juntas (2 a 4 por texto), sem exigir o texto inteiro no lote.
function qPega(ord, n) {
  const out = [], usados = new Set(), porBt = {}, adiadas = [];
  ord.forEach(q => { if (q.bt && q.m === 'Língua Portuguesa') (porBt[q.bt] = porBt[q.bt] || []).push(q); });
  const max = Math.max(2, Math.min(4, Math.ceil(n / 3)));
  for (const q of ord) {
    if (out.length >= n) break; if (usados.has(q.i)) continue;
    const irm = q.bt && q.m === 'Língua Portuguesa' ? porBt[q.bt].filter(x => !usados.has(x.i)) : [q];
    const lev = irm.slice(0, Math.min(max, n - out.length));
    if (lev.length === 1 && irm.length > 1) { adiadas.push(q); continue; } // não quebra um texto em 1 questão se houver avulsa para a vaga
    if (!lev.includes(q)) { lev.pop(); lev.unshift(q); }
    lev.sort((a, b) => (a.p || 0) - (b.p || 0) || String(a.i).localeCompare(String(b.i), 'pt', { numeric: true }));
    lev.forEach(x => { usados.add(x.i); out.push(x); });
  }
  for (const q of adiadas) { if (out.length >= n) break; if (!usados.has(q.i)) { usados.add(q.i); out.push(q); } }
  return out;
}
function qPratica(lista) {
  let qs = lista || QZ.achadas || [];
  if (!qs.length) return;
  if (!lista) {
    if (qPorTopAtivo()) {
      const usados = new Set(); let out = [];
      qGrupos().forEach(k => { const n = QZ.tn[k] === undefined ? 5 : QZ.tn[k]; if (!n) return; const L = qPega(qOrdena(qs.filter(q => qNoGrupo(q, k) && !usados.has(q.i))), n); L.forEach(q => usados.add(q.i)); out = out.concat(L); });
      qs = QZ.ordem === 'sorteio' ? qEmbaralhaBlocos(out) : out;
      if (!qs.length) { QZ.msg = 'Nenhuma questão nos tópicos com quantidade maior que zero.'; render(); return; }
    } else qs = qPega(qOrdena(qs), QZ.n);
  }
  QZ.run = { id: Date.now().toString(36), qs, i: 0, resp: {}, t0: Date.now(), modo: QZ.modo, travada: {}, nota: QZ.nota || 'padrao', crono: QZ.crono || 'off', lim: (QZ.lim || 3) * 60, tq: Date.now(), acc: {}, sec: {} };
  QZ.view = 'run'; render();
}
function qRun() {
  const r = QZ.run, q = r.qs[r.i], sel = r.resp[q.i], rev = r.modo === 'imediato' && sel !== undefined;
  const ok = sel !== undefined && sel === q.g;
  return `<div class="stack"><div class="card stack">
    <div class="row between"><b class="num">Questão ${r.i + 1} de ${r.qs.length}${r.nota === 'cebraspe' && r.modo === 'imediato' ? ` <span class="chip num" title="Nota Cebraspe parcial: cada erro anula um acerto">líquida ${qNotaCeb(r.qs, r.resp, Object.assign({}, r.ne || {}, r.ex || {})).liq}</span>` : ''}</b>${r.crono !== 'off' ? `<span class="chip num" id="qz-clock">${qClockTxt()}</span>` : ''}<button class="btn sm ghost" data-act="qz-sai">Encerrar</button></div>
    ${qBloco(q, sel, rev, 'qz-resp')}
    ${rev ? `<div class="hint ${ok ? '' : 'warn'}"><b>${ok ? 'Certo.' : 'Errado.'}</b> Gabarito: ${Array.isArray(q.x) ? 'ABCDE'[q.g] : (q.g === 'C' ? 'Certo' : 'Errado')}.${qExpl(q)}<div class="small muted" style="margin-top:6px">Fonte: ${qFonteLinha(q)}. <button class="btn sm ghost" data-act="qz-susp" data-qi="${esc(q.i)}">Gabarito parece errado? Ocultar esta questão</button></div></div>${cdPainelResp(q, sel, ok)}` : ''}
    ${sel === undefined ? (r.ex && r.ex[q.i] ? `<div class="hint small">Questão ocultada por defeito. Não conta como em branco. <button class="btn sm ghost" data-act="qz-def-des">Desfazer</button></div>` : r.ne && r.ne[q.i] ? `<div class="hint small">Marcada como <b>tópico ainda não estudado</b> (${esc(q.t)}). Não conta como em branco. <button class="btn sm ghost" data-act="qz-ne-des">Desfazer</button></div>` : `<div class="row"><button class="btn sm ghost" data-act="qz-ne" title="Pula esta questão sem contar como em branco e tira o tópico das próximas buscas até você desmarcar">Tópico ainda não estudado: pular</button><button class="btn sm ghost" data-act="qz-def" title="Texto, alternativas ou enunciado faltando: oculta a questão das próximas buscas e pula sem contar como em branco">Questão com defeito: ocultar</button></div>`) : ''}
    <div class="row"><button class="btn" data-act="qz-ant" ${r.i === 0 ? 'disabled' : ''}>Anterior</button>${r.i === r.qs.length - 1 ? '<button class="btn primary" data-act="qz-fim">Finalizar</button>' : '<button class="btn primary" data-act="qz-prox">Próxima</button>'}</div>
    <div class="dots">${r.qs.map((x, k) => `<button data-act="qz-vai" data-k="${k}" class="${k === r.i ? 'cur' : ''} ${r.resp[x.i] !== undefined ? 'done' : ''}" ${((r.ne && r.ne[x.i]) || (r.ex && r.ex[x.i])) && r.resp[x.i] === undefined ? 'style="opacity:.4"' : ''}>${k + 1}</button>`).join('')}</div>
  </div></div>`;
}
// Nota no padrão Cebraspe: em Certo/Errado cada erro anula um acerto; branco vale zero. Múltipla escolha: +1 por acerto, sem desconto.
function qNotaCeb(qs, resp, ne) {
  let liq = 0, max = 0, ceA = 0, ceE = 0, ceB = 0;
  qs.forEach(q => { if (ne && ne[q.i] && resp[q.i] === undefined) return; max++; const r = resp[q.i]; const ce = !Array.isArray(q.x);
    if (r === undefined) { if (ce) ceB++; return; } if (r === q.g) { liq++; if (ce) ceA++; } else if (ce) { liq--; ceE++; } });
  return { liq, max, ceA, ceE, ceB };
}
function qFim() {
  const f = QZ.fim; const certas = f.qs.filter(q => f.resp[q.i] === q.g), erradas = f.qs.filter(q => f.resp[q.i] !== undefined && f.resp[q.i] !== q.g), ne = f.ne || {}, nes = f.qs.filter(q => f.resp[q.i] === undefined && ne[q.i]), br = f.qs.filter(q => f.resp[q.i] === undefined && !ne[q.i]);
  const porTema = {};
  f.qs.forEach(q => { if (ne[q.i] && f.resp[q.i] === undefined) return; const o = porTema[q.t] || (porTema[q.t] = { n: 0, a: 0 }); o.n++; if (f.resp[q.i] === q.g) o.a++; });
  return `<div class="stack">
  <div class="grid g4">
    <div class="card tile"><div class="label">Acertos</div><div class="big" style="color:var(--good)">${certas.length}</div></div>
    <div class="card tile"><div class="label">Erros</div><div class="big" style="color:var(--bad)">${erradas.length}</div></div>
    <div class="card tile"><div class="label">Em branco</div><div class="big">${br.length}</div>${nes.length ? `<div class="sub">+ ${nes.length} puladas (tópico não estudado ou questão com defeito)</div>` : ''}</div>
    ${f.nota === 'cebraspe' ? (() => { const c = qNotaCeb(f.qs, f.resp, ne); return `<div class="card tile"><div class="label">Nota Cebraspe</div><div class="big" style="color:${c.liq < 0 ? 'var(--bad)' : 'inherit'}">${c.liq}</div><div class="sub">de ${c.max} possíveis (${pct(Math.max(0, c.liq), c.max)}%) · bruto ${pct(certas.length, certas.length + erradas.length)}% · tempo ${fmtMin(Math.round(f.seg / 60))}</div></div>`; })() : `<div class="card tile"><div class="label">Aproveitamento</div><div class="big">${pct(certas.length, certas.length + erradas.length)}%</div><div class="sub">tempo ${fmtMin(Math.round(f.seg / 60))}</div></div>`}${qTempoResumo(f)}
  </div>
  ${f.nota === 'cebraspe' ? (() => { const c = qNotaCeb(f.qs, f.resp, ne); return `<div class="hint small">Correção Cebraspe: ${c.ceA} certas − ${c.ceE} erradas em Certo/Errado${c.ceB ? `, ${c.ceB} em branco (valem zero)` : ''}. ${c.ceE > c.ceA ? 'Com essa taxa de erro, deixar em branco as que você não domina teria dado nota maior.' : c.ceE && c.ceA ? 'Marcar um item com menos de 50% de certeza tende a tirar ponto: chute só com bom palpite.' : ''} Nas de múltipla escolha, cada acerto vale 1 e o erro não desconta.</div>`; })() : ''}
  <div class="card"><h3>Por tema</h3>${Object.entries(porTema).map(([t, v]) => `<div class="hbar"><span>${esc(t)}</span><div class="bar"><i style="width:${pct(v.a, v.n)}%"></i></div><span class="num">${v.a}/${v.n}</span></div>`).join('')}</div>
  <div class="row"><button class="btn primary" data-act="qz-regfim">Registrar no histórico</button>${erradas.length + br.length ? `<button class="btn" data-act="qz-refaz">Refazer erradas e em branco (${erradas.length + br.length})</button>` : ''}<button class="btn" data-act="qz-volta">Nova busca</button></div>
  ${(erradas.concat(br)).map(q => { const sel = f.resp[q.i]; return `<div class="card stack"><div class="row between"><span class="chip ${sel === undefined ? 'warn' : 'bad'}">${sel === undefined ? 'em branco' : 'errada'}</span></div>${qBloco(q, sel, true, '')}${qExpl(q)}<div class="small muted">Fonte: ${qFonteLinha(q)}.</div>${sel === undefined ? '' : cdPainelResp(q, sel, false)}</div>`; }).join('')}
  </div>`;
}
function qGrava(q, resp) {
  const p = qPfx(q.i), h = (QST[p] || (QST[p] = {}))[q.i] || [0, 0, 0, 0], ok = resp === q.g;
  QST[p][q.i] = [h[0] + (ok ? 1 : 0), h[1] + (ok ? 0 : 1), ok ? 1 : 0, Math.floor(Date.now() / 86400000)];
  save('qs_' + p);
  if (!ok) cdDeBanco(q, resp, 'erro');
}
// banca: várias ao mesmo tempo; o padrão segue o concurso ativo (ANPD → CEBRASPE; TJSP → VUNESP)
function qBancaPadrao() {
  const c = P.ativo || ''; if (QZ.bancas && QZ.bconc === c) return;
  QZ.bconc = c; QZ.bancas = c === 'anpd' ? ['CEBRASPE'] : c === 'tjsp' ? ['VUNESP'] : [];
}
function qBancaChips(bancas) {
  qBancaPadrao(); if (!bancas.length) return '';
  // contagem pelo índice (todas as matérias, carregadas ou não), restrita às matérias marcadas; sem índice, usa o que está carregado
  const n = {}, im = QZ.idx && QZ.idx.m && QZ.idx.m.every(e => e.b) ? QZ.idx.m : null;
  if (im) { const ms = new Set(QZ.ms || []); im.filter(e => !ms.size || ms.has(e.m)).forEach(e => Object.entries(e.b).forEach(([b, k]) => { n[b] = (n[b] || 0) + k; })); }
  else Object.values(QZ.dados).flat().forEach(q => { if (!q.sem) { const b = q.b || '—'; n[b] = (n[b] || 0) + 1; } });
  const ord = Object.keys(n).sort((a, b) => n[b] - n[a]), top = ord.filter(b => n[b] >= 20 || QZ.bancas.includes(b)), resto = ord.filter(b => !top.includes(b));
  const ch = b => `<button class="chip ${QZ.bancas.includes(b) ? 'on' : ''}" data-act="qz-bt" data-b="${esc(b)}" style="cursor:pointer">${b === '—' ? 'sem banca' : esc(b)} <span class="muted num">${n[b]}</span></button>`;
  const pad = P.ativo === 'anpd' ? 'CEBRASPE' : P.ativo === 'tjsp' ? 'VUNESP' : '';
  return `<div><div class="label">Banca${QZ.bancas.length ? ' · ' + QZ.bancas.length + ' selecionada(s)' : ' · todas'}${pad ? ` <span class="muted">(padrão do concurso: ${pad})</span>` : ''}</div>
    <div class="row" style="gap:6px;margin-top:6px"><button class="chip ${QZ.bancas.length ? '' : 'on'}" data-act="qz-bt" data-b="" style="cursor:pointer">Todas</button>${top.map(ch).join('')}${resto.length ? `<details style="display:inline"><summary class="small muted" style="cursor:pointer">+${resto.length} outras</summary><div class="row" style="gap:6px;margin-top:6px">${resto.map(ch).join('')}</div></details>` : ''}</div>
    ${QZ.bancas.length === 1 && (n[QZ.bancas[0]] || 0) < 600 ? `<p class="small muted" style="margin:6px 0 0">Há poucas questões de ${esc(QZ.bancas[0])} nas matérias carregadas (${n[QZ.bancas[0]] || 0}). Para volume, some outra banca de estilo parecido.</p>` : ''}</div>`;
}
function qPorTopHtml() {
  const G = QZ.idx ? qGrupos() : []; if (!G.length) return '';
  const nome = k => k.endsWith('||*') ? k.slice(0, -3) + ' (matéria inteira)' : k.startsWith('||') ? k.slice(2) + ' (qualquer matéria)' : k.split('||')[1] + ' · ' + k.split('||')[0];
  const disp = k => { if (!QZ.achadas) return ''; const n = QZ.achadas.filter(q => qNoGrupo(q, k)).length; return ` <span class="muted num">de ${n}</span>`; };
  return `<div class="card" style="background:var(--paper);margin-top:8px;padding:10px"><label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" data-act="qz-portop" ${QZ.porTop ? 'checked' : ''}><b class="small">Escolher quantas questões de cada tópico</b></label>
    ${QZ.porTop ? `<div class="stack" style="gap:6px;margin-top:8px">${G.map(k => `<div class="row between" style="gap:8px"><span class="small" style="min-width:0">${esc(nome(k))}${disp(k)}</span><input type="number" data-tn="${esc(k)}" min="0" max="100" value="${QZ.tn[k] === undefined ? 5 : QZ.tn[k]}" style="width:80px"></div>`).join('')}<div class="small muted">Total: <b class="num" id="qz-tn-tot">${qTotalPorTop()}</b> questões. Isso substitui o campo "Quantas praticar". Use 0 para pular um tópico.</div></div>` : '<div class="small muted" style="margin-top:4px">Desligado: o total de "Quantas praticar" é sorteado entre todos os tópicos marcados.</div>'}</div>`;
}
function qSelHtml() {
  const idx = QZ.idx; if (!idx) return ''; qNormSel();
  const chM = x => `<button class="chip ${QZ.ms.includes(x.m) ? 'on' : ''}" data-act="qz-msel" data-m="${esc(x.m)}" style="cursor:pointer">${esc(x.m)} <span class="muted num">${x.n}</span></button>`;
  const ne = new Set(qNE());
  const tops = QZ.ms.length ? idx.t.filter(x => QZ.ms.includes(x[0])) : [];
  const avulsos = QZ.ts.filter(k => k.startsWith('||') || !QZ.ms.includes(k.split('||')[0]));
  const chT = (m, t, n) => { const k = m + '||' + t; return `<button class="chip ${QZ.ts.includes(k) ? 'on' : ''}" data-act="qz-tsel" data-k="${esc(k)}" style="cursor:pointer${ne.has(k) ? ';opacity:.6' : ''}">${esc(t)} <span class="muted num">${n}</span>${ne.has(k) ? ' <span class="muted">(não estudado)</span>' : ''}</button>`; };
  const porM = QZ.ms.map(m => { const L = tops.filter(x => x[0] === m).sort((a, b) => a[1].localeCompare(b[1], 'pt')); return L.length ? `<div class="small muted" style="margin-top:6px">${esc(m)}</div><div class="row" style="gap:6px;margin-top:4px">${L.map(x => chT(x[0], x[1], x[2])).join('')}</div>` : ''; }).join('');
  return `<div><div class="label">Matérias${QZ.ms.length ? ' · ' + QZ.ms.length + ' selecionada(s)' : ' · todas'}</div>
    <div class="row" style="gap:6px;margin-top:6px"><button class="chip ${QZ.ms.length ? '' : 'on'}" data-act="qz-msel" data-m="" style="cursor:pointer">Todas</button>${idx.m.map(chM).join('')}</div></div>
  <div><div class="row between"><div class="label">Tópicos${QZ.ts.length ? ' · ' + QZ.ts.length + ' selecionado(s)' : ' · todos'}</div>${QZ.ms.length ? `<button class="btn sm ghost" data-act="qz-toptog">${QZ.verTop ? 'Esconder lista' : 'Escolher tópicos'}</button>` : ''}</div>
    ${!QZ.ms.length ? '<p class="small muted" style="margin:4px 0 0">Selecione uma ou mais matérias para escolher os tópicos.</p>' : ''}
    ${avulsos.length ? `<div class="row" style="gap:6px;margin-top:6px">${avulsos.map(k => `<button class="chip on" data-act="qz-tsel" data-k="${esc(k)}" style="cursor:pointer">${esc(k.split('||')[1])} ✕</button>`).join('')}</div>` : ''}
    ${QZ.ms.length && QZ.verTop ? `<div class="row" style="gap:6px;margin-top:6px"><button class="chip ${QZ.ts.length ? '' : 'on'}" data-act="qz-tsel" data-k="" style="cursor:pointer">Todos os tópicos</button></div>${porM}` : ''}
    ${qPorTopHtml()}
    ${ne.size ? `<details style="margin-top:6px"><summary class="small muted" style="cursor:pointer">${ne.size} tópico(s) marcados como "ainda não estudado" ${QZ.verNE ? '(incluídos nesta busca)' : '(fora das buscas sem tópico escolhido)'}</summary><div class="row" style="gap:6px;margin-top:6px">${[...ne].map(k => `<button class="chip" data-act="qz-ne-rm" data-k="${esc(k)}" style="cursor:pointer" title="Já estudei: volta para as buscas">${esc(k.replace('||', ' · '))} ✕</button>`).join('')}</div><button class="btn sm ghost" data-act="qz-ne-ver" style="margin-top:6px">${QZ.verNE ? 'Voltar a ocultar' : 'Incluir mesmo assim nesta busca'}</button><p class="small muted" style="margin:4px 0 0">Toque num tópico quando já o tiver estudado. Se você escolher o tópico na lista acima, ele aparece normalmente.</p></details>` : ''}</div>`;
}
function qFinaliza() {
  const r = QZ.run;
  if (r.modo === 'final') r.qs.forEach(q => { if (r.resp[q.i] !== undefined) qGrava(q, r.resp[q.i]); });
  qAcumula(); QZ.fim = { nota: r.nota, qs: r.qs, resp: r.resp, ne: Object.assign({}, r.ne || {}, r.ex || {}), ex: r.ex || {}, seg: Math.round((Date.now() - r.t0) / 1000), sec: Object.assign({}, r.acc), crono: r.crono, lim: r.lim };
  QZ.view = 'fim'; render();
}
const A_QZ = {
  'qz-busca': () => { qBusca(); },
  'qz-bt': el => { qLeFiltros(); qBancaPadrao(); const b = el.dataset.b; if (!b) QZ.bancas = []; else { const i = QZ.bancas.indexOf(b); if (i >= 0) QZ.bancas.splice(i, 1); else QZ.bancas.push(b); } if (QZ.achadas) qBusca(); else render(); },
  'qz-tema': (el) => { qLeFiltros(); QZ.m = el.dataset.m; QZ.tema = el.dataset.t; QZ.txt = ''; qBusca(true).then(() => { if (QZ.achadas && QZ.achadas.length) qPratica(); }); },
  'qz-tema-x': () => { QZ.ts = []; qBusca(); },
  'qz-msel': el => { qLeFiltros(); qNormSel(); const m = el.dataset.m; if (!m) { QZ.ms = []; QZ.ts = []; } else { const i = QZ.ms.indexOf(m); if (i >= 0) { QZ.ms.splice(i, 1); QZ.ts = QZ.ts.filter(k => !k.startsWith(m + '||')); } else QZ.ms.push(m); } QZ.verTop = QZ.ms.length > 0; QZ.achadas = null; render(); },
  'qz-portop': el => { qLeFiltros(); QZ.porTop = !!el.checked; render(); },
  'qz-tsel': el => { qLeFiltros(); qNormSel(); const k = el.dataset.k; if (!k) QZ.ts = []; else { const i = QZ.ts.indexOf(k); if (i >= 0) QZ.ts.splice(i, 1); else QZ.ts.push(k); } QZ.achadas = null; render(); },
  'qz-toptog': () => { qLeFiltros(); QZ.verTop = !QZ.verTop; render(); },
  'qz-ne-rm': el => { const k = el.dataset.k; P.qne = qNE().filter(x => x !== k); save('plano'); QZ.achadas = null; render(); },
  'qz-ne-ver': () => { QZ.verNE = !QZ.verNE; QZ.achadas = null; render(); },
  'qz-ne': () => { const r = QZ.run, q = r.qs[r.i]; if (!q || r.resp[q.i] !== undefined) return; r.ne = r.ne || {}; r.ne[q.i] = 1; const k = q.m + '||' + q.t; if (!qNE().includes(k)) { P.qne.push(k); save('plano'); } qAcumula && qAcumula(); if (r.i < r.qs.length - 1) { r.i++; render(); window.scrollTo(0, 0); } else qFinaliza(); },
  'qz-def': () => { const r = QZ.run, q = r.qs[r.i]; if (!q || r.resp[q.i] !== undefined) return; r.ex = r.ex || {}; r.ex[q.i] = 1; P.qsusp = P.qsusp || []; if (!P.qsusp.includes(q.i)) P.qsusp.push(q.i); save('plano'); qAcumula(); toast('Questão ocultada das próximas buscas.', 'azul'); if (r.i < r.qs.length - 1) { r.i++; render(); window.scrollTo(0, 0); } else qFinaliza(); },
  'qz-def-des': () => { const r = QZ.run, q = r.qs[r.i]; if (r.ex) delete r.ex[q.i]; P.qsusp = (P.qsusp || []).filter(x => x !== q.i); save('plano'); render(); },
  'qz-ne-des': () => { const r = QZ.run, q = r.qs[r.i]; if (r.ne) delete r.ne[q.i]; render(); },
  'qz-pratica': () => { qLeFiltros(); QZ.achadas = qFiltra(); qPratica(); },
  'qz-resp': (el) => {
    const r = QZ.run, q = r.qs[r.i], k = el.dataset.k, v = Array.isArray(q.x) ? +k : k;
    if (r.modo === 'imediato') { if (r.resp[q.i] !== undefined) return; r.resp[q.i] = v; qGrava(q, v); }
    else r.resp[q.i] = v;
    render();
  },
  'qz-prox': () => { QZ.run.i = Math.min(QZ.run.qs.length - 1, QZ.run.i + 1); render(); window.scrollTo(0, 0); $('#view').scrollTop = 0; },
  'qz-ant': () => { QZ.run.i = Math.max(0, QZ.run.i - 1); render(); },
  'qz-vai': (el) => { QZ.run.i = +el.dataset.k; render(); },
  'qz-fim': () => qFinaliza(),
  'qz-sai': () => qFinaliza(),
  'qz-volta': () => { QZ.view = 'home'; QZ.achadas = null; render(); },
  'qz-refaz': () => { const f = QZ.fim, ne = f.ne || {}; qPratica(f.qs.filter(q => f.resp[q.i] !== q.g && !(ne[q.i] && f.resp[q.i] === undefined))); },
  'qz-regfim': () => {
    const f = QZ.fim, ac = f.qs.filter(q => f.resp[q.i] === q.g).length, er = f.qs.filter(q => f.resp[q.i] !== undefined && f.resp[q.i] !== q.g).length;
    const cnt = {}; f.qs.forEach(q => { cnt[q.m] = (cnt[q.m] || 0) + 1; }); const m = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0];
    const tc = {}; f.qs.forEach(q => { tc[q.t] = (tc[q.t] || 0) + 1; }); const t = Object.entries(tc).sort((a, b) => b[1] - a[1])[0][0];
    abrirRegistro({ cat: 'Questões', disc: QDISC(m), min: Math.max(1, Math.round(f.seg / 60)), topico: t, ac, er, material: 'Banco de questões do app' });
  }
};
/* ================= ações ================= */
const A = {
  'modal-x': () => fecharModal(),
  'reg': (el) => abrirRegistro({ id: el.dataset.id, disc: el.dataset.disc, bloco: el.dataset.bloco }),
  'reg-salva': () => salvarRegistro(),
  'reg-del': () => { const sid = $('#modal-box [data-sid]').dataset.sid; SES = SES.filter(s => s.id !== sid); save('sessoes'); fecharModal(); render(); },
  'rv-rm': (el) => { RV.splice(+el.dataset.k, 1); refreshChips(); },
  'rv-add': () => { const n = Math.round(+$('#rv-novo').value); if (n > 0 && !RV.includes(n)) RV.push(n); refreshChips(); },
  't-inicia': (el) => iniciarTimer(el.dataset.disc, el.dataset.bloco),
  't-pausa': () => { if (T.run) { T.acc += Date.now() - T.t0; T.run = false; } else { T.t0 = Date.now(); T.run = true; } saveT(); renderTimer(); },
  't-para': () => { const ms = tMs(); const pre = { disc: T.disc, bloco: T.bloco, min: Math.max(1, Math.round(ms / 60000)) }; T = { on: false, run: false, t0: 0, acc: 0, disc: '', bloco: '' }; saveT(); renderTimer(); abrirRegistro(pre); },
  't-cancela': () => { T = { on: false, run: false, t0: 0, acc: 0, disc: '', bloco: '' }; saveT(); renderTimer(); },
  /* plano */
  'bloco-add': () => { P.ciclo.blocos.push({ id: uid('b'), disc: P.disciplinas[0].id, foco: 'Novo bloco', min: 90 }); save('plano'); render(); },
  'bloco-sobe': (el) => { const i = +el.dataset.i, b = P.ciclo.blocos; [b[i - 1], b[i]] = [b[i], b[i - 1]]; save('plano'); render(); },
  'bloco-desce': (el) => { const i = +el.dataset.i, b = P.ciclo.blocos; [b[i + 1], b[i]] = [b[i], b[i + 1]]; save('plano'); render(); },
  'bloco-dup': (el) => { const i = +el.dataset.i; const b = clone(P.ciclo.blocos[i]); b.id = uid('b'); P.ciclo.blocos.splice(i + 1, 0, b); save('plano'); render(); },
  'bloco-rm': (el) => { P.ciclo.blocos.splice(+el.dataset.i, 1); save('plano'); render(); },
  'ciclo-recomeca': (el) => { if (el.dataset.ok !== '1') { el.dataset.ok = '1'; el.textContent = 'Confirmar: zera o progresso'; return; } P.ciclo.numero++; save('plano'); render(); },
  'gerar': (el) => gerarCiclo(el),
  'fase-aplica': (el) => { const f = P.fases.find(x => x.id === el.dataset.id); if (!f) return; P.ciclo.blocos = comIds(f.blocos); P.ciclo.numero++; P.ciclo.faseAplicada = f.id; save('plano'); render(); },
  'top-add': (el) => { TOPEN[+el.dataset.i] = true; const i = +el.dataset.i, inp = $('#nt-' + i); const n = inp.value.trim(); if (!n) return; const d = P.disciplinas[i]; d.topicos.push({ id: d.id + '-' + uid('t'), nome: n, feito: false }); save('plano'); render(); },
  'top-rm': (el) => { TOPEN[+el.dataset.i] = true; P.disciplinas[+el.dataset.i].topicos.splice(+el.dataset.j, 1); save('plano'); render(); },
  'top-sobe': (el) => { const i = +el.dataset.i, j = +el.dataset.j, t = P.disciplinas[i].topicos; TOPEN[i] = true; if (j > 0) { [t[j - 1], t[j]] = [t[j], t[j - 1]]; save('plano'); render(); } },
  'top-desce': (el) => { const i = +el.dataset.i, j = +el.dataset.j, t = P.disciplinas[i].topicos; TOPEN[i] = true; if (j < t.length - 1) { [t[j + 1], t[j]] = [t[j], t[j + 1]]; save('plano'); render(); } },
  'top-lista': (el) => {
    const i = +el.dataset.i, d = P.disciplinas[i]; TOPEN[i] = true;
    const nomes = limpaPlaylist($('#nl-' + i).value); if (!nomes.length) return;
    const modo = ($('#nlm-' + i) || {}).value || 'frente';
    const usados = new Set(), novos = [];
    nomes.forEach(n => { const k = norm(n); if (usados.has(k)) return; usados.add(k); const ex = d.topicos.find(t => norm(t.nome) === k); novos.push(ex ? ex : { id: d.id + '-' + uid('t'), nome: n, feito: false, prio: 'certo', pl: true }); });
    if (modo === 'frente') d.topicos.forEach(t => { if (!novos.includes(t)) novos.push(t); });
    d.topicos = novos; save('plano'); render();
  },
  'top-visto': (el) => { const d = discById(el.dataset.disc); const tp = d && d.topicos.find(x => x.id === el.dataset.id); if (tp) { tp.feito = true; save('plano'); render(); } },

  'disc-add': () => { const n = $('#nd-nome').value.trim(); if (!n) return; P.disciplinas.splice(Math.max(0, P.disciplinas.findIndex(d => d.id === 'rev')), 0, { id: uid('d'), nome: n, cor: proximaCor(), imp: 1.5, conh: 1.5, topicos: [] }); save('plano'); render(); },
  'disc-rm': (el) => { const i = +el.dataset.i; if (el.dataset.ok !== '1') { el.dataset.ok = '1'; el.textContent = 'Confirmar remoção'; return; } const d = P.disciplinas[i]; P.ciclo.blocos = P.ciclo.blocos.filter(b => b.disc !== d.id); P.disciplinas.splice(i, 1); save('plano'); render(); },
  'dia-toggle': (el) => { const d = +el.dataset.d, a = P.cfg.diasEstudo || []; P.cfg.diasEstudo = a.includes(d) ? a.filter(x => x !== d) : a.concat(d); save('plano'); render(); },
  'rev-rm': (el) => { P.cfg.rev.splice(+el.dataset.k, 1); save('plano'); render(); },
  'rev-add': () => { const n = Math.round(+$('#rev-novo').value); if (n > 0 && !P.cfg.rev.includes(n)) { P.cfg.rev.push(n); P.cfg.rev.sort((a, b) => a - b); save('plano'); render(); } },
  /* revisões */
  'rev-ok': (el) => revAcao(el, 'ok'), 'rev-duvida': (el) => revAcao(el, 'duvida'), 'rev-adia': (el) => revAcao(el, 'adia'),
  /* backup */
  'bk-copia': async (el) => { const j = JSON.stringify(backupObj()); try { await navigator.clipboard.writeText(j); el.textContent = 'Copiado'; } catch (e) { $('#bk-area').innerHTML = `<textarea readonly onclick="this.select()" style="margin-top:8px">${esc(j)}</textarea><p class="small muted">Não consegui copiar sozinho. Selecione o texto acima e copie.</p>`; } },
  'bk-mostra': () => { $('#bk-area').innerHTML = `<textarea id="bk-txt" placeholder="Cole aqui o backup" style="margin-top:8px"></textarea><div class="row" style="margin-top:8px"><button class="btn primary" data-act="bk-rest">Restaurar</button><span class="small muted" id="bk-msg"></span></div>`; },
  'bk-rest': () => { try { const o = JSON.parse($('#bk-txt').value); if (!o.plano || !Array.isArray(o.sessoes)) throw new Error('formato'); APPLY.plano(o.plano); APPLY.sessoes({ lista: o.sessoes }); if (o.simulados) APPLY.simulados(o.simulados); if (o.banco) APPLY.banco({ lista: o.banco }); if (o.discursiva) APPLY.discursiva(o.discursiva); if (o.caderno) APPLY.caderno(o.caderno); if (o.qstat) QPFX.forEach(p => { if (o.qstat[p]) QST[p] = o.qstat[p]; }); Object.keys(DOCS).forEach(save); render(); } catch (e) { $('#bk-msg').textContent = 'Backup inválido. Cole o texto inteiro gerado por "Copiar backup".'; } },
  /* edital */
  'ed-add': (el) => { const k = el.dataset.k; const E = P.edital; const novo = { marcos: { id: uid('m'), nome: 'Novo evento', data: '', conf: false, fonte: '' }, etapas: { id: uid('e'), nome: 'Nova etapa', carater: '', nota: '', obs: '' }, disciplinas: { id: uid('x'), nome: '', q: '', peso: '', conteudo: '' } }[k]; E[k].push(novo); save('plano'); render(); },
  'ed-rm': (el) => { P.edital[el.dataset.k].splice(+el.dataset.i, 1); save('plano'); render(); },
  'ed-disc-plano': () => { P.disciplinas.filter(d => d.id !== 'rev').forEach(d => { if (!P.edital.disciplinas.some(x => norm(x.nome) === norm(d.nome))) P.edital.disciplinas.push({ id: uid('x'), nome: d.nome, q: '', peso: '', conteudo: d.topicos.map(t => t.nome).join('\n') }); }); save('plano'); render(); },
  'ed-aplica': () => aplicarEdital(),
  /* simulados */
  'sim-start': () => {
    const cfg = { discs: $$('.sm-d').filter(c => c.checked).map(c => c.value), tipo: $('#sm-tipo').value, orig: $('#sm-orig').value };
    const el = elegiveis(cfg); const n = Math.min(+$('#sm-n').value || 10, el.length);
    if (!el.length) { SU.msg = 'Nenhuma questão com esses filtros.'; render(); return; }
    SU.msg = ''; const emb = el.slice().sort(() => Math.random() - .5).slice(0, n);
    iniciarSim(emb, +$('#sm-t').value || 0, $('#sm-modo').value, $('#sm-reg').checked);
  },
  'sim-ans': (el) => { const r = SU.run, q = r.qs[r.i]; r.resp[q.id] = (r.resp[q.id] === el.dataset.l) ? '' : el.dataset.l; render(); },
  'sim-limpa': () => { const r = SU.run; delete r.resp[r.qs[r.i].id]; render(); },
  'sim-ant': () => { SU.run.i = Math.max(0, SU.run.i - 1); render(); },
  'sim-prox': () => { SU.run.i = Math.min(SU.run.qs.length - 1, SU.run.i + 1); render(); },
  'sim-vai': (el) => { SU.run.i = +el.dataset.k; render(); },
  'sim-fim': () => finalizarSim(),
  'sim-filtro': (el) => { SU.filtro = el.dataset.f; render(); },
  'sim-novo': () => { SU.view = 'home'; SU.res = null; render(); },
  'sim-refaz': () => { const s = SU.res; const qs = s.qs.filter(q => s.resp[q.id] !== q.resp); if (!qs.length) return; iniciarSim(qs, 0, s.modo, false); },
  'q-del': (el) => { BANCO = BANCO.filter(q => q.id !== el.dataset.id); save('banco'); render(); },
  'q-form': () => { $('#q-area').innerHTML = `<div class="card stack" style="background:var(--paper)"><div class="fields">
    <label class="f">Disciplina<select id="qf-d">${optsDisc('')}</select></label>
    <label class="f">Estilo<select id="qf-t"><option value="CE">Certo ou Errado</option><option value="ME">Múltipla escolha</option></select></label>
    <label class="f">Banca (opcional)<input type="text" id="qf-b" placeholder="Ex.: Cebraspe 2024"></label>
    <label class="f">Tópico (opcional)<input type="text" id="qf-top"></label>
    <label class="f wide">Enunciado<textarea id="qf-e"></textarea></label>
    <label class="f wide">Alternativas, uma por linha (só múltipla escolha, de A a E)<textarea id="qf-a"></textarea></label>
    <label class="f">Gabarito (C ou E; ou A a E)<input type="text" id="qf-r" maxlength="1"></label>
    <label class="f wide">Comentário (opcional)<textarea id="qf-c"></textarea></label></div>
    <div class="row"><button class="btn primary" data-act="q-salva">Salvar questão</button><span class="small muted" id="qf-msg"></span></div></div>`; },
  'q-salva': () => {
    const tipo = $('#qf-t').value, enun = $('#qf-e').value.trim(), resp = $('#qf-r').value.trim().toUpperCase();
    const alts = $('#qf-a').value.split('\n').map(s => s.trim()).filter(Boolean);
    const msg = t => { $('#qf-msg').textContent = t; };
    if (!enun) return msg('Escreva o enunciado.');
    if (tipo === 'CE' && !['C', 'E'].includes(resp)) return msg('Gabarito deve ser C ou E.');
    if (tipo === 'ME' && (alts.length < 2 || alts.length > 5 || !'ABCDE'.slice(0, alts.length).includes(resp))) return msg('Informe de 2 a 5 alternativas e um gabarito dentro delas.');
    BANCO.push({ id: uid('q'), disc: $('#qf-d').value, top: $('#qf-top').value.trim(), tipo, banca: $('#qf-b').value.trim() || 'Importada', enun, alts: tipo === 'ME' ? alts : undefined, resp, com: $('#qf-c').value.trim(), orig: false });
    save('banco'); render();
  },
  'imp-form': () => { $('#q-area').innerHTML = `<div class="card stack" style="background:var(--paper)"><p class="small ink2" style="margin:0">Cole uma lista em JSON. Campos: <code>disc</code> (id ou nome da disciplina), <code>tipo</code> ("CE" ou "ME"), <code>enun</code>, <code>alts</code> (lista, só ME), <code>resp</code>, e opcionais <code>com</code>, <code>banca</code>, <code>top</code>. Se você colar questões em texto comum no chat, peço para formatar para você.</p>
    <textarea id="imp-txt" style="min-height:140px" placeholder='[{"disc":"lgpd","tipo":"CE","enun":"...","resp":"C","com":"..."}]'></textarea>
    <div class="row"><button class="btn primary" data-act="imp-ok">Importar</button><button class="btn" data-act="imp-modelo">Inserir modelo</button><span class="small muted" id="imp-msg"></span></div></div>`; },
  'imp-modelo': () => { $('#imp-txt').value = JSON.stringify([{ disc: 'lgpd', tipo: 'CE', enun: 'Texto da afirmação.', resp: 'C', com: 'Por que está certa (art. X).', banca: 'Cebraspe 2024' }, { disc: 'adm', tipo: 'ME', enun: 'Texto do enunciado.', alts: ['alternativa A', 'alternativa B', 'alternativa C', 'alternativa D', 'alternativa E'], resp: 'B', com: 'Comentário.' }], null, 1); },
  'imp-ok': () => {
    const msg = t => { $('#imp-msg').textContent = t; };
    let arr; try { arr = JSON.parse($('#imp-txt').value); } catch (e) { return msg('JSON inválido.'); }
    if (!Array.isArray(arr) || !arr.length) return msg('Esperava uma lista de questões.');
    const novos = [];
    for (let i = 0; i < arr.length; i++) {
      const q = arr[i]; const d = P.disciplinas.find(x => x.id === q.disc || norm(x.nome) === norm(q.disc));
      if (!d) return msg(`Questão ${i + 1}: disciplina "${q.disc}" não existe. Use: ${P.disciplinas.map(x => x.id).join(', ')}.`);
      const tipo = String(q.tipo || '').toUpperCase(); const resp = String(q.resp || '').toUpperCase();
      if (!q.enun) return msg(`Questão ${i + 1}: falta o enunciado.`);
      if (tipo === 'CE' && !['C', 'E'].includes(resp)) return msg(`Questão ${i + 1}: gabarito deve ser C ou E.`);
      if (tipo === 'ME' && (!Array.isArray(q.alts) || q.alts.length < 2 || q.alts.length > 5 || !'ABCDE'.slice(0, q.alts.length).includes(resp))) return msg(`Questão ${i + 1}: alternativas ou gabarito inválidos.`);
      if (tipo !== 'CE' && tipo !== 'ME') return msg(`Questão ${i + 1}: tipo deve ser CE ou ME.`);
      novos.push({ id: uid('q'), disc: d.id, top: q.top || '', tipo, banca: q.banca || 'Importada', enun: String(q.enun), alts: tipo === 'ME' ? q.alts.map(String) : undefined, resp, com: q.com || '', orig: false });
    }
    BANCO.push(...novos); save('banco'); SU.msg = `${novos.length} questão(ões) importada(s).`; render();
  }
};
Object.assign(A, A_DS, A_QZ);
function proximaCor() { const usadas = P.disciplinas.map(d => d.cor); for (let i = 1; i <= 8; i++) if (!usadas.includes(i)) return i; return 0; }
function revAcao(el, tipo) {
  const s = SES.find(x => x.id === el.dataset.sid); if (!s) return; const r = s.revs.find(x => x.id === el.dataset.rid); if (!r) return;
  if (tipo === 'ok') r.feita = hoje();
  if (tipo === 'duvida') { r.feita = hoje(); s.revs.push({ id: uid('r'), int: 'extra', due: addDias(hoje(), 3), feita: null }); }
  if (tipo === 'adia') r.due = addDias(r.due < hoje() ? hoje() : r.due, 1);
  save('sessoes'); render();
}
function gerarCiclo(el) {
  const total = +$('#g-total').value || 1080, bmax = +$('#g-bloco').value || 135, rev = $('#g-rev').value === '1';
  if (el.dataset.ok !== '1') { el.dataset.ok = '1'; el.textContent = 'Confirmar: substitui os blocos'; return; }
  const pe = pesos(); const ds = P.disciplinas.filter(d => d.id !== 'rev' && pe[d.id]);
  const chunks = {};
  ds.forEach(d => {
    let min = Math.max(45, Math.round(total * pe[d.id] / 15) * 15); const lista = [];
    while (min > 0) { const c = Math.min(bmax, min); lista.push(c); min -= c; }
    chunks[d.id] = lista;
  });
  const rom = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const cont = {}; const blocos = []; let ult = '';
  const rest = () => ds.filter(d => chunks[d.id].length);
  while (rest().length) {
    const cand = rest().sort((a, b) => chunks[b.id].length - chunks[a.id].length);
    const d = cand.find(x => x.id !== ult) || cand[0]; ult = d.id;
    const mn = chunks[d.id].shift(); cont[d.id] = (cont[d.id] || 0) + 1;
    const tot = (cont[d.id]) + chunks[d.id].length;
    blocos.push({ id: uid('b'), disc: d.id, foco: d.nome + (tot > 1 ? ' ' + rom[cont[d.id] - 1] : ''), min: mn });
  }
  if (rev) blocos.push({ id: uid('b'), disc: 'rev', foco: 'Revisão geral · questões mistas e caderno de erros', min: bmax });
  P.ciclo.blocos = blocos; P.ciclo.numero++; P.ciclo.faseAplicada = ''; save('plano'); render();
}
function aplicarEdital() {
  let n = 0;
  P.edital.disciplinas.forEach(x => {
    if (!x.nome.trim()) return;
    let d = P.disciplinas.find(y => norm(y.nome) === norm(x.nome));
    if (!d) { d = { id: uid('d'), nome: x.nome.trim(), cor: proximaCor(), imp: Math.min(3, Math.max(.5, +x.peso || 1.5)), conh: 1.5, topicos: [] }; P.disciplinas.splice(Math.max(0, P.disciplinas.findIndex(y => y.id === 'rev')), 0, d); }
    else if (+x.peso) d.imp = Math.min(3, Math.max(.5, +x.peso));
    String(x.conteudo || '').split('\n').map(s => s.trim()).filter(Boolean).forEach(t => { if (!d.topicos.some(k => norm(k.nome) === norm(t))) d.topicos.push({ id: d.id + '-' + uid('t'), nome: t, feito: false }); });
    n++;
  });
  save('plano'); const m = $('#ed-msg'); if (m) m.textContent = n ? `${n} disciplina(s) aplicada(s). Vá em Plano e use "Gerar ciclo pelos pesos".` : 'Adicione disciplinas primeiro.';
}

/* ================= CONCURSOS (v4) ================= */
Object.assign(TOP, {
  penal: [['Aplicação da lei penal (arts. 1º a 12)', 'certo'], ['Ação penal e extinção da punibilidade (arts. 100 a 107)', 'certo'], ['Prescrição (arts. 108 a 119)', 'certo'], ['Homicídio, lesão corporal, violação de domicílio e de segredo profissional (arts. 121, 129, 150, 154)', 'certo'], ['Falsidades: papéis públicos, documentos, falsa identidade (arts. 293 a 305, 307, 308, 311-A)', 'certo'], ['Peculato, concussão e corrupção passiva (arts. 312 a 317)', 'certo'], ['Prevaricação a desacato e corrupção ativa (arts. 319 a 333)', 'certo'], ['Inutilização de edital/sinal e subtração de documento (arts. 336 e 337)', 'certo'], ['Crimes contra a administração da Justiça (arts. 339 a 347, 357 e 359)', 'certo']],
  ppenal: [['Ação penal (arts. 24 a 42)', 'certo'], ['Competência e conexão: noções (arts. 61 a 74)', 'certo'], ['Medidas assecuratórias e impedimentos (arts. 112, 125 a 131)', 'certo'], ['Prova, interrogatório e testemunhas (arts. 156, 185, 202 a 204, 218 a 225)', 'certo'], ['Busca e apreensão (arts. 240 a 250)', 'certo'], ['Prisão em flagrante e mandado (arts. 274, 283 a 303)', 'certo'], ['Citação e intimação (arts. 351 a 363, 370 a 372)', 'certo'], ['Resposta à acusação, júri e jurados (arts. 396, 396-A, 406, 436 a 446)', 'certo'], ['Sentença, procedimentos e nulidades (arts. 485 a 487, 513 a 518, 563 a 570)', 'certo'], ['Apelação e habeas corpus (arts. 593, 647 a 654)', 'certo'], ['Prazos e disposições gerais (arts. 762, 763, 792, 798, 798-A)', 'certo'], ['Lei 9.099/95: JECRIM (arts. 1º, 2º, 60 a 62, 66 a 68)', 'certo']],
  pcivil: [['Normas fundamentais e aplicação (arts. 1º a 11, 13 a 15)', 'certo'], ['Jurisdição, ação e competência (arts. 16 a 27, 36, 42 a 53, 64 a 66)', 'certo'], ['Partes, capacidade, honorários e gratuidade (arts. 70 a 85, 98 a 102, 110, 111)', 'certo'], ['Intervenção de terceiros e poderes do juiz (arts. 125 a 135, 139 a 143)', 'certo'], ['Auxiliares da Justiça: escrivão, oficial, depositário (arts. 149 a 155, 159 a 161)', 'certo'], ['Atos processuais: forma, tempo, lugar, prazos (arts. 176 a 235)', 'certo'], ['Citação e intimação (arts. 236 a 259, 269 a 275)', 'certo'], ['Testemunhas e sentença (arts. 447 a 449, 453, 454, 502)', 'certo'], ['Alimentos, cumprimento e procedimentos especiais (arts. 528, 535, 536, 538, 554, 560 a 563, 626, 695, 751)', 'certo'], ['Execução: citação, arresto, penhora (arts. 782, 795, 806, 807, 827 a 846)', 'certo'], ['Avaliação (arts. 870 a 875)', 'certo'], ['Recursos: noções (arts. 994, 1.001, 1.003, 1.009, 1.010, 1.015, 1.022)', 'certo'], ['Lei 9.099/95: Juizado Especial Cível (arts. 8º, 9º, 18, 19)', 'certo']],
  civil: [['LINDB (Decreto-Lei 4.657/1942)', 'certo'], ['Pessoa natural: personalidade, capacidade, emancipação, morte presumida (arts. 1º a 10)', 'certo'], ['Direitos da personalidade e ausência (arts. 11 a 25)', 'certo'], ['Pessoa jurídica e desconsideração (arts. 40 a 45, 49, 50, 53, 62)', 'certo'], ['Domicílio (arts. 70 a 78) e bens (arts. 79 a 103)', 'certo'], ['Representação (arts. 115 a 120)', 'certo'], ['Defeitos do negócio jurídico e fraude contra credores (arts. 138 a 159)', 'certo'], ['Invalidade, atos ilícitos, prescrição e decadência (arts. 166 a 201)', 'certo'], ['Prova (arts. 212 a 215)', 'certo'], ['Mandato (arts. 653 a 666)', 'certo'], ['Prepostos e gerente (arts. 1.169 a 1.173)', 'radar'], ['Posse (arts. 1.196 a 1.203)', 'certo'], ['Penhor (arts. 1.431, 1.432, 1.442, 1.444 a 1.447, 1.451, 1.461, 1.467 a 1.472)', 'radar'], ['Tutela, curatela e herança (arts. 1.728, 1.767, 1.775 a 1.778, 1.997)', 'radar']],
  nscgj: [['Lei de Execução Fiscal 6.830/80 (arts. 1º, 2º, 7º, 8º, 11, 37)', 'certo'], ['Resolução CNJ 354/2020: cumprimento digital de atos (arts. 1º, 8º a 10)', 'certo'], ['Lei estadual 11.608/2003: taxa judiciária', 'certo'], ['NSCGJ Tomo I · Cap. I (arts. 1º a 4º) e Cap. III (arts. 33, 47, 49, 105 a 110)', 'certo'], ['NSCGJ Tomo I · Cap. IV (arts. 196 XX, 282 §1º, 310, 315, 410, 436, 436-A, 439, 440, 440-A)', 'certo'], ['NSCGJ Tomo I · Cap. VII: oficiais de justiça (arts. 994 a 1.091-A)', 'certo'], ['NSCGJ Tomo I · Cap. X, Seção III (arts. 1.137 a 1.139) e Cap. XI, Seção VII (arts. 1.245, 1.247)', 'certo']],
  rl: [['Operações com reais, MMC e MDC', 'certo'], ['Razão, proporção, regra de três, porcentagem e média', 'certo'], ['Juros simples', 'certo'], ['Equações do 1º e 2º graus e sistemas', 'certo'], ['Tabelas, gráficos, medidas e geometria básica', 'certo'], ['Raciocínio lógico: estruturas, argumentação, diagramas, sequências', 'certo']],
  matfin: [['Juros simples e compostos', 'trabalho'], ['Taxas equivalentes, nominal x efetiva, real x aparente', 'trabalho'], ['Descontos', 'radar'], ['Rendas, perpetuidades e amortização (SAC e Price)', 'trabalho'], ['VPL, TIR e payback', 'trabalho']],
  info: [['Windows 10+: pastas, arquivos, atalhos, área de transferência', 'certo'], ['Word: formatação, tabelas, quebras, índices, legendas', 'certo'], ['Excel: células, fórmulas, gráficos', 'certo'], ['Teams, OneDrive e Microsoft 365', 'certo'], ['Correio eletrônico e internet', 'certo']],
  atual: [['Atualidades a partir do 1º semestre de 2026', 'certo'], ['Estatuto da Pessoa com Deficiência (Lei 13.146/2015, arts. 1º a 13, 34 a 38, 79 a 87)', 'certo']]
});
const TOP_TJSP_PORT = [['Interpretação de textos verbais e não verbais, literais e inferências', 'certo'], ['Ponto de vista do autor; coesão e relações entre ideias', 'certo'], ['Significação contextual, sinônimos, antônimos, sentido figurado', 'certo'], ['Classes de palavras e sentido que imprimem', 'certo'], ['Concordância verbal e nominal', 'certo'], ['Regência verbal e nominal', 'certo'], ['Colocação pronominal', 'certo'], ['Crase', 'certo'], ['Pontuação', 'certo']];
const TOP_TJSP_CONST = [['Princípios fundamentais (arts. 1º a 4º)', 'certo'], ['Direitos e garantias fundamentais (art. 5º)', 'certo'], ['Direitos sociais, nacionalidade e direitos políticos (arts. 6º a 16)', 'certo'], ['Organização político-administrativa (art. 18)', 'certo'], ['Administração Pública e servidores (arts. 37 a 41)', 'certo'], ['Poder Judiciário: disposições gerais (arts. 92 a 99)', 'certo'], ['Tribunais estaduais, MP e Defensoria (arts. 125, 127, 134)', 'certo']];
const TOP_TJSP_ADM = [['Estatuto SP (Lei 10.261/68): arts. 1º, 3º, 4º, 11, 13, 14', 'certo'], ['Estatuto SP: arts. 46, 47, 57, 78, 110, 120, 127, 176', 'certo'], ['Estatuto SP: deveres, proibições e responsabilidade (arts. 241 a 243, 251)', 'certo'], ['Improbidade: enriquecimento ilícito e declaração de bens (Lei 8.429/92, arts. 9º e 13)', 'certo']];
const DISC_NOVAS = [
  { id: 'penal', nome: 'Direito Penal', curto: 'Penal', cor: 9 },
  { id: 'ppenal', nome: 'Direito Processual Penal', curto: 'Proc. Penal', cor: 10 },
  { id: 'pcivil', nome: 'Direito Processual Civil', curto: 'Proc. Civil', cor: 11 },
  { id: 'civil', nome: 'Direito Civil', curto: 'Civil', cor: 17 },
  { id: 'nscgj', nome: 'Legislação especial e Normas da Corregedoria', curto: 'Leg. especial', cor: 12 },
  { id: 'rl', nome: 'Matemática e Raciocínio Lógico', curto: 'Mat. e RL', cor: 13 },
  { id: 'matfin', nome: 'Matemática Financeira', curto: 'Mat. Fin.', cor: 14 },
  { id: 'info', nome: 'Informática', curto: 'Informática', cor: 15 },
  { id: 'atual', nome: 'Atualidades e Estatuto da Pessoa com Deficiência', curto: 'Atualidades', cor: 16 }
];
/* pesos do TJSP seguem o edital: 15 Português, 40 Específicos (7 matérias), 3 Atualidades, 7 Mat./RL, 5 Informática */
const PESOS = { // ANPD: edital de 18/12/2026, Cargo 3 (P2 = 70 itens e 1º desempate); matérias só do OJ ficam com peso baixo
  anpd: Object.assign({ matfin: .3, rl: .3, atual: .3, penal: .3, ppenal: .3, pcivil: .3, civil: .3, nscgj: .3, info: .3 }, PESO_ANPD),
  tjsp: { port: 3, pcivil: 3, ppenal: 2.5, penal: 2.5, civil: 2, nscgj: 2, const: 2, adm: 1.5, rl: 1.5, info: 1, atual: 1, lgpd: .5, reg: .5, matfin: .5, etica: .3, riscos: .3, metod: .3, polpub: .3, gespub: .3 }
};
function editalTJSP() {
  return {
    orgao: 'Tribunal de Justiça do Estado de São Paulo (TJSP)', cargo: 'Oficial de Justiça', banca: 'Fundação VUNESP (TJSP2602)', status: 'insc', link: 'https://www.vunesp.com.br',
    vagas: '132 cargos + cadastro de reserva, Capital e circunscrições da 1ª à 10ª RAJ. 8ª Circunscrição (CAMPINAS, Cosmópolis, Paulínia, Valinhos, Foro Regional Vila Mimosa): 18 vagas, sendo 11 Lista Geral, 1 PcD, 5 negros, 1 indígena e cadastro de reserva para quilombolas.',
    vagasDist: 'Na 4ª RAJ, só Campinas tem vagas imediatas; Mogi Mirim, Rio Claro, Limeira e Pirassununga são cadastro de reserva. Inscrição numa única Circunscrição: não é possível trocar depois, e quem se inscrever em mais de uma faz só uma prova. A prova é aplicada na sede da RAJ (Campinas).',
    remun: 'R$ 10.276,04 (março/2026), jornada de 40 h semanais, mais auxílios alimentação, saúde e transporte (valor retificado em 04/11/2026).',
    taxa: 'R$ 96,00. Sem isenção. Redução de 50% (Lei estadual 12.782/2007) só para estudante com renda menor que 2 salários mínimos ou desempregado; pedido já encerrado em 30/10/2026.', cidades: 'Sede de cada RAJ (para a 4ª RAJ: Campinas)',
    requisitos: 'Curso superior completo em qualquer área (MEC) até a posse; 18 anos; quitação eleitoral e militar; não ter condenação por crimes contra o patrimônio, a Administração, a fé pública, os costumes ou da Lei de Drogas, nem por improbidade; aptidão física e mental (inspeção médica oficial). Posse regida pela Lei estadual 10.261/1968.',
    marcos: [
      { id: uid('m'), nome: 'TJSP · fim das inscrições (vunesp.com.br, até 23h59)', data: '2026-12-10', conf: true, fonte: 'Edital 01/2026, cap. I e cronograma' },
      { id: uid('m'), nome: 'TJSP · vencimento do boleto (R$ 96,00)', data: '2026-12-11', conf: true, fonte: 'Edital 01/2026, cap. II, 2.1.a' },
      { id: uid('m'), nome: 'TJSP · lista de cotistas (negros, indígenas, quilombolas, PcD)', data: '2027-01-07', conf: true, fonte: 'Retificação de 04/11/2026' },
      { id: uid('m'), nome: 'TJSP · prova objetiva + discursiva (tarde, 5 horas)', data: '2027-03-14', conf: true, fonte: 'Edital 01/2026, cap. IX, item 3 (data prevista)' },
      { id: uid('m'), nome: 'TJSP · gabarito da objetiva', data: '2027-03-17', conf: true, fonte: 'Cronograma (data prevista)' }
    ],
    etapas: [
      { id: uid('e'), nome: 'Prova objetiva: 70 questões, 5 alternativas, mesmo peso', carater: 'Eliminatória e classificatória', nota: 'Mínimo 50% no Bloco I (Português) e 50% no Bloco II (Específicos); nota final ≥ 5 de 10', obs: 'Bloco I Português 15 · Bloco II Conhecimentos Específicos 40 · Bloco III Conhecimentos Gerais 15 (só classificatório: Atualidades 3, Matemática 3, Raciocínio Lógico 4, Informática 5).' },
      { id: uid('e'), nome: 'Prova discursiva: 2 questões sobre Conhecimentos Específicos', carater: 'Somente eliminatória', nota: '24 de 40 pontos (19,2 para cotistas)', obs: 'Mesmo dia e local, 5 horas no total. Só é corrigida para os melhores da objetiva (Campinas: 30 da Lista Geral + empatados; todos os cotistas habilitados). Manuscrita, caneta preta ou azul-escura.' }
    ],
    regras: 'Discursiva avalia conhecimento, precisão, clareza, coerência, objetividade, organização do texto, análise e síntese dos fatos, correção gramatical e capacidade de interpretação. Nota zero se: resposta inadequada ao solicitado, identificação do candidato, corretor ou marca-texto, em branco, texto não articulado, letra ilegível ou fora do espaço. Rasura, lápis ou tinta de outra cor = texto não escrito. Rascunho não vale. A discursiva só elimina: a classificação sai da objetiva. Desempate (cap. XVII, 3.1): idade ≥ 60 anos; mais acertos em Português; mais acertos em Conhecimentos em Direito; maior idade; mais filhos menores. Escrevente e Oficial têm prova no mesmo dia: só dá para fazer um.',
    disciplinas: EDITAL_TJSP_DISC.map(d => ({ id: uid('x'), nome: d.nome, q: d.q ?? '', peso: d.peso ?? '', conteudo: d.conteudo })),
    check: [
      { t: 'Fazer a inscrição até 10/12/2026 (23h59) na 8ª Circunscrição (Campinas)', f: false },
      { t: 'Pagar o boleto até 11/12/2026 e conferir a confirmação 3 dias úteis depois', f: false },
      { t: 'Baixar as Normas Judiciais da Corregedoria (Tomo I) no site do TJSP', f: false },
      { t: 'Ler a lei seca na ordem do Anexo VIII (artigo por artigo)', f: false },
      { t: 'Treinar a discursiva à mão, com caneta preta ou azul-escura e tempo marcado', f: false },
      { t: 'Acompanhar o edital de convocação (local e horário) no DEJESP e na VUNESP', f: false }
    ]
  };
}
function fasesTJSP() {
  return [
    { id: 't1', nome: 'TJSP 1 · Lei seca do Anexo VIII', semanas: 6, desc: 'Leitura ativa dos artigos cobrados, na ordem do edital, com questões VUNESP no fim de cada bloco. Português todo ciclo. LGPD em manutenção.', blocos: [
      bk('pcivil', 'Proc. Civil · arts. 149–155, 212–259, 269–275 (oficial, atos, citação, intimação)', 120), bk('port', 'Português · crase, regência, colocação e pontuação', 90), bk('penal', 'Penal · arts. 312–337 (crimes contra a Administração)', 90), bk('ppenal', 'Proc. Penal · arts. 283–303 e 351–372 (prisão, citação, intimação)', 90),
      bk('civil', 'Civil · arts. 1º–25, 40–103 (pessoas, PJ, domicílio, bens)', 90), bk('pcivil', 'Proc. Civil · arts. 827–846 e 870–875 (execução, penhora, avaliação)', 90), bk('nscgj', 'NSCGJ Cap. VII (arts. 994–1.091-A) e LEF', 90), bk('const', 'Constitucional · arts. 1º–16, 18, 37–41, 92–99', 90),
      bk('port', 'Português · interpretação e classes de palavras', 90), bk('adm', 'Estatuto SP (Lei 10.261) e Improbidade arts. 9º e 13', 60), bk('rl', 'Matemática e Raciocínio Lógico', 60), bk('lgpd', 'LGPD · manutenção para a ANPD', 45), bk('rev', 'Revisão · flashcards e caderno de erros', 90)] },
    { id: 't2', nome: 'TJSP 2 · Questões VUNESP e discursiva', semanas: 6, desc: 'Questões por artigo, simulados por bloco, uma discursiva por semana escrita à mão. Restante do Anexo VIII (Civil 115–215, Penal 1º–12 e 100–121, falsidades, CPP 24–42).', blocos: [
      bk('pcivil', 'Proc. Civil · questões e arts. restantes (1º–143, 447–1.022)', 90), bk('port', 'Português · questões VUNESP', 90), bk('penal', 'Penal · arts. 1º–12, 100–121, 293–311-A e 339–359', 90), bk('ppenal', 'Proc. Penal · arts. 24–74, 240–250, 396–446, 563–654 e Lei 9.099', 90), bk('civil', 'Civil · arts. 115–215, 653–666, 1.196–1.203 e LINDB', 90),
      bk('nscgj', 'Discursiva · 2 questões à mão (60 min)', 75), bk('const', 'Constitucional · questões', 60), bk('nscgj', 'NSCGJ restante, Res. CNJ 354 e Lei 11.608', 60), bk('adm', 'Estatuto SP · questões', 45), bk('rl', 'Matemática e RL · questões', 60), bk('info', 'Informática (Windows, Word, Excel, Teams)', 45), bk('atual', 'Atualidades e Estatuto da Pessoa com Deficiência', 30),
      bk('lgpd', 'LGPD · manutenção para a ANPD', 45), bk('rev', 'Revisão · flashcards e caderno de erros', 90)] },
    { id: 't3', nome: 'TJSP 3 · Reta final', semanas: 0, desc: 'Simulados completos de 5 horas (70 objetivas + 2 discursivas), caderno de erros, flashcards e lei seca. Nada novo nas duas últimas semanas.', blocos: [
      bk('rev', 'Simulado completo cronometrado (5 h)', 300), bk('rev', 'Correção e caderno de erros', 90), bk('pcivil', 'Lei seca CPC (artigos do edital)', 60), bk('penal', 'Lei seca CP e CPP', 60), bk('port', 'Português · revisão dos erros', 60), bk('nscgj', 'Discursiva · simulado à mão', 60), bk('rev', 'Flashcards', 60)] }
  ];
}
function concursosPadrao() {
  return {
    anpd: { nome: 'ANPD · Especialista em Regulação', curto: 'ANPD', edital: editalPadrao(), fases: fasesPadrao(), inicio: '2026-11-03' },
    tjsp: { nome: 'TJSP · Oficial de Justiça (Campinas)', curto: 'TJSP', edital: editalTJSP(), fases: fasesTJSP(), inicio: '2026-11-30' }
  };
}
function mesclaTopicos(d, lista, frente) {
  const novos = lista.map(([n, p]) => { const ex = d.topicos.find(t => norm(t.nome) === norm(n)); return ex || { id: d.id + '-' + uid('t'), nome: n, prio: p, feito: false }; });
  const resto = d.topicos.filter(t => !novos.includes(t));
  d.topicos = frente ? novos.concat(resto) : resto.concat(novos.filter(t => !resto.includes(t)));
}
function migrarV4() {
  let mudou = false;
  if (!(P.v >= 4 && P.concursos)) {
    const C = concursosPadrao();
    C.anpd.edital = P.edital || C.anpd.edital; C.anpd.fases = P.fases || C.anpd.fases; C.anpd.inicio = (P.cfg && P.cfg.inicio) || C.anpd.inicio;
    P.concursos = C; P.ativo = 'anpd'; P.v = 4; mudou = true;
  }
  DISC_NOVAS.forEach(nd => { if (!P.disciplinas.some(d => d.id === nd.id)) { const i = Math.max(0, P.disciplinas.findIndex(d => d.id === 'rev')); P.disciplinas.splice(i, 0, { ...nd, imp: (PESOS[P.ativo] || PESOS.anpd)[nd.id] || 1, conh: 1, topicos: mkTop(nd.id) }); mudou = true; } });
  if (P.v < 5) { // edital real do TJSP (19/10/2026, com retificações de 04/11 e 25/11)
    const ed = editalTJSP(), fs = fasesTJSP();
    if (P.ativo === 'tjsp') { P.edital = ed; P.fases = fs; } else { P.concursos.tjsp.edital = ed; P.concursos.tjsp.fases = fs; }
    P.concursos.tjsp.nome = 'TJSP · Oficial de Justiça (Campinas)';
    const dn = { nscgj: 'Legislação especial e Normas da Corregedoria', rl: 'Matemática e Raciocínio Lógico', atual: 'Atualidades e Estatuto da Pessoa com Deficiência' };
    P.disciplinas.forEach(d => { if (dn[d.id]) d.nome = dn[d.id]; if (['penal', 'ppenal', 'pcivil', 'civil', 'nscgj', 'rl', 'info', 'atual'].includes(d.id)) mesclaTopicos(d, TOP[d.id], true); });
    const dp = id => P.disciplinas.find(d => d.id === id);
    if (dp('port')) mesclaTopicos(dp('port'), TOP_TJSP_PORT, false);
    if (dp('const')) mesclaTopicos(dp('const'), TOP_TJSP_CONST, false);
    if (dp('adm')) mesclaTopicos(dp('adm'), TOP_TJSP_ADM, false);
    P.v = 5; mudou = true;
  }
  return mudou;
}
/* v7: edital da ANPD (18/12/2026, Cargo 3). Tópicos fora dos dois editais saem; os itens do edital entram;
   o que já estava marcado como feito passa para o item equivalente do edital. */
const MAPA_V7 = [ // [disciplina antiga, início do nome do tópico antigo, disciplina nova, item do edital ('' = só remover)]
  ['lgpd', 'Princípios (art. 6', 'lgpd', '2.3'], ['lgpd', 'Bases legais', 'lgpd', '2.4'], ['lgpd', 'Dado pessoal, dado sensível', 'lgpd', '2.2'], ['lgpd', 'Direitos do titular', 'lgpd', '2.5'],
  ['lgpd', 'Agentes de tratamento', 'lgpd', '2.6'], ['lgpd', 'Sanções e responsabiliza', 'lgpd', '2.11'], ['lgpd', 'Fundamentos, objeto', 'lgpd', '2.1'], ['lgpd', 'Tratamento pelo Poder Público', 'lgpd', '2.12'],
  ['lgpd', 'Segurança, incidentes', 'lgpd', '2.9'], ['lgpd', 'Crianças e adolescentes (art. 14)', 'lgpd', '3.4'], ['lgpd', 'Término do tratamento', 'lgpd', '2.1'], ['lgpd', 'ANPD e Conselho Nacional', 'lgpd', '5.1'],
  ['lgpd', 'Lei 15.352/2026', 'const', '3.1'], ['lgpd', 'Resoluções e normas técnicas', 'lgpd', '2.8'], ['lgpd', 'Guias e enunciados', 'lgpd', '5.2'],
  ['reg', 'Teoria da regulação e falhas', 'reg', '1.2'], ['reg', 'Teoria da captura', 'reg', '1.3'], ['reg', 'Relação agente', 'reg', '1.2'], ['reg', 'Agências reguladoras e marco legal', 'reg', '2'],
  ['reg', 'AIR e avaliação de resultado', 'reg', '8'], ['reg', 'Regulação responsiva', 'reg', '9'], ['reg', 'Regulação por incentivos', 'reg', '4'], ['reg', 'Participação social', 'reg', '5'],
  ['const', 'Proteção de dados como direito fundamental', 'lgpd', '1.2'], ['const', 'Decisões do STF sobre internet', 'lgpd', '4.2'], ['const', 'Controle de constitucionalidade', '', ''],
  ['const', 'Ordem econômica', 'reg', '1'], ['const', 'Aplicabilidade das normas', '', ''], ['const', 'Poder Legislativo', '', ''], ['const', 'Poder Executivo', '', ''],
  ['adm', 'Responsabilidade civil do Estado', '', ''], ['adm', 'Serviços públicos e concessões', '', ''], ['adm', 'Licitações e contratos', 'gespub', '4.1'], ['adm', 'Licitação e contratos', 'gespub', '4.1'],
  ['port', 'Estrutura e formação das palavras', '', ''],
  ['radar', 'ECA Digital', 'lgpd', '3'], ['radar', 'IA e perfilamento', 'polpub', '4'], ['radar', 'Transferência internacional', 'lgpd', '2.10']
];
function migrarV7() {
  if (P.v >= 7 || !P.concursos) return false;
  const dp = id => P.disciplinas.find(d => d.id === id);
  const ed = (id, prefixo) => (EDITAL_ANPD_TOP[id] || []).map(n => ({ id: id + '-' + uid('t'), nome: (prefixo || '') + n, prio: 'certo', feito: false }));
  DISC_ANPD_NOVAS.forEach(nd => { if (!dp(nd.id)) { const i = Math.max(0, P.disciplinas.findIndex(d => d.id === 'rev')); P.disciplinas.splice(i, 0, { ...nd, imp: (PESOS[P.ativo] || PESOS.anpd)[nd.id] || 1, conh: 1, topicos: [] }); } });
  const novos = {}; ['lgpd', 'reg', 'etica', 'riscos', 'metod', 'polpub', 'gespub'].forEach(id => { novos[id] = ed(id); });
  ['const', 'adm', 'port'].forEach(id => { novos[id] = ed(id, 'ANPD · '); });
  const marca = (did, item) => { const l = novos[did]; const t = l && l.find(x => x.nome.replace(/^ANPD · /, '').split(' ')[0] === item); if (t) t.feito = true; };
  const sai = new Set();
  P.disciplinas.forEach(d => d.topicos.forEach(t => { const m = MAPA_V7.find(x => x[0] === d.id && norm(t.nome).startsWith(norm(x[1]))); if (!m) return; sai.add(t); if (t.feito && m[2]) marca(m[2], m[3]); }));
  P.disciplinas.forEach(d => {
    if (['lgpd', 'reg'].includes(d.id)) d.topicos = novos[d.id].concat(d.topicos.filter(t => !sai.has(t) && !/^(lgpd|reg)-\d+$/.test(t.id))); // os padrões antigos saem; os que você criou ficam no fim
    else if (novos[d.id]) d.topicos = d.topicos.filter(t => !sai.has(t)).concat(novos[d.id].filter(n => !d.topicos.some(t => norm(t.nome) === norm(n.nome))));
  });
  const lg = dp('lgpd'); if (lg) { lg.nome = 'Proteção de dados, ECA Digital, Marco Civil e ANPD'; lg.curto = 'Proteção de Dados'; }
  const rg = dp('reg'); if (rg) rg.nome = 'Regulação e agências reguladoras';
  ['cont', 'econ', 'radar'].forEach(id => { // fora do edital do Cargo 3: saem do plano; se já houver horas registradas, ficam só no histórico
    const i = P.disciplinas.findIndex(d => d.id === id); if (i < 0) return;
    if (SES.some(s => s.disc === id)) { const d = P.disciplinas[i]; d.imp = 0; d.topicos = []; if (!/fora do edital/.test(d.nome)) d.nome += ' (fora do edital)'; }
    else P.disciplinas.splice(i, 1);
  });
  // edital da ANPD (dados reais) e conteúdo do edital do TJSP
  const eA = editalPadrao(); if (P.ativo === 'anpd') P.edital = eA; else P.concursos.anpd.edital = eA;
  const eT = P.ativo === 'tjsp' ? P.edital : P.concursos.tjsp.edital;
  if (eT && !(eT.disciplinas || []).length) eT.disciplinas = EDITAL_TJSP_DISC.map(d => ({ id: uid('x'), nome: d.nome, q: d.q ?? '', peso: d.peso ?? '', conteudo: d.conteudo }));
  P.concursos.anpd.nome = 'ANPD · Especialista em Regulação (Cargo 3)';
  const fA = fasesPadrao(); if (P.ativo === 'anpd') { if (!(P.fases[0] && P.fases[0].id === 'crono')) P.fases = fA; } else if (!(P.concursos.anpd.fases[0] && P.concursos.anpd.fases[0].id === 'crono')) P.concursos.anpd.fases = fA;
  const pw = PESOS[P.ativo]; if (pw) P.disciplinas.forEach(d => { if (pw[d.id] != null) d.imp = pw[d.id]; });
  P.v = 7; return true;
}
function trocarConcurso(id) {
  if (!P.concursos[id] || id === P.ativo) return;
  const at = P.concursos[P.ativo]; at.edital = P.edital; at.fases = P.fases; at.inicio = P.cfg.inicio;
  const nv = P.concursos[id]; P.ativo = id; P.edital = nv.edital; P.fases = nv.fases; P.cfg.inicio = nv.inicio;
  const pw = PESOS[id]; if (pw) P.disciplinas.forEach(d => { if (pw[d.id] != null) d.imp = pw[d.id]; });
  save('plano'); render();
}

function concAtivo() { return (P.concursos && P.concursos[P.ativo]) || { nome: P.edital.cargo, curto: '' }; }
function editalDe(id) { return id === P.ativo ? P.edital : P.concursos[id].edital; }
function proxMarco(id) { const E = editalDe(id); return (E.marcos || []).filter(x => x.data && x.data >= hoje()).sort((a, b) => a.data < b.data ? -1 : 1)[0]; }
function cardConcursos() {
  if (!P.concursos) return '';
  return `<div class="grid g2">${Object.entries(P.concursos).map(([id, c]) => { const m = proxMarco(id); const n = m ? difDias(m.data, hoje()) : null; const at = id === P.ativo; return `<div class="card" style="${at ? 'border-color:var(--accent)' : ''}"><div class="row between"><div><div class="label">${at ? 'Concurso em foco' : 'Outro concurso'}</div><b>${esc(c.nome)}</b></div>${at ? '<span class="chip on">ativo</span>' : `<button class="btn sm" data-act="conc-troca" data-id="${id}">Focar neste</button>`}</div>${m ? `<div class="row between" style="margin-top:8px"><span class="small">${esc(m.nome)}<br><span class="muted">${fmtData(m.data)} · ${m.conf ? 'confirmada' : 'a confirmar'}</span></span><span class="chip ${n <= 15 ? 'bad' : n <= 45 ? 'warn' : ''}">${n === 0 ? 'hoje' : n + ' dias'}</span></div>` : '<div class="small muted" style="margin-top:8px">Sem datas futuras.</div>'}</div>`; }).join('')}</div>`;
}
function limpaPlaylist(txt) {
  let L = String(txt || '').split('\n').map(s => s.replace(/\u00a0/g, ' ').trim()).filter(Boolean);
  const lixo = /^(\d{1,2}:)?\d{1,2}:\d{2}$|visualiza|views|^há \d|ago$|^tocando agora|^now playing|^\d+\s*\/\s*\d+$|^•$|^assistir|^salvar$|^compartilhar$|^playlist$/i;
  L = L.filter(s => !lixo.test(s));
  const freq = {}; L.forEach(s => { freq[s] = (freq[s] || 0) + 1; });
  L = L.filter(s => !(freq[s] >= 3 && freq[s] >= L.length * .2)); // nome do canal repetido em cada vídeo
  return L.map(s => s.replace(/^\s*[▶•\-–]?\s*\d{1,3}\s*[\.\)\-–:]?\s+(?=\D)/, '').replace(/\s*\|\s*(tech concursos).*$/i, '').replace(/\s+(\d{1,2}:)?\d{1,2}:\d{2}$/, '').trim()).filter(s => s.length > 2 && !/^\d+$/.test(s));
}
function proxTopicoHtml(disc) {
  const d = discById(disc); if (!d) return ''; const tp = d.topicos.find(x => !x.feito); if (!tp) return '';
  return `<div class="row" style="margin:2px 0 6px;gap:6px"><span class="small"><span class="muted">Próximo ${tp.pl ? 'vídeo' : 'tópico'}:</span> <b>${esc(tp.nome)}</b></span><button class="btn sm ghost" data-act="top-visto" data-disc="${d.id}" data-id="${tp.id}">Marcar como visto</button></div>`;
}
function cardEscolherBloco() {
  const m = minPorBloco(), bl = P.ciclo.blocos; if (!bl.length) return '';
  return `<details class="card"><summary style="margin:0">Escolher outro bloco de estudo</summary><div class="stack" style="gap:6px;margin-top:10px">${bl.map(b => { const f = m[b.id] || 0, ok = f >= b.min; return `<div class="row" style="border-top:1px solid var(--line);padding-top:6px"><i class="dot" style="--c:${discCor(b.disc)}"></i><span class="sp small">${esc(b.foco)}<br><span class="muted num">${fmtMin(f)} de ${fmtMin(b.min)}${ok ? ' · completo' : ''}</span></span><button class="btn sm ${ok ? '' : 'primary'}" data-act="t-inicia" data-disc="${b.disc}" data-bloco="${b.id}">Estudar</button></div>`; }).join('')}</div></details>`;
}

/* ================= CADERNO DE ERROS ================= */
let CD = { itens: [], provas: {} };
DOCS.caderno = () => CD;
APPLY.caderno = d => { if (d && Array.isArray(d.itens)) CD = Object.assign({ provas: {} }, d); };
const MOTIVOS = [['conteudo', 'Não sabia o conteúdo'], ['esqueci', 'Esqueci (já tinha estudado)'], ['confundi', 'Confundi conceitos parecidos'], ['literal', 'Lei seca / literalidade'], ['interp', 'Interpretei mal o enunciado'], ['pegadinha', 'Pegadinha da banca'], ['excecao', 'Exceção à regra geral (jurisprudência do STF/STJ, exceção legal)'], ['atencao', 'Desatenção / leitura rápida'], ['calculo', 'Erro de cálculo'], ['tempo', 'Falta de tempo'], ['chute', 'Acertei no chute'], ['qerro', 'Questão com erro (não conta nas estatísticas)']];
const MOT = Object.fromEntries(MOTIVOS);
// "Questão com erro": a questão saiu errada na importação (gabarito, texto etc.). Fica no caderno, mas sai das estatísticas e da revisão. Desmarcar desfaz.
const cdConta = x => x.motivo !== 'qerro';
const qErrIds = () => new Set(CD.itens.filter(x => x.motivo === 'qerro' && x.qid && x.qid.startsWith('bq:')).map(x => x.qid.slice(3)));
const CD_INT = [1, 3, 7, 15, 30, 60];
const CD_LOTE = 50; // revisões por rodada
function cdNovo(o) {
  const ex = o.qid ? CD.itens.find(x => x.qid === o.qid) : null;
  if (ex) { ex.n = (ex.n || 1) + 1; ex.data = hoje(); ex.res = o.res; ex.minha = o.minha; if (o.res !== 'acerto') { ex.dom = false; ex.nivel = 0; ex.prox = addDias(hoje(), 1); } save('caderno'); return ex; }
  const it = Object.assign({ id: uid('c'), data: hoje(), origem: 'manual', qid: '', disc: 'rev', mat: '', tema: '', banca: '', enun: '', alts: null, gab: '', minha: '', res: 'erro', motivo: '', expl: '', nivel: 0, prox: addDias(hoje(), 1), dom: false, n: 1, hist: [] }, o);
  CD.itens.unshift(it); save('caderno'); return it;
}
function cdDeBanco(q, resp, res) {
  const me = Array.isArray(q.x);
  return cdNovo({ origem: 'banco', qid: 'bq:' + q.i, disc: q.d || QDISC(q.m), mat: q.m, tema: q.t || '', banca: [q.b, q.a].filter(Boolean).join(' '), enun: q.e, bt: q.bt || '', alts: me ? q.x.slice() : null, gab: me ? 'ABCDE'[q.g] : q.g, minha: resp === undefined ? '' : (me ? 'ABCDE'[resp] : resp), res, expl: '', rq: (q.r || '') + (q.ia ? '\n\nComentário da IA: ' + q.ia : ''), fonte: qFonteLinha(q).replace(/<[^>]+>/g, '') });
}
function cdDeSim(q, resp) {
  return cdNovo({ origem: 'simulado', qid: 'sq:' + q.id, disc: q.disc, mat: discNome(q.disc), tema: q.top || '', banca: q.banca || '', enun: q.enun, alts: q.tipo === 'ME' ? q.alts.slice() : null, gab: q.resp, minha: resp || '', res: resp ? 'erro' : 'branco', expl: q.com || '' });
}
const cdItem = id => CD.itens.find(x => x.id === id);
const cdTxt = s => qH(s || '');
function cdMotivos(it, compacto) {
  return `<div class="row" style="gap:6px;margin-top:6px">${MOTIVOS.map(([k, n]) => `<button class="chip ${it.motivo === k ? 'on' : ''}" data-act="cd-mot" data-id="${it.id}" data-k="${k}" style="cursor:pointer">${n}</button>`).join('')}</div>
  <label class="f" style="margin-top:8px">${compacto ? 'Por que errei e o que aprendi' : 'Motivo em palavras / o que aprendi'}<textarea data-cd="${it.id}" data-cdk="expl" placeholder="Ex.: confundi concussão (exigir) com corrupção passiva (solicitar). Art. 316.">${esc(it.expl || '')}</textarea></label>`;
}
function cdPainelResp(q, resp, ok) {
  const qid = 'bq:' + q.i; const it = CD.itens.find(x => x.qid === qid);
  if (ok && !it) return `<div class="row" style="margin-top:8px"><button class="btn sm" data-act="cd-chute" data-qi="${esc(q.i)}">Acertei no chute: mandar para o caderno</button></div>`;
  if (!it) return '';
  return `<div class="card" style="background:var(--paper);margin-top:8px"><div class="label">No caderno de erros · marque o motivo</div>${cdMotivos(it, true)}</div>`;
}
let CU = { disc: '', mot: '', rep: '', st: 'pend', q: '', view: 'home', fila: [], i: 0, sel: null, rev: false, edit: null, msg: '' };
// reincidência: quantas vezes a questão foi errada (entrada no caderno + cada novo erro na aba Questões ou na revisão do caderno)
const cdErr = x => x.res === 'acerto' && !(x.hist || []).some(h => !h[1]) && (x.n || 1) === 1 ? 0 : (x.n || 1);
const cdRepOk = (n, r) => r === '4' ? n >= 4 : r === '3plus' ? n >= 3 : n === +r;
// sugestão: errou 3+ vezes e ainda não é flashcard
const cdSugFlash = it => cdErr(it) >= 3 && !it.dom && !(typeof FC !== 'undefined' && FC.cards.some(c => c.cad === it.id));
function cdSugCard(CI) {
  const L = CI.filter(cdSugFlash); if (!L.length) return '';
  const sm = L.filter(x => !(x.expl || '').trim()).length;
  return `<div class="card" style="border-left:4px solid var(--bad)"><div class="row between" style="align-items:flex-start"><div style="min-width:0"><h3 style="margin:0">${L.length} questão(ões) errada(s) 3 vezes ou mais ainda não viraram flashcard</h3>
    <p class="small ink2" style="margin:6px 0 0">Erro repetido costuma ser confusão de conceito, não falta de leitura: refazer a mesma questão não resolve. Escreva em "Por que errei" a regra que você confunde (o flashcard leva esse texto no verso) e transforme em flashcard para revisar com repetição espaçada.${sm ? ` <b>${sm} delas estão sem o "por que errei".</b>` : ''}</p></div>
    <div class="row" style="gap:6px"><button class="btn sm" data-act="cd-rep" data-k="3plus">Ver</button><button class="btn sm primary" data-act="cd-flash-rein">Virar flashcard (${L.length})</button></div></div></div>`;
}
function cdRepCard(CI) {
  const f = { 1: 0, 2: 0, 3: 0, 4: 0 }; CI.forEach(x => { const n = cdErr(x); if (n) f[Math.min(4, n)]++; });
  const tot = f[1] + f[2] + f[3] + f[4], rein = f[2] + f[3] + f[4], mx = Math.max(1, f[1], f[2], f[3], f[4]);
  const top = CI.filter(x => cdErr(x) >= 2).sort((a, b) => cdErr(b) - cdErr(a) || (b.data > a.data ? 1 : -1)).slice(0, 5);
  return `<div class="card"><h3>Reincidência · quantas vezes errei a mesma questão</h3>
    ${[1, 2, 3, 4].map(k => `<div class="hbar" data-act="cd-rep" data-k="${k}" role="button" style="cursor:pointer;${k >= 3 ? '--c:var(--bad)' : ''}"><span class="small">${k === 4 ? '4 vezes ou mais' : k === 1 ? '1 vez' : k + ' vezes'}${CU.rep === String(k) ? ' ✓' : ''}</span><div class="bar"><i style="width:${pct(f[k], mx)}%"></i></div><span class="num small">${f[k]}</span></div>`).join('')}
    <p class="small muted" style="margin-top:8px">${tot ? `${rein} de ${tot} questões (${pct(rein, tot)}%) foram erradas mais de uma vez. Toque numa barra para filtrar.` : 'Ainda sem erros registrados.'} A contagem inclui o erro original e cada novo erro, seja refazendo na aba Questões, seja na revisão do caderno.</p>
    ${top.length ? `<div class="label" style="margin-top:6px">As que mais se repetem</div>${top.map(x => `<div class="small" style="margin-top:4px"><span class="chip bad">${cdErr(x)}×</span> ${esc(curto(discById(x.disc)) || x.mat || '')}${x.tema ? ' · ' + esc(x.tema) : ''}</div>`).join('')}` : ''}</div>`;
}
function cdFiltra() {
  const q = norm(CU.q);
  return CD.itens.filter(x => (CU.mot === 'qerro' || cdConta(x)) && (!CU.disc || x.disc === CU.disc) && (!CU.mot || x.motivo === CU.mot || (CU.mot === '-' && !x.motivo)) &&
    (!CU.rep || cdRepOk(cdErr(x), CU.rep)) && (CU.st === 'all' || (CU.st === 'pend' && !x.dom) || (CU.st === 'hoje' && !x.dom && x.prox <= hoje()) || (CU.st === 'dom' && x.dom) || (CU.st === 'acerto' && x.res === 'acerto')) &&
    (!q || norm([x.enun, x.tema, x.mat, x.expl].join(' ')).includes(q)));
}
function cdAltsHtml(it, sel, rev) {
  const alts = it.alts ? it.alts.map((t, i) => ['ABCDE'[i], t]) : (it.gab === 'C' || it.gab === 'E' ? [['C', 'Certo'], ['E', 'Errado']] : []);
  return alts.map(([l, t]) => { let c = !rev && sel === l ? 'sel' : ''; if (rev) { if (l === it.gab) c = 'ok'; else if (sel === l) c = 'no'; } return `<div class="alt ${c}" data-tq="c:${esc(String(it.id))}" ${rev ? '' : `data-act="cdr-resp" data-l="${l}" role="button" tabindex="0"`}><b>${it.alts ? l : ''}</b><span>${it.alts ? cdTxt(t) : esc(t)}</span></div>`; }).join('');
}
function cdCard(it) {
  const ab = CU.edit === it.id;
  return `<div class="card" style="--c:${discCor(it.disc)};border-left:4px solid var(--c)">
    <div class="row between" style="align-items:flex-start"><div style="min-width:0"><div class="row" style="gap:6px"><span class="chip ${it.res === 'acerto' ? 'warn' : 'bad'}">${it.res === 'acerto' ? 'acerto no chute' : it.res === 'branco' ? 'em branco' : 'erro'}</span>${cdErr(it) > 1 ? `<span class="chip bad" title="vezes que errei esta questão">errei ${cdErr(it)}×</span>` : ''}${it.motivo ? `<span class="chip on">${esc(MOT[it.motivo])}</span>` : '<span class="chip">sem motivo</span>'}${it.dom ? '<span class="chip good">dominada</span>' : `<span class="chip">${it.prox <= hoje() ? 'revisar hoje' : 'revisar ' + relDia(it.prox)}</span>`}</div>
    <div class="small muted" style="margin-top:6px">${esc(discNome(it.disc))}${it.tema ? ' · ' + esc(it.tema) : ''}${it.banca ? ' · ' + esc(it.banca) : ''} · ${fmtDataCurta(it.data)} · ${({ banco: 'banco do app', simulado: 'simulado', prova: 'prova anterior', manual: 'lançada por mim' })[it.origem] || ''}</div></div>
    <button class="btn sm" data-act="cd-abre" data-id="${it.id}">${ab ? 'Fechar' : 'Abrir'}</button></div>
    ${it.enun ? `<div class="small" style="margin-top:8px;${ab ? '' : 'max-height:3.2em;overflow:hidden'}">${cdTxt(it.enun)}</div>` : ''}
    ${it.expl && !ab ? `<div class="hint" style="margin-top:8px"><b>Por quê:</b> ${esc(it.expl)}</div>` : ''}
    ${cdSugFlash(it) ? `<div class="row small" style="margin-top:8px;gap:6px;color:var(--bad)"><span>Errei ${cdErr(it)}×: ${(it.expl || '').trim() ? 'vire flashcard' : 'anote o porquê e vire flashcard'}.</span><button class="btn sm" data-act="cd-flash" data-id="${it.id}">Virar flashcard</button></div>` : ''}
    ${ab ? `${cdAltsHtml(it, it.minha, true)}<div class="small" style="margin-top:6px">Minha resposta: <b>${esc(it.minha || '—')}</b> · Gabarito: <b>${esc(it.gab || '—')}</b>${it.fonte ? ' · ' + esc(it.fonte) : ''}</div>${artigosHtml((it.expl || '') + ' ' + (it.rq || ''), it.mat, it.banca)}${cdMotivos(it)}
      <div class="row" style="margin-top:8px"><button class="btn sm" data-act="cd-flash" data-id="${it.id}">Virar flashcard</button><button class="btn sm" data-act="cd-dom" data-id="${it.id}">${it.dom ? 'Voltar para revisão' : 'Marcar como dominada'}</button><button class="btn sm danger" data-act="cd-del" data-id="${it.id}">Excluir</button></div>` : ''}
  </div>`;
}
RENDER.caderno = () => {
  if (CU.view === 'rev') return cdRevisao();
  if (CU.view === 'fim' && CU.res) return cdFimHtml();
  const CI = CD.itens.filter(cdConta), nqe = CD.itens.length - CI.length;
  const L = cdFiltra(), tot = CI.length, hj = CI.filter(x => !x.dom && x.prox <= hoje()).length, dom = CI.filter(x => x.dom).length;
  const pm = {}; CI.forEach(x => { const k = x.motivo || '-'; pm[k] = (pm[k] || 0) + 1; });
  const pd = {}; CI.filter(x => !x.dom).forEach(x => { pd[x.disc] = (pd[x.disc] || 0) + 1; });
  const maxm = Math.max(1, ...Object.values(pm)), maxd = Math.max(1, ...Object.values(pd));
  const top = Object.entries(pm).filter(([k]) => k !== '-').sort((a, b) => b[1] - a[1])[0];
  return `<div class="stack">
  <div class="grid g4">
    <div class="card tile"><div class="label">No caderno</div><div class="big">${tot}</div><div class="sub">${tot - dom} ainda não dominadas${nqe ? ` · ${nqe} com erro (fora da conta)` : ''}</div></div>
    <div class="card tile"><div class="label">Revisar hoje</div><div class="big" style="${hj ? 'color:var(--bad)' : ''}">${hj}</div><div class="sub">${hj > CD_LOTE ? `em lotes de ${CD_LOTE}` : 'repetição espaçada'}</div></div>
    <div class="card tile"><div class="label">Dominadas</div><div class="big" style="color:var(--good)">${dom}</div><div class="sub">${pct(dom, tot)}% do caderno</div></div>
    <div class="card tile"><div class="label">Motivo nº 1</div><div class="big" style="font-size:1.15rem;line-height:1.2">${top ? esc(MOT[top[0]]) : '—'}</div><div class="sub">${top ? top[1] + ' questões' : 'marque os motivos'}</div></div>
  </div>
  <div class="row"><button class="btn primary" data-act="cdr-start" ${hj ? '' : 'disabled'}>${hj > CD_LOTE ? `Revisar ${CD_LOTE} das ${hj} de hoje` : `Revisar ${hj} de hoje`}</button><button class="btn" data-act="cdr-start" data-all="1" ${L.length ? '' : 'disabled'}>${L.length > CD_LOTE ? `Revisar ${CD_LOTE} das ${L.length} filtradas` : `Revisar as ${L.length} filtradas`}</button><button class="btn" data-act="cd-form">Lançar questão feita fora do app</button><button class="btn" data-act="cd-flash-todos" ${L.length ? '' : 'disabled'}>Filtradas viram flashcards</button><span class="small muted">${esc(CU.msg)}</span></div>
  <details class="small muted"><summary style="cursor:pointer">Como a contagem funciona</summary><p style="margin:6px 0 0">Toda questão errada entra no caderno e só sai da conta de "não dominadas" quando você acerta em 3 revisões espaçadas seguidas (intervalos de 3, 7 e 15 dias). Acertar hoje empurra a próxima revisão para daqui a 3 dias; errar volta para amanhã. "Revisar hoje" mostra só as que venceram, em lotes de até ${CD_LOTE} por vez.</p></details>
  <div id="cd-form-area"></div>
  ${tot ? `<div class="grid g2">
    <div class="card"><h3>Por que eu erro</h3>${Object.entries(pm).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<div class="hbar"><span class="small">${k === '-' ? '<i>sem motivo</i>' : esc(MOT[k])}</span><div class="bar"><i style="width:${pct(n, maxm)}%"></i></div><span class="num small">${n}</span></div>`).join('')}
      <p class="small muted" style="margin-top:8px">${cdDiagnostico(pm)}</p></div>
    <div class="card"><h3>Pendentes por disciplina</h3>${Object.entries(pd).sort((a, b) => b[1] - a[1]).map(([d, n]) => `<div class="hbar" style="--c:${discCor(d)}"><span class="small"><i class="dot" style="--c:${discCor(d)}"></i> ${esc(curto(discById(d)) || d)}</span><div class="bar"><i style="width:${pct(n, maxd)}%"></i></div><span class="num small">${n}</span></div>`).join('') || '<div class="empty">Nada pendente.</div>'}</div>
  </div>${cdSugCard(CI)}${cdRepCard(CI)}` : ''}
  <div class="card"><div class="fields">
    <label class="f">Buscar<input type="search" data-cu="q" value="${esc(CU.q)}" placeholder="palavra do enunciado ou da explicação"></label>
    <label class="f">Disciplina<select data-cu="disc"><option value="">Todas</option>${optsDisc(CU.disc)}</select></label>
    <label class="f">Motivo<select data-cu="mot"><option value="">Todos</option><option value="-" ${CU.mot === '-' ? 'selected' : ''}>Sem motivo</option>${MOTIVOS.map(([k, n]) => `<option value="${k}" ${CU.mot === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="f">Situação<select data-cu="st">${[['pend', 'Pendentes'], ['hoje', 'Revisar hoje'], ['dom', 'Dominadas'], ['acerto', 'Acertos no chute'], ['all', 'Todas']].map(([v, n]) => `<option value="${v}" ${CU.st === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="f">Reincidência<select data-cu="rep">${[['', 'Todas'], ['1', 'Errei 1 vez'], ['2', 'Errei 2 vezes'], ['3', 'Errei 3 vezes'], ['4', 'Errei 4+ vezes'], ['3plus', 'Errei 3+ vezes']].map(([v, n]) => `<option value="${v}" ${CU.rep === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  </div></div>
  ${L.slice(0, 60).map(cdCard).join('') || `<div class="empty">${tot ? 'Nada neste filtro.' : 'O caderno se enche sozinho: toda questão errada nas abas Questões, Simulados e Provas cai aqui. Você também pode lançar questões feitas em outros sites ou em livros.'}</div>`}
  ${L.length > 60 ? `<p class="small muted">Mostrando 60 de ${L.length}. Use os filtros.</p>` : ''}
  </div>`;
};
function cdDiagnostico(pm) {
  const t = Object.entries(pm).filter(([k]) => k !== '-').reduce((a, [, n]) => a + n, 0); if (t < 5) return 'Com 5 ou mais erros classificados, aparece aqui um diagnóstico.';
  const f = k => (pm[k] || 0) / t;
  if (f('conteudo') + f('esqueci') >= .5) return 'Mais da metade dos erros é de conteúdo ou esquecimento: aumente revisões espaçadas e reduza teoria nova até estabilizar.';
  if (f('literal') >= .25) return 'Muitos erros de literalidade: inclua blocos curtos de lei seca (aba Teoria · Lei seca) logo antes das questões.';
  if (f('interp') + f('pegadinha') + f('atencao') >= .4) return 'Seus erros são mais de leitura do que de conteúdo: sublinhe o comando (correta/incorreta, exceto) e releia a alternativa escolhida antes de marcar.';
  if (f('confundi') >= .25) return 'Confusão entre institutos parecidos: monte quadros comparativos (ex.: concussão x corrupção passiva x prevaricação).';
  return 'Erros distribuídos. Continue classificando: o padrão fica claro com mais dados.';
}
function cdRevisao() {
  const it = CU.fila[CU.i]; if (!it) { CU.view = 'home'; return RENDER.caderno(); }
  return `<div class="stack"><div class="card stack">
    <div class="row between"><b class="num">Revisão ${CU.i + 1} de ${CU.fila.length}</b><button class="btn sm ghost" data-act="cdr-sai">Encerrar</button></div>
    <div class="small muted">${esc(discNome(it.disc))}${it.tema ? ' · ' + esc(it.tema) : ''}${it.banca ? ' · ' + esc(it.banca) : ''}${it.motivo ? ' · da última vez: ' + esc(MOT[it.motivo]) : ''}${cdErr(it) > 1 ? ` · <b style="color:var(--bad)">já errei ${cdErr(it)}×</b>` : ''}</div>
    ${it.bt ? `<details class="q-bt"><summary>Texto-base</summary><div>${qH(it.bt)}</div></details>` : ''}
    <div class="q-enun">${it.enun ? cdTxt(it.enun) : '<i>Questão lançada sem enunciado. Tente lembrar o ponto cobrado antes de revelar.</i>'}</div>
    ${cdAltsHtml(it, CU.sel, CU.rev)}
    ${CU.rev ? `<div class="hint"><b>Gabarito: ${esc(it.gab || '—')}.</b> ${it.expl ? esc(it.expl) : '<span class="muted">Sem explicação anotada.</span>'}</div>
      <div class="row"><button class="btn primary" data-act="cdr-nota" data-ok="1">Acertei / lembrei</button><button class="btn" data-act="cdr-nota" data-ok="0">Errei de novo</button>${cdErr(it) >= 2 && !FC.cards.some(c => c.cad === it.id) ? `<button class="btn" data-act="cdr-flash">Virar flashcard (já errei ${cdErr(it)}×)</button>` : ''}</div>` : `<div class="row"><button class="btn primary" data-act="cdr-revela">${CU.sel ? 'Conferir' : 'Revelar resposta'}</button></div>`}
  </div></div>`;
}
// resultado da revisão do caderno de erros: mesmo formato da bateria normal
function cdFimHtml() {
  const R = CU.res.map(r => Object.assign({ it: cdItem(r.id) || {} }, r)), ok = R.filter(r => r.ok), er = R.filter(r => !r.ok);
  const ce = R.filter(r => (r.it.alts ? 0 : /^[CE]$/.test(r.it.gab || '')) && (r.sel || r.ok)), ceA = ce.filter(r => r.ok).length, ceE = ce.filter(r => !r.ok).length;
  const porTema = {}; R.forEach(r => { const t = r.it.tema || discNome(r.it.disc); const o = porTema[t] || (porTema[t] = { n: 0, a: 0 }); o.n++; if (r.ok) o.a++; });
  return `<div class="stack">
  <div class="card"><div class="row between"><h2 style="margin:0">Revisão do caderno de erros concluída</h2><span class="chip num">${R.length} questões · ${fmtMin(CU.fimMin || 1)}</span></div></div>
  <div class="grid g4">
    <div class="card tile"><div class="label">Acertos</div><div class="big" style="color:var(--good)">${ok.length}</div></div>
    <div class="card tile"><div class="label">Erros</div><div class="big" style="color:var(--bad)">${er.length}</div><div class="sub">erradas de novo</div></div>
    <div class="card tile"><div class="label">Aproveitamento</div><div class="big">${pct(ok.length, R.length)}%</div></div>
    ${ce.length ? `<div class="card tile"><div class="label">Nota Cebraspe (C/E)</div><div class="big" style="color:${ceA - ceE < 0 ? 'var(--bad)' : 'inherit'}">${ceA - ceE}</div><div class="sub">${ceA} certas − ${ceE} erradas, em ${ce.length} itens Certo/Errado</div></div>` : ''}
  </div>
  ${CU.msg ? `<div class="hint small">${esc(CU.msg)}</div>` : ''}
  <div class="card"><h3>Por tema</h3>${Object.entries(porTema).sort((a, b) => a[1].a / a[1].n - b[1].a / b[1].n).map(([t, v]) => `<div class="hbar"><span>${esc(t)}</span><div class="bar"><i style="width:${pct(v.a, v.n)}%"></i></div><span class="num">${v.a}/${v.n}</span></div>`).join('')}</div>
  <div class="row">${er.length ? `<button class="btn primary" data-act="cdr-refaz">Refazer as que errei de novo (${er.length})</button>` : ''}<button class="btn" data-act="cdr-sai">Voltar ao caderno</button></div>
  ${er.length ? `<h3 style="margin:4px 0 0">Errei de novo (${er.length})</h3>` : '<div class="empty">Você acertou todas.</div>'}
  ${er.map(r => { const it = r.it; return `<div class="card stack"><div class="row between"><span class="chip bad">errada${cdErr(it) > 1 ? ` · ${cdErr(it)}× no total` : ''}</span><span class="small muted">${esc(discNome(it.disc))}${it.tema ? ' · ' + esc(it.tema) : ''}${it.banca ? ' · ' + esc(it.banca) : ''}</span></div>
    ${it.enun ? `<div class="q-enun">${cdTxt(it.enun)}</div>` : '<i class="small muted">Questão lançada sem enunciado.</i>'}
    ${cdAltsHtml(it, r.sel, true)}
    <div class="hint"><b>Gabarito: ${esc(it.gab || '—')}.</b>${r.sel ? ` Você marcou ${esc(r.sel)}.` : ''} ${it.expl ? esc(it.expl) : '<span class="muted">Sem explicação anotada.</span>'}</div></div>`; }).join('')}
  </div>`;
}
function cdFormHtml() {
  return `<div class="card stack" style="background:var(--paper)"><h3>Lançar questão</h3><div class="fields">
    <label class="f">Disciplina<select id="cf-d">${optsDisc('port')}</select></label>
    <label class="f">Tema<input type="text" id="cf-t" placeholder="Ex.: crase"></label>
    <label class="f">Banca e ano / fonte<input type="text" id="cf-b" placeholder="Ex.: VUNESP 2023, QConcursos"></label>
    <label class="f">Resultado<select id="cf-r"><option value="erro">Errei</option><option value="acerto">Acertei no chute</option><option value="branco">Deixei em branco</option></select></label>
    <label class="f">Estilo<select id="cf-s"><option value="ME">Múltipla escolha</option><option value="CE">Certo ou Errado</option></select></label>
    <label class="f">Minha resposta<input type="text" id="cf-m" maxlength="1" placeholder="A–E ou C/E"></label>
    <label class="f">Gabarito<input type="text" id="cf-g" maxlength="1" placeholder="A–E ou C/E"></label>
    <label class="f">Motivo<select id="cf-mo"><option value="">—</option>${MOTIVOS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
    <label class="f wide">Enunciado (opcional, mas ajuda na revisão)<textarea id="cf-e"></textarea></label>
    <label class="f wide">Alternativas, uma por linha (opcional)<textarea id="cf-a"></textarea></label>
    <label class="f wide">Por que errei / o que aprendi<textarea id="cf-x"></textarea></label></div>
    <label class="chk"><input type="checkbox" id="cf-st" checked>Contar nas estatísticas de acerto (registra 1 questão no histórico)</label>
    <div class="row"><button class="btn primary" data-act="cd-salva">Salvar no caderno</button><button class="btn" data-act="cd-form-x">Cancelar</button><span class="small muted" id="cf-msg"></span></div></div>`;
}
const A_CD = {
  'cd-mot': el => { const it = cdItem(el.dataset.id); if (!it) return; it.motivo = it.motivo === el.dataset.k ? '' : el.dataset.k; save('caderno'); render(); },
  'cd-chute': el => { const q = QZ.run && QZ.run.qs.find(x => String(x.i) === el.dataset.qi); if (!q) return; const it = cdDeBanco(q, QZ.run.resp[q.i], 'acerto'); it.motivo = 'chute'; save('caderno'); render(); },
  'cd-abre': el => { CU.edit = CU.edit === el.dataset.id ? null : el.dataset.id; render(); },
  'cd-dom': el => { const it = cdItem(el.dataset.id); it.dom = !it.dom; if (!it.dom) { it.nivel = 0; it.prox = hoje(); } save('caderno'); render(); },
  'cd-del': el => { if (el.dataset.ok !== '1') { el.dataset.ok = '1'; el.textContent = 'Confirmar exclusão'; return; } CD.itens = CD.itens.filter(x => x.id !== el.dataset.id); save('caderno'); render(); },
  'cd-form': () => { $('#cd-form-area').innerHTML = cdFormHtml(); },
  'cd-form-x': () => { $('#cd-form-area').innerHTML = ''; },
  'cd-salva': () => {
    const g = id => $('#' + id).value.trim(); const st = g('cf-s'), gab = g('cf-g').toUpperCase(), minha = g('cf-m').toUpperCase();
    const alts = $('#cf-a').value.split('\n').map(s => s.trim()).filter(Boolean);
    if (gab && !(st === 'CE' ? 'CE' : 'ABCDE').includes(gab)) { $('#cf-msg').textContent = 'Gabarito inválido.'; return; }
    const disc = g('cf-d'), res = g('cf-r');
    cdNovo({ origem: 'manual', disc, mat: discNome(disc), tema: g('cf-t'), banca: g('cf-b'), enun: g('cf-e'), alts: st === 'ME' && alts.length >= 2 ? alts : null, gab, minha, res, motivo: g('cf-mo') || (res === 'acerto' ? 'chute' : ''), expl: g('cf-x') });
    if ($('#cf-st').checked) { SES.unshift({ id: uid('s'), ciclo: P.ciclo.numero, data: hoje(), cat: 'Questões', disc, bloco: '', min: 0, topico: g('cf-t') || 'Questão avulsa', topicoId: '', material: g('cf-b') || 'Caderno de erros', fim: false, ac: res === 'acerto' ? '1' : '0', er: res === 'acerto' ? '0' : '1', p0: '', p1: '', nota: '', conta: false, revs: [] }); save('sessoes'); }
    CU.msg = 'Questão salva no caderno.'; render();
  },
  'cdr-refaz': () => { const ids = new Set(CU.res.filter(r => !r.ok).map(r => r.id)); CU.fila = CD.itens.filter(x => ids.has(x.id)); CU.i = 0; CU.sel = null; CU.rev = false; CU.view = 'rev'; CU.t0 = Date.now(); CU.acertos = 0; CU.res = []; render(); window.scrollTo(0, 0); },
  'cdr-start': el => { const base = el.dataset.all ? cdFiltra() : CD.itens.filter(x => cdConta(x) && !x.dom && x.prox <= hoje()); CU.fila = qEmbaralha(base).slice(0, CD_LOTE); CU.i = 0; CU.sel = null; CU.rev = false; CU.view = 'rev'; CU.t0 = Date.now(); CU.acertos = 0; CU.res = []; render(); },
  'cd-flash-rein': () => { let n = 0; CD.itens.filter(x => cdConta(x) && cdSugFlash(x)).forEach(it => { if (fcDoCaderno(it)) n++; }); CU.msg = `${n} questão(ões) reincidente(s) viraram flashcards (baralhos "Caderno de erros").`; render(); },
  'cdr-flash': () => { const it = CU.fila[CU.i]; if (it && fcDoCaderno(it)) toast('Virou flashcard (baralho Caderno de erros)', 'azul'); render(); },
  'cd-rep': el => { CU.rep = CU.rep === el.dataset.k ? '' : el.dataset.k; render(); },
  'cdr-resp': el => { CU.sel = CU.sel === el.dataset.l ? null : el.dataset.l; render(); },
  'cdr-revela': () => { CU.rev = true; render(); },
  'cdr-nota': el => {
    const it = CU.fila[CU.i], ok = el.dataset.ok === '1' && (!CU.sel || CU.sel === it.gab);
    it.hist = (it.hist || []).concat([[hoje(), ok ? 1 : 0]]);
    (CU.res || (CU.res = [])).push({ id: it.id, ok, sel: CU.sel });
    if (ok) { it.nivel = Math.min(CD_INT.length - 1, (it.nivel || 0) + 1); it.prox = addDias(hoje(), CD_INT[it.nivel]); CU.acertos++; if (it.hist.slice(-2).every(h => h[1]) && it.hist.length >= 2 && it.nivel >= 3) it.dom = true; }
    else { it.nivel = 0; it.prox = addDias(hoje(), 1); it.n = (it.n || 1) + 1; }
    save('caderno'); CU.i++; CU.sel = null; CU.rev = false;
    if (CU.i >= CU.fila.length) { const min = Math.max(1, Math.round((Date.now() - CU.t0) / 60000)); const rest = CD.itens.filter(x => cdConta(x) && !x.dom && x.prox <= hoje()).length; CU.msg = `Revisão concluída: ${CU.acertos} de ${CU.fila.length} lembradas.${rest ? ` Ainda há ${rest} vencidas hoje (não couberam no lote de ${CD_LOTE}).` : ' Nada mais vence hoje.'} As erradas voltam amanhã; as certas, em 3 dias. Registre o tempo (${fmtMin(min)}) se quiser contar no ciclo.`; CU.fimMin = min; CU.view = 'fim'; }
    render(); window.scrollTo(0, 0);
  },
  'cdr-sai': () => { if (CU.view === 'rev' && CU.res && CU.res.length) { CU.fimMin = Math.max(1, Math.round((Date.now() - CU.t0) / 60000)); CU.msg = `Revisão encerrada antes do fim: ${CU.res.length} de ${CU.fila.length} feitas.`; CU.view = 'fim'; } else { CU.view = 'home'; CU.res = null; } render(); window.scrollTo(0, 0); },
  'conc-troca': el => trocarConcurso(el.dataset.id)
};

/* ================= TEORIA E LEI SECA ================= */
let TE = { dados: null, erro: '', disc: '', conc: 'ativo', aberto: {}, cf: null, cfq: '', cfmsg: '', modo: 'teoria' };
async function teCarrega() {
  if (TE.dados || TE.erro || TE.load) return;
  TE.load = true;
  try { const r = await fetch('data/teoria.json'); if (!r.ok) throw new Error('HTTP ' + r.status); TE.dados = await r.json(); } catch (e) { TE.erro = 'Não consegui carregar os resumos (' + (e.message || e) + ').'; }
  if (aba === 'teoria') render();
}
async function cfCarrega() {
  if (TE.cf || TE.cfLoad) return;
  TE.cfLoad = true; TE.cfmsg = 'Carregando a Constituição…';
  try { const r = await fetch('data/cf.json'); TE.cf = await r.json(); TE.cf.forEach(a => { a._n = norm(a.t); }); TE.cfmsg = ''; } catch (e) { TE.cfmsg = 'Não consegui carregar o texto da Constituição.'; }
  if (aba === 'teoria') render();
}
function md(s) {
  const lines = String(s).split('\n'); let out = '', ul = 0;
  const inl = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
  const fecha = (n) => { while (ul > n) { out += '</ul>'; ul--; } };
  lines.forEach(l => {
    const m = l.match(/^(\s*)- (.*)/);
    if (m) { const lv = m[1].length >= 2 ? 2 : 1; while (ul < lv) { out += '<ul style="margin:4px 0;padding-left:20px">'; ul++; } fecha(lv); out += `<li style="margin:3px 0">${inl(m[2])}</li>`; return; }
    fecha(0);
    if (/^## /.test(l)) out += `<h3 style="margin:14px 0 4px">${inl(l.slice(3))}</h3>`;
    else if (/^> /.test(l)) out += `<div class="hint" style="margin:8px 0">${inl(l.slice(2))}</div>`;
    else if (l.trim()) out += `<p>${inl(l)}</p>`;
  });
  fecha(0); return out;
}
const DISC_BANCO = { civil: 'Direito Civil', const: 'Direito Constitucional', adm: 'Direito Administrativo', port: 'Língua Portuguesa', penal: 'Direito Penal', ppenal: 'Direito Processual Penal', pcivil: 'Direito Processual Civil', lgpd: 'LGPD e proteção de dados', matfin: 'Matemática Financeira', cont: 'Contabilidade Geral', econ: 'Economia: Macroeconomia', radar: 'ECA (Estatuto da Criança e do Adolescente)', peg: 'Pegadinhas de prova' };
function cfHit(a, toks) {
  let t = esc(a.t); toks.forEach(k => { if (k.length < 3) return; const re = new RegExp('(' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').split('').map(c => { const b = { a: '[aáàâã]', e: '[eéê]', i: '[ií]', o: '[oóôõ]', u: '[uúü]', c: '[cç]' }[c]; return b || c; }).join('') + ')', 'gi'); t = t.replace(re, '<b class="gr">$1</b>'); });
  return t.replace(/\n/g, '<br>');
}
RENDER.teoria = () => {
  teCarrega();
  const tabs = `<div class="row"><button class="btn ${TE.modo === 'teoria' ? 'primary' : ''}" data-act="te-modo" data-m="teoria">Resumos</button><button class="btn ${TE.modo === 'cf' ? 'primary' : ''}" data-act="te-modo" data-m="cf">Lei seca: Constituição</button></div>`;
  if (TE.modo === 'cf') {
    if (!TE.cf) cfCarrega();
    const toks = norm(TE.cfq).split(/\s+/).filter(Boolean);
    let res = [];
    if (TE.cf && toks.length) {
      const num = TE.cfq.trim().match(/^(?:art\.?\s*)?(\d+(?:-[a-z])?)$/i);
      res = num ? TE.cf.filter(a => a.n.toLowerCase() === num[1].toLowerCase()) : TE.cf.filter(a => toks.every(k => a._n.includes(k)));
    }
    return `<div class="stack">${tabs}<div class="card stack"><h2>Constituição Federal</h2><p class="small ink2" style="margin:0">Texto da edição do STF atualizada até a EC 138/2025, que você enviou. Busque por palavra (ex.: <i>dados pessoais</i>, <i>casa asilo</i>, <i>quinto</i>) ou por número (ex.: <i>art 37</i>). Os artigos do ADCT aparecem como "ADCT n".</p>
      <input type="search" id="cf-q" value="${esc(TE.cfq)}" placeholder="Buscar na CF" autocomplete="off"><span class="small muted">${esc(TE.cfmsg)}${TE.cf && toks.length ? res.length + ' artigo(s)' + (res.length > 40 ? ', mostrando 40' : '') : ''}</span></div>
      ${res.slice(0, 40).map(a => `<div class="card"><div class="row between"><b>Art. ${esc(a.n)}</b><span class="small muted">${esc(a.c)}</span></div><div class="small" style="margin-top:6px;line-height:1.6">${cfHit(a, toks)}</div></div>`).join('')}
      ${TE.cf && !toks.length ? `<div class="card"><h3>Atalhos</h3><div class="row">${['1', '3', '5', '12', '14', '21', '22', '24', '37', '41', '92', '93', '94', '95', '103'].map(n => `<button class="chip" data-act="cf-vai" data-n="${n}" style="cursor:pointer">art. ${n}</button>`).join('')}</div></div>` : ''}
    </div>`;
  }
  const D = TE.dados || [];
  const conc = TE.conc === 'ativo' ? P.ativo : TE.conc;
  const L = D.filter(x => (!TE.disc || x.disc === TE.disc) && (conc === 'todos' || x.conc.includes(conc)));
  const discs = [...new Set(D.map(x => x.disc))];
  const lidos = P.lidos || {};
  return `<div class="stack">${tabs}
  <div class="card stack"><h2>Resumos teóricos</h2>
    <p class="small ink2" style="margin:0">Escritos a partir do material que você enviou (resumão de Constitucional, livro de Administrativo, apostilas e resumos de Português, guia da LGPD, e-book de Matemática Financeira) e da lei seca. Cada resumo diz a fonte. O que é inferência minha está marcado. Leia, depois treine as questões do tema.</p>
    ${TE.erro ? `<div class="hint warn">${esc(TE.erro)}</div>` : ''}
    <div class="fields"><label class="f">Concurso<select data-te="conc"><option value="ativo" ${TE.conc === 'ativo' ? 'selected' : ''}>O que está em foco (${esc(concAtivo().curto || '')})</option>${Object.entries(P.concursos || {}).map(([k, c]) => `<option value="${k}" ${TE.conc === k ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}<option value="todos" ${TE.conc === 'todos' ? 'selected' : ''}>Todos</option></select></label>
    <label class="f">Disciplina<select data-te="disc"><option value="">Todas</option>${discs.map(d => `<option value="${d}" ${TE.disc === d ? 'selected' : ''}>${esc(discNome(d))}</option>`).join('')}</select></label></div>
    <span class="small muted num">${L.filter(x => lidos[x.id]).length} de ${L.length} lidos</span>
  </div>
  ${!TE.dados && !TE.erro ? '<div class="empty">Carregando…</div>' : ''}
  ${L.map(x => { const ab = TE.aberto[x.id]; return `<div class="card" style="--c:${discCor(x.disc)};border-left:4px solid var(--c)">
    <div class="row between" style="align-items:flex-start"><div style="min-width:0"><div class="label">${esc(discNome(x.disc))}</div><b>${esc(x.titulo)}</b><div class="small muted">${esc(x.fonte)}</div></div>
    <div class="row">${lidos[x.id] ? '<span class="chip good">lido</span>' : ''}<button class="btn sm" data-act="te-abre" data-id="${x.id}">${ab ? 'Fechar' : 'Ler'}</button></div></div>
    ${ab ? `<div style="margin-top:8px;line-height:1.55">${md(x.md)}</div>
    <div class="row" style="margin-top:10px"><button class="btn sm ${lidos[x.id] ? '' : 'primary'}" data-act="te-lido" data-id="${x.id}">${lidos[x.id] ? 'Desmarcar lido' : 'Marcar como lido'}</button><button class="btn sm" data-act="t-inicia" data-disc="${x.disc}" data-bloco="">Cronometrar estudo</button>${DISC_BANCO[x.disc] ? `<button class="btn sm" data-act="te-treina" data-m="${esc(DISC_BANCO[x.disc])}" data-q="${esc(x.titulo.split(/[:(]/)[0].trim())}">Treinar questões</button>` : ''}</div>` : ''}
  </div>`; }).join('')}
  </div>`;
};
const A_TE = {
  'te-modo': el => { TE.modo = el.dataset.m; render(); },
  'te-abre': el => { TE.aberto[el.dataset.id] = !TE.aberto[el.dataset.id]; render(); },
  'te-lido': el => { P.lidos = P.lidos || {}; P.lidos[el.dataset.id] = !P.lidos[el.dataset.id]; save('plano'); render(); },
  'te-treina': el => { QZ.view = 'home'; QZ.m = el.dataset.m; QZ.tema = ''; QZ.txt = ''; QZ.achadas = null; irPara('questoes'); setTimeout(() => qBusca(true), 50); },
  'cf-vai': el => { TE.cfq = 'art ' + el.dataset.n; render(); }
};

/* ================= PROVAS ANTERIORES ================= */
const PROVAS = [].concat([{ id: 'tjsp-oj-2024', arq: 'data/prova_tjsp2024.json', nome: 'TJSP · Oficial de Justiça (Capital) · VUNESP 2024 · versão 1', desc: '100 objetivas, gabarito oficial embutido: responda e toque em Corrigir. Questões de Direito com comentário e texto do artigo.', gab: 'DBCEABECDDACBEBDACEBBCEADAEBCCADDEBDECEADBDDCAEBCADEABCBDEADCBEDADCBEEAACBDECBDAECABDEBCEDAABBECADEA', ano: 2024 }, { id: 'mpes-eco', arq: 'data/prova_mpes.json', nome: 'MPES · Agente Técnico (Economista) · FGV · tipo 1', desc: '60 objetivas: 20 de conhecimentos básicos e 40 específicas. Sem gabarito no PDF enviado: cole o gabarito oficial da FGV para corrigir.', conc: 'outros' }], typeof PROVAS_EXTRA !== 'undefined' ? PROVAS_EXTRA : []);
PROVAS[0].conc = 'tjsp'; PROVAS[0].banca = 'VUNESP';
function provasOrdem() { const a = P.ativo || 'anpd'; return PROVAS.slice().sort((x, y) => ((x.conc === a ? 0 : x.conc === 'outros' ? 2 : 1) - (y.conc === a ? 0 : y.conc === 'outros' ? 2 : 1))); }
let PV = { id: null, dados: {}, i: 0, msg: '' };
async function pvAbre(id) {
  const p = PROVAS.find(x => x.id === id);
  if (!PV.dados[id]) { try { PV.dados[id] = await (await fetch(p.arq)).json(); } catch (e) { SU.msg = 'Não consegui carregar a prova.'; render(); return; } }
  CD.provas[id] = CD.provas[id] || { resp: {}, gab: '', t0: Date.now() }; PV.id = id; SU.view = 'prova'; render();
}
function pvGab(id) { const st = CD.provas[id]; return ((st && st.gab) || '').toUpperCase().replace(/[^A-EX*]/g, ''); }
function pvDisc(q) { if (q.disc) return q.disc; const d = QDISC(q.m || q.sec || ''); if (d && d !== 'rev' && P.disciplinas.some(x => x.id === d)) return d; return q.sec === 'Conhecimentos Específicos' ? 'econ' : 'rev'; }
function pvTexto(Q, k) { const q = Q[k]; if (!q.bt || (k > 0 && Q[k - 1].bt === q.bt)) return ''; return `<details class="card"><summary><b>Texto-base</b> <span class="small muted">(toque para abrir)</span></summary><div class="q-enun" style="white-space:pre-wrap;margin-top:8px">${qH(q.bt)}</div></details>`; }
function pvHtml() {
  const p = PROVAS.find(x => x.id === PV.id), Q = PV.dados[PV.id], st = CD.provas[PV.id], gab = pvGab(PV.id), corr = gab.length >= Q.length;
  let ac = 0, er = 0, br = 0; if (corr) Q.forEach((q, k) => { const g = gab[k], r = st.resp[q.n]; if (g === 'X' || g === '*') return; if (!r) br++; else if (r === g) ac++; else er++; });
  const ceb = !!p.ce;
  return `<div class="stack"><div class="card stack"><div class="row between"><h2>${esc(p.nome)}</h2><button class="btn sm" data-act="pv-sai">Voltar</button></div>
    <p class="small muted" style="margin:0">${esc(p.desc)} Respostas salvas automaticamente. ${Object.keys(st.resp).length} de ${Q.length} respondidas.</p>
    ${corr ? `<div class="grid g4"><div class="card tile"><div class="label">Acertos</div><div class="big" style="color:var(--good)">${ac}</div></div><div class="card tile"><div class="label">Erros</div><div class="big" style="color:var(--bad)">${er}</div></div><div class="card tile"><div class="label">Em branco</div><div class="big">${br}</div></div><div class="card tile"><div class="label">${ceb ? 'Nota líquida (C − E)' : 'Aproveitamento'}</div><div class="big">${ceb ? (ac - er) : pct(ac, ac + er + br) + '%'}</div>${ceb ? `<div class="sub">${pct(ac, ac + er + br)}% de acerto bruto</div>` : ''}</div></div>` : ''}
    ${p.gab ? '' : `<label class="f">Gabarito oficial (${Q.length} letras na ordem; use X para anulada)<input type="text" id="pv-gab" value="${esc(st.gab || '')}" placeholder="Ex.: ABDCE EBCAD ..."></label>`}
    <div class="row">${corr && p.gab ? `<button class="btn" data-act="pv-refaz">Refazer a prova</button>` : `<button class="btn primary" data-act="pv-corrige">${p.gab ? 'Finalizar e corrigir' : 'Corrigir'} (erros vão para o caderno)</button>`}<span class="small muted">${esc(PV.msg)}</span></div></div>
    ${Q.map((q, k) => { const r = st.resp[q.n], g = corr ? gab[k] : null; return `${pvTexto(Q, k)}<div class="card stack" id="pv-${q.n}"><div class="row between"><b>Questão ${q.n}</b><span class="small muted">${esc(q.sec)}</span>${g ? `<span class="chip ${g === 'X' || g === '*' ? '' : r === g ? 'good' : r ? 'bad' : 'warn'}">${g === 'X' || g === '*' ? 'anulada' : r === g ? 'certa' : r ? 'errada' : 'em branco'}</span>` : ''}</div>
      <div class="q-enun">${qH(q.e)}</div>
      ${(q.x && q.x.length ? q.x.map((t, i) => ['ABCDE'[i], t]) : [['C', 'Certo'], ['E', 'Errado']]).map(([l, t]) => { let c = r === l ? 'sel' : ''; if (g && g !== 'X') { c = l === g ? 'ok' : r === l ? 'no' : ''; } return `<div class="alt ${c}" data-tq="p:${q.n}" data-act="pv-resp" data-n="${q.n}" data-l="${l}" role="button" tabindex="0"><b>${q.x && q.x.length ? l : ''}</b><span>${qH(t)}</span></div>`; }).join('')}
      ${g && g !== 'X' && g !== '*' ? `<div class="hint"><b>Gabarito: ${q.x && q.x.length ? g : (g === 'C' ? 'Certo' : 'Errado')}.</b> ${q.r ? esc(q.r) : '<span class="muted">Sem comentário para esta questão.</span>'}${q.r ? artigosHtml(q.r, q.sec, p.ano || '') : ''}</div>` : ''}</div>`; }).join('')}
  </div>`;
}
const A_PV = {
  'pv-abre': el => pvAbre(el.dataset.id),
  'pv-refaz': () => { if (!confirm('Apagar suas respostas desta prova e começar de novo?')) return; CD.provas[PV.id] = { resp: {}, gab: '', t0: Date.now() }; PV.msg = ''; save('caderno'); render(); window.scrollTo(0, 0); },
  'pv-sai': () => { SU.view = 'home'; PV.id = null; render(); },
  'pv-resp': el => { const st = CD.provas[PV.id]; if (pvGab(PV.id).length >= PV.dados[PV.id].length) return; st.resp[el.dataset.n] = st.resp[el.dataset.n] === el.dataset.l ? undefined : el.dataset.l; if (!st.resp[el.dataset.n]) delete st.resp[el.dataset.n]; save('caderno'); const y = window.scrollY; render(); window.scrollTo(0, y); },
  'pv-corrige': () => {
    const st = CD.provas[PV.id], Q = PV.dados[PV.id], pp = PROVAS.find(x => x.id === PV.id); st.gab = pp.gab || $('#pv-gab').value; const gab = pvGab(PV.id);
    if (gab.length < Q.length) { PV.msg = `O gabarito tem ${gab.length} letras; são necessárias ${Q.length}.`; save('caderno'); render(); return; }
    let n = 0; const p = PROVAS.find(x => x.id === PV.id);
    const poucas = Object.keys(st.resp).length < Q.length / 2; Q.forEach((q, k) => { const g = gab[k], r = st.resp[q.n]; if (g === 'X' || g === '*' || r === g || (!r && poucas)) return; cdNovo({ origem: 'prova', qid: 'pv:' + PV.id + ':' + q.n, disc: pvDisc(q), mat: q.sec, tema: 'Questão ' + q.n, banca: p.nome, enun: q.e, alts: q.x && q.x.length ? q.x.slice() : null, gab: g, minha: r || '', res: r ? 'erro' : 'branco', rq: q.r || '', bt: q.bt || '' }); n++; });
    PV.msg = `${n} questão(ões) foram para o caderno de erros.${poucas ? ' Como você respondeu menos da metade, as em branco não foram enviadas.' : ''}`; save('caderno'); const y = window.scrollY; render(); window.scrollTo(0, y);
  }
};
Object.assign(A, A_CD, A_TE, A_PV);

/* ================= eventos ================= */
function lerValor(t) { return t.type === 'checkbox' ? t.checked : (t.dataset.t === 'n' ? (t.value === '' ? '' : +t.value) : t.value); }
function raiz(e) {
  e.addEventListener('click', ev => {
    const a = ev.target.closest('[data-act]'); if (a && A[a.dataset.act]) { if (!a.matches('input')) ev.preventDefault(); A[a.dataset.act](a, ev); return; }
    const g = ev.target.closest('[data-go]'); if (g) irPara(g.dataset.go);
  });
  e.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('.alt[data-act]')) { ev.preventDefault(); ev.target.click(); } });
  e.addEventListener('toggle', ev => { const t = ev.target; if (t.dataset && t.dataset.tp !== undefined) TOPEN[t.dataset.tp] = t.open; }, true);
  e.addEventListener('input', ev => {
    const t = ev.target;
    if (t.dataset.cd) { const it = cdItem(t.dataset.cd); if (it) { it[t.dataset.cdk] = t.value; save('caderno'); } return; }
    if (t.id === 'cf-q' || t.dataset.cu === 'q') { const id = t.id || ''; clearTimeout(window._srch); window._srch = setTimeout(() => { if (t.id === 'cf-q') TE.cfq = t.value; else CU.q = t.value; render(); const e = t.id === 'cf-q' ? $('#cf-q') : $('[data-cu="q"]'); if (e) { e.focus(); const n = e.value.length; try { e.setSelectionRange(n, n); } catch (_) { } } }, 350); return; }
    if (t.id === 'ds-txt') { DSU.texto = t.value; const w = t.value.trim() ? t.value.trim().split(/\s+/).length : 0; const c = $('#ds-cont'); if (c) c.textContent = w + ' palavras · ~' + Math.round(w / 11) + ' linhas'; return; }
    if (t.dataset.b && ['text', 'number', 'date', 'range'].includes(t.type) || t.matches('textarea[data-b]')) {
      setPath(P, t.dataset.b, lerValor(t)); save('plano');
      if (t.type === 'range') { const v = t.parentElement.querySelector('.val'); if (v) v.textContent = t.value; }
    }
  });
  e.addEventListener('change', ev => {
    const t = ev.target;
    if (t.dataset.b) { setPath(P, t.dataset.b, lerValor(t)); save('plano'); if (t.dataset.re !== undefined) { if (t.type === 'number') setTimeout(render, 250); else render(); } }
    if (t.dataset.hf) { HF[t.dataset.hf] = t.value; render(); }
    if (t.dataset.cu && t.dataset.cu !== 'q') { CU[t.dataset.cu] = t.value; render(); }
    if (t.dataset.te) { TE[t.dataset.te] = t.value; render(); }
    if (t.dataset.ds === 'eixo') { DSU.eixo = +t.value; render(); }
    if (t.id === 'r-disc') {
      refreshTopicos();
      const bs = $('#r-bloco'), cur = blocoById(bs.value);
      if (!cur || cur.disc !== t.value) { const mm = minPorBloco(); const nb = P.ciclo.blocos.find(b => b.disc === t.value && (mm[b.id] || 0) < b.min) || P.ciclo.blocos.find(b => b.disc === t.value); bs.value = nb ? nb.id : ''; }
    }
  });
}
['#view', '#modal-box', '#timer'].forEach(s => raiz($(s)));
document.addEventListener('change', e => { if (e.target.id === 'conc-troca') trocarConcurso(e.target.value); });
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) irPara(b.dataset.tab); });

document.addEventListener('input', e => { if (e.target.matches && e.target.matches('input[data-tn]')) { const t = $('#qz-tn-tot'); if (t) t.textContent = [...document.querySelectorAll('#view input[data-tn]')].reduce((s, x) => s + Math.max(0, Math.round(+x.value) || 0), 0); } });

/* Questões de compreensão (IA) por bloco da apostila ANPD */
const IA_SLUG = 'compreensao-anpd-ia';
function iaQtdBloco(id) { const L = QZ.dados[IA_SLUG]; if (!L) { if (!QZ._iaLoad) { QZ._iaLoad = 1; qCarrega([IA_SLUG]).then(() => aba === 'leiseca' && render()); } return 0; } return L.filter(q => q.ap === id).length; }
A['ia-bloco'] = async el => { await qCarrega([IA_SLUG]); const L = (QZ.dados[IA_SLUG] || []).filter(q => q.ap === el.dataset.id); if (!L.length) return; QZ.modo = 'imediato'; irPara('questoes'); qPratica(L.slice()); window.scrollTo(0, 0); };
