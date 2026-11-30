/* ================= ORDEM DE ESTUDO PELOS MATERIAIS ENVIADOS =================
   Constitucional: apostila "Noções de Direito Constitucional" (TRT), complementada pelo Resumão da Prof. Nelma.
   Administrativo: livro-texto "Direito Administrativo" (UFSC, Cancellier de Olivo), com complementos do edital.
   Português: "Apostila de Português para Concursos" (PRF), com Redação Oficial ao final.
   Cada passo: [nome, prioridade, palavras que identificam tópicos que você já tem]. */
const ORDEM_MAT = {
  const: { fonte: 'apostila Noções de Direito Constitucional (TRT)', passos: [
    ['Princípios fundamentais (arts. 1º a 4º)', 'certo', ['principios fundamentais']],
    ['Aplicabilidade das normas: eficácia plena, contida e limitada; normas programáticas', 'certo', ['aplicabilidade', 'eficacia']],
    ['Direitos e deveres individuais e coletivos (art. 5º)', 'certo', ['art. 5º)', 'garantias fundamentais', 'intimidade']],
    ['Remédios constitucionais: habeas corpus, habeas data, mandado de segurança e de injunção, ação popular', 'certo', ['remedios', 'habeas data']],
    ['Proteção de dados como direito fundamental (EC 115/2022)', 'certo', ['ec 115', 'protecao de dados']],
    ['Direitos sociais, nacionalidade e direitos políticos (arts. 6º a 16)', 'certo', ['nacionalidade', 'direitos sociais']],
    ['Organização político-administrativa e competências (arts. 18 a 33)', 'certo', ['organizacao politico', 'reparticao de competencias', 'organizacao do estado']],
    ['Administração Pública e servidores públicos (arts. 37 a 41)', 'certo', ['administracao publica', 'concurso publico, cargos']],
    ['Poder Legislativo e processo legislativo', 'radar', ['legislativo']],
    ['Poder Executivo', 'radar', ['poder executivo']],
    ['Poder Judiciário (arts. 92 a 126)', 'certo', ['judiciario']],
    ['Funções essenciais à Justiça: Ministério Público, Advocacia e Defensoria (arts. 127 a 135)', 'certo', ['ministerio publico', 'defensoria', 'funcoes essenciais']],
    ['Ordem econômica e o Estado regulador (arts. 170 a 174)', 'radar', ['ordem economica']],
    ['Controle de constitucionalidade', 'radar', ['controle de constitucionalidade']],
    ['Decisões do STF sobre internet e dados', 'radar', ['stf sobre']]] },
  adm: { fonte: 'livro-texto Direito Administrativo (UFSC)', passos: [
    ['Direito Administrativo: origem, conceito e regime jurídico (Unidade 1)', 'certo', ['regime juridico', 'origem, conceito']],
    ['Princípios da Administração Pública (Unidade 1)', 'certo', ['principios da administracao']],
    ['Agentes públicos e suas categorias (Unidade 2)', 'certo', ['agentes publicos']],
    ['Regime dos servidores federais: Lei 8.112/1990', 'radar', ['8.112']],
    ['Estatuto dos Funcionários Públicos Civis de SP (Lei 10.261/68)', 'certo', ['10.261', 'estatuto sp']],
    ['Atos administrativos: elementos, atributos, discricionariedade, formalização e desfazimento (Unidade 3)', 'certo', ['atos administrativos']],
    ['Poderes administrativos e poder de polícia', 'certo', ['poder de policia', 'poderes administrativos']],
    ['Organização: Administração direta, indireta, autarquias especiais e terceiro setor (Unidade 4)', 'certo', ['organizacao administrativa', 'administracao direta', 'administracao indireta']],
    ['Serviços públicos e concessões (Unidade 4)', 'radar', ['servicos publicos']],
    ['Licitação e contratos administrativos (Unidade 5)', 'radar', ['licitac']],
    ['Controle da Administração (Unidade 6)', 'certo', ['controle da administracao']],
    ['Processo administrativo (Lei 9.784/1999)', 'certo', ['9.784']],
    ['Improbidade administrativa (Lei 8.429/1992)', 'certo', ['improbidade']],
    ['Responsabilidade civil do Estado', 'radar', ['responsabilidade civil']]] },
  port: { fonte: 'Apostila de Português para Concursos (PRF)', passos: [
    ['Interpretação de textos: denotação, conotação, inferências', 'certo', ['interpretacao de texto']],
    ['Coesão, coerência e ponto de vista do autor', 'certo', ['coesao']],
    ['Significação das palavras: sinônimos, antônimos, sentido figurado', 'certo', ['significacao', 'semantica']],
    ['Fonética e acentuação gráfica', 'radar', ['acentuacao']],
    ['Ortografia, hífen e usos do porquê', 'radar', ['ortografia']],
    ['Estrutura e formação das palavras', 'radar', ['formacao das palavras']],
    ['Classes de palavras: substantivo, numeral, adjetivo, artigo, advérbio', 'certo', ['classes de palavras']],
    ['Concordância nominal', 'certo', ['concordancia verbal e nominal', 'concordancia nominal']],
    ['Pronomes e colocação pronominal', 'certo', ['colocacao pronominal']],
    ['Preposição e verbo: tempos, modos e vozes verbais', 'certo', ['verbos:', 'vozes verbais']],
    ['Predicação e regência verbal e nominal', 'certo', ['regencia verbal', 'regencia']],
    ['Termos da oração: sujeito, aposto, vocativo, adjuntos e complementos', 'radar', ['termos da oracao']],
    ['Concordância verbal', 'certo', ['concordancia verbal']],
    ['Funções do QUE e do SE', 'radar', ['palavra que']],
    ['Crase', 'certo', ['crase']],
    ['Período composto e conjunções', 'certo', ['periodo composto', 'conectivos']],
    ['Pontuação', 'certo', ['pontuacao']],
    ['Estilística e figuras de linguagem', 'radar', ['estilistica', 'figuras']],
    ['Redação oficial (Manual de Redação da Presidência)', 'radar', ['redacao oficial']]] }
};
function ordenarPorMaterial(discId) {
  const d = P.disciplinas.find(x => x.id === discId), O = ORDEM_MAT[discId]; if (!d || !O) return false;
  const usados = new Set(), novos = [];
  O.passos.forEach(([nome, prio, chaves]) => {
    const achados = d.topicos.filter(t => !usados.has(t) && chaves.some(k => norm(t.nome).includes(norm(k))));
    if (achados.length) achados.forEach(t => { usados.add(t); novos.push(t); });
    else novos.push({ id: d.id + '-' + uid('t'), nome, prio, feito: false });
  });
  d.topicos.forEach(t => { if (!usados.has(t)) novos.push(t); }); // tópicos que só você criou ficam no fim
  d.topicos = novos; return true;
}
function aplicarOrdemMateriais() {
  if (P.ordemMat) return false;
  Object.keys(ORDEM_MAT).forEach(ordenarPorMaterial);
  P.ordemMat = 1; return true;
}
A['top-ordem-mat'] = el => { const id = el.dataset.disc; TOPEN[P.disciplinas.findIndex(x => x.id === id)] = true; ordenarPorMaterial(id); save('plano'); render(); };
