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
const TOP = {
  lgpd: [
    ['Princípios (art. 6º)', 'certo'], ['Bases legais: consentimento e legítimo interesse (arts. 7º–10)', 'certo'], ['Dado pessoal, dado sensível e dado anonimizado (arts. 5º, 11–13)', 'certo'], ['Direitos do titular (arts. 17–22)', 'certo'],
    ['Agentes de tratamento: controlador, operador e encarregado (arts. 37–41)', 'certo'], ['Sanções e responsabilização (arts. 42–45 e 52–54)', 'certo'],
    ['Fundamentos, objeto e âmbito de aplicação (arts. 1º–4º)', 'certo'], ['Tratamento pelo Poder Público (arts. 23–32)', 'certo'], ['Segurança, incidentes e boas práticas (arts. 46–51)', 'certo'], ['Crianças e adolescentes (art. 14)', 'certo'], ['Término do tratamento (arts. 15–16)', 'radar'],
    ['ANPD e Conselho Nacional (arts. 55-A a 59)', 'certo'], ['Lei 15.352/2026: carreira e estrutura da ANPD', 'radar'],
    ['Resoluções e normas técnicas da ANPD (incidentes, encarregado, transferência, dosimetria)', 'depois'], ['Guias e enunciados da ANPD', 'depois']],
  const: [
    ['Proteção de dados como direito fundamental: EC 115/2022 (art. 5º, LXXIX; arts. 21, XXVI e 22, XXX)', 'certo'], ['Administração Pública: art. 37 e princípios', 'certo'],
    ['Decisões do STF sobre internet e dados (ADI 6387, ADI 6649 e ADPF 695, Marco Civil art. 19; conferir)', 'certo'], ['Direitos e garantias fundamentais: intimidade, vida privada e sigilo (art. 5º)', 'certo'],
    ['Remédios constitucionais: habeas data e mandado de segurança', 'certo'], ['Concurso público, cargos e estabilidade (arts. 37–41)', 'radar'], ['Ordem econômica e papel regulador do Estado (arts. 170–174)', 'radar'],
    ['Organização do Estado e repartição de competências', 'radar'], ['Controle de constitucionalidade (noções)', 'radar']],
  adm: [
    ['Lei 9.784/1999: princípios, fases do processo, prazos e recursos', 'certo'], ['Poder de polícia e o que o cargo faz (fiscalização e regulação)', 'certo'], ['Atos administrativos: elementos, atributos e extinção', 'certo'],
    ['Controle da Administração', 'certo'], ['Improbidade (Lei 8.429/1992, alterada pela Lei 14.230/2021)', 'certo'], ['Lei 8.112/1990: regime dos servidores', 'certo'],
    ['Licitações e contratos (Lei 14.133/2021, noções)', 'radar'], ['Responsabilidade civil do Estado', 'radar'], ['Serviços públicos e concessões', 'radar']],
  reg: [
    ['Teoria da regulação e falhas de mercado, com destaque para assimetria de informação', 'certo'], ['Teoria da captura', 'certo'], ['Relação agente–principal', 'certo'],
    ['Agências reguladoras e marco legal (Lei 13.848/2019)', 'certo'], ['AIR e avaliação de resultado regulatório (Lei 13.874/2019 e Decreto 10.411/2020)', 'certo'],
    ['Regulação responsiva, fiscalização e processo sancionador', 'radar'], ['Regulação por incentivos e contratos', 'radar'], ['Participação social: consultas e audiências públicas', 'radar']],
  port: [
    ['Interpretação de texto', 'certo'], ['Gramática: concordância, regência, crase e pontuação', 'certo'], ['Coesão e coerência', 'certo'], ['Redação oficial (Manual de Redação da Presidência)', 'certo'],
    ['Semântica e vocabulário', 'radar']],
  cont: [
    ['Estrutura conceitual e princípios contábeis (CPC 00)', 'trabalho'], ['Balanço patrimonial, DRE e fluxo de caixa (CPC 26 e CPC 03)', 'trabalho'], ['Ativo, passivo e patrimônio líquido', 'trabalho'], ['Regime de competência', 'trabalho'],
    ['Provisões e passivos contingentes (CPC 25)', 'trabalho'], ['Perdas de crédito esperadas e instrumentos financeiros (CPC 48)', 'trabalho'], ['Ajuste a valor presente (CPC 12) e valor justo (CPC 46)', 'trabalho'],
    ['Reconhecimento de receita (CPC 47)', 'trabalho'], ['Imobilizado, depreciação e impairment (CPC 27 e CPC 01)', 'trabalho']],
  econ: [
    ['Oferta, demanda e elasticidade', 'trabalho'], ['Estruturas de mercado e poder de mercado', 'trabalho'], ['Falhas de mercado: externalidades, assimetria de informação e bens públicos', 'trabalho'],
    ['Matemática financeira: valor presente, VPL, TIR e taxa de desconto', 'trabalho'], ['Crédito, juros, inflação e política monetária', 'trabalho'], ['Inadimplência e ciclo de crédito', 'trabalho']],
  radar: [
    ['ECA Digital: safety by design, verificação de idade e proteção de menores nas plataformas', 'radar'], ['IA e perfilamento: uso secundário de dados, publicidade preditiva e generativa', 'radar'],
    ['Transferência internacional de dados: big techs tratando dados fora do país (arts. 33–36)', 'radar'], ['Biometria e reconhecimento facial', 'radar'], ['Inglês: leitura técnica (peso mínimo, só manutenção)', 'radar'],
    ['Ementa exata e peso de cada disciplina', 'depois'], ['Estilo da banca e padrão de cobrança', 'depois']],
  rev: []
};
const mkTop = (d) => (TOP[d] || []).map(([n, p], i) => ({ id: d + '-' + (i + 1), nome: n, prio: p, feito: false }));
const bk = (disc, foco, min) => ({ disc, foco, min });
function fasesPadrao() {
  return [
    { id: 'f1', nome: 'Fase 1 · Base', semanas: 3, desc: 'Português, Lei 9.784 e Direito Administrativo, com Contabilidade e Economia para o trabalho. Radar de ECA Digital desde o início.', blocos: [
      bk('port', 'Português · interpretação de texto', 120), bk('adm', 'Administrativo · Lei 9.784/1999: princípios, fases, prazos e recursos', 135), bk('cont', 'Contabilidade geral · estrutura conceitual e demonstrações', 90),
      bk('adm', 'Administrativo · atos administrativos e poder de polícia', 135), bk('port', 'Português · gramática: concordância, regência, crase e pontuação', 120), bk('econ', 'Economia · microeconomia e falhas de mercado', 90),
      bk('radar', 'Radar · ECA Digital e proteção de menores', 60), bk('rev', 'Revisão · questões e caderno de erros', 120)] },
    { id: 'f2', nome: 'Fase 2 · Constitucional e LGPD', semanas: 3, desc: 'Proteção de dados como direito fundamental e o núcleo da LGPD. Entra a discursiva.', blocos: [
      bk('const', 'Constitucional · proteção de dados como direito fundamental (EC 115/2022)', 135), bk('lgpd', 'LGPD I · princípios, bases legais, consentimento e legítimo interesse', 135), bk('cont', 'Contabilidade geral · perdas esperadas, provisões e valor presente', 90),
      bk('lgpd', 'LGPD II · dado pessoal, sensível e anonimizado; direitos do titular', 135), bk('const', 'Constitucional · Administração Pública e decisões do STF sobre internet e dados', 90), bk('adm', 'Administrativo · improbidade, Lei 8.112 e controle', 90),
      bk('lgpd', 'LGPD III · agentes de tratamento, sanções e responsabilização', 135), bk('radar', 'Radar · IA, perfilamento e uso secundário de dados', 60), bk('lgpd', 'Discursiva · estrutura e primeiros casos', 90),
      bk('econ', 'Economia · crédito, juros e valor do dinheiro no tempo', 90), bk('rev', 'Revisão · questões e caderno de erros', 90)] },
    { id: 'f3', nome: 'Fase 3 · Regulação', semanas: 3, desc: 'Teoria da regulação, captura, agente–principal, marco das agências e AIR.', blocos: [
      bk('reg', 'Regulação · teoria e falhas de mercado (assimetria de informação)', 135), bk('reg', 'Regulação · captura e agente–principal', 90), bk('reg', 'Regulação · marco das agências (Lei 13.848/2019)', 135),
      bk('reg', 'Regulação · AIR e avaliação de resultado regulatório', 90), bk('lgpd', 'LGPD · revisão e questões', 90), bk('econ', 'Economia · estruturas de mercado e regulação econômica', 90),
      bk('cont', 'Contabilidade geral · instrumentos financeiros e mensuração', 90), bk('radar', 'Radar · transferência internacional e biometria', 60), bk('lgpd', 'Discursiva · casos por eixo da ANPD', 120), bk('rev', 'Revisão · simulado e caderno de erros', 90)] },
    { id: 'f4', nome: 'Fase 4 · Consolidação', semanas: 0, desc: 'Ciclo equilibrado até o edital sair. Depois, refaça o plano com os pesos e a ementa reais.', blocos: [
      bk('lgpd', 'LGPD I · princípios e bases legais', 120), bk('const', 'Constitucional · direitos fundamentais e Administração', 90), bk('port', 'Português · interpretação e gramática', 90), bk('lgpd', 'LGPD II · direitos, agentes e segurança', 120),
      bk('adm', 'Administrativo · processo, atos e poder de polícia', 90), bk('reg', 'Regulação · teoria e agências', 90), bk('lgpd', 'LGPD III · fiscalização e sanções', 120), bk('lgpd', 'Discursiva · caso do eixo da semana', 90),
      bk('radar', 'Radar · ECA Digital, IA e transferência internacional', 60), bk('cont', 'Contabilidade geral e Economia (trabalho)', 90), bk('rev', 'Revisão · questões e caderno de erros', 120)] }
  ];
}
const comIds = bl => bl.map(b => ({ id: uid('b'), ...b }));
function planoPadrao() {
  const disc = [
    { id: 'lgpd', nome: 'LGPD e proteção de dados', curto: 'LGPD', cor: 1, imp: 3, conh: 0.5 },
    { id: 'const', nome: 'Direito Constitucional', curto: 'Constitucional', cor: 2, imp: 2, conh: 0.5 },
    { id: 'adm', nome: 'Direito Administrativo', curto: 'Administrativo', cor: 3, imp: 2.5, conh: 0.5 },
    { id: 'reg', nome: 'Regulação e agências', curto: 'Regulação', cor: 4, imp: 2, conh: 0.5 },
    { id: 'port', nome: 'Língua Portuguesa', curto: 'Português', cor: 5, imp: 2, conh: 1 },
    { id: 'cont', nome: 'Contabilidade Geral', curto: 'Contabilidade', cor: 6, imp: 1.5, conh: 1 },
    { id: 'econ', nome: 'Economia', curto: 'Economia', cor: 7, imp: 1.5, conh: 1 },
    { id: 'radar', nome: 'Radar: ECA Digital, IA e dados', curto: 'Radar', cor: 8, imp: 1, conh: 0.5 },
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
    cargo: 'Especialista em Regulação de Proteção de Dados',
    banca: 'A definir',
    status: 'pre',
    link: '',
    vagas: '50 vagas imediatas (autorização: Portaria MGI nº 5.092/2026)',
    vagasDist: 'Distribuição indicada na portaria: 31 ampla, 13 negros, 3 PcD, 2 indígenas, 1 quilombola. Conferir no edital.',
    remun: 'R$ 17.726,42 inicial; até R$ 29.119,71 no topo da carreira (Lei 15.352/2026).',
    taxa: '', cidades: '',
    requisitos: 'Nível superior. As áreas de formação aceitas ainda estão em estudo pela ANPD. Conferir se Física é aceita ou se entra em "Formação Geral".',
    marcos: [
      { id: uid('m'), nome: 'Prazo máximo para o edital (ANPD), 6 meses após a autorização de 24/06', data: '2026-12-24', conf: false, fonte: 'Portaria MGI 5.092/2026' },
      { id: uid('m'), nome: 'Prova objetiva (ANPD)', data: '', conf: false, fonte: 'Mínimo de 2 meses após o edital' },
      { id: uid('m'), nome: 'Prazo máximo para o edital (Receita Federal)', data: '2027-01-03', conf: false, fonte: 'Portaria MGI 5.505/2026' }
    ],
    etapas: [
      { id: uid('e'), nome: 'Prova objetiva', carater: 'Eliminatória e classificatória', nota: '', obs: 'Projeção. Preencher com o edital.' },
      { id: uid('e'), nome: 'Curso de formação específica', carater: 'Eliminatório e classificatório', nota: '', obs: 'Previsto para o cargo.' }
    ],
    regras: 'Referência (PSS ANPD 2025, temporário): 50 questões, 8 de Português e Redação Oficial, 8 de Legislação Administrativa, 4 de Cidadania e 30 de conhecimentos específicos; mínimo de 50% da pontuação. Não vale automaticamente para o concurso efetivo.',
    disciplinas: [],
    check: [
      { t: 'Confirmar se formação em Física é aceita', f: false },
      { t: 'Taxa de inscrição, isenção e período de inscrição', f: false },
      { t: 'Cidades de prova e data da objetiva', f: false },
      { t: 'Etapas, notas mínimas e critérios de eliminação', f: false },
      { t: 'Peso e número de questões por disciplina', f: false },
      { t: 'Conteúdo programático: atualizar o plano de estudos', f: false },
      { t: 'Regras de reserva de vagas e documentos exigidos', f: false }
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

const QPFX = ['oab', 'anp', 'fcc', 'dir', 'ver', 'ceb', 'mat', 'ves', 'trf', 'por', 'dec', 'dal', 'tqi', 'fab', 'fsj', 'pcs', 'fgv', 'pgd', 'agr'], QST = {};
QPFX.forEach(p => { QST[p] = {}; DOCS['qs_' + p] = () => ({ d: QST[p] }); APPLY['qs_' + p] = d => { if (d && d.d && typeof d.d === 'object') QST[p] = d.d; }; });

