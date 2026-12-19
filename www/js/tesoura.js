/* ================= TESOURA: cortar alternativas (toque no ✂ ou deslize para a direita) =================
   Vale para questões, simulados, provas anteriores e caderno de erros. O corte é só visual: não responde a questão.
   Fica guardado por questão até fechar o app; nas Questões, cada nova rodada (inclusive "Refazer erradas") começa sem cortes. */
const TES = new Map(); // chave da questão -> Set de alternativas cortadas
function tesChave(alt) {
  if (alt.dataset.tq) return location.hash + '|' + alt.dataset.tq; // por questão (e por rodada, nas Questões)
  const grupo = [...alt.parentElement.querySelectorAll(':scope > .alt')];
  return location.hash + '|' + grupo.map(a => (a.querySelector('span') || a).textContent.trim().slice(0, 40)).join('|');
}
function tesLetra(alt) { return alt.dataset.k || alt.dataset.l || String([...alt.parentElement.children].indexOf(alt)); }
function tesDecora() {
  document.querySelectorAll('#view .alt[data-act]').forEach(alt => {
    if (!alt.querySelector(':scope > .tes')) alt.insertAdjacentHTML('beforeend', '<button type="button" class="tes" data-tes aria-label="Cortar ou recuperar esta alternativa" title="Cortar alternativa">✂</button>');
    const s = TES.get(tesChave(alt)); alt.classList.toggle('cortada', !!(s && s.has(tesLetra(alt))));
  });
  document.querySelectorAll('#view .alt:not([data-act]) > .tes').forEach(b => b.remove()); // questão corrigida: sem tesoura
}
function tesAlterna(alt) {
  const k = tesChave(alt), l = tesLetra(alt); const s = TES.get(k) || new Set();
  s.has(l) ? s.delete(l) : s.add(l); TES.set(k, s); alt.classList.toggle('cortada', s.has(l));
  if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) { }
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-tes]');
  if (b) { ev.preventDefault(); ev.stopPropagation(); tesAlterna(b.closest('.alt')); return; }
  const alt = ev.target.closest('#view .alt[data-act]');
  if (alt && TES_SWIPE.ignora === alt) { ev.preventDefault(); ev.stopPropagation(); TES_SWIPE.ignora = null; return; } // o toque do deslize não responde
  if (alt && alt.classList.contains('cortada')) { ev.preventDefault(); ev.stopPropagation(); tesAlterna(alt); } // tocar numa cortada a recupera
}, true);
const TES_SWIPE = { x: 0, y: 0, alt: null, ignora: null };
document.addEventListener('touchstart', ev => { const alt = ev.target.closest('#view .alt[data-act]'); TES_SWIPE.alt = alt; if (alt) { TES_SWIPE.x = ev.touches[0].clientX; TES_SWIPE.y = ev.touches[0].clientY; } }, { passive: true });
document.addEventListener('touchmove', ev => { const a = TES_SWIPE.alt; if (!a) return; const dx = ev.touches[0].clientX - TES_SWIPE.x; if (dx > 0 && Math.abs(ev.touches[0].clientY - TES_SWIPE.y) < 40) a.style.transform = `translateX(${Math.min(dx, 90)}px)`; }, { passive: true });
document.addEventListener('touchend', ev => {
  const a = TES_SWIPE.alt; if (!a) return; a.style.transform = '';
  const t = ev.changedTouches[0], dx = t.clientX - TES_SWIPE.x, dy = Math.abs(t.clientY - TES_SWIPE.y);
  if (dx > 60 && dy < 40) { tesAlterna(a); TES_SWIPE.ignora = a; setTimeout(() => TES_SWIPE.ignora = null, 500); }
  TES_SWIPE.alt = null;
}, { passive: true });
new MutationObserver(() => { clearTimeout(TES.t); TES.t = setTimeout(tesDecora, 30); }).observe(document.getElementById('view'), { childList: true, subtree: true });
