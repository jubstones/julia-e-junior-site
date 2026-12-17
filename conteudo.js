// ===== PÁGINA OFICIAL: EDITE TEXTOS E DATAS AQUI =====
// Data do sábado — o dia da cerimônia e recepção (mês começa em 0: 3 = abril).
// CONFIRME O ANO: usada na contagem regressiva e para liberar a cápsula do tempo.
const DATA_CASAMENTO = new Date(2028, 3, 29);
// Prazo para confirmar ou mudar a presença. Depois dele as respostas ficam travadas.
// Formato: new Date(ano, mês - 1, dia, hora, minuto). Deixe null para não ter prazo.
// As regras do Firestore (firestore.rules) usam a MESMA data: se mudar aqui, mude lá também.
const PRAZO_CONFIRMACAO = new Date(2028, 0, 30, 23, 59); // 30/01/2028, às 23h59

// ===== HALL DOS PADRINHOS E MADRINHAS =====
// Cada item é uma pessoa. Para adicionar, copie um bloco, cole dentro dos colchetes e preencha.
// Para editar, mude o texto. Para remover, apague o bloco inteiro (com as chaves).
// Campos:
//   nome        obrigatório
//   papel       "madrinha" ou "padrinho"
//   idade       opcional (número) — deixe de fora se não quiser mostrar
//   foto        caminho da imagem, ex.: "img/padrinhos/ana.jpg" (sem arquivo, aparece a inicial)
//   relacao     como a pessoa se relaciona com vocês
//   desde       ano em que vocês se conheceram (o site calcula "há X anos")
//   curiosidade uma curiosidade sobre a pessoa
//   mensagem    a mensagem personalizada de vocês
// Exemplo (copie, preencha e cole dentro dos colchetes):

const HALL_PADRINHOS = [
 {
nome: "Ana Clara", papel: "madrinha", idade: 32, foto: "img/padrinhos/ana.jpg",
relacao: "Amiga de faculdade da Julia", desde: 2013,
curiosidade: "Foi ela quem apresentou o Junior à Julia.",
mensagem: "Ana, obrigada por estar do nosso lado em cada fase." },
  // EXEMPLO — apague este bloco antes de publicar e coloque os dados reais
  {
    nome: "Nome da Madrinha",
    papel: "madrinha",
    idade: 30,
    foto: "img/padrinhos/exemplo.jpg",
    relacao: "Amiga de faculdade da Julia",
    desde: 2013,
    curiosidade: "Curiosidade de exemplo sobre esta pessoa.",
    mensagem: "Mensagem de exemplo dos noivos para esta pessoa."
  }
];

const SITE = {
  subtitulo: "NOSSO CASAMENTO",
  versiculo: {
    texto: "Por isso, o homem deixa o seu pai e a sua mãe e se une à sua mulher, tornando-se os dois uma só carne.",
    ref: "Gênesis 2:24"
  },
  hashtag: "#JuliaEJuniorSeAmam",
  endereco: "Itamambuca Eco Resort — Ubatuba, SP",
  // Número de WhatsApp dos noivos (com código do país, só dígitos, ex: "5511999999999").
  // Se preencher, depois de confirmar presença aparece um link pronto para avisar
  // de verdade por WhatsApp — sem isso, a confirmação fica só salva no celular do
  // convidado e nunca chega até vocês.
  whatsapp: "",
  // Firebase (veja COMO-CONFIGURAR-FIREBASE.txt). Preencha com os dados do seu projeto.
  firebase: {
    apiKey: "AIzaSyA1SGp6G1PEQd6T_lg9Dh3Qc-k_XblDJvU",
    authDomain: "jesusjuniorjulia.firebaseapp.com",
    projectId: "jesusjuniorjulia",
    storageBucket: "jesusjuniorjulia.firebasestorage.app",
    messagingSenderId: "395697020013",
    appId: "1:395697020013:web:5008b03c52e330dd5f3364"
  },
  abertura: "Com muito carinho,",
  // ===== CORTEJO: textos da surpresa de padrinhos e madrinhas =====
  // {nome} vira o nome da pessoa; {titulo} vira "madrinha" ou "padrinho" ({Titulo} com inicial maiúscula); {nosso} vira "nossa" ou "nosso"; {data} = dia do aceite.
  // GÊNERO: cada pessoa em dados.js pode ter genero: "f" ou "m". Estes marcadores se ajustam sozinhos:
  // {Obrigado} (obrigado/obrigada/obrigados/obrigadas), {convidado}, {Querido}, {bemvindo}, {especial}, {nosso}.
  // Use-os também em saudacao, carinho e mensagem (dados.js) para o texto acompanhar o gênero de cada convidado.
  // (TEXTOS PROVISÓRIOS — troque pelos de vocês, ou use textoPadrinho em dados.js por pessoa)
  cortejo: {
    provocacao: "Achou mesmo que seria só mais um convite, {nome}?",
    continuar: "Continuar",
    selo: "J&J",
    titulo: "Um convite muito especial",
    convite: [
      "{nome}, entre tantas pessoas queridas, escolhemos você para estar ao nosso lado no dia mais importante das nossas vidas.",
      "Queremos que você seja {nosso} {titulo}. Sua história com a gente tornou este pedido inevitável."
    ],
    pergunta: "Você aceita?",
    aceitar: "Aceito com todo o coração",
    conversar: "Preciso conversar com vocês",
    conversarMsg: "Oi! Aqui é {nome}. Recebi o convite para ser {titulo} e preciso conversar com vocês. 💛",
    confirmado: "Você aceitou ser {nosso} {titulo} em {data}.",
    obrigado: "Obrigado por dizer sim, {nome}. Vamos viver cada instante desse caminho juntos.",
    // contagem regressiva para o casamento ({dias} = dias que faltam). Apague se não quiser.
    contagem: "Faltam {dias} dias para o grande dia.",
    fechar: "Fechar",
    conversando: "Combinado! Vamos esperar a sua mensagem. 💛",
    suspense: "Hmm… tem algo no ar",
    // quando o convite tem 2 ou mais padrinhos/madrinhas (casal), a surpresa só abre depois que
    // TODOS confirmarem presença, e vale o texto abaixo (a mulher é citada primeiro).
    // {nome} = "Jennifer e Emanuel"; {titulo} = "padrinhos"/"madrinhas"; {nosso} = "nossos"/"nossas".
    // (TEXTOS PROVISÓRIOS — troque pelos de vocês)
    casal: {
      provocacao: "Acharam mesmo que seria só mais um convite, {nome}?",
      convite: [
        "{nome}, entre tantas pessoas queridas, escolhemos vocês para estar ao nosso lado no dia mais importante das nossas vidas.",
        "Queremos que vocês sejam {nosso} {titulo}. A história de vocês com a gente tornou este pedido inevitável."
      ],
      pergunta: "Vocês aceitam?",
      aceitar: "Aceitamos com todo o coração",
      conversar: "Precisamos conversar com vocês",
      conversarMsg: "Oi! Aqui é {nome}. Recebemos o convite para sermos {titulo} e precisamos conversar com vocês. 💛",
      confirmado: "Vocês aceitaram ser {nosso} {titulo} em {data}.",
      obrigado: "Obrigado por dizerem sim, {nome}. Vamos viver cada instante desse caminho juntos.",
      conversando: "Combinado! Vamos esperar a mensagem de vocês. 💛"
    }
  },
  // cada grupo pode ter o seu próprio "convite" em dados.js
  convite: {
    um: "É um prazer imenso te convidar para viver conosco este tempo tão especial, cheio de comunhão, celebração e alegria.",
    varios: "É um prazer imenso convidar vocês para viver conosco este tempo tão especial, cheio de comunhão, celebração e alegria."
  },
  // ===== PROGRAMAÇÃO: EDITE OS HORÁRIOS AQUI =====
  // Datas provisórias, copiadas da imagem de referência. Confirme antes de enviar.
  // Cada dia tem uma lista de "horarios" no formato [horário, atividade].
  // Troque "A definir" pelo horário real assim que estiver combinado (ex.: "17h30").
  // Para incluir uma atividade nova, copie uma linha; para tirar, apague a linha.
  // Dica: também dá para preencher tudo pela aba "programacao" da planilha, sem
  // mexer nestes arquivos (veja COMO-CONFIGURAR-A-PLANILHA.txt).
  dias: {
    sexta: {
      data: "Sexta-feira, 28 de abril", faixa: "Início da experiência · 14h", titulo: "Chegada e Início da Experiência",
      descricao: "A partir das 14h, a chegada de quem vai viver o fim de semana inteiro com a gente.",
      resumo: "Chegada e Check-in", local: "(Itamambuca Eco Resort)",
      momentos: [["sol","Chegada e acolhida"],["talher","Welcome drink"],["onda","Lazer livre"],["arvore","Descanso"]],
      horarios: [
        ["14h", "Chegada e check-in dos hóspedes"],
        ["A definir", "Welcome drink"],
        ["A definir", "Jantar de boas-vindas"]
      ]
    },
    sabado: {
      data: "Sábado, 29 de abril", faixa: "Cerimônia e recepção", titulo: "O Nosso Casamento",
      descricao: "A celebração do nosso sim — cerimônia e recepção.",
      resumo: "Cerimônia e Recepção", local: "(Itamambuca Eco Resort)",
      momentos: [["aliancas","Cerimônia"],["jantar","Jantar"],["musica","Celebração"],["brilho","Festa"]],
      horarios: [
        ["A definir", "Cerimônia"],
        ["A definir", "Recepção e jantar"],
        ["A definir", "Festa"]
      ]
    },
    domingo: {
      data: "Domingo, 30 de abril", faixa: "Encerramento e despedida", titulo: "Despedida",
      descricao: "Encerramento da estadia e partida, com calma.",
      resumo: "Encerramento", local: "(saída do resort)",
      momentos: [["sol","Café da manhã"],["onda","Manhã livre"],["arvore","Despedida"]],
      horarios: [
        ["A definir", "Café da manhã"],
        ["A definir", "Check-out"]
      ]
    }
  },
  aviso: {
    titulo: "UM PEDIDO CARINHOSO",
    texto: "A experiência completa (com a chegada na sexta-feira e a hospedagem no resort) foi preparada com muito carinho para um grupo restrito de pessoas muito especiais para nós. Por isso, pedimos que mantenha os detalhes dessa programação entre nós, preservando a surpresa para os demais convidados."
  },
  frase: { comFimDeSemana: "“Será uma alegria ter você conosco, do início ao fim.”", somenteSabado: "“Será uma alegria ter você conosco.”" },
  // "permissao" limita a seção a quem tem aquela permissão em dados.js
  secoes: [
    { icone: "livro", nome: "Nossa História", texto: ["Em breve contaremos aqui a nossa história."],
      linha: [
        ["2019", "Nos conhecemos"],
        ["2021", "Começamos a namorar"],
        ["2027", "O pedido"],
        ["2028", "O nosso \u201csim\u201d"]
      ] },
    { icone: "cama", nome: "Hospedagem", permissao: "hospedagem", grande: true,
      // TEXTO FICTÍCIO sobre o resort: troque pelos detalhes reais quando quiser
      texto: [
        "O Itamambuca Eco Resort, em Ubatuba, é um refúgio entre a Mata Atlântica e o mar: chalés de madeira com varanda, redes à sombra das árvores e um ritmo calmo, perfeito para viver o fim de semana com a gente.",
        "A estrutura inclui chalés e suítes com vista para o verde, uma piscina de águas claras, um restaurante de sabores caiçaras, um deck para o pôr do sol e espaços de convivência para conversar sem pressa.",
        "Para o lazer, há trilhas guiadas até uma cachoeira, passeios de caiaque pela enseada, aulas de yoga ao amanhecer, massagens e jogos para a turma. E a praia fica logo ali, para quem quiser só descansar.",
        "A hospedagem dos convidados é um cuidado nosso: já deixamos tudo preparado, para que vocês só precisem chegar e aproveitar."
      ],
      // CARROSSEL: exatamente 8 espaços. Coloque as fotos em img/ com estes nomes
      // (ex.: img/resort-1.jpg). Enquanto não existirem, o espaço mostra o número e a legenda.
      fotos: ["img/resort-1.jpg","img/resort-2.jpg","img/resort-3.jpg","img/resort-4.jpg","img/resort-5.jpg","img/resort-6.jpg","img/resort-7.jpg","img/resort-8.jpg"],
      legendas: ["Chalé com varanda","Piscina","Restaurante","Deck do pôr do sol","Trilha até a cachoeira","Enseada","Suíte","Área de convivência"] },
    { icone: "local", nome: "Como Chegar", texto: ["Itamambuca Eco Resort.", "As orientações de chegada serão publicadas em breve."], link: ["Abrir no Google Maps", "https://www.google.com/maps/search/?api=1&query=Itamambuca+Eco+Resort"] },
    { icone: "cabide", nome: "Traje", paleta: true, texto: ["A orientação de traje será publicada em breve."] },
    { icone: "duvida", nome: "Dúvidas", perguntas: [
      ["Posso levar acompanhante?", "O convite é válido para as pessoas nomeadas nele."],
      ["Quando posso confirmar presença?", "Você já pode confirmar na seção Presença, aqui no site."]
    ]},
    { icone: "brilho", nome: "Padrinhos e Madrinhas", permissao: "padrinhos", grande: true, hall: true, texto: ["Um espaço especial para vocês, em breve."] },
    { icone: "musica", nome: "Participação Especial", permissao: "participacaoEspecial", texto: ["Os detalhes do louvor ou da palavra serão combinados em breve."] }
  ]
};

// Texto do prazo, mostrado para todos no site (tela de entrada e seção de presença)
const textoDoPrazo = () => {
  if (!PRAZO_CONFIRMACAO) return "";
  const d = PRAZO_CONFIRMACAO;
  const dia = d.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  return `${dia}, até ${String(d.getHours()).padStart(2, "0")}h${String(d.getMinutes()).padStart(2, "0")}`;
};
document.addEventListener("DOMContentLoaded", () => {
  if (!PRAZO_CONFIRMACAO) return;
  document.querySelectorAll("[data-prazo]").forEach((el) => {
    // "30 de janeiro de 2028" em uma linha e "até 23h59" na outra (o texto é o mesmo)
    const [dataTxt, horaTxt] = textoDoPrazo().split(", até ");
    const hora = horaTxt ? `,<span class="prazo-hora">até ${horaTxt}</span>` : "";
    el.innerHTML = `<span class="prazo-rotulo">Prazo para confirmar a presença</span><strong class="prazo-data">${dataTxt}${hora}</strong>`;
    el.hidden = false;
  });
});
