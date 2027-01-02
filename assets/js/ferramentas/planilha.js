(function (raiz) {
  const exemplo = {
    titulo: "Painel de recrutamento",
    sub: "Todas as vagas",
    blocos: [
      { tipo: "numeros", itens: [["4", "Vagas abertas"], ["1", "Com prazo vencido"], ["24", "Dias até fechar"], ["56", "Candidatos"]] },
      { tipo: "titulo", texto: "Até onde os candidatos chegam" },
      { tipo: "barras", itens: [["Inscrito", "56", 1], ["Triagem", "34", 0.61], ["Entrevista", "20", 0.36], ["Teste", "8", 0.14], ["Proposta", "4", 0.07], ["Contratado", "2", 0.04]] },
      { tipo: "destaque", texto: "Onde mais gente para", apoio: "Só 40% passam de Entrevista para Teste.", tom: "atencao" },
      { tipo: "titulo", texto: "Vagas que pedem atenção" },
      { tipo: "dados", lista: true, itens: [["Vendedor Externo", "Prazo vencido"], ["Auxiliar de Logística", "Prazo perto do fim"], ["Analista de RH", "Sem candidatos"]] },
    ],
  };
  raiz.fslPlanilha = { exemplo };
  if (typeof document === "undefined") return;
  window.fslFerramenta({ id: "planilha-de-recrutamento", exemplo, lerDocumento: () => null, conferir: () => null, arquivo: () => "" });
})(typeof window === "undefined" ? globalThis : window);
