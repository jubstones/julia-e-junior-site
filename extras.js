// ===== EXTRAS: abertura grande do convite + interações =====
(() => {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const fino = matchMedia("(pointer:fine)").matches;
  const cores = ["#C6785D", "#A6533B", "#762B3A", "#87927A"];

  // ---- Abertura do convite: envelope grande; o lacre precisa ser tocado ----
  window.animarAberturaDoConvite = function () {
    if (calmo) { mostrarOficial(); return; }
    const t = $("#transicao"), env = $("#env"), selo = $("#env-selo"), carta = $("#env-carta"), inclina = t.querySelector(".inclina");
    $("#carta-nome").textContent = grupo.saudacao.replace(/[,\s]+$/, "");
    t.className = "";
    t.querySelector(".poeira").replaceChildren(...Array.from({ length: 34 }, () => {
      const p = document.createElement("i");
      p.style.cssText = `--l:${rnd(0, 100)}%;--t:${rnd(3, 9)}px;--x:${rnd(-60, 60)}px;--dur:${rnd(5, 10)}s;--del:${rnd(0, 6)}s`;
      return p;
    }));
    t.hidden = false;
    requestAnimationFrame(() => t.classList.add("ativa"));
    setTimeout(() => selo.focus({ preventScroll: true }), 1200);

    // o envelope acompanha o mouse em 3D
    const mover = (e) => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      inclina.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 10}deg)`;
    };
    if (fino) t.addEventListener("pointermove", mover);

    let aberto = false;
    const abrir = () => {
      if (aberto) return;
      aberto = true;
      t.removeEventListener("pointermove", mover);
      inclina.style.transform = "";
      t.classList.add("quebra");
      explodir(t, selo);
      petalas(14);
      setTimeout(() => t.classList.add("abre"), 380);        // a aba levanta
      setTimeout(() => t.classList.add("sobe"), 1250);       // a carta sobe
      setTimeout(() => {                                     // a carta cresce até cobrir a tela
        const r = carta.getBoundingClientRect();
        const s = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.05;
        const dx = innerWidth / 2 - (r.left + r.width / 2), dy = innerHeight / 2 - (r.top + r.height / 2);
        carta.style.transition = "none";
        carta.style.zIndex = 10;
        carta.animate([
          { transform: "translate(0px,0px) translateY(-52%) scale(1)" },
          { transform: `translate(${dx}px,${dy}px) translateY(-52%) scale(${s})` }
        ], { duration: 950, easing: "cubic-bezier(.65,0,.25,1)", fill: "forwards" });
        t.classList.add("expande");
        petalas(18);
      }, 2350);
      setTimeout(() => mostrarOficial(), 3250);              // a página já é montada por trás
      setTimeout(() => { t.classList.add("sair"); petalas(26); }, 3350);
      setTimeout(() => { t.hidden = true; t.className = ""; carta.style.cssText = ""; }, 4500);
    };
    selo.onclick = (e) => { e.stopPropagation(); abrir(); };
    env.onclick = abrir;
  };

  // estrelinhas douradas que saem do lacre ao quebrar
  function explodir(t, selo) {
    const r = selo.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < 24; i++) {
      const f = criar("span", i % 3 ? "✦" : "•", "fagulha-env");
      f.style.left = cx + "px"; f.style.top = cy + "px";
      t.append(f);
      const a = rnd(0, Math.PI * 2), d = rnd(80, 260);
      f.animate([{ transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px),calc(-50% + ${Math.sin(a) * d + 40}px)) scale(${rnd(.3, 1.3)}) rotate(${rnd(-180, 180)}deg)`, opacity: 0 }],
        { duration: rnd(700, 1300), easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" }).onfinish = () => f.remove();
    }
  }

  // ---- Depois que a página oficial abre: nome letra por letra e títulos com entrada ----
  const _oficial = mostrarOficial;
  window.mostrarOficial = function () {
    _oficial.apply(this, arguments);
    if (calmo) return;
    const n = $("#nome"), txt = n.textContent;
    n.setAttribute("aria-label", txt); n.textContent = "";
    [...txt].forEach((c, i) => { const s = criar("span", c === " " ? "\u00a0" : c, "letra"); s.setAttribute("aria-hidden", "true"); s.style.animationDelay = (.5 + i * .07) + "s"; n.append(s); });
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("tit-ok"); io.unobserve(e.target); } }), { threshold: .6 });
    document.querySelectorAll("#oficial .titulo").forEach((el) => io.observe(el));
  };

  if (calmo) return;

  // ---- Rastro de estrelinhas no cursor (só com mouse) ----
  let ultimo = 0;
  if (fino) addEventListener("pointermove", (e) => {
    const agora = performance.now();
    if (agora - ultimo < 55 || e.target.closest?.("#transicao")) return;
    ultimo = agora;
    const f = criar("i", "✦", "fagulha");
    f.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;color:${cores[(Math.random() * 4) | 0]};--dx:${rnd(-18, 18)}px;--dy:${rnd(10, 34)}px;font-size:${rnd(9, 16)}px`;
    document.body.append(f);
    f.onanimationend = () => f.remove();
  }, { passive: true });

  // ---- Brilho que segue o mouse nos cartões + botões "magnéticos" ----
  const ALVOS = ".card,.dia-programacao,.rsvp-pessoa";
  const MAG = ".agendar-btn,.rsvp-abrir,#mural-form button,#playlist-form button,#capsula-selar";
  let mag = null;
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const c = e.target.closest?.(ALVOS);
    if (c) {
      if (!c.querySelector(":scope>.luz")) c.append(criar("i", "", "luz"));
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", e.clientX - r.left + "px"); c.style.setProperty("--my", e.clientY - r.top + "px");
    }
    const b = e.target.closest?.(MAG);
    if (mag && mag !== b) { mag.style.transform = ""; mag = null; }
    if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .12}px,${(e.clientY - r.top - r.height / 2) * .22}px)`;
    mag = b;
  }, { passive: true });

  // ---- Corações voam ao curtir um recado ----
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".curtir")) return;
    for (let i = 0; i < 7; i++) {
      const h = criar("i", "♥", "coracao");
      h.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--dx:${rnd(-50, 50)}px;--r:${rnd(-40, 40)}deg;font-size:${rnd(14, 24)}px;animation-delay:${i * 40}ms`;
      document.body.append(h);
      h.onanimationend = () => h.remove();
    }
  });
})();
