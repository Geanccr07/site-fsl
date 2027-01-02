(function (raiz) {
  const montarRequisicao = (c) => {
    const blocos = [];
    const dados = (itens) => {
      const cheios = itens.filter(([, v]) => v);
      if (cheios.length) blocos.push({ tipo: "dados", itens: cheios });
      return cheios.length;
    };
    dados([["Cargo", c.cargo], ["Quantidade de vagas", c.quantidade], ["Pedido por", c.pedido], ["Área", c.area], ["Centro de custo", c.centro], ["Data do pedido", c.data]]);
    if (c.motivo || c.justificativa || c.saindo || c.ultimo) {
      blocos.push({ tipo: "titulo", texto: "Motivo da vaga" });
      if (c.motivo) blocos.push({ tipo: "destaque", texto: c.motivo, apoio: c.justificativa });
      else if (c.justificativa) blocos.push({ tipo: "texto", texto: c.justificativa });
      dados([["Quem está saindo", c.saindo], ["Último dia", c.ultimo]]);
    }
    const lista = ([titulo, texto]) => [{ tipo: "titulo", texto: titulo }, { tipo: "texto", texto, marcas: true }];
    if (c.atividades) blocos.push(...lista(["Atividades", c.atividades]));
    const requisitos = [["Requisitos obrigatórios", c.obrigatorios], ["Requisitos desejáveis", c.desejaveis]].filter(([, v]) => v).map(lista);
    if (requisitos.length === 2) blocos.push({ tipo: "colunas", lados: requisitos });
    else blocos.push(...requisitos.flat());
    const condicoes = [["Contrato", c.contrato], ["Faixa salarial", c.salario], ["Modelo de trabalho", c.modelo], ["Local", c.local], ["Horário", c.horario], ["Benefícios", c.beneficios], ["Início desejado", c.inicio]];
    if (condicoes.some(([, v]) => v)) blocos.push({ tipo: "titulo", texto: "Condições" });
    dados(condicoes);
    blocos.push(
      { tipo: "titulo", texto: "Aprovação" },
      { tipo: "assinaturas", itens: [["Gestor da área", c.gestor], ["RH", c.rh], ["Diretoria ou financeiro", c.diretoria]] },
    );
    return { titulo: "Requisição de pessoal", blocos };
  };

  const exemplo = montarRequisicao({
    cargo: "Analista Financeiro Pleno",
    quantidade: "1",
    pedido: "Marcos Lima",
    area: "Financeiro",
    centro: "",
    data: "04/01/2027",
    motivo: "Substituição",
    saindo: "Paula Reis",
    ultimo: "29/01/2027",
    justificativa: "Paula cuida sozinha do contas a pagar. Sem reposição, o fechamento do mês atrasa.",
    atividades: "Contas a pagar e a receber\nConciliação bancária\nFechamento mensal",
    obrigatorios: "Experiência com contas a pagar\nExcel intermediário",
    desejaveis: "",
    contrato: "CLT",
    salario: "R$ 4.800 a R$ 5.500",
    modelo: "Híbrido",
    local: "",
    horario: "",
    beneficios: "Vale-refeição e plano de saúde",
    inicio: "25/01/2027",
    gestor: "Marcos Lima",
    rh: "Renata Alves",
    diretoria: "",
  });

  raiz.fslRequisicao = { montarRequisicao, exemplo };
  if (typeof document === "undefined") return;

  const campos = window.fslCampos;
  const saida = document.getElementById("rq-saida");

  const ler = (f) => {
    const c = { motivo: campos.marcado(f, "motivo") };
    ["data", "ultimo", "inicio"].forEach((n) => { c[n] = campos.data(f, n); });
    ["cargo", "quantidade", "pedido", "area", "centro", "saindo", "justificativa", "atividades", "obrigatorios", "desejaveis", "contrato", "salario", "modelo", "local", "horario", "beneficios", "gestor", "rh", "diretoria"].forEach((n) => { c[n] = campos.valor(f, n); });
    if (c.motivo !== "Substituição") {
      c.saindo = "";
      c.ultimo = "";
    }
    return c;
  };

  window.fslFerramenta({
    id: "requisicao-de-pessoal",
    exemplo,
    lerDocumento(f) {
      const c = ler(f);
      return Object.values(c).some(Boolean) ? montarRequisicao(c) : null;
    },
    conferir(f) {
      return campos.valor(f, "cargo") ? null : { campo: f.querySelector('[name="cargo"]'), texto: "Preencha o cargo." };
    },
    arquivo: (f) => `Requisição de pessoal ${campos.valor(f, "cargo")}`,
    aoMudar(f) {
      saida.hidden = campos.marcado(f, "motivo") !== "Substituição";
    },
  });
})(typeof window === "undefined" ? globalThis : window);
