// Mensagens da primeira página (os convites ficam no Firebase, não neste arquivo)
const MENSAGENS = {
  vazia: "Digite a senha do convite.",
  errada: "Senha incorreta. Confira o seu convite.",
  semLink: "Abra o link que chegou com o seu convite.",
  erro: "Não foi possível verificar agora. Tente de novo em instantes."
};

const $ = (s) => document.querySelector(s);
const criar = (tag, texto, classe) => {
  const el = document.createElement(tag);
  el.textContent = texto;
  if (classe) el.className = classe;
  return el;
};
const form = $("#form"), campo = $("#senha"), aviso = $("#aviso"), botaoEntrar = form.querySelector("button[type=submit]");
const idDoLink = new URLSearchParams(location.search).get("c");
let grupo = null; // o convite só existe aqui, depois que o Firebase confirma a senha

// Cada convite tem uma conta no Firebase Authentication (criada pelos noivos), com o e-mail
// abaixo e a senha do convite. Quem confere a senha é o Firebase, pela internet.
// A sessão fica salva neste aparelho até a pessoa tocar em "Sair", então atualizar a
// página não desloga. Ela usa um app Firebase próprio ("convites"), separado do painel
// dos noivos, para que um login não derrube o outro no mesmo navegador.
// Este domínio precisa ser o mesmo de publicar-convites.html e de firestore.rules.
const DOMINIO_LOGIN = "convites.julia-e-junior.com";
const emailDoGrupo = (id) => `${id}@${DOMINIO_LOGIN}`;
const NOME_APP_CONVITES = "convites";

let authConvite = null, dbConvite = null, prontoAcesso = null;
// app Firebase exclusivo dos convites (também usado por oficial.js para RSVP, recados etc.)
function appDoConvite() {
  if (!window.firebase || !SITE.firebase || !SITE.firebase.projectId) return null;
  return firebase.apps.find((a) => a.name === NOME_APP_CONVITES)
    || firebase.initializeApp(SITE.firebase, NOME_APP_CONVITES);
}
// Prepara a autenticação uma única vez (depois do carregamento dos scripts do Firebase)
function prepararAcesso() {
  if (!prontoAcesso) {
    prontoAcesso = (async () => {
      const app = appDoConvite();
      if (!app) throw new Error("firebase indisponível");
      authConvite = app.auth();
      dbConvite = app.firestore();
      await authConvite.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
    })();
    prontoAcesso.catch((erro) => { console.error(erro); prontoAcesso = null; });
  }
  return prontoAcesso;
}

// Códigos que o Firebase devolve quando a senha (ou o link) não confere
const CODIGOS_SENHA_ERRADA = ["auth/invalid-credential", "auth/invalid-login-credentials", "auth/wrong-password", "auth/user-not-found"];

function mostrarAviso(chave) {
  aviso.textContent = MENSAGENS[chave];
  form.classList.remove("treme");
  void form.offsetWidth; // reinicia a animação
  form.classList.add("treme");
}

// Carrega o convite deste grupo (já com a sessão válida) e mostra a dedicatória
async function abrirConvite() {
  const documento = await dbConvite.collection("convites").doc(idDoLink).get();
  if (!documento.exists) throw new Error("convite sem dados");
  grupo = { id: idDoLink, ...documento.data() };
  adaptarGrupo(grupo); // gênero: ajusta saudação, carinho, mensagem e a carta de abertura
  voltou = await registrarVisita(idDoLink);
  // progresso (RSVP, padrinhos, músicas) vem do Firestore, para aparecer em qualquer aparelho
  await carregarProgressoDoFirestore(grupo);
  mostrarDedicatoria();
}

// Ao abrir ou atualizar a página: se este aparelho já tem a sessão deste convite, entra direto.
// Se a sessão for de OUTRO convite, ela é encerrada e a senha deste grupo é pedida.
async function retomarSessao() {
  if (!idDoLink) return;
  try {
    await prepararAcesso();
    const usuario = await new Promise((resolver) => {
      const parar = authConvite.onAuthStateChanged((u) => { parar(); resolver(u); });
    });
    if (!usuario) return;
    if ((usuario.email || "").toLowerCase() !== emailDoGrupo(idDoLink).toLowerCase()) {
      await authConvite.signOut();
      return;
    }
    await abrirConvite();
  } catch (erro) {
    console.error(erro); // sem problema: a tela de senha continua disponível
  }
}
addEventListener("load", retomarSessao); // depois que os scripts do Firebase carregaram

// Botão "Sair": encerra a sessão deste aparelho e volta para a tela de senha
async function sairDoConvite() {
  try { if (authConvite) await authConvite.signOut(); } catch (erro) { console.error(erro); }
  location.reload();
}

let entrando = false;
async function entrar(evento) {
  evento.preventDefault();
  if (entrando) return;
  const valor = campo.value.trim().toLowerCase();
  if (!valor) return mostrarAviso("vazia");
  if (!idDoLink) return mostrarAviso("semLink");

  entrando = true;
  botaoEntrar.disabled = true;
  try {
    await prepararAcesso();
    await authConvite.signInWithEmailAndPassword(emailDoGrupo(idDoLink), valor);
    await abrirConvite();
  } catch (erro) {
    grupo = null;
    if (authConvite && authConvite.currentUser) await authConvite.signOut().catch(() => {});
    mostrarAviso(CODIGOS_SENHA_ERRADA.includes(erro.code) ? "errada" : "erro");
  } finally {
    entrando = false;
    botaoEntrar.disabled = false;
  }
}

form.addEventListener("submit", entrar);
campo.addEventListener("input", () => (aviso.textContent = ""));

// Olho (ícone SVG) para mostrar/ocultar a senha digitada
const olho = $("#olho");
olho.addEventListener("click", () => {
  const vaiMostrar = campo.type === "password";
  campo.type = vaiMostrar ? "text" : "password";
  olho.classList.toggle("ativo", vaiMostrar);
  olho.setAttribute("aria-label", vaiMostrar ? "Ocultar senha" : "Mostrar senha");
  campo.focus({ preventScroll: true });
});

// Conta as visitas deste convite no banco (vale em qualquer aparelho e o painel consegue zerar).
// Retorna true a partir da 2ª visita.
async function registrarVisita(id) {
  const ref = dbConvite.collection("visitas").doc(id);
  try {
    const antes = await ref.get();
    const anteriores = antes.exists ? Number(antes.data().n) || 0 : 0;
    await ref.set({ n: anteriores + 1 });
    return anteriores >= 1;
  } catch (erro) {
    console.error(erro);
    return false; // sem conexão: trata como primeira visita
  }
}

let voltou = false; // true a partir da 2ª visita deste convite
function mostrarDedicatoria() {
  $("#abrir").hidden = voltou;
  $("#opcoes-retorno").hidden = !voltou;
  $("#saudacao").textContent = grupo.saudacao;
  $("#carinho").textContent = grupo.carinho;
  $("#mensagem").replaceChildren(...grupo.mensagem.map((t) => criar("p", t)));
  const entrar = () => {
    $("#entrada").hidden = true;
    $("#dedicatoria").hidden = false;
    window.scrollTo(0, 0);
    petalas(24);
  };
  if (calmo) return entrar();
  $("#entrada").classList.add("saindo"); // some com blur suave e só então mostra a dedicatória
  setTimeout(entrar, 550);
}

// A abertura do convite (envelope grande) fica em extras.js
$("#abrir").addEventListener("click", () => animarAberturaDoConvite());
// 2ª visita em diante: escolher entre a abertura de novo ou ir direto às informações
$("#reabrir").addEventListener("click", () => animarAberturaDoConvite());
$("#ir-direto").addEventListener("click", () => mostrarOficial());

// Pétalas em aquarela
const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
function petalas(n) {
  if (calmo) return;
  let onde = document.body;
  // com pop-up aberto, as pétalas caem numa camada própria: dentro do <dialog> elas criavam barra de rolagem
  if (document.querySelector("dialog[open]")) {
    onde = criar("div", "", "chuva");
    if (!onde.showPopover) return;
    onde.popover = "manual";
    document.body.append(onde);
    onde.showPopover();
    setTimeout(() => onde.remove(), 10000);
  }
  const cores = ["#762B3A", "#A6533B", "#C6785D", "#87927A"];
  for (let i = 0; i < n; i++) {
    const p = criar("i", "", "petala");
    p.style.cssText = `left:${Math.random() * 100}vw;background:${cores[i % 4]};animation-duration:${4 + Math.random() * 4}s;animation-delay:${Math.random() * 1.5}s;--x:${Math.random() * 200 - 100}px`;
    p.onanimationend = () => p.remove();
    onde.append(p);
  }
}
// Toque ou clique no cenário solta algumas pétalas
document.addEventListener("click", (e) => {
  if (!e.target.closest("input, button, dialog, a, summary")) petalas(5);
});

// Mancha de tinta discreta ao tocar em qualquer botão (cor clara em botões escuros, escura nos demais)
function corDeFundoEscura(el) {
  const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
  if (!m) return false;
  const [r, g, b] = m.map(Number);
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}
document.addEventListener("click", (e) => {
  if (calmo) return;
  const b = e.target.closest("button");
  if (!b) return;
  const r = b.getBoundingClientRect();
  const tam = Math.hypot(r.width, r.height) * 1.1;
  const onda = criar("span", "", "ripple" + (corDeFundoEscura(b) ? " claro" : ""));
  onda.style.cssText = `width:${tam}px;height:${tam}px;left:${e.clientX - r.left - tam / 2}px;top:${e.clientY - r.top - tam / 2}px`;
  b.append(onda);
  onda.addEventListener("animationend", () => onda.remove());
});

// A logo (os anéis entrelaçados) reage ao toque com um brilho suave + poucas pétalas
document.addEventListener("click", (e) => {
  const logo = e.target.closest(".logo");
  if (!logo || calmo) return;
  logo.classList.remove("logo-pulso");
  void logo.offsetWidth; // reinicia a animação se clicarem de novo rápido
  logo.classList.add("logo-pulso");
  petalas(6);
});

// ===== Pop-ups: saída suave e Esc/Voltar fecham com a mesma animação =====
(() => {
  const fecharDeVerdade = HTMLDialogElement.prototype.close;
  const abrirDeVerdade = HTMLDialogElement.prototype.showModal;
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  HTMLDialogElement.prototype.showModal = function (...args) {
    this.classList.remove("saindo"); // reabrir cancela uma saída em andamento
    return abrirDeVerdade.apply(this, args);
  };
  HTMLDialogElement.prototype.close = function (valor) {
    if (!this.open) return fecharDeVerdade.call(this, valor);
    if (this.classList.contains("saindo") || reduzido) return fecharDeVerdade.call(this, valor);
    this.classList.add("saindo");
    const dlg = this;
    setTimeout(() => {
      if (!dlg.classList.contains("saindo")) return; // foi reaberto nesse meio-tempo
      dlg.classList.remove("saindo");
      fecharDeVerdade.call(dlg, valor);
    }, 280);
  };
  // Esc (e o Voltar do celular) passa pela mesma saída suave
  document.addEventListener("cancel", (e) => {
    if (e.target instanceof HTMLDialogElement) { e.preventDefault(); e.target.close(); }
  }, true);
})();

