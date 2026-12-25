(function () {
  const janela = document.getElementById("videoJanela");
  if (!janela || typeof janela.showModal !== "function") return;

  const player = janela.querySelector(".rp-video-player");

  document.querySelectorAll(".rp-video").forEach((link) => {
    link.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      const quadro = document.createElement("iframe");
      quadro.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(link.dataset.video)}?autoplay=1&rel=0&playsinline=1`;
      quadro.title = link.dataset.titulo;
      quadro.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      quadro.allowFullscreen = true;
      quadro.referrerPolicy = "strict-origin-when-cross-origin";
      player.replaceChildren(quadro);
      janela.showModal();
      document.documentElement.style.overflow = "hidden";
    });
  });

  janela.querySelector(".rp-video-fechar").addEventListener("click", () => janela.close());
  janela.addEventListener("click", (e) => { if (e.target === janela) janela.close(); });
  janela.addEventListener("close", () => {
    player.replaceChildren();
    document.documentElement.style.overflow = "";
  });
})();
