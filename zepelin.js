// ZEPELIM: uma capivara e um tamanduá passam encomendas de esteira em esteira, até o dirigível. Feito com o Asteroids Engine.
//
// Q e A: a capivara sobe e desce (esquerda).   P e L: o tamanduá sobe e desce (direita).
// Quem estiver na altura certa pega a encomenda sozinho. O jogo todo é uma questão de ritmo.

// ---- para experimentar: o ritmo inteiro do jogo está aqui ----
// batida:  quadros entre dois "tiques" (60 = 1 segundo). As esteiras pares andam num tique e as ímpares no outro.
// espaco:  a pausa entre uma encomenda e a próxima, em tiques, sorteada entre o menor e o maior valor. Longe um do outro: irregular.
// folga:   distância mínima, em tiques, entre os momentos em que duas encomendas chegam à beira. 4: uma de cada vez, com calma;
//          2: uma logo depois da outra; 0: podem chegar juntas. É o que mais muda a dificuldade. O máximo que funciona é 5.
// naTela:  quantas encomendas podem estar nas esteiras ao mesmo tempo.
// jaTem:   com quantas encomendas o zepelim já chega, para os primeiros turnos serem curtos.
// Cada zepelim que parte começa o turno seguinte.
const TURNOS = [
  { batida: 22, espaco: [22, 54], folga: 4, naTela: 2, jaTem: 4 },
  { batida: 21, espaco: [18, 48], folga: 4, naTela: 2, jaTem: 3 },
  { batida: 20, espaco: [14, 44], folga: 3, naTela: 3, jaTem: 2 },
  { batida: 19, espaco: [12, 38], folga: 3, naTela: 3, jaTem: 1 },
  { batida: 18, espaco: [10, 34], folga: 2, naTela: 3, jaTem: 0 },
  { batida: 17, espaco: [8, 30], folga: 2, naTela: 4, jaTem: 0 },
  { batida: 16, espaco: [8, 26], folga: 2, naTela: 4, jaTem: 0 },
  { batida: 15, espaco: [6, 22], folga: 1, naTela: 5, jaTem: 0 }      // o último se repete, cada vez mais rápido
];
const APERTO = 0.5, BATIDA_MINIMA = 8;    // quanto a batida encurta a cada turno depois do último, e o limite
const EMBALO = 0.015;                     // dentro de um turno, cada encomenda embarcada acelera um pouco (0.015 = 1,5%)
const CARGA = 8, FALHAS = 3;              // encomendas para encher o zepelim; quedas permitidas
const NOTAS = [196, 247, 294, 330, 392, 494];      // cada esteira tem a sua nota: dá para jogar de ouvido
const RITMOS = { calmo: 1.4, normal: 1, veloz: 0.8 };      // multiplicam a batida

// ---- opções e recorde ----
const CHAVE = "zepelim-lcd";
const TEMAS = { lcd: { nome: "LCD claro", papel: "#dce0d3", tinta: "#0b0d0c", pelicula: "#d3a0ae" }, noite: { nome: "LCD invertido", papel: "#0b0d0c", tinta: "#eef2e6", pelicula: "#6b3547" }, verde: { nome: "LCD verde", papel: "#a8b886", tinta: "#10170b", pelicula: "#b08a80" } };
let opcoes = { som: true, tema: "lcd", fundo: "cor", ritmo: "normal", cenario: true }, recorde = 0;
try { Object.assign(opcoes, JSON.parse(localStorage.getItem(CHAVE + ":ajustes")) || {}); recorde = +localStorage.getItem(CHAVE + ":recorde") || 0; } catch (e) {}
if (!TEMAS[opcoes.tema]) opcoes.tema = "lcd";
if (!RITMOS[opcoes.ritmo]) opcoes.ritmo = "normal";
function guardar() { try { localStorage.setItem(CHAVE + ":ajustes", JSON.stringify(opcoes)); localStorage.setItem(CHAVE + ":recorde", recorde); } catch (e) {} }

// ---- a geometria: tudo cabe num visor de 640 x 400 ----
const W = 640, H = 400, ESTEIRAS = 6, CASAS = 6;      // CASAS: quantas posições tem cada esteira
const DIR = 0, ESQ = 1;                   // as esteiras pares levam para a direita; as ímpares, para a esquerda
const COLUNA = [512, 128];                // o x do elevador de cada lado
function sentido(b) { return b % 2 === 0 ? 1 : -1; }
function casaX(b, i) { let x = 190 + i * 52 + (i === CASAS - 1 ? 7 : 0); return b % 2 === 0 ? x : W - x; }
function casaY(b, i) { return 351 - 38 * b - i * 2; }      // a superfície da esteira: sobe um pouco no sentido em que anda
function esteiraDe(lado, andar) { return andar * 2 + lado; }
function pesY(lado, andar) { return casaY(esteiraDe(lado, andar), CASAS - 1) + 19; }

// ---- o estado ----
let mundo = newAstrObj(), palco = null; mundo.materialState = "gaseous";
let estado = "menu", tempo = 0, desde = 0;      // estados: menu, jogo, queda, partida, fim. "desde": quando o atual começou
let pontos = 0, falhas = 0, turno = 0, embarcadas = 0, limpo = true;
let encomendas = [];                      // { b: esteira, i: casa, nasceu e livre: tiques }. Na primeira esteira, i começa em -3, na entrada
let gente = [{ andar: 0, pose: 0, ate: 0 }, { andar: 0, pose: 0, ate: 0 }];      // [direita, esquerda]
let relogio = 0, tique = 0, proxima = 0, caiu = null;
const noCanvas = !!document.getElementById("viewport");
const noDedo = matchMedia("(hover: none) and (pointer: coarse)").matches;

function mudar(novo) { estado = novo; desde = tempo; }
function comecar() {
  pontos = 0; falhas = 0; turno = 0; embarcadas = TURNOS[0].jaTem; limpo = true; encomendas = []; relogio = 0; tique = 0; proxima = 0; caiu = null;
  gente.forEach(function (g) { g.andar = 0; g.pose = 0; }); mudar("jogo"); tocar("comeca");
}
function mover(lado, passo) {             // passo: 1 sobe, -1 desce
  if (estado === "menu") { comecar(); return; }
  if (estado === "fim") { if (tempo - desde > 60) comecar(); return; }
  if (estado !== "jogo") return;
  let g = gente[lado], novo = Math.max(0, Math.min(2, g.andar + passo));
  if (novo !== g.andar) { g.andar = novo; g.pose = 0; tocar("passo"); }
}

// ---- as regras ----
function regras(n) { return TURNOS[Math.min(n, TURNOS.length - 1)]; }
function batidaAtual() {
  let ultimo = TURNOS.length - 1, b = regras(turno).batida - Math.max(0, turno - ultimo) * APERTO;
  return Math.max(BATIDA_MINIMA, b * (1 - EMBALO * (embarcadas - regras(turno).jaTem))) * RITMOS[opcoes.ritmo];
}
const VOLTA = 2 * CASAS - 1;               // de uma beira à seguinte, toda encomenda leva sempre 11 tiques
function chegada(agora) {                 // solta outra encomenda, se já é hora e se ela não vai coincidir com as que estão nas esteiras
  let R = regras(turno);
  if (agora < proxima || encomendas.length >= R.naTela) return;
  for (let e of encomendas) { let d = (agora - e.nasceu) % VOLTA; if (Math.min(d, VOLTA - d) < R.folga) return; }      // espera um momento melhor
  encomendas.push({ b: 0, i: -3, nasceu: agora, livre: 0 });
  proxima = agora + R.espaco[0] + Math.random() * (R.espaco[1] - R.espaco[0]);
}
function baterTique() {
  let agora = tique++, vez = agora % 2, andou = false;
  for (let e of encomendas) {
    if (e.b % 2 !== vez || agora < e.livre) continue;
    e.i++; andou = true;
    if (e.i === CASAS - 1) { e.livre = agora + 2; tocar("beira", e.b); }      // chegou à beira: há dois tiques para pegar. Pegar cedo ou tarde não muda o ritmo
    if (e.i >= CASAS) { derrubar(e); return; }
  }
  if (vez === 0) chegada(agora);
  if (andou) tocar(vez ? "toc" : "tic");
}
function pegar() {                        // vale durante todo o tempo em que a encomenda está na beira
  for (let e of encomendas.slice()) {
    let lado = e.b % 2, g = gente[lado];
    if (e.i !== CASAS - 1 || esteiraDe(lado, g.andar) !== e.b) continue;
    g.pose = 1; g.ate = tempo + 14; pontos++; tocar("pega", e.b);
    if (e.b < ESTEIRAS - 1) { e.b++; e.i = 0; continue; }
    encomendas.splice(encomendas.indexOf(e), 1); embarcadas++;
    if (embarcadas === CARGA) { pontos += 10; if (limpo && falhas) falhas--; mudar("partida"); tocar("partida"); return; }
  }
}
function derrubar(e) {
  encomendas.splice(encomendas.indexOf(e), 1); caiu = { b: e.b }; falhas++; limpo = false; gente[e.b % 2].pose = 2; mudar("queda"); tocar("queda");
}
function passarTempo() {
  let t = tempo - desde;
  if (estado === "jogo") {
    gente.forEach(function (g) { if (g.pose && tempo > g.ate) g.pose = 0; });
    pegar(); if (estado !== "jogo") return;
    if (++relogio >= batidaAtual()) { relogio = 0; baterTique(); }
  } else if (estado === "queda" && t > 90) {
    caiu = null; gente.forEach(function (g) { g.pose = 0; });
    if (falhas < FALHAS) { mudar("jogo"); return; }
    if (pontos > recorde) { recorde = pontos; guardar(); }
    mudar("fim"); tocar("fim");
  } else if (estado === "partida") {      // tudo para e espera; o zepelim vai cheio e volta com espaço
    if (t === 60) gente.forEach(function (g) { g.pose = 3; });
    if (t === 250) tocar("volta");
    if (t > 340) { turno++; embarcadas = regras(turno).jaTem; limpo = true; gente.forEach(function (g) { g.pose = 0; }); mudar("jogo"); }
  }
}
function lugarDoZepelim() {               // um LCD não desliza: salta de uma posição para outra. null = fora da tela
  if (estado !== "partida") return [0, 0];
  let t = tempo - desde;
  if (t < 60) return [0, 0];
  if (t < 90) return [14, -40];
  if (t < 120) return [40, -90];
  if (t < 150) return [80, -135];
  if (t < 250) return null;
  if (t < 280) return [-80, -135];
  if (t < 310) return [-40, -90];
  return t < 330 ? [-12, -40] : [0, 0];
}

// ---- sons ----
let agenda = [];
function nota(q, som) { agenda.push({ em: tempo + q, som: som }); }
function bip(q, f, d, v) { nota(q, { wave: "square", from: f, to: f, time: d, volume: v }); }
const SONS = {
  comeca: function () { bip(0, 392, 0.07, 0.03); bip(8, 587, 0.12, 0.03); },
  tic: function () { bip(0, 1400, 0.012, 0.012); },
  toc: function () { bip(0, 1050, 0.012, 0.012); },
  passo: function () { bip(0, 150, 0.025, 0.025); },
  beira: function (b) { bip(0, NOTAS[b], 0.05, 0.028); },
  pega: function (b) { bip(0, NOTAS[b] * 2, 0.05, 0.034); bip(4, NOTAS[b] * 3, 0.06, 0.026); },
  queda: function () { bip(0, 220, 0.09, 0.035); bip(10, 165, 0.09, 0.035); bip(20, 110, 0.22, 0.04); nota(20, { wave: "noise", from: 900, to: 90, time: 0.2, volume: 0.16 }); },
  partida: function () { [0, 2, 4, 1, 3, 5].forEach(function (n, i) { bip(i * 9, NOTAS[n] * 2, 0.09, 0.03); }); nota(60, { wave: "noise", from: 260, to: 700, time: 1.5, volume: 0.09 }); },
  volta: function () { nota(0, { wave: "noise", from: 700, to: 260, time: 1.2, volume: 0.07 }); bip(75, 392, 0.08, 0.03); },
  fim: function () { [330, 294, 247, 196].forEach(function (f, i) { bip(i * 14, f, 0.16, 0.035); }); }
};
function tocar(n, b) { if (opcoes.som) SONS[n](b); }

// ---- os desenhos: só tinta e recorte, sem cinza. "c" é o contexto; furo() apaga a tinta ----
function ret(c, x, y, w, h) { c.fillRect(x, y, w, h); }
function forma(c, pontos) { c.beginPath(); pontos.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.closePath(); c.fill(); }
function oval(c, x, y, rx, ry, giro) { c.beginPath(); c.ellipse(x, y, rx, ry, giro || 0, 0, 7); c.fill(); }
function bloco(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
function traco(c, larg, pontos) { c.lineWidth = larg; c.beginPath(); pontos.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.stroke(); }
function furo(c, desenho) { c.save(); c.globalCompositeOperation = "destination-out"; desenho(); c.restore(); }
function em(c, x, y, espelho, desenho) { c.save(); c.translate(x, y); if (espelho) c.scale(-1, 1); desenho(); c.restore(); }
function texto(c, t, x, y, tam, alinha) { c.font = "800 " + tam + "px 'Arial Narrow', 'Roboto Condensed', system-ui, sans-serif"; c.textAlign = alinha || "center"; c.fillText(t, x, y); }

function encomenda(c, x, y, nivel, giro) {      // y: a base. A cada esteira ela ganha barbante, etiqueta e tinta
  c.save(); c.translate(x, y); c.rotate(giro || 0);
  ret(c, -13, -19, 26, 18);
  furo(c, function () {
    if (nivel < 3) ret(c, -10.5, -16.5, 21, 13); else if (nivel === 3) ret(c, -10.5, -16.5, 21, 6);
    if (nivel === 4) ret(c, -8, -14, 9, 6);
    if (nivel === 5) { ret(c, -9, -15, 7, 5); ret(c, 2, -19, 2.5, 18); ret(c, -13, -7, 26, 2.5); }
  });
  if (nivel === 1 || nivel === 2) ret(c, -1.5, -19, 3, 18);
  if (nivel === 2) ret(c, -13, -11.5, 26, 3);
  c.restore();
}
function estouro(c, x, y, s) {            // a encomenda desmanchada
  em(c, x, y, false, function () { c.scale(s, s); forma(c, [[-15, 0], [-11, -9], [-3, -5], [2, -12], [6, -5], [14, -9], [12, 0]]); traco(c, 2.5, [[-14, -14], [-18, -20]]); traco(c, 2.5, [[0, -17], [0, -24]]); traco(c, 2.5, [[14, -14], [19, -20]]); });
}
// poses: 0 espera, 1 pega e passa, 2 susto, 3 descanso
function capivara(c, pose) {              // de frente para a direita, pés no (0, 0)
  let d = pose === 3 ? 7 : 0, a = pose === 1 ? 3 : 0;
  bloco(c, -19 + a, -36 + d, 27, 34 - d, 11);
  if (pose !== 3) { ret(c, -15, -5, 8, 5); ret(c, 0, -5, 9, 5); } else bloco(c, -4, -7, 22, 7, 3);
  furo(c, function () { traco(c, 2.5, [[-8 + a, -34 + d], [10 + a, -29 + d]]); });
  bloco(c, -11 + a, -54 + d, 40, 20, 6); oval(c, -6 + a, -54 + d, 3.6, 4);
  furo(c, function () {
    if (pose === 3) traco(c, 2, [[3, -40], [9, -40]]); else oval(c, 7 + a, -48, pose === 2 ? 3.4 : 2.2, pose === 2 ? 3.4 : 2.2);
    oval(c, 25 + a, -49 + d, 1.5, 2); traco(c, 2, [[17 + a, -39 + d], [29 + a, -39 + d]]);
  });
  c.lineCap = "round";
  if (pose === 0) { furo(c, function () { traco(c, 9, [[-6, -24], [7, -20]]); }); traco(c, 5.5, [[-6, -24], [6, -19], [16, -23]]); }
  if (pose === 1) { traco(c, 5.5, [[4, -26], [33, -29]]); traco(c, 5.5, [[4, -18], [33, -22]]); }
  if (pose === 2) { traco(c, 5.5, [[-14, -28], [-26, -43]]); traco(c, 5.5, [[4, -25], [24, -28]]); traco(c, 3, [[2, -64], [0, -71]]); traco(c, 3, [[12, -64], [14, -71]]); }
  c.lineCap = "butt";
}
function tamandua(c, pose) {              // também de frente para a direita; o jogo o espelha
  let d = pose === 3 ? 6 : 0, a = pose === 1 ? 3 : 0;
  c.save(); c.translate(-13, -8); c.rotate(pose === 2 ? -0.75 : pose === 3 ? -1.25 : -0.35);      // a cauda, um grande leque
  forma(c, [[-4, 6], [-13, -8], [-17, -26], [-14, -44], [-9, -36], [-6, -47], [-2, -36], [3, -43], [4, -26], [6, -4]]); furo(c, function () { traco(c, 1.8, [[-9, -12], [-10, -30]]); traco(c, 1.8, [[-2, -10], [-3, -28]]); }); c.restore();
  furo(c, function () { oval(c, -4 + a, -21 + d, 14, 21 - d / 2); });
  oval(c, -3 + a, -21 + d, 11, 19 - d / 2); if (pose !== 3) { ret(c, -11, -6, 7, 6); ret(c, 1, -6, 8, 6); } else bloco(c, -4, -7, 20, 7, 3);
  let q = pose === 2 ? -12 : 0;           // o focinho levanta no susto
  forma(c, [[-7 + a, -36 + d], [-6 + a, -49 + d], [3 + a, -52 + d], [12 + a, -46 + d + q * 0.4], [33 + a, -33 + d + q], [32 + a, -29 + d + q], [10 + a, -36 + d + q * 0.4], [4 + a, -31 + d]]); oval(c, -4 + a, -50 + d, 3.5, 4);
  furo(c, function () { if (pose === 3) traco(c, 2, [[3, -38], [8, -36]]); else oval(c, 5 + a, -44, pose === 2 ? 3 : 2, pose === 2 ? 3 : 2); forma(c, [[-13 + a, -16 + d], [6 + a, -31 + d], [8 + a, -27 + d], [-11 + a, -11 + d]]); });
  c.lineCap = "round";
  if (pose === 0) traco(c, 5, [[0, -21], [8, -16], [17, -20]]);
  if (pose === 1) { traco(c, 5, [[4, -24], [34, -27]]); traco(c, 5, [[4, -16], [34, -20]]); }
  if (pose === 2) { traco(c, 5, [[2, -24], [22, -20]]); traco(c, 5, [[-4, -26], [-14, -46]]); traco(c, 3, [[2, -62], [0, -69]]); traco(c, 3, [[12, -62], [15, -69]]); }
  c.lineCap = "butt";
}
function elevador(c, lado, andar, pose) {      // o cesto, a corda e quem está nele
  let x = COLUNA[lado], y = pesY(lado, andar);
  em(c, x, y, lado === DIR, function () {
    ret(c, -27, 0, 54, 4); ret(c, -27, -16, 3, 16); traco(c, 2, [[-26, -15], [-26, 112 - y]]);
    (lado === ESQ ? capivara : tamandua)(c, pose);
  });
}
function zepelim(c, dx, dy, helice) {
  em(c, 320 + dx, 46 + dy, false, function () {
    forma(c, [[-150, -8], [-186, -32], [-168, 0], [-186, 32], [-150, 8]]); oval(c, 0, 0, 168, 35);
    furo(c, function () { [22, 9].forEach(function (r) { c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 160, r, 0, 0, 7); c.stroke(); }); ret(c, -58, -13, 116, 26); traco(c, 3, [[-150, 0], [-176, 0]]); });
    texto(c, "ZEPELIM", 0, 9, 25);
    traco(c, 2.5, [[-90, 30], [-90, 42]]); traco(c, 2.5, [[90, 30], [90, 42]]);
    forma(c, [[-108, 41], [120, 41], [106, 70], [-96, 70]]); furo(c, function () { ret(c, -92, 45, 184, 20); });
    ret(c, 118, 53, 9, 4); if (helice) ret(c, 126, 43, 3.5, 24); else ret(c, 126, 50, 3.5, 10);
  });
}
function carga(c, n, dx, dy) { ret(c, 320 + dx - 89 + n * 22.5, 46 + dy + 48, 19, 14); furo(c, function () { ret(c, 320 + dx - 86 + n * 22.5, 46 + dy + 51, 7, 4); }); }
const SETE = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];      // que traços formam cada algarismo
function digito(c, x, y, tracos) {
  let P = { a: [2, 0, 14, 4], b: [14, 2, 4, 13], c: [14, 17, 4, 13], d: [2, 28, 14, 4], e: [0, 17, 4, 13], f: [0, 2, 4, 13], g: [2, 14, 14, 4] };
  for (let t of tracos) ret(c, x + P[t][0], y + P[t][1], P[t][2], P[t][3]);
}
const TECLAS = [{ t: "Q", x: 22, y: 170, lado: ESQ, passo: 1 }, { t: "A", x: 22, y: 226, lado: ESQ, passo: -1 }, { t: "P", x: 578, y: 170, lado: DIR, passo: 1 }, { t: "L", x: 578, y: 226, lado: DIR, passo: -1 }];

function impresso(c, passo) {             // o que no LCD viria impresso no vidro: não muda
  for (let b = 0; b < ESTEIRAS; b++) {
    let s = sentido(b), x0 = b ? casaX(b, 0) - s * 18 : 10, x1 = casaX(b, CASAS - 1) + s * 4, y0 = casaY(b, b ? 0 : -3), y1 = casaY(b, CASAS - 1);
    c.lineCap = "round"; traco(c, 8, [[x0, y0 + 4], [x1, y1 + 4]]); c.lineCap = "butt";
    furo(c, function () { for (let k = 0, n = b ? 11 : 17; k < n; k++) { let u = (k + 0.5) / n; oval(c, x0 + (x1 - x0) * u, y0 + 4 + (y1 - y0) * u, 1.8, 1.8); } });
  }
  [ESQ, DIR].forEach(function (lado) {    // as gruas de onde pendem os cestos
    em(c, lado === ESQ ? 0 : W, 0, lado === DIR, function () {
      ret(c, 6, 106, 124, 5); traco(c, 3, [[8, 140], [42, 109]]); ret(c, 6, 106, 5, lado === ESQ ? 218 : 282); oval(c, 102, 112, 8, 8); furo(c, function () { oval(c, 102, 112, 3, 3); });
    });
  });
  ret(c, 0, 389, W, 3); for (let x = 6; x < W; x += 16) traco(c, 2, [[x, 400], [x + 8, 391]]);
  texto(c, "QUEDAS", 16, 62, 12, "left"); texto(c, "PONTOS", 624, 62, 12, "right");
}
function tecla(c, k, apertada) {
  bloco(c, k.x, k.y, 40, 40, 6); if (!apertada) furo(c, function () { bloco(c, k.x + 3, k.y + 3, 34, 34, 4); });
  let pinta = function () { texto(c, k.t, k.x + 14, k.y + 28, 21); let y = k.y + 20, s = k.passo; forma(c, [[k.x + 24, y + 4 * s], [k.x + 34, y + 4 * s], [k.x + 29, y - 5 * s]]); };
  if (apertada) furo(c, pinta); else pinta();
}
function apertada(k) { return !!mundo.keyMatrix[k.t.toLowerCase()] || (toque === k && tempo < toqueAte); }

// ---- a película: o cenário colorido, impresso por cima do vidro. Não acende nem apaga; a cor é "pelicula", nos TEMAS ----
const RODAS = 5, RAIO = 8, GIRO = 20;     // roldanas por esteira, o raio, e quantos graus giram a cada passo da esteira
function trelica(c, x0, y0, x1, y1, larg, n) {      // uma viga de metal: dois trilhos, travessas em zigue-zague e rebites
  let d = Math.hypot(x1 - x0, y1 - y0);
  c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0)); let m = larg / 2;
  ret(c, 0, -m, d, 3); ret(c, 0, m - 3, d, 3);
  let zig = []; for (let k = 0; k <= n; k++) zig.push([d * k / n, k % 2 ? m - 2 : 2 - m]); traco(c, 2, zig);
  zig.forEach(function (p) { oval(c, p[0], p[1], 3, 3); }); c.restore();
}
function nuvem(c, x, y, s) { em(c, x, y, false, function () { c.scale(s, s); bloco(c, -30, -8, 60, 10, 5); oval(c, -10, -10, 12, 10); oval(c, 9, -8, 10, 8); }); }
function cilindro(c, x, y, h) {           // o gás do dirigível
  bloco(c, x, y - h, 17, h, 7); ret(c, x + 6, y - h - 6, 5, 8); ret(c, x + 2, y - h - 8, 13, 3); furo(c, function () { ret(c, x, y - h + 14, 17, 2.5); ret(c, x, y - 12, 17, 2.5); });
}
function pintarPelicula() {               // a parte parada do cenário: pintada uma vez só
  let c = preparar(pelicula, true), cor = TEMAS[opcoes.tema].pelicula; c.fillStyle = cor; c.strokeStyle = cor;
  [false, true].forEach(function (espelho) {
    em(c, espelho ? W : 0, 0, espelho, function () {
      let chao = espelho ? 389 : 351;
      trelica(c, 252, 142, 206, 389, 20, 13);                    // o pilar inclinado que sustenta as esteiras
      bloco(c, 188, 382, 38, 7, 2); bloco(c, 238, 136, 28, 7, 2);
      trelica(c, 83, 112, 83, chao, 18, espelho ? 15 : 13);      // o mastro atrás do elevador
      trelica(c, 12, 121, 76, 121, 14, 6);                       // o reforço da grua
      nuvem(c, espelho ? 128 : 114, espelho ? 88 : 90, espelho ? 0.75 : 0.9);
    });
  });
  trelica(c, 262, 140, 378, 140, 12, 10);  // a viga que une os dois pilares, por baixo do zepelim
  cilindro(c, 571, 389, 66); cilindro(c, 591, 389, 82); cilindro(c, 611, 389, 58);
  bloco(c, 24, 290, 36, 36, 18); furo(c, function () { oval(c, 42, 308, 13, 13); }); traco(c, 3, [[42, 308], [50, 299]]); oval(c, 42, 308, 3, 3); ret(c, 39, 325, 6, 28);      // o manômetro
  ret(c, 0, 392, W, 8);
}
function passosDaEsteira(b) {             // quantas vezes ela já andou: é o que faz a roldana girar junto. Na abertura, giram sozinhas
  let n = estado === "menu" ? Math.floor(tempo / 20) : tique; return Math.floor((n + 1 - b % 2) / 2);
}
function pintarRodas(c) {
  let cor = TEMAS[opcoes.tema].pelicula; c.fillStyle = cor; c.strokeStyle = cor;
  for (let b = 0; b < ESTEIRAS; b++) {
    let xa = casaX(b, b ? 0 : -3), xb = casaX(b, CASAS - 1), ya = casaY(b, b ? 0 : -3), yb = casaY(b, CASAS - 1), n = b ? RODAS : RODAS + 2, g = passosDaEsteira(b) * GIRO * sentido(b) * Math.PI / 180;
    traco(c, 2, [[xa, ya + 11 + RAIO * 2], [xb, yb + 11 + RAIO * 2]]);      // a volta da correia, por baixo
    for (let k = 0; k < n; k++) {
      let x = xa + (xb - xa) * k / (n - 1), y = ya + (yb - ya) * k / (n - 1) + 10 + RAIO;
      c.lineWidth = 3; c.beginPath(); c.arc(x, y, RAIO - 1, 0, 7); c.stroke(); oval(c, x, y, 2.6, 2.6);
      for (let r = 0; r < 3; r++) { let a = g + r * Math.PI / 3, u = Math.cos(a) * (RAIO - 1), v = Math.sin(a) * (RAIO - 1); traco(c, 2, [[x - u, y - v], [x + u, y + v]]); }
    }
  }
}
function mostrarPelicula(ctx) {
  ctx.save(); ctx.translate(-W / 2, -H / 2);
  if (estado === "menu" || estado === "fim") { ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(150, 134, 340, 196); ctx.clip("evenodd"); }      // o letreiro fica limpo
  ctx.drawImage(pelicula, 0, 0, W, H); pintarRodas(ctx); ctx.restore();
}

// ---- o visor: a tinta acesa vai para uma folha, refeita só quando algo muda ----
let folha = document.createElement("canvas"), fantasma = document.createElement("canvas"), halo = document.createElement("canvas"), pelicula = document.createElement("canvas"), assinatura = "", medida = "";
function preparar(f, limpaTudo) { let c = f.getContext("2d"); if (limpaTudo) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, f.width, f.height); } c.setTransform(f.width / W, 0, 0, f.height / H, 0, 0); let cor = TEMAS[opcoes.tema].tinta; c.fillStyle = cor; c.strokeStyle = cor; return c; }
function pintarFantasma() {               // os segmentos apagados, que num LCD de verdade ainda se adivinham
  let c = preparar(fantasma, true);
  for (let b = 0; b < ESTEIRAS; b++) for (let i = b ? 0 : -3; i < CASAS; i++) ret(c, casaX(b, i) - 13, casaY(b, i) - 19, 26, 18);
  [DIR, ESQ].forEach(function (l) { for (let a = 0; a < 3; a++) { elevador(c, l, a, 0); elevador(c, l, a, 1); } });
  for (let n = 0; n < 4; n++) digito(c, 528 + n * 25, 14, "abcdefg");
  for (let n = 0; n < FALHAS; n++) estouro(c, 32 + n * 36, 44, 1);
  for (let n = 0; n < CARGA; n++) carga(c, n, 0, 0);
}
function pintarFolha() {
  let c = preparar(folha, true), z = lugarDoZepelim(), t = tempo - desde;
  impresso(c); TECLAS.forEach(function (k) { tecla(c, k, apertada(k)); });
  if (z) { zepelim(c, z[0], z[1], Math.floor(tempo / 15) % 2); if (!(estado === "partida" && t < 60 && Math.floor(t / 10) % 2)) for (let n = 0, q = estado === "partida" && t > 249 ? regras(turno + 1).jaTem : embarcadas; n < q; n++) carga(c, n, z[0], z[1]); }
  encomendas.forEach(function (e) { let beira = e.i === CASAS - 1; encomenda(c, casaX(e.b, e.i), casaY(e.b, e.i), e.b, beira ? sentido(e.b) * 0.16 : 0); });
  [DIR, ESQ].forEach(function (l) { elevador(c, l, gente[l].andar, gente[l].pose); });
  if (caiu) {
    let x = caiu.b % 2 ? 166 : 474, y0 = casaY(caiu.b, CASAS), y1 = caiu.b % 2 ? 350 : 388, p = Math.min(3, Math.floor(t / 9));
    if (p < 3) encomenda(c, x, y0 + (y1 - y0) * (p + 1) / 4, caiu.b, sentido(caiu.b) * (p + 1) * 0.6); else estouro(c, x, y1, 1);
  }
  for (let n = 0; n < falhas; n++) if (!(estado === "queda" && n === falhas - 1 && Math.floor(t / 10) % 2)) estouro(c, 32 + n * 36, 44, 1);
  let s = String(pontos % 10000); for (let n = 0; n < s.length; n++) digito(c, 528 + (4 - s.length + n) * 25, 14, SETE[+s[n]]);
  if (estado === "menu" || estado === "fim") {
    let fim = estado === "fim"; furo(c, function () { ret(c, 150, 134, 340, 196); }); ret(c, 170, 146, 300, 172); furo(c, function () { ret(c, 174, 150, 292, 164); });
    texto(c, fim ? pontos + " PONTOS" : "ZEPELIM", 320, 196, 42);
    texto(c, fim ? "turno " + (turno + 1) + " · recorde " + recorde : "Leve as encomendas até o dirigível.", 320, 224, 15);
    if (!fim) texto(c, noDedo ? "Toque em cada lado: em cima ou embaixo." : "Q e A à esquerda · P e L à direita", 320, 246, 15);
    if (Math.floor(tempo / 30) % 3 < 2) { bloco(c, 200, 266, 240, 30, 4); furo(c, function () { texto(c, noDedo ? "TOQUE PARA COMEÇAR" : "ESPAÇO OU CLIQUE COMEÇA", 320, 287, 16); }); }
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
  let z = lugarDoZepelim(), a = [estado, pontos, falhas, embarcadas, z, Math.floor(tempo / 15) % 2, Math.floor(tempo / 30) % 3, estado === "partida" || estado === "queda" ? Math.floor((tempo - desde) / 3) : 0, encomendas.map(function (e) { return e.b + "," + e.i; }).join(";"), gente.map(function (g) { return g.andar + "," + g.pose; }).join(";"), TECLAS.map(apertada), opcoes.fundo].join("|");
  if (a !== assinatura) { assinatura = a; pintarFolha(); if (!cor) pintarHalo(); }
  if (cor) {
    ctx.fillStyle = TEMAS[opcoes.tema].papel; ctx.fillRect(palco.left / s - 1, palco.top / s - visor.y - 1, palco.width / s + 2, palco.height / s + 2);
    if (opcoes.cenario) mostrarPelicula(ctx);
    ctx.globalAlpha = 0.05; ctx.drawImage(fantasma, -W / 2, -H / 2, W, H);
    ctx.globalAlpha = 0.16; ctx.drawImage(folha, -W / 2 + 1.8, -H / 2 + 2.6, W, H); ctx.globalAlpha = 1;      // a sombra da tinta no fundo do visor
  } else { if (opcoes.cenario) mostrarPelicula(ctx); ctx.drawImage(halo, -W / 2, -H / 2, W, H); }
  ctx.drawImage(folha, -W / 2, -H / 2, W, H);
};
mundo.addChild(visor);

// ---- controles. No toque, a tela se divide em quatro: esquerda e direita, em cima e embaixo ----
let toque = null, toqueAte = 0;
mundo.keyAction("q", function () { mover(ESQ, 1); }, "capivara sobe"); mundo.keyAction("a", function () { mover(ESQ, -1); }, "capivara desce");
mundo.keyAction("p", function () { mover(DIR, 1); }, "tamanduá sobe"); mundo.keyAction("l", function () { mover(DIR, -1); }, "tamanduá desce");
mundo.keyAction("space", function () { if (estado === "menu" || estado === "fim") mover(ESQ, 0); }, "começa");
function apertou(e) {
  let s = mundo.scale, lado = e.stageX < 0 ? ESQ : DIR, passo = e.stageY / s - visor.y < 18 ? 1 : -1;      // 18: a altura entre as duas teclas desenhadas
  if (estado === "jogo") { toque = TECLAS.find(function (k) { return k.lado === lado && k.passo === passo; }); toqueAte = tempo + 8; }
  mover(lado, passo);
}

// ---- o ciclo ----
mundo.onEnterFrame = function () {
  if (!palco) return; tempo++; passarTempo();
  agenda = agenda.filter(function (n) { if (tempo < n.em) return true; palco.playSound(n.som); return false; });
};
palco = createAstrStage(mundo, "center center"); palco.touchControls = false; palco.onMousePress = apertou;
function ajustar() {
  let baixo = !noCanvas ? 0 : palco.width < 700 ? 290 : 226;      // no Canvas, a janela Controles ocupa esta faixa embaixo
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
  let q = document.createElement("details"); q.style.cssText = "position:" + (palco._el === document.body ? "fixed" : "absolute") + ";bottom:10px;right:10px;z-index:2;background:#fff;color:#26282b;border:1px solid #26282b;color-scheme:light";
  q.innerHTML = '<summary style="padding:8px 14px;font:bold 14px system-ui,sans-serif;cursor:pointer">Opções</summary><div></div>'; q.firstChild.addEventListener("click", function () { let s = this; setTimeout(function () { s.blur(); }, 0); });
  montarOpcoes(q.lastChild); palco._el.appendChild(q); palco.remove = function () { encerrar(); q.remove(); window.removeEventListener("resize", ajustar); };
}