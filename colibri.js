// COLIBRI: um helicóptero sobre um arquipélago armado. Feito com o Asteroids Engine, no estilo Vetorial com Texturas.
// Uma homenagem a Raid on Bungeling Bay (1984), o primeiro jogo de Will Wright, com regras, mapas e desenhos próprios.
//
// O helicóptero fica no centro da tela e aponta sempre para cima: é o mundo que gira e se desloca em volta dele.
// Não há radar nem setas. Para saber onde se está, é preciso parar: o mapa só aparece com o helicóptero quieto.

// ---- para experimentar ----
const HELICOPTEROS = 3;                   // quantos por partida
const VELOCIDADE = 4.4, VELOCIDADE_TURBO = 7.6;     // unidades por quadro, com W e com W + Shift. De ré, no máximo a primeira
const ARRANCA = 0.022, FREIA = 0.026;     // inércia: quanto da diferença de velocidade se vence a cada quadro
const GIRO = 0.034, PEGA_GIRO = 0.09;     // velocidade do giro, em radianos por quadro, e quanto ele demora a pegar
const DERRAPA = 0.055;                    // quanto a trajetória se alinha com o nariz a cada quadro. Menor: escorrega mais nas curvas
const ALCANCE_PARADO = 600, ALCANCE_NORMAL = 245, ALCANCE_TURBO = 125;      // da metralhadora: quanto mais inclinado para a frente, mais curto. Parado ou de ré, é o longo
const BALAS = 4200, TIROS = 1.5, DANO = 0.6;     // munição; tiros de cada cano por quadro (1,5: ora um, ora dois), e o estrago de cada um
const LEQUE = [[0, 9], [1, 7], [1.5, 36]];           // parado, na velocidade normal e na máxima: para onde os canos apontam (0, o mesmo ponto; 1, paralelos; mais, abertos) e quanto os tiros se espalham no fim
const GUARDA = 640;                       // o alcance da defesa do porta-aviões
const MISSEIS = 48, RECARGA = 210;    // munição, e quadros entre duas baterias de quatro mísseis
const ALCANCE_MISSIL = 950, FORCA_MISSIL = 50;      // a que distância acha um alvo, e o raio da explosão
const ALCANCE_SOLDADO = 185;              // menos que o helicóptero devagar, mais que ele em velocidade máxima
const CIVIS_AVIOES = 6, CIVIS_MISSEIS = 16;         // construções civis destruídas até virem aviões, e até eles trazerem mísseis
const ZOOM_PERTO = 760, ZOOM_LONGE = 1330;          // quantas unidades do mundo cabem na altura da tela, com inimigos por perto e sem
const LADEIRA = 0.17;                     // quanto o alto dos prédios se inclina para fora do centro da tela: o volume da cidade

// ---- temas. Uma cor null não é pintada: a página, ou o Canvas, aparece entre as linhas ----
const PRETO = "#141517", COR = {};
const TEMAS = {
  riverraid: { nome: "River Raid", tiro: "#ffffff", mar: "#2730bd", brilho: "#ffffff", grama: "#6a9e41", tinta: "#345417", costa: "#1c2a5c", mata: "#47752a", morro: "#74a84a", cidade: "#8c8f8e", rua: "#7b7e7d", quadra: "#979a99", praca: "#7da858", tintaRua: "#e4e5e4", tintaCidade: "#4b4e50", predio: "#e6e7e6", lado1: "#c3c5c4", lado2: "#a6a9a8", casa: "#bdbfbe", casa1: "#a9acab", casa2: "#9a9d9c", base: "#777a66", militar: "#cbc9a4", militar1: "#a5a37f", militar2: "#8b8968", ruina: "#55575a",
    sombra: "rgba(14,20,10,0.40)", eu: ["#ffffff", "#c9ccd6", "#8f94a6", "#20232b"], mal: ["#16171a", "#33363c", "#4d5159", "#e04a38"], destaque: "#ffd21f", perigo: "#e0301e", nuvem: "#ffffff", nuvemForte: 0.42, nuvemSombra: 0.14, veu: "rgba(14,20,84,0.62)", mapa: "#ffffff" },
  militar: { nome: "Military", tiro: "#141517", mar: null, brilho: "#000000", grama: null, tinta: "#3b4f1e", costa: "#3b4f1e", mata: "#8f9e6e", morro: null, cidade: "#c3d2aa", rua: "#b3c497", quadra: "#cfdbba", praca: "#b0c48f", tintaRua: "#f6f8f0", tintaCidade: "#4c5c33", predio: "#f6f8f0", lado1: "#dde5cd", lado2: "#bccaa2", casa: "#dfe7d0", casa1: "#cdd9b8", casa2: "#b1c194", base: "#a9b98c", militar: "#8f9e6e", militar1: "#77865a", militar2: "#606d47", ruina: "#6f7a5b",
    sombra: "rgba(40,50,20,0.27)", eu: ["#141517", "#3a3d42", "#5b5f66", "#dfe7d0"], mal: ["#a3271a", "#c4503f", "#7d1c12", "#ffffff"], destaque: "#d97e00", perigo: "#cf2f1e", nuvem: "#77805f", nuvemForte: 0.36, nuvemSombra: 0.08, veu: "rgba(246,248,240,0.78)", mapa: "#2f3f17",
    noEscuro: { tiro: "#ffffff", brilho: "#ffffff", tinta: "#a9bb88", costa: "#a9bb88", eu: ["#ffffff", "#c9ccd6", "#8f94a6", "#20232b"], sombra: "rgba(0,0,0,0.4)", nuvem: "#dfe7d0", nuvemForte: 0.26, veu: "rgba(20,24,14,0.8)", mapa: "#dfe7d0" } },
  texturas: { nome: "Só texturas", tiro: "#141517", mar: null, brilho: "#26282b", grama: null, tinta: "#26282b", costa: "#26282b", mata: null, morro: null, cidade: null, rua: null, quadra: null, praca: null, tintaRua: "#26282b", tintaCidade: "#26282b", predio: null, lado1: null, lado2: null, casa: null, casa1: null, casa2: null, base: null, militar: null, militar1: null, militar2: null, ruina: null,
    tramaSombra: "rgba(38,40,43,0.42)", eu: ["#141517", "#3a3d42", "#5b5f66", "#f7f8fa"], mal: ["#c22c1c", "#dd6153", "#8f1e12", "#ffffff"], destaque: "#e07f00", perigo: "#cf2f1e", nuvem: "#7d7f88", nuvemForte: 0.36, nuvemSombra: 0.08, veu: "rgba(250,250,252,0.78)", mapa: "#26282b",
    noEscuro: { tiro: "#ffffff", brilho: "#ffffff", tinta: "#d9dae0", costa: "#d9dae0", tintaRua: "#d9dae0", tintaCidade: "#d9dae0", eu: ["#ffffff", "#c9ccd6", "#8f94a6", "#20232b"], tramaSombra: "rgba(217,218,224,0.34)", nuvem: "#ffffff", nuvemForte: 0.24, veu: "rgba(16,17,21,0.8)", mapa: "#e6e7ec" } }
};
const DIFICULDADES = { facil: ["Fácil", 0.6], normal: ["Normal", 1], dificil: ["Difícil", 1.5] };
let opcoes = { som: true, tema: "militar", dificuldade: "normal", nuvens: true }, recorde = 0, paginaEscura = false;
const PADRAO = 2;                         // mude este número ao trocar o tema inicial: quem já jogou também passa a começar por ele, uma vez
try { let a = JSON.parse(localStorage.getItem("colibri:ajustes")) || {}; if (a.padrao !== PADRAO) delete a.tema; Object.assign(opcoes, a, { padrao: PADRAO }); recorde = +localStorage.getItem("colibri:recorde") || 0; } catch (e) {}
if (!TEMAS[opcoes.tema]) opcoes.tema = "militar"; if (!DIFICULDADES[opcoes.dificuldade]) opcoes.dificuldade = "normal";
function guardar() { try { localStorage.setItem("colibri:ajustes", JSON.stringify(opcoes)); localStorage.setItem("colibri:recorde", recorde); } catch (e) {} }
function aplicarCores() { let t = TEMAS[opcoes.tema]; Object.assign(COR, { noEscuro: null, tramaSombra: null }, t, paginaEscura && t.noEscuro); COR.tramaSombra && (COR.sombra = riscado(COR.tramaSombra)); ladrilhos.clear(); }
function riscado(cor) {                   // uma sombra feita de riscos em diagonal, em vez de um tom: assim, nem ela é uma superfície
  let v = document.createElement("canvas"), c = v.getContext("2d"); v.width = v.height = 32; c.strokeStyle = cor; c.lineWidth = 6; c.beginPath(); for (let i = -1; i < 2; i++) { c.moveTo(i * 32 - 8, 40); c.lineTo(i * 32 + 40, -8); } c.stroke(); let p = c.createPattern(v, "repeat"); p.setTransform(new DOMMatrix([0.17, 0, 0, 0.17, 0, 0])); return p;
}

// ---- contas de uso geral ----
const PI2 = Math.PI * 2;
function entre(a, b) { return a + Math.random() * (b - a); }
function limite(v, a, b) { return Math.max(a, Math.min(b, v)); }
function volta(a) { a = (a + Math.PI) % PI2; return a < 0 ? a + Math.PI : a - Math.PI; }        // o mesmo ângulo, entre -180 e 180 graus
function rumoDe(a, b) { return Math.atan2(b.x - a.x, a.y - b.y); }         // a direção de a até b. Neste jogo, 0 é o norte, e o ângulo cresce no sentido do relógio
function longeDe(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function girar(o, alvo, passo) { let d = volta(alvo - o.r), g = limite(d, -passo, passo); o.r = volta(o.r + g); return g; }
function dado(n) { n = n >>> 0; return function () { n = (n + 0x6D2B79F5) >>> 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }      // sorteio que se repete: a mesma semente, o mesmo mapa
function poli(cam, p) { cam.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) cam.lineTo(p[i][0], p[i][1]); cam.closePath(); return cam; }
function dentroDe(p, x, y) { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; }
function ruido(x, y, s) { let f = function (i, j) { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s + semente, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (f(i, j) * (1 - u) + f(i + 1, j) * u) * (1 - v) + (f(i, j + 1) * (1 - u) + f(i + 1, j + 1) * u) * v; }

// ======================================================================== O ARQUIPÉLAGO
// Tudo é sorteado a partir de "semente". Uma ilha é um polígono; a cidade é uma malha de quarteirões dentro dele, com o
// seu próprio ângulo; e cada quarteirão vira prédios, casas, praça, quadra, estacionamento ou parte de uma base militar.
const MEIO_X = 5600, MEIO_Y = 4300, CEL = 400;      // metade do mundo; e o lado das células em que ele se divide
const SOL = [0.42, 0.9];                  // para onde vão as sombras. É fixo no mundo: na tela, a sombra gira, e serve de bússola
const ILHAS = [      // x, y, meia largura, meia altura, bases inimigas, bases amigas, tamanho da cidade
  [-2900, -2100, 1500, 960, 2, 0, 0.8], [250, -2700, 520, 400, 0, 1, 0], [3300, -2500, 1120, 860, 1, 0, 0.78], [-4450, 350, 580, 470, 0, 1, 0.55],
  [500, 150, 1000, 740, 1, 0, 0.78], [4300, 500, 700, 800, 0, 1, 0.6], [-2700, 2500, 1500, 840, 2, 0, 0.78], [450, 3000, 740, 500, 1, 0, 0.8], [3250, 2850, 1300, 1040, 1, 1, 0.76]
];
let semente = 1, ilhas = [], bases = [], amigas = [], obras = [], porta = null, celulas = {}, ladrilhos = new Map();
function celula(x, y) { let k = Math.floor(x / CEL) + "," + Math.floor(y / CEL); return celulas[k] || (celulas[k] = { obras: [], chao: [] }); }
function noLugar(a, x, y) { let c = Math.cos(a.ang), s = Math.sin(a.ang); return [a.x + x * c - y * s, a.y + x * s + y * c]; }       // do sistema da cidade para o do mundo
function quina(a, x, y, w, h) { return [noLugar(a, x, y), noLugar(a, x + w, y), noLugar(a, x + w, y + h), noLugar(a, x, y + h)]; }

function costa(r, rx, ry, n, recorte, quadrado) {   // um contorno facetado em volta do (0, 0)
  let p = [], f1 = r() * 7, f2 = r() * 7, f3 = r() * 7;
  for (let i = 0; i < n; i++) { let a = i / n * PI2, c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), quadrado) + Math.pow(Math.abs(s), quadrado), -1 / quadrado); q *= 0.86 + 0.1 * Math.sin(a * 2 + f1) + 0.07 * Math.sin(a * 3 + f2) + 0.04 * Math.sin(a * 7 + f3) + (r() - 0.5) * recorte; p.push([c * q * rx, s * q * ry]); }
  return p;
}
function praiaDe(p, r) {                  // a costa em pontos próximos, cada um com a direção do mar: é por aí que a água vai e volta
  let q = [], area = 0; p.forEach(function (a, i) { let b = p[(i + 1) % p.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 13)); area += a[0] * b[1] - b[0] * a[1]; for (let k = 0; k < n; k++) q.push({ x: a[0] + (b[0] - a[0]) * k / n, y: a[1] + (b[1] - a[1]) * k / n }); });
  let n = q.length, lado = area > 0 ? 1 : -1, f1 = r() * 7, f2 = r() * 7, v1 = Math.round(n / 34), v2 = Math.round(n / 13); q.forEach(function (o, i) { let a = q[(i + n - 2) % n], b = q[(i + 2) % n], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, g = i / n * PI2; o.nx = (b.y - a.y) / d * lado; o.ny = -(b.x - a.x) / d * lado; o.fase = Math.sin(g * v1 + f1) * 1.7 + Math.sin(g * v2 + f2) * 0.6; o.luz = r(); o.ritmo = 0.006 + r() * 0.012; o.fora = 2 + r() * 13; });
  for (let i = 0; i < n;) { let c = Math.min(n - i, 4 + Math.floor(r() * 10)), t = { fase: r() * PI2, ritmo: 0.006 + r() * 0.011, outra: r() * PI2 }; for (let k = 0; k < c; k++) { q[i + k].trecho = t; q[i + k].ponta = Math.min(1, (Math.min(k, c - 1 - k) + 0.6) / 2.2); } i += c; }      // a espuma se divide em trechos, que somem e voltam cada um no seu tempo
  return q;
}
// uma obra é qualquer coisa construída: um retângulo com altura (0 a 1), que tem sombra, lados e telhado
function obra(cid, x, y, w, h, alt, tipo, vida, base) {
  let p = quina(cid, x, y, w, h), o = { x: 0, y: 0, w: w, h: h, ang: cid.ang, alt: alt, tipo: tipo, vida: vida, total: vida, base: base || null, p: p, raio: Math.hypot(w, h) / 2, n: obras.length };
  o.x = (p[0][0] + p[2][0]) / 2; o.y = (p[0][1] + p[2][1]) / 2; let dx = SOL[0] * alt * 78, dy = SOL[1] * alt * 78, s = o.sombra = new Path2D();
  for (let i = -1; i < 5; i++) {          // a sombra: a planta, a planta deslocada e o que há entre as duas, todas no mesmo sentido
    let q = i < 0 ? p : i > 3 ? p.map(function (v) { return [v[0] + dx, v[1] + dy]; }) : [p[i], p[(i + 1) % 4], [p[(i + 1) % 4][0] + dx, p[(i + 1) % 4][1] + dy], [p[i][0] + dx, p[i][1] + dy]];
    let area = 0; q.forEach(function (v, j) { let u = q[(j + 1) % 4]; area += v[0] * u[1] - u[0] * v[1]; }); poli(s, area < 0 ? q.slice().reverse() : q);
  }
  obras.push(o); celula(o.x, o.y).obras.push(o); if (base) base.obras.push(o); return o;
}
// o desenho do telhado, em volta do (0, 0). É a textura que diz o que a construção é
function telhado(o) {
  let t = new Path2D(), a = o.w / 2, b = o.h / 2, r = dado(o.n * 7 + 3), L = function (x, y, u, v) { t.moveTo(x, y); t.lineTo(u, v); };
  if (o.tipo === "casa") { if (o.w >= o.h) { L(-a, 0, a, 0); for (let x = -a + 3; x < a; x += 3.4) L(x, 0, x, b); } else { L(0, -b, 0, b); for (let y = -b + 3; y < b; y += 3.4) L(0, y, a, y); } }      // telhas de um lado só: o outro está no sol
  else if (o.tipo === "predio") { t.rect(-a + 3, -b + 3, o.w - 6, o.h - 6); let n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { let w = 6 + r() * 8, h = 6 + r() * 8, x = -a + 6 + r() * Math.max(1, o.w - w - 12), y = -b + 6 + r() * Math.max(1, o.h - h - 12); t.rect(x, y, w, h); if (r() < 0.5) for (let k = 2; k < w; k += 2.5) L(x + k, y, x + k, y + h); } }
  else if (o.tipo === "hangar") { for (let y = -b + 5; y < b; y += 5) L(-a, y, a, y); L(0, -b, 0, b); }
  else if (o.tipo === "tanque") { for (let i = 0; i <= 14; i++) { let g = i / 14 * PI2; t[i ? "lineTo" : "moveTo"](Math.cos(g) * a * 0.62, Math.sin(g) * a * 0.62); } L(-a * 0.62, 0, a * 0.62, 0); }
  else if (o.tipo === "quartel") { L(-a, -b, a, b); L(a, -b, -a, b); t.rect(-a * 0.35, -b * 0.35, a * 0.7, b * 0.7); }
  return t;
}
function planta(o) {                      // o contorno, em volta do (0, 0): o tanque é redondo (doze lados)
  let t = new Path2D(); if (o.tipo === "tanque") { let p = []; for (let i = 0; i < 12; i++) p.push([Math.cos(i / 12 * PI2) * o.w / 2, Math.sin(i / 12 * PI2) * o.w / 2]); return poli(t, p); } t.rect(-o.w / 2, -o.h / 2, o.w, o.h); return t;
}

function criarMundo(n) {
  semente = n; ilhas = []; bases = []; amigas = []; obras = []; celulas = {}; ladrilhos.clear(); soldados = []; canhoes = [];
  let r = dado(n), fx = r() < 0.5 ? -1 : 1, fy = r() < 0.5 ? -1 : 1;       // o mapa pode nascer espelhado
  ILHAS.forEach(function (d) {
    let I = { x: d[0] * fx + (r() - 0.5) * 160, y: d[1] * fy + (r() - 0.5) * 160, rx: d[2], ry: d[3], lagos: [], morros: [], quadras: [], ang: 0 }, longe = function (p, k) { return p.map(function (v) { return [I.x + v[0] * k, I.y + v[1] * k]; }); };
    let c = costa(r, I.rx, I.ry, Math.round(34 + I.rx / 28), 0.075, 2.7); I.costa = longe(c, 1); I.raso = [longe(c, 1.05), longe(c, 1.11)]; I.dentro = longe(c, 0.9); I.caminho = poli(new Path2D(), I.costa); I.praia = praiaDe(I.costa, r); ilhas.push(I);
    I.cidade = { x: I.x + (r() - 0.5) * I.rx * 0.2, y: I.y + (r() - 0.5) * I.ry * 0.16, ang: (Math.floor(r() * 5) - 2) * 0.17 }; if (d[6]) fazerCidade(I, d, r);
    let livre = function (x, y, raio) { for (let i = 0; i < 12; i++) { let a = i / 12 * PI2, u = x + Math.cos(a) * raio, v = y + Math.sin(a) * raio; if (!dentroDe(I.dentro, u, v) || quadraEm(I, u, v, 34)) return false; } return !quadraEm(I, x, y, 34) && !I.lagos.concat(I.morros).some(function (m) { return Math.hypot(m.x - x, m.y - y) < m.raio + raio; }); };
    let achar = function (raio) { for (let i = 0; i < 400; i++) { let x = I.x + (r() * 2 - 1) * I.rx, y = I.y + (r() * 2 - 1) * I.ry; if (livre(x, y, raio)) return [x, y]; } return null; };
    for (let i = 0; i < d[5]; i++) { let afastada = function (raio, d) { for (let n = 0; n < 6; n++) { let q = achar(raio); if (q && !bases.some(function (b) { return Math.hypot(b.x - q[0], b.y - q[1]) < d; })) return q; } return null; }, q = afastada(120, 700) || afastada(95, 620) || afastada(95, 480) || achar(80); if (!q) continue; let A = { x: q[0], y: q[1], raio: 84, amiga: true, nome: ["ALFA", "BRAVO", "DELTA", "ECO"][amigas.length % 4] }; amigas.push(A); I.morros.push({ x: A.x, y: A.y, raio: 100, base: true }); }
    for (let i = 0; i < I.rx * I.ry / 260000; i++) { let raio = 55 + r() * 90, q = achar(raio); if (!q) continue; let lago = r() < 0.38, m = { x: q[0], y: q[1], raio: raio, p: costa(r, raio, raio, 12 + Math.floor(raio / 9), 0.2, 2.2).map(function (v) { return [q[0] + v[0], q[1] + v[1]]; }) }; m.caminho = poli(new Path2D(), m.p); if (!lago) m.curva = poli(new Path2D(), m.p.map(function (v) { return [m.x + (v[0] - m.x) * 0.6, m.y + (v[1] - m.y) * 0.6]; })); (lago ? I.lagos : I.morros).push(m); }
    I.morros = I.morros.filter(function (m) { return !m.base; });
  });
  porta = { x: -1550 * fx, y: 760 * fy, r: 0.32 * fx, raio: 120, amiga: true, nome: "PORTA-AVIÕES" }; amigas.unshift(porta);
}
// As ruas são o que sobra entre os quarteirões. Colunas e linhas têm larguras sorteadas; onde quatro cantos cabem na ilha, há quarteirão
const RUA = 30;
function fazerCidade(I, d, r) {
  let C = I.cidade, col = [], lin = [], quer = d[4], rx = I.rx * d[6], ry = I.ry * d[6];
  for (let x = -rx; x < rx;) { let w = 92 + Math.floor(r() * 5) * 16; col.push([x, w]); x += w + RUA; } for (let y = -ry; y < ry;) { let h = 84 + Math.floor(r() * 4) * 16; lin.push([y, h]); y += h + RUA; }
  let G = col.map(function (c, i) { return lin.map(function (l, j) {
    let x = c[0], y = l[0], w = c[1], h = l[1], e = Math.hypot((x + w / 2) / rx, (y + h / 2) / ry) + (r() - 0.5) * 0.3; if (e > 1.02) return null;
    return quina(C, x - 26, y - 26, w + 52, h + 52).every(function (p) { return dentroDe(I.dentro, p[0], p[1]); }) ? { x: x, y: y, w: w, h: h, i: i, j: j, meio: e } : null; }); });
  let ha = function (i, j) { return G[i] && G[i][j] && !G[i][j].usada; };
  for (let k = 0; k < quer; k++) {        // cada base militar toma quatro ou mais quarteirões vizinhos, com as ruas entre eles
    let op = []; G.forEach(function (c, i) { c.forEach(function (q, j) { for (let a = 2; a <= 3; a++) for (let b = 2; b <= 3; b++) { let ok = true; for (let u = 0; u < a; u++) for (let v = 0; v < b; v++) ok = ok && ha(i + u, j + v); if (ok) { let f = G[i + a - 1][j + b - 1], w = f.x + f.w - q.x, h = f.y + f.h - q.y; if (w > 270 && w < 430 && h > 250 && h < 400) op.push([i, j, a, b, w, h]); } } }); });
    op = op.filter(function (o) { let c = noLugar(C, G[o[0]][o[1]].x + o[4] / 2, G[o[0]][o[1]].y + o[5] / 2); return !bases.some(function (b) { return Math.hypot(b.x - c[0], b.y - c[1]) < 700; }); });
    let o = op[Math.floor(r() * op.length)]; if (!o) continue; let q = G[o[0]][o[1]], Q = { x: q.x, y: q.y, w: o[4], h: o[5], tipo: "base" };
    for (let u = 0; u < o[2]; u++) for (let v = 0; v < o[3]; v++) G[o[0] + u][o[1] + v].usada = true; I.quadras.push(Q); fazerBase(I, Q, r);
  }
  let escondidos = 0;
  G.forEach(function (c, i) { c.forEach(function (q, j) {
    if (!q || q.usada) return; I.quadras.push(q); q.leste = !!(G[i + 1] && G[i + 1][j]); q.sul = !!(G[i][j + 1]); let s = r(), centro = q.meio < 0.55;
    q.tipo = s < 0.1 ? "praca" : s < 0.15 ? "quadra" : s < 0.2 ? "vagas" : (centro ? s < 0.86 : s < 0.38) ? "predios" : "casas";
    if (q.tipo === "predios") { let m = r() < 0.5 ? 1 : 2, k = r() < 0.6 ? 2 : 1, w = (q.w - 12 - (m - 1) * 12) / m, h = (q.h - 12 - (k - 1) * 12) / k; for (let a = 0; a < m; a++) for (let b = 0; b < k; b++) { let e = 4 + r() * 8; obra(C, q.x + 6 + a * (w + 12) + e / 2, q.y + 6 + b * (h + 12) + e / 2, w - e, h - e, 0.38 + r() * (centro ? 0.62 : 0.25), "predio", 9); } }
    if (q.tipo === "casas") { let m = Math.max(2, Math.round(q.w / 42)), k = Math.max(2, Math.round(q.h / 44)), w = q.w / m, h = q.h / k; for (let a = 0; a < m; a++) for (let b = 0; b < k; b++) { if (r() < 0.12) continue; let u = 22 + r() * (w - 30), v = 20 + r() * (h - 28); obra(C, q.x + a * w + (w - u) / 2, q.y + b * h + (h - v) / 2, u, v, 0.1 + r() * 0.05, "casa", 3); } }
    if (r() < 0.035 * d[4] + 0.02 && escondidos < 3 + d[4]) { escondidos++; let p = noLugar(C, q.x + r() * q.w, q.y + q.h + RUA / 2); novoSoldado(p[0], p[1], null, r() < 0.35, C.ang); }      // um inimigo escondido no meio da rua
  }); });
}
function fazerBase(I, Q, r) {             // muros baixos, um portão, o pátio de pouso marcado e as construções em volta
  let C = I.cidade, m = noLugar(C, Q.x + Q.w / 2, Q.y + Q.h / 2), B = { x: m[0], y: m[1], ang: C.ang, w: Q.w, h: Q.h, obras: [], viva: true, raio: Math.hypot(Q.w, Q.h) / 2, n: bases.length + 1 }; bases.push(B); Q.B = B;
  let muro = function (x, y, w, h) { let n = Math.ceil(Math.max(w, h) / 60); for (let i = 0; i < n; i++) obra(C, w > h ? x + w / n * i : x, w > h ? y : y + h / n * i, w > h ? w / n : w, w > h ? h : h / n, 0.07, "muro", 5); };
  muro(Q.x, Q.y, Q.w, 6); muro(Q.x, Q.y + Q.h - 6, Q.w / 2 - 26, 6); muro(Q.x + Q.w / 2 + 26, Q.y + Q.h - 6, Q.w / 2 - 26, 6); muro(Q.x, Q.y + 6, 6, Q.h - 12); muro(Q.x + Q.w - 6, Q.y + 6, 6, Q.h - 12);
  let lado = r() < 0.5 ? 0 : 1, px = lado ? Q.w - 72 : 72, py = 72 + r() * (Q.h - 144), p = noLugar(C, Q.x + px, Q.y + py), postas = [[px - 52, py - 52, 104, 104]]; B.pouso = { x: p[0], y: p[1] }; Q.pouso = [Q.x + px, Q.y + py];
  let tipos = ["hangar", "hangar", "quartel", "quartel", "tanque", "tanque", "tanque", "quartel", "hangar", "quartel"], medida = { hangar: [74, 46, 0.3, 12], quartel: [44, 36, 0.24, 9], tanque: [34, 34, 0.26, 7] };
  for (let i = 0, t = 0; i < 4000 && t < Math.min(tipos.length, Math.round(Q.w * Q.h / 11500)); i++) {
    let M = medida[tipos[t]], vira = r() < 0.5, w = vira ? M[1] : M[0], h = vira ? M[0] : M[1], x = 16 + r() * (Q.w - w - 32), y = 16 + r() * (Q.h - h - 32); if (y + h > Q.h - 44 && Math.abs(x + w / 2 - Q.w / 2) < 50) continue;
    if (postas.some(function (q) { return x < q[0] + q[2] + 13 && q[0] < x + w + 13 && y < q[1] + q[3] + 13 && q[1] < y + h + 13; })) continue; postas.push([x, y, w, h]); obra(C, Q.x + x, Q.y + y, w, h, M[2], tipos[t], M[3], B); t++;
  }
  B.total = B.obras.length; let vago = function () { for (let i = 0; i < 200; i++) { let x = 20 + r() * (Q.w - 40), y = 20 + r() * (Q.h - 40); if (!postas.some(function (q) { return x > q[0] - 11 && x < q[0] + q[2] + 11 && y > q[1] - 11 && y < q[1] + q[3] + 11; })) return noLugar(C, Q.x + x, Q.y + y); } return m; };
  B.antiaerea = B.n % 3 === 0; if (B.antiaerea) { let v = vago(); canhoes.push({ x: v[0], y: v[1], r: r() * 6, vida: 16, recarga: 200, base: B, tam: 17, bate: 0 }); }
  for (let i = 0; i < 4 + Math.floor(r() * 3); i++) { let v = vago(); novoSoldado(v[0], v[1], B, i === 0 || r() < 0.12, C.ang); }
}
function quadraEm(I, x, y, folga) { let C = I.cidade, dx = x - C.x, dy = y - C.y, c = Math.cos(C.ang), s = Math.sin(C.ang), u = dx * c + dy * s, v = dy * c - dx * s; return I.quadras.find(function (q) { return u > q.x - folga && u < q.x + q.w + folga && v > q.y - folga && v < q.y + q.h + folga; }); }
function chaoEm(x, y) {                   // o que há embaixo: "agua", "grama" ou "cidade"
  if (longeDe(porta, { x: x, y: y }) < 210) { let c = Math.cos(porta.r), s = Math.sin(porta.r), dx = x - porta.x, dy = y - porta.y; if (Math.abs(dx * c + dy * s) < 58 && Math.abs(dy * c - dx * s) < 205) return "cidade"; }
  for (let i = 0; i < ilhas.length; i++) { let I = ilhas[i]; if (Math.abs(x - I.x) > I.rx * 1.2 || Math.abs(y - I.y) > I.ry * 1.2 || !dentroDe(I.costa, x, y)) continue; if (quadraEm(I, x, y, RUA / 2)) return "cidade"; return I.lagos.some(function (l) { return dentroDe(l.p, x, y); }) ? "agua" : "grama"; }
  return "agua";
}
function obraEm(x, y, folga) {            // a construção que cobre o ponto
  let a = Math.floor(x / CEL), b = Math.floor(y / CEL);
  for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { let c = celulas[i + "," + j]; if (c) for (let k = 0; k < c.obras.length; k++) { let o = c.obras[k]; if (o.vida <= 0) continue; let dx = x - o.x, dy = y - o.y; if (dx * dx + dy * dy > (o.raio + folga) * (o.raio + folga)) continue; let q = Math.cos(o.ang), s = Math.sin(o.ang); if (Math.abs(dx * q + dy * s) < o.w / 2 + folga && Math.abs(dy * q - dx * s) < o.h / 2 + folga) return o; } }
  return null;
}

// ======================================================================== O CHÃO, EM LADRILHOS
// O chão não se desenha a cada quadro: cada célula do mundo é pintada uma vez, com as suas texturas, e depois só gira e
// desliza. Há duas nitidezes, para perto e para longe. Quando falta um ladrilho, usa-se o outro até ele ficar pronto.
function superficie(c, caminho, cor) { if (cor) { c.fillStyle = cor; c.fill(caminho); } else { c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000"; c.fill(caminho); c.globalCompositeOperation = "source-over"; } }       // sem cor, apaga o que está embaixo: a superfície fica transparente
function pintarLadrilho(i, j, res) {
  let cv = document.createElement("canvas"), n = Math.ceil(CEL * res) + 2, c, X = i * CEL, Y = j * CEL; cv.width = cv.height = n; c = cv.getContext("2d");
  let k = (n - 2) / CEL, fino = Math.max(0.9, 0.95 / k); c.setTransform(k, 0, 0, k, 1 - X * k, 1 - Y * k); c.lineCap = "butt"; c.lineJoin = "round";
  let risca = function (cam, cor, larg, alfa) { if (!cor) return; c.strokeStyle = cor; c.lineWidth = larg; c.globalAlpha = alfa; c.stroke(cam); c.globalAlpha = 1; };
  if (COR.mar) { c.fillStyle = COR.mar; c.fillRect(X - 5, Y - 5, CEL + 10, CEL + 10); }
  ilhas.forEach(function (I, q) {
    if (X > I.x + I.rx * 1.35 || X + CEL < I.x - I.rx * 1.35 || Y > I.y + I.ry * 1.35 || Y + CEL < I.y - I.ry * 1.35) return;
    let r = dado(semente + i * 7919 + j * 104729 + q), noTraco = function (cor, larg, alfa, traco, cam) { c.setLineDash(traco); risca(cam, cor, larg, alfa); c.setLineDash([]); };
    noTraco(COR.brilho, fino, 0.3, [26, 14, 5, 14], poli(new Path2D(), I.raso[0])); noTraco(COR.brilho, fino, 0.17, [12, 26], poli(new Path2D(), I.raso[1]));       // águas rasas
    superficie(c, I.caminho, COR.grama);
    // a grama: linhas de leste a oeste, com falhas; onde é areia, viram pontos; onde é mata, losangos com sombra
    c.save(); c.clip(I.caminho); let li = new Path2D(), sm = new Path2D(), ma = new Path2D();
    for (let y = Y + r() * 9; y < Y + CEL; y += 9 + 26 * Math.pow(r(), 1.5)) for (let x = X - r() * 60; x < X + CEL;) { let t = ruido(x / 210, y / 210, 21), w = 24 + 210 * r() * r(); if (t > 0.63) { for (let a = 0; a < w; a += 7 + r() * 11) { li.moveTo(x + a, y); li.lineTo(x + a + 1.6, y); } x += w; } else { if (t < 0.4) w = Math.min(w, 34); li.moveTo(x, y); li.lineTo(x + w, y); x += w + (t < 0.4 ? 34 : 6) + 40 * r() * r(); } }
    risca(li, COR.tinta, fino, 0.5);
    for (let a = 0; a < 210; a++) { let x = X + r() * CEL, y = Y + r() * CEL, s = 3 + r() * 5; if (ruido(x / 210, y / 210, 21) + (r() - 0.5) * 0.08 > 0.38) continue; [[sm, 3, 6], [ma, 0, 0]].forEach(function (v) { poli(v[0], [[x + v[1], y - s + v[2]], [x + s * 0.8 + v[1], y + v[2]], [x + v[1], y + s + v[2]], [x - s * 0.8 + v[1], y + v[2]]]); }); }
    c.fillStyle = COR.sombra; c.fill(sm); if (COR.mata) { c.fillStyle = COR.mata; c.fill(ma); } else risca(ma, COR.tinta, fino, 0.8); c.restore();
    I.lagos.forEach(function (l) { superficie(c, l.caminho, COR.mar); c.save(); c.clip(l.caminho); c.fillStyle = COR.sombra; let b = new Path2D(); b.rect(l.x - 400, l.y - 400, 800, 800); poli(b, l.p.map(function (v) { return [v[0] + 5, v[1] + 10]; })); c.fill(b, "evenodd"); c.restore(); risca(l.caminho, COR.costa, fino, 0.8); });      // a margem faz sombra na água
    I.morros.forEach(function (m) {
      c.save(); c.translate(11, 23); c.fillStyle = COR.sombra; c.fill(m.caminho); c.restore(); superficie(c, m.caminho, COR.morro); c.save(); c.clip(m.caminho); let t = new Path2D(), g = dado(m.x | 0); for (let y = m.y - m.raio; y < m.y + m.raio; y += 6.5) for (let x = m.x - m.raio * 1.2; x < m.x + m.raio * 1.2;) { let w = 14 + g() * 90; t.moveTo(x, y); t.lineTo(x + w, y); x += w + 4 + g() * 9; }
      risca(t, COR.tinta, fino, 0.45); superficie(c, m.curva, COR.morro); c.clip(m.curva); t = new Path2D(); for (let a = 0; a < m.raio * 0.6; a++) { let x = m.x + (g() - 0.5) * m.raio * 1.4, y = m.y + (g() - 0.5) * m.raio * 1.4; for (let b = 0; b < 3; b++) { t.moveTo(x + b * 3.5, y + 6); t.lineTo(x + b * 3.5 + 5, y); } } risca(t, COR.tinta, fino, 0.5); c.restore(); risca(m.caminho, COR.tinta, fino, 0.7); risca(m.curva, COR.tinta, fino, 0.7); });
    if (!COR.mar) risca(I.caminho, COR.costa, fino, 0.45);      // a beira do mar é desenhada a cada quadro, em "praias"
    pintarCidade(c, I, X, Y, fino, risca);
  });
  amigas.forEach(function (A) { if (A !== porta && Math.abs(A.x - X - CEL / 2) < CEL / 2 + 120 && Math.abs(A.y - Y - CEL / 2) < CEL / 2 + 120) pintarAmiga(c, A, fino, risca); });
  return cv;
}
function pintarCidade(c, I, X, Y, fino, risca) {
  let C = I.cidade, perto = I.quadras.filter(function (q) { let m = noLugar(C, q.x + q.w / 2, q.y + q.h / 2), f = Math.hypot(q.w, q.h) / 2 + 60; return m[0] > X - f && m[0] < X + CEL + f && m[1] > Y - f && m[1] < Y + CEL + f; }); if (!perto.length) return;
  c.save(); c.translate(C.x, C.y); c.rotate(C.ang); let chao = new Path2D(), traco = new Path2D(), faixas = new Path2D(), T = new Path2D(), pontos = new Path2D(), F = RUA / 2;
  perto.forEach(function (q) { chao.rect(q.x - RUA, q.y - RUA, q.w + RUA * 2, q.h + RUA * 2); }); superficie(c, chao, COR.rua);
  perto.forEach(function (q) {            // o meio das ruas é tracejado, e as esquinas têm faixas de pedestres
    if (q.tipo === "base") return; let x = q.x, y = q.y, w = q.w, h = q.h;
    if (q.leste) for (let a = 0; a < h; a += 15) { traco.moveTo(x + w + F, y + a); traco.lineTo(x + w + F, y + Math.min(h, a + 8)); } if (q.sul) for (let a = 0; a < w; a += 15) { traco.moveTo(x + a, y + h + F); traco.lineTo(x + Math.min(w, a + 8), y + h + F); }
    if (q.leste && q.sul) for (let a = 4; a < RUA - 2; a += 5) { faixas.moveTo(x + w + a, y + h - 9); faixas.lineTo(x + w + a, y + h - 1); faixas.moveTo(x + w - 9, y + h + a); faixas.lineTo(x + w - 1, y + h + a); }
  });
  risca(traco, COR.tintaRua, Math.max(1, fino), 0.6); risca(faixas, COR.tintaRua, 2, 0.5);
  perto.forEach(function (q) {
    let r = dado((q.x * 31 + q.y * 17) | 0), p = new Path2D(), L = function (a, b, u, v) { T.moveTo(q.x + a, q.y + b); T.lineTo(q.x + u, q.y + v); }; p.rect(q.x, q.y, q.w, q.h); superficie(c, p, q.tipo === "praca" ? COR.praca : q.tipo === "base" ? COR.base : COR.quadra); T.rect(q.x, q.y, q.w, q.h);
    if (q.tipo === "predios" || q.tipo === "casas") for (let a = 6; a < q.w; a += 9) for (let b = 6; b < q.h; b += 9) pontos.rect(q.x + a, q.y + b, 1.3, 1.3);      // o calçamento
    if (q.tipo === "praca") { let m = Math.min(q.w, q.h) / 2; L(0, 0, q.w / 2 - 16, q.h / 2 - 16); L(q.w, 0, q.w / 2 + 16, q.h / 2 - 16); L(0, q.h, q.w / 2 - 16, q.h / 2 + 16); L(q.w, q.h, q.w / 2 + 16, q.h / 2 + 16); [[16, 0], [9, 0.4]].forEach(function (z) { for (let a = 0; a <= 8; a++) T[a ? "lineTo" : "moveTo"](q.x + q.w / 2 + Math.cos(a / 8 * PI2 + z[1]) * z[0], q.y + q.h / 2 + Math.sin(a / 8 * PI2 + z[1]) * z[0]); });
      let s = new Path2D(), g = new Path2D(); for (let a = 0; a < 22; a++) { let x = q.x + 9 + r() * (q.w - 18), y = q.y + 9 + r() * (q.h - 18), e = 5 + r() * 3; if (Math.hypot(x - q.x - q.w / 2, y - q.y - q.h / 2) < 26) continue; poli(s, [[x + 4, y - e + 6], [x + e + 4, y + 6], [x + 4, y + e + 6], [x - e + 4, y + 6]]); poli(g, [[x, y - e], [x + e, y], [x, y + e], [x - e, y]]); } c.fillStyle = COR.sombra; c.fill(s); if (COR.mata) { c.fillStyle = COR.mata; c.fill(g); } else risca(g, COR.tinta, fino, 0.8); }
    if (q.tipo === "vagas") for (let b = 8; b + 24 < q.h; b += 40) { L(8, b, q.w - 8, b); for (let a = 8; a <= q.w - 8; a += 10) L(a, b, a, b + 20); }
    if (q.tipo === "quadra") { let a = 14, w = q.w - 28, h = q.h - 28; T.rect(q.x + a, q.y + a, w, h); L(q.w / 2, a, q.w / 2, q.h - a); T.rect(q.x + a, q.y + q.h / 2 - 14, 18, 28); T.rect(q.x + q.w - a - 18, q.y + q.h / 2 - 14, 18, 28); for (let b = 0; b <= 10; b++) T[b ? "lineTo" : "moveTo"](q.x + q.w / 2 + Math.cos(b / 10 * PI2) * 13, q.y + q.h / 2 + Math.sin(b / 10 * PI2) * 13); for (let b = a + 5; b < q.h - a; b += 5) { L(a, b, a + 5, b); L(q.w - a - 5, b, q.w - a, b); } }
    if (q.tipo === "base") {              // o pátio inimigo: listras em diagonal, e um quadrado de pouso com um X
      for (let a = -q.h; a < q.w; a += 11) { let u = Math.max(a, 0), v = Math.min(a + q.h, q.w); if (v > u) L(u, u - a, v, v - a); } let P = q.pouso, z = new Path2D(); z.rect(P[0] - 46, P[1] - 46, 92, 92); superficie(c, z, COR.base); c.fillStyle = COR.sombra; c.fill(z); q.z = z; }
  });
  risca(T, COR.tintaCidade, fino, 0.55); c.fillStyle = COR.tintaCidade; c.globalAlpha = 0.45; c.fill(pontos); c.globalAlpha = 1;
  perto.forEach(function (q) { if (q.tipo !== "base") return; let P = q.pouso, m = new Path2D(); superficie(c, q.z, COR.rua); m.rect(P[0] - 44, P[1] - 44, 88, 88); m.rect(P[0] - 36, P[1] - 36, 72, 72); risca(m, COR.tintaRua, 1.6, 0.9); m = new Path2D(); m.moveTo(P[0] - 20, P[1] - 20); m.lineTo(P[0] + 20, P[1] + 20); m.moveTo(P[0] + 20, P[1] - 20); m.lineTo(P[0] - 20, P[1] + 20); risca(m, COR.perigo, 6, 1); });
  c.restore();
}
function hexagono(x, y, r, g) { let p = []; for (let i = 0; i < 6; i++) p.push([x + Math.cos(i / 6 * PI2 + (g || 0)) * r, y + Math.sin(i / 6 * PI2 + (g || 0)) * r]); return p; }
function pintarAmiga(c, A, fino, risca) { // a base amiga é um hexágono, com um H no meio: nada tem de parecido com as inimigas
  c.save(); c.translate(6, 13); c.fillStyle = COR.sombra; c.fill(poli(new Path2D(), hexagono(A.x, A.y, A.raio))); c.restore(); let p = poli(new Path2D(), hexagono(A.x, A.y, A.raio)); superficie(c, p, COR.predio); let t = new Path2D(); c.save(); c.clip(p); for (let y = -A.raio; y < A.raio; y += 5) { t.moveTo(A.x - A.raio, A.y + y); t.lineTo(A.x + A.raio, A.y + y); } risca(t, COR.tintaCidade, fino, 0.3); c.restore();
  let m = poli(new Path2D(), hexagono(A.x, A.y, 50, 0.52)); superficie(c, m, COR.predio); risca(m, COR.destaque, 5, 1); risca(p, COR.tintaCidade, fino * 1.4, 1); marcaH(c, A.x, A.y, 18, COR.destaque); t = new Path2D(); for (let i = 0; i < 6; i++) { let a = i / 6 * PI2; t.moveTo(A.x + Math.cos(a) * 58, A.y + Math.sin(a) * 58); t.lineTo(A.x + Math.cos(a) * 76, A.y + Math.sin(a) * 76); } risca(t, COR.tintaCidade, 2, 0.8);
}
function marcaH(c, x, y, r, cor) { c.strokeStyle = cor; c.lineWidth = r * 0.34; c.beginPath(); c.moveTo(x - r * 0.6, y - r); c.lineTo(x - r * 0.6, y + r); c.moveTo(x + r * 0.6, y - r); c.lineTo(x + r * 0.6, y + r); c.moveTo(x - r * 0.6, y); c.lineTo(x + r * 0.6, y); c.stroke(); }

// ======================================================================== FIGURAS COM VOLUME
// Cada aparelho é um desenho vetorial com três medidas por ponto: x, y (o nariz aponta para -y) e z, a altura. Ele não é um
// modelo 3D de verdade: só se inclinam os pontos, e as faces, chapadas, mudam de forma. Na curva, um lado do corpo se abre e o
// outro some; ao acelerar, o nariz desce e o rotor vai para a frente. É isso que dá o volume.
function casco(est, dx) {                 // de seções [y, meia largura, meia largura em cima, z de baixo, z de cima] às faces: dois lados e o dorso
  let f = [], d = dx || 0; for (let i = 0; i + 1 < est.length; i++) { let a = est[i], b = est[i + 1]; f.push({ t: 1, p: [[d - a[1], a[0], a[3]], [d - a[2], a[0], a[4]], [d - b[2], b[0], b[4]], [d - b[1], b[0], b[3]]] }, { t: 2, p: [[d + a[2], a[0], a[4]], [d + a[1], a[0], a[3]], [d + b[1], b[0], b[3]], [d + b[2], b[0], b[4]]] }, { t: 0, p: [[d - a[2], a[0], a[4]], [d + a[2], a[0], a[4]], [d + b[2], b[0], b[4]], [d - b[2], b[0], b[4]]] }); } return f;
}
function espelhar(f) { return f.concat(f.map(function (q) { return { t: q.t, dupla: q.dupla, p: q.p.map(function (v) { return [-v[0], v[1], v[2]]; }) }; })); }
function montar(faces, rotores) { faces.forEach(function (f) { let a = 0, p = f.p; p.forEach(function (v, i) { let u = p[(i + 1) % p.length]; a += v[0] * u[1] - u[0] * v[1]; }); if (Math.abs(a) < 0.5) f.dupla = true; else if (a < 0) p.reverse(); }); return { faces: faces, rotores: rotores || [] }; }
const MODELOS = {
  eu: montar([].concat(espelhar([{ t: 1, p: [[6, -5, 3], [21, -2, 1], [21, 4, 1], [6, 5, 3]] }].concat(casco([[-23, 0.9, 0.5, -2, 0], [-3, 1.5, 0.9, -2, 1], [3, 1.5, 0.9, -2, 1]], 13)).concat(casco([[-13, 1.4, 0.8, -4, 0], [-10, 3.2, 1.8, -5, 1], [9, 3.2, 1.8, -5, 1]], 21))),
    casco([[-34, 1.6, 1, 0, 3], [-28, 5.4, 3, -1, 6], [-14, 8.2, 4.6, -2, 9], [4, 8.2, 5, -2, 11], [14, 5, 3, 0, 10], [20, 2.4, 1.4, 2, 9], [43, 1.5, 0.9, 5, 8]]), [{ t: 3, p: [[-2.6, -28, 6.2], [2.6, -28, 6.2], [4.3, -15, 9.2], [-4.3, -15, 9.2]] }], espelhar([{ t: 1, p: [[1.5, 35, 7], [11, 37.5, 7], [11, 42, 7], [1.5, 41, 7]] }]), [{ t: 2, dupla: true, p: [[0, 34, 8], [0, 43, 8], [0, 49, 20], [0, 43, 20]] }]), [{ y: -3, z: 17, r: 37, pas: 4, larg: 2.3, sentido: 1 }, { cauda: true, x: 2.5, y: 46, z: 17, r: 7 }]),
  aviao: montar([].concat(espelhar([{ t: 1, p: [[4, -8, 2], [36, 17, 0], [36, 24, 0], [4, 20, 2]] }, { t: 1, p: [[3.4, 21, 2], [16, 32, 2], [16, 37, 2], [3, 31, 2]] }]), casco([[-46, 0.8, 0.4, 0, 1], [-31, 3.6, 2, -1, 5], [-8, 5.6, 3.2, -1, 8], [20, 5.6, 3.2, -1, 6], [32, 3.8, 2.6, 0, 4]]), [{ t: 3, p: [[-1.9, -31, 5.2], [1.9, -31, 5.2], [2.6, -17, 7.2], [-2.6, -17, 7.2]] }], espelhar([{ t: 2, dupla: true, p: [[5, 14, 4], [5, 30, 4], [9, 35, 19], [9, 26, 19]] }]))),
  helicoptero: montar([].concat(espelhar([{ t: 1, p: [[6, 10, 3], [15, 13, 1], [15, 22, 1], [6, 22, 3]] }]), casco([[-37, 3, 2, 0, 6], [-30, 7.4, 4, -1, 9], [22, 7.4, 4, -1, 10], [34, 4, 2.5, 2, 13]]), [{ t: 3, p: [[-3.6, -31, 8.2], [3.6, -31, 8.2], [3.8, -24, 9.4], [-3.8, -24, 9.4]] }, { t: 2, p: [[-2.4, 6, 10.2], [2.4, 6, 10.2], [2.4, 18, 10.4], [-2.4, 18, 10.4]] }]), [{ y: -25, z: 14, r: 27, pas: 3, larg: 2.4, sentido: 1 }, { y: 25, z: 19, r: 27, pas: 3, larg: 2.4, sentido: -1 }]),
  drone: montar([{ t: 0, p: [[-1.4, 11, 7], [-9, 21, 3], [-20, 11, 0], [-1.4, -21, 5]] }, { t: 1, p: [[1.4, -21, 5], [20, 11, 0], [9, 21, 3], [1.4, 11, 7]] }]),
  missil: montar(casco([[-9, 0.4, 0.2, 0, 1], [-5, 1.9, 1, 0, 2], [7, 1.9, 1, 0, 2]]).concat([{ t: 1, p: [[-5, 8, 0], [-1.5, 3, 1], [1.5, 3, 1], [5, 8, 0]] }]))
};
function projetar(P, B) {                 // P: a inclinação { cp, sp, cr, sr }. Quem está mais alto fica um pouco maior
  let y = B[1] * P.cp - B[2] * P.sp, z = B[2] * P.cp + B[1] * P.sp, x = B[0] * P.cr + z * P.sr; z = z * P.cr - B[0] * P.sr; let k = 1 + z / 190; return [x * k, y * k, z];
}
function inclinado(frente, lado) { return { cp: Math.cos(frente), sp: Math.sin(frente), cr: Math.cos(lado), sr: Math.sin(lado) }; }
function desenharModelo(c, M, o, cores, esc) {      // o: { x, y, r, frente, lado, rotor }
  let P = inclinado(o.frente || 0, o.lado || 0); c.save(); c.translate(o.x, o.y); c.rotate(o.r); c.scale(esc, esc);
  M.faces.forEach(function (f) { let q = f.p.map(function (v) { return projetar(P, v); }), a = 0; for (let i = 0; i < q.length; i++) { let u = q[(i + 1) % q.length]; a += q[i][0] * u[1] - u[0] * q[i][1]; } if (!f.dupla && a <= 0) return; c.fillStyle = c.strokeStyle = cores[f.t]; c.lineWidth = 0.5; c.beginPath(); poli(c, q); c.fill(); c.stroke(); });
  M.rotores.forEach(function (R) {
    if (R.cauda) { let a = projetar(P, [R.x, R.y + Math.cos(o.rotor * 1.7) * R.r, R.z + Math.sin(o.rotor * 1.7) * R.r]), b = projetar(P, [R.x, R.y - Math.cos(o.rotor * 1.7) * R.r, R.z - Math.sin(o.rotor * 1.7) * R.r]); c.strokeStyle = cores[1]; c.lineWidth = 1.4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); return; }
    c.beginPath(); for (let i = 0; i < 20; i++) { let q = projetar(P, [Math.cos(i / 20 * PI2) * R.r, R.y + Math.sin(i / 20 * PI2) * R.r, R.z + 2]); c.lineTo(q[0], q[1]); } c.closePath(); c.fillStyle = cores[1]; c.globalAlpha = 0.1; c.fill(); c.globalAlpha = 1;
    for (let v = 1; v >= 0; v--) for (let i = 0; i < R.pas; i++) {      // as pás, e a posição de um instante atrás, mais fraca
      let a = R.sentido * (o.rotor - v * 0.22) + i / R.pas * PI2, s = Math.sin(a), k = Math.cos(a), l = R.larg / 2; c.beginPath(); poli(c, [[-s * l, k * l, 0], [k * R.r - s * l, s * R.r + k * l, 2.4], [k * R.r + s * l, s * R.r - k * l, 2.4], [s * l, -k * l, 0]].map(function (q) { return projetar(P, [q[0], R.y + q[1], R.z + q[2]]); })); c.fillStyle = cores[v ? 2 : 1]; c.globalAlpha = v ? 0.3 : 0.92; c.fill(); }
    c.globalAlpha = 1; let q = projetar(P, [0, R.y, R.z + 1]); c.fillStyle = cores[0]; quadrado(c, q[0], q[1], 3.4, o.rotor * R.sentido);
  });
  c.restore();
}
function sombraModelo(c, M, o, esc, alt) { // a mesma silhueta, inteira e de um tom só
  let P = inclinado(o.frente || 0, o.lado || 0); c.save(); c.translate(o.x + SOL[0] * alt * 74, o.y + SOL[1] * alt * 74); c.rotate(o.r); c.scale(esc * 0.94, esc * 0.94); c.beginPath(); M.faces.forEach(function (f) { if (!f.dupla) poli(c, f.p.map(function (v) { return projetar(P, v); })); });
  M.rotores.forEach(function (R) { if (!R.cauda) for (let i = 0; i < R.pas; i++) { let a = R.sentido * o.rotor + i / R.pas * PI2, s = Math.sin(a), k = Math.cos(a), l = R.larg / 2; poli(c, [[s * l, R.y - k * l, 0], [k * R.r + s * l, R.y + s * R.r - k * l, 0], [k * R.r - s * l, R.y + s * R.r + k * l, 0], [-s * l, R.y + k * l, 0]].map(function (q) { return projetar(P, [q[0], q[1], R.z]); })); } }); c.fill(); c.restore();
}
function quadrado(c, x, y, r, g) { c.beginPath(); for (let i = 0; i < 4; i++) c.lineTo(x + Math.cos(g + i * Math.PI / 2) * r, y + Math.sin(g + i * Math.PI / 2) * r); c.closePath(); c.fill(); }
function losango(c, x, y, r) { c.moveTo(x, y - r); c.lineTo(x + r * 0.78, y); c.lineTo(x, y + r); c.lineTo(x - r * 0.78, y); c.closePath(); }

// ======================================================================== O ESTADO DO JOGO
let mundo = newAstrObj(), foco = newAstrObj(), palco = null; mundo.materialState = "gaseous";
const noCanvas = !!document.getElementById("viewport");
let estado = "menu", tempo = 0, relogio = 0, pontos = 0, vidas = HELICOPTEROS, nivel = 1, civis = 0, zoom = 0, mapa = 0, mapaAberto = false, mapaDispensado = false, inimigoPerto = false, aproximar = false, avisos = [], tremor = 0;
let eu = {}, soldados = [], canhoes = [], avioes = [], drones = [], helis = [], misseis = [], tiros = [], balas = [], cacos = [], fumos = [], ondas = [], marcas = [], estouros = [], faltam = {};
function dureza() { return DIFICULDADES[opcoes.dificuldade][1]; }
function novoSoldado(x, y, base, foguete, ang) { soldados.push({ x: x, y: y, ox: x, oy: y, r: 0, base: base, foguete: foguete, ang: ang + (Math.floor(x) % 2) * Math.PI / 2, recarga: 40 + Math.floor(Math.abs(x + y) % 80), rajada: 0, fogo: 0, fase: Math.abs(x * 0.7) % 7 }); }
function nascer() {                       // um helicóptero novo, pousado no porta-aviões
  eu = { x: porta.x, y: porta.y, r: porta.r, vr: 0, v: 0, vx: 0, vy: 0, frente: 0, lado: 0, rotor: 0, gira: 0, alt: 0, vida: 100, balas: BALAS, misseis: MISSEIS, recarga: 0, pousado: porta, parado: 99, quieto: 0, bate: 0 }; let p = pontoPorta(0, 52); eu.x = p[0]; eu.y = p[1];
}
function pontoPorta(x, y) { let c = Math.cos(porta.r), s = Math.sin(porta.r); return [porta.x + x * c - y * s, porta.y + x * s + y * c]; }
function comecar(proximo) {
  if (proximo) nivel++; else { pontos = 0; vidas = HELICOPTEROS; nivel = 1; }
  if (proximo || estado !== "menu") { criarMundo(Math.floor(Math.random() * 1e6)); criarNuvens(); } civis = 0; avioes = []; drones = []; helis = []; misseis = []; tiros = []; balas = []; cacos = []; fumos = []; ondas = []; marcas = []; estouros = []; quedas = []; pedacos = []; bolas = [];
  faltam = { aviao: 60, drone: 2700, heli: 3300 }; mapaAberto = mapaDispensado = false; nascer(); estado = "jogo"; relogio = 0; tocar("comeca"); avisar(bases.length + " bases inimigas no arquipélago");
}
function avisar(t) { avisos.push({ t: 0, texto: t }); if (avisos.length > 3) avisos.shift(); }
// Q ou Tab: abre o mapa a qualquer momento, e fecha. Se ele se abriu sozinho, a tecla o dispensa até o helicóptero andar de novo
function trocarMapa() { if (estado !== "jogo") return; if (mapaVisivel()) { mapaAberto = false; mapaDispensado = true; } else { mapaAberto = true; mapaDispensado = false; } tocar("mapa"); }
function mapaVisivel() { return estado === "jogo" && (mapaAberto || !mapaDispensado && (eu.pousado ? eu.alt < 0.3 : eu.parado > 45 && !inimigoPerto)); }
function vivas() { return bases.filter(function (b) { return b.viva; }).length; }
function fator(s) { return limite(s / VELOCIDADE_TURBO, 0, 1); }

// ---- o voo ----
function pilotar() {
  if (estado === "caiu" || estado === "fim") { let q = quedas.find(function (q) { return q.tipo === "eu"; }); if (q) { eu.x += (q.x - eu.x) * 0.25; eu.y += (q.y - eu.y) * 0.25; relogio = Math.min(relogio, 1); } return; }      // abatido: a tela acompanha a queda, sem girar com ele
  let k = estado === "jogo" ? mundo.keyMatrix : {}, w = k.w || k.up, s = k.s || k.down, gira = (k.d || k.right ? 1 : 0) - (k.a || k.left ? 1 : 0), turbo = k.shift && w;
  if (eu.pousado) { if (w || s) { eu.pousado = null; eu.quieto = 0; tocar("decola"); } else reabastecer(); gira = 0; }
  eu.alt = limite(eu.alt + (eu.pousado ? -0.02 : 0.026), 0, 1); let quer = eu.alt < 0.65 ? 0 : w ? (turbo ? VELOCIDADE_TURBO : VELOCIDADE) : s ? -VELOCIDADE : 0;       // S freia e, depois, dá ré
  eu.v += (quer - eu.v) * (Math.abs(quer) > Math.abs(eu.v) ? ARRANCA : s ? FREIA * 2 : FREIA); if (!quer && Math.abs(eu.v) < 0.12) eu.v *= 0.9;
  eu.vr += (gira * GIRO * (1 - 0.3 * fator(eu.v)) - eu.vr) * PEGA_GIRO; eu.r = volta(eu.r + eu.vr);
  let q = Math.max(DERRAPA, 0.16 - Math.abs(eu.v) * 0.05); eu.vx += (Math.sin(eu.r) * eu.v - eu.vx) * q; eu.vy += (-Math.cos(eu.r) * eu.v - eu.vy) * q;       // a trajetória segue o nariz com atraso: nas curvas rápidas, ele derrapa
  eu.x += eu.vx; eu.y += eu.vy; [["x", MEIO_X + 900], ["y", MEIO_Y + 900]].forEach(function (e) { if (Math.abs(eu[e[0]]) > e[1]) eu[e[0]] += (Math.sign(eu[e[0]]) * e[1] - eu[e[0]]) * 0.06; });
  eu.vel = Math.hypot(eu.vx, eu.vy);
  // a inclinação: grande para a frente, conforme a velocidade e a força com que acelera; pequena para o lado, nas curvas
  eu.frente += ((eu.v / VELOCIDADE_TURBO * 0.56 + (quer - eu.v) / VELOCIDADE_TURBO * 0.4) * eu.alt - eu.frente) * 0.075; eu.lado += (eu.vr / GIRO * (0.15 + 0.32 * fator(eu.v)) - eu.lado) * 0.1;
  eu.gira += ((eu.pousado && eu.alt < 0.05 ? 0.12 : 0.58) - eu.gira) * 0.02; eu.rotor += eu.gira;
  let n = Math.max(0, eu.v) / VELOCIDADE; eu.alcance = n < 1 ? ALCANCE_PARADO + (ALCANCE_NORMAL - ALCANCE_PARADO) * n : ALCANCE_NORMAL + (ALCANCE_TURBO - ALCANCE_NORMAL) * Math.min(1, (eu.v - VELOCIDADE) / (VELOCIDADE_TURBO - VELOCIDADE));
  if (eu.vel < 0.4) eu.parado++; else if (eu.vel > 1.7) { eu.parado = 0; mapaDispensado = false; }      // dá para andar um pouco sem perder o mapa
  if (!eu.pousado && estado === "jogo") { let A = amigas.find(function (a) { return a === porta ? Math.hypot(eu.x - pontoPorta(0, 52)[0], eu.y - pontoPorta(0, 52)[1]) < 130 : longeDe(a, eu) < 62; }); if (A && eu.vel < 0.5 && !w && !s) { if (++eu.quieto > 24) { eu.pousado = A; tocar("pousa"); } } else eu.quieto = 0; }
  if (eu.recarga > 0) eu.recarga--; if (eu.bate > 0) eu.bate--;
  if (k.space && eu.alt > 0.6 && eu.balas > 0) metralhar();
  if (eu.vida < 35 && tempo % 6 === 0 && estado === "jogo") fumaca(eu.x + entre(-8, 8), eu.y + entre(-8, 8), entre(5, 9), 40);
}
function reabastecer() {                  // pousado: munição depressa, blindagem mais devagar
  if (eu.alt > 0.02) return; let falta = eu.balas < BALAS || eu.misseis < MISSEIS || eu.vida < 100; eu.balas = Math.min(BALAS, eu.balas + 36); if (tempo % 5 === 0) eu.misseis = Math.min(MISSEIS, eu.misseis + 1); eu.vida = Math.min(100, eu.vida + 0.28);
  if (falta && tempo % 9 === 0) tocar("carrega"); if (falta && eu.balas >= BALAS && eu.misseis >= MISSEIS && eu.vida >= 100) { avisar("pronto para decolar"); tocar("pronto"); }
}
function doNariz(x, y) { let c = Math.cos(eu.r), s = Math.sin(eu.r); return [eu.x + x * c - y * s, eu.y + x * s + y * c]; }

// ======================================================================== ARMAS
// A metralhadora: um enxame de linhas, dos dois canos até onde os tiros chegam. Indo para a frente, o nariz aponta para baixo e
// eles terminam no chão. Parado ou de ré, seguem no ar e vão longe: não tocam o chão, mas defendem de quem voa.
function boca(x) { return doNariz(x, -25 + eu.frente * 6); }
function metralhar() {
  let chao = eu.v > 0.8, pares = Math.floor(TIROS * (tempo + 1)) - Math.floor(TIROS * tempo); tocar("metralha"); eu.parado = 0; eu.balas = Math.max(0, eu.balas - pares * 2);
  // parado, os canos miram o mesmo ponto; na velocidade normal, atiram quase em paralelo; na máxima, abrem-se em leque
  let v = Math.max(0, eu.v), n = v < VELOCIDADE ? 0 : 1, k = limite(n ? (v - VELOCIDADE) / (VELOCIDADE_TURBO - VELOCIDADE) : v / VELOCIDADE, 0, 1), abre = LEQUE[n][0] + (LEQUE[n + 1][0] - LEQUE[n][0]) * k, solta = LEQUE[n][1] + (LEQUE[n + 1][1] - LEQUE[n][1]) * k, varia = 0.05 + (n ? 0.13 * k : 0);
  for (let i = 0; i < pares * 2; i++) {
    let x = i % 2 ? 13 : -13, p = boca(x), D = eu.alcance * entre(1 - varia, 1 + varia), g = entre(0, PI2), e = (Math.random() + Math.random()) / 2 * solta, alvo = doNariz(x * abre + Math.cos(g) * e, -25 - D + Math.sin(g) * e * 0.6), dx = alvo[0] - p[0], dy = alvo[1] - p[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, fim = atingir(p[0], p[1], ux, uy, L, chao);
    tiros.push({ x: x, fx: p[0] + ux * fim, fy: p[1] + uy * fim, t: 0, vida: 8 + Math.random() * 7 });
  }
  if (!eu.balas) avisar("metralhadora sem munição");
}
function atingir(x, y, ux, uy, L, chao) { // segue a linha do tiro e devolve onde ela termina
  let fim = L, quem = null, ver = function (a, folga) { let dx = a.x - x, dy = a.y - y, d = dx * ux + dy * uy; if (d > 0 && d < fim && Math.abs(dx * uy - dy * ux) < folga) { fim = d; quem = a; } };
  [avioes, drones, helis].forEach(function (g) { g.forEach(function (a) { ver(a, a.tam * 0.72); }); }); misseis.forEach(function (m) { if (!m.meu && m.t > 8) ver(m, 9); });
  if (quem) { let px = x + ux * fim, py = y + uy * fim; if (quem.lista) { quem.vida -= DANO; quem.bate = 4; if (Math.random() < 0.4) lascas(px, py, 2, COR.destaque); if (quem.vida <= 0) derrubar(quem); } else { misseis.splice(misseis.indexOf(quem), 1); explodir(px, py, 26, 0, false); pontos += 25; } return fim; }
  if (!chao) return L;
  for (let d = L * 0.55; d < L; d += 9) { let o = obraEm(x + ux * d, y + uy * d, 0); if (o && o.alt * 0.85 > 1 - d / L) { acertar(o, DANO); if (Math.random() < 0.5) lascas(x + ux * d, y + uy * d, 2, o.tipo === "casa" || o.tipo === "predio" ? COR.tintaCidade : COR.destaque); return d; } }      // quanto mais alta a construção, antes o tiro bate nela
  impacto(x + ux * L, y + uy * L); return L;
}
function alvos(de, raio) {                // tudo o que é inimigo, do mais perto ao mais longe
  let l = []; [avioes, drones, helis, soldados, canhoes].forEach(function (g) { g.forEach(function (a) { l.push(a); }); }); bases.forEach(function (b) { if (b.viva && longeDe(b, de) < raio + b.raio) b.obras.forEach(function (o) { if (o.vida > 0) l.push(o); }); });
  return l.map(function (a) { return [longeDe(a, de), a]; }).filter(function (v) { return v[0] < raio; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (v) { return v[1]; });
}
function vivo(a) { return a.morto ? false : a.total ? a.vida > 0 : true; }
function lancar() {
  if (estado !== "jogo" || eu.alt < 0.6 || eu.recarga > 0) return; if (eu.misseis <= 0) { avisar("sem mísseis: volte para reabastecer"); return; }
  let l = alvos(eu, ALCANCE_MISSIL), juntos = l.filter(function (a) { return longeDe(a, l[0]) < 150; }).slice(0, 4), n = Math.min(4, eu.misseis); eu.misseis -= n; eu.recarga = RECARGA; tocar("missil");      // vão para o mais próximo; se houver outros colados nele, dividem-se
  for (let i = 0; i < n; i++) { let lado = i % 2 ? 1 : -1, p = doNariz(21 * lado, i < 2 ? -8 : 4); misseis.push({ x: p[0], y: p[1], r: eu.r + lado * (i < 2 ? 0.22 : 0.5), v: 4 + Math.max(0, eu.v), top: 9.6, volta: 0.085, t: -Math.floor(i / 2) * 6, vida: 165, meu: true, alvo: juntos.length ? juntos[i % juntos.length] : null }); }
}
function missilInimigo(x, y, r, dano) { misseis.push({ x: x, y: y, r: r, v: 3, top: 6.9, volta: 0.052, t: 0, vida: 185, meu: false, alvo: eu, dano: dano }); tocar("missilDeles", x, y); }
function moverMisseis() {
  misseis = misseis.filter(function (m) {
    m.t++; m.v += (m.top - m.v) * 0.05; if (m.meu && m.alvo && !vivo(m.alvo)) m.alvo = alvos(m, 480)[0] || null; if (!m.meu && estado !== "jogo") m.alvo = null;
    let solto = !m.alvo || m.t > m.vida; if (!solto && m.t > 9) m.vr = girar(m, rumoDe(m, m.alvo), m.volta); else if (solto) { if (m.giro === undefined) m.giro = entre(-0.07, 0.07); m.r += m.giro; m.vr = m.giro; } m.lado = limite((m.vr || 0) * 9, -0.7, 0.7);
    m.x += Math.sin(m.r) * m.v; m.y -= Math.cos(m.r) * m.v; if (tempo % 2 === 0) fumaca(m.x - Math.sin(m.r) * 9, m.y + Math.cos(m.r) * 9, 4.2, 26);
    if (!solto && longeDe(m, m.alvo) < (m.meu ? 13 + (m.alvo.tam || 8) : 17)) { if (m.meu) explodir(m.alvo.x, m.alvo.y, FORCA_MISSIL, 12, !m.alvo.voa); else { ferir(m.dano); explodir(m.x, m.y, 26, 0, false); } return false; }
    if (m.t > m.vida + 26 || (!m.alvo && m.t > 62)) { explodir(m.x, m.y, 30, 0, false); return false; } return true;      // sem alvo, dispersam-se e explodem no ar
  });
}
function impacto(x, y) {                  // onde a rajada encosta no chão
  let s = soldados.find(function (s) { return longeDe(s, { x: x, y: y }) < 15; }); if (s) matarSoldado(s); let k = canhoes.find(function (k) { return longeDe(k, { x: x, y: y }) < 20; }); if (k) { k.vida -= DANO; k.bate = 4; if (k.vida <= 0) matarCanhao(k); }
  let o = obraEm(x, y, 1); if (o) { acertar(o, DANO); if (Math.random() < 0.5) lascas(x, y, 2, COR.tintaCidade); return; }
  let c = chaoEm(x, y); if (c === "agua") { if (Math.random() < 0.34) ondas.push({ x: x, y: y, t: 0, g: entre(0, 6), f: 0.9 + 0.8 * Math.random() + 0.5 * fator(eu.vel) }); if (ondas.length > 90) ondas.shift(); if (tempo % 8 === 0) tocar("agua"); return; }
  if (Math.random() < 0.45) marcar(x, y, c, 1); if (Math.random() < 0.6) lascas(x, y, 2, c === "grama" ? COR.tinta : COR.tintaCidade);
}
function marcar(x, y, tipo, f) {          // a marca no solo também é uma textura: riscos em volta na grama; lascas e trincas no concreto
  let p = new Path2D(), q = new Path2D(), n = tipo === "grama" ? 7 : 5; for (let i = 0; i < n; i++) { let a = i / n * PI2 + entre(-0.4, 0.4), r1 = entre(2, 4) * f, r2 = r1 + entre(3, 8) * f; p.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); p.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); if (tipo !== "grama") losango(q, Math.cos(a + 0.5) * r2, Math.sin(a + 0.5) * r2, entre(0.8, 1.8) * Math.sqrt(f)); }
  poli(q, [0, 1, 2, 3, 4].map(function (i) { let a = i / 5 * PI2, r = entre(1.6, 3) * f; return [Math.cos(a) * r, Math.sin(a) * r]; })); marcas.push({ x: x, y: y, t: 0, p: p, q: q, cor: tipo === "grama" ? "tinta" : "tintaCidade" }); if (marcas.length > 420) marcas.shift();
}
function acertar(o, dano, acidente) {     // uma construção levou tiro. acidente: foi alguém que caiu nela, e isso não conta contra o jogador
  if (o.vida <= 0) return; o.vida -= dano; if (o.vida > 0) return; o.vida = 0; celula(o.x, o.y).sombras = null; let grande = o.tipo !== "casa" && o.tipo !== "muro"; o.ruina = ruina(o); o.quando = tempo;
  if (o.tipo === "muro") { lascas(o.x, o.y, 8, COR.tintaCidade); return; } estourar(o.x, o.y, grande ? 1.25 : 0.8); lascas(o.x, o.y, grande ? 16 : 9, COR.tintaCidade); tocar(grande ? "estrondo" : "explosao", o.x, o.y);
  if (o.base) { pontos += 100; let b = o.base, resta = b.obras.filter(function (q) { return q.vida > 0; }).length; if (b.viva && resta <= Math.floor(b.total * 0.25)) { b.viva = false; pontos += 1000; let n = vivas(); avisar("base " + b.n + " destruída" + (n ? ": falta" + (n > 1 ? "m " : " ") + n : "")); tocar("vitoria"); if (!n) vencer(); } }
  else if (!acidente) { civis++; pontos = Math.max(0, pontos - 50); if (civis === CIVIS_AVIOES) { avisar("muitos civis atingidos: caças a caminho"); tocar("alarme"); } if (civis === CIVIS_MISSEIS) { avisar("os caças agora trazem mísseis"); tocar("alarme"); } }
}
function ruina(o) { let r = dado(o.n + 99), p = [], t = new Path2D(), a = o.w / 2, b = o.h / 2, n = 12; for (let i = 0; i < n; i++) { let g = i / n * PI2, q = Math.min(a / Math.max(0.01, Math.abs(Math.cos(g))), b / Math.max(0.01, Math.abs(Math.sin(g)))) * (0.72 + r() * 0.34); p.push([Math.cos(g) * q, Math.sin(g) * q]); } for (let i = 0; i < o.w * o.h / 90; i++) { let x = (r() - 0.5) * o.w * 0.8, y = (r() - 0.5) * o.h * 0.8, g = r() * 3; t.moveTo(x, y); t.lineTo(x + Math.cos(g) * 7, y + Math.sin(g) * 7); } return { p: poli(new Path2D(), p), t: t }; }
function explodir(x, y, raio, dano, noChao) {       // um míssil: a explosão e o estrago em volta, no chão ou no ar
  estourar(x, y, raio / 34, noChao ? 0 : 70); tocar(raio > 40 ? "estrondo" : "explosao", x, y); if (dano) estragar(x, y, raio, dano, noChao);
}
function estragar(x, y, raio, dano, noChao, acidente) {
  if (!noChao) [avioes, drones, helis].forEach(function (g) { g.slice().forEach(function (a) { if (longeDe(a, { x: x, y: y }) < raio * 0.8 + a.tam) { a.vida -= dano * 4; a.bate = 6; if (a.vida <= 0) derrubar(a); } }); }); if (!noChao) return;
  let c = chaoEm(x, y); if (c === "agua") for (let i = 0; i < 3; i++) ondas.push({ x: x, y: y, t: -i * 7, g: i, f: 2.6 }); else for (let i = 0; i < 6; i++) { let u = x + entre(-0.6, 0.6) * raio, v = y + entre(-0.6, 0.6) * raio; if (chaoEm(u, v) !== "agua") marcar(u, v, c, entre(1.4, 2.6)); }
  soldados.slice().forEach(function (s) { if (longeDe(s, { x: x, y: y }) < raio) matarSoldado(s); }); canhoes.slice().forEach(function (k) { if (longeDe(k, { x: x, y: y }) < raio) { k.vida -= dano; if (k.vida <= 0) matarCanhao(k); } });
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) celula(x + i * CEL, y + j * CEL).obras.forEach(function (o) { let d = longeDe(o, { x: x, y: y }) - o.raio * 0.55; if (o.vida > 0 && d < raio) acertar(o, dano * (1 - 0.6 * Math.max(0, d) / raio), acidente); });
}
function matarSoldado(s) { s.morto = true; soldados.splice(soldados.indexOf(s), 1); pontos += 50; lascas(s.x, s.y, 6, COR.perigo); marcar(s.x, s.y, "cidade", 1.4); }
function matarCanhao(k) { k.morto = true; canhoes.splice(canhoes.indexOf(k), 1); pontos += 300; estourar(k.x, k.y, 1.1); tocar("estrondo", k.x, k.y); lascas(k.x, k.y, 14, COR.mal[1]); marcar(k.x, k.y, "cidade", 3); }
function derrubar(a, noAr) { if (a.morto) return; a.morto = true; let g = a.lista(); g.splice(g.indexOf(a), 1); pontos += a.pontos; let nome = g === avioes ? "aviao" : g === drones ? "drone" : "helicoptero"; estourar(a.x, a.y, a.tam / 34, 70); tocar("explosao", a.x, a.y); if (noAr) { despedacar({ tipo: nome, x: a.x, y: a.y, r: a.r, vx: 0, vy: 0 }); return; } let v = nome === "aviao" ? 9.6 : a.v; cair(a, nome, Math.sin(a.r) * v, -Math.cos(a.r) * v); }
function ferir(d) { if (estado !== "jogo") return; eu.vida -= d * dureza(); eu.bate = 5; tremor = Math.min(9, tremor + d * 0.5); tocar("batida"); if (eu.vida > 0) return; eu.vida = 0; estado = "caiu"; relogio = 0; vidas--; estourar(eu.x, eu.y, 1, 70 * eu.alt); tocar("explosao"); cair(eu, "eu", eu.vx, eu.vy); eu.v = eu.vel = 0; }
function vencer() { estado = "venceu"; relogio = 0; if (pontos > recorde) { recorde = pontos; guardar(); } }

// ---- pedaços, fumaça e clarões ----
// Tudo o que salta é um quadrado em voo balístico, visto de cima: sobe (e parece maior), cai, quica e para. A sombra mostra a altura
function saltar(x, y, z, f, r, vida, cor) { if (cacos.length > 1100) cacos.splice(0, 60); let a = entre(0, PI2), v = f * (0.25 + Math.random() * Math.random() * 1.9); cacos.push({ x: x, y: y, z: z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: f * entre(0.5, 1.7), g: a, roda: entre(-0.35, 0.35), r: r, t: 0, vida: vida, cor: cor, quica: 0 }); }      // cor null: é brasa, e esfria do branco ao cinza
function lascas(x, y, n, cor) { for (let i = 0; i < n; i++) saltar(x, y, 3, 1 + Math.min(1.4, n * 0.05), entre(1.4, 2.4 + Math.min(2.4, n * 0.1)), entre(16, 34 + Math.min(40, n * 2)), cor); }
function moverCacos() {
  cacos = cacos.filter(function (k) {
    k.x += k.vx; k.y += k.vy; k.z += k.vz; k.vz -= 0.13; k.g += k.roda; if (k.z <= 0 && k.vz < 0) { k.z = 0; k.vz *= -0.46; k.vx *= 0.62; k.vy *= 0.62; k.roda *= 0.6; if (++k.quica === 1 && k.r > 2.4 && chaoEm(k.x, k.y) === "agua") { if (ondas.length < 90) ondas.push({ x: k.x, y: k.y, t: 0, g: k.g, f: 0.7 }); return false; } if (k.vz < 0.5) k.vz = k.vx = k.vy = k.roda = 0; }
    return ++k.t < k.vida;
  });
  pedacos = pedacos.filter(function (k) { k.x += k.vx; k.y += k.vy; k.z += k.vz; k.vz -= 0.11; k.g += k.roda; if (k.z <= 0 && k.vz < 0) { k.z = 0; k.vz *= -0.38; k.vx *= 0.55; k.vy *= 0.55; k.roda *= 0.5; if (chaoEm(k.x, k.y) === "agua") { ondas.push({ x: k.x, y: k.y, t: 0, g: k.g, f: 1.2 }); return false; } if (k.vz < 0.45) k.vz = k.vx = k.vy = k.roda = 0; } if (k.z > 1 && k.t % 4 === 0) fumaca(k.x, k.y, 3.4, 26, true); return ++k.t < 1500; });
}
function fumaca(x, y, r, vida, escura) { if (fumos.length > 420) fumos.splice(0, 20); fumos.push({ escura: escura, x: x, y: y, r: r, t: 0, vida: vida, vx: entre(-0.25, 0.25), vy: entre(-0.25, 0.25) }); }
// A explosão, só com quadrados: um clarão, uma bola de fogo que ferve (cada quadrado nasce num instante, cresce e esfria) e as
// brasas, que saltam para todo lado e quicam. z: a que altura acontece
function estourar(x, y, f, z) {
  z = z || 0; let R = 24 * f; estouros.push({ x: x, y: y, t: 0, r: R, g: entre(0, 6), vida: 13 + 7 * f });
  for (let i = 0, n = Math.round(9 + 9 * f); i < n; i++) { let a = entre(0, PI2), d = Math.sqrt(Math.random()) * R * 0.95; bolas.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * 0.5, vy: Math.sin(a) * 0.5, r: R * entre(0.3, 0.62) * (1.15 - d / R * 0.5), g: a, roda: entre(-0.05, 0.05), t: -Math.floor(d / R * 7 + Math.random() * 6), vida: entre(22, 38) + 7 * f }); }
  for (let i = 0, n = Math.round(24 + 26 * f); i < n; i++) saltar(x + entre(-0.3, 0.3) * R, y + entre(-0.3, 0.3) * R, z + 3, 1.5 + 0.95 * Math.sqrt(f), entre(1.6, 3.4) * (Math.random() < 0.2 ? 1.8 : 1) * Math.sqrt(0.6 + f * 0.4), entre(40, 105), null);
  for (let i = 0; i < 4 * f; i++) fumaca(x + entre(-0.8, 0.8) * R, y + entre(-0.8, 0.8) * R, entre(8, 14) * Math.sqrt(f), entre(60, 120), true); if (longeDe({ x: x, y: y }, eu) < 600) tremor = Math.min(10, tremor + f * 2.2);
}

// ======================================================================== QUEDAS
// Quem é abatido não some: perde altura girando, bate no chão, se arrasta levando o que há no caminho e explode no fim.
// freio: o que sobra da velocidade a cada quadro no chão (perto de 1, o arrasto é longo); raio e dano: da explosão final
const QUEDA = { eu: { freio: 0.957, raio: 84, dano: 26, peso: 0.0009, f: 2.6 }, helicoptero: { freio: 0.95, raio: 58, dano: 15, peso: 0.0009, f: 1.9 }, aviao: { freio: 0.974, raio: 58, dano: 15, peso: 0.0008, f: 1.9 }, drone: { freio: 0.93, raio: 30, dano: 7, peso: 0.0013, f: 1 } };
let quedas = [], pedacos = [], bolas = [];
function cair(o, tipo, vx, vy) {
  let lado = Math.random() < 0.5 ? -1 : 1; quedas.push({ x: o.x, y: o.y, r: o.r, frente: o.frente || 0, lado: o.lado || 0, rotor: o.rotor || 0, vx: vx, vy: vy, alt: o.alt === undefined ? 1 : o.alt, desce: 0, tipo: tipo, giro: lado * (tipo === "aviao" ? 0.012 : tipo === "drone" ? 0.13 : 0.085), tomba: lado * (tipo === "aviao" ? 0.075 : 0.012), t: 0, chao: 0 });
  tocar(tipo === "drone" ? "caindoPouco" : "caindo", o.x, o.y);
}
function moverQuedas() {
  quedas = quedas.filter(function (q) {
    let T = QUEDA[q.tipo]; q.t++; q.x += q.vx; q.y += q.vy; q.rotor += Math.max(0.08, 0.5 - q.t * 0.006); let v = Math.hypot(q.vx, q.vy);
    if (q.alt > 0) {
      q.desce += T.peso; q.alt -= q.desce; q.r += q.giro; q.lado += q.tomba; q.frente += (0.45 - q.frente) * 0.03; fumaca(q.x + entre(-5, 5), q.y + entre(-5, 5), entre(5, 10), 55, true); if (q.t % 3 === 0) saltar(q.x, q.y, q.alt * 75, 0.8, entre(1.5, 3), 40, null); if (q.alt > 0) return true;
      q.alt = 0; q.giro *= 0.5; tremor = Math.min(9, tremor + (longeDe(q, eu) < 700 ? 4 * T.f / 2 : 0)); if (chaoEm(q.x, q.y) === "agua") { for (let i = 0; i < 4; i++) ondas.push({ x: q.x, y: q.y, t: -i * 6, g: i, f: 1.5 + T.f }); for (let i = 0; i < 26 * T.f; i++) saltar(q.x, q.y, 2, 2.2, entre(1.5, 3.4), 60, COR.brilho); tocar("mergulho", q.x, q.y); q.vx *= 0.4; q.vy *= 0.4; }
      else { lascas(q.x, q.y, 18, COR.tintaCidade); tocar("impacto", q.x, q.y); } return true;
    }
    // no chão: rasga o terreno, derruba o que encontra e perde velocidade
    q.chao++; q.r += q.giro; q.giro *= 0.96; q.lado *= 0.93; q.frente *= 0.9; let onde = chaoEm(q.x, q.y), freio = onde === "agua" ? 0.88 : T.freio;
    if (onde === "agua") { if (q.chao % 4 === 0) ondas.push({ x: q.x, y: q.y, t: 0, g: q.r, f: 1.8 }); }
    else { if (q.chao % 2 === 0) marcar(q.x + entre(-7, 7), q.y + entre(-7, 7), onde, entre(1.2, 2.2)); for (let i = 0; i < 3; i++) saltar(q.x, q.y, 1, 1.3, entre(1.3, 2.8), entre(20, 45), i ? null : onde === "grama" ? COR.tinta : COR.tintaCidade); if (q.chao % 5 === 0) tocar("arrasta", q.x, q.y); }
    fumaca(q.x, q.y, entre(6, 11), 70, true);
    for (let i = -1; i < 2; i++) { let k = i * (q.tipo === "drone" ? 8 : 17), n = v || 1, px = q.x - q.vy / n * k + q.vx / n * 14, py = q.y + q.vx / n * k + q.vy / n * 14, o = obraEm(px, py, 2); if (o) { freio *= o.tipo === "predio" ? 0.72 : o.tipo === "muro" ? 0.97 : 0.88; acertar(o, 60, true); } }
    soldados.slice().forEach(function (s) { if (longeDe(s, q) < 24) matarSoldado(s); }); canhoes.slice().forEach(function (k) { if (longeDe(k, q) < 30) matarCanhao(k); });
    q.vx *= freio; q.vy *= freio; if (v > 0.7 && q.chao < 130) return true;
    despedacar(q); estourar(q.x, q.y, T.f, 0); tocar(q.tipo === "drone" ? "explosao" : "estrondo", q.x, q.y); estragar(q.x, q.y, T.raio, T.dano, true, true); return false;
  });
}
function despedacar(q) {                  // as faces do desenho se soltam e caem em volta
  let M = MODELOS[q.tipo], F = M.faces.filter(function (f) { return !f.dupla; }), passo = Math.max(1, Math.floor(F.length / 15)), c = Math.cos(q.r), s = Math.sin(q.r); if (pedacos.length > 70) pedacos.splice(0, 20);
  for (let i = 0; i < F.length; i += passo) { let p = F[i].p, mx = 0, my = 0; p.forEach(function (v) { mx += v[0] / p.length; my += v[1] / p.length; }); let a = entre(0, PI2), v = entre(0.8, 3.4); pedacos.push({ x: q.x + mx * c - my * s, y: q.y + mx * s + my * c, z: 4, vx: Math.cos(a) * v + q.vx, vy: Math.sin(a) * v + q.vy, vz: entre(1.4, 4), g: q.r, roda: entre(-0.25, 0.25), t: 0, p: p.map(function (w) { return [w[0] - mx, w[1] - my]; }), tom: F[i].t, meu: q.tipo === "eu" }); }
  M.rotores.forEach(function (R) { if (!R.cauda) for (let i = 0; i < R.pas; i++) { let a = entre(0, PI2), v = entre(2, 5); pedacos.push({ x: q.x, y: q.y, z: 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: entre(2, 4.5), g: a, roda: entre(-0.5, 0.5), t: 0, p: [[-R.r / 2, -1.3], [R.r / 2, -1.3], [R.r / 2, 1.3], [-R.r / 2, 1.3]], tom: 1, meu: q.tipo === "eu" }); } });
}

// ======================================================================== INIMIGOS
function atirarEm(x, y, vel, erro, dano) { let t = longeDe({ x: x, y: y }, eu) / vel, a = rumoDe({ x: x, y: y }, { x: eu.x + eu.vx * t * 0.75, y: eu.y + eu.vy * t * 0.75 }) + entre(-erro, erro); balas.push({ x: x, y: y, vx: Math.sin(a) * vel, vy: -Math.cos(a) * vel, t: 0, vida: t + 9, dano: dano }); tocar("tiroDeles", x, y); return a; }
// Pousado no porta-aviões, ele some para o inimigo. Só continua atrás quem já o vinha perseguindo de perto; os outros vão embora
let escondido = false;
function esconder() {
  let agora = estado === "jogo" && eu.pousado === porta; if (agora && !escondido) [avioes, drones, helis].forEach(function (g) { g.forEach(function (a) { a.perdido = longeDe(a, eu) > 900; }); }); escondido = agora;
  if (!agora && tempo % 10 === 0) [drones, helis].forEach(function (g) { g.forEach(function (a) { if (a.perdido && longeDe(a, eu) < 800 && longeDe(porta, eu) > 500) a.perdido = false; }); });
}
// A defesa do porta-aviões: duas torres. Metralham o que chega perto, até os mísseis, e lançam mísseis contra quem voa
let torres = [{ x: -52, y: 20, r: 0, recarga: 0 }, { x: 44, y: 128, r: 0, recarga: 50 }];
function defenderPorta() {
  torres.forEach(function (T, i) {
    let p = pontoPorta(T.x, T.y), o = { x: p[0], y: p[1] }, alvo = null, menor = GUARDA; T.px = p[0]; T.py = p[1]; if (T.recarga > 0) T.recarga--;
    misseis.forEach(function (m) { let d = longeDe(m, o); if (!m.meu && d < menor * 0.8) { menor = d; alvo = m; } }); if (!alvo) [avioes, drones, helis].forEach(function (g) { g.forEach(function (a) { let d = longeDe(a, o); if (d < menor) { menor = d; alvo = a; } }); });
    if (!alvo) { T.r = volta(T.r + 0.004); return; } girar(T, rumoDe(o, alvo), 0.16); if (Math.abs(volta(rumoDe(o, alvo) - T.r)) > 0.12) return;
    if ((tempo + i) % 2 === 0) { let e = 5 + menor * 0.02, l = i % 2 ? 4 : -4, c = Math.cos(T.r), s = Math.sin(T.r); tiros.push({ ox: o.x + s * 20 + c * l, oy: o.y - c * 20 + s * l, fx: alvo.x + entre(-e, e), fy: alvo.y + entre(-e, e), t: 0, vida: 9 }); tocar("torre", o.x, o.y);
      if (alvo.lista) { alvo.vida -= 0.8; alvo.bate = 4; if (alvo.vida <= 0) { derrubar(alvo); return; } } else if (Math.random() < 0.14) { misseis.splice(misseis.indexOf(alvo), 1); explodir(alvo.x, alvo.y, 26, 0, false); return; } }
    if (alvo.lista && T.recarga <= 0) { T.recarga = 110; misseis.push({ x: o.x, y: o.y, r: T.r, v: 5, top: 11, volta: 0.09, t: 0, vida: 130, meu: true, alvo: alvo }); tocar("missil", o.x, o.y); }
  });
}
function moverInimigos() {
  let noAr = estado === "jogo" && eu.alt > 0.4; esconder(); defenderPorta();
  soldados.forEach(function (s) {
    let d = longeDe(s, eu); if (d > 800) return; if (s.fogo > 0) s.fogo--;
    if (d < (s.foguete ? 430 : ALCANCE_SOLDADO + 90)) girar(s, rumoDe(s, eu), 0.09); else { let p = Math.sin(tempo * 0.008 + s.fase) * 20, x = s.ox + Math.cos(s.ang) * p, y = s.oy + Math.sin(s.ang) * p; if (Math.hypot(x - s.x, y - s.y) > 0.05) girar(s, rumoDe(s, { x: x, y: y }), 0.08); s.x = x; s.y = y; }     // sem ninguém por perto, faz a ronda
    if (!noAr) return; s.recarga--;
    if (s.foguete) { if (d < 430 && s.recarga <= 0) { s.recarga = 330; s.fogo = 6; missilInimigo(s.x, s.y, s.r, 11); } return; }
    if (d < ALCANCE_SOLDADO && s.recarga <= 0) { if (tempo % 6 === 0) { atirarEm(s.x + Math.sin(s.r) * 9, s.y - Math.cos(s.r) * 9, 8, 0.1, 1.1); s.fogo = 3; if (++s.rajada > 5) { s.rajada = 0; s.recarga = 75; } } }
  });
  canhoes.forEach(function (k) { let d = longeDe(k, eu); if (k.bate > 0) k.bate--; if (d > 640) return; girar(k, rumoDe(k, eu), 0.025); if (!noAr) return; k.recarga--; if (k.recarga < 28 && k.recarga > 0 && k.recarga % 7 === 0) { let l = k.recarga % 14 ? 7 : -7; missilInimigo(k.x + Math.cos(k.r) * l, k.y + Math.sin(k.r) * l, k.r + entre(-0.3, 0.3), 8); } if (k.recarga <= 0) k.recarga = 380; });
  // os caças: retas longas por cima do helicóptero; depois de passar, uma curva aberta, para voltar a 90 graus da direção anterior
  avioes.slice().forEach(function (a) {
    if (a.bate > 0) a.bate--; let d = longeDe(a, eu), g = 0;
    if (a.modo === "reta") { let erro = Math.abs(volta(rumoDe(a, eu) - a.r)); if (d > 330 && erro < 0.5) g = girar(a, rumoDe(a, eu), 0.0045); if (erro > 1.6 && d > 640) { a.modo = "curva"; a.curvando = 0; let r = a.rota + (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2; a.rota = r; a.quer = { x: eu.x - Math.sin(r) * 1250, y: eu.y + Math.cos(r) * 1250 }; }
      if (noAr && erro < 0.16 && d < 430 && d > 60 && tempo % 5 === 0) { atirarEm(a.x, a.y, 15, 0.05, 1.4); } if (noAr && civis >= CIVIS_MISSEIS && !a.lancou && erro < 0.4 && d < 760 && d > 300) { a.lancou = true; for (let i = 0; i < 3; i++) missilInimigo(a.x + (i - 1) * 16, a.y, a.r + (i - 1) * 0.16, 11.4); } }
    else if (a.modo !== "embora") { let f = ++a.curvando < 170 ? 0.021 : 0.034; if (a.modo === "curva" && (longeDe(a, a.quer) < 300 || a.curvando > 150)) a.modo = "volta"; g = girar(a, rumoDe(a, a.modo === "curva" ? a.quer : eu), f); if (a.modo === "volta") { if (Math.abs(volta(rumoDe(a, eu) - a.r)) < 0.06) { a.modo = "reta"; a.rota = a.r; a.lancou = false; a.passes--; } } }
    if (a.passes <= 0 || a.perdido || estado !== "jogo") { a.modo = "embora"; if (a.perdido) g = girar(a, rumoDe(porta, a), 0.026); } if (a.modo === "embora" && d > 1700) avioes.splice(avioes.indexOf(a), 1);
    a.lado += (limite(g * 55, -1, 1) - a.lado) * 0.08; a.x += Math.sin(a.r) * 10.6; a.y -= Math.cos(a.r) * 10.6; if (tempo % 3 === 0) fumaca(a.x - Math.sin(a.r) * 38, a.y + Math.cos(a.r) * 38, 2.6, 18);
  });
  drones.slice().forEach(function (o) { if (o.bate > 0) o.bate--; let d = longeDe(o, eu), torto = Math.abs(volta(rumoDe(o, eu) - o.r)) > 0.7 && d < 420, g = o.perdido ? girar(o, rumoDe(porta, o), 0.05) : estado !== "jogo" ? 0 : girar(o, rumoDe(o, eu), torto ? 0.06 : 0.03); o.lado += (limite(g * 28, -0.9, 0.9) - o.lado) * 0.12; o.v += (torto ? 4.5 - o.v : VELOCIDADE_TURBO - 0.15 - o.v) * (torto ? 0.05 : 0.02); o.x += Math.sin(o.r) * o.v; o.y -= Math.cos(o.r) * o.v; if (noAr && d < 28) { o.pontos = 0; derrubar(o, true); ferir(20); } else if (++o.t > 1500 || d > 4500) { o.pontos = 0; derrubar(o, true); } else if (o.perdido && d > 1700) drones.splice(drones.indexOf(o), 1); });
  helis.slice().forEach(function (o) {
    if (o.bate > 0) o.bate--; o.rotor += 0.5; o.t++; o.alt = Math.min(1, o.t / 90); o.v += ((o.t < 70 ? 0 : 3.9) - o.v) * 0.02; let d = longeDe(o, eu), lado = o.gira, a = o.perdido ? rumoDe(porta, o) : rumoDe(o, eu), g = 0;      // decola devagar e, depois, mantém sempre a mesma velocidade
    if (o.alt >= 1) { let q = d > 330 ? a : a + lado * limite((330 - d) / 200, 0, 1.25); g = girar(o, q, 0.021); if (d < 110 && tempo % 90 === 0) o.gira *= -1; } o.lado += (limite(g * 22, -0.55, 0.55) - o.lado) * 0.07; o.x += Math.sin(o.r) * o.v; o.y -= Math.cos(o.r) * o.v;
    if (noAr && o.alt >= 1 && d < 255 && Math.abs(volta(a - o.r)) < 1.3) { if (--o.recarga <= 0 && tempo % 6 === 0) { atirarEm(o.x, o.y, 9, 0.09, 1.2); if (++o.rajada > 7) { o.rajada = 0; o.recarga = 80; } } } if (d > 3600 || o.perdido && d > 1900) helis.splice(helis.indexOf(o), 1);
  });
  balas = balas.filter(function (b) { b.x += b.vx; b.y += b.vy; if (noAr && longeDe(b, eu) < 15) { ferir(b.dano); lascas(b.x, b.y, 2, COR.destaque); return false; } return ++b.t < b.vida; });
}
function chamar() {                       // quando chega cada reforço
  if (estado !== "jogo" || !eu.alt || longeDe(porta, eu) < 900) return; let base = bases.filter(function (b) { return b.viva; }).sort(function (a, b) { return longeDe(a, eu) - longeDe(b, eu); })[0]; if (!base) return; let d = longeDe(base, eu);
  if (civis >= CIVIS_AVIOES && !avioes.length && --faltam.aviao <= 0) { faltam.aviao = 780; let a = entre(0, PI2), n = civis >= CIVIS_MISSEIS + 8 ? 2 : 1; for (let i = 0; i < n; i++) { let x = eu.x - Math.sin(a) * 1700 + i * 130 * Math.cos(a), y = eu.y + Math.cos(a) * 1700 + i * 130 * Math.sin(a), o = { x: x, y: y, r: 0, lado: 0, frente: 0, vida: 46, tam: 27, pontos: 500, modo: "reta", passes: 3 + nivel, bate: 0, voa: true, lista: function () { return avioes; } }; o.r = o.rota = rumoDe(o, eu); avioes.push(o); } tocar("alarme"); }
  if (--faltam.drone <= 0 && d < 3800 && d > 500) { faltam.drone = entre(1700, 2700) / (1 + nivel * 0.15); for (let i = 0; i < Math.min(3, nivel); i++) drones.push({ x: base.x + i * 50, y: base.y, r: rumoDe(base, eu), v: 2, t: 0, lado: 0, frente: 0, vida: 48, tam: 19, pontos: 200, bate: 0, voa: true, lista: function () { return drones; } }); }
  if (--faltam.heli <= 0 && d < 1900 && helis.length < Math.min(3, nivel)) { faltam.heli = entre(1500, 2400); helis.push({ x: base.pouso.x, y: base.pouso.y, r: base.ang, v: 0, t: 0, alt: 0, lado: 0, frente: 0, rotor: 0, vida: 46, tam: 25, pontos: 300, recarga: 40, rajada: 0, gira: Math.random() < 0.5 ? 1 : -1, bate: 0, voa: true, lista: function () { return helis; } }); }
}
function observar() {                     // há inimigos por perto? Disso dependem o mapa e o zoom
  let p = function (g, r) { return g.some(function (a) { return longeDe(a, eu) < r; }); }, f = inimigoPerto ? 1.18 : 1, z = aproximar ? 1.18 : 1;
  let noChao = p(soldados, 400 * z) || p(canhoes, 640 * z) || bases.some(function (b) { return b.viva && longeDe(b, eu) < (b.raio + 270) * z; }), noAr = p(drones, 1000 * f) || p(helis, 700 * f);
  inimigoPerto = noChao || noAr || p(avioes, 1500 * f) || misseis.some(function (m) { return !m.meu; });
  aproximar = !p(avioes, 1500) && (noChao || noAr && eu.v > 0.8);      // contra aviões, ou parado se defendendo de quem voa, vale mais ver longe
}

// ======================================================================== NUVENS
// Cada forma nasce de círculos e ruído. A textura é uma trama de losangos em ordem, que crescem onde a nuvem é mais densa.
// Estão acima de tudo, menos do mapa, e quase não se mexem.
let formas = [], nuvens = [];
function criarNuvens() {
  if (!formas.length) for (let i = 0; i < 8; i++) {
    let W = (12 + Math.floor(Math.random() * 13)) * 24, H = (9 + Math.floor(Math.random() * 6)) * 24, bolas = [], F = { w: W, h: H, trama: new Path2D(), arte: {} }, m = [16, 20, 24, 30][i % 4], linha = 0; for (let k = 0; k < 4 + W / 96; k++) { let r = entre(0.22, 0.42) * H, f = r * 1.16; bolas.push([entre(f, W - f), entre(f, H - f), r]); }
    for (let y = m / 2; y < H; y += m / 2) { linha++; for (let x = m * 0.78 * (linha % 2 ? 0.5 : 1); x < W; x += m * 0.78) { let d = 0; bolas.forEach(function (b) { d = Math.max(d, 1 - (Math.pow(x - b[0], 2) + Math.pow(y - b[1], 2)) / (b[2] * b[2])); }); d += (ruido((x + i * 500) / 50, y / 50, 31) - 0.5) * 0.5; if (d < 0.06 || x < 14 || y < 14 || x > W - 14 || y > H - 14) continue; losango(F.trama, x, y, m * Math.min(0.46, 0.1 + d * 0.5)); } }
    formas.push(F);
  }
  nuvens = []; for (let i = 0; i < 88; i++) { let n = { f: formas[i % formas.length], e: entre(1, 1.6), vira: Math.random() < 0.5 ? -1 : 1 }; for (let q = 0; q < 14; q++) { n.x = entre(-1, 1) * (MEIO_X + 900); n.y = entre(-1, 1) * (MEIO_Y + 900); if (!nuvens.some(function (o) { return Math.abs(o.x - n.x) < (o.f.w * o.e + n.f.w * n.e) / 2 && Math.abs(o.y - n.y) < (o.f.h * o.e + n.f.h * n.e) / 2; })) break; } nuvens.push(n); }
}
function arteNuvem(F, cor, res) { let k = cor + res; if (F.arte[k]) return F.arte[k]; if (Object.keys(F.arte).length > 5) F.arte = {}; let v = F.arte[k] = document.createElement("canvas"); v.width = Math.ceil(F.w * res); v.height = Math.ceil(F.h * res); let c = v.getContext("2d"); c.scale(v.width / F.w, v.height / F.h); c.fillStyle = cor; c.fill(F.trama); return v; }
function pintarNuvens(c, sombra, R, res) {
  if (!opcoes.nuvens) return; let k = sombra ? 1 : 1.12, cor = sombra ? "#101113" : COR.nuvem; c.globalAlpha = sombra ? COR.nuvemSombra : COR.nuvemForte;
  nuvens.forEach(function (n) { let x = n.x + (sombra ? SOL[0] * 130 : 0), y = n.y + (sombra ? SOL[1] * 130 : 0), dx = (x - eu.x) * k, dy = (y - eu.y) * k; if (Math.hypot(dx, dy) > R + n.f.w * n.e * 0.7) return; c.save(); c.translate(eu.x + dx, eu.y + dy); c.scale(n.e * n.vira * k, n.e * k); c.drawImage(arteNuvem(n.f, cor, res), -n.f.w / 2, -n.f.h / 2, n.f.w, n.f.h); c.restore(); }); c.globalAlpha = 1;
}

// ======================================================================== A CENA
// Tudo se desenha no sistema do mundo, girado e ampliado em volta do helicóptero.
let tela = { x: 0, y: 0, w: 800, h: 600 };          // o que o Stage mostra agora
function medirTela() { tela = { x: (palco.left + palco.right) / 2, y: (palco.top + palco.bottom) / 2, w: palco.right - palco.left, h: palco.bottom - palco.top }; }
function escalaDe(unidades) { return Math.min(tela.h / unidades, tela.w / unidades * 1.45); }        // numa tela em pé, quem manda é a largura
function noMundo(c) { let t = tremor > 0.2 ? tremor : 0; c.translate(tela.x + Math.sin(tempo * 1.9) * t, tela.y + Math.cos(tempo * 2.3) * t); c.rotate(-eu.r); c.scale(zoom, zoom); c.translate(-eu.x, -eu.y); }
function naTela(x, y, folga) { let dx = (x - eu.x) * zoom, dy = (y - eu.y) * zoom, k = Math.cos(eu.r), s = Math.sin(eu.r); return Math.abs(dx * k + dy * s) < tela.w / 2 + folga * zoom && Math.abs(dy * k - dx * s) < tela.h / 2 + folga * zoom; }
let pincel = { perto: 1, longe: 1 };
function pintarChao(c, R) {
  let a = pincel; a.perto = Math.round(escalaDe(ZOOM_PERTO) * pixel * 20) / 20; a.longe = Math.round(escalaDe(ZOOM_LONGE) * pixel * 1.12 * 20) / 20;
  let usa = zoom * pixel > (a.perto + a.longe) / 2 ? a.perto : a.longe, outra = usa === a.perto ? a.longe : a.perto, i0 = Math.floor((eu.x - R) / CEL), i1 = Math.floor((eu.x + R) / CEL), j0 = Math.floor((eu.y - R) / CEL), j1 = Math.floor((eu.y + R) / CEL), fila = [], inicio = performance.now(), sobra = 0.6 / zoom / pixel;
  if (COR.mar) { c.fillStyle = COR.mar; c.fillRect(eu.x - R, eu.y - R, R * 2, R * 2); }
  for (let i = i0 - 1; i <= i1 + 1; i++) for (let j = j0 - 1; j <= j1 + 1; j++) {
    let x = (i + 0.5) * CEL, y = (j + 0.5) * CEL, ve = naTela(x, y, CEL * 0.71), k = i + "," + j + ":", L = ladrilhos.get(k + usa); if (!ve && !naTela(x, y, CEL * 1.3)) continue;
    if (!L) { let O = ladrilhos.get(k + outra); if (ve && !O && ladrilhos.novo) L = guardarLadrilho(k + usa, i, j, usa); else { fila.push([ve ? (O ? 1 : 0) : 2, longeDe(eu, { x: x, y: y }), k + usa, i, j]); L = O; } }
    if (L && ve) { L.uso = tempo; let n = L.width, m = CEL / (n - 2); c.drawImage(L, i * CEL - m, j * CEL - m, n * m, n * m); }
  }
  ladrilhos.novo = false; fila.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); for (let q = 0; q < fila.length && (q === 0 || performance.now() - inicio < 5); q++) guardarLadrilho(fila[q][2], fila[q][3], fila[q][4], usa).uso = tempo;       // no máximo uns poucos por quadro
  if (ladrilhos.size > 130) ladrilhos.forEach(function (L, k) { if (tempo - L.uso > 200) ladrilhos.delete(k); });
}
function guardarLadrilho(k, i, j, res) { let L = pintarLadrilho(i, j, res); L.uso = tempo; ladrilhos.set(k, L); return L; }
function brilhos(c, R) {                  // a água: quadradinhos que andam devagar para o lado, ficam mais fortes e somem
  let n = [0, 1, 2, 3, 4].map(function () { return new Path2D(); }), i0 = Math.floor((eu.x - R) / CEL), i1 = Math.floor((eu.x + R) / CEL), j0 = Math.floor((eu.y - R) / CEL), j1 = Math.floor((eu.y + R) / CEL), lado = Math.max(3, 2.1 / zoom);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    if (!naTela((i + 0.5) * CEL, (j + 0.5) * CEL, CEL * 0.71)) continue; let C = celula((i + 0.5) * CEL, (j + 0.5) * CEL); if (!C.agua) { let r = dado(i * 73856093 ^ j * 19349663); C.agua = []; for (let a = 0; a < 26; a++) { let x = (i + r()) * CEL, y = (j + r()) * CEL; if (chaoEm(x, y) === "agua") C.agua.push([x, y, r(), 0.0025 + r() * 0.004, r() < 0.8 ? 1 : -1]); } }
    C.agua.forEach(function (b, q) { let t = tempo * b[3] + b[2], v = Math.floor(t), p = C.agua[(q + v * 7) % C.agua.length]; t -= v; n[Math.floor(t * 5)].rect(p[0] + (t - 0.5) * 20 * b[4], p[1], lado, lado); });
  }
  c.fillStyle = COR.brilho; n.forEach(function (p, i) { c.globalAlpha = 0.1 + i * 0.2; c.fill(p); }); c.globalAlpha = 1;
}
function praias(c, R) {                    // a beira do mar: a água avança sobre a terra e recua, com espuma e uns brilhos
  let k = Math.min(2, Math.max(1, 0.75 / zoom)); c.lineJoin = "round"; let agua = new Path2D(), tons = 7, novos = function () { return Array.from({ length: tons }, function () { return new Path2D(); }); }, espuma = novos(), rastro = novos(), luz = [0, 1, 2].map(function () { return new Path2D(); });
  let forca = function (o, segunda) { let t = o.trecho, s = Math.sin(tempo * t.ritmo * (segunda ? 0.8 : 1) + (segunda ? t.outra : t.fase)) * 0.95 + 0.68; s = limite(s, 0, 1); return Math.round(s * s * (3 - 2 * s) * o.ponta * (tons - 1)); };       // quanto o trecho aparece agora: some e volta aos poucos
  let onde = function (o, atraso) { return Math.sin(tempo * 0.022 + o.fase - atraso) * 6.5 - 1; };      // negativo: a água está em cima da terra
  ilhas.forEach(function (I) {
    if (Math.abs(I.x - eu.x) > R + I.rx * 1.2 || Math.abs(I.y - eu.y) > R + I.ry * 1.2) return; let q = I.praia, n = q.length, ve = q.map(function (o) { return Math.abs(o.x - eu.x) < R + 30 && Math.abs(o.y - eu.y) < R + 30 && naTela(o.x, o.y, 30); });
    for (let i = 0; i < n; i++) {
      let a = q[i], b = q[(i + 1) % n]; if (!ve[i] && !ve[(i + 1) % n]) continue; let u = onde(a, 0) * k, v = onde(b, 0) * k, ax = a.x + a.nx * u, ay = a.y + a.ny * u, bx = b.x + b.nx * v, by = b.y + b.ny * v, f = 1.5 * k;
      if (u < f || v < f) { agua.moveTo(ax, ay); agua.lineTo(bx, by); agua.lineTo(b.x + b.nx * f, b.y + b.ny * f); agua.lineTo(a.x + a.nx * f, a.y + a.ny * f); agua.closePath(); }
      let e = forca(a), h = forca(a, true); if (e) { espuma[e].moveTo(ax, ay); espuma[e].lineTo(bx, by); } if (h && i % 5 < 3) { let s = (onde(a, 1.1) + 8.5) * k, w = (onde(b, 1.1) + 8.5) * k; rastro[h].moveTo(a.x + a.nx * s, a.y + a.ny * s); rastro[h].lineTo(b.x + b.nx * w, b.y + b.ny * w); }
      if (a.luz > 0.45) { let t = (tempo * a.ritmo + a.luz * 9) % 1, g = t < 0.5 ? Math.floor(t * 6) : -1; if (g >= 0) { let s = u + a.fora * k, l = (1.6 + a.luz * 1.6) * k; luz[g].rect(a.x + a.nx * s - l / 2, a.y + a.ny * s - l / 2, l, l); } }
    }
  });
  superficie(c, agua, COR.mar); c.strokeStyle = c.fillStyle = COR.brilho; c.lineCap = "round"; let forte = COR.mar ? 1 : 0.7; c.lineCap = "butt"; for (let i = 1; i < tons; i++) { let v = i / (tons - 1); c.lineWidth = (1.1 + v) * k; c.globalAlpha = 0.88 * forte * v; c.stroke(espuma[i]); c.lineWidth = 1.2 * k; c.globalAlpha = 0.4 * forte * v; c.stroke(rastro[i]); } luz.forEach(function (p, i) { c.globalAlpha = [0.45, 0.75, 1][i]; c.fill(p); }); c.globalAlpha = 1; c.lineCap = "butt";
}
function ondasNaAgua(c) {                 // cada tiro abre anéis tracejados, que crescem e se desfazem
  c.strokeStyle = COR.brilho; c.fillStyle = COR.brilho; ondas.forEach(function (o) {
    if (o.t < 0) return; let k = o.t / 52; for (let i = 0; i < 3; i++) { let r = (o.t * 0.52 - i * 6.5) * o.f; if (r < 1.5) continue; c.globalAlpha = (1 - k) * (0.85 - i * 0.2); c.lineWidth = 1.7 - i * 0.35; let n = 7 + i * 2; c.beginPath(); for (let q = 0; q < n; q++) { let a = o.g + q / n * PI2 + i * 0.4; c.moveTo(o.x + Math.cos(a) * r, o.y + Math.sin(a) * r); c.lineTo(o.x + Math.cos(a + PI2 / n * 0.62) * r, o.y + Math.sin(a + PI2 / n * 0.62) * r); } c.stroke(); }
    if (o.t < 16) { c.globalAlpha = 1 - o.t / 16; for (let i = 0; i < 5; i++) { let a = o.g + i * 1.26, r = o.t * 0.9 * o.f; c.fillRect(o.x + Math.cos(a) * r - 1.3, o.y + Math.sin(a) * r - 1.3, 2.6, 2.6); } }
  }); c.globalAlpha = 1;
}
const CORES_OBRA = { predio: ["predio", "lado1", "lado2"], casa: ["casa", "casa1", "casa2"], militar: ["militar", "militar1", "militar2"] };
function cidadeEmPe(c, R) {
  let i0 = Math.floor((eu.x - R) / CEL), i1 = Math.floor((eu.x + R) / CEL), j0 = Math.floor((eu.y - R) / CEL), j1 = Math.floor((eu.y + R) / CEL), lista = [], ruinas = [], sombras = new Path2D(), tem = false;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    let C = celulas[i + "," + j]; if (!C || !C.obras.length || !naTela((i + 0.5) * CEL, (j + 0.5) * CEL, CEL * 0.95)) continue;
    if (!C.sombras) { C.sombras = new Path2D(); C.obras.forEach(function (o) { if (o.vida > 0) C.sombras.addPath(o.sombra); }); } sombras.addPath(C.sombras); tem = true;
    C.obras.forEach(function (o) { if (naTela(o.x, o.y, o.raio + 14)) { if (o.vida > 0) { o.longe = (o.x - eu.x) * (o.x - eu.x) + (o.y - eu.y) * (o.y - eu.y); lista.push(o); } else ruinas.push(o); } });
  }
  if (tem) { c.fillStyle = COR.sombra; c.fill(sombras); } let fino = 0.95 / zoom, vazado = !COR.predio; c.lineJoin = "round";
  ruinas.forEach(function (o) { if (o.tipo === "muro") return; c.save(); c.translate(o.x, o.y); c.rotate(o.ang); if (COR.ruina) { c.fillStyle = COR.ruina; c.fill(o.ruina.p); } c.strokeStyle = vazado ? COR.tintaCidade : COR.quadra; c.lineWidth = fino; c.globalAlpha = 0.7; c.stroke(o.ruina.t); if (vazado) c.stroke(o.ruina.p); c.restore(); if (o.base && tempo - o.quando < 1500 && (tempo + o.n * 7) % 26 === 0) fumaca(o.x + entre(-8, 8), o.y + entre(-8, 8), entre(7, 13), 90); });
  pintarTropa(c);
  lista.sort(function (a, b) { return b.longe - a.longe; }); lista.forEach(function (o) {       // do mais longe ao mais perto: o que está perto do centro cobre o de trás
    let s = 1 + LADEIRA * o.alt, X = eu.x + (o.x - eu.x) * s, Y = eu.y + (o.y - eu.y) * s, militar = o.tipo !== "predio" && o.tipo !== "casa", K = CORES_OBRA[militar ? "militar" : o.tipo], p = o.tipo === "tanque" ? (o.redondo || (o.redondo = hexagonoDe(o, 12))) : o.p, n = p.length, tinta = vazado && militar ? COR.perigo : COR.tintaCidade; if (!o.telhado) { o.telhado = telhado(o); o.planta = planta(o); }
    for (let i = 0; i < n; i++) {         // só os lados voltados para o centro da tela aparecem
      let a = p[i], b = p[(i + 1) % n], nx = b[1] - a[1], ny = a[0] - b[0]; if (nx * (eu.x - a[0]) + ny * (eu.y - a[1]) <= 0) continue; let sol = nx * SOL[0] + ny * SOL[1] < 0; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(eu.x + (b[0] - eu.x) * s, eu.y + (b[1] - eu.y) * s); c.lineTo(eu.x + (a[0] - eu.x) * s, eu.y + (a[1] - eu.y) * s); c.closePath();
      if (vazado) { c.strokeStyle = tinta; c.lineWidth = fino; c.globalAlpha = 0.55; c.stroke(); c.globalAlpha = 1; } else { c.fillStyle = COR[K[sol ? 1 : 2]]; c.fill(); }
    }
    c.save(); c.translate(X, Y); c.rotate(o.ang); c.scale(s, s); if (!vazado) { c.fillStyle = COR[K[0]]; c.fill(o.planta); } c.strokeStyle = tinta; c.lineWidth = fino * 0.9; c.globalAlpha = vazado ? 0.95 : 0.5; if (vazado || militar) c.stroke(o.planta); c.globalAlpha = vazado ? 0.6 : 0.42; c.stroke(o.telhado);
    if (o.vida < o.total * 0.6) { c.globalAlpha = 0.9; c.beginPath(); let r = dado(o.n); for (let i = 0; i < 4; i++) { let x = (r() - 0.5) * o.w * 0.7, y = (r() - 0.5) * o.h * 0.7; c.moveTo(x, y); for (let q = 0; q < 3; q++) c.lineTo(x += (r() - 0.5) * 16, y += (r() - 0.5) * 16); } c.lineWidth = fino * 1.6; c.stroke(); } c.restore();      // rachaduras: está para cair
  });
}
function hexagonoDe(o, n) { let p = []; for (let i = 0; i < n; i++) p.push([o.x + Math.cos(i / n * PI2) * o.w / 2, o.y + Math.sin(i / n * PI2) * o.w / 2]); return p; }
function pintarPorta(c) {                 // o porta-aviões: um casco cheio, pistas em linha e a torre em pé
  if (!naTela(porta.x, porta.y, 260)) return; let casco = [[-30, -212], [22, -212], [30, -150], [58, -96], [58, 150], [46, 206], [-40, 206], [-52, 160], [-66, 120], [-66, -40], [-44, -110]], vazado = !COR.mar, corpo = vazado ? COR.quadra : "#4a4d52", tinta = vazado ? COR.tintaCidade : "#d9dbdf";
  let mundoDe = function (p) { return pontoPorta(p[0], p[1]); }; c.fillStyle = COR.sombra; c.beginPath(); let P = casco.map(mundoDe); poli(c, P.map(function (p) { return [p[0] + 14, p[1] + 30]; })); c.fill();
  c.save(); c.translate(porta.x, porta.y); c.rotate(porta.r); let q = poli(new Path2D(), casco); if (corpo) { c.fillStyle = corpo; c.fill(q); } c.save(); c.clip(q); c.strokeStyle = tinta; c.lineWidth = 0.9 / zoom; c.globalAlpha = 0.22; c.beginPath(); for (let y = -212; y < 210; y += 6) { c.moveTo(-70, y); c.lineTo(60, y); } c.stroke(); c.globalAlpha = 0.95; c.lineWidth = 2; c.beginPath(); c.moveTo(-52, 206); c.lineTo(-20, -212); c.moveTo(-4, 206); c.lineTo(16, -212); c.stroke(); c.strokeStyle = COR.destaque; c.setLineDash([16, 12]); c.beginPath(); c.moveTo(-28, 206); c.lineTo(-2, -212); c.stroke(); c.setLineDash([]); c.restore();
  if (vazado) { c.strokeStyle = tinta; c.lineWidth = 1.3 / zoom; c.stroke(q); } c.beginPath(); for (let i = 0; i <= 16; i++) c.lineTo(Math.cos(i / 16 * PI2) * 44, 52 + Math.sin(i / 16 * PI2) * 44); c.fillStyle = corpo || "rgba(0,0,0,0)"; c.fill(); c.strokeStyle = COR.destaque; c.lineWidth = 4; c.stroke(); marcaH(c, 0, 52, 17, COR.destaque); c.restore();
  torres.forEach(function (T) { if (T.px === undefined) return; c.fillStyle = COR.sombra; c.beginPath(); poli(c, hexagonoDe({ x: T.px + 5, y: T.py + 10, w: 27 }, 8)); c.fill(); c.fillStyle = COR.eu[2]; c.beginPath(); poli(c, hexagonoDe({ x: T.px, y: T.py, w: 27 }, 8)); c.fill(); c.save(); c.translate(T.px, T.py); c.rotate(T.r); c.fillStyle = COR.eu[0]; c.fillRect(-7, -6, 14, 13); c.fillStyle = COR.eu[1]; c.fillRect(-5.5, -20, 3, 16); c.fillRect(2.5, -20, 3, 16); c.restore(); });
  [[34, -40, 20, 54, 0.45], [36, -28, 14, 22, 0.75]].forEach(function (t) { let p = [[t[0], t[1]], [t[0] + t[2], t[1]], [t[0] + t[2], t[1] + t[3]], [t[0], t[1] + t[3]]].map(mundoDe), s = 1 + LADEIRA * t[4], alto = p.map(function (v) { return [eu.x + (v[0] - eu.x) * s, eu.y + (v[1] - eu.y) * s]; }); c.fillStyle = COR.lado2 || COR.sombra; for (let i = 0; i < 4; i++) { c.beginPath(); poli(c, [p[i], p[(i + 1) % 4], alto[(i + 1) % 4], alto[i]]); c.fill(); } c.beginPath(); poli(c, alto); if (COR.predio) { c.fillStyle = COR.predio; c.fill(); } c.strokeStyle = COR.tintaCidade; c.lineWidth = 1 / zoom; c.stroke(); });
}
function pintarTropa(c) {                 // soldados e artilharia, no chão
  soldados.forEach(function (s) { if (!naTela(s.x, s.y, 20)) return; c.fillStyle = COR.sombra; c.beginPath(); losango(c, s.x + 3, s.y + 7, 6); c.fill(); c.save(); c.translate(s.x, s.y); c.rotate(s.r); c.scale(1.15, 1.15); let p = Math.sin(tempo * 0.16 + s.fase) * 2; c.fillStyle = COR.mal[2]; c.fillRect(-3.4, -2 + p, 2.6, 6); c.fillRect(0.8, -2 - p, 2.6, 6); c.fillStyle = COR.mal[0]; c.beginPath(); poli(c, [[-6, 2], [-4.6, -2.6], [4.6, -2.6], [6, 2], [3, 3.4], [-3, 3.4]]); c.fill(); c.fillStyle = COR.mal[1]; c.fillRect(1.6, -11, s.foguete ? 3.6 : 1.7, s.foguete ? 15 : 10); c.fillStyle = s.foguete ? COR.perigo : COR.mal[3]; quadrado(c, 0, 0, 3.3, 0.8); if (s.fogo > 0) { c.fillStyle = COR.destaque; quadrado(c, 2.4, -14, 5, tempo); } c.restore(); });
  canhoes.forEach(function (k) { if (!naTela(k.x, k.y, 40)) return; c.fillStyle = COR.sombra; c.beginPath(); poli(c, hexagonoDe({ x: k.x + 6, y: k.y + 13, w: 40 }, 8)); c.fill(); c.fillStyle = COR.mal[2]; c.beginPath(); poli(c, hexagonoDe({ x: k.x, y: k.y, w: 40 }, 8)); c.fill(); c.save(); c.translate(k.x, k.y); c.rotate(k.r); c.fillStyle = k.bate ? COR.destaque : COR.mal[0]; c.fillRect(-13, -10, 26, 22); c.fillStyle = COR.mal[1]; [-10.5, -4.5, 1.5, 7.5].forEach(function (x) { c.fillRect(x, -21, 3.4, 26); }); c.fillStyle = COR.perigo; [-10.5, -4.5, 1.5, 7.5].forEach(function (x) { c.fillRect(x, -23, 3.4, 4); }); c.restore(); });
}
function doAr(f) { avioes.forEach(function (a) { f(MODELOS.aviao, a, 1.05, 1); }); drones.forEach(function (a) { f(MODELOS.drone, a, 0.95, 1); }); helis.forEach(function (a) { f(MODELOS.helicoptero, a, 0.76 + 0.24 * a.alt, a.alt); }); quedas.forEach(function (q) { f(MODELOS[q.tipo], q, 0.8 + 0.2 * q.alt, q.alt + 0.04, q.tipo === "eu" ? COR.eu : COR.mal); }); misseis.forEach(function (m) { if (m.t >= 0) f(MODELOS.missil, m, 1, 0.8, m.meu ? COR.eu : COR.mal); }); }
function pintarFumos(c) { [false, true].forEach(function (escura) { c.fillStyle = escura ? "#3b3c42" : COR.nuvem; [0.5, 0.27].forEach(function (alfa, i) { c.globalAlpha = alfa; c.beginPath(); fumos.forEach(function (f) { let k = f.t / f.vida; if (!!f.escura === escura && (k > 0.5) === !!i) losango(c, f.x, f.y, f.r * (0.6 + k * 0.7) * (k > 0.6 ? (1 - k) / 0.4 : 1)); }); c.fill(); }); }); c.globalAlpha = 1; }
const FOGO = ["#ffffff", "#fff0a0", "#ffd21f", "#ff9417", "#e23a1c", "#8d2a1c", "#46423f"];      // do mais quente ao mais frio
function noCaminho(c, x, y, r, g) { let a = Math.cos(g) * r, b = Math.sin(g) * r; c.moveTo(x + a, y + b); c.lineTo(x - b, y + a); c.lineTo(x - a, y - b); c.lineTo(x + b, y - a); c.closePath(); }
function pintarFogo(c) {                  // de baixo para cima: sombras do que salta, bola de fogo, brasas e clarão. Tudo quadrado
  let P = {}, em = function (cor) { return P[cor] || (P[cor] = new Path2D()); }, sombra = new Path2D(); cacos.forEach(function (k) { if (k.z > 2 && k.r > 1.8) noCaminho(sombra, k.x + SOL[0] * k.z, k.y + SOL[1] * k.z, k.r * 0.9, k.g); }); c.fillStyle = COR.sombra; c.fill(sombra);
  bolas.forEach(function (b) { if (b.t < 0) return; let k = b.t / b.vida, r = b.r * (k < 0.25 ? 0.35 + k * 2.6 : 1 - (k - 0.25) * 0.95), i = Math.min(6, Math.floor(k * 7.6)); noCaminho(em(i), b.x, b.y, r, b.g); }); for (let i = 6; i >= 0; i--) if (P[i]) { c.globalAlpha = i > 5 ? 0.6 : 0.95; c.fillStyle = FOGO[i]; c.fill(P[i]); }
  P = {}; c.globalAlpha = 1; cacos.forEach(function (k) { let v = k.t / k.vida, r = k.r * (1 + k.z / 75) * (v > 0.7 ? (1 - v) / 0.3 : 1); noCaminho(em(k.cor || FOGO[Math.min(6, Math.floor(v * 7.5))]), k.x, k.y, r, k.g); }); for (let cor in P) { c.fillStyle = cor; c.fill(P[cor]); }
  estouros.forEach(function (o) { let k = o.t / o.vida; if (o.t < 7) { c.globalAlpha = 1 - o.t / 8; for (let i = 0; i < 3; i++) { c.fillStyle = i ? "#ffffff" : "#ffe98a"; quadrado(c, o.x, o.y, o.r * (0.75 + o.t * 0.12) * (1.25 - i * 0.3), o.g + i * 0.5); } }
    c.globalAlpha = (1 - k) * 0.75; c.strokeStyle = "#ffffff"; c.lineWidth = 2.4 * (1 - k) + 0.6; c.beginPath(); let q = o.r * (0.8 + 2.1 * (1 - (1 - k) * (1 - k))); for (let i = 0; i < 12; i++) { let a = o.g + i / 12 * PI2, b = a + PI2 / 12 * 0.62; c.moveTo(o.x + Math.cos(a) * q, o.y + Math.sin(a) * q); c.lineTo(o.x + Math.cos(b) * q, o.y + Math.sin(b) * q); } c.stroke(); }); c.globalAlpha = 1;      // a onda de choque, em segmentos
}
function pintarPedacos(c, noAr) { pedacos.forEach(function (k) { if (k.z > 1 !== noAr || !naTela(k.x, k.y, 40)) return; let desenha = function (x, y, e, cor) { c.save(); c.translate(x, y); c.rotate(k.g); c.scale(e, e); c.fillStyle = cor; c.beginPath(); poli(c, k.p); c.fill(); c.restore(); }; c.globalAlpha = Math.min(1, (1500 - k.t) / 200); desenha(k.x + SOL[0] * (k.z + 2), k.y + SOL[1] * (k.z + 2), 1, COR.sombra); desenha(k.x, k.y, 1 + k.z / 110, (k.meu ? COR.eu : COR.mal)[k.tom]); }); c.globalAlpha = 1; }

let pixel = 1;                            // quantos pixels da tela há em cada unidade do Stage
function cena(ctx) {
  if (!palco) return; let texto = parseInt(String(ctx.fillStyle).slice(1, 7), 16), noite = ((texto >> 8) & 255) > 128; if (noite !== paginaEscura) { paginaEscura = noite; aplicarCores(); ladrilhos.novo = true; }      // letra clara: a página é escura
  medirTela(); pixel = Math.min(1.8, ctx.getTransform().a); if (!zoom) zoom = escalaDe(ZOOM_LONGE); let R = Math.hypot(tela.w, tela.h) / 2 / zoom; ctx.save(); noMundo(ctx);
  pintarChao(ctx, R); brilhos(ctx, R); praias(ctx, R); ondasNaAgua(ctx); if (opcoes.nuvens) pintarNuvens(ctx, true, R, 0.6);
  marcas.forEach(function (m) { if (!naTela(m.x, m.y, 20)) return; ctx.save(); ctx.translate(m.x, m.y); ctx.globalAlpha = Math.min(0.75, (1800 - m.t) / 300); ctx.strokeStyle = ctx.fillStyle = COR[m.cor]; ctx.lineWidth = 1 / zoom; ctx.stroke(m.p); ctx.fill(m.q); ctx.restore(); });
  pintarPorta(ctx); pintarPedacos(ctx, false); cidadeEmPe(ctx, R); ctx.fillStyle = COR.sombra;       // e, sobre a cidade, as sombras do que voa
  doAr(function (M, o, e, alt) { sombraModelo(ctx, M, o, e, alt); }); let vejo = estado !== "caiu" && estado !== "fim", eu3 = 0.8 + 0.2 * eu.alt; if (vejo) sombraModelo(ctx, MODELOS.eu, eu, eu3, eu.alt + 0.05);
  pintarFumos(ctx);
  let feixe = {}; tiros.forEach(function (t) { let k = Math.min(3, Math.floor(t.t / t.vida * 4)), p = t.ox === undefined ? boca(t.x) : [t.ox, t.oy]; (feixe[k] || (feixe[k] = new Path2D())).moveTo(p[0], p[1]); feixe[k].lineTo(t.fx, t.fy); });      // o enxame: todas saem do cano e somem em quatro tons
  ctx.lineCap = "round"; ctx.strokeStyle = COR.tiro; for (let k = 3; k >= 0; k--) if (feixe[k]) { ctx.globalAlpha = [0.5, 0.34, 0.2, 0.1][k]; ctx.lineWidth = [1.4, 1.2, 1, 0.9][k] * Math.max(1, 0.8 / zoom); ctx.stroke(feixe[k]); } ctx.globalAlpha = 1; ctx.lineCap = "butt";
  balas.forEach(function (b) { ctx.fillStyle = COR.perigo; quadrado(ctx, b.x, b.y, 4.6, b.t * 0.3); ctx.fillStyle = "#fff"; quadrado(ctx, b.x, b.y, 2, b.t * 0.3); });
  doAr(function (M, o, e, alt, cores) { let k = cores || COR.mal; desenharModelo(ctx, M, o, o.bate > 0 ? [COR.perigo, COR.destaque, COR.perigo, "#fff"] : k, e); });
  if (vejo) { desenharModelo(ctx, MODELOS.eu, eu, eu.bate % 4 > 1 ? [COR.perigo, COR.destaque, COR.perigo, COR.eu[3]] : COR.eu, eu3); if (mundo.keyMatrix.space && eu.balas > 0 && eu.alt > 0.6 && estado === "jogo" && tempo % 3 < 2) { ctx.fillStyle = COR.destaque; [-13, 13].forEach(function (x) { let p = doNariz(x, -27 + eu.frente * 8); quadrado(ctx, p[0], p[1], 6, tempo); }); } }
  pintarPedacos(ctx, true); pintarFogo(ctx);
  pintarNuvens(ctx, false, R, Math.min(1.5, pixel)); ctx.restore();
  if (mapa > 0.01) desenharMapa(ctx); letreiros(ctx);
}

// ======================================================================== O MAPA
// Aparece com o helicóptero parado, ou a qualquer momento com Q ou Tab. Entra crescendo e sai encolhendo. Fica preso ao mundo: gira com ele.
let voando = 0;                           // em movimento, o véu do mapa fica mais transparente, para se ver o caminho
const MAPA_ALCANCE = 4200;                // quantas unidades do mundo cabem do centro à borda. Mil unidades são um quilômetro
function letra(c, t, x, y, tam, cor, peso) { c.font = (peso || 600) + " " + tam + "px ui-monospace, Menlo, Consolas, monospace"; c.fillStyle = cor; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(t, x, y); }
function km(d) { return (d / 1000).toFixed(1).replace(".", ",") + " km"; }
function graus(a) { let g = Math.round(a * 180 / Math.PI); return ("00" + (((g % 360) + 360) % 360)).slice(-3) + "°"; }
function desenharMapa(c) {
  let q = mapa * mapa * (3 - 2 * mapa), R = Math.min(tela.w * 0.45, tela.h * 0.42), k = R / MAPA_ALCANCE, T = COR.mapa, u = Math.max(0.72, Math.min(1.25, R / 260)), gira = -eu.r; c.save(); c.globalAlpha = q; c.translate(tela.x, tela.y); c.scale(0.62 + 0.38 * q, 0.62 + 0.38 * q);
  let onde = function (o) { let dx = (o.x - eu.x) * k, dy = (o.y - eu.y) * k, s = Math.sin(gira), g = Math.cos(gira); return [dx * g - dy * s, dx * s + dy * g]; }, dentro = function (o) { return longeDe(o, eu) * k < R - 6; }, traco = function (l, a, d) { c.strokeStyle = T; c.lineWidth = l; c.globalAlpha = q * a; c.setLineDash(d || []); };
  let D = mostrador(R, u), F = folhaDoMapa(k); c.globalAlpha = q * (1 - 0.5 * voando); c.drawImage(D[0], -D.r, -D.r, D.r * 2, D.r * 2); c.globalAlpha = q * (1 - 0.25 * voando); c.save(); c.beginPath(); c.arc(0, 0, R, 0, 7); c.clip(); c.rotate(gira); c.scale(k, k); c.translate(-eu.x, -eu.y); c.drawImage(F, -7200, -6000, 14400, 12000); c.restore();
  c.save(); c.rotate(gira); c.drawImage(D[1], -D.r, -D.r, D.r * 2, D.r * 2); c.restore(); c.globalAlpha = q * 0.75; [1000, 2000, 3000].forEach(function (d) { letra(c, d / 1000 + " km", 0, d * k + 8 * u, 9 * u, T); });
  for (let g = 0; g < 360; g += 30) { let a = g / 180 * Math.PI + gira, r = R + 21 * u, n = { 0: "N", 90: "L", 180: "S", 270: "O" }[g]; c.globalAlpha = q; if (n) { c.fillStyle = g ? T : COR.perigo; quadrado(c, Math.sin(a) * r, -Math.cos(a) * r, 13 * u, 0); letra(c, n, Math.sin(a) * r, -Math.cos(a) * r + 0.5, 13 * u, g ? (escura(T) ? "#ffffff" : "#17181c") : "#ffffff", 800); } else letra(c, ("00" + g).slice(-3), Math.sin(a) * r, -Math.cos(a) * r, 10 * u, T); }
  c.globalAlpha = q; let perto = bases.filter(function (b) { return b.viva; }).sort(function (a, b) { return longeDe(a, eu) - longeDe(b, eu); })[0]; if (perto && dentro(perto)) { let p = onde(perto); c.strokeStyle = COR.perigo; c.lineWidth = 1.4; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(0, 0); c.lineTo(p[0], p[1]); c.stroke(); c.setLineDash([]); c.globalAlpha = q; }
  bases.forEach(function (b) { if (!dentro(b)) return; let p = onde(b), t = 7.5 * u; c.strokeStyle = c.fillStyle = b.viva ? COR.perigo : T; c.lineWidth = 2; c.beginPath(); c.rect(p[0] - t, p[1] - t, t * 2, t * 2); if (b.viva) { c.fill(); c.strokeStyle = "#fff"; c.stroke(); c.beginPath(); c.moveTo(p[0] - t * 0.5, p[1] - t * 0.5); c.lineTo(p[0] + t * 0.5, p[1] + t * 0.5); c.moveTo(p[0] + t * 0.5, p[1] - t * 0.5); c.lineTo(p[0] - t * 0.5, p[1] + t * 0.5); c.stroke(); } else c.stroke(); letra(c, (b.antiaerea ? "AA-" : "B-") + b.n, p[0], p[1] + t + 8 * u, 9 * u, T, 700); });
  amigas.forEach(function (a) { if (!dentro(a)) return; let p = onde(a); c.save(); c.translate(p[0], p[1]); c.beginPath(); if (a === porta) { c.save(); c.rotate(porta.r + gira); poli(c, [[-4 * u, -13 * u], [3 * u, -13 * u], [6 * u, -4 * u], [5 * u, 13 * u], [-5 * u, 13 * u], [-6 * u, -3 * u]]); c.restore(); } else poli(c, hexagono(0, 0, 9 * u, gira)); c.fillStyle = COR.destaque; c.fill(); c.strokeStyle = PRETO; c.lineWidth = 1.2; c.stroke(); c.restore(); letra(c, a.nome, p[0], p[1] + 20 * u, 8.5 * u, T, 700); });
  c.fillStyle = COR.perigo; [avioes, drones, helis].forEach(function (g) { g.forEach(function (a) { if (!dentro(a)) return; let p = onde(a), r = a.r + gira; c.beginPath(); for (let i = 0; i < 3; i++) c.lineTo(p[0] + Math.sin(r + i * 2.1) * 6 * u * (i ? 0.8 : 1.3), p[1] - Math.cos(r + i * 2.1) * 6 * u * (i ? 0.8 : 1.3)); c.closePath(); c.fill(); }); }); soldados.forEach(function (s) { if (!s.base && longeDe(s, eu) < 1600 && tempo % 50 < 34) { let p = onde(s); quadrado(c, p[0], p[1], 3 * u, 0); } });
  traco(1.4, 1); c.beginPath(); [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(function (d) { c.moveTo(d[0] * 7 * u, d[1] * 7 * u); c.lineTo(d[0] * 16 * u, d[1] * 16 * u); }); c.stroke(); c.fillStyle = COR.destaque; c.beginPath(); poli(c, [[0, -9 * u], [6 * u, 7 * u], [0, 3 * u], [-6 * u, 7 * u]]); c.fill(); c.strokeStyle = PRETO; c.lineWidth = 1; c.stroke();       // aqui está você, sempre apontado para cima
  c.globalAlpha = q; let linhas = ["RUMO " + graus(eu.r) + "  ·  SETOR " + "ABCDEFGHIJKLM"[limite(Math.floor((eu.x + 6500) / 1000), 0, 12)] + (limite(Math.floor((eu.y + 5200) / 1000), 0, 10) + 1)]; if (perto) linhas.push("BASE MAIS PRÓXIMA B-" + perto.n + "  " + graus(rumoDe(eu, perto)) + "  " + km(longeDe(perto, eu))); if (eu.pousado) linhas.push(eu.balas < BALAS || eu.misseis < MISSEIS || eu.vida < 100 ? "REABASTECENDO…" : "PRONTO  ·  W DECOLA");
  let tam = 11 * u; c.font = "600 " + tam + "px ui-monospace, Menlo, Consolas, monospace"; let larg = Math.max.apply(null, linhas.map(function (l) { return c.measureText(l).width; })) + 20, y0 = R * 0.66; c.fillStyle = COR.veu; c.fillRect(-larg / 2, y0 - tam, larg, linhas.length * tam * 1.45 + tam * 0.5); c.fillRect(-larg / 2, y0 - tam, larg, linhas.length * tam * 1.45 + tam * 0.5); traco(0.8, 0.6); c.strokeRect(-larg / 2, y0 - tam, larg, linhas.length * tam * 1.45 + tam * 0.5); c.globalAlpha = q; linhas.forEach(function (l, i) { letra(c, l, 0, y0 + i * tam * 1.45, tam, T, 600); }); c.restore();
}
// o mostrador também: uma folha fica parada (o véu, a varredura e as distâncias) e outra gira (os graus na borda)
function mostrador(R, u) {
  let nome = [R.toFixed(1), opcoes.tema, paginaEscura, pixel].join(), M = mostrador; if (M.nome === nome) return M.D; M.nome = nome; let D = M.D = { r: R + 36 * u }, novo = function () { let v = document.createElement("canvas"); v.width = v.height = Math.ceil(D.r * 2 * pixel); let c = v.getContext("2d"); c.setTransform(v.width / D.r / 2, 0, 0, v.width / D.r / 2, v.width / 2, v.width / 2); c.strokeStyle = COR.mapa; return c; }, volta = function (c, r) { c.beginPath(); c.arc(0, 0, r, 0, 7); };
  let c = novo(); volta(c, D.r - 1); c.fillStyle = COR.veu; c.fill(); c.lineWidth = 0.6; c.globalAlpha = 0.14; c.beginPath(); for (let y = -R; y < R; y += 4) { let x = Math.sqrt(R * R - y * y); c.moveTo(-x, y); c.lineTo(x, y); } c.stroke();
  c.globalAlpha = 0.45; c.lineWidth = 0.9; c.setLineDash([2, 5]); [1000, 2000, 3000].forEach(function (d) { volta(c, d * R / MAPA_ALCANCE); c.stroke(); }); D[0] = c.canvas;
  c = novo(); c.lineWidth = 1.6; volta(c, R); c.stroke(); c.lineWidth = 0.8; c.globalAlpha = 0.8; volta(c, R + 9 * u); c.stroke(); c.beginPath(); for (let g = 0; g < 360; g += 5) { let a = g / 180 * Math.PI, l = g % 30 ? (g % 10 ? 4 : 7) : 12; c.moveTo(Math.sin(a) * R, -Math.cos(a) * R); c.lineTo(Math.sin(a) * (R + l * u), -Math.cos(a) * (R + l * u)); } c.stroke(); D[1] = c.canvas; return D;      // um traço a cada 5 graus, um número a cada 30
}
// a parte do mapa que não muda é desenhada uma vez, numa folha
function folhaDoMapa(k) {
  let res = Math.min(k * pixel * 1.3, 0.2), nome = [semente, opcoes.tema, paginaEscura, res.toFixed(3)].join(), F = folhaDoMapa; if (F.nome === nome) return F.cv; F.nome = nome; F.cv = F.cv || document.createElement("canvas"); F.cv.width = 14400 * res; F.cv.height = 12000 * res;
  let c = F.cv.getContext("2d"), T = COR.mapa, f = 1 / k, traco = function (l, a, d) { c.strokeStyle = T; c.lineWidth = l * f; c.globalAlpha = a; c.setLineDash((d || []).map(function (v) { return v * f; })); }; c.setTransform(res, 0, 0, res, 7200 * res, 6000 * res); c.lineJoin = "round";
  traco(0.7, 0.2); c.beginPath(); for (let x = -7000; x <= 7000; x += 1000) { c.moveTo(x, -5900); c.lineTo(x, 5900); } for (let y = -5000; y <= 5000; y += 1000) { c.moveTo(-7100, y); c.lineTo(7100, y); } c.stroke();
  ilhas.forEach(function (I) {
    let h = new Path2D(), g = new Path2D(); for (let y = I.y - I.ry * 1.2; y < I.y + I.ry * 1.2; y += 72) { h.moveTo(I.x - I.rx * 1.2, y); h.lineTo(I.x + I.rx * 1.2, y); } I.quadras.forEach(function (q) { poli(g, quina(I.cidade, q.x - 15, q.y - 15, q.w + 30, q.h + 30)); });
    traco(0.8, 0.3); c.save(); c.clip(I.caminho); c.stroke(h); c.restore(); traco(0.8, 0.5, [9, 5]); c.stroke(poli(new Path2D(), I.raso[1])); traco(1.7, 1); c.stroke(I.caminho); c.fillStyle = T; c.globalAlpha = 0.42; c.fill(g); traco(0.7, 0.7); c.stroke(g); I.lagos.forEach(function (l) { c.stroke(l.caminho); });
  });
  return F.cv;
}
function escura(cor) { let n = parseInt(cor.slice(1), 16); return ((n >> 8) & 255) < 128; }

// ---- avisos, abertura e fim ----
const NOME = [["C", [[30, 6], [8, 6], [2, 14], [2, 46], [8, 54], [30, 54]]], ["O", [[8, 6], [26, 6], [32, 14], [32, 46], [26, 54], [8, 54], [2, 46], [2, 14], [8, 6], [26, 6]]], ["L", [[4, 0], [4, 54], [30, 54]]], ["I", [[6, 0], [6, 60]]], ["B", [[4, 6], [24, 6], [30, 12], [30, 24], [24, 29], [4, 29]], [[24, 29], [32, 35], [32, 48], [26, 54], [4, 54]], [[4, 0], [4, 60]]], ["R", [[4, 60], [4, 6], [26, 6], [32, 13], [32, 27], [26, 33], [4, 33]], [[17, 33], [32, 60]]], ["I", [[6, 0], [6, 60]]]];
function titulo(c, larg) {                // as letras são sólidas e retas; a sombra delas é uma trama de losangos
  let e = larg / 252, t = new Path2D(), x = 0; NOME.forEach(function (l) { l.slice(1).forEach(function (p) { p.forEach(function (v, i) { t[i ? "lineTo" : "moveTo"](x + v[0], v[1]); }); }); x += { C: 42, O: 46, L: 36, I: 22, B: 44, R: 45 }[l[0]]; }); c.save(); c.scale(e, e); c.translate(-124, 0); c.lineJoin = "miter"; c.lineCap = "butt";
  if (!titulo.folha) { let f = titulo.folha = document.createElement("canvas"), g; f.width = 1160; f.height = 400; g = f.getContext("2d"); g.scale(4, 4); g.translate(6, 8); g.lineWidth = 12; g.lineJoin = "miter"; g.stroke(t); g.globalCompositeOperation = "source-in"; let m = document.createElement("canvas"), h; m.width = 1160; m.height = 400; h = m.getContext("2d"); h.scale(4, 4); h.beginPath(); let l = 0; for (let y = 0; y < 100; y += 2) { l++; for (let a = (l % 2) * 1.56; a < 290; a += 3.12) losango(h, a, y, 1.95 * (1 - y / 130)); } h.fillStyle = "#26282b"; h.fill(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(m, 0, 0); }
  c.drawImage(titulo.folha, 2, 4, 290, 100); c.strokeStyle = "#ffffff"; c.lineWidth = 14; c.stroke(t); c.strokeStyle = PRETO; c.lineWidth = 11; c.stroke(t); c.restore();
}
function letreiros(c) {
  let L = tela.w, H = tela.h, frase = function (t, y, tam, cor) { c.font = "600 " + tam + "px system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = cor || PRETO; c.fillText(t, 0, y); };
  avisos.forEach(function (a, i) { let k = Math.min(1, a.t / 10, (210 - a.t) / 30); c.save(); c.globalAlpha = k; c.translate(tela.x, palco.top + (L < 560 ? 150 : Math.max(H * 0.13, 40)) + i * 32); c.font = "600 14px system-ui, sans-serif"; let w = c.measureText(a.texto).width + 26; c.fillStyle = COR.sombra; c.fillRect(-w / 2 + 5, -8, w, 27); c.fillStyle = "#fff"; c.fillRect(-w / 2, -14, w, 27); frase(a.texto, 0, 14); c.restore(); });
  if (estado === "jogo" || estado === "caiu" || relogio < 50 && estado !== "menu") return; let menu = estado === "menu", W = Math.min(L * 0.9, 470, H < 460 ? L - 400 : 999), alto = menu ? W * 0.66 : W * 0.44; c.save(); c.translate(tela.x, menu ? Math.max(tela.y - H / 2 + (L < 560 ? 138 : 14), tela.y - alto - 62 * Math.min(1, H / 700)) : tela.y - alto / 2); c.fillStyle = "rgba(20,21,23,0.28)"; c.fillRect(-W / 2 + 12, 20, W, alto); c.fillStyle = "#fff"; c.fillRect(-W / 2, 0, W, alto); let u = W / 470;
  if (menu) { c.save(); c.translate(0, 34 * u); titulo(c, W * 0.8); c.restore(); frase("Destrua as bases escondidas nas cidades. Poupe os civis.", 162 * u, 15 * u); frase("A  D  giram   ·   W  avança   ·   Shift  mais veloz   ·   S  freia e dá ré", 194 * u, 13.5 * u, "#55585e"); frase("Espaço  metralhadora   ·   M  mísseis   ·   Q  mapa", 216 * u, 13.5 * u, "#55585e"); if (tempo % 70 < 50) frase("Espaço ou toque para começar", 265 * u, 17 * u, "#cf2f1e"); }
  else { frase(estado === "venceu" ? "Arquipélago livre" : "Fim da missão", 48 * u, 34 * u, estado === "venceu" ? PRETO : "#cf2f1e"); frase(pontos + " pontos   ·   recorde " + recorde, 98 * u, 16 * u); if (tempo % 70 < 50) frase(estado === "venceu" ? "Espaço para o próximo arquipélago" : "Espaço para jogar de novo", 152 * u, 17 * u, "#cf2f1e"); }
  c.restore();
}
let placar = newAstrObj(); placar.draw = function (c) {
  c.fillStyle = "#fff"; c.fillRect(-92, -58, 184, 116); c.strokeStyle = PRETO; c.lineWidth = 1; c.strokeRect(-92, -58, 184, 116); c.textBaseline = "alphabetic"; c.fillStyle = PRETO; c.textAlign = "left"; c.font = "bold 20px system-ui, sans-serif"; c.fillText(pontos, -82, -36); c.textAlign = "right"; c.font = "600 11px system-ui, sans-serif"; c.fillText("bases: " + vivas(), 82, -38);
  let barra = function (nome, y, v, cor) { c.fillStyle = PRETO; c.textAlign = "left"; c.font = "11px system-ui, sans-serif"; c.fillText(nome, -82, y + 8); c.fillStyle = "#dfe1e5"; c.fillRect(-14, y, 96, 9); c.fillStyle = v < 0.25 && tempo % 40 < 20 ? "#cf2f1e" : cor; c.fillRect(-14, y, 96 * limite(v, 0, 1), 9); };
  barra("blindagem", -25, (eu.vida || 0) / 100, "#3f7a34"); barra("balas", -10, (eu.balas || 0) / BALAS, PRETO); barra("mísseis", 5, (eu.misseis || 0) / MISSEIS, PRETO); if (eu.recarga > 0) { c.fillStyle = "#e07f00"; c.fillRect(-14, 15, 96 * (1 - eu.recarga / RECARGA), 2.5); }
  c.fillStyle = PRETO; c.textAlign = "left"; c.fillText("civis", -82, 33); for (let i = 0; i < 16; i++) { c.fillStyle = i < civis ? (i < CIVIS_AVIOES ? "#e07f00" : "#cf2f1e") : "#dfe1e5"; c.fillRect(-14 + i * 6, 25, 4.6, 9); }
  c.fillStyle = PRETO; c.fillText("vidas", -82, 50); for (let i = 0; i < HELICOPTEROS; i++) { c.fillStyle = i < vidas ? PRETO : "#dfe1e5"; c.beginPath(); poli(c, [[-10 + i * 20, 40], [-5 + i * 20, 45], [-7 + i * 20, 53], [-10 + i * 20, 50], [-13 + i * 20, 53], [-15 + i * 20, 45]]); c.fill(); }
};

// ---- sons. Os que têm lugar ficam mais fracos com a distância ----
let agenda = [], ultimo = {};
const SONS = {
  metralha: [{ wave: "noise", from: 2600, to: 500, time: 0.05, volume: 0.11 }, { wave: "square", from: 150, to: 70, time: 0.05, volume: 0.03 }], missil: [{ wave: "noise", from: 500, to: 3200, time: 0.55, volume: 0.15 }], missilDeles: [{ wave: "noise", from: 400, to: 2200, time: 0.45, volume: 0.13 }, { wave: "square", time: 0.24, volume: 0.02, steps: [990, 0, 990] }], tiroDeles: [{ wave: "noise", from: 1500, to: 400, time: 0.05, volume: 0.07 }],
  torre: [{ wave: "noise", from: 2200, to: 600, time: 0.05, volume: 0.06 }], mapa: [{ wave: "square", time: 0.07, volume: 0.018, steps: [880, 1320] }],
  // uma explosão tem três partes: o estalo, o golpe grave e, depois, o ruído que rola
  explosao: [{ wave: "noise", from: 4200, to: 900, time: 0.05, volume: 0.16, highpass: 500 }, { wave: "sine", from: 135, to: 38, time: 0.32, volume: 0.2 }, { wave: "noise", from: 1500, to: 60, time: 0.5, volume: 0.17 }],
  estrondo: [{ wave: "noise", from: 5200, to: 800, time: 0.06, volume: 0.2, highpass: 400 }, { wave: "sine", from: 120, to: 26, time: 0.85, volume: 0.4 }, { wave: "noise", from: 1300, to: 38, time: 1.1, volume: 0.3 }, { wave: "noise", from: 260, to: 45, time: 1.5, volume: 0.17, depois: 7 }],
  caindo: [{ wave: "sawtooth", from: 620, to: 130, time: 0.85, volume: 0.022 }, { wave: "noise", from: 900, to: 300, time: 0.8, volume: 0.05 }], caindoPouco: [{ wave: "sawtooth", from: 980, to: 260, time: 0.6, volume: 0.016 }], impacto: [{ wave: "sine", from: 95, to: 32, time: 0.35, volume: 0.28 }, { wave: "noise", from: 2400, to: 200, time: 0.3, volume: 0.17 }], arrasta: [{ wave: "noise", from: 1500, to: 350, time: 0.13, volume: 0.09 }], mergulho: [{ wave: "noise", from: 700, to: 2600, time: 0.4, volume: 0.12 }, { wave: "sine", from: 110, to: 40, time: 0.35, volume: 0.17 }],
  batida: [{ wave: "noise", from: 3200, to: 700, time: 0.07, volume: 0.16 }, { wave: "square", from: 320, to: 120, time: 0.08, volume: 0.03 }], agua: [{ wave: "noise", from: 900, to: 2400, time: 0.12, volume: 0.035 }],
  carrega: [{ wave: "square", from: 440, to: 520, time: 0.03, volume: 0.02 }], pronto: [{ wave: "square", time: 0.2, volume: 0.03, steps: [523, 784] }], pousa: [{ wave: "noise", from: 500, to: 120, time: 0.25, volume: 0.1 }], decola: [{ wave: "noise", from: 200, to: 900, time: 0.6, volume: 0.09 }], alarme: [{ wave: "square", time: 0.9, volume: 0.03, steps: [740, 555, 740, 555, 740, 555] }], comeca: [{ wave: "square", time: 0.45, volume: 0.03, steps: [262, 330, 392, 523] }], vitoria: [{ wave: "square", time: 0.6, volume: 0.03, steps: [392, 523, 659, 784, 0, 784] }], rotor: [{ wave: "noise", from: 260, to: 90, time: 0.07, volume: 0.075 }]
};
function tocar(n, x, y) {
  if (!opcoes.som || !palco || !SONS[n] || tempo - (ultimo[n] || -99) < (n === "estrondo" ? 7 : 3)) return; let k = x === undefined ? 1 : limite(1.15 - longeDe({ x: x, y: y }, eu) / 1500, 0, 1); if (k < 0.06) return; ultimo[n] = tempo; SONS[n].forEach(function (s) { let som = Object.assign({}, s, { volume: s.volume * k }); if (s.depois) agenda.push({ em: tempo + s.depois, som: som }); else palco.playSound(som); });
}

// ---- controles. No celular, W A S D vira um direcional, e as outras teclas, botões ----
function apertou() { if (estado === "menu") comecar(false); else if ((estado === "fim" || estado === "venceu") && relogio > 60) comecar(estado === "venceu"); }
mundo.keyAction("w", null, "avança"); mundo.keyAction("a", null, "gira"); mundo.keyAction("s", null, "ré"); mundo.keyAction("d", null, "gira"); mundo.keyAction("shift", null, "veloz"); mundo.keyAction("space", apertou, "metralha"); mundo.keyAction("m", lancar, "mísseis"); mundo.keyAction("q", trocarMapa, "mapa");
function tab(e) { let a = document.activeElement; if (e.key !== "Tab" || estado !== "jogo" || e.altKey || e.ctrlKey || e.metaKey || a && a !== document.body && /INPUT|TEXTAREA|SELECT|BUTTON/.test(a.tagName) || a && a.isContentEditable) return; e.preventDefault(); if (!e.repeat) trocarMapa(); }      // Tab faz o mesmo que Q
window.addEventListener("keydown", tab, true);
if (!noCanvas) ["up", "down", "left", "right"].forEach(function (k) { mundo.keyAction(k, null, ""); });

// ---- o ciclo ----
function passar(l) { return l.filter(function (k) { k.x += k.vx || 0; k.y += k.vy || 0; if (k.roda) { k.g += k.roda; k.vx *= 0.94; k.vy *= 0.94; } return ++k.t < k.vida; }); }
mundo.onEnterFrame = function () {
  if (!palco) return; tempo++; relogio++; pilotar(); moverMisseis(); moverInimigos(); chamar(); if (tempo % 6 === 0) observar();
  moverQuedas(); moverCacos(); bolas = passar(bolas); fumos = passar(fumos); tiros = tiros.filter(function (t) { return ++t.t < t.vida; }); estouros = passar(estouros); ondas = ondas.filter(function (o) { return ++o.t < 52; }); marcas = marcas.filter(function (m) { return ++m.t < 1800; }); avisos = avisos.filter(function (a) { return ++a.t < 210; }); tremor *= 0.88; nuvens.forEach(function (n) { n.x += 0.05; n.y += 0.018; if (n.x > MEIO_X + 1300) n.x = -MEIO_X - 1300; if (n.y > MEIO_Y + 1300) n.y = -MEIO_Y - 1300; });
  agenda = agenda.filter(function (n) { if (tempo < n.em) return true; palco.playSound(n.som); return false; });
  if (estado === "caiu" && relogio > 110) { if (vidas > 0) { nascer(); estado = "jogo"; avioes = []; drones = []; misseis = []; balas = []; faltam.aviao = 500; } else { estado = "fim"; relogio = 0; if (pontos > recorde) recorde = pontos; guardar(); } }
  let quer = escalaDe(aproximar && !eu.pousado ? ZOOM_PERTO : ZOOM_LONGE); if (zoom) zoom += (quer - zoom) * (quer > zoom ? 0.022 : 0.012);
  mapa = limite(mapa + (mapaVisivel() ? (mapaAberto ? 0.055 : 0.03) : -0.045), 0, 1); voando += (limite((eu.vel || 0) / 2.5, 0, 1) - voando) * 0.05;
  let ritmo = Math.round(PI2 / 4 / Math.max(0.1, eu.gira) * (2.4 - 0.7 * fator(eu.vel || 0))); if (estado === "jogo" && tempo % Math.max(4, ritmo) === 0) tocar("rotor");
};
criarMundo(Math.floor(Math.random() * 1e6)); criarNuvens(); aplicarCores(); ladrilhos.novo = true; nascer(); let palcoDesenho = newAstrObj(); palcoDesenho.draw = cena; mundo.addChild(foco); mundo.addChild(palcoDesenho);
palco = createAstrStage(mundo, "center center"); palco.follow(foco); palco.onMousePress = apertou; placar.scale = Math.min(1, palco.width / 430); palco.addPanel(placar, "top left", 184 * placar.scale, 116 * placar.scale, "Placar");

// ---- opções: no Canvas Infinito, uma janela aberta por um botão; numa página, um quadro no canto ----
function montarOpcoes(lugar) {
  let lista = function (nome, tit, pares) { return '<label style="display:grid;gap:4px"><span>' + tit + '</span><select name="' + nome + '" style="font:inherit;padding:5px 4px;width:100%">' + pares.map(function (p) { return '<option value="' + p[0] + '">' + p[1] + "</option>"; }).join("") + "</select></label>"; }, marca = function (nome, t) { return '<label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" name="' + nome + '" style="width:18px;height:18px;margin:0">' + t + "</label>"; };
  lugar.innerHTML = '<div style="padding:10px 14px;font:14px/1.3 system-ui,sans-serif;display:grid;gap:9px">' + marca("som", "Som") + marca("nuvens", "Nuvens") + lista("tema", "Tema", Object.keys(TEMAS).map(function (k) { return [k, TEMAS[k].nome]; })) + lista("dificuldade", "Dificuldade", Object.keys(DIFICULDADES).map(function (k) { return [k, DIFICULDADES[k][0]]; })) + "</div>";
  lugar.querySelectorAll("[name]").forEach(function (c) { if (c.type === "checkbox") c.checked = opcoes[c.name]; else c.value = opcoes[c.name]; c.addEventListener("input", function () { opcoes[c.name] = c.type === "checkbox" ? c.checked : c.value; if (c.name === "tema") { aplicarCores(); ladrilhos.novo = true; } guardar(); }); c.addEventListener("change", function () { c.blur(); }); });
}
let semTab = palco.remove, encerrar = function () { window.removeEventListener("keydown", tab, true); semTab(); };
if (noCanvas && window.widget && !window.widget._astrVazia) {
  let v = document.getElementById("viewport"), botao = document.createElement("button"); if (exist("Opções")) remove("Opções"); window.appcolibriopcoes = function (id) { montarOpcoes(document.getElementById(id)); };
  botao.type = "button"; botao.textContent = "Opções"; botao.style.cssText = "position:absolute;top:12px;right:12px;z-index:1;padding:9px 16px;font:600 13px system-ui,sans-serif;background:var(--win-bg,#fff);color:var(--text,#1c1c22);border:1px solid var(--win-border,#c9cbd6);border-radius:8px;cursor:pointer";
  ["pointerdown", "mousedown", "touchstart"].forEach(function (t) { botao.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
  botao.addEventListener("click", function () { botao.blur(); if (exist("Opções")) { remove("Opções"); return; } run("Opções", "appcolibriopcoes", {}, 226, 262); widget("Opções", 226, 262, v.clientWidth - 238, 58); });
  palco._el.appendChild(botao); if (v.clientWidth >= 1000) widget("Controles", 560, 142, 12, v.clientHeight - 154); palco.remove = function () { encerrar(); botao.remove(); if (exist("Opções")) remove("Opções"); };
} else {
  let q = document.createElement("details"); q.style.cssText = "position:" + (palco._el === document.body ? "fixed" : "absolute") + ";top:10px;right:10px;z-index:2;background:#fff;color:#26282b;border:1px solid #26282b;color-scheme:light";
  q.innerHTML = '<summary style="padding:8px 14px;font:bold 14px system-ui,sans-serif;cursor:pointer">Opções</summary><div></div>'; q.firstChild.addEventListener("click", function () { let s = this; setTimeout(function () { s.blur(); }, 0); });
  montarOpcoes(q.lastChild); palco._el.appendChild(q); palco.remove = function () { encerrar(); q.remove(); };
}
