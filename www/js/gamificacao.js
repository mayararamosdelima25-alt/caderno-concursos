/* ================= GAMIFICAÇÃO: XP, níveis, ofensiva, missões, conquistas + NAVEGAÇÃO ================= */
let JG = { xp: 0, dias: {}, conq: {}, meta: 50, cong: 0, congUsados: [], nome: '', init: false, descansoDomingo: true, missoesOk: {} };
DOCS.jogo = () => JG;
APPLY.jogo = d => { if (d && typeof d.xp === 'number') JG = Object.assign({ dias: {}, conq: {}, meta: 50, cong: 0, congUsados: [], nome: '', descansoDomingo: true, missoesOk: {} }, d); };
const XP_DIA_MIN = 10; // XP mínimo para o dia contar na ofensiva
const dia = (d = hoje()) => (JG.dias[d] = JG.dias[d] || { xp: 0, q: 0, qa: 0, fc: 0, min: 0, cd: 0, ds: 0, lt: 0 });
const nivelDe = xp => Math.floor(Math.sqrt(xp / 40)) + 1;
const xpDoNivel = n => 40 * (n - 1) * (n - 1);
const xpHoje = () => (JG.dias[hoje()] || {}).xp || 0;

function ganharXP(qtd, campos = {}, motivo = '') {
  qtd = Math.round(qtd); if (qtd <= 0 && !Object.keys(campos).length) return;
  const nivelAntes = nivelDe(JG.xp), metaAntes = xpHoje() >= JG.meta, d = dia();
  JG.xp += qtd; d.xp += qtd; Object.entries(campos).forEach(([k, v]) => d[k] = (d[k] || 0) + v);
  if (qtd > 0) toastXP(qtd, motivo);
  const novos = checarConquistas(); checarMissoes();
  save('jogo');
  if (!metaAntes && xpHoje() >= JG.meta) festa('Meta do dia batida!', `${xpHoje()} XP hoje · ofensiva de ${jgStreak()} dia${jgStreak() > 1 ? 's' : ''}`, 'meta');
  else if (nivelDe(JG.xp) > nivelAntes) festa(`Nível ${nivelDe(JG.xp)}!`, 'Você subiu de nível. Continue assim.', 'nivel');
  else if (novos.length) festa('Conquista desbloqueada', novos.map(c => c.nome).join(' · '), 'conq');
  atualizaTopo();
}

/* ---------- ofensiva (streak) com bloqueio de ofensiva ---------- */
function diaConta(d) { return ((JG.dias[d] || {}).xp || 0) >= XP_DIA_MIN || JG.congUsados.includes(d) || (JG.descansoDomingo && parseISO(d).getDay() === 0); }
function jgStreak() {
  let d = hoje(), n = 0;
  if (!(((JG.dias[d] || {}).xp || 0) >= XP_DIA_MIN)) d = addDias(d, -1); // hoje ainda pode ser feito
  for (let i = 0; i < 2000; i++) {
    if (!diaConta(d)) break;
    if (((JG.dias[d] || {}).xp || 0) >= XP_DIA_MIN) n++;
    d = addDias(d, -1);
  }
  return n;
}
function verificaCongelamento() { // usa bloqueios guardados para cobrir dias perdidos desde a última atividade
  const ontem = addDias(hoje(), -1); let mudou = false;
  for (let d = ontem, i = 0; i < 7 && !diaConta(d) && JG.cong > 0; i++, d = addDias(d, -1)) {
    // só congela se havia ofensiva antes do buraco
    let ant = addDias(d, -1); while (!((JG.dias[ant] || {}).xp >= XP_DIA_MIN) && (JG.congUsados.includes(ant) || (JG.descansoDomingo && parseISO(ant).getDay() === 0))) ant = addDias(ant, -1);
    if (!((JG.dias[ant] || {}).xp >= XP_DIA_MIN)) break;
    JG.congUsados.push(d); JG.cong--; mudou = true;
  }
  if (mudou) { save('jogo'); setTimeout(() => toast('Bloqueio de ofensiva usado: sua sequência foi mantida.', 'azul'), 800); }
}
sequencia = jgStreak; // a aba Hoje antiga passa a mostrar a ofensiva gamificada

/* ---------- missões diárias ---------- */
const POOL_MISSOES = [
  { id: 'q20', t: 'Responda 20 questões', k: 'q', n: 20 }, { id: 'qa10', t: 'Acerte 10 questões', k: 'qa', n: 10 }, { id: 'fc20', t: 'Revise 20 flashcards', k: 'fc', n: 20 },
  { id: 'min60', t: 'Estude 60 minutos', k: 'min', n: 60 }, { id: 'cd5', t: 'Revise 5 erros do caderno', k: 'cd', n: 5 }, { id: 'lt1', t: 'Leia 1 resumo ou marque 1 vídeo como visto', k: 'lt', n: 1 },
  { id: 'q40', t: 'Responda 40 questões', k: 'q', n: 40 }, { id: 'fc40', t: 'Revise 40 flashcards', k: 'fc', n: 40 }, { id: 'min120', t: 'Estude 2 horas', k: 'min', n: 120 }
];
function missoesHoje() {
  const h = hoje(); let s = 0; for (const c of h) s = (s * 31 + c.charCodeAt(0)) % 9973;
  const a = POOL_MISSOES[s % POOL_MISSOES.length]; let b = POOL_MISSOES[(s * 7 + 3) % POOL_MISSOES.length]; if (b.k === a.k) b = POOL_MISSOES[(s * 7 + 4) % POOL_MISSOES.length];
  return [{ id: 'meta', t: `Ganhe ${JG.meta} XP`, k: 'xp', n: JG.meta }, a, b];
}
function checarMissoes() {
  const h = hoje(), d = dia(), ok = (JG.missoesOk[h] = JG.missoesOk[h] || []);
  missoesHoje().forEach(m => { if (!ok.includes(m.id) && (d[m.k] || 0) >= m.n) { ok.push(m.id); JG.xp += 20; d.xp += 20; setTimeout(() => toast(`Missão cumprida: ${m.t} · +20 XP`, 'ouro'), 400); } });
  Object.keys(JG.missoesOk).forEach(k => { if (k < addDias(h, -30)) delete JG.missoesOk[k]; });
}

/* ---------- conquistas ---------- */
const totais = () => { const t = { q: 0, qa: 0, fc: 0, min: 0, cd: 0, ds: 0, lt: 0 }; Object.values(JG.dias).forEach(d => Object.keys(t).forEach(k => t[k] += d[k] || 0)); return t; };
const CONQ = [
  { id: 'q1', nome: 'Primeira questão', desc: 'Responda sua primeira questão', ic: '✎', ok: t => t.q >= 1 },
  { id: 'q100', nome: 'Centena', desc: 'Responda 100 questões', ic: '100', ok: t => t.q >= 100 },
  { id: 'q1000', nome: 'Milhar', desc: 'Responda 1.000 questões', ic: '1k', ok: t => t.q >= 1000 },
  { id: 'qa500', nome: 'Certeiro', desc: 'Acerte 500 questões', ic: '◎', ok: t => t.qa >= 500 },
  { id: 's3', nome: 'Aquecendo', desc: 'Ofensiva de 3 dias', ic: '3', ok: () => jgStreak() >= 3 },
  { id: 's7', nome: 'Semana firme', desc: 'Ofensiva de 7 dias', ic: '7', ok: () => jgStreak() >= 7 },
  { id: 's30', nome: 'Mês de foco', desc: 'Ofensiva de 30 dias', ic: '30', ok: () => jgStreak() >= 30 },
  { id: 's100', nome: 'Imparável', desc: 'Ofensiva de 100 dias', ic: '100', ok: () => jgStreak() >= 100 },
  { id: 'fc1', nome: 'Memória ativa', desc: 'Revise seu primeiro flashcard', ic: '▣', ok: t => t.fc >= 1 },
  { id: 'fc500', nome: 'Repetição espaçada', desc: 'Revise 500 flashcards', ic: '▣▣', ok: t => t.fc >= 500 },
  { id: 'cd50', nome: 'Aprendendo com erros', desc: 'Revise 50 itens do caderno de erros', ic: '↺', ok: t => t.cd >= 50 },
  { id: 'ds1', nome: 'Primeira discursiva', desc: 'Salve uma tentativa de discursiva', ic: '¶', ok: t => t.ds >= 1 },
  { id: 'ds10', nome: 'Caneta afiada', desc: 'Salve 10 discursivas', ic: '¶¶', ok: t => t.ds >= 10 },
  { id: 'min600', nome: '10 horas', desc: 'Estude 10 horas registradas', ic: '10h', ok: t => t.min >= 600 },
  { id: 'min6000', nome: '100 horas', desc: 'Estude 100 horas registradas', ic: '100h', ok: t => t.min >= 6000 },
  { id: 'mar', nome: 'Maratona', desc: '3 horas de estudo em um dia', ic: '3h', ok: () => Object.values(JG.dias).some(d => (d.min || 0) >= 180) },
  { id: 'lt10', nome: 'Leitor de lei seca', desc: 'Leia 10 resumos ou vídeos', ic: '§', ok: t => t.lt >= 10 },
  { id: 'ciclo', nome: 'Volta completa', desc: 'Complete um ciclo de estudos', ic: '◔', ok: () => P.ciclo.concluidos >= 1 },
  { id: 'n5', nome: 'Nível 5', desc: 'Alcance o nível 5', ic: 'N5', ok: () => nivelDe(JG.xp) >= 5 },
  { id: 'n10', nome: 'Nível 10', desc: 'Alcance o nível 10', ic: 'N10', ok: () => nivelDe(JG.xp) >= 10 },
  // v3.5: mais conquistas
  { id: 'q50', nome: 'Meia centena', desc: 'Responda 50 questões', ic: '50', ok: t => t.q >= 50 },
  { id: 'q500', nome: 'Quinhentas', desc: 'Responda 500 questões', ic: '500', ok: t => t.q >= 500 },
  { id: 'q2500', nome: 'Banca nenhuma me assusta', desc: 'Responda 2.500 questões', ic: '2,5k', ok: t => t.q >= 2500 },
  { id: 'q5000', nome: 'Lenda das questões', desc: 'Responda 5.000 questões', ic: '5k', ok: t => t.q >= 5000 },
  { id: 'qa100', nome: 'Cem acertos', desc: 'Acerte 100 questões', ic: '✓', ok: t => t.qa >= 100 },
  { id: 'qa2000', nome: 'Atirador de elite', desc: 'Acerte 2.000 questões', ic: '✓✓', ok: t => t.qa >= 2000 },
  { id: 'qd50', nome: 'Dia produtivo', desc: '50 questões em um dia', ic: '50/d', ok: () => Object.values(JG.dias).some(d => (d.q || 0) >= 50) },
  { id: 'qd100', nome: 'Rajada', desc: '100 questões em um dia', ic: '100/d', ok: () => Object.values(JG.dias).some(d => (d.q || 0) >= 100) },
  { id: 'qp80', nome: 'Precisão', desc: '80% de acerto em um dia com 20+ questões', ic: '80%', ok: () => Object.values(JG.dias).some(d => (d.q || 0) >= 20 && d.qa / d.q >= .8) },
  { id: 'qp90', nome: 'Quase perfeito', desc: '90% de acerto em um dia com 30+ questões', ic: '90%', ok: () => Object.values(JG.dias).some(d => (d.q || 0) >= 30 && d.qa / d.q >= .9) },
  { id: 's14', nome: 'Duas semanas', desc: 'Ofensiva de 14 dias', ic: '14', ok: () => jgStreak() >= 14 },
  { id: 's60', nome: 'Hábito formado', desc: 'Ofensiva de 60 dias', ic: '60', ok: () => jgStreak() >= 60 },
  { id: 's180', nome: 'Meio ano', desc: 'Ofensiva de 180 dias', ic: '180', ok: () => jgStreak() >= 180 },
  { id: 'min1', nome: 'Primeiro passo', desc: 'Registre a primeira sessão de estudo', ic: '▶', ok: t => t.min >= 1 },
  { id: 'min3000', nome: '50 horas', desc: 'Estude 50 horas registradas', ic: '50h', ok: t => t.min >= 3000 },
  { id: 'min12000', nome: '200 horas', desc: 'Estude 200 horas registradas', ic: '200h', ok: t => t.min >= 12000 },
  { id: 'min30000', nome: '500 horas', desc: 'Estude 500 horas registradas', ic: '500h', ok: t => t.min >= 30000 },
  { id: 'dia6h', nome: 'Meta cheia', desc: 'Estude 6 horas em um dia', ic: '6h', ok: () => Object.values(JG.dias).some(d => (d.min || 0) >= 360) },
  { id: 'sem30', nome: 'Semana de 30 horas', desc: '30 horas de estudo em 7 dias seguidos', ic: '30h', ok: () => { const ds = Object.keys(JG.dias).sort(); return ds.some(d0 => { let m = 0; for (let i = 0; i < 7; i++) m += (JG.dias[addDias(d0, i)] || {}).min || 0; return m >= 1800; }); } },
  { id: 'madr', nome: 'Madrugador', desc: 'Salve uma sessão de estudo antes das 7h', ic: '☀', ok: () => SES.some(s => s.hora && s.hora < '07:00') },
  { id: 'coruja', nome: 'Coruja', desc: 'Salve uma sessão de estudo depois das 22h', ic: '☾', ok: () => SES.some(s => s.hora && s.hora >= '22:00') },
  { id: 'plano1', nome: 'Plano em dia', desc: 'Conclua todos os blocos de um dia do Plano', ic: '☑', ok: () => { if (typeof CR === 'undefined' || !CR.dados || typeof crMinMap !== 'function') return false; const mm = crMinMap(); return CR.dados.dias.some(x => x.d <= hoje() && x.i.some(it => it.m > 0) && x.i.every((it, i) => !(it.m > 0) || crFeito(x.d, i, it, mm))); } },
  { id: 'plano50', nome: 'Bloco a bloco', desc: 'Conclua 50 blocos do Plano', ic: '50▦', ok: () => Object.keys((P.crono || {}).feitos || {}).length >= 50 || (typeof crMinMap === 'function' && typeof CR !== 'undefined' && CR.dados ? (() => { const mm = crMinMap(); let n = 0; CR.dados.dias.forEach(x => x.i.forEach((it, i) => { if (it.m > 0 && crFeito(x.d, i, it, mm)) n++; })); return n >= 50; })() : false) },
  { id: 'fc100', nome: 'Cem cartões', desc: 'Revise 100 flashcards', ic: '▣100', ok: t => t.fc >= 100 },
  { id: 'fc2000', nome: 'Memória de elefante', desc: 'Revise 2.000 flashcards', ic: '▣2k', ok: t => t.fc >= 2000 },
  { id: 'fcd100', nome: 'Sessão de flashcards', desc: 'Revise 100 flashcards em um dia', ic: '▣/d', ok: () => Object.values(JG.dias).some(d => (d.fc || 0) >= 100) },
  { id: 'fccria', nome: 'Autor de cartões', desc: 'Crie 20 flashcards seus', ic: '✚', ok: () => FC.cards.filter(c => !c.base).length >= 20 },
  { id: 'fcmad', nome: 'Cartões maduros', desc: 'Tenha 100 flashcards com intervalo de 21+ dias', ic: '⌛', ok: () => FC.cards.filter(c => c.st === 'review' && c.ivl >= 21).length >= 100 },
  { id: 'cd10', nome: 'Encarando os erros', desc: 'Revise 10 itens do caderno de erros', ic: '↺10', ok: t => t.cd >= 10 },
  { id: 'cd200', nome: 'Erro vira acerto', desc: 'Revise 200 itens do caderno de erros', ic: '↺200', ok: t => t.cd >= 200 },
  { id: 'cddom', nome: 'Dominei', desc: 'Marque 25 itens do caderno como dominados', ic: '★', ok: () => CD.itens.filter(x => x.dom).length >= 25 },
  { id: 'lei50', nome: 'Leitor de artigos', desc: 'Marque 50 artigos da lei seca como lidos', ic: '§50', ok: () => Object.values(P.lsLidos || {}).reduce((a, l) => a + l.filter(k => k !== '*').length, 0) >= 50 },
  { id: 'lei300', nome: 'Lei seca na veia', desc: 'Marque 300 artigos da lei seca como lidos', ic: '§300', ok: () => Object.values(P.lsLidos || {}).reduce((a, l) => a + l.filter(k => k !== '*').length, 0) >= 300 },
  { id: 'lei1000', nome: 'Vade mecum ambulante', desc: 'Marque 1.000 artigos da lei seca como lidos', ic: '§1k', ok: () => Object.values(P.lsLidos || {}).reduce((a, l) => a + l.filter(k => k !== '*').length, 0) >= 1000 },
  { id: 'lt50', nome: 'Rato de biblioteca', desc: 'Leia 50 resumos ou vídeos', ic: '§§', ok: t => t.lt >= 50 },
  { id: 'mn1', nome: 'Truque de memória', desc: 'Crie seu primeiro mnemônico', ic: '💡', ok: () => typeof MN !== 'undefined' && MN.meus.length >= 1 },
  { id: 'mn10', nome: 'Fábrica de mnemônicos', desc: 'Crie 10 mnemônicos', ic: '💡10', ok: () => typeof MN !== 'undefined' && MN.meus.length >= 10 },
  { id: 'an10', nome: 'Lei comentada', desc: 'Faça 10 anotações em artigos', ic: '✎', ok: () => typeof MN !== 'undefined' && Object.keys(MN.notas).length >= 10 },
  { id: 'rs1', nome: 'Primeiro resumo', desc: 'Crie um resumo na aba Resumos', ic: '✍', ok: () => typeof RS !== 'undefined' && RS.lista.some(r => r.tracos.length || (r.texto || '').length > 30) },
  { id: 'rs10', nome: 'Caderno cheio', desc: 'Crie 10 resumos', ic: '✍10', ok: () => typeof RS !== 'undefined' && RS.lista.filter(r => r.tracos.length || (r.texto || '').length > 30).length >= 10 },
  { id: 'sim1', nome: 'Primeiro simulado', desc: 'Termine um simulado', ic: '⏱', ok: () => SIM.tentativas.length >= 1 },
  { id: 'sim5', nome: 'Treino de prova', desc: 'Termine 5 simulados', ic: '⏱5', ok: () => SIM.tentativas.length >= 5 },
  { id: 'ds25', nome: 'Redator', desc: 'Salve 25 discursivas', ic: '¶25', ok: t => t.ds >= 25 },
  { id: 'ciclo5', nome: 'Cinco voltas', desc: 'Complete 5 ciclos de estudos', ic: '◔5', ok: () => P.ciclo.concluidos >= 5 },
  { id: 'n20', nome: 'Nível 20', desc: 'Alcance o nível 20', ic: 'N20', ok: () => nivelDe(JG.xp) >= 20 },
  { id: 'n30', nome: 'Nível 30', desc: 'Alcance o nível 30', ic: 'N30', ok: () => nivelDe(JG.xp) >= 30 },
  { id: 'xp10k', nome: '10 mil XP', desc: 'Acumule 10.000 XP', ic: 'XP', ok: () => JG.xp >= 10000 },
  { id: 'xp50k', nome: '50 mil XP', desc: 'Acumule 50.000 XP', ic: 'XP+', ok: () => JG.xp >= 50000 },
  { id: 'dias30', nome: '30 dias de estudo', desc: 'Estude em 30 dias diferentes', ic: '▦30', ok: () => Object.values(JG.dias).filter(d => (d.xp || 0) > 0).length >= 30 },
  { id: 'dias100', nome: '100 dias de estudo', desc: 'Estude em 100 dias diferentes', ic: '▦100', ok: () => Object.values(JG.dias).filter(d => (d.xp || 0) > 0).length >= 100 },
  { id: 'missao', nome: 'Missão cumprida', desc: 'Cumpra todas as missões de um dia', ic: '⚑', ok: () => Object.values(JG.missoesOk || {}).some(l => l.length >= 3) }
];
function checarConquistas() {
  const t = totais(), novos = [];
  CONQ.forEach(c => { let ok = false; try { ok = !JG.conq[c.id] && c.ok(t); } catch (e) { } if (ok) { JG.conq[c.id] = hoje(); novos.push(c); } });
  // a cada 7 dias de ofensiva, ganha um bloqueio (máximo 2)
  const s = jgStreak(); const k = 'cong' + Math.floor(s / 7);
  if (s >= 7 && !JG.conq[k] && JG.cong < 2) { JG.conq[k] = hoje(); JG.cong++; setTimeout(() => toast('Você ganhou um bloqueio de ofensiva: cobre um dia perdido.', 'azul'), 600); }
  return novos;
}

/* ---------- retroativo: XP do que você já fez ---------- */
function jgInicial() {
  if (JG.meta === 300) { JG.meta = 1000; save('jogo'); } // "Insana" passou de 300 para 1000 XP
  if (JG.init) return;
  SES.forEach(s => { const d = dia(s.data); const m = +s.min || 0, a = +s.ac || 0, e = +s.er || 0; d.min += m; d.q += a + e; d.qa += a; d.xp += m + a * 10 + e * 3; JG.xp += m + a * 10 + e * 3; });
  FC.log.forEach(l => { const d = dia(fmtISO(new Date(l[0]))); d.fc++; d.xp += 2; JG.xp += 2; });
  DS.tentativas.forEach(t => { const d = dia(t.data); d.ds++; d.xp += 50; JG.xp += 50; });
  JG.init = true; checarConquistas(); save('jogo');
}

/* ---------- ganchos nas funções do app ---------- */
(() => {
  const _qGrava = qGrava; qGrava = function (q, resp) { _qGrava(q, resp); const ok = resp === q.g; ganharXP(ok ? 10 : 3, { q: 1, qa: ok ? 1 : 0 }, ok ? 'acerto' : 'questão'); };
  const _fin = finalizarSim; finalizarSim = function () { const r = SU.run; _fin(); const s = SU.res; if (r && s) ganharXP(s.ac * 10 + s.er * 3, { q: s.ac + s.er, qa: s.ac }, 'simulado'); };
  const _fcR = fcResponder; fcResponder = function (c, q) { _fcR(c, q); ganharXP(q >= 3 ? 3 : 2, { fc: 1 }, 'flashcard'); };
  const _reg = salvarRegistro_; salvarRegistro_ = function () { const n = SES.length, ids = new Set(SES.map(s => s.id)); _reg(); if (SES.length > n) { const s = SES.find(x => !ids.has(x.id)); if (s) { const a = +s.ac || 0, e = +s.er || 0; ganharXP((+s.min || 0) + a * 10 + e * 3, { min: +s.min || 0, q: a + e, qa: a }, 'estudo'); } } };
  const wrapA = (k, fn) => { const o = A[k]; if (o) A[k] = (el, ev) => fn(o, el, ev); };
  wrapA('ds-salva', (o, el, ev) => { const n = DS.tentativas.length; o(el, ev); if (DS.tentativas.length > n) ganharXP(50, { ds: 1 }, 'discursiva'); });
  wrapA('cdr-nota', (o, el, ev) => { o(el, ev); ganharXP(5, { cd: 1 }, 'revisão'); });
  wrapA('te-lido', (o, el, ev) => { o(el, ev); if ((P.lidos || {})[el.dataset.id]) ganharXP(15, { lt: 1 }, 'leitura'); });
  wrapA('top-visto', (o, el, ev) => { o(el, ev); ganharXP(10, { lt: 1 }, 'tópico visto'); });
  wrapA('pv-corrige', (o, el, ev) => { const st = CD.provas[PV.id]; const ja = st && st.xp; o(el, ev); if (st && !st.xp && pvGab(PV.id).length >= (PV.dados[PV.id] || []).length) { const n = Object.keys(st.resp).length; st.xp = 1; save('caderno'); if (!ja) ganharXP(n * 3, { q: n }, 'prova'); } });
})();

/* ---------- toasts e celebração ---------- */
function toast(txt, cor = 'verde') {
  const box = $('#toasts'); if (!box) return; const el = document.createElement('div'); el.className = 'toast ' + cor; el.textContent = txt; box.appendChild(el);
  setTimeout(() => el.classList.add('sai'), 2600); setTimeout(() => el.remove(), 3100);
}
let _xpAcum = 0, _xpT = null;
function toastXP(n, motivo) { _xpAcum += n; clearTimeout(_xpT); _xpT = setTimeout(() => { toast(`+${_xpAcum} XP`, 'ouro'); _xpAcum = 0; }, 250); }
function festa(titulo, sub, tipo) {
  const f = $('#festa'); if (!f) return;
  const cores = ['#2EBD59', '#FFB020', '#2F80ED', '#EF4444', '#8B5CF6', '#FF8A00'];
  const conf = [...Array(40)].map((_, i) => `<i style="left:${Math.random() * 100}%;background:${cores[i % cores.length]};animation-delay:${(Math.random() * .4).toFixed(2)}s;transform:rotate(${Math.round(Math.random() * 360)}deg)"></i>`).join('');
  const ic = tipo === 'meta' ? icone('chama', 64) : tipo === 'nivel' ? icone('estrela', 64) : icone('trofeu', 64);
  f.innerHTML = `<div class="confete">${conf}</div><div class="festa-box"><div class="festa-ic ${tipo}">${ic}</div><h2>${esc(titulo)}</h2><p>${esc(sub)}</p><button class="btn primary grande" data-festa-x>Continuar</button></div>`;
  f.classList.add('on');
}
document.addEventListener('click', e => { if (e.target.closest('[data-festa-x]') || e.target.id === 'festa') { $('#festa').classList.remove('on'); $('#festa').innerHTML = ''; } });

/* ---------- ícones (desenhados para o app) ---------- */
function icone(n, s = 24) {
  const P_ = {
    casa: '<path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
    livro: '<path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM13 4h5.5c.8 0 1.5.7 1.5 1.5v13c0 .8-.7 1.5-1.5 1.5H13z"/>',
    alvo: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="12" cy="12" r="1.4"/>',
    cartas: '<rect x="3" y="7" width="13" height="14" rx="2.5"/><path d="M8 3h10.5A2.5 2.5 0 0 1 21 5.5V17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    pessoa: '<circle cx="12" cy="8" r="4.2"/><path d="M3.5 21c.8-4.3 4.2-7 8.5-7s7.7 2.7 8.5 7z"/>',
    chama: '<path d="M12 2.5c.6 3.2 4.8 5.4 4.8 10.4a4.8 4.8 0 0 1-9.6 0c0-2 1-3.4 2-4.4.2 1.4.9 2.4 1.9 2.8-.6-3 .2-6.2.9-8.8z"/>',
    raio: '<path d="M13.5 2 5 13.5h6L9.5 22 19 9.5h-6.2z"/>',
    estrela: '<path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"/>',
    trofeu: '<path d="M7 3h10v5a5 5 0 0 1-10 0zM5 4.5H3V7a3 3 0 0 0 3 3M19 4.5h2V7a3 3 0 0 1-3 3" fill="currentColor" stroke="currentColor" stroke-width="1.6"/><path d="M10.5 13h3v4h3v3h-9v-3h3z"/>',
    gelo: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/>',
    bau: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M3 11V8a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v3z" opacity=".75"/><rect x="10.5" y="10" width="3" height="4" rx="1" fill="#fff"/>',
    play: '<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/>'
  };
  return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="currentColor" aria-hidden="true">${P_[n] || ''}</svg>`;
}

/* ---------- navegação: barra inferior (celular/tablet em pé) e trilho lateral (tablet deitado) ---------- */
const GRUPOS = [
  { id: 'inicio', nome: 'Início', ic: 'casa', abas: [['hoje', 'Hoje']] },
  { id: 'estudar', nome: 'Estudar', ic: 'livro', abas: [['plano', 'Plano'], ['teoria', 'Teoria'], ['resumos', 'Resumos']] },
  { id: 'praticar', nome: 'Praticar', ic: 'alvo', abas: [['questoes', 'Questões'], ['simulados', 'Simulados'], ['discursiva', 'Discursiva']] },
  { id: 'revisar', nome: 'Revisar', ic: 'cartas', abas: [['flashcards', 'Flashcards'], ['mnemonicos', 'Mnemônicos'], ['caderno', 'Caderno de erros'], ['revisoes', 'Revisões']] },
  { id: 'perfil', nome: 'Perfil', ic: 'pessoa', abas: [['perfil', 'Conquistas'], ['estatisticas', 'Estatísticas'], ['historico', 'Histórico'], ['edital', 'Concursos'], ['ajustes', 'Ajustes']] }
];
const grupoDe = a => GRUPOS.find(g => g.abas.some(x => x[0] === a)) || GRUPOS[0];
let ULT = lsGet('ult_aba', {});
function pendRevisar() {
  try { const f = fcFila(''); return f.learn.length + f.rev.length + CD.itens.filter(x => cdConta(x) && !x.dom && x.prox <= hoje()).length + todasRevisoes().filter(r => !r.feita && r.due <= hoje()).length; } catch (e) { return 0; }
}
function renderNav() {
  const g = grupoDe(aba), pend = pendRevisar();
  const badge = id => id === 'revisar' && pend ? `<b class="badge">${pend > 99 ? '99+' : pend}</b>` : '';
  $('#barra').innerHTML = GRUPOS.map(x => `<button class="bt ${x.id === g.id ? 'on' : ''} g-${x.id}" data-grupo="${x.id}" aria-label="${x.nome}"><span class="bt-ic">${icone(x.ic, 26)}${badge(x.id)}</span><span>${x.nome}</span></button>`).join('');
  $('#rail').innerHTML = `<div class="marca">${icone('raio', 26)}<span>Caderno<br>de Concursos</span></div>` + GRUPOS.map(x => `<div class="rg ${x.id === g.id ? 'on' : ''} g-${x.id}"><button class="rg-h" data-grupo="${x.id}"><span class="rg-ic">${icone(x.ic, 22)}</span>${x.nome}${badge(x.id)}</button>${x.abas.length > 1 || x.id !== 'inicio' ? `<div class="rg-sub">${x.abas.map(([k, n]) => `<button class="rs ${k === aba ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('')}</div>` : ''}</div>`).join('');
  $('#subtabs').innerHTML = g.abas.length > 1 ? g.abas.map(([k, n]) => `<button class="st ${k === aba ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('') : '';
  $('#subtabs').style.display = g.abas.length > 1 ? '' : 'none';
}
function atualizaTopo() {
  const el = $('#topo-stats'); if (!el) return;
  const s = jgStreak(), xh = xpHoje(), lv = nivelDe(JG.xp), hojeOk = xh >= XP_DIA_MIN;
  el.innerHTML = `<span class="pill chama ${hojeOk ? '' : 'apagada'}" title="Ofensiva">${icone('chama', 20)}<b>${s}</b></span><span class="pill raio" title="XP de hoje">${icone('raio', 20)}<b>${xh}</b></span><span class="pill estrela" title="Nível">${icone('estrela', 20)}<b>${lv}</b></span>${JG.cong ? `<span class="pill gelo" title="Bloqueios de ofensiva">${icone('gelo', 18)}<b>${JG.cong}</b></span>` : ''}`;
}
render = function () {
  const h = (location.hash || '#hoje').slice(1);
  aba = RENDER[h] ? h : 'hoje';
  ULT[grupoDe(aba).id] = aba; lsSet('ult_aba', ULT);
  renderNav();
  $('#view').innerHTML = RENDER[aba]();
  $('#conc-sel').innerHTML = P.concursos ? `<select id="conc-troca" class="conc" aria-label="Concurso em foco">${Object.entries(P.concursos).map(([k, c]) => `<option value="${k}" ${k === P.ativo ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>` : '';
  atualizaTopo(); renderTimer();
  const rm = RENDER[aba + '_depois']; if (rm) rm();
};
document.addEventListener('click', e => {
  const g = e.target.closest('[data-grupo]'); if (g) { const G = GRUPOS.find(x => x.id === g.dataset.grupo); irPara(ULT[G.id] && G.abas.some(a => a[0] === ULT[G.id]) ? ULT[G.id] : G.abas[0][0]); window.scrollTo(0, 0); return; }
  const t = e.target.closest('#rail [data-tab], #subtabs [data-tab]'); if (t) { irPara(t.dataset.tab); window.scrollTo(0, 0); }
});

/* ---------- Hoje: herói gamificado ---------- */
function anel(v, max, cor, tam = 132, esp = 12) {
  const r = (tam - esp) / 2, c = 2 * Math.PI * r, f = Math.min(1, max ? v / max : 0);
  return `<svg width="${tam}" height="${tam}" viewBox="0 0 ${tam} ${tam}" class="anel"><circle cx="${tam / 2}" cy="${tam / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${esp}"/><circle cx="${tam / 2}" cy="${tam / 2}" r="${r}" fill="none" stroke="${cor}" stroke-width="${esp}" stroke-linecap="round" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${tam / 2} ${tam / 2})"/></svg>`;
}
function heroHoje() {
  const h = new Date().getHours(), oi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const xh = xpHoje(), s = jgStreak(), lv = nivelDe(JG.xp), xi = xpDoNivel(lv), xf = xpDoNivel(lv + 1), nb = proximoBloco();
  const d = JG.dias[hoje()] || {}, ok = JG.missoesOk[hoje()] || [];
  const semana = [...Array(7)].map((_, i) => { const dd = addDias(segunda(hoje()), i); const x = (JG.dias[dd] || {}).xp || 0; const fut = dd > hoje(); const cong = JG.congUsados.includes(dd); return `<div class="sd ${dd === hoje() ? 'hj' : ''}"><span>${DIAS[(i + 1) % 7].slice(0, 1).toUpperCase()}</span><i class="${x >= XP_DIA_MIN ? 'ok' : cong ? 'cong' : fut ? 'fut' : ''}">${x >= XP_DIA_MIN ? icone('chama', 16) : cong ? icone('gelo', 14) : ''}</i></div>`; }).join('');
  return `<div class="hero">
    <div class="hero-meta">${anel(xh, JG.meta, 'var(--ouro)')}<div class="hero-meta-txt"><b>${xh}</b><span>de ${JG.meta} XP</span></div></div>
    <div class="hero-txt"><div class="hero-oi">${oi}${JG.nome ? ', ' + esc(JG.nome) : ''}!</div>
      <h2>${xh >= JG.meta ? 'Meta do dia batida. Quer ir além?' : xh ? `Faltam ${JG.meta - xh} XP para a meta de hoje` : 'Vamos começar o dia de estudo?'}</h2>
      <div class="semana">${semana}<div class="sd-lbl">${icone('chama', 18)} <b>${s}</b> dia${s === 1 ? '' : 's'} de ofensiva</div></div>
      <div class="nivel"><span>Nível ${lv}</span><div class="barra-xp"><i style="width:${pct(JG.xp - xi, xf - xi)}%"></i></div><span class="muted">${JG.xp - xi}/${xf - xi} XP</span></div>
      ${nb ? `<button class="btn primary grande" data-act="t-inicia" data-disc="${nb.disc}" data-bloco="${nb.id}">${icone('play', 20)} Continuar: ${esc(curto(discById(nb.disc)))}</button>${/^cr-/.test(nb.id) ? `<div class="small ink2" style="margin-top:8px"><b>Próximo bloco${nb.id.slice(3, 13) !== hoje() ? ' (' + fmtDataCurta(nb.id.slice(3, 13)) + ')' : ''}:</b> ${esc(nb.foco)} · ${fmtMin(nb.min)}</div>` : ''}` : `<button class="btn primary grande" data-go="plano">Montar meu ciclo</button>`}
    </div></div>
  <div class="card missoes"><div class="row between"><h3>Missões de hoje</h3><span class="small muted">+20 XP cada</span></div>
    ${missoesHoje().map(m => { const v = m.k === 'xp' ? xh : (d[m.k] || 0), feito = ok.includes(m.id) || v >= m.n; return `<div class="missao ${feito ? 'feita' : ''}"><span class="m-ic">${feito ? '✓' : icone(m.k === 'fc' || m.k === 'cd' ? 'cartas' : m.k === 'min' ? 'livro' : m.k === 'xp' ? 'raio' : 'alvo', 22)}</span><div class="sp"><div class="m-t">${esc(m.t)}</div><div class="barra-xp"><i style="width:${Math.min(100, pct(v, m.n))}%"></i></div></div><span class="m-n num">${Math.min(v, m.n)}/${m.n}</span></div>`; }).join('')}
    ${ok.length >= 3 ? `<div class="bau">${icone('bau', 28)} Todas as missões cumpridas hoje!</div>` : ''}
  </div>`;
}
const _hoje = RENDER.hoje; RENDER.hoje = () => heroHoje() + _hoje();

/* ---------- Perfil e conquistas ---------- */
RENDER.perfil = () => {
  const t = totais(), lv = nivelDe(JG.xp), s = jgStreak(), xi = xpDoNivel(lv), xf = xpDoNivel(lv + 1);
  const melhor = (() => { let b = 0, c = 0; const ds = Object.keys(JG.dias).sort(); if (!ds.length) return 0; for (let d = ds[0]; d <= hoje(); d = addDias(d, 1)) { if (((JG.dias[d] || {}).xp || 0) >= XP_DIA_MIN) { c++; b = Math.max(b, c); } else if (!diaConta(d)) c = 0; } return b; })();
  const sem = [...Array(8)].map((_, i) => { const ini = addDias(segunda(hoje()), (i - 7) * 7); let v = 0; for (let k = 0; k < 7; k++) v += (JG.dias[addDias(ini, k)] || {}).xp || 0; return { label: fmtDataCurta(ini).slice(0, 5), v, tip: `Semana de ${fmtDataCurta(ini)}: ${v} XP`, hoje: i === 7, c: 'var(--ouro)' }; });
  return `<div class="stack">
  <div class="card perfil-top"><div class="avatar">${esc((JG.nome || 'Eu').slice(0, 1).toUpperCase())}</div><div class="sp"><input type="text" id="jg-nome" value="${esc(JG.nome)}" placeholder="Seu nome" class="nome-in"><div class="muted small">Nível ${lv} · ${JG.xp.toLocaleString('pt-BR')} XP no total</div><div class="barra-xp" style="margin-top:8px"><i style="width:${pct(JG.xp - xi, xf - xi)}%"></i></div></div></div>
  <div class="grid g4">
    <div class="card tile stat"><span class="st-ic chama">${icone('chama', 26)}</span><div class="big">${s}</div><div class="sub">dias de ofensiva</div></div>
    <div class="card tile stat"><span class="st-ic estrela">${icone('trofeu', 26)}</span><div class="big">${melhor}</div><div class="sub">melhor ofensiva</div></div>
    <div class="card tile stat"><span class="st-ic raio">${icone('raio', 26)}</span><div class="big">${t.q.toLocaleString('pt-BR')}</div><div class="sub">questões · ${pct(t.qa, t.q)}% de acerto</div></div>
    <div class="card tile stat"><span class="st-ic gelo">${icone('gelo', 24)}</span><div class="big">${JG.cong}</div><div class="sub">bloqueios de ofensiva (ganhe 1 a cada 7 dias)</div></div>
  </div>
  <div class="card"><h3>XP por semana</h3>${colunas(sem, { h: 120 })}</div>
  <div class="card"><h3>Conquistas <span class="muted small">${CONQ.filter(c => JG.conq[c.id]).length} de ${CONQ.length}</span></h3>
    <div class="conqs">${CONQ.map(c => { const o = JG.conq[c.id]; return `<div class="conq ${o ? 'on' : ''}"><div class="cq-ic">${esc(c.ic)}</div><b>${esc(c.nome)}</b><span>${esc(c.desc)}</span>${o ? `<em>${fmtDataCurta(o)}</em>` : ''}</div>`; }).join('')}</div></div>
  <div class="card stack"><h3>Ajustes do jogo</h3><div class="fields">
    <label class="f">Meta diária de XP<select id="jg-meta">${[[20, 'Leve · 20 XP'], [50, 'Regular · 50 XP'], [100, 'Puxada · 100 XP'], [200, 'Intensa · 200 XP'], [1000, 'Insana · 1000 XP']].map(([v, n]) => `<option value="${v}" ${JG.meta === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="chk"><input type="checkbox" id="jg-dom" ${JG.descansoDomingo ? 'checked' : ''}>Domingo é descanso (não quebra a ofensiva)</label></div>
    <p class="small muted" style="margin:0">Como ganhar XP: 1 XP por minuto de estudo registrado · 10 por questão certa, 3 por errada · 2 a 3 por flashcard · 5 por erro revisado · 15 por resumo lido · 10 por vídeo visto · 50 por discursiva · 20 por missão. O dia conta para a ofensiva a partir de ${XP_DIA_MIN} XP.</p></div>
  </div>`;
};
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'jg-meta') { JG.meta = +t.value; save('jogo'); render(); }
  if (t.id === 'jg-dom') { JG.descansoDomingo = t.checked; save('jogo'); render(); }
  if (t.id === 'jg-nome') { JG.nome = t.value.trim().slice(0, 30); save('jogo'); render(); }
});
