var astrisalreadyloaded = true; // para saber se o engine já foi carregado, antes de carregá-lo de novo
//
// -- ASTEROIDS ENGINE  0.2 ------------------------------------------------------------------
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
//   newAstrSprite(imagem, opções)                cria um objeto que mostra uma imagem ou uma animação (veja "Sprite", abaixo)
//   loadAstrImages(lista, pronto)                carrega as imagens antes de começar; pronto(falhas). Devolve também uma Promise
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
//   draw(ctx, layer) desenha o objeto, com o (0, 0) nele mesmo; ctx é o contexto 2D do <canvas>. layer é opcional (veja abaixo)
//   children, parent, addChild(obj, layer), removeChild(obj)
//   layer            a camada, entre os filhos do mesmo pai: um número maior aparece por cima. null (padrão) = na ordem de entrada.
//                    Pode ser definida aqui, em addChild(obj, 3) ou como valor padrão no draw: function (ctx, layer = 3) { }
//                    (se houver mais de um, vale a propriedade). Se só alguns têm camada, os outros recebem 0.1, 0.2, 0.3..., sempre
//                    abaixo da menor camada positiva e acima de 0. Negativa: atrás do desenho do próprio pai. O que não é número é ignorado
//   currentLayer     a camada em uso, com a numeração automática. Só para leitura
//   stage            o Stage em que está (null fora dele)
//   keyMatrix        teclas apertadas agora: this.keyMatrix.a, .space, .up, .down, .left, .right, .enter
//   keyAction(tecla, função, rótulo)
//       a função roda uma vez a cada aperto, com this = o objeto. Sem função, só declara a tecla (para
//       ela aparecer nos controles e ser usada por keyMatrix). "w+space" é uma ação conjunta: roda
//       quando as duas estão apertadas, no lugar da ação da tecla que completou o par.
//
//   mouse: os valores (só leitura; num celular, valem para o dedo)
//   mouseX, mouseY   onde está o mouse, a partir do (0, 0) do objeto e nas medidas dele: já considera giro e escala
//   mouseAngle, mouseDistance    o ângulo e a distância do (0, 0) do objeto até o mouse. O ângulo é o do rotate (graus, sentido
//                    horário, 0 = direita, de -180 a 180): this.rotate = this.mouseAngle aponta para o mouse
//   mouseFrom(x, y)  o mesmo, a partir de outro ponto do objeto (a ponta do cano, por exemplo) ou de outro AstrObj:
//                    { x, y, angle, distance }; x e y são o quanto falta até o mouse
//   mouseOver        true se o mouse está sobre o objeto, ou sobre algo dentro dele
//   mouseDown        true enquanto o botão estiver apertado, se o aperto começou no objeto
//   mouse: os eventos (funções que você escreve, como onEnterFrame; this é o objeto)
//   onMousePress(e), onMouseRelease(e)    apertou no objeto; soltou o que tinha apertado nele, mesmo que já fora dele (e.inside)
//   onClick(e), onDoubleClick(e)          apertou e soltou no mesmo objeto, sem arrastar
//   onMouseOver(e), onMouseOut(e)         o mouse entrou; o mouse saiu
//   onMouseMove(e), onMouseDrag(e)        moveu-se sobre o objeto; moveu-se com o botão apertado nele, onde quer que esteja
//   onMouseWheel(e)                       girou a roda sobre o objeto (e.wheel: positivo para baixo)
//       e: { x, y (no objeto), stageX, stageY, dx, dy (quanto andou, no Stage), button ("left", "right", "middle"), inside, wheel,
//       pointer ("mouse", "touch", "pen" ou "stick"), id, target }. O evento vai para o objeto mais à frente que tenha, nele ou num
//       pai, alguma função de mouse; depois sobe para os pais. return false impede que suba
//   hitArea          onde o objeto sente o mouse: null (padrão, o box), "circle" (a elipse que cabe no box) ou function (x, y),
//                    que recebe o ponto nas medidas do objeto e devolve true ou false
//   draggable        false (padrão), true, "x" ou "y": o objeto pode ser arrastado, livremente ou num eixo só. Sólidos continuam a barrar
//   dragArea         { left, top, right, bottom }: limites para x e y ao arrastar (null = sem limites)
//   startDrag(centro), stopDrag()    gruda o objeto no mouse, sem precisar apertar, e solta. centro = true: pelo (0, 0) dele
//   dragging         true enquanto é arrastado
//   cursor           o cursor sobre o objeto: "pointer", "crosshair", "none"... null (padrão) = automático
//
//   esqueletos: um osso é um AstrObj desenhado do (0, 0) dele para a direita
//   boneLength       o comprimento: onde fica a ponta (padrão 0)
//   addBone(osso, layer)    como addChild, mas prende o outro nesta ponta (e o torna "gaseous")
//   reach(x, y) ou reach(obj)    gira este osso e os seguintes até a ponta do último chegar ao ponto, contado como x e y deste osso.
//                    Devolve true se alcançou
//   bend             1 (padrão) ou -1: o lado para o qual a corrente dobra
//   minRotate, maxRotate    limites do giro de cada osso no reach (null = sem limite)
//   stretch          false (padrão), true ou um número: os ossos esticam para alcançar. No draw, use boneLength * boneStretch
//   setPose(p), getPose(), poseTo(p, quadros, "ease" ou "linear")    p = { coxa: 30, canela: { rotate: 45, y: 2 } }: valores pelo name
//                    das partes, em qualquer nível dentro do objeto
//   addMotion(nome, [poses], quadros ou { frames, loop, next, ease }), playMotion(nome, mistura), stopMotion(), motion, onMotionEnd(nome)
//                    um movimento passa pelas poses; ease: "smooth" (padrão), "ease", "linear", "none". mistura: quadros para trocar
//   addLeg(osso, x, y, grupo)    uma perna que anda sozinha: o pé fica plantado enquanto o corpo se move e dá um passo quando fica para
//                    trás. x, y: onde descansa, a partir do corpo. grupo: as do mesmo número pisam juntas. Devolve { x, y, lifted... }
//   stepDistance (14), stepTime (10), stepLift (0), stepGround(x, y) -> altura do chão, onStep(perna)    no corpo: ajustes das pernas
//
//   angleTo(alvo), distanceTo(alvo)       ângulo e distância até outro AstrObj, ou até um ponto (x, y) do mesmo pai
//   localToStage(x, y), stageToLocal(x, y)    converte um ponto do objeto para o Stage e vice-versa: { x, y }
//
// Sprite: um AstrObj com imagem. Tem tudo o que está acima; o que o draw desenhar aparece por cima da imagem
//   newAstrSprite("folha.png", { frameWidth: 24, frameHeight: 24, animations: { anda: "0-5", pula: { row: 1, loop: false } } })
//   imagem           um endereço, vários em sequência ("fogo{1-6}.png" ou uma lista), uma imagem ou um <canvas>
//   opções           a grade de uma folha: frameWidth e frameHeight, ou columns e rows; margin, spacing. frames, fps (12), loop, animations
//   smooth (true), originX, originY (0.5: o ponto da imagem que fica no (0, 0)), animationSpeed (1)    opções e propriedades
//   addAnimation(nome, quadros ou { frames, row, fps, loop, next, source })
//   animate(nome)    troca de animação; se já for a atual, segue sem recomeçar (pode ser chamada a cada quadro)
//   gotoAndPlay(quadro ou nome, quadro), gotoAndStop(...), nextFrame(), prevFrame()    quadros a partir de 0
//   frame, totalFrames, animation, animating, loaded, onLoad(), onAnimationEnd(nome)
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
//   mouseX, mouseY, mouseAngle, mouseDistance, mouseFrom(x, y ou objeto)    como nos objetos, a partir do (0, 0) do Stage
//   mouseDown        true com o botão esquerdo (ou o dedo) apertado no Stage; mouseButtons.left, .right e .middle
//   mouseInside      true com o mouse sobre o Stage
//   touches          os dedos na tela agora: [{ id, x, y }]
//   onMousePress(e), onMouseRelease(e), onClick(e), onDoubleClick(e), onMouseMove(e), onMouseDrag(e), onMouseWheel(e)
//                    em qualquer lugar do Stage; e.target é o objeto que estava ali, ou null
//   cursor           o cursor sobre o Stage (null = o da página)
//   contextMenu      true (padrão). false: sem o menu do navegador, e o botão direito passa a gerar eventos
//   touchControls    true (padrão): num aparelho de toque, W A S D (ou as setas) viram um direcional à esquerda, e as outras
//                    teclas, botões à direita. "buttons": só botões. false: nada. "always": aparece também com mouse
//   stick            o direcional, com a força: stick.x e stick.y (de -1 a 1), stick.angle, stick.distance (de 0 a 1)
//   aimStick(obj, distância)    um segundo direcional, à direita, que faz o papel do mouse: aponta a partir de obj e, enquanto
//                    usado, mouseDown é true. aimStick(null) o retira. Só aparece onde o primeiro aparece
//       No fundo do Canvas Infinito, um clique no jogo liga o teclado, se o jogo usar o mouse. Clicar noutro lugar ou Esc desliga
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
      try { if (o._sprite) desenharSprite(ctx, o); if (typeof fn === 'function') { if (o._camada === null) o.draw(ctx); else o.draw(ctx, o._camada); } } catch (e) { erro = e || new Error('erro no draw'); }
      for (var i = m.pilha.length; i > 0; i--) N.restore.call(ctx); // um save() sem restore() não vaza para os outros
      o._desenho = { fn: fn, box: m.box, tela: o.stage ? o.stage._tela : 0 };
      m = fora; N.restore.call(ctx);
      return erro;
    };
  }

  var rascunho = null; // fora da tela: mede o que ainda não foi desenhado
  function areaDesenho(o) {
    if (typeof o.draw !== 'function' && !o._sprite) return null;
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
    materialState: 'solid', layer: null,
    boneLength: 0, boneStretch: 1, bend: 1, stretch: false, minRotate: null, maxRotate: null, stepDistance: 14, stepTime: 10, stepLift: 0, stepGround: null, onStep: null, onMotionEnd: null,
    framerate: null, currentFrame: 0, playing: true,
    play: function () { this.playing = true; return this; },
    pause: function () { this.playing = false; return this; },
    onEnterFrame: null,
    draw: null,
    addBone: function (o, layer) { return juntar(this, o, layer); },
    reach: function (x, y) { return alcancar(this, x, y); },
    getPose: function () { return lerPose(this); },
    setPose: function (p) { return porPose(this, p); },
    poseTo: function (p, quadros, ease) { return irPara(this, p, quadros, ease); },
    addMotion: function (n, poses, op) { return novoMovimento(this, n, poses, op); },
    playMotion: function (n, mistura) { return tocarMovimento(this, n, mistura); },
    stopMotion: function () { if (this._rig) this._rig.toca = null; return this; },
    addLeg: function (o, x, y, grupo) { return novaPerna(this, o, x, y, grupo); },
    onMousePress: null, onMouseRelease: null, onClick: null, onDoubleClick: null, onMouseOver: null, onMouseOut: null, onMouseMove: null, onMouseDrag: null, onMouseWheel: null,
    hitArea: null, draggable: false, dragArea: null, cursor: null,
    localToStage: function (x, y) { var p = leva(matriz(this), +x || 0, +y || 0); return { x: p[0], y: p[1] }; },
    stageToLocal: function (x, y) { var p = desfaz(matriz(this), +x || 0, +y || 0); return { x: p[0], y: p[1] }; },
    mouseFrom: function (x, y) {
      var p = this.stage ? this.stage._mouse() : [0, 0], a = x && x._astr ? leva(matriz(x), 0, 0) : leva(matriz(this), +x || 0, +y || 0);
      p = noPai(this, p); a = noPai(this, a); return rumo(p[0] - a[0], p[1] - a[1]);
    },
    angleTo: function (x, y) { var p = ate(this, x, y); return p.angle; },
    distanceTo: function (x, y) { var p = ate(this, x, y); return p.distance; },
    startDrag: function (centro) { if (this.stage) this.stage._pegar(this, !!centro); return this; },
    stopDrag: function () { this._arrasto = null; return this; },
    addChild: function (o, layer) {
      if (!o || !o._astr) { console.error('addChild: o argumento precisa ser um AstrObj, criado com newAstrObj().'); return null; }
      for (var p = this; p; p = p.parent) if (p === o) { console.error('addChild: um objeto não pode ficar dentro de si mesmo.'); return null; }
      if (o.parent) o.parent.removeChild(o);
      if (layer !== undefined) o.layer = numero(layer) ? layer : null;
      this.children.push(o); o.parent = this; ligar(o, this.stage);
      return o;
    },
    removeChild: function (o) {
      var i = this.children.indexOf(o); if (i < 0) return null;
      this.children.splice(i, 1); o.parent = null; o._junta = false; o._camada = null; ligar(o, null);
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
    oculto(o, '_px', null); oculto(o, '_py', null); oculto(o, '_sig', ''); oculto(o, '_estado', null); oculto(o, '_livre', null); oculto(o, '_fase', 0); oculto(o, '_arrasto', null);
    oculto(o, '_camada', null); oculto(o, '_junta', false); oculto(o, '_rig', null); oculto(o, '_sprite', null);
    Object.defineProperties(o, TAMANHO); Object.defineProperties(o, MOUSE); Object.defineProperties(o, SOLEITURA);
    return o;
  };
  // ---- mouse: medidas ----
  function desfaz(m, x, y) { var d = m[0] * m[3] - m[1] * m[2]; if (!d) return [0, 0]; x -= m[4]; y -= m[5]; return [(m[3] * x - m[2] * y) / d, (m[0] * y - m[1] * x) / d]; }
  function noPai(o, p) { return o.parent ? desfaz(matriz(o.parent), p[0], p[1]) : p; } // do Stage para as coordenadas em que x e y de o são contados
  function rumo(x, y) { return { x: x, y: y, angle: Math.atan2(y, x) * 180 / Math.PI, distance: Math.hypot(x, y) }; }
  function ate(o, x, y) { var p = x && x._astr ? posicaoEm(x, o) || [o.x, o.y] : [+x || 0, +y || 0]; return rumo(p[0] - o.x, p[1] - o.y); }
  function lerMouse(f) { return { enumerable: false, configurable: true, get: f, set: function () { console.warn('Asteroids Engine: os valores do mouse são só para leitura.'); } }; }
  var MOUSE = {
    mouseX: lerMouse(function () { return this.stage ? desfaz.apply(null, [matriz(this)].concat(this.stage._mouse()))[0] : 0; }),
    mouseY: lerMouse(function () { return this.stage ? desfaz.apply(null, [matriz(this)].concat(this.stage._mouse()))[1] : 0; }),
    mouseAngle: lerMouse(function () { return this.mouseFrom(0, 0).angle; }),
    mouseDistance: lerMouse(function () { return this.mouseFrom(0, 0).distance; }),
    mouseOver: lerMouse(function () { return !!this.stage && this.stage.mouseInside && (function ver(o, p) { return o.visible && (sente(o, p) || o.children.some(function (c) { return ver(c, p); })); })(this, this.stage._mouse()); }),
    mouseDown: lerMouse(function () { return !!this.stage && this.stage._apertou(this); }),
    dragging: lerMouse(function () { return !!this._arrasto; })
  };
  var EVENTOS = ['onMousePress', 'onMouseRelease', 'onClick', 'onDoubleClick', 'onMouseOver', 'onMouseOut', 'onMouseMove', 'onMouseDrag', 'onMouseWheel'];
  function ouve(o) { return !!o.draggable || EVENTOS.some(function (n) { return typeof o[n] === 'function'; }); }
  function sente(o, p) { // o ponto p, do Stage, está neste objeto (sem contar os filhos)?
    if (typeof o.hitArea === 'function') { var q = desfaz(matriz(o), p[0], p[1]); try { return !!o.hitArea(q[0], q[1]); } catch (e) { falhou(o, 'hitArea', e); o.hitArea = null; return false; } }
    var c = pontosDe(o); if (!c) return false;
    var m = [c[1][0] - c[0][0], c[1][1] - c[0][1], c[3][0] - c[0][0], c[3][1] - c[0][1], c[0][0], c[0][1]]; if (!(m[0] * m[3] - m[1] * m[2])) return false;
    var u = desfaz(m, p[0], p[1]); // de 0 a 1 ao longo de cada lado do box
    return o.hitArea === 'circle' ? (u[0] - 0.5) * (u[0] - 0.5) + (u[1] - 0.5) * (u[1] - 0.5) <= 0.25 : u[0] >= 0 && u[0] <= 1 && u[1] >= 0 && u[1] <= 1;
  }

  function ligar(o, stage) { // entra num Stage (ou sai): vale para o objeto e para os filhos
    if (o.stage) o.stage._corpos = null;
    if (stage) stage._corpos = null;
    o.stage = stage; o._acc = 0; o._px = o._py = o._estado = o._livre = o._arrasto = null; o._fase = 0; o.touching = nada();
    Object.keys(o.keyMatrix).forEach(function (k) { delete o.keyMatrix[k]; });
    if (stage) Object.keys(stage._apertadas).forEach(function (k) { o.keyMatrix[k] = true; });
    o.children.forEach(function (c) { ligar(c, stage); });
  }

  window.cloneAstrObj = function (orig) {
    if (!orig || !orig._astr) { console.error('cloneAstrObj: o argumento precisa ser um AstrObj.'); return null; }
    var feitos = new Map();
    (function criar(o) { feitos.set(o, o._sprite ? vestir(window.newAstrObj(), copiaSprite(o._sprite)) : window.newAstrObj()); o.children.forEach(criar); })(orig);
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
      Object.keys(o).forEach(function (k) { if (k !== 'children' && k !== 'keyMatrix' && k !== 'touching' && !TAMANHO[k] && !(o._sprite && SPRITE[k])) n[k] = copia(o[k]); });
      n._auto = o._auto; n._w = o._w; n._h = o._h; n._junta = o._junta;
      if (o._rig) n._rig = copiaRig(o._rig, feitos);
      o.children.forEach(function (c) { var m = feitos.get(c); n.children.push(m); m.parent = n; encher(c); });
    })(orig);
    return feitos.get(orig);
  };

  // ---- camadas ----
  function numero(v) { return typeof v === 'number' && isFinite(v); }
  var lidas = new WeakMap();
  function camadaDoDraw(f) { // function (ctx, layer = 3): o número escrito como padrão do segundo parâmetro
    if (typeof f !== 'function') return null;
    if (lidas.has(f)) return lidas.get(f);
    var m = /^[^(]*\(\s*[\w$]+\s*,\s*[\w$]+\s*=\s*([-+]?(?:\d+\.?\d*|\.\d+))\s*[,)]/.exec(Function.prototype.toString.call(f)), v = m ? parseFloat(m[1]) : null;
    lidas.set(f, v); return v;
  }
  function camadaPedida(o) { return numero(o.layer) ? o.layer : camadaDoDraw(o.draw); }
  // os filhos na ordem de desenho. lista.atras: quantos ficam atrás do desenho do pai (layer negativo).
  // Sem nenhuma camada pedida, é a ordem natural. Se houver, quem não pediu recebe 0.1, 0.2, 0.3..., sempre abaixo da menor camada
  // positiva pedida e acima de 0 (se não couberem, o passo diminui)
  function emOrdem(o) {
    var cs = o.children, n = cs.length, menor = Infinity, sem = 0, usa = false, i, v, L;
    for (i = 0; i < n; i++) { v = cs[i]._camada = camadaPedida(cs[i]); if (v === null) sem++; else { usa = true; if (v > 0 && v < menor) menor = v; } }
    if (!usa) { cs.atras = 0; return cs; }
    var k = 0, dez = (sem + 1) / 10 <= menor || sem / 10 < menor;
    for (i = 0; i < n; i++) if (cs[i]._camada === null) { k++; cs[i]._camada = dez ? k / 10 : menor * k / (sem + 1); }
    L = cs.map(function (c, j) { return { c: c, j: j }; }).sort(function (a, b) { return a.c._camada - b.c._camada || a.j - b.j; }).map(function (e) { return e.c; });
    for (i = 0; i < n && L[i]._camada < 0; i++); L.atras = i;
    return L;
  }
  var SOLEITURA = {
    currentLayer: { enumerable: false, configurable: true, get: function () {
      if (!this.parent) return numero(this.layer) ? this.layer : camadaDoDraw(this.draw) || 0;
      emOrdem(this.parent); return this._camada === null ? (this.parent.children.indexOf(this) + 1) / 10 : this._camada;
    }, set: function () { console.warn('Asteroids Engine: currentLayer é só para leitura. Para escolher a camada, use layer.'); } },
    motion: { enumerable: false, configurable: true, get: function () { return this._rig && this._rig.toca ? this._rig.toca.nome : null; }, set: function () { console.warn('Asteroids Engine: motion é só para leitura. Use playMotion() e stopMotion().'); } }
  };

  // ---- imagens ----
  // Uma "fonte" é uma lista de pedaços: cada arquivo inteiro é um pedaço com um quadro; uma folha é um pedaço com vários, em grade.
  // Tudo o que depende do tamanho da imagem só é calculado depois que ela carrega.
  var IMAGENS = {}; // por endereço: vários sprites usam a mesma imagem
  function imagem(src) {
    if (src && typeof src === 'object') {
      var pronta = function () { return src.complete !== false && (src.naturalWidth || src.videoWidth || src.width) > 0; };
      if (!src._astrImagem) { oculto(src, '_astrImagem', { im: src, ok: pronta(), erro: false, espera: [], nome: 'imagem' }); if (!src._astrImagem.ok && src.addEventListener) ouvirImagem(src, src._astrImagem); }
      return src._astrImagem;
    }
    src = String(src);
    if (IMAGENS[src] && !IMAGENS[src].erro) return IMAGENS[src];
    var im = new Image(), r = IMAGENS[src] = { im: im, ok: false, erro: false, espera: [], nome: src.length > 90 ? src.slice(0, 90) + '…' : src };
    ouvirImagem(im, r); im.src = src; return r;
  }
  function ouvirImagem(im, r) {
    var fim = function (ok) { if (r.ok || r.erro) return; r.ok = ok; r.erro = !ok; if (!ok) console.error('Asteroids Engine: não consegui carregar a imagem ' + r.nome); r.espera.splice(0).forEach(function (f) { f(r); }); };
    im.addEventListener('load', function () { fim(true); }); im.addEventListener('error', function () { fim(false); });
  }
  function larg(r) { return r.im.naturalWidth || r.im.videoWidth || r.im.width || 0; }
  function alt(r) { return r.im.naturalHeight || r.im.videoHeight || r.im.height || 0; }
  function enderecos(src) { // "corre{1-8}.png" -> corre1.png ... corre8.png; {01-08} mantém os zeros
    if (Array.isArray(src)) return src.reduce(function (l, s) { return l.concat(enderecos(s)); }, []);
    var m = typeof src === 'string' && !/^data:/.test(src) && /^([\s\S]*?)\{(\d+)-(\d+)\}([\s\S]*)$/.exec(src); if (!m) return [src];
    var a = +m[2], b = +m[3], casas = m[2].length > 1 && m[2][0] === '0' ? m[2].length : 0, l = [];
    for (var i = a; a <= b ? i <= b : i >= b; i += a <= b ? 1 : -1) { var n = String(i); while (n.length < casas) n = '0' + n; l.push(m[1] + n + m[4]); }
    return enderecos(l);
  }
  function novaFonte(src, op) {
    var grade = op.frameWidth || op.frameHeight || op.columns || op.rows ? op : null;
    return { grade: grade, ims: enderecos(src).map(imagem), limite: op.count > 0 ? Math.floor(op.count) : Infinity };
  }
  function fontePronta(F) { return F.ims.every(function (r) { return r.ok || r.erro; }); }
  function medidas(F, r) { // a grade de uma folha: colunas, linhas e tamanho de cada quadro
    var g = F.grade; if (!g || !r.ok) return { c: 1, l: 1, w: r.ok ? larg(r) : 0, h: r.ok ? alt(r) : 0, m: 0, e: 0 };
    var m = +g.margin || 0, e = +g.spacing || 0, W = larg(r) - 2 * m, H = alt(r) - 2 * m, w = +g.frameWidth || 0, h = +g.frameHeight || 0, c = +g.columns || 0, l = +g.rows || 0;
    if (!c) c = w ? Math.max(1, Math.floor((W + e + 0.01) / (w + e))) : 1; if (!l) l = h ? Math.max(1, Math.floor((H + e + 0.01) / (h + e))) : 1;
    return { c: c, l: l, w: w || (W - e * (c - 1)) / c, h: h || (H - e * (l - 1)) / l, m: m, e: e };
  }
  function totalDe(F) { return Math.min(F.limite, F.ims.reduce(function (n, r) { var g = medidas(F, r); return n + g.c * g.l; }, 0)); }
  function recorte(F, i) { // o quadro i da fonte: que imagem e que parte dela
    for (var k = 0; k < F.ims.length; k++) { var r = F.ims[k], g = medidas(F, r), n = g.c * g.l; if (i < n) return r.ok ? { im: r.im, x: g.m + (i % g.c) * (g.w + g.e), y: g.m + Math.floor(i / g.c) * (g.h + g.e), w: g.w, h: g.h } : null; i -= n; }
    return null;
  }
  function quadrosDe(v) { // 3, "0-5", "0-3,2,1", [0, 1, "4-7"] -> lista de números
    if (Array.isArray(v)) return v.reduce(function (l, x) { return l.concat(quadrosDe(x)); }, []);
    if (numero(v)) return [Math.floor(v)];
    return String(v).split(',').reduce(function (l, p) { var m = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(p); if (!m) { console.warn('Asteroids Engine: não entendi os quadros "' + p + '". Use, por exemplo, "0-5" ou [0, 1, 2].'); return l; } var a = +m[1], b = m[2] === undefined ? a : +m[2]; for (var i = a; a <= b ? i <= b : i >= b; i += a <= b ? 1 : -1) l.push(i); return l; }, []);
  }
  function listaDe(A) { // os quadros de uma animação, quando a imagem já permite saber
    if (A.lista) return A.lista; if (!fontePronta(A.fonte)) return null;
    var n = totalDe(A.fonte), l;
    if (A.linha !== null) { var c = medidas(A.fonte, A.fonte.ims[0]).c; l = []; for (var i = 0; i < c; i++) l.push(A.linha * c + i); if (A.quadros) l = quadrosDe(A.quadros).map(function (q) { return A.linha * c + q; }); }
    else if (A.quadros) l = quadrosDe(A.quadros); else { l = []; for (var j = 0; j < n; j++) l.push(j); }
    var fora = l.filter(function (q) { return q >= n; }); if (fora.length) { console.warn('Asteroids Engine: a animação "' + A.nome + '" pede o quadro ' + fora[0] + ', mas a imagem só tem ' + n + ' (de 0 a ' + (n - 1) + ').'); l = l.filter(function (q) { return q < n; }); }
    return A.lista = l;
  }
  function novaAnimacao(S, nomeA, d) {
    if (typeof d === 'string' || typeof d === 'number' || Array.isArray(d)) d = { frames: d }; d = d || {};
    var temGrade = d.frameWidth || d.frameHeight || d.columns || d.rows;
    return { nome: nomeA, fonte: d.source ? novaFonte(d.source, temGrade ? d : (S.op.frameWidth || S.op.frameHeight) && enderecos(d.source).length === 1 ? Object.assign({}, S.op, { count: d.count, columns: 0, rows: 0 }) : d) : S.fonte, quadros: d.frames === undefined ? null : d.frames, linha: numero(d.row) ? d.row : null, fps: numero(d.fps) ? d.fps : S.fps, loop: d.loop !== false, next: d.next || null, lista: null };
  }
  function copiaSprite(S) { return Object.assign({}, S, { anims: Object.assign({}, S.anims) }); }
  function comecarAnimacao(o, A, i, anda) { var S = o._sprite; S.A = A; S.i = i || 0; S.tempo = 0; S.anda = anda; S.acabou = false; }
  function acharAnimacao(o, n) { var S = o._sprite; if (n === null || n === undefined) return S.toda; if (S.anims[n]) return S.anims[n]; if (!S.avisou) { S.avisou = true; console.warn('Asteroids Engine: a animação "' + n + '" não existe neste sprite. As que existem: ' + (Object.keys(S.anims).join(', ') || 'nenhuma') + '.'); } return null; }
  function irAoQuadro(o, a, b, anda) { // ("andar"), ("andar", 2) ou (2)
    var S = o._sprite, A = numero(a) ? S.A : acharAnimacao(o, a), i = numero(a) ? a : numero(b) ? b : 0; if (A) comecarAnimacao(o, A, Math.max(0, Math.floor(i)), anda); return o;
  }
  function animar(o, dt) { // um quadro do objeto se passou
    var S = o._sprite, A = S.A, l = listaDe(A); avisarCarga(o); if (!S.anda || !l || !l.length) return;
    S.tempo += dt * A.fps * (numero(o.animationSpeed) ? o.animationSpeed : 1);
    while (Math.abs(S.tempo) >= 1 - 1e-9) {
      var p = S.tempo > 0 ? 1 : -1; S.tempo -= p; var i = S.i + p;
      if (i >= 0 && i < l.length) { S.i = i; continue; }
      if (A.loop && !A.next) { S.i = p > 0 ? 0 : l.length - 1; continue; }
      S.anda = false; S.tempo = 0;
      if (A.next && S.anims[A.next]) comecarAnimacao(o, S.anims[A.next], 0, true);
      if (typeof o.onAnimationEnd === 'function') try { o.onAnimationEnd(A.nome); } catch (e) { falhou(o, 'onAnimationEnd', e); o.onAnimationEnd = null; }
      return;
    }
  }
  function carregado(S) { return fontePronta(S.fonte) && Object.keys(S.anims).every(function (n) { return fontePronta(S.anims[n].fonte); }); }
  function avisarCarga(o) { var S = o._sprite; if (S.avisouCarga || !carregado(S)) return; S.avisouCarga = true; if (typeof o.onLoad === 'function') try { o.onLoad(); } catch (e) { falhou(o, 'onLoad', e); } }
  function desenharSprite(ctx, o) {
    var S = o._sprite, A = S.A, l = listaDe(A), q = l && l.length ? recorte(A.fonte, l[Math.min(S.i, l.length - 1)]) : null, ox = numero(o.originX) ? o.originX : 0.5, oy = numero(o.originY) ? o.originY : 0.5;
    if (q && q.w > 0 && q.h > 0) { var liso = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = !!o.smooth; ctx.drawImage(q.im, q.x, q.y, q.w, q.h, -q.w * ox, -q.h * oy, q.w, q.h); ctx.imageSmoothingEnabled = liso; return; }
    var w = +(A.fonte.grade || {}).frameWidth || 0, h = +(A.fonte.grade || {}).frameHeight || 0, erro = A.fonte.ims.some(function (r) { return r.erro; });
    if (erro) { w = w || 32; h = h || 32; ctx.save(); ctx.lineWidth = 1; ctx.strokeStyle = '#e5484d'; ctx.strokeRect(-w * ox, -h * oy, w, h); ctx.beginPath(); ctx.moveTo(-w * ox, -h * oy); ctx.lineTo(w - w * ox, h - h * oy); ctx.stroke(); ctx.restore(); } // imagem que não veio: um quadro vermelho no lugar
    else if (w && h) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.fillRect(-w * ox, -h * oy, w, h); ctx.restore(); } // carregando: já ocupa o seu tamanho
  }
  var SPRITE = {
    frame: { enumerable: true, configurable: true, get: function () { return this._sprite.i; }, set: function (v) { if (numero(+v)) { this._sprite.i = Math.max(0, Math.floor(+v)); this._sprite.tempo = 0; } } },
    totalFrames: { enumerable: true, configurable: true, get: function () { var l = listaDe(this._sprite.A); return l ? l.length : 0; }, set: function () {} },
    animation: { enumerable: true, configurable: true, get: function () { return this._sprite.A.nome; }, set: function (v) { this.animate(v); } },
    animating: { enumerable: true, configurable: true, get: function () { return this._sprite.anda; }, set: function (v) { this._sprite.anda = !!v; } },
    loaded: { enumerable: true, configurable: true, get: function () { return carregado(this._sprite); }, set: function () {} }
  };
  function vestir(o, S) { // faz de um AstrObj um sprite
    o._sprite = S; Object.defineProperties(o, SPRITE);
    return Object.assign(o, {
      smooth: true, originX: 0.5, originY: 0.5, animationSpeed: 1, onLoad: null, onAnimationEnd: null,
      addAnimation: function (n, d) { this._sprite.anims[n] = novaAnimacao(this._sprite, String(n), d); this._sprite.avisouCarga = false; return this; },
      animate: function (n) { var A = acharAnimacao(this, n); if (A && A !== this._sprite.A) comecarAnimacao(this, A, 0, true); else if (A && !this._sprite.anda && A.loop) this._sprite.anda = true; return this; },
      gotoAndPlay: function (a, b) { return irAoQuadro(this, a, b, true); },
      gotoAndStop: function (a, b) { return irAoQuadro(this, a, b, false); },
      nextFrame: function () { var n = this.totalFrames; this._sprite.anda = false; if (n) this.frame = Math.min(n - 1, this.frame + 1); return this; },
      prevFrame: function () { this._sprite.anda = false; this.frame = Math.max(0, this.frame - 1); return this; }
    });
  }
  window.newAstrSprite = function (src, op) {
    op = Object.assign({}, op); if (!src || (Array.isArray(src) && !src.length)) { console.error('newAstrSprite: diga qual é a imagem, ou a lista de imagens.'); src = 'data:,'; }
    var S = { op: op, fonte: novaFonte(src, op), fps: numero(op.fps) ? op.fps : 12, anims: {}, A: null, i: 0, tempo: 0, anda: true, avisou: false, avisouCarga: false };
    S.toda = { nome: null, fonte: S.fonte, quadros: op.frames === undefined ? null : op.frames, linha: null, fps: S.fps, loop: op.loop !== false, next: null, lista: null }; S.A = S.toda;
    var o = vestir(window.newAstrObj(), S);
    ['smooth', 'originX', 'originY', 'animationSpeed', 'onLoad', 'onAnimationEnd'].forEach(function (k) { if (op[k] !== undefined) o[k] = op[k]; });
    var nomes = Object.keys(op.animations || {}); nomes.forEach(function (n) { o.addAnimation(n, op.animations[n]); }); if (nomes.length) comecarAnimacao(o, S.anims[nomes[0]], 0, true); // começa pela primeira
    return o;
  };
  window.loadAstrImages = function (lista, pronto) { // carrega antes de começar; pronto(falhas)
    var L = enderecos(Array.isArray(lista) ? lista : [lista]).map(imagem);
    var p = Promise.all(L.map(function (r) { return r.ok || r.erro ? r : new Promise(function (f) { r.espera.push(f); }); })).then(function () { return L.filter(function (r) { return r.erro; }).map(function (r) { return r.nome; }); });
    if (typeof pronto === 'function') p.then(pronto);
    return p;
  };

  // ---- rigging: ossos ----
  // Um osso é um AstrObj desenhado do (0, 0) dele para a direita, com boneLength de comprimento. O que entra com addBone fica preso na
  // ponta: girar o osso leva junto tudo o que vem depois.
  function juntar(o, c, layer) {
    var r = layer === undefined ? o.addChild(c) : o.addChild(c, layer); if (!r) return null;
    c._junta = true; if (c.materialState === 'solid') c.materialState = 'gaseous'; // as partes de um corpo não barram umas às outras
    if (!o.boneLength) console.warn('Asteroids Engine: addBone prende na ponta do osso, e este tem boneLength 0. Defina boneLength.');
    prender(o); return c;
  }
  function prender(o) { o.children.forEach(function (c) { if (c._junta) { c.x = (+o.boneLength || 0) * (+o.boneStretch || 1); c.y = 0; } }); }
  function corrente(o) { var l = [o], p = o, c; while ((c = p.children.filter(function (x) { return x._junta; })[0]) && c.boneLength > 0) { l.push(c); p = c; } return l; }
  function menorGiro(a) { a %= 360; return a > 180 ? a - 360 : a <= -180 ? a + 360 : a; }
  function limitar(o, g) { g = menorGiro(g); if (numero(o.minRotate) && g < o.minRotate) g = o.minRotate; if (numero(o.maxRotate) && g > o.maxRotate) g = o.maxRotate; return g; }
  // gira o osso e os seguintes até a ponta do último chegar a (x, y), contado como o x e o y do osso, ou a outro AstrObj
  function alcancar(o, x, y) {
    if (x && x._astr) { var q = posicaoEm(x, o); if (!q) return false; x = q[0]; y = q[1]; }
    var B = corrente(o), G = 180 / Math.PI, dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy), k = 1, soma = 0, lado = o.bend < 0 ? -1 : 1, i;
    var L = B.map(function (b) { k *= Math.abs(b.scale * b.scaleX) || 1; var l = (+b.boneLength || 0) * k; soma += l; return l; }); if (!soma) return false;
    var e = 1; if (o.stretch) { var max = numero(o.stretch) && o.stretch > 1 ? o.stretch : Infinity; if (d > soma || B.length === 1) e = Math.max(0.05, Math.min(max, d / soma)); }
    B.forEach(function (b, j) { b.boneStretch = e; L[j] *= e; }); soma *= e;
    var A = [], base = d ? Math.atan2(dy, dx) : o.rotate / G;
    if (B.length === 1) A = [base];
    else if (B.length === 2) {
      var a = L[0], b = L[1], r = Math.max(Math.abs(a - b) + 1e-6, Math.min(a + b, d)), c1 = (a * a + r * r - b * b) / (2 * a * r), c2 = (a * a + b * b - r * r) / (2 * a * b);
      var g1 = Math.acos(Math.max(-1, Math.min(1, c1))), g2 = Math.PI - Math.acos(Math.max(-1, Math.min(1, c2)));
      A = [base - lado * g1, base - lado * g1 + lado * g2];
    } else { // três ossos ou mais: da ponta para a base e da base para a ponta, algumas vezes
      var P = [[0, 0]], ang = 0; B.forEach(function (b, j) { ang += b.rotate / G; P.push([P[j][0] + Math.cos(ang) * L[j], P[j][1] + Math.sin(ang) * L[j]]); });
      var reto = P.every(function (p) { return Math.abs(p[0] * P[P.length - 1][1] - p[1] * P[P.length - 1][0]) < 0.01 * soma * soma; });
      if (reto) for (i = 1; i < P.length - 1; i++) { P[i][0] += Math.sin(base) * lado * L[i] * 0.3; P[i][1] -= Math.cos(base) * lado * L[i] * 0.3; } // esticado, não saberia para que lado dobrar
      var T = d > soma ? [dx / d * soma, dy / d * soma] : [dx, dy], n = P.length - 1, puxa = function (p, q, l) { var u = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1e-6; p[0] = q[0] + (p[0] - q[0]) / u * l; p[1] = q[1] + (p[1] - q[1]) / u * l; };
      for (var v = 0; v < 14; v++) { P[n] = T.slice(); for (i = n - 1; i >= 0; i--) puxa(P[i], P[i + 1], L[i]); P[0] = [0, 0]; for (i = 1; i <= n; i++) puxa(P[i], P[i - 1], L[i - 1]); if (Math.hypot(P[n][0] - T[0], P[n][1] - T[1]) < 0.05) break; }
      A = L.map(function (l, j) { return Math.atan2(P[j + 1][1] - P[j][1], P[j + 1][0] - P[j][0]); });
    }
    B.forEach(function (b, j) { b.rotate = limitar(b, (A[j] - (j ? A[j - 1] : 0)) * G); prender(b); });
    return d <= soma + 0.01;
  }

  // ---- poses e movimentos: ângulos (ou outros valores) por nome de objeto ----
  function rig(o) { return o._rig || (o._rig = { movs: {}, toca: null, pernas: [], px: null, py: null }); }
  function partes(o) { var m = {}; (function ver(p) { p.children.forEach(function (c) { if (c.name !== undefined && c.name !== null && c.name !== '') (m[c.name] = m[c.name] || []).push(c); ver(c); }); })(o); return m; }
  function lerPose(o) { var m = partes(o), p = {}; Object.keys(m).forEach(function (n) { p[n] = Math.round(menorGiro(m[n][0].rotate) * 100) / 100; }); return p; }
  function abrir(p) { var r = {}; Object.keys(p || {}).forEach(function (n) { r[n] = numero(p[n]) ? { rotate: p[n] } : p[n] || {}; }); return r; }
  function aplicar(o, f) { var m = partes(o); f(function (n, k, v) { (m[n] || []).forEach(function (c) { if (numero(v)) c[k] = v; }); }, m); }
  function porPose(o, p) { p = abrir(p); if (o._rig) o._rig.toca = null; aplicar(o, function (poe) { Object.keys(p).forEach(function (n) { Object.keys(p[n]).forEach(function (k) { poe(n, k, p[n][k]); }); }); }); return o; }
  function novoMovimento(o, nomeM, poses, op) {
    if (numero(op)) op = { frames: op }; op = op || {}; if (!Array.isArray(poses) || !poses.length) { console.error('addMotion: o segundo parâmetro é a lista de poses.'); return o; }
    var P = poses.map(abrir), canais = {}; P.forEach(function (p) { Object.keys(p).forEach(function (n) { Object.keys(p[n]).forEach(function (k) { canais[n + '\n' + k] = [n, k]; }); }); });
    canais = Object.keys(canais).map(function (c) { // cada valor ao longo das poses; o que uma pose não diz fica como na anterior. Ângulos seguem pelo caminho mais curto
      var n = canais[c][0], k = canais[c][1], ult = null, v = P.map(function (p) { return p[n] && numero(p[n][k]) ? p[n][k] : null; }), i; for (i = 0; i < v.length; i++) if (v[i] !== null) { ult = v[i]; } for (i = 0; i < v.length; i++) { if (v[i] === null) v[i] = ult; else ult = v[i]; }
      if (k === 'rotate') for (i = 1; i < v.length; i++) v[i] = v[i - 1] + menorGiro(v[i] - v[i - 1]); return { n: n, k: k, v: v };
    });
    rig(o).movs[nomeM] = { nome: String(nomeM), canais: canais, n: P.length, q: Math.max(1, +op.frames || 10), loop: op.loop !== false, next: op.next || null, ease: op.ease || 'smooth' }; return o;
  }
  function comecarMovimento(o, M, mistura) { var de = {}, m = partes(o); M.canais.forEach(function (c) { if (m[c.n]) de[c.n + c.k] = m[c.n][0][c.k]; }); rig(o).toca = { M: M, nome: M.nome, t: 0, de: de, mist: 0, em: Math.max(0, numero(mistura) ? mistura : 6) }; }
  function tocarMovimento(o, n, mistura) { var R = rig(o), M = R.movs[n]; if (!M) { console.warn('Asteroids Engine: o movimento "' + n + '" não existe neste objeto. Use addMotion.'); return o; } if (R.toca && R.toca.M === M) return o; comecarMovimento(o, M, mistura); return o; }
  function irPara(o, p, quadros, ease) { var a = {}, m = partes(o); p = abrir(p); Object.keys(p).forEach(function (n) { if (!m[n]) return; a[n] = {}; Object.keys(p[n]).forEach(function (k) { a[n][k] = m[n][0][k]; }); }); novoMovimento(o, '(pose)', [a, p], { frames: numero(quadros) ? quadros : 10, loop: false, ease: ease || 'ease' }); comecarMovimento(o, rig(o).movs['(pose)'], 0); return o; }
  function valorEm(M, v, t) { // o valor no instante t, em poses
    var n = M.n, i = Math.floor(t), u = t - i, g = function (j) { if (!M.loop) return v[Math.max(0, Math.min(n - 1, j))]; var c = Math.floor(j / n); return v[((j % n) + n) % n] + c * M.volta; };
    if (n === 1 || M.ease === 'none') return g(i); var a = g(i), b = g(i + 1); if (M.ease === 'linear') return a + (b - a) * u; if (M.ease === 'ease') { u = u * u * (3 - 2 * u); return a + (b - a) * u; }
    var z = g(i - 1), c = g(i + 2); return a + 0.5 * u * (b - z + u * (2 * z - 5 * a + 4 * b - c + u * (3 * (a - b) + c - z))); // curva que passa por todas as poses, sem parar em cada uma
  }
  function avancarMovimento(o) {
    var K = o._rig.toca, M = K.M, fim = M.loop ? M.n : M.n - 1, acabou = false; K.t += 1 / M.q; if (K.mist < K.em) K.mist++;
    if (K.t >= fim - 1e-9) { if (M.loop) K.t %= M.n; else { K.t = fim; acabou = true; } }
    aplicar(o, function (poe) { M.canais.forEach(function (c) {
      M.volta = c.k === 'rotate' && M.loop ? Math.round((c.v[M.n - 1] + menorGiro(c.v[0] - c.v[M.n - 1]) - c.v[0]) / 360) * 360 : 0; var v = valorEm(M, c.v, K.t), de = K.de[c.n + c.k];
      if (K.mist < K.em && numero(de)) { var f = K.mist / K.em; v = c.k === 'rotate' ? de + menorGiro(v - de) * f : de + (v - de) * f; } poe(c.n, c.k, v);
    }); });
    if (acabou) { o._rig.toca = null; if (M.next && o._rig.movs[M.next]) comecarMovimento(o, o._rig.movs[M.next], 6); if (typeof o.onMotionEnd === 'function') try { o.onMotionEnd(M.nome); } catch (e) { falhou(o, 'onMotionEnd', e); o.onMotionEnd = null; } }
  }

  // ---- pernas: cada pé fica plantado enquanto o corpo anda; quando fica para trás, dá um passo ----
  function novaPerna(o, c, x, y, grupo) {
    if (!c || !c._astr) { console.error('addLeg: o primeiro parâmetro é o osso de onde a perna começa.'); return null; }
    if (!dentro(c, o)) o.addChild(c); if (c.materialState === 'solid') c.materialState = 'gaseous';
    var R = rig(o), P = { bone: c, restX: +x || 0, restY: +y || 0, group: numero(grupo) ? grupo : R.pernas.length % 2, x: null, y: null, lifted: false, t: 0, de: null, ant: null };
    R.pernas.push(P); return P;
  }
  function andarPernas(o) {
    var L = o._rig.pernas, a = o.rotate * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), sx = o.scale * o.scaleX, sy = o.scale * o.scaleY, D = Math.max(2, Math.round(+o.stepTime || 10)), lim = Math.max(0.5, +o.stepDistance || 14), chao = typeof o.stepGround === 'function' ? o.stepGround : null, erro = {}, ar = {}, vez = null, maior = 0;
    L.forEach(function (p) { // onde o pé descansaria agora, nas coordenadas do pai do corpo
      var x = p.restX * sx, y = p.restY * sy, q = [o.x + x * c - y * s, o.y + x * s + y * c]; if (chao) q[1] = +chao.call(o, q[0], q[1]) || 0;
      p.v = p.ant ? [q[0] - p.ant[0], q[1] - p.ant[1]] : [0, 0]; if (Math.hypot(p.v[0], p.v[1]) > lim * 3) p.x = null; p.ant = q; p.q = q; // saltou de lugar
      if (p.x === null) { p.x = q[0]; p.y = q[1]; p.t = 0; } p.e = Math.hypot(q[0] - p.x, q[1] - p.y); var vv = Math.hypot(p.v[0], p.v[1]), falta = p.e;
      if (vv > 0.1) falta = Math.max(((q[0] - p.x) * p.v[0] + (q[1] - p.y) * p.v[1]) / vv, Math.abs((q[0] - p.x) * p.v[1] - (q[1] - p.y) * p.v[0]) / vv); // andando, só conta quem ficou para trás ou de lado, e não quem acabou de pisar à frente
      if (p.t) ar[p.group] = true; else erro[p.group] = Math.max(erro[p.group] || 0, falta);
    });
    var parado = L.every(function (p) { return Math.hypot(p.v[0], p.v[1]) < 0.1; });
    if (!Object.keys(ar).length) Object.keys(erro).forEach(function (g) { if (erro[g] > (parado ? lim * 0.25 : lim * 0.55) && erro[g] > maior) { maior = erro[g]; vez = g; } }); // um grupo por vez, o mais atrasado
    L.forEach(function (p) {
      if (String(p.group) === vez && p.e > lim * 0.12) { p.t = 1; p.de = [p.x, p.y]; } p.alto = 0;
      if (p.t) {
        var k = p.t / D, u = k * k * (3 - 2 * k), px = p.q[0] + p.v[0] * D * 0.56, py = p.q[1] + p.v[1] * D * 0.56; if (chao) py = +chao.call(o, px, py) || 0;
        p.x = p.de[0] + (px - p.de[0]) * u; p.y = p.de[1] + (py - p.de[1]) * u; p.alto = Math.sin(k * Math.PI) * (+o.stepLift || 0);
        if (++p.t > D) { p.t = 0; p.alto = 0; if (typeof o.onStep === 'function') try { o.onStep(p); } catch (e) { falhou(o, 'onStep', e); o.onStep = null; } }
      } else if (p.e > lim) { p.x = p.q[0] + (p.x - p.q[0]) * lim / p.e; p.y = p.q[1] + (p.y - p.q[1]) * lim / p.e; } // nenhum pé se afasta mais do que stepDistance
      p.lifted = p.t > 0; var b = p.bone, w = [p.x, p.y - p.alto]; if (o.parent) w = leva(matriz(o.parent), w[0], w[1]); if (b.parent) w = desfaz(matriz(b.parent), w[0], w[1]); alcancar(b, w[0], w[1]);
    });
  }
  function articular(o) { if (o._rig.toca) avancarMovimento(o); if (o._rig.pernas.length) andarPernas(o); }
  function copiaRig(R, feitos) { return { movs: Object.assign({}, R.movs), toca: R.toca ? Object.assign({}, R.toca) : null, pernas: R.pernas.map(function (p) { return Object.assign({}, p, { bone: feitos.get(p.bone) || p.bone }); }) }; }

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
    if (o._arrasto) { o.gravitySpeedX = o.gravitySpeedY = 0; return null; } // na mão de alguém, não cai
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
    if (!o._arrasto && longe > 100 && longe > 2 * Math.max(u.r - u.l, u.b - u.t)) { // mudou de lugar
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
    var lugar, cv, ctx, desenhar, raf, antes, voltas = 0, controles = null, porCodigo = {}, porToque = {}, toque = null, ligado = false;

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

    // ---- mouse ----
    // Cada ponteiro (o mouse, ou um dedo) é acompanhado em separado; o principal é o que os valores mouseX, mouseY... mostram
    var BITS = { left: 1, right: 2, middle: 4 }, ponteiros = {}, principal = null, lido = false, ouvem = false, sobre = [], onde = null, Rq = null, mira = null, clique = null, cursorAntes = null;
    stage.cursor = null; stage.contextMenu = true; stage.touchControls = true; stage.stick = { x: 0, y: 0, angle: 0, distance: 0 };
    EVENTOS.forEach(function (n) { if (n !== 'onMouseOver' && n !== 'onMouseOut') stage[n] = null; });
    var INTERATIVO = 'a,button,input,select,textarea,label,summary,option,[contenteditable=""],[contenteditable="true"]';
    function usaMouse() { return lido || ouvem || mira || EVENTOS.some(function (n) { return typeof stage[n] === 'function'; }); }
    function procurarOuvintes() { ouvem = false; percorrer(raiz, function (o) { if (!ouvem && ouve(o)) ouvem = true; }); }
    function meu(t) { // o que está sob o ponteiro é o jogo, e não um botão, uma janela ou um painel?
      if (!lugar || !t || !t.closest) return false;
      if (lugar.pagina === undefined) return t === lugar.el || t.id === 'canvas';
      var p = t.closest('.astr-painel,.astr-toque'); if (p && p !== lugar.el) return false;
      return (lugar.pagina || lugar.el.contains(t)) && !t.closest(INTERATIVO);
    }
    function noStage(x, y) { // da janela do navegador para o Stage
      if (!cv || !M) return [0, 0]; if (!Rq) Rq = cv.getBoundingClientRect(); if (!Rq.width || !Rq.height) return [0, 0];
      return [((x - Rq.left) * M.W / Rq.width - M.x) / M.z, ((y - Rq.top) * M.H / Rq.height - M.y) / M.z];
    }
    function posicao() {
      if (mira && mira.dir && mira.obj.stage === stage) { var c = leva(matriz(mira.obj), 0, 0), k = mira.dir; return [c[0] + k[0] * mira.longe, c[1] + k[1] * mira.longe]; }
      return onde ? noStage(onde[0], onde[1]) : [0, 0];
    }
    oculto(stage, '_mouse', function () { lido = true; return posicao(); });
    oculto(stage, '_apertou', function (o) { lido = true; return Object.keys(ponteiros).some(function (i) { return ponteiros[i].botao !== null && ponteiros[i].alvo && dentro(ponteiros[i].alvo, o); }); });
    oculto(stage, '_pegar', function (o, centro, id) { var p = noPai(o, id === undefined ? stage._mouse() : noStage(ponteiros[id].x, ponteiros[id].y)); lido = true; o._arrasto = { id: id, x: centro ? 0 : o.x - p[0], y: centro ? 0 : o.y - p[1] }; });
    function botoes() { var b = { left: !!(mira && mira.usando), right: false, middle: false }; Object.keys(ponteiros).forEach(function (i) { var q = ponteiros[i]; if (q.botao === null) return; Object.keys(BITS).forEach(function (n) { if (q.mascara & BITS[n] && aceita(n)) b[n] = true; }); }); return b; }
    function aceita(n) { return n === 'left' || (stage.contextMenu === false && lugar && lugar.pagina !== undefined); } // no fundo do Canvas Infinito, os outros botões são do pan
    var VALORES = {
      mouseX: function () { return stage._mouse()[0]; }, mouseY: function () { return stage._mouse()[1]; },
      mouseAngle: function () { return stage.mouseFrom(0, 0).angle; }, mouseDistance: function () { return stage.mouseFrom(0, 0).distance; },
      mouseDown: function () { lido = true; return botoes().left; }, mouseButtons: function () { lido = true; return botoes(); },
      mouseInside: function () { lido = true; return !!(mira && mira.usando) || !!(principal !== null && ponteiros[principal] && ponteiros[principal].dentro); },
      touches: function () { lido = true; return Object.keys(ponteiros).filter(function (i) { return ponteiros[i].tipo === 'touch' && ponteiros[i].botao !== null; }).map(function (i) { var q = ponteiros[i], p = noStage(q.x, q.y); return { id: +i, x: p[0], y: p[1] }; }); }
    };
    Object.keys(VALORES).forEach(function (n) { Object.defineProperty(stage, n, { enumerable: true, configurable: true, get: VALORES[n], set: function () { console.warn('Asteroids Engine: os valores do mouse são só para leitura.'); } }); });
    stage.mouseFrom = function (x, y) { var p = stage._mouse(), a = x && x._astr ? leva(matriz(x), 0, 0) : [+x || 0, +y || 0]; return rumo(p[0] - a[0], p[1] - a[1]); };
    function achar(p) { // o objeto mais à frente que se interessa pelo mouse
      if (!ouvem) return null;
      return (function ver(o, herda) {
        if (!o.visible || o.alpha <= 0) return null;
        herda = herda || ouve(o);
        var L = emOrdem(o), a; // na ordem em que são desenhados, do último para o primeiro
        for (var i = L.length - 1; i >= L.atras; i--) if ((a = ver(L[i], herda))) return a;
        if (herda && sente(o, p)) return o;
        for (i = L.atras - 1; i >= 0; i--) if ((a = ver(L[i], herda))) return a;
        return null;
      })(raiz, false);
    }
    function linhagem(o) { var l = []; for (; o; o = o.parent) l.push(o); return l; }
    function avisar(o, n, info) { // chama a função do objeto; devolve false se ele não quer que o evento siga
      if (typeof o[n] !== 'function') return true;
      var q = o === stage ? [info.stageX, info.stageY] : desfaz(matriz(o), info.stageX, info.stageY);
      try { return o[n](Object.assign({ type: n }, info, { x: q[0], y: q[1] })) !== false; } catch (e) { falhou(o, n, e); o[n] = null; return true; }
    }
    function disparar(n, alvo, info) { // do objeto para os pais, e por fim para o Stage
      info.target = alvo || null;
      for (var l = linhagem(alvo), i = 0; i < l.length; i++) { if (l[i].stage !== stage) break; if (!avisar(l[i], n, info)) return; }
      if (vivo) avisar(stage, n, info);
    }
    function dados(q, x, y) { var p = noStage(q.x, q.y); return { stageX: p[0], stageY: p[1], dx: x || 0, dy: y || 0, button: q.botao || 'left', inside: true, wheel: 0, pointer: q.tipo, id: q.id }; }
    function pairar() { // entradas e saídas; roda também a cada quadro, porque os objetos se movem sob um mouse parado
      var q = principal === null ? null : ponteiros[principal], novo = q && q.dentro && ouvem && raiz.playing ? linhagem(achar(noStage(q.x, q.y))) : [], antes = sobre, i;
      sobre = novo; q = q || { x: 0, y: 0, botao: null, tipo: 'mouse', id: 0 };
      antes.forEach(function (o) { if (novo.indexOf(o) < 0 && o.stage === stage) avisar(o, 'onMouseOut', Object.assign(dados(q), { target: o, inside: false })); });
      for (i = novo.length - 1; i >= 0; i--) if (antes.indexOf(novo[i]) < 0) avisar(novo[i], 'onMouseOver', Object.assign(dados(q), { target: novo[i] }));
      apontar(q.dentro ? novo : null);
    }
    function apontar(l) { // o cursor: o do objeto, o automático ou o do Stage
      var c = '', pega = false; if (l) { percorrerAte(l, function (o) { if (o.cursor) c = o.cursor; else if (o.draggable) c = o._arrasto ? 'grabbing' : 'grab'; else if (typeof o.onClick === 'function' || typeof o.onMousePress === 'function') c = 'pointer'; return c; }); pega = !!c; if (!c && stage.cursor) { c = stage.cursor; pega = true; } }
      var e = lugar.pagina ? document.documentElement : lugar.el;
      if (pega) { if (cursorAntes === null) cursorAntes = e.style.cursor; if (e.style.cursor !== c) e.style.cursor = c; } else if (cursorAntes !== null) { e.style.cursor = cursorAntes; cursorAntes = null; }
    }
    function percorrerAte(l, f) { for (var i = 0; i < l.length; i++) if (f(l[i])) return; }
    var BOTOES = { 0: 'left', 1: 'middle', 2: 'right' };
    function guardarPonteiro(e) {
      var q = ponteiros[e.pointerId] || (ponteiros[e.pointerId] = { id: e.pointerId, tipo: e.pointerType || 'mouse', botao: null, alvo: null, andou: 0, dentro: false }), x = e.clientX, y = e.clientY;
      q.antes = q.x === undefined ? [x, y] : [q.x, q.y]; q.x = x; q.y = y; q.dentro = meu(e.target);
      if (principal === null || !ponteiros[principal] || (ponteiros[principal].botao === null && ponteiros[principal].tipo === 'touch') || q.tipo !== 'touch') principal = e.pointerId;
      if (principal === e.pointerId && (q.dentro || q.botao !== null || onde)) onde = [x, y];
      return q;
    }
    function apertou(e) {
      Rq = null; procurarOuvintes(); var usa = usaMouse(), aqui = meu(e.target), b = BOTOES[e.button];
      if (controles && !controles.win.contains(e.target)) { ligado = false; if (aqui && usa && b === 'left') { if (e.pointerType === 'touch' && jogando) { e.preventDefault(); e.stopPropagation(); } else jogando = false; ligado = true; if (e.pointerType === 'touch') jogando = true; } else jogando = false; }
      if (!usa || !aqui || !b || !aceita(b)) return;
      medir(); var q = guardarPonteiro(e); if (q.botao !== null) return; // um botão de cada vez
      if (mira) mira.dir = null;
      q.botao = b; q.mascara = e.buttons || BITS[b]; q.andou = 0; onde = principal === e.pointerId ? [q.x, q.y] : onde;
      if (!raiz.playing || lugar.espera()) return;
      var a = q.alvo = achar(noStage(q.x, q.y)); if (principal === e.pointerId) pairar();
      if (b === 'left') percorrerAte(linhagem(a), function (o) { if (o.draggable) stage._pegar(o, false, e.pointerId); return o.draggable; });
      disparar('onMousePress', a, dados(q));
    }
    function moveu(e) {
      if (!ponteiros[e.pointerId] && !usaMouse()) { if (e.pointerType !== 'touch' && meu(e.target)) onde = [e.clientX, e.clientY]; return; }
      if (e.pointerType === 'touch' && !ponteiros[e.pointerId]) return; // um dedo que não começou no jogo
      Rq = null; var q = guardarPonteiro(e); if (!vivo || !raiz.playing || !M) return;
      if (q.botao !== null && q.tipo === 'mouse' && e.buttons !== q.mascara) { // outro botão, com o primeiro ainda apertado, não gera pointerdown
        var velha = q.mascara; q.mascara = e.buttons;
        Object.keys(BITS).forEach(function (n) {
          var era = velha & BITS[n], esta = e.buttons & BITS[n]; if (!era === !esta || !aceita(n) || q.botao === null) return;
          if (n === q.botao) { var resto = Object.keys(BITS).filter(function (k) { return k !== n && e.buttons & BITS[k] && aceita(k); })[0]; largar(q, q.dentro); if (resto) q.botao = resto; }
          else disparar(esta ? 'onMousePress' : 'onMouseRelease', achar(noStage(q.x, q.y)), Object.assign(dados(q), { button: n }));
        });
      }
      if (q.antes[0] === q.x && q.antes[1] === q.y) return;
      var a = noStage(q.antes[0], q.antes[1]), p = noStage(q.x, q.y), dx = p[0] - a[0], dy = p[1] - a[1]; q.andou += Math.hypot(q.x - q.antes[0], q.y - q.antes[1]);
      if (q.botao !== null) disparar('onMouseDrag', q.alvo && q.alvo.stage === stage ? q.alvo : null, dados(q, dx, dy));
      if (q.dentro) { if (principal === e.pointerId) pairar(); disparar('onMouseMove', achar(p), dados(q, dx, dy)); }
    }
    function soltou(e) {
      var q = ponteiros[e.pointerId]; if (!q) return;
      if (e.type === 'pointerup') { Rq = null; q.x = e.clientX; q.y = e.clientY; if (principal === e.pointerId) onde = [q.x, q.y]; }
      largar(q, e.type === 'pointerup' && meu(e.target));
    }
    function largar(q, dentroDoJogo) {
      var b = q.botao, a = q.alvo && q.alvo.stage === stage ? q.alvo : null, info = dados(q), fim = achar([info.stageX, info.stageY]); q.botao = null; q.alvo = null;
      percorrer(raiz, function (o) { if (o._arrasto && o._arrasto.id === q.id) o._arrasto = null; });
      if (b !== null && raiz.playing) {
        info.button = b; info.inside = dentroDoJogo && (!a || !!fim && dentro(fim, a)); disparar('onMouseRelease', a, info);
        if (info.inside && q.andou < (q.tipo === 'touch' ? 12 : 6)) {
          disparar('onClick', a, Object.assign({}, info));
          var t = performance.now(); if (clique && clique.a === a && clique.b === b && t - clique.t < 400) { clique = null; disparar('onDoubleClick', a, Object.assign({}, info)); } else clique = { a: a, b: b, t: t };
        }
      }
      if (q.tipo === 'touch') { delete ponteiros[q.id]; if (principal === q.id) { pairarFora(); principal = null; } }
    }
    function pairarFora() { var q = ponteiros[principal]; if (q) q.dentro = false; pairar(); }
    function rolou(e) {
      if (!meu(e.target) || (lugar.pagina === undefined && !ligado)) return; procurarOuvintes();
      var tem = typeof stage.onMouseWheel === 'function', q, a; percorrer(raiz, function (o) { if (typeof o.onMouseWheel === 'function') tem = true; }); if (!tem || !raiz.playing) return;
      e.preventDefault(); e.stopPropagation(); Rq = null; q = { x: e.clientX, y: e.clientY, botao: null, tipo: 'mouse', id: 0 }; a = achar(noStage(q.x, q.y)); disparar('onMouseWheel', a, Object.assign(dados(q), { wheel: e.deltaY * (e.deltaMode ? 30 : 1) }));
    }
    function semMenu(e) { if (stage.contextMenu === false && meu(e.target)) e.preventDefault(); }
    function semSelecao(e) { // arrastar no jogo não seleciona texto; e tira o foco de um campo, para as teclas valerem
      if (!usaMouse() || !meu(e.target)) return; e.preventDefault(); var a = document.activeElement; if (a && a !== document.body && a.blur && e.type === 'mousedown') a.blur();
    }
    function ouvirMouse(sim) {
      var f = sim ? 'addEventListener' : 'removeEventListener';
      window[f]('pointerdown', apertou, true); window[f]('pointermove', moveu, true); window[f]('pointerup', soltou, true); window[f]('pointercancel', soltou, true);
      window[f]('wheel', rolou, { capture: true, passive: false }); window[f]('contextmenu', semMenu, true); window[f]('mousedown', semSelecao, true); window[f]('dragstart', semSelecao, true);
      if (!sim && lugar) apontar(null);
    }
    function arrastar() { // a cada quadro, leva os objetos arrastados até o ponteiro; quem é sólido ainda esbarra
      percorrer(raiz, function (o) {
        var a = o._arrasto; if (!a) return; if (a.id !== undefined && !ponteiros[a.id]) { o._arrasto = null; return; }
        var p = noPai(o, a.id === undefined ? posicao() : noStage(ponteiros[a.id].x, ponteiros[a.id].y)), x = p[0] + a.x, y = p[1] + a.y, L = o.dragArea;
        if (L) { if (L.left !== undefined) x = Math.max(L.left, x); if (L.right !== undefined) x = Math.min(L.right, x); if (L.top !== undefined) y = Math.max(L.top, y); if (L.bottom !== undefined) y = Math.min(L.bottom, y); }
        if (o._px === null) { o._px = o.x; o._py = o.y; }
        if (o.draggable !== 'y') o.x = x; if (o.draggable !== 'x') o.y = y;
      });
    }
    function cuidarDoMouse() { // a cada quadro
      Rq = null; if (voltas % 10 === 0) { procurarOuvintes(); tatear(); }
      if (raiz.playing && !lugar.espera()) arrastar(); if (usaMouse()) pairar();
    }
    function tatear() { // enquanto o jogo usar o mouse, o dedo é dele: a página não rola nem amplia
      if (lugar.pagina === undefined || !usaMouse()) return; if (lugar.pagina) { var d = document.documentElement; if (d.scrollHeight <= window.innerHeight + 2) d.style.touchAction = 'none'; } else { cv.style.touchAction = 'none'; if (lugar.el.classList.contains('astr-painel')) lugar.el.style.pointerEvents = 'auto'; }
    }

    // ---- direcional e botões na tela ----
    stage.aimStick = function (o, longe) { if (o && !o._astr) { console.error('aimStick: o argumento precisa ser um AstrObj, ou null.'); return; } mira = o ? { obj: o, longe: +longe || 160, dir: null, usando: false } : null; if (controles) controles.sig = ''; if (toque) toque.sig = ''; };
    function comToque() { return stage.touchControls === 'always' || (stage.touchControls !== false && aparelhoDeToque()); }
    function mexerStick(p, x, y) {
      var d = Math.hypot(x, y), k = d > 0.28 ? 1 : 0, lados = p.dir.left || p.dir.right, alturas = p.dir.up || p.dir.down, h = k && Math.abs(x) > (alturas ? d * 0.38 : 0.28), v = k && Math.abs(y) > (lados ? d * 0.38 : 0.28), t;
      stage.stick = { x: x, y: y, angle: d ? Math.atan2(y, x) * 180 / Math.PI : stage.stick.angle, distance: Math.min(1, d) };
      t = h && p.dir[x < 0 ? 'left' : 'right']; if (t) porToque.stickX = t; else delete porToque.stickX;
      t = v && p.dir[y < 0 ? 'up' : 'down']; if (t) porToque.stickY = t; else delete porToque.stickY;
      atualizar();
    }
    function montarToque(caixa, d, enfeitar) { // enche a caixa: direcional à esquerda; botões e, se houver, a mira à direita. Devolve os botões
      var p = repartir(d.teclas, stage.touchControls), direita = document.createElement('div'), bs = document.createElement('div'), sticks = [], s;
      direita.className = 'astr-dir'; bs.className = 'astr-bs';
      if (p.dir) { s = direcional('astr-anda', 'Direcional', function (x, y, usando) { if (usando) jogando = true; mexerStick(p, x, y); }); sticks.push(s); caixa.appendChild(s); }
      var botoesT = p.botoes.map(function (k) { var b = botaoDeTecla(k); enfeitar(b, k, d.teclas[k]); bs.appendChild(b); return b; });
      if (botoesT.length) direita.appendChild(bs);
      if (mira) { s = direcional('astr-mira', 'Mira', function (x, y, usando) {
        var m = mira, n = Math.hypot(x, y), antes; if (!m) return; if (usando) jogando = true; if (usando && n > 0.2) m.dir = [x / n, y / n]; antes = m.usando; m.usando = usando && !!m.dir && (antes || n > 0.2);
        if (antes !== m.usando) { var q = posicao(); disparar(m.usando ? 'onMousePress' : 'onMouseRelease', null, { stageX: q[0], stageY: q[1], dx: 0, dy: 0, button: 'left', inside: true, wheel: 0, pointer: 'stick', id: -1 }); }
      }); sticks.push(s); direita.appendChild(s); }
      caixa.appendChild(direita); caixa._sticks = sticks; return botoesT;
    }
    function botaoDeTecla(k) {
      var b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.dataset.k = k;
      b.addEventListener('pointerdown', function (e) {
        if (e.button) return;
        e.preventDefault(); e.stopPropagation(); window.focus();
        try { b.setPointerCapture(e.pointerId); } catch (x) {}
        jogando = true; porToque[e.pointerId] = k; atualizar();
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { b.addEventListener(t, function (e) { if (porToque[e.pointerId]) { delete porToque[e.pointerId]; atualizar(); } }); });
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      return b;
    }
    function soltarSticks() { [toque && toque.el, controles && controles.caixa].forEach(function (c) { if (c && c._sticks) c._sticks.forEach(function (s) { s.solta(); }); }); }
    function tirarToque() { if (!toque) return; soltarSticks(); toque.el.remove(); toque = null; }
    function controlesNaTela() { // na página; no Canvas Infinito, eles ficam na janela Controles
      if (canvasInf) return; var d = declaradas(), quer = comToque() && (Object.keys(d.teclas).length || mira); if (!quer) { tirarToque(); return; }
      var sig = JSON.stringify(d) + stage.touchControls + !!mira, tam = Math.round(Math.max(84, Math.min(136, M.H * 0.36, M.W * 0.36))); if (toque && toque.sig === sig) { if (toque.tam !== tam) { toque.tam = tam; toque.el.style.setProperty('--astr-tam', tam + 'px'); } toque.bs.forEach(function (b) { b.classList.toggle('on', !!stage._apertadas[b.dataset.k]); }); return; }
      tirarToque(); css(); var el = document.createElement('div'); el.className = 'astr-toque'; el.style.position = lugar.pagina ? 'fixed' : 'absolute'; el.style.setProperty('--astr-tam', tam + 'px');
      toque = { el: el, sig: sig, tam: tam, bs: montarToque(el, d, function (b, k, texto) { b.textContent = texto || rotulo(k); if (b.textContent.length > 7) b.style.fontSize = '11px'; }) }; lugar.el.appendChild(el);
    }

    // câmera e painéis
    var alvo = null, paineis = [], fila = [], jogando = false;
    stage.follow = function (o) {
      if (o && !o._astr) { console.error('follow: o argumento precisa ser um AstrObj, ou null.'); return; }
      alvo = o || null; if (!alvo && lugar) lugar.seguir(null);
    };
    function camera(dt) {
      if (!alvo || alvo.stage !== stage) return;
      if (lugar.pagina === undefined && controles && !controles.sobre && !jogando && !ligado) return; // no Canvas, só segue quem está jogando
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

    stage.remove = function () {
      if (!vivo) return; vivo = false;
      paineis.slice().forEach(function (p) { p.remove(); });
      musica = null; presos.slice().forEach(function (h) { h.stop(); });
      if (mestre) { mestre.disconnect(); mestre = null; }
      tirarToque(); ouvirMouse(false);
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
      ouvirMouse(true);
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
        if (o._sprite) animar(o, 1 / fps);
        if (o._rig) articular(o);
        if (!o.playing) return;
      }
      o.children.slice().forEach(function (c) { avancar(c, dt); });
    }
    function pintar(o) {
      if (!o.visible || o.alpha <= 0) return;
      ctx.save();
      ctx.translate(o.x, o.y); ctx.rotate(o.rotate * Math.PI / 180); ctx.scale(o.scale * o.scaleX, o.scale * o.scaleY); ctx.globalAlpha *= Math.min(1, o.alpha);
      var L = emOrdem(o), i;
      for (i = 0; i < L.atras; i++) pintar(L[i]); // layer negativo: atrás do desenho do próprio pai
      if (typeof o.draw === 'function' || o._sprite) {
        var erro = desenhar(o);
        if (erro) { falhou(o, 'draw', erro); o.draw = null; }
      }
      for (i = L.atras; i < L.length; i++) pintar(L[i]);
      ctx.restore();
    }

    function quadro(agora) {
      if (!vivo) return;
      if (!lugar.el.isConnected || (controles && !controles.win.isConnected)) { stage.remove(); return; } // fechar os controles encerra
      raf = requestAnimationFrame(quadro);
      var dt = Math.min(0.1, Math.max(0, agora - antes) / 1000); antes = agora;
      medir(); stage._tela++; stage._corpos = null;
      voltas++; cuidarDoMouse();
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
      if (canvasInf) { if (voltas % 20 === 0) janelaControles(); } else controlesNaTela();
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
    function soltar() {
      porCodigo = {}; soltarSticks(); porToque = {}; if (!vivo) return; atualizar();
      Object.keys(ponteiros).forEach(function (i) { if (ponteiros[i].botao !== null) largar(ponteiros[i], false); });
    }
    function digitando(e) { var t = e.target; return !!(t && t.closest && t.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"]')); }
    function desceu(e) {
      if (e.ctrlKey && e.key !== 'Control' || e.metaKey || e.altKey) return;
      if (ligado && e.key === 'Escape' && !Object.prototype.hasOwnProperty.call(declaradas().teclas, 'escape')) { ligado = false; porCodigo = {}; atualizar(); return; }
      if (canvasInf ? !(controles && (controles.sobre || (ligado && !digitando(e)))) : digitando(e)) return;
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
      var d = declaradas(), ks = Object.keys(d.teclas), sig = JSON.stringify(d) + comToque() + stage.touchControls + !!mira;
      if (controles) { if (controles.sig !== sig) controles.montar(d, sig); return; }
      if (!ks.length && !(mira && comToque())) return;
      css();
      var titulo = 'Controles', i = 1; while (window.exist(titulo)) titulo = 'Controles ' + (++i);
      var v = vistaCanvas(), estreita = v.W < 760, junto = Object.keys(d.juntas).length ? 20 : 0;
      var w = estreita ? v.W - 76 : Math.min(v.W - 24, Math.max(300, 40 + ks.reduce(function (s, k) { return s + (k === 'space' ? 150 : 78); }, 0)));
      var h = (comToque() ? 200 : 142) + junto, fn = 'appastrcontroles', eu;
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
          var enfeite = function (b, k, texto) { b.textContent = rotulo(k); if (k === 'space') b.style.flexGrow = 2.2; if (texto) { var s = document.createElement('small'); s.textContent = texto; b.appendChild(s); } };
          if (comToque()) { g.classList.add('duas'); g.style.setProperty('--astr-tam', (mira && estreita ? 92 : 112) + 'px'); soltarSticks(); c.caixa = g; c.botoes = montarToque(g, d, enfeite); }
          else c.botoes = Object.keys(d.teclas).map(function (k) { var b = botaoDeTecla(k); enfeite(b, k, d.teclas[k]); g.appendChild(b); return b; });
          var j = Object.keys(d.juntas);
          eu.querySelector('.astr-j').textContent = j.map(function (k) { var a = d.juntas[k]; return a.keys.map(rotulo).join(' + ') + (a.label ? ': ' + a.label : ''); }).join('  ·  ');
        },
        pintar: function () {
          c.botoes.forEach(function (b) { b.classList.toggle('on', !!stage._apertadas[b.dataset.k]); });
          var s = eu.querySelector('.astr-s'), toqueC = comToque();
          var t = c.sobre || ligado ? (document.hasFocus() ? 'Teclado ligado' : 'Clique aqui para ligar o teclado') : toqueC ? 'Toque nas teclas' : usaMouse() ? 'Clique no jogo para ligar o teclado' : 'Mouse aqui para usar o teclado';
          if (s.textContent !== t) s.textContent = t;
        } };
      win.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        c.sobre = true;
        var a = document.activeElement; if (a && a.tagName === 'IFRAME') { a.blur(); window.focus(); }
      });
      win.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') { c.sobre = false; if (!ligado) { porCodigo = {}; if (vivo) atualizar(); } } });
      c.montar(d, sig);
    }

    if (document.body && (!place || typeof place !== 'string' || document.readyState !== 'loading' || document.querySelector(place))) iniciar();
    else document.addEventListener('DOMContentLoaded', iniciar); // script no <head>: espera a página existir
    return stage;
  };

  // ---- toque: o direcional e os botões ----
  var tocou = false; // um dedo já encostou na tela
  window.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') tocou = true; }, true);
  function aparelhoDeToque() { return tocou || !!(window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches); }
  function repartir(teclas, modo) { // que teclas viram direcional e quais viram botões
    var tem = function (k) { return Object.prototype.hasOwnProperty.call(teclas, k); }, dir = {}, usadas = {};
    [['up', 'w'], ['down', 's'], ['left', 'a'], ['right', 'd']].forEach(function (p) { var k = tem(p[1]) ? p[1] : tem(p[0]) ? p[0] : null; if (k) { dir[p[0]] = k; usadas[p[0]] = usadas[p[1]] = true; } });
    var com = modo !== 'buttons' && Object.keys(dir).length > 1;
    return { dir: com ? dir : null, botoes: Object.keys(teclas).filter(function (k) { return !com || !usadas[k]; }) };
  }
  function direcional(classe, titulo, mexeu) { // uma bola dentro de outra; mexeu(x, y, usando), de -1 a 1
    var b = document.createElement('div'), n = document.createElement('i'), dedo = null;
    b.className = 'astr-stick ' + classe; b.setAttribute('aria-label', titulo); b.appendChild(n);
    function vai(e) {
      var q = b.getBoundingClientRect(), R = q.width / 2, x = (e.clientX - q.left - R) / (R * 0.72), y = (e.clientY - q.top - R) / (R * 0.72), d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; }
      n.style.transform = 'translate(' + x * R * 0.62 + 'px,' + y * R * 0.62 + 'px)'; mexeu(x, y, true);
    }
    b.addEventListener('pointerdown', function (e) { if (e.button || dedo !== null) return; e.preventDefault(); e.stopPropagation(); dedo = e.pointerId; try { b.setPointerCapture(dedo); } catch (x) {} b.classList.add('on'); vai(e); });
    b.addEventListener('pointermove', function (e) { if (e.pointerId === dedo) vai(e); });
    b.solta = function () { if (dedo === null) return; dedo = null; n.style.transform = ''; b.classList.remove('on'); mexeu(0, 0, false); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { b.addEventListener(t, function (e) { if (e.pointerId === dedo) b.solta(); }); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    return b;
  }

  function css() {
    if (document.getElementById('astr-css')) return;
    var s = document.createElement('style'); s.id = 'astr-css';
    s.textContent = '.astr{position:absolute;inset:0;padding:10px 12px;display:flex;flex-direction:column;gap:6px;color:var(--text);font-size:12px;overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}' +
      '.astr-ks{flex:1;min-height:0;display:flex;gap:6px;touch-action:none}' +
      '.astr button{flex:1 1 0;min-width:0;padding:2px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:inherit;font-size:15px;font-weight:700;color:var(--text);' +
      'background:var(--win-header);border:1px solid var(--win-border);border-bottom-width:3px;border-radius:4px;cursor:pointer;touch-action:none}' +
      '.astr button small{max-width:100%;overflow:hidden;text-overflow:ellipsis;font-weight:400;font-size:11px;color:var(--muted)}' +
      '.astr button.on{background:var(--accent);border-color:var(--accent);color:var(--accent-text)}.astr button.on small{color:inherit}' +
      '.astr-j:empty{display:none}.astr-s{color:var(--muted)}' +
      '.astr-toque{left:0;right:0;bottom:0;z-index:2;display:flex;justify-content:space-between;align-items:flex-end;gap:12px;padding:0 max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));pointer-events:none;font:700 13px/1.1 system-ui,sans-serif;--astr-fundo:rgba(20,20,26,.34);--astr-linha:rgba(255,255,255,.75);--astr-bola:rgba(255,255,255,.85);--astr-letra:#fff}' +
      '.astr-toque,.astr-toque *,.astr-stick{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;box-sizing:border-box}' +
      '.astr-dir{display:flex;align-items:flex-end;justify-content:flex-end;gap:12px;margin-left:auto;min-width:0}' +
      '.astr-bs{display:flex;flex-wrap:wrap-reverse;justify-content:flex-end;gap:10px;max-width:212px}' +
      '.astr-toque button{pointer-events:auto;touch-action:none;width:66px;height:66px;padding:2px;border-radius:50%;font:inherit;color:var(--astr-letra);background:var(--astr-fundo);border:2px solid var(--astr-linha);overflow:hidden;overflow-wrap:anywhere;cursor:pointer}' +
      '.astr-toque button.on,.astr-stick.on{background:rgba(20,20,26,.6)}' +
      '.astr-stick{pointer-events:auto;touch-action:none;position:relative;flex:none;width:var(--astr-tam,132px);height:var(--astr-tam,132px);border-radius:50%;background:var(--astr-fundo,var(--win-header));border:2px solid var(--astr-linha,var(--win-border));cursor:grab}' +
      '.astr-stick i{position:absolute;inset:0;margin:auto;width:42%;height:42%;border-radius:50%;background:var(--astr-bola,var(--accent));border:2px solid rgba(20,20,26,.35)}' +
      '.astr .astr-stick.on{background:var(--win-header)}.astr-ks.duas{align-items:center;gap:14px}.astr-ks.duas .astr-dir{flex:1;height:100%;align-items:stretch}.astr-ks.duas .astr-bs{flex:1;min-width:44px;max-width:none;display:flex;flex-wrap:nowrap}.astr-ks.duas .astr-stick{align-self:center}';
    document.head.appendChild(s);
  }
})();
