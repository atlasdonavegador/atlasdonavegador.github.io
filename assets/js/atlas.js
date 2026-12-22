/* ATLAS DO NAVEGADOR — comportamentos comuns do Design System
   Ao rolar: surgir em cascata, palavras, paralaxe, abertura que troca o texto,
   linhas de rumo, régua de leitura.
   Peças: fita que desenrola, selo que bate, contador, luz de vela, vídeo leve.

   Nível de movimento: o <head> de cada página marca o <html> com .js e com
   .movimento-total ou .movimento-calmo (pedido do aparelho, ou ?movimento=). */
(function () {
  'use strict';
  var raiz = document.documentElement;
  if (!/\bjs\b/.test(raiz.className)) raiz.className += ' js';
  if (!/movimento-(total|calmo)/.test(raiz.className)) {
    raiz.className += window.matchMedia('(prefers-reduced-motion: reduce)').matches ? ' movimento-calmo' : ' movimento-total';
  }
  var calmo = raiz.classList.contains('movimento-calmo');

  /* ---------- Surgir ao rolar (uma vez só) */
  var SELETOR = '[data-surge], .revela, [data-palavras], .fita[data-anim], .selo[data-anim], [data-contar], .rumos';
  var obs = 'IntersectionObserver' in window ? new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (!e.isIntersecting) return;
      if (rapido()) e.target.classList.add('ja');
      revelar(e.target);
      obs.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px 0px 0px', threshold: 0 }) : null;

  /* velocidade da rolagem: quem passa o dedo depressa não espera letra nenhuma */
  var yAntes = 0, tAntes = 0, veloz = 0;
  window.addEventListener('scroll', function () {
    var t = performance.now(), y = window.scrollY, dt = t - tAntes;
    if (dt > 0) veloz = dt > 200 ? 0 : Math.abs(y - yAntes) / dt;
    yAntes = y; tAntes = t;
  }, { passive: true });
  function rapido() { return veloz > 2.2 && performance.now() - tAntes < 150; }   /* px por milissegundo */

  function revelar(el) {
    if (el._revelado) return;
    el._revelado = true;
    var atraso = el.classList.contains('ja') ? 0 : Math.min(350, parseInt(el.getAttribute('data-atraso') || '0', 10));   /* nada espera mais que isso */
    var surge = el.matches('[data-surge], .revela');
    var atraso0 = atraso;
    if (surge && atraso) { el.style.setProperty('--atraso', atraso + 'ms'); atraso = 0; }
    if (el.hasAttribute('data-palavras')) { el.style.setProperty('--atraso', atraso + 'ms'); atraso = 0; }
    setTimeout(function () {
      el.classList.add('visivel');
      if (el.hasAttribute('data-contar')) contar(el);
      if (surge) {
        var i = parseFloat(getComputedStyle(el).getPropertyValue('--i')) || 0;
        setTimeout(function () { el.classList.add('assentou'); }, 700 + i * 50 + atraso0);
      }
    }, atraso);
  }

  function observar(base) {
    base = base || document;
    preparar(base);
    base.querySelectorAll(SELETOR).forEach(function (el) {
      if (el.classList.contains('visivel') || el.hasAttribute('data-mostra')) return;
      if (obs) obs.observe(el); else el.classList.add('visivel');
    });
  }

  /* ---------- Preparar: cascata, palavras, rumos */
  function preparar(base) {
    // Cascata: os filhos surgem um depois do outro
    base.querySelectorAll('[data-cascata]').forEach(function (grupo) {
      var tipo = grupo.getAttribute('data-cascata') || '';
      Array.prototype.forEach.call(grupo.children, function (filho, i) {
        if (!filho.hasAttribute('data-surge')) filho.setAttribute('data-surge', tipo);
        filho.style.setProperty('--i', i);
      });
    });
    // Palavras: cada palavra vira um <span>, sem perder negrito e destaques
    base.querySelectorAll('[data-palavras]').forEach(function (el) {
      if (el._palavras) return;
      el._palavras = true;
      var n = 0;
      (function passar(no) {
        Array.prototype.slice.call(no.childNodes).forEach(function (filho) {
          if (filho.nodeType === 3) {
            var partes = filho.textContent.split(/(\s+)/);
            var frag = document.createDocumentFragment();
            partes.forEach(function (p, k) {
              if (!p) return;
              // pontuação colada a um destaque anterior não pode cair sozinha na linha de baixo
              if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
              var s = document.createElement('span');
              s.className = 'palavra'; s.textContent = p; s.style.setProperty('--i', n++);
              var antes = filho.previousSibling;
              if (k === 0 && antes && antes.nodeType === 1) {
                // pontuação colada a um destaque não pode cair sozinha na linha de baixo
                var junto = document.createElement('span');
                junto.style.whiteSpace = 'nowrap';
                no.insertBefore(junto, antes);
                junto.appendChild(antes); junto.appendChild(s);
                return;
              }
              frag.appendChild(s);
            });
            no.replaceChild(frag, filho);
          } else if (filho.nodeType === 1) passar(filho);
        });
      })(el);
    });
    base.querySelectorAll('[data-rumos]').forEach(rumos);
  }

  /* ---------- Linhas de rumo: rosa de 32 ventos, como nas cartas portulanas */
  function rumos(sec) {
    if (sec.querySelector(':scope > .rumos')) return;
    var cx = parseFloat(sec.getAttribute('data-rumos-x') || '82'), cy = parseFloat(sec.getAttribute('data-rumos-y') || '30');
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'rumos'); svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none');
    for (var k = 0; k < 32; k++) {
      var a = k * Math.PI / 16, l = document.createElementNS(ns, 'line');
      l.setAttribute('x1', cx); l.setAttribute('y1', cy);
      l.setAttribute('x2', (cx + Math.cos(a) * 160).toFixed(2)); l.setAttribute('y2', (cy + Math.sin(a) * 160).toFixed(2));
      l.setAttribute('pathLength', '1');
      l.setAttribute('class', k % 4 === 0 ? 'r-vento' : (k % 2 === 0 ? 'r-meio' : 'r-quarta'));
      l.style.setProperty('--i', k % 8);
      svg.appendChild(l);
    }
    sec.insertBefore(svg, sec.firstChild);
  }

  /* ---------- Contador: sobe até o número dito na narração, no formato brasileiro */
  function contar(el, alvo, duracao) {
    alvo = alvo != null ? alvo : parseFloat(el.getAttribute('data-contar'));
    duracao = duracao || parseInt(el.getAttribute('data-duracao') || '1000', 10);
    var casas = parseInt(el.getAttribute('data-casas') || '0', 10);
    var fmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
    var t0 = null;
    cancelAnimationFrame(el._raf);
    function passo(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / duracao);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt.format(alvo * e);
      if (p < 1) el._raf = requestAnimationFrame(passo);
    }
    el._raf = requestAnimationFrame(passo);
  }

  /* ---------- Rolagem: paralaxe, gravura viva, régua de leitura (um rAF só) */
  var aoRolar = [];
  var pedido = false;
  function agendar() {
    if (pedido) return;
    pedido = true;
    requestAnimationFrame(function () { pedido = false; aoRolar.forEach(function (f) { f(); }); });
  }
  window.addEventListener('scroll', agendar, { passive: true });
  window.addEventListener('resize', agendar);

  function paralaxe() {
    if (calmo) return;
    var els = document.querySelectorAll('[data-paralaxe]');
    if (!els.length) return;
    aoRolar.push(function () {
      var h = window.innerHeight;
      els.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > h + 200) return;
        var f = parseFloat(el.getAttribute('data-paralaxe')) || 0.1;
        var desvio = (r.top + r.height / 2 - h / 2) * -f;
        el.style.setProperty('--py', desvio.toFixed(1) + 'px');
      });
    });
  }

  function leitura() {
    var alvo = document.querySelector('[data-leitura]');
    var cab = document.querySelector('.cabecalho');
    if (!alvo || !cab) return;
    var regua = document.createElement('div');
    regua.className = 'leitura'; regua.setAttribute('aria-hidden', 'true');
    regua.innerHTML = '<span></span>';
    cab.appendChild(regua);
    aoRolar.push(function () {
      var r = alvo.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
      regua.style.setProperty('--lido', p.toFixed(4));
    });
  }

  /* ---------- Abertura que muda com a rolagem: a gravura fica, o texto troca
     <section data-abertura> com palco fixo; [data-sai] desfoca e sobe no seu
     momento, [data-entra] aparece, [data-mostra] liga (fita) quando chega a hora,
     [data-faixa="a b"] fica .ativo só entre a e b (os destaques do mapa da página inicial). */
  function abertura(sec) {
    var sai = sec.querySelectorAll('[data-sai]'), entra = sec.querySelectorAll('[data-entra]'), mostra = sec.querySelectorAll('[data-mostra]');
    var faixa = sec.querySelectorAll('[data-faixa]');   /* "a b": ativo enquanto a ≤ p < b */
    function progresso() {
      var r = sec.getBoundingClientRect();
      var total = sec.offsetHeight - window.innerHeight;
      return total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
    }
    function janela(p, a) { return Math.min(1, Math.max(0, (p - a) / 0.14)); }
    function etapas() {
      var p = progresso();
      sec.style.setProperty('--p', p.toFixed(4));
      sai.forEach(function (el) {
        var t = janela(p, parseFloat(el.getAttribute('data-sai')));
        el.style.opacity = (1 - t).toFixed(3);
        el.style.filter = t > 0 ? 'blur(' + (t * 6).toFixed(1) + 'px)' : '';
        el.style.transform = calmo || !t ? '' : 'translate3d(0,' + (-t * 46).toFixed(1) + 'px,0)';
        el.style.visibility = t >= 1 ? 'hidden' : '';
      });
      entra.forEach(function (el) {
        var t = janela(p, parseFloat(el.getAttribute('data-entra')));
        el.style.opacity = t.toFixed(3);
        el.style.filter = t > 0 && t < 1 ? 'blur(' + ((1 - t) * 6).toFixed(1) + 'px)' : '';
        el.style.transform = calmo || t >= 1 ? '' : 'translate3d(0,' + ((1 - t) * 34).toFixed(1) + 'px,0)';
        el.style.visibility = t <= 0 ? 'hidden' : '';
      });
      mostra.forEach(function (el) {
        if (p >= parseFloat(el.getAttribute('data-mostra'))) revelar(el);
      });
      faixa.forEach(function (el) {
        var f = el.getAttribute('data-faixa').split(' ').map(parseFloat);
        var dentro = p >= f[0] && p < (f[1] === undefined || isNaN(f[1]) ? 2 : f[1]);
        if (dentro !== el.classList.contains('ativo')) {
          el.classList.toggle('ativo', dentro);
          sec.dispatchEvent(new CustomEvent('atlas:faixa', { detail: { el: el, ativo: dentro } }));
        }
      });
    }
    // a abertura já está na tela: surge ao carregar, sem esperar a rolagem
    sec.querySelectorAll('[data-surge], [data-palavras], .fita[data-anim]:not([data-mostra])').forEach(revelar);
    etapas();
    aoRolar.push(etapas);
  }

  /* ---------- Luz de vela: o brilho segue o cursor */
  function luz() {
    document.querySelectorAll('[data-luz]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------- Vídeo leve: o YouTube (sem cookies) só carrega quando a pessoa clica */
  function videos() {
    document.querySelectorAll('.video[data-yt]').forEach(function (v) {
      var b = v.querySelector('button');
      if (!b) return;
      b.addEventListener('click', function () {
        var f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + v.getAttribute('data-yt') + '?rel=0&playsinline=1';   /* sem autoplay: quem aperta o play é a pessoa (com autoplay o YouTube não conta a visualização) */
        f.title = v.getAttribute('data-titulo') || 'Vídeo do Atlas do Navegador';
        f.allow = 'encrypted-media; picture-in-picture; fullscreen';
        f.allowFullscreen = true;
        f.referrerPolicy = 'strict-origin-when-cross-origin';   /* o YouTube recusa o player sem a origem da página */
        v.innerHTML = '';
        v.appendChild(f);
      });
    });
  }

  /* ---------- Botões: num toque rápido o :active nem aparece; aqui ele fica apertado por um instante */
  function botoes() {
    document.addEventListener('pointerdown', function (ev) {
      var b = ev.target.closest && ev.target.closest('.botao');
      if (!b) return;
      b.classList.add('apertado');
      var t0 = Date.now();
      function solta() {
        ['pointerup', 'pointercancel'].forEach(function (n) { document.removeEventListener(n, solta); });
        setTimeout(function () { b.classList.remove('apertado'); }, Math.max(0, 200 - (Date.now() - t0)));
      }
      ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, solta); });
    });
  }

  window.Atlas = { observar: observar, revelar: revelar, contar: contar, calmo: calmo };
  /* ---------- Fileira de episódios: as setas passam um card por vez e somem se tudo cabe na tela */
  function fileiras() {
    document.querySelectorAll('[data-fileira]').forEach(function (f) {
      var caixa = f.closest('section'), setas = caixa && caixa.querySelector('.fileira__setas');
      if (!setas) return;
      var ant = setas.querySelector('[data-passo="-1"]'), prox = setas.querySelector('[data-passo="1"]');
      function estado() {
        var sobra = f.scrollWidth - f.clientWidth;
        setas.hidden = sobra < 4;
        ant.disabled = f.scrollLeft < 4;
        prox.disabled = f.scrollLeft > sobra - 4;
        f.classList.toggle('fileira--mais', !prox.disabled && sobra >= 4);
      }
      setas.addEventListener('click', function (e) {
        var b = e.target.closest('[data-passo]'); if (!b) return;
        var card = f.firstElementChild, passo = card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(f).columnGap || 0) : f.clientWidth;
        f.scrollBy({ left: passo * parseInt(b.getAttribute('data-passo'), 10), behavior: calmo ? 'auto' : 'smooth' });
      });
      f.addEventListener('scroll', function () { requestAnimationFrame(estado); }, { passive: true });
      /* arrastar com o mouse (no celular o dedo já arrasta); um arraste não conta como clique no card */
      var x0 = 0, s0 = 0, movido = false, preso = false;
      f.classList.add('fileira--arrasta');
      f.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        preso = true; movido = false; x0 = e.clientX; s0 = f.scrollLeft;
      });
      window.addEventListener('pointermove', function (e) {
        if (!preso) return;
        var dx = e.clientX - x0;
        if (!movido && Math.abs(dx) > 5) { movido = true; f.classList.add('fileira--arrastando'); }
        if (movido) { f.scrollLeft = s0 - dx; e.preventDefault(); }
      });
      window.addEventListener('pointerup', function () {
        if (!preso) return; preso = false;
        if (!movido) return;
        /* solta e encaixa no card mais próximo */
        var card = f.firstElementChild, passo = card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(f).columnGap || 0) : f.clientWidth;
        var alvo = Math.round(f.scrollLeft / passo) * passo;
        f.classList.remove('fileira--arrastando');
        f.scrollTo({ left: alvo, behavior: calmo ? 'auto' : 'smooth' });
        setTimeout(function () { movido = false; }, 0);
      });
      f.addEventListener('click', function (e) { if (movido) { e.preventDefault(); e.stopPropagation(); } }, true);
      f.addEventListener('dragstart', function (e) { e.preventDefault(); });
      window.addEventListener('resize', estado);
      estado();
    });
  }

  /* ---------- Pôster: o toque na folha abre a versão grande em tela cheia */
  function ampliar() {
    document.querySelectorAll('[data-ampliar]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (!window.HTMLDialogElement || e.ctrlKey || e.metaKey || e.shiftKey) return;   // sem suporte: o link abre a imagem
        e.preventDefault();
        var d = document.createElement('dialog'), b = document.createElement('button'), im = new Image();
        d.className = 'ampliado'; d.setAttribute('aria-label', 'Pôster ampliado');
        b.type = 'button'; b.className = 'botao ampliado__fechar'; b.textContent = 'Fechar';
        im.width = 1920; im.height = 2715; im.alt = a.querySelector('img').alt; im.src = a.href;
        d.appendChild(b); d.appendChild(im); document.body.appendChild(d);
        var antes = document.documentElement.style.overflow;
        document.documentElement.style.overflow = 'hidden';
        b.addEventListener('click', function () { d.close(); });
        d.addEventListener('close', function () { document.documentElement.style.overflow = antes; d.remove(); a.focus({ preventScroll: true }); });
        d.showModal();
        d.scrollLeft = (d.scrollWidth - d.clientWidth) / 2;
      });
    });
  }

  /* ---------- Copiar e-mail: para quem não tem programa de e-mail no aparelho */
  function copiar() {
    document.querySelectorAll('[data-copiar]').forEach(function (b) {
      var antes = b.textContent, t;
      function avisar(txt) { b.textContent = txt; b.classList.add('copiado'); clearTimeout(t); t = setTimeout(function () { b.textContent = antes; b.classList.remove('copiado'); }, 2200); }
      function selecionar() {   /* sem permissão para copiar: deixa o endereço selecionado */
        var r = document.createRange(); r.selectNodeContents(b.previousElementSibling);
        var s = getSelection(); s.removeAllRanges(); s.addRange(r); avisar('Selecionado');
      }
      b.addEventListener('click', function () {
        if (!navigator.clipboard) return selecionar();
        navigator.clipboard.writeText(b.getAttribute('data-copiar')).then(function () { avisar('Copiado'); }, selecionar);
      });
    });
  }

  /* ---------- Menu do celular: abre e fecha pelo botão, fecha com Esc ou ao tocar fora */
  function menu() {
    /* altura do cabeçalho, para faixas presas logo abaixo dele (como a das séries) */
    var cab = document.querySelector('.cabecalho');
    function altura() { if (cab) document.documentElement.style.setProperty('--altura-cabecalho', cab.offsetHeight + 'px'); }
    altura(); window.addEventListener('resize', altura);
    /* no celular, a faixa das séries abre já mostrando a série da página */
    var atual = document.querySelector('.faixa-series__item[aria-current]');
    if (atual) { var f = atual.parentNode; if (f.scrollWidth > f.clientWidth) f.scrollLeft = atual.offsetLeft - f.offsetLeft - 24; }
    var b = document.querySelector('.menu-botao'), n = document.getElementById('nav-principal');
    if (!b || !n) return;
    function por(aberto) { b.setAttribute('aria-expanded', aberto ? 'true' : 'false'); n.classList.toggle('aberta', aberto); }
    b.addEventListener('click', function (e) { e.stopPropagation(); por(b.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('click', function (e) { if (!n.contains(e.target)) por(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') por(false); });
    n.addEventListener('click', function (e) { if (e.target.closest('a')) por(false); });
  }

  /* ---------- Altura útil do celular: mede 1 tela com a barra do navegador aberta, que não muda ao rolar */
  function altura_util() {
    var r = document.createElement('i');
    r.style.cssText = 'position:absolute;visibility:hidden;width:0;height:100vh;height:100svh';
    document.body.appendChild(r);
    var h = r.offsetHeight; r.remove();
    raiz.classList.toggle('tela-baixa', h < 610);
    raiz.classList.toggle('tela-alta', h >= 730);
  }
  window.addEventListener('resize', altura_util);

  document.addEventListener('DOMContentLoaded', function () {
    altura_util();
    menu(); fileiras();
    document.querySelectorAll('[data-abertura]').forEach(abertura);
    observar();
    paralaxe(); leitura(); luz(); videos(); ampliar(); botoes(); copiar();
    agendar();
  });
})();
