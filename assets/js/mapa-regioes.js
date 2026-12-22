/* Mapa por regiões (página inicial e página Histórias).
   No mundo inteiro aparecem os selos das regiões (com o número de histórias).
   Um toque num selo (ou num botão de região, no celular) leva a câmera até a região
   e numera os pontos. Se a página tem .regiao-painel, ele abre com as histórias de lá.
   "Mundo inteiro" ou Esc voltam.
   Avisa a página com o evento "atlas:regiao" (detail.regiao = id ou null, detail.nome);
   a página pede para voltar ao mundo com o evento "atlas:fechar-regiao" no [data-mundo]. */
(function () {
  'use strict';

  function iniciar() {
    var mundo = document.querySelector('[data-mundo]');
    if (!mundo) return;
    var tela = mundo.querySelector('.mundo__tela');
    var voltar = mundo.querySelector('.mundo__voltar');
    var painel = document.querySelector('.regiao-painel');
    var lista = painel ? painel.querySelector('.regiao-painel__lista') : null;
    var selos = mundo.querySelectorAll('.selo-regiao');
    var botoes = document.querySelectorAll('.regioes__item');
    var pontos = Array.prototype.slice.call(mundo.querySelectorAll('.ponto'));
    var aberta = null, espera;

    function caixa(nome) {
      var selo = mundo.querySelector('.selo-regiao[data-regiao="' + nome + '"]');
      return selo.getAttribute('data-caixa').split(' ').map(parseFloat);
    }
    function nomeDa(nome) {
      return mundo.querySelector('.selo-regiao[data-regiao="' + nome + '"] .selo-regiao__nome').textContent;
    }
    function celular() { return window.matchMedia('(max-width: 760px)').matches; }

    /* a câmera: enquadra a região (ou o mundo) no espaço livre do quadro */
    function mirar() {
      var cw = mundo.clientWidth, ch = mundo.clientHeight;
      var tw = tela.offsetWidth, th = tela.offsetHeight;
      if (!cw || !tw) return;
      var livre = cw, z, cx, cy;
      if (aberta) {
        if (!celular() && painel && !painel.hidden) livre = cw - painel.offsetWidth - 28;
        var b = caixa(aberta);
        z = Math.min(livre / ((b[2] - b[0]) * tw), ch / ((b[3] - b[1]) * th)) * 0.9;
        z = Math.max(1, Math.min(5, z));
        cx = (b[0] + b[2]) / 2; cy = (b[1] + b[3]) / 2;
      } else {
        z = celular() ? 1.3 : 1;                 // no celular o mundo fica um pouco maior; todas as regiões cabem
        cx = celular() ? 0.47 : 0.5; cy = 0.5;
      }
      var tx = livre / 2 - z * cx * tw;
      var ty = ch / 2 - z * cy * th;
      tx = z * tw > cw ? Math.min(0, Math.max(cw - z * tw, tx)) : (cw - z * tw) / 2;
      ty = z * th > ch ? Math.min(0, Math.max(ch - z * th, ty)) : (ch - z * th) / 2;
      tela.style.setProperty('--z', z);
      tela.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0) scale(' + z.toFixed(3) + ')';
    }

    function marcar(i, sim) {
      var p = pontos.filter(function (x) { return x.getAttribute('data-n') === String(i); })[0];
      if (p) p.classList.toggle('ativo', sim);
      var a = lista.querySelector('a[data-n="' + i + '"]');
      if (a) a.classList.toggle('ativo', sim);
    }

    function abrir(nome) {
      aberta = nome;
      mundo.setAttribute('data-regiao', nome);
      if (lista) lista.innerHTML = '';
      var n = 0;
      pontos.forEach(function (p) {
        var dentro = p.getAttribute('data-regiao') === nome;
        p.classList.toggle('na-regiao', dentro);
        p.classList.remove('ativo');
        p.removeAttribute('data-n');
        if (!dentro) return;
        n++;
        p.setAttribute('data-n', n);
        if (!lista) return;
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = p.getAttribute('href');
        if (p.target) { a.target = p.target; a.rel = 'noopener'; }
        a.setAttribute('data-n', n);
        if (p.classList.contains('ponto--destaque')) a.className = 'destaque-rota';
        a.innerHTML = '<span class="regiao-painel__n"></span><span><span class="regiao-painel__nome"></span>' +
          '<span class="regiao-painel__gancho"></span><span class="regiao-painel__tipo"></span></span>';
        a.querySelector('.regiao-painel__n').textContent = n;
        a.querySelector('.regiao-painel__nome').textContent = p.querySelector('.ponto__nome').textContent;
        a.querySelector('.regiao-painel__gancho').textContent = p.getAttribute('data-gancho');
        a.querySelector('.regiao-painel__tipo').textContent = p.getAttribute('data-tipo') + ' →';
        (function (k) {
          a.addEventListener('mouseenter', function () { marcar(k, true); });
          a.addEventListener('mouseleave', function () { marcar(k, false); });
          a.addEventListener('focus', function () { marcar(k, true); });
          a.addEventListener('blur', function () { marcar(k, false); });
          p.onmouseenter = function () { marcar(k, true); };
          p.onmouseleave = function () { marcar(k, false); };
        })(n);
        li.appendChild(a);
        lista.appendChild(li);
      });
      if (painel) {
        painel.querySelector('.regiao-painel__titulo').textContent = nomeDa(nome);
        painel.querySelector('.regiao-painel__conta').textContent = n === 1 ? '1 história' : n + ' histórias';
        painel.hidden = false;
      }
      voltar.hidden = false;
      botoes.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-regiao') === nome)); });
      mirar();
      avisar(nome);
    }

    function fechar() {
      aberta = null;
      mundo.removeAttribute('data-regiao');
      pontos.forEach(function (p) { p.classList.remove('na-regiao', 'ativo'); p.removeAttribute('data-n'); });
      if (painel) painel.hidden = true;
      voltar.hidden = true;
      botoes.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      mirar();
      avisar(null);
    }

    function avisar(nome) {
      mundo.dispatchEvent(new CustomEvent('atlas:regiao', { bubbles: true, detail: { regiao: nome, nome: nome ? nomeDa(nome) : null } }));
    }

    function alternar(nome) { if (aberta === nome) fechar(); else abrir(nome); }

    selos.forEach(function (s) { s.addEventListener('click', function () { abrir(s.getAttribute('data-regiao')); }); });
    botoes.forEach(function (b) {
      b.addEventListener('click', function () {
        alternar(b.getAttribute('data-regiao'));
        // no celular, deixa à vista os botões, o mapa e o começo da lista
        b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        if (aberta) {
          var topo = b.parentNode.getBoundingClientRect().top + window.pageYOffset - 76;
          var calmo = document.documentElement.classList.contains('movimento-calmo');
          window.scrollTo({ top: topo, behavior: calmo ? 'auto' : 'smooth' });
        }
      });
    });
    voltar.addEventListener('click', fechar);
    mundo.addEventListener('atlas:fechar-regiao', function () { if (aberta) fechar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberta) fechar(); });
    window.addEventListener('resize', function () { clearTimeout(espera); espera = setTimeout(mirar, 60); });
    mirar();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
