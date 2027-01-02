(function (raiz) {
  const { ler: numero, dinheiro, porcento } = raiz.fslNumero;
  const PAGAMENTOS = {
    "Tudo na contratação": ["na contratação"],
    "Metade no início, metade na contratação": ["no início do trabalho", "na contratação"],
    "Em 3 partes": ["no início do trabalho", "na apresentação dos finalistas", "na contratação"],
  };
  const centavos = (v) => Math.round(v * 100) / 100;

  const SERVICOS = {
    "Reunião para definir o perfil da vaga": "Requisitos, salário e o que elimina um candidato.",
    "Divulgação e busca de candidatos": "Publicação da vaga e contato com profissionais da área.",
    "Triagem dos currículos": "Leitura dos currículos recebidos e escolha de quem segue.",
    "Entrevistas": "Conversa com quem atende ao perfil da vaga.",
    "Parecer de cada finalista": "Pontos fortes, pontos de atenção e pretensão salarial.",
  };

  const cronograma = ({ prazo, finalistas, servicos }) => {
    const dias = parseInt(prazo, 10);
    if (!dias) return [];
    const [perfil, busca, triagem, entrevistas] = Object.keys(SERVICOS).map((s) => servicos.includes(s));
    return [
      perfil && ["Dia 1", "Perfil da vaga"],
      busca && [`Dias 2 a ${Math.round(dias / 2)}`, "Busca"],
      (triagem || entrevistas) && [`Dias ${Math.max(3, Math.round(dias / 4))} a ${dias - 1}`, triagem && entrevistas ? "Triagem e entrevistas" : triagem ? "Triagem" : "Entrevistas"],
      [`Dia ${dias}`, "Finalistas", finalistas],
    ].filter(Boolean);
  };

  const montarProposta = (c) => {
    const blocos = [];
    const secao = (titulo, ...linhas) => {
      const texto = linhas.filter(Boolean).join("\n");
      return texto ? [{ tipo: "titulo", texto: titulo }, { tipo: "texto", texto }] : [];
    };
    const vagas = Math.max(1, Math.round(numero(c.quantidade)) || 1);
    const percentual = c.cobranca === "Percentual do salário";
    const salario = numero(c.salario);
    const unidade = centavos(percentual ? salario * numero(c.percentual) / 100 : numero(c.valor));
    const total = centavos(unidade * vagas);

    blocos.push({ tipo: "dados", itens: [["Para", c.cliente], ["Aos cuidados de", c.contato], ["Quantidade de vagas", vagas > 1 ? String(vagas) : ""], ["Data", c.data], ["Validade", c.validade]].filter(([, v]) => v) }, { tipo: "quebra" });
    const etapas = cronograma(c);
    if (etapas.length) blocos.push({ tipo: "titulo", texto: `Finalistas em até ${c.prazo}` }, { tipo: "etapas", itens: etapas });
    const incluido = [...c.servicos.map((s) => [s, SERVICOS[s] ?? ""]), ...c.outros.split(/\r?\n/).filter((l) => l.trim()).map((l) => [l.trim(), ""])];
    if (incluido.length) blocos.push({ tipo: "titulo", texto: "O que está incluído" }, { tipo: "itens", itens: incluido });
    if (!etapas.length && c.finalistas) blocos.push({ tipo: "texto", texto: `Cada vaga recebe ${c.finalistas}.` });
    if (c.resposta) blocos.push({ tipo: "destaque", texto: `Sua resposta sobre os finalistas: até ${c.resposta}`, apoio: etapas.length ? "O prazo da vaga depende desse retorno." : "" });

    const partes = PAGAMENTOS[c.pagamento] ?? [];
    const parcela = Math.floor(total * 100 / partes.length) / 100;
    const linhas = partes.length === 1 ? [["Pagamento", total ? dinheiro(total) : "100%", partes[0]]]
      : partes.map((quando, i) => [`${i + 1}ª parte`, total ? dinheiro(i === partes.length - 1 ? centavos(total - parcela * i) : parcela) : "", quando]);
    if (unidade && vagas > 1) linhas.unshift([percentual ? "Total previsto" : "Total", dinheiro(total), `${vagas} vagas`]);
    if (unidade || (percentual && numero(c.percentual))) {
      const parte = `${porcento(numero(c.percentual))} do salário mensal`;
      blocos.push({ tipo: "titulo", texto: "Investimento" }, {
        tipo: "preco",
        valor: unidade ? dinheiro(unidade) : porcento(numero(c.percentual)),
        rotulo: !percentual ? "por vaga" : unidade ? `por vaga, ${parte}` : "do salário mensal, por vaga",
        partes: linhas,
      });
    }
    if (c.forma) blocos.push({ tipo: "dados", itens: [["Forma de pagamento", c.forma]] });
    if (percentual && unidade) blocos.push({ tipo: "texto", texto: `Valor previsto para um salário de ${dinheiro(salario)}. O valor final usa o salário combinado com a pessoa contratada.` });

    const garantia = c.garantia === "Sem garantia" ? secao("Garantia de reposição", "Esta proposta não inclui garantia de reposição.")
      : c.garantia ? secao("Garantia de reposição", `Se a pessoa contratada sair em até ${c.garantia}, uma nova busca para a mesma vaga é feita uma vez, sem custo.`) : [];
    const cancelamento = secao("Se a vaga for cancelada", c.cancelamento);
    if (garantia.length && cancelamento.length) blocos.push({ tipo: "colunas", lados: [garantia, cancelamento] });
    else blocos.push(...garantia, ...cancelamento);
    blocos.push({ tipo: "titulo", texto: "Aceite" }, { tipo: "assinaturas", itens: [[c.cliente || "Cliente", c.contato], [c.consultoria || "Recrutamento", ""]] });
    return { titulo: "Proposta de recrutamento e seleção", marca: c.consultoria, sub: c.vaga, capa: true, blocos };
  };

  const exemplo = montarProposta({
    cliente: "Empresa Exemplo", contato: "Marcos Lima", vaga: "Analista Financeiro Pleno", quantidade: "1", consultoria: "Renata Alves RH", data: "05/01/2027",
    servicos: ["Reunião para definir o perfil da vaga", "Divulgação e busca de candidatos", "Triagem dos currículos", "Entrevistas", "Parecer de cada finalista"], outros: "",
    prazo: "20 dias corridos", finalistas: "de 3 a 5 finalistas", resposta: "3 dias úteis",
    cobranca: "Valor fixo por vaga", valor: "3.850", percentual: "", salario: "", pagamento: "Metade no início, metade na contratação", forma: "",
    garantia: "60 dias", cancelamento: "", validade: "15 dias",
  });

  raiz.fslProposta = { montarProposta, exemplo };
  if (typeof document === "undefined") return;

  const campos = window.fslCampos;
  const TEXTOS = ["cliente", "contato", "vaga", "quantidade", "consultoria", "outros", "prazo", "finalistas", "resposta", "valor", "percentual", "salario", "pagamento", "forma", "garantia", "cancelamento", "validade"];

  const ler = (f) => {
    const c = { cobranca: campos.marcado(f, "cobranca"), data: campos.data(f, "data"), servicos: [...f.querySelectorAll('[name="servicos"]:checked')].map((e) => e.value) };
    TEXTOS.forEach((n) => { c[n] = campos.valor(f, n); });
    return c;
  };

  window.fslFerramenta({
    id: "proposta-comercial",
    exemplo,
    lerDocumento: (f) => ([...TEXTOS, "data"].some((n) => campos.valor(f, n)) ? montarProposta(ler(f)) : null),
    conferir(f) {
      const c = ler(f);
      const percentual = c.cobranca === "Percentual do salário";
      const falta = [
        ["cliente", !c.cliente, "Preencha a empresa cliente."],
        ["vaga", !c.vaga, "Preencha a vaga."],
        ["consultoria", !c.consultoria, "Preencha sua empresa ou seu nome."],
        ["outros", !c.servicos.length && !c.outros, "Marque ou escreva o que está incluído."],
        ["valor", !percentual && !numero(c.valor), "Preencha o valor por vaga, só com números."],
        ["percentual", percentual && !numero(c.percentual), "Preencha o percentual, só com números."],
      ].find(([, sim]) => sim);
      if (falta?.[0] === "outros") f.querySelector('[name="outros"]').closest("details").open = true;
      return falta ? { campo: f.querySelector(`[name="${falta[0]}"]`), texto: falta[2] } : null;
    },
    arquivo: (f) => `Proposta ${campos.valor(f, "cliente")}`,
    aoMudar(f) {
      if (!campos.marcado(f, "cobranca")) f.querySelector('[name="cobranca"]').checked = true;
      const percentual = campos.marcado(f, "cobranca") === "Percentual do salário";
      f.querySelector('[name="valor"]').closest("label").hidden = percentual;
      ["percentual", "salario"].forEach((n) => { f.querySelector(`[name="${n}"]`).closest("label").hidden = !percentual; });
    },
  });
})(typeof window === "undefined" ? globalThis : window);
