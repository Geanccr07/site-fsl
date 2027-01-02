(function (raiz) {
  const PESOS = { Importante: 1, "Muito importante": 2, Decisivo: 3 };
  const decimal = (n) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  const montarFicha = ({ vaga, quem, data, criterios, candidatos }) => {
    const notas = candidatos.map((c) => {
      const dadas = criterios.map((k, i) => ({ ...k, nota: c.notas[i] })).filter((k) => k.nota);
      const peso = dadas.reduce((s, k) => s + PESOS[k.peso], 0);
      return {
        ...c,
        final: criterios.length && dadas.length === criterios.length ? dadas.reduce((s, k) => s + k.nota * PESOS[k.peso], 0) / peso : null,
        baixas: dadas.filter((k) => k.nota < 3).sort((a, b) => PESOS[b.peso] - PESOS[a.peso]),
        faltam: criterios.length - dadas.length,
      };
    }).sort((a, b) => (b.final ?? -1) - (a.final ?? -1));
    const blocos = [{ tipo: "dados", itens: [["Vaga", vaga], ["Avaliação feita por", quem], ["Data", data]].filter(([, v]) => v) }];
    if (notas.length) blocos.push({ tipo: "titulo", texto: "Resultado" }, {
      tipo: "barras",
      itens: notas.map((c) => [c.nome, c.final === null ? "Faltam notas" : decimal(c.final), (c.final ?? 0) / 5, c.baixas.length ? `Abaixo do esperado em ${c.baixas.map((k) => (k.peso === "Decisivo" ? `${k.nome} (decisivo)` : k.nome)).join(", ")}` : c.final === null ? "" : "Atende em todos os critérios"]),
    });
    if (criterios.length && notas.length) {
      const resto = 0.66 / notas.length;
      blocos.push({ tipo: "titulo", texto: "Notas por critério" }, {
        tipo: "tabela",
        cruzada: true,
        cabecalho: ["Critério", ...notas.map((c) => c.nome)],
        larguras: [0.34, ...notas.map(() => resto)],
        linhas: criterios.map((k, i) => [`${k.nome}\n${k.peso}`, ...notas.map(({ notas: n }) => (n[i] ? { texto: `${n[i]} de 5`, nivel: n[i], de: 5, baixa: n[i] < 3 } : ""))]),
      });
    } else if (criterios.length) blocos.push({ tipo: "titulo", texto: "Critérios" }, { tipo: "dados", lista: true, itens: criterios.map((k) => [k.nome, k.peso]) });
    const observacoes = notas.filter((c) => c.observacao).map((c) => [c.nome, c.observacao]);
    if (observacoes.length) blocos.push({ tipo: "titulo", texto: "O que cada pessoa mostrou" }, { tipo: "itens", itens: observacoes });
    blocos.push({ tipo: "titulo", texto: "Como ler as notas" }, { tipo: "texto", texto: "1 não mostrou, 2 mostrou pouco, 3 atende, 4 atende bem, 5 supera. O critério muito importante vale o dobro, e o decisivo vale o triplo." });
    return { titulo: "Ficha de avaliação de candidatos", blocos };
  };

  const exemplo = montarFicha({
    vaga: "Analista Financeiro Pleno", quem: "Renata Alves", data: "12/01/2027",
    criterios: [{ nome: "Conhecimento técnico", peso: "Decisivo" }, { nome: "Experiência na função", peso: "Muito importante" }, { nome: "Comunicação", peso: "Importante" }],
    candidatos: [
      { nome: "Camila Duarte", notas: [5, 4, 4], observacao: "Reduziu o fechamento do mês de oito para cinco dias." },
      { nome: "Rafael Nunes", notas: [2, 4, 5], observacao: "Nunca fez conciliação bancária." },
    ],
  });

  raiz.fslFicha = { montarFicha, exemplo };
  if (typeof document === "undefined") return;

  const campos = window.fslCampos;
  const form = document.querySelector(".fr-form");
  const lista = document.getElementById("fa-lista");
  const molde = document.getElementById("fa-molde");
  const mais = document.getElementById("fa-mais");
  const notas = document.getElementById("fa-notas");
  const LIMITE = 8;
  const sugestoes = [...lista.children].map((l) => l.querySelector("input").placeholder);
  const dadas = new Map();
  let assinatura = "";
  let conta = 0;

  const criterios = () => [...lista.children].map((l) => {
    l.dataset.id ||= ++conta;
    return { id: l.dataset.id, nome: campos.valor(l, "criterio"), peso: l.querySelector("select").value };
  }).filter((k) => k.nome);
  const candidatos = () => [1, 2, 3, 4].map((n) => ({ n, nome: campos.valor(form, `candidato${n}`) })).filter((c) => c.nome);

  const ler = (f) => {
    const ks = criterios();
    return {
      vaga: campos.valor(f, "vaga"), quem: campos.valor(f, "quem"), data: campos.data(f, "data"),
      criterios: ks.map(({ nome, peso }) => ({ nome, peso })),
      candidatos: candidatos().map(({ n, nome }) => ({ nome, notas: ks.map((k) => Number(dadas.get(`${n}-${k.id}`)) || 0), observacao: dadas.get(`${n}-obs`) ?? "" })),
    };
  };

  const no = (tag, classe, texto) => {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto) e.textContent = texto;
    return e;
  };
  const rotular = (texto, controle, classe) => {
    const l = no("label", `fr-campo${classe ? ` ${classe}` : ""}`);
    l.append(no("span", "", texto), controle);
    return l;
  };

  const arrumar = () => {
    mais.hidden = lista.children.length >= LIMITE;
    const ks = criterios();
    const cs = candidatos();
    const nova = JSON.stringify([ks.map((k) => [k.id, k.nome]), cs]);
    if (nova === assinatura) return;
    assinatura = nova;
    notas.replaceChildren(...cs.map((c) => {
      const grupo = no("div", "fr-notas");
      const grade = no("div", "fr-campos");
      ks.forEach((k) => {
        const s = no("select");
        s.name = "nota";
        s.dataset.chave = `${c.n}-${k.id}`;
        s.append(new Option("Nota", ""), ...["1 não mostrou", "2 mostrou pouco", "3 atende", "4 atende bem", "5 supera"].map((t, i) => new Option(t, String(i + 1))));
        s.value = dadas.get(s.dataset.chave) ?? "";
        grade.append(rotular(k.nome, s));
      });
      const o = no("input");
      o.name = "observacao";
      o.maxLength = 300;
      o.autocomplete = "off";
      o.placeholder = "O que a pessoa contou ou fez";
      o.dataset.chave = `${c.n}-obs`;
      o.value = dadas.get(o.dataset.chave) ?? "";
      grade.append(rotular("Observação", o, "fr-campo-toda"));
      grupo.append(no("p", "fr-subtitulo", c.nome), grade);
      return grupo;
    }));
  };

  const guardar = ({ target }) => {
    if (target.dataset.chave) dadas.set(target.dataset.chave, target.value.trim());
  };
  notas.addEventListener("input", guardar);
  notas.addEventListener("change", guardar);

  const adicionar = (sugestao) => {
    const linha = molde.content.firstElementChild.cloneNode(true);
    if (sugestao) linha.querySelector("input").placeholder = sugestao;
    lista.append(linha);
    return linha;
  };

  const ferramenta = window.fslFerramenta({
    id: "ficha-de-avaliacao",
    exemplo,
    lerDocumento(f) {
      const c = ler(f);
      return c.vaga || c.quem || c.criterios.length || c.candidatos.length ? montarFicha(c) : null;
    },
    conferir(f) {
      const falta = [["vaga", "Preencha a vaga."], ["candidato1", "Preencha pelo menos um candidato."]].find(([n]) => !campos.valor(f, n));
      if (falta) return { campo: f.querySelector(`[name="${falta[0]}"]`), texto: falta[1] };
      if (!criterios().length) return { campo: lista.querySelector("input") ?? adicionar().querySelector("input"), texto: "Escreva pelo menos um critério." };
      const vazia = [...notas.querySelectorAll("select")].find((s) => !s.value);
      return vazia ? { campo: vazia, texto: "Escolha a nota." } : null;
    },
    arquivo: (f) => `Ficha de avaliação ${campos.valor(f, "vaga")}`,
    aoMudar: arrumar,
    aoLimpar() {
      dadas.clear();
      lista.replaceChildren();
      sugestoes.forEach(adicionar);
      assinatura = "";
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
