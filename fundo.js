// ===== FUNDO INTERATIVO =====
// Camada atrás do conteúdo que responde ao mouse, ao toque e à rolagem.
// Só move transform/translate (leve no celular) e respeita "reduzir movimento".
(() => {
  const oficial = document.getElementById("oficial");
  if (!oficial || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const camada = document.createElement("div");
  camada.id = "fundo-vivo";
  camada.setAttribute("aria-hidden", "true");
  camada.innerHTML = '<div class="fv-papel"></div><span class="fv-luz l1"></span><span class="fv-luz l2"></span><span class="fv-luz l3"></span>';
  oficial.prepend(camada);

  let mx = 0.5, my = 0.5, sx = 0.5, sy = 0.5;
  const mirar = (x, y) => { mx = Math.min(1, Math.max(0, x / innerWidth)); my = Math.min(1, Math.max(0, y / innerHeight)); };
  addEventListener("pointermove", (e) => mirar(e.clientX, e.clientY), { passive: true });
  addEventListener("touchmove", (e) => { const t = e.touches[0]; if (t) mirar(t.clientX, t.clientY); }, { passive: true });


  const loop = () => {
    if (!oficial.hidden) {
      sx += (mx - sx) * 0.06;
      sy += (my - sy) * 0.06;
      camada.style.setProperty("--px", (sx - 0.5).toFixed(4));
      camada.style.setProperty("--py", (sy - 0.5).toFixed(4));
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
