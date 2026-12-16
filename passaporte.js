// ===== PASSAPORTE DIGITAL: um por convidado (foto, número, dias e presença) =====
// Só LÊ o que já existe: grupo.pessoas (dados.js, publicado no Firestore) e progresso
// (RSVP e aceite dos padrinhos, também do Firestore). Não grava nada.
// Padrinhos só veem o próprio passaporte depois de aceitar (surpresa do cortejo).

const PP = {
  marca: "Julia & Junior | 2028",
  fonte: '"EB Garamond", Garamond, Georgia, serif',
  dias: ["sexta", "sabado", "domingo"],
  nomesDia: { sexta: "Sexta-feira", sabado: "Sábado", domingo: "Domingo" },
  curto: { sexta: "sexta", sabado: "sábado", domingo: "domingo" },
  rotulo: { sexta: "SEXTA", sabado: "SÁBADO", domingo: "DOMINGO" },
  paginas: ["Capa", "Identificação", "Dias e presença", "Vistos"],
  arquivos: ["capa", "identificacao", "dias", "vistos"],
  largura: 900, altura: 1280, escala: 3, // PNG final: 2700 x 3840 px
  cor: { burgundy: "#762B3A", ivory: "#F6EFE5", navy: "#263F53", sage: "#87927A", rust: "#A6533B",
         terracota: "#C6785D", vinho: "#8a3646", escuro: "#5a1d29", verde: "#4F6B4A", cinza: "#9a8f86", papel: "#fffaf2" }
};
const PP_LOGO = {
  caminho: "M2 112V68a66 66 0 0 1 132 0v44",
  raios: "M68 16v30M49 20l11 29M32 30l23 25M20 46l30 16M18 68h30M24 88l24-11M87 20L76 49M104 30L81 55M116 46L86 62M118 68H88M112 88L88 77",
  gota: "M68 48q2 19 17 22-15 3-17 44-2-41-17-44 15-3 17-22z"
};

let ppPessoas = [], ppIndice = 0, ppPagina = 0, ppToque = 0;
const ppImagens = new Map();

// ----- regras (leitura) -----
function ppNumero(p) {
  const n = String(p.numero ?? "").replace(/\D/g, "");
  return n ? n.padStart(3, "0") : "—";
}
function ppTipo(p) {
  if (p.padrinho) return generoF(p) ? "Madrinha" : "Padrinho";
  return generoF(p) ? "Convidada" : "Convidado";
}
// padrinhos: só depois do aceite (cada pessoa do convite tem o seu aceite)
function ppVisivel(p) {
  return !p.padrinho || !!(progresso && progresso.cortejo && progresso.cortejo[p.nome]?.aceitouEm);
}
function ppOpcao(p) {
  return (progresso && progresso.rsvp && progresso.rsvp[p.nome]?.opcao) || null;
}
// autorização (dados.js) x resposta do RSVP (Firestore)
function ppSituacao(p, d) {
  if (!p[d]) return { texto: "Sem autorização", tipo: "sem" };
  const op = ppOpcao(p);
  if (!op) return { texto: "Aguardando resposta", tipo: "pendente" };
  if (op === "nao") return { texto: "Não comparecerá", tipo: "nao" };
  if (op === "tres" || (op === "sabado" && d === "sabado")) return { texto: "Confirmado", tipo: "ok" };
  return { texto: "Não confirmado", tipo: "nao" };
}
function ppResumoPresenca(p) {
  const ok = PP.dias.filter((d) => ppSituacao(p, d).tipo === "ok");
  if (!ok.length) return ppOpcao(p) === "nao" ? "Não comparecerá" : "Presença ainda não confirmada";
  if (ok.length === 3) return "Confirmado: os três dias";
  return "Confirmado: " + ok.map((d) => PP.curto[d]).join(", ");
}
function ppIniciais(nome) {
  return String(nome || "?").trim().split(/\s+/).slice(0, 2).map((s) => s[0]).join("").toUpperCase();
}
function ppData() {
  return DATA_CASAMENTO.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
}
function ppDados(p) {
  return {
    numero: ppNumero(p), nome: p.nome, tipo: ppTipo(p), foto: p.foto || "",
    dias: PP.dias.map((d) => ({
      chave: d, nome: PP.nomesDia[d], data: SITE.dias[d].data, faixa: SITE.dias[d].faixa,
      situacao: ppSituacao(p, d)
    }))
  };
}

// ----- visualização em tela (HTML) -----
function ppHtmlCapa(d) {
  const s = criar("section", "", "pp-pagina pp-capa");
  s.innerHTML = `${LOGO_SVG}<p class="pp-kicker">Passaporte digital</p><h2>Julia &amp; Junior</h2><p class="pp-data"></p><p class="pp-capa-num"></p><p class="pp-capa-nome"></p>`;
  s.querySelector(".pp-data").textContent = ppData();
  s.querySelector(".pp-capa-num").textContent = `Nº ${d.numero}`;
  s.querySelector(".pp-capa-nome").textContent = d.nome;
  return s;
}
function ppHtmlIdentidade(d) {
  const s = criar("section", "", "pp-pagina pp-identidade");
  s.innerHTML = `<p class="pp-kicker">Identificação</p><div class="pp-foto"></div><p class="pp-numero"></p><h3 class="pp-nome"></h3><p class="pp-tipo"></p><p class="pp-rodape-pag">Apresentar na entrada · a equipe confere foto e número</p>`;
  s.querySelector(".pp-numero").textContent = `Nº ${d.numero}`;
  s.querySelector(".pp-nome").textContent = d.nome;
  s.querySelector(".pp-tipo").textContent = d.tipo;
  const area = s.querySelector(".pp-foto");
  const semFoto = () => { area.textContent = ppIniciais(d.nome); area.classList.add("sem-foto"); };
  if (!d.foto) semFoto();
  else {
    const img = new Image();
    img.alt = `Foto de ${d.nome}`;
    img.onerror = () => { img.remove(); semFoto(); };
    img.src = d.foto;
    area.append(img);
  }
  return s;
}
function ppHtmlDias(d, p) {
  const s = criar("section", "", "pp-pagina pp-dias");
  s.innerHTML = `<p class="pp-kicker">Dias e presença</p>`;
  d.dias.forEach((dia) => {
    const linha = criar("div", "", "pp-dia");
    linha.innerHTML = `<div><h4></h4><p></p></div><span class="pp-status"></span>`;
    linha.querySelector("h4").textContent = dia.nome;
    linha.querySelector("p").textContent = `${dia.data} · ${dia.faixa}`;
    const st = linha.querySelector(".pp-status");
    st.textContent = dia.situacao.texto;
    st.classList.add(dia.situacao.tipo);
    s.append(linha);
  });
  const nota = criar("p", "", "pp-nota");
  nota.textContent = ppOpcao(p) ? "Resposta registrada no RSVP." : "Presença ainda não confirmada no RSVP.";
  s.append(nota);
  return s;
}
function ppHtmlVistos(d) {
  const s = criar("section", "", "pp-pagina pp-vistos");
  s.innerHTML = `<p class="pp-kicker">Vistos</p><div class="pp-carimbos"></div><div class="pp-equipe">Visto da equipe<span></span></div>`;
  const wrap = s.querySelector(".pp-carimbos");
  d.dias.forEach((dia) => {
    const ok = dia.situacao.tipo === "ok";
    const c = criar("div", "", `pp-carimbo ${ok ? "liberado" : "fora"}`);
    c.innerHTML = `<small></small><b></b>`;
    c.querySelector("small").textContent = PP.rotulo[dia.chave];
    c.querySelector("b").textContent = dia.situacao.texto;
    wrap.append(c);
  });
  return s;
}
function ppMontarLivro(p) {
  const d = ppDados(p);
  const livro = criar("div", "", "pp-livro");
  livro.append(ppHtmlCapa(d), ppHtmlIdentidade(d), ppHtmlDias(d, p), ppHtmlVistos(d));
  return livro;
}

// ----- janela do passaporte -----
function ppEstrutura() {
  const corpo = document.getElementById("passaporte-corpo");
  if (corpo.dataset.pronto) return corpo;
  corpo.dataset.pronto = "1";
  corpo.innerHTML = `
    <div class="pp-topo"><span>Passaporte digital</span><button type="button" class="pp-fechar" aria-label="Fechar">×</button></div>
    <div class="pp-tabs"></div>
    <div class="pp-livro-area"></div>
    <div class="pp-nav">
      <button type="button" class="pp-ant" aria-label="Página anterior">‹</button>
      <span class="pp-pos"></span>
      <button type="button" class="pp-prox" aria-label="Próxima página">›</button>
    </div>
    <div class="pp-pontos"></div>
    <div class="pp-acoes">
      <button type="button" class="pp-baixar">Baixar esta página (PNG)</button>
      <button type="button" class="pp-baixar-todas">Baixar todas (PNG)</button>
    </div>
    <p class="pp-aviso" role="status"></p>`;
  corpo.querySelector(".pp-fechar").onclick = () => document.getElementById("passaporte").close();
  corpo.querySelector(".pp-ant").onclick = () => ppIr(ppPagina - 1);
  corpo.querySelector(".pp-prox").onclick = () => ppIr(ppPagina + 1);
  corpo.querySelector(".pp-baixar").onclick = () => ppBaixar([ppPagina]);
  corpo.querySelector(".pp-baixar-todas").onclick = () => ppBaixar(PP.paginas.map((_, i) => i));
  const area = corpo.querySelector(".pp-livro-area");
  area.addEventListener("touchstart", (e) => { ppToque = e.touches[0].clientX; }, { passive: true });
  area.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - ppToque;
    if (Math.abs(dx) > 40) ppIr(ppPagina + (dx < 0 ? 1 : -1));
  }, { passive: true });
  corpo.querySelector(".pp-pontos").replaceChildren(...PP.paginas.map(() => document.createElement("i")));
  return corpo;
}

function ppIr(i) {
  const corpo = ppEstrutura();
  const paginas = corpo.querySelectorAll(".pp-pagina");
  if (!paginas.length) return;
  ppPagina = Math.min(Math.max(i, 0), paginas.length - 1);
  paginas.forEach((el, k) => el.classList.toggle("ativa", k === ppPagina));
  corpo.querySelector(".pp-pos").textContent = `${ppPagina + 1} de ${paginas.length} · ${PP.paginas[ppPagina]}`;
  corpo.querySelector(".pp-ant").disabled = ppPagina === 0;
  corpo.querySelector(".pp-prox").disabled = ppPagina === paginas.length - 1;
  corpo.querySelectorAll(".pp-pontos i").forEach((el, k) => el.classList.toggle("ativa", k === ppPagina));
}

function ppMontar() {
  const corpo = ppEstrutura();
  const p = ppPessoas[ppIndice];
  const tabs = corpo.querySelector(".pp-tabs");
  tabs.hidden = ppPessoas.length < 2;
  tabs.replaceChildren(...ppPessoas.map((q, i) => {
    const b = criar("button", `Nº ${ppNumero(q)} · ${q.nome}`, i === ppIndice ? "pp-tab ativa" : "pp-tab");
    b.type = "button";
    b.setAttribute("aria-pressed", String(i === ppIndice));
    b.onclick = () => { ppIndice = i; ppPagina = 0; ppMontar(); };
    return b;
  }));
  corpo.querySelector(".pp-livro-area").replaceChildren(ppMontarLivro(p));
  corpo.querySelector(".pp-aviso").textContent = "";
  ppIr(ppPagina);
}

// Abre o passaporte de uma pessoa do convite (também usado logo após o aceite do cortejo)
function abrirPassaporte(pessoa) {
  if (!grupo) return;
  const visiveis = grupo.pessoas.filter(ppVisivel);
  if (!visiveis.length) return;
  ppPessoas = visiveis;
  ppIndice = Math.max(0, visiveis.indexOf(pessoa));
  ppPagina = 0;
  ppMontar();
  const dlg = document.getElementById("passaporte");
  if (!dlg.open) dlg.showModal();
}
window.passaporteSurpresa = abrirPassaporte;

// Área "Passaporte digital" na página do convite: um cartão por pessoa visível
function montarAreaPassaportes() {
  document.getElementById("passaportes")?.remove();
  if (!grupo) return;
  const visiveis = grupo.pessoas.filter(ppVisivel);
  if (!visiveis.length) return;
  const sec = document.createElement("section");
  sec.id = "passaportes";
  sec.innerHTML = `<h2 class="titulo">PASSAPORTE DIGITAL</h2><p class="passaportes-intro">Cada convidado tem o seu. Apresente-o na entrada do evento: a equipe confere a foto e o número.</p><div class="passaportes-lista"></div>`;
  const lista = sec.querySelector(".passaportes-lista");
  visiveis.forEach((p) => {
    const b = criar("button", "", "passaporte-cartao");
    b.type = "button";
    const texto = criar("span", "", "pp-cartao-texto");
    const titulo = criar("b", `Nº ${ppNumero(p)} · ${p.nome}`);
    const sub = criar("small", ppResumoPresenca(p));
    texto.append(titulo, sub);
    b.append(texto, criar("span", "▸", "seta"));
    b.onclick = () => abrirPassaporte(p);
    lista.append(b);
  });
  document.getElementById("mural").before(sec);
}

// ----- PNG em alta resolução (desenhado no canvas, sem bibliotecas) -----
function ppCarregarFoto(src) {
  if (!src) return Promise.resolve(null);
  if (!ppImagens.has(src)) {
    ppImagens.set(src, new Promise((ok) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ok(null);
      i.src = src;
    }));
  }
  return ppImagens.get(src);
}
function ppTexto(ctx, txt, x, y, tam, cor, opcoes = {}) {
  ctx.save();
  ctx.fillStyle = cor;
  ctx.font = `${opcoes.estilo || "400"} ${tam}px ${PP.fonte}`;
  ctx.textAlign = opcoes.alinhar || "center";
  ctx.textBaseline = "middle";
  if ("letterSpacing" in ctx) ctx.letterSpacing = opcoes.espaco || "0px";
  ctx.fillText(txt, x, y);
  ctx.restore();
}
// quebra o texto em linhas e devolve a posição final
function ppParagrafo(ctx, txt, x, y, larg, linha, tam, cor, opcoes = {}) {
  const palavras = String(txt).split(" ");
  let atual = "", yy = y;
  const lista = [];
  ctx.font = `${opcoes.estilo || "400"} ${tam}px ${PP.fonte}`;
  for (const w of palavras) {
    const t = atual ? atual + " " + w : w;
    if (ctx.measureText(t).width > larg && atual) { lista.push(atual); atual = w; }
    else atual = t;
  }
  if (atual) lista.push(atual);
  lista.forEach((l, i) => ppTexto(ctx, l, x, yy + i * linha, tam, cor, opcoes));
  return yy + (lista.length - 1) * linha;
}
function ppRetangulo(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function ppPilula(ctx, txt, xDir, yc, cor) {
  ctx.save();
  ctx.font = `400 26px ${PP.fonte}`;
  const w = ctx.measureText(txt).width + 44;
  ppRetangulo(ctx, xDir - w, yc - 24, w, 48, 24);
  ctx.fillStyle = cor; ctx.fill();
  ctx.restore();
  ppTexto(ctx, txt, xDir - w / 2, yc, 26, PP.cor.ivory);
}
function ppMarcaDagua(ctx, W, H, cor) {
  ctx.save();
  ctx.fillStyle = cor;
  ctx.globalAlpha = 0.085;
  ctx.font = `italic 400 34px ${PP.fonte}`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  let linha = 0;
  for (let y = -40; y < H + 120; y += 150, linha++) {
    for (let x = (linha % 2) * -200; x < W + 200; x += 400) {
      ctx.save();
      ctx.translate(x + 200, y);
      ctx.rotate(-Math.PI / 8);
      ctx.fillText(PP.marca, 0, 0);
      ctx.restore();
    }
  }
  ctx.restore();
}
function ppLogo(ctx, cx, y, w, cor) {
  const k = w / 136;
  ctx.save();
  ctx.translate(cx - w / 2, y);
  ctx.scale(k, k);
  ctx.strokeStyle = cor; ctx.fillStyle = cor; ctx.lineCap = "round";
  ctx.lineWidth = 2; ctx.stroke(new Path2D(PP_LOGO.caminho));
  ctx.lineWidth = 1.6; ctx.stroke(new Path2D(PP_LOGO.raios));
  ctx.fill(new Path2D(PP_LOGO.gota));
  ctx.restore();
}
function ppFoto(ctx, foto, nome, x, y, w, h) {
  ctx.fillStyle = PP.cor.papel;
  ctx.fillRect(x, y, w, h);
  if (foto) {
    const r = Math.max(w / foto.naturalWidth, h / foto.naturalHeight);
    const iw = foto.naturalWidth * r, ih = foto.naturalHeight * r;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(foto, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    ctx.restore();
  } else {
    ctx.fillStyle = PP.cor.burgundy;
    ctx.fillRect(x, y, w, h);
    ppTexto(ctx, ppIniciais(nome), x + w / 2, y + h / 2, h * 0.3, PP.cor.ivory);
  }
  ctx.strokeStyle = PP.cor.burgundy; ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
}
const PP_COR_STATUS = { ok: PP.cor.verde, pendente: PP.cor.rust, nao: PP.cor.burgundy, sem: PP.cor.cinza };

function ppCanvasCapa(ctx, d, W, H) {
  const g = ctx.createRadialGradient(W / 2, 0, 60, W / 2, 0, H);
  g.addColorStop(0, PP.cor.vinho); g.addColorStop(0.55, PP.cor.burgundy); g.addColorStop(1, PP.cor.escuro);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ppMarcaDagua(ctx, W, H, PP.cor.ivory);
  ctx.strokeStyle = "rgba(246,239,229,.55)"; ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ppLogo(ctx, W / 2, 170, 190, PP.cor.ivory);
  ppTexto(ctx, "PASSAPORTE DIGITAL", W / 2, 440, 26, PP.cor.ivory, { espaco: "8px" });
  ppTexto(ctx, "Julia & Junior", W / 2, 570, 104, PP.cor.ivory, { estilo: "italic" });
  ctx.strokeStyle = "rgba(246,239,229,.6)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(280, 625); ctx.lineTo(400, 625); ctx.moveTo(500, 625); ctx.lineTo(620, 625); ctx.stroke();
  ppTexto(ctx, "✦", W / 2, 625, 26, PP.cor.ivory);
  ppTexto(ctx, ppData(), W / 2, 690, 34, PP.cor.ivory);
  ppTexto(ctx, "NÚMERO", W / 2, 930, 24, PP.cor.ivory, { espaco: "8px" });
  ppTexto(ctx, `Nº ${d.numero}`, W / 2, 1040, 130, PP.cor.ivory, { estilo: "500" });
  ppParagrafo(ctx, d.nome, W / 2, 1130, 760, 56, 48, PP.cor.ivory, { estilo: "italic" });
  ppTexto(ctx, d.tipo.toUpperCase(), W / 2, 1200, 24, PP.cor.ivory, { espaco: "6px" });
}
function ppCanvasIdentidade(ctx, d, foto, W, H) {
  ctx.fillStyle = PP.cor.ivory; ctx.fillRect(0, 0, W, H);
  ppMarcaDagua(ctx, W, H, PP.cor.burgundy);
  ppTexto(ctx, "IDENTIFICAÇÃO", W / 2, 110, 26, PP.cor.rust, { espaco: "8px" });
  ctx.strokeStyle = PP.cor.sage; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(260, 140); ctx.lineTo(640, 140); ctx.stroke();
  ppFoto(ctx, foto, d.nome, 250, 180, 400, 500);
  ppTexto(ctx, "NÚMERO DE IDENTIFICAÇÃO", W / 2, 745, 22, PP.cor.sage, { espaco: "5px" });
  ppTexto(ctx, `Nº ${d.numero}`, W / 2, 835, 124, PP.cor.burgundy, { estilo: "500" });
  const y = ppParagrafo(ctx, d.nome, W / 2, 940, 800, 70, 60, PP.cor.navy, { estilo: "italic" });
  ctx.font = `400 26px ${PP.fonte}`;
  const w = ctx.measureText(d.tipo.toUpperCase()).width + 60;
  ppRetangulo(ctx, W / 2 - w / 2, y + 60, w, 50, 25);
  ctx.fillStyle = PP.cor.burgundy; ctx.fill();
  ppTexto(ctx, d.tipo.toUpperCase(), W / 2, y + 85, 26, PP.cor.ivory, { espaco: "5px" });
  ppTexto(ctx, "Apresentar na entrada · a equipe confere foto e número", W / 2, H - 80, 26, PP.cor.sage);
}
function ppCanvasDias(ctx, d, W, H, p) {
  ctx.fillStyle = PP.cor.ivory; ctx.fillRect(0, 0, W, H);
  ppMarcaDagua(ctx, W, H, PP.cor.burgundy);
  ppTexto(ctx, "DIAS E PRESENÇA", W / 2, 110, 26, PP.cor.rust, { espaco: "8px" });
  ctx.strokeStyle = PP.cor.sage; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(260, 140); ctx.lineTo(640, 140); ctx.stroke();
  d.dias.forEach((dia, i) => {
    const y = 200 + i * 265;
    ppRetangulo(ctx, 70, y, W - 140, 225, 26);
    ctx.fillStyle = PP.cor.papel; ctx.fill();
    ctx.strokeStyle = "rgba(135,146,122,.7)"; ctx.lineWidth = 2; ctx.stroke();
    ppTexto(ctx, dia.nome, 115, y + 75, 50, PP.cor.burgundy, { estilo: "italic", alinhar: "left" });
    ppTexto(ctx, dia.data, 115, y + 130, 26, PP.cor.navy, { alinhar: "left" });
    ppTexto(ctx, dia.faixa, 115, y + 170, 24, PP.cor.sage, { alinhar: "left" });
    ppPilula(ctx, dia.situacao.texto, W - 110, y + 112, PP_COR_STATUS[dia.situacao.tipo]);
  });
  ppParagrafo(ctx, ppResumoPresenca(p), W / 2, H - 170, 760, 40, 28, PP.cor.navy, { estilo: "italic" });
  ppTexto(ctx, "Resposta registrada no RSVP", W / 2, H - 120, 22, PP.cor.sage);
}
function ppCanvasVistos(ctx, d, W, H) {
  ctx.fillStyle = PP.cor.ivory; ctx.fillRect(0, 0, W, H);
  ppMarcaDagua(ctx, W, H, PP.cor.burgundy);
  ppTexto(ctx, "VISTOS", W / 2, 110, 26, PP.cor.rust, { espaco: "8px" });
  ctx.strokeStyle = PP.cor.sage; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(260, 140); ctx.lineTo(640, 140); ctx.stroke();
  d.dias.forEach((dia, i) => {
    const ok = dia.situacao.tipo === "ok";
    const cx = 225 + i * 225, cy = 400;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i - 1) * 0.1 - 0.06);
    ctx.globalAlpha = ok ? 0.9 : 0.4;
    const cor = ok ? PP.cor.burgundy : PP.cor.cinza;
    ctx.strokeStyle = cor; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 0, 100, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(0, 0, 84, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    ppTexto(ctx, PP.rotulo[dia.chave], cx, cy - 46, 22, cor, { espaco: "3px" });
    ppParagrafo(ctx, dia.situacao.texto.toUpperCase(), cx, cy + 4, 150, 30, 24, cor, { estilo: "500" });
  });
  ppRetangulo(ctx, 70, 600, W - 140, 400, 26);
  ctx.strokeStyle = PP.cor.sage; ctx.setLineDash([10, 8]); ctx.lineWidth = 2.5; ctx.stroke(); ctx.setLineDash([]);
  ppTexto(ctx, "VISTO DA EQUIPE", W / 2, 670, 26, PP.cor.navy, { espaco: "6px" });
  ctx.strokeStyle = PP.cor.sage; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(150, 840); ctx.lineTo(750, 840); ctx.moveTo(150, 920); ctx.lineTo(750, 920); ctx.stroke();
  ppTexto(ctx, "Assinatura", 150, 870, 20, PP.cor.sage, { alinhar: "left" });
  ppTexto(ctx, "Data e horário", 150, 950, 20, PP.cor.sage, { alinhar: "left" });
  ppTexto(ctx, PP.marca, W / 2, H - 80, 24, PP.cor.sage, { estilo: "italic" });
}

async function ppBaixar(indices) {
  const aviso = document.querySelector("#passaporte-corpo .pp-aviso");
  const p = ppPessoas[ppIndice];
  const d = ppDados(p);
  aviso.textContent = "Preparando a imagem em alta resolução…";
  try {
    await document.fonts.ready;
    const foto = await ppCarregarFoto(d.foto);
    for (const i of indices) {
      const canvas = document.createElement("canvas");
      canvas.width = PP.largura * PP.escala;
      canvas.height = PP.altura * PP.escala;
      const ctx = canvas.getContext("2d");
      ctx.setTransform(PP.escala, 0, 0, PP.escala, 0, 0);
      const W = PP.largura, H = PP.altura;
      if (i === 0) ppCanvasCapa(ctx, d, W, H);
      else if (i === 1) ppCanvasIdentidade(ctx, d, foto, W, H);
      else if (i === 2) ppCanvasDias(ctx, d, W, H, p);
      else ppCanvasVistos(ctx, d, W, H);
      const blob = await new Promise((ok, falha) =>
        canvas.toBlob((b) => (b ? ok(b) : falha(new Error("sem imagem"))), "image/png"));
      ppSalvar(blob, `passaporte-${d.numero}-${PP.arquivos[i]}.png`);
      if (indices.length > 1) await new Promise((r) => setTimeout(r, 450));
    }
    aviso.textContent = "Imagem pronta. Se não baixar sozinha, toque e segure para salvar.";
  } catch (erro) {
    console.error(erro);
    aviso.textContent = "Não foi possível gerar a imagem agora. Tente de novo.";
  }
}
function ppSalvar(blob, nome) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
