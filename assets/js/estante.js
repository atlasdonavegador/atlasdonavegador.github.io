/* Estante do Atlas: os livros saem da prateleira conforme o mouse ou o dedo passa por eles.
   Mouse: passar por cima escolhe, clicar vai ao livro.
   Dedo: deslizar para os lados escolhe (o livro fica para fora); um toque direto vai ao livro.
   Deslizar para cima ou para baixo continua rolando a página (touch-action: pan-y no CSS). */
(function () {
  'use strict';
  var movel = document.querySelector('.movel');
  if (!movel) return;
  var calmo = document.documentElement.classList.contains('movimento-calmo');
  var placa = document.querySelector('.placa');
  var convite = placa ? placa.innerHTML : '';
  var livros = [], escolhido = null, quadro = 0, x = 0, y = 0, forca = 1;
  var toque = null, arrastou = false, mexeu = false;

  /* medidas sem os livros mexidos: o layout não muda com transform */
  function medir() {
    livros = Array.prototype.map.call(movel.querySelectorAll('.lombada'), function (a) {
      var li = a.parentNode;
      return { a: a, meio: li.offsetLeft + li.offsetWidth / 2, larg: li.offsetWidth, fila: li.parentNode.offsetTop, fim: li.parentNode.offsetTop + li.parentNode.offsetHeight };
    });
  }

  function mostrar(l) {
    if (l === escolhido) return;
    if (escolhido) escolhido.a.classList.remove('escolhida');
    escolhido = l;
    if (l) l.a.classList.add('escolhida');
    if (!placa) return;
    if (l) {
      placa.textContent = '';
      var b = document.createElement('b');
      b.textContent = l.a.getAttribute('data-titulo');
      placa.appendChild(b);
      placa.appendChild(document.createTextNode(l.a.getAttribute('data-autor')));
    } else placa.innerHTML = convite;
  }

  /* px, py: posição dentro do móvel. Quanto mais perto do dedo, mais o livro sai; os vizinhos abrem espaço. */
  function passar(px, py, f) {
    var fila = null, perto = null, d = 1e9;
    livros.forEach(function (l) { if (fila === null || (py >= l.fila && l.fila > fila)) fila = l.fila; });
    livros.forEach(function (l) {
      if (l.fila === fila && Math.abs(px - l.meio) - l.larg / 2 < d) { d = Math.abs(px - l.meio) - l.larg / 2; perto = l; }
    });
    mostrar(perto);
    if (calmo) return;
    livros.forEach(function (l) {
      var s = 0, e = 0;
      if (l === perto) s = 1;
      else if (l.fila === fila) {
        var v = (l.meio - px) / (l.larg * 2.6);
        if (Math.abs(v) < 1) { e = (v < 0 ? -1 : 1) * (1 - Math.abs(v)); s = Math.abs(e) * .3; }
      }
      l.a.style.setProperty('--sai', (s * f).toFixed(3));
      l.a.style.setProperty('--abre', (e * f).toFixed(3));
    });
  }

  function guardar() {
    cancelAnimationFrame(quadro); quadro = 0;
    mostrar(null);
    livros.forEach(function (l) { l.a.style.removeProperty('--sai'); l.a.style.removeProperty('--abre'); });
  }

  function seguir(ev) {
    var r = movel.getBoundingClientRect();
    x = ev.clientX - r.left - movel.clientLeft; y = ev.clientY - r.top - movel.clientTop;
    mexeu = true;
    if (!quadro) quadro = requestAnimationFrame(function () { quadro = 0; passar(x, y, forca); });
  }

  movel.addEventListener('pointerenter', function (ev) { medir(); if (ev.pointerType === 'mouse') seguir(ev); });
  movel.addEventListener('pointerdown', function (ev) {
    arrastou = false;
    if (ev.pointerType === 'mouse') return;
    medir();
    toque = { id: ev.pointerId, x: ev.clientX };
    seguir(ev);
  });
  movel.addEventListener('pointermove', function (ev) {
    if (ev.pointerType === 'mouse') return seguir(ev);
    if (!toque || toque.id !== ev.pointerId) return;
    if (Math.abs(ev.clientX - toque.x) > 10) arrastou = true;
    seguir(ev);
  });
  movel.addEventListener('pointerup', function (ev) { if (ev.pointerType !== 'mouse') toque = null; });
  movel.addEventListener('pointercancel', function () { toque = null; guardar(); });   /* virou rolagem da página */
  movel.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') guardar(); });
  document.addEventListener('pointerdown', function (ev) { if (!movel.contains(ev.target)) guardar(); });
  movel.addEventListener('dragstart', function (ev) { ev.preventDefault(); });

  movel.addEventListener('click', function (ev) {
    if (arrastou) { arrastou = false; ev.preventDefault(); return; }
    var a = ev.target.closest ? ev.target.closest('.lombada') : null;
    /* clique de verdade na fresta entre dois livros: vale o que está para fora */
    if (ev.isTrusted && ev.detail && escolhido && a !== escolhido.a) { ev.preventDefault(); escolhido.a.click(); }
  });

  /* teclado */
  movel.addEventListener('focusin', function (ev) {
    if (!ev.target.matches || !ev.target.matches('.lombada:focus-visible')) return;
    medir();
    livros.forEach(function (l) { if (l.a === ev.target) passar(l.meio, l.fila + 1, forca); });
  });
  movel.addEventListener('focusout', function () { if (!toque && !mexeu) guardar(); });
  window.addEventListener('resize', function () { guardar(); medir(); });

  medir();
  /* convite: uma vez, uma onda passa pelos livros, para a pessoa perceber que eles se movem */
  if (!calmo && 'IntersectionObserver' in window) {
    var o = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      o.disconnect();
      setTimeout(function () {
        var t0 = null, primeira = livros[0].fila;
        var larg = movel.clientWidth;
        requestAnimationFrame(function onda(t) {
          if (mexeu) return;
          if (t0 === null) t0 = t;
          var k = (t - t0) / 1500;
          if (k >= 1) return guardar();
          passar(k * larg, primeira + 1, .6);
          requestAnimationFrame(onda);
        });
      }, 1300);
    }, { threshold: .55 });
    o.observe(movel);
  }
})();
