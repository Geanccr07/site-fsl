(function (raiz) {
  const { montar, dia, daEmpresa } = raiz.fslMensagem;
  const ABERTURAS = {
    "Análise do currículo": (v) => `Agradeço seu interesse na vaga de ${v}. Analisamos seu currículo e, desta vez, vamos seguir com outras pessoas.`,
    Entrevista: (v) => `Agradeço pela conversa sobre a vaga de ${v}. Desta vez, vamos seguir com outra pessoa.`,
    Teste: (v) => `Agradeço pelo tempo que você dedicou ao teste da vaga de ${v}. Desta vez, vamos seguir com outra pessoa.`,
    "Etapa final": (v) => `Você chegou à etapa final da vaga de ${v}, e a decisão foi difícil. Desta vez, escolhemos outra pessoa.`,
  };

  const montarRetorno = (c) => {
    const email = c.canal === "E-mail";
    const vaga = c.vaga || "[vaga]";
    const empresa = c.empresa || "[empresa]";
    const aprovado = c.resultado === "Aprovado";
    const abrir = ABERTURAS[c.etapa] ?? ((v) => `Agradeço sua participação no processo da vaga de ${v}. Desta vez, vamos seguir com outra pessoa.`);
    const prazo = c.prazo ? ` até ${dia(c.prazo)}` : "";
    return montar({
      email,
      nome: c.nome,
      quem: c.quem,
      empresa,
      assunto: `${aprovado ? "Boa notícia" : "Retorno"} sobre a vaga de ${vaga} (${empresa})`,
      apresentacao: `Aqui é ${c.quem ? `${c.quem}, ` : ""}${daEmpresa(empresa)}.`,
      abertura: aprovado ? `Tenho uma boa notícia: a vaga de ${vaga} é sua!` : abrir(vaga),
      itens: aprovado ? [["Próximo passo", c.proximo], ["Início previsto", c.inicio && dia(c.inicio)], ["Salário", c.salario], ["Documentos", c.documentos]] : [],
      fecho: aprovado
        ? [c.recado, email ? `Você pode confirmar respondendo a este e-mail${prazo}? Se tiver qualquer dúvida, é só escrever.` : `Você confirma por aqui${prazo}? Qualquer dúvida, me chama.`]
        : [
          c.motivo && `O que pesou na decisão: ${c.motivo.replace(/\.$/, "")}.`,
          c.recado,
          c.banco.startsWith("Sim") && `Posso guardar seu currículo ${email ? "para chamar você" : "pra te chamar"} em outras vagas? Se preferir que eu apague, é só me avisar.`,
          "Desejo sucesso na sua busca.",
        ],
      despedida: aprovado ? "Até breve," : "Um abraço,",
    });
  };

  const exemplo = montarRetorno({
    canal: "WhatsApp",
    resultado: "Não selecionado",
    nome: "Camila Duarte",
    vaga: "Analista Financeiro Pleno",
    empresa: "Empresa Exemplo",
    quem: "Renata Alves",
    etapa: "Entrevista",
    banco: "Sim, pra outras vagas",
    motivo: "a vaga pede prática com orçamento anual",
    recado: "Gostei muito de como você explicou o fechamento mensal.",
  });

  raiz.fslRetorno = { montarRetorno, exemplo };
  if (typeof document === "undefined") return;

  const campos = window.fslCampos;
  const TEXTOS = ["nome", "vaga", "empresa", "quem", "etapa", "banco", "motivo", "proximo", "inicio", "prazo", "salario", "documentos", "recado"];

  const ler = (f) => {
    const c = { canal: campos.marcado(f, "canal"), resultado: campos.marcado(f, "resultado") };
    TEXTOS.forEach((n) => { c[n] = campos.valor(f, n); });
    return c;
  };

  window.fslFerramenta({
    id: "mensagem-para-candidato",
    exemplo,
    lerDocumento: (f) => (TEXTOS.some((n) => campos.valor(f, n)) ? montarRetorno(ler(f)) : null),
    conferir(f) {
      const falta = [["nome", "Preencha o nome do candidato."], ["vaga", "Preencha a vaga."], ["empresa", "Preencha a empresa."]].find(([n]) => !campos.valor(f, n));
      return falta ? { campo: f.querySelector(`[name="${falta[0]}"]`), texto: falta[1] } : null;
    },
    arquivo: (f) => `Retorno ${campos.valor(f, "nome")}`,
    aoMudar(f) {
      ["resultado", "canal"].forEach((n) => {
        if (!campos.marcado(f, n)) f.querySelector(`[name="${n}"]`).checked = true;
      });
      const aprovado = campos.marcado(f, "resultado") === "Aprovado";
      document.getElementById("re-nao").hidden = aprovado;
      document.getElementById("re-sim").hidden = !aprovado;
    },
  });
})(typeof window === "undefined" ? globalThis : window);
