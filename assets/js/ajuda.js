(function () {
  const links = document.querySelectorAll("[data-ampliar]");
  if (!links.length || typeof HTMLDialogElement === "undefined") return;

  const janela = document.createElement("dialog");
  janela.className = "aj-zoom";
  janela.setAttribute("aria-label", "Imagem ampliada");
  const fechar = document.createElement("button");
  fechar.type = "button";
  fechar.textContent = "Fechar";
  const area = document.createElement("div");
  area.className = "aj-zoom-area";
  const imagem = document.createElement("img");
  area.append(imagem);
  janela.append(fechar, area);
  document.body.append(janela);

  fechar.addEventListener("click", () => janela.close());
  area.addEventListener("click", () => janela.close());

  links.forEach((link) => {
    link.addEventListener("click", (evento) => {
      if (evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
      evento.preventDefault();
      const origem = link.querySelector("img");
      imagem.src = link.href;
      imagem.alt = origem.alt;
      imagem.classList.toggle("aj-larga", Number(origem.getAttribute("width")) > 1500);
      janela.showModal();
      area.scrollTo(0, 0);
    });
  });
})();

(function () {
  const form = document.querySelector(".aj-busca");
  if (!form) return;
  const campo = form.querySelector("input");
  const aviso = document.querySelector(".aj-busca-aviso");
  const nada = document.querySelector(".aj-busca-nada");
  const grupos = Array.from(document.querySelectorAll(".aj-grupo"));
  const itens = Array.from(document.querySelectorAll("[data-termos]"), (el) => ({ el, termos: el.dataset.termos.split(" ") }));
  const ignorar = new Set(["a", "o", "as", "os", "de", "da", "do", "das", "dos", "e", "em", "no", "na", "um", "uma", "como", "que", "pra", "para", "por", "com", "meu", "minha"]);

  const palavras = (texto) =>
    texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter((p) => p && !ignorar.has(p));
  const raiz = (p) => (p.length > 5 ? p.slice(0, -2) : p.length > 3 ? p.replace(/s$/, "") : p);

  const filtrar = () => {
    const busca = palavras(campo.value).map(raiz);
    let achados = 0;
    itens.forEach(({ el, termos }) => {
      const mostra = busca.every((p) => termos.some((t) => (p.length > 2 ? t.startsWith(p) : t === p)));
      el.hidden = !mostra;
      if (mostra) achados += 1;
    });
    grupos.forEach((g) => {
      g.hidden = !g.querySelector("[data-termos]:not([hidden])");
    });
    nada.hidden = achados > 0;
    aviso.textContent = !busca.length ? "" : achados === 0 ? "Nenhum artigo encontrado. Tente outra palavra." : achados === 1 ? "1 artigo encontrado" : achados + " artigos encontrados";
  };

  campo.addEventListener("input", filtrar);
  form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const visiveis = itens.filter(({ el }) => !el.hidden);
    if (campo.value.trim() && visiveis.length === 1) visiveis[0].el.querySelector("a").click();
  });
  filtrar();
})();
