(function (raiz) {
  const NIVEIS = ["", "Abaixo do esperado", "Atende em parte", "Atende", "Supera"];
  const TONS = { "Recomendado": "bom", "Recomendado com ressalvas": "atencao", "Não recomendado": "ruim" };

  const montarParecer = (c) => {
    const blocos = [];
    const dados = [["Candidato", c.nome], ["Vaga", c.vaga], ["Empresa", c.empresa], ["Data da entrevista", c.data], ["Entrevista feita por", c.quem]].filter(([, v]) => v);
    if (dados.length) blocos.push({ tipo: "dados", itens: dados });
    if (c.recomendacao) blocos.push({ tipo: "destaque", texto: c.recomendacao, apoio: c.motivo, tom: TONS[c.recomendacao] });
    else if (c.motivo) blocos.push({ tipo: "titulo", texto: "Parecer final" }, { tipo: "texto", texto: c.motivo });
    const secao = (titulo, texto) => {
      if (texto) blocos.push({ tipo: "titulo", texto: titulo }, { tipo: "texto", texto });
    };
    secao("Perfil", c.perfil);
    if (c.competencias.length) blocos.push(
      { tipo: "titulo", texto: "Competências" },
      { tipo: "tabela", cabecalho: ["Competência", "Avaliação", "O que mostrou na entrevista"], larguras: [0.26, 0.2, 0.54], linhas: c.competencias.map(([nome, nivel, prova]) => [nome, { texto: nivel, nivel: NIVEIS.indexOf(nivel), de: 4, baixa: nivel === NIVEIS[1] }, prova]) },
    );
    const pontos = [["Pontos fortes", c.fortes], ["Pontos de atenção", c.atencao]].filter(([, v]) => v).map(([t, v]) => [{ tipo: "titulo", texto: t }, { tipo: "texto", texto: v }]);
    if (pontos.length === 2) blocos.push({ tipo: "colunas", lados: pontos });
    else blocos.push(...pontos.flat());
    const condicoes = [["Pretensão salarial", c.salario], ["Início", c.inicio], ["Modelo de trabalho", c.modelo], ["Motivo da mudança", c.mudanca]].filter(([, v]) => v);
    if (condicoes.length) blocos.push({ tipo: "titulo", texto: "Condições" }, { tipo: "dados", itens: condicoes });
    return { titulo: "Parecer de entrevista", blocos };
  };

  const exemplo = montarParecer({
    nome: "Camila Duarte",
    vaga: "Analista Financeiro Pleno",
    empresa: "Empresa Exemplo",
    data: "15/12/2026",
    quem: "Renata Alves",
    perfil: "Seis anos em contas a pagar e receber, os últimos três em uma indústria de médio porte. Hoje cuida sozinha da conciliação bancária e do fechamento mensal.",
    mudanca: "A empresa vai mudar de cidade.",
    competencias: [
      ["Conhecimento técnico", "Supera", "Explicou o fechamento mensal passo a passo e contou como reduziu o prazo de oito para cinco dias."],
      ["Comunicação", "Atende", "Deu respostas claras, com números quando perguntei sobre resultados."],
      ["Experiência na função", "Atende", "Já fez quase toda a rotina da vaga. Falta prática com orçamento anual."],
      ["Trabalho em equipe", "Atende em parte", "Trabalha sozinha há três anos e deu poucos exemplos com outras áreas."],
    ],
    fortes: "Domínio da rotina financeira, organização e facilidade com planilhas.",
    atencao: "Vai precisar de apoio no primeiro orçamento anual.",
    salario: "R$ 5.200",
    inicio: "30 dias",
    modelo: "Híbrido",
    recomendacao: "Recomendado com ressalvas",
    motivo: "Atende aos requisitos principais da vaga. A falta de experiência com orçamento pode ser resolvida com acompanhamento nos primeiros meses. Sugiro seguir para a entrevista com o gestor.",
  });

  raiz.fslParecer = { montarParecer, exemplo };
  if (typeof document === "undefined") return;

  const campos = window.fslCampos;
  const lista = document.getElementById("pa-lista");
  const molde = document.getElementById("pa-molde");
  const mais = document.getElementById("pa-mais");
  const LIMITE = 10;
  const sugestoes = [...lista.children].map((l) => l.querySelector("input").placeholder);

  const ler = (f) => {
    const c = {
      data: campos.data(f, "data"),
      recomendacao: campos.marcado(f, "recomendacao"),
      competencias: [...lista.children].map((l) => ["competencia", "nivel", "evidencia"].map((n) => campos.valor(l, n))).filter((l) => l.some(Boolean)),
    };
    ["nome", "vaga", "empresa", "quem", "perfil", "mudanca", "fortes", "atencao", "salario", "inicio", "modelo", "motivo"].forEach((n) => { c[n] = campos.valor(f, n); });
    return c;
  };

  const adicionar = (sugestao) => {
    const linha = molde.content.firstElementChild.cloneNode(true);
    if (sugestao) linha.querySelector("input").placeholder = sugestao;
    lista.append(linha);
    return linha;
  };

  const arrumar = () => {
    mais.hidden = lista.children.length >= LIMITE;
    [...lista.children].forEach((l) => {
      const vazia = !["competencia", "nivel", "evidencia"].some((n) => campos.valor(l, n));
      l.classList.toggle("is-vazia", vazia);
      l.querySelector("textarea").hidden = vazia;
    });
  };

  const ferramenta = window.fslFerramenta({
    id: "parecer-de-entrevista",
    exemplo,
    lerDocumento(f) {
      const c = ler(f);
      return Object.values(c).some((v) => v.length) ? montarParecer(c) : null;
    },
    conferir(f) {
      for (const [nome, texto] of [["nome", "Preencha o nome do candidato."], ["vaga", "Preencha a vaga."]]) {
        if (!campos.valor(f, nome)) return { campo: f.querySelector(`[name="${nome}"]`), texto };
      }
      return null;
    },
    arquivo: (f) => `Parecer ${campos.valor(f, "nome")}`,
    aoMudar: arrumar,
    aoLimpar() {
      lista.replaceChildren();
      sugestoes.forEach(adicionar);
    },
  });

  mais.addEventListener("click", () => {
    adicionar().querySelector("input").focus();
    arrumar();
  });
  lista.addEventListener("click", (e) => {
    const linha = e.target.closest(".fr-tirar")?.closest("li");
    if (!linha) return;
    const vizinha = linha.nextElementSibling ?? linha.previousElementSibling;
    linha.remove();
    ferramenta.mudou();
    (vizinha?.querySelector(".fr-tirar") ?? mais).focus();
  });
})(typeof window === "undefined" ? globalThis : window);
