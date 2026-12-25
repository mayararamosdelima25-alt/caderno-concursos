/* ================= LEI SECA DO EDITAL (TJSP) + TEXTO DOS ARTIGOS NAS QUESTÕES ================= */
const LS = { dados: null, leis: {}, carregando: {}, erro: '' };
const LEI_ARQ = { CF: 'data/cf.json', CPC: 'data/cpc.json', CP: 'data/cp.json', L8112: 'data/l8112.json', L9784: 'data/l9784.json', L14133: 'data/l14133.json', CPP: 'data/cpp.json', CC: 'data/cc.json', LINDB: 'data/lindb.json', L9099: 'data/l9099.json', L10261: 'data/l10261.json', L8429: 'data/l8429.json', L6830: 'data/l6830.json', CNJ354: 'data/cnj354.json', L11608: 'data/l11608.json', NSCGJ: 'data/nscgj.json', L13146: 'data/l13146.json', LGPD: 'data/lgpd.json', L12965: 'data/l12965.json', L12527: 'data/l12527.json', D7724: 'data/d7724.json', L10871: 'data/l10871.json', D10411: 'data/d10411.json', L13848: 'data/l13848.json', ISO27001: 'data/iso27001.json', ISO27002: 'data/iso27002.json', ISO27701: 'data/iso27701.json', L12813: 'data/l12813.json', L13874: 'data/l13874.json', L9986: 'data/l9986.json', L15211: 'data/l15211.json', L15352: 'data/l15352.json', D7845: 'data/d7845.json' }; // leis com texto literal no app
const LEI_NOME = { CF: 'Constituição Federal', CPC: 'CPC', CP: 'Código Penal', CPP: 'CPP', CC: 'Código Civil', CLT: 'CLT', CTN: 'CTN', CDC: 'CDC', ECA: 'ECA', LINDB: 'LINDB', LGPD: 'LGPD (Lei 13.709/2018)', L9099: 'Lei 9.099/95', L10261: 'Estatuto SP (Lei 10.261/68)', L8429: 'Lei 8.429/92', L6830: 'Lei 6.830/80', CNJ354: 'Res. CNJ 354/2020', L11608: 'Lei 11.608/2003', NSCGJ: 'NSCGJ', L13146: 'Lei 13.146/2015', L8112: 'Lei 8.112/90', L9784: 'Lei 9.784/99', L14133: 'Lei 14.133/21', L12965: 'Lei 12.965/14 (Marco Civil)', L12527: 'Lei 12.527/11 (LAI)', D7724: 'Decreto 7.724/12 (regulamento da LAI)', L10871: 'Lei 10.871/04', D10411: 'Decreto 10.411/20 (AIR)', L13848: 'Lei 13.848/19 (Agências Reguladoras)', ISO27001: 'ISO/IEC 27001:2022', ISO27002: 'ISO/IEC 27002:2022 (prévia)', ISO27701: 'ISO/IEC 27701:2019 (prévia)', RES18: 'Res. CD/ANPD 18/2024', L15211: 'Lei 15.211/25 (ECA Digital)', L12813: 'Lei 12.813/13 (Conflito de interesses)', L13874: 'Lei 13.874/19 (Liberdade Econômica)', L9986: 'Lei 9.986/00 (pessoal das agências)', L15352: 'Lei 15.352/26 (ANPD agência)', D12975: 'Decretos 12.975 e 12.976/26', RES36: 'Res. CD/ANPD 36/2026', D1171: 'Decreto 1.171/94', L12813: 'Lei 12.813/13', LINDB2030: 'LINDB (arts. 20 a 30)', L13874: 'Lei 13.874/19', D7845: 'Decreto 7.845/12', L9986: 'Lei 9.986/00', L15352: 'Lei 15.352/26', L14129: 'Lei 14.129/21' };
const doLei = l => { const n = LEI_NOME[l] || l; return (/^(Lei|Res\.|Constituição|NSCGJ|ISO)/.test(n) ? 'da ' : 'do ') + (l === 'CF' ? 'Constituição' : n); };
const artKey = (k, s) => k + (s ? '-' + String(s).toUpperCase() : '');
const artRot = (lei, k, s) => { const a = (LS.leis[lei] || {})[artKey(k, s)]; return a && a.r ? 'item ' + a.r : 'art. ' + fmtArt(k, s); };
const fmtArt = (k, s) => (k >= 1000 ? String(k).replace(/(\d)(\d{3})$/, '$1.$2') : k) + (k < 10 ? 'º' : '') + (s ? '-' + s : '');
function lsCarregaLei(lei) { // devolve sempre a mesma promessa enquanto carrega (evita laço de redesenho)
  if (LS.leis[lei] || !LEI_ARQ[lei]) return Promise.resolve(LS.leis[lei]);
  if (LS.carregando[lei]) return LS.carregando[lei];
  return (LS.carregando[lei] = fetch(LEI_ARQ[lei]).then(r => r.json()).then(arr => {
    const m = {};
    arr.forEach(a => { if (String(a.n).startsWith('ADCT')) return; let k = a.k, s = a.s; if (k == null) { const x = String(a.n).match(/^(\d+)(?:-([A-Z]))?/); if (!x) return; k = +x[1]; s = x[2] || ''; } m[artKey(k, s)] = { k, s, t: a.t, c: a.c || '', r: a.r || '' }; });
    LS.leis[lei] = m; return m;
  }).catch(() => { LS.erro = 'Não consegui carregar o texto de ' + lei + '.'; LS.leis[lei] = {}; return {}; }));
}
async function lsCarrega() {
  if (LS.dados || LS.carregando._d) return; LS.carregando._d = true;
  try { LS.dados = await (await fetch('data/leiseca_tjsp.json')).json(); } catch (e) { LS.erro = 'Não consegui carregar a lei seca do edital.'; }
  LS.carregando._d = false; if (['leiseca', 'hoje', 'plano'].includes(aba)) render();
  lsCarregaA();
}
/* Edital ANPD pela apostila (data/edital_anpd.json): blocos = fichas; subitens = menor unidade de estudo.
   Subitem com artigos (lei com texto no app) vira uma "unidade" da lei seca: fica feito quando todos os artigos estão lidos. */
const AP = { dados: null, sub: {}, bloco: {} };
async function lsCarregaA() {
  if (LS.dadosA || LS.carregando._a) return LS.carregando._a; 
  LS.carregando._a = (async () => {
    try {
      AP.dados = await (await fetch('data/edital_anpd.json')).json();
      const us = [];
      AP.dados.blocos.forEach(b => { AP.bloco[b.id] = b; b.subs.forEach(s => { AP.sub[s.id] = { s, b }; if (s.lei) us.push({ id: s.id, disc: b.disc, lei: s.lei, titulo: s.t, arts: s.arts, resumo: '', ap: b.id }); }); });
      LS.dadosA = { unidades: us };
    } catch (e) { LS.erroA = 'Não consegui carregar o edital da ANPD.'; }
    LS.carregando._a = false; if (['leiseca', 'plano', 'hoje'].includes(aba)) render();
  })();
  return LS.carregando._a;
}
const AP_OLD = '01:CF,02:LGPD,03:LGPD,04:LGPD,05:LGPD,06:LGPD,07:LGPD,08:LGPD,09:LGPD,10:LGPD,11:LGPD,12:RES18,13:L15211,14:L12965,15:L12965,16:L12965,17:L12965,18:D12975,19:RES36,20:D1171,21:L8112,22:L12813,23:L9784,24:L13848,25:L13848,26:L13848,27:L13848,28:L13848,29:L13848,30:LINDB2030,31:L13874,32:L8112,33:L8112,34:L8112,35:L8112,36:L8112,37:L8112,38:L8112,39:L8112,40:L8112,41:L8112,42:L8112,43:L8112,44:L8112,45:L8112,46:L8112,47:L8112,48:L8112,49:L8112,50:L8429,51:L8429,52:L8429,53:L8429,54:L8429,55:L9784,56:L9784,57:L9784,58:L9784,59:L9784,60:L9784,61:L9784,62:L9784,63:L9784,64:L9784,65:L12527,66:L12527,67:L12527,68:L12527,69:L12527,70:L12527,71:D7724,72:D7724,73:D7724,74:D7724,75:D7724,76:D7724,77:D7724,78:D7845,79:L9986,80:CF,81:CF,82:CF,83:CF,84:L15352,85:L14133,86:L14133,87:L14133,88:L14133,89:L14133,90:L14133,91:L14133,92:L14133,93:L14133,94:L14133,95:L14133,96:L14133,97:L14133,98:L14133,99:L14133,100:L14133,101:L14133,102:L14133,103:L14133,104:L14133,105:L14133,106:L14133,107:L14133,108:L14133,109:L14129'.split(',').reduce((m, x) => { const [i, l] = x.split(':'); m['an' + i] = l; return m; }, {}); // unidades da v3.7.8
const apFeitoTxt = id => !!(P.apFeitos && P.apFeitos[id]);
function apSubFeito(s) { if (s.lei) { const u = lsAchaU(s.id); return u ? lsProg(u).feita : false; } return apFeitoTxt(s.id); }
function apMarca(id, on) { // marca/desmarca um subitem (com artigos: todos os artigos)
  const x = AP.sub[id]; if (!x) return; const s = x.s;
  if (s.lei) { const u = lsAchaU(id); if (!u) return; if (on) { const l = lsLidos(id); lsExpande(u).forEach(k => { if (!lsLido(u.lei, k)) l.push(k); }); } else lsExpande(u).forEach(k => { if (lsLido(u.lei, k)) lsDesmarca(u.lei, k); }); _lsIdx.sig = ''; }
  else { P.apFeitos = P.apFeitos || {}; if (on) P.apFeitos[id] = hoje(); else delete P.apFeitos[id]; }
}
const apOf = b => b.subs.filter(s => !s.opc); // subitens oficiais (os 'opc' são leitura complementar e não contam)
const apTot = () => AP.dados ? AP.dados.blocos.reduce((a, b) => { apOf(b).forEach(s => { a.n++; if (apSubFeito(s)) a.f++; }); return a; }, { n: 0, f: 0 }) : { n: 0, f: 0 };
function lsExpande(u) { // lista de chaves de artigos de uma unidade
  const mapa = LS.leis[u.lei], out = [];
  (u.arts || []).forEach(a => {
    if (Array.isArray(a)) {
      const [i, f] = a.map(x => typeof x === 'string' ? x : String(x)); const ki = parseInt(i), kf = parseInt(f);
      if (mapa) Object.values(mapa).filter(x => x.k >= ki && x.k <= kf && (x.k < kf || !x.s || /-/.test(f))).sort((x, y) => x.k - y.k || (x.s > y.s ? 1 : -1)).forEach(x => out.push(artKey(x.k, x.s)));
      else for (let k = ki; k <= kf; k++) out.push(String(k));
      if (/-/.test(f) && !out.includes(f.toUpperCase())) out.push(f.toUpperCase());
    } else out.push(String(a).toUpperCase());
  });
  return [...new Set(out)];
}
const lsLidos = id => ((P.lsLidos = P.lsLidos || {})[id] = P.lsLidos[id] || []);
// unidades dos dois editais; um artigo lido em qualquer unidade (ou na Biblioteca) conta em todas que o contêm
const lsTodas = () => [...(LS.dados ? LS.dados.unidades : []), ...(LS.dadosA ? LS.dadosA.unidades : [])];
const lsAchaU = id => lsTodas().find(u => u.id === id);
let _lsIdx = { sig: '' };
function lsIdx() {
  const PL = P.lsLidos || {}, ids = Object.keys(PL), sig = ids.length + ':' + ids.reduce((a, i) => a + PL[i].length, 0) + ':' + (LS.dados ? 1 : 0) + (LS.dadosA ? 1 : 0);
  if (_lsIdx.sig === sig && _lsIdx.PL === PL) return _lsIdx.s;
  const lei = {}; lsTodas().forEach(u => { lei[u.id] = u.lei; }); const s = new Set();
  ids.forEach(id => { const l = lei[id] || AP_OLD[id] || (id.startsWith('bib:') ? id.slice(4) : ''); if (l) PL[id].forEach(k => { if (k !== '*') s.add(l + ':' + k); }); });
  _lsIdx = { sig, PL, s }; return s;
}
const lsLido = (lei, k) => lsIdx().has(lei + ':' + k);
function lsDesmarca(lei, k) { const PL = P.lsLidos || {}, ul = {}; lsTodas().forEach(u => { ul[u.id] = u.lei; }); Object.keys(PL).forEach(id => { if ((ul[id] || AP_OLD[id] || (id.startsWith('bib:') ? id.slice(4) : '')) !== lei) return; const i = PL[id].indexOf(k); if (i >= 0) PL[id].splice(i, 1); }); _lsIdx.sig = ''; }
function lsProg(u) { const ks = lsExpande(u); const l = lsLidos(u.id); const f = ks.filter(k => lsLido(u.lei, k)).length; return { n: ks.length, f, feita: ks.length ? f === ks.length : l.includes('*') }; }
const lsUnidades = (disc, ed) => { const D = ed === 'anpd' ? LS.dadosA : LS.dados; return D ? D.unidades.filter(u => !disc || u.disc === disc) : []; };
function lsProxima(disc, ed) { return lsUnidades(disc, ed).find(u => !lsProg(u).feita) || null; }
function lsDoBloco(b) {
  if (!LS.dados || !b) return null; const us = lsUnidades(b.disc); if (!us.length) return null;
  const nums = []; String(b.foco).replace(/(\d{1,2}\.\d{3}|\d+)(?:\s*[–-]\s*(\d{1,2}\.\d{3}|\d+))?/g, (_, a, z) => { const i = +a.replace('.', ''), f = z ? +z.replace('.', '') : i; nums.push([i, f]); return _; });
  if (nums.length && /art/i.test(b.foco)) { const hit = us.filter(u => !lsProg(u).feita && lsExpande(u).some(k => nums.some(([i, f]) => parseInt(k) >= i && parseInt(k) <= f))); if (hit.length) return hit[0]; }
  return lsProxima(b.disc);
}
let LSU = { unid: null, disc: '', art: null, modo: 'edital', lei: 'CF', q: '', cap: {} };
const lsModos = () => `<div class="row"><button class="st ${!['bib', 'jur', 'anpd'].includes(LSU.modo) ? 'on' : ''}" data-act="ls-modo" data-m="edital">Edital TJSP</button><button class="st ${LSU.modo === 'anpd' ? 'on' : ''}" data-act="ls-modo" data-m="anpd">Edital ANPD</button><button class="st ${LSU.modo === 'bib' ? 'on' : ''}" data-act="ls-modo" data-m="bib">Biblioteca de leis</button><button class="st ${LSU.modo === 'jur' ? 'on' : ''}" data-act="ls-modo" data-m="jur">Súmulas e temas</button></div>`;
// Súmulas e temas (STF/STJ): resumo no app + link para o texto oficial
const JUR = { dados: null, erro: '', conc: '', tipo: '', q: '' };
function jurCarrega() { if (JUR.dados || JUR.car) return; JUR.car = fetch('data/jurisprudencia.json').then(r => r.json()).then(d => { JUR.dados = d; }).catch(() => { JUR.erro = 'Não consegui carregar as súmulas.'; }).finally(() => { JUR.car = null; if (aba === 'leiseca') render(); }); }
function jurHtml() {
  jurCarrega(); if (!JUR.dados) return `<div class="stack">${lsModos()}<div class="empty">${esc(JUR.erro || 'Carregando…')}</div></div>`;
  const tipos = [['', 'Todos'], ['SV', 'Súmulas vinculantes'], ['Súmula STF', 'Súmulas do STF'], ['Súmula STJ', 'Súmulas do STJ'], ['Tema', 'Temas de repercussão geral'], ['ADI', 'ADIs']];
  const q = norm(JUR.q || '');
  const L = JUR.dados.filter(x => (!JUR.conc || x.conc.includes(JUR.conc)) && (!JUR.tipo || x.tipo === JUR.tipo) && (!q || norm([x.tipo, x.n, x.proc || '', x.d, x.res].join(' ')).includes(q)));
  const grupos = {}; L.forEach(x => (grupos[x.d] = grupos[x.d] || []).push(x));
  const cn = { tjsp: 'TJSP', anpd: 'ANPD' };
  const nome = x => x.tipo === 'SV' ? 'Súmula Vinculante ' + x.n : x.tipo === 'Tema' ? 'Tema ' + Number(x.n).toLocaleString('pt-BR') + ' (repercussão geral)' : x.tipo === 'ADI' ? 'ADI ' + Number(x.n).toLocaleString('pt-BR') : x.tipo + ' ' + x.n;
  return `<div class="stack">${lsModos()}
  <div class="card stack"><h2>Súmulas e temas para os dois concursos</h2>
    <p class="small ink2" style="margin:0">Resumo de cada súmula, tema ou ação, escrito pelo app, com o link para o texto oficial no site do STF ou do STJ. O resumo serve para revisar; na prova vale a redação oficial, então abra o link quando tiver dúvida. Nas súmulas vinculantes e nas súmulas do STF, o link abre a lista oficial: procure o número nela.</p>
    <div class="row" style="gap:6px"><button class="chip ${!JUR.conc ? 'on' : ''}" data-act="jur-conc" data-c="" style="cursor:pointer">Os dois concursos</button><button class="chip ${JUR.conc === 'tjsp' ? 'on' : ''}" data-act="jur-conc" data-c="tjsp" style="cursor:pointer">TJSP</button><button class="chip ${JUR.conc === 'anpd' ? 'on' : ''}" data-act="jur-conc" data-c="anpd" style="cursor:pointer">ANPD</button></div>
    <div class="row" style="gap:6px">${tipos.map(([k, n]) => `<button class="chip ${JUR.tipo === k ? 'on' : ''}" data-act="jur-tipo" data-t="${esc(k)}" style="cursor:pointer">${n}</button>`).join('')}</div>
    <label class="f">Buscar<input type="search" id="jur-q" value="${esc(JUR.q)}" placeholder="Ex.: bem de família, nepotismo, Marco Civil"></label>
    <div class="small muted">${L.length} de ${JUR.dados.length}</div>
  </div>
  ${Object.entries(grupos).map(([d, xs]) => `<div class="card stack"><h3>${esc(d)}</h3>${xs.map(x => `<div style="padding:8px 0;border-top:1px solid var(--line)"><div class="row between" style="align-items:flex-start;gap:8px"><b>${esc(nome(x))}</b><span class="row" style="gap:4px">${x.conc.map(c => `<span class="chip">${cn[c]}</span>`).join('')}</span></div>${x.proc ? `<div class="small muted">${esc(x.proc)}</div>` : ''}<div class="small" style="margin-top:4px;line-height:1.5">${esc(x.res)}</div><div class="small" style="margin-top:4px">Fonte: <a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.ul || 'site oficial')}</a></div></div>`).join('')}</div>`).join('') || '<div class="empty">Nada encontrado.</div>'}
  </div>`;
}
const LEI_AVISO = {
  ISO27001: 'Texto da norma internacional (em inglês), do PDF que você enviou. Os títulos entre colchetes são tradução do app, não da ABNT NBR ISO/IEC 27001:2022. O Anexo A traz os 93 controles: 37 organizacionais (A.5), 8 de pessoas (A.6), 14 físicos (A.7) e 34 tecnológicos (A.8).',
  ISO27002: 'O PDF enviado é uma prévia: traz só introdução, escopo, termos e definições, e o sumário. O texto de orientação de cada controle não está nele. O enunciado de cada controle é o mesmo do Anexo A da ISO/IEC 27001:2022.',
  ISO27701: 'O PDF enviado é uma prévia: vai da introdução até a 5.4.1.3. As cláusulas 6 a 8 e os anexos aparecem só com os títulos. Atenção: a 27701:2019 se apoia na 27001 e na 27002 de 2013 (numeração antiga dos controles).',
  L12527: 'O PDF enviado não traz as anotações de alteração do Planalto. Pode ser o texto original de 2011: antes da prova, confira se algum artigo foi alterado.',
  L13848: 'O PDF enviado é a impressão do Planalto de 14/08/2019, sem anotações de alterações posteriores. Os arts. 36 a 45 só alteram outras leis (Aneel, Anatel, ANP, Anvisa, ANS, ANA, Lei 9.986, ANTT/Antaq, Ancine, Anac): o texto entre aspas é a nova redação daquelas leis.',
  D7724: 'Veio no mesmo PDF da LAI, sem as anotações de alteração. O decreto foi alterado depois de 2012: confira no Planalto a redação atual antes de confiar em detalhes (prazos, competências).'
};
function bibHtml() {
  const lei = LSU.lei, mapa = LS.leis[lei];
  if (!mapa && !LS.carregando[lei]) { lsCarregaLei(lei).then(() => render()); }
  const lista = mapa ? Object.values(mapa).sort((a, b) => a.k - b.k || (a.s > b.s ? 1 : -1)) : [];
  const toks = norm(LSU.q).split(/\s+/).filter(Boolean), num = LSU.q.trim().match(/^(?:art\.?\s*)?(\d{1,2}\.?\d{3}|\d+)(?:-([a-z]))?$/i);
  let corpo = '';
  if (!mapa) corpo = '<div class="empty">Carregando…</div>';
  else if (toks.length) {
    const r = num ? lista.filter(a => a.k === +num[1].replace('.', '') && (!num[2] || a.s === num[2].toUpperCase())) : lista.filter(a => { const n = a._n || (a._n = norm(a.t)); return toks.every(t => n.includes(t)); });
    corpo = `<span class="small muted">${r.length} artigo(s)${r.length > 60 ? ', mostrando 60' : ''}</span>` + r.slice(0, 60).map(a => `<div class="card art"><div class="small muted">${esc(a.c.split(' / ').slice(-2).join(' › '))}</div><div class="art-t">${lsTexto(a.t)}</div>${anNota(lei, artKey(a.k, a.s))}${bibBotoes(lei, a)}</div>`).join('');
  } else {
    const caps = []; lista.forEach(a => { const c = a.c || 'Disposições'; let g = caps[caps.length - 1]; if (!g || g.c !== c) caps.push(g = { c, arts: [] }); g.arts.push(a); });
    corpo = caps.map((g, i) => `<details class="card bib-cap" ${LSU.cap[lei + i] ? 'open' : ''} data-cap="${lei + i}"><summary style="margin:0"><b>${esc(g.c.split(' / ').slice(-2).join(' › ') || 'Disposições')}</b> <span class="muted small">${g.arts[0].r ? 'itens ' + esc(g.arts[0].r) + ' a ' + esc(g.arts[g.arts.length - 1].r) : 'arts. ' + fmtArt(g.arts[0].k, g.arts[0].s) + ' a ' + fmtArt(g.arts[g.arts.length - 1].k, g.arts[g.arts.length - 1].s)}</span></summary>${LSU.cap[lei + i] ? g.arts.map(a => `<div class="art" style="border-top:2px solid var(--line);padding-top:10px;margin-top:10px"><div class="art-t">${lsTexto(a.t)}</div>${anNota(lei, artKey(a.k, a.s))}${bibBotoes(lei, a)}</div>`).join('') : ''}</details>`).join('');
  }
  return `<div class="stack">${lsModos()}<div class="card stack"><h2>Biblioteca de leis</h2><p class="small ink2" style="margin:0">Texto completo das leis que você enviou. Navegue por capítulo ou busque por palavra ou número (ex.: <i>art 37</i>, <i>hora certa</i>, <i>peculato</i>).</p>
    <div class="row">${Object.keys(LEI_ARQ).map(l => `<button class="chip ${l === lei ? 'on' : ''}" data-act="bib-lei" data-l="${l}" style="cursor:pointer">${esc(LEI_NOME[l])}</button>`).join('')}</div>
    ${LEI_AVISO[lei] ? `<div class="hint small">${esc(LEI_AVISO[lei])}</div>` : ''}
    <input type="search" id="bib-q" value="${esc(LSU.q)}" placeholder="Buscar em ${esc(LEI_NOME[lei])}" autocomplete="off"></div>${corpo}</div>`;
}
// gráfico de progresso: rosca (lidos × faltam) + barras empilhadas por matéria
function lsGrafico(tot, ordem, ed) {
  const cor = d => lsCorDe(d, ed);
  if (!tot.n) return '';
  const r = 52, c = 2 * Math.PI * r, fr = tot.f / tot.n;
  const ros = `<svg viewBox="0 0 140 140" width="150" height="150" role="img" aria-label="${tot.f} ${ed === 'anpd' ? 'subitens feitos' : 'artigos lidos'}, ${tot.n - tot.f} faltam"><circle cx="70" cy="70" r="${r}" fill="none" stroke="var(--line)" stroke-width="18"/><circle cx="70" cy="70" r="${r}" fill="none" stroke="var(--accent)" stroke-width="18" stroke-dasharray="${(c * fr).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 70 70)" stroke-linecap="butt"/><text x="70" y="66" text-anchor="middle" font-size="22" font-weight="800" fill="currentColor">${pct(tot.f, tot.n)}%</text><text x="70" y="86" text-anchor="middle" font-size="11" fill="currentColor" opacity=".65">${ed === 'anpd' ? 'feitos' : 'lidos'}</text></svg>`;
  const linhas = ordem.map(([d, n]) => { const p = ed === 'anpd' ? apProgDisc(d) : lsUnidades(d, ed).reduce((a, u) => { const q = lsProg(u); a.n += q.n; a.f += q.f; return a; }, { n: 0, f: 0 }); return { d, n, p }; }).filter(x => x.p.n).sort((a, b) => b.p.n - a.p.n).map(({ d, n, p }) => {
    return `<div style="margin-top:8px"><div class="row between small"><span><i class="dot" style="--c:${cor(d)}"></i> ${esc(n)}</span><span class="num muted">${p.f} ${ed === 'anpd' ? 'feitos' : 'lidos'} · <b style="color:var(--ink)">faltam ${p.n - p.f}</b> de ${p.n}</span></div><div style="display:flex;height:10px;border-radius:5px;overflow:hidden;background:var(--line);margin-top:4px"><i style="width:${pct(p.f, p.n)}%;background:${cor(d)}"></i></div></div>`; }).join('');
  return `<div class="row" style="gap:18px;align-items:center;flex-wrap:wrap"><div style="text-align:center">${ros}<div class="small"><b>${tot.f}</b> ${ed === 'anpd' ? 'feitos' : 'lidos'} · <b style="color:var(--bad)">${tot.n - tot.f}</b> faltam</div></div><div class="sp" style="flex:1;min-width:230px"><div class="label">Progresso por matéria</div>${linhas}</div></div>${lsProjecao(tot, ed)}`;
}
const LS_COR_ANPD = { lgpd: 1, const: 2, adm: 3, reg: 4, etica: 6, polpub: 20, gespub: 21 };
const lsCorDe = (d, ed) => { const c = discCor(d); return ed === 'anpd' && c === 'var(--s0)' && LS_COR_ANPD[d] ? `var(--s${LS_COR_ANPD[d]})` : c; };
const LS_ED = {
  tjsp: { leis: ['CF', 'CPC', 'CP', 'CPP', 'CC'], ordem: [['pcivil', 'Processo Civil'], ['const', 'Constitucional'], ['penal', 'Penal'], ['ppenal', 'Processo Penal'], ['adm', 'Administrativo'], ['civil', 'Civil'], ['nscgj', 'Legislação especial e NSCGJ'], ['atual', 'Conhecimentos Gerais']],
    titulo: 'Lei seca do edital · TJSP Oficial de Justiça', desc: 'Só os artigos que o Anexo VIII do edital cobra, divididos em unidades de estudo na ordem do edital. Todas as leis do edital estão com o texto das versões que você enviou. Atenção: o Código Civil enviado é de 2008 (os artigos do edital que mudaram já estão atualizados e marcados) e a LINDB não traz os arts. 20 a 30. A aba Biblioteca tem as leis completas.' },
  anpd: { leis: ['CF', 'LGPD', 'L12965', 'L8112', 'L9784', 'L8429', 'L12527', 'D7724', 'L13848', 'L14133'], ordem: [['lgpd', 'Proteção de Dados'], ['etica', 'Ética pública'], ['reg', 'Regulação'], ['adm', 'Direito Administrativo'], ['const', 'Constitucional (P2)'], ['gespub', 'Gestão Pública (P2)'], ['polpub', 'Políticas Públicas Digitais (P2)']],
    titulo: 'Lei seca do edital · ANPD Cargo 3', desc: 'As normas que o conteúdo programático do edital cita, divididas em unidades por capítulo, na ordem das matérias. As leis com texto no app (LGPD, Marco Civil, LAI e Decreto 7.724, Lei 13.848, Lei 8.112, Lei 9.784, Lei 8.429, Lei 14.133 e os artigos da CF) entram na contagem de artigos. As normas que ainda não estão no app (ECA Digital, resoluções da ANPD, decretos de 2026, Lei 15.352 e outras) aparecem como unidade de leitura no site oficial (≡): você marca a unidade como estudada e ela conta só nas unidades, não nos artigos. Artigos que também estão no edital do TJSP (CF e Lei 8.429) contam nos dois quando você marca em um.' }
};
RENDER.leiseca = () => {
  lsCarrega();
  if (!LS.dados) return `<div class="empty">${esc(LS.erro || 'Carregando a lei seca do edital…')}</div>`;
  if (LSU.unid) { const u = lsAchaU(LSU.unid); if (u || !LSU.unid.startsWith('ap') || LS.dadosA) return lsUnidadeHtml(u); lsCarregaA(); return '<div class="empty">Carregando…</div>'; }
  if (LSU.modo === 'mat') return matHtml();
  if (LSU.modo === 'bib') return bibHtml();
  if (LSU.modo === 'jur') return jurHtml();
  const ed = LSU.modo === 'anpd' ? 'anpd' : 'tjsp', E = LS_ED[ed];
  if (ed === 'anpd') return apHtml();
  E.leis.forEach(l => { if (!LS.leis[l] && !LS.carregando[l]) lsCarregaLei(l).then(() => aba === 'leiseca' && render()); });
  const ordem = E.ordem, cor = d => lsCorDe(d, ed), todas = lsUnidades('', ed);
  const tot = todas.reduce((a, u) => { const p = lsProg(u); a.n += p.n; a.f += p.f; a.u += p.feita ? 1 : 0; return a; }, { n: 0, f: 0, u: 0 });
  return `<div class="stack">${lsModos()}
  <div class="card stack"><h2>${E.titulo}</h2>
    <p class="small ink2" style="margin:0">${E.desc}</p>
    <div class="grid g4"><div class="card tile"><div class="label">Unidades concluídas</div><div class="big">${tot.u}/${todas.length}</div><div class="sub">faltam ${todas.length - tot.u}</div></div><div class="card tile"><div class="label">Artigos lidos</div><div class="big">${tot.f}</div><div class="sub">de ${tot.n} com texto ou número</div></div><div class="card tile"><div class="label">Artigos que faltam</div><div class="big" style="color:var(--bad)">${tot.n - tot.f}</div><div class="sub">de ${tot.n} · ${pct(tot.n - tot.f, tot.n)}% do total</div></div><div class="card tile"><div class="label">Próxima unidade</div><div class="small" style="font-weight:800;margin-top:6px">${esc((lsProxima('', ed) || {}).titulo || 'Tudo lido')}</div></div></div>
    ${lsGrafico(tot, ordem, ed)}
  </div>
  ${ordem.map(([d, n]) => { const us = lsUnidades(d, ed); if (!us.length) return ''; return `<div class="card"><div class="row between"><h3><i class="dot" style="--c:${cor(d)};margin-right:8px"></i>${n}</h3><span class="small muted num">${us.filter(u => lsProg(u).feita).length}/${us.length} unidades</span></div>
    <div class="stack" style="gap:8px;margin-top:10px">${us.map(u => { const p = lsProg(u), tem = !!LEI_ARQ[u.lei]; return `<button class="ls-u ${p.feita ? 'ok' : ''}" data-act="ls-abre" data-id="${u.id}"><span class="ls-ic">${p.feita ? '✓' : tem ? '§' : '≡'}</span><span class="sp" style="text-align:left"><b>${esc(u.titulo)}</b><span class="small muted"> · ${esc(LEI_NOME[u.lei] || u.lei)}${u.arts.length ? ' · arts. ' + esc(lsFaixa(u)) : ''}</span>${p.n ? `<span class="barra-xp" style="margin-top:6px;display:block;height:8px"><i style="width:${pct(p.f, p.n)}%;background:var(--accent)"></i></span>` : ''}</span><span class="small num muted">${p.n ? p.f + '/' + p.n : tem ? '' : 'resumo'}</span></button>`; }).join('')}</div></div>`; }).join('')}
  </div>`;
};
function lsFaixa(u) { return u.arts.map(a => Array.isArray(a) ? fmtNum(a[0]) + ' a ' + fmtNum(a[1]) : fmtNum(a)).join(', '); }
const fmtNum = x => typeof x === 'string' ? x : (x >= 1000 ? String(x).replace(/(\d)(\d{3})$/, '$1.$2') : String(x));
function lsUnidadeHtml(u) {
  if (!u) { LSU.unid = null; return RENDER.leiseca(); }
  const tem = !!LEI_ARQ[u.lei], mapa = LS.leis[u.lei];
  if (tem && !mapa) { if (!LS.carregando[u.lei]) lsCarregaLei(u.lei).then(() => render()); return '<div class="empty">Carregando o texto…</div>'; }
  const ks = lsExpande(u), l = lsLidos(u.id), p = lsProg(u), dq = DISC_BANCO[u.disc];
  const US = u.ap && AP.bloco[u.ap] ? LS.dadosA.unidades.filter(x => x.ap === u.ap) : LS.dados.unidades;
  const i = US.indexOf(u), prox = US[i + 1], ant = US[i - 1];
  return `<div class="stack">
  <div class="card stack"><div class="row between"><button class="btn sm" data-act="ls-volta">${u.ap ? '← ' + esc(AP.bloco[u.ap].tit.slice(0, 48)) : '← Unidades'}</button><span class="small muted">${esc(LEI_NOME[u.lei] || u.lei)}</span></div>
    <h2>${esc(u.titulo)}</h2><div class="small muted">Artigos do edital: ${esc(lsFaixa(u)) || 'lei inteira'}</div>
    ${p.n ? `<div class="nivel"><div class="barra-xp"><i style="width:${pct(p.f, p.n)}%;background:var(--accent)"></i></div><span class="num">${p.f}/${p.n} lidos</span></div>` : ''}
    <div class="row">${tem ? `<button class="btn sm" data-act="ls-todos" data-id="${u.id}">Marcar todos como lidos</button><button class="btn sm" data-act="ls-flash-todos" data-id="${u.id}">Todos viram flashcards</button>` : `<button class="btn sm ${l.includes('*') ? '' : 'primary'}" data-act="ls-feito" data-id="${u.id}">${l.includes('*') ? 'Desmarcar estudo' : 'Marcar unidade como estudada'}</button>`}${dq ? `<button class="btn sm" data-act="ls-questoes" data-m="${esc(dq)}" data-q="${esc(lsBusca(u))}">Questões desta unidade</button>` : ''}<button class="btn sm" data-act="t-inicia" data-disc="${u.disc}" data-bloco="">Cronometrar</button></div>
  </div>
  ${u.resumo ? `<div class="card"><div class="label">${tem ? 'Observações' : 'Resumo (o texto literal desta lei ainda não está no app)'}</div><div style="margin-top:6px;line-height:1.55">${md(u.resumo)}</div></div>` : ''}
  ${tem ? ks.map(k => { const a = mapa[k]; if (!a) return `<div class="card small muted">Art. ${esc(k)}: não encontrado no texto.</div>`; const lido = lsLido(u.lei, k); return `<div class="card art ${lido ? 'lido' : ''}" id="art-${esc(k)}">
      <div class="art-t">${lsTexto(a.t)}</div>${anNota(u.lei, k)}
      <div class="row" style="margin-top:10px"><button class="btn sm ${lido ? '' : 'primary'}" data-act="ls-lido" data-id="${u.id}" data-k="${esc(k)}">${lido ? '✓ Lido' : 'Marcar como lido'}</button><button class="btn sm" data-act="ls-flash" data-id="${u.id}" data-k="${esc(k)}">Virar flashcard</button>${mnBotoes(u.lei, k)}${dq ? `<button class="btn sm" data-act="ls-questoes" data-m="${esc(dq)}" data-q="art ${a.k}">Questões do art. ${fmtArt(a.k, a.s)}</button>` : ''}</div></div>`; }).join('')
    : (ks.length ? `<div class="card"><div class="label">Artigos que você precisa ler no texto oficial</div><div class="row" style="margin-top:8px;gap:6px">${ks.map(k => `<span class="chip">art. ${esc(fmtNum(isNaN(k) ? k : +k))}</span>`).join('')}</div></div>` : '')}
  <div class="row between">${ant ? `<button class="btn" data-act="ls-abre" data-id="${ant.id}">← ${esc(ant.titulo.slice(0, 40))}</button>` : '<span></span>'}${prox ? `<button class="btn primary" data-act="ls-abre" data-id="${prox.id}">Próxima unidade →</button>` : ''}</div>
  </div>`;
}
// Biblioteca: os mesmos botões da lei seca do edital (lido, flashcard, questões) + mnemônico e anotação
const lsUnidDe = (lei, k) => lsTodas().find(u => u.lei === lei && lsExpande(u).includes(k)) || null;
const materiaDaLei = l => (Object.entries(LEI_POR_MATERIA).find(([m, x]) => x === l) || [])[0];
function bibLidoLista(lei, k) { const u = lsUnidDe(lei, k); return lsLidos(u ? u.id : 'bib:' + lei); }
function bibBotoes(lei, a) {
  const k = artKey(a.k, a.s), lido = lsLido(lei, k), m = materiaDaLei(lei);
  return `<div class="row" style="margin-top:8px"><button class="btn sm ${lido ? '' : 'primary'}" data-act="bib-lido" data-lei="${lei}" data-k="${esc(k)}">${lido ? '✓ Lido' : 'Marcar como lido'}</button><button class="btn sm" data-act="bib-flash" data-lei="${lei}" data-k="${esc(k)}">Virar flashcard</button>${m ? `<button class="btn sm" data-act="ls-questoes" data-m="${esc(m)}" data-q="art ${a.k}">Questões do art. ${fmtArt(a.k, a.s)}</button>` : ''}${mnBotoes(lei, k)}</div>`;
}
const lsBusca = u => { const a = u.arts[0]; const n = Array.isArray(a) ? a[0] : a; return n ? 'art ' + parseInt(n) : ''; };
function lsTexto(t) { const m = /^\[([^\]\n]*)\]\n/.exec(t || ''); if (m) return `<span class="art-rub">${esc(m[1])}</span><br>` + lsTexto(t.slice(m[0].length)); return esc(t).replace(/^(Art\. [\d\.]+[º]?(?:-[A-Z])?|(?:A\.)?\d{1,2}(?:\.\d{1,2}){0,3}(?= [A-Z]))/, '<b class="art-n">$1</b>').replace(/\n/g, '<br>').replace(/(^|<br>)(§ ?\d+[º]?|Parágrafo único\.)/g, '$1<b>$2</b>'); }
function lsFlash(u, k) {
  const a = (LS.leis[u.lei] || {})[k]; if (!a) return false; const key = 'ls:' + u.lei + ':' + k;
  if (FC.cards.some(c => c.base === key)) return false;
  const corpo = a.t.replace(/^Art\. [\d\.]+[º]?(-[A-Z])?\s*/, '');
  FC.cards.push(fcNovo({ deck: 'Lei seca · ' + (LEI_NOME[u.lei] || u.lei), f: `O que diz o ${a.r ? 'item ' + a.r : 'art. ' + fmtArt(a.k, a.s)} ${doLei(u.lei)}?\n(${u.titulo})`, b: corpo.length > 1400 ? corpo.slice(0, 1400) + '…' : corpo, tags: 'lei-seca ' + u.id, base: key }));
  return true;
}
document.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.cap) { const was = !!LSU.cap[d.dataset.cap]; LSU.cap[d.dataset.cap] = d.open; if (d.open !== was) { const y = window.scrollY; render(); window.scrollTo(0, y); } } }, true);
document.addEventListener('input', e => { if (e.target.id !== 'bib-q') return; clearTimeout(window._bq); window._bq = setTimeout(() => { LSU.q = e.target.value; render(); const i = $('#bib-q'); if (i) { i.focus(); const n = i.value.length; try { i.setSelectionRange(n, n); } catch (_) { } } }, 350); });
const A_LS = {
  'jur-conc': el => { JUR.conc = el.dataset.c; render(); },
  'jur-tipo': el => { JUR.tipo = el.dataset.t; render(); },
  'ls-modo': el => { LSU.modo = el.dataset.m; LSU.unid = null; LSU.apB = null; render(); },
  'bib-lei': el => { LSU.lei = el.dataset.l; LSU.q = ''; render(); },
  'ls-abre': el => { LSU.unid = el.dataset.id; const ua = lsAchaU(el.dataset.id); if (ua && ua.ap) { LSU.modo = 'anpd'; LSU.apB = ua.ap; } if (aba !== 'leiseca') irPara('leiseca'); else render(); window.scrollTo(0, 0); },
  'ls-volta': () => { LSU.unid = null; render(); window.scrollTo(0, 0); },
  'ls-lido': el => { const u = lsAchaU(el.dataset.id), k = el.dataset.k; const i = lsLido(u.lei, k) ? 0 : -1; if (i >= 0) lsDesmarca(u.lei, k); else { lsLidos(u.id).push(k); _lsIdx.sig = ''; if (typeof ganharXP === 'function') ganharXP(2, {}, 'artigo'); } if (lsProg(u).feita && i < 0 && typeof ganharXP === 'function') { ganharXP(15, { lt: 1 }, 'unidade concluída'); toast('Unidade concluída: ' + u.titulo, 'verde'); } save('plano'); const y = window.scrollY; render(); window.scrollTo(0, y); },
  'ls-todos': el => { const u = lsAchaU(el.dataset.id); const l = lsLidos(u.id); const novos = lsExpande(u).filter(k => !lsLido(u.lei, k)); l.push(...novos); _lsIdx.sig = ''; if (novos.length && typeof ganharXP === 'function') ganharXP(2 * novos.length + 15, { lt: 1 }, 'leitura'); save('plano'); render(); },
  'ls-feito': el => { const l = lsLidos(el.dataset.id); const i = l.indexOf('*'); if (i >= 0) l.splice(i, 1); else { l.push('*'); if (typeof ganharXP === 'function') ganharXP(15, { lt: 1 }, 'unidade estudada'); } save('plano'); render(); },
  'bib-lido': el => { const lei = el.dataset.lei, k = el.dataset.k, l = bibLidoLista(lei, k), i = lsLido(lei, k) ? 0 : -1; if (i >= 0) lsDesmarca(lei, k); else { l.push(k); _lsIdx.sig = ''; if (typeof ganharXP === 'function') ganharXP(2, {}, 'artigo'); } save('plano'); const y = window.scrollY; render(); window.scrollTo(0, y); },
  'bib-flash': el => { const lei = el.dataset.lei, k = el.dataset.k, u = lsUnidDe(lei, k) || { id: 'bib:' + lei, lei, titulo: LEI_NOME[lei] || lei }; toast(lsFlash(u, k) ? 'Virou flashcard (aba Revisar › Flashcards)' : 'Esse artigo já é um flashcard', 'azul'); save('flash'); },
  'ls-flash': el => { const u = lsAchaU(el.dataset.id); toast(lsFlash(u, el.dataset.k) ? 'Virou flashcard (aba Revisar › Flashcards)' : 'Esse artigo já é um flashcard', 'azul'); save('flash'); },
  'ls-flash-todos': el => { const u = lsAchaU(el.dataset.id); let n = 0; lsExpande(u).forEach(k => { if (lsFlash(u, k)) n++; }); save('flash'); toast(n + ' artigos viraram flashcards', 'azul'); },
  'ls-questoes': el => { QZ.view = 'home'; QZ.m = el.dataset.m; QZ.tema = ''; QZ.txt = el.dataset.q || ''; QZ.achadas = null; irPara('questoes'); setTimeout(() => qBusca(true), 60); },
  'ls-art': el => { const lei = el.dataset.lei, k = el.dataset.k; const us = P.ativo === 'anpd' ? [...lsUnidades('', 'anpd'), ...lsUnidades('', 'tjsp')] : lsTodas(); const u = us.find(x => x.lei === lei && lsExpande(x).includes(k)); if (u) { LSU.unid = u.id; irPara('leiseca'); setTimeout(() => { const e = document.getElementById('art-' + k); if (e) e.scrollIntoView({ block: 'start' }); }, 300); } else toast('Esse artigo não faz parte do recorte dos editais do TJSP e da ANPD.', 'azul'); }
};
Object.assign(A, A_LS);

/* ---------- ritmo de leitura e projeção de término (artigos do edital) ---------- */
// P.lsLog = { 'AAAA-MM-DD': artigos marcados como lidos no dia (líquido) }. Começa a contar na v3.7.5: não há data das leituras anteriores.
const lsTotLidos = ed => lsUnidades('', ed).reduce((a, u) => a + lsProg(u).f, 0);
// P.lsLog (TJSP) e P.lsLogA (ANPD): artigos do edital marcados no dia. Um artigo dos dois editais conta nos dois.
// P.apLog (ANPD): subitens da apostila concluídos no dia.
const lsLogWrap = k => { const o = A[k]; if (!o || o._lw) return; A[k] = (el, ev) => { const a = lsTotLidos('tjsp'), b = apTot().f; const r = o(el, ev); _lsIdx.sig = ''; const da = lsTotLidos('tjsp') - a, db = apTot().f - b; [[da, 'lsLog'], [db, 'apLog']].forEach(([d, c]) => { if (d) { const L = P[c] = P[c] || {}; L[hoje()] = (L[hoje()] || 0) + d; } }); if (da || db) save('plano'); return r; }; A[k]._lw = 1; };
['ls-lido', 'ls-todos', 'bib-lido'].forEach(lsLogWrap);
// início da contagem do ritmo e do gráfico (antes disso, o log é ignorado). Editável no card da projeção.
const LS_INI_PAD = '2026-12-03';
const lsIni = ed => ((P.cfg && P.cfg.lsIni) || {})[ed] || LS_INI_PAD;
const lsLogDe = ed => (ed === 'anpd' ? P.apLog : P.lsLog) || {};
function lsRitmo(tot, ed) {
  const ini = lsIni(ed), L = lsLogDe(ed), hj = hoje(), dias = Object.keys(L).filter(d => d >= ini && d <= hj).sort();
  const span = Math.max(1, difDias(hj, ini) + 1);
  if (dias.length && span >= 3) {
    const jan = Math.min(span, 14), lim = addDias(hj, -(jan - 1)), soma = dias.filter(d => d >= lim).reduce((a, d) => a + L[d], 0);
    return { r: Math.max(0, soma / jan), base: jan < 14 ? `desde ${fmtData(ini)}: ${soma} artigos em ${jan} dias` : `últimos 14 dias (${soma} artigos)`, est: false };
  }
  const prim = (SES || []).map(x => x.data).filter(d => d && d >= ini).sort()[0];
  if (prim && tot.f) { const sp = Math.max(1, difDias(hj, prim) + 1); return { r: tot.f / sp, base: `média desde o 1º registro de estudo a partir de ${fmtData(ini)} (${fmtData(prim)}): ${tot.f} artigos em ${sp} dias`, est: true }; }
  return null;
}
document.addEventListener('change', e => { const ed = e.target.dataset && e.target.dataset.lsini; if (!ed) return; const v = e.target.value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return; P.cfg = P.cfg || {}; P.cfg.lsIni = Object.assign({}, P.cfg.lsIni, { [ed]: v }); save('plano'); const y = window.scrollY; render(); window.scrollTo(0, y); });
const lsIniCampo = ed => `<label class="small row" style="gap:6px;margin-top:6px;align-items:center">Contar o ritmo a partir de <input type="date" data-lsini="${ed}" value="${lsIni(ed)}" style="width:auto"></label>`;
function lsProjecao(tot, ed) {
  const h = lsProjecaoArt(tot, ed); if (ed !== 'anpd') return h;
  return h.replace('Todos os artigos do edital marcados como lidos.', 'Todos os subitens da apostila concluídos.').replace('Marque artigos como lidos por alguns dias', 'Conclua subitens por alguns dias').replace(/artigos\/dia/g, 'subitens/dia').replace(/ artigos/g, ' subitens').replace('o app só passou a registrar a data de cada leitura agora', 'ainda há poucos dias de subitens concluídos');
}
function lsProjecaoArt(tot, ed) {
  ed = ed === 'anpd' ? 'anpd' : 'tjsp';
  const falta = tot.n - tot.f; if (!falta) return '<div class="hint small" style="margin-top:10px">Todos os artigos do edital marcados como lidos.</div>';
  const rt = lsRitmo(tot, ed); let m = null; try { const E = P.ativo === ed ? P.edital : (P.concursos && P.concursos[ed] ? P.concursos[ed].edital : null); m = E && (E.marcos || []).filter(x => x.data && x.data >= hoje() && /prova|objetiva/i.test(x.nome)).sort((a, b) => a.data < b.data ? -1 : 1)[0]; } catch (e) { }
  const prova = m ? m.data : null, diasProva = prova ? difDias(prova, hoje()) : null;
  const precisa = diasProva > 0 ? falta / diasProva : null;
  if (!rt || rt.r <= 0) return `<div class="card" style="margin-top:10px"><div class="label">Projeção de término</div><p class="small" style="margin:4px 0 0">Ainda sem ritmo medido. Marque artigos como lidos por alguns dias e a data prevista aparece aqui.${precisa ? ` Para terminar até a prova (${fmtData(prova)}), são <b>${Math.ceil(precisa)}</b> artigos/dia.` : ''}</p>${lsIniCampo(ed)}</div>`;
  const nd = Math.ceil(falta / rt.r), fim = addDias(hoje(), nd), atrasa = prova && fim > prova;
  // gráfico: artigos restantes no tempo (realizado pelo log + projeção linear)
  const ini = lsIni(ed), L = lsLogDe(ed), dias = Object.keys(L).filter(d => d >= ini && d <= hoje()).sort();
  let rest = falta; const pts = []; // reconstrói o passado a partir do log, só desde a data de início
  for (let i = dias.length - 1; i >= 0; i--) { pts.unshift([dias[i], rest]); rest += L[dias[i]]; }
  if (ini <= hoje()) pts.unshift([ini, rest]);
  if (!pts.length || pts[pts.length - 1][0] !== hoje()) pts.push([hoje(), falta]);
  const x0 = pts[0][0], xEnd = [fim, prova || fim].sort().pop(), W = 320, H = 120, pad = 26;
  const span = Math.max(1, difDias(xEnd, x0)), yMax = Math.max(...pts.map(p => p[1]));
  const X = d => pad + (W - pad - 8) * difDias(d, x0) / span, Y = v => 8 + (H - 30) * (1 - v / yMax);
  const real = pts.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
  const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:520px;display:block" role="img" aria-label="Projeção: ${falta} artigos restantes, término previsto em ${fmtData(fim)}">
    <line x1="${pad}" y1="${Y(0)}" x2="${W - 8}" y2="${Y(0)}" stroke="var(--line)"/>
    <polyline points="${real}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>
    <line x1="${X(hoje()).toFixed(1)}" y1="${Y(falta).toFixed(1)}" x2="${X(fim).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4"/>
    <circle cx="${X(fim).toFixed(1)}" cy="${Y(0).toFixed(1)}" r="4" fill="var(--accent)"/>
    ${prova ? `<line x1="${X(prova).toFixed(1)}" y1="8" x2="${X(prova).toFixed(1)}" y2="${Y(0)}" stroke="var(--bad)" stroke-dasharray="2 3"/><text x="${(X(prova) - 3).toFixed(1)}" y="16" text-anchor="end" font-size="10" fill="var(--bad)">prova</text>` : ''}
    <text x="${pad}" y="${H - 6}" font-size="10" fill="currentColor" opacity=".65">${fmtData(x0)}</text><text x="${W - 8}" y="${H - 6}" text-anchor="end" font-size="10" fill="currentColor" opacity=".65">${fmtData(xEnd)}</text>
    <text x="${pad - 4}" y="${Y(yMax) + 4}" text-anchor="end" font-size="10" fill="currentColor" opacity=".65">${yMax}</text><text x="${pad - 4}" y="${Y(0) + 4}" text-anchor="end" font-size="10" fill="currentColor" opacity=".65">0</text></svg>`;
  return `<div class="card" style="margin-top:10px"><div class="row between"><div class="label">Projeção de término · no ritmo atual</div><span class="chip ${atrasa ? 'bad' : ''}">${fmtData(fim)}</span></div>
    ${svg}
    <p class="small" style="margin:6px 0 0">Ritmo: <b>${rt.r.toFixed(1).replace('.', ',')}</b> artigos/dia (${esc(rt.base)}). Faltam ${falta} artigos → <b>${nd} dias</b>.${prova ? ` Prova em ${fmtData(prova)} (${diasProva} dias): ${atrasa ? `<b style="color:var(--bad)">no ritmo atual não termina antes</b>; precisa de ${Math.ceil(precisa)} artigos/dia.` : `termina ${difDias(prova, fim)} dias antes.`}` : ''}</p>
    ${rt.est ? '<p class="small muted" style="margin:4px 0 0">Estimativa provisória: o app só passou a registrar a data de cada leitura agora. Em 3 dias de uso, a conta passa a usar o seu ritmo real dos últimos 14 dias.</p>' : ''}${lsIniCampo(ed)}</div>`;
}

/* ---------- "O que diz o artigo" nas explicações das questões ---------- */
const LEI_POR_MATERIA = { 'Direito Constitucional': 'CF', 'Direito Processual Civil': 'CPC', 'Direito Penal': 'CP', 'Direito Processual Penal': 'CPP', 'Direito Civil': 'CC', 'Direito do Trabalho': 'CLT', 'Direito Tributário': 'CTN', 'Direito do Consumidor': 'CDC', 'ECA (Estatuto da Criança e do Adolescente)': 'ECA', 'LGPD e proteção de dados': 'LGPD' };
const LEI_RE = [['NSCGJ', /\bNSCGJ\b|Normas (?:de Servi[çc]o )?da Corregedoria/i], ['CNJ354', /Resolu[çc][ãa]o\s*(?:CNJ\s*)?(?:n\.?\s*[º°o]?\s*)?354|Res\.?\s*CNJ\s*(?:n\.?\s*[º°o]?\s*)?354/i], ['L11608', /Lei\s*(?:estadual\s*)?(?:n\.?\s*[º°o]?\s*)?11\.?608/i], ['L6830', /Lei\s*(?:n\.?\s*[º°o]?\s*)?6\.?830|LEF\b/i], ['L13146', /Lei\s*(?:n\.?\s*[º°o]?\s*)?13\.?146|Estatuto da Pessoa com Defici/i], ['L9099', /Lei\s*(?:n\.?\s*[º°o]?\s*)?9\.?099/i], ['L8429', /Lei\s*(?:n\.?\s*[º°o]?\s*)?8\.?429/i], ['L10261', /Lei\s*(?:n\.?\s*[º°o]?\s*)?10\.?261/i], ['L8112', /Lei\s*(?:n\.?\s*[º°o]?\s*)?8\.?112/i], ['L9784', /Lei\s*(?:n\.?\s*[º°o]?\s*)?9\.?784/i], ['L14133', /Lei\s*(?:n\.?\s*[º°o]?\s*)?14\.?133/i], ['CPC', /\b(CPC|NCPC|C[óo]digo de Processo Civil)\b/i], ['CPP', /\b(CPP|C[óo]digo de Processo Penal)\b/i], ['CF', /\b(CF|CR|CRFB|Constitui[çc][ãa]o)\b/i], ['CP', /\b(CP|C[óo]digo Penal)\b/], ['CC', /\b(CC|C[óo]digo Civil)\b/], ['CLT', /\bCLT\b/], ['CTN', /\bCTN\b/], ['CDC', /\bCDC\b/], ['ECA', /\bECA\b/], ['LGPD', /\bLGPD\b|Lei\s*(?:n\.?\s*[º°o]?\s*)?13\.?709/i], ['L12965', /Marco Civil da Internet|Lei\s*(?:n\.?\s*[º°o]?\s*)?12\.?965/i], ['L12527', /\bLAI\b|Lei de Acesso [àa] Informa[çc][ãa]o|Lei\s*(?:n\.?\s*[º°o]?\s*)?12\.?527/i], ['D7724', /Decreto\s*(?:n\.?\s*[º°o]?\s*)?7\.?724/i], ['L10871', /Lei\s*(?:n\.?\s*[º°o]?\s*)?10\.?871/i], ['D10411', /Decreto\s*(?:n\.?\s*[º°o]?\s*)?10\.?411/i], ['L13848', /Lei\s*(?:n\.?\s*[º°o]?\s*)?13\.?848|Lei Geral das Ag[êe]ncias Reguladoras/i], ['LINDB', /\bLINDB\b/]];
function artRefs(texto, materia) {
  const out = [], vistos = new Set(), t = String(texto || '');
  const re = /\bart(?:igo)?s?\.?\s*(\d{1,2}\.\d{3}|\d{1,4})\s*[ºo°]?(?:-([A-Z]))?/gi; let m;
  while ((m = re.exec(t)) && out.length < 3) {
    const k = +m[1].replace('.', ''), s = m[2] || '';
    const viz = t.slice(m.index, m.index + 70), antes = t.slice(Math.max(0, m.index - 30), m.index);
    let lei = null, pos = 1e9; // a lei citada mais perto depois do artigo; se não houver, a citada logo antes
    for (const [l, r] of LEI_RE) { const mm = viz.slice(m[0].length).match(r); if (mm && mm.index < pos) { pos = mm.index; lei = l; } }
    if (!lei) for (const [l, r] of LEI_RE) if (r.test(antes)) { lei = l; break; }
    if (/\bLei\s*n?[º°]?\s*\d/.test(viz.slice(0, 40)) && !lei) continue; // lei extravagante que o app não tem
    lei = lei || LEI_POR_MATERIA[materia]; if (!lei) continue;
    const key = lei + ':' + artKey(k, s); if (vistos.has(key)) continue; vistos.add(key); out.push({ lei, k, s });
  }
  return out;
}
function artigosHtml(texto, materia, ano) {
  const refs = artRefs(texto, materia); if (!refs.length) return '';
  ano = +String(ano || '').match(/(19|20)\d{2}/)?.[0] || 0;
  const antigo = { CPC: [2016, 'CPC/1973'], CC: [2003, 'Código Civil de 1916'] };
  const velho = r => antigo[r.lei] && ano && ano < antigo[r.lei][0];
  const aviso = Object.keys(antigo).map(l => { const rs = refs.filter(r => r.lei === l && velho(r)); if (!rs.length) return ''; const lst = rs.map(r => fmtArt(r.k, r.s)); return `<div class="art-box small"><b>Atenção:</b> esta questão é de ${ano} e cita ${lst.length > 1 ? 'os arts. ' + lst.slice(0, -1).join(', ') + ' e ' + lst[lst.length - 1] : 'o art. ' + lst[0]} do <b>${antigo[l][1]}</b>, cuja numeração mudou. O mesmo assunto está em outro artigo da lei atual: use a Biblioteca de leis (aba Estudar › Lei seca) para buscar pelo tema.</div>`; }).join('');
  return aviso + refs.map(r => {
    const key = artKey(r.k, r.s), nome = LEI_NOME[r.lei] || r.lei;
    if (velho(r)) return '';
    if (LEI_ARQ[r.lei]) {
      const mapa = LS.leis[r.lei];
      if (!mapa) { if (!LS.carregando[r.lei]) lsCarregaLei(r.lei).then(() => { if (['questoes', 'simulados', 'caderno'].includes(aba)) render(); }); return `<div class="art-box small muted">Carregando o art. ${fmtArt(r.k, r.s)} do ${nome}…</div>`; }
      const a = mapa[key]; if (!a) return '';
      const corpo = a.t.length > 900 ? a.t.slice(0, 900) + '…' : a.t;
      return `<details class="art-box" open><summary>O que diz o art. ${fmtArt(r.k, r.s)} ${doLei(r.lei)}</summary><div class="art-t small">${lsTexto(corpo)}</div>${a.c ? `<div class="small muted" style="margin-top:4px">${esc(a.c.split(' / ').slice(-2).join(' › '))}</div>` : ''}${anNota(r.lei, key)}<div class="row" style="margin-top:6px"><button class="btn sm" data-act="ls-art" data-lei="${r.lei}" data-k="${key}">Abrir na lei seca</button>${mnBotoes(r.lei, key)}</div></details>`;
    }
    const u = LS.dados && LS.dados.unidades.find(x => x.lei === r.lei && (x.arts || []).some(a => Array.isArray(a) ? r.k >= parseInt(a[0]) && r.k <= parseInt(a[1]) : parseInt(a) === r.k));
    return `<details class="art-box"><summary>Art. ${fmtArt(r.k, r.s)} ${doLei(r.lei)}</summary><div class="small" style="margin-top:6px">${u ? `Está na unidade <b>${esc(u.titulo)}</b> do edital. Resumo:<div style="margin-top:4px">${md(u.resumo || '')}</div><button class="btn sm" data-act="ls-abre" data-id="${u.id}">Abrir a unidade</button>` : `O texto literal do ${nome} ainda não está no app. Se você me mandar o PDF da lei, ele passa a aparecer aqui.`}</div></details>`;
  }).join('');
}
lsCarrega();

/* ---------- integração: navegação, Hoje e ciclos do TJSP ---------- */
(() => { const g = GRUPOS.find(x => x.id === 'estudar'); if (g && !g.abas.some(a => a[0] === 'leiseca')) g.abas.unshift(['leiseca', 'Lei seca']); })();
const _proxTop = proxTopicoHtml;
proxTopicoHtml = function (disc) {
  if (P.ativo === 'tjsp' && LS.dados) {
    const nb = proximoBloco(); const u = nb && nb.disc === disc ? lsDoBloco(nb) : lsProxima(disc);
    if (u) { const p = lsProg(u); return `<div class="row" style="margin:2px 0 8px;gap:6px"><span class="small"><span class="muted">Lei seca agora:</span> <b>${esc(u.titulo)}</b>${p.n ? ` <span class="muted">(${p.f}/${p.n} artigos)</span>` : ''}</span><button class="btn sm primary" data-act="ls-abre" data-id="${u.id}">Abrir os artigos</button></div>`; }
  }
  return _proxTop(disc);
};
function fasesTJSP6() {
  const L = (d, n, m) => bk(d, n + ' · lei seca: próxima unidade do edital', m);
  return [
    { id: 't1', nome: 'TJSP 1 · Lei seca do edital, unidade por unidade', semanas: 7, desc: 'Cada bloco abre a próxima unidade da lei seca daquela matéria (só os artigos do Anexo VIII). Leia, marque como lido, vire flashcards e resolva as questões da unidade. Português e Matemática todo ciclo.', blocos: [
      L('pcivil', 'Proc. Civil', 90), bk('port', 'Português · crase, regência, colocação e pontuação', 90), L('penal', 'Penal', 75), L('ppenal', 'Proc. Penal', 75), L('const', 'Constitucional', 75),
      L('pcivil', 'Proc. Civil', 90), L('civil', 'Civil', 60), bk('port', 'Português · interpretação e classes de palavras', 90), L('nscgj', 'Legislação especial e NSCGJ', 60), L('adm', 'Administrativo (Estatuto SP e Improbidade)', 45),
      bk('rl', 'Matemática e Raciocínio Lógico', 60), bk('info', 'Informática', 30), L('atual', 'Estatuto da Pessoa com Deficiência', 20), bk('rev', 'Revisão · flashcards de lei seca e caderno de erros', 90), bk('lgpd', 'LGPD · manutenção para a ANPD', 45)] },
    { id: 't2', nome: 'TJSP 2 · Questões por unidade e discursiva', semanas: 5, desc: 'Releitura rápida da unidade e muitas questões dela (botão "Questões desta unidade"). Uma discursiva por semana, à mão e com tempo.', blocos: [
      L('pcivil', 'Proc. Civil · questões', 90), bk('port', 'Português · questões VUNESP', 90), L('penal', 'Penal · questões', 60), L('ppenal', 'Proc. Penal · questões', 60), L('civil', 'Civil · questões', 60),
      bk('nscgj', 'Discursiva · 2 questões à mão (60 min)', 75), L('const', 'Constitucional · questões', 60), L('nscgj', 'Legislação especial · questões', 45), L('adm', 'Administrativo · questões', 45), bk('rl', 'Matemática e RL · questões', 60), bk('info', 'Informática', 30), bk('atual', 'Atualidades', 30),
      bk('rev', 'Revisão · flashcards e caderno de erros', 90), bk('lgpd', 'LGPD · manutenção para a ANPD', 45)] },
    { id: 't3', nome: 'TJSP 3 · Reta final', semanas: 0, desc: 'Simulados completos de 5 horas, caderno de erros, flashcards e releitura da lei seca. Nada novo nas duas últimas semanas.', blocos: [
      bk('rev', 'Simulado completo cronometrado (5 h)', 300), bk('rev', 'Correção e caderno de erros', 90), bk('pcivil', 'Releitura da lei seca do CPC (unidades com mais erros)', 60), bk('penal', 'Releitura CP e CPP', 60), bk('port', 'Português · revisão dos erros', 60), bk('nscgj', 'Discursiva · simulado à mão', 60), bk('rev', 'Flashcards', 60)] }
  ];
}
function migrarV6() {
  if (P.v >= 6 || !P.concursos) return false;
  const fs = fasesTJSP6();
  if (P.ativo === 'tjsp') P.fases = fs; else P.concursos.tjsp.fases = fs;
  if (P.ativo === 'tjsp' && /^t\d/.test(P.ciclo.faseAplicada || '')) {
    const usado = Object.values(minPorBloco()).reduce((a, b) => a + b, 0);
    if (!usado) { const f = fs.find(x => x.id === P.ciclo.faseAplicada) || fs[0]; P.ciclo.blocos = comIds(f.blocos); }
  }
  P.v = 6; return true;
}

document.addEventListener('input', e => { if (e.target.id === 'jur-q') { JUR.q = e.target.value; const pos = e.target.selectionStart; render(); const n = document.getElementById('jur-q'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (_) { } } } });

/* ---------- Edital ANPD (apostila): tela principal e tela do bloco ---------- */
const AP_ORDEM = [['port', 'Língua Portuguesa'], ['etica', 'Ética Pública e Responsabilidade Profissional'], ['reg', 'Regulação e Agências Reguladoras'], ['adm', 'Direito Administrativo'], ['lgpd', 'Proteção de Dados, Crianças e Plataformas Digitais'], ['riscos', 'Gestão de Riscos, Governança e Conformidade (P2)'], ['metod', 'Metodologia de Pesquisa (P2)'], ['polpub', 'Políticas Públicas Digitais (P2)'], ['gespub', 'Gestão Pública (P2)'], ['const', 'Direito Constitucional e Administrativo (P2)']];
const AP_LEIS = Object.keys(LEI_ARQ);
function apProgDisc(d) { const a = { n: 0, f: 0 }; (AP.dados ? AP.dados.blocos : []).forEach(b => { if (b.disc !== d) return; apOf(b).forEach(s => { a.n++; if (apSubFeito(s)) a.f++; }); }); return a; }
function apHtml() {
  if (!AP.dados) { lsCarregaA(); return `<div class="stack">${lsModos()}<div class="empty">${esc(LS.erroA || 'Carregando o edital da ANPD…')}</div></div>`; }
  if (LSU.apB && AP.bloco[LSU.apB]) return apBlocoHtml(AP.bloco[LSU.apB]);
  AP_LEIS.forEach(l => { if (!LS.leis[l] && !LS.carregando[l]) lsCarregaLei(l).then(() => aba === 'leiseca' && render()); });
  const B = AP.dados.blocos, tot = apTot(), bOk = B.filter(b => apOf(b).every(apSubFeito)).length, cor = d => lsCorDe(d, 'anpd');
  let px = null; B.some(b => apOf(b).some(s => { if (!apSubFeito(s)) { px = { b, s }; return true; } return false; }));
  const art = LS.dadosA.unidades.reduce((a, u) => { const p = lsProg(u); a.n += p.n; a.f += p.f; return a; }, { n: 0, f: 0 });
  return `<div class="stack">${lsModos()}
  <div class="card stack"><h2>Edital ANPD Cargo 3 · pela sua apostila</h2>
    <p class="small ink2" style="margin:0">Cada ficha da apostila é um bloco; cada item de "O que estudar" é um subitem, a menor unidade de estudo. Nas fichas de legislação, os subitens são os grupos de artigos: se a lei tem texto no app, o subitem fica feito quando você lê todos os artigos dele; se não tem, você marca à mão. O Plano por data usa os mesmos subitens: marcar num lugar marca no outro.</p>
    <div class="grid g4"><div class="card tile"><div class="label">Subitens feitos</div><div class="big">${tot.f}/${tot.n}</div><div class="sub">faltam ${tot.n - tot.f}</div></div><div class="card tile"><div class="label">Blocos concluídos</div><div class="big">${bOk}/${B.length}</div><div class="sub">fichas da apostila</div></div><div class="card tile"><div class="label">Artigos lidos</div><div class="big">${art.f}</div><div class="sub">de ${art.n} nos subitens de lei</div></div><div class="card tile"><div class="label">Próximo subitem</div><div class="small" style="font-weight:800;margin-top:6px">${px ? esc(px.s.t) : 'Tudo feito'}</div>${px ? `<div class="sub">${esc(px.b.tit)}</div>` : ''}</div></div>
    ${lsGrafico(tot, AP_ORDEM, 'anpd')}
  </div>
  ${AP_ORDEM.map(([d, n]) => { const bs = B.filter(b => b.disc === d); if (!bs.length) return ''; const p = apProgDisc(d); return `<div class="card"><div class="row between"><h3><i class="dot" style="--c:${cor(d)};margin-right:8px"></i>${esc(n)}</h3><span class="small muted num">${p.f}/${p.n} subitens</span></div>
    <div class="stack" style="gap:8px;margin-top:10px">${bs.map(b => { const f = apOf(b).filter(apSubFeito).length, ok = f === apOf(b).length; return `<button class="ls-u ${ok ? 'ok' : ''}" data-act="ap-bloco" data-id="${b.id}"><span class="ls-ic">${ok ? '✓' : b.leg ? '§' : '≡'}</span><span class="sp" style="text-align:left"><b>${esc(b.tit)}</b><span class="small muted"> · ${esc(b.prio)}${b.leg ? ' · legislação' : ''}</span><span class="barra-xp" style="margin-top:6px;display:block;height:8px"><i style="width:${pct(f, apOf(b).length)}%;background:var(--accent)"></i></span></span><span class="small num muted">${f}/${b.subs.length}</span></button>`; }).join('')}</div></div>`; }).join('')}
  </div>`;
}
function apBlocoHtml(b) {
  AP_LEIS.forEach(l => { if (!LS.leis[l] && !LS.carregando[l] && b.subs.some(s => s.lei === l)) lsCarregaLei(l).then(() => aba === 'leiseca' && render()); });
  const B = AP.dados.blocos, i = B.indexOf(b), ant = B[i - 1], prox = B[i + 1], f = apOf(b).filter(apSubFeito).length;
  const nIA = typeof iaQtdBloco === 'function' ? iaQtdBloco(b.id) : 0;
  return `<div class="stack">
  <div class="card stack"><div class="row between"><button class="btn sm" data-act="ap-volta">← Edital ANPD</button><span class="small muted">${esc(b.mat)}</span></div>
    <h2>${esc(b.tit)}</h2><div class="row" style="gap:6px"><span class="chip">Prioridade: ${esc(b.prio)}</span>${b.leg ? '<span class="chip">Ficha de legislação</span>' : ''}</div>
    <div class="nivel"><div class="barra-xp"><i style="width:${pct(f, apOf(b).length)}%;background:var(--accent)"></i></div><span class="num">${f}/${apOf(b).length} subitens</span></div>
    <div class="row"><button class="btn sm" data-act="t-inicia" data-disc="${b.disc}" data-bloco="">Cronometrar</button>${nIA ? `<button class="btn sm" data-act="ia-bloco" data-id="${b.id}">Compreensão (IA): ${nIA} perguntas</button>` : ''}${f < apOf(b).length ? `<button class="btn sm" data-act="ap-todos" data-id="${b.id}">Marcar todos</button>` : ''}</div>
  </div>
  <div class="card stack"><div class="label">Ficha da apostila</div>
    <div class="small"><b>O que estudar:</b> ${esc(b.est)}</div><div class="small"><b>O que precisa dominar:</b> ${esc(b.dom)}</div>${b.font ? `<div class="small"><b>Fontes:</b> ${esc(b.font)}</div>` : ''}
    ${b.leg ? '<div class="small muted">Leitura dirigida: objeto e finalidade, âmbito, conceitos, direitos, deveres, competências, procedimentos, prazos, sanções, exceções e relação com outras normas. Registre o artigo de cada ponto.</div>' : ''}</div>
  ${typeof matBlocoHtml === 'function' ? matBlocoHtml(b) : ''}
  <div class="card stack"><div class="label">Subitens</div>
    ${b.subs.map(s => { const ok = apSubFeito(s), u = s.lei ? lsAchaU(s.id) : null, p = u ? lsProg(u) : null; return `<div class="row" style="border-top:1px solid var(--line);padding-top:6px;gap:8px;align-items:flex-start">
      <button class="btn sm ${ok ? 'primary' : ''}" data-act="ap-sub" data-id="${s.id}" aria-label="${ok ? 'Desmarcar' : 'Marcar como feito'}" style="min-width:36px">${ok ? '✓' : ''}</button>
      <div style="flex:1;min-width:0"><div style="${ok ? 'text-decoration:line-through;color:var(--muted)' : ''}">${esc(s.t)}${s.opc ? ' <span class="chip" title="Leitura complementar: não conta para concluir o bloco">complementar · não conta</span>' : ''}</div>${p ? `<div class="small muted">${esc(LEI_NOME[s.lei] || s.lei)} · ${p.f}/${p.n} artigos lidos</div>` : ''}${typeof matSubLinks === 'function' ? matSubLinks(s.id) : ''}</div>
      ${u ? `<button class="btn sm ${ok ? '' : 'primary'}" data-act="ls-abre" data-id="${s.id}">Ler artigos</button>` : ''}</div>`; }).join('')}
  </div>
  <div class="row between">${ant ? `<button class="btn" data-act="ap-bloco" data-id="${ant.id}">← ${esc(ant.tit.slice(0, 40))}</button>` : '<span></span>'}${prox ? `<button class="btn primary" data-act="ap-bloco" data-id="${prox.id}">Próximo bloco →</button>` : ''}</div>
  </div>`;
}
Object.assign(A, {
  'ap-bloco': el => { LSU.modo = 'anpd'; LSU.apB = el.dataset.id; LSU.unid = null; if (aba !== 'leiseca') irPara('leiseca'); else render(); window.scrollTo(0, 0); },
  'ap-volta': () => { LSU.apB = null; LSU.unid = null; render(); window.scrollTo(0, 0); },
  'ap-sub': el => { const x = AP.sub[el.dataset.id]; if (!x) return; const on = !apSubFeito(x.s); apMarca(el.dataset.id, on); if (on && typeof ganharXP === 'function') ganharXP(5, {}, 'subitem'); save('plano'); const y = window.scrollY; render(); window.scrollTo(0, y); },
  'ap-todos': el => { const b = AP.bloco[el.dataset.id]; if (!b) return; apOf(b).forEach(s => { if (!apSubFeito(s)) apMarca(s.id, true); }); if (typeof ganharXP === 'function') ganharXP(15, { lt: 1 }, 'bloco'); save('plano'); render(); }
});
['ap-sub', 'ap-todos'].forEach(lsLogWrap);
