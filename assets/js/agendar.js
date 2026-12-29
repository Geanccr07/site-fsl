(function () {
  var area = document.querySelector('[data-calendly]');
  if (!area) return;
  var botao = area.querySelector('button');
  var falha = area.querySelector('[role="alert"]');

  botao.addEventListener('click', function () {
    botao.disabled = true;
    falha.hidden = true;
    var script = document.createElement('script');
    script.src = 'https://assets.calendly.com/assets/external/widget.js';
    script.onload = function () {
      var agenda = document.createElement('div');
      agenda.className = 'agenda-quadro';
      area.replaceChildren(agenda);
      window.Calendly.initInlineWidget({ url: area.dataset.calendly, parentElement: agenda });
    };
    script.onerror = function () {
      script.remove();
      botao.disabled = false;
      falha.hidden = false;
    };
    document.head.appendChild(script);
  });
})();
