/* ================= PLANO DE ESTUDOS POR DATA (TJSP OJ + ANPD) =================
   Cada dia da planilha vira o ciclo do dia: os blocos de hoje são os itens daquela data.
   Progresso: minutos registrados no bloco (cronômetro ou registro manual) ou marcação "feito". */
const CR = { dados: null, carregando: false, ver: null };
const CR_FASES = [
  { ini: '2026-12-13', fim: '2027-02-21', nome: '1ª passada do OJ + conteúdo da ANPD', desc: 'Até 21/12: 6 h por dia. A partir de 22/12 (edital da ANPD): dia útil com os blocos do OJ (cerca de 4 h 45) e a ANPD em subitens da sua apostila (cerca de 6 h 30 por dia útil, de 23/12 a 11/03), em cinco frentes paralelas: Proteção de Dados; Regulação, Ética e Dir. Adm.; Riscos, Metodologia e Const./Adm.; Políticas Digitais e Gestão Pública; Português. Fecha o dia com 30 min de perguntas de compreensão (IA) e itens C/E. Sábado: bateria ou simulado da ANPD. Domingo: bateria ou simulado do OJ + 1 h de lei seca da ANPD. Folgas em 24, 25, 30 e 31/12 e 01/01.' },
  { ini: '2027-02-22', fim: '2027-03-14', nome: 'Revisão do OJ + conteúdo da ANPD', desc: 'Os blocos do OJ revisam artigos já vistos (flashcards, caderno de erros e questões VUNESP); a ANPD segue com conteúdo novo até 12/03. Véspera em 13/03 e prova do OJ em 14/03 à tarde, sem ANPD nesses dois dias.' },
  { ini: '2027-03-15', fim: '2027-03-17', nome: 'Buffer da ANPD', desc: 'Três dias para recuperar sessões atrasadas da ANPD. Em dia? Baterias C/E, lei seca e discursiva.' },
  { ini: '2027-03-18', fim: '2027-04-18', nome: 'Reta final da ANPD', desc: 'Só revisão e questões, sem conteúdo novo: lei seca, Proteção de Dados, dois blocos de específicos, básicos, Português, discursiva, 30 itens mistos e caderno de erros (12 h). Simulado completo de 5 h aos sábados, à tarde. Prova da ANPD em 18/04/2027 (domingo, tarde).' }
];
const CR_V = 5; // versão do Plano (OJ + ANPD Cargo 3, edital de 2026): ao mudar, as fases são refeitas
const crOn = () => !!(P.crono && P.crono.on);
const crId = (d, i) => 'cr-' + d + '-' + i;
const crDia = d => CR.dados && CR.dados.dias.find(x => x.d === d);
async function crCarrega() {
  if (CR.dados || CR.carregando) return; CR.carregando = true;
  try { CR.dados = await (await fetch('data/cronograma_tjsp.json')).json(); } catch (e) { CR.erro = 'Não consegui carregar o Plano.'; }
  if (typeof lsCarregaA === 'function') lsCarregaA();
  CR.carregando = false;
  if (CR.dados && !P.crono) P.crono = { on: true, feitos: {}, dia: '' };
  if (crSinc()) { save('plano'); }
  if (['hoje', 'plano'].includes(aba)) render();
}
function crFasesApp() {
  const T = [bk('port', 'Português (45 min)', 45), bk('rev', 'OJ 1 · lei seca do dia (50 min)', 50), bk('rev', 'OJ 2 · lei seca do dia (50 min)', 50), bk('rev', 'OJ 3 · lei seca do dia (50 min)', 50), bk('const', 'CF/Adm (30 min)', 30), bk('rl', 'Gerais do OJ (30 min)', 30), bk('rev', 'Revisão e flashcards (30 min)', 30),
    bk('lgpd', 'ANPD A · Proteção de Dados: subitens da apostila (55 min)', 55), bk('reg', 'ANPD B · Regulação, Ética e Dir. Adm.: subitens (95 min)', 95), bk('riscos', 'ANPD C · Riscos, Metodologia e Const./Adm.: subitens (110 min)', 110), bk('polpub', 'ANPD D · Políticas Digitais e Gestão Pública: subitens (80 min)', 80), bk('port', 'ANPD E · Português Cebraspe (25 min)', 25), bk('rev', 'ANPD F · compreensão (IA), C/E e caderno de erros (30 min)', 30)];
  return CR_FASES.map((f, i) => ({ id: 'crono', v: CR_V, nome: f.nome, semanas: Math.ceil((difDias(f.fim, f.ini) + 1) / 7), desc: f.desc + ' Os blocos de cada dia vêm do Plano.', blocos: T }));
}
function crSinc() { // monta o ciclo de hoje a partir da planilha; true se mudou algo
  if (!crOn() || !CR.dados) return false;
  let mudou = false;
  const velho = fs => !fs || !fs[0] || fs[0].id !== 'crono' || fs[0].v !== CR_V;
  ['tjsp', 'anpd'].forEach(k => { // o Plano por data é um só para os dois concursos
    const C = P.concursos && P.concursos[k];
    if (!(P.ativo === k ? velho(P.fases) : (C && velho(C.fases)))) return;
    if (P.ativo === k) { P.fases = crFasesApp(); P.cfg.inicio = '2026-12-14'; } else { C.fases = crFasesApp(); C.inicio = '2026-12-14'; }
    P.cfg.metaDia = 675; P.cfg.diasEstudo = [0, 1, 2, 3, 4, 5, 6]; // dia útil ≈ 11 h 15; sábado ANPD, domingo OJ
    mudou = true;
  });
  if (mudou) P.crono.dia = ''; // Plano novo: o ciclo de hoje é refeito com os blocos novos
  const d = hoje(); if (P.crono.dia === d && P.ciclo.faseAplicada === 'crono' && P.ciclo.blocos.length) return mudou;
  // dia sem estudo (domingo, folga): o ciclo já vem montado com o próximo dia de estudo
  const base = crProxDiaEstudo(d); P.crono.dia = d; P.crono.base = base ? base.d : ''; P.ciclo.numero++; P.ciclo.faseAplicada = 'crono';
  P.ciclo.blocos = base ? base.i.map((it, i) => ({ id: crId(base.d, i), disc: it.d, foco: it.t, min: it.m })).filter(b => b.min > 0) : [];
  return true;
}
function crProxDiaEstudo(d) { return CR.dados ? CR.dados.dias.find(x => x.d >= d && x.i.some(it => it.m > 0)) : null; }
function crItemDeId(id) { const m = String(id).match(/^cr-(\d{4}-\d{2}-\d{2})-(\d+)$/), dia = m && crDia(m[1]); return dia ? dia.i[+m[2]] : null; }
function crMinMap() { const m = {}; SES.forEach(s => { if (s.bloco && /^cr-/.test(s.bloco)) m[s.bloco] = (m[s.bloco] || 0) + (s.min || 0); }); return m; }
const crApFeito = it => !!(it.a && typeof AP !== 'undefined' && AP.sub[it.a] && apSubFeito(AP.sub[it.a].s)); // subitem da apostila concluído (aqui ou no Edital ANPD)
function crFeito(d, i, it, mm) { const id = crId(d, i); return !!(P.crono.feitos[id] || (it.m > 0 && (mm[id] || 0) >= it.m) || crApFeito(it)); }
function crPendentes(ate) { // itens de dias anteriores a "ate" ainda não feitos
  const mm = crMinMap(), out = [];
  (CR.dados ? CR.dados.dias : []).forEach(x => { if (x.d >= ate || x.d < '2026-12-13') return; x.i.forEach((it, i) => { if (it.m > 0 && !crFeito(x.d, i, it, mm)) out.push({ d: x.d, i, it }); }); });
  return out;
}

/* ganchos no ciclo: marcação manual conta como bloco cumprido; o dia fecha uma vez */
const _crMpb = minPorBloco;
minPorBloco = function () { const m = _crMpb(); if (crOn()) Object.assign(m, crMinMap()); if (P.crono && P.crono.feitos) P.ciclo.blocos.forEach(b => { if (P.crono.feitos[b.id]) m[b.id] = Math.max(m[b.id] || 0, +b.min || 0); }); return m; };
const _crVc = verificarCiclo;
verificarCiclo = function () {
  if (!crOn() || !P.ciclo.blocos.some(b => /^cr-/.test(b.id))) return _crVc();
  const m = minPorBloco(), bl = P.ciclo.blocos;
  if (bl.length && bl.every(b => (m[b.id] || 0) >= (+b.min || 0)) && P.crono.fechado !== P.crono.dia) { P.crono.fechado = P.crono.dia; P.ciclo.concluidos++; save('plano'); toast('Plano do dia concluído!', 'ouro'); return true; }
  return false;
};
const _crPb = proximoBloco;
proximoBloco = function () { // com o Plano ligado, o próximo bloco vem direto do Plano: dia do ciclo → atrasados → próximos dias
  if (!crOn() || !CR.dados) return _crPb();
  const mm = crMinMap(), h = hoje(), base = P.crono.base || h;
  const item = (x, i) => { const it = x.i[i]; return { id: crId(x.d, i), disc: it.d, foco: it.t, min: it.m, data: x.d }; };
  const pend = x => x.i.findIndex((it, i) => it.m > 0 && !crFeito(x.d, i, it, mm));
  const db = crDia(base); if (db) { const i = pend(db); if (i >= 0) return item(db, i); }
  for (const x of CR.dados.dias) { if (x.d < '2026-12-13' || x.d === base) continue; const i = pend(x); if (i >= 0) return item(x, i); }
  return null;
};
const _crFa = faseAtual;
faseAtual = function () {
  if (!crOn() || !P.fases[0] || P.fases[0].id !== 'crono') return _crFa();
  const d = hoje(); if (d < CR_FASES[0].ini) return { i: 0, sem: 0, de: P.fases[0].semanas, antes: difDias(CR_FASES[0].ini, d) };
  let i = CR_FASES.findIndex(f => d >= f.ini && d <= f.fim); if (i < 0) i = CR_FASES.length - 1;
  const f = CR_FASES[i]; return { i, sem: Math.floor(difDias(d, f.ini) / 7) + 1, de: P.fases[i].semanas };
};
const _crPth = proxTopicoHtml;
proxTopicoHtml = function (disc) {
  const nb = proximoBloco();
  if (nb && /^cr-/.test(nb.id)) {
    const it = crItemDeId(nb.id), dt = nb.id.slice(3, 13), h = hoje();
    const aviso = dt < h ? `<span class="chip bad">atrasado de ${fmtDataCurta(dt)}</span>` : dt > h ? `<span class="chip">${P.crono.base === dt && !nb.cr ? 'próximo dia de estudo' : 'adiantando'}: ${fmtDataCurta(dt)}</span>` : '';
    const lei = it && it.l ? `<button class="btn sm" data-act="cr-lei" data-lei="${it.l[0]}" data-k="${esc(it.l[1])}">Abrir na lei seca</button>` : '';
    return aviso || lei ? `<div class="row" style="margin:2px 0 6px;gap:6px">${aviso}${lei}</div>` : '';
  }
  return _crPth(disc);
};

// próximo item de discursiva a partir de hoje (dia, índice): é onde aparece a discursiva a refazer
function crProxDisc() {
  const h = hoje(); if (!CR.dados) return null;
  for (const dia of CR.dados.dias) { if (dia.d < h) continue; const k = (dia.i || []).findIndex(x => /^Discursiva/i.test(x.t || '')); if (k >= 0) return dia.d + '|' + k; }
  return null;
}
function crRefazHtml(d, i, it) {
  if (typeof dsRefazer !== 'function' || !/^Discursiva/i.test(it.t || '') || crProxDisc() !== d + '|' + i) return '';
  const rf = dsRefazer(); if (!rf.length) return ''; const t = rf[0];
  return `<div class="hint small" style="margin-top:6px;border-left:4px solid var(--bad)"><b>Refazer também:</b> ${esc(t.titulo)} (correção ${String(t.nf).replace('.', ',')}/10 em ${fmtDataCurta(t.data)})${rf.length > 1 ? ` · +${rf.length - 1} na lista da aba Discursiva` : ''} <button class="btn sm" data-act="ds-treina" data-id="${esc(t.casoId)}" style="margin-left:6px">Refazer</button></div>`;
}
function crItemHtml(d, i, it, mm, ehHoje) {
  const id = crId(d, i), ok = crFeito(d, i, it, mm), f = mm[id] || 0;
  if (!it.m) return `<div class="row" style="border-top:1px solid var(--line);padding-top:6px"><span class="muted">${esc(it.t)}</span></div>`;
  return `<div class="row" style="border-top:1px solid var(--line);padding-top:6px;gap:8px;align-items:flex-start">
    <button class="btn sm ${ok ? 'primary' : ''}" data-act="cr-feito" data-id="${id}" aria-label="${ok ? 'Desmarcar' : 'Marcar como feito'}" title="Marcar como feito (sem registrar tempo)" style="min-width:36px">${ok ? '✓' : ''}</button>
    <div style="flex:1;min-width:0"><div style="${ok ? 'text-decoration:line-through;color:var(--muted)' : ''}"><i class="dot" style="--c:${discCor(it.d)};margin-right:6px"></i>${esc(it.t)}</div>
      <div class="small muted">${esc(discNome(it.d))} · ${fmtMin(it.m)}${f ? ` · ${fmtMin(f)} registrados` : ''}</div>${crRefazHtml(d, i, it)}</div>
 <div class="row" style="gap:4px">${it.a ? `<button class="btn sm ghost" data-act="cr-ap" data-a="${esc(it.a)}" data-bloco="${ok ? '' : id}" data-disc="${it.d}" title="Abre o subitem no Edital ANPD e liga o cronômetro neste bloco">Abrir</button>${typeof matBtnPlano === 'function' ? matBtnPlano(it.a) : ''}` : ''}${it.l ? `<button class="btn sm ghost" data-act="cr-lei" data-lei="${it.l[0]}" data-k="${esc(it.l[1])}" data-bloco="${ok ? '' : id}" data-disc="${it.d}" title="Abre a lei seca e liga o cronômetro neste bloco">Lei seca</button>` : ''}${ok ? '' : T.on && T.bloco === id ? '<span class="chip on">estudando</span>' : `<button class="btn sm primary" data-act="t-inicia" data-disc="${it.d}" data-bloco="${id}">Iniciar</button>`}</div></div>`;
}
function crCardHoje() {
  if (!CR.dados) { crCarrega(); return ''; }
  if (!crOn()) return '';
  const h = hoje(), v = CR.ver || h, dia = crDia(v), mm = crMinMap(), ehHoje = v === h;
  const prim = CR.dados.dias[0].d, ult = CR.dados.dias[CR.dados.dias.length - 1].d;
  const nav = `<div class="row" style="gap:4px"><button class="btn sm" data-act="cr-ver" data-n="-1" ${v <= prim ? 'disabled' : ''} aria-label="Dia anterior">‹</button>${ehHoje ? '' : '<button class="btn sm" data-act="cr-ver" data-n="0">Hoje</button>'}<button class="btn sm" data-act="cr-ver" data-n="1" ${v >= ult ? 'disabled' : ''} aria-label="Próximo dia">›</button></div>`;
  const d0 = new Date(v + 'T12:00:00').getDay();
  let corpo;
  if (!dia) corpo = `<p class="muted" style="margin:6px 0 0">${v < prim ? 'O Plano começa em ' + fmtData(prim) + '.' : 'O Plano termina em ' + fmtData(ult) + '.'}</p>`;
  else {
    const tot = dia.i.reduce((a, it) => a + it.m, 0), feitos = dia.i.filter((it, i) => it.m && crFeito(v, i, it, mm)), nIt = dia.i.filter(it => it.m).length;
    corpo = `<div class="small muted" style="margin:4px 0 6px">${esc(dia.f)} · ${feitos.length} de ${nIt} itens · ${fmtMin(tot)} planejados</div>
      <div class="bar"><i style="width:${pct(feitos.length, nIt || 1)}%"></i></div>
      <div class="stack" style="gap:6px;margin-top:8px">${dia.i.map((it, i) => crItemHtml(v, i, it, mm, ehHoje)).join('')}</div>`;
  }
  let atr = '';
  if (ehHoje) {
    const p = crPendentes(h);
    if (p.length) atr = `<details style="margin-top:10px"><summary><b style="color:var(--bad)">${p.length} ${p.length > 1 ? 'itens atrasados' : 'item atrasado'}</b> <span class="small muted">de dias anteriores (recupere no fim de semana)</span></summary><div class="stack" style="gap:6px;margin-top:8px">${p.slice(-40).reverse().map(x => `<div class="small muted" style="margin-top:4px">${fmtDataCurta(x.d)}</div>` + crItemHtml(x.d, x.i, x.it, mm, false)).join('')}${p.length > 40 ? `<p class="small muted">Mostrando os 40 mais recentes.</p>` : ''}</div></details>`;
  }
  return `<div class="card"><div class="row between"><div><div class="label">Plano do dia</div><h2 style="margin-top:4px">${ehHoje ? 'Hoje' : DIAS_LONGOS[d0][0].toUpperCase() + DIAS_LONGOS[d0].slice(1)} · ${fmtDataCurta(v)}</h2></div>${nav}</div>${corpo}${atr}
    <p class="small muted" style="margin:8px 0 0">"Iniciar" (aqui ou no Início) liga o mesmo cronômetro no bloco; "Lei seca" abre os artigos e também liga o cronômetro. O ✓ conclui o bloco: se o cronômetro estiver rodando nele, registra o tempo; se não houver tempo registrado, registra o tempo planejado (dá para editar no Histórico).</p></div>`;
}
function crCardPlano() {
  if (!CR.dados) { crCarrega(); return ''; }
  if (!P.crono) return '';
  const mm = crMinMap(), h = hoje();
  const linhas = CR_FASES.map(f => { let n = 0, ok = 0, min = 0; CR.dados.dias.forEach(x => { if (x.d < f.ini || x.d > f.fim) return; x.i.forEach((it, i) => { if (!it.m) return; n++; min += it.m; if (crFeito(x.d, i, it, mm)) ok++; }); }); const ag = h >= f.ini && h <= f.fim; return `<div class="row between" style="border-top:1px solid var(--line);padding-top:8px"><div style="min-width:0"><b>${esc(f.nome)}</b>${ag ? ' <span class="chip on">agora</span>' : ''}<div class="small muted">${fmtDataCurta(f.ini)} a ${fmtDataCurta(f.fim)} · ${n} itens · ${fmtMin(min)}</div></div><span class="chip ${ok === n && n ? 'good' : ''}">${pct(ok, n)}%</span></div>`; }).join('');
  const atr = crPendentes(h).length;
  return `<div class="card stack"><div class="row between"><div><div class="label">Plano por data</div><h2 style="margin-top:4px">${esc(CR.dados.nome)}</h2></div><button class="btn sm ${crOn() ? '' : 'primary'}" data-act="cr-liga">${crOn() ? 'Desligar' : 'Usar no ciclo'}</button></div>
    <p class="small ink2" style="margin:0">${crOn() ? 'Ligado: o ciclo de cada dia segue o Plano daquela data, e a fase atual segue as datas do Plano.' : 'Desligado: o ciclo volta às fases automáticas do app (lei seca por unidade).'}${atr ? ` <b style="color:var(--bad)">${atr} itens atrasados.</b>` : ''}</p>${linhas}</div>`;
}

const crInit = () => { if (CR.dados && !P.crono) { P.crono = { on: true, feitos: {}, dia: '' }; } };
const _crHoje = RENDER.hoje; RENDER.hoje = () => { crInit(); if (!CR.dados) crCarrega(); else if (crSinc()) save('plano'); return _crHoje(); };
const _crPlano = RENDER.plano; RENDER.plano = () => { crInit(); if (CR.dados && crSinc()) save('plano'); return `<div class="stack">${crCardPlano()}${crCardHoje()}${crOn() ? `<details class="card"><summary style="margin:0">Ciclo manual e fases (não precisa mexer: com o Plano ligado, o ciclo se monta sozinho todo dia)</summary><div style="margin-top:10px">${_crPlano()}</div></details>` : _crPlano()}</div>`; };

Object.assign(A, {
  'cr-feito': el => {
    const id = el.dataset.id, it = crItemDeId(id); if (!it) return;
    if (!P.crono.feitos[id] && crApFeito(it)) { apMarca(it.a, false); save('plano'); const y = window.scrollY; render(); window.scrollTo(0, y); return; } // feito pelo Edital ANPD: desmarca lá
    if (P.crono.feitos[id]) {
      if (it.a && crApFeito(it)) apMarca(it.a, false); // desmarcar: tira o tempo que o ✓ lançou
      delete P.crono.feitos[id]; for (let k = SES.length - 1; k >= 0; k--) if (SES[k].bloco === id && SES[k].auto === 'cr') SES.splice(k, 1);
      save('sessoes'); save('plano'); const y = window.scrollY; render(); window.scrollTo(0, y); return;
    }
    P.crono.feitos[id] = 1;
    if (it.a && (!it.p || it.p[0] === it.p[1])) apMarca(it.a, true); // última parte: o subitem fica feito no Edital ANPD
    if (T.on && T.bloco === id) { save('plano'); A['t-para'](); return; } // cronômetro neste bloco: para e abre o registro com o tempo real
    const ja = crMinMap()[id] || 0;
    if (ja < it.m) { SES.push({ id: uid('s'), ciclo: P.ciclo.numero, data: hoje(), cat: 'Teoria', disc: it.d, bloco: id, min: it.m - ja, topico: it.t.split(' — ')[0].slice(0, 140), topicoId: '', material: 'Plano (marcado como concluído)', fim: false, ac: '', er: '', p0: '', p1: '', nota: '', conta: true, auto: 'cr', revs: (P.cfg.rev || []).map(n => ({ id: uid('r'), int: n, due: addDias(hoje(), n), feita: null })) }); SES.sort((a, b) => a.data < b.data ? 1 : a.data > b.data ? -1 : 0); save('sessoes'); }
    verificarCiclo(); save('plano'); if (ja < it.m && typeof ganharXP === 'function') ganharXP(it.m - ja, { min: it.m - ja }, 'estudo');
    const y = window.scrollY; render(); window.scrollTo(0, y);
  },
  'cr-ver': el => { const n = +el.dataset.n; CR.ver = n === 0 ? null : addDias(CR.ver || hoje(), n); if (CR.ver === hoje()) CR.ver = null; render(); },
  'cr-liga': () => {
    if (!P.crono) P.crono = { on: false, feitos: {}, dia: '' };
    P.crono.on = !P.crono.on; P.crono.dia = '';
    if (P.crono.on) crSinc();
    else { const fs = fasesTJSP6(); if (P.ativo === 'tjsp') P.fases = fs; else if (P.concursos && P.concursos.tjsp) P.concursos.tjsp.fases = fs; const f = P.fases[faseAtual().i] || P.fases[0]; P.ciclo.numero++; P.ciclo.blocos = comIds(f.blocos); P.ciclo.faseAplicada = f.id; }
    save('plano'); render();
  },
  'cr-ap': async el => {
    if (el.dataset.bloco && !(T.on && T.bloco === el.dataset.bloco)) iniciarTimer(el.dataset.disc, el.dataset.bloco);
    await lsCarregaA(); const x = AP.sub[el.dataset.a]; if (!x) return;
    LSU.modo = 'anpd'; LSU.apB = x.b.id; LSU.unid = x.s.lei ? x.s.id : null; irPara('leiseca'); window.scrollTo(0, 0);
  },
  'cr-lei': async el => {
    const lei = el.dataset.lei, k = String(el.dataset.k).toUpperCase();
    if (el.dataset.bloco && !(T.on && T.bloco === el.dataset.bloco)) iniciarTimer(el.dataset.disc, el.dataset.bloco);
    await lsCarrega(); await lsCarregaLei(lei);
    const u = LS.dados && LS.dados.unidades.find(x => x.lei === lei && lsExpande(x).includes(k));
    if (u) { LSU.modo = 'edital'; LSU.unid = u.id; irPara('leiseca'); setTimeout(() => { const e = document.getElementById('art-' + k); if (e) e.scrollIntoView({ block: 'start' }); }, 400); }
    else { LSU.modo = 'bib'; LSU.unid = null; LSU.lei = lei; LSU.q = 'art. ' + k; irPara('leiseca'); }
  }
});

if (typeof lsLogWrap === 'function') lsLogWrap('cr-feito');
