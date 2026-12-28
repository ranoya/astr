// GUAIAMUM: um caranguejo gigante tomou o alto do prédio e apagou a cidade. Uma lagartixa sobe para acender tudo.
// Feito com o Asteroids Engine.
//
// W A S D: andar pela fachada.   Espaço: grudar na parede, para os morcegos passarem por cima.
// Pegue uma lâmpada na calçada, leve ao último andar e encoste num bocal vazio. Com as quatro acesas, o bicho foge.

// ---- para experimentar: o ritmo e a dificuldade estão aqui ----
// batida:   quadros entre dois "tiques" (60 = 1 segundo). O que cai anda num tique; os morcegos, no outro.
// queda:    a pausa entre um arremesso e o próximo, em tiques, sorteada entre o menor e o maior valor.
// morcego:  o mesmo, para os morcegos. null: nenhum.
// juntos:   quantos perigos podem estar na tela ao mesmo tempo.
// aviso:    por quantos tiques a garra mostra o que vai soltar.
// mira:     a chance, de 0 a 1, de o bicho ir atrás da coluna em que você está. No resto das vezes, ele sorteia.
const TURNOS = [
  { batida: 17, queda: [9, 22], morcego: null, juntos: 1, aviso: 4, mira: 0.35 },
  { batida: 16, queda: [7, 19], morcego: [26, 48], juntos: 2, aviso: 4, mira: 0.4 },
  { batida: 15, queda: [6, 16], morcego: [20, 40], juntos: 2, aviso: 3, mira: 0.45 },
  { batida: 14, queda: [5, 14], morcego: [16, 34], juntos: 3, aviso: 3, mira: 0.5 },
  { batida: 12, queda: [4, 12], morcego: [14, 30], juntos: 3, aviso: 3, mira: 0.55 },
  { batida: 11, queda: [3, 10], morcego: [12, 26], juntos: 4, aviso: 2, mira: 0.6 }      // o último se repete, cada vez mais rápido
];
const APERTO = 0.5, BATIDA_MINIMA = 7;    // quanto a batida encurta a cada turno depois do último, e o limite
// os toldos de cada turno, do 4º andar ao 1º. "T": um toldo. Ele protege quem está embaixo, mas não deixa subir por ali
const FACHADAS = [
  [".....", ".T...", "...T.", "....."],
  ["T...T", "..T..", ".....", ".T.T."],
  ["..T..", "T...T", ".T.T.", "....."],
  [".T.T.", ".....", "T.T.T", "...T."]
];
const VIDAS = 3, REPETE = 10;             // REPETE: quadros entre dois passos com a tecla segurada
const NOTAS = [196, 220, 262, 294, 330, 392];      // cada andar tem a sua nota
const RITMOS = { calmo: 1.35, normal: 1, veloz: 0.8 };      // multiplicam a batida

// ---- opções e recorde ----
const CHAVE = "guaiamum-lcd";             // "pelicula" é a cor do cenário, impresso por cima do vidro
const TEMAS = { lcd: { nome: "LCD claro", papel: "#dce0d3", tinta: "#0b0d0c", pelicula: "#93b7c2" }, noite: { nome: "LCD invertido", papel: "#0b0d0c", tinta: "#eef2e6", pelicula: "#28505f" }, verde: { nome: "LCD verde", papel: "#a8b886", tinta: "#10170b", pelicula: "#789a92" } };
let opcoes = { som: true, tema: "lcd", fundo: "cor", ritmo: "normal", cenario: true }, recorde = 0;
try { Object.assign(opcoes, JSON.parse(localStorage.getItem(CHAVE + ":ajustes")) || {}); recorde = +localStorage.getItem(CHAVE + ":recorde") || 0; } catch (e) {}
if (!TEMAS[opcoes.tema]) opcoes.tema = "lcd";
if (!RITMOS[opcoes.ritmo]) opcoes.ritmo = "normal";
function guardar() { try { localStorage.setItem(CHAVE + ":ajustes", JSON.stringify(opcoes)); localStorage.setItem(CHAVE + ":recorde", recorde); } catch (e) {} }

// ---- a geometria: um visor de 640 x 400. O prédio tem 5 colunas; a linha 0 é a calçada e a 5, o último andar ----
const W = 640, H = 400, COLUNAS = 5, TOPO = 5;
const BOCAIS = [0, 1, 3, 4];              // as colunas que têm bocal no último andar
function colX(c) { return 196 + 62 * c; }
function linY(l) { return 366 - 44 * l; }
function sorteio(par) { return par[0] + Math.random() * (par[1] - par[0]); }

// ---- o estado ----
let mundo = newAstrObj(), palco = null; mundo.materialState = "gaseous";
let estado = "menu", tempo = 0, desde = 0;      // estados: menu, jogo, queda, vitoria, fim
let pontos = 0, vidas = VIDAS, turno = 0, acesas = [], lampada = 0;      // lampada: a coluna da calçada em que há uma
let eu = { c: 2, l: 0, rumo: "up", passo: 0, leva: false, gruda: 0 };
let bicho = { p: 1, garra: null, oque: 0, solta: 0 };      // p: 0, 1 ou 2. As garras ficam sobre as colunas p e p + 2
let caindo = [], morcegos = [], cacos = [];
let relogio = 0, tique = 0, proxQueda = 0, proxMorcego = 0, segura = 0;
const noCanvas = !!document.getElementById("viewport"), noDedo = matchMedia("(hover: none) and (pointer: coarse)").matches;

function mudar(novo) { estado = novo; desde = tempo; }
function regras() { return TURNOS[Math.min(turno, TURNOS.length - 1)]; }
function batidaAtual() { return Math.max(BATIDA_MINIMA, regras().batida - Math.max(0, turno - TURNOS.length + 1) * APERTO) * RITMOS[opcoes.ritmo]; }
function toldo(c, l) { return l >= 1 && l <= 4 && FACHADAS[turno % FACHADAS.length][4 - l][c] === "T"; }
function posicionar() {                   // a lagartixa volta à calçada, e a tela se limpa
  eu = { c: 2, l: 0, rumo: "up", passo: 0, leva: false, gruda: 0 }; caindo = []; morcegos = []; cacos = []; bicho.garra = null;
  proxQueda = tique + 6; proxMorcego = regras().morcego ? tique + sorteio(regras().morcego) : Infinity;
}
function comecar() {
  pontos = 0; vidas = VIDAS; turno = 0; acesas = []; lampada = Math.random() < 0.5 ? 0 : 4; relogio = 0; tique = 0; bicho.p = 1; posicionar(); mudar("jogo"); tocar("comeca");
}

// ---- a lagartixa ----
const RUMOS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };
function apertou(rumo) { segura = tempo + 15; andar(rumo); }
function andar(rumo) {
  if (estado !== "jogo" || eu.gruda) return;
  let c = eu.c + RUMOS[rumo][0], l = eu.l + RUMOS[rumo][1]; eu.rumo = rumo;
  if (c < 0 || c >= COLUNAS || l < 0 || l > TOPO) return;
  if ((rumo === "up" && toldo(eu.c, eu.l)) || (rumo === "down" && toldo(c, l))) { tocar("nao"); return; }      // o toldo fecha a passagem
  eu.c = c; eu.l = l; eu.passo ^= 1; tocar("passo", l);
  if (l === 0 && c === lampada && !eu.leva) { eu.leva = true; lampada = -1; pontos++; tocar("pega"); }
  if (l === TOPO && eu.leva && BOCAIS.includes(c) && !acesas.includes(c)) acender(c);
}
function acender(c) {
  acesas.push(c); eu.leva = false; lampada = -1; pontos += 5; tocar("acende");
  if (acesas.length === BOCAIS.length) { pontos += 20; caindo = []; morcegos = []; bicho.garra = null; mudar("vitoria"); tocar("vitoria"); }
  else lampada = Math.random() < 0.5 ? 0 : 4;
}
function espaco() {
  if (estado === "menu" || (estado === "fim" && tempo - desde > 60)) comecar();
  else if (estado === "jogo" && !eu.gruda) { eu.gruda = Math.round(batidaAtual() * 2.6); tocar("gruda"); }
}

// ---- o bicho e os perigos ----
function pensar() {                       // um passo do caranguejo: andar, mostrar o que vai soltar, soltar
  let R = regras();
  if (bicho.garra !== null) {
    if (tique < bicho.solta) return;
    caindo.push({ c: bicho.garra, l: TOPO + 1, tipo: bicho.oque }); bicho.garra = null; proxQueda = tique + sorteio(R.queda); return;
  }
  if (tique < proxQueda || caindo.length + morcegos.length >= R.juntos) return;
  let alvo = Math.random() < R.mira ? eu.c : Math.floor(Math.random() * COLUNAS), ps = [alvo, alvo - 2].filter(function (p) { return p >= 0 && p <= 2; });
  bicho.p = ps.sort(function (a, b) { return Math.abs(a - bicho.p) - Math.abs(b - bicho.p); })[0];
  bicho.garra = alvo; bicho.oque = Math.floor(Math.random() * 3); bicho.solta = tique + R.aviso; tocar("aviso");
}
function baterTique() {
  tique++; cacos = cacos.filter(function (k) { return tique < k.ate; });
  if (tique % 2) {
    for (let k of caindo.slice()) {
      if (k.l === 0 || toldo(k.c, k.l - 1)) { caindo.splice(caindo.indexOf(k), 1); cacos.push({ x: colX(k.c), y: k.l ? linY(k.l) + 21 : 385, ate: tique + 2 }); tocar("quebra"); }
      else { k.l--; if (k.c === eu.c && k.l >= eu.l) tocar("cai", k.l); }      // o que cai na sua coluna faz soar a nota de cada andar
    }
    pensar();
  } else {
    morcegos = morcegos.filter(function (m) { m.c += m.dir; return m.c >= -1 && m.c <= COLUNAS; });
    if (tique >= proxMorcego && caindo.length + morcegos.length < regras().juntos) {      // entra pela lateral; a primeira posição é só um aviso
      let dir = Math.random() < 0.5 ? 1 : -1; morcegos.push({ c: dir > 0 ? -1 : COLUNAS, l: 1 + Math.floor(Math.random() * 4), dir: dir });
      proxMorcego = tique + sorteio(regras().morcego); tocar("morcego");
    }
  }
}
function bater() {
  if (caindo.some(function (k) { return k.c === eu.c && k.l === eu.l; }) || morcegos.some(function (m) { return m.c === eu.c && m.l === eu.l && !eu.gruda; })) { vidas--; mudar("queda"); tocar("queda"); }
}
function passarTempo() {
  let t = tempo - desde, k = mundo.keyMatrix;
  if (estado === "jogo") {
    if (eu.gruda && !(eu.gruda === 1 && k.space)) eu.gruda--;      // segurar o espaço continua grudando
    let rumo = k.w || k.up ? "up" : k.s || k.down ? "down" : k.a || k.left ? "left" : k.d || k.right ? "right" : null;
    if (rumo && tempo >= segura) { segura = tempo + REPETE; andar(rumo); }
    if (estado !== "jogo") return;
    if (++relogio >= batidaAtual()) { relogio = 0; baterTique(); }
    bater();
  } else if (estado === "queda" && t > 95) {
    if (vidas > 0) { if (eu.leva) lampada = Math.random() < 0.5 ? 0 : 4; posicionar(); mudar("jogo"); return; }
    if (pontos > recorde) { recorde = pontos; guardar(); }
    mudar("fim"); tocar("fim");
  } else if (estado === "vitoria") {
    if (t === 160) tocar("agua");
    if (t > 330) { turno++; acesas = []; lampada = Math.random() < 0.5 ? 0 : 4; bicho.p = 1; posicionar(); mudar("jogo"); }
  } else if (estado === "menu" && t % 90 === 89) bicho.p = [1, 2, 1, 0][Math.floor(t / 90) % 4];
}
function lugarDoBicho() {                 // [x, y, giro]. Na vitória ele foge, cai no rio e volta para o turno seguinte
  let x = colX(bicho.p + 1), t = tempo - desde;
  if (estado !== "vitoria" || t < 70) return [x, 97, 0];
  if (t < 90) return [colX(3), 97, 0];
  if (t < 110) return [430, 97, 0.12];
  if (t < 130) return [532, 190, 0.7];
  if (t < 160) return [570, 300, 1.5];
  return t < 290 ? null : [colX(2), 97, 0];
}

// ---- sons ----
let agenda = [];
function nota(q, som) { agenda.push({ em: tempo + q, som: som }); }
function bip(q, f, d, v) { nota(q, { wave: "square", from: f, to: f, time: d, volume: v }); }
const SONS = {
  comeca: function () { bip(0, 294, 0.07, 0.03); bip(8, 440, 0.12, 0.03); },
  passo: function (l) { bip(0, NOTAS[l], 0.03, 0.022); },
  nao: function () { bip(0, 110, 0.03, 0.025); },
  gruda: function () { nota(0, { wave: "noise", from: 900, to: 500, time: 0.05, volume: 0.07 }); },
  aviso: function () { bip(0, 1175, 0.03, 0.02); bip(5, 1175, 0.03, 0.02); },
  cai: function (l) { bip(0, NOTAS[l] * 2, 0.03, 0.026); },
  quebra: function () { nota(0, { wave: "noise", from: 1400, to: 300, time: 0.06, volume: 0.06 }); },
  morcego: function () { bip(0, 1760, 0.02, 0.018); bip(4, 1568, 0.02, 0.018); bip(8, 1760, 0.02, 0.018); },
  pega: function () { bip(3, 523, 0.05, 0.03); bip(8, 784, 0.07, 0.03); },
  acende: function () { bip(3, 659, 0.05, 0.03); bip(8, 880, 0.05, 0.03); bip(13, 1319, 0.12, 0.03); },
  queda: function () { [392, 330, 262, 196, 131].forEach(function (f, i) { bip(i * 6, f, 0.07, 0.034); }); },
  vitoria: function () { [523, 659, 587, 784, 698, 1047].forEach(function (f, i) { bip(i * 9, f, 0.09, 0.03); }); },
  agua: function () { nota(0, { wave: "noise", from: 1600, to: 90, time: 0.8, volume: 0.22 }); },
  fim: function () { [294, 262, 220, 147].forEach(function (f, i) { bip(i * 14, f, 0.16, 0.035); }); }
};
function tocar(n, a) { if (opcoes.som) SONS[n](a); }

// ---- os desenhos: só tinta e recorte. furo() apaga a tinta ----
function ret(c, x, y, w, h) { c.fillRect(x, y, w, h); }
function forma(c, pontos) { c.beginPath(); pontos.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.closePath(); c.fill(); }
function oval(c, x, y, rx, ry, giro) { c.beginPath(); c.ellipse(x, y, rx, ry, giro || 0, 0, 7); c.fill(); }
function bloco(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
function traco(c, larg, pontos) { c.lineWidth = larg; c.beginPath(); pontos.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.stroke(); }
function furo(c, desenho) { c.save(); c.globalCompositeOperation = "destination-out"; desenho(); c.restore(); }
function em(c, x, y, espelho, desenho) { c.save(); c.translate(x, y); if (espelho) c.scale(-1, 1); desenho(); c.restore(); }
function texto(c, t, x, y, tam, alinha) { c.font = "800 " + tam + "px 'Arial Narrow', 'Roboto Condensed', system-ui, sans-serif"; c.textAlign = alinha || "center"; c.fillText(t, x, y); }

function lagartixa(c, pose, giro) {       // vista de cima, colada na parede, com a cabeça para cima. poses: 0 e 1 andando, 2 grudada, 3 caindo
  c.save(); c.rotate(giro); if (pose === 1) c.scale(-1, 1); c.lineCap = "round"; c.lineJoin = "round";
  let P = pose === 2 ? [[-17, -9], [17, -9], [-17, 9], [17, 9]] : pose === 3 ? [[-14, -17], [14, -17], [-13, 15], [13, 15]] : [[-13, -14], [12, -4], [-12, 5], [13, 11]];
  P.forEach(function (p, i) {             // as patas, com três dedos em leque
    let y = i < 2 ? -5 : 5; traco(c, 3.5, [[0, y], [p[0] * 0.7, y + (p[1] - y) * 0.4], p]);
    for (let d = -1; d < 2; d++) traco(c, 2, [p, [p[0] + Math.sign(p[0]) * (d ? 2.5 : 4), p[1] + d * 3.5]]);
  });
  traco(c, 5, [[0, 7], [3, 14], [-2, 19]]); traco(c, 2.5, [[-2, 19], [-6, 21], [-8, 18]]);
  oval(c, 0, 1, pose === 2 ? 8 : 6.5, 10); forma(c, [[-7, -9], [-6.5, -15], [0, -22], [6.5, -15], [7, -9], [0, -5]]);
  furo(c, function () { oval(c, -3.6, -13.5, 1.8, 1.8); oval(c, 3.6, -13.5, 1.8, 1.8); traco(c, 1.6, [[-3, -1], [3, -1]]); traco(c, 1.6, [[-3, 4], [3, 4]]); });
  c.lineCap = "butt"; c.restore();
}
function lampadinha(c, x, y, acesa) {     // com a rosca para cima
  em(c, x, y, false, function () {
    ret(c, -4, -11, 8, 7); furo(c, function () { ret(c, -4, -8.5, 8, 1.5); }); oval(c, 0, 3, 7.5, 7.5);
    if (acesa) for (let a = 0; a < 5; a++) { let g = a * Math.PI / 4; traco(c, 2, [[Math.cos(g) * 10, 3 + Math.sin(g) * 10], [Math.cos(g) * 15, 3 + Math.sin(g) * 15]]); }
    else furo(c, function () { oval(c, 0, 3, 5, 5); }), traco(c, 1.5, [[-2.5, 0], [0, 4], [2.5, 0]]);
  });
}
function garra(c, x, y, lado, aberta, baixa) {   // a pinça, em meia-lua
  em(c, x, y, lado < 0, function () {
    if (baixa) c.rotate(1.9);      // vira a pinça para baixo
    oval(c, 0, 0, 17, 13, -0.5); furo(c, function () { forma(c, aberta ? [[-3, -1], [8, -24], [26, -10]] : [[-1, -2], [15, -17], [19, -12]]); });
    for (let k = 0; k < 2; k++) furo(c, function () { oval(c, -7 + k * 5, 5 - k * 2, 1.5, 1.5); });
  });
}
function caranguejo(c, x, y, giro, pose, baixa) {      // y: o chão. pose: 0 e 1 andando, 2 ofuscado. baixa: -1 ou 1, a garra que vai soltar algo
  c.save(); c.translate(x, y); c.rotate(giro); c.lineCap = "round"; c.lineJoin = "round";
  [-1, 1].forEach(function (s) {
    for (let k = 0; k < 3; k++) { let p = (k + pose) % 2 ? 4 : 0; traco(c, 5, [[s * (22 + k * 8), -24], [s * (36 + k * 7), -31 + k * 5 - p], [s * (27 + k * 10), 0]]); }
    let b = baixa === s, gx = s * 62, gy = b ? -42 : -56 - (pose === 2 ? 8 : 0);
    traco(c, 7, [[s * 34, -38], [s * 58, b ? -56 : -34], [gx, gy]]); garra(c, gx, gy, s, b || pose === 2, b);
    traco(c, 4, [[s * 13, -48], [s * 15, -66]]); oval(c, s * 15, -69, 7, 7);
    furo(c, function () { if (pose === 2) { traco(c, 2, [[s * 15 - 3, -72], [s * 15 + 3, -66]]); traco(c, 2, [[s * 15 + 3, -72], [s * 15 - 3, -66]]); } else { oval(c, s * 15, -69, 4.4, 4.4); } });
    if (pose !== 2) oval(c, s * 15 + (baixa || 0) * 1.5, -67.5, 2.3, 2.3);
  });
  forma(c, [[-48, -40], [-34, -55], [0, -60], [34, -55], [48, -40], [38, -20], [20, -12], [-20, -12], [-38, -20]]);      // a carapaça, larga em cima
  furo(c, function () {
    traco(c, 2.5, [[-36, -45], [-20, -50], [-8, -45], [0, -50], [8, -45], [20, -50], [36, -45]]);
    forma(c, pose === 2 ? [[-9, -20], [0, -33], [9, -20]] : [[-18, -31], [18, -31], [11, -20], [-11, -20]]);
  });
  if (pose !== 2) for (let k = -1; k < 2; k++) forma(c, [[k * 9 - 4, -32], [k * 9 + 4, -32], [k * 9, -25]]);
  c.lineCap = "butt"; c.restore();
}
function treco(c, x, y, tipo, giro) {     // o que ele arranca do terraço: vaso, telha, antena
  c.save(); c.translate(x, y); c.rotate(giro || 0);
  if (tipo === 0) { forma(c, [[-9, -1], [9, -1], [6, 11], [-6, 11]]); ret(c, -11, -4, 22, 4); traco(c, 3, [[0, -4], [0, -13]]); oval(c, -5, -11, 5, 2.6, 0.6); oval(c, 5, -11, 5, 2.6, -0.6); }
  if (tipo === 1) { forma(c, [[-12, 7], [-9, -7], [9, -7], [12, 7]]); furo(c, function () { traco(c, 2, [[-4, -7], [-5, 7]]); traco(c, 2, [[4, -7], [5, 7]]); }); }
  if (tipo === 2) { traco(c, 3, [[0, -12], [0, 12]]); traco(c, 3, [[-12, -8], [12, -8]]); traco(c, 3, [[-9, -1], [9, -1]]); traco(c, 3, [[-6, 6], [6, 6]]); }
  c.restore();
}
function morcego(c, x, y, asa) {
  em(c, x, y, false, function () {
    let a = asa ? 9 : -7; [-1, 1].forEach(function (s) { forma(c, [[0, -3], [s * 10, a * 0.7 - 5], [s * 20, a], [s * 14, a * 0.4 + 3], [s * 9, a * 0.4 + 6], [s * 5, 4], [0, 6]]); forma(c, [[s * 1, -6], [s * 5, -12], [s * 5, -4]]); });
    oval(c, 0, 0, 5.5, 7); furo(c, function () { oval(c, -2.2, -2, 1.2, 1.2); oval(c, 2.2, -2, 1.2, 1.2); });
  });
}
function desenharToldo(c, x, y) {         // y: o centro da janela que ele cobre
  forma(c, [[x - 22, y - 26], [x + 22, y - 26], [x + 27, y - 17], [x - 27, y - 17]]);
  for (let k = 0; k < 5; k++) oval(c, x - 21.6 + k * 10.8, y - 17, 5.4, 4);
  furo(c, function () { for (let k = 0; k < 2; k++) forma(c, [[x - 13 + k * 17.5, y - 24], [x - 4.5 + k * 17.5, y - 24], [x - 5.5 + k * 21.6, y - 18], [x - 16 + k * 21.6, y - 18]]); });
}
function caco(c, x, y) { em(c, x, y, false, function () { forma(c, [[-13, 0], [-9, -7], [-4, 0]]); forma(c, [[-2, 0], [3, -9], [6, 0]]); forma(c, [[8, 0], [13, -5], [15, 0]]); traco(c, 2, [[-10, -12], [-14, -17]]); traco(c, 2, [[1, -14], [1, -20]]); traco(c, 2, [[11, -11], [15, -16]]); }); }
const SETE = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];      // que traços formam cada algarismo
function digito(c, x, y, tracos) {
  let P = { a: [2, 0, 14, 4], b: [14, 2, 4, 13], c: [14, 17, 4, 13], d: [2, 28, 14, 4], e: [0, 17, 4, 13], f: [0, 2, 4, 13], g: [2, 14, 14, 4] };
  for (let t of tracos) ret(c, x + P[t][0], y + P[t][1], P[t][2], P[t][3]);
}
function impresso(c) {                    // o que não muda, em preto: o terraço, os bocais, a calçada
  ret(c, 152, 97, 336, 6); ret(c, 160, 103, 320, 3); BOCAIS.forEach(function (k) { ret(c, colX(k) - 6, 106, 12, 5); });
  ret(c, 0, 387, 505, 3); for (let x = 8; x < 500; x += 28) traco(c, 2, [[x, 390], [x - 6, 400]]);
  texto(c, "VIDAS", 16, 62, 12, "left"); texto(c, "PONTOS", 624, 62, 12, "right");
}

// ---- a película: o cenário colorido, impresso por cima do vidro. Não acende nem apaga ----
const VENTILADORES = [[118, 236], [118, 292], [522, 214]];
function pintarPelicula() {
  let c = preparar(pelicula, true), cor = TEMAS[opcoes.tema].pelicula; c.fillStyle = cor; c.strokeStyle = cor;
  traco(c, 5, [[166, 106], [166, 387]]); traco(c, 5, [[474, 106], [474, 387]]);      // a fachada
  for (let l = 1; l <= TOPO; l++) {
    ret(c, 163, linY(l) + 20, 314, 2.5);
    for (let k = 0; k < COLUNAS; k++) { let x = colX(k), y = linY(l); c.lineWidth = 2.5; c.strokeRect(x - 17, y - 16, 34, 31); traco(c, 1.5, [[x, y - 16], [x, y + 15]]); traco(c, 1.5, [[x - 17, y - 5], [x + 17, y - 5]]); ret(c, x - 21, y + 14, 42, 3.5); }
  }
  for (let y = 116, n = 0; y < 384; y += 9, n++) for (let k = 0; k < 6; k++) if ((n * 7 + k * 5) % 4 === 0) ret(c, 171 + k * 62 - (k === 5 ? 15 : 0), y, 7, 3);      // tijolos aparentes
  em(c, 0, 0, false, function () {        // os vizinhos: um sobrado de frontão e um coqueiro
    forma(c, [[86, 387], [86, 214], [94, 214], [94, 202], [106, 202], [106, 190], [118, 182], [130, 190], [130, 202], [142, 202], [142, 214], [150, 214], [150, 387]]);
    furo(c, function () { ret(c, 98, 334, 14, 53); ret(c, 124, 334, 14, 26); VENTILADORES.slice(0, 2).forEach(function (v) { oval(c, v[0], v[1], 17, 17); }); });
    c.lineCap = "round"; traco(c, 7, [[36, 387], [40, 330], [50, 270], [54, 236]]);
    [[-44, 6], [-36, -18], [-14, -30], [14, -30], [34, -12], [30, 14], [-26, 26]].forEach(function (f) { c.lineWidth = 6; c.beginPath(); c.moveTo(54, 236); c.quadraticCurveTo(54 + f[0] * 0.6, 236 + f[1] - 14, 54 + f[0], 236 + f[1] + 8); c.stroke(); });
    oval(c, 50, 243, 5, 5); oval(c, 59, 244, 5, 5); c.lineCap = "butt";
  });
  oval(c, 104, 110, 24, 24); furo(c, function () { oval(c, 113, 103, 20, 20); });      // a lua
  ret(c, 505, 244, 34, 4); traco(c, 4, [[522, 230], [522, 387]]); traco(c, 3, [[522, 280], [508, 247]]); traco(c, 3, [[522, 280], [536, 247]]);      // o cata-vento, na beira do rio
  for (let k = 0; k < 3; k++) { let x = 556 + k * 32; c.lineCap = "round"; traco(c, 4, [[x, 372], [x + 4, 318 + k * 7]]); traco(c, 3, [[x + 2, 345], [x - 10, 374]]); traco(c, 3, [[x + 2, 345], [x + 14, 374]]); c.lineCap = "butt"; oval(c, x + 4, 306 + k * 7, 21, 14); oval(c, x - 7, 314 + k * 7, 13, 9); }      // o mangue
}
function pintarMovimento(c) {             // ventiladores e água: saltam de posição a cada tique, como o resto
  let n = estado === "jogo" ? tique : Math.floor(tempo / 18), cor = TEMAS[opcoes.tema].pelicula; c.fillStyle = cor; c.strokeStyle = cor;
  VENTILADORES.forEach(function (v, i) {
    let R = i === 2 ? 30 : 13; if (i < 2) { c.lineWidth = 2.5; c.beginPath(); c.arc(v[0], v[1], 14, 0, 7); c.stroke(); }
    for (let k = 0; k < 4; k++) { let a = (n * 22.5 * (i === 1 ? -1 : 1) + k * 90) * Math.PI / 180, p = function (g, r) { return [v[0] + Math.cos(a + g) * r, v[1] + Math.sin(a + g) * r]; }; forma(c, [[v[0], v[1]], p(-0.1, R), p(0.42, R * 0.92)]); }
    oval(c, v[0], v[1], 3.5, 3.5);
  });
  for (let f = 0; f < 3; f++) for (let x = 506; x < W; x += 24) { let u = x + ((n + f * 2) % 4) * 6 - 6; if (u >= 504 && u < 626) traco(c, 3, [[u, 379 + f * 8], [u + 5, 376 + f * 8], [u + 10, 379 + f * 8], [u + 14, 379 + f * 8]]); }
}
const CARTAZ = [150, 128, 340, 200];
function mostrarPelicula(ctx) {
  ctx.save(); ctx.translate(-W / 2, -H / 2);
  if (estado === "menu" || estado === "fim") { ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect.apply(ctx, CARTAZ); ctx.clip("evenodd"); }
  ctx.drawImage(pelicula, 0, 0, W, H); pintarMovimento(ctx); ctx.restore();
}

// ---- o visor: a tinta acesa vai para uma folha, refeita só quando algo muda ----
let folha = document.createElement("canvas"), fantasma = document.createElement("canvas"), halo = document.createElement("canvas"), pelicula = document.createElement("canvas"), assinatura = "", medida = "";
function preparar(f, limpaTudo) { let c = f.getContext("2d"); if (limpaTudo) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, f.width, f.height); } c.setTransform(f.width / W, 0, 0, f.height / H, 0, 0); let cor = TEMAS[opcoes.tema].tinta; c.fillStyle = cor; c.strokeStyle = cor; return c; }
function pintarFantasma() {               // os segmentos apagados, que num LCD de verdade ainda se adivinham
  let c = preparar(fantasma, true);
  for (let l = 0; l <= TOPO; l++) for (let k = 0; k < COLUNAS; k++) em(c, colX(k), linY(l), false, function () { lagartixa(c, 2, 0); });
  for (let p = 0; p < 3; p++) caranguejo(c, colX(p + 1), 97, 0, 0, 0);
  for (let n = 0; n < 4; n++) digito(c, 528 + n * 25, 14, "abcdefg");
  BOCAIS.forEach(function (k) { lampadinha(c, colX(k), 117, true); });
}
const GIROS = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };
function pintarFolha() {
  let c = preparar(folha, true), t = tempo - desde, z = lugarDoBicho(), pisca = Math.floor(t / 10) % 2, cartaz = estado === "menu" || estado === "fim";
  impresso(c);
  for (let l = 1; l <= 4; l++) for (let k = 0; k < COLUNAS; k++) if (toldo(k, l)) desenharToldo(c, colX(k), linY(l));
  acesas.forEach(function (k) { if (!(estado === "vitoria" && t < 70 && pisca)) lampadinha(c, colX(k), 117, true); });
  if (z) caranguejo(c, z[0], z[1], z[2], estado === "vitoria" && t < 290 ? 2 : bicho.garra !== null ? 0 : Math.floor((estado === "jogo" ? tique : tempo / 18) / 2) % 2, bicho.garra === null ? 0 : bicho.garra === bicho.p ? -1 : 1);
  if (bicho.garra !== null) treco(c, colX(bicho.garra), 84, bicho.oque);
  if (estado === "vitoria" && t >= 160 && t < 220) [[540, -1], [570, 0], [600, 1]].forEach(function (g) { traco(c, 5, [[g[0], 372], [g[0] + g[1] * 14, 335 - (g[1] ? 0 : 18)]]); oval(c, g[0] + g[1] * 20, 322 - (g[1] ? 0 : 18), 5, 7); });
  if (lampada >= 0 && !cartaz) lampadinha(c, colX(lampada), 374, false);
  caindo.forEach(function (k) { treco(c, colX(k.c), k.l > TOPO ? 118 : linY(k.l), k.tipo, k.l * 0.7); });
  morcegos.forEach(function (m) { furo(c, function () { oval(c, colX(m.c), linY(m.l) - 2, 23, 13); }); morcego(c, colX(m.c), linY(m.l), Math.floor(tique / 2) % 2); });
  cacos.forEach(function (k) { caco(c, k.x, k.y); });
  if (!cartaz) {
    let caiu = estado === "queda", l = caiu && t > 40 ? Math.max(0, eu.l - Math.floor((t - 40) / 7)) : eu.l;
    if (!(caiu && t < 40 && pisca)) em(c, colX(eu.c), linY(l) + (l === TOPO ? 8 : l ? 2 : -3), false, function () {      // o recorte em volta a separa do que houver atrás
      furo(c, function () { oval(c, 0, -2, 13, 23, GIROS[eu.rumo]); });
      lagartixa(c, caiu ? 3 : eu.gruda || estado === "vitoria" ? 2 : eu.passo, caiu && t > 40 ? t / 7 | 0 : GIROS[estado === "vitoria" ? "up" : eu.rumo]);
      if (eu.leva && !caiu) { let r = RUMOS[eu.rumo]; lampadinha(c, r[0] * 24, -r[1] * 24 + (r[1] ? 0 : -2), false); }
    });
  }
  for (let n = 0; n < vidas; n++) em(c, 30 + n * 38, 32, false, function () { c.scale(0.72, 0.72); lagartixa(c, 0, 0); });
  let s = String(pontos % 10000); for (let n = 0; n < s.length; n++) digito(c, 528 + (4 - s.length + n) * 25, 14, SETE[+s[n]]);
  if (cartaz) {
    let fim = estado === "fim", x = CARTAZ[0], y = CARTAZ[1]; furo(c, function () { ret(c, x, y, CARTAZ[2], CARTAZ[3]); }); ret(c, x + 16, y + 10, 308, 180); furo(c, function () { ret(c, x + 20, y + 14, 300, 172); });
    texto(c, fim ? pontos + " PONTOS" : "GUAIAMUM", 320, y + 62, 42);
    texto(c, fim ? "turno " + (turno + 1) + " · recorde " + recorde : "Suba com as lâmpadas e acenda o terraço.", 320, y + 89, 14);
    if (!fim) texto(c, noDedo ? "Direcional escala · Botão gruda na parede" : "W A S D escala · Espaço gruda na parede", 320, y + 110, 14);
    if (Math.floor(tempo / 30) % 3 < 2) { bloco(c, 200, y + 134, 240, 30, 4); furo(c, function () { texto(c, noDedo ? "TOQUE PARA COMEÇAR" : "ESPAÇO OU CLIQUE COMEÇA", 320, y + 155, 16); }); }
  }
}
function pintarHalo() {                   // com fundo transparente, um contorno claro separa a tinta do que houver atrás
  let c = halo.getContext("2d"), r = 2 * halo.width / W; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, halo.width, halo.height);
  for (let a = 0; a < 8; a++) c.drawImage(folha, Math.cos(a * 0.785) * r, Math.sin(a * 0.785) * r);
  c.globalCompositeOperation = "source-in"; c.fillStyle = TEMAS[opcoes.tema].papel; c.fillRect(0, 0, halo.width, halo.height);
}
let visor = newAstrObj(); visor.autosize = false; visor.width = W; visor.height = H;
visor.draw = function (ctx) {
  if (!palco) return;
  let s = mundo.scale, cor = opcoes.fundo === "cor", larg = Math.min(2560, Math.round(W * s * (window.devicePixelRatio || 1))), m = larg + opcoes.tema;
  if (m !== medida) { medida = m; [folha, fantasma, halo, pelicula].forEach(function (f) { f.width = larg; f.height = Math.round(larg * H / W); }); pintarFantasma(); pintarPelicula(); assinatura = ""; }
  let a = [estado, pontos, vidas, turno, tique, estado === "jogo" ? 0 : Math.floor((tempo - desde) / 3), eu.c, eu.l, eu.rumo, eu.passo, eu.leva, !!eu.gruda, bicho.p, bicho.garra, lampada, acesas, opcoes.fundo].join("|");
  if (a !== assinatura) { assinatura = a; pintarFolha(); if (!cor) pintarHalo(); }
  if (cor) {
    ctx.fillStyle = TEMAS[opcoes.tema].papel; ctx.fillRect(palco.left / s - 1, palco.top / s - visor.y - 1, palco.width / s + 2, palco.height / s + 2);
    if (opcoes.cenario) mostrarPelicula(ctx);
    ctx.globalAlpha = 0.045; ctx.drawImage(fantasma, -W / 2, -H / 2, W, H);
    ctx.globalAlpha = 0.16; ctx.drawImage(folha, -W / 2 + 1.8, -H / 2 + 2.6, W, H); ctx.globalAlpha = 1;      // a sombra da tinta no fundo do visor
  } else { if (opcoes.cenario) mostrarPelicula(ctx); ctx.drawImage(halo, -W / 2, -H / 2, W, H); }
  ctx.drawImage(folha, -W / 2, -H / 2, W, H);
};
mundo.addChild(visor);

// ---- controles. Num celular, W A S D vira um direcional e o espaço, um botão ----
[["w", "up", "sobe"], ["a", "left", "esquerda"], ["s", "down", "desce"], ["d", "right", "direita"]].forEach(function (k) {
  mundo.keyAction(k[0], function () { apertou(k[1]); }, k[2]); if (!noCanvas) mundo.keyAction(k[1], function () { apertou(k[1]); }, "");      // na página, as setas também servem
});
mundo.keyAction("space", espaco, "gruda");

// ---- o ciclo ----
mundo.onEnterFrame = function () {
  if (!palco) return; tempo++; passarTempo();
  agenda = agenda.filter(function (n) { if (tempo < n.em) return true; palco.playSound(n.som); return false; });
};
palco = createAstrStage(mundo, "center center"); palco.onMousePress = function () { if (estado !== "jogo") espaco(); };
function ajustar() {
  let baixo = !noCanvas ? (noDedo ? 150 : 0) : palco.width < 700 ? 290 : 226;      // no Canvas, a janela Controles ocupa esta faixa embaixo; no celular, os botões
  if (!noCanvas && palco.width > palco.height) baixo = 0;
  mundo.scale = Math.max(0.4, Math.min(4, (palco.height - baixo) * 0.97 / H, palco.width * 0.98 / W)); visor.y = -baixo / 2 / mundo.scale;
}
ajustar(); if (!noCanvas) window.addEventListener("resize", ajustar);      // no Canvas, o tamanho fica como nasceu: o zoom é de lá

// ---- opções: no Canvas Infinito, uma janela aberta por um botão; numa página, um quadro no canto ----
function montarOpcoes(lugar) {
  let lista = function (nome, titulo, pares) { return '<label style="display:grid;gap:4px"><span>' + titulo + '</span><select name="' + nome + '" style="font:inherit;padding:5px 4px;width:100%">' + pares.map(function (p) { return '<option value="' + p[0] + '">' + p[1] + "</option>"; }).join("") + "</select></label>"; };
  lugar.innerHTML = '<div style="padding:10px 14px;font:14px/1.3 system-ui,sans-serif;display:grid;gap:9px"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" name="som" style="width:18px;height:18px;margin:0">Som</label><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" name="cenario" style="width:18px;height:18px;margin:0">Cenário</label>' + lista("ritmo", "Ritmo", [["calmo", "Calmo"], ["normal", "Normal"], ["veloz", "Veloz"]]) + lista("tema", "Visual", Object.keys(TEMAS).map(function (k) { return [k, TEMAS[k].nome]; })) + lista("fundo", "Fundo", [["cor", "Colorido"], ["vazio", "Transparente"]]) + "</div>";
  lugar.querySelectorAll("[name]").forEach(function (c) {
    if (c.type === "checkbox") c.checked = opcoes[c.name]; else c.value = opcoes[c.name];
    c.addEventListener("input", function () { opcoes[c.name] = c.type === "checkbox" ? c.checked : c.value; guardar(); }); c.addEventListener("change", function () { c.blur(); });      // o blur devolve o teclado ao jogo
  });
}
let encerrar = palco.remove;
if (noCanvas && window.widget && !window.widget._astrVazia) {
  let v = document.getElementById("viewport"), botao = document.createElement("button"); if (exist("Opções")) remove("Opções"); window.appopcoesdojogo = function (id) { montarOpcoes(document.getElementById(id)); };
  botao.type = "button"; botao.textContent = "Opções"; botao.style.cssText = "position:absolute;top:12px;right:12px;z-index:1;padding:9px 16px;font:600 13px system-ui,sans-serif;background:var(--win-bg,#fff);color:var(--text,#1c1c22);border:1px solid var(--win-border,#c9cbd6);border-radius:8px;cursor:pointer";
  ["pointerdown", "mousedown", "touchstart"].forEach(function (t) { botao.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });      // o clique é do botão, não do Canvas
  botao.addEventListener("click", function () { botao.blur(); if (exist("Opções")) { remove("Opções"); return; } run("Opções", "appopcoesdojogo", {}, 216, 296); widget("Opções", 216, 296, v.clientWidth - 228, 58); });
  palco._el.appendChild(botao); palco.remove = function () { encerrar(); botao.remove(); if (exist("Opções")) remove("Opções"); };
} else {
  let q = document.createElement("details"); q.style.cssText = "position:" + (palco._el === document.body ? "fixed" : "absolute") + ";" + (noDedo ? "top" : "bottom") + ":10px;right:10px;z-index:2;background:#fff;color:#26282b;border:1px solid #26282b;color-scheme:light";
  q.innerHTML = '<summary style="padding:8px 14px;font:bold 14px system-ui,sans-serif;cursor:pointer">Opções</summary><div></div>'; q.firstChild.addEventListener("click", function () { let s = this; setTimeout(function () { s.blur(); }, 0); });
  montarOpcoes(q.lastChild); palco._el.appendChild(q); palco.remove = function () { encerrar(); q.remove(); window.removeEventListener("resize", ajustar); };
}