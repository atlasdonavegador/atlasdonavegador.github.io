/* ATLAS DO NAVEGADOR — mapa vivo do Muro de Berlim (dados reais em mapa-muro-dados.js)
   O mesmo mapa volta a cada etapa da história e muda: zonas, setores, ponte aérea, a ilha,
   o anel de 155 km que se fecha em 1961 e se apaga em 1989. */
(function () {
  'use strict';
  var D = window.ATLAS_MAPA_MURO;
  var NS = 'http://www.w3.org/2000/svg';
  var calmo = document.documentElement.classList.contains('movimento-calmo');

  // mesma projeção do gerador (_build/gerar_mapa_muro.py)
  var LON0 = 2.0, LAT0 = 56.6, K = 146.0, COS = Math.cos(51.5 * Math.PI / 180);
  function xy(lon, lat) { return [(lon - LON0) * COS * K, (LAT0 - lat) * K]; }
  function caixa(lon1, lat1, lon2, lat2) { var a = xy(lon1, lat2), b = xy(lon2, lat1); return [a[0], a[1], b[0] - a[0], b[1] - a[1]]; }

  var VISTAS = {
    alemanha: D.vistas.alemanha,
    berlim: D.vistas.berlim,
    leste: D.vistas.leste,
    bernauer: caixa(13.33, 52.505, 13.45, 52.57)
  };

  var CORES = { US: '#8FAAB4', UK: '#A6B08A', FR: '#D6B57C', SU: '#BE957A' };

  var ROTULOS = {
    'r-us': [11.35, 48.75, 'Zona americana'], 'r-uk': [8.7, 52.95, 'Zona britânica'],
    'r-fr': [7.75, 48.35, 'Zona francesa'], 'r-su': [12.35, 51.05, 'Zona soviética'],
    'r-berlim': [13.4, 52.78, 'Berlim'], 'r-160': [12.15, 52.52, '160 km', 'dado'],
    'r-oeste': [13.24, 52.5, 'Berlim Ocidental', 'lacre'], 'r-leste-b': [13.6, 52.55, 'Berlim Oriental'],
    'r-rda-b': [13.6, 52.335, 'Alemanha Oriental'],
    'r-43': [13.52, 52.468, '43 km na cidade', 'dado'], 'r-112': [13.16, 52.355, '112 km pelo campo', 'dado'],
    'r-s-fr': [13.27, 52.6, 'Setor francês'], 'r-s-uk': [13.17, 52.515, 'Setor britânico'],
    'r-s-us': [13.29, 52.43, 'Setor americano'], 'r-s-su': [13.54, 52.5, 'Setor soviético'],
    'r-hamburgo': [9.99, 53.41, 'Hamburgo'], 'r-hanover': [9.73, 52.23, 'Hanôver'], 'r-frankfurt': [8.68, 49.97, 'Frankfurt'],
    'r-rfa': [8.7, 51.2, 'Alemanha Ocidental'], 'r-rda': [12.55, 51.15, 'Alemanha Oriental'],
    'r-ilha': [13.4, 52.86, 'Berlim Ocidental', 'lacre'],
    'r-leipzig': [12.37, 51.05, 'Leipzig'], 'r-bernauer': [13.392, 52.531, 'Bernauer Strasse'],
    'r-bornholmer': [13.398, 52.571, 'Bornholmer Strasse'], 'r-alemanha': [10.4, 51.1, 'Alemanha']
  };

  /* Cada etapa da história: o que o mapa mostra */
  var ESTADOS = {
    anel: { vista: 'berlim', fase: 'z45', berlim: 1, oeste: 1, muro: 'desenhar', rotulos: ['r-oeste', 'r-leste-b', 'r-rda-b', 'r-43', 'r-112'], contador: [155, 'km de muro'], legenda: 'Berlim · o anel de 155 km do muro' },
    zonas: { vista: 'alemanha', fase: 'z45', zonas: 'seq', estrela: 1, rotulos: ['r-us', 'r-uk', 'r-fr', 'r-su', 'r-berlim'], legenda: 'Alemanha, 1945 · as quatro zonas de ocupação' },
    km160: { vista: 'leste', fase: 'z45', zonas: 1, estrela: 1, regua: 1, rotulos: ['r-su', 'r-berlim', 'r-160'], legenda: 'Berlim ficava 160 km dentro da zona soviética' },
    setores: { vista: 'berlim', fase: 'z45', berlim: 1, setores: 'seq', rotulos: ['r-s-fr', 'r-s-uk', 'r-s-us', 'r-s-su'], legenda: 'Berlim, 1945 · a cidade também dividida em quatro' },
    ponte: { vista: 'alemanha', fase: 'z45', zonas: 1, estrela: 1, corredores: 1, cidades: 1, rotulos: ['r-hamburgo', 'r-hanover', 'r-frankfurt', 'r-berlim'], contador: [2, 'milhões de pessoas'], legenda: '1948–1949 · a ponte aérea pelos três corredores' },
    ilha: { vista: 'alemanha', fase: 'duas', zonas: 1, fronteira: 'desenhar', ilha: 1, rotulos: ['r-rfa', 'r-rda', 'r-ilha'], legenda: '1949 · duas Alemanhas, e Berlim Ocidental como uma ilha' },
    muro61: { vista: 'berlim', fase: 'duas', berlim: 1, oeste: 1, muro: 'redesenhar', rotulos: ['r-oeste', 'r-leste-b', 'r-rda-b'], legenda: '13 de agosto de 1961 · o anel se fecha em uma noite' },
    bernauer: { vista: 'bernauer', fase: 'duas', berlim: 1, oeste: 1, muro: 'fixo', pulso: 'bernauer', rotulos: ['r-bernauer'], legenda: 'Bernauer Strasse · a fronteira era a fachada das casas' },
    anos28: { vista: 'berlim', fase: 'duas', berlim: 1, oeste: 1, muro: 'fixo', rotulos: ['r-oeste', 'r-leste-b'], legenda: '1961–1989 · 28 anos de pé' },
    leipzig: { vista: 'leste', fase: 'duas', zonas: 1, fronteira: 'fixo', ilha: 1, pulso: 'leipzig', rotulos: ['r-leipzig'], contador: [70, 'mil em Leipzig'], legenda: '1989 · Leipzig: nós somos o povo' },
    queda: { vista: 'berlim', fase: 'duas', berlim: 1, oeste: 1, muro: 'apagar', pulso: 'bornholmer', rotulos: ['r-bornholmer', 'r-oeste', 'r-leste-b'], legenda: '9 de novembro de 1989 · os portões se abrem' },
    unidade: { vista: 'alemanha', fase: 'um', zonas: 1, fronteira: 'apagar', estrela: 1, rotulos: ['r-alemanha', 'r-berlim'], legenda: '3 de outubro de 1990 · um só país' }
  };

  function el(nome, atrs, pai) {
    var e = document.createElementNS(NS, nome);
    for (var k in atrs) e.setAttribute(k, atrs[k]);
    if (pai) pai.appendChild(e);
    return e;
  }

  function montar(quadro) {
    var svg = el('svg', { viewBox: VISTAS.berlim.join(' '), role: 'img', 'aria-label': 'Mapa do Muro de Berlim' });
    var defs = el('defs', {}, svg);
    // hachuras: uma fina para a vista de Berlim, uma larga para a da Alemanha
    // hachuras com tamanho fixo na tela: escala() ajusta 'data-px' ao zoom da câmera
    function hachura(id, tam, base, linha, larg) {
      var p = el('pattern', { id: id, patternUnits: 'userSpaceOnUse', width: tam, height: tam, patternTransform: 'rotate(45)', 'data-px': tam, 'data-larg': larg }, defs);
      el('rect', { width: tam, height: tam, fill: base }, p);
      el('rect', { width: tam * larg, height: tam, fill: linha }, p);
    }
    hachura('h-lacre', 7, 'rgba(158,42,43,.34)', 'rgba(158,42,43,.62)', 0.28);
    hachura('h-sepia', 6, '#CFB596', '#A88563', 0.22);
    Object.keys(D.clips).forEach(function (k) { el('path', { d: D.clips[k] }, el('clipPath', { id: 'clip-' + k }, defs)); });

    var camadas = {};
    ['grade', 'paises', 'zonas', 'berlim', 'fronteira', 'corredores', 'regua', 'muro', 'pontos', 'rotulos'].forEach(function (n) {
      camadas[n] = el('g', { class: 'm-camada', 'data-camada': n }, svg);
    });

    // grade de latitude e longitude a cada grau
    for (var lo = 1; lo <= 19; lo++) { var a = xy(lo, 58), b = xy(lo, 44); el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'm-grade' }, camadas.grade); }
    for (var la = 44; la <= 58; la++) { var c = xy(0, la), d = xy(20, la); el('line', { x1: c[0], y1: c[1], x2: d[0], y2: d[1], class: 'm-grade' }, camadas.grade); }

    D.paises.forEach(function (p) { el('path', { d: p.d, class: p.n === 'Germany' ? 'm-alemanha-fundo' : 'm-pais' }, camadas.paises); });

    var zonas = [];
    ['US', 'UK', 'FR', 'SU'].forEach(function (z, i) {
      D.zonas[z].forEach(function (it) {
        var at = { d: it.d, class: 'm-zona', 'data-z': z, 'data-ordem': i, fill: CORES[z] };
        if (it.clip) at['clip-path'] = 'url(#clip-' + it.clip + ')';
        zonas.push(el('path', at, camadas.zonas));
      });
    });

    el('path', { d: D.berlim.US + D.berlim.UK + D.berlim.FR + D.berlim.SU, fill: '#D8C29E', stroke: '#D8C29E', 'stroke-width': .8, 'vector-effect': 'non-scaling-stroke' }, camadas.berlim);
    var setores = ['US', 'UK', 'FR', 'SU'].map(function (z, i) {
      return el('path', { d: D.berlim[z], class: 'm-zona', 'data-ordem': [2, 1, 0, 3][i], fill: CORES[z], stroke: CORES[z], 'stroke-width': .8, 'vector-effect': 'non-scaling-stroke' }, camadas.berlim);
    });
    var oeste = el('path', { d: D.berlim.US + D.berlim.UK + D.berlim.FR, fill: 'url(#h-lacre)', stroke: 'none', class: 'm-camada' }, camadas.berlim);

    function linha(d, classe, g) { return el('path', { d: d, class: 'm-linha m-desenho ' + classe, pathLength: 1 }, g); }
    var fronteira = linha(D.fronteira, 'm-fronteira', camadas.fronteira);
    var muroDentro = linha(D.muroDentro, 'm-muro', camadas.muro);
    var muroFora = linha(D.muroFora, 'm-muro', camadas.muro);

    var P = D.pontos;
    var corredores = ['hamburgo', 'hanover', 'frankfurt'].map(function (c) {
      return el('line', { x1: P[c][0], y1: P[c][1], x2: P.berlim[0], y2: P.berlim[1], class: 'm-linha m-corredor', 'data-tracejado': '1' }, camadas.corredores);
    });
    var avioes = [];
    corredores.forEach(function (ln, i) { for (var k = 0; k < 3; k++) avioes.push({ c: ['hamburgo', 'hanover', 'frankfurt'][i], fase: k / 3 + i * 0.11, n: el('circle', { class: 'm-aviao', 'data-r': 3.4 }, camadas.corredores) }); });

    var regua = linha('M' + P.helmstedt.join(',') + 'L' + P.berlim.join(','), 'm-regua', camadas.regua);

    var pontos = {};
    ['hamburgo', 'hanover', 'frankfurt'].forEach(function (c) { pontos[c] = el('circle', { cx: P[c][0], cy: P[c][1], class: 'm-ponto', 'data-r': 3.2, 'data-grupo': 'cidades' }, camadas.pontos); });
    pontos.estrela = el('path', { class: 'm-estrela', 'data-estrela': '1' }, camadas.pontos);
    pontos.ilha = el('circle', { cx: P.berlim[0], cy: P.berlim[1], fill: 'rgba(158,42,43,.85)', stroke: '#F6ECD6', 'data-r': 7 }, camadas.pontos);
    pontos.pulso = el('circle', { class: 'm-pulso', 'data-r': 6 }, camadas.pontos);
    pontos.pulsoCentro = el('circle', { fill: '#9E2A2B', stroke: '#F6ECD6', 'data-r': 3.6 }, camadas.pontos);

    var rotulos = {};
    Object.keys(ROTULOS).forEach(function (id) {
      var r = ROTULOS[id], p = xy(r[0], r[1]);
      var t = el('text', { x: p[0], y: p[1], class: 'm-rotulo' + (r[3] ? ' m-rotulo--' + r[3] : ''), 'dominant-baseline': 'middle' }, camadas.rotulos);
      t.textContent = r[2];
      rotulos[id] = t;
    });

    quadro.appendChild(svg);
    return { svg: svg, camadas: camadas, zonas: zonas, setores: setores, oeste: oeste, fronteira: fronteira, muroDentro: muroDentro, muroFora: muroFora, corredores: corredores, avioes: avioes, regua: regua, pontos: pontos, rotulos: rotulos };
  }

  /* -------------------------------------------------- escala: texto e pontos com tamanho fixo na tela */
  function estrela(cx, cy, r) {
    var s = '';
    for (var i = 0; i < 10; i++) { var ang = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; s += (i ? 'L' : 'M') + (cx + rr * Math.cos(ang)).toFixed(3) + ',' + (cy + rr * Math.sin(ang)).toFixed(3); }
    return s + 'Z';
  }

  function Mapa(fig) {
    this.fig = fig;
    this.quadro = fig.querySelector('.mapa-vivo__quadro');
    this.legenda = fig.querySelector('.mapa-vivo__legenda');
    this.contadorBox = fig.querySelector('.mapa-vivo__contador');
    this.m = montar(this.quadro);
    this.vb = VISTAS.berlim.slice();
    this.atual = null;
    this.pulsoEm = null;
    var self = this;
    window.addEventListener('resize', function () { self.escala(); });
    this.escala();
    this.loopAvioes();
  }

  Mapa.prototype.escala = function () {
    var w = this.quadro.clientWidth || 600, h = this.quadro.clientHeight || 600;
    var s = Math.max(this.vb[2] / w, this.vb[3] / h);
    this.s = s;
    var px = w < 520 ? 10.5 : 12.5;
    var m = this.m;
    m.camadas.rotulos.style.fontSize = (px * s) + 'px';
    m.camadas.rotulos.style.strokeWidth = (px * s * .42) + 'px';
    m.svg.querySelectorAll('[data-r]').forEach(function (c) { c.setAttribute('r', parseFloat(c.getAttribute('data-r')) * s); c.setAttribute('stroke-width', 1.2 * s); });
    var P = D.pontos;
    m.pontos.estrela.setAttribute('d', estrela(P.berlim[0], P.berlim[1], 7.5 * s));
    m.pontos.estrela.setAttribute('stroke-width', 1 * s);
    m.corredores.forEach(function (c) { c.style.strokeDasharray = (6 * s) + ' ' + (5 * s); });
    m.svg.querySelectorAll('pattern[data-px]').forEach(function (p) {
      var t = parseFloat(p.getAttribute('data-px')) * s, r = p.children;
      p.setAttribute('width', t); p.setAttribute('height', t);
      r[0].setAttribute('width', t); r[0].setAttribute('height', t);
      r[1].setAttribute('width', t * parseFloat(p.getAttribute('data-larg'))); r[1].setAttribute('height', t);
    });
    if (this.pulsoEm) { m.pontos.pulso.setAttribute('cx', this.pulsoEm[0]); m.pontos.pulso.setAttribute('cy', this.pulsoEm[1]); m.pontos.pulsoCentro.setAttribute('cx', this.pulsoEm[0]); m.pontos.pulsoCentro.setAttribute('cy', this.pulsoEm[1]); }
  };

  Mapa.prototype.irPara = function (alvo) {
    var self = this, de = this.vb.slice(), dur = calmo ? 0 : 1500, t0 = null, estreito = window.innerWidth <= 860, ult = 0;
    cancelAnimationFrame(this._raf);
    if (de.every(function (v, i) { return Math.abs(v - alvo[i]) < alvo[2] * 1e-4; })) return;   /* mesma vista: nada a mover */
    function quadro(t) {
      if (!t0) t0 = t;
      var p = dur ? Math.min(1, (t - t0) / dur) : 1;
      if (estreito && p < 1 && t - ult < 30) { self._raf = requestAnimationFrame(quadro); return; }
      ult = t;
      var e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      // zoom em escala logarítmica: a câmera não "pula" quando aproxima muito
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
      if (!ln.classList.contains('desenhada') && !ln.classList.contains('apagada')) return;
      ln.style.transition = 'none'; ln.classList.remove('desenhada', 'apagada');
      void ln.getBoundingClientRect(); ln.style.transition = '';
    }
  }

  Mapa.prototype.aplicar = function (nome) {
    var E = ESTADOS[nome];
    if (!E || nome === this.atual) return;
    var anterior = this.atual;
    this.atual = nome;
    var m = this.m, self = this;
    this.irPara(VISTAS[E.vista]);
    m.svg.setAttribute('data-fase', E.fase);

    // zonas de 1945, depois duas Alemanhas, depois uma
    var fillFase = function (z) {
      if (E.fase === 'duas') return z === 'SU' ? 'url(#h-sepia)' : '#F3E9D2';
      if (E.fase === 'um') return '#EADBB8';
      return CORES[z];
    };
    m.zonas.forEach(function (p) {
      var z = p.getAttribute('data-z');
      p.setAttribute('fill', fillFase(z));
      p.style.transitionDelay = E.zonas === 'seq' ? (parseInt(p.getAttribute('data-ordem'), 10) * 520 + 500) + 'ms' : '0ms';
      p.classList.toggle('acesa', !!E.zonas);
    });
    m.setores.forEach(function (p) {
      p.style.transitionDelay = E.setores === 'seq' ? (parseInt(p.getAttribute('data-ordem'), 10) * 520 + 700) + 'ms' : '0ms';
      p.classList.toggle('acesa', !!E.setores);
    });
    m.camadas.berlim.style.opacity = E.berlim ? 1 : 0;
    m.oeste.style.opacity = E.oeste ? 1 : 0;

    // linhas que se desenham
    m.camadas.muro.style.opacity = E.muro ? 1 : 0;
    if (E.muro) {
      var atrasoBase = anterior ? 700 : 300;
      if (E.muro === 'apagar') { modoLinha(m.muroDentro, 'apagar', 600); modoLinha(m.muroFora, 'apagar', 900); }
      else if (E.muro === 'fixo') { modoLinha(m.muroDentro, 'fixo'); modoLinha(m.muroFora, 'fixo'); }
      else { modoLinha(m.muroDentro, E.muro, atrasoBase); modoLinha(m.muroFora, E.muro, atrasoBase + 1500); }
    } else { modoLinha(m.muroDentro, 'oculto'); modoLinha(m.muroFora, 'oculto'); }

    m.camadas.fronteira.style.opacity = E.fronteira ? 1 : 0;
    modoLinha(m.fronteira, E.fronteira || 'oculto', E.fronteira === 'desenhar' ? 900 : 300);
    m.camadas.regua.style.opacity = E.regua ? 1 : 0;
    modoLinha(m.regua, E.regua ? 'desenhar' : 'oculto', 900);
    m.camadas.corredores.style.opacity = E.corredores ? 1 : 0;
    this.avioesAtivos = !!E.corredores;

    // pontos
    m.pontos.estrela.style.opacity = E.estrela ? 1 : 0;
    m.pontos.ilha.style.opacity = E.ilha ? 1 : 0;
    ['hamburgo', 'hanover', 'frankfurt'].forEach(function (c) { m.pontos[c].style.opacity = E.cidades ? 1 : 0; });
    this.pulsoEm = E.pulso ? D.pontos[E.pulso] : null;
    m.pontos.pulso.style.opacity = m.pontos.pulsoCentro.style.opacity = E.pulso ? 1 : 0;

    // rótulos sobem um a um
    Object.keys(m.rotulos).forEach(function (id) {
      var i = (E.rotulos || []).indexOf(id);
      var t = m.rotulos[id];
      t.style.transitionDelay = i >= 0 ? (900 + i * 260) + 'ms' : '0ms';
      t.classList.toggle('visivel', i >= 0);
    });

    // legenda e contador
    if (this.legenda) this.legenda.textContent = E.legenda;
    if (this.contadorBox) {
      var box = this.contadorBox;
      if (E.contador) {
        box.querySelector('.contador__unidade').textContent = E.contador[1];
        var num = box.querySelector('.contador__numero');
        box.classList.add('ativo');
        if (window.Atlas) window.Atlas.contar(num, E.contador[0], 1700); else num.textContent = E.contador[0];
      } else box.classList.remove('ativo');
    }
    this.escala();
  };

  Mapa.prototype.loopAvioes = function () {
    var self = this, P = D.pontos;
    function q(t) {
      if (self.avioesAtivos && !calmo) {
        self.m.avioes.forEach(function (a) {
          var f = ((t / 5200) + a.fase) % 1, o = P[a.c];
          a.n.setAttribute('cx', o[0] + (P.berlim[0] - o[0]) * f);
          a.n.setAttribute('cy', o[1] + (P.berlim[1] - o[1]) * f);
          a.n.style.opacity = f < .08 ? f / .08 : f > .92 ? (1 - f) / .08 : 1;
        });
      }
      requestAnimationFrame(q);
    }
    requestAnimationFrame(q);
  };

  /* -------------------------------------------------- ligar à rolagem da história */
  function iniciar() {
    var fig = document.querySelector('[data-mapa-vivo="muro"]');
    if (!fig || !D) return;
    var mapa = new Mapa(fig);
    window.AtlasMapaMuro = mapa;
    var passos = document.querySelectorAll('[data-estado]');
    var inicial = fig.getAttribute('data-inicial') || (passos[0] && passos[0].getAttribute('data-estado'));
    if (fig.hasAttribute('data-demo')) return; // a página do Design System controla por botões
    mapa.aplicar(inicial || 'anel');
    if (!('IntersectionObserver' in window)) return;
    var estreito = window.matchMedia('(max-width: 860px)').matches;
    var io = new IntersectionObserver(function (ent) {
      ent.forEach(function (e) { if (e.isIntersecting) { var f = function () { mapa.aplicar(e.target.getAttribute('data-estado')); }; if (window.Atlas && window.Atlas.depois) window.Atlas.depois(f); else f(); } });
    }, { rootMargin: estreito ? '-58% 0px -30% 0px' : '-45% 0px -45% 0px' });
    passos.forEach(function (p) { io.observe(p); });
  }
  window.AtlasEstadosMuro = ESTADOS;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
