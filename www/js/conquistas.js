/* ================= CONQUISTAS EXTRAS (v3.7.7): famílias de metas, por disciplina, provas e discursivas ================= */
(() => {
  const n = v => v.toLocaleString('pt-BR');
  const add = (id, nome, desc, ic, ok) => { if (!CONQ.some(c => c.id === id)) CONQ.push({ id: 'x_' + id, nome, desc, ic, ok }); };
  const dias = () => Object.entries(JG.dias);
  const algumDia = f => Object.values(JG.dias).some(f);
  // ---- questões
  [[10, 'Dez de saída'], [25, 'Pegando o jeito'], [200, 'Duzentas'], [250, 'Um quarto de milhar'], [300, 'Trezentas'], [750, 'Setecentas e cinquenta'], [1500, 'Mil e quinhentas'], [2000, 'Duas mil'], [3000, 'Três mil'], [4000, 'Quatro mil'], [7500, 'Sete mil e quinhentas'], [10000, 'Dez mil questões'], [15000, 'Quinze mil'], [20000, 'Vinte mil: o banco é seu']]
    .forEach(([v, nm]) => add('q' + v, nm, `Responda ${n(v)} questões`, v >= 1000 ? (v / 1000) + 'k' : String(v), t => t.q >= v));
  [[10, 'Dez acertos'], [50, 'Cinquenta acertos'], [250, 'Duzentos e cinquenta acertos'], [750, 'Setecentos e cinquenta acertos'], [1000, 'Mil acertos'], [1500, 'Mil e quinhentos acertos'], [3000, 'Três mil acertos'], [5000, 'Cinco mil acertos'], [7500, 'Sete mil e quinhentos acertos'], [10000, 'Dez mil acertos']]
    .forEach(([v, nm]) => add('qa' + v, nm, `Acerte ${n(v)} questões`, '✓' + (v >= 1000 ? (v / 1000) + 'k' : v), t => t.qa >= v));
  [20, 30, 75, 150, 200, 300].forEach(v => add('qd' + v, `${v} em um dia`, `Responda ${v} questões em um mesmo dia`, v + '/d', () => algumDia(d => (d.q || 0) >= v)));
  [[70, 50], [85, 50], [95, 20], [100, 10]].forEach(([p, m]) => add(`qp${p}_${m}`, p === 100 ? 'Gabaritei o dia' : `${p}% com ${m}+`, `${p}% de acerto em um dia com ${m} ou mais questões`, p + '%', () => algumDia(d => (d.q || 0) >= m && d.qa / d.q >= p / 100)));
  // ---- ofensiva e constância
  [5, 10, 21, 45, 90, 120, 150, 200, 250, 300, 365].forEach(v => add('s' + v, v === 365 ? 'Um ano sem parar' : `Ofensiva de ${v} dias`, `Mantenha a ofensiva por ${v} dias`, '🔥' + v, () => jgStreak() >= v));
  [7, 14, 50, 60, 150, 200, 250, 300].forEach(v => add('dias' + v, `${v} dias de estudo`, `Estude em ${v} dias diferentes`, '▦' + v, () => Object.values(JG.dias).filter(d => (d.xp || 0) > 0).length >= v));
  [1, 7, 30, 60, 100].forEach(v => add('meta' + v, v === 1 ? 'Primeira meta' : `Meta batida ${v} vezes`, `Bata a meta diária de XP em ${v} dia${v > 1 ? 's' : ''}`, '◎' + v, () => Object.values(JG.dias).filter(d => (d.xp || 0) >= JG.meta).length >= v));
  [3, 7, 15].forEach(v => add('mis' + v, `Missões em ${v} dias`, `Cumpra todas as missões em ${v} dias (últimos 30 dias)`, '⚑' + v, () => Object.values(JG.missoesOk || {}).filter(l => l.length >= 3).length >= v));
  // ---- tempo
  [[60, '1 hora'], [300, '5 horas'], [1200, '20 horas'], [1500, '25 horas'], [4500, '75 horas'], [9000, '150 horas'], [15000, '250 horas'], [18000, '300 horas'], [24000, '400 horas'], [45000, '750 horas'], [60000, '1.000 horas']]
    .forEach(([v, nm]) => add('min' + v, nm, `Estude ${nm} registradas`, Math.round(v / 60) + 'h', t => t.min >= v));
  [[60, 'Uma hora cheia'], [120, 'Duas horas'], [240, 'Quatro horas'], [300, 'Cinco horas'], [480, 'Oito horas'], [600, 'Dez horas no dia']]
    .forEach(([v, nm]) => add('dmin' + v, nm, `Estude ${v / 60} hora${v > 60 ? 's' : ''} em um dia`, (v / 60) + 'h/d', () => algumDia(d => (d.min || 0) >= v)));
  [10, 20, 40, 50, 60].forEach(v => add('sem' + v, `Semana de ${v} horas`, `${v} horas de estudo em 7 dias seguidos`, v + 'h/s', () => { const ds = Object.keys(JG.dias).sort(); return ds.some(d0 => { let m = 0; for (let i = 0; i < 7; i++) m += (JG.dias[addDias(d0, i)] || {}).min || 0; return m >= v * 60; }); }));
  // ---- flashcards
  [10, 50, 250, 1000, 1500, 3000, 5000, 10000].forEach(v => add('fc' + v, `${n(v)} cartões`, `Revise ${n(v)} flashcards`, '▣' + (v >= 1000 ? (v / 1000) + 'k' : v), t => t.fc >= v));
  [50, 200, 300].forEach(v => add('fcd' + v, `${v} cartões no dia`, `Revise ${v} flashcards em um dia`, '▣' + v + '/d', () => algumDia(d => (d.fc || 0) >= v)));
  [1, 5, 50, 100].forEach(v => add('fcc' + v, v === 1 ? 'Meu primeiro cartão' : `${v} cartões meus`, `Crie ${v} flashcard${v > 1 ? 's' : ''}`, '✚' + v, () => FC.cards.filter(c => !c.base).length >= v));
  // ---- caderno de erros
  [1, 25, 100, 300, 500, 1000].forEach(v => add('cd' + v, v === 1 ? 'Primeira revisão de erro' : `${n(v)} erros revisados`, `Revise ${n(v)} item${v > 1 ? 'ns' : ''} do caderno de erros`, '↺' + v, t => t.cd >= v));
  [1, 10, 50, 100].forEach(v => add('dom' + v, v === 1 ? 'Primeiro dominado' : `${v} dominados`, `Marque ${v} item${v > 1 ? 'ns' : ''} do caderno como dominado${v > 1 ? 's' : ''}`, '★' + v, () => CD.itens.filter(x => x.dom).length >= v));
  // ---- lei seca, leituras, mnemônicos, anotações, resumos
  const lidos = () => Object.values(P.lsLidos || {}).reduce((a, l) => a + l.filter(k => k !== '*').length, 0);
  [1, 10, 25, 100, 200, 500, 750, 1500, 2000].forEach(v => add('lei' + v, v === 1 ? 'Primeiro artigo' : `${n(v)} artigos`, `Marque ${n(v)} artigo${v > 1 ? 's' : ''} da lei seca como lido${v > 1 ? 's' : ''}`, '§' + v, () => lidos() >= v));
  [1, 5, 25, 100, 200].forEach(v => add('lt' + v, `${v} leitura${v > 1 ? 's' : ''}`, `Leia ${v} resumo${v > 1 ? 's' : ''} ou vídeo${v > 1 ? 's' : ''} da teoria`, '📖' + v, t => t.lt >= v));
  [3, 25, 50].forEach(v => add('mn' + v, `${v} mnemônicos`, `Crie ${v} mnemônicos`, '💡' + v, () => typeof MN !== 'undefined' && MN.meus.length >= v));
  [1, 25, 50, 100].forEach(v => add('an' + v, v === 1 ? 'Primeira anotação' : `${v} anotações`, `Faça ${v} anotação${v > 1 ? 'ões' : ''} em artigos`, '✎' + v, () => typeof MN !== 'undefined' && Object.keys(MN.notas).length >= v));
  [3, 25, 50].forEach(v => add('rs' + v, `${v} resumos`, `Crie ${v} resumos na aba Resumos`, '✍' + v, () => typeof RS !== 'undefined' && RS.lista.filter(r => r.tracos.length || (r.texto || '').length > 30).length >= v));
  // ---- discursivas
  [3, 5, 15, 50, 75, 100].forEach(v => add('ds' + v, `${v} discursivas`, `Salve ${v} tentativas de discursiva`, '¶' + v, t => t.ds >= v));
  const dsAnpd = pre => new Set(DS.tentativas.filter(t => (t.casoId || '').startsWith(pre)).map(t => t.casoId)).size;
  add('dsr1', 'Primeira redação ANPD', 'Faça uma redação do eixo ANPD · Redação', '¶R', () => dsAnpd('an-r') >= 1);
  add('dsr12', 'Todas as redações', 'Faça as 12 redações da ANPD', '¶R12', () => dsAnpd('an-r') >= 12);
  add('dss1', 'Primeira situação-problema', 'Faça uma situação-problema da ANPD', '¶S', () => dsAnpd('an-s') >= 1);
  add('dss12', 'Todas as situações-problema', 'Faça as 12 situações-problema da ANPD', '¶S12', () => dsAnpd('an-s') >= 12);
  add('dsc15', 'Acima de 15', 'Tire 15 ou mais (de 20) na nota estimada Cebraspe de uma discursiva', '15/20', () => DS.tentativas.some(t => (t.ceb || 0) >= 15));
  add('dsc18', 'Discursiva de elite', 'Tire 18 ou mais (de 20) na nota estimada Cebraspe', '18/20', () => DS.tentativas.some(t => (t.ceb || 0) >= 18));
  // ---- simulados e provas na íntegra
  [3, 10, 20, 50].forEach(v => add('sim' + v, `${v} simulados`, `Termine ${v} simulados`, '⏱' + v, () => SIM.tentativas.length >= v));
  add('sim80', 'Simulado forte', 'Faça 80% ou mais em um simulado de 20+ questões', '⏱80', () => SIM.tentativas.some(s => s.n >= 20 && s.pct >= 80));
  add('sim90', 'Simulado de aprovado', 'Faça 90% ou mais em um simulado de 30+ questões', '⏱90', () => SIM.tentativas.some(s => s.n >= 30 && s.pct >= 90));
  add('sim50q', 'Simulado longo', 'Termine um simulado de 50+ questões', '⏱50q', () => SIM.tentativas.some(s => s.n >= 50));
  add('sim100q', 'Simulado de prova', 'Termine um simulado de 100+ questões', '⏱100q', () => SIM.tentativas.some(s => s.n >= 100));
  const pvFeitas = () => Object.entries(CD.provas || {}).filter(([id, st]) => { const p = PROVAS.find(x => x.id === id); return p && st.gab && pvGab(id).length >= (p.n || 1) && Object.keys(st.resp).length; });
  [1, 3, 5, 10].forEach(v => add('pv' + v, v === 1 ? 'Primeira prova na íntegra' : `${v} provas na íntegra`, `Corrija ${v} prova${v > 1 ? 's' : ''} anterior${v > 1 ? 'es' : ''} na íntegra`, '📄' + v, () => pvFeitas().length >= v));
  const pvNota = (id, st) => { const p = PROVAS.find(x => x.id === id); if (!p || !p.ce || !PV.dados[id]) return null; const g = pvGab(id); let ac = 0, er = 0; PV.dados[id].forEach((q, k) => { const r = st.resp[q.n]; if (!r || g[k] === 'X') return; r === g[k] ? ac++ : er++; }); return { liq: ac - er, n: PV.dados[id].length }; };
  add('pvceb0', 'No azul na Cebraspe', 'Termine uma prova Cebraspe na íntegra com nota líquida positiva', 'C−E>0', () => pvFeitas().some(([id, st]) => { const r = pvNota(id, st); return r && r.liq > 0; }));
  add('pvceb50', 'Metade líquida', 'Nota líquida de pelo menos 50% dos itens em prova Cebraspe', 'C−E½', () => pvFeitas().some(([id, st]) => { const r = pvNota(id, st); return r && r.liq >= r.n / 2; }));
  add('pvanpd', 'Prova da casa', 'Corrija uma prova da IADES para a ANPD', 'ANPD', () => pvFeitas().some(([id]) => id.startsWith('iades-anpd')));
  add('pvtjsp', 'Prova do TJ', 'Corrija a prova do TJSP 2024 (VUNESP)', 'TJ', () => pvFeitas().some(([id]) => id === 'tjsp-oj-2024'));
  // ---- níveis e XP
  [2, 3, 15, 25, 40, 50, 60, 75, 100].forEach(v => add('n' + v, `Nível ${v}`, `Alcance o nível ${v}`, 'N' + v, () => nivelDe(JG.xp) >= v));
  [1000, 5000, 25000, 100000, 250000, 500000].forEach(v => add('xp' + v, `${n(v)} XP`, `Acumule ${n(v)} XP`, 'XP' + (v >= 1000 ? (v / 1000) + 'k' : v), () => JG.xp >= v));
  // ---- ciclos e plano
  [2, 3, 10, 20, 50].forEach(v => add('ciclo' + v, `${v} ciclos`, `Complete ${v} ciclos de estudos`, '◔' + v, () => P.ciclo.concluidos >= v));
  const blocos = () => { if (typeof crMinMap !== 'function' || typeof CR === 'undefined' || !CR.dados) return { n: 0, dias: 0 }; const mm = crMinMap(); let b = 0, d = 0; CR.dados.dias.forEach(x => { let tot = 0, ok = 0; x.i.forEach((it, i) => { if (it.m > 0) { tot++; if (crFeito(x.d, i, it, mm)) { ok++; b++; } } }); if (tot && ok === tot && x.d <= hoje()) d++; }); return { n: b, dias: d }; };
  [10, 100, 200, 500, 1000].forEach(v => add('pl' + v, `${n(v)} blocos`, `Conclua ${n(v)} blocos do Plano`, '▦' + v, () => blocos().n >= v));
  [7, 30].forEach(v => add('pld' + v, `${v} dias de plano completo`, `Conclua todos os blocos do Plano em ${v} dias`, '☑' + v, () => blocos().dias >= v));
  // ---- por disciplina (registro de questões da aba Estatísticas)
  let cache = { k: -1, m: {} };
  const porDisc = () => { if (typeof QL === 'undefined') return {}; if (cache.k === QL.e.length) return cache.m; const m = {}; QL.e.forEach(e => { const d = e[7] || ''; if (!d) return; const o = m[d] = m[d] || { q: 0, a: 0 }; o.q += e[3] + e[4]; o.a += e[3]; }); cache = { k: QL.e.length, m }; return m; };
  [['port', 'Português'], ['rl', 'Raciocínio Lógico'], ['info', 'Informática'], ['const', 'Constitucional'], ['adm', 'Administrativo'], ['penal', 'Penal'], ['ppenal', 'Processo Penal'], ['pcivil', 'Processo Civil'], ['civil', 'Civil'],
   ['lgpd', 'Proteção de Dados'], ['reg', 'Regulação'], ['etica', 'Ética'], ['riscos', 'Riscos e Governança'], ['metod', 'Metodologia'], ['polpub', 'Políticas Públicas'], ['gespub', 'Gestão Pública']].forEach(([d, nm]) => {
    [[50, 'Iniciado'], [200, 'Praticante'], [500, 'Especialista']].forEach(([v, t]) => add(`d_${d}_${v}`, `${nm}: ${t}`, `Responda ${v} questões de ${nm}`, nm.slice(0, 3) + v, () => ((porDisc()[d] || {}).q || 0) >= v));
    add(`d_${d}_p80`, `${nm}: 80%`, `80% de acerto em ${nm} com 100+ questões`, nm.slice(0, 3) + '%', () => { const o = porDisc()[d]; return !!o && o.q >= 100 && o.a / o.q >= .8; });
  });
  // ---- datas especiais e contagem regressiva
  const estudou = d => ((JG.dias[d] || {}).xp || 0) > 0;
  add('natal', 'Nem no Natal', 'Estude em 25 de dezembro', '🎄', () => dias().some(([d, v]) => d.slice(5) === '12-25' && v.xp > 0));
  add('anonovo', 'Ano novo, mesma meta', 'Estude em 1º de janeiro', '🎆', () => dias().some(([d, v]) => d.slice(5) === '01-01' && v.xp > 0));
  add('carnaval', 'Folia de questões', 'Estude na terça de Carnaval de 2027 (09/02)', '🎭', () => estudou('2027-02-09'));
  add('fds', 'Fim de semana inteiro', 'Estude no sábado e no domingo da mesma semana', '⛱', () => dias().some(([d, v]) => v.xp > 0 && parseISO(d).getDay() === 6 && estudou(addDias(d, 1))));
  [[100, 'ANPD', '2027-04-18'], [30, 'ANPD', '2027-04-18'], [7, 'ANPD', '2027-04-18'], [100, 'TJSP', '2027-03-14'], [30, 'TJSP', '2027-03-14'], [7, 'TJSP', '2027-03-14']]
    .forEach(([v, c, dt]) => add(`fal${v}${c}`, `Faltam ${v} dias (${c})`, `Estude no dia em que faltam ${v} dias para a prova do ${c}`, '⌛' + v, () => estudou(addDias(dt, -v))));
})();
