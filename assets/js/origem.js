(function () {
  function registrar() {
    try {
      var NOME = 'fsl_origem';
      var CAMPO = /^[a-z0-9._\/-]{0,60}$/;
      var FORMATO = /^v1(\|[a-z0-9._\/-]{0,60}){4}\|\d{4}-\d{2}-\d{2}$/;
      var FSL = /(^|\.)firststeplab\.com\.br$/;

      function limpar(valor) {
        var texto = String(valor || '').trim().toLowerCase().replace(/[\s+]+/g, '-');
        return texto.length <= 60 && CAMPO.test(texto) ? texto : '';
      }

      function lerCookie() {
        var m = document.cookie.match(/(?:^|;\s*)fsl_origem=([^;]*)/);
        if (!m) return null;
        var valor;
        try { valor = decodeURIComponent(m[1]); } catch (e) { return null; }
        return FORMATO.test(valor) ? valor : null;
      }

      function hoje() {
        var d = new Date(Date.now() - 3 * 60 * 60 * 1000);
        return d.toISOString().slice(0, 10);
      }

      var valor = lerCookie();
      if (!valor) {
        var q = new URLSearchParams(location.search);
        var fonte = limpar(q.get('utm_source'));
        var host = '';
        try { host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ''; } catch (e) { host = ''; }
        var interno = FSL.test(host);
        if (fonte || !interno) {
          valor = ['v1', fonte || limpar(host), limpar(q.get('utm_medium')), limpar(q.get('utm_campaign')), limpar(location.pathname), hoje()].join('|');
          var dominio = FSL.test(location.hostname) ? '; domain=.firststeplab.com.br' : '';
          document.cookie = NOME + '=' + encodeURIComponent(valor) + '; path=/; max-age=7776000; samesite=lax; secure' + dominio;
        }
      }

      if (!valor) return;
      var links = document.querySelectorAll('a[href*="hub.firststeplab.com.br/cadastro-empresa"]');
      for (var i = 0; i < links.length; i++) {
        try {
          var url = new URL(links[i].href);
          if (!url.searchParams.has('fsl_o')) {
            url.searchParams.set('fsl_o', valor);
            links[i].href = url.toString();
          }
        } catch (e) {}
      }
    } catch (e) {}
  }

  function seAutorizado() {
    if (window.fslPrivacidade && window.fslPrivacidade.permite('medicao')) registrar();
  }

  seAutorizado();
  document.addEventListener('fsl:privacidade', seAutorizado);
})();
