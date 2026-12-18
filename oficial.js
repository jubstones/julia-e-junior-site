// Armazenamento à prova de falhas: se o navegador bloquear o localStorage (aba privada,
// navegador embutido de apps etc.), guarda em memória e o site continua funcionando.
const LS = (() => {
  const mem = {};
  return {
    getItem: (k) => { try { const v = localStorage.getItem(k); if (v !== null) return v; } catch {} return k in mem ? mem[k] : null; },
    setItem: (k, v) => { mem[k] = String(v); try { localStorage.setItem(k, v); } catch {} }
  };
})();
function lerJson(chave, padrao) { try { return JSON.parse(LS.getItem(chave) || "null") ?? padrao; } catch { return padrao; } }
const ICONES = {
  sol:'<path d="M6 22h20M10 22a6 6 0 0 1 12 0M16 7v4M6 12l3 3M26 12l-3 3M4 27h24"/>',
  talher:'<path d="M9 4v24M5 4v7a4 4 0 0 0 8 0V4M23 28V16M23 16c-7 0-6-12 0-12s7 12 0 12"/>',
  onda:'<path d="M3 17q4-5 7 0t6 0 6 0 7 0M3 24q4-5 7 0t6 0 6 0 7 0M9 12l7-7 7 7"/>',
  arvore:'<path d="M16 29V16M11 23h10M9 21c-7 0-6-9 0-9-1-11 15-11 14 0 6 0 7 9 0 9z"/>',
  aliancas:'<circle cx="11" cy="19" r="8"/><circle cx="21" cy="19" r="8"/><path d="M8 7h6l-3 4z"/>',
  jantar:'<path d="M3 24h26M6 24a10 10 0 0 1 20 0M16 14v-4M13 9h6"/>',
  musica:'<path d="M12 24V7l14-3v17"/><circle cx="8" cy="24" r="4"/><circle cx="22" cy="21" r="4"/>',
  brilho:'<path d="M14 5q2 10 11 12-9 2-11 12-2-10-11-12 9-2 11-12zM25 3v8M21 7h8"/>',
  livro:'<path d="M16 8Q10 3 3 6v19q7-3 13 2 6-5 13-2V6q-7-3-13 2v19"/>',
  cama:'<path d="M4 7v20M28 14v13M4 22h24M4 16h24M8 16v-5h16v5"/>',
  local:'<path d="M16 29S6 18 6 12a10 10 0 0 1 20 0c0 6-10 17-10 17z"/><circle cx="16" cy="12" r="4"/>',
  cabide:'<path d="M12 9a4 4 0 1 1 4 4v4l13 9H3l13-9"/>',
  duvida:'<circle cx="16" cy="16" r="13"/><path d="M12 12c0-6 10-5 8 1-1 2-4 2-4 6M16 23v1"/>',
  agenda:'<path d="M4 7h24v21H4zM4 13h24M10 3v7M22 3v7M9 18h2M15 18h2M21 18h2M9 23h2M15 23h2"/>',
  cadeado:'<path d="M6 14h20v15H6zM10 14V9a6 6 0 0 1 12 0v5M16 20v4"/>'
};
const icone = (n) => `<svg class="ic" viewBox="0 0 32 32" aria-hidden="true">${ICONES[n]}</svg>`;
// ramo decorativo (usado ao lado dos textos de "ainda vazio" do mural e da playlist)
const RAMO = `<svg class="ramo" viewBox="0 0 48 16" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M2 8h40"/><path d="M8 8c3-4 6-4 8 0M16 8c3-4 6-4 8 0M24 8c3-4 6-4 8 0M32 8c3-4 6-4 8 0"/></svg>`;
// ===== GÊNERO: a linguagem do site acompanha o gênero de cada convidado =====
// Cada pessoa do convite pode ter `genero: "f" | "m"` em dados.js. Se faltar, vale o campo
// `padrinho` (mesma regra) e, sem nenhum dos dois, o masculino.
// No grupo: se todas as pessoas forem mulheres, a forma fica no feminino (plural se forem várias);
// se houver algum homem, vale o masculino, como manda a gramática.
const generoF = (p) => /^f/i.test(String(p?.genero || p?.padrinho || ""));
// Troca os marcadores pela forma certa: {Querido} {obrigado} {convidado} {bemvindo} {nosso} {especial}.
// Marcadores desconhecidos (ex.: {nome}) ficam como estão, para serem tratados depois.
function adaptarGenero(texto, pessoas) {
  if (typeof texto !== "string") return texto;
  const lista = pessoas && pessoas.length ? pessoas : [{}];
  const plural = lista.length > 1;
  const fem = lista.every(generoF);
  const fim = plural ? (fem ? "as" : "os") : (fem ? "a" : "o");
  const formas = {
    querido: `querid${fim}`,
    obrigado: `obrigad${fim}`,
    convidado: `convidad${fim}`,
    bemvindo: `bem-vind${fim}`,
    nosso: `noss${fim}`,
    especial: plural ? "especiais" : "especial"
  };
  // também resolve "Querido(a)", "convidado(a)", "bem-vindo/a" escritos à mão
  const comum = texto.replace(/(querid|convidad|bem-vind|obrigad|noss|amig)(?:o\(a\)|a\(o\)|o\/a)(s?)(?![a-zà-ú])/gi,
    (_, raiz, s) => raiz + (fem ? "a" : "o") + (s || (plural ? "s" : "")));
  return comum.replace(/\{(\w+)\}/g, (marca, chave) => {
    const forma = formas[chave.toLowerCase()];
    if (!forma) return marca;
    return chave[0] === chave[0].toUpperCase() ? forma.charAt(0).toUpperCase() + forma.slice(1) : forma;
  });
}
// Aplica os marcadores aos textos do convite que vêm do banco (saudação, carinho, mensagem)
// e à frase da carta de abertura. Chamada logo depois do login (script.js).
function adaptarGrupo(g) {
  const pessoas = g.pessoas || [];
  g.saudacao = adaptarGenero(g.saudacao, pessoas);
  g.carinho = adaptarGenero(g.carinho, pessoas);
  g.convite = adaptarGenero(g.convite, pessoas);
  if (Array.isArray(g.mensagem)) g.mensagem = g.mensagem.map((t) => adaptarGenero(t, pessoas));
  const frase = document.querySelector("#env-carta em");
  if (frase) frase.textContent = adaptarGenero(`${pessoas.length > 1 ? "vocês são" : "você é"} {nosso} {convidado} {especial}`, pessoas);
}
// junta nomes: "A, B e C"
const unirNomes = (l) => l.length > 1 ? l.slice(0, -1).join(", ") + " e " + l[l.length - 1] : (l[0] || "");
// pessoas do grupo que têm a permissão
const com = (p) => grupo.pessoas.filter((x) => x[p]);
// Dias que faltam para o casamento, contados pela DATA (como no calendário): hoje conta como um dia.
// Contagem, cápsula e cortejo usam esta mesma função, para mostrarem sempre o mesmo número.
const diasQueFaltam = () => {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const alvo = new Date(DATA_CASAMENTO); alvo.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((alvo - hoje) / 864e5));
};
// escapa texto digitado pelos convidados antes de inserir no HTML (mural, playlist)
const escaparHtml = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ===== FIREBASE (RSVP, recados, músicas e padrinhos) =====
// Configuração em conteudo.js (SITE.firebase). Sem ela, o site continua funcionando
// e os envios ficam só no aparelho de quem enviou.
let db = null;
function iniciarFirebase() {
  if (db !== null) return db || null;
  db = false;
  try {
    const app = appDoConvite(); // o mesmo app do login (script.js), com a sessão do convidado
    if (!app) return null;
    db = app.firestore();
  } catch (erro) {
    console.error(erro);
    db = false;
  }
  return db || null;
}

// id de documento estável: mesma pessoa = mesmo registro (não duplica ao mudar de ideia)
const chaveDoc = (...partes) => partes.join("-").toLowerCase()
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").slice(0, 150);

// uid da conta deste convite (quem deixou o recado é identificado por ele, para poder apagar)
const uidDoConvite = () => {
  const app = appDoConvite();
  return app && app.auth().currentUser ? app.auth().currentUser.uid : null;
};

// Mantém o nome antigo para não mexer nas chamadas espalhadas pelo site
function enviarParaPlanilha(tipo, dados) {
  const d = iniciarFirebase();
  if (!d) return;
  const agora = firebase.firestore.FieldValue.serverTimestamp();
  let envio = null;
  if (tipo === "rsvp") {
    envio = d.collection("rsvp").doc(chaveDoc(dados.grupo, dados.nome))
      .set({ ...dados, atualizadoEm: agora }, { merge: true });
  } else if (tipo === "padrinho") {
    envio = d.collection("padrinhos").doc(chaveDoc(dados.grupo, dados.nome))
      .set({ ...dados, atualizadoEm: agora }, { merge: true });
  } else if (tipo === "mural") {
    envio = d.collection("mural").add({ ...dados, autorUid: uidDoConvite(), mostrar: true, criadoEm: agora });
  } else if (tipo === "playlist") {
    envio = d.collection("playlist").add({ ...dados, status: "pendente", criadoEm: agora });
  }
  if (envio) envio.catch((erro) => console.error(erro));
}

// E-mail da conta do convite (mesmo domínio de script.js e firestore.rules)
const emailDoConvite = (id) => `${id}@convites.julia-e-junior.com`;

// Progresso do convidado vem SÓ do Firestore, lido logo após o login.
// Se a leitura falhar, lança erro: o login é recusado e nada é mostrado vazio por engano.
const RESPOSTA_DO_RSVP = (r) => r.resposta === "nao" ? "nao"
  : r.tipoParticipacao === "completa" ? "tres"
  : r.tipoParticipacao === "sabado" ? "sabado" : null;

let progresso = null;
async function carregarProgressoDoFirestore(g) {
  const d = iniciarFirebase();
  if (!d) throw new Error("firebase indisponível");
  const email = emailDoConvite(g.id);
  const [docsRsvp, docsPadrinhos, recados, capsula] = await Promise.all([
    Promise.all(g.pessoas.map((p) => d.collection("rsvp").doc(chaveDoc(g.id, p.nome)).get())),
    Promise.all(g.pessoas.map((p) => d.collection("padrinhos").doc(chaveDoc(g.id, p.nome)).get())),
    d.collection("mural").where("convite", "==", email).get(),
    d.collection("capsulas").doc(g.id).get()
  ]);
  progresso = { rsvp: {}, cortejo: {}, playlist: [], mural: [], capsula: null };
  docsRsvp.forEach((doc, i) => {
    if (!doc.exists) return;
    const opcao = RESPOSTA_DO_RSVP(doc.data());
    if (opcao) progresso.rsvp[g.pessoas[i].nome] = { opcao };
  });
  docsPadrinhos.forEach((doc, i) => {
    if (!doc.exists) return;
    const { aceitouEm, viuEm, suspenseEm } = doc.data();
    progresso.cortejo[g.pessoas[i].nome] = { ...(aceitouEm ? { aceitouEm } : {}), ...(viuEm ? { viuEm } : {}), ...(suspenseEm ? { suspenseEm } : {}) };
  });
  progresso.mural = recados.docs.map((x) => { const m = x.data(); return { nome: m.nome, texto: m.texto }; });
  if (capsula.exists) progresso.capsula = { texto: capsula.data().texto, em: capsula.data().em };
}

// Lê só o que pode aparecer no site: recados visíveis e músicas aprovadas.
// A programação ainda não vem do banco: sem itens, vale o conteudo.js.
async function buscarDaPlanilha(tipo) {
  const d = iniciarFirebase();
  if (!d) return [];
  try {
    if (tipo === "mural") {
      const s = await d.collection("mural").where("mostrar", "==", true).get();
      return s.docs.map((x) => x.data());
    }
    if (tipo === "playlist") {
      const s = await d.collection("playlist").where("status", "==", "aprovado").get();
      return s.docs.map((x) => x.data());
    }
    return [];
  } catch (erro) {
    console.error(erro);
    return [];
  }
}

const NOMES_DIA = { sexta: "Sexta-feira", sabado: "Sábado", domingo: "Domingo" };
function desenharAgenda(dias) {
  $("#agenda").innerHTML = dias.map((d) => {
    const i = SITE.dias[d];
    return `<article class="dia-programacao dia-${d}">
      <header><span class="dia-nome">${NOMES_DIA[d]}</span><span class="dia-data">${i.data.split(", ")[1] || ""}</span></header>
      <p class="dia-faixa">${i.faixa || i.resumo}</p>
      <ul>${i.horarios.map(([hora, atividade]) => `<li><span class="hora${hora === "A definir" ? " indefinido" : ""}">${escaparHtml(hora)}</span><span class="atividade">${escaparHtml(atividade)}</span></li>`).join("")}</ul>
    </article>`;
  }).join("");
}

// Se a planilha tiver a aba "programacao" preenchida, ela manda nos horários
// (colunas: Dia | Horário | Atividade | Mostrar?). Sem planilha, vale o conteudo.js.
async function carregarProgramacaoDaPlanilha() {
  const itens = await buscarDaPlanilha("programacao");
  if (!itens.length) return;
  ["sexta", "sabado", "domingo"].forEach((d) => {
    const doDia = itens.filter((x) => String(x.dia).toLowerCase() === d).map((x) => [x.hora || "A definir", x.atividade]);
    if (doDia.length) SITE.dias[d].horarios = doDia;
  });
  atualizarProgramacao();
}

// Programação personalizada: só aparecem os dias do CONVITE que a pessoa CONFIRMOU no RSVP.
// "Três dias" → sexta, sábado e domingo; "somente sábado" → sábado; "não poderá" → nenhum.
// Nunca mostra um dia que não está no convite. Com mais de uma pessoa, vale a união do que cada uma confirmou.
function diasDaProgramacao() {
  const ordem = ["sexta", "sabado", "domingo"];
  const liberados = new Set();
  grupo.pessoas.forEach((p) => {
    const op = progresso.rsvp[p.nome]?.opcao;
    const confirmados = op === "tres" ? ordem : op === "sabado" ? ["sabado"] : [];
    confirmados.forEach((d) => { if (p[d]) liberados.add(d); });
  });
  return ordem.filter((d) => liberados.has(d));
}
function atualizarProgramacao() {
  const box = $("#agenda");
  const dias = diasDaProgramacao();
  if (!dias.length) {
    const todosRecusaram = grupo.pessoas.every((p) => progresso.rsvp[p.nome]?.opcao === "nao");
    box.innerHTML = todosRecusaram
      ? `<p class="agenda-vazia">Como não poderão comparecer, não há programação para mostrar. Obrigado por avisar. 💛</p>`
      : `<p class="agenda-vazia">Confirme sua presença na seção <a href="#rsvp">Presença</a> para ver a programação dos dias confirmados.</p>`;
    return;
  }
  desenharAgenda(dias);
  try { revelarAoRolar(); } catch {}
}

function mostrarOficial() {
  const dias = ["sexta", "sabado", "domingo"].filter((d) => com(d).length);
  const varios = grupo.pessoas.length > 1;
  $("#subtitulo").textContent = SITE.subtitulo;
  $("#abertura").textContent = SITE.abertura;
  $("#nome").textContent = grupo.saudacao;
  $("#texto").textContent = grupo.convite || SITE.convite[varios ? "varios" : "um"];
  if (SITE.versiculo && SITE.versiculo.texto) {
    $("#versiculo").innerHTML = `“${SITE.versiculo.texto}”<cite>${SITE.versiculo.ref}</cite>`;
  }

  $("#cards").innerHTML = dias.map((d) => {
    const i = SITE.dias[d];
    // se não existir uma foto própria do dia (img/${d}.webp), o card não quebra:
    // o onerror esconde a tag e a classe "sem-imagem" assume um fundo elegante no lugar
    return `<article class="card surge"><img src="img/${d}.webp" alt="" onerror="this.closest('.card').classList.add('sem-imagem');this.remove()">
      <span class="selo">${i.data}</span><h3>${i.titulo}</h3><p>${i.descricao}</p>
      <ul>${i.momentos.map(([ic, t]) => `<li>${icone(ic)}<span>${t}</span></li>`).join("")}</ul>
      ${varios ? `<p class="quem">${com(d).every(generoF) ? "Convidadas" : "Convidados"}: <b>${unirNomes(com(d).map((x) => x.nome))}</b></p>` : ""}
      </article>`;
  }).join("");

  // "experiência completa" = quem tem acesso à sexta (chegada) e domingo (saída) com hospedagem
  const temFimDeSemana = dias.includes("sexta");
  $("#pedido").hidden = !temFimDeSemana;
  $("#pedido").innerHTML = temFimDeSemana ? `${icone("cadeado")}<div><h4>${SITE.aviso.titulo}</h4><p>${SITE.aviso.texto}</p></div>` : "";

  // Programação Geral: um bloco por dia, com a lista de horários (edite em conteudo.js
  // ou na aba "programacao" da planilha)
  atualizarProgramacao();
  carregarProgramacaoDaPlanilha();

  const secoes = SITE.secoes.filter((s) => !s.permissao || com(s.permissao).length);
  $("#atalhos").replaceChildren(...secoes.map((s) => {
    const b = criar("button", "");
    b.type = "button";
    b.innerHTML = icone(s.icone) + `<span>${s.nome}</span>`;
    b.onclick = () => abrirSecao(s);
    return b;
  }));
  $("#frase").textContent = SITE.frase[temFimDeSemana ? "comFimDeSemana" : "somenteSabado"];

  $(".pagina").hidden = true;
  $("#oficial").hidden = false;
  window.scrollTo(0, 0);
  petalas(30);
  const olho = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visivel"); olho.unobserve(e.target); }
  }), { threshold: 0.1 });
  document.querySelectorAll(".surge").forEach((el) => olho.observe(el));

  // cada parte é iniciada isolada: se uma falhar, o resto do site segue funcionando
  [rsvp, cortejo, montarAreaPassaportes, contagem, () => agendaDoEvento(temFimDeSemana), navegacao, hashtagRodape, botaoTopo, mural, playlist, capsulaDoTempo, tiltNosCards, paralaxeCabeca]
    .forEach((f) => { try { f(); } catch (erro) { console.error(erro); } });
  try { revelarAoRolar(); } catch (erro) { console.error(erro); }
}

// ===== Tudo vai aparecendo conforme a pessoa desce a página =====
// Cada item ganha uma entrada própria (de baixo, dos lados ou com zoom) e, dentro de
// um grupo, os itens entram um depois do outro. Se o navegador não suportar, tudo
// simplesmente fica visível.
function revelarAoRolar() {
  if (!("IntersectionObserver" in window) || calmo) return;
  const grupos = [
    ["#oficial .cabeca > div > *", "cima", true],
    ["#oficial .titulo", "cima"],
    [".rsvp-intro, .rsvp-progresso", "cima"],
    [".rsvp-pessoa", "cima", true],
    [".mural-intro, #mural-form, .playlist-intro, #playlist-form, .programacao-intro", "cima"],
    [".dia-programacao", "cima", true],
    [".dia-programacao li", "esq", true],
    ["#atalhos button", "zoom", true],
    ["#oficial footer > *", "cima", true]
  ];
  const olho = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.classList.add("rev-ok");
    olho.unobserve(el);
    // depois de aparecer, devolve o elemento ao normal (para o efeito de hover funcionar)
    setTimeout(() => { el.classList.remove("rev", "rev-cima", "rev-esq", "rev-zoom", "rev-ok"); el.style.removeProperty("--d"); }, 1500);
  }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  grupos.forEach(([seletor, variante, escalonar]) => {
    const itens = [...document.querySelectorAll(seletor)].filter((el) => !el.dataset.rv);
    itens.forEach((el, n) => {
      el.dataset.rv = "1";
      el.classList.add("rev", `rev-${variante}`);
      el.style.setProperty("--d", escalonar ? `${Math.min(n, 6) * 110}ms` : "0ms");
      olho.observe(el);
    });
  });
}

// ===== INTERAÇÃO: cards dos dias respondem ao mouse com um "tilt" 3D discreto e suave =====
// (a inclinação segue o cursor com amortecimento — por rAF — em vez de "grudar" na posição exata,
// o que evita um efeito seco/artificial e dá uma sensação mais refinada)
function tiltNosCards() {
  if (calmo) return;
  $("#cards").querySelectorAll(".card").forEach((card) => {
    let alvoX = 0, alvoY = 0, atualX = 0, atualY = 0, ativo = false;

    const passo = () => {
      atualX += (alvoX - atualX) * 0.12;
      atualY += (alvoY - atualY) * 0.12;
      const elevar = card.classList.contains("tilt-ativo") ? -6 : 0;
      card.style.transform = `perspective(900px) rotateX(${atualY.toFixed(2)}deg) rotateY(${atualX.toFixed(2)}deg) translateY(${elevar}px)`;
      if (Math.abs(alvoX - atualX) > 0.02 || Math.abs(alvoY - atualY) > 0.02) {
        requestAnimationFrame(passo);
      } else if (!card.classList.contains("tilt-ativo")) {
        card.style.transform = "";
        ativo = false;
      } else {
        ativo = false;
      }
    };
    const animar = () => { if (!ativo) { ativo = true; requestAnimationFrame(passo); } };

    card.addEventListener("mouseenter", () => card.classList.add("tilt-ativo"));
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      alvoX = px * 5;
      alvoY = -py * 3.5;
      animar();
    });
    card.addEventListener("mouseleave", () => {
      card.classList.remove("tilt-ativo");
      alvoX = 0; alvoY = 0;
      animar();
    });
  });
}

// ===== INTERAÇÃO: ilustrações do cabeçalho se movem sutilmente ao rolar a página =====
function paralaxeCabeca() {
  if (calmo) return;
  const esq = document.querySelector(".cabeca .arte.e"), dir = document.querySelector(".cabeca .arte.d");
  if (!esq || !dir) return;
  addEventListener("scroll", () => {
    const y = Math.min(scrollY, 420) * 0.15;
    esq.style.transform = `translateY(${y}px)`;
    dir.style.transform = `translateY(${y}px)`;
  }, { passive: true });
}

// ===== CORTEJO: surpresa de padrinhos e madrinhas =====
// Quem tem `padrinho: "f"|"m"` em dados.js recebe, logo depois de confirmar presença, um
// pop-up em duas etapas (provocação → convite). O aceite fica salvo neste aparelho
// (chave cortejo-<grupo>) e vira um selo no cabeçalho e no cartão de RSVP da pessoa.
let cortejoApi = null;
// Mesma logo (anéis entrelaçados) que aparece no topo do site
const LOGO_SVG = `<svg class="logo" viewBox="0 0 136 114" aria-hidden="true">
  <path pathLength="1" d="M2 112V68a66 66 0 0 1 132 0v44" fill="none" stroke="currentColor" stroke-width="2"/>
  <path pathLength="1" stroke="currentColor" stroke-width="1.6" d="M68 16v30M49 20l11 29M32 30l23 25M20 46l30 16M18 68h30M24 88l24-11M87 20L76 49M104 30L81 55M116 46L86 62M118 68H88M112 88L88 77"/>
  <path fill="currentColor" d="M68 48q2 19 17 22-15 3-17 44-2-41-17-44 15-3 17-22z"/>
</svg>`;
let cortejoIniciado = false; // evita reiniciar o relógio/listeners se mostrarOficial() rodar mais de uma vez (ex.: "ir direto")
function cortejo() {
  const C0 = SITE.cortejo;
  // a mulher sempre vem primeiro (madrinha antes de padrinho), mantendo a ordem do convite
  const alvos = grupo.pessoas.filter((p) => p.padrinho).sort((a, b) => (a.padrinho === "f" ? 0 : 1) - (b.padrinho === "f" ? 0 : 1));
  if (!C0 || !alvos.length) return;
  if (cortejoIniciado) return; // já tem relógio/listeners rodando com o cortejoApi certo; não duplicar
  cortejoIniciado = true;
  const plural = alvos.length > 1;
  const C = plural ? { ...C0, ...C0.casal } : C0;
  const chave = `cortejo-${grupo.id}`;
  // ?refazer na URL zera o aceite deste aparelho (útil pra testar a surpresa de novo)
  const refazer = new URLSearchParams(location.search).has("refazer");
  const estado = progresso.cortejo; // do Firestore
  if (refazer) for (const k of Object.keys(estado)) delete estado[k]; // só limpa a tela
  const dlg = $("#cortejo"), corpo = $("#cortejo-corpo");

  const unir = (l) => l.length > 1 ? l.slice(0, -1).join(", ") + " e " + l[l.length - 1] : l[0];
  const soMulheres = alvos.every(generoF);
  const generoDe = (p) => generoF(p)
    ? { titulo: "madrinha", Titulo: "Madrinha", nosso: "nossa" }
    : { titulo: "padrinho", Titulo: "Padrinho", nosso: "nosso" };
  const generoTodos = plural
    ? (soMulheres ? { titulo: "madrinhas", Titulo: "Madrinhas", nosso: "nossas" } : { titulo: "padrinhos", Titulo: "Padrinhos", nosso: "nossos" })
    : generoDe(alvos[0]);
  const dataCurta = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  const aceitou = () => alvos.every((p) => estado[p.nome]?.aceitouEm);
  // primeiro os marcadores de gênero (pelos padrinhos), depois nome, título, data etc.
  const fmt = (t) => adaptarGenero(t, alvos).replace(/\{(\w+)\}/g, (m, k) => {
    const dias = diasQueFaltam();
    const v = { nome: unir(alvos.map((p) => p.nome)), ...generoTodos, dias, data: estado[alvos[0].nome]?.aceitouEm ? dataCurta(estado[alvos[0].nome].aceitouEm) : "" }[k];
    return v ?? m;
  });
  const cera = (txt, grande) => criar("div", txt, `cera${grande ? " grande" : ""}`);
  // aceitouEm/viuEm ficam em campos separados: "conversar" depois do aceite não apaga o aceite
  const avisar = (status, data) => alvos.forEach((p) => {
    const extra = status === "aceitou" ? { aceitouEm: data } : status === "viu" ? { viuEm: data } : {};
    enviarParaPlanilha("padrinho", { grupo: grupo.id, nome: p.nome, padrinho: p.padrinho, status, data, ...extra });
  });

  // ----- selos (cabeçalho + cartão de RSVP de cada pessoa) -----
  function desenharSelos() {
    document.querySelectorAll(".selo-padrinho").forEach((el) => el.remove());
    if (!aceitou()) return;
    alvos.forEach((p) => {
      const mk = (comNome) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "selo-padrinho";
        b.setAttribute("aria-label", `${generoDe(p).Titulo} — ver meu aceite`);
        b.append(cera("✦"), criar("span", (comNome ? p.nome + " · " : "") + generoDe(p).Titulo));
        b.onclick = () => abrir("confirmado");
        return b;
      };
      $("#selos-cortejo").append(mk(grupo.pessoas.length > 1));
      const topoRsvp = $("#rsvp-lista").children[grupo.pessoas.indexOf(p)]?.querySelector(".rsvp-topo");
      if (topoRsvp) topoRsvp.insertBefore(mk(false), topoRsvp.querySelector(".rsvp-selo"));
    });
  }

  // ----- pop-up: cada etapa entra com movimento, em sequência -----
  const entra = (el, atraso = 0, duracao = 0.9) => {
    if (!calmo) el.style.animation = `cortejoEntra ${duracao}s ${atraso}ms both`;
    return el;
  };
  // texto que aparece letra por letra (suspense). Cada palavra fica num bloco próprio,
  // então a frase quebra linha normalmente e não corta nas bordas.
  const digitado = (txt, classe, atraso = 0, passo = 40) => {
    const p = criar("p", "", classe);
    p.setAttribute("aria-label", txt);
    if (calmo) { p.textContent = txt; return p; }
    let t = atraso;
    const palavras = txt.split(" ");
    palavras.forEach((palavra, pi) => {
      const bloco = document.createElement("span");
      bloco.className = "palavra";
      bloco.setAttribute("aria-hidden", "true");
      [...palavra].forEach((ch) => {
        const letra = document.createElement("span");
        letra.textContent = ch;
        letra.style.animation = `cortejoLetra .45s ${t}ms both`;
        t += passo;
        bloco.append(letra);
      });
      p.append(bloco);
      if (pi < palavras.length - 1) p.append(document.createTextNode(" "));
      t += passo * 2; // pausa leve entre as palavras
    });
    p.dataset.fim = String(t);
    return p;
  };
  const marcaDoConvite = () => { const m = criar("div", "", "marca-convite"); m.innerHTML = LOGO_SVG; return m; };
  // botão dentro de um invólucro que faz a entrada (o botão fica livre para pulsar)
  const envolto = (el, atraso = 0, classe = "cortejo-acao") => {
    const d = criar("div", "", classe);
    d.append(el);
    return entra(d, atraso, 0.8);
  };

  function abrir(etapa) {
    esconderSelo();
    const fechar = () => dlg.close();
    const botao = (txt, classe, fn) => { const b = criar("button", txt, classe); b.type = "button"; b.onclick = fn; return b; };
    const textos = [].concat((!plural && alvos[0].textoPadrinho) || C.convite);
    const nos = [];
    const eraConvite = dlg.classList.contains("convite");
    const ehConvite = etapa === "convite" || etapa === "pedido";

    if (etapa === "provocacao") {
      const frase = digitado(fmt(C.provocacao), "cortejo-frase", 2000, 55);
      const fim = Number(frase.dataset.fim) || 4000;
      nos.push(entra(cera("✦", true), 0, 1.1));
      if (!calmo) { const r = criar("p", "· · ·", "cortejo-reticencias"); r.style.animation = "cortejoReticencias 1.9s 0.3s both"; nos.push(r); }
      nos.push(frase, envolto(botao(C.continuar, "", () => abrir("convite")), fim + 500));
    } else if (etapa === "convite") {
      const h = criar("h3", fmt(C.titulo)); h.id = "cortejo-titulo";
      nos.push(entra(marcaDoConvite(), 0, 1.2), entra(h, 450, 1), entra(criar("p", fmt(textos[0] || ""), "cortejo-texto"), 1000, 1),
        envolto(botao(C.continuar, "cortejo-sim", () => abrir("pedido")), 2200));
    } else if (etapa === "pedido") {
      // o pedido vai surgindo parágrafo a parágrafo, com uma pausa antes da pergunta
      nos.push(entra(marcaDoConvite(), 0, 0.8));
      const restantes = textos.slice(1);
      restantes.forEach((t, i) => nos.push(entra(criar("p", fmt(t), "cortejo-texto"), 250 + i * 900, 1)));
      const pergunta = 250 + restantes.length * 900 + 1100;
      nos.push(digitado(fmt(C.pergunta), "cortejo-pergunta", pergunta, 70));
      nos.push(envolto(botao(C.aceitar, "cortejo-sim cortejo-pulsa", () => aceitarConvite()), pergunta + 1600));
      nos.push(envolto(botao(C.conversar, "cortejo-conversar", () => {
        avisar("conversar", new Date().toISOString());
        if (SITE.whatsapp) window.open(`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(fmt(C.conversarMsg))}`, "_blank", "noopener");
        abrir("conversando");
      }), pergunta + 2000));
    } else if (etapa === "conversando") {
      nos.push(entra(cera("✦"), 0), entra(criar("p", fmt(C.conversando), "cortejo-frase"), 200), envolto(botao(C.fechar, "", fechar), 700));
    } else { // confirmado (logo após aceitar, ou ao tocar num selo)
      const h = criar("h3", fmt(C.confirmado)); h.id = "cortejo-titulo";
      nos.push(entra(cera(generoTodos.Titulo, true), 0, 1.1), entra(h, 400, 1), entra(criar("p", fmt(C.obrigado), "cortejo-texto"), 700, 1));
      if (C.contagem) nos.push(entra(criar("p", fmt(C.contagem), "cortejo-contagem"), 1100, 1));
      // passaporte do padrinho: aparece como surpresa depois do aceite (passaporte.js)
      if (window.passaporteSurpresa) nos.push(envolto(botao("Ver meu passaporte", "cortejo-sim", () => { fechar(); window.passaporteSurpresa(alvos[0]); }), 1200));
      nos.push(envolto(botao(C.fechar, "", fechar), 1500));
    }
    corpo.replaceChildren(...nos);
    dlg.classList.toggle("convite", etapa !== "provocacao" && etapa !== "conversando");
    dlg.classList.toggle("suspense", etapa === "provocacao");
    dlg.classList.toggle("tremor", etapa === "provocacao" && !calmo);
    // o cartão do convite "dobra" para dentro ao aparecer pela primeira vez
    if (ehConvite && !eraConvite && !calmo) {
      dlg.classList.remove("cartao-entra"); void dlg.offsetWidth; dlg.classList.add("cartao-entra");
    }
    if (!dlg.open) dlg.showModal();
    // o foco fica no pop-up (e não no botão lá embaixo), para o convite abrir sempre do começo
    dlg.tabIndex = -1;
    dlg.focus({ preventScroll: true });
    dlg.scrollTop = 0;
    if (etapa === "convite" || (etapa === "confirmado" && !calmo)) petalas(etapa === "convite" ? 26 : 16);
    if (etapa === "provocacao") {
      const agora = new Date().toISOString();
      const novos = alvos.filter((p) => !estado[p.nome]?.viuEm);
      novos.forEach((p) => { estado[p.nome] = { ...estado[p.nome], viuEm: agora }; });
      if (novos.length) avisar("viu", agora);
    }
  }

  // ----- aceite: fogos e só então a tela de confirmação -----
  function aceitarConvite() {
    if (dlg.dataset.aceitando) return; // evita dois toques seguidos
    dlg.dataset.aceitando = "1";
    const agora = new Date().toISOString();
    alvos.forEach((p) => { estado[p.nome] = { ...estado[p.nome], aceitouEm: agora }; });
    desenharSelos(); avisar("aceitou", agora);
    if (!calmo) { dlg.classList.add("aceite"); }
    fogos();
    setTimeout(() => {
      delete dlg.dataset.aceitando;
      dlg.classList.remove("aceite");
      abrir("confirmado");
    }, calmo ? 0 : 1800);
  }

  // ----- selo de suspense -----
  // Ao confirmar presença, aparece logo o selo "Hmm… tem algo no ar". 5 segundos depois,
  // o pop-up abre sozinho. Isso acontece UMA vez por login (fica salvo no Firestore).
  // Quem tocar no selo antes dos 5 segundos abre na hora. Quem fechar sem aceitar
  // encontra o selo de novo para voltar.
  const ESPERA = 5000;
  let espera = null, pilula = null;
  const prontos = () => {
    const rs = progresso.rsvp;
    return alvos.every((p) => rs[p.nome]?.opcao && rs[p.nome].opcao !== "nao");
  };
  const viuAlgum = () => alvos.some((p) => estado[p.nome]?.viuEm);
  function esconderSelo() { if (pilula) pilula.hidden = true; }
  function mostrarSelo(aoTocar) {
    pilula = pilula || document.getElementById("suspense-cortejo");
    if (!pilula) {
      pilula = document.createElement("button");
      pilula.type = "button";
      pilula.id = "suspense-cortejo";
      document.body.append(pilula);
    }
    pilula.replaceChildren(cera("✦"), criar("span", C0.suspense));
    pilula.onclick = () => { clearTimeout(espera); aoTocar(); };
    pilula.hidden = false;
  }
  // quem já viu a provocação volta direto ao convite; quem não viu, começa pela provocação
  const voltar = () => abrir(viuAlgum() ? "convite" : "provocacao");
  // fica salvo no Firestore, por pessoa (padrinhos/{grupo-nome}): vale para o login em qualquer aparelho
  const jaApareceuSozinho = () => alvos.some((p) => estado[p.nome]?.suspenseEm);
  const marcarSuspense = () => {
    const agora = new Date().toISOString();
    alvos.forEach((p) => {
      estado[p.nome] = { ...estado[p.nome], suspenseEm: agora };
      enviarParaPlanilha("padrinho", { grupo: grupo.id, nome: p.nome, padrinho: p.padrinho, status: "suspense", data: agora, suspenseEm: agora });
    });
  };

  cortejoApi = {
    depoisDaConfirmacao() {
      // é chamada a cada resposta de RSVP de QUALQUER pessoa do grupo (não só dos padrinhos).
      // Se o suspense já apareceu (ou já foi aceito), as respostas seguintes das outras
      // pessoas não podem mexer no selo nem no relógio que já está em andamento.
      if (aceitou() || jaApareceuSozinho()) return;
      if (!prontos()) return;
      clearTimeout(espera);
      esconderSelo();
      marcarSuspense();
      mostrarSelo(voltar); // aparece na hora
      espera = setTimeout(() => {
        if (dlg.open || aceitou()) return;
        abrir("provocacao"); // 5 segundos depois, o pop-up abre sozinho
      }, ESPERA);
    }
  };
  // convite fechado sem aceite: o selo continua lá para a pessoa voltar
  dlg.addEventListener("close", () => {
    if (prontos() && !aceitou()) mostrarSelo(voltar);
  });
  desenharSelos();
}

// ===== Fogos de artifício: ao aceitar o convite =====
// Um canvas em camada própria (popover), por cima do pop-up. Some sozinho ao acabar.
function fogos(duracao = 3000) {
  if (calmo || !HTMLElement.prototype.showPopover) return;
  const c = criar("canvas", "", "fogos");
  c.popover = "manual";
  c.width = innerWidth; c.height = innerHeight;
  document.body.append(c);
  c.showPopover();
  const g = c.getContext("2d");
  const cores = ["#762B3A", "#A6533B", "#C6785D", "#87927A", "#E9CDB8", "#F6EFE5", "#D9A441"];
  const sorte = (a, b) => a + Math.random() * (b - a);
  let particulas = [];
  const explodir = () => {
    const x = sorte(c.width * 0.15, c.width * 0.85), y = sorte(c.height * 0.12, c.height * 0.5);
    const cor = cores[Math.floor(Math.random() * cores.length)];
    for (let i = 0; i < 46; i++) {
      const angulo = (Math.PI * 2 * i) / 46 + Math.random() * 0.2, forca = sorte(1.8, 4.6);
      particulas.push({ x, y, vx: Math.cos(angulo) * forca, vy: Math.sin(angulo) * forca, vida: 1, cor: Math.random() < 0.2 ? cores[6] : cor });
    }
  };
  const inicio = performance.now();
  let ultimo = -Infinity;
  const passo = (agora) => {
    const decorrido = agora - inicio;
    if (decorrido < duracao && agora - ultimo > 380) { ultimo = agora; explodir(); }
    g.clearRect(0, 0, c.width, c.height);
    particulas = particulas.filter((p) => p.vida > 0);
    for (const p of particulas) {
      p.vx *= 0.975; p.vy = p.vy * 0.975 + 0.05;
      p.x += p.vx; p.y += p.vy; p.vida -= 0.011;
      g.globalAlpha = Math.max(p.vida, 0);
      g.fillStyle = p.cor;
      g.beginPath(); g.arc(p.x, p.y, 2.4, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    if (decorrido < duracao || particulas.length) requestAnimationFrame(passo);
    else c.remove();
  };
  requestAnimationFrame(passo);
}

// ===== Confirmar presença (RSVP) =====
// Simples: cada pessoa do convite tem o botão "Confirmar presença", que abre três opções:
//   • somente no sábado (cerimônia e recepção)
//   • nos três dias (sexta, sábado e domingo, com hospedagem)
//   • não poderei comparecer
// O botão é um <details> nativo e as opções são "radios" nativos: funcionam mesmo se o
// JavaScript falhar em algum detalhe. O JavaScript só salva, atualiza o resumo e envia.
function rsvp() {
  const estado = progresso.rsvp; // do Firestore
  const lista = $("#rsvp-lista");

  // As opções seguem o CONVITE de cada pessoa (sexta/sábado/domingo em dados.js).
  // Quem foi convidado só para o sábado não vê a opção dos três dias e recebe um texto
  // neutro, sem dar a impressão de que é um convite "menor".
  const OPCOES_COMPLETO = [
    ["sabado", "Participarei somente no sábado", "Cerimônia e recepção."],
    ["tres", "Participarei nos três dias", "Sexta a partir das 14h, sábado e domingo, com hospedagem no resort."],
    ["nao", "Não poderei comparecer", ""]
  ];
  const OPCOES_SABADO = [
    ["sabado", "Participarei da cerimônia e recepção", "Sábado."],
    ["nao", "Não poderei comparecer", ""]
  ];
  const opcoesDe = (p) => (p.sexta || p.domingo ? OPCOES_COMPLETO : OPCOES_SABADO);
  const RESUMO = {
    sabado: "✓ Confirmado: cerimônia e recepção no sábado.",
    tres: "✓ Confirmado: os três dias — sexta (a partir das 14h), sábado e domingo, com hospedagem no resort.",
    nao: "Anotado: você avisou que não poderá comparecer. 💛"
  };
  const SELO = { sabado: ["Confirmado", "sim"], tres: ["Confirmado", "sim"], nao: ["Não poderá ir", "nao"] };

  // respostas salvas por versões anteriores do site continuam valendo
  const opcaoDe = (r) => r.opcao || (r.presenca === "nao" ? "nao" : r.presenca === "sim" && r.tipo === "completa" ? "tres" : r.presenca === "sim" && r.tipo === "sabado" ? "sabado" : null);

  // depois do prazo (conteudo.js → PRAZO_CONFIRMACAO) as respostas ficam travadas
  const prazoPassou = () => !!PRAZO_CONFIRMACAO && new Date() > PRAZO_CONFIRMACAO;

  lista.innerHTML = grupo.pessoas.map((p, i) => {
    const atual = opcaoDe(estado[p.nome] || {});
    return `<div class="rsvp-pessoa" data-i="${i}">
      <div class="rsvp-topo"><h4>${escaparHtml(p.nome)}</h4><span class="rsvp-selo"></span></div>
      <details class="rsvp-det">
        <summary><span class="rsvp-abrir">Confirmar presença</span></summary>
        <div class="rsvp-opcoes">
          ${opcoesDe(p).map(([v, t, sub]) => `<label class="rsvp-r rsvp-opcao"><input type="radio" name="p${i}-opcao" data-k="opcao" value="${v}"${atual === v ? " checked" : ""}><span><strong>${t}</strong>${sub ? `<em>${sub}</em>` : ""}</span></label>`).join("")}
        </div>
      </details>
      <p class="rsvp-resumo"></p>
    </div>`;
  }).join("");

  const atualizar = (i) => {
    const el = lista.children[i];
    const op = opcaoDe(estado[grupo.pessoas[i].nome] || {});
    const [t, c] = op ? SELO[op] : ["Aguardando", "espera"];
    const s = el.querySelector(".rsvp-selo");
    s.textContent = t; s.className = `rsvp-selo ${c}`;
    const re = el.querySelector(".rsvp-resumo");
    re.textContent = op ? RESUMO[op] : "";
    re.classList.toggle("recusado", op === "nao");
    el.querySelector(".rsvp-abrir").textContent = op ? "Alterar minha resposta" : "Confirmar presença";
    el.classList.toggle("respondido", !!op);
    const feitas = grupo.pessoas.filter((x) => opcaoDe(estado[x.nome] || {})).length;
    $("#rsvp-progresso").textContent = grupo.pessoas.length > 1 ? `${feitas} de ${grupo.pessoas.length} respostas concluídas` : "";
  };
  grupo.pessoas.forEach((_, i) => atualizar(i));

  if (prazoPassou()) {
    lista.querySelectorAll("input").forEach((inp) => (inp.disabled = true));
    lista.querySelectorAll(".rsvp-det").forEach((d) => (d.hidden = true));
    $("#rsvp-status").textContent = `O prazo para confirmar terminou em ${textoDoPrazo()}. Se precisar mudar alguma resposta, fale com a gente. 💛`;
  }

  const concluirEnvio = (nome, op) => {
    const status = $("#rsvp-status");
    status.textContent = SITE.planilha ? "Resposta enviada. Obrigado por avisar! 💛" : "Resposta registrada neste dispositivo. Obrigado por avisar! 💛";
    try { petalas(op === "nao" ? 3 : 8); } catch {}
    clearTimeout(rsvp._t);
    rsvp._t = setTimeout(() => (status.textContent = ""), 4000);

    // "nos três dias" = chega na sexta, se hospeda e sai no domingo (a planilha registra assim)
    // "tipoParticipacao" (e não "tipo") de propósito: "tipo" já diz "isto é um rsvp"
    const tres = op === "tres";
    enviarParaPlanilha("rsvp", {
      grupo: grupo.id, nome, padrinho: (grupo.pessoas.find((x) => x.nome === nome) || {}).padrinho || "",
      resposta: op === "nao" ? "nao" : "sim",
      tipoParticipacao: op === "nao" ? "" : tres ? "completa" : "sabado",
      hospedagem: tres ? "sim" : "", chegadaSexta: tres ? "sim" : "", saidaDomingo: tres ? "sim" : ""
    });

    const zap = $("#rsvp-zap");
    if (!zap || !SITE.whatsapp) return;
    const msg = op === "nao" ? `Oi! Aqui é ${nome}. Infelizmente não vou conseguir ir, mas agradeço muito o convite. 💛`
      : tres ? `Oi! Aqui é ${nome}. Confirmando: vou participar dos três dias (sexta, sábado e domingo)! 🎉`
      : `Oi! Aqui é ${nome}. Confirmando: vou participar da cerimônia e recepção de sábado! 🎉`;
    zap.innerHTML = `<a href="https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Avisar também por WhatsApp ▸</a>`;
  };

  if (lista.dataset.ligado) return; // mostrarOficial() já rodou antes: não duplicar o listener de change
  lista.dataset.ligado = "1";
  lista.addEventListener("change", (e) => {
    const inp = e.target;
    if (!inp || !inp.dataset || inp.dataset.k !== "opcao") return;
    if (prazoPassou()) { inp.disabled = true; return; }
    const pessoaEl = inp.closest(".rsvp-pessoa");
    const i = Number(pessoaEl.dataset.i);
    const nome = grupo.pessoas[i].nome;
    estado[nome] = { opcao: inp.value };
    atualizar(i);
    atualizarProgramacao(); // a programação acompanha a confirmação
    concluirEnvio(nome, inp.value);
    // surpresa do cortejo: só abre para quem confirmou presença (nunca para "não poderei")
    if (inp.value !== "nao" && cortejoApi) cortejoApi.depoisDaConfirmacao();
    setTimeout(() => { const d = pessoaEl.querySelector("details"); if (d) d.open = false; }, 350); // recolhe após escolher
  });
}

// ===== NOVA FUNÇÃO 2: Mural de Recados =====
// Um corkboard de bilhetes: cada convidado deixa uma mensagem, que aparece
// com leve rotação aleatória, como num mural de verdade. Os recados chegam em
// tempo real do Firestore: quando alguém deixa ou apaga um recado, todo mundo
// que está com o mural aberto vê a mudança na hora.
// Quem deixou o recado (pelo login do convite) pode apagá-lo.
function mural() {
  const chaveLikes = "mural-curtidas";
  const form = $("#mural-form"), lista = $("#mural-lista"), aviso = $("#mural-aviso");
  const campoTexto = $("#mural-texto"), contador = $("#mural-contador");
  const lerLikes = () => JSON.parse(LS.getItem(chaveLikes) || "{}");
  const salvarLikes = (l) => LS.setItem(chaveLikes, JSON.stringify(l));
  const cores = ["#f8e2d3", "#efe3d0", "#f1e6e4", "#e9e8d6"];
  // identifica cada recado por nome+texto para as curtidas (já salvas neste navegador)
  const chaveDoRecado = (r) => `${r.nome}|${r.texto}`;
  const instante = (r) => (typeof r.criadoEm === "number" ? r.criadoEm
    : r.criadoEm && r.criadoEm.toMillis ? r.criadoEm.toMillis() : Date.now());

  // de onde vem cada recado: os visíveis para todos, os deste convite, e os locais (sem Firebase)
  const fontes = { publicos: new Map(), meus: new Map(), local: new Map() };
  const jaVistos = new Set(); // recados já mostrados: só os novos ganham animação
  let pedirRolagem = false;

  const combinar = () => {
    const todos = new Map();
    Object.values(fontes).forEach((mapa) => mapa.forEach((r, id) => todos.set(id, r)));
    return [...todos.values()].sort((a, b) => instante(a) - instante(b));
  };

  const atualizarContador = () => (contador.textContent = `${campoTexto.value.length}/220`);
  atualizarContador();
  campoTexto.addEventListener("input", atualizarContador);
  form.addEventListener("input", () => (aviso.textContent = ""));

  const desenhar = () => {
    const recados = combinar();
    const likes = lerLikes();
    const eu = uidDoConvite();
    lista.innerHTML = recados.length
      ? recados.map((r, i) => {
          const k = chaveDoRecado(r);
          const podeApagar = !!r.autorUid && r.autorUid === eu;
          const animar = !jaVistos.has(r.id);
          jaVistos.add(r.id);
          return `<blockquote class="bilhete" style="--rot:${(i % 2 ? 1 : -1) * (3 + (i % 3) * 2)}deg;background:${cores[i % cores.length]};${animar ? "" : "animation:none;"}" data-chave="${encodeURIComponent(k)}" data-id="${escaparHtml(r.id)}">
            <p>${escaparHtml(r.texto)}</p><cite>— ${escaparHtml(r.nome)}</cite>
            <button type="button" class="curtir" aria-label="Gostei deste recado">♥ <span>${likes[k] || 0}</span></button>
            ${podeApagar ? `<button type="button" class="apagar-recado" aria-label="Apagar este recado">Apagar</button>` : ""}
          </blockquote>`;
        }).reverse().join("")
      : `<div class="vazio-divisor" aria-hidden="true"><span></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 20s-7-4.5-9.5-9C.5 7 2 3 6 3c2.5 0 4 1.5 6 4 2-2.5 3.5-4 6-4 4 0 5.5 4 3.5 8-2.5 4.5-9.5 9-9.5 9z"/></svg><span></span></div>
         <p class="mural-vazio">${RAMO}<span>Seja a primeira pessoa a deixar um recado ✦</span>${RAMO}</p>`;
    if (pedirRolagem && lista.firstElementChild) {
      pedirRolagem = false;
      lista.firstElementChild.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };
  desenhar();

  // Escuta em tempo real: recados visíveis para todos e os deste convite
  const d = iniciarFirebase();
  if (d) {
    const ouvir = (fonte, consulta) => consulta.onSnapshot((snap) => {
      fontes[fonte] = new Map(snap.docs.map((x) => [x.id, { id: x.id, ...x.data() }]));
      desenhar();
    }, (erro) => console.error(erro));
    ouvir("publicos", d.collection("mural").where("mostrar", "==", true));
    ouvir("meus", d.collection("mural").where("convite", "==", emailDoConvite(grupo.id)));
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nome = $("#mural-nome").value.trim();
    const texto = campoTexto.value.trim();
    if (!nome || !texto) {
      aviso.textContent = "Preencha seu nome e escreva uma mensagem antes de enviar.";
      return;
    }
    aviso.textContent = "";
    if (iniciarFirebase()) {
      enviarParaPlanilha("mural", { nome, texto, convite: emailDoConvite(grupo.id) });
    } else {
      // sem Firebase configurado: o recado fica só neste aparelho
      const id = "local-" + Date.now();
      fontes.local.set(id, { id, nome, texto, criadoEm: Date.now() });
    }
    form.reset();
    atualizarContador();
    pedirRolagem = true;
    desenhar();
    petalas(14);
  });

  lista.addEventListener("click", async (e) => {
    const apagar = e.target.closest(".apagar-recado");
    if (apagar) {
      if (!confirm("Apagar este recado? Não tem como desfazer.")) return;
      apagar.disabled = true;
      try {
        await iniciarFirebase().collection("mural").doc(apagar.closest(".bilhete").dataset.id).delete();
      } catch (erro) {
        console.error(erro);
        apagar.disabled = false;
        alert("Não consegui apagar agora. Tente de novo.");
      }
      return;
    }
    // Coração para reagir a um recado (curtida fica só neste navegador, não é enviada à planilha)
    const b = e.target.closest(".curtir");
    if (!b) return;
    const k = decodeURIComponent(b.closest(".bilhete").dataset.chave);
    const likes = lerLikes();
    likes[k] = (likes[k] || 0) + 1;
    salvarLikes(likes);
    desenhar();
  });
}

// ===== NOVA FUNÇÃO: Playlist da Festa =====
// Cada convidado sugere uma música para a pista. Fica salvo no navegador de quem
// sugeriu (mesmo esquema do Mural) e cada sugestão ganha um link para ouvir no Spotify.
function playlist() {
  const chave = "playlist-festa";
  const form = $("#playlist-form"), lista = $("#playlist-lista"), aviso = $("#playlist-aviso");
  // sugestões que este aparelho enviou (cada uma guarda o código do registro no banco)
  let minhas = lerJson(chave, []);
  const salvar = () => LS.setItem(chave, JSON.stringify(minhas));

  const desenhar = () => {
    lista.innerHTML = minhas.length
      ? minhas.map((m) => `<div class="musica">
          <span class="disco" aria-hidden="true"></span>
          <div class="info">
            <p class="titulo-musica">${escaparHtml(m.musica)}</p>
            ${m.artista ? `<p class="artista">${escaparHtml(m.artista)}</p>` : ""}
            <p class="musica-quem">sugestão de ${escaparHtml(m.nome)}</p>
          </div>
          <a class="ouvir" href="https://open.spotify.com/search/${encodeURIComponent([m.musica, m.artista].filter(Boolean).join(" "))}" target="_blank" rel="noopener">Ouvir ▸</a>
        </div>`).reverse().join("")
      : `<p class="playlist-vazio">${RAMO}<span>Seja a primeira pessoa a sugerir uma música ♪</span>${RAMO}</p>`;
  };
  desenhar();
  form.addEventListener("input", () => (aviso.textContent = ""));

  // se o casal apagou alguma sugestão no painel, ela some daqui também
  // Confere com as músicas que existem no banco deste convite. Pelo código, quando há; pelo
  // conteúdo (nome, música e artista), para as enviadas antes desse controle. O que não existe mais some.
  const d = iniciarFirebase();
  if (d && minhas.length) {
    d.collection("playlist").where("convite", "==", emailDoConvite(grupo.id)).get()
      .then((snap) => {
        const docs = snap.docs.map((x) => ({ id: x.id, ...x.data() }));
        const chaveIgual = (a, b) => `${a.nome}|${a.musica}|${a.artista || ""}` === `${b.nome}|${b.musica}|${b.artista || ""}`;
        const usados = new Set();
        minhas = minhas.map((m) => {
          const achado = (m.id && docs.find((x) => x.id === m.id)) || docs.find((x) => !usados.has(x.id) && chaveIgual(x, m));
          if (!achado || usados.has(achado.id)) return null;
          usados.add(achado.id);
          return { ...m, id: achado.id };
        }).filter(Boolean);
        salvar();
        desenhar();
      })
      .catch((erro) => console.error(erro)); // sem conexão: a lista fica como está
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nome = $("#playlist-nome").value.trim();
    const musica = $("#playlist-musica").value.trim();
    const artista = $("#playlist-artista").value.trim();
    if (!nome || !musica) {
      aviso.textContent = "Preencha seu nome e o nome da música antes de enviar.";
      return;
    }
    aviso.textContent = "";
    const item = { nome, musica, artista };
    minhas.push(item);
    salvar();
    form.reset();
    desenhar();
    petalas(10);
    lista.firstElementChild?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (d) {
      d.collection("playlist")
        .add({ ...item, convite: emailDoConvite(grupo.id), status: "pendente", criadoEm: firebase.firestore.FieldValue.serverTimestamp() })
        .then((ref) => { item.id = ref.id; salvar(); })
        .catch((erro) => console.error(erro));
    }
  });
}

// ===== NOVA FUNÇÃO 3: Cápsula do Tempo =====
// O convidado escreve uma mensagem para o casal e a cápsula é lacrada.
// Ela só pode ser aberta a partir da data do casamento (DATA_CASAMENTO),
// com um pequeno ritual de lacre e revelação.
function mostrarAvisoCapsula() {
  const a = $("#capsula-corpo");
  if (a) a.insertAdjacentHTML("beforeend", '<p class="capsula-intro">Não foi possível lacrar agora. Tente de novo em instantes.</p>');
}
function capsulaDoTempo() {
  const chave = `capsula-${grupo.id}`;
  const botao = $("#abrir-capsula"), icone = $("#capsula-icone"), corpo = $("#capsula-corpo");
  botao.hidden = false;

  const estado = () => progresso.capsula; // do Firestore
  const liberada = () => new Date() >= DATA_CASAMENTO;

  const atualizarIcone = () => {
    const c = estado();
    icone.textContent = !c ? "✉" : liberada() ? "🎉" : "💌";
  };
  atualizarIcone();

  const render = () => {
    const c = estado();
    if (!c) {
      corpo.innerHTML = `<p class="capsula-intro">Escreva algo para Julia &amp; Junior — um desejo, uma memória ou um conselho. Vamos guardar sua mensagem lacrada até o dia do casamento.</p>
        <textarea id="capsula-texto" maxlength="400" placeholder="Queridos Julia e Junior..."></textarea>
        <button id="capsula-selar" type="button">LACRAR CÁPSULA 🔏</button>`;
      $("#capsula-selar").onclick = () => {
        const texto = $("#capsula-texto").value.trim();
        if (!texto) return;
        const em = new Date().toISOString();
        progresso.capsula = { texto, em };
        iniciarFirebase().collection("capsulas").doc(grupo.id)
          .set({ grupo: grupo.id, texto, em })
          .catch((erro) => { console.error(erro); progresso.capsula = null; render(); mostrarAvisoCapsula(); });
        atualizarIcone();
        render();
        petalas(18);
      };
    } else if (!liberada()) {
      const d = diasQueFaltam();
      corpo.innerHTML = `<div class="capsula-lacrada">
        <div class="lacre">🔏</div>
        <p>Sua cápsula está lacrada e será aberta automaticamente no dia do casamento.</p>
        <p class="capsula-contagem">Faltam <b>${d}</b> dia${d === 1 ? "" : "s"}.</p>
      </div>`;
    } else {
      corpo.innerHTML = `<div class="capsula-aberta">
        <p class="capsula-selo">✦ Chegou o grande dia! ✦</p>
        <blockquote>${escaparHtml(c.texto)}</blockquote>
        <p class="capsula-data">Escrita em ${new Date(c.em).toLocaleDateString("pt-BR")}</p>
      </div>`;
      petalas(24);
    }
  };

  botao.onclick = () => { render(); $("#capsula").showModal(); };
  $("#fechar-capsula").onclick = () => $("#capsula").close();
}

// Contagem regressiva em "cartões" (dias, horas, minutos e segundos), ao vivo
let cronometro;
function contagem() {
  const el = $("#contagem");
  const data = DATA_CASAMENTO.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  el.innerHTML = `<p class="contagem-titulo">Faltam para o nosso grande dia</p>
    <div class="contagem-relogio" role="timer" aria-label="Contagem regressiva para o casamento">
      ${[["d", "dias"], ["h", "horas"], ["m", "minutos"], ["s", "segundos"]].map(([k, r], i) =>
        `${i ? '<span class="contagem-sep" aria-hidden="true">✦</span>' : ""}<div class="un"><span class="num" data-k="${k}">00</span><span class="rot">${r}</span></div>`).join("")}
    </div>
    <p class="contagem-data">${data.charAt(0).toUpperCase() + data.slice(1)}</p>`;
  const nums = {};
  el.querySelectorAll(".num").forEach((n) => (nums[n.dataset.k] = n));
  const pad = (n) => String(n).padStart(2, "0");
  const atualizar = () => {
    const d = diasQueFaltam();
    if (d <= 0) {
      el.classList.add("chegou");
      el.innerHTML = `<p class="contagem-titulo">Chegou o grande dia</p><p class="contagem-festa">✦ Hoje é dia de celebrar ✦</p>`;
      clearInterval(cronometro);
      return;
    }
    // "dias" = dias do calendário (igual às outras contagens); o relógio mostra o tempo até o fim de hoje
    const agora = new Date();
    const falta = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1) - agora;
    const v = { d, h: Math.floor(falta / 36e5), m: Math.floor((falta % 36e5) / 6e4), s: Math.floor((falta % 6e4) / 1e3) };
    for (const k in v) {
      const novo = k === "d" && v.d > 99 ? String(v.d) : pad(v[k]);
      if (nums[k].textContent === novo) continue;
      nums[k].textContent = novo;
      if (!calmo) { nums[k].classList.remove("tic"); void nums[k].offsetWidth; nums[k].classList.add("tic"); }
    }
  };
  atualizar();
  el.hidden = false;
  clearInterval(cronometro);
  cronometro = setInterval(atualizar, 1000);
}

// Botões "salvar na agenda": link do Google Agenda e link direto para Apple/iOS (sem baixar arquivo .ics)
function agendaDoEvento(temFimDeSemana) {
  const box = $("#agendar");
  const ymd = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const dia = (n) => new Date(DATA_CASAMENTO.getFullYear(), DATA_CASAMENTO.getMonth(), DATA_CASAMENTO.getDate() + n);
  const ini = ymd(dia(temFimDeSemana ? -1 : 0)), fim = ymd(dia(temFimDeSemana ? 2 : 1)); // o fim do dia inteiro é exclusivo
  const titulo = "Casamento Julia & Junior", local = SITE.endereco;
  const google = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(titulo)}&dates=${ini}/${fim}&location=${encodeURIComponent(local)}`;
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Julia e Junior//Casamento//PT", "BEGIN:VEVENT", `UID:casamento-${ini}@juliaejunior`, `DTSTAMP:${ymd(new Date())}T000000Z`,
    `DTSTART;VALUE=DATE:${ini}`, `DTEND;VALUE=DATE:${fim}`, `SUMMARY:${titulo}`, `LOCATION:${local.replace(/,/g, "\\,")}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  // Link direto (sem download forçado) para que iOS/Apple Calendar abra o convite de evento nativamente
  const apple = `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
  box.innerHTML = `<a class="agendar-btn" href="${google}" target="_blank" rel="noopener">Salvar no Google Agenda</a><a class="agendar-btn" id="agendar-ios" href="${apple}" rel="noopener">Adicionar à Agenda (iPhone)</a>`;
  $("#agendar-ios").onclick = () => petalas(8);
  box.hidden = false;
}

// Linha do tempo em aquarela (Nossa História)
function linhaDoTempo(itens) {
  return `<ol class="tempo">${itens.map(([ano, t]) => `<li><span class="ano">${ano}</span><span class="ponto"></span><span class="fato">${t}</span></li>`).join("")}</ol>`;
}

// Hashtag exibida no rodapé (apenas decorativa, sem ação de copiar)
function hashtagRodape() {
  const el = $("#hashtag");
  if (!SITE.hashtag) { el.hidden = true; return; }
  el.textContent = SITE.hashtag;
}

function avisoFlutuante(el, msg) {
  const d = criar("span", msg, "flutua");
  el.style.position = "relative";
  el.append(d);
  setTimeout(() => d.remove(), 1600);
}

// Botão flutuante de voltar ao topo
function botaoTopo() {
  const b = $("#topo");
  addEventListener("scroll", () => b.classList.toggle("ver", scrollY > 500), { passive: true });
  b.onclick = () => scrollTo({ top: 0, behavior: "smooth" });
}

// Menu: destaca a seção visível e mostra o progresso da leitura
function navegacao() {
  const links = [...document.querySelectorAll(".barra a")];
  const alvos = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const olho = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    links.forEach((a) => a.classList.toggle("ativo", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  alvos.forEach((el) => olho.observe(el));

  const progresso = document.querySelector(".progresso");
  addEventListener("scroll", () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progresso.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  }, { passive: true });
}

// ===== Ampliar foto ao tocar (com X para fechar) =====
function ampliarFoto(src, alt) {
  let z = document.getElementById("zoom");
  if (!z) {
    z = document.createElement("dialog");
    z.id = "zoom";
    z.innerHTML = '<button type="button" class="zoom-x" aria-label="Fechar foto">×</button><img alt="">';
    z.addEventListener("click", (e) => { if (e.target === z || e.target.closest(".zoom-x")) z.close(); });
    document.body.append(z);
  }
  const img = z.querySelector("img");
  img.src = src; img.alt = alt || "";
  z.showModal();
}
document.addEventListener("click", (e) => {
  const img = e.target.closest(".cr-slide img, .fotos-mural img");
  if (img && img.getAttribute("src")) ampliarFoto(img.src, img.alt);
});


// ===== HALL DOS PADRINHOS E MADRINHAS (dados em conteudo.js → HALL_PADRINHOS) =====
const anosDesde = (ano) => {
  if (!ano) return "";
  const anos = new Date().getFullYear() - ano;
  return anos <= 0 ? `desde ${ano}` : `há ${anos} ${anos === 1 ? "ano" : "anos"} (desde ${ano})`;
};
const inicialDe = (nome) => nome.split(/\s+/).slice(0, 2).map((x) => x[0] || "").join("").toUpperCase();
const papelDe = (p) => (p.papel === "padrinho" ? "Padrinho" : p.papel === "madrinha" ? "Madrinha" : "");
// foto da pessoa; sem arquivo (ou se falhar ao carregar), aparece a inicial no lugar
function fotoDoHall(src, nome, classe) {
  const quadro = criar("div", "", `hall-foto ${classe}`);
  const semFoto = () => { quadro.replaceChildren(); quadro.classList.add("sem-foto"); quadro.textContent = inicialDe(nome); };
  if (!src) { semFoto(); return quadro; }
  const img = document.createElement("img");
  img.alt = `Foto de ${nome}`;
  img.loading = "lazy";
  img.onerror = semFoto;
  img.src = src;
  quadro.append(img);
  return quadro;
}
function bloco(rotulo, texto, classe) {
  if (!texto) return null;
  const d = criar("div", "", `perfil-bloco ${classe || ""}`.trim());
  d.append(criar("span", rotulo, "perfil-rotulo"), criar("p", texto, "perfil-texto"));
  return d;
}
function abrirPerfilDoHall(p) {
  const corpo = $("#perfil-corpo");
  const nome = criar("h3", p.nome, "perfil-nome");
  nome.id = "perfil-nome";
  const idade = p.idade ? criar("p", `${p.idade} anos`, "perfil-idade") : null;
  const fechar = criar("button", "Fechar", "hall-fechar");
  fechar.type = "button";
  fechar.onclick = () => $("#perfil-padrinho").close();
  corpo.replaceChildren(
    fotoDoHall(p.foto, p.nome, "perfil-foto"),
    ...[criar("p", papelDe(p), "perfil-papel"), nome, idade,
      bloco("Relação com os noivos", p.relacao),
      bloco("Nos conhecemos", anosDesde(p.desde)),
      bloco("Curiosidade", p.curiosidade),
      bloco("Mensagem dos noivos", p.mensagem, "perfil-mensagem")].filter(Boolean),
    fechar
  );
  $("#perfil-padrinho").showModal();
}
// números romanos para ordenar as pessoas no hall (I, II, III…)
const romano = (n) => ["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX"][n - 1] || String(n);
function hallDePadrinhos() {
  const pessoas = Array.isArray(HALL_PADRINHOS) ? HALL_PADRINHOS : [];
  const raiz = criar("div", "", "hall");
  // cabeçalho: abre o hall com uma frase de carinho e o total de pessoas
  const topo = criar("header", "", "hall-topo");
  topo.append(criar("span", "Hall de honra", "hall-kicker"), criar("p", "Estas pessoas estarão ao nosso lado no grande dia.", "hall-intro"));
  if (pessoas.length) topo.append(criar("span", pessoas.length === 1 ? "1 pessoa especial" : `${pessoas.length} pessoas especiais`, "hall-contagem"));
  raiz.append(topo, criar("div", "", "hall-divisor"));
  raiz.lastChild.append(criar("span", "❦"));
  if (!pessoas.length) {
    raiz.append(criar("p", "Estamos preparando este espaço com muito carinho. Volte em breve! ✦", "hall-vazio"));
    return raiz;
  }
  const grade = criar("div", "", "hall-grade");
  pessoas.forEach((p, i) => {
    const cartao = criar("button", "", "hall-cartao");
    cartao.type = "button";
    cartao.style.setProperty("--i", i);
    cartao.setAttribute("aria-label", `Ver perfil de ${p.nome}`);
    const moldura = criar("div", "", "hall-moldura");
    moldura.append(fotoDoHall(p.foto, p.nome, "hall-foto-cartao"));
    const info = criar("span", "", "hall-info");
    info.append(criar("span", romano(i + 1), "hall-ordem"), criar("span", papelDe(p), "hall-papel"), criar("span", p.nome, "hall-nome"));
    if (p.relacao) info.append(criar("span", p.relacao, "hall-relacao"));
    cartao.append(moldura, info);
    cartao.onclick = () => abrirPerfilDoHall(p);
    grade.append(cartao);
  });
  raiz.append(grade);
  return raiz;
}

// ===== HOSPEDAGEM: carrossel com 8 espaços para fotos (deslizar, setas, pontinhos e teclado) =====
function carrosselDoResort(s) {
  const total = s.fotos.length;
  const raiz = criar("div", "", "carrossel-resort");
  raiz.setAttribute("role", "region");
  raiz.setAttribute("aria-roledescription", "carrossel");
  raiz.setAttribute("aria-label", `Fotos de ${s.nome}`);
  const trilho = criar("div", "", "cr-trilho");
  trilho.tabIndex = 0;
  s.fotos.forEach((src, i) => {
    const legenda = (s.legendas && s.legendas[i]) || "";
    const fig = criar("figure", "", "cr-slide");
    fig.setAttribute("aria-label", `${i + 1} de ${total}`);
    const img = document.createElement("img");
    img.alt = legenda ? `${legenda}, ${s.nome}` : `${s.nome}, foto ${i + 1}`;
    img.loading = "lazy";
    // sem arquivo ainda: o espaço mostra o número e a legenda no lugar da foto
    img.onerror = () => { img.remove(); fig.classList.add("vazia"); };
    img.src = src;
    fig.append(criar("span", `Espaço ${i + 1}`, "cr-vazio"), img, criar("figcaption", legenda, "cr-legenda"));
    trilho.append(fig);
  });

  const largura = () => trilho.clientWidth || 1;
  const atual = () => Math.min(total - 1, Math.max(0, Math.round(trilho.scrollLeft / largura())));
  const ir = (i) => trilho.scrollTo({ left: i * largura(), behavior: calmo ? "auto" : "smooth" });

  const seta = (txt, nome, passo) => {
    const b = criar("button", txt, "cr-seta");
    b.type = "button";
    b.setAttribute("aria-label", nome);
    b.onclick = () => ir((atual() + passo + total) % total);
    return b;
  };
  const contador = criar("span", "", "cr-contador");
  const pontos = criar("div", "", "cr-pontos");
  const bolinhas = s.fotos.map((_, i) => {
    const b = criar("button", "", "cr-ponto");
    b.type = "button";
    b.setAttribute("aria-label", `Ir para o espaço ${i + 1}`);
    b.onclick = () => ir(i);
    pontos.append(b);
    return b;
  });
  const marcar = () => {
    const i = atual();
    bolinhas.forEach((b, n) => b.classList.toggle("ativo", n === i));
    contador.textContent = `${i + 1} / ${total}`;
  };
  trilho.addEventListener("scroll", () => requestAnimationFrame(marcar), { passive: true });
  trilho.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); ir((atual() + 1) % total); }
    if (e.key === "ArrowLeft") { e.preventDefault(); ir((atual() - 1 + total) % total); }
  });
  marcar();

  const controles = criar("div", "", "cr-controles");
  controles.append(seta("‹", "Foto anterior", -1), contador, seta("›", "Próxima foto", 1));
  raiz.append(trilho, controles, pontos);
  return raiz;
}

function abrirSecao(s) {
  $("#secao-titulo").textContent = s.nome;
  // remove ações (ex.: "Abrir no Google Maps") deixadas por uma seção aberta antes,
  // para que apareçam só na aba que realmente tem relação com elas
  document.querySelectorAll("#secao .secao-acoes").forEach((el) => el.remove());
  if (s.hall) {
    $("#secao-texto").replaceChildren(hallDePadrinhos());
    $("#secao").showModal();
    return;
  }
  let nos = [
    ...(s.texto || []).map((t) => criar("p", t)),
    ...(s.perguntas || []).map(([q, r]) => {
      const d = document.createElement("details");
      d.append(criar("summary", q), criar("p", r));
      return d;
    })
  ];
  if (s.fotos) nos.push(carrosselDoResort(s));
  if (s.linha) {
    const div = document.createElement("div");
    div.innerHTML = linhaDoTempo(s.linha);
    nos.push(div.firstChild);
  }
  $("#secao-texto").replaceChildren(...nos);
  if (s.link) {
    const acoes = criar("div", "", "secao-acoes");
    const a = criar("a", s.link[0], "mapa");
    a.href = s.link[1]; a.target = "_blank"; a.rel = "noopener";
    acoes.append(a);
    $("#secao-texto").after(acoes);
  }
  $("#secao").showModal();
}
$("#fechar").onclick = () => $("#secao").close();
$("#sair").onclick = () => sairDoConvite();
