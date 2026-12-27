var astrisalreadyloaded = true; // para saber se o engine já foi carregado, antes de carregá-lo de novo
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
//   x, y, scale, rotate (graus, sentido horário)
//                    basta atribuir: o objeto aparece assim no próximo quadro. São sempre em relação ao pai
//                    (mover, girar ou ampliar o pai leva os filhos junto); na raiz, em relação ao (0, 0) do Stage
//   scaleX, scaleY   deformam só a largura ou só a altura; multiplicam o scale (negativo espelha)
//   width, height    o tamanho do box de referência do objeto; mudar esses valores não deforma nada
//   autosize         true (padrão): width e height são calculados sozinhos, a partir do que o draw() desenha e
//                    dos filhos visíveis. false: valem os números que você atribuir (até lá, os últimos medidos)
//       O tamanho já inclui a escala do objeto e a espessura das linhas, e é medido nos eixos do próprio
//       objeto: girar não o altera. Para medir, o engine pode chamar o draw() fora da tela. Desenhos com
//       Path2D não são medidos; nesse caso, use autosize = false.
//   box              onde fica o box em relação ao (0, 0) do objeto: box.left, box.top, box.right, box.bottom.
//                    Mesma medida de width e height (box.right - box.left = width). Só para leitura
//   visible          true (padrão). false: o objeto e o que está dentro dele não aparecem, mas continuam
//                    funcionando (onEnterFrame, teclas, tamanho)
//   alpha            opacidade, de 0 a 1
//   gravity          para onde o objeto se desloca sozinho: null ou "none" (padrão, nenhum lugar), "top", "bottom",
//                    "left", "right", ou outro AstrObj, que passa a atrair este para a posição x, y dele
//   gravityForce     a intensidade (padrão 0; negativo inverte o sentido)
//   gravityMode      null ou "fixed" (padrão): movimento constante, de gravityForce unidades por quadro do objeto.
//                    Qualquer outro valor ("accelerate", por exemplo): aceleração; a cada quadro, a velocidade
//                    aumenta gravityForce
//   gravitySpeedX, gravitySpeedY    a velocidade acumulada no modo com aceleração, em unidades por quadro. Pode ser
//                    alterada: gravitySpeedY = -8 é um pulo; gravitySpeedY = 0, um pouso. Sem gravity ou no modo
//                    constante, volta a 0. Com gravityForce = 0, o objeto segue na velocidade em que estava
//       A gravidade vale dentro do pai: se o pai também se move, os dois movimentos se somam. Atraído por um objeto,
//       no modo constante ele para ao chegar; com aceleração, passa do ponto e volta, ou fica em órbita.
//       Ela age antes do onEnterFrame, que pode corrigir a posição (um chão, por exemplo).
//   materialState    "solid" (padrão), "gaseous" ou "liquid"
//       solid com solid    o movimento é barrado no contato: o objeto desliza pela superfície, e a gravidade é anulada
//       solid com gaseous  os dois se atravessam, sem efeito nenhum
//       solid no liquid    ele atravessa, mas a gravidade dele oscila: afunda um pouco, boia um pouco
//       O contato usa o box (girado junto com o objeto), não o contorno do desenho. O que está dentro de um objeto
//       não colide com ele. Um objeto sem draw() é só um grupo: quem colide são os filhos. Com autosize = false, vale
//       um box único, do tamanho definido. "gaseous" e "liquid" valem também para o que estiver dentro do objeto.
//       Quem nasce sobreposto a outro só passa a colidir com ele depois de sair. Saltos de mais de 100 unidades num
//       quadro (e do dobro do tamanho do objeto) são mudanças de lugar: não são barrados pelo que há no caminho.
//   touching         em que o objeto encostou no último quadro: touching.top, .bottom, .left, .right (o outro
//                    AstrObj, ou null) e touching.liquid (o líquido em que está). Ex.: if (this.touching.bottom) pular
//   hitTest(obj)     true se os boxes dos dois (com o que há dentro deles) se sobrepõem. Vale para qualquer
//                    materialState e também para objetos invisíveis; só informa, não barra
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
//   follow(obj)      a tela acompanha o objeto: na página, ele fica no centro; no fundo do Canvas Infinito, é o
//                    pan que o segue enquanto se joga. follow(null) para de seguir
//   addPanel(obj, position, width, height, title)
//                    mostra outro AstrObj num painel fixo ("top right", "bottom left"...), para placar ou radar. No fundo
//                    do Canvas Infinito, o painel é uma janela widget. O (0, 0) é o centro. Devolve { root, remove() }
//   playSound(som, opções)    som: "explosion", "hit", "shot", "jump", "coin", "powerup", "smoke", "engine"; ou um som
//                    seu, { wave, from, to, time, volume, loop, steps, highpass }; ou o endereço de um arquivo ("musica.mp3"). opções: os
//                    mesmos campos, para ajustar. Devolve { stop(), set({ from, volume }) }: set muda um som que está tocando
//                    wave: "sine", "square", "sawtooth", "triangle", "noise" ou "bits" (o ruído dos fliperamas; from é a taxa).
//                    steps: em vez de from e to, uma lista de notas em degraus iguais dentro de time: [880, 0, [660, 0.5]]
//                    (0 é silêncio; o segundo número, o volume). highpass: corta os graves abaixo dessa frequência
//   playMusic({ speed, loop, voices: [{ wave, volume, notes }] })    toca notas escritas em texto: "C4 E4 G4*2 - Bb3".
//                    Cada nota dura um passo (*2, dois passos), "-" é pausa, speed são os passos por segundo
//   stopMusic(), volume (0 a 1)
//       O navegador só libera som depois de um clique, toque ou tecla: a música espera por isso. Pausar a raiz cala tudo
//   remove()         encerra, com os painéis e os sons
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

  // ---- medir o que é desenhado ----
  // O ctx entregue ao draw() é o do navegador, com os métodos de desenho cobertos por versões que, além de
  // desenhar, anotam a área ocupada. Tudo é guardado nas coordenadas do objeto (T é a transformação feita no draw).
  function vazio() { return { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity }; }
  function tem(b) { return !!b && b.r >= b.l && b.b >= b.t; }
  function ponto(b, x, y) { if (x < b.l) b.l = x; if (x > b.r) b.r = x; if (y < b.t) b.t = y; if (y > b.b) b.b = y; }
  function vezes(m, n) { return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]; }
  function leva(T, x, y) { return [T[0] * x + T[2] * y + T[4], T[1] * x + T[3] * y + T[5]]; }

  function padroes(ctx) { ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = 'round'; ctx.globalAlpha = 1; }
  function medidor(ctx) {
    var N = CanvasRenderingContext2D.prototype, m = null; // m: a medição em curso, ou null
    function cobrir(nomeM, antes) {
      if (!N[nomeM]) return;
      ctx[nomeM] = function () { if (m) antes.apply(null, arguments); return N[nomeM].apply(ctx, arguments); };
    }
    function vai(x, y) { // novo ponto do caminho, já nas coordenadas do objeto
      if (m.p) { ponto(m.cam, m.p[0], m.p[1]); ponto(m.cam, x, y); } else m.ini = [x, y];
      m.p = [x, y];
    }
    function comeca(x, y) { m.p = m.ini = [x, y]; }
    function cubica(a, b, c) { // extremos exatos da curva, em cada eixo
      var p = m.p || a;
      [0, 1].forEach(function (e) {
        var p0 = p[e], p1 = a[e], p2 = b[e], p3 = c[e], A = -p0 + 3 * p1 - 3 * p2 + p3, B = 2 * (p0 - 2 * p1 + p2), C = p1 - p0, ts = [];
        if (Math.abs(A) < 1e-9) { if (B) ts.push(-C / B); } else { var D = B * B - 4 * A * C; if (D >= 0) { D = Math.sqrt(D); ts.push((-B + D) / (2 * A), (-B - D) / (2 * A)); } }
        ts.forEach(function (t) {
          if (!(t > 0 && t < 1)) return;
          var u = 1 - t, q = [0, 1].map(function (i) { return u * u * u * p[i] + 3 * u * u * t * a[i] + 3 * u * t * t * b[i] + t * t * t * c[i]; });
          ponto(m.cam, q[0], q[1]);
        });
      });
      if (!m.p) comeca(p[0], p[1]);
      vai(c[0], c[1]);
    }
    function quadratica(a, c) {
      var p = m.p || a, f = function (u, v) { return [u[0] + (v[0] - u[0]) * 2 / 3, u[1] + (v[1] - u[1]) * 2 / 3]; };
      cubica(f(p, a), f(c, a), c);
    }
    function elipse(x, y, rx, ry, giro, a0, a1, anti) {
      var c = Math.cos(giro), s = Math.sin(giro), E = vezes(m.T, [c * rx, s * rx, -s * ry, c * ry, x, y]), V = 2 * Math.PI, var_ = anti ? a0 - a1 : a1 - a0;
      if (!isFinite(var_ + rx + ry + x + y)) return;
      var_ = var_ >= V ? V : ((var_ % V) + V) % V;
      var em = function (a) { return leva(E, Math.cos(a), Math.sin(a)); }, dir = anti ? -1 : 1, i = em(a0), f = em(a0 + dir * var_);
      vai(i[0], i[1]); ponto(m.cam, i[0], i[1]);
      [Math.atan2(E[2], E[0]), Math.atan2(E[3], E[1])].forEach(function (k) {
        [k, k + Math.PI].forEach(function (a) { if ((((a - a0) * dir % V) + V) % V <= var_) { var q = em(a); ponto(m.cam, q[0], q[1]); } });
      });
      m.p = f; ponto(m.cam, f[0], f[1]);
    }
    function quadro4(b, x, y, w, h) { [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].forEach(function (q) { q = leva(m.T, q[0], q[1]); ponto(b, q[0], q[1]); }); }
    function soma(b, linha) { // o que foi pintado entra na área, com a espessura da linha e o recorte
      if (!tem(b)) return;
      var T = m.T, e = linha ? ctx.lineWidth / 2 : 0, ex = e * Math.hypot(T[0], T[2]), ey = e * Math.hypot(T[1], T[3]), k = m.rec;
      var l = b.l - ex, t = b.t - ey, r = b.r + ex, d = b.b + ey;
      if (k) { l = Math.max(l, k.l); t = Math.max(t, k.t); r = Math.min(r, k.r); d = Math.min(d, k.b); }
      if (r >= l && d >= t) { ponto(m.box, l, t); ponto(m.box, r, d); }
    }
    function caixa(x, y, w, h, linha) { var b = vazio(); quadro4(b, x, y, w, h); soma(b, linha); }

    cobrir('save', function () { m.pilha.push([m.T, m.rec]); });
    cobrir('restore', function () { var p = m.pilha.pop(); if (p) { m.T = p[0]; m.rec = p[1]; } });
    cobrir('translate', function (x, y) { m.T = vezes(m.T, [1, 0, 0, 1, x, y]); });
    cobrir('scale', function (x, y) { m.T = vezes(m.T, [x, 0, 0, y, 0, 0]); });
    cobrir('rotate', function (a) { var c = Math.cos(a), s = Math.sin(a); m.T = vezes(m.T, [c, s, -s, c, 0, 0]); });
    cobrir('transform', function (a, b, c, d, e, f) { m.T = vezes(m.T, [a, b, c, d, e, f]); });
    ['setTransform', 'resetTransform'].forEach(function (n) { // absolutas: volta às coordenadas do objeto
      ctx[n] = function () {
        var v = N[n].apply(ctx, arguments);
        if (m) { var q = m.base.inverse().multiply(ctx.getTransform()); m.T = [q.a, q.b, q.c, q.d, q.e, q.f]; }
        return v;
      };
    });
    cobrir('beginPath', function () { m.cam = vazio(); m.p = m.ini = null; });
    cobrir('moveTo', function (x, y) { var q = leva(m.T, x, y); comeca(q[0], q[1]); });
    cobrir('lineTo', function (x, y) { var q = leva(m.T, x, y); vai(q[0], q[1]); });
    cobrir('closePath', function () { m.p = m.ini; });
    cobrir('rect', function (x, y, w, h) { quadro4(m.cam, x, y, w, h); var q = leva(m.T, x, y); comeca(q[0], q[1]); });
    cobrir('roundRect', function (x, y, w, h) { quadro4(m.cam, x, y, w, h); var q = leva(m.T, x, y); comeca(q[0], q[1]); });
    cobrir('bezierCurveTo', function (a, b, c, d, e, f) { cubica(leva(m.T, a, b), leva(m.T, c, d), leva(m.T, e, f)); });
    cobrir('quadraticCurveTo', function (a, b, c, d) { quadratica(leva(m.T, a, b), leva(m.T, c, d)); });
    cobrir('arc', function (x, y, r, a0, a1, anti) { elipse(x, y, r, r, 0, a0, a1, anti); });
    cobrir('ellipse', elipse);
    cobrir('arcTo', function (x1, y1, x2, y2, r) { // aproximada pela curva entre os dois pontos de tangência
      var c = leva(m.T, x1, y1), f = leva(m.T, x2, y2), p = m.p || c;
      r *= Math.sqrt(Math.abs(m.T[0] * m.T[3] - m.T[1] * m.T[2]));
      var d1 = Math.hypot(p[0] - c[0], p[1] - c[1]), d2 = Math.hypot(f[0] - c[0], f[1] - c[1]);
      var ang = d1 && d2 ? Math.acos(Math.max(-1, Math.min(1, ((p[0] - c[0]) * (f[0] - c[0]) + (p[1] - c[1]) * (f[1] - c[1])) / d1 / d2))) : 0;
      if (ang < 1e-6 || Math.PI - ang < 1e-6) { vai(c[0], c[1]); return; }
      var k = r / Math.tan(ang / 2), a = [c[0] + (p[0] - c[0]) * k / d1, c[1] + (p[1] - c[1]) * k / d1];
      vai(a[0], a[1]); quadratica(c, [c[0] + (f[0] - c[0]) * k / d2, c[1] + (f[1] - c[1]) * k / d2]);
    });
    cobrir('fill', function (p) { if (typeof p !== 'object') soma(m.cam, false); });
    cobrir('stroke', function (p) { if (typeof p !== 'object') soma(m.cam, true); });
    cobrir('clip', function (p) {
      if (typeof p === 'object') return;
      var k = m.rec, c = m.cam;
      m.rec = k ? { l: Math.max(k.l, c.l), t: Math.max(k.t, c.t), r: Math.min(k.r, c.r), b: Math.min(k.b, c.b) } : { l: c.l, t: c.t, r: c.r, b: c.b };
    });
    cobrir('fillRect', function (x, y, w, h) { caixa(x, y, w, h, false); });
    cobrir('strokeRect', function (x, y, w, h) { caixa(x, y, w, h, true); });
    function letras(linha) {
      return function (t, x, y, max) {
        var k = ctx.measureText(t), f = max > 0 && k.width > max ? max / k.width : 1;
        caixa(x - k.actualBoundingBoxLeft * f, y - k.actualBoundingBoxAscent, (k.actualBoundingBoxLeft + k.actualBoundingBoxRight) * f, k.actualBoundingBoxAscent + k.actualBoundingBoxDescent, linha);
      };
    }
    cobrir('fillText', letras(false)); cobrir('strokeText', letras(true));
    cobrir('drawImage', function (im, a, b, c, d, e, f, g, h) {
      if (arguments.length >= 9) caixa(e, f, g, h, false);
      else if (arguments.length >= 5) caixa(a, b, c, d, false);
      else { var w = im.naturalWidth || im.videoWidth || im.width || 0, alt = im.naturalHeight || im.videoHeight || im.height || 0; if (w && alt) caixa(a, b, w, alt, false); }
    });

    // roda o draw() do objeto e guarda a área; devolve o erro, se houver
    return function (o) {
      var fora = m, erro = null, fn = o.draw;
      N.save.call(ctx); N.beginPath.call(ctx);
      m = { box: vazio(), cam: vazio(), p: null, ini: null, T: [1, 0, 0, 1, 0, 0], rec: null, pilha: [], base: ctx.getTransform() };
      try { o.draw(ctx); } catch (e) { erro = e || new Error('erro no draw'); }
      for (var i = m.pilha.length; i > 0; i--) N.restore.call(ctx); // um save() sem restore() não vaza para os outros
      o._desenho = { fn: fn, box: m.box, tela: o.stage ? o.stage._tela : 0 };
      m = fora; N.restore.call(ctx);
      return erro;
    };
  }

  var rascunho = null; // fora da tela: mede o que ainda não foi desenhado
  function areaDesenho(o) {
    if (typeof o.draw !== 'function') return null;
    var d = o._desenho;
    if (d && d.fn === o.draw && (o._medindo || (o.stage && o.stage._tela - d.tela <= 1))) return d.box; // a do último desenho na tela
    if (o._medindo) return null; // o draw() consultou o próprio tamanho antes de haver um
    if (!rascunho) { var c = document.createElement('canvas'); c.width = c.height = 1; c = c.getContext('2d'); padroes(c); rascunho = medidor(c); }
    o._medindo = true; rascunho(o); o._medindo = false;
    return o._desenho.box;
  }
  // área do conteúdo (desenho e filhos visíveis), nas coordenadas do objeto, antes da escala dele
  function conteudo(o) {
    var b = vazio(), d = areaDesenho(o);
    if (tem(d)) { ponto(b, d.l, d.t); ponto(b, d.r, d.b); }
    o.children.forEach(function (c) {
      if (!c.visible) return;
      var k = ocupa(c); if (!tem(k)) return;
      var a = c.rotate * Math.PI / 180, co = Math.cos(a), se = Math.sin(a);
      [[k.l, k.t], [k.r, k.t], [k.l, k.b], [k.r, k.b]].forEach(function (q) { ponto(b, c.x + q[0] * co - q[1] * se, c.y + q[0] * se + q[1] * co); });
    });
    return b;
  }
  // box do objeto, nos eixos dele, já com a escala. Com tamanho manual, o box fica centrado no conteúdo
  function ocupa(o) {
    var b = conteudo(o), sx = o.scale * o.scaleX, sy = o.scale * o.scaleY, cheio = tem(b), k = null;
    if (cheio) k = { l: Math.min(b.l * sx, b.r * sx), r: Math.max(b.l * sx, b.r * sx), t: Math.min(b.t * sy, b.b * sy), b: Math.max(b.t * sy, b.b * sy) };
    if (o._auto) return k;
    if (!o._w && !o._h) return null; // tamanho manual 0 x 0: não conta no tamanho do pai
    var x = k ? (k.l + k.r) / 2 : 0, y = k ? (k.t + k.b) / 2 : 0;
    return { l: x - o._w / 2, r: x + o._w / 2, t: y - o._h / 2, b: y + o._h / 2 };
  }
  function tamanho(o) { var k = ocupa(o); return k ? { w: k.r - k.l, h: k.b - k.t } : { w: 0, h: 0 }; }

  var avisouTam = false;
  function manual(o, campo, v) {
    if (o._auto) {
      if (!avisouTam) { avisouTam = true; console.warn('Asteroids Engine: width e height são calculados enquanto autosize for true. Para definir o tamanho, use antes autosize = false.'); }
      return;
    }
    o[campo] = Math.abs(Number(v)) || 0;
  }
  var TAMANHO = {
    width: { enumerable: true, configurable: true, get: function () { return this._auto ? tamanho(this).w : this._w; }, set: function (v) { manual(this, '_w', v); } },
    height: { enumerable: true, configurable: true, get: function () { return this._auto ? tamanho(this).h : this._h; }, set: function (v) { manual(this, '_h', v); } },
    box: { enumerable: true, configurable: true, get: function () { var k = ocupa(this) || { l: 0, t: 0, r: 0, b: 0 }; return { left: k.l, top: k.t, right: k.r, bottom: k.b }; },
      set: function () { console.warn('Asteroids Engine: box é só para leitura. Para definir o tamanho, use autosize = false, width e height.'); } },
    autosize: { enumerable: true, configurable: true, get: function () { return this._auto; }, set: function (v) {
      if (this._auto && !v) { var t = tamanho(this); this._w = t.w; this._h = t.h; } // parte dos últimos valores medidos
      this._auto = !!v;
    } }
  };

  // ---- AstrObj ----
  function oculto(o, k, v) { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); }
  var BASE = {
    x: 0, y: 0, rotate: 0, scale: 1, scaleX: 1, scaleY: 1, alpha: 1, visible: true, gravity: null, gravityForce: 0, gravityMode: null, gravitySpeedX: 0, gravitySpeedY: 0,
    materialState: 'solid',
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
    hitTest: function (o) {
      if (!o || !o._astr) { console.error('hitTest: o argumento precisa ser um AstrObj.'); return false; }
      if (o === this || !dentroDoMesmo(this, o)) return false;
      var A = corposDe(this), B = corposDe(o);
      return A.some(function (a) { return B.some(function (b) { if (!perto(a.b, b.b, 0)) return false; var c = contato(a, b, PARADO); return !!(c && c.fundo); }); });
    },
    keyAction: function (tecla, funcao, texto) {
      this.keyActions[nomeAcao(tecla)] = { run: typeof funcao === 'function' ? funcao : null, label: texto === undefined ? '' : String(texto), keys: String(tecla) };
      return this;
    }
  };
  window.newAstrObj = function () {
    var o = Object.assign({}, BASE);
    o.children = []; o.keyMatrix = {}; o.keyActions = {}; o.touching = nada();
    oculto(o, 'parent', null); oculto(o, 'stage', null); oculto(o, '_astr', true); oculto(o, '_acc', 0);
    oculto(o, '_auto', true); oculto(o, '_w', 0); oculto(o, '_h', 0); oculto(o, '_desenho', null); oculto(o, '_medindo', false);
    oculto(o, '_px', null); oculto(o, '_py', null); oculto(o, '_sig', ''); oculto(o, '_estado', null); oculto(o, '_livre', null); oculto(o, '_fase', 0);
    Object.defineProperties(o, TAMANHO);
    return o;
  };
  function ligar(o, stage) { // entra num Stage (ou sai): vale para o objeto e para os filhos
    if (o.stage) o.stage._corpos = null;
    if (stage) stage._corpos = null;
    o.stage = stage; o._acc = 0; o._px = o._py = o._estado = o._livre = null; o._fase = 0; o.touching = nada();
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
      Object.keys(o).forEach(function (k) { if (k !== 'children' && k !== 'keyMatrix' && k !== 'touching' && !TAMANHO[k]) n[k] = copia(o[k]); });
      n._auto = o._auto; n._w = o._w; n._h = o._h;
      o.children.forEach(function (c) { var m = feitos.get(c); n.children.push(m); m.parent = n; encher(c); });
    })(orig);
    return feitos.get(orig);
  };

  function percorrer(o, f) { if (!o) return; f(o); o.children.slice().forEach(function (c) { percorrer(c, f); }); }
  function falhou(o, onde, e) { // um erro não derruba o resto nem se repete a cada quadro
    console.error('Asteroids Engine: erro em ' + onde + (o.name ? ' de "' + o.name + '"' : '') + ':', e);
  }

  // ---- gravidade ----
  function matriz(o) { // das coordenadas dentro de o para as do Stage
    var a = o.rotate * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), sx = o.scale * o.scaleX, sy = o.scale * o.scaleY;
    var m = [c * sx, s * sx, -s * sy, c * sy, o.x, o.y];
    return o.parent ? vezes(matriz(o.parent), m) : m;
  }
  function topo(o) { while (o.parent) o = o.parent; return o; }
  function posicaoEm(alvo, o) { // onde está o alvo, nas coordenadas em que o x e o y de o são contados
    if (alvo.parent === o.parent || topo(alvo) !== topo(o)) return [alvo.x, alvo.y];
    var p = matriz(alvo), x = p[4], y = p[5];
    if (!o.parent) return [x, y];
    var m = matriz(o.parent), d = m[0] * m[3] - m[1] * m[2];
    if (!d) return null;
    x -= m[4]; y -= m[5];
    return [(m[3] * x - m[2] * y) / d, (m[0] * y - m[1] * x) / d];
  }
  var SENTIDOS = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] }, avisouGrav = {};
  // move o objeto e devolve o sentido da gravidade, nas coordenadas do pai (null se não houver)
  function gravidade(o) {
    var g = o.gravity, f = Number(o.gravityForce) || 0, modo = o.gravityMode, s = null, d = Infinity;
    var constante = modo === null || modo === undefined || String(modo).trim().toLowerCase() === 'fixed';
    if (g && g._astr) { // sentido: um vetor de tamanho 1 até o alvo, a d de distância
      var p = g === o ? null : posicaoEm(g, o);
      if (p) { var dx = p[0] - o.x, dy = p[1] - o.y; d = Math.hypot(dx, dy); s = d ? [dx / d, dy / d] : [0, 0]; }
    } else if (g) {
      var k = String(g).trim().toLowerCase();
      if (Object.prototype.hasOwnProperty.call(SENTIDOS, k)) s = SENTIDOS[k];
      else if (k !== 'none' && !avisouGrav[k]) { avisouGrav[k] = true; console.warn('Asteroids Engine: gravity "' + k + '" não existe; use "top", "bottom", "left", "right", "none" ou um AstrObj.'); }
    }
    if (!s || constante) o.gravitySpeedX = o.gravitySpeedY = 0;
    if (!s) return null;
    var liquido = o.touching.liquid;
    if (liquido) { o._fase += Math.PI / 45; f *= 0.35 + 0.6 * Math.sin(o._fase); } else o._fase = 0; // vai e volta a cada 90 quadros
    if (constante) {
      if (f >= d) { o.x = p[0]; o.y = p[1]; } // chegou: não passa do ponto
      else { o.x += s[0] * f; o.y += s[1] * f; }
      return s;
    }
    if (liquido) { o.gravitySpeedX *= 0.9; o.gravitySpeedY *= 0.9; } // resistência: a queda não ganha velocidade sem parar
    o.gravitySpeedX += s[0] * f; o.gravitySpeedY += s[1] * f;
    o.x += o.gravitySpeedX; o.y += o.gravitySpeedY;
    return s;
  }

  // ---- estado da matéria e contato ----
  // Cada corpo é um box, guardado como 4 pontos nas coordenadas do Stage. O movimento de um quadro é testado por
  // inteiro (eixos separadores com varredura), então um objeto rápido não atravessa uma parede fina.
  var FOLGA = 0.01, avisouEstado = {};
  function nada() { return { top: null, bottom: null, left: null, right: null, liquid: null }; }
  function estadoDe(o) {
    for (var p = o; p; p = p.parent) {
      var k = String(p.materialState || 'solid').trim().toLowerCase();
      if (k === 'gaseous' || k === 'liquid') return k;
      if (k !== 'solid' && !avisouEstado[k]) { avisouEstado[k] = true; console.warn('Asteroids Engine: materialState "' + k + '" não existe; use "solid", "gaseous" ou "liquid".'); }
    }
    return 'solid';
  }
  function dentro(a, o) { for (; a; a = a.parent) if (a === o) return true; return false; }
  function pontosDe(o) { // os cantos do box do objeto (sem os filhos, que são corpos à parte)
    var k, m;
    if (o._auto) { k = areaDesenho(o); m = matriz(o); } else { // tamanho manual: a escala do objeto já está na medida
      k = ocupa(o);
      var a = o.rotate * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      m = [c, s, -s, c, o.x, o.y]; if (o.parent) m = vezes(matriz(o.parent), m);
    }
    return tem(k) ? [leva(m, k.l, k.t), leva(m, k.r, k.t), leva(m, k.r, k.b), leva(m, k.l, k.b)] : null;
  }
  function dentroDoMesmo(a, b) { return topo(a) === topo(b); }
  function corposDe(o) { // os corpos do objeto e do que está dentro dele, na posição de agora
    var lista = [];
    (function ver(x) {
      var p = pontosDe(x);
      if (p) { var e = { o: x, p: p }; limites(e); lista.push(e); }
      if (x._auto) x.children.forEach(ver);
    })(o);
    return lista;
  }
  function limites(e) { var b = vazio(); e.p.forEach(function (q) { ponto(b, q[0], q[1]); }); e.b = b; }
  function anda(e, x, y) { e.p.forEach(function (q) { q[0] += x; q[1] += y; }); e.b.l += x; e.b.r += x; e.b.t += y; e.b.b += y; }
  function perto(a, b, f) { return a.l <= b.r + f && a.r >= b.l - f && a.t <= b.b + f && a.b >= b.t - f; }

  // dois corpos, com a andando d. Devolve null (não se tocam), { t, n } (toca na fração t do caminho) ou
  // { fundo, n } (já estão sobrepostos). n é a normal: a direção que afasta a de b
  function contato(a, b, d) {
    var entra = -Infinity, sai = Infinity, n = null, fundo = Infinity, nf = null, sobre = true;
    var L = [[a.p[0], a.p[1]], [a.p[1], a.p[2]], [b.p[0], b.p[1]], [b.p[1], b.p[2]]];
    for (var i = 0; i < 4; i++) {
      var ex = L[i][1][1] - L[i][0][1], ey = L[i][0][0] - L[i][1][0], k = Math.hypot(ex, ey); if (k < 1e-9) continue;
      ex /= k; ey /= k;
      var a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity, j, v;
      for (j = 0; j < 4; j++) {
        v = a.p[j][0] * ex + a.p[j][1] * ey; if (v < a0) a0 = v; if (v > a1) a1 = v;
        v = b.p[j][0] * ex + b.p[j][1] * ey; if (v < b0) b0 = v; if (v > b1) b1 = v;
      }
      v = d[0] * ex + d[1] * ey;
      var g1 = b0 - a1, g2 = a0 - b1, te, tx, lado; // espaço livre de cada lado, neste eixo
      if (g1 >= -FOLGA || g2 >= -FOLGA) {
        sobre = false; lado = g1 >= g2 ? 1 : -1;
        var g = lado > 0 ? g1 : g2, va = v * lado;
        if (va <= 1e-9) return null; // parado ou se afastando neste eixo
        te = Math.max(0, g / va); tx = (lado > 0 ? b1 - a0 : a1 - b0) / va;
        if (te > entra) { entra = te; n = [-ex * lado, -ey * lado]; }
      } else {
        if (-g1 < fundo) { fundo = -g1; nf = [-ex, -ey]; }
        if (-g2 < fundo) { fundo = -g2; nf = [ex, ey]; }
        tx = v > 0 ? (b1 - a0) / v : v < 0 ? (a1 - b0) / -v : Infinity;
      }
      if (tx < sai) sai = tx;
    }
    if (sobre) return nf ? { fundo: fundo, n: nf } : null;
    return n && entra <= 1 && entra < sai - 1e-9 ? { t: entra, n: n } : null;
  }
  var PARADO = [0, 0];

  function parDe(a, b, sim) { // sobrepostos desde que surgiram: livres um do outro até se separarem
    if (sim) { (a._livre = a._livre || new Set()).add(b); (b._livre = b._livre || new Set()).add(a); }
    else { if (a._livre) a._livre.delete(b); if (b._livre) b._livre.delete(a); }
  }
  function menorLado(e) { return Math.min(Math.hypot(e.p[1][0] - e.p[0][0], e.p[1][1] - e.p[0][1]), Math.hypot(e.p[2][0] - e.p[1][0], e.p[2][1] - e.p[1][1])); }
  function colocar(e, lista) { // corpo novo num lugar: quem já estava muito por cima dele não o empurra
    lista.forEach(function (b) {
      if (b === e || b.estado !== 'solid' || !perto(e.b, b.b, 0) || dentro(b.o, e.o) || dentro(e.o, b.o)) return;
      var c = contato(e, b, PARADO);
      if (c && c.fundo > Math.min(10, menorLado(e) / 4, menorLado(b) / 4)) parDe(e.o, b.o, true);
    });
  }
  function corpos(stage) { // todos os corpos do Stage; refeita a cada quadro da tela e quando alguém entra ou sai
    if (stage._corpos) return stage._corpos;
    var lista = stage._corpos = [];
    lista.liquido = false;
    (function ver(o) {
      var p = pontosDe(o);
      if (p) { var e = { o: o, p: p, estado: estadoDe(o) }; limites(e); lista.push(e); if (e.estado === 'liquid') lista.liquido = true; }
      if (o._auto) o.children.forEach(ver);
    })(stage.root);
    lista.forEach(function (e) {
      if (e.o._estado === e.estado) return;
      e.o._estado = e.estado;
      if (e.estado === 'solid') colocar(e, lista);
    });
    return lista;
  }
  function liquidoEm(o) {
    if (estadoDe(o) !== 'solid') return null;
    var lista = corpos(o.stage); if (!lista.liquido) return null;
    var meus = lista.filter(function (e) { return dentro(e.o, o); });
    for (var i = 0; i < lista.length; i++) {
      var b = lista[i]; if (b.estado !== 'liquid' || dentro(b.o, o) || dentro(o, b.o)) continue;
      for (var j = 0; j < meus.length; j++) if (meus[j].estado === 'solid' && perto(meus[j].b, b.b, 0)) { var c = contato(meus[j], b, PARADO); if (c && c.fundo) return b.o; }
    }
    return null;
  }

  // leva o objeto da última posição válida até a atual, parando ou deslizando no que for sólido.
  // grav: o sentido da gravidade, quando foi ela que moveu; num piso (até 45 graus), ela é anulada por inteiro
  function mover(o, grav) {
    var tx = o.x, ty = o.y, x0 = o._px, y0 = o._py;
    o._px = tx; o._py = ty;
    if (!o.parent || estadoDe(o) !== 'solid') { if (tx !== x0 || ty !== y0) o.stage._corpos = null; return; }
    var a = o._auto ? areaDesenho(o) : null;
    var sig = [o.rotate, o.scale, o.scaleX, o.scaleY].concat(o._auto ? (tem(a) ? [a.l, a.t, a.r, a.b] : []) : [o._w, o._h]).join();
    var mudou = sig !== o._sig; o._sig = sig;
    if (x0 === null) return;
    if (tx === x0 && ty === y0 && !mudou) return;
    var m = matriz(o.parent), det = m[0] * m[3] - m[1] * m[2]; if (!det) return;
    var lista = corpos(o.stage), meus = lista.filter(function (e) { return dentro(e.o, o); });
    if (!meus.length) return;
    var refazer = function () { meus.forEach(function (e) { e.p = pontosDe(e.o) || e.p; limites(e); }); };
    var d = [m[0] * (tx - x0) + m[2] * (ty - y0), m[1] * (tx - x0) + m[3] * (ty - y0)], longe = Math.hypot(d[0], d[1]);
    var u = vazio();
    meus.forEach(function (e) { ponto(u, e.b.l, e.b.t); ponto(u, e.b.r, e.b.b); });
    if (longe > 100 && longe > 2 * Math.max(u.r - u.l, u.b - u.t)) { // mudou de lugar
      refazer(); meus.forEach(function (e) { if (e.estado === 'solid') colocar(e, lista); });
      return;
    }
    o.x = x0; o.y = y0; refazer(); // o corpo, já girado e com o tamanho novo, na posição de onde partiu
    var ativos = meus.filter(function (e) { return e.estado === 'solid'; });
    u = vazio(); ativos.forEach(function (e) { ponto(u, e.b.l, e.b.t); ponto(u, e.b.r, e.b.b); });
    var outros = lista.filter(function (b) { return b.estado === 'solid' && perto(u, b.b, longe + 20) && !dentro(b.o, o) && !dentro(o, b.o); });
    var W = [0, 0], bateu = false;
    var avanca = function (x, y) { W[0] += x; W[1] += y; meus.forEach(function (e) { anda(e, x, y); }); };
    var local = function (n) { // direção do Stage nas coordenadas do pai
      var x = (m[3] * n[0] - m[2] * n[1]) / det, y = (m[0] * n[1] - m[1] * n[0]) / det, k = Math.hypot(x, y) || 1; return [x / k, y / k];
    };
    var encosta = function (n, b) { // registra o contato e tira da velocidade a parte que ia contra o outro; devolve true se for piso
      var l = local(n), T = o.touching, v = o.gravitySpeedX * l[0] + o.gravitySpeedY * l[1], g;
      bateu = true;
      if (l[1] < -0.5) T.bottom = b; if (l[1] > 0.5) T.top = b; if (l[0] > 0.5) T.left = b; if (l[0] < -0.5) T.right = b;
      var piso = !!grav && l[0] * grav[0] + l[1] * grav[1] < -0.7;
      if (piso) { g = o.gravitySpeedX * grav[0] + o.gravitySpeedY * grav[1]; if (g > 0) { o.gravitySpeedX -= g * grav[0]; o.gravitySpeedY -= g * grav[1]; } }
      else if (v < 0) { o.gravitySpeedX -= v * l[0]; o.gravitySpeedY -= v * l[1]; }
      return piso;
    };
    for (var volta = 0; volta < 6; volta++) {
      var melhor = null;
      ativos.forEach(function (e) {
        outros.forEach(function (b) {
          var c = contato(e, b, d), livre = e.o._livre && e.o._livre.has(b.o);
          if (livre) { if ((c && c.fundo) || contato(e, b, PARADO)) return; parDe(e.o, b.o, false); }
          if (!c) return;
          var t = c.fundo ? -c.fundo : c.t; // sobreposição (cresceu ou girou para dentro do outro) vem primeiro
          if (!melhor || t < melhor.k) melhor = { k: t, c: c, b: b.o };
        });
      });
      if (!melhor) { avanca(d[0], d[1]); break; }
      var n = melhor.c.n, piso = encosta(n, melhor.b);
      if (melhor.c.fundo) avanca(n[0] * melhor.c.fundo, n[1] * melhor.c.fundo);
      else { avanca(d[0] * melhor.c.t, d[1] * melhor.c.t); d = [d[0] * (1 - melhor.c.t), d[1] * (1 - melhor.c.t)]; }
      if (piso) { // sobra só o que não vinha da gravidade
        var gx = m[0] * grav[0] + m[2] * grav[1], gy = m[1] * grav[0] + m[3] * grav[1], gk = Math.hypot(gx, gy) || 1, q = (d[0] * gx + d[1] * gy) / gk;
        if (q > 0) d = [d[0] - q * gx / gk, d[1] - q * gy / gk];
      }
      var w = d[0] * n[0] + d[1] * n[1]; if (w < 0) d = [d[0] - w * n[0], d[1] - w * n[1]];
    }
    if (bateu) { o.x = x0 + (m[3] * W[0] - m[2] * W[1]) / det; o.y = y0 + (m[0] * W[1] - m[1] * W[0]) / det; } else { o.x = tx; o.y = ty; }
    o._px = o.x; o._py = o.y;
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
      espera: function () { return !!document.querySelector('#canvas .win.maximized'); },
      seguir: function (p, dt) { // o pan só se mexe quando o objeto sai da região central
        if (!p || !window.setPan) return;
        var v = vistaCanvas(), sx = (ox + p[0] - v.x) * v.z, sy = (oy + p[1] - v.y) * v.z, mx = v.W * 0.45, s = 1 - Math.exp(-dt * 7);
        var ex = sx < mx ? sx - mx : sx > v.W - mx ? sx - v.W + mx : 0, ey = sy < v.H * 0.4 ? sy - v.H * 0.4 : sy > v.H * 0.48 ? sy - v.H * 0.48 : 0;
        if (ex || ey) window.setPan(-v.x - ex * s / v.z, -v.y - ey * s / v.z);
      } };
  }
  function lugarElemento(el, eixo, pagina) {
    if (!pagina) {
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      if (!el.clientHeight) { el.style.height = '400px'; console.warn('createAstrStage: o elemento não tinha altura; usei 400px. Defina a altura dele no CSS.'); }
    }
    var cam = null;
    return { el: el, antes: null, pagina: pagina, estilo: (pagina ? 'position:fixed;pointer-events:none;' : 'position:absolute;') + 'inset:0;',
      medir: function () {
        var W = pagina ? window.innerWidth : el.clientWidth, H = pagina ? window.innerHeight : el.clientHeight;
        var n = pagina || !el.offsetWidth ? 1 : el.getBoundingClientRect().width / el.offsetWidth; // nitidez dentro de janelas ampliadas
        return { W: W, H: H, z: 1, n: n || 1, x: cam ? W / 2 - cam[0] : eixo.h * W, y: cam ? H / 2 - cam[1] : eixo.v * H };
      }, espera: function () { return false; }, seguir: function (p) { cam = p; } };
  }

  // ---- som ----
  var AC = null, ruido = null, bits = null; // o AudioContext só nasce no primeiro clique, toque ou tecla, como os navegadores exigem
  function liberar() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
    if (AC.state === 'suspended') AC.resume().catch(function () {});
  }
  ['pointerdown', 'pointerup', 'keydown'].forEach(function (t) { window.addEventListener(t, function (e) { if (e.isTrusted) liberar(); }, true); });
  var SONS = {
    explosion: { wave: 'noise', from: 1800, to: 60, time: 0.9, volume: 0.5 },
    hit: { wave: 'noise', from: 900, to: 200, time: 0.15, volume: 0.35 },
    shot: { wave: 'square', from: 900, to: 160, time: 0.14, volume: 0.1 },
    jump: { wave: 'square', from: 220, to: 660, time: 0.18, volume: 0.1 },
    coin: { wave: 'square', from: 880, to: 1760, time: 0.16, volume: 0.1 },
    powerup: { wave: 'triangle', from: 330, to: 1320, time: 0.5, volume: 0.25 },
    smoke: { wave: 'noise', from: 500, to: 2600, time: 0.35, volume: 0.18 },
    engine: { wave: 'sawtooth', from: 58, to: 58, time: 1, volume: 0.05, loop: true }
  };
  function fonte(onda, freq) { // devolve [o que toca, o parâmetro de altura, a última etapa]
    var o;
    if (onda === 'noise') {
      if (!ruido) { ruido = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); var d = ruido.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      o = AC.createBufferSource(); o.buffer = ruido; o.loop = true;
      var f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; o.connect(f);
      return [o, f.frequency, f];
    }
    if (onda === 'bits') { // o ruído dos fliperamas: só dois valores, sorteados freq vezes por segundo
      var T = 8, taxa = AC.sampleRate;
      if (!bits) { bits = AC.createBuffer(1, taxa * 2 - taxa * 2 % T, taxa); var b = bits.getChannelData(0); for (var j = 0; j < b.length; j++) b[j] = j % T ? b[j - 1] : Math.random() < 0.5 ? -1 : 1; }
      o = AC.createBufferSource(); o.buffer = bits; o.loop = true; o.playbackRate.value = freq * T / taxa;
      return [o, o.playbackRate, o, T / taxa];
    }
    o = AC.createOscillator(); o.type = /^(sine|square|sawtooth|triangle)$/.test(onda) ? onda : 'square'; o.frequency.value = freq;
    return [o, o.frequency, o];
  }
  function soar(s, saida, quando) { // toca um som; devolve a função que o para
    var t = quando || AC.currentTime, dur = Math.max(0.02, +s.time || 0.2), v = Math.max(0.0001, s.volume === undefined ? 0.2 : +s.volume);
    var f = fonte(s.wave, Math.max(1, +s.from || 440)), g = AC.createGain(), k = f[3] || 1, ultimo = f[2];
    if (s.highpass) { ultimo = AC.createBiquadFilter(); ultimo.type = 'highpass'; ultimo.Q.value = 0.5; ultimo.frequency.value = +s.highpass; f[2].connect(ultimo); }
    ultimo.connect(g); g.connect(saida);
    if (s.steps && s.steps.length) { // uma nota por degrau, sem escorregar de uma para a outra
      var passo = dur / s.steps.length;
      s.steps.forEach(function (n, i) { var a = n && n.length ? n[0] : n, q = n && n.length ? +n[1] : 1; if (a) f[1].setValueAtTime(a * k, t + i * passo); g.gain.setValueAtTime(a ? v * q : 0, t + i * passo); });
      g.gain.setValueAtTime(0, t + dur);
    } else if (s.loop) g.gain.setValueAtTime(v, t);
    else {
      f[1].setValueAtTime(Math.max(1, +s.from || 440) * k, t); f[1].exponentialRampToValueAtTime(Math.max(1, +s.to || +s.from || 440) * k, t + dur);
      g.gain.setValueAtTime(v, t); if (s.sustain) g.gain.setValueAtTime(v, t + dur * 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    if (s.wave === 'bits') f[0].start(t, Math.random()); else f[0].start(t); // cada vez, um trecho diferente do ruído
    if (!s.loop) f[0].stop(t + dur + 0.02);
    var parar = function () { try { f[0].stop(); } catch (e) {} g.disconnect(); };
    parar.mudar = function (n) { // muda a altura e o volume de um som que está tocando, sem estalo
      if (n.from) f[1].setTargetAtTime(Math.max(1, +n.from) * k, AC.currentTime, 0.02);
      if (n.volume !== undefined) g.gain.setTargetAtTime(Math.max(0, +n.volume), AC.currentTime, 0.02);
    };
    return parar;
  }
  var TONS = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  function lerNotas(texto) { // "C4 E4*2 - Bb3 x" -> [{ f, n }]; f nulo é pausa
    return String(texto || '').split(/[\s|]+/).filter(Boolean).map(function (p) {
      var m = /^(?:([a-gA-G])([#b]?)(\d)|(-)|(x))(?:\*(\d+(?:\.\d+)?))?$/.exec(p);
      if (!m) { console.warn('playMusic: não entendi a nota "' + p + '". Use, por exemplo, C4, F#5, Bb3*2 ou - para pausa.'); return { f: null, n: 1 }; }
      var f = m[4] ? null : m[5] ? 6000 : 440 * Math.pow(2, (TONS[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] ? -1 : 0) + 12 * (+m[3] + 1) - 69) / 12);
      return { f: f, n: m[6] ? +m[6] : 1 };
    });
  }

  // ---- Stage ----
  window.createAstrStage = function (raiz, coordsystem, place) {
    if (!raiz || !raiz._astr) { console.error('createAstrStage: o primeiro argumento precisa ser um AstrObj, criado com newAstrObj().'); return null; }
    var stage = { root: raiz, left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 };
    oculto(stage, '_apertadas', {}); oculto(stage, '_corpos', null); oculto(stage, '_tela', 0); // _tela: quantas vezes a tela foi redesenhada
    var eixo = eixos(coordsystem), canvasInf = noCanvas(), vivo = true;
    var lugar, cv, ctx, desenhar, raf, antes, voltas = 0, controles = null, porCodigo = {}, porToque = {};

    // som: tudo passa por um volume só do Stage, que se cala na pausa e some com ele
    var mestre = null, musica = null, presos = [];
    stage.volume = 1;
    function saida() {
      if (!AC) return null;
      if (!mestre) { mestre = AC.createGain(); mestre.gain.value = 0; mestre.connect(AC.destination); ajustar(); }
      return mestre;
    }
    function tocando() { return vivo && raiz.playing && !(lugar && lugar.espera()); }
    function ajustar() { var v = tocando() ? Math.max(0, Math.min(1, +stage.volume || 0)) : 0; if (mestre && Math.abs(mestre.gain.value - v) > 0.001) mestre.gain.value = v; }
    stage.playSound = function (som, op) {
      var h = { parar: null, fim: false, set: function (n) { if (h.def) Object.assign(h.def, n); if (h.parar && h.parar.mudar) h.parar.mudar(n || {}); if (h.audio && n && n.volume !== undefined) h.vol = +n.volume; return h; }, stop: function () { h.fim = true; if (h.parar) h.parar(); presos = presos.filter(function (p) { return p !== h; }); } };
      if (!vivo) return h;
      if (typeof som === 'string' && !SONS[som]) {
        if (!/[.\/:]/.test(som)) { console.warn('playSound: o som "' + som + '" não existe. Os prontos são: ' + Object.keys(SONS).join(', ') + '.'); return h; }
        var a = new Audio(som), o = op || {}; // arquivo
        a.loop = !!o.loop; h.audio = a; h.vol = o.volume === undefined ? 1 : +o.volume;
        a.addEventListener('ended', h.stop); a.addEventListener('error', function () { console.error('playSound: não consegui abrir "' + som + '".'); h.stop(); });
        h.parar = function () { a.pause(); }; presos.push(h);
        return h; // começa em sons(), quando o navegador deixar
      }
      var s = Object.assign({}, typeof som === 'string' ? SONS[som] : som, op);
      if (s.loop) { h.def = s; presos.push(h); }
      else if (saida() && tocando()) h.parar = soar(s, mestre);
      return h;
    };
    stage.playMusic = function (m) {
      m = m || {};
      musica = { passo: 1 / Math.max(0.5, +m.speed || 8), loop: m.loop !== false, vozes: (m.voices || []).map(function (v) {
        return { wave: v.wave || 'square', volume: v.volume === undefined ? 0.08 : +v.volume, notas: lerNotas(v.notes), i: 0, t: null };
      }).filter(function (v) { return v.notas.length; }) };
    };
    stage.stopMusic = function () { musica = null; };
    function sons() { // a cada quadro: agenda as próximas notas e mantém os sons contínuos
      ajustar();
      var toca = tocando();
      presos.forEach(function (h) {
        if (h.audio) {
          h.audio.volume = Math.max(0, Math.min(1, h.vol * (+stage.volume || 0)));
          if (toca && AC && h.audio.paused && !h.fim && !h.pedindo) { h.pedindo = true; h.audio.play().catch(function () {}).then(function () { h.pedindo = false; if (h.fim) h.audio.pause(); }); }
          else if (!toca && !h.audio.paused) h.audio.pause();
        } else if (!h.parar && saida()) h.parar = soar(h.def, mestre);
      });
      if (!musica || !toca || !saida() || AC.state !== 'running') return;
      var agora = AC.currentTime, primeiro = Math.min.apply(null, musica.vozes.map(function (v) { return v.t === null ? -Infinity : v.t; }));
      if (primeiro < agora) musica.vozes.forEach(function (v) { v.t = v.t === null || primeiro === -Infinity ? agora + 0.05 : v.t + agora - primeiro + 0.02; }); // começou agora, ou voltou da pausa
      musica.vozes.forEach(function (v) {
        while (v.t < agora + 0.15 && v.i < v.notas.length) {
          var n = v.notas[v.i], d = n.n * musica.passo;
          if (n.f) soar({ wave: v.wave, from: n.f, time: v.wave === 'noise' ? Math.min(0.06, d) : d * 0.92, volume: v.volume, sustain: v.wave !== 'noise' }, mestre, v.t);
          v.t += d; v.i++;
          if (v.i >= v.notas.length && musica.loop) v.i = 0;
        }
      });
      if (musica.vozes.every(function (v) { return v.i >= v.notas.length; })) musica = null;
    }

    // câmera e painéis
    var alvo = null, paineis = [], fila = [], jogando = false;
    stage.follow = function (o) {
      if (o && !o._astr) { console.error('follow: o argumento precisa ser um AstrObj, ou null.'); return; }
      alvo = o || null; if (!alvo && lugar) lugar.seguir(null);
    };
    function camera(dt) {
      if (!alvo || alvo.stage !== stage) return;
      if (lugar.pagina === undefined && controles && !controles.sobre && !jogando) return; // no Canvas, só segue quem está jogando
      var p = matriz(alvo); lugar.seguir([p[4], p[5]], dt); medir();
    }
    stage.addPanel = function (obj, position, width, height, title) {
      if (!obj || !obj._astr) { console.error('addPanel: o primeiro argumento precisa ser um AstrObj.'); return null; }
      var p = { root: obj, fim: false, tirar: null, remove: function () { p.fim = true; if (p.tirar) p.tirar(); p.tirar = null; paineis = paineis.filter(function (q) { return q !== p; }); } };
      var w = +width || 160, h = +height || 120, e = eixos(position === undefined || position === null ? 'top right' : position);
      p.montar = function () {
        if (p.fim) return;
        if (lugar.pagina === undefined) { // fundo do Canvas Infinito: uma janela, em forma de widget
          var nomeJ = String(title || 'Painel'), base = nomeJ, i = 1, v = vistaCanvas(), dentroJ;
          while (window.exist(nomeJ)) nomeJ = base + ' ' + (++i);
          window.appastrpainel = function (id) { dentroJ = document.getElementById(id); };
          var jw = w + 2, jh = h + 40;
          window.run(nomeJ, 'appastrpainel', {}, jw / v.z, jh / v.z);
          window.widget(nomeJ, jw, jh, Math.round(12 + e.h * (v.W - jw - 24)), Math.round(12 + e.v * (v.H - jh - 24)));
          window.createAstrStage(obj, 'center center', dentroJ);
          p.tirar = function () { if (obj.stage) obj.stage.remove(); if (window.exist(nomeJ)) window.remove(nomeJ); };
          return;
        }
        var d = document.createElement('div');
        d.className = 'astr-painel';
        d.style.cssText = 'position:' + (lugar.pagina ? 'fixed' : 'absolute') + ';z-index:1;pointer-events:none;overflow:hidden;width:' + w + 'px;height:' + h + 'px;' +
          (e.v === 0 ? 'top:10px;' : e.v === 1 ? 'bottom:10px;' : 'top:calc(50% - ' + h / 2 + 'px);') + (e.h === 0 ? 'left:10px;' : e.h === 1 ? 'right:10px;' : 'left:calc(50% - ' + w / 2 + 'px);');
        for (var q = lugar.el, cor = ''; q && !cor; q = q.parentElement) { var c = getComputedStyle(q).backgroundColor; if (c !== 'transparent' && !/, 0\)$/.test(c)) cor = c; }
        d.style.background = cor || 'Canvas'; // o mesmo fundo da página, para o jogo não aparecer por trás
        d.style.border = '1px solid'; d.style.boxSizing = 'content-box';
        if (title) d.setAttribute('aria-label', String(title));
        lugar.el.appendChild(d);
        window.createAstrStage(obj, 'center center', d);
        p.tirar = function () { if (obj.stage) obj.stage.remove(); d.remove(); };
      };
      paineis.push(p);
      if (lugar && vivo) p.montar(); else fila.push(p);
      return p;
    };
    function foraDosControles(e) { if (controles && !controles.win.contains(e.target)) jogando = false; }

    stage.remove = function () {
      if (!vivo) return; vivo = false;
      paineis.slice().forEach(function (p) { p.remove(); });
      musica = null; presos.slice().forEach(function (h) { h.stop(); });
      if (mestre) { mestre.disconnect(); mestre = null; }
      window.removeEventListener('pointerdown', foraDosControles, true);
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
      ctx = cv.getContext('2d'); desenhar = medidor(ctx);
      ligar(raiz, stage);
      medir();
      window.addEventListener('keydown', desceu, true); window.addEventListener('keyup', subiu, true); window.addEventListener('blur', soltar);
      window.addEventListener('pointerdown', foraDosControles, true);
      if (canvasInf) janelaControles();
      fila.forEach(function (p) { p.montar(); }); fila = [];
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
        if (o._px === null) { o._px = o.x; o._py = o.y; }
        o.touching = nada(); o.touching.liquid = liquidoEm(o);
        mover(o, gravidade(o));
        if (typeof o.onEnterFrame === 'function') {
          try { o.onEnterFrame(); } catch (e) { falhou(o, 'onEnterFrame', e); o.playing = false; return; }
        }
        if (o.stage !== stage) return;
        mover(o, null);
        if (!o.playing) return;
      }
      o.children.slice().forEach(function (c) { avancar(c, dt); });
    }
    function pintar(o) {
      if (!o.visible || o.alpha <= 0) return;
      ctx.save();
      ctx.translate(o.x, o.y); ctx.rotate(o.rotate * Math.PI / 180); ctx.scale(o.scale * o.scaleX, o.scale * o.scaleY); ctx.globalAlpha *= Math.min(1, o.alpha);
      if (typeof o.draw === 'function') {
        var erro = desenhar(o);
        if (erro) { falhou(o, 'draw', erro); o.draw = null; }
      }
      o.children.forEach(pintar);
      ctx.restore();
    }

    function quadro(agora) {
      if (!vivo) return;
      if (!lugar.el.isConnected || (controles && !controles.win.isConnected)) { stage.remove(); return; } // fechar os controles encerra
      raf = requestAnimationFrame(quadro);
      var dt = Math.min(0.1, Math.max(0, agora - antes) / 1000); antes = agora;
      medir(); stage._tela++; stage._corpos = null;
      if (!lugar.espera()) avancar(raiz, dt);
      if (!vivo) return;
      camera(dt); sons();
      var k = (window.devicePixelRatio || 1) * Math.min(4, M.n), W = Math.round(M.W * k), H = Math.round(M.H * k);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.setTransform(k * M.z, 0, 0, k * M.z, M.x * k, M.y * k);
      ctx.strokeStyle = ctx.fillStyle = getComputedStyle(lugar.el).color; // cor padrão: a do texto, para aparecer em qualquer tema
      padroes(ctx);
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
              jogando = true; porToque[e.pointerId] = k; atualizar();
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
      '.astr button small{max-width:100%;overflow:hidden;text-overflow:ellipsis;font-weight:400;font-size:11px;color:var(--muted)}' +
      '.astr button.on{background:var(--accent);border-color:var(--accent);color:var(--accent-text)}.astr button.on small{color:inherit}' +
      '.astr-j:empty{display:none}.astr-s{color:var(--muted)}';
    document.head.appendChild(s);
  }
})();
