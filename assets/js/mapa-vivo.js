/* ATLAS DO NAVEGADOR — mapa vivo das histórias (motor comum).
   Os dados de cada história ficam em assets/js/mapas/<slug>.js (gerados por _build/mapas/<slug>.py).
   No HTML: <figure class="mapa-vivo" data-mapa-vivo="<slug>">, e cada passo da história com data-estado.
   O mesmo mapa volta a cada passo e muda: áreas acendem, rios e rotas se desenham, a câmera viaja. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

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

    /* o Chrome não aceita letra acima de 10.000 unidades: em mapas medidos em metros, a camada dos nomes é ampliada K vezes e tudo nela entra dividido por K */
    var K = Object.keys(D.vistas).some(function (v) { return Math.max(D.vistas[v][2], D.vistas[v][3]) > 50000; }) ? 1000 : 1;
    if (K > 1) camadas.rotulos.setAttribute('transform', 'scale(' + K + ')');
    var rotulos = {};
    Object.keys(D.rotulos).forEach(function (id) {
      var r = D.rotulos[id];
      var t = el('text', { x: r[0] / K, y: r[1] / K, class: 'm-rotulo' + (r[3] ? ' m-rotulo--' + r[3] : ''), 'dominant-baseline': 'middle' }, camadas.rotulos);
      t.textContent = r[2];
      rotulos[id] = t;
    });

    quadro.appendChild(svg);
    return { svg: svg, camadas: camadas, areas: areas, linhas: linhas, setas: setas, pontos: pontos, pulso: pulso, pulsoCentro: pulsoCentro, rotulos: rotulos, K: K };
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
    window.addEventListener('resize', function () {
      self.recortar(self.vb, self.vb);
      var E = self.atual && D.estados[self.atual];
      if (E) { var some = self.encaixar(E, D.vistas[E.vista]); (E.rotulos || []).forEach(function (id) { if (self.m.rotulos[id]) self.m.rotulos[id].classList.toggle('visivel', !some[id]); }); Object.keys(self.desvios).forEach(function (id) { self.desvios[id][0] = self.desvios[id][1]; }); }
      self.escala();
    });
    this.escala();
  }

  /* texto, pontos, setas e hachuras com tamanho fixo na tela, qualquer que seja o zoom */
  /* nome de país com espaço ("North Korea") quebrava o url(#clip-…) */
  function idClip(slug, k) { return 'clip-' + slug + '-' + String(k).replace(/[^A-Za-z0-9_-]/g, '_'); }

  Mapa.prototype.escala = function () {
    var w = this.quadro.clientWidth || 600, h = this.quadro.clientHeight || 600;
    var s = Math.max(this.vb[2] / w, this.vb[3] / h);
    this.s = s;
    /* com espessura fixa na tela (non-scaling-stroke), o Chrome mede o tracejado em pixels: no zoom forte, o traço de comprimento 1 cobria só parte da linha.
       Fica só na camada das linhas: na figura inteira, recalculava o estilo do mapa todo a cada quadro */
    this.m.camadas.linhas.style.setProperty('--traco', Math.max(1, 1 / s).toFixed(3));
    var px = w < 520 ? 10.5 : 12.5, m = this.m, D = this.D;
    m.camadas.rotulos.style.fontSize = (px * s / m.K) + 'px';
    m.camadas.rotulos.style.strokeWidth = (px * s * .42 / m.K) + 'px';
    var dv = this.desvios, pr = this.prog === undefined ? 1 : this.prog;
    if (dv) Object.keys(dv).forEach(function (id) {
      var t = m.rotulos[id], o = dv[id], r = D.rotulos[id];
      if (t.style.display === 'none') return;
      t.setAttribute('x', (r[0] + (o[0][0] + (o[1][0] - o[0][0]) * pr) * s) / m.K);
      t.setAttribute('y', (r[1] + (o[0][1] + (o[1][1] - o[0][1]) * pr) * s) / m.K);
    });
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

  /* países, áreas e linhas que não passam pelo quadro entre as duas vistas não são desenhados */
  Mapa.prototype.levantar = function () {
    if (!this.caixas) this.caixas = Array.prototype.map.call(this.m.svg.querySelectorAll('[data-camada="paises"] path, [data-camada="areas"] path, [data-camada="linhas"] path'), function (p) { var c = p.getBBox(); return [p, c.x, c.y, c.x + c.width, c.y + c.height, true]; });
  };
  Mapa.prototype.recortar = function (a, b) {
    this.levantar();
    var w = this.quadro.clientWidth || 600, h = this.quadro.clientHeight || 600;
    function real(v) { var s = Math.max(v[2] / w, v[3] / h) * 1.08, x = v[0] + v[2] / 2, y = v[1] + v[3] / 2; return [x - w * s / 2, y - h * s / 2, x + w * s / 2, y + h * s / 2]; }
    var A = real(a), B = real(b), x0 = Math.min(A[0], B[0]), y0 = Math.min(A[1], B[1]), x1 = Math.max(A[2], B[2]), y1 = Math.max(A[3], B[3]);
    this.caixas.forEach(function (c) {
      var ve = c[3] >= x0 && c[1] <= x1 && c[4] >= y0 && c[2] <= y1;
      if (ve !== c[5]) { c[0].style.display = ve ? '' : 'none'; c[5] = ve; }
    });
  };

  Mapa.prototype.irPara = function (alvo) {
    /* a câmera é contínua: todos os quadros, junto com o dedo, também no celular (o usuário quer este movimento; não limitar nem adiar) */
    var self = this, de = this.vb.slice(), dur = 1500, t0 = null;
    cancelAnimationFrame(this._raf);
    /* mesma vista: a câmera não tem para onde ir (antes, redesenhava o mapa por 1,5 s à toa) */
    if (de.every(function (v, i) { return Math.abs(v - alvo[i]) < alvo[2] * 1e-4; }) && !this.nomesAndam) { this.prog = 1; this.recortar(alvo, alvo); return; }
    this.prog = 0;
    this.recortar(de, alvo);
    function quadro(t) {
      if (!t0) t0 = t;
      var p = dur ? Math.min(1, (t - t0) / dur) : 1;
      var e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      var wz = Math.exp(Math.log(de[2]) + (Math.log(alvo[2]) - Math.log(de[2])) * e);
      var hz = wz * (de[3] + (alvo[3] - de[3]) * e) / (de[2] + (alvo[2] - de[2]) * e);
      var cx = de[0] + de[2] / 2 + ((alvo[0] + alvo[2] / 2) - (de[0] + de[2] / 2)) * e;
      var cy = de[1] + de[3] / 2 + ((alvo[1] + alvo[3] / 2) - (de[1] + de[3] / 2)) * e;
      self.vb = [cx - wz / 2, cy - hz / 2, wz, hz];
      self.prog = e;
      self.m.svg.setAttribute('viewBox', self.vb.map(function (v) { return v.toFixed(3); }).join(' '));
      self.escala();
      if (p < 1) self._raf = requestAnimationFrame(quadro); else self.recortar(alvo, alvo);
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
      if (!ln.classList.contains('desenhada') && !ln.classList.contains('apagada')) return;   /* já estava oculta */
      ln.style.transition = 'none'; ln.classList.remove('desenhada', 'apagada');
      void ln.getBoundingClientRect(); ln.style.transition = '';
    }
  }

  /* Encaixa os nomes no enquadramento final: nenhum fica cortado na borda, nem por cima de outro nome ou do contador.
     Cada nome anda o mínimo possível a partir do lugar dele; o que ficou longe do quadro não aparece. */
  Mapa.prototype.encaixar = function (E, vista) {
    var m = this.m, D = this.D, w = this.quadro.clientWidth || 600, h = this.quadro.clientHeight || 600;
    var s = Math.max(vista[2] / w, vista[3] / h), px = w < 520 ? 10.5 : 12.5, borda = 11, some = {};
    var desvios = this.desvios = this.desvios || {}, prog = this.prog === undefined ? 1 : this.prog, anda = false;
    var cx = vista[0] + vista[2] / 2, cy = vista[1] + vista[3] / 2;
    var fonte = parseFloat(m.camadas.rotulos.style.fontSize) || 1, postos = [];
    if (E.contador && this.contadorBox) {
      var c = this.contadorBox, nc = c.querySelector('.contador__numero'), antes = nc.textContent;
      nc.textContent = Number(E.contador[0]).toLocaleString('pt-BR');   // mede já com o número final
      var a = c.getBoundingClientRect(), q = this.quadro.getBoundingClientRect();
      nc.textContent = antes;
      postos.push([a.left - q.left - 4, a.top - q.top - 14, a.right - q.left + 6, a.bottom - q.top + 2]);
    }
    var pontos = (E.pontos || []).filter(function (k) { return D.pontos[k]; }).map(function (k) { return [(D.pontos[k][0] - cx) / s + w / 2, (D.pontos[k][1] - cy) / s + h / 2]; });
    var larg = {};
    (E.rotulos || []).forEach(function (id) { if (m.rotulos[id]) m.rotulos[id].style.display = ''; });
    (E.rotulos || []).forEach(function (id) { if (m.rotulos[id]) larg[id] = m.rotulos[id].getComputedTextLength(); });
    (E.rotulos || []).forEach(function (id) {
      var r = D.rotulos[id], t = m.rotulos[id];
      if (!r) return;
      var x = (r[0] - cx) / s + w / 2, y = (r[1] - cy) / s + h / 2;
      var mw = larg[id] / fonte * px / 2, mh = px * .62;
      if (x < -30 || x > w + 30 || y < -20 || y > h + 20) { some[id] = true; return; }
      var melhor = null;
      function testar(dx, dy) {
        var X = Math.min(Math.max(x + dx, mw + borda), w - mw - borda), Y = Math.min(Math.max(y + dy, mh + borda), h - mh - borda);
        var custo = Math.abs(X - x) * .8 + Math.abs(Y - y), k, q, a, b;
        if (melhor && custo >= melhor[0]) return;
        for (k = 0; k < postos.length; k++) {
          q = postos[k];
          a = Math.min(X + mw, q[2]) - Math.max(X - mw, q[0]); b = Math.min(Y + mh, q[3]) - Math.max(Y - mh, q[1]);
          if (a > 0 && b > 0) custo += 60 + b * 4;
        }
        for (k = 0; k < pontos.length; k++) if (Math.abs(pontos[k][0] - X) < mw + 3 && Math.abs(pontos[k][1] - Y) < mh + 3) custo += 14;
        if (!melhor || custo < melhor[0]) melhor = [custo, X, Y];
      }
      testar(0, 0);   /* lugar original livre: nem procura. Se cobre um ponto ou outro nome, procura o melhor lugar perto */
      if (melhor[0] > 0) for (var dy = -99; dy <= 99; dy += 3) for (var dx = -120; dx <= 120; dx += 8) testar(dx, dy);
      postos.push([melhor[1] - mw, melhor[2] - mh, melhor[1] + mw, melhor[2] + mh]);
      /* o desvio vale em pixels e muda aos poucos com a câmera: um nome que já estava na tela não pula de lugar */
      var o = desvios[id], novo = [melhor[1] - x, melhor[2] - y], agora = o && t.classList.contains('visivel') ? [o[0][0] + (o[1][0] - o[0][0]) * prog, o[0][1] + (o[1][1] - o[0][1]) * prog] : novo;
      if (Math.abs(agora[0] - novo[0]) + Math.abs(agora[1] - novo[1]) > .5) anda = true;
      desvios[id] = [agora, novo];
    });
    this.nomesAndam = anda;
    return some;
  };

  Mapa.prototype.aplicar = function (nome) {
    var E = this.D.estados[nome];
    if (!E || nome === this.atual) return;
    var anterior = this.atual;
    this.atual = nome;
    var m = this.m, D = this.D, self = this;
    this.recortar(this.vb, D.vistas[E.vista]);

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

    // o contador entra antes, para os nomes saberem o lugar dele
    if (this.contadorBox && E.contador) this.contadorBox.querySelector('.contador__unidade').textContent = E.contador[1];
    var some = this.encaixar(E, D.vistas[E.vista]);

    // rótulos sobem um a um
    Object.keys(m.rotulos).forEach(function (id) {
      var i = (E.rotulos || []).indexOf(id), t = m.rotulos[id];
      t.style.transitionDelay = i >= 0 ? (900 + i * 220) + 'ms' : '0ms';
      t.classList.toggle('visivel', i >= 0 && !some[id]);
      clearTimeout(t._some);   /* nome apagado sai do cálculo do mapa depois de sumir */
      if (!t.classList.contains('visivel')) t._some = setTimeout(function () { t.style.display = 'none'; }, 750);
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
    this.irPara(D.vistas[E.vista]);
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
