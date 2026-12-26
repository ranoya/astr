//
// -- ASTEROIDS ENGINE  0.1 ------------------------------------------------------------------
//
// Motor pequeno para jogos e experimentos 2D na web. O mesmo arquivo funciona numa página avulsa e
// dentro do Canvas Infinito: ele percebe onde está, e o código do jogo não muda.
//
//   <script src="https://astr2dengine.vercel.app/asteroids.js"><\/script>
//
//   let nave = newAstrObj();
//   nave.draw = function (ctx) { ctx.strokeRect(-10, -10, 20, 20); };
//   nave.keyAction("d", null, "direita");
//   nave.onEnterFrame = function () { if (this.keyMatrix.d) this.x += 4; };
//   createAstrStage(nave, "center center");
//
// FUNÇÕES
//   newAstrObj()                                 cria um objeto (o "MovieClip" do engine)
//   cloneAstrObj(obj)                            cópia independente, com os valores atuais e os filhos
//   createAstrStage(obj, coordsystem, place)     cria o Stage, com obj como raiz; devolve o Stage
//       coordsystem  onde fica o ponto (0, 0): "top left" (padrão), "center center", "bottom right"...
//                    x cresce para a direita e y para baixo, sempre
//       place        seletor de um elemento ("#meudiv", "#meudiv .jogo"). Sem ele: a página toda ou,
//                    no Canvas Infinito, o fundo do canvas, por baixo das janelas
//       Criar outro Stage no mesmo lugar encerra o anterior (dá para rodar o código de novo à vontade).
//
// AstrObj
//   x, y, rotation (graus, sentido horário), scale, alpha (0 a 1), visible
//   framerate        quadros por segundo; null = o mesmo da raiz (na raiz, null = 60)
//   currentFrame     quantos quadros já rodou
//   play()  pause()  a pausa vale para o objeto e para tudo o que está dentro dele
//   onEnterFrame()   roda a cada quadro do objeto
//   draw(ctx)        desenha o objeto, com o (0, 0) nele mesmo; ctx é o contexto 2D do <canvas>
//   children, parent, addChild(obj), removeChild(obj)
//   stage            o Stage em que está (null fora dele)
//   keyMatrix        teclas apertadas agora: this.keyMatrix.a, .space, .up, .down, .left, .right, .enter
//   keyAction(tecla, função, rótulo)
//       a função roda uma vez a cada aperto, com this = o objeto. Sem função, só declara a tecla (para
//       ela aparecer nos controles e ser usada por keyMatrix). "w+space" é uma ação conjunta: roda
//       quando as duas estão apertadas, no lugar da ação da tecla que completou o par.
//
// Stage
//   root, left, right, top, bottom, width, height    a parte visível agora, nas coordenadas do Stage
//   remove()                                         encerra
//
// Na página avulsa, as funções próprias do Canvas Infinito (setPan, setZoom, miniMap, newwindow...) existem,
// mas não fazem nada, para que o código que as usa não pare com erro.
//
(function () {
  'use strict';

  var FPS = 60, stages = [];

  // ---- onde estamos ----
  function noCanvas() {
    return !!(document.getElementById('viewport') && document.getElementById('canvas') &&
      typeof window.widget === 'function' && !window.widget._astrVazia);
  }
  if (!noCanvas()) {
    var avisou = false;
    ('openconsole setTheme setTempTheme groovy ungroovy svg html newwindow newpermawindow newdoc newpermadoc newsdoc newpermasdoc ' +
     'registerLazyFrame newframe newpermaframe newidoc newpermaidoc newsidoc newpermasidoc run permarun rundoc runpermadoc runsdoc ' +
     'runpermasdoc polaroid help connect disconnect highlight nohighlight exist draw removedraw cleardraw dataout datain linkdata ' +
     'unlinkdata multicolor singlecolor snap nosnap setZoom setPan miniMap noMiniMap tilt inertia noinertia centerControls ' +
     'bottomControls setTransparentBackground setOpaqueBackground setBackground transitionBackground center centerlastframe ' +
     'setPosition widget removewidget lock unlock lockall unlockall remove removeall savestate state floatdevmode superdevmode ' +
     'devmode nodev code coderun samewindowcoderun recovercode').split(' ').forEach(function (n) {
      if (window[n] !== undefined || (n === 'draw' && window.p5)) return; // nunca passa por cima do que a página já tem
      var f = function () {
        if (!avisou) { avisou = true; console.info('Asteroids Engine: ' + n + '() é do Canvas Infinito; fora dele, essas funções não têm efeito.'); }
        return n === 'exist' ? false : n === 'dataout' ? { send: function () {} } : n === 'datain' ? { get: function () {}, all: function () { return {}; } } : null;
      };
      f._astrVazia = true;
      window[n] = f;
    });
  }

  // ---- teclas: um nome só para cada uma, sempre em minúsculas ----
  var NOMES = { ' ': 'space', spacebar: 'space', 'espaço': 'space', espaco: 'space', arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right', esc: 'escape', control: 'ctrl', 'return': 'enter' };
  function nome(k) { k = String(k).toLowerCase(); if (k !== ' ') k = k.trim(); return NOMES[k] || k; }
  function nomeAcao(k) { k = String(k); return k.length > 1 && k.indexOf('+') > 0 ? k.split('+').map(nome).sort().join('+') : nome(k); }
  var ROTULOS = { space: 'ESPAÇO', up: '↑', down: '↓', left: '←', right: '→', enter: 'ENTER', escape: 'ESC' };
  function rotulo(k) { return ROTULOS[k] || k.toUpperCase(); }

  // ---- AstrObj ----
  function oculto(o, k, v) { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); }
  var BASE = {
    x: 0, y: 0, rotation: 0, scale: 1, alpha: 1, visible: true,
    framerate: null, currentFrame: 0, playing: true,
    play: function () { this.playing = true; return this; },
    pause: function () { this.playing = false; return this; },
    onEnterFrame: null,
    draw: null,
    addChild: function (o) {
      if (!o || !o._astr) { console.error('addChild: o argumento precisa ser um AstrObj, criado com newAstrObj().'); return null; }
      for (var p = this; p; p = p.parent) if (p === o) { console.error('addChild: um objeto não pode ficar dentro de si mesmo.'); return null; }
      if (o.parent) o.parent.removeChild(o);
      this.children.push(o); o.parent = this; ligar(o, this.stage);
      return o;
    },
    removeChild: function (o) {
      var i = this.children.indexOf(o); if (i < 0) return null;
      this.children.splice(i, 1); o.parent = null; ligar(o, null);
      return o;
    },
    keyAction: function (tecla, funcao, texto) {
      this.keyActions[nomeAcao(tecla)] = { run: typeof funcao === 'function' ? funcao : null, label: texto === undefined ? '' : String(texto), keys: String(tecla) };
      return this;
    }
  };
  window.newAstrObj = function () {
    var o = Object.assign({}, BASE);
    o.children = []; o.keyMatrix = {}; o.keyActions = {};
    oculto(o, 'parent', null); oculto(o, 'stage', null); oculto(o, '_astr', true); oculto(o, '_acc', 0);
    return o;
  };
  function ligar(o, stage) { // entra num Stage (ou sai): vale para o objeto e para os filhos
    o.stage = stage; o._acc = 0;
    Object.keys(o.keyMatrix).forEach(function (k) { delete o.keyMatrix[k]; });
    if (stage) Object.keys(stage._apertadas).forEach(function (k) { o.keyMatrix[k] = true; });
    o.children.forEach(function (c) { ligar(c, stage); });
  }

  window.cloneAstrObj = function (orig) {
    if (!orig || !orig._astr) { console.error('cloneAstrObj: o argumento precisa ser um AstrObj.'); return null; }
    var feitos = new Map();
    (function criar(o) { feitos.set(o, window.newAstrObj()); o.children.forEach(criar); })(orig);
    function copia(v) { // arrays e objetos simples são copiados; funções, imagens e outros AstrObj são os mesmos
      if (!v || typeof v !== 'object') return v;
      if (feitos.has(v)) return feitos.get(v);
      var p = Object.getPrototypeOf(v);
      if (v._astr || !(Array.isArray(v) || p === Object.prototype || p === null)) return v;
      var n = Array.isArray(v) ? [] : {};
      feitos.set(v, n);
      Object.keys(v).forEach(function (k) { n[k] = copia(v[k]); });
      return n;
    }
    (function encher(o) {
      var n = feitos.get(o);
      Object.keys(o).forEach(function (k) { if (k !== 'children' && k !== 'keyMatrix') n[k] = copia(o[k]); });
      o.children.forEach(function (c) { var m = feitos.get(c); n.children.push(m); m.parent = n; encher(c); });
    })(orig);
    return feitos.get(orig);
  };

  function percorrer(o, f) { if (!o) return; f(o); o.children.slice().forEach(function (c) { percorrer(c, f); }); }
  function falhou(o, onde, e) { // um erro não derruba o resto nem se repete a cada quadro
    console.error('Asteroids Engine: erro em ' + onde + (o.name ? ' de "' + o.name + '"' : '') + ':', e);
  }

  // ---- lugares onde o Stage pode ficar ----
  function eixos(texto) {
    var v = null, h = null, meio = 0;
    String(texto === undefined || texto === null ? 'top left' : texto).toLowerCase().split(/[\s,\-_]+/).forEach(function (w) {
      if (w === 'top') v = 0; else if (w === 'bottom') v = 1; else if (w === 'left') h = 0; else if (w === 'right') h = 1;
      else if (w === 'center' || w === 'middle') meio++;
      else if (w) console.warn('createAstrStage: "' + w + '" não é uma posição; use top, bottom, left, right ou center.');
    });
    while (meio-- > 0) { if (v === null) v = 0.5; else if (h === null) h = 0.5; }
    return { v: v === null ? 0 : v, h: h === null ? 0 : h };
  }
  function vistaCanvas() {
    var m = /scale\(([-\d.e]+)\)\s*translate\(([-\d.e]+)px(?:,\s*([-\d.e]+)px)?/.exec(document.getElementById('canvas').style.transform || '');
    var vp = document.getElementById('viewport'), z = m ? +m[1] : 1;
    return { z: z, x: m ? -m[2] : 0, y: m ? -(m[3] || 0) : 0, W: vp.clientWidth, H: vp.clientHeight };
  }
  // cada lugar devolve { el, antes, estilo, medir() }; medir: W e H em pixels, z = zoom, x e y = (0,0) na tela
  function lugarFundo(eixo) {
    var i = vistaCanvas(), ox = i.x + eixo.h * i.W / i.z, oy = i.y + eixo.v * i.H / i.z; // fixo no canvas: acompanha pan e zoom
    return { el: document.getElementById('viewport'), antes: document.getElementById('canvas'), estilo: 'position:absolute;inset:0;pointer-events:none;',
      medir: function () { var v = vistaCanvas(); return { W: v.W, H: v.H, z: v.z, n: 1, x: (ox - v.x) * v.z, y: (oy - v.y) * v.z }; },
      espera: function () { return !!document.querySelector('#canvas .win.maximized'); } };
  }
  function lugarElemento(el, eixo, pagina) {
    if (!pagina) {
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      if (!el.clientHeight) { el.style.height = '400px'; console.warn('createAstrStage: o elemento não tinha altura; usei 400px. Defina a altura dele no CSS.'); }
    }
    return { el: el, antes: null, estilo: (pagina ? 'position:fixed;pointer-events:none;' : 'position:absolute;') + 'inset:0;',
      medir: function () {
        var W = pagina ? window.innerWidth : el.clientWidth, H = pagina ? window.innerHeight : el.clientHeight;
        var n = pagina || !el.offsetWidth ? 1 : el.getBoundingClientRect().width / el.offsetWidth; // nitidez dentro de janelas ampliadas
        return { W: W, H: H, z: 1, n: n || 1, x: eixo.h * W, y: eixo.v * H };
      }, espera: function () { return false; } };
  }

  // ---- Stage ----
  window.createAstrStage = function (raiz, coordsystem, place) {
    if (!raiz || !raiz._astr) { console.error('createAstrStage: o primeiro argumento precisa ser um AstrObj, criado com newAstrObj().'); return null; }
    var stage = { root: raiz, left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 };
    oculto(stage, '_apertadas', {});
    var eixo = eixos(coordsystem), canvasInf = noCanvas(), vivo = true;
    var lugar, cv, ctx, raf, antes, voltas = 0, controles = null, porCodigo = {}, porToque = {};

    stage.remove = function () {
      if (!vivo) return; vivo = false;
      cancelAnimationFrame(raf);
      document.removeEventListener('DOMContentLoaded', iniciar);
      window.removeEventListener('keydown', desceu, true); window.removeEventListener('keyup', subiu, true); window.removeEventListener('blur', soltar);
      if (cv) cv.remove();
      if (raiz.stage === stage) ligar(raiz, null);
      var i = stages.indexOf(stage); if (i >= 0) stages.splice(i, 1);
      if (controles) { var t = controles.titulo; controles = null; if (window.exist(t)) window.remove(t); }
    };

    function iniciar() {
      if (!vivo) return;
      var el = null;
      if (place !== undefined && place !== null && place !== '') {
        try { el = typeof place === 'string' ? document.querySelector(place) : place; } catch (e) {}
        if (!el) { console.error('createAstrStage: não encontrei "' + place + '" na página.'); vivo = false; return; }
      }
      lugar = el ? lugarElemento(el, eixo, false) : canvasInf ? lugarFundo(eixo) : lugarElemento(document.body, eixo, true);
      stages.slice().forEach(function (s) { if (s._el === lugar.el || s.root === raiz) s.remove(); }); // um Stage por lugar
      oculto(stage, '_el', lugar.el); stages.push(stage);
      if (raiz.parent) raiz.parent.removeChild(raiz);
      cv = document.createElement('canvas');
      cv.className = 'astr-stage';
      cv.style.cssText = lugar.estilo + 'width:100%;height:100%;display:block;margin:0';
      lugar.el.insertBefore(cv, lugar.antes);
      ctx = cv.getContext('2d');
      ligar(raiz, stage);
      medir();
      window.addEventListener('keydown', desceu, true); window.addEventListener('keyup', subiu, true); window.addEventListener('blur', soltar);
      if (canvasInf) janelaControles();
      antes = performance.now(); raf = requestAnimationFrame(quadro);
    }

    var M;
    function medir() {
      M = lugar.medir();
      stage.left = -M.x / M.z; stage.top = -M.y / M.z;
      stage.width = M.W / M.z; stage.height = M.H / M.z;
      stage.right = stage.left + stage.width; stage.bottom = stage.top + stage.height;
    }

    // cada objeto acumula tempo até completar um quadro seu: a velocidade não depende do monitor
    function avancar(o, dt) {
      if (!o.playing || o.stage !== stage) return;
      var fps = o.framerate === null || o.framerate === undefined ? (raiz.framerate || FPS) : o.framerate;
      var q = dt * fps, r = Math.round(q);
      if (r > 0 && Math.abs(q - r) < 0.12) q = r; // monitor quase no mesmo ritmo: um quadro por tela, sem tremer
      o._acc += q;
      while (o._acc >= 1 - 1e-6) {
        o._acc -= 1; o.currentFrame++;
        if (typeof o.onEnterFrame === 'function') {
          try { o.onEnterFrame(); } catch (e) { falhou(o, 'onEnterFrame', e); o.playing = false; return; }
        }
        if (!o.playing || o.stage !== stage) return;
      }
      o.children.slice().forEach(function (c) { avancar(c, dt); });
    }
    function pintar(o) {
      if (!o.visible || o.alpha <= 0) return;
      ctx.save();
      ctx.translate(o.x, o.y); ctx.rotate(o.rotation * Math.PI / 180); ctx.scale(o.scale, o.scale); ctx.globalAlpha *= Math.min(1, o.alpha);
      if (typeof o.draw === 'function') {
        ctx.save(); ctx.beginPath();
        try { o.draw(ctx); } catch (e) { falhou(o, 'draw', e); o.draw = null; }
        ctx.restore();
      }
      o.children.forEach(pintar);
      ctx.restore();
    }

    function quadro(agora) {
      if (!vivo) return;
      if (!lugar.el.isConnected || (controles && !controles.win.isConnected)) { stage.remove(); return; } // fechar os controles encerra
      raf = requestAnimationFrame(quadro);
      var dt = Math.min(0.1, Math.max(0, agora - antes) / 1000); antes = agora;
      medir();
      if (!lugar.espera()) avancar(raiz, dt);
      if (!vivo) return;
      var k = (window.devicePixelRatio || 1) * Math.min(4, M.n), W = Math.round(M.W * k), H = Math.round(M.H * k);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.setTransform(k * M.z, 0, 0, k * M.z, M.x * k, M.y * k);
      ctx.strokeStyle = ctx.fillStyle = getComputedStyle(lugar.el).color; // cor padrão: a do texto, para aparecer em qualquer tema
      ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round'; ctx.globalAlpha = 1;
      pintar(raiz);
      if (canvasInf && ++voltas % 20 === 0) janelaControles();
      if (controles) controles.pintar();
    }

    // ---- teclas ----
    function declaradas() { // { tecla: rótulo } de toda a árvore, e as ações conjuntas
      var t = {}, c = {};
      percorrer(raiz, function (o) {
        Object.keys(o.keyActions).forEach(function (k) {
          var a = o.keyActions[k];
          if (k.length > 1 && k.indexOf('+') > 0) { c[k] = c[k] || { label: a.label, keys: a.keys.split('+').map(nome) }; k.split('+').forEach(function (p) { t[p] = t[p] || ''; }); }
          else t[k] = t[k] || a.label;
        });
      });
      return { teclas: t, juntas: c };
    }
    function atualizar() { // junta teclado e toque; dispara as ações das teclas que acabaram de descer
      var agora = {}, k;
      for (k in porCodigo) agora[porCodigo[k]] = true;
      for (k in porToque) agora[porToque[k]] = true;
      var A = stage._apertadas, novas = Object.keys(agora).filter(function (n) { return !A[n]; });
      Object.keys(A).forEach(function (n) { if (!agora[n]) { delete A[n]; percorrer(raiz, function (o) { delete o.keyMatrix[n]; }); } });
      novas.forEach(function (n) {
        A[n] = true;
        percorrer(raiz, function (o) { o.keyMatrix[n] = true; });
        percorrer(raiz, function (o) {
          if (o.stage !== stage) return;
          var maior = 1, rodar = [n];
          Object.keys(o.keyActions).forEach(function (c) {
            var p = c.length > 1 ? c.split('+') : [c];
            if (p.length < 2 || p.indexOf(n) < 0 || !p.every(function (x) { return A[x]; })) return;
            if (p.length > maior) { maior = p.length; rodar = [c]; } else if (p.length === maior) rodar.push(c);
          });
          rodar.forEach(function (c) {
            var a = o.keyActions[c];
            if (a && a.run) try { a.run.call(o, c); } catch (e) { falhou(o, 'keyAction("' + c + '")', e); }
          });
        });
      });
    }
    function soltar() { porCodigo = {}; porToque = {}; if (vivo) atualizar(); }
    function digitando(e) { var t = e.target; return !!(t && t.closest && t.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"]')); }
    function desceu(e) {
      if (e.ctrlKey && e.key !== 'Control' || e.metaKey || e.altKey) return;
      if (canvasInf ? !(controles && controles.sobre) : digitando(e)) return;
      var n = nome(e.key), d = declaradas().teclas, tem = Object.prototype.hasOwnProperty.call(d, n);
      if (tem) { e.preventDefault(); if (canvasInf) e.stopImmediatePropagation(); } // só as declaradas deixam de ir para a página
      if (canvasInf && !tem) return;
      var c = e.code || n;
      if (porCodigo[c]) return; // repetição automática do teclado
      porCodigo[c] = n; atualizar();
    }
    function subiu(e) { var c = e.code || nome(e.key); if (porCodigo[c]) { delete porCodigo[c]; atualizar(); } }

    // ---- Canvas Infinito: janela de controles, em forma de widget ----
    function janelaControles() {
      var d = declaradas(), ks = Object.keys(d.teclas), sig = JSON.stringify(d);
      if (controles) { if (controles.sig !== sig) controles.montar(d, sig); return; }
      if (!ks.length) return;
      css();
      var titulo = 'Controles', i = 1; while (window.exist(titulo)) titulo = 'Controles ' + (++i);
      var v = vistaCanvas(), estreita = v.W < 760, junto = Object.keys(d.juntas).length ? 20 : 0;
      var w = estreita ? v.W - 76 : Math.min(v.W - 24, Math.max(300, 40 + ks.reduce(function (s, k) { return s + (k === 'space' ? 150 : 78); }, 0)));
      var h = 142 + junto, fn = 'appastrcontroles', eu;
      window[fn] = function (id) { eu = document.getElementById(id); };
      var win = window.run(titulo, fn, {}, w / v.z, h / v.z);
      win._minH = 110;
      window.widget(titulo, w, h, estreita ? 12 : Math.round((v.W - w) / 2), v.H - h - 76);
      eu.style.position = 'relative';
      var c = controles = { win: win, titulo: titulo, sobre: false, sig: '', botoes: [],
        montar: function (d, sig) {
          c.sig = sig;
          eu.innerHTML = '<div class="astr"><div class="astr-ks"></div><div class="astr-j"></div><div class="astr-s" role="status"></div></div>';
          var g = eu.querySelector('.astr-ks');
          c.botoes = Object.keys(d.teclas).map(function (k) {
            var b = document.createElement('button'), s = document.createElement('small');
            b.type = 'button'; b.tabIndex = -1; b.textContent = rotulo(k); b.dataset.k = k; if (k === 'space') b.style.flexGrow = 2.2;
            s.textContent = d.teclas[k]; if (d.teclas[k]) b.appendChild(s);
            b.addEventListener('pointerdown', function (e) {
              if (e.button) return;
              e.preventDefault(); e.stopPropagation(); window.focus();
              try { b.setPointerCapture(e.pointerId); } catch (x) {}
              porToque[e.pointerId] = k; atualizar();
            });
            ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { b.addEventListener(t, function (e) { if (porToque[e.pointerId]) { delete porToque[e.pointerId]; atualizar(); } }); });
            b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
            g.appendChild(b); return b;
          });
          var j = Object.keys(d.juntas);
          eu.querySelector('.astr-j').textContent = j.map(function (k) { var a = d.juntas[k]; return a.keys.map(rotulo).join(' + ') + (a.label ? ': ' + a.label : ''); }).join('  ·  ');
        },
        pintar: function () {
          c.botoes.forEach(function (b) { b.classList.toggle('on', !!stage._apertadas[b.dataset.k]); });
          var s = eu.querySelector('.astr-s'), toque = window.matchMedia && matchMedia('(hover: none)').matches;
          var t = c.sobre ? (document.hasFocus() ? 'Teclado ligado' : 'Clique aqui para ligar o teclado') : toque ? 'Toque nas teclas' : 'Mouse aqui para usar o teclado';
          if (s.textContent !== t) s.textContent = t;
        } };
      win.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        c.sobre = true;
        var a = document.activeElement; if (a && a.tagName === 'IFRAME') { a.blur(); window.focus(); }
      });
      win.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') { c.sobre = false; porCodigo = {}; if (vivo) atualizar(); } });
      c.montar(d, sig);
    }

    if (document.body && (!place || typeof place !== 'string' || document.readyState !== 'loading' || document.querySelector(place))) iniciar();
    else document.addEventListener('DOMContentLoaded', iniciar); // script no <head>: espera a página existir
    return stage;
  };

  function css() {
    if (document.getElementById('astr-css')) return;
    var s = document.createElement('style'); s.id = 'astr-css';
    s.textContent = '.astr{position:absolute;inset:0;padding:10px 12px;display:flex;flex-direction:column;gap:6px;color:var(--text);font-size:12px;overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}' +
      '.astr-ks{flex:1;min-height:0;display:flex;gap:6px;touch-action:none}' +
      '.astr button{flex:1 1 0;min-width:0;padding:2px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:inherit;font-size:15px;font-weight:700;color:var(--text);' +
      'background:var(--win-header);border:1px solid var(--win-border);border-bottom-width:3px;border-radius:4px;cursor:pointer;touch-action:none}' +
      '.astr button small{font-weight:400;font-size:11px;color:var(--muted)}' +
      '.astr button.on{background:var(--accent);border-color:var(--accent);color:var(--accent-text)}.astr button.on small{color:inherit}' +
      '.astr-j:empty{display:none}.astr-s{color:var(--muted)}';
    document.head.appendChild(s);
  }
})();