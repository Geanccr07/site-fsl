(function (raiz) {
  const { montar, dia, daEmpresa } = raiz.fslMensagem;
  const horario = (h) => h.replace(/^0(?=\d)/, "").replace(":00", "h").replace(":", "h");
  const FORMATOS = { Online: "online, por vídeo", Presencial: "presencial", "Por telefone": "por telefone" };

  const montarConvite = (c) => {
    const email = c.canal === "E-mail";
    const empresa = c.empresa || "[empresa]";
    const vaga = c.vaga || "[vaga]";
    const prazo = c.prazo ? ` até ${dia(c.prazo)}` : "";
    return montar({
      email,
      nome: c.nome,
      quem: c.quem,
      empresa,
      assunto: `Convite para entrevista: ${vaga} (${empresa})`,
      apresentacao: `Aqui é ${c.quem ? `${c.quem}, ` : ""}${daEmpresa(empresa)}.`,
      abertura: `${email ? "Gostaria de convidar você" : "Quero te convidar"} para a entrevista da vaga de ${vaga}.`,
      itens: [
        ["Quando", [c.data && dia(c.data), c.hora && `às ${horario(c.hora)}`].filter(Boolean).join(", ") || "[dia e hora]"],
        ["Formato", FORMATOS[c.formato] ?? FORMATOS.Online],
        ["Link", c.link],
        ["Endereço", c.endereco],
        ["Duração", c.duracao],
        ["Com quem", c.com],
        ["Para levar ou preparar", c.levar],
      ],
      fecho: [
        c.formato === "Online" && !c.link && "Envio o link da chamada antes da entrevista.",
        c.recado,
        email
          ? `Você pode confirmar respondendo a este e-mail${prazo}? Se esse horário não funcionar, me diga outros que sirvam para você.`
          : `Você consegue participar? Me responde por aqui${prazo}. Se esse horário não der, me fala que a gente combina outro.`,
      ],
      despedida: "Até breve,",
    });
  };

  const exemplo = montarConvite({
    canal: "WhatsApp",
    nome: "Camila Duarte",
    vaga: "Analista Financeiro Pleno",
    empresa: "Empresa Exemplo",
    quem: "Renata Alves",
    formato: "Online",
    data: "2027-01-12",
    hora: "14:30",
    link: "meet.google.com/abc-defg-hij",
    endereco: "",
    duracao: "45 minutos",
    com: "Marcos Lima, gerente financeiro",
    levar: "",
    prazo: "2027-01-08",
    recado: "",
  });

  raiz.fslConvite = { montarConvite, exemplo };
  if (typeof document === "undefined") return;

  const campos = window.fslCampos;
  const TEXTOS = ["nome", "vaga", "empresa", "quem", "data", "hora", "link", "endereco", "duracao", "com", "levar", "prazo", "recado"];

  const ler = (f) => {
    const c = { canal: campos.marcado(f, "canal"), formato: campos.marcado(f, "formato") };
    TEXTOS.forEach((n) => { c[n] = campos.valor(f, n); });
    if (c.formato !== "Online") c.link = "";
    if (c.formato !== "Presencial") c.endereco = "";
    return c;
  };

  const agora = () => {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  window.fslFerramenta({
    id: "convite-para-entrevista",
    exemplo,
    lerDocumento: (f) => (TEXTOS.some((n) => campos.valor(f, n)) ? montarConvite(ler(f)) : null),
    conferir(f) {
      const c = ler(f);
      const falta = [
        ["nome", !c.nome, "Preencha o nome do candidato."],
        ["vaga", !c.vaga, "Preencha a vaga."],
        ["empresa", !c.empresa, "Preencha a empresa."],
        ["data", !c.data, "Escolha o dia."],
        ["hora", !c.hora, "Escolha a hora."],
        ["data", `${c.data}T${c.hora}` < agora(), "Esse dia e hora já passaram."],
        ["endereco", c.formato === "Presencial" && !c.endereco, "Preencha o endereço."],
        ["prazo", c.prazo && c.prazo > c.data, "O prazo está depois da entrevista."],
      ].find(([, sim]) => sim);
      return falta ? { campo: f.querySelector(`[name="${falta[0]}"]`), texto: falta[2] } : null;
    },
    arquivo: (f) => `Convite ${campos.valor(f, "nome")}`,
    aoMudar(f) {
      ["formato", "canal"].forEach((n) => {
        if (!campos.marcado(f, n)) f.querySelector(`[name="${n}"]`).checked = true;
      });
      const formato = campos.marcado(f, "formato");
      f.querySelector('[name="link"]').closest("label").hidden = formato !== "Online";
      f.querySelector('[name="endereco"]').closest("label").hidden = formato !== "Presencial";
    },
  });
})(typeof window === "undefined" ? globalThis : window);
