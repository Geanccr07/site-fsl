window.fslCampos = {
  valor: (f, nome) => f.querySelector(`[name="${nome}"]`).value.trim(),
  numero: (f, nome) => window.fslNumero.ler(f.querySelector(`[name="${nome}"]`).value),
  marcado: (f, nome) => f.querySelector(`[name="${nome}"]:checked`)?.value ?? "",
  data(f, nome) {
    const partes = this.valor(f, nome).split("-");
    return partes.length === 3 ? partes.reverse().join("/") : "";
  },
};

window.fslFerramenta = function ({ id, exemplo, lerDocumento, conferir, arquivo, aoMudar, aoLimpar }) {
  const doc = window.fslDocumento;
  const area = document.querySelector(".fr-uso");
  const papel = area.querySelector(".fr-papel");
  const rotulo = area.querySelector(".fr-rotulo");
  const aviso = area.querySelector(".fr-aviso");
  const convite = area.querySelector(".fr-convite");
  const entregue = convite.querySelector(".fr-entregue");
  const formulario = area.querySelector(".fr-form");
  const limpar = area.querySelector("[data-acao=limpar]");
  const barra = area.querySelector(".fr-acoes");
  const passos = [...formulario.querySelectorAll(".fr-passo")];
  const indice = [...formulario.querySelectorAll(".fr-passos button")];
  const voltar = formulario.querySelector("[data-ir=voltar]");
  const seguir = formulario.querySelector("[data-ir=seguir]");
  const suave = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  const pausa = (ms) => new Promise((r) => { setTimeout(r, ms); });
  const FIM = passos.length - 1;
  let passo = 0;
  let pendente = false;
  let convidou = false;

  const medir = (acao) => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: "ferramenta_uso", ferramenta: id, acao });
  };

  const avisar = (texto, erro) => {
    aviso.textContent = texto;
    aviso.classList.toggle("fr-aviso-erro", Boolean(erro));
  };

  const convidar = (aviso) => {
    if (!aviso || convidou || convite.open) return;
    convidou = true;
    entregue.querySelector("strong").textContent = aviso[0];
    entregue.querySelector("span").textContent = aviso[1];
    convite.showModal();
    medir("ver_convite");
  };

  const atualizar = () => {
    const d = lerDocumento(formulario);
    const folha = d ?? exemplo;
    folha.cor = window.fslCampos.marcado(formulario, "cor");
    doc.desenhar(papel, folha);
    rotulo.textContent = d ? rotulo.dataset.seu : rotulo.dataset.exemplo;
    limpar.hidden = !d;
    const mensagem = (d ?? exemplo).mensagem;
    if (mensagem && barra.querySelector("[data-acao=email]")) {
      const email = mensagem.canal === "email";
      barra.querySelector("[data-acao=whatsapp]").hidden = email;
      barra.querySelectorAll("[data-acao=email], [data-acao=assunto]").forEach((b) => { b.hidden = !email; });
    }
    return d;
  };

  const mostrar = (n, focar) => {
    passo = n;
    passos.forEach((p, i) => { p.hidden = i !== n; });
    indice.forEach((b, i) => {
      b.classList.toggle("is-feito", i < n);
      if (i === n) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
    voltar.hidden = n === 0;
    voltar.textContent = n === FIM ? "Voltar e editar" : "Voltar";
    seguir.hidden = n === FIM;
    seguir.textContent = n === FIM - 1 ? "Concluir" : "Continuar";
    if (!focar) return;
    passos[n].querySelector("legend").focus({ preventScroll: true });
    if (formulario.getBoundingClientRect().top < 70) formulario.scrollIntoView({ behavior: suave });
  };

  const tirarErro = () => {
    const erro = formulario.querySelector(".fr-erro");
    if (!erro) return;
    const campo = formulario.querySelector(`[aria-describedby="${erro.id}"]`);
    campo?.removeAttribute("aria-invalid");
    campo?.removeAttribute("aria-describedby");
    erro.remove();
  };

  const acusar = ({ campo, texto }) => {
    tirarErro();
    const onde = passos.findIndex((p) => p.contains(campo));
    if (onde !== passo) mostrar(onde, true);
    const erro = document.createElement("span");
    erro.className = "fr-erro";
    erro.id = "fr-erro";
    erro.textContent = texto;
    campo.closest(".fr-campo, li").append(erro);
    campo.setAttribute("aria-invalid", "true");
    campo.setAttribute("aria-describedby", "fr-erro");
    campo.focus();
  };

  const avancar = () => {
    const falta = conferir(formulario);
    const ultimo = passo === FIM - 1;
    if (falta && (ultimo || passos[passo].contains(falta.campo))) {
      acusar(falta);
      return;
    }
    mostrar(passo + 1, true);
    if (ultimo) medir("concluir");
  };

  const BAIXADO = ["Seu arquivo está sendo baixado", "Confira na pasta de downloads."];

  const copiar = async (t) => {
    try {
      await navigator.clipboard.writeText(t);
    } catch {
      const campo = document.createElement("textarea");
      campo.value = t;
      campo.className = "fr-fora";
      document.body.append(campo);
      campo.select();
      const ok = document.execCommand("copy");
      campo.remove();
      if (!ok) throw new Error("copiar");
    }
  };

  const abrir = (url, nova) => {
    const a = document.createElement("a");
    a.href = url;
    if (nova) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    a.click();
  };

  const acoes = {
    async word(d) {
      const url = URL.createObjectURL(new Blob([doc.docx(d)], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${doc.nomeArquivo(arquivo(formulario)) || id}.docx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      avisar("Arquivo baixado.");
      await pausa(900);
      return BAIXADO;
    },
    async copiar(d) {
      await copiar(d.mensagem?.copia ?? d.mensagem?.texto ?? doc.texto(d));
      const titulo = d.mensagem?.copia ? "Anúncio copiado" : d.mensagem ? "Mensagem copiada" : "Texto copiado";
      avisar(`${titulo}.`);
      await pausa(600);
      return [titulo, "Agora é só colar."];
    },
    async assunto(d) {
      await copiar(d.mensagem.assunto);
      avisar("Assunto copiado.");
    },
    async whatsapp(d) {
      abrir(`https://wa.me/?text=${encodeURIComponent(d.mensagem.texto)}`, true);
      await pausa(900);
      return ["Mensagem aberta no WhatsApp", "Escolha o contato e envie."];
    },
    async email(d) {
      const corpo = d.mensagem.texto.replace(/\n/g, "\r\n");
      abrir(`mailto:?subject=${encodeURIComponent(d.mensagem.assunto)}&body=${encodeURIComponent(corpo)}`);
      await pausa(900);
      return ["Mensagem aberta no seu e-mail", "Confira e envie."];
    },
    async pdf() {
      const titulo = document.title;
      const terminou = new Promise((r) => {
        window.addEventListener("afterprint", () => {
          document.title = titulo;
          r();
        }, { once: true });
      });
      document.title = arquivo(formulario);
      avisar("");
      window.print();
      await Promise.race([terminou, pausa(4000)]);
      await pausa(400);
      return ["Seu documento está pronto", "Se você salvou o PDF, ele está na pasta que escolheu."];
    },
  };

  area.addEventListener("click", async (e) => {
    if (e.target === convite || e.target.closest("[data-fechar]")) {
      convite.close();
      return;
    }
    const indicado = indice.indexOf(e.target.closest("button"));
    if (indicado >= 0) {
      const falta = conferir(formulario);
      if (falta && indicado > passo) acusar(falta);
      else mostrar(indicado, true);
      return;
    }
    if (e.target.closest("[data-ir=voltar]")) {
      mostrar(passo - 1, true);
      return;
    }
    if (e.target.closest("[data-ir=seguir]")) {
      avancar();
      return;
    }
    const acao = e.target.closest("[data-acao]")?.dataset.acao;
    if (acao === "limpar") {
      if (!confirm("Apagar tudo o que você preencheu?")) return;
      formulario.querySelectorAll("input:not([type=radio], [type=checkbox]), textarea, select").forEach((c) => { c.value = ""; });
      formulario.querySelectorAll("input[type=checkbox]").forEach((c) => { c.checked = c.defaultChecked; });
      formulario.querySelectorAll("input[type=radio]").forEach((c) => { c.checked = c.defaultChecked; });
      formulario.querySelectorAll("details").forEach((c) => { c.open = false; });
      aoLimpar?.();
      mudou();
      mostrar(0, true);
      return;
    }
    if (acao === "modelo") {
      medir("modelo");
      await pausa(900);
      convidar(BAIXADO);
      return;
    }
    if (acao === "conta") {
      medir("criar_conta");
      return;
    }
    if (!acoes[acao]) return;
    const falta = conferir(formulario);
    if (falta) {
      acusar(falta);
      return;
    }
    pendente = false;
    try {
      const entrega = acoes[acao](atualizar());
      medir(acao);
      convidar(await entrega);
    } catch {
      pendente = true;
      avisar("Não deu certo. Selecione o texto do documento e copie.", true);
    }
  });

  formulario.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing || !e.target.matches("input:not([type=radio], [type=checkbox])")) return;
    e.preventDefault();
    avancar();
  });

  const mudou = () => {
    avisar("");
    tirarErro();
    aoMudar?.(formulario);
    pendente = Boolean(atualizar());
  };
  formulario.addEventListener("change", ({ target }) => {
    const n = target.matches("[data-dinheiro]") && window.fslNumero.ler(target.value);
    if (n) target.value = window.fslNumero.dinheiro(n);
  });
  formulario.addEventListener("input", mudou);
  formulario.addEventListener("change", mudou);
  formulario.addEventListener("input", () => { convite.querySelector("img").loading = "eager"; }, { once: true });

  document.querySelector("[data-final]").addEventListener("click", () => medir("conhecer_ats"));

  window.addEventListener("beforeunload", (e) => {
    if (pendente) e.preventDefault();
  });

  aoMudar?.(formulario);
  atualizar();
  mostrar(0);
  return { mudou };
};
