/* ATLAS DO NAVEGADOR — mapa vivo das histórias (motor comum).
   Os dados de cada história ficam em assets/js/mapas/<slug>.js (gerados por _build/mapas/<slug>.py).
   No HTML: <figure class="mapa-vivo" data-mapa-vivo="<slug>">, e cada passo da história com data-estado.
   O mesmo mapa volta a cada passo e muda: áreas acendem, rios e rotas se desenham, a câmera viaja. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var calmo = document.documentElement.classList.contains('movimento-calmo');

  var ESTILOS = { sepia: 'url(#h-sepia)', lacre: 'url(#h-lacre)', terra: 'url(#h-terra)', tinta: 'rgba(58,38,22,.28)', claro: '#F3E9D2' };

  function el(nome, atrs, pai) {
    var e = document.createElementNS(NS, nome);
    for (var k in atrs) e.setAttribute(k, atrs[k]);
    if (pai) pai.appendChild(e);
    return e;
  }

  function montar(D, quadro) {
    var primeira = D.estados[D.inicial].vista;
    var svg = el('svg', { viewBox: D.vistas[primeira].join(' '), role: 'img', 'aria-label': D.nome || 'Mapa da história' });
    var defs = el('defs', {}, svg);
    function hachura(id, tam, base, linha, larg) {
      var p = el('pattern', { id: id, patternUnits: 'userSpaceOnUse', width: tam, height: tam, patternTransform: 'rotate(45)', 'data-px': tam, 'data-larg': larg }, defs);
      el('rect', { width: tam, height: tam, fill: base }, p);
      el('rect', { width: tam * larg, height: tam, fill: linha }, p);
    }
    hachura('h-lacre', 7, 'rgba(158,42,43,.30)', 'rgba(158,42,43,.62)', 0.28);
    hachura('h-sepia', 6, '#D9C29F', '#B08E68', 0.22);
    hachura('h-terra', 7, 'rgba(110,127,78,.32)', 'rgba(110,127,78,.6)', 0.26);
    Object.keys(D.clips).forEach(function (k) { el('path', { d: D.clips[k] }, el('clipPath', { id: idClip(D.slug, k) }, defs)); });

    var camadas = {};
    ['grade', 'paises', 'areas', 'linhas', 'setas', 'pontos', 'rotulos'].forEach(function (n) {
      camadas[n] = el('g', { class: 'm-camada', 'data-camada': n }, svg);
    });
    if (D.grade) el('path', { d: D.grade, class: 'm-grade' }, camadas.grade);
    D.paises.forEach(function (p) { el('path', { d: p.d, class: 'm-pais' }, camadas.paises); });

    var areas = {};
    Object.keys(D.areas).forEach(function (k) {
      var a = D.areas[k], at = { d: a.d, class: 'm-area', fill: 'transparent' };   /* sem cor inicial, a área passava pelo preto ao acender */
      if (a.clip) at['clip-path'] = 'url(#' + idClip(D.slug, a.clip) + ')';
      areas[k] = el('path', at, camadas.areas);
    });

    var linhas = {}, setas = {};
    Object.keys(D.linhas).forEach(function (k) {
      var l = D.linhas[k], tracejada = l.tipo === 'tracejada';
      linhas[k] = el('path', { d: l.d, class: 'm-linha m-' + l.tipo + (tracejada ? '' : ' m-desenho'), pathLength: 1 }, camadas.linhas);
      if (l.seta) setas[k] = el('path', { class: 'm-seta m-seta--' + l.tipo }, camadas.setas);
    });

    var pontos = {};
    Object.keys(D.pontos).forEach(function (k) {
      pontos[k] = el('circle', { cx: D.pontos[k][0], cy: D.pontos[k][1], class: 'm-ponto', 'data-r': 3.4 }, camadas.pontos);
    });
    var pulso = el('circle', { class: 'm-pulso', 'data-r': 6 }, camadas.pontos);
    var pulsoCentro = el('circle', { fill: '#9E2A2B', stroke: '#F6ECD6', 'data-r': 4 }, camadas.pontos);

    var rotulos = {};
    Object.keys(D.rotulos).forEach(function (id) {
      var r = D.rotulos[id];
      var t = el('text', { x: r[0], y: r[1], class: 'm-rotulo' + (r[3] ? ' m-rotulo--' + r[3] : ''), 'dominant-baseline': 'middle' }, camadas.rotulos);
      t.textContent = r[2];
      rotulos[id] = t;
    });

    quadro.appendChild(svg);
    return { svg: svg, camadas: camadas, areas: areas, linhas: linhas, setas: setas, pontos: pontos, pulso: pulso, pulsoCentro: pulsoCentro, rotulos: rotulos };
  }

  function ponta(x, y, ang, r) {
    var a1 = ang + Math.PI * 0.82, a2 = ang - Math.PI * 0.82;
    return 'M' + (x + r * Math.cos(ang)).toFixed(3) + ',' + (y + r * Math.sin(ang)).toFixed(3) +
      'L' + (x + r * Math.cos(a1)).toFixed(3) + ',' + (y + r * Math.sin(a1)).toFixed(3) +
      'L' + (x + r * .35 * Math.cos(ang + Math.PI)).toFixed(3) + ',' + (y + r * .35 * Math.sin(ang + Math.PI)).toFixed(3) +
      'L' + (x + r * Math.cos(a2)).toFixed(3) + ',' + (y + r * Math.sin(a2)).toFixed(3) + 'Z';
  }

  function Mapa(fig, D) {
    this.D = D;
    this.fig = fig;
    this.quadro = fig.querySelector('.mapa-vivo__quadro');
    this.legenda = fig.querySelector('.mapa-vivo__legenda');
    this.contadorBox = fig.querySelector('.mapa-vivo__contador');
    this.m = montar(D, this.quadro);
    this.m.raios = Array.prototype.slice.call(this.m.svg.querySelectorAll('[data-r]')).map(function (c) { return [c, parseFloat(c.getAttribute('data-r'))]; });
    this.m.padroes = Array.prototype.slice.call(this.m.svg.querySelectorAll('pattern[data-px]')).map(function (p) { return [p, parseFloat(p.getAttribute('data-px')), parseFloat(p.getAttribute('data-larg'))]; });
    this.vb = D.vistas[D.estados[D.inicial].vista].slice();
    this.atual = null;
    this.pulsoEm = null;
    var self = this;
    window.addEventListener('resize', function () { self.escala(); });
    this.escala();
  }

  /* texto, pontos, setas e hachuras com tamanho fixo na tela, qualquer que seja o zoom */
  /* nome de país com espaço ("North Korea") quebrava o url(#clip-…) */
  function idClip(slug, k) { return 'clip-' + slug + '-' + String(k).replace(/[^A-Za-z0-9_-]/g, '_'); }

  Mapa.prototype.escala = function () {
    var w = this.quadro.clientWidth || 600, h = this.quadro.clientHeight || 600;
    var s = Math.max(this.vb[2] / w, this.vb[3] / h);
    this.s = s;
    /* com espessura fixa na tela (non-scaling-stroke), o Chrome mede o tracejado em pixels: no zoom forte, o traço de comprimento 1 cobria só parte da linha */
    this.fig.style.setProperty('--traco', Math.max(1, 1 / s).toFixed(3));
    var px = w < 520 ? 10.5 : 12.5, m = this.m, D = this.D;
    m.camadas.rotulos.style.fontSize = (px * s) + 'px';
    m.camadas.rotulos.style.strokeWidth = (px * s * .42) + 'px';
    m.raios.forEach(function (c) { c[0].setAttribute('r', c[1] * s); c[0].setAttribute('stroke-width', 1.2 * s); });
    Object.keys(m.setas).forEach(function (k) {
      var a = D.linhas[k].seta;
      m.setas[k].setAttribute('d', ponta(a[0], a[1], a[2], 9 * s));
    });
    Object.keys(m.linhas).forEach(function (k) {
      if (D.linhas[k].tipo === 'tracejada') m.linhas[k].style.strokeDasharray = (5 * s) + ' ' + (5 * s);
    });
    m.padroes.forEach(function (q) {
      var p = q[0], t = q[1] * s, r = p.children;
      p.setAttribute('width', t); p.setAttribute('height', t);
      r[0].setAttribute('width', t); r[0].setAttribute('height', t);
      r[1].setAttribute('width', t * q[2]); r[1].setAttribute('height', t);
    });
    if (this.pulsoEm) {
      [m.pulso, m.pulsoCentro].forEach(function (c) { c.setAttribute('cx', this.pulsoEm[0]); c.setAttribute('cy', this.pulsoEm[1]); }, this);
    }
  };

  Mapa.prototype.irPara = function (alvo) {
    var self = this, de = this.vb.slice(), dur = calmo ? 0 : 1500, t0 = null;
    cancelAnimationFrame(this._raf);
    function quadro(t) {
      if (!t0) t0 = t;
      var p = dur ? Math.min(1, (t - t0) / dur) : 1;
      var e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      var wz = Math.exp(Math.log(de[2]) + (Math.log(alvo[2]) - Math.log(de[2])) * e);
      var hz = wz * (de[3] + (alvo[3] - de[3]) * e) / (de[2] + (alvo[2] - de[2]) * e);
      var cx = de[0] + de[2] / 2 + ((alvo[0] + alvo[2] / 2) - (de[0] + de[2] / 2)) * e;
      var cy = de[1] + de[3] / 2 + ((alvo[1] + alvo[3] / 2) - (de[1] + de[3] / 2)) * e;
      self.vb = [cx - wz / 2, cy - hz / 2, wz, hz];
      self.m.svg.setAttribute('viewBox', self.vb.map(function (v) { return v.toFixed(3); }).join(' '));
      self.escala();
      if (p < 1) self._raf = requestAnimationFrame(quadro);
    }
    this._raf = requestAnimationFrame(quadro);
  };

  function modoLinha(ln, modo, atraso) {
    ln.style.transitionDelay = (atraso || 0) + 'ms';
    // linha fora do estado some de vez: com zoom forte, o tracejado do desenho deixa riscos soltos
    ln.classList.toggle('oculta', !modo || modo === 'oculto');
    if (!ln.classList.contains('m-desenho')) { // tracejada: só aparece
      ln.classList.toggle('visivel', modo === 'desenhar' || modo === 'redesenhar' || modo === 'fixo');
      return;
    }
    if (modo === 'desenhar' || modo === 'redesenhar') {
      if (modo === 'desenhar' && ln.classList.contains('desenhada')) return;
      ln.style.transition = 'none'; ln.classList.remove('desenhada', 'apagada');
      void ln.getBoundingClientRect();
      ln.style.transition = '';
      ln.classList.add('desenhada');
    } else if (modo === 'fixo') {
      if (ln.classList.contains('desenhada')) return;
      ln.style.transition = 'none'; ln.classList.remove('apagada'); ln.classList.add('desenhada');
      void ln.getBoundingClientRect(); ln.style.transition = '';
    } else if (modo === 'apagar') {
      if (!ln.classList.contains('desenhada')) { ln.style.transition = 'none'; ln.classList.add('desenhada'); void ln.getBoundingClientRect(); ln.style.transition = ''; }
      ln.classList.remove('desenhada'); ln.classList.add('apagada');
    } else {
      ln.style.transition = 'none'; ln.classList.remove('desenhada', 'apagada');
      void ln.getBoundingClientRect(); ln.style.transition = '';
    }
  }

  Mapa.prototype.aplicar = function (nome) {
    var E = this.D.estados[nome];
    if (!E || nome === this.atual) return;
    var anterior = this.atual;
    this.atual = nome;
    var m = this.m, D = this.D, self = this;
    this.irPara(D.vistas[E.vista]);

    // áreas: acendem na ordem da lista (uma a uma se seq)
    var ligadas = {};
    (E.areas || []).forEach(function (a, i) { ligadas[a[0]] = [a[1], i]; });
    Object.keys(m.areas).forEach(function (k) {
      var p = m.areas[k], on = ligadas[k];
      if (on) {
        p.setAttribute('fill', ESTILOS[on[0]] || on[0]);
        p.setAttribute('data-estilo', on[0]);
        p.style.transitionDelay = E.seq ? (on[1] * 520 + 500) + 'ms' : '200ms';
      } else p.style.transitionDelay = '0ms';
      p.classList.toggle('acesa', !!on);
    });

    // linhas: as que já estavam ficam; as novas se desenham uma depois da outra
    var lin = E.linhas || {}, novas = 0, base = anterior ? 700 : 300;
    Object.keys(m.linhas).forEach(function (k) {
      var modo = lin[k] || 'oculto', ln = m.linhas[k], atraso = 0;
      if (modo === 'desenhar' && !ln.classList.contains('desenhada')) { atraso = base + novas * 750; novas++; }
      modoLinha(ln, modo, atraso);
      if (m.setas[k]) {
        var mostra = modo === 'desenhar' || modo === 'fixo' || modo === 'redesenhar';
        m.setas[k].style.transitionDelay = mostra ? (atraso + (modo === 'fixo' ? 0 : 1100)) + 'ms' : '0ms';
        m.setas[k].classList.toggle('visivel', mostra);
      }
    });

    // pontos e pulso
    var pts = E.pontos || [];
    Object.keys(m.pontos).forEach(function (k) { m.pontos[k].style.opacity = pts.indexOf(k) >= 0 ? 1 : 0; });
    this.pulsoEm = E.pulso ? D.pontos[E.pulso] : null;
    m.pulso.style.opacity = m.pulsoCentro.style.opacity = E.pulso ? 1 : 0;
    m.pulso.style.visibility = m.pulsoCentro.style.visibility = E.pulso ? 'visible' : 'hidden'; // a animação do pulso ignora a opacidade

    // rótulos sobem um a um
    Object.keys(m.rotulos).forEach(function (id) {
      var i = (E.rotulos || []).indexOf(id), t = m.rotulos[id];
      t.style.transitionDelay = i >= 0 ? (900 + i * 220) + 'ms' : '0ms';
      t.classList.toggle('visivel', i >= 0);
    });

    if (this.legenda) this.legenda.textContent = E.legenda;
    if (this.contadorBox) {
      var box = this.contadorBox;
      if (E.contador) {
        box.querySelector('.contador__unidade').textContent = E.contador[1];
        var num = box.querySelector('.contador__numero');
        num.setAttribute('data-casas', String((String(E.contador[0]).split('.')[1] || '').length));   /* 8,5 */
        box.classList.add('ativo');
        if (window.Atlas) window.Atlas.contar(num, E.contador[0], 1700); else num.textContent = E.contador[0];
      } else box.classList.remove('ativo');
    }
    this.escala();
  };

  function iniciar() {
    var dados = window.ATLAS_MAPAS || {};
    document.querySelectorAll('[data-mapa-vivo]').forEach(function (fig) {
      var slug = fig.getAttribute('data-mapa-vivo'), D = dados[slug];
      if (!D) return;
      D.slug = slug;
      var mapa = new Mapa(fig, D);
      (window.AtlasMapas = window.AtlasMapas || {})[slug] = mapa;
      var passos = document.querySelectorAll('[data-estado]');
      mapa.aplicar(D.inicial);
      if (!('IntersectionObserver' in window)) return;
      var estreito = window.matchMedia('(max-width: 860px)').matches;
      var io = new IntersectionObserver(function (ent) {
        ent.forEach(function (e) { if (e.isIntersecting) mapa.aplicar(e.target.getAttribute('data-estado')); });
      }, { rootMargin: estreito ? '-58% 0px -30% 0px' : '-45% 0px -45% 0px' });
      passos.forEach(function (p) { io.observe(p); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
