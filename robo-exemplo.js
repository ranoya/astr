// Robô articulado. Desenho e proporções: Guilherme.
// Duas peças com duas pernas cada, uma à frente e outra ao fundo, e uma intermediária que compensa o movimento das duas.
// Teclas: D anda para a frente, A dá ré. Sem teclas, ele passeia sozinho.
//
// O código tem três partes: 1. o esqueleto e o andar; 2. os materiais; 3. o cenário e as opções.

let opcoes = { visual: "aco", esqueleto: false, cenario: true, sozinho: true };
try { Object.assign(opcoes, JSON.parse(localStorage.getItem("robo:ajustes"))); } catch (e) {}

// ======================================================================== 1. O ESQUELETO

const OSSO = 111;                                    // de um pivô ao outro, na coxa e na canela
const QUADRIL = { frente: 92, tras: -108, y: 6 };    // onde as pernas giram, a partir do centro de cada peça
const ALTURA = 200;                                  // o mais alto que um quadril fica do chão

let mundo = newAstrObj();
let robo = newAstrObj();                             // invisível: só marca a posição e comanda as quatro pernas
mundo.addChild(robo, 2);

function parte(nome, desenho) {
  let o = newAstrObj();
  o.name = nome;
  o.materialState = "gaseous";
  o.draw = function (ctx) { desenharParte(ctx, this, desenho || nome); };
  return o;
}

// as três peças. A camada é a profundidade: 0 no fundo, 1 no meio, 2 na frente
let fundo = parte("fundo", "corpo"), meio = parte("meio"), frente = parte("frente", "corpo");
robo.addChild(fundo, 0);
robo.addChild(meio, 1);
robo.addChild(frente, 2);

// cada perna: a coxa gira no quadril, e a canela fica presa na ponta dela
function perna(peca, lado, grupo) {
  let coxa = parte("coxa"), canela = parte("canela");
  coxa.boneLength = canela.boneLength = OSSO;
  coxa.x = QUADRIL[lado];
  coxa.y = QUADRIL.y;
  coxa.bend = lado === "frente" ? 1 : -1;            // os joelhos dobram para fora
  coxa.addBone(canela);
  peca.addChild(coxa);
  let pe = robo.addLeg(coxa, lado === "frente" ? 130 : -132, 0, grupo);
  pe.peca = peca;
  pe.quadril = QUADRIL[lado];
  return pe;
}
// as pernas do mesmo grupo dão o passo juntas. Em diagonal, como num trote: quando uma peça se abre, a outra se fecha
let pes = [
  perna(frente, "frente", 0), perna(frente, "tras", 1),
  perna(fundo, "frente", 1), perna(fundo, "tras", 0)
];
robo.stepDistance = 165;
robo.stepTime = 56;
robo.stepLift = 62;
robo.stepGround = function (x) { return chao(x); };

// O corpo não tem altura fixa: cada quadril fica tão alto quanto a perna alcança. Pernas abertas, peça baixa; juntas, peça
// alta. Se um quadril fica mais alto que o outro, a peça se inclina, e é assim que ela acompanha a ladeira.
function apoiar(peca) {
  let giro = peca.rotate * Math.PI / 180, vao = QUADRIL.frente - QUADRIL.tras;
  let h = pes.filter(function (p) { return p.peca === peca; }).map(function (p) {
    let longe = (p.x === null ? 0 : p.x - robo.x) - peca.x - p.quadril * Math.cos(giro) + QUADRIL.y * Math.sin(giro);
    let alcance = Math.sqrt(Math.max(3600, 216 * 216 - longe * longe));
    let y = p.y === null ? chao(robo.x + p.restX) : p.y;
    return Math.min(y - menorSuave(ALTURA, alcance, 14), chao(robo.x + p.quadril) - 80);   // e a peça nunca encosta no chão
  });
  let ladeira = chao(robo.x + QUADRIL.frente) - chao(robo.x + QUADRIL.tras), torce = h[0] - h[1] - ladeira;
  if (torce > 32) h[1] += torce - 32;                // a perna mais aberta puxa a outra para baixo: a peça se agacha em vez de torcer
  if (torce < -32) h[0] -= torce + 32;
  giro = Math.asin(Math.max(-0.7, Math.min(0.7, (h[0] - h[1]) / vao)));
  peca.y = (h[0] * -QUADRIL.tras + h[1] * QUADRIL.frente) / vao - QUADRIL.y * Math.cos(giro);
  peca.rotate = giro * 180 / Math.PI;
}
function menorSuave(a, b, k) { let h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; }

// A peça do meio persegue a média das outras duas, como se estivesse numa mola: atrasa, passa um pouco e volta
let mola = { x: 0, y: 0, r: 0 };
function compensar() {
  let alvo = {
    x: (frente.x + fundo.x) / 2 + 60 + robo.v * 3,
    y: (frente.y + fundo.y) / 2 - 22,
    r: (frente.rotate + fundo.rotate) / 2 + (frente.y - fundo.y) * 0.09 - robo.v * 0.4
  };
  [["x", "x"], ["y", "y"], ["r", "rotate"]].forEach(function (k) {
    mola[k[0]] = (mola[k[0]] + (alvo[k[0]] - meio[k[1]]) * 0.05) * 0.84;
    meio[k[1]] += mola[k[0]];
  });
}

robo.v = 0;
robo.volta = 0;
robo.semTeclas = 1e9;
robo.keyAction("a", null, "ré").keyAction("d", null, "andar");
robo.onEnterFrame = function () {
  let vai = (this.keyMatrix.d ? 1 : 0) - (this.keyMatrix.a ? 1 : 0);
  this.semTeclas = vai ? 0 : this.semTeclas + 1;
  if (!vai && opcoes.sozinho && this.semTeclas > 240) {        // o passeio: 18 s para a frente, 7 s de ré
    let t = this.currentFrame % 1680;
    let x = this.x * mundo.scale, borda = 230 * mundo.scale;   // se a tela não o acompanha (no Canvas Infinito), volta antes de sumir
    if (x > this.stage.right - borda) this.volta = -1; else if (x < this.stage.left + borda) this.volta = 1;
    vai = this.volta || (t < 1080 ? 1 : t > 1170 && t < 1590 ? -1 : 0);
  }
  if (!this.semTeclas) this.volta = 0;
  // não anda mais do que as pernas permitem: quem está com um pé muito para trás espera
  let atraso = 0;
  pes.forEach(function (p) {
    if (!p.lifted && p.x !== null) atraso = Math.max(atraso, (robo.x + p.restX - p.x) * (vai || Math.sign(robo.v)));
  });
  let ritmo = 4.3 - 5 * Math.abs(chao(this.x + 160) - chao(this.x - 160)) / 320;       // nas ladeiras, passos menores
  let teto = Math.max(0.04, Math.min(4.3, (146 - atraso) * 0.11));
  this.v += (vai * ritmo - this.v) * 0.06;
  this.v = Math.max(-teto, Math.min(teto, this.v));
  this.x += this.v;
  [frente, fundo].forEach(function (peca) {
    let q = pes.filter(function (p) { return p.peca === peca && p.x !== null; });
    if (q.length) peca.x += ((q[0].x + q[1].x) / 2 + 1 - robo.x) * 0.012 - peca.x * 0.1;     // pende um pouco para onde estão os pés
    apoiar(peca);
  });
  compensar();
};
robo.onStep = function (p) { if (opcoes.visual !== "arame") for (let i = 0; i < 5; i++) poeira.push({ x: p.x, y: p.y, vx: (i - 2) * 0.5 + this.v * 0.1, r: 3 + Math.random() * 4, t: 0 }); };

// o chão: pontos ligados por retas, com os cantos arredondados. Repete-se sem fim
const PONTOS = [[0, 0], [1100, 0], [1650, -165], [2300, -165], [2650, -262], [3000, -262], [3850, 0], [4600, 0], [4820, -48], [5040, 0], [5600, 0]];
function reta(x) {
  x = ((x % 5600) + 5600) % 5600;
  let i = 1; while (PONTOS[i][0] < x) i++;
  let a = PONTOS[i - 1], b = PONTOS[i];
  return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
}
function chao(x) { let s = 0; for (let i = -3; i <= 3; i++) s += reta(x + i * 22); return s / 7; }

// ======================================================================== 2. OS MATERIAIS
// Nos materiais com volume, cada parte tem um relevo (a altura de cada ponto) e uma cor. A luz fica parada no alto, à esquerda:
// quando a perna gira, a parte é iluminada de novo, no ângulo em que está. Nos chapados, basta um desenho.

const Q = 2, BORDA = 14;                             // pontos por unidade; folga em volta de cada parte
const AREA = { corpo: [-138.5, -55, 277, 110], meio: [-127, -60, 254, 120], coxa: [-10.5, -31.5, 136, 63], canela: [-10.5, -31.5, 122.5, 63] };
const VISUAIS = {
  aco: { nome: "Aço", volume: true, chanfro: 9, fundura: 0.75, brilho: 0.75, dureza: 34, raio: 9,
    corpo: "#d9dcdd", meio: "#e9902a", perna: "#c3c9cc", haste: "#5d666c", pino: "#e9902a",
    ceu: ["#a9b7bf", "#e4e7e4"], longe: ["#94a4ac", "#7d8d94"], terra: "#6f7678" },
  argila: { nome: "Argila", volume: true, chanfro: 27, fundura: 0.9, brilho: 0.13, dureza: 9, raio: 20,
    corpo: "#d8664a", meio: "#eeb245", perna: "#3f8d8b", haste: "#3f8d8b", pino: "#f3e4c8",
    ceu: ["#b9dbe0", "#f4e9d3"], longe: ["#a9c7a0", "#86b083"], terra: "#6d9a5b" },
  madeira: { nome: "Madeira", volume: true, chanfro: 11, fundura: 0.8, brilho: 0.24, dureza: 20, raio: 10,
    corpo: "#d9a566", meio: "#a5603a", perna: "#e2bb83", haste: "#c08a50", pino: "#6b3a22",
    ceu: ["#efe3cd", "#f8f1e2"], longe: ["#dcc6a0", "#cbae80"], terra: "#8a6642" },
  papel: { nome: "Papel recortado", raio: 5,
    corpo: "#e4573d", meio: "#f6b93b", perna: "#22577a", haste: "#38a3a5", pino: "#d9b26a",
    ceu: ["#cfe8e6", "#f8f0dc"], longe: ["#a6d3c8", "#6fb3a6"], terra: "#2f6f6d" },
  chapado: { nome: "Chapado", raio: 14,
    corpo: "#ff6b4a", meio: "#2b2d64", perna: "#ffc845", haste: "#ff9d3c", pino: "#ffffff",
    ceu: ["#dfe6ff", "#dfe6ff"], longe: ["#c7d2fb", "#aebcf3"], terra: "#5a63b8" },
  nanquim: { nome: "Nanquim", raio: 6,
    corpo: "#fbf7ec", meio: "#fbf7ec", perna: "#fbf7ec", haste: "#fbf7ec", pino: "#1d1b19",
    ceu: ["#f4eedf", "#f4eedf"], longe: ["#f4eedf", "#f4eedf"], terra: "#f4eedf" },
  arame: { nome: "Wireframe", ceu: ["#ffffff", "#ffffff"], terra: "#ffffff" }
};
if (!VISUAIS[opcoes.visual]) opcoes.visual = "aco";

function tela(w, h) { let c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
function rgb(c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }
function caixa(g, x, y, w, h, r) { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// o contorno de cada pedaço. A haste vai de um pivô ao outro; a da canela afina e termina num pé redondo
function haste(g, nome) {
  if (nome === "coxa") { caixa(g, 20, -15, 105.5, 30, 15); return; }
  g.moveTo(30, -17); g.lineTo(98, -10); g.arc(101, 0, 10, -1.8, 1.8); g.lineTo(30, 17); g.closePath();
}
function bloco(g, nome, r) { let a = AREA[nome]; if (a[3] === 63) caixa(g, -10.5, -31.5, 63, 63, r); else caixa(g, a[0], a[1], a[2], a[3], r); }
function contorno(g, nome, r) { if (AREA[nome][3] === 63) haste(g, nome); bloco(g, nome, r); }

// ruído suave, para manchas, veios e irregularidades. Repete-se a cada 256 pontos, para o chão não ter emendas
const ACASO = new Float32Array(65536).map(function () { return Math.random(); });
function ruido(x, y) {
  let i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  let a = ACASO[(i & 255) + ((j & 255) << 8)], b = ACASO[((i + 1) & 255) + ((j & 255) << 8)], c = ACASO[(i & 255) + (((j + 1) & 255) << 8)], d = ACASO[((i + 1) & 255) + (((j + 1) & 255) << 8)];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function nuvem(x, y) { return ruido(x, y) * 0.55 + ruido(x * 2.1 + 7, y * 2.1) * 0.3 + ruido(x * 4.3, y * 4.3 + 9) * 0.15; }

function distancias(w, h, desenha) { // para cada ponto, a distância até a borda da figura
  let c = tela(w, h), g = c.getContext("2d"), n = w * h, d = new Float32Array(n), x, y, i;
  g.scale(Q, Q); g.beginPath(); desenha(g); g.fill();
  let p = g.getImageData(0, 0, w, h).data;
  for (i = 0; i < n; i++) d[i] = p[i * 4 + 3] > 127 ? 1e6 : 0;
  for (y = 1; y < h; y++) for (x = 1, i = y * w + 1; x < w - 1; x++, i++) if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + 1.414, d[i - w + 1] + 1.414);
  for (y = h - 2; y >= 0; y--) for (x = w - 2, i = y * w + x; x > 0; x--, i--) if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + 1.414, d[i + w - 1] + 1.414);
  return d;
}
function amaciar(a, w, h, r) {
  let b = new Float32Array(a.length), t = 2 * r + 1, passo = function (de, para, n, m, sx, sy) {
    for (let j = 0; j < m; j++) { let s = 0, i; for (i = -r; i <= r; i++) s += de[j * sy + Math.max(0, i) * sx]; for (i = 0; i < n; i++) { para[j * sy + i * sx] = s / t; s += de[j * sy + Math.min(n - 1, i + r + 1) * sx] - de[j * sy + Math.max(0, i - r) * sx]; } }
  };
  passo(a, b, w, h, 1, w); passo(b, a, h, w, w, 1); return a;
}

// o relevo e a cor de uma parte
function esculpir(nome) {
  let V = VISUAIS[opcoes.visual], tipo = opcoes.visual, a = AREA[nome], ox = a[0] - BORDA, oy = a[1] - BORDA, perna = a[3] === 63;
  let w = Math.ceil((a[2] + 2 * BORDA) * Q), h = Math.ceil((a[3] + 2 * BORDA) * Q), n = w * h, alt = new Float32Array(n), i, x, y;
  let soma = function (forma, base, chanfro) {
    let d = distancias(w, h, function (g) { g.translate(-ox, -oy); forma(g); }), R = chanfro * Q;
    for (let i = 0; i < n; i++) if (d[i]) { let t = 1 - Math.min(1, d[i] / R); alt[i] = Math.max(alt[i], base * Q * Math.min(1, d[i] / 3) + Math.sqrt(1 - t * t) * R * V.fundura); }
  };
  if (perna) soma(function (g) { haste(g, nome); }, 0, tipo === "aco" ? 14 : Math.max(13, V.chanfro));
  soma(function (g) { bloco(g, nome, V.raio); }, perna ? 5 : 0, V.chanfro);

  // a cor e, em cinza, os detalhes em relevo: claro sobe, escuro desce
  let cor = tela(w, h), g = cor.getContext("2d"), det = tela(w, h), k = det.getContext("2d");
  k.fillStyle = "#808080"; k.fillRect(0, 0, w, h);
  [g, k].forEach(function (c) { c.scale(Q, Q); c.translate(-ox, -oy); c.lineCap = "round"; });
  if (perna) { g.fillStyle = V.haste; g.beginPath(); haste(g, nome); g.fill(); }
  g.fillStyle = perna ? V.perna : V[nome]; g.beginPath(); bloco(g, nome, V.raio); g.fill();
  let sulco = function (forma, larg) { [[k, "#303030"], [g, "rgba(20,16,12,.55)"]].forEach(function (c) { c[0].strokeStyle = c[1]; c[0].lineWidth = larg; c[0].beginPath(); forma(c[0]); c[0].stroke(); }); };
  let botao = function (x, y, r, c) { let q = k.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "#fff"); q.addColorStop(0.75, "#e0e0e0"); q.addColorStop(1, "#808080"); k.fillStyle = q; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); g.fillStyle = "rgba(20,16,12,.45)"; g.beginPath(); g.arc(x, y, r + 1.2, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  if (tipo === "aco") detalhesAco(g, k, nome, sulco, botao, V);
  if (tipo === "madeira") { if (!perna) { sulco(function (c) { c.moveTo(a[0], a[1] + a[3] / 2 + 2); c.lineTo(a[0] + a[2], a[1] + a[3] / 2 + 2); }, 1.2); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { botao(s[0] * (a[2] / 2 - 16), s[1] * (a[3] / 2 - 15), 4, V.pino); }); } }
  if (nome === "meio" && tipo !== "aco") { let c = tipo === "argila"; botao(92, -20, c ? 19 : 14, c ? "#fdf8ee" : "#f1d9ac"); botao(97, -20, c ? 9 : 7, "#2a201c"); }
  if (perna) botao(0, 0, tipo === "argila" ? 13 : 11, V.pino);
  if (perna && tipo === "aco") sulco(function (c) { c.moveTo(-5, 0); c.lineTo(5, 0); }, 2.4);

  let D = k.getImageData(0, 0, w, h).data, imagem = g.getImageData(0, 0, w, h), P = imagem.data, dd = new Float32Array(n), semente = AREA[nome][2] * 3;
  for (i = 0; i < n; i++) dd[i] = (D[i * 4] - 128) / 128 * 5;
  amaciar(dd, w, h, 1); amaciar(alt, w, h, tipo === "argila" ? 5 : 2);
  for (y = 0, i = 0; y < h; y++) for (x = 0; x < w; x++, i++) {
    if (!P[i * 4 + 3]) continue;
    let m = 1, q;
    alt[i] += dd[i];
    if (tipo === "aco") { // escovado no sentido do comprimento, com manchas e arranhões
      q = ruido(x * 0.05, y * 0.9 + semente); alt[i] += q * 0.13; m = 0.95 + q * 0.05 + (nuvem(x * 0.02 + 5, y * 0.03 + semente) - 0.5) * 0.26;
      if (nuvem(x * 0.05, y * 0.05 + semente) > 0.74) { m *= 0.8; alt[i] -= 0.45; }
    } else if (tipo === "argila") { // calombos dos dedos e, em alguns lugares, as digitais
      alt[i] += ruido(x * 0.018, y * 0.018 + semente) * 13 + nuvem(x * 0.05, y * 0.05 + semente) * 2.4; q = ruido(x * 0.02 + 31, y * 0.02 + semente);
      if (q > 0.6) alt[i] += Math.sin(Math.hypot(x - w * 0.4, (y - h * 0.9) * 1.3) * 0.75 + ruido(x * 0.03, y * 0.03) * 6) * (q - 0.6) * 1.5;
      m = 0.94 + nuvem(x * 0.03, y * 0.03) * 0.12;
    } else { // veios: anéis muito esticados, com um nó aqui e ali
      let vy = y + (y > h / 2 && !perna ? 400 : 0), t = vy * 0.075 + ruido(x * 0.006, vy * 0.02 + semente) * 7; q = Math.abs((t % 1) * 2 - 1);
      m = 0.76 + q * 0.24 + ruido(x * 0.02, vy * 1.3) * 0.14; alt[i] += q * 0.7 + ruido(x * 0.03, vy) * 0.5;
    }
    P[i * 4] *= m; P[i * 4 + 1] *= m; P[i * 4 + 2] *= m * (tipo === "madeira" ? 0.8 + 0.2 * m : 1);
  }
  let nx = new Float32Array(n), ny = new Float32Array(n), nz = new Float32Array(n);
  for (y = 1; y < h - 1; y++) for (x = 1, i = y * w + 1; x < w - 1; x++, i++) { let dx = alt[i - 1] - alt[i + 1], dy = alt[i - w] - alt[i + w], l = 1 / Math.sqrt(dx * dx + dy * dy + 4); nx[i] = dx * l; ny[i] = dy * l; nz[i] = 2 * l; }
  return { w: w, h: h, x: ox, y: oy, nx: nx, ny: ny, nz: nz, cor: P, luzes: {} };
}
function detalhesAco(g, k, nome, sulco, botao, V) {
  if (nome === "corpo") {
    sulco(function (c) { caixa(c, -125, -42, 84, 84, 5); caixa(c, -32, -42, 64, 34, 4); caixa(c, 41, -42, 84, 84, 5); }, 1.6);
    g.fillStyle = V.meio; g.beginPath(); caixa(g, -32, 2, 64, 40, 4); g.fill();
    g.save(); g.clip(); g.fillStyle = "#3a3f42"; for (let i = -5; i < 6; i++) { g.beginPath(); g.moveTo(i * 16, 42); g.lineTo(i * 16 + 8, 42); g.lineTo(i * 16 + 32, 2); g.lineTo(i * 16 + 24, 2); g.fill(); } g.restore();
    for (let i = 0; i < 4; i++) sulco(function (c) { c.moveTo(-20, -36 + i * 7); c.lineTo(20, -36 + i * 7); }, 2.6);
    [-118, -48, 48, 118].forEach(function (x) { [-35, 35].forEach(function (y) { botao(x, y, 3, "#9aa2a6"); }); });
  } else if (nome === "meio") {
    sulco(function (c) { c.moveTo(-60, -60); c.lineTo(-60, 60); c.moveTo(62, -60); c.lineTo(62, 60); caixa(c, -48, -46, 98, 30, 4); }, 1.8);
    g.fillStyle = "#1d2b33"; g.beginPath(); caixa(g, 78, -38, 40, 24, 8); g.fill(); sulco(function (c) { caixa(c, 78, -38, 40, 24, 8); }, 2); botao(107, -26, 6, "#bff3ff");
    [-117, -70, 72, 117].forEach(function (x) { [-50, 50].forEach(function (y) { botao(x, y, 3, "#9aa2a6"); }); });
  } else {
    sulco(function (c) { caixa(c, 18, -22, 26, 44, 4); }, 1.6); [[46, -25], [46, 25]].forEach(function (p) { botao(p[0], p[1], 2.6, "#9aa2a6"); });
    if (nome === "coxa") sulco(function (c) { c.moveTo(64, -5); c.lineTo(88, -5); c.moveTo(64, 5); c.lineTo(88, 5); }, 2);
    else { g.globalCompositeOperation = "source-atop"; g.fillStyle = "#26292b"; g.fillRect(88, -14, 30, 28); g.globalCompositeOperation = "source-over"; sulco(function (c) { c.moveTo(74, -14); c.lineTo(74, 14); c.moveTo(81, -13); c.lineTo(81, 13); }, 2); }
  }
}
function iluminar(e, graus, tom) { // a parte vista sob a luz do mundo, com o giro que ela tem agora
  let V = VISUAIS[opcoes.visual], c = tela(e.w, e.h), g = c.getContext("2d"), im = g.createImageData(e.w, e.h), S = im.data, C = e.cor, a = -graus * Math.PI / 180, co = Math.cos(a), se = Math.sin(a);
  let gira = function (v) { return [v[0] * co - v[1] * se, v[0] * se + v[1] * co, v[2]]; }, L = gira([-0.42, -0.66, 0.62]), H = gira([-0.233, -0.367, 0.9]), up = gira([0, -1, 0]);
  let tabela = new Float32Array(256).map(function (v, i) { return Math.pow(i / 255, V.dureza) * V.brilho * 255 * tom; });
  for (let i = 0, p = 0, n = e.w * e.h; i < n; i++, p += 4) {
    if (!C[p + 3]) continue;
    let x = e.nx[i], y = e.ny[i], z = e.nz[i], d = x * L[0] + y * L[1] + z * L[2], s = x * H[0] + y * H[1] + z * H[2], ceu = x * up[0] + y * up[1];
    let f = (0.42 + ceu * 0.17 + (d > 0 ? d * 0.95 : 0)) * tom, b = s > 0 ? tabela[Math.min(255, s * 255 | 0)] : 0;
    S[p] = C[p] * f + b; S[p + 1] = C[p + 1] * f + b; S[p + 2] = C[p + 2] * (f + (1 - tom) * 0.12) + b; S[p + 3] = C[p + 3];
  }
  g.putImageData(im, 0, 0); return c;
}

// os visuais chapados: um desenho só, sem luz
function recortar(nome, tom) {
  let V = VISUAIS[opcoes.visual], tipo = opcoes.visual, a = AREA[nome], perna = a[3] === 63, c = tela((a[2] + 2 * BORDA) * Q, (a[3] + 2 * BORDA) * Q), g = c.getContext("2d"), i;
  g.scale(Q, Q); g.translate(BORDA - a[0], BORDA - a[1]); g.lineJoin = g.lineCap = "round";
  let tinta = function (cor, forma) {
    if (tipo === "papel") { g.save(); g.shadowColor = "rgba(20,30,40,.42)"; g.shadowBlur = 7 * Q; g.shadowOffsetX = 2.5 * Q; g.shadowOffsetY = 4 * Q; }
    g.fillStyle = cor; g.beginPath(); forma(g); g.fill();
    if (tipo === "papel") { g.restore(); g.save(); g.clip(); g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 2; g.translate(0.8, 0.8); g.beginPath(); forma(g); g.stroke(); g.restore(); }
    if (tipo === "nanquim") { g.save(); g.clip(); hachura(g, a, perna, tom); g.restore(); g.strokeStyle = "#1d1b19"; g.lineWidth = 2.6; g.beginPath(); forma(g); g.stroke(); }
  };
  if (perna) tinta(V.haste, function (g) { haste(g, nome); });
  tinta(perna ? V.perna : V[nome], function (g) { bloco(g, nome, V.raio); });
  if (tipo === "chapado") { // só uma faixa de sombra e uma marca
    g.save(); g.beginPath(); bloco(g, nome, V.raio); g.clip(); g.fillStyle = "rgba(30,20,80,.16)"; g.fillRect(a[0], a[1] + a[3] * 0.64, perna ? 63 : a[2], a[3]); g.restore();
    if (nome === "meio") { g.fillStyle = "#8df0ff"; g.beginPath(); caixa(g, 70, -34, 44, 22, 11); g.fill(); }
    if (nome === "corpo") { g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); caixa(g, -30, -30, 60, 12, 6); g.fill(); }
  }
  if (tipo === "papel") { if (nome === "meio") { g.fillStyle = "#fff8e6"; g.beginPath(); g.arc(94, -22, 17, 0, 7); g.fill(); g.fillStyle = "#22313f"; g.beginPath(); g.arc(99, -21, 8, 0, 7); g.fill(); } if (nome === "corpo") { g.fillStyle = "#fbe3c6"; for (i = -1; i < 2; i++) { g.beginPath(); g.arc(i * 34, 0, 9, 0, 7); g.fill(); } } }
  if (tipo === "nanquim" && nome === "meio") { g.fillStyle = "#fbf7ec"; g.lineWidth = 2; g.beginPath(); g.arc(92, -20, 17, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#1d1b19"; g.beginPath(); g.arc(96, -20, 9, 0, 7); g.fill(); }
  if (perna) { g.fillStyle = V.pino; g.beginPath(); g.arc(0, 0, tipo === "nanquim" ? 7 : 10, 0, 7); g.fill(); if (tipo === "papel") { g.strokeStyle = "rgba(90,60,10,.6)"; g.lineWidth = 1.5; g.stroke(); g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.arc(-3, -3, 3, 0, 7); g.fill(); } if (tipo === "nanquim") { g.strokeStyle = "#1d1b19"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.stroke(); } }
  if (tipo === "papel") { let im = g.getImageData(0, 0, c.width, c.height), P = im.data; for (i = 0; i < P.length; i += 4) if (P[i + 3] > 200) { let x = (i / 4) % c.width, y = (i / 4 / c.width) | 0, m = 0.93 + ruido(x * 0.9, y * 0.9) * 0.07 + ruido(x * 0.2 + y * 0.5, y * 0.1) * 0.05; P[i] *= m; P[i + 1] *= m; P[i + 2] *= m; } g.putImageData(im, 0, 0); }
  if (tom < 1 && tipo !== "nanquim") { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; g.globalAlpha = (1 - tom) * 0.85; g.fillStyle = tipo === "papel" ? "#16323d" : "#2b2d64"; g.fillRect(0, 0, c.width, c.height); }
  return c;
}
function hachura(g, a, perna, tom) { // quanto mais fundo na cena, mais traços
  let linha = function (x0, y0, x1, y1, l) { g.lineWidth = l; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + Math.random() * 1.6, (y0 + y1) / 2 + Math.random() * 1.6, x1, y1); g.stroke(); };
  g.strokeStyle = "#1d1b19";
  let x0 = a[0] - 80, x1 = a[0] + a[2] + 80, base = a[1] + a[3], x;
  for (x = x0; x < x1; x += 4.6) { let alto = a[3] * (0.36 + Math.random() * 0.1); linha(x, base, x + alto * 0.8, base - alto, 0.9 + Math.random() * 0.5); }
  for (x = x0; x < x1; x += 6) { let alto = a[3] * (0.16 + Math.random() * 0.06); linha(x, base, x - alto * 0.8, base - alto, 1); }
  if (tom < 1) for (x = x0; x < x1; x += tom < 0.7 ? 4.2 : 8) linha(x, a[1] - 2, x - a[3] * 0.9, base, tom < 0.7 ? 1.3 : 0.8);
}
function silhueta(nome) { // a sombra que uma parte faz nas que estão atrás
  let a = AREA[nome], w = (a[2] + 60) * 0.5, h = (a[3] + 60) * 0.5, c = tela(w, h), g = c.getContext("2d");
  g.scale(0.5, 0.5); g.translate(30 - a[0], 30 - a[1]); g.shadowColor = "#000"; g.shadowBlur = 7; g.shadowOffsetX = 2000 * 0.5; g.translate(-2000, 0);
  g.beginPath(); contorno(g, nome, 10); g.fill(); return c;
}

let guardados = {};                                  // os desenhos prontos do visual atual
function pronto(id, fazer) { return guardados[id] || (guardados[id] = fazer()); }
function giroTotal(o) { let a = 0; for (; o && o !== robo; o = o.parent) a += o.rotate; return a; }
function pecaDe(o) { while (o.parent !== robo) o = o.parent; return o; }

function desenharParte(ctx, o, nome) { // chamada pelo draw de cada parte
  let V = VISUAIS[opcoes.visual]; if (opcoes.visual === "arame") return;            // o wireframe é desenhado à parte
  let peca = pecaDe(o), tom = peca === frente ? 1 : peca === meio ? 0.88 : 0.58, a = AREA[nome], im;
  if (V.volume) {
    let passo = 5, giro = Math.round(giroTotal(o) / passo) * passo;
    im = pronto(nome + tom + "|" + giro, function () { return iluminar(pronto(nome, function () { return esculpir(nome); }), giro, tom); });
  } else im = pronto(nome + tom, function () { return recortar(nome, tom); });
  ctx.drawImage(im, a[0] - BORDA, a[1] - BORDA, im.width / Q, im.height / Q);

  if (!V.volume) return;                             // sombras: das pernas na peça, da canela na coxa, das peças da frente nas de trás
  let quem = o.children.map(function (c) { return [c, c.x, c.y, c.rotate]; }), gira = -giroTotal(o) * Math.PI / 180, co = Math.cos(gira), se = Math.sin(gira);
  if (o === meio || o === fundo) (o === meio ? [frente] : [meio, frente]).forEach(function (c) { let x = c.x - o.x, y = c.y - o.y; quem.push([c, x * co - y * se, x * se + y * co, c.rotate - o.rotate]); });
  if (!quem.length) return;
  ctx.save(); ctx.beginPath(); contorno(ctx, nome, V.raio); ctx.clip(); ctx.globalAlpha *= 0.5;
  quem.forEach(function (q) {
    let n = q[0] === frente || q[0] === fundo ? "corpo" : q[0].name, b = AREA[n], s = pronto("sombra" + n, function () { return silhueta(n); });
    ctx.save(); ctx.translate(q[1] + 6 * co - 10 * se, q[2] + 6 * se + 10 * co); ctx.rotate(q[3] * Math.PI / 180); ctx.drawImage(s, b[0] - 30, b[1] - 30, s.width * 2, s.height * 2); ctx.restore();
  });
  ctx.restore();
}

// ---- o wireframe: o próprio esqueleto, com as direções das peças e os pivôs. Também pode aparecer por cima de outro visual
let esqueleto = newAstrObj();
esqueleto.materialState = "gaseous";
esqueleto.draw = function (ctx) {
  let puro = opcoes.visual === "arame"; if (!puro && !opcoes.esqueleto) return;
  let traco = puro ? (opcoes.cenario ? "#111111" : ctx.strokeStyle) : "#ffffff", ponta = function (o, x, y) { let p = o.localToStage(x, y); return robo.stageToLocal(p.x, p.y); };
  let risca = function (cor, l) { if (!puro) { ctx.strokeStyle = "rgba(10,14,20,.65)"; ctx.lineWidth = l + 2.6; ctx.stroke(); } ctx.strokeStyle = cor; ctx.lineWidth = l; ctx.stroke(); };
  let quadro = function (o, x, y, w, h, cor) { ctx.beginPath(); [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].forEach(function (q) { let p = ponta(o, q[0], q[1]); ctx.lineTo(p.x, p.y); }); ctx.closePath(); risca(cor, 1.4); };
  let bola = function (p, r, cor) { ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fillStyle = cor; ctx.fill(); };
  [fundo, meio, frente].forEach(function (peca) {
    ctx.save(); ctx.globalAlpha = peca === fundo ? (puro ? 0.3 : 0.55) : 1;
    let a = AREA[peca === meio ? "meio" : "corpo"]; quadro(peca, a[0], a[1], a[2], a[3], peca === meio ? "#ff0000" : traco);
    if (peca === meio) [frente, fundo].forEach(function (outra, i) { // a ligação elástica com as outras duas
      let p = ponta(meio, i ? -70 : 40, 20), q = ponta(outra, i ? -30 : 60, -20); ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); risca("#ff0000", 1.4); ctx.setLineDash([]); bola(p, 4, "#ff0000"); bola(q, 4, "#ff0000");
    });
    pes.forEach(function (pe) {
      if (pe.peca !== peca) return;
      let coxa = pe.bone, canela = coxa.children[0], pivos = [];
      [coxa, canela].forEach(function (o) { quadro(o, -10.5, -31.5, 63, 63, traco); let p = ponta(o, -10.5, 0), q = ponta(o, OSSO, 0); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); risca(traco, 1.8); pivos.push(ponta(o, 0, 0)); });
      pivos.forEach(function (p) { bola(p, 10.5, "#ff0000"); });
      let p = ponta(canela, OSSO, 0); ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 7); if (pe.lifted) risca(traco, 1.6); else { ctx.fillStyle = traco; ctx.fill(); }      // pé cheio: no chão; vazado: no ar
    });
    ctx.restore();
  });
};
robo.addChild(esqueleto, 10);

// ======================================================================== 3. O CENÁRIO E AS OPÇÕES

let poeira = [], olho = newAstrObj();                // olho: o ponto que a tela acompanha
olho.materialState = "gaseous";
olho.onEnterFrame = function () { this.x += (robo.x + 40 + robo.v * 14 - this.x) * 0.08; this.y += (chao(robo.x + 40) - 118 - this.y) * 0.05; };
olho.y = -118;
mundo.addChild(olho);

function azulejo() { // a textura do chão, no material do visual
  let V = VISUAIS[opcoes.visual], tipo = opcoes.visual, c = tela(256, 256), g = c.getContext("2d"), im = g.createImageData(256, 256), P = im.data, C = rgb(V.terra), i = 0;
  let alto = function (x, y) { return tipo === "argila" ? (ruido(x / 16, y / 16) * 0.1 + ruido(x / 8, y / 8) * 0.03) * 60 : tipo === "madeira" ? ruido(x / 32, y) * 1.6 : tipo === "aco" ? ruido(x / 2, y / 2) * 1.5 + ruido(x / 8, y / 8) * 3 : ruido(x, y) * 0.8; };
  let A = new Float32Array(65536), em = function (x, y) { return A[(x & 255) + ((y & 255) << 8)]; };
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { // cada borda se mistura com a oposta, para não haver emendas
    let u = Math.max(0, x - 192) / 64, v = Math.max(0, y - 192) / 64, l = function (y) { return alto(x, y) * (1 - u) + (u ? alto(x - 256, y) * u : 0); };
    A[x + y * 256] = l(y) * (1 - v) + (v ? l(y - 256) * v : 0);
  }
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++, i += 4) { let f = tipo === "chapado" ? 1 : 0.95 + (em(x + 1, y) - em(x - 1, y)) * 0.07 + (em(x, y + 1) - em(x, y - 1)) * 0.1; if (tipo === "madeira" && y % 64 < 2) f *= 0.6; P[i] = C[0] * f; P[i + 1] = C[1] * f; P[i + 2] = C[2] * f; P[i + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
mundo.materialState = "gaseous";
mundo.draw = function (ctx) {
  let s = this.stage, e = this.scale, x0 = s.left / e - 20, x1 = s.right / e + 20, y0 = s.top / e - 20, y1 = s.bottom / e + 20, V = VISUAIS[opcoes.visual], tipo = opcoes.visual, x;
  let passo = 14, ini = Math.floor(x0 / passo) * passo, perfil = function (dy) { for (x = ini; x <= x1 + passo; x += passo) ctx.lineTo(x, chao(x) + dy); };
  if (opcoes.cenario) {
    let ceu = ctx.createLinearGradient(0, y0, 0, y1); ceu.addColorStop(0, V.ceu[0]); ceu.addColorStop(0.8, V.ceu[1]); ctx.fillStyle = ceu; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (V.longe) V.longe.forEach(function (cor, n) { // morros distantes, que se movem mais devagar
      let k = n ? 0.45 : 0.72, morro = function (dy) { ctx.beginPath(); for (x = ini; x <= x1 + passo; x += passo) { let u = x - olho.x * k + n * 900; ctx.lineTo(x, olho.y + (n ? 40 : -30) + Math.sin(u / 260) * 42 + Math.sin(u / 97 + n) * 17 + dy); } };
      if (tipo === "papel") { morro(-6); ctx.lineTo(x1, y1); ctx.lineTo(x0, y1); ctx.fillStyle = "rgba(20,50,60,.13)"; ctx.fill(); }
      morro(0);
      if (tipo === "nanquim") { ctx.strokeStyle = "rgba(29,27,25,.55)"; ctx.lineWidth = 1.4; ctx.stroke(); for (let j = 1; j < 5; j++) { morro(j * (7 + j * 2)); ctx.setLineDash([26 - j * 4, 14 + j * 9]); ctx.lineDashOffset = -olho.x * k + j * 31; ctx.lineWidth = 0.8; ctx.stroke(); } ctx.setLineDash([]); }
      ctx.lineTo(x1, y1); ctx.lineTo(x0, y1); if (tipo !== "nanquim") { ctx.fillStyle = cor; ctx.fill(); }
    });
    if (tipo !== "arame") {
      if (tipo === "papel") { ctx.beginPath(); perfil(-7); ctx.lineTo(x1, y1); ctx.lineTo(x0, y1); ctx.fillStyle = "rgba(20,50,60,.2)"; ctx.fill(); }
      ctx.beginPath(); perfil(0); ctx.lineTo(x1 + 30, y1); ctx.lineTo(x0 - 30, y1); ctx.closePath();
      ctx.fillStyle = tipo === "nanquim" ? V.terra : pronto("terra", function () { return ctx.createPattern(azulejo(), "repeat"); }); ctx.fill();
      if (tipo === "nanquim") { ctx.strokeStyle = "#1d1b19"; ctx.lineWidth = 1; for (x = Math.floor(x0 / 9) * 9; x < x1; x += 9) { let y = chao(x), r = ACASO[((x / 9) & 65535)]; ctx.beginPath(); ctx.moveTo(x, y + 3); ctx.lineTo(x - 12 - r * 26, y + 10 + r * 44); ctx.stroke(); } }
      else { ctx.beginPath(); perfil(tipo === "chapado" ? 5 : 3); ctx.strokeStyle = tipo === "chapado" ? "#7d87dc" : "rgba(255,255,255,.28)"; ctx.lineWidth = tipo === "chapado" ? 10 : 5; ctx.stroke(); }
    }
  }
  if (V.volume || tipo === "chapado") pes.forEach(function (p) { // a sombra de cada pé no chão
    if (p.x === null) return; ctx.save(); let g = chao(p.x); ctx.translate(p.x, g + 2); ctx.rotate(Math.atan2(chao(p.x + 8) - chao(p.x - 8), 16)); ctx.fillStyle = "rgba(0,0,0," + (p.lifted ? 0.13 : 0.3) + ")"; ctx.beginPath(); ctx.ellipse(6, 0, p.lifted ? 34 : 24, 5, 0, 0, 7); ctx.fill(); ctx.restore();
  });
  if (!opcoes.cenario || tipo === "nanquim" || tipo === "arame") { ctx.beginPath(); perfil(0); if (opcoes.cenario) ctx.strokeStyle = "#1d1b19"; ctx.lineWidth = tipo === "nanquim" ? 2.6 : 1.4; ctx.stroke(); }
  poeira = poeira.filter(function (p) { p.t++; p.x += p.vx; p.y -= 0.35; ctx.globalAlpha = Math.max(0, 0.4 - p.t / 75); ctx.beginPath(); ctx.arc(p.x, p.y, p.r + p.t * 0.25, 0, 7); if (tipo === "nanquim") { ctx.strokeStyle = "#1d1b19"; ctx.lineWidth = 1; ctx.stroke(); } else { ctx.fillStyle = V.ceu[1]; ctx.fill(); } return p.t < 30; });
};
let larguraAntes = 0;
mundo.onEnterFrame = function () { // numa página, o tamanho acompanha o espaço
  let w = this.stage._el.clientWidth, h = this.stage._el.clientHeight; if (w === larguraAntes) return;
  larguraAntes = w; this.scale = Math.max(0.35, Math.min(1.15, h / 520, w / 640));
};

let palco = createAstrStage(mundo, "center center");
palco.follow(olho);
palco.touchControls = "buttons";

// ---- as opções: no Canvas Infinito, uma janela; numa página, um quadro no canto
function montarOpcoes(lugar) {
  let marca = function (nome, texto) { return '<label style="display:flex;gap:8px;align-items:center;cursor:pointer;min-height:28px"><input type="checkbox" name="' + nome + '" style="width:18px;height:18px;margin:0">' + texto + '</label>'; };
  lugar.innerHTML = '<div style="padding:10px 14px;font:14px/1.3 system-ui,sans-serif;display:grid;gap:7px"><label style="display:grid;gap:4px"><span>Visual</span><select name="visual" style="font:inherit;padding:6px 4px;width:100%">' +
    Object.keys(VISUAIS).map(function (k) { return '<option value="' + k + '">' + VISUAIS[k].nome + '</option>'; }).join("") + '</select></label>' +
    marca("esqueleto", "Esqueleto por cima") + marca("cenario", "Cenário") + marca("sozinho", "Passear sozinho") + '</div>';
  lugar.querySelectorAll("[name]").forEach(function (c) {
    if (c.type === "checkbox") c.checked = opcoes[c.name]; else c.value = opcoes[c.name];
    c.addEventListener("input", function () {
      opcoes[c.name] = c.type === "checkbox" ? c.checked : c.value; if (c.name === "visual") guardados = {};
      try { localStorage.setItem("robo:ajustes", JSON.stringify(opcoes)); } catch (e) {}
    });
    c.addEventListener("change", function () { c.blur(); });     // devolve o teclado ao robô
  });
}
let encerrar = palco.remove;
if (window.widget && !window.widget._astrVazia && document.getElementById("viewport")) {
  if (exist("Opções")) remove("Opções");
  window.approboopcoes = function (id) { montarOpcoes(document.getElementById(id)); };
  let botao = document.createElement("button"); botao.type = "button"; botao.textContent = "Opções";
  botao.style.cssText = "position:absolute;top:12px;right:12px;z-index:1;padding:9px 16px;font:600 13px system-ui,sans-serif;background:var(--win-bg,#fff);color:var(--text,#1c1c22);border:1px solid var(--win-border,#c9cbd6);border-radius:8px;cursor:pointer";
  ["pointerdown", "mousedown", "touchstart"].forEach(function (t) { botao.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
  botao.addEventListener("click", function () { botao.blur(); if (exist("Opções")) { remove("Opções"); return; } run("Opções", "approboopcoes", {}, 220, 240); widget("Opções", 220, 240, document.getElementById("viewport").clientWidth - 232, 58); });
  palco._el.appendChild(botao);
  palco.remove = function () { encerrar(); botao.remove(); if (exist("Opções")) remove("Opções"); };
} else {
  let q = document.createElement("details");
  q.style.cssText = "position:" + (palco._el === document.body ? "fixed" : "absolute") + ";top:10px;right:10px;z-index:3;background:#fff;color:#26282b;border:1px solid #26282b;color-scheme:light";
  q.innerHTML = '<summary style="padding:10px 14px;font:bold 14px system-ui,sans-serif;cursor:pointer">Opções</summary><div></div>';
  q.firstChild.addEventListener("click", function () { let s = this; setTimeout(function () { s.blur(); }, 0); });
  montarOpcoes(q.lastChild); palco._el.appendChild(q); palco.remove = function () { encerrar(); q.remove(); };
}
