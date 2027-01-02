(function (raiz) {
  const CARGOS = {
    "Atendente": ["Atender clientes no balcão, por telefone e WhatsApp\nRegistrar pedidos\nResolver dúvidas e reclamações", "Ensino médio completo\nBoa comunicação\nFacilidade com computador"],
    "Auxiliar administrativo": ["Organizar documentos e planilhas\nAtender telefone e e-mail\nControlar contas e prazos\nDar apoio às outras áreas", "Ensino médio completo\nExcel básico\nOrganização"],
    "Auxiliar de logística": ["Receber e conferir mercadorias\nSeparar e embalar pedidos\nCuidar da organização do estoque", "Ensino médio completo\nAtenção na conferência"],
    "Motorista": ["Fazer entregas nos endereços da rota\nConferir a carga e as notas\nCuidar da limpeza e da revisão do veículo", "CNH na categoria do veículo\nConhecer bem a região\nCuidado no trânsito"],
    "Operador de caixa": ["Registrar as compras e receber pagamentos\nAbrir e fechar o caixa\nOrientar os clientes", "Ensino médio completo\nAtenção com valores\nFacilidade no contato com o público"],
    "Recepcionista": ["Receber visitantes e clientes\nAtender telefone e WhatsApp\nAgendar horários e confirmar presença", "Ensino médio completo\nBoa comunicação\nFacilidade com computador"],
    "Representante comercial": ["Visitar clientes e apresentar os produtos\nBuscar novos clientes na região\nNegociar preços e prazos\nAcompanhar os pedidos", "Experiência com vendas\nCNH e disponibilidade para viajar"],
    "Vendedor": ["Atender clientes na loja e pelo WhatsApp\nApresentar produtos e fechar vendas\nAcompanhar a meta do mês\nManter a loja organizada", "Ensino médio completo\nBoa comunicação\nGostar de lidar com o público"],
  };
  const separar = (v) => v.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  const montarAnuncio = (c) => {
    const cargo = c.cargo || "[cargo]";
    const quantas = Number(c.quantidade) || 1;
    const titulo = `${quantas > 1 ? `${quantas} vagas` : "Vaga"}: ${cargo}`;
    const dados = [["Empresa", c.empresa], ["Local", [c.local, c.modelo].filter(Boolean).join(", ")], ["Contrato", c.contrato], ["Horário", c.horario], ["Salário", c.salario], ["Benefícios", c.beneficios]].filter(([, v]) => v);
    const secoes = [["O que você vai fazer", c.atividades], ["O que precisa ter", c.requisitos], ["Seria bom ter", c.desejaveis]].filter(([, v]) => v);
    const [ano, mes, dia] = c.prazo.split("-");
    const inscricao = [c.contato && `Para se candidatar: ${c.contato}`, c.prazo && `Inscrições até ${dia}/${mes}/${ano}.`].filter(Boolean);
    const blocos = [];
    if (c.sobre) blocos.push({ tipo: "texto", texto: c.sobre });
    if (dados.length) blocos.push({ tipo: "dados", itens: dados });
    secoes.forEach(([t, v]) => blocos.push({ tipo: "titulo", texto: t }, { tipo: "texto", texto: v, marcas: true }));
    if (inscricao.length) blocos.push({ tipo: "titulo", texto: "Como se candidatar" }, { tipo: "destaque", texto: inscricao[0], apoio: inscricao[1] });
    const texto = (m) => [
      `${m}${titulo}${m}`,
      c.sobre,
      dados.map(([k, v]) => `${m}${k}:${m} ${v}`).join("\n"),
      ...secoes.map(([t, v]) => `${m}${t}${m}\n${separar(v).map((l) => `• ${l}`).join("\n")}`),
      inscricao.join("\n"),
    ].filter(Boolean).join("\n\n");
    return { titulo, blocos, mensagem: { canal: "whatsapp", texto: texto("*"), copia: texto("") } };
  };

  const exemplo = montarAnuncio({
    cargo: "Analista Financeiro Pleno", quantidade: "", empresa: "Empresa Exemplo", local: "Campinas, SP", modelo: "Híbrido", sobre: "",
    atividades: "Contas a pagar e a receber\nConciliação bancária\nFechamento mensal", requisitos: "Experiência com contas a pagar\nExcel intermediário", desejaveis: "Conhecer um sistema de gestão",
    contrato: "CLT", salario: "R$ 4.800 a R$ 5.500", horario: "Segunda a sexta, das 8h às 17h", beneficios: "Vale-refeição e plano de saúde", contato: "vagas@exemplo.com.br", prazo: "2027-01-22",
  });

  raiz.fslAnuncio = { montarAnuncio, CARGOS, exemplo };
  if (typeof document === "undefined") return;

  const campos = window.fslCampos;
  const TEXTOS = ["cargo", "quantidade", "empresa", "local", "modelo", "sobre", "atividades", "requisitos", "desejaveis", "contrato", "salario", "horario", "beneficios", "contato", "prazo"];
  const form = document.querySelector(".fr-form");
  const sugerido = { atividades: "", requisitos: "" };

  const sugerir = () => {
    const nome = campos.valor(form, "cargo").toLowerCase();
    const achado = Object.entries(CARGOS).find(([k]) => k.toLowerCase() === nome)?.[1];
    ["atividades", "requisitos"].forEach((n, i) => {
      const campo = form.querySelector(`[name="${n}"]`);
      if (campo.value.trim() && campo.value !== sugerido[n]) return;
      sugerido[n] = achado?.[i] ?? "";
      campo.value = sugerido[n];
    });
  };
  form.querySelector('[name="cargo"]').addEventListener("input", sugerir);

  const ler = (f) => Object.fromEntries(TEXTOS.map((n) => [n, campos.valor(f, n)]));

  window.fslFerramenta({
    id: "anuncio-de-vaga",
    exemplo,
    lerDocumento(f) {
      const c = ler(f);
      return Object.values(c).some(Boolean) ? montarAnuncio(c) : null;
    },
    conferir(f) {
      const falta = [["cargo", "Preencha o cargo."], ["atividades", "Escreva o que a pessoa vai fazer."], ["contato", "Diga como a pessoa se candidata."]].find(([n]) => !campos.valor(f, n));
      return falta ? { campo: f.querySelector(`[name="${falta[0]}"]`), texto: falta[1] } : null;
    },
    arquivo: (f) => `Vaga ${campos.valor(f, "cargo")}`,
  });
})(typeof window === "undefined" ? globalThis : window);
