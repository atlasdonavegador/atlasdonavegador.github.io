/* Linha do tempo: a fileira de histórias, a régua dos séculos e a câmera do mapa andam juntas.
   Quem manda é a posição da fileira; a régua e as setas só levam a fileira até a história. */
(function () {
  'use strict';
  function iniciar() {
    var sec = document.querySelector('[data-linha]');
    if (!sec) return;
    var fila = sec.querySelector('.lt__fila'), cartas = Array.prototype.slice.call(fila.children);
    var regua = sec.querySelector('.lt__regua input'), pontos = sec.querySelectorAll('.lt__ponto');
    var quadro = sec.querySelector('.lt__mapa'), tela = sec.querySelector('.lt__tela');
    var anoEl = sec.querySelector('.lt__ano'), secEl = sec.querySelector('.lt__seculo');
    var faixas = [];   /* a que século (faixa da régua) cada história pertence */
    sec.querySelectorAll('.lt__seculos span').forEach(function (s) { for (var k = parseInt(s.style.gridColumn.replace(/\D+/g, ''), 10) || 1; k > 0; k--) faixas.push(s); });
    var atual = -1, na_tela = parseInt(anoEl.textContent, 10), raf = 0, pedido = 0;

    function numerais() { sec.querySelectorAll('.lt__seculos span').forEach(function (s) { s.classList.toggle('aperta', s.scrollWidth > s.clientWidth + 1); }); }
    function mirar() {
      var cw = quadro.clientWidth, ch = quadro.clientHeight, tw = tela.offsetWidth, th = tela.offsetHeight, p = pontos[atual];
      if (!cw || !p) return;
      var estreito = cw < 700, z = Math.max(estreito ? 3.2 : 2.3, ch / th);
      var x = parseFloat(p.style.getPropertyValue('--x')) / 100, y = parseFloat(p.style.getPropertyValue('--y')) / 100;
      /* perto da borda do mundo, aproxima mais, para o nome do lugar não ficar embaixo do ano */
      z = Math.max(z, estreito ? 88 / (y * th) : 470 / (x * tw));
      /* o lugar fica fora do ano: à direita no computador, embaixo no celular */
      var tx = Math.min(0, Math.max(cw - z * tw, cw * (estreito ? .5 : .62) - z * x * tw));
      var ty = Math.min(0, Math.max(ch - z * th, ch * (estreito ? .62 : .48) - z * y * th));
      tela.style.setProperty('--z', z);
      tela.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0) scale(' + z.toFixed(3) + ')';
    }
    function contar(ate) {   /* os anos passam até o ano da história (sem ponto de milhar) */
      cancelAnimationFrame(raf);
      var de = na_tela, t0 = null;
      if (de === ate) { na_tela = ate; anoEl.textContent = ate; return; }
      raf = requestAnimationFrame(function passo(t) {
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / 600);
        na_tela = Math.round(de + (ate - de) * (1 - Math.pow(1 - p, 3)));
        anoEl.textContent = na_tela;
        if (p < 1) raf = requestAnimationFrame(passo);
      });
    }
    function mostrar(i) {
      if (i === atual) return;
      var c = cartas[i];
      if (atual >= 0) { cartas[atual].classList.remove('ativa'); pontos[atual].classList.remove('ativo'); faixas[atual].classList.remove('ativo'); }
      atual = i;
      c.classList.add('ativa'); pontos[i].classList.add('ativo'); faixas[i].classList.add('ativo');
      regua.value = i;
      regua.setAttribute('aria-valuetext', c.getAttribute('data-ano') + ', ' + c.getAttribute('data-lugar'));
      secEl.textContent = c.getAttribute('data-seculo');
      contar(parseInt(c.getAttribute('data-ano'), 10));
      mirar();
    }
    function passo() { return cartas.length > 1 ? cartas[1].offsetLeft - cartas[0].offsetLeft : 1; }
    function ler() { pedido = 0; mostrar(Math.min(cartas.length - 1, Math.max(0, Math.round(fila.scrollLeft / passo())))); }

    fila.addEventListener('scroll', function () { if (!pedido) pedido = requestAnimationFrame(ler); }, { passive: true });
    regua.addEventListener('input', function () { fila.scrollTo({ left: regua.value * passo(), behavior: 'instant' }); });
    /* quem chega a uma carta pelo teclado vê a história dela no mapa */
    cartas.forEach(function (c, i) { c.addEventListener('focus', function () { if (c.matches(':focus-visible')) fila.scrollTo({ left: i * passo(), behavior: 'instant' }); }); });
    window.addEventListener('resize', function () { fila.scrollTo({ left: atual * passo(), behavior: 'instant' }); mirar(); numerais(); });
    ler(); numerais();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(numerais);
    requestAnimationFrame(function () { requestAnimationFrame(function () { sec.classList.add('lt--pronta'); }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
