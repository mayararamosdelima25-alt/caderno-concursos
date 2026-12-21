/* ================= AJUSTES: sincronização, backup, dados da versão antiga ================= */
const APP_VERSAO = '3.7.8';
let AJ = { msg: '', msgB: '', uso: '' };
function backupObj() { return { app: 'caderno-concursos', versao: APP_VERSAO, data: new Date().toISOString(), plano: P, sessoes: SES, simulados: SIM, banco: BANCO, discursiva: DS, qstat: QST, caderno: CD, flash: FC, jogo: JG, qlog: typeof QL !== 'undefined' ? QL : null, mnemo: typeof MN !== 'undefined' ? MN : null, resumos: typeof RS !== 'undefined' ? RS : null }; }
function restaurarBackup(o) {
  if (!o || !o.plano || !Array.isArray(o.sessoes)) throw new Error('formato');
  APPLY.plano(o.plano); APPLY.sessoes({ lista: o.sessoes });
  if (o.simulados) APPLY.simulados(o.simulados);
  if (o.banco) APPLY.banco({ lista: o.banco });
  if (o.discursiva) APPLY.discursiva(o.discursiva);
  if (o.qstat) QPFX.forEach(p => { if (o.qstat[p]) QST[p] = o.qstat[p]; });
  if (o.caderno) APPLY.caderno(o.caderno);
  if (o.flash) APPLY.flash(o.flash);
  if (o.jogo) APPLY.jogo(o.jogo);
  ['qlog', 'mnemo', 'resumos'].forEach(k => { if (o[k] && APPLY[k]) APPLY[k](o[k]); });
  migrarV4();
  Object.keys(DOCS).forEach(save);
}
async function exportarArquivo() {
  const d = new Date(), hm = String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + String(d.getSeconds()).padStart(2, '0');
  const nome = 'caderno-concursos-backup-' + hoje() + '-' + hm + '.json', txt = JSON.stringify(backupObj());
  const Cap = window.Capacitor, FS_ = Cap && Cap.Plugins && Cap.Plugins.Filesystem;
  if (FS_ && Cap.isNativePlatform && Cap.isNativePlatform()) {
    const Sh = Cap.Plugins.Share;
    const compartilhar = async dir => { if (!Sh) return false; try { const u = await FS_.getUri({ path: nome, directory: dir }); await Sh.share({ title: 'Backup do Caderno de Concursos', url: u.uri }); return true; } catch (e) { return /cancel/i.test(String(e && (e.message || e))); } };
    try {
      await FS_.writeFile({ path: nome, data: txt, directory: 'DOCUMENTS', encoding: 'utf8' });
      await compartilhar('DOCUMENTS');
      return 'Backup salvo em Documentos/' + nome + '.';
    } catch (e) {
      // Android 11+ pode negar a pasta Documentos (EACCES): salva dentro do app e abre o compartilhamento
      await FS_.writeFile({ path: nome, data: txt, directory: 'CACHE', encoding: 'utf8' });
      if (await compartilhar('CACHE')) return 'O Android não deixou gravar em Documentos, então abri o compartilhamento: escolha onde guardar o arquivo ' + nome + ' (Drive, Arquivos, e-mail…).';
      throw e;
    }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  return 'Arquivo ' + nome + ' baixado.';
}
RENDER.ajustes = () => {
  const c = SYNC.cfg, logado = SYNC.ativo();
  if (!AJ.uso && navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(e => { AJ.uso = (e.usage / 1048576).toFixed(1).replace('.', ',') + ' MB usados'; const el = $('#aj-uso'); if (el) el.textContent = AJ.uso; });
  return `<div class="stack">
  <div class="card stack"><h2>Sincronização entre aparelhos</h2>
    <p class="small ink2" style="margin:0">O app funciona offline e guarda tudo no aparelho. Para ter os mesmos dados no tablet, no celular ou no computador, conecte uma conta gratuita do <b>Supabase</b> (um banco de dados na nuvem). Só você tem acesso aos seus dados: cada linha é protegida pelo seu login.</p>
    <div class="row"><span class="chip ${logado ? 'good' : ''}">${logado ? 'Conectado como ' + esc(c.email) : 'Não conectado'}</span>${c.ult ? `<span class="small muted">Última sincronização: ${new Date(c.ult).toLocaleString('pt-BR')}</span>` : ''}${SYNC.erro ? `<span class="chip bad">${esc(SYNC.erro.slice(0, 120))}</span>` : ''}</div>
    ${logado ? `<div class="row"><button class="btn primary" data-act="sy-agora">Sincronizar agora</button><button class="btn" data-act="sy-tudo">Enviar tudo deste aparelho</button><button class="btn danger" data-act="sy-sair">Desconectar</button></div>` : `
    <details ${c.url ? '' : 'open'}><summary>Passo a passo (uma vez só, uns 10 minutos)</summary><ol class="small ink2" style="padding-left:20px;line-height:1.6">
      <li>Crie uma conta gratuita em <b>supabase.com</b> e um projeto novo (região São Paulo).</li>
      <li>No projeto, abra <b>SQL Editor</b>, cole o código abaixo e clique em <b>Run</b>.</li>
      <li>Em <b>Project Settings › API</b>, copie a <b>Project URL</b> e a chave <b>anon public</b> e cole aqui.</li>
      <li>Toque em <b>Criar conta</b> com seu e-mail e uma senha. Se o Supabase pedir confirmação por e-mail, confirme e depois toque em <b>Entrar</b>.</li>
      <li>Nos outros aparelhos, instale o app, cole a mesma URL e chave e toque em <b>Entrar</b>.</li></ol>
      <textarea readonly style="font-family:monospace;font-size:.78rem;min-height:150px" onclick="this.select()">${esc(SYNC_SQL)}</textarea><button class="btn sm" data-act="sy-sql">Copiar o SQL</button></details>
    <div class="fields">
      <label class="f wide">Project URL<input type="text" id="sy-url" value="${esc(c.url)}" placeholder="https://xxxx.supabase.co" autocomplete="off"></label>
      <label class="f wide">Chave anon public<input type="text" id="sy-key" value="${esc(c.key)}" placeholder="eyJhbGciOi..." autocomplete="off"></label>
      <label class="f">E-mail<input type="text" id="sy-email" value="${esc(c.email)}" autocomplete="username"></label>
      <label class="f">Senha<input type="password" id="sy-senha" autocomplete="current-password"></label></div>
    <div class="row"><button class="btn primary" data-act="sy-entrar">Entrar</button><button class="btn" data-act="sy-criar">Criar conta</button></div>`}
    <span class="small muted" id="sy-msg">${esc(AJ.msg)}</span>
    <p class="small muted" style="margin:0">Como funciona: a cada alteração o app salva no aparelho e, com internet, envia para a nuvem em segundos. Ao abrir, baixa o que mudou em outro aparelho. Se você editar a mesma parte em dois aparelhos sem internet, vale a edição mais recente.</p>
  </div>
  <div class="card stack"><h2>Backup</h2>
    <p class="small ink2" style="margin:0">Mesmo com sincronização, exporte um arquivo de vez em quando (por exemplo, todo domingo).</p>
    <div class="row"><button class="btn primary" data-act="bk-arquivo">Exportar arquivo de backup</button><button class="btn" data-act="bk-copia">Copiar backup como texto</button></div>
    <label class="f">Restaurar de um arquivo<input type="file" id="bk-file" accept=".json,application/json"></label>
    <details><summary>Restaurar colando o texto (inclui a importação da versão antiga)</summary><div class="stack" style="margin-top:8px">
      <p class="small ink2" style="margin:0">Para trazer seus dados do caderno antigo (o HTML no claude.ai): abra o caderno antigo › aba <b>Histórico</b> › <b>Copiar backup</b>, e cole aqui.</p>
      <textarea id="bk-txt" placeholder="Cole aqui o backup"></textarea><div class="row"><button class="btn" data-act="bk-rest2">Restaurar</button></div></div></details>
    <span class="small muted" id="bk-msg">${esc(AJ.msgB)}</span>
    <div id="bk-area"></div>
  </div>
  <div class="card stack"><h2>Sobre o app</h2>
    <div class="small ink2">Caderno de Concursos · versão ${APP_VERSAO} · <span id="aj-uso">${esc(AJ.uso)}</span></div>
    <div class="small muted">Funciona offline. Banco de questões, resumos, lei seca e flashcards vêm dentro do app. Atalhos de teclado nos flashcards: espaço mostra a resposta; 1 a 4 respondem.</div>
    <div class="row"><button class="btn sm" data-act="aj-persist">Pedir armazenamento permanente</button></div>
  </div>
  </div>`;
};
const A_AJ = {
  'sy-sql': async el => { try { await navigator.clipboard.writeText(SYNC_SQL); el.textContent = 'Copiado'; } catch (e) { el.textContent = 'Selecione o texto acima e copie'; } },
  'sy-entrar': () => syLogin('entrar'), 'sy-criar': () => syLogin('criar'),
  'sy-agora': async () => { AJ.msg = 'Sincronizando…'; render(); await flushTudo(); await SYNC.sincronizar(); AJ.msg = SYNC.erro ? 'Falhou: ' + SYNC.erro : 'Sincronizado.'; render(); },
  'sy-tudo': async () => { AJ.msg = 'Enviando tudo…'; render(); await SYNC.sincronizar('tudo'); AJ.msg = SYNC.erro ? 'Falhou: ' + SYNC.erro : 'Tudo enviado.'; render(); },
  'sy-sair': () => { SYNC.sair(); AJ.msg = 'Desconectado. Os dados continuam no aparelho.'; render(); },
  'bk-arquivo': async () => { try { AJ.msgB = await exportarArquivo(); } catch (e) { AJ.msgB = 'Não consegui salvar o arquivo (' + (e.message || e) + '). Use "Copiar backup como texto".'; } render(); },
  'bk-rest2': () => { try { restaurarBackup(JSON.parse($('#bk-txt').value)); AJ.msgB = 'Backup restaurado.'; } catch (e) { AJ.msgB = 'Backup inválido. Cole o texto inteiro.'; } render(); },
  'aj-persist': async el => { try { const ok = navigator.storage && navigator.storage.persist && await navigator.storage.persist(); el.textContent = ok ? 'Armazenamento permanente ativado' : 'O sistema não concedeu (no app Android isso não é necessário)'; } catch (e) { el.textContent = 'Não suportado'; } }
};
async function syLogin(modo) {
  const g = id => $('#' + id).value.trim();
  SYNC.cfg.url = g('sy-url'); SYNC.cfg.key = g('sy-key'); SYNC.salvaCfg();
  const email = g('sy-email'), senha = $('#sy-senha').value;
  if (!/^https:\/\/.+/.test(SYNC.cfg.url) || !SYNC.cfg.key || !email || senha.length < 6) { AJ.msg = 'Preencha URL (https://...), chave, e-mail e senha (mínimo 6 caracteres).'; render(); return; }
  AJ.msg = modo === 'criar' ? 'Criando conta…' : 'Entrando…'; render();
  try {
    if (modo === 'criar') await SYNC.criarConta(email, senha); else await SYNC.entrar(email, senha);
    AJ.msg = 'Conectado. Sincronizando…'; render();
    await flushTudo(); await SYNC.sincronizar();
    AJ.msg = SYNC.erro ? 'Conectado, mas a sincronização falhou: ' + SYNC.erro + ' (confira se rodou o SQL).' : 'Conectado e sincronizado.';
  } catch (e) { AJ.msg = e.message || String(e); }
  render();
}
Object.assign(A, A_AJ);
document.addEventListener('change', e => {
  if (e.target.id !== 'bk-file' || !e.target.files[0]) return;
  const r = new FileReader();
  r.onload = () => { try { restaurarBackup(JSON.parse(r.result)); AJ.msgB = 'Backup restaurado do arquivo.'; } catch (err) { AJ.msgB = 'Arquivo inválido.'; } render(); };
  r.readAsText(e.target.files[0]);
});
