/* ================= utilidades ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = (p = 'x') => p + Math.random().toString(36).slice(2, 9);
const z2 = n => String(n).padStart(2, '0');
const fmtISO = d => d.getFullYear() + '-' + z2(d.getMonth() + 1) + '-' + z2(d.getDate());
const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const hoje = () => fmtISO(new Date());
const addDias = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return fmtISO(d); };
const difDias = (a, b) => Math.round((parseISO(a) - parseISO(b)) / 864e5);
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const DIAS_LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const fmtData = s => { if (!s) return '—'; const d = parseISO(s); return z2(d.getDate()) + ' ' + MESES[d.getMonth()] + ' ' + d.getFullYear(); };
const fmtDataCurta = s => { const d = parseISO(s); return z2(d.getDate()) + ' ' + MESES[d.getMonth()]; };
const fmtMin = m => { m = Math.round(m || 0); const h = Math.floor(m / 60), r = m % 60; return h ? (r ? `${h}h${z2(r)}` : `${h}h`) : `${r}min`; };
const fmtHoras = m => (Math.round((m || 0) / 6) / 10).toString().replace('.', ',') + ' h';
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const clone = o => JSON.parse(JSON.stringify(o));
const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const setPath = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => a[k], o); t[last] = v; };
const segunda = s => { const d = parseISO(s); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return fmtISO(d); };

/* ================= estado padrão ================= */
const PRIOS = [['trabalho', 'Trabalho (NPL)', 'Para o seu dia a dia como trainee. Estude na frente.'], ['certo', 'Tiro certo', 'Impossível não cair. Prioridade máxima para a prova.'], ['radar', 'Radar', 'Acompanhe. Não é certeza, mas pode cair.'], ['depois', 'Depois do edital', 'Específico demais para estudar agora.']];
const PRIO_NOME = Object.fromEntries(PRIOS.map(p => [p[0], p[1]]));
const TOP_ED = (id, pre = '') => (EDITAL_ANPD_TOP[id] || []).map(n => [pre + n, 'certo']); // itens do edital da ANPD (Cargo 3)
const TOP = {
  lgpd: TOP_ED('lgpd'), reg: TOP_ED('reg'), adm: TOP_ED('adm', 'ANPD · '), const: TOP_ED('const', 'ANPD · '), port: TOP_ED('port', 'ANPD · '), // matérias comuns aos dois concursos: itens da ANPD marcados
  etica: TOP_ED('etica'), riscos: TOP_ED('riscos'), metod: TOP_ED('metod'), polpub: TOP_ED('polpub'), gespub: TOP_ED('gespub'),
  rev: []
};
const mkTop = (d) => (TOP[d] || []).map(([n, p], i) => ({ id: d + '-' + (i + 1), nome: n, prio: p, feito: false }));
const bk = (disc, foco, min) => ({ disc, foco, min });
const DISC_ANPD_NOVAS = [ // disciplinas que entraram com o edital da ANPD (Cargo 3)
  { id: 'etica', nome: 'Ética pública e responsabilidade profissional', curto: 'Ética', cor: 6 },
  { id: 'riscos', nome: 'Gestão de riscos, governança e conformidade', curto: 'Riscos', cor: 18 },
  { id: 'metod', nome: 'Metodologia de pesquisa e produção de conhecimento', curto: 'Metodologia', cor: 19 },
  { id: 'polpub', nome: 'Políticas públicas digitais', curto: 'Pol. digitais', cor: 20 },
  { id: 'gespub', nome: 'Gestão pública', curto: 'Gestão pública', cor: 21 }
];
const PESO_ANPD = { lgpd: 3, reg: 2, adm: 2, port: 2, etica: 1.5, riscos: 2, metod: 2, polpub: 2.5, gespub: 2.5, const: 1.5, rev: 1 };
function fasesPadrao() { // ciclo da ANPD sem o Plano por data (edital de 18/12/2026, Cargo 3)
  return [
    { id: 'f1', nome: 'ANPD 1 · Conteúdo do edital', semanas: 12, desc: 'Básicos (P1) e específicos (P2) em paralelo. Os específicos são 70 dos 120 itens e o 1º critério de desempate. Discursiva (redação + situação-problema) toda semana: vale 3× na nota.', blocos: [
      bk('lgpd', 'Proteção de Dados · LGPD, ECA Digital, Marco Civil e ANPD', 75), bk('reg', 'Regulação e agências reguladoras', 75), bk('riscos', 'Gestão de riscos, governança e conformidade', 90), bk('polpub', 'Políticas públicas digitais', 75),
      bk('adm', 'Noções de Direito Administrativo', 75), bk('metod', 'Metodologia de pesquisa e produção de conhecimento', 75), bk('gespub', 'Gestão pública', 75), bk('etica', 'Ética pública e conflito de interesses', 45),
      bk('const', 'Direito Constitucional e Administrativo (P2)', 45), bk('port', 'Português Cebraspe e redação', 45), bk('rev', 'Questões C/E e caderno de erros', 30)] },
    { id: 'f2', nome: 'ANPD 2 · Reta final', semanas: 0, desc: 'Só revisão e questões. Simulado completo de 5 h aos sábados. Prova em 18/04/2027, à tarde.', blocos: [
      bk('lgpd', 'Lei seca: LGPD, ECA Digital, Marco Civil', 60), bk('lgpd', 'Proteção de Dados: revisão + 40 itens', 120), bk('gespub', 'Específicos 1 (Gestão Pública ou Políticas Digitais)', 105), bk('riscos', 'Específicos 2 (Riscos ou Metodologia)', 105),
      bk('reg', 'Básicos: Regulação, Ética e Adm.', 90), bk('port', 'Português Cebraspe', 60), bk('port', 'Discursiva à mão (20 linhas)', 60), bk('rev', '30 itens mistos cronometrados', 60), bk('rev', 'Caderno de erros e flashcards', 60)] }
  ];
}
const comIds = bl => bl.map(b => ({ id: uid('b'), ...b }));
function planoPadrao() {
  const disc = [
    { id: 'lgpd', nome: 'Proteção de dados, ECA Digital, Marco Civil e ANPD', curto: 'Proteção de Dados', cor: 1, imp: 3, conh: 0.5 },
    { id: 'const', nome: 'Direito Constitucional', curto: 'Constitucional', cor: 2, imp: 2, conh: 0.5 },
    { id: 'adm', nome: 'Direito Administrativo', curto: 'Administrativo', cor: 3, imp: 2.5, conh: 0.5 },
    { id: 'reg', nome: 'Regulação e agências reguladoras', curto: 'Regulação', cor: 4, imp: 2, conh: 0.5 },
    { id: 'port', nome: 'Língua Portuguesa', curto: 'Português', cor: 5, imp: 2, conh: 1 },
    ...DISC_ANPD_NOVAS.map(d => ({ ...d, imp: PESO_ANPD[d.id], conh: 1 })),
    { id: 'rev', nome: 'Revisão geral', curto: 'Revisão', cor: 0, imp: 1, conh: 2 }
  ].map(d => ({ ...d, topicos: mkTop(d.id) }));
  const fases = fasesPadrao();
  return {
    v: 3,
    cfg: { metaDia: 135, diasEstudo: [1, 2, 3, 4, 5, 6], rev: [1, 7, 30, 60], inicio: '2026-11-03' },
    disciplinas: disc, fases,
    ciclo: { numero: 1, concluidos: 0, faseAplicada: 'f1', blocos: comIds(fases[0].blocos) },
    edital: editalPadrao()
  };
}
function editalPadrao() {
  return {
    orgao: 'Agência Nacional de Proteção de Dados (ANPD)',
    cargo: 'Especialista em Regulação de Proteção de Dados · Cargo 3: Qualquer Formação',
    banca: 'Cebraspe (Edital nº 1 – ANPD, de 18/12/2026)',
    status: 'pub',
    link: 'https://www.cebraspe.org.br/concursos/anpd_26',
    vagas: 'Cargo 3: 10 vagas imediatas (5 ampla concorrência, 1 PcD, 3 negros, 1 indígena; quilombola só cadastro). Limite de aprovados (Decreto 9.739/2019): 62 (27 AC, 6 PcD, 17 PP, 6 PI, 6 PQ). Lotação em Brasília/DF.',
    vagasDist: 'Discursiva corrigida só para os aprovados na objetiva: 50 por modalidade no Cargo 3 (AC, PcD, PP, PI, PQ), mais aprovação adicional de mulheres se elas forem menos de 50% (Decreto 11.785/2023). Uma inscrição por CPF.',
    remun: 'R$ 17.726,42 inicial, 40 h semanais.',
    taxa: 'R$ 160,00, paga até 19/02/2027. Isenção pedida no período de inscrição.',
    cidades: 'Provas nas 27 capitais (escolha na inscrição). Curso de formação só em Brasília/DF.',
    requisitos: 'Diploma de graduação de nível superior em qualquer área, reconhecido pelo MEC; 18 anos na posse; direitos políticos; quitação eleitoral e militar; aptidão física e mental.',
    marcos: [
      { id: uid('m'), nome: 'ANPD · início das inscrições e da isenção (10 h)', data: '2026-12-28', conf: true, fonte: 'Edital nº 1, Anexo I' },
      { id: uid('m'), nome: 'ANPD · fim das inscrições (18 h). Escolher o Cargo 3', data: '2027-01-25', conf: true, fonte: 'Edital nº 1, Anexo I' },
      { id: uid('m'), nome: 'ANPD · conferir a foto enviada na inscrição (26 e 27/01)', data: '2027-01-27', conf: true, fonte: 'Edital nº 1, Anexo I' },
      { id: uid('m'), nome: 'ANPD · último dia para pagar a taxa (R$ 160)', data: '2027-02-19', conf: true, fonte: 'Edital nº 1, Anexo I' },
      { id: uid('m'), nome: 'ANPD · edital com os locais de aplicação', data: '2027-04-02', conf: true, fonte: 'Edital nº 1, Anexo I' },
      { id: uid('m'), nome: 'ANPD · prova objetiva + discursiva (tarde, 5 horas)', data: '2027-04-18', conf: true, fonte: 'Edital nº 1, Anexo I (data provável)' },
      { id: uid('m'), nome: 'ANPD · gabaritos preliminares e padrão da discursiva', data: '2027-04-20', conf: true, fonte: 'Edital nº 1, Anexo I' },
      { id: uid('m'), nome: 'ANPD · recursos contra gabarito e padrão (22 e 23/04)', data: '2027-04-22', conf: true, fonte: 'Edital nº 1, Anexo I' },
      { id: uid('m'), nome: 'ANPD · resultado final nas objetivas', data: '2027-05-19', conf: true, fonte: 'Edital nº 1, Anexo I' },
      { id: uid('m'), nome: 'ANPD · resultado provisório na discursiva', data: '2027-07-12', conf: true, fonte: 'Edital nº 1, Anexo I' }
    ],
    etapas: [
      { id: uid('e'), nome: 'P1 · Objetiva de conhecimentos básicos: 50 itens C/E', carater: 'Eliminatória e classificatória', nota: 'NP1 ≥ 10', obs: 'Português, Ética pública, Regulação, Direito Administrativo e Proteção de Dados. Cada item: +1 certo, −1 errado, 0 em branco.' },
      { id: uid('e'), nome: 'P2 · Objetiva de conhecimentos específicos: 70 itens C/E', carater: 'Eliminatória e classificatória', nota: 'NP2 ≥ 21 e NP1 + NP2 ≥ 36', obs: 'Riscos, Metodologia, Políticas Digitais, Gestão Pública e Dir. Constitucional/Administrativo. Maior nota em P2 é o 1º critério de desempate.' },
      { id: uid('e'), nome: 'P3 · Discursiva: redação (básicos) + situação-problema (específicos), 20 linhas cada', carater: 'Eliminatória e classificatória', nota: 'NFPD ≥ 20 de 40', obs: 'Nota de cada texto = NC − 4 × NE ÷ TL. Só é corrigida para os aprovados na objetiva (50 por modalidade no Cargo 3). Caneta preta de material transparente.' },
      { id: uid('e'), nome: 'Avaliação de títulos', carater: 'Classificatória', nota: 'Até 10 pontos', obs: 'Doutorado 3; mestrado 2,5; especialização (360 h) 1,5; experiência na área 0,5 por ano, até 3.' },
      { id: uid('e'), nome: 'Curso de formação (2ª etapa)', carater: 'Eliminatório e classificatório', nota: '', obs: 'Em Brasília/DF.' }
    ],
    regras: 'Provas objetivas e discursiva no mesmo dia, à tarde, em 5 horas. Classificação na 1ª etapa: NFPO + 3 × NFPD (a discursiva vale até 120 pontos, o mesmo peso das 120 questões), mais títulos. Um item errado anula um certo: na dúvida real, deixe em branco. Desempate: maior nota em P2, mais acertos em P2, e depois os demais critérios do item 13.8. Jurisprudência dos tribunais superiores pode ser cobrada se publicada até 30 dias antes da prova.',
    disciplinas: EDITAL_ANPD_DISC.map(d => ({ id: uid('x'), nome: d.nome, q: d.q ?? '', peso: d.peso ?? '', conteudo: d.conteudo })),
    check: [
      { t: 'Inscrever-se entre 28/12/2026 e 25/01/2027 (até 18 h), no Cargo 3: Qualquer Formação', f: false },
      { t: 'Conferir a foto da inscrição em 26 e 27/01/2027', f: false },
      { t: 'Pagar a taxa de R$ 160 até 19/02/2027', f: false },
      { t: 'Escolher a capital de prova na inscrição', f: false },
      { t: 'Baixar as normas do edital que ainda não estão no app (lista acima, em Normas do edital)', f: false },
      { t: 'Ver o local de prova no edital de 02/04/2027', f: false },
      { t: 'Treinar redação e situação-problema à mão, 20 linhas, caneta preta transparente', f: false }
    ]
  };
}

let P = planoPadrao();      // plano, ciclo, edital
let SES = [];               // sessões de estudo
let SIM = { tentativas: [], resp: {} }; // simulados
let BANCO = [];             // questões importadas
let DS = { tentativas: [], casos: [] }; // discursiva
const DOCS = { plano: () => P, sessoes: () => ({ lista: SES }), simulados: () => SIM, banco: () => ({ lista: BANCO }), discursiva: () => DS };
const APPLY = {
  plano: d => { if (d && d.disciplinas) { P = d; P.cfg = Object.assign({ metaDia: 135, diasEstudo: [1, 2, 3, 4, 5, 6], rev: [1, 7, 30, 60] }, P.cfg); P.edital = Object.assign(editalPadrao(), P.edital || {}); if (!P.fases) P.fases = fasesPadrao(); if (!P.v || P.v < 3) { const mc = { lgpd: .5, const: .5, adm: .5, reg: .5, radar: .5, port: 1, cont: 1, econ: 1 }; P.disciplinas.forEach(x => { if (mc[x.id] != null) x.conh = mc[x.id]; }); P.v = 3; setTimeout(() => save('plano'), 0); } P.disciplinas.forEach(x => x.topicos.forEach(t => { if (!t.prio) t.prio = 'certo'; })); if (typeof migrarV4 === 'function' && migrarV4()) setTimeout(() => save('plano'), 0); } },
  sessoes: d => { if (d && Array.isArray(d.lista)) SES = d.lista; },
  simulados: d => { if (d && d.tentativas) SIM = d; },
  banco: d => { if (d && Array.isArray(d.lista)) BANCO = d.lista; },
  discursiva: d => { if (d && Array.isArray(d.tentativas)) DS = Object.assign({ casos: [] }, d); }
};

const QPFX = ['oab', 'anp', 'fcc', 'dir', 'ver', 'ceb', 'mat', 'ves', 'trf', 'por', 'dec', 'dal', 'tqi', 'fab', 'fsj', 'pcs', 'fgv', 'pgd', 'agr', 'dic', 'peg', 'vei', 'iad', 'nll', 'prf', 'ins', 'vun', 'vpp', 'aul', 'jos', 'rfa', 'rfb', 'sre', 'eqv', 'dfp', 'nbt', 'ex1', 'apr'], QST = {};
QPFX.forEach(p => { QST[p] = {}; DOCS['qs_' + p] = () => ({ d: QST[p] }); APPLY['qs_' + p] = d => { if (d && d.d && typeof d.d === 'object') QST[p] = d.d; }; });

