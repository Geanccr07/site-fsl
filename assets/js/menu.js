(function () {
  const nav = document.querySelector("header nav");
  if (!nav) return;

  const links = Array.from(nav.querySelectorAll("a:not(.header-logo), .rp-menu")).filter((el) => !el.parentElement.closest(".rp-menu"));
  if (!links.length) return;

  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "menu-toggle";
  botao.setAttribute("aria-expanded", "false");
  botao.setAttribute("aria-controls", "menuLateral");
  botao.innerHTML = 'Menu <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  nav.appendChild(botao);

  const grupo = (menu) => {
    const bloco = document.createElement("details");
    bloco.className = "menu-grupo";
    bloco.open = Boolean(menu.querySelector("a.active"));
    const titulo = document.createElement("summary");
    titulo.textContent = menu.querySelector("button").textContent.trim();
    bloco.append(titulo);
    menu.querySelectorAll("a").forEach((a) => {
      const link = document.createElement("a");
      link.href = a.getAttribute("href");
      link.textContent = (a.querySelector("strong") ?? a).textContent.trim();
      link.className = a.className;
      bloco.append(link);
    });
    return bloco;
  };

  const veu = document.createElement("div");
  veu.className = "menu-veu";

  const painel = document.createElement("aside");
  painel.className = "menu-lateral";
  painel.id = "menuLateral";
  painel.setAttribute("aria-label", "Menu");
  painel.setAttribute("aria-hidden", "true");
  painel.inert = true;

  const fechar = document.createElement("button");
  fechar.type = "button";
  fechar.className = "menu-fechar";
  fechar.setAttribute("aria-label", "Fechar menu");
  fechar.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  const lista = document.createElement("nav");
  lista.setAttribute("aria-label", "Principal");
  links.forEach((el) => lista.appendChild(el.matches("a") ? el.cloneNode(true) : grupo(el)));

  painel.append(fechar, lista);
  document.body.append(veu, painel);
  document.documentElement.classList.add("tem-menu-lateral");

  const definir = (aberto) => {
    document.body.classList.toggle("menu-aberto", aberto);
    botao.setAttribute("aria-expanded", String(aberto));
    painel.setAttribute("aria-hidden", String(!aberto));
    painel.inert = !aberto;
    (aberto ? fechar : botao).focus();
  };

  botao.addEventListener("click", () => definir(true));
  fechar.addEventListener("click", () => definir(false));
  veu.addEventListener("click", () => definir(false));
  lista.addEventListener("click", (e) => {
    if (e.target.closest("a")) definir(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("menu-aberto")) definir(false);
  });
})();
(function () {
  document.querySelectorAll("header .rp-menu").forEach((menu) => {
    const botao = menu.querySelector("button");
    let porMouse = false;
    let espera;

    const definir = (aberto) => {
      clearTimeout(espera);
      menu.classList.toggle("is-aberto", aberto);
      botao.setAttribute("aria-expanded", String(aberto));
      if (!aberto) porMouse = false;
    };
    const aberto = () => menu.classList.contains("is-aberto");

    menu.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      clearTimeout(espera);
      if (aberto()) return;
      definir(true);
      porMouse = true;
    });
    menu.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") espera = setTimeout(() => definir(false), 220);
    });
    botao.addEventListener("click", () => {
      if (porMouse) {
        porMouse = false;
        return;
      }
      definir(!aberto());
    });
    menu.addEventListener("focusout", (e) => {
      if (e.relatedTarget && !menu.contains(e.relatedTarget)) definir(false);
    });
    menu.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !aberto()) return;
      definir(false);
      botao.focus();
    });
    document.addEventListener("pointerdown", (e) => {
      if (!menu.contains(e.target)) definir(false);
    });
  });
})();
