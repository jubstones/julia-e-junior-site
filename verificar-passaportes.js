// Confere os passaportes ANTES de publicar: números únicos, sequenciais e fotos existentes.
// Uso (no computador de vocês, na pasta do site):   node verificar-passaportes.js
// Lê o dados.js local. Não envia nada para a internet e não altera nenhum arquivo.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const arquivo = path.join(__dirname, "dados.js");
if (!fs.existsSync(arquivo)) {
  console.error("dados.js não encontrado nesta pasta.");
  process.exit(1);
}
const contexto = {};
vm.createContext(contexto);
vm.runInContext(fs.readFileSync(arquivo, "utf8") + "\n;this.__GRUPOS = typeof GRUPOS !== 'undefined' ? GRUPOS : [];", contexto);
const grupos = contexto.__GRUPOS;

const pessoas = [];
grupos.forEach((g) => (g.pessoas || []).forEach((p) => pessoas.push({ grupo: g.id, ...p })));

const problemas = [];
const usados = new Map();
pessoas.forEach((p) => {
  const bruto = String(p.numero ?? "").trim();
  if (!bruto) {
    problemas.push(`${p.nome} (${p.grupo}): sem "numero" — o passaporte mostraria "—".`);
    return;
  }
  const n = bruto.replace(/\D/g, "").padStart(3, "0");
  if (!/^\d{3,}$/.test(n) || bruto !== n && bruto !== String(Number(n))) {
    problemas.push(`${p.nome} (${p.grupo}): número "${bruto}" inválido. Use 001, 002, 003…`);
  }
  if (usados.has(n)) problemas.push(`Número ${n} repetido: ${usados.get(n)} e ${p.nome} (${p.grupo}).`);
  else usados.set(n, `${p.nome} (${p.grupo})`);

  if (!p.foto) problemas.push(`${p.nome} (${p.grupo}): sem "foto" — a equipe não consegue conferir.`);
  else if (!/^https?:\/\//.test(p.foto) && !fs.existsSync(path.join(__dirname, p.foto))) {
    problemas.push(`${p.nome} (${p.grupo}): foto "${p.foto}" não encontrada.`);
  }
});

// tabela resumida
const ordenados = [...pessoas].sort((a, b) => String(a.numero).localeCompare(String(b.numero), "pt-BR", { numeric: true }));
console.log("\nNº   Nome                          Grupo              Dias             Foto");
console.log("---  ----------------------------  -----------------  ---------------  ----");
ordenados.forEach((p) => {
  const n = String(p.numero ?? "—").replace(/\D/g, "").padStart(3, "0");
  const dias = ["sexta", "sabado", "domingo"].filter((d) => p[d]).map((d) => d[0].toUpperCase()).join("") || "—";
  const tipo = p.padrinho ? " (padrinho/madrinha)" : "";
  console.log(`${n.padEnd(3)}  ${(p.nome + tipo).slice(0, 28).padEnd(28)}  ${String(p.grupo).slice(0, 17).padEnd(17)}  ${dias.padEnd(15)}  ${p.foto ? "sim" : "FALTA"}`);
});

const maior = Math.max(0, ...[...usados.keys()].map(Number));
const livres = [];
for (let i = 1; i <= maior && livres.length < 5; i++) if (!usados.has(String(i).padStart(3, "0"))) livres.push(String(i).padStart(3, "0"));
console.log(`\n${pessoas.length} pessoa(s). Próximo número livre: ${String(maior + 1).padStart(3, "0")}${livres.length ? ` (lacunas: ${livres.join(", ")})` : ""}.`);

if (problemas.length) {
  console.log(`\n${problemas.length} problema(s):`);
  problemas.forEach((t) => console.log(" - " + t));
  process.exit(1);
}
console.log("\nTudo certo: números únicos e fotos encontradas.");
