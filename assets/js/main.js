const form = document.getElementById("leadForm");
const submitBtn = document.getElementById("submitBtn");
const whatsappInput = document.getElementById("whatsapp");
const feedback = document.getElementById("formFeedback");

function onlyNumbers(value) {
  return value ? value.replace(/\D/g, "") : "";
}

function clearErrors() {
  if (!feedback) return;
  feedback.style.display = "none";
  feedback.className = "form-feedback";
  if (form) {
    form.querySelectorAll(".field-error").forEach(el => {
      el.classList.remove("field-error");
    });
  }
}

function showError(input, message) {
  if (!feedback) return;
  
  if (input) {
    const label = input.closest("label");
    if (label) {
      label.classList.add("field-error");
    }
  }
  
  feedback.innerText = message;
  feedback.className = "form-feedback error";
  feedback.style.display = "block";
  feedback.scrollIntoView({ behavior: "smooth", block: "center" });
}

function showSuccess(message) {
  if (!feedback) return;
  feedback.innerText = message;
  feedback.className = "form-feedback success";
  feedback.style.display = "block";
}

/* =====================
   MÁSCARA WHATSAPP (Front-end)
===================== */
if (whatsappInput) {
  whatsappInput.addEventListener("input", (e) => {
    let value = onlyNumbers(e.target.value);
    
    if (value.length > 11) value = value.slice(0, 11);

    if (value.length > 10) {
      value = value.replace(/^(\d{2})(\d{5})(\d{4}).*/, "($1) $2-$3");
    } else if (value.length > 6) {
      value = value.replace(/^(\d{2})(\d{4,5})(\d{0,4}).*/, "($1) $2-$3");
    } else if (value.length > 2) {
      value = value.replace(/^(\d{2})(\d{0,5})/, "($1) $2");
    } else if (value.length > 0) {
      value = value.replace(/^(\d*)/, "($1");
    }
    
    e.target.value = value;
  });
}

const TURNSTILE_LOCAL = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const TURNSTILE_SITE_KEY = TURNSTILE_LOCAL ? "1x00000000000000000000AA" : "0x4AAAAAAG9BNS9285ZurrW4";
const TURNSTILE_ERRO = "Não conseguimos confirmar o envio. Atualize a página e tente de novo.";
let turnstileScript = null;

function carregarTurnstile() {
  if (window.turnstile) return Promise.resolve();
  if (!turnstileScript) {
    turnstileScript = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.onload = () => (window.turnstile ? resolve() : reject(new Error("turnstile")));
      script.onerror = () => {
        turnstileScript = null;
        script.remove();
        reject(new Error("turnstile"));
      };
      document.head.appendChild(script);
    });
  }
  return turnstileScript;
}

async function obterTokenTurnstile(formulario, botao, action, theme) {
  await carregarTurnstile();
  const caixa = document.createElement("div");
  caixa.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  formulario.insertBefore(caixa, botao);
  let widgetId;
  let limite;
  try {
    return await new Promise((resolve, reject) => {
      const falhar = () => {
        reject(new Error("turnstile"));
        return true;
      };
      limite = setTimeout(falhar, 120000);
      widgetId = window.turnstile.render(caixa, {
        sitekey: TURNSTILE_SITE_KEY,
        action,
        theme,
        language: "pt-br",
        size: botao.offsetWidth < 300 ? "compact" : "flexible",
        appearance: "interaction-only",
        retry: "never",
        callback: resolve,
        "error-callback": falhar,
        "timeout-callback": falhar,
        "unsupported-callback": falhar,
        "before-interactive-callback": () => {
          caixa.style.cssText = "grid-column:1/-1;margin-top:1rem";
          caixa.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    });
  } finally {
    clearTimeout(limite);
    if (widgetId) window.turnstile.remove(widgetId);
    caixa.remove();
  }
}

[form, document.getElementById("mentorForm")].forEach((formulario) => {
  formulario?.addEventListener("focusin", () => carregarTurnstile().catch(() => {}), { once: true });
});

/* =====================
   SUBMIT E CONFIRMAÇÃO
===================== */
if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors();

    const nomeInput = document.getElementById("nome");
    const emailInput = document.getElementById("email");
    const ondeNosConheceuInput = document.getElementById("onde_nos_conheceu");
    const momentoProfissionalInput = document.getElementById("momento_profissional");

    const nome = nomeInput.value.trim();
    const email = emailInput.value.trim();
    const whatsappRaw = onlyNumbers(whatsappInput.value); 
    const onde_nos_conheceu = ondeNosConheceuInput.value;
    const momento_profissional = momentoProfissionalInput.value;

    // Validações
    if (!nome) return showError(nomeInput, "Por favor, informe seu nome.");
    if (!email || !email.includes("@")) return showError(emailInput, "Informe um email válido.");
    if (whatsappRaw.length !== 11) return showError(whatsappInput, "Digite um WhatsApp válido com DDD (Ex: 11 98765-4321).");
    if (!onde_nos_conheceu) return showError(ondeNosConheceuInput, "Conte-nos como nos conheceu.");
    if (!momento_profissional) return showError(momentoProfissionalInput, "Selecione seu momento profissional atual.");

    // Trava o botão para evitar cliques duplicados
    submitBtn.disabled = true;
    submitBtn.innerText = "Enviando...";

    let turnstile_token;
    try {
      turnstile_token = await obterTokenTurnstile(form, submitBtn, "home", "dark");
    } catch {
      submitBtn.disabled = false;
      submitBtn.innerText = "Acessar comunidade";
      return showError(null, TURNSTILE_ERRO);
    }

    try {
      // Dispara o evento de submit no dataLayer antes do envio
      window.dataLayer.push({
        event: "form_submit",
        form_name: "home-site"
      });

      // Captura parâmetros UTM da URL atual
      const urlParams = new URLSearchParams(window.location.search);
      const utm_source = urlParams.get("utm_source") || "";
      const utm_medium = urlParams.get("utm_medium") || "";
      const utm_campaign = urlParams.get("utm_campaign") || "";

      // Captura a URL da página anterior (Referer no payload)
      const referer = document.referrer || "Acesso Direto / Desconhecido";

      const N8N_WEBHOOK_URL = "https://n8n.firststeplab.com.br/webhook/868ba4e8-59ca-4000-9863-0b2c2c47c9e5";

      // Requisição fetch isolada com tratamento simplificado para evitar bloqueios cross-origin de resposta
      await fetch(N8N_WEBHOOK_URL, {
        method: "POST",
        mode: "no-cors", // Garante o envio mesmo que o n8n não devolva os headers CORS de volta
        headers: {
          "Content-Type": "application/json" 
        },
        body: JSON.stringify({ 
          nome, 
          email, 
          whatsapp: whatsappRaw, 
          onde_nos_conheceu,
          momento_profissional, 
          utm_source,
          utm_medium,
          utm_campaign,
          referer,
          turnstile_token
        })
      });

    } catch (error) {
      console.error("Erro no envio do formulário:", error);
    }

    form.reset();
    submitBtn.disabled = false;
    submitBtn.innerText = "Acessar comunidade";
    abrirObrigado(nome);
  });
}

const obrigadoDialog = document.getElementById("obrigadoDialog");

function abrirObrigado(nome) {
  if (!obrigadoDialog || typeof obrigadoDialog.showModal !== "function") {
    window.location.href = document.getElementById("obrigadoGrupo")?.href || "https://chat.whatsapp.com/BmccVqv9Ka9B1QPeYMJPIX";
    return;
  }
  const primeiroNome = nome.split(/\s+/)[0];
  document.getElementById("obrigadoTitulo").textContent = primeiroNome ? `Cadastro feito, ${primeiroNome}!` : "Cadastro feito!";
  obrigadoDialog.showModal();
  document.getElementById("obrigadoGrupo").focus();
}

if (obrigadoDialog) {
  document.getElementById("obrigadoFechar").addEventListener("click", () => obrigadoDialog.close());
  obrigadoDialog.addEventListener("click", (e) => {
    if (e.target === obrigadoDialog) obrigadoDialog.close();
  });
}

/* =====================
   FORMULÁRIO: QUERO SER MENTOR
===================== */
const mentorForm = document.getElementById("mentorForm");
const mentorSubmitBtn = document.getElementById("mentorSubmitBtn");
const mentorWhatsappInput = document.getElementById("mentorWhatsapp");
const mentorFeedback = document.getElementById("mentorFormFeedback");

function mentorClearErrors() {
  if (!mentorFeedback) return;
  mentorFeedback.style.display = "none";
  mentorFeedback.className = "form-feedback";
  if (mentorForm) {
    mentorForm.querySelectorAll(".field-error").forEach(el => {
      el.classList.remove("field-error");
    });
  }
}

function mentorShowError(input, message) {
  if (!mentorFeedback) return;

  if (input) {
    const label = input.closest("label");
    if (label) {
      label.classList.add("field-error");
    }
  }

  mentorFeedback.innerText = message;
  mentorFeedback.className = "form-feedback error";
  mentorFeedback.style.display = "block";
  mentorFeedback.scrollIntoView({ behavior: "smooth", block: "center" });
}

function mentorShowSuccess(message) {
  if (!mentorFeedback) return;
  mentorFeedback.innerText = message;
  mentorFeedback.className = "form-feedback success";
  mentorFeedback.style.display = "block";
}

if (mentorWhatsappInput) {
  mentorWhatsappInput.addEventListener("input", (e) => {
    let value = onlyNumbers(e.target.value);

    if (value.length > 11) value = value.slice(0, 11);

    if (value.length > 10) {
      value = value.replace(/^(\d{2})(\d{5})(\d{4}).*/, "($1) $2-$3");
    } else if (value.length > 6) {
      value = value.replace(/^(\d{2})(\d{4,5})(\d{0,4}).*/, "($1) $2-$3");
    } else if (value.length > 2) {
      value = value.replace(/^(\d{2})(\d{0,5})/, "($1) $2");
    } else if (value.length > 0) {
      value = value.replace(/^(\d*)/, "($1");
    }

    e.target.value = value;
  });
}

if (mentorForm) {
  mentorForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    mentorClearErrors();

    const nomeInput = document.getElementById("mentorNome");
    const emailInput = document.getElementById("mentorEmail");
    const linkedinInput = document.getElementById("mentorLinkedin");
    const mensagemInput = document.getElementById("mentorMensagem");

    const nome = nomeInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const whatsappRaw = onlyNumbers(mentorWhatsappInput.value);
    const linkedin = linkedinInput.value.trim();
    const mensagem = mensagemInput.value.trim();

    if (!nome) return mentorShowError(nomeInput, "Por favor, informe seu nome.");
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return mentorShowError(emailInput, "Informe um e-mail válido.");
    if (whatsappRaw.length !== 11) return mentorShowError(mentorWhatsappInput, "Digite um WhatsApp válido com DDD (Ex: 11 98765-4321).");
    if (!linkedin) return mentorShowError(linkedinInput, "Cole o link do seu LinkedIn.");
    if (!mensagem) return mentorShowError(mensagemInput, "Conte pra gente por que você quer ser mentor.");

    mentorSubmitBtn.disabled = true;
    mentorSubmitBtn.innerText = "Enviando...";

    let turnstile_token;
    try {
      turnstile_token = await obterTokenTurnstile(mentorForm, mentorSubmitBtn, "mentor", "light");
    } catch {
      mentorSubmitBtn.disabled = false;
      mentorSubmitBtn.innerText = "Enviar inscrição";
      return mentorShowError(null, TURNSTILE_ERRO);
    }

    try {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: "form_submit",
        form_name: "seja-mentor"
      });

      const mentorParams = new URLSearchParams(window.location.search);

      const MENTOR_WEBHOOK_URL = "https://n8n.firststeplab.com.br/webhook/856e69f1-185e-42db-ac8a-3aa9ef13e21bsfafasf5355-sdasfsa53543";

      await fetch(MENTOR_WEBHOOK_URL, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          nome,
          email,
          whatsapp: whatsappRaw,
          linkedin,
          mensagem,
          utm_source: mentorParams.get("utm_source") || "",
          utm_medium: mentorParams.get("utm_medium") || "",
          utm_campaign: mentorParams.get("utm_campaign") || "",
          turnstile_token
        })
      });

      mentorShowSuccess("Recebemos seu interesse! Nosso time vai te chamar em breve.");
      mentorForm.reset();

    } catch (error) {
      console.error("Erro no envio do formulário de mentor:", error);
      mentorShowSuccess("Recebemos seu interesse! Nosso time vai te chamar em breve.");
      mentorForm.reset();
    } finally {
      mentorSubmitBtn.disabled = false;
      mentorSubmitBtn.innerText = "Enviar inscrição";
    }
  });
}

/* =====================
   CARROSSÉIS (setas + arrastar com mouse/touch)
===================== */
function initDragCarousel(trackId, prevBtnId, nextBtnId, itemSelector, options) {
  const track = document.getElementById(trackId);
  const btnPrev = document.getElementById(prevBtnId);
  const btnNext = document.getElementById(nextBtnId);
  if (!track) return;

  const snap = !!(options && options.snap);

  const getScrollAmount = () => {
    const item = track.querySelector(itemSelector);
    const gap = parseFloat(getComputedStyle(track).gap) || 24;
    return item ? item.offsetWidth + gap : 300;
  };

  const loop = !!(options && options.loop);
  const noFim = () => track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
  const noInicio = () => track.scrollLeft <= 2;

  if (btnNext) btnNext.addEventListener("click", () => {
    if (loop && noFim()) track.scrollTo({ left: 0, behavior: "smooth" });
    else track.scrollBy({ left: getScrollAmount(), behavior: "smooth" });
  });
  if (btnPrev) btnPrev.addEventListener("click", () => {
    if (loop && noInicio()) track.scrollTo({ left: track.scrollWidth, behavior: "smooth" });
    else track.scrollBy({ left: -getScrollAmount(), behavior: "smooth" });
  });

  let isDown = false;
  let dragged = false;
  let startX = 0;
  let startScroll = 0;
  let lastDelta = 0;

  const dragStart = (x) => {
    isDown = true;
    dragged = false;
    startX = x;
    lastDelta = 0;
    startScroll = track.scrollLeft;
    track.classList.add("is-dragging");
  };

  const dragMove = (x, event) => {
    if (!isDown) return;
    const delta = x - startX;
    lastDelta = delta;
    if (Math.abs(delta) > 5) dragged = true;
    track.scrollLeft = startScroll - delta;
    if (event) event.preventDefault();
  };

  const dragEnd = () => {
    if (!isDown) return;
    isDown = false;
    track.classList.remove("is-dragging");

    if (snap && dragged) {
      const amount = getScrollAmount();
      const startIndex = Math.round(startScroll / amount);
      let target = startIndex;
      if (lastDelta < -amount * 0.15) target = startIndex + 1;
      if (lastDelta > amount * 0.15) target = startIndex - 1;
      const maxIndex = track.querySelectorAll(itemSelector).length - 1;
      target = Math.max(0, Math.min(maxIndex, target));
      track.scrollTo({ left: target * amount, behavior: "smooth" });
    }
  };

  track.addEventListener("mousedown", (e) => dragStart(e.pageX));
  track.addEventListener("mousemove", (e) => dragMove(e.pageX, e));
  window.addEventListener("mouseup", dragEnd);
  track.addEventListener("mouseleave", dragEnd);

  track.addEventListener("touchstart", (e) => dragStart(e.touches[0].pageX), { passive: true });
  track.addEventListener("touchmove", (e) => dragMove(e.touches[0].pageX), { passive: true });
  track.addEventListener("touchend", dragEnd);

  // Evita que o clique em cards/links do carrossel dispare logo depois de um arraste
  track.addEventListener("click", (e) => {
    if (dragged) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
}

function initTestimonialCounter() {
  const track = document.getElementById("testimonialTrack");
  const counter = document.getElementById("testimonialCounter");
  if (!track || !counter) return;

  const slides = track.querySelectorAll(".testimonial");
  if (!slides.length) return;

  let ticking = false;

  const update = () => {
    ticking = false;
    const gap = parseFloat(getComputedStyle(track).gap) || 0;
    const amount = slides[0].offsetWidth + gap;
    const index = Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / amount)));
    counter.textContent = `${index + 1} / ${slides.length}`;
  };

  track.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

document.addEventListener("DOMContentLoaded", () => {
  initDragCarousel("testimonialTrack", "prevBtn", "nextBtn", ".testimonial", { snap: true });
  initTestimonialCounter();
  initDragCarousel("mentoresTrilho", "mentoresAnt", "mentoresProx", ".mentor-card", { snap: true, loop: true });
  initMentorModal();
});

function initMentorModal() {
  const modal = document.getElementById("mentorModal");
  const trilho = document.getElementById("mentoresTrilho");
  if (!modal || !trilho || typeof modal.showModal !== "function") return;

  const foto = modal.querySelector(".mentor-modal-topo img");
  const nome = modal.querySelector(".mentor-modal-topo h3");
  const cargo = modal.querySelector(".mentor-modal-topo h4");
  const bio = modal.querySelector(".mentor-modal-bio");

  trilho.querySelectorAll(".mentor-card").forEach((card) => {
    card.querySelector(".mentor-abrir").addEventListener("click", () => {
      const img = card.querySelector("img");
      foto.src = img.src;
      foto.alt = img.alt;
      nome.textContent = card.querySelector(".mentor-sob strong").textContent;
      cargo.textContent = card.querySelector(".mentor-sob span").textContent;
      bio.innerHTML = card.querySelector(".mentor-bio").innerHTML;
      modal.showModal();
    });
  });

  modal.querySelector(".mentor-modal-fechar").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.close();
  });
}

/* =====================
   HEADER: SOMBRA AO ROLAR (fundo em vidro já é fixo via CSS)
===================== */
const siteHeader = document.querySelector("header");
if (siteHeader) {
  let lastScrollY = window.scrollY;

  const updateHeaderState = () => {
    const currentY = window.scrollY;
    const delta = currentY - lastScrollY;

    siteHeader.classList.toggle("is-scrolled", currentY > 20);

    if (currentY <= siteHeader.offsetHeight) {
      siteHeader.classList.remove("is-hidden");
    } else if (delta > 6 && !siteHeader.contains(document.activeElement)) {
      siteHeader.classList.add("is-hidden");
    } else if (delta < -6) {
      siteHeader.classList.remove("is-hidden");
    }

    if (Math.abs(delta) > 6) lastScrollY = currentY;
  };

  updateHeaderState();
  window.addEventListener("scroll", updateHeaderState, { passive: true });
  siteHeader.addEventListener("focusin", () => siteHeader.classList.remove("is-hidden"));
}

/* =====================
   SCROLL-REVEAL (fade/slide ao entrar na tela)
===================== */
const revealEls = document.querySelectorAll(".reveal");
if (revealEls.length) {
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -60px 0px" });

    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }
}

/* =====================
   DESTAQUE DE TEXTO NO SCROLL (narrativa da página Sobre)
===================== */
const scrollHighlightEls = document.querySelectorAll(".scroll-highlight");
if (scrollHighlightEls.length && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const highlightWords = [];

  scrollHighlightEls.forEach((el) => {
    const text = el.textContent;
    el.innerHTML = text
      .split(/(\s+)/)
      .map((chunk) => (chunk.trim() ? `<span class="word word-dim">${chunk}</span>` : chunk))
      .join("");
    highlightWords.push(...el.querySelectorAll(".word"));
  });

  let highlightTicking = false;
  const updateScrollHighlight = () => {
    const triggerLine = window.innerHeight * 0.72;
    highlightWords.forEach((word) => {
      word.classList.toggle("word-dim", word.getBoundingClientRect().top > triggerLine);
    });
    highlightTicking = false;
  };

  updateScrollHighlight();
  window.addEventListener("load", updateScrollHighlight);
  window.addEventListener("scroll", () => {
    if (!highlightTicking) {
      requestAnimationFrame(updateScrollHighlight);
      highlightTicking = true;
    }
  }, { passive: true });
  window.addEventListener("resize", updateScrollHighlight);
}

/* =====================
   CONTADOR DE NÚMEROS (stats da página Sobre)
===================== */
const countEls = document.querySelectorAll("[data-count-target]");
if (countEls.length) {
  const animateCount = (el) => {
    const target = parseInt(el.getAttribute("data-count-target"), 10) || 0;
    const duration = 900;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = "+" + Math.round(target * eased);
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if ("IntersectionObserver" in window) {
    const countObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          countObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    countEls.forEach((el) => countObserver.observe(el));
  } else {
    countEls.forEach((el) => {
      el.textContent = "+" + el.getAttribute("data-count-target");
    });
  }
}

/* =====================
   MICRO CONVERSÕES FORM (Ajustado)
===================== */
window.dataLayer = window.dataLayer || [];

let formStarted = false;
const completedSteps = new Set();

const steps = [
  { id: "nome", name: "nome", number: 1 },
  { id: "email", name: "email", number: 2 },
  { id: "whatsapp", name: "whatsapp", number: 3 },
  { id: "onde_nos_conheceu", name: "origem", number: 4 },
  { id: "momento_profissional", name: "momento_profissional", number: 5 } 
];

steps.forEach(step => {
  const field = document.getElementById(step.id);
  if (!field) return;

  const triggerFormStart = () => {
    if (!formStarted) {
      formStarted = true;
      window.dataLayer.push({
        event: "form_start",
        form_name: "home-site"
      });
    }
  };

  field.addEventListener("input", (e) => {
    if (e.target.value && e.target.value.toString().trim() !== "") {
      triggerFormStart();
    }
  });

  field.addEventListener("change", (e) => {
    if (!e.target.value) return;
    const value = e.target.value.toString().trim();

    if (value !== "") {
      triggerFormStart();
    }

    if (value !== "" && !completedSteps.has(step.id)) {
      completedSteps.add(step.id);
      
      window.dataLayer.push({
        event: "form_step",
        step: step.name,
        step_number: step.number
      });
    }
  });
});