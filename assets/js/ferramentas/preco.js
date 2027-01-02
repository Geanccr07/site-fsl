(function (raiz) {
  const { dinheiro, porcento } = raiz.fslNumero;

  const calcular = ({ salario, horas, hora, gastos, repor, imposto, lucro }) => {
    const trabalho = horas * hora;
    const reposicao = trabalho * Math.min(repor, 10) / 10;
    const custo = trabalho + reposicao + gastos;
    const preco = Math.ceil(custo / (1 - (imposto + lucro) / 100) / 10 - 1e-9) * 10;
    return { trabalho, reposicao, custo, preco, impostos: preco * imposto / 100, minimo: custo / (1 - imposto / 100), parte: preco / salario * 100 };
  };

  const montarPreco = (c) => {
    const r = c.horas && c.hora ? calcular(c) : null;
    const blocos = [{ tipo: "dados", itens: [["Vaga", c.cargo], ["Salário mensal", c.salario ? dinheiro(c.salario) : ""]].filter(([, v]) => v) }];
    if (r) {
      const sobra = r.preco - r.custo - r.impostos;
      const cheio = (v) => dinheiro(Math.round(v));
      blocos.push({ tipo: "numeros", itens: [[cheio(r.custo), "Seu custo"], ...(c.lucro ? [[cheio(sobra), "Seu lucro"]] : []), ...(c.salario ? [[porcento(r.parte), "Do salário mensal"]] : [])] });
      blocos.push({ tipo: "titulo", texto: "De onde vem o preço" }, {
        tipo: "barras",
        itens: [
          [`Seu trabalho, ${c.horas.toLocaleString("pt-BR")} h a ${dinheiro(c.hora)}`, r.trabalho],
          [`Reposição, ${c.repor.toLocaleString("pt-BR")} a cada 10 vagas`, r.reposicao],
          ["Anúncios e testes", c.gastos],
          [`Impostos, ${porcento(c.imposto)}`, r.impostos],
          [c.lucro ? `Lucro, ${porcento(c.lucro)}` : "Arredondamento", sobra],
        ].filter(([, v]) => v >= 0.5).map(([k, v]) => [k, cheio(v), v / r.preco]),
      });
    }
    if (c.salario) {
      const linhas = [50, 75, 100, 150].map((p) => {
        const valor = c.salario * p / 100;
        const linha = [porcento(p), dinheiro(valor)];
        if (r) linha.push(valor < r.minimo ? "Não paga o custo" : valor < r.preco ? "Paga o custo, com lucro menor" : "Alcança o seu preço");
        return linha;
      });
      blocos.push({ tipo: "titulo", texto: "Se cobrar por percentual do salário" }, {
        tipo: "tabela",
        cabecalho: ["Percentual", "Valor por vaga", ...(r ? ["No seu caso"] : [])],
        larguras: r ? [0.25, 0.3, 0.45] : [0.5, 0.5],
        linhas,
      });
    }
    return { titulo: r ? `Cobre ${dinheiro(r.preco)} por vaga` : "Quanto cobrar por vaga", blocos };
  };

  const exemplo = montarPreco({ cargo: "Analista Financeiro Pleno", salario: 5000, horas: 30, hora: 70, gastos: 200, repor: 1, imposto: 6, lucro: 20 });

  raiz.fslPreco = { montarPreco, calcular, exemplo };
  if (typeof document === "undefined") return;

  const campos = window.fslCampos;
  const form = document.querySelector(".fr-form");
  const pronto = form.querySelector(".fr-passo:last-of-type legend");
  const NUMEROS = ["salario", "horas", "hora", "gastos", "repor", "imposto", "lucro"];

  const ler = (f) => {
    const c = { cargo: campos.valor(f, "cargo") };
    NUMEROS.forEach((n) => { c[n] = campos.numero(f, n); });
    return c;
  };

  const MES = ["ganho", "fixos", "mes"].map((n) => form.querySelector(`[name="${n}"]`));
  MES.forEach((e) => e.addEventListener("input", () => {
    const [ganho, fixos, mes] = ["ganho", "fixos", "mes"].map((n) => campos.numero(form, n));
    if (ganho && mes) form.querySelector('[name="hora"]').value = dinheiro(Math.ceil((ganho + fixos) / mes));
  }));

  window.fslFerramenta({
    id: "quanto-cobrar",
    exemplo,
    lerDocumento(f) {
      const c = ler(f);
      if (c.imposto + c.lucro >= 100) c.horas = 0;
      return c.cargo || c.salario || (c.horas && c.hora) ? montarPreco(c) : null;
    },
    conferir(f) {
      const c = ler(f);
      const falta = [
        ["salario", !c.salario, "Preencha o salário da vaga, só com números."],
        ["horas", !c.horas, "Preencha as horas de trabalho."],
        ["hora", !c.hora, "Preencha o valor da sua hora."],
        ["imposto", c.imposto >= 100, "O imposto precisa ser menor que 100%."],
        ["lucro", c.imposto + c.lucro >= 100, "Imposto e lucro juntos precisam ficar abaixo de 100%."],
      ].find(([, sim]) => sim);
      return falta ? { campo: f.querySelector(`[name="${falta[0]}"]`), texto: falta[2] } : null;
    },
    arquivo: (f) => `Preço da vaga ${campos.valor(f, "cargo")}`,
    aoMudar(f) {
      const c = ler(f);
      pronto.textContent = c.horas && c.hora && c.imposto + c.lucro < 100 ? `Seu preço está pronto: ${dinheiro(calcular(c).preco)}` : "Seu preço está pronto";
    },
  });
})(typeof window === "undefined" ? globalThis : window);
