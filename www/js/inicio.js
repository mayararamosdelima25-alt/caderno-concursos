/* ================= início ================= */
(async function boot() {
  await carregarLocal();
  if (migrarV4()) save('plano');
  if (aplicarOrdemMateriais()) save('plano');
  if (migrarV6()) save('plano');
  if (migrarV7()) save('plano');
  jgInicial(); verificaCongelamento();
  (ST.subir || []).forEach(save);
  if (!location.hash) history.replaceState(null, '', '#hoje');
  render();
  const nativo = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  if ('serviceWorker' in navigator && !nativo && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw', e));
  if (SYNC.ativo()) { await SYNC.sincronizar(); } else renderTimer();
})();
