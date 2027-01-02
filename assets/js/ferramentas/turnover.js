(function (raiz) {
  const taxa = (n) => `${n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  const inteiro = (n) => n.toLocaleString("pt-BR");

  const calcular = ({ inicio, admissoes, pediram, demitidos, outras }) => {
    const saidas = pediram + demitidos + outras;
    const fim = inicio + admissoes - saidas;
    const media = (inicio + fim) / 2;
    const parte = (n) => (n / media) * 100;
    return { saidas, fim, media, geral: parte((admissoes + saidas) / 2), desligamento: parte(saidas), pediram: parte(pediram), demitidos: parte(demitidos), outras: parte(outras) };
  };

  const montarTurnover = (c) => {
    const r = calcular(c);
    const maior = Math.max(r.geral, r.desligamento);
    const linhas = [
      ["Turnover geral", r.geral, "Entradas e saídas"],
      ["Só saídas", r.desligamento, "Todos que saíram"],
      ["Voluntário", r.pediram, "Quem pediu demissão"],
      ["Involuntário", r.demitidos, "Quem a empresa demitiu"],
    ];
    if (c.outras) linhas.push(["Outras saídas", r.outras, "Fim de contrato, aposentadoria e outros"]);
    return {
      titulo: `Turnover de ${taxa(r.geral)}`,
      sub: c.periodo,
      blocos: [
        { tipo: "numeros", itens: [[inteiro(c.admissoes), "Admissões"], [inteiro(r.saidas), "Saídas"], [inteiro(r.fim), "Funcionários no fim"]] },
        { tipo: "titulo", texto: "Taxas do período" },
        { tipo: "barras", itens: linhas.map(([nome, v, nota]) => [nome, taxa(v), maior ? v / maior : 0, nota]) },
        { tipo: "titulo", texto: "Como a conta foi feita" },
        { tipo: "dados", itens: [["Funcionários no início", inteiro(c.inicio)], ["Média de funcionários", inteiro(r.media)]] },
        { tipo: "texto", texto: `(${inteiro(c.admissoes)} admissões + ${inteiro(r.saidas)} saídas) ÷ 2 = ${inteiro((c.admissoes + r.saidas) / 2)}\n${inteiro((c.admissoes + r.saidas) / 2)} ÷ ${inteiro(r.media)} funcionários em média × 100 = ${taxa(r.geral)}` },
      ],
    };
  };

  const exemplo = montarTurnover({ periodo: "Dezembro de 2026", inicio: 80, admissoes: 6, pediram: 4, demitidos: 2, outras: 0 });

  raiz.fslTurnover = { montarTurnover, calcular, exemplo };
  if (typeof document === "undefined") return;

  const campos = window.fslCampos;
  const pronto = document.querySelector(".fr-form .fr-passo:last-of-type legend");
  const NUMEROS = ["inicio", "admissoes", "pediram", "demitidos", "outras"];
  const MOVIMENTO = NUMEROS.slice(1);

  const ler = (f) => {
    const c = { periodo: campos.valor(f, "periodo") };
    NUMEROS.forEach((n) => { c[n] = Math.round(campos.numero(f, n)); });
    return c;
  };
  const erro = (f) => {
    const c = ler(f);
    const falta = [
      ["inicio", !c.inicio, "Preencha quantos funcionários havia no início."],
      ["admissoes", !MOVIMENTO.some((n) => campos.valor(f, n)), "Preencha as entradas ou as saídas."],
      ["pediram", calcular(c).fim < 0, "Saiu mais gente do que havia na empresa. Confira os números."],
    ].find(([, sim]) => sim);
    return falta ? { campo: f.querySelector(`[name="${falta[0]}"]`), texto: falta[2] } : null;
  };

  window.fslFerramenta({
    id: "calculadora-de-turnover",
    exemplo,
    lerDocumento: (f) => (erro(f) ? null : montarTurnover(ler(f))),
    conferir: erro,
    arquivo: (f) => `Turnover ${campos.valor(f, "periodo")}`,
    aoMudar(f) {
      pronto.textContent = erro(f) ? "Seu resultado está pronto" : `Seu resultado está pronto: ${taxa(calcular(ler(f)).geral)}`;
    },
  });
})(typeof window === "undefined" ? globalThis : window);
