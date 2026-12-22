/* Página Histórias: a faixa das séries mostra a série ali mesmo (as cartas das séries levam à página de cada série).
   "Todas as séries" mostra uma carta por série; uma série mostra 3 episódios e, se houver mais,
   o botão "Ver mais episódios" leva à página da série. A escolha fica no endereço (?serie=guerras). */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    var botoes = [].slice.call(document.querySelectorAll('.faixa-series__item[data-serie]'));
    var todas = document.querySelector('[data-vista="todas"]');
    var vistas = [].slice.call(document.querySelectorAll('.serie-vista'));
    var alvo = document.getElementById('series');
    if (!botoes.length || !todas || !alvo) return;
    var calmo = document.documentElement.classList.contains('movimento-calmo');
    var ids = botoes.map(function (b) { return b.getAttribute('data-serie'); });

    function mostrar(id, rolar) {
      if (ids.indexOf(id) < 0) id = 'todas';
      todas.hidden = id !== 'todas';
      vistas.forEach(function (v) { v.hidden = v.getAttribute('data-serie') !== id; });
      botoes.forEach(function (b) {
        var ativo = b.getAttribute('data-serie') === id;
        b.setAttribute('aria-pressed', ativo ? 'true' : 'false');
        if (ativo) { var f = b.parentNode; if (f.scrollWidth > f.clientWidth) f.scrollTo({ left: b.offsetLeft - f.offsetLeft - 24, behavior: calmo ? 'auto' : 'smooth' }); }
      });
      var url = location.pathname + (id === 'todas' ? '' : '?serie=' + id) + '#series';
      history.replaceState(null, '', url);
      if (rolar) {
        var cab = document.querySelector('.cabecalho'), faixa = document.querySelector('.faixa-series');
        var topo = alvo.getBoundingClientRect().top + window.pageYOffset - (cab ? cab.offsetHeight : 0) - (faixa ? faixa.offsetHeight : 0) + 1;
        if (Math.abs(window.pageYOffset - topo) > 4) window.scrollTo({ top: topo, behavior: calmo ? 'auto' : 'smooth' });
      }
    }

    botoes.forEach(function (b) {
      b.addEventListener('click', function () { mostrar(b.getAttribute('data-serie'), true); });
    });

    var q = /[?&]serie=([a-z-]+)/.exec(location.search);
    if (q) mostrar(q[1], false);
  });
})();
