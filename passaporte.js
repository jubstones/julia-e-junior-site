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
         terracota: "#C6785D", vinho: "#8a3646", escuro: "#5a1d29", verde: "#4F6B4A", cinza: "#9a8f86", papel: "#fffaf2", ouro: "#D6BD83" }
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
// a foto vem do dados.js (campo foto), que é controlado por você
function ppFotoDe(p) {
  return p.foto || "";
}
function ppDados(p) {
  return {
    numero: ppNumero(p), nome: p.nome, tipo: ppTipo(p), foto: ppFotoDe(p), sexo: generoF(p) ? "F" : "M",
    // só os dias para os quais a pessoa foi convidada aparecem (os demais nem existem no passaporte)
    dias: PP.dias.filter((d) => p[d]).map((d) => ({
      chave: d, nome: PP.nomesDia[d], data: SITE.dias[d].data, faixa: SITE.dias[d].faixa,
      situacao: ppSituacao(p, d)
    }))
  };
}

// ----- visualização em tela (HTML) -----
function ppHtmlCapa(d) {
  const s = criar("section", "", "pp-pagina pp-capa");
  s.innerHTML = `<p class="pp-edicao">Julia &amp; Junior · 2028</p>${LOGO_SVG}<p class="pp-kicker">Passaporte</p><p class="pp-subtitulo">de casamento</p><h2>Julia &amp; Junior</h2><p class="pp-data"></p><p class="pp-capa-num"></p><p class="pp-capa-nome"></p><svg class="pp-chip" viewBox="0 0 60 40" aria-hidden="true"><rect x="2" y="2" width="56" height="36" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="30" cy="20" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2 20h18m20 0h18" stroke="currentColor" stroke-width="2"/></svg>`;
  s.querySelector(".pp-data").textContent = ppData();
  s.querySelector(".pp-capa-num").textContent = `Nº ${d.numero}`;
  s.querySelector(".pp-capa-nome").textContent = d.nome;
  return s;
}
// Faixa tipográfica decorativa (formato TD3, 2 x 44 caracteres, com dígitos de controle).
// Não é um documento oficial nem código de validação.
function ppDigitoMRZ(txt) {
  const pesos = [7, 3, 1];
  const valor = (c) => (c === "<" ? 0 : /\d/.test(c) ? +c : c.charCodeAt(0) - 55);
  let soma = 0;
  for (let i = 0; i < txt.length; i++) soma += valor(txt[i]) * pesos[i % 3];
  return String(soma % 10);
}
function ppFaixaLeitura(d) {
  const partes = String(d.nome || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase()
    .replace(/[^A-Z ]/g, "").trim().split(/\s+/);
  const sobrenome = partes[partes.length - 1] || "CONVIDADO";
  const nomes = partes.length > 1 ? partes.slice(0, -1).join("<") : "";
  const linha1 = `P<BRA${sobrenome}<<${nomes}`.padEnd(44, "<").slice(0, 44);
  const docno = `BR${d.numero}`.padEnd(9, "<");
  const nasc = "850615", validade = "331231", pessoal = "<".repeat(14);
  const c1 = ppDigitoMRZ(docno), c2 = ppDigitoMRZ(nasc), c3 = ppDigitoMRZ(validade), c4 = ppDigitoMRZ(pessoal);
  const composto = docno + c1 + nasc + c2 + validade + c3 + pessoal + c4;
  const linha2 = docno + c1 + "BRA" + nasc + c2 + (d.sexo || "F") + validade + c3 + pessoal + c4 + ppDigitoMRZ(composto);
  return [linha1, linha2];
}
function ppHtmlIdentidade(d) {
  const s = criar("section", "", "pp-pagina pp-identidade");
  s.innerHTML = `<p class="pp-kicker">Identificação</p><div class="pp-documento-topo">${LOGO_SVG}<div><b>Julia &amp; Junior</b><span>Passaporte de casamento</span></div><em class="pp-num-topo"></em></div><div class="pp-identidade-grade"><div class="pp-foto-col"><div class="pp-foto"></div></div><div class="pp-campos"><div class="pp-campo"><small>Número / Number</small><p class="pp-numero"></p></div><div class="pp-campo"><small>Nome / Name</small><h3 class="pp-nome"></h3></div><div class="pp-campo"><small>Categoria / Type</small><p class="pp-tipo"></p></div></div></div><div class="pp-campo pp-emissao"><small>Data do casamento / Wedding date</small><p></p></div><p class="pp-leitura" aria-hidden="true"></p><p class="pp-rodape-pag">Apresentar na entrada · a equipe confere foto e número</p><span class="pp-folio">01</span>`;
  s.querySelector(".pp-numero").textContent = d.numero;
  s.querySelector(".pp-num-topo").textContent = `Nº ${d.numero}`;
  s.querySelector(".pp-nome").textContent = d.nome;
  s.querySelector(".pp-tipo").textContent = d.tipo;
  s.querySelector(".pp-emissao p").textContent = ppData();
  const faixa = s.querySelector(".pp-leitura");
  const linhas = ppFaixaLeitura(d);
  faixa.append(document.createTextNode(linhas[0]), document.createElement("br"), document.createTextNode(linhas[1]));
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
  s.append(nota, criar("span", "02", "pp-folio"));
  return s;
}
function ppHtmlVistos(d) {
  const s = criar("section", "", "pp-pagina pp-vistos");
  const liberado = d.dias.some((dia) => dia.situacao.tipo === "ok");
  s.innerHTML = `<p class="pp-kicker">Vistos</p><div class="pp-carimbos"></div><div class="pp-equipe">Visto dos noivos<span></span><i class="pp-visto-selo ${liberado ? "" : "fora"}">Visto</i></div>`;
  const wrap = s.querySelector(".pp-carimbos");
  d.dias.forEach((dia) => {
    const ok = dia.situacao.tipo === "ok";
    const c = criar("div", "", `pp-carimbo ${ok ? "liberado" : "fora"}`);
    c.innerHTML = `<small></small><b></b>`;
    c.querySelector("small").textContent = PP.rotulo[dia.chave];
    c.querySelector("b").textContent = dia.situacao.texto;
    wrap.append(c);
  });
  s.append(criar("span", "03", "pp-folio"));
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
  const dlg = document.getElementById("passaporte");
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  corpo.querySelector(".pp-ant").onclick = () => ppIr(ppPagina - 1, "ant");
  corpo.querySelector(".pp-prox").onclick = () => ppIr(ppPagina + 1, "prox");
  corpo.querySelector(".pp-baixar").onclick = () => ppBaixar([ppPagina]);
  corpo.querySelector(".pp-baixar-todas").onclick = () => ppBaixar(PP.paginas.map((_, i) => i));
  const area = corpo.querySelector(".pp-livro-area");
  area.addEventListener("touchstart", (e) => { ppToque = e.touches[0].clientX; }, { passive: true });
  area.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - ppToque;
    if (Math.abs(dx) > 40) ppIr(ppPagina + (dx < 0 ? 1 : -1), dx < 0 ? "prox" : "ant");
  }, { passive: true });
  area.addEventListener("click", (e) => {
    if (e.target.closest("button,input,label,a")) return;
    const r = area.querySelector(".pp-livro")?.getBoundingClientRect();
    if (!r) return;
    const esquerda = e.clientX - r.left < r.width / 2;
    ppIr(ppPagina + (esquerda ? -1 : 1), esquerda ? "ant" : "prox");
  });
  corpo.querySelector(".pp-pontos").replaceChildren(...PP.paginas.map(() => document.createElement("i")));
  return corpo;
}

function ppIr(i, sentido = "") {
  const corpo = ppEstrutura();
  const paginas = corpo.querySelectorAll(".pp-pagina");
  if (!paginas.length) return;
  const nova = Math.min(Math.max(i, 0), paginas.length - 1);
  if (nova === ppPagina && paginas[nova].classList.contains("ativa")) return;
  ppPagina = nova;
  paginas.forEach((el, k) => {
    el.classList.remove("vira-prox", "vira-ant");
    el.classList.toggle("ativa", k === ppPagina);
  });
  if (sentido) {
    const atual = paginas[ppPagina];
    void atual.offsetWidth; // reinicia a animação de virar
    atual.classList.add(sentido === "prox" ? "vira-prox" : "vira-ant");
  }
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

// Ramos de folhas da moldura (desenho vetorial, sem imagem externa)
function ppRamo(lado) {
  const folhas = lado === 0
    ? [[30,40,-35,"#8a3646"],[70,90,15,"#7a7f5e"],[110,140,-20,"#8a3646"],[150,190,25,"#7a7f5e"],[60,30,50,"#a6533b"]]
    : [[60,40,35,"#8a3646"],[110,95,-10,"#7a7f5e"],[150,150,25,"#8a3646"],[120,205,-25,"#7a7f5e"],[170,240,15,"#a6533b"]];
  const ramo = lado === 0 ? "M0 0 C 60 60 120 140 200 230" : "M200 0 C 150 60 100 150 20 230";
  return `<svg viewBox="0 0 220 240" aria-hidden="true"><path d="${ramo}" fill="none" stroke="#7a7f5e" stroke-width="2.5"/>${folhas.map(([x,y,r,c]) => `<path d="M0 0 C 16 -15 38 -13 52 0 C 38 13 16 15 0 0Z" transform="translate(${x} ${y}) rotate(${r})" fill="${c}" opacity=".82"/>`).join("")}</svg>`;
}

// Área "Passaporte digital" na página do convite: um cartão por pessoa visível
function montarAreaPassaportes() {
  document.getElementById("passaportes")?.remove();
  if (!grupo) return;
  const visiveis = grupo.pessoas.filter(ppVisivel);
  if (!visiveis.length) return;
  const sec = document.createElement("section");
  sec.id = "passaportes";
  sec.innerHTML = `<div class="pp-moldura" aria-hidden="true"><span class="pp-folhas esq">${ppRamo(0)}</span><span class="pp-folhas dir">${ppRamo(1)}</span><span class="pp-praia"></span></div><div class="pp-cabecalho"><span class="pp-ornamento" aria-hidden="true">✦</span><h2 class="titulo">PASSAPORTE DIGITAL</h2><span class="pp-ornamento pp-ramo-titulo" aria-hidden="true">❦</span></div><p class="passaportes-intro">Cada convidado tem o seu. Apresente-o na entrada do evento: a equipe confere a foto e o número.</p><div class="passaportes-lista"></div>`;
  const lista = sec.querySelector(".passaportes-lista");
  visiveis.forEach((p) => {
    const b = criar("button", "", "passaporte-cartao");
    b.type = "button";
    const texto = criar("span", "", "pp-cartao-texto");
    const titulo = criar("b", `Nº ${ppNumero(p)} · ${p.nome}`);
    const sub = criar("small", ppResumoPresenca(p));
    const cta = criar("span", "Abrir passaporte", "pp-cta");
    texto.append(criar("span", "Passaporte de casamento", "pp-cartao-rotulo"), titulo, sub, cta);
    const mini = criar("span", "", "pp-mini");
    mini.setAttribute("aria-hidden", "true");
    mini.innerHTML = LOGO_SVG;
    const seta = criar("span", "›", "seta");
    seta.setAttribute("aria-hidden", "true");
    b.append(mini, texto, seta);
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
  ctx.font = `500 22px ${PP.fonte}`;
  const w = Math.min(340, ctx.measureText(txt.toUpperCase()).width + 40);
  ctx.translate(xDir - w / 2, yc); ctx.rotate(-.06);
  ppRetangulo(ctx, -w / 2, -32, w, 64, 2);
  ctx.strokeStyle = cor; ctx.lineWidth = 3; ctx.stroke();
  ppTexto(ctx, txt.toUpperCase(), 0, 0, 22, cor, { estilo: "500" });
  ctx.restore();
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
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, "#32101b"); g.addColorStop(.08, PP.cor.escuro); g.addColorStop(.5, PP.cor.burgundy); g.addColorStop(1, "#52202e");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Textura de couro determinística, sem imagem externa.
  ctx.fillStyle = "rgba(246,239,229,.055)";
  for (let y = 0; y < H; y += 5) for (let x = 0; x < W; x += 5) ctx.fillRect(x + (y % 7), y, 1, 2);
  ctx.strokeStyle = PP.cor.ouro; ctx.lineWidth = 1.5;
  ppRetangulo(ctx, 45, 36, W - 81, H - 72, 10); ctx.stroke();
  ctx.globalAlpha = .4; ppRetangulo(ctx, 56, 47, W - 103, H - 94, 8); ctx.stroke(); ctx.globalAlpha = 1;
  ppTexto(ctx, "JULIA & JUNIOR · 2028", W / 2, 125, 21, PP.cor.ouro, { espaco: "4px" });
  ppLogo(ctx, W / 2, 230, 225, PP.cor.ouro);
  ppTexto(ctx, "PASSAPORTE", W / 2, 500, 60, PP.cor.ouro, { estilo: "500", espaco: "9px" });
  ppTexto(ctx, "DE CASAMENTO", W / 2, 554, 23, PP.cor.ouro, { espaco: "7px" });
  ppTexto(ctx, "Julia & Junior", W / 2, 700, 76, PP.cor.ouro, { estilo: "italic" });
  ppTexto(ctx, ppData(), W / 2, 778, 32, PP.cor.ouro);
  ppTexto(ctx, `Nº ${d.numero}`, W / 2, 1020, 32, PP.cor.ouro, { espaco: "4px" });
  ppParagrafo(ctx, d.nome, W / 2, 1080, 700, 38, 36, PP.cor.ouro);
  ctx.strokeStyle = PP.cor.ouro; ctx.lineWidth = 2;
  ppRetangulo(ctx, W / 2 - 40, 1180, 80, 50, 4); ctx.stroke();
  ctx.beginPath(); ctx.arc(W / 2, 1205, 14, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W / 2 - 40, 1205); ctx.lineTo(W / 2 - 14, 1205); ctx.moveTo(W / 2 + 14, 1205); ctx.lineTo(W / 2 + 40, 1205); ctx.stroke();
}
function ppCanvasPapel(ctx, W, H, titulo, folio) {
  ctx.fillStyle = PP.cor.ivory; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.strokeStyle = "rgba(135,146,122,.12)"; ctx.lineWidth = 1;
  for (let r = 18; r < 1800; r += 25) {
    ctx.beginPath(); ctx.ellipse(W * .8, H * .4, r, r * .7, -.3, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(135,146,122,.4)"; ctx.lineWidth = 1; ctx.strokeRect(27, 27, W - 54, H - 54);
  const sombra = ctx.createLinearGradient(0, 0, 55, 0); sombra.addColorStop(0, "rgba(50,30,41,.18)"); sombra.addColorStop(1, "rgba(50,30,41,0)");
  ctx.fillStyle = sombra; ctx.fillRect(0, 0, 55, H);
  ppTexto(ctx, titulo, W / 2, 90, 24, PP.cor.rust, { espaco: "6px" });
  ctx.strokeStyle = "rgba(166,83,59,.35)"; ctx.beginPath(); ctx.moveTo(72, 125); ctx.lineTo(W - 72, 125); ctx.stroke();
  ppTexto(ctx, folio, W - 55, H - 48, 20, PP.cor.rust);
}
function ppCanvasIdentidade(ctx, d, foto, W, H) {
  ppCanvasPapel(ctx, W, H, "IDENTIFICAÇÃO", "01");
  ppLogo(ctx, 117, 178, 90, PP.cor.burgundy);
  ppTexto(ctx, "Julia & Junior", 190, 205, 40, PP.cor.burgundy, { estilo: "500", alinhar: "left" });
  ppTexto(ctx, "PASSAPORTE DE CASAMENTO", 190, 250, 19, PP.cor.rust, { alinhar: "left", espaco: "3px" });
  ppFoto(ctx, foto, d.nome, 72, 325, 270, 360);
  const campo = (rotulo, y) => {
    ppTexto(ctx, rotulo, 380, y, 18, PP.cor.rust, { alinhar: "left", espaco: "2px" });
    ctx.strokeStyle = "rgba(96,59,53,.2)"; ctx.lineWidth = 1;
  };
  campo("NÚMERO / NUMBER", 337);
  ppTexto(ctx, d.numero, 380, 393, 50, PP.cor.burgundy, { estilo: "500", alinhar: "left", espaco: "3px" });
  ctx.beginPath(); ctx.moveTo(380, 435); ctx.lineTo(828, 435); ctx.stroke();
  campo("NOME / NAME", 467);
  // Ajusta só a tipografia para acomodar nomes compridos, sem cortar os dados.
  let tam = 42;
  while (tam > 22) {
    ctx.font = `500 ${tam}px ${PP.fonte}`;
    if (ctx.measureText(d.nome).width <= 448 * 2.6) break;
    tam -= 2;
  }
  const yNome = ppParagrafo(ctx, d.nome, 380, 512, 448, tam * 1.12, tam, PP.cor.navy, { estilo: "500", alinhar: "left" });
  const yTipo = Math.max(622, yNome + 55);
  campo("CATEGORIA / TYPE", yTipo);
  ppTexto(ctx, d.tipo, 380, yTipo + 40, 32, PP.cor.navy, { alinhar: "left" });
  ppTexto(ctx, "DATA DO CASAMENTO / WEDDING DATE", 72, 780, 18, PP.cor.rust, { alinhar: "left", espaco: "2px" });
  ppTexto(ctx, ppData(), 72, 830, 32, PP.cor.navy, { alinhar: "left" });
  ctx.strokeStyle = "rgba(96,59,53,.3)"; ctx.beginPath(); ctx.moveTo(72, 875); ctx.lineTo(828, 875); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(72, 1030); ctx.lineTo(828, 1030); ctx.moveTo(72, 1140); ctx.lineTo(828, 1140); ctx.stroke();
  ctx.save(); ctx.font = "25px monospace"; ctx.fillStyle = "#603b35"; ctx.textAlign = "left";
  ppFaixaLeitura(d).forEach((linha, i) => ctx.fillText(linha, 72, 1073 + i * 42)); ctx.restore();
  ppTexto(ctx, "Apresentar na entrada · a equipe confere foto e número", W / 2, H - 90, 21, "#65594e");
}
function ppCanvasDias(ctx, d, W, H, p) {
  ppCanvasPapel(ctx, W, H, "DIAS E PRESENÇA", "02");
  d.dias.forEach((dia, i) => {
    const y = 200 + i * 265;
    ppRetangulo(ctx, 70, y, W - 140, 225, 2);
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
  ppCanvasPapel(ctx, W, H, "VISTOS", "03");
  d.dias.forEach((dia, i) => {
    const ok = dia.situacao.tipo === "ok";
    const cx = W / 2 + (i - (d.dias.length - 1) / 2) * 225, cy = 400;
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
  ppRetangulo(ctx, 70, 600, W - 140, 400, 2);
  ctx.strokeStyle = PP.cor.sage; ctx.setLineDash([10, 8]); ctx.lineWidth = 2.5; ctx.stroke(); ctx.setLineDash([]);
  ppTexto(ctx, "VISTO DOS NOIVOS", W / 2, 670, 26, PP.cor.navy, { espaco: "6px" });
  ctx.strokeStyle = PP.cor.sage; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(150, 840); ctx.lineTo(560, 840); ctx.moveTo(150, 920); ctx.lineTo(560, 920); ctx.stroke();
  const liberado = d.dias.some((dia) => dia.situacao.tipo === "ok");
  ctx.save(); ctx.translate(720, 880); ctx.rotate(-0.16); ctx.globalAlpha = liberado ? 0.9 : 0.35;
  ctx.strokeStyle = liberado ? PP.cor.burgundy : PP.cor.cinza; ctx.lineWidth = 5;
  ppRetangulo(ctx, -110, -44, 220, 88, 6); ctx.stroke();
  ppTexto(ctx, "VISTO", 0, 0, 46, liberado ? PP.cor.burgundy : PP.cor.cinza, { estilo: "500", espaco: "6px" });
  ctx.restore();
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
