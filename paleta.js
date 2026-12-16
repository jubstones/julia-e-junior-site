// ===== PALETA DA CELEBRAÇÃO (seção Traje) =====
// Cores como inspiração para o traje. Não são regras.
const PALETA_CASAMENTO = [
  { nome: "Burgundy", cor: "#762B3A", uso: "Destaque elegante, em acessórios, lenços ou detalhes." },
  { nome: "Navy blue", cor: "#263F53", uso: "Base sofisticada para ternos e vestidos." },
  { nome: "Rust", cor: "#A6533B", uso: "Calor e contraste em gravatas, lenços e bolsas." },
  { nome: "Terracotta", cor: "#C6785D", uso: "Tom suave que conversa com o clima da praia." },
  { nome: "Sage green", cor: "#87927A", uso: "Frescor para peças leves e de dia." },
  { nome: "Ivory", cor: "#F6EFE5", uso: "Neutro para camisas, blusas e detalhes claros." }
];

function montarPaleta() {
  document.getElementById("paleta-corpo").innerHTML = `
    <header class="pa-capa">
      <p class="pa-kicker">Paleta da celebração</p>
      <h2 id="paleta-titulo">Cores do nosso casamento</h2>
      <p>Use estas cores como referência, sem precisar seguir todas.</p>
    </header>
    <div class="pa-faixa" aria-hidden="true">
      ${PALETA_CASAMENTO.map((c) => `<i style="background:${c.cor}"></i>`).join("")}
    </div>
    <ul class="pa-lista">
      ${PALETA_CASAMENTO.map((c, n) => `<li style="--d:${n * 80}ms">
        <span class="pa-bolinha" style="background:${c.cor}"></span>
        <div><strong>${c.nome}</strong><span class="pa-hex">${c.cor}</span><p>${c.uso}</p></div>
      </li>`).join("")}
    </ul>
    <p class="pa-rodape">Inspirações, não regras. O traje oficial, quando for definido, será publicado aqui no site.</p>
    <div class="pa-acoes"><button type="button" id="paleta-fechar">Fechar</button></div>`;
  document.getElementById("paleta-fechar").onclick = () => document.getElementById("paleta").close();
}

function abrirPaleta() {
  montarPaleta();
  document.getElementById("secao").close();
  document.getElementById("paleta").showModal();
}

// Acrescenta o botão à seção Traje (sem mexer em oficial.js) e ajusta o tamanho da janela de Hospedagem
(() => {
  const abrirSecaoOriginal = window.abrirSecao;
  window.abrirSecao = function (s) {
    abrirSecaoOriginal(s);
    document.getElementById("secao").classList.toggle("grande", !!s.grande);
    if (!s.paleta) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pa-abrir";
    b.innerHTML = "Ver paleta da celebração <span aria-hidden=\"true\">▸</span>";
    b.onclick = () => abrirPaleta();
    document.getElementById("secao-texto").append(b);
  };
})();
