/* ================= FLASHCARDS (estilo Anki, algoritmo SM-2) ================= */
let FC = { cards: [], log: [], cfg: { novosDia: 20, revDia: 200, passos: [1, 10], graduar: 1, facil: 4, reaprender: [10] }, base: {} };
DOCS.flash = () => FC;
APPLY.flash = d => { if (d && Array.isArray(d.cards)) { FC = Object.assign({ log: [], base: {} }, d); FC.cfg = Object.assign({ novosDia: 20, revDia: 200, passos: [1, 10], graduar: 1, facil: 4, reaprender: [10] }, d.cfg || {}); } };
const MIN = 60000, DIA = 864e5;
const fimDoDia = () => { const d = new Date(); d.setHours(23, 59, 59, 999); return d.getTime(); };
const iniDoDia = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const fcDeck = c => c.deck || 'Geral';
const fmtIvl = ms => { const m = ms / MIN; if (m < 60) return Math.max(1, Math.round(m)) + ' min'; const h = m / 60; if (h < 24) return Math.round(h) + ' h'; const d = h / 24; if (d < 30) return Math.round(d) + ' d'; if (d < 365) return (Math.round(d / 3) / 10).toString().replace('.', ',') + ' m'; return (Math.round(d / 36.5) / 10).toString().replace('.', ',') + ' a'; };
function fcNovo(o) { return Object.assign({ id: uid('f'), deck: 'Geral', f: '', b: '', tags: '', criado: Date.now(), st: 'new', due: 0, ivl: 0, ef: 2.5, reps: 0, lapses: 0, step: 0, susp: false }, o); }

/* Agenda o próximo estado do cartão para a resposta q (1 errei, 2 difícil, 3 bom, 4 fácil), sem alterar o cartão. */
function fcProximo(c, q) {
  const cfg = FC.cfg, agora = Date.now(); const n = Object.assign({}, c);
  const passos = (c.st === 'relearn' ? cfg.reaprender : cfg.passos).map(m => m * MIN);
  if (c.st === 'new' || c.st === 'learn' || c.st === 'relearn') {
    const s = c.st === 'new' ? 0 : (c.step || 0), aprend = c.st === 'relearn' ? 'relearn' : 'learn';
    const gradua = (ivl) => { n.st = 'review'; n.step = 0; n.ivl = ivl; n.due = iniDoDia() + ivl * DIA + 4 * 3600e3; };
    if (q === 1) { n.st = aprend; n.step = 0; n.due = agora + passos[0]; }
    else if (q === 2) { n.st = aprend; n.step = s; n.due = agora + (s === 0 && passos.length > 1 ? Math.round((passos[0] + passos[1]) / 2) : passos[Math.min(s, passos.length - 1)]); }
    else if (q === 3) { const nx = s + 1; if (nx >= passos.length) gradua(c.st === 'relearn' ? Math.max(1, c.ivl) : cfg.graduar); else { n.st = aprend; n.step = nx; n.due = agora + passos[nx]; } }
    else gradua(c.st === 'relearn' ? Math.max(1, c.ivl) + 1 : cfg.facil);
  } else { // revisão
    const atraso = Math.max(0, Math.floor((agora - c.due) / DIA));
    if (q === 1) { n.lapses = (c.lapses || 0) + 1; n.ef = Math.max(1.3, c.ef - .2); n.ivl = Math.max(1, Math.round(c.ivl * .5)); n.st = 'relearn'; n.step = 0; n.due = agora + cfg.reaprender[0] * MIN; }
    else {
      let ivl;
      if (q === 2) { ivl = Math.max(c.ivl + 1, Math.round(c.ivl * 1.2)); n.ef = Math.max(1.3, c.ef - .15); }
      else if (q === 3) { ivl = Math.max(c.ivl + 2, Math.round((c.ivl + atraso / 2) * c.ef)); }
      else { ivl = Math.max(c.ivl + 3, Math.round((c.ivl + atraso) * c.ef * 1.3)); n.ef = c.ef + .15; }
      n.ivl = Math.min(36500, ivl); n.due = iniDoDia() + n.ivl * DIA + 4 * 3600e3;
    }
  }
  n.reps = (c.reps || 0) + 1;
  return n;
}
function fcResponder(c, q) {
  const antes = c.st, n = fcProximo(c, q);
  Object.assign(c, n);
  FC.log.push([Date.now(), c.id, q, antes === 'new' ? 0 : antes === 'review' ? 2 : 1]);
  if (FC.log.length > 20000) FC.log = FC.log.slice(-15000);
  save('flash');
}
function fcFila(deck) {
  const agora = Date.now(), fim = fimDoDia(), ini = iniDoDia();
  const L = FC.cards.filter(c => !c.susp && (!deck || fcDeck(c) === deck));
  const hojeLog = FC.log.filter(l => l[0] >= ini);
  const novosFeitos = new Set(hojeLog.filter(l => l[3] === 0).map(l => l[1])).size;
  const revFeitas = hojeLog.filter(l => l[3] === 2).length;
  const learn = L.filter(c => (c.st === 'learn' || c.st === 'relearn') && c.due <= fim).sort((a, b) => a.due - b.due);
  const rev = L.filter(c => c.st === 'review' && c.due <= fim).sort((a, b) => a.due - b.due).slice(0, Math.max(0, FC.cfg.revDia - revFeitas));
  const novos = L.filter(c => c.st === 'new').sort((a, b) => a.criado - b.criado).slice(0, Math.max(0, FC.cfg.novosDia - novosFeitos));
  return { learn, rev, novos, agoraLearn: learn.filter(c => c.due <= agora + 60000) };
}
function fcProximoCartao(deck) {
  const f = fcFila(deck);
  if (f.agoraLearn.length) return f.agoraLearn[0];
  // intercalar: 1 novo a cada 4 revisões
  const n = FS.cont || 0;
  if (f.novos.length && (n % 5 === 4 || !f.rev.length)) return f.novos[0];
  if (f.rev.length) return f.rev[0];
  if (f.novos.length) return f.novos[0];
  if (f.learn.length) return f.learn[0]; // aprendendo, ainda não venceu: mostra antes, como o Anki faz no fim da fila
  return null;
}
const fcNomesDecks = () => [...new Set(FC.cards.map(fcDeck).concat(FC.decks || []))].sort((a, b) => a.localeCompare(b, 'pt'));
function fcDecks() {
  const m = {}; (FC.decks || []).forEach(d => { m[d] = []; }); FC.cards.forEach(c => { const d = fcDeck(c); (m[d] = m[d] || []).push(c); });
  return Object.keys(m).sort((a, b) => a.localeCompare(b, 'pt')).map(d => { const f = fcFila(d); return { nome: d, total: m[d].length, novos: f.novos.length, learn: f.learn.length, rev: f.rev.length }; });
}
let FS = { view: 'home', deck: '', atual: null, mostra: false, cont: 0, feitos: 0, t0: 0, busca: '', bdeck: '', edit: null, msg: '', base: null };
function fcFrente(t) { return esc(t).replace(/\n/g, '<br>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\{\{(.+?)\}\}/g, '<b class="gr">[...]</b>'); }
function fcVerso(t, frente) { return esc(t).replace(/\n/g, '<br>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
const fcCloze = s => /\{\{.+?\}\}/.test(s);
// v3.7.5: baralhos "Artigos-chave" (perguntas com o artigo entre parênteses) entram sozinhos no acervo, uma vez só.
// Se você apagar um cartão, ele não volta; os baralhos continuam em "Baralhos prontos".
function fcArtAuto() {
  if (FC.artAuto || FS._artAuto) return; FS._artAuto = 1;
  fetch('data/flashcards.json').then(r => r.json()).then(j => {
    if (FC.artAuto) return; let n = 0; const t = Date.now();
    j.filter(b => b.id.startsWith('art-')).forEach(b => b.cards.forEach((c, i) => { const key = b.id + ':' + i; if (FC.cards.some(x => x.base === key)) return; FC.cards.push(fcNovo({ deck: b.deck, f: c[0], b: c[1], tags: c[2] || '', base: key, criado: t + n })); n++; }));
    FC.artAuto = 1; save('flash'); if (n) { FS.msg = `${n} cartões novos de artigos-chave (CF, LGPD e princípios) entraram nos seus baralhos.`; if (aba === 'flashcards') render(); }
  }).catch(() => { FS._artAuto = 0; });
}
RENDER.flashcards = () => {
  fcArtAuto();
  if (FS.view === 'estudo') return fcEstudo();
  if (FS.view === 'cartoes') return fcBrowse();
  const ds = fcDecks(), tot = FC.cards.length;
  const f = fcFila(''); const hoje = f.learn.length + f.rev.length + f.novos.length;
  const ini = iniDoDia(), hl = FC.log.filter(l => l[0] >= ini);
  const l30 = FC.log.filter(l => l[0] >= Date.now() - 30 * DIA && l[3] === 2), ret = l30.length ? pct(l30.filter(l => l[2] > 1).length, l30.length) : null;
  const prev = [...Array(7)].map((_, i) => { const a = ini + i * DIA, b = a + DIA; const v = FC.cards.filter(c => !c.susp && c.st === 'review' && (i === 0 ? c.due < b : c.due >= a && c.due < b)).length; const d = new Date(a); return { label: DIAS[d.getDay()], v, tip: `${fmtDataCurta(fmtISO(d))}: ${v} revisões`, hoje: i === 0, c: 'var(--accent)' }; });
  return `<div class="stack">
  <div class="grid g4">
    <div class="card tile"><div class="label">Para hoje</div><div class="big">${hoje}</div><div class="sub">${f.novos.length} novos · ${f.learn.length} aprendendo · ${f.rev.length} revisões</div></div>
    <div class="card tile"><div class="label">Estudados hoje</div><div class="big">${hl.length}</div><div class="sub">respostas dadas</div></div>
    <div class="card tile"><div class="label">Retenção (30 dias)</div><div class="big">${ret == null ? '—' : ret + '%'}</div><div class="sub">revisões lembradas · meta 85–90%</div></div>
    <div class="card tile"><div class="label">Cartões</div><div class="big">${tot}</div><div class="sub">${FC.cards.filter(c => c.st === 'review' && c.ivl >= 21).length} maduros (≥21 dias)</div></div>
  </div>
  <div class="row"><button class="btn primary" data-act="fc-estudar" data-deck="" ${hoje ? '' : 'disabled'}>Estudar todos os baralhos</button><button class="btn" data-act="fc-add">Novo cartão</button><button class="btn" data-act="fc-deck-novo">Novo baralho</button><button class="btn" data-act="fc-browse">Ver e editar cartões</button><span class="small muted">${esc(FS.msg)}</span></div>
  <div id="fc-form"></div>
  <div class="card"><h3>Baralhos</h3>
    ${ds.length ? `<div class="scroll-x"><table><thead><tr><th>Baralho</th><th style="text-align:right">Novos</th><th style="text-align:right">Aprend.</th><th style="text-align:right">Revisar</th><th></th></tr></thead><tbody>${ds.map(d => `<tr><td><b>${esc(d.nome)}</b><div class="small muted">${d.total} cartões</div></td><td class="num" style="text-align:right;color:var(--accent)">${d.novos}</td><td class="num" style="text-align:right;color:var(--bad)">${d.learn}</td><td class="num" style="text-align:right;color:var(--good)">${d.rev}</td><td style="text-align:right">${d.total ? `<button class="btn sm ${d.novos + d.learn + d.rev ? 'primary' : ''}" data-act="fc-estudar" data-deck="${esc(d.nome)}" ${d.novos + d.learn + d.rev ? '' : 'disabled'}>Estudar</button>` : `<button class="btn sm primary" data-act="fc-add" data-deck="${esc(d.nome)}">Adicionar cartão</button> <button class="btn sm" data-act="fc-deck-del" data-deck="${esc(d.nome)}">Excluir</button>`}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Nenhum cartão ainda. Comece adicionando um baralho pronto abaixo, crie os seus ou transforme erros do caderno em cartões.</div>'}
  </div>
  <div class="card"><h3>Previsão de revisões, próximos 7 dias</h3>${colunas(prev, { h: 110, num: true })}</div>
  <div class="card stack"><h3>Baralhos prontos</h3><p class="small ink2" style="margin:0">Escritos a partir dos resumos da aba Teoria e da lei seca. Ao adicionar, os cartões entram como novos (${FC.cfg.novosDia} novos por dia, ajustável abaixo). Adicionar de novo não duplica.</p>
    <div id="fc-base">${fcBaseHtml()}</div></div>
  <div class="card stack"><h3>Importar e exportar</h3>
    <p class="small ink2" style="margin:0">Cole cartões, um por linha, com frente e verso separados por <b>tabulação</b> ou <b>ponto e vírgula</b>. É o formato de texto que o Anki exporta e importa ("Notas em texto simples"). Para lacunas, use <code>{{texto}}</code> na frente.</p>
    <div class="fields"><label class="f">Baralho de destino<input type="text" id="fc-imp-deck" list="fc-dl" placeholder="Ex.: Constitucional"><datalist id="fc-dl">${ds.map(d => `<option value="${esc(d.nome)}">`).join('')}</datalist></label></div>
    <textarea id="fc-imp" placeholder="Fundamentos da República (art. 1º);SOberania, CIdadania, DIgnidade, VAlores sociais do trabalho e da livre iniciativa, PLUralismo político"></textarea>
    <div class="row"><button class="btn" data-act="fc-importa">Importar</button><button class="btn" data-act="fc-exporta">Copiar baralho em texto</button><span class="small muted" id="fc-imp-msg"></span></div>
  </div>
  <div class="card stack"><h3>Configuração</h3><div class="fields">
    <label class="f">Novos cartões por dia<input type="number" min="0" max="200" data-fcc="novosDia" value="${FC.cfg.novosDia}"></label>
    <label class="f">Máximo de revisões por dia<input type="number" min="10" max="2000" data-fcc="revDia" value="${FC.cfg.revDia}"></label>
    <label class="f">Passos de aprendizado (min)<input type="text" data-fcc="passos" value="${FC.cfg.passos.join(' ')}"></label>
    <label class="f">Intervalo ao graduar (dias)<input type="number" min="1" data-fcc="graduar" value="${FC.cfg.graduar}"></label>
    <label class="f">Intervalo do "Fácil" (dias)<input type="number" min="1" data-fcc="facil" value="${FC.cfg.facil}"></label></div>
    <p class="small muted" style="margin:0">Algoritmo SM-2, o mesmo do Anki clássico: cada resposta ajusta a facilidade do cartão (começa em 250%). "Errei" volta o cartão para reaprendizado; "Difícil" multiplica o intervalo por 1,2; "Bom" pela facilidade; "Fácil" pela facilidade × 1,3.</p>
  </div>
  </div>`;
};
function fcBaseHtml() {
  if (!FS.base) { fetch('data/flashcards.json').then(r => r.json()).then(j => { FS.base = j; const e = $('#fc-base'); if (e) e.innerHTML = fcBaseHtml(); }).catch(() => { const e = $('#fc-base'); if (e) e.innerHTML = '<div class="hint warn">Não consegui carregar os baralhos prontos.</div>'; }); return '<div class="empty">Carregando…</div>'; }
  return FS.base.map(b => { const ja = FC.cards.filter(c => c.base && c.base.startsWith(b.id + ':')).length; return `<div class="row between" style="border-top:1px solid var(--line);padding-top:8px"><div style="min-width:0"><b>${esc(b.deck)}</b><div class="small muted">${b.cards.length} cartões${ja ? ` · ${ja} já no seu acervo` : ''}</div></div><button class="btn sm ${ja >= b.cards.length ? '' : 'primary'}" data-act="fc-base-add" data-id="${b.id}" ${ja >= b.cards.length ? 'disabled' : ''}>${ja ? (ja >= b.cards.length ? 'Adicionado' : 'Adicionar novos') : 'Adicionar'}</button></div>`; }).join('');
}
function fcEstudo() {
  const c = FS.atual;
  if (!c) { const f = fcFila(FS.deck); const prox = f.learn[0]; return `<div class="stack"><div class="card stack" style="text-align:center"><h2>Parabéns, acabou por agora</h2><p class="muted">${FS.feitos} resposta(s) nesta sessão, ${fmtMin(Math.round((Date.now() - FS.t0) / 60000))}.${prox ? ` Há cartões em aprendizado voltando ${relHora(prox.due)}.` : ''}</p><div class="row" style="justify-content:center"><button class="btn primary" data-act="fc-fim">Voltar aos baralhos</button><button class="btn" data-act="fc-reg">Registrar o tempo no histórico</button></div></div></div>`; }
  const f = fcFila(FS.deck);
  const ops = [[1, 'Errei', 'bad'], [2, 'Difícil', 'warn'], [3, 'Bom', 'good'], [4, 'Fácil', '']];
  const ehCloze = fcCloze(c.f);
  return `<div class="stack"><div class="card stack fc-card">
    <div class="row between"><span class="small muted">${esc(fcDeck(c))}${c.tags ? ' · ' + esc(c.tags) : ''}</span><span class="small num"><span style="color:var(--accent)">${f.novos.length}</span> · <span style="color:var(--bad)">${f.learn.length}</span> · <span style="color:var(--good)">${f.rev.length}</span></span></div>
    <div class="fc-face">${fcFrente(c.f)}</div>
    ${FS.mostra ? `<hr style="border:0;border-top:1px solid var(--line);margin:4px 0"><div class="fc-face fc-back">${ehCloze ? esc(c.f).replace(/\{\{(.+?)\}\}/g, '<b class="gr">$1</b>').replace(/\n/g, '<br>') + (c.b ? '<div class="small ink2" style="margin-top:10px">' + fcVerso(c.b) + '</div>' : '') : fcVerso(c.b)}</div>
      <div class="fc-btns">${ops.map(([q, n, k]) => `<button class="btn fc-b ${k}" data-act="fc-resp" data-q="${q}"><span class="small">${fmtIvl(fcProximo(c, q).due - Date.now())}</span><b>${n}</b></button>`).join('')}</div>`
    : `<button class="btn primary" data-act="fc-mostra" style="min-height:56px">Mostrar resposta <span class="small" style="opacity:.8">(espaço)</span></button>`}
    <div class="row between"><button class="btn sm ghost" data-act="fc-edit-atual">Editar</button><button class="btn sm ghost" data-act="fc-susp-atual">Suspender</button><button class="btn sm ghost" data-act="fc-fim">Encerrar</button></div>
  </div></div>`;
}
const relHora = ms => { const m = Math.round((ms - Date.now()) / MIN); return m <= 1 ? 'em instantes' : 'em ' + fmtIvl(ms - Date.now()); };
function fcBrowse() {
  const q = norm(FS.busca); const ds = [...new Set(FC.cards.map(fcDeck))].sort();
  const L = FC.cards.filter(c => (!FS.bdeck || fcDeck(c) === FS.bdeck) && (!q || norm(c.f + ' ' + c.b + ' ' + c.tags).includes(q)));
  const stn = c => c.susp ? 'suspenso' : c.st === 'new' ? 'novo' : c.st === 'review' ? 'revisão em ' + fmtDataCurta(fmtISO(new Date(c.due))) + ' · ' + c.ivl + 'd' : 'aprendendo';
  return `<div class="stack"><div class="card stack"><div class="row between"><h2>Cartões</h2><button class="btn sm" data-act="fc-fim">Voltar</button></div>
    <div class="fields"><label class="f">Buscar<input type="search" data-fcb="busca" value="${esc(FS.busca)}"></label><label class="f">Baralho<select data-fcb="bdeck"><option value="">Todos</option>${ds.map(d => `<option ${FS.bdeck === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label></div>
    <span class="small muted">${L.length} cartão(ões)${L.length > 100 ? ', mostrando 100' : ''}</span></div>
    ${L.slice(0, 100).map(c => FS.edit === c.id ? fcFormHtml(c) : `<div class="card"><div class="row between" style="align-items:flex-start"><div style="min-width:0"><div>${fcFrente(c.f)}</div><div class="small muted" style="margin-top:4px">${fcVerso(c.b).slice(0, 300)}</div><div class="small muted" style="margin-top:4px">${esc(fcDeck(c))} · ${stn(c)} · facilidade ${Math.round(c.ef * 100)}% · ${c.lapses || 0} lapsos</div></div><div class="row"><button class="btn sm" data-act="fc-edit" data-id="${c.id}">Editar</button></div></div></div>`).join('')}
  </div>`;
}
function fcFormHtml(c, deck) {
  const ds = fcNomesDecks(), atual = c ? fcDeck(c) : (deck || FS.deck || (ds[0] || 'Geral'));
  if (!ds.includes(atual)) ds.unshift(atual);
  return `<div class="card stack" style="background:var(--paper)"><h3>${c ? 'Editar cartão' : 'Novo cartão'}</h3>
    <div class="fields"><label class="f">Baralho<select id="fcf-deck">${ds.map(d => `<option value="${esc(d)}" ${d === atual ? 'selected' : ''}>${esc(d)}</option>`).join('')}<option value="__novo">+ Novo baralho…</option></select></label><label class="f" id="fcf-novo-l" style="display:none">Nome do novo baralho<input type="text" id="fcf-novo" placeholder="Ex.: ANPD · ECA Digital"></label><label class="f">Etiquetas (opcional)<input type="text" id="fcf-tags" value="${esc(c ? c.tags : '')}" placeholder="ex.: art5 vunesp"></label>
    <label class="f wide">Frente (pergunta). Lacuna: escreva {{assim}}<textarea id="fcf-f">${esc(c ? c.f : '')}</textarea></label>
    <label class="f wide">Verso (resposta)<textarea id="fcf-b">${esc(c ? c.b : '')}</textarea></label></div>
    <div class="row"><button class="btn primary" data-act="fc-salva" data-id="${c ? c.id : ''}">Salvar</button>${c ? `<button class="btn" data-act="fc-susp" data-id="${c.id}">${c.susp ? 'Reativar' : 'Suspender'}</button><button class="btn" data-act="fc-reset" data-id="${c.id}">Voltar a novo</button><button class="btn danger" data-act="fc-del" data-id="${c.id}">Excluir</button>` : ''}<button class="btn" data-act="fc-cancela">Cancelar</button><span class="small muted" id="fcf-msg"></span></div></div>`;
}
function fcProxEstudo() { FS.atual = fcProximoCartao(FS.deck); FS.mostra = false; render(); }
function fcParse(txt) {
  return txt.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const sep = l.includes('\t') ? '\t' : ';'; const i = l.indexOf(sep); return i < 0 ? [l, ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }).filter(([f]) => f);
}
function fcDoCaderno(it) {
  const alts = it.alts ? '\n' + it.alts.map((a, i) => 'ABCDE'[i] + ') ' + String(a).replace(/[-]/g, '')).join('\n') : '';
  const f = (String(it.enun || it.tema || 'Questão').replace(/[-]/g, '')).slice(0, 900) + alts;
  const b = `Gabarito: ${it.gab || '—'}` + (it.expl ? '\n' + it.expl : '') + (it.motivo ? '\n(Errei por: ' + (MOT[it.motivo] || '') + ')' : '');
  const ex = FC.cards.find(c => c.cad === it.id); if (ex) return false;
  FC.cards.push(fcNovo({ deck: 'Caderno de erros · ' + (curto(discById(it.disc)) || 'Geral'), f, b, tags: it.tema || '', cad: it.id })); save('flash'); return true;
}
const A_FC = {
  'fc-estudar': el => { FS = Object.assign(FS, { view: 'estudo', deck: el.dataset.deck || '', cont: 0, feitos: 0, t0: Date.now(), msg: '' }); fcProxEstudo(); },
  'fc-mostra': () => { FS.mostra = true; render(); },
  'fc-resp': el => { fcResponder(FS.atual, +el.dataset.q); FS.cont++; FS.feitos++; fcProxEstudo(); },
  'fc-fim': () => { FS.view = 'home'; FS.atual = null; FS.edit = null; render(); },
  'fc-reg': () => { const min = Math.max(1, Math.round((Date.now() - FS.t0) / 60000)); FS.view = 'home'; abrirRegistro({ cat: 'Revisão', disc: 'rev', min, topico: 'Flashcards', material: 'Flashcards do app' }); },
  'fc-add': el => { const e = $('#fc-form'); if (e) { e.innerHTML = fcFormHtml(null, el && el.dataset && el.dataset.deck); e.scrollIntoView({ block: 'nearest' }); } },
  'fc-deck-novo': () => { const e = $('#fc-form'); if (e) e.innerHTML = `<div class="card stack" style="background:var(--paper)"><h3>Novo baralho</h3><label class="f">Nome<input type="text" id="fcd-nome" placeholder="Ex.: ANPD · Lei 15.211 (ECA Digital)"></label><div class="row"><button class="btn primary" data-act="fc-deck-cria">Criar baralho</button><button class="btn" data-act="fc-cancela">Cancelar</button></div></div>`; const i = $('#fcd-nome'); if (i) i.focus(); },
  'fc-deck-cria': () => { const n = ($('#fcd-nome') || {}).value; const nome = String(n || '').trim().replace(/\s+/g, ' '); if (!nome) return; if (fcNomesDecks().some(d => d.toLowerCase() === nome.toLowerCase())) { FS.msg = 'Já existe um baralho com esse nome.'; render(); return; } FC.decks = (FC.decks || []).concat(nome); save('flash'); FS.msg = 'Baralho "' + nome + '" criado. Adicione cartões a ele.'; render(); },
  'fc-deck-del': el => { const d = el.dataset.deck; if (FC.cards.some(c => fcDeck(c) === d)) return; FC.decks = (FC.decks || []).filter(x => x !== d); save('flash'); render(); },
  'fc-cancela': () => { FS.edit = null; const e = $('#fc-form'); if (e) e.innerHTML = ''; if (FS.view !== 'home') render(); },
  'fc-browse': () => { FS.view = 'cartoes'; render(); },
  'fc-edit': el => { FS.edit = el.dataset.id; render(); },
  'fc-edit-atual': () => { FS.view = 'cartoes'; FS.edit = FS.atual.id; FS.busca = ''; FS.bdeck = ''; FC.cards.splice(FC.cards.indexOf(FS.atual), 1); FC.cards.unshift(FS.atual); render(); },
  'fc-susp-atual': () => { FS.atual.susp = true; save('flash'); fcProxEstudo(); },
  'fc-salva': el => {
    const sel = $('#fcf-deck').value, novo = ($('#fcf-novo') || {}).value || '';
    const f = $('#fcf-f').value.trim(), b = $('#fcf-b').value.trim(), deck = (sel === '__novo' ? novo.trim().replace(/\s+/g, ' ') : sel.trim()) || 'Geral', tags = $('#fcf-tags').value.trim();
    if (sel === '__novo' && !novo.trim()) { const m = $('#fcf-msg'); if (m) m.textContent = 'Dê um nome ao novo baralho.'; return; }
    if (!fcNomesDecks().includes(deck)) FC.decks = (FC.decks || []).concat(deck);
    if (!f || (!b && !fcCloze(f))) { $('#fcf-msg').textContent = 'Preencha frente e verso (ou use uma lacuna {{...}}).'; return; }
    if (el.dataset.id) { const c = FC.cards.find(x => x.id === el.dataset.id); Object.assign(c, { f, b, deck, tags }); FS.edit = null; }
    else { FC.cards.push(fcNovo({ f, b, deck, tags })); FS.msg = 'Cartão criado em "' + deck + '".'; }
    save('flash'); render();
  },
  'fc-susp': el => { const c = FC.cards.find(x => x.id === el.dataset.id); c.susp = !c.susp; save('flash'); render(); },
  'fc-reset': el => { const c = FC.cards.find(x => x.id === el.dataset.id); Object.assign(c, { st: 'new', due: 0, ivl: 0, ef: 2.5, reps: 0, lapses: 0, step: 0 }); save('flash'); render(); },
  'fc-del': el => { if (el.dataset.ok !== '1') { el.dataset.ok = '1'; el.textContent = 'Confirmar exclusão'; return; } FC.cards = FC.cards.filter(x => x.id !== el.dataset.id); FS.edit = null; save('flash'); render(); },
  'fc-base-add': el => {
    const b = FS.base.find(x => x.id === el.dataset.id); let n = 0; const t = Date.now();
    b.cards.forEach((c, i) => { const key = b.id + ':' + i; if (FC.cards.some(x => x.base === key)) return; FC.cards.push(fcNovo({ deck: b.deck, f: c[0], b: c[1], tags: c[2] || '', base: key, criado: t + i })); n++; });
    save('flash'); FS.msg = `${n} cartões adicionados em "${b.deck}".`; render();
  },
  'fc-importa': () => {
    const deck = $('#fc-imp-deck').value.trim() || 'Importados'; const L = fcParse($('#fc-imp').value); const t = Date.now();
    if (!L.length) { $('#fc-imp-msg').textContent = 'Nada para importar.'; return; }
    L.forEach(([f, b], i) => FC.cards.push(fcNovo({ deck, f: f.replace(/<br\s*\/?>/gi, '\n'), b: b.replace(/<br\s*\/?>/gi, '\n'), criado: t + i })));
    save('flash'); FS.msg = `${L.length} cartões importados em "${deck}".`; render();
  },
  'fc-exporta': async el => {
    const deck = $('#fc-imp-deck').value.trim(); const L = FC.cards.filter(c => !deck || fcDeck(c) === deck);
    const txt = L.map(c => c.f.replace(/\n/g, '<br>') + '\t' + c.b.replace(/\n/g, '<br>')).join('\n');
    try { await navigator.clipboard.writeText(txt); $('#fc-imp-msg').textContent = `${L.length} cartões copiados (frente[tab]verso).`; } catch (e) { $('#fc-imp').value = txt; $('#fc-imp-msg').textContent = 'Não consegui copiar sozinho: o texto está na caixa acima.'; }
  },
  'cd-flash': el => { const it = cdItem(el.dataset.id); if (!it) return; const ok = fcDoCaderno(it); CU.msg = ok ? 'Virou flashcard no baralho "Caderno de erros".' : 'Essa questão já é um flashcard.'; render(); },
  'cd-flash-todos': () => { let n = 0; cdFiltra().forEach(it => { if (fcDoCaderno(it)) n++; }); CU.msg = `${n} questão(ões) viraram flashcards.`; render(); }
};
Object.assign(A, A_FC);
document.addEventListener('keydown', e => {
  if (aba !== 'flashcards' || FS.view !== 'estudo' || !FS.atual || e.target.matches('input,textarea,select')) return;
  if (!FS.mostra && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); A['fc-mostra'](); }
  else if (FS.mostra && ['1', '2', '3', '4'].includes(e.key)) { e.preventDefault(); fcResponder(FS.atual, +e.key); FS.cont++; FS.feitos++; fcProxEstudo(); }
  else if (FS.mostra && e.key === ' ') { e.preventDefault(); fcResponder(FS.atual, 3); FS.cont++; FS.feitos++; fcProxEstudo(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.fcc) { const k = t.dataset.fcc; FC.cfg[k] = k === 'passos' ? (t.value.split(/[\s,;]+/).map(Number).filter(x => x > 0).length ? t.value.split(/[\s,;]+/).map(Number).filter(x => x > 0) : [1, 10]) : Math.max(0, +t.value || 0); save('flash'); }
  if (t.dataset.fcb) { FS[t.dataset.fcb] = t.value; render(); }
});

document.addEventListener('change', e => { if (e.target.id !== 'fcf-deck') return; const l = $('#fcf-novo-l'); if (l) { l.style.display = e.target.value === '__novo' ? '' : 'none'; if (e.target.value === '__novo') $('#fcf-novo').focus(); } });
