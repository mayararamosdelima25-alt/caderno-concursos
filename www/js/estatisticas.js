/* ================= CRONÔMETRO NAS QUESTÕES · REGISTRO DE RESPOSTAS · ESTATÍSTICAS ================= */
Object.assign(QZ, lsGet('qz_crono', { crono: 'off', lim: 3 }));
Object.assign(QZ, lsGet('qz_nota', { nota: 'padrao' }));
const fmtSeg = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return (m >= 60 ? Math.floor(m / 60) + 'h' + z2(m % 60) : m) + ':' + z2(s % 60); };
function qAcumula() { // soma o tempo da questão atual (até ela ser respondida)
  const r = QZ.run; if (!r || !r.qs) return; const q = r.qs[r.i]; const agora = Date.now();
  if (q && r.sec[q.i] == null) r.acc[q.i] = (r.acc[q.i] || 0) + (agora - r.tq) / 1000;
  r.tq = agora;
}
function qTempoAtual() { const r = QZ.run, q = r.qs[r.i]; return r.sec[q.i] != null ? r.sec[q.i] : (r.acc[q.i] || 0) + (Date.now() - r.tq) / 1000; }
function qClockTxt() { const r = QZ.run; if (!r) return ''; return `questão ${fmtSeg(qTempoAtual())} · total ${fmtSeg((Date.now() - r.t0) / 1000)}`; }
function qTempoResumo(f) {
  const v = Object.values(f.sec || {}).filter(x => x > 0); if (!v.length) return '';
  const tot = v.reduce((a, b) => a + b, 0), med = tot / v.length, acima = f.lim ? v.filter(x => x > f.lim).length : 0;
  return `<div class="card tile"><div class="label">Tempo por questão</div><div class="big">${fmtSeg(med)}</div><div class="sub">média · ${fmtSeg(tot)} no total${f.crono === 'lim' ? ` · ${acima} acima da meta de ${fmtSeg(f.lim)}` : ''}</div></div>`;
}
setInterval(() => {
  if (aba !== 'questoes' || QZ.view !== 'run' || !QZ.run || QZ.run.crono === 'off') return;
  const el = $('#qz-clock'); if (!el) return; el.textContent = qClockTxt();
  el.classList.toggle('bad', QZ.run.crono === 'lim' && qTempoAtual() > QZ.run.lim);
}, 1000);
(() => {
  const w = (k, antes) => { const o = A[k]; if (o) A[k] = (el, ev) => { antes(el, ev); o(el, ev); }; };
  ['qz-prox', 'qz-ant', 'qz-vai', 'qz-fim', 'qz-sai'].forEach(k => w(k, () => qAcumula()));
  w('qz-resp', () => { const r = QZ.run; if (!r) return; const q = r.qs[r.i]; if (r.modo === 'imediato' && r.resp[q.i] !== undefined) return; qAcumula(); if (r.modo === 'imediato') r.sec[q.i] = r.acc[q.i] || 0; });
})();

/* ---------- registro de cada resposta: [ts, matéria, tema, acertos, erros, segundos, origem, disc] ---------- */
let QL = { e: [], retro: 0 };
DOCS.qlog = () => QL;
APPLY.qlog = d => { if (d && Array.isArray(d.e)) QL = Object.assign({ retro: 0 }, d); };
function qlAdd(mat, tema, a, e, secs, src, disc, id) { if (!(a + e)) return; QL.e.push([Date.now(), mat || '—', tema || '', a, e, Math.round(secs || 0), src, disc || '', id || '']); if (QL.e.length > 60000) QL.e = QL.e.slice(-50000); save('qlog'); }
(() => {
  const _g = qGrava; qGrava = function (q, resp) { _g(q, resp); const ok = resp === q.g; const r = QZ.run; const secs = r && r.sec ? (r.sec[q.i] != null ? r.sec[q.i] : r.acc[q.i]) : 0; qlAdd(q.m, q.t, ok ? 1 : 0, ok ? 0 : 1, secs, 'banco', QDISC(q.m), q.i); };
  const _f = finalizarSim; finalizarSim = function () { const r = SU.run; _f(); if (!r) return; const seg = (Date.now() - r.t0) / 1000 / Math.max(1, r.qs.length); r.qs.forEach(q => { const x = r.resp[q.id]; if (!x) return; const ok = x === q.resp; qlAdd(discNome(q.disc), q.top, ok ? 1 : 0, ok ? 0 : 1, seg, 'simulado', q.disc); }); };
  const _r = salvarRegistro_; salvarRegistro_ = function () { const ids = new Set(SES.map(s => s.id)); _r(); const s = SES.find(x => !ids.has(x.id)); if (s && s.material !== 'Banco de questões do app') { const a = +s.ac || 0, e = +s.er || 0; if (a + e) qlAdd(discNome(s.disc), s.topico, a, e, 0, 'registro', s.disc); } };
  const o = A['pv-corrige']; if (o) A['pv-corrige'] = (el, ev) => { const st = CD.provas[PV.id]; const ja = st && st.qlog; o(el, ev); const Q = PV.dados[PV.id], gab = pvGab(PV.id); if (st && !ja && Q && gab.length >= Q.length) { st.qlog = 1; Q.forEach((q, k) => { const g = gab[k], r = st.resp[q.n]; if (!r || g === 'X' || g === '*') return; const disc = pvDisc(q); qlAdd(discNome(disc), q.sec, r === g ? 1 : 0, r === g ? 0 : 1, 0, 'prova', disc); }); save('caderno'); } };
  const c = A['cdr-nota']; if (c) A['cdr-nota'] = (el, ev) => { const it = CU.fila[CU.i]; c(el, ev); if (it) { const ok = el.dataset.ok === '1'; qlAdd(it.mat || discNome(it.disc), it.tema, ok ? 1 : 0, ok ? 0 : 1, 0, 'revisão', it.disc, (it.qid || '').replace(/^bq:/, '')); } };
})();
async function qlRetro(prog) { // histórico anterior ao registro detalhado
  if (QL.retro) return; const add = [];
  SES.forEach(s => { const a = +s.ac || 0, e = +s.er || 0; if (!(a + e) || s.material === 'Banco de questões do app' || s.cat === 'Simulado') return; add.push([parseISO(s.data).getTime() + 43200000, discNome(s.disc), s.topico || '', a, e, 0, 'registro', s.disc]); });
  SIM.tentativas.forEach(t => Object.entries(t.porDisc || {}).forEach(([d, v]) => add.push([parseISO(t.data).getTime() + 43200000, discNome(d), 'Simulado', v.ac, v.er, 0, 'simulado', d])));
  const ja = new Set(QL.e.filter(x => x[8] && x[6] === 'banco').map(x => x[8])); // respostas já registradas em detalhe não entram de novo
  const ids = new Set(); QPFX.forEach(p => Object.keys(QST[p] || {}).forEach(id => { if (!ja.has(id)) ids.add(id); }));
  if (ids.size) {
    if (!QZ.idx) await qIndice();
    const slugs = (QZ.idx ? QZ.idx.m : []).map(x => x.s); let k = 0;
    for (const s of slugs) { prog && prog(`Lendo o histórico do banco (${++k}/${slugs.length})…`); if (!(await qCarrega([s]))) break; }
    qTodas().forEach(q => { if (!ids.has(q.i)) return; const h = qHist(q.i); if (!h) return; add.push([(h[3] || 0) * 864e5 + 43200000, q.m, q.t, h[0], h[1], 0, 'banco', QDISC(q.m), q.i]); });
  }
  QL.e = add.concat(QL.e).sort((a, b) => a[0] - b[0]); QL.retro = 1; save('qlog');
}

/* ---------- página de estatísticas ---------- */
RENDER.estatisticas_antigo = RENDER.estatisticas;
const PESO_TJSP = { 'Língua Portuguesa': 15, 'Direito Processual Civil': 40 / 7, 'Direito Processual Penal': 40 / 7, 'Direito Penal': 40 / 7, 'Direito Constitucional': 40 / 7, 'Direito Administrativo': 40 / 7, 'Direito Civil': 40 / 7, 'Legislação especial e Normas da Corregedoria': 40 / 7, 'Matemática e Raciocínio Lógico': 7, 'Raciocínio Lógico e Matemática': 7, 'Informática': 5, 'Atualidades e Estatuto da Pessoa com Deficiência': 3 };
let ES = { mat: '', msg: '', calc: false };
// respostas de questões marcadas como "Questão com erro" no caderno não entram em nenhuma estatística
function qlE() { const s = qErrIds(); return s.size ? QL.e.filter(x => !s.has(x[8])) : QL.e; }
function agrega(filtro) {
  const L = qlE().filter(filtro || (() => true)); let a = 0, e = 0, s = 0, ns = 0;
  L.forEach(x => { a += x[3]; e += x[4]; if (x[5] > 0) { s += x[5]; ns += x[3] + x[4]; } });
  return { a, e, n: a + e, p: pct(a, a + e), seg: ns ? s / ns : 0 };
}
const semanaDe = ts => segunda(fmtISO(new Date(ts)));
function serieSemanal(filtro, n = 12) {
  const ini = addDias(segunda(hoje()), -7 * (n - 1)); const out = [];
  for (let i = 0; i < n; i++) { const w = addDias(ini, 7 * i), t0 = parseISO(w).getTime(), t1 = t0 + 7 * 864e5; const g = agrega(x => x[0] >= t0 && x[0] < t1 && (!filtro || filtro(x))); if (g.n) out.push({ y: g.p, x: fmtDataCurta(w), tip: `Semana de ${fmtDataCurta(w)}: ${g.p}% em ${g.n} questões` }); }
  return out;
}
function classe(g) { if (g.n < 10) return ['', 'pouco dado']; if (g.p >= 75) return ['good', 'forte']; if (g.p >= 60) return ['warn', 'regular']; return ['bad', 'precisa de atenção']; }
RENDER.estatisticas = () => {
  if (!QL.retro && !ES.calc) { ES.calc = true; ES.msg = 'Preparando o histórico…'; qlRetro(m => { ES.msg = m; const e = $('#es-msg'); if (e) e.textContent = m; }).then(() => { ES.msg = ''; if (aba === 'estatisticas') render(); }); }
  const agora = Date.now(), d7 = agora - 7 * 864e5, d14 = agora - 14 * 864e5, d30 = agora - 30 * 864e5;
  const G = agrega(), g7 = agrega(x => x[0] >= d7), gAnt = agrega(x => x[0] >= d14 && x[0] < d7);
  const delta = g7.n && gAnt.n ? g7.p - gAnt.p : null;
  const mats = {}; qlE().forEach(x => { (mats[x[1]] = mats[x[1]] || []).push(x); });
  const linhas = Object.keys(mats).map(m => { const g = agrega(x => x[1] === m), r = agrega(x => x[1] === m && x[0] >= d30), v = agrega(x => x[1] === m && x[0] < d30); return { m, g, tend: r.n >= 5 && v.n >= 5 ? r.p - v.p : null, peso: PESO_TJSP[m] || 0 }; }).sort((a, b) => b.g.n - a.g.n);
  const comDado = linhas.filter(l => l.g.n >= 10).sort((a, b) => b.g.p - a.g.p);
  const foco = linhas.filter(l => l.g.n >= 5).map(l => ({ ...l, pri: (100 - l.g.p) * (P.ativo === 'tjsp' ? (l.peso || 1) : 1) })).sort((a, b) => b.pri - a.pri).slice(0, 3);
  const dias = [...Array(14)].map((_, i) => { const d = addDias(hoje(), i - 13), t0 = parseISO(d).getTime(); const g = agrega(x => x[0] >= t0 && x[0] < t0 + 864e5); return { label: z2(parseISO(d).getDate()), v: g.n, tip: `${fmtDataCurta(d)}: ${g.n} questões, ${g.p}%`, hoje: d === hoje(), c: 'var(--azul)' }; });
  if (!ES.mat || !mats[ES.mat]) ES.mat = (linhas[0] || {}).m || '';
  const M = ES.mat ? matDetalhe(ES.mat, mats[ES.mat]) : '';
  return `<div class="stack">
  ${ES.msg ? `<div class="hint" id="es-msg">${esc(ES.msg)}</div>` : ''}
  <div class="card"><h2>Visão geral</h2>
    <div class="grid g4" style="margin-top:10px">
      <div class="card tile"><div class="label">Questões resolvidas</div><div class="big">${G.n.toLocaleString('pt-BR')}</div><div class="sub">${G.a.toLocaleString('pt-BR')} certas</div></div>
      <div class="card tile"><div class="label">Acerto geral</div><div class="big">${G.n ? G.p + '%' : '—'}</div><div class="sub">${G.n ? classe(G)[1] : 'resolva questões para ver'}</div></div>
      <div class="card tile"><div class="label">Últimos 7 dias</div><div class="big">${g7.n ? g7.p + '%' : '—'}</div><div class="sub">${g7.n} questões${delta != null ? ` · <b style="color:${delta >= 0 ? 'var(--good)' : 'var(--bad)'}">${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)} pts</b> vs semana anterior` : ''}</div></div>
      <div class="card tile"><div class="label">Tempo por questão</div><div class="big">${G.seg ? fmtSeg(G.seg) : '—'}</div><div class="sub">${G.seg ? 'média geral · detalhes abaixo' : 'resolva questões na aba Questões'}</div></div>
    </div></div>
  <div class="grid g2">
    <div class="card"><h3>Evolução do acerto por semana</h3>${linha(serieSemanal())}</div>
    <div class="card"><h3>Questões por dia (14 dias)</h3>${colunas(dias, { h: 130 })}</div>
  </div>
  ${esTempoCard()}
  <div class="card"><h2>Comparativo entre matérias</h2><p class="small muted" style="margin:0 0 8px">Barra = acerto. Classificação com 10 ou mais questões: forte (75% ou mais), regular (60 a 74%), precisa de atenção (menos de 60%). Seta = últimos 30 dias contra antes.</p>
    ${linhas.length ? linhas.map(l => { const [c, n] = classe(l.g); return `<div class="cmp" data-act="es-mat" data-m="${esc(l.m)}" role="button"><div class="cmp-h"><b>${esc(l.m)}</b><span class="chip ${c}">${n}</span>${l.tend != null ? `<span class="small" style="color:${l.tend >= 0 ? 'var(--good)' : 'var(--bad)'};font-weight:900">${l.tend >= 0 ? '▲' : '▼'}${Math.abs(l.tend)}</span>` : ''}<span class="sp"></span><span class="num small muted">${l.g.n} q</span></div><div class="bar" style="--c:${l.g.p >= 75 ? 'var(--good)' : l.g.p >= 60 ? 'var(--ouro)' : 'var(--bad)'}"><i style="width:${l.g.p}%"></i></div><div class="num small" style="text-align:right;font-weight:900">${l.g.p}%</div></div>`; }).join('') : '<div class="empty">Ainda não há questões registradas.</div>'}
    ${comDado.length >= 2 ? `<div class="grid g2" style="margin-top:12px"><div class="hint"><b>Mais forte:</b> ${esc(comDado[0].m)} (${comDado[0].g.p}%)</div><div class="hint warn"><b>Mais fraca:</b> ${esc(comDado[comDado.length - 1].m)} (${comDado[comDado.length - 1].g.p}%)</div></div>` : ''}
    ${foco.length ? `<div class="card" style="margin-top:12px;background:var(--ouro-soft);border-color:#FFD98A"><b>Onde vale mais a pena se dedicar${P.ativo === 'tjsp' ? ' (pesando o número de questões no edital do TJSP)' : ''}</b><ol style="margin:6px 0 0;padding-left:20px">${foco.map(f => `<li>${esc(f.m)}: ${f.g.p}% de acerto${f.peso ? `, cerca de ${Math.round(f.peso)} questões na prova` : ''}</li>`).join('')}</ol></div>` : ''}
  </div>
  <div class="card stack"><div class="row between"><h2>Por matéria</h2><select id="es-sel" style="width:auto;max-width:100%">${linhas.map(l => `<option ${l.m === ES.mat ? 'selected' : ''}>${esc(l.m)}</option>`).join('')}</select></div>${M || '<div class="empty">Escolha uma matéria.</div>'}</div>
  <details class="card"><summary style="margin:0"><b>Tempo de estudo, constância e cobertura do conteúdo</b></summary><div style="margin-top:12px">${_estAntigo()}</div></details>
  </div>`;
};
// tempo por questão: só respostas da aba Questões (cada registro = 1 questão, tempo medido sempre, com ou sem relógio na tela).
// Acima de 15 min conta como pausa (app aberto parado) e sai da conta.
function esTempoCard() {
  const T = qlE().filter(x => x[6] === 'banco' && x[5] > 0 && x[5] <= 900 && x[3] + x[4] === 1);
  if (T.length < 5) return `<div class="card"><h2>Tempo por questão</h2><div class="empty">Com 5 ou mais questões resolvidas na aba Questões, aparecem aqui sua média, a mediana e o tempo por matéria.</div></div>`;
  const med = a => { const v = a.map(x => x[5]).sort((p, q) => p - q), k = v.length >> 1; return v.length % 2 ? v[k] : (v[k - 1] + v[k]) / 2; };
  const avg = a => a.reduce((s, x) => s + x[5], 0) / a.length;
  const d7 = Date.now() - 7 * 864e5, u7 = T.filter(x => x[0] >= d7), ant = T.filter(x => x[0] < d7 && x[0] >= d7 - 7 * 864e5);
  const ok = T.filter(x => x[3]), er = T.filter(x => x[4]);
  const pm = {}; T.forEach(x => (pm[x[1]] = pm[x[1]] || []).push(x));
  const ms = Object.entries(pm).filter(([, a]) => a.length >= 5).map(([m, a]) => ({ m, v: med(a), n: a.length })).sort((a, b) => b.v - a.v), mx = Math.max(1, ...ms.map(x => x.v));
  const dias = [...Array(14)].map((_, i) => { const d = addDias(hoje(), i - 13), t0 = parseISO(d).getTime(); const a = T.filter(x => x[0] >= t0 && x[0] < t0 + 864e5); return { label: z2(parseISO(d).getDate()), v: a.length ? Math.round(avg(a)) : 0, tip: a.length ? `${fmtDataCurta(d)}: ${fmtSeg(avg(a))} em média (${a.length} questões)` : `${fmtDataCurta(d)}: sem questões`, hoje: d === hoje() }; });
  const dlt = u7.length >= 5 && ant.length >= 5 ? avg(u7) - avg(ant) : null;
  return `<div class="card"><h2>Tempo por questão</h2>
    <div class="grid g4" style="margin-top:10px">
      <div class="card tile"><div class="label">Média</div><div class="big">${fmtSeg(avg(T))}</div><div class="sub">${T.length.toLocaleString('pt-BR')} questões cronometradas</div></div>
      <div class="card tile"><div class="label">Mediana</div><div class="big">${fmtSeg(med(T))}</div><div class="sub">metade das questões abaixo disso</div></div>
      <div class="card tile"><div class="label">Últimos 7 dias</div><div class="big">${u7.length ? fmtSeg(avg(u7)) : '—'}</div><div class="sub">${dlt != null ? `<b style="color:${dlt <= 0 ? 'var(--good)' : 'var(--bad)'}">${dlt <= 0 ? '▼' : '▲'} ${fmtSeg(Math.abs(dlt))}</b> vs. semana anterior` : u7.length + ' questões'}</div></div>
      <div class="card tile"><div class="label">Certas × erradas</div><div class="big" style="font-size:1.2rem">${ok.length ? fmtSeg(avg(ok)) : '—'} · ${er.length ? fmtSeg(avg(er)) : '—'}</div><div class="sub">média nas que acertou · nas que errou</div></div>
    </div>
    <div class="grid g2" style="margin-top:12px">
      <div><h3>Média por dia (14 dias)</h3>${colunas(dias, { h: 120 })}</div>
      <div><h3>Mediana por matéria</h3>${ms.length ? ms.map(x => `<div class="hbar"><span class="small">${esc(x.m)}</span><div class="bar"><i style="width:${pct(x.v, mx)}%"></i></div><span class="num small">${fmtSeg(x.v)} <span class="muted">(${x.n})</span></span></div>`).join('') : '<div class="empty">Precisa de 5 questões por matéria.</div>'}</div>
    </div>
    <p class="small muted" style="margin:8px 0 0">Conta o tempo até você responder cada questão (o relógio na tela é opcional). Questões paradas por mais de 15 minutos ficam fora da conta.</p></div>`;
}
function matDetalhe(m, L) {
  const g = agrega(x => x[1] === m), temas = {};
  L.forEach(x => { const t = x[2] || 'Sem tema'; const o = temas[t] || (temas[t] = { t, a: 0, e: 0 }); o.a += x[3]; o.e += x[4]; });
  const T = Object.values(temas).map(o => ({ ...o, n: o.a + o.e, p: pct(o.a, o.a + o.e) })).filter(o => o.n >= 3);
  // listas disjuntas: metade de cima (acerto) e metade de baixo (erro, em % de erro)
  const ord = T.slice().sort((a, b) => b.p - a.p || b.n - a.n), meio = Math.ceil(ord.length / 2);
  const fortes = ord.slice(0, meio).slice(0, 5), fracos = ord.slice(meio).map(o => ({ ...o, p: 100 - o.p })).sort((a, b) => b.p - a.p || b.n - a.n).slice(0, 5);
  const disc = (L.find(x => x[7]) || [])[7]; const mot = {}; CD.itens.filter(x => cdConta(x) && (x.mat === m || (disc && x.disc === disc))).forEach(x => { if (x.motivo) mot[x.motivo] = (mot[x.motivo] || 0) + 1; });
  const mx = Math.max(1, ...Object.values(mot));
  const lst = (arr, cor, rot, vazio) => arr.length ? arr.map(o => `<div class="hbar"><span class="small">${esc(o.t)}</span><div class="bar" style="--c:${cor}"><i style="width:${o.p}%"></i></div><span class="num small">${o.p}% ${rot} <span class="muted">(${o.n})</span></span></div>`).join('') : `<div class="small muted">${vazio}</div>`;
  return `<div class="grid g4"><div class="card tile"><div class="label">Questões</div><div class="big">${g.n}</div></div><div class="card tile"><div class="label">Acerto</div><div class="big">${g.p}%</div></div><div class="card tile"><div class="label">Tempo médio</div><div class="big">${g.seg ? fmtSeg(g.seg) : '—'}</div></div><div class="card tile"><div class="label">No caderno de erros</div><div class="big">${CD.itens.filter(x => x.mat === m || (disc && x.disc === disc)).length}</div></div></div>
    <div class="card"><h3>Evolução semanal</h3>${linha(serieSemanal(x => x[1] === m))}</div>
    <div class="grid g2"><div class="card"><h3>Temas em que mais acerta</h3>${lst(fortes, 'var(--good)', 'de acerto', 'Precisa de pelo menos 3 questões por tema.')}</div><div class="card"><h3>Temas em que mais erra</h3>${lst(fracos, 'var(--bad)', 'de erro', T.length ? 'Responda questões de pelo menos 2 temas (3 por tema) para comparar.' : 'Precisa de pelo menos 3 questões por tema.')}${fracos[0] ? `<button class="btn sm primary" style="margin-top:8px" data-act="es-treinar" data-m="${esc(m)}" data-t="${esc(fracos[0].t)}">Treinar "${esc(fracos[0].t.slice(0, 40))}"</button>` : ''}</div></div>
    ${Object.keys(mot).length ? `<div class="card"><h3>Por que você erra nesta matéria</h3>${Object.entries(mot).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<div class="hbar"><span class="small">${esc(MOT[k] || k)}</span><div class="bar"><i style="width:${pct(n, mx)}%"></i></div><span class="num small">${n}</span></div>`).join('')}</div>` : ''}`;
}
const _estAntigo = (() => { const f = RENDER.estatisticas_antigo; return () => (f ? f() : ''); })();
Object.assign(A, {
  'es-mat': el => { ES.mat = el.dataset.m; render(); setTimeout(() => { const s = $('#es-sel'); if (s) s.scrollIntoView({ block: 'center' }); }, 50); },
  'es-treinar': el => { QZ.view = 'home'; QZ.m = (QZ.idx && QZ.idx.m.some(x => x.m === el.dataset.m)) ? el.dataset.m : ''; QZ.tema = el.dataset.t; QZ.txt = ''; irPara('questoes'); setTimeout(() => qBusca(true).then(() => { if (QZ.achadas && QZ.achadas.length) qPratica(); }), 60); }
});
document.addEventListener('change', e => { if (e.target.id === 'es-sel') { ES.mat = e.target.value; render(); } });

/* ---------- questão com gabarito suspeito ---------- */
A['qz-susp'] = el => { P.qsusp = P.qsusp || []; if (!P.qsusp.includes(el.dataset.qi)) P.qsusp.push(el.dataset.qi); save('plano'); toast('Questão ocultada das próximas buscas. Obrigado por avisar.', 'azul'); el.disabled = true; el.textContent = 'Ocultada'; };

/* ---------- aviso de nova versão do app instalado ---------- */
const UPD = { url: 'https://raw.githubusercontent.com/mayararamosdelima25-alt/caderno-concursos/main/www/versao.json', nova: null };
const cmpVer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };
(async () => {
  const nativo = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()); if (!nativo) return;
  try { const v = await (await fetch(UPD.url + '?t=' + Date.now(), { cache: 'no-store' })).json(); if (v && cmpVer(v.versao, APP_VERSAO) > 0) { UPD.nova = v; if (aba === 'hoje') render(); } } catch (e) { }
})();
const _heroUpd = RENDER.hoje; RENDER.hoje = () => (UPD.nova ? `<div class="card" style="border-color:var(--azul);background:var(--azul-soft)"><div class="row between"><div><b>Nova versão ${esc(UPD.nova.versao)} disponível</b><div class="small ink2">${esc(UPD.nova.notas || '')}</div><div class="small muted">Baixe e instale por cima: seus dados continuam no aparelho.</div></div><a class="btn primary" href="${esc(UPD.nova.apk)}" target="_blank" rel="noopener">Baixar atualização</a></div></div>` : '') + _heroUpd();
