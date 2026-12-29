(function () {
  var script = document.currentScript;
  var GTM = script.dataset.gtm || '';
  var ESTILO = script.src.replace('.js', '.css');
  var COOKIE = 'fsl_cookies';
  var GA4 = 'G-LSQG6GDPJN';
  var VALIDADE = 180 * 24 * 60 * 60;
  var POLITICA = 'https://firststeplab.com.br/politica-de-privacidade/#cookies';
  var DOMINIO = /(^|\.)firststeplab\.com\.br$/.test(location.hostname) ? '; domain=.firststeplab.com.br' : '';
  var COOKIES = { medicao: /^(_ga(_.+)?|_gid|_gat.*|fsl_origem)$/, emails: /^sib_cuid$/ };

  var escolha = ler();
  var carregado = null;
  var painel = null;
  var origemDoFoco = null;

  function ler() {
    var m = document.cookie.match(/(?:^|;\s*)fsl_cookies=v1\.m([01])\.e([01])(?:;|$)/);
    return m ? { medicao: m[1] === '1', emails: m[2] === '1' } : null;
  }

  function gravar(nova) {
    var valor = 'v1.m' + (nova.medicao ? 1 : 0) + '.e' + (nova.emails ? 1 : 0);
    document.cookie = COOKIE + '=' + valor + '; path=/; max-age=' + VALIDADE + '; samesite=lax; secure' + DOMINIO;
  }

  function apagar(padrao) {
    document.cookie.split(';').forEach(function (parte) {
      var nome = parte.split('=')[0].trim();
      if (!padrao.test(nome)) return;
      var fim = '=; path=/; max-age=0';
      document.cookie = nome + fim;
      document.cookie = nome + fim + DOMINIO;
    });
  }

  function apagarRecusados() {
    Object.keys(COOKIES).forEach(function (tipo) {
      if (!escolha[tipo]) apagar(COOKIES[tipo]);
    });
  }

  function carregar() {
    if (carregado || !GTM || (!escolha.medicao && !escolha.emails)) return;
    carregado = { medicao: escolha.medicao, emails: escolha.emails };
    var camada = window.dataLayer = window.dataLayer || [];
    function gtag() { camada.push(arguments); }
    gtag('consent', 'default', {
      analytics_storage: escolha.medicao ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    var bloqueados = [];
    if (!escolha.medicao) {
      window['ga-disable-' + GA4] = true;
      bloqueados.push('googtag', 'gaawe');
    }
    if (!escolha.emails) bloqueados.push('html');
    camada.push({ 'gtm.blocklist': bloqueados });
    camada.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(GTM);
    document.head.appendChild(tag);
  }

  function decidir(nova) {
    var primeira = !escolha;
    escolha = nova;
    gravar(nova);
    apagarRecusados();
    fechar();
    if (carregado && (carregado.medicao !== nova.medicao || carregado.emails !== nova.emails)) {
      location.reload();
      return;
    }
    if (primeira && window.dataLayer) window.dataLayer.length = 0;
    carregar();
    document.dispatchEvent(new CustomEvent('fsl:privacidade'));
  }

  function fechar() {
    if (!painel) return;
    painel.remove();
    painel = null;
    if (origemDoFoco) origemDoFoco.focus();
    origemDoFoco = null;
  }

  function opcao(tipo, titulo, texto) {
    var fixo = tipo === 'necessarios';
    var marcado = fixo || (escolha && escolha[tipo]);
    return '<label class="pv-opcao"><input type="checkbox" data-tipo="' + tipo + '"' + (marcado ? ' checked' : '') + (fixo ? ' disabled' : '') + '>' +
      '<span><strong>' + titulo + '</strong>' + texto + '</span></label>';
  }

  function abrir(detalhes) {
    if (painel) painel.remove();
    painel = document.createElement('section');
    painel.className = 'pv';
    painel.setAttribute('aria-labelledby', 'pvTitulo');
    painel.innerHTML =
      '<div class="pv-texto"><h2 id="pvTitulo" tabindex="-1">Você aceita os cookies?</h2>' +
      '<p>Usamos cookies para entender como as pessoas chegam e o que elas leem aqui. Você pode mudar a escolha depois, no fim da página. <a href="' + POLITICA + '">Política de Privacidade</a></p></div>' +
      (detalhes ? '<div class="pv-opcoes">' +
        opcao('necessarios', 'Necessários', 'Guardam esta escolha e protegem os formulários contra robôs. Ficam sempre ligados.') +
        opcao('medicao', 'Medição', 'Google Analytics e o cookie que registra de onde veio sua primeira visita.') +
        opcao('emails', 'E-mails', 'Brevo, a ferramenta dos nossos e-mails, registra as páginas visitadas no site.') + '</div>' : '') +
      '<div class="pv-botoes"><button type="button" data-acao="recusar">Recusar</button>' +
      (detalhes ? '<button type="button" data-acao="salvar">Salvar escolha</button>' : '<button type="button" data-acao="escolher">Escolher</button>') +
      '<button type="button" data-acao="aceitar">Aceitar</button></div>';
    painel.addEventListener('click', aoClicar);
    document.body.appendChild(painel);
    if (detalhes) document.getElementById('pvTitulo').focus({ preventScroll: true });
  }

  function aoClicar(evento) {
    var botao = evento.target.closest('button[data-acao]');
    if (!botao) return;
    var acao = botao.dataset.acao;
    if (acao === 'aceitar') decidir({ medicao: true, emails: true });
    if (acao === 'recusar') decidir({ medicao: false, emails: false });
    if (acao === 'escolher') abrir(true);
    if (acao === 'salvar') {
      decidir({
        medicao: painel.querySelector('[data-tipo="medicao"]').checked,
        emails: painel.querySelector('[data-tipo="emails"]').checked
      });
    }
  }

  function comEstilo(depois) {
    if (document.getElementById('pvEstilo')) return depois();
    var link = document.createElement('link');
    link.id = 'pvEstilo';
    link.rel = 'stylesheet';
    link.href = ESTILO;
    link.onload = link.onerror = depois;
    document.head.appendChild(link);
  }

  window.fslPrivacidade = {
    permite: function (tipo) { return !!(escolha && escolha[tipo]); }
  };

  document.addEventListener('click', function (evento) {
    var link = evento.target.closest('[data-abrir-cookies]');
    if (!link) return;
    evento.preventDefault();
    comEstilo(function () {
      origemDoFoco = link;
      abrir(true);
    });
  });

  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && painel && escolha) fechar();
  });

  if (escolha) {
    apagarRecusados();
    carregar();
  } else {
    comEstilo(function () { if (!escolha && !painel) abrir(false); });
  }
})();
