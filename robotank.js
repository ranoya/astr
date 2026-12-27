// Robotank: um tanque-aranha visto de cima, para teclado e mouse ou para dois polegares. Cores e linhas inspiradas no Pastfinder.
// Feito com o Asteroids Engine.
//
// O mundo não tem fim: é gerado em blocos de 256 x 256 pixels, à medida que o tanque se aproxima. Cada bloco guarda o que há em cada
// pixel (chão, muro, rocha ou fosso), e é isso que barra o movimento e os tiros. O visual é só uma forma de pintar esses dados.

// ---- para experimentar ----
const VISTA = 360;                        // quantos pixels do jogo cabem na altura da tela. Menor: tudo maior
const VELOCIDADE = 1.85, GIRO = 0.07;    // do tanque: pixels e radianos por quadro
const BLINDAGEM = 150;
const FOLGA = 57;                         // o raio do tanque, com as patas abertas e uma margem: nada dele encosta em muro, rocha ou fosso
const ROCHAS = 0.74, FOSSOS = 0.775;      // de 0 a 1. Menor: mais rochas, mais fossos
const MUROS = 0.6;                        // a parte das áreas de 512 x 512 pixels que tem um muro solto
const ENTRE_BASES = 1920;                 // em média, a distância entre uma base e a próxima (múltiplo de 16)
const INIMIGOS_MIN = 4, INIMIGOS_MAX = 11;      // quantos por perto, no começo e depois de muitas baixas

// ---- as armas ----
// nivel 0: a torre de baixo; nivel 1: a de cima. dano; cadencia: quadros entre tiros; alcance; vel; abre: imprecisão, em graus;
// pente: tiros antes de recarregar; recarga: em quadros; carga: munição inicial; max; caixa: quanto vem em cada caixa;
// canos: a que distância do eixo fica cada um, ou [distância, ângulo] (180 atira para trás); junto: atira com todos ao mesmo tempo;
// ponta: do centro até a boca do cano; fura: atravessa os inimigos; coice: o recuo; laser: linha de mira.
// tipo: "bala" (o normal), "missil" (explode em volta, com raio), "onda" (tiro largo, com largura, que atinge todos à frente) ou "choque" (todos no raio, sem mirar)
// Para criar uma arma: um item aqui e, se quiser outro desenho, uma peça de mesmo nome em PECAS. Com bonus: true, os inimigos a deixam cair.
const ARMAS = {
  rajada: { nivel: 0, nome: "Rajada", dano: 1, cadencia: 5, alcance: 165, vel: 5.5, abre: 5, pente: 30, recarga: 45, carga: 240, max: 400, caixa: 60, canos: [-5.6, 5.6], ponta: 25, cor: "#ffe25a", som: "rajada", coice: 1.6 },
  quadrupla: { nivel: 0, nome: "Quádrupla", bonus: true, dano: 1, junto: true, cadencia: 5, alcance: 175, vel: 5.8, abre: 2, pente: 80, recarga: 70, carga: 400, max: 720, caixa: 120, canos: [[-9, -9], [-3.4, -3], [3.4, 3], [9, 9]], ponta: 24, cor: "#ffb13c", som: "quadrupla", coice: 2 },
  verso: { nivel: 0, nome: "Frente e verso", bonus: true, dano: 1, junto: true, cadencia: 5, alcance: 185, vel: 5.8, abre: 4, pente: 60, recarga: 50, carga: 320, max: 560, caixa: 90, canos: [[0, 0], [0, 180]], ponta: 26, cor: "#9dff6a", som: "rajada", coice: 0.6 },
  canhao: { nivel: 0, nome: "Canhão", bonus: true, tipo: "onda", dano: 24, largura: 30, fura: true, cadencia: 12, alcance: 150, vel: 7.5, abre: 0, pente: 1, recarga: 80, carga: 24, max: 40, caixa: 6, canos: [0], ponta: 27, cor: "#ff8a3c", som: "canhao", coice: 8 },
  sniper: { nivel: 1, nome: "Sniper", dano: 12, cadencia: 12, alcance: 520, vel: 15, abre: 0, pente: 1, recarga: 105, carga: 18, max: 36, caixa: 6, canos: [0], ponta: 38, cor: "#8ff4ff", som: "sniper", coice: 6, laser: true, longo: true },
  misseis: { nivel: 1, nome: "Mísseis", bonus: true, tipo: "missil", dano: 18, raio: 85, cadencia: 12, alcance: 460, vel: 3.4, abre: 0, pente: 1, recarga: 85, carga: 18, max: 32, caixa: 5, canos: [-3.6, 3.6], ponta: 16, cor: "#ff5a4a", som: "missil", coice: 3 },
  choque: { nivel: 1, nome: "Choque", bonus: true, tipo: "choque", dano: 8, cadencia: 12, alcance: 140, pente: 1, recarga: 60, carga: 40, max: 70, caixa: 12, canos: [0], ponta: 0, cor: "#8fb4ff", som: "choque", coice: 0 }
};

// ---- os inimigos ----
// lado: o tamanho, para os tiros; vida; vel; tiro: quadros entre ataques; balas por ataque; ponta: do centro à boca do cano; bala: o tamanho do tiro
// voa: passa por cima dos fossos, anda para qualquer lado e só atira para a frente. giro: o quanto vira, por quadro
// esteira: é um tanque: só vira andando, e manobra de ré. torre: o quanto o canhão gira, por quadro. cobre: procura abrigo depois de atirar
const INIMIGOS = {
  pequeno: { peca: "drone", voa: true, lado: 20, vida: 3, vel: 1.75, giro: 0.075, tiro: 160, balas: 1, dano: 3, bala: 2, vbala: 3.6, ponta: 13, alcance: 190, choque: 2, pontos: 10, cai: 0.16 },
  medio: { peca: "blindado", esteira: true, lado: 26, vida: 11, vel: 1.05, giro: 0.027, torre: 0.04, tiro: 220, balas: 1, dano: 11, bala: 3.5, vbala: 3.8, ponta: 24, alcance: 280, cobre: true, choque: 6, pontos: 40, cai: 0.45 },
  grande: { peca: "pesado", esteira: true, lado: 38, vida: 32, vel: 0.62, giro: 0.016, torre: 0.024, tiro: 290, balas: 1, dano: 20, bala: 5, vbala: 3.6, ponta: 36, alcance: 330, choque: 12, pontos: 120, cai: 1 },
  torre: { peca: "guarita", fixo: true, lado: 20, vida: 8, vel: 0, torre: 0.05, tiro: 130, balas: 1, dano: 5, bala: 3, vbala: 3.2, ponta: 20, alcance: 260, choque: 0, pontos: 50, cai: 0.3 },      // T, nas bases
  canhao: { peca: "guaritaG", fixo: true, lado: 30, vida: 22, vel: 0, torre: 0.035, tiro: 190, balas: 3, dano: 5, bala: 3, vbala: 3.2, ponta: 30, alcance: 290, choque: 0, pontos: 120, cai: 0.7 },      // G
  centro: { fixo: true, lado: 44, vida: 70, vel: 0, tiro: 240, balas: 12, roda: true, dano: 5, bala: 2.5, vbala: 3.1, ponta: 26, alcance: 280, choque: 0, pontos: 1000, cai: 0 }      // N
};

// ---- opções ----
let opcoes = { som: true, tema: "esquema", fundo: "cor", baixo: "rajada", cima: "sniper" };
try { let g = JSON.parse((localStorage.getItem("robotank:ajustes") || localStorage.getItem("robospidertank:ajustes"))) || {}; if (!g.versao) delete g.tema; Object.assign(opcoes, g); } catch (e) {}
opcoes.versao = 2;                        // os ajustes de antes disso traziam o visual antigo como padrão
let recorde = 0; try { recorde = +(localStorage.getItem("robotank:recorde") || localStorage.getItem("robospidertank:recorde")) || 0; } catch (e) {}
function guardar() { try { localStorage.setItem("robotank:ajustes", JSON.stringify(opcoes)); localStorage.setItem("robotank:recorde", recorde); } catch (e) {} }
const TEMAS = { esquema: { nome: "Esquemático", q: 2 }, metal: { nome: "Metal", q: 1 } };      // q: o tamanho do pixel
if (!TEMAS[opcoes.tema]) opcoes.tema = "esquema"; if (!ARMAS[opcoes.baixo] || ARMAS[opcoes.baixo].nivel) opcoes.baixo = "rajada"; if (!ARMAS[opcoes.cima] || !ARMAS[opcoes.cima].nivel) opcoes.cima = "sniper";

// ---- contas de uso geral ----
const PI = Math.PI, DOIS = PI * 2;
function entre(a, b) { return a + Math.random() * (b - a); }
function um(v) { return v[Math.floor(Math.random() * v.length)]; }
function limite(v, a, b) { return v < a ? a : v > b ? b : v; }
function volta(a) { a %= DOIS; return a > PI ? a - DOIS : a < -PI ? a + DOIS : a; }
function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
function mistura(a, b, t) { return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }); }
function pinta(c, a) { return ((a === undefined ? 255 : a) << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; }
let semente = Math.floor(Math.random() * 1e9), origem = { x: 0, y: 0 };      // onde começou a partida: ali o terreno é livre
function acaso(x, y, s) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s + semente, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }      // de 0 a 1, sempre o mesmo para o mesmo lugar
function ruido(x, y, e, s) { x /= e; y /= e; let i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); let a = acaso(i, j, s), b = acaso(i + 1, j, s), c = acaso(i, j + 1, s), d = acaso(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }

// ======================================================================== O TERRENO
const LADO = 256, CASA = 16, NC = 16;     // o bloco, e as casas em que ele se divide (os muros ocupam casas inteiras)
const CHAO = 0, MURO = 1, ROCHA = 2, FOSSO = 3;      // muro e rocha barram tudo; o fosso barra quem anda, mas os tiros passam por cima
let muros = new Map(), dados = new Map(), figuras = new Map();

// ---- as bases: cada desenho é o quarto superior esquerdo; o resto é espelhado, com o centro no canto de baixo. Cada letra vale 32 x 32 pixels ----
//  # muro   ~ fosso   . piso   = portão   T torre fixa   G canhão fixo   N o centro, que é preciso destruir   (espaço) fora da base
const BASES = [
  { fecha: "#", mapa: String.raw`
#############===
#...............
#.T.............
#...............
#...............
#...............
#......##.....##
#......#........
#...............
#...............
#..........T....
#...............
=...............
=......#........
=......#.......N` },
  { fecha: "~", mapa: String.raw`
~~~~~~~~~~~~~===
~~~~~~~~~~~~~...
~~..............
~~..............
~~...T..........
~~..............
~~..............
~~.....####.....
~~.....#........
~~.....#.T......
~~..............
=...............
=...............
=..............N` },
  { fecha: "#", mapa: String.raw`
       #####===
      ##.......
     ##........
    ##.........
   ##..........
  ##....G......
 ##.........###
##.............
#..............
#..............
=..............
=.....#........
=.....#.......N` },
  { fecha: "#", mapa: String.raw`
#######===
#.........
#.T.......
#.........
#.........
#....#....
=.........
=.........
=........N` }
];
BASES.forEach(function (b) { b.mapa = b.mapa.slice(1).split("\n"); });
let bases = new Map();
function base(I, J) {                     // a base daquela parte do mundo, ou null
  let id = I + "," + J, B = bases.get(id); if (B !== undefined) return B; let r = function (k) { return acaso(I * 7 + k, J * 13 - k, 61); }, D = BASES[Math.floor(r(1) * BASES.length)], q = D.mapa, w = q[0].length * 2 - 1, h = q.length * 2 - 1, G = ENTRE_BASES, folga = 170;
  let x = Math.floor((I * G + w * 16 + folga + r(2) * (G - w * 32 - folga * 2)) / 16) * 16, y = Math.floor((J * G + h * 16 + folga + r(3) * (G - h * 32 - folga * 2)) / 16) * 16; if (Math.abs(x - origem.x) < w * 16 + 260 && Math.abs(y - origem.y) < h * 16 + 260) { bases.set(id, null); return null; }
  let c = []; for (let j = 0; j < h; j++) { let l = q[j < q.length ? j : h - 1 - j]; c.push((l + l.slice(0, -1).split("").reverse().join("")).split("")); }
  let lados = [0, 1, 2, 3].sort(function (a, b) { return r(10 + a) - r(10 + b); }).slice(0, Math.floor(r(4) * 3));      // até dois dos quatro portões nascem fechados
  c.forEach(function (l, j) { l.forEach(function (k, i) { if (k === "=" && ((lados.indexOf(0) >= 0 && j === 0) || (lados.indexOf(1) >= 0 && j === h - 1) || (lados.indexOf(2) >= 0 && i === 0) || (lados.indexOf(3) >= 0 && i === w - 1))) l[i] = D.fecha; }); });
  B = { x: x, y: y, w: w * 2, h: h * 2, cx: x / 16 - w, cy: y / 16 - h, c: c, caiu: false, guardas: null, perto: false, vista: false }; bases.set(id, B); return B;
}
function baseDe(x, y) { return base(Math.floor(x / ENTRE_BASES), Math.floor(y / ENTRE_BASES)); }
function casaDeBase(cx, cy) { let B = baseDe(cx * 16 + 8, cy * 16 + 8); if (!B) return " "; let i = cx - B.cx, j = cy - B.cy; return i < 0 || j < 0 || i >= B.w || j >= B.h ? " " : B.c[j >> 1][i >> 1]; }
function dentroDaBase(x, y, m) { let B = baseDe(x, y); return B && Math.abs(x - B.x) < B.w * 8 + m && Math.abs(y - B.y) < B.h * 8 + m ? B : null; }
function livreEm(x, y) { let d = Math.hypot(x - origem.x, y - origem.y), v = d < 300 ? (1 - d / 300) * 0.9 : 0, B = baseDe(x, y); if (B) { let e = Math.hypot(Math.max(0, Math.abs(x - B.x) - B.w * 8), Math.max(0, Math.abs(y - B.y) - B.h * 8)); if (e < 230) v = Math.max(v, (1 - e / 230) * 1.2); } return v; }      // em volta de quem começa e das bases, o terreno é livre
function rochaEm(x, y) { return ruido(x, y, 340, 1) * 0.84 + ruido(x, y, 110, 2) * 0.14 + ruido(x, y, 22, 3) * 0.02 - livreEm(x, y); }      // manchas grandes e bem separadas
function fossoEm(x, y) { return ruido(x, y * 1.4, 310, 4) * 0.89 + ruido(x, y, 80, 5) * 0.11 - livreEm(x, y) - Math.max(0, rochaEm(x, y) - ROCHAS + 0.2) * 1.5; }      // e nunca colados às rochas
let grupos = new Map();
function grupo(gx, gy) {                  // cada área de 32 x 32 casas tem, no máximo, uma construção, longe das beiradas
  let id = gx + "," + gy, L = grupos.get(id); if (L) return L; L = new Set(); grupos.set(id, L); let k = 0, r = function () { return acaso(gx * 31 + k++, gy * 17 + 5, 77); }; if (r() > MUROS) return L;
  let l = [], bloco = function (x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) l.push([x + i, y + j]); }, tipo = Math.floor(r() * 6), n = 9 + Math.floor(r() * 6), x = 5 + Math.floor(r() * 7), y = 5 + Math.floor(r() * 9);      // tudo com duas casas de espessura; as passagens têm nove
  if (tipo === 0) bloco(x, y + 4, n, 2); else if (tipo === 1) bloco(x + 6, y, 2, n); else if (tipo === 2) { bloco(x, y, n, 2); bloco(r() < 0.5 ? x : x + n - 2, y + 2, 2, 7); }
  else if (tipo === 3) { bloco(x, y, 5, 3); bloco(x + 14, y + 6, 3, 5); } else if (tipo === 4) { bloco(x, y, 3, 3); bloco(x + 12, y, 3, 3); bloco(x + 6, y + 12, 3, 3); } else bloco(x + 3, y + 2, 7, 5);
  let livre = l.every(function (c) { let X = (gx * 32 + c[0]) * 16 + 8, Y = (gy * 32 + c[1]) * 16 + 8; return livreEm(X, Y) < 0.05 && rochaEm(X, Y) < ROCHAS - 0.1 && fossoEm(X, Y) < FOSSOS - 0.1; }); if (livre) l.forEach(function (c) { L.add(c[1] * 32 + c[0]); }); return L;
}
function murosDo(bx, by) {                // que casas do bloco têm muro
  let id = bx + "," + by, m = muros.get(id); if (m) return m; m = new Uint8Array(NC * NC); muros.set(id, m); let L = grupo(bx >> 1, by >> 1), ox = (bx & 1) * 16, oy = (by & 1) * 16; if (L.size) for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) if (L.has((j + oy) * 32 + i + ox)) m[j * NC + i] = 1; return m;
}
function dadosDo(bx, by) {                // tipo: o que há em cada pixel. alt: a altura da rocha. fechada: as casas por onde os inimigos não passam
  let id = bx + "," + by, d = dados.get(id); if (d) return d;
  let tipo = new Uint8Array(LADO * LADO), alt = new Uint8Array(LADO * LADO), m = murosDo(bx, by), P = 4, n = LADO / P + 1, A = new Float32Array(n * n), B = new Float32Array(n * n), X = bx * LADO, Y = by * LADO, bc = new Array(NC * NC); for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) bc[j * NC + i] = casaDeBase(bx * NC + i, by * NC + j);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let x = X + i * P, y = Y + j * P; A[j * n + i] = rochaEm(x, y); B[j * n + i] = fossoEm(x, y);
  }
  for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) {
    let o = y * LADO + x, b = bc[(y >> 4) * NC + (x >> 4)]; if (b !== " ") { tipo[o] = b === "#" ? MURO : b === "~" ? FOSSO : CHAO; continue; } if (m[(y >> 4) * NC + (x >> 4)]) { tipo[o] = MURO; continue; } let i = x >> 2, j = y >> 2, u = (x & 3) / 4, v = (y & 3) / 4, k = j * n + i, l = function (T) { return (T[k] * (1 - u) + T[k + 1] * u) * (1 - v) + (T[k + n] * (1 - u) + T[k + n + 1] * u) * v; }, a = l(A);
    if (a > ROCHAS) { tipo[o] = ROCHA; alt[o] = Math.min(255, (a - ROCHAS) * 1100); } else if (l(B) > FOSSOS) tipo[o] = FOSSO;
  }
  let fechada = new Uint8Array(NC * NC); for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) { let c = 0; [[8, 8], [3, 3], [12, 3], [3, 12], [12, 12]].forEach(function (p) { if (tipo[(j * 16 + p[1]) * LADO + i * 16 + p[0]]) c++; }); if (c) fechada[j * NC + i] = 1; if (c) [[8, 8], [3, 3], [12, 3], [3, 12], [12, 12]].forEach(function (p) { if (barraTiro(tipo[(j * 16 + p[1]) * LADO + i * 16 + p[0]])) fechada[j * NC + i] = 2; }); }      // 1: só para quem anda; 2: também para quem voa
  d = { tipo: tipo, alt: alt, fechada: fechada, uso: 0 }; dados.set(id, d); return d;
}
let ub = null, ubx = 1e9, uby = 1e9;
function tipoEm(x, y) { x = Math.floor(x); y = Math.floor(y); let bx = x >> 8, by = y >> 8; if (bx !== ubx || by !== uby || !ub) { ub = dadosDo(bx, by); ubx = bx; uby = by; ub.uso = tempo; } return ub.tipo[((y & 255) << 8) + (x & 255)]; }
function casaFechada(cx, cy) { return dadosDo(cx >> 4, cy >> 4).fechada[((cy & 15) << 4) + (cx & 15)]; }
function barraTiro(t) { return t === MURO || t === ROCHA; }
function linhaLivre(x, y, X, Y) { let d = Math.hypot(X - x, Y - y), n = Math.ceil(d / 4); for (let i = 1; i < n; i++) if (barraTiro(tipoEm(x + (X - x) * i / n, y + (Y - y) * i / n))) return false; return true; }
function renovarMundo(x, y) { semente = Math.floor(Math.random() * 1e9); origem = { x: x, y: y }; muros.clear(); dados.clear(); figuras.clear(); obra = null; ub = null; regioes.clear(); bases.clear(); grupos.clear(); }

// ---- as cores: cada região do mundo tem as suas ----
//        chao, faixa, linha, sombra; topo e corpo das rochas; fundo do fosso; desenho do chão (de quanto em quanto há linhas, e a largura das faixas)
const REGIOES = [
  { nome: "Verde", chao: "#1f8a36", faixa: "#28983f", linha: "#5cc04e", sombra: "#0b4a1f", topo: "#fff3b8", corpo: "#c94fc0", corpoE: "#7a2583", muro: "#7f8fe8", fosso: "#07300f", linhas: 22, faixas: 0 },
  { nome: "Turquesa", chao: "#5cc9b6", faixa: "#6cd6c2", linha: "#2d8f8d", sombra: "#2a7f7c", topo: "#ffe14d", corpo: "#2f5fd0", corpoE: "#1b3a94", muro: "#3b57c4", fosso: "#10555a", linhas: 30, faixas: 0 },
  { nome: "Vermelha", chao: "#96301f", faixa: "#a63a24", linha: "#d9603a", sombra: "#4f130f", topo: "#ffe3a6", corpo: "#8c6bff", corpoE: "#5638bd", muro: "#8f74f5", fosso: "#36090a", linhas: 18, faixas: 36 },
  { nome: "Cinza", chao: "#8e939b", faixa: "#9ba0a8", linha: "#5f646e", sombra: "#50545d", topo: "#ffe45c", corpo: "#c8402e", corpoE: "#7f1f1a", muro: "#c4502f", fosso: "#2a2d35", linhas: 26, faixas: 0 },
  { nome: "Ocre", chao: "#e09a34", faixa: "#ecab47", linha: "#a9651c", sombra: "#94561a", topo: "#fff6cf", corpo: "#1f8d8b", corpoE: "#0f5558", muro: "#2a7f9c", fosso: "#5b2f0c", linhas: 24, faixas: 48 },
  { nome: "Violeta", chao: "#6a48b8", faixa: "#7753c6", linha: "#a27df0", sombra: "#37217a", topo: "#ffd9f0", corpo: "#f0762f", corpoE: "#a1410f", muro: "#e2549a", fosso: "#1f1152", linhas: 20, faixas: 0 }
];
REGIOES.forEach(function (R) { let c = {}; for (let k in R) c[k] = typeof R[k] === "string" && R[k][0] === "#" ? rgb(R[k]) : R[k]; R.c = c; });
let regioes = new Map();
function regiaoEm(x, y) {                 // o centro de região mais próximo decide
  let G = 1700, I = Math.floor(x / G), J = Math.floor(y / G), m = 1e18, q = 0; for (let j = J - 1; j <= J + 1; j++) for (let i = I - 1; i <= I + 1; i++) { let id = i * 100003 + j, c = regioes.get(id); if (!c) { let base = Math.floor(acaso(0, 0, 9) * 6); c = [(i + 0.2 + 0.6 * acaso(i, j, 21)) * G, (j + 0.2 + 0.6 * acaso(i, j, 22)) * G, (((i + j * 2 + base) % 6) + 6) % 6]; regioes.set(id, c); } let d = (c[0] - x) * (c[0] - x) + (c[1] - y) * (c[1] - y); if (d < m) { m = d; q = c[2]; } }
  return q;
}
const TRAMA = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) { return (v + 0.5) / 16 - 0.5; });      // o pontilhado que finge os tons que faltam
const ACO = ["#0d1016", "#1c212b", "#303744", "#475061", "#646f82", "#8791a3", "#adb6c5", "#d3dae4", "#ffffff"].map(rgb);
const F = 11;                             // a altura da face dos muros e das rochas, em pixels

// ---- a pintura de um bloco ----
const BORDA = 48, W = LADO + 2 * BORDA;
function pintor(bx, by) {
  let T = new Uint8Array(W * W), H = new Uint8Array(W * W), X = bx * LADO, Y = by * LADO;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {      // os vizinhos entram com uma beirada: as sombras passam de um bloco para o outro
    let d = dadosDo(bx + i, by + j), y0 = j < 0 ? LADO - BORDA : 0, y1 = j > 0 ? BORDA : LADO, x0 = i < 0 ? LADO - BORDA : 0, x1 = i > 0 ? BORDA : LADO; d.uso = tempo;
    for (let y = y0; y < y1; y++) { let o = (y + j * LADO + BORDA) * W + x0 + i * LADO + BORDA; T.set(d.tipo.subarray(y * LADO + x0, y * LADO + x1), o); H.set(d.alt.subarray(y * LADO + x0, y * LADO + x1), o); }
  }
  let metal = opcoes.tema === "metal", vazio = opcoes.fundo === "vazio", solido = new Uint8Array(W * W), aba = new Uint8Array(W * W), aci = new Uint8Array(W * W), esq = new Uint8Array(W * W), dir = new Uint8Array(W * W), som = new Uint8Array(W * W), i;
  for (i = 0; i < W * W; i++) solido[i] = T[i] === MURO || T[i] === ROCHA ? 1 : 0;
  for (i = W + 1; i < W * W; i++) { let t = T[i]; if (t) { aci[i] = T[i - W] === t || (solido[i] && solido[i - W]) ? Math.min(250, aci[i - W] + 1) : 1; esq[i] = T[i - 1] === t ? Math.min(250, esq[i - 1] + 1) : 1; } som[i] = solido[i] ? 12 : Math.max(0, som[metal ? i - W - 1 : i - W] - 1); }      // quantos pixels até a beirada, em cada direção
  for (i = W * W - W - 2; i >= 0; i--) { let t = T[i]; if (t) { aba[i] = T[i + W] === t || (solido[i] && solido[i + W]) ? Math.min(250, aba[i + W] + 1) : 1; dir[i] = T[i + 1] === t ? Math.min(250, dir[i + 1] + 1) : 1; } }
  let S = LADO + 1, c = document.createElement("canvas"); c.width = c.height = S; let g = c.getContext("2d"), im = g.createImageData(S, S), D = new Uint32Array(im.data.buffer), pinceis = REGIOES.map(function () { return null; });
  let bc = []; for (let j = 0; j < 17; j++) for (let i = 0; i < 17; i++) bc.push(casaDeBase(bx * NC + i, by * NC + j)); let Bq = [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]].map(function (q) { return baseDe(X + q[0], Y + q[1]); }).filter(Boolean)[0], regB = Bq ? regiaoEm(Bq.x, Bq.y) : 0, r00 = regiaoEm(X, Y), so = [[-75, -75], [128, -75], [331, -75], [-75, 128], [128, 128], [331, 128], [-75, 331], [128, 331], [331, 331]].every(function (p) { return regiaoEm(X + p[0], Y + p[1]) === r00; });      // o bloco inteiro numa região só?
  let feitas = 0; return function (linhas) {      // pinta mais algumas linhas; quando acaba, devolve a figura
  for (let y = feitas, y1 = Math.min(S, feitas + linhas); y < y1; y++) for (let x = 0; x < S; x++) {
    let wx = X + x, wy = Y + y, k = (y + BORDA) * W + x + BORDA, b = bc[(y >> 4) * 17 + (x >> 4)], r = b !== " " ? regB : so ? r00 : regiaoEm(wx + ruido(wx, wy, 30, 8) * 60 + TRAMA[(wx & 3) + (wy & 3) * 4] * 14, wy + ruido(wx, wy, 34, 7) * 60), Q = pinceis[r] || (pinceis[r] = pincel(REGIOES[r].c, metal, vazio));
    D[y * S + x] = Q(wx, wy, T[k], aci[k], aba[k], esq[k], dir[k], som[k], H, k, b);
  }
  feitas += linhas; if (feitas < S) return null; g.putImageData(im, 0, 0); return c; };
}
function rampa(cores) { return function (v, x, y, forca) { v = v * (cores.length - 1) + TRAMA[(x & 3) + (y & 3) * 4] * (forca === undefined ? 0.9 : forca) + 0.5; return cores[v < 0 ? 0 : v >= cores.length ? cores.length - 1 : v | 0]; }; }
function tons(lista) { return lista.map(function (c) { return pinta(c); }); }
function pincel(C, metal, vazio) {        // devolve a função que escolhe a cor de cada pixel
  let preto = [8, 9, 14], branco = [255, 255, 255], sombraV = pinta(preto, 88), nada = 0, linhaV = pinta([128, 134, 146], 84), faixaV = pinta([128, 134, 146], 26);
  let chao = pinta(C.chao), faixa = pinta(C.faixa), linha = pinta(C.linha), sombra = pinta(C.sombra);
  function noChao(x, y) { if (vazio) return (y & 31) === 0 ? 2 : 0; let l = ((y % C.linhas) + C.linhas) % C.linhas, b = C.faixas ? (((y % (C.faixas * 2)) + C.faixas * 2) % (C.faixas * 2)) < C.faixas : false; return l === 0 ? 2 : b ? 1 : 0; }
  if (!metal) {                           // ---- esquemático: poucas cores chapadas, em pixels grandes ----
    let topo = pinta(C.topo), corpo = pinta(C.corpo), corpoE = pinta(C.corpoE), muro = pinta(C.muro), muroE = pinta(mistura(C.muro, preto, 0.45)), degraus = vazio ? [pinta([150, 156, 170], 170), pinta(preto, 110), pinta(preto, 155), pinta(preto, 200), pinta(preto, 240)] : tons([mistura(C.linha, C.topo, 0.4), mistura(C.sombra, C.chao, 0.25), mistura(C.sombra, C.fosso, 0.6), mistura(C.fosso, preto, 0.35), mistura(C.fosso, preto, 0.85)]);
    let laje = vazio ? pinta([128, 134, 146], 120) : pinta(mistura(C.muro, branco, 0.42)), junta = vazio ? pinta([90, 96, 108], 150) : pinta(mistura(C.muro, branco, 0.18)), lajeS = vazio ? pinta(preto, 130) : pinta(mistura(C.muro, preto, 0.3)), amarelo = pinta([255, 209, 46]), escuro = pinta([23, 23, 27]);
    return function (x, y, t, aci, aba, esq, dir, som, H, k, b) {
      x &= ~1; y &= ~1; if (t === CHAO && b !== " ") return b === "=" ? (((x + y) >> 3) & 1 ? amarelo : escuro) : som ? lajeS : (x & 31) < 2 || (y & 31) < 2 ? junta : laje;
      if (t === MURO && b === "#" && aba > F && aci > 4 && (x & 15) > 5 && (x & 15) < 12 && (y & 15) > 5 && (y & 15) < 12) return topo;
      if (t === CHAO) { let q = noChao(x, y >> 1 << 1); if (som) return vazio ? sombraV : sombra; if (vazio) return q === 2 ? linhaV : q ? faixaV : nada; return q === 2 ? linha : q ? faixa : chao; }
      if (t === FOSSO) { let f = Math.min(aci, esq * 1.6, dir * 1.6, aba * 2.4); return aci <= 2 ? degraus[0] : degraus[f < 12 ? 1 : f < 24 ? 2 : f < 36 ? 3 : 4]; }      // degraus que escurecem até o fundo
      if (t === MURO) { if (aba <= F) return (x & 15) < 2 ? corpoE : muroE; return aci <= 4 ? topo : (x & 15) < 2 || (y & 15) < 2 ? muroE : muro; }
      if (aba <= F) return ((y >> 1) & 1) && ((x >> 1) + ((y >> 2) & 1) * 2) % 4 !== 0 ? corpo : corpoE;      // a face, em tijolos
      return Math.min(aci, esq, dir, aba - F) <= 5 ? topo : (y >> 1) % 6 === 0 && acaso(x >> 4, y, 31) < 0.6 ? corpoE : corpo;
    };
  }
  let solo = rampa(tons([mistura(C.chao, C.sombra, 0.75), mistura(C.chao, C.sombra, 0.4), C.chao, C.faixa, mistura(C.faixa, C.linha, 0.45), mistura(C.linha, branco, 0.12)])), soloS = rampa(tons([mistura(C.sombra, preto, 0.35), C.sombra, mistura(C.sombra, C.chao, 0.3), mistura(C.sombra, C.chao, 0.5)]));
  let terra = C.corpoE, luz = C.topo, pedra = rampa(tons([mistura(terra, preto, 0.72), mistura(terra, preto, 0.4), terra, mistura(terra, C.corpo, 0.55), C.corpo, mistura(C.corpo, luz, 0.35), mistura(C.corpo, luz, 0.7), luz]));
  let aco = rampa(tons(ACO.map(function (c) { return mistura(c, C.muro, 0.13); }))), ambar = rampa(tons([[70, 32, 6], [150, 78, 10], [226, 140, 20], [255, 196, 52], [255, 236, 150]])), funda = rampa(vazio ? [pinta(preto, 238), pinta(preto, 214), pinta(preto, 188), pinta(preto, 160), pinta(preto, 130), pinta([70, 76, 90], 130), pinta([150, 156, 170], 150)] : tons([mistura(C.fosso, preto, 0.88), mistura(C.fosso, preto, 0.5), C.fosso, mistura(C.fosso, C.sombra, 0.6), C.sombra, mistura(C.sombra, C.chao, 0.4), mistura(C.sombra, C.chao, 0.8), mistura(C.linha, C.topo, 0.45)]));
  let piso = rampa(tons([[26, 30, 38], [54, 60, 72], [88, 96, 110], [122, 131, 145], [152, 160, 172], [186, 193, 203]].map(function (c) { return mistura(c, C.muro, 0.3); })));
  return function (x, y, t, aci, aba, esq, dir, som, H, k, b) {      // ---- metal: tons em rampa, luz do alto à esquerda ----
    let n = acaso(x, y, 41);
    if (t === CHAO && b !== " ") {        // o piso das bases: placas grandes, chanfradas, e a faixa de aviso nos portões
      let u = x & 31, w = y & 31, v = 0.6 + (acaso(x >> 5, y >> 5, 50) - 0.5) * 0.16 + (acaso(x >> 4, y, 51) - 0.5) * 0.1; if (b === "=") return ((x + y) >> 3) & 1 ? ambar(som ? 0.35 : 0.72, x, y, 0.3) : aco(som ? 0.05 : 0.14, x, y); if (u === 0 || w === 0) v = 0.12; else if (u === 1 || w === 1) v += 0.24; else if (u === 31 || w === 31) v -= 0.18; if (u + w === 9 || (31 - u) + (31 - w) === 9) v -= 0.22;
      if (som) v = v * 0.5 - 0.06; if (vazio) return pinta(preto, som ? 130 : v < 0.3 ? 120 : v > 0.75 ? 30 : 66); return piso(v, x, y, 0.4);
    }
    if (t === CHAO) {
      let q = noChao(x, y), l = (((y - 1) % C.linhas) + C.linhas) % C.linhas === 0; if (vazio) return som ? sombraV : q === 2 ? linhaV : q ? faixaV : nada;
      let v = 0.42 + (ruido(x, y, 26, 42) - 0.5) * 0.34 + (n < 0.035 ? -0.25 : n > 0.975 ? 0.25 : 0) + (q === 1 ? 0.12 : 0); if (q === 2) v = 0.86; else if (l) v -= 0.28;
      let p = acaso(x >> 2, y >> 2, 43); if (p > 0.992) v += (x & 3) + (y & 3) < 3 ? 0.35 : -0.3;      // pedrinhas
      return som ? soloS(v, x, y) : solo(v, x, y);
    }
    if (t === FOSSO) {                    // um poço: as quatro paredes descem em camadas e escurecem até o fundo. A de cima, de frente para quem olha, é a mais alta
      let a = aci, b1 = esq * 1.7, c = dir * 1.7, d = aba * 2.6, o = ruido(x, y, 24, 52) * 9 - 4.5, f = Math.min(a, b1, c, d) + o * Math.min(1, Math.min(a, b1, c, d) / 8); if (aci <= 1) return funda(1, x, y); if (f >= 46) return funda(0.0, x, y);
      let q = Math.max(0, f) / 46, n0 = Math.floor(q * 4), u = q * 4 - n0, lado = Math.min(a, b1, c, d), v = [0.66, 0.47, 0.31, 0.17][n0];      // quatro patamares, cada um com a sua quina clara e a sombra embaixo
      if (lado === b1) v *= 0.72; else if (lado === c) v *= 1.18; else if (lado === d) v *= 1.05; v += u < 0.13 ? 0.24 * (1 - q * 0.7) : u > 0.72 ? -0.13 : 0; if (lado === a && acaso(x >> 1, (y >> 3) + n0, 44) < 0.22) v -= 0.09;
      return funda(v + (acaso(x, y, 54) - 0.5) * 0.05, x, y);
    }
    if (t === MURO) {
      let u = x & 15, w = y & 15, tipo = acaso(x >> 4, y >> 4, 46);
      if (aba <= F) { let d = F - aba, v = 0.62 - d * 0.045 + ((x & 7) === 0 ? -0.22 : (x & 7) === 1 ? 0.16 : 0); if (d === 0) v = 0.98; if (d === 1) v = 0.2; if (aba <= 2) v = 0.1; if (esq <= 1) v += 0.2; if (dir <= 1) v -= 0.25; return aco(v, x, y); }
      let v = 0.6 + 0.13 * Math.sin((x + y) * 0.17 + tipo * 9) + (acaso(x >> 3, y, 47) - 0.5) * 0.14; let seco = aba - F <= 1;
      if (u === 0 || w === 0) v = 0.24; else if (u === 1 || w === 1) v += 0.26; else if (u === 15 || w === 15) v -= 0.2;
      if (aci <= 1 || esq <= 1) v = 1; if (dir <= 1) v = 0.3; if (seco) v = 0.95;
      let a = Math.min(u, 15 - u + 1), b = Math.min(w, 15 - w + 1); if (a === 3 && b === 3) return aco(1, x, y); if ((u === 4 || u === 14) && (w === 4 || w === 14)) v = 0.15;
      if (b === "#") { if (u > 5 && u < 11 && w > 5 && w < 11) return u === 6 || w === 6 || u === 10 || w === 10 ? aco(0.08, x, y) : ambar(0.8, x, y); return aco(v + 0.12, x, y); }
      if (tipo < 0.12 && u > 1 && w > 1) return ((x + y) >> 2) & 1 ? ambar(0.35 + v * 0.5, x, y) : aco(0.14, x, y); if (tipo > 0.8 && u > 4 && u < 13 && w > 4 && w < 13) v = w & 1 ? 0.12 : 0.72;
      return aco(v, x, y);
    }
    if (aba <= F) { let d = F - aba, f = acaso(x >> 1, y >> 3, 48), v = 0.46 - d * 0.03 + (f < 0.22 ? -0.2 : f > 0.8 ? 0.14 : 0) + (dir <= 2 ? -0.15 : esq <= 2 ? 0.15 : 0); if (d === 0) v = 0.85; if (aba <= 1) v = 0; return pedra(v, x, y); }
    let h = H[k], gx = H[k + 2] - H[k - 2], gy = H[k + 2 * W] - H[k - 2 * W], v = 0.6 + limite((-gx * 0.6 - gy * 0.8) * -0.006, -0.26, 0.26) * -1 + (ruido(x, y, 7, 49) - 0.5) * 0.3, nivel = h / 34 | 0;      // em degraus, como curvas de nível
    if ((H[k + W] / 34 | 0) !== nivel || (H[k + 1] / 34 | 0) !== nivel) v += (H[k + W] < h || H[k + 1] < h ? -0.34 : 0.26); if (n < 0.05) v -= 0.2; let e = Math.min(aci, esq); if (e <= 1) v = 1; else if (e <= 3) v += 0.2; if (dir <= 2) v -= 0.25;
    return pedra(v, x, y);
  };
}

// ======================================================================== O TANQUE, EM PEÇAS
// Cada peça é um pequeno relevo: polígonos e círculos com altura (z), subida (e) e chanfro (b). O jogo gira o relevo e calcula a luz
// pixel a pixel. Por isso, o brilho do metal vem sempre do mesmo lado, qualquer que seja o giro.
// A frente aponta para a direita. m é o material: b metal quase branco, a aço claro, e aço escuro, y amarelo, n, v e t os inimigos: chumbo, vermelho e a esteira, o laranja, c luz ciano, p preto, d dourado, r rosa
const MATERIAIS = {
  k: ["#040506", "#0a0c10", "#161922", "#262b37", "#3b4252"], n: ["#08090d", "#13151d", "#20232e", "#303545", "#434a5e", "#5a637a", "#7d879e"], v: ["#4a0808", "#8a1010", "#cf2720", "#ff4a3d", "#ff8f80"], t: ["#262a35", "#3a404f", "#525a6c", "#6d768a"],
  p2: ["#1a1d24", "#262a33", "#343a45", "#474e5b"], b: ["#4d5462", "#747c8b", "#9aa2af", "#bcc2cc", "#d6dae1", "#e9ecf0", "#f7f8fa", "#ffffff"], y: ["#7a5200", "#b98100", "#efb400", "#ffd21f", "#ffe25c", "#fff0a0"],
  a: ["#10131a", "#232936", "#3d4657", "#5c677b", "#808b9f", "#a7b1c1", "#ced6e1", "#f3f6fa", "#ffffff"], e: ["#07080c", "#12151c", "#1f2430", "#303746", "#454e60", "#5f6a7f", "#8290a6", "#b9c3d2", "#eef2f7"],
  o: ["#3a1204", "#6e2405", "#a63a08", "#d9570f", "#ff7a1f", "#ff9f45", "#ffc886", "#ffeccd"], c: ["#0c8fb0", "#23c9ea", "#8ff4ff", "#ffffff"], p: ["#040506", "#0a0c10", "#141820", "#232936", "#3d4657"],
  d: ["#3b2404", "#6e4708", "#a87312", "#dba327", "#ffd257", "#ffedab", "#ffffff"], r: ["#3d0a38", "#751c6b", "#b03aa2", "#e567d2", "#ffa6f0", "#ffe3fb"]
};
const CHAPADO = { k: ["#1b1d29", "#1b1d29"], n: ["#14151f", "#30344a"], v: ["#b01f1a", "#ff3b2f"], t: ["#565d78", "#565d78"], b: ["#c3c9d8", "#ffffff"], y: ["#e0a800", "#ffd21f"], a: ["#9fb4ff", "#ffffff"], e: ["#23378f", "#3f5fe0"], o: ["#d9570f", "#ff8a24"], c: ["#8ff4ff", "#8ff4ff"], p: ["#17171b", "#17171b"], d: ["#dba327", "#ffe14d"], r: ["#e567d2", "#ffa6f0"] };
function caixa(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
const PECAS = {
  metal: {
    corpo: [{ p: [[33, -6.8], [-3, -19.6], [-16.5, -14.8], [-22.5, 0], [-16.5, 14.8], [-3, 19.6], [33, 6.8]], z: 0, e: 5, b: 1.6, m: "b" }, { p: [[30, -4.6], [12, -8.6], [12, 8.6], [30, 4.6]], z: 5, e: 1.6, b: 1, m: "b" },
      { tinta: [[21, -14], [25, -14], [25, 14], [21, 14]], m: "y" }, { tinta: [[17.6, -16], [19, -16], [19, 16], [17.6, 16]], m: "p2" }, { tinta: [[-3, -20], [4, -20], [-4, -10], [-11, -10]], m: "o" }, { tinta: [[-3, 20], [4, 20], [-4, 10], [-11, 10]], m: "o" }, { tinta: [[6, -20], [8, -20], [0, -10], [-2, -10]], m: "p2" }, { tinta: [[6, 20], [8, 20], [0, 10], [-2, 10]], m: "p2" },
      { p: caixa(-20, -4.6, -15, -0.8), z: 5, e: -3, b: 0.5, m: "p" }, { p: caixa(-20, 0.8, -15, 4.6), z: 5, e: -3, b: 0.5, m: "p" }, { p: caixa(27, -3, 30, -0.8), z: 7, e: 0.6, b: 0.4, m: "c" }, { p: caixa(27, 0.8, 30, 3), z: 7, e: 0.6, b: 0.4, m: "c" }, { c: [0, 0, 13.4], z: 4, e: 2, b: 1, m: "e" }],
    pata: [{ p: [[-8, -2.8], [7.6, -5.2], [7.6, 5.2], [-8, 2.8]], z: 0, e: 5, b: 1.2, m: "b" }, { p: [[-7, -0.2], [7, -0.2], [7, 4.2], [-7, 1.8]], z: 4.6, e: -0.9, b: 0.4, m: "b" }, { tinta: caixa(3.4, -6, 6, 6), m: "o" }],
    pe: [{ p: [[-4, -5.6], [8, 0], [-4, 5.6]], z: 0, e: 4, b: 1.2, m: "b" }, { p: caixa(-6, -5.6, -3.4, 5.6), z: 0, e: 5, b: 0.6, m: "e" }, { tinta: caixa(3.4, -5, 9, 5), m: "o" }],
    rajada: [{ p: caixa(8, -8.6, 25, -4.6), z: 1, e: 3, b: 1.2, m: "e" }, { p: caixa(8, 4.6, 25, 8.6), z: 1, e: 3, b: 1.2, m: "e" }, { p: caixa(8, -9.8, 14, -3.4), z: 1, e: 4, b: 1.2, m: "a" }, { p: caixa(8, 3.4, 14, 9.8), z: 1, e: 4, b: 1.2, m: "a" }, { c: [0, 0, 12.6], z: 1, e: 4, b: 1.4, m: "b" }, { c: [0, 0, 10.4], z: 4, e: 0.4, b: 0.4, m: "a" }, { tinta: caixa(-13, -2.4, -10, 2.4), m: "o" }],
    sniper: [{ p: caixa(8, -1.9, 40, 1.9), z: 1, e: 3, b: 1.6, m: "e" }, { p: caixa(9, -3.2, 17, 3.2), z: 1, e: 4, b: 1.2, m: "a" }, { p: caixa(36, -2.8, 40, 2.8), z: 1, e: 4, b: 1.2, m: "o" }, { p: [[-7.4, -3], [-5, -4], [10, -8], [10, 8], [-5, 4], [-7.4, 3]], z: 2, e: 6, b: 1.6, m: "b" }, { tinta: caixa(7, -9, 9, 9), m: "y" }, { p: [[-2, -1.8], [4, -3.4], [4, 3.4], [-2, 1.8]], z: 8, e: 1, b: 0.8, m: "c" }]
  },
  esquema: {
    corpo: [{ p: [[33, -6.8], [-3, -19.6], [-16.5, -14.8], [-22.5, 0], [-16.5, 14.8], [-3, 19.6], [33, 6.8]], z: 0, e: 4, b: 0.1, m: "e" }, { p: [[30, -4], [16, -9], [16, 9], [30, 4]], z: 5, e: 1, b: 0.1, m: "c" }, { p: caixa(-19, -5, -15, 5), z: 5, e: 1, b: 0.1, m: "y" }],
    pata: [{ p: [[-9, -4], [7, -6], [7, 6], [-9, 4]], z: 0, e: 4, b: 0.1, m: "b" }], pe: [{ p: [[-5, -8], [9, 0], [-5, 8]], z: 0, e: 4, b: 0.1, m: "y" }],
    rajada: [{ p: caixa(2, -10, 25, -4), z: 1, e: 2, b: 0.1, m: "a" }, { p: caixa(2, 4, 25, 10), z: 1, e: 2, b: 0.1, m: "a" }, { p: caixa(-11, -11, 11, 11), z: 1, e: 3, b: 0.1, m: "o" }],
    sniper: [{ p: caixa(2, -4, 40, 4), z: 1, e: 2, b: 0.1, m: "a" }, { p: [[-8, -4], [10, -9], [10, 9], [-8, 4]], z: 1, e: 4, b: 0.1, m: "d" }]
  }
};
// ---- os inimigos: o drone é o do BlackFox, na versão reta e na virada; os tanques têm três quadros de esteira ----
(function () {
  let asa = function (l) { let f = 0.56; return l.map(function (q) { return [-q[1] * f, q[0] * f]; }); }, E = { };
  let reta = [[[-2, 13.1], [-11, 25], [-24, 13.1], [-2, -25]], [[24, 13.1], [11, 25], [2, 13.1], [2, -25]]], esq = [[[0, 13.9], [-6.1, 25], [-15.6, 13.1], [-0.3, -24]], [[21.4, 13.1], [8.4, 25], [0, 13.9], [0.2, -24]]], espelho = esq.map(function (l) { return l.map(function (q) { return [-q[0], q[1]]; }); });
  [["drone", reta], ["droneE", esq], ["droneD", espelho]].forEach(function (d) { E[d[0]] = d[1].map(function (l) { return { p: asa(l), z: 1, e: 4, b: 1.6, m: "n" }; }).concat([{ p: caixa(-6, -2, 4, 2), z: 2, e: 4, b: 1, m: "v" }]); });
  let tanqueE = function (c, l, est, casco, faixa, k) { let f = []; [-1, 1].forEach(function (s) { let y0 = s > 0 ? l - est : -l; f.push({ p: caixa(-c, y0, c, y0 + est), z: 0, e: 3, b: 1.2, m: "k" }); for (let x = -c + k * 2; x < c - 1; x += 6) f.push({ tinta: caixa(x, y0 + 0.8, Math.min(c - 1, x + 2), y0 + est - 0.8), m: "t" }); }); return f.concat([{ p: casco, z: 3, e: 4, b: 2.2, m: "n" }, { tinta: caixa(faixa, -l, faixa + 3.4, l), m: "v2" }]); };
  for (let k = 0; k < 3; k++) { E["blindado" + k] = tanqueE(17, 13, 6, [[-16, -8], [11, -8], [17, -4], [17, 4], [11, 8], [-16, 8]], -14, k); E["pesado" + k] = tanqueE(24, 19, 8, [[-23, -12], [15, -12], [24, -6], [24, 6], [15, 12], [-23, 12]], -20, k); }
  Object.keys(E).forEach(function (n) { E[n].forEach(function (f) { if (f.m === "v2") { let xs = f.tinta.map(function (q) { return q[0]; }), a = Math.min.apply(null, xs), b = Math.max.apply(null, xs), h = n[0] === "b" ? 7 : 11; f.tinta = caixa(a, -h, b, h); f.m = "v"; } }); });
  let torreM = [{ p: caixa(5, -2.2, 24, 2.2), z: 1, e: 3, b: 1.6, m: "n" }, { p: caixa(19.6, -3.4, 24.4, 3.4), z: 1, e: 4, b: 1.2, m: "v" }, { p: [[-9, -5], [-5, -7], [5, -7], [10, -3.4], [10, 3.4], [5, 7], [-5, 7], [-9, 5]], z: 2, e: 5, b: 2, m: "n" }, { p: caixa(-4, -2.4, 1, 2.4), z: 7, e: 1, b: 0.6, m: "v" }];
  let torreG = [{ p: caixa(8, -3.6, 36, 3.6), z: 1, e: 4, b: 2, m: "n" }, { p: caixa(29, -5.4, 36.6, 5.4), z: 1, e: 5, b: 1.4, m: "v" }, { p: [[-15, -8], [-9, -11.4], [8, -11.4], [15, -5.4], [15, 5.4], [8, 11.4], [-9, 11.4], [-15, 8]], z: 2, e: 6, b: 2.4, m: "n" }, { p: caixa(-9, -4, -1, 4), z: 8, e: 1, b: 0.6, m: "v" }];
  E.blindadoT = torreM; E.pesadoT = torreG;
  E.guaritaT = torreM.concat([]); E.guaritaGT = [-7, 0, 7].map(function (l) { return { p: caixa(6, l - 2, 30, l + 2), z: 1, e: 3, b: 1.4, m: "n" }; }).concat([{ p: caixa(25, -10, 30, 10), z: 1, e: 4, b: 1.2, m: "v" }, { p: [[-14, -8], [-8, -13], [8, -13], [13, -9], [13, 9], [8, 13], [-8, 13], [-14, 8]], z: 2, e: 6, b: 2.4, m: "n" }, { p: caixa(-7, -4, 1, 4), z: 8, e: 1, b: 0.6, m: "v" }]);
  ["metal", "esquema"].forEach(function (k) { Object.assign(PECAS[k], E); });
})();
function cano(l, ang, de, ate, h) { let a = ang * PI / 180, c = Math.cos(a), s = Math.sin(a); return [[de, -h], [ate, -h], [ate, h], [de, h]].map(function (p) { return [p[0] * c - p[1] * s, p[0] * s + p[1] * c + l]; }); }      // um cano inclinado
Object.assign(PECAS.metal, {
  quadrupla: [[-9, -9], [-3.4, -3], [3.4, 3], [9, 9]].map(function (c) { return { p: cano(c[0], c[1], 4, 25, 1.7), z: 1, e: 3, b: 1.2, m: "e" }; }).concat([[-9, -9], [-3.4, -3], [3.4, 3], [9, 9]].map(function (c) { return { p: cano(c[0], c[1], 20, 24, 2.5), z: 1, e: 4, b: 1, m: "d" }; }), [{ p: [[-11, -8], [-5, -13], [9, -13], [13, -9], [13, 9], [9, 13], [-5, 13], [-11, 8]], z: 1, e: 4, b: 1.4, m: "b" }, { tinta: caixa(8, -14, 11, 14), m: "y" }]),
  verso: [{ p: caixa(-27, -2.6, 27, 2.6), z: 1, e: 3, b: 1.4, m: "e" }, { p: caixa(17, -4, 24, 4), z: 1, e: 4, b: 1.2, m: "a" }, { p: caixa(-24, -4, -17, 4), z: 1, e: 4, b: 1.2, m: "a" }, { p: [[-13, -6], [-6, -12], [6, -12], [13, -6], [13, 6], [6, 12], [-6, 12], [-13, 6]], z: 1, e: 4, b: 1.4, m: "b" }, { tinta: caixa(8, -13, 10.6, 13), m: "o" }, { tinta: caixa(-10.6, -13, -8, 13), m: "o" }],
  canhao: [{ p: caixa(4, -6, 26, 6), z: 1, e: 4, b: 2, m: "e" }, { p: [[19, -6.6], [28, -9], [28, 9], [19, 6.6]], z: 1, e: 5, b: 1.6, m: "b" }, { p: caixa(26, -5, 28.4, 5), z: 6, e: -4, b: 0.6, m: "p" }, { tinta: caixa(21, -10, 23.4, 10), m: "o" }, { p: [[-14, -8], [-8, -13], [9, -13], [13, -8], [13, 8], [9, 13], [-8, 13], [-14, 8]], z: 1, e: 5, b: 1.6, m: "b" }, { tinta: [[-12, -14], [-8, -14], [-8, 14], [-12, 14]], m: "y" }],
  misseis: [{ p: [[-10, -8.6], [13, -8.6], [15, -7], [15, 7], [13, 8.6], [-10, 8.6]], z: 2, e: 6, b: 1.6, m: "b" }, { p: caixa(-8, -0.7, 14, 0.7), z: 8, e: -2, b: 0.4, m: "p" }, { p: [[9, -6.4], [14, -6.4], [18.6, -3.8], [14, -1.2], [9, -1.2]], z: 3, e: 5, b: 1.8, m: "o" }, { p: [[9, 6.4], [14, 6.4], [18.6, 3.8], [14, 1.2], [9, 1.2]], z: 3, e: 5, b: 1.8, m: "o" }, { tinta: caixa(-7, -9, -4, 9), m: "y" }],
  choque: [{ c: [0, 0, 9.6], z: 2, e: 3, b: 1.2, m: "e" }, { p: caixa(-13, -1.6, 13, 1.6), z: 2, e: 3, b: 1, m: "b" }, { p: caixa(-1.6, -13, 1.6, 13), z: 2, e: 3, b: 1, m: "b" }, { c: [0, 0, 7], z: 5, e: 2, b: 1, m: "b" }, { c: [0, 0, 4.4], z: 7, e: 2.4, b: 2, m: "c" }, { c: [13, 0, 2], z: 5, e: 1, b: 1, m: "c" }, { c: [-13, 0, 2], z: 5, e: 1, b: 1, m: "c" }, { c: [0, 13, 2], z: 5, e: 1, b: 1, m: "c" }, { c: [0, -13, 2], z: 5, e: 1, b: 1, m: "c" }]
});
Object.assign(PECAS.esquema, {
  quadrupla: [[-10, -9], [-3.6, -3], [3.6, 3], [10, 9]].map(function (c) { return { p: cano(c[0], c[1], 4, 26, 2.4), z: 1, e: 2, b: 0.1, m: "a" }; }).concat([{ p: caixa(-11, -13, 11, 13), z: 1, e: 3, b: 0.1, m: "o" }]),
  verso: [{ p: caixa(-28, -4, 28, 4), z: 1, e: 2, b: 0.1, m: "a" }, { p: caixa(-10, -11, 10, 11), z: 1, e: 3, b: 0.1, m: "o" }], canhao: [{ p: caixa(4, -8, 28, 8), z: 1, e: 2, b: 0.1, m: "a" }, { p: caixa(-12, -12, 10, 12), z: 1, e: 3, b: 0.1, m: "o" }],
  misseis: [{ p: caixa(-10, -9, 12, 9), z: 1, e: 4, b: 0.1, m: "d" }, { p: [[10, -8], [20, -4], [10, 0]], z: 1, e: 5, b: 0.1, m: "o" }, { p: [[10, 8], [20, 4], [10, 0]], z: 1, e: 5, b: 0.1, m: "o" }], choque: [{ p: caixa(-14, -3, 14, 3), z: 1, e: 2, b: 0.1, m: "a" }, { p: caixa(-3, -14, 3, 14), z: 1, e: 2, b: 0.1, m: "a" }, { p: caixa(-7, -7, 7, 7), z: 1, e: 4, b: 0.1, m: "c" }]
});
function acaso2(x, y) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const RES = 3, RAIO = 42, TR = RAIO * 2 * RES;      // o relevo é calculado uma vez, com três medidas por pixel
let relevos = {}, girados = {};
function relevoDe(tema, nome) {
  let id = tema + nome; if (relevos[id]) return relevos[id]; let A = new Float32Array(TR * TR).fill(-1), M = new Array(TR * TR), L = PECAS[tema][nome];
  function dentro(p, x, y) { let m = 1e9, sinal = 0; for (let i = 0; i < p.length; i++) { let a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], d = ((x - a[0]) * dy - (y - a[1]) * dx) / Math.hypot(dx, dy); if (!sinal) { let c = p.reduce(function (s, q) { return [s[0] + q[0] / p.length, s[1] + q[1] / p.length]; }, [0, 0]); sinal = Math.sign((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) || 1; } m = Math.min(m, d * sinal); } return m; }      // quanto falta até a beirada; negativo do lado de fora
  L.forEach(function (f) { let c = f.sulco ? [[f.sulco[0], f.sulco[1]], [f.sulco[2], f.sulco[3]]] : f.c ? [[f.c[0] - f.c[2], f.c[1] - f.c[2]], [f.c[0] + f.c[2], f.c[1] + f.c[2]]] : f.tinta || f.p, faixa = function (k, sinal) { return limite(Math.round((sinal * Math.max.apply(null, c.map(function (q) { return sinal * q[k]; })) + sinal + RAIO) * RES), 0, TR); };      // só a área que a forma ocupa
    for (let j = faixa(1, -1), jf = faixa(1, 1), i0 = faixa(0, -1), i1 = faixa(0, 1); j < jf; j++) for (let i = i0; i < i1; i++) {
    let x = (i + 0.5) / RES - RAIO, y = (j + 0.5) / RES - RAIO, o = j * TR + i, d;
    if (f.sulco) { let s = f.sulco, vx = s[2] - s[0], vy = s[3] - s[1], q = limite(((x - s[0]) * vx + (y - s[1]) * vy) / (vx * vx + vy * vy), 0, 1); if (A[o] >= 0 && Math.hypot(x - s[0] - vx * q, y - s[1] - vy * q) < 0.5) A[o] -= 1.6; continue; }
    if (f.tinta) { if (A[o] >= 0 && dentro(f.tinta, x, y) >= 0 && M[o] !== "p") M[o] = f.m; continue; }
    d = f.c ? f.c[2] - Math.hypot(x - f.c[0], y - f.c[1]) : dentro(f.p, x, y); if (d < 0) continue; let h = f.z + f.e * Math.min(1, d / f.b); if (h >= A[o] || f.e < 0) { A[o] = Math.max(0, h); M[o] = f.m; }
  } });
  return relevos[id] = { A: A, M: M };
}
const CONTORNO = pinta([7, 8, 12]), RAMPAS = {}; Object.keys(MATERIAIS).forEach(function (k) { RAMPAS[k] = MATERIAIS[k].map(function (c) { return pinta(rgb(c)); }); });
const CHAPAS = {}; Object.keys(CHAPADO).forEach(function (k) { CHAPAS[k] = CHAPADO[k].map(function (c) { return pinta(rgb(c)); }); });
function girado(nome, ang) {              // a peça já girada e iluminada. Cada giro é pintado uma vez e guardado
  let tema = opcoes.tema, q = TEMAS[tema].q, N = tema === "metal" ? 72 : 24, a = ((Math.round(ang / DOIS * N) % N) + N) % N, id = tema + nome + a; if (girados[id]) return girados[id];
  let R = relevoDe(tema, nome), S = RAIO * 2 / q, c = document.createElement("canvas"), s = document.createElement("canvas"); c.width = c.height = s.width = s.height = S; let g = c.getContext("2d"), im = g.createImageData(S, S), D = new Uint32Array(im.data.buffer), ca = Math.cos(a / N * DOIS), sa = Math.sin(a / N * DOIS);
  let ler = function (u, v) { let i = Math.floor((u + RAIO) * RES), j = Math.floor((v + RAIO) * RES); return i < 0 || j < 0 || i >= TR || j >= TR ? -1 : j * TR + i; }, alt = function (x, y) { let o = ler(x * ca + y * sa, -x * sa + y * ca); return o < 0 ? -1 : R.A[o]; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let X = (x + 0.5) * q - RAIO, Y = (y + 0.5) * q - RAIO, o = ler(X * ca + Y * sa, -X * sa + Y * ca), h = o < 0 ? -1 : R.A[o]; if (h < 0) continue; let m = R.M[o];
    if (tema !== "metal") { if (alt(X, Y + q) < 0 || alt(X, Y - q) < 0 || alt(X + q, Y) < 0 || alt(X - q, Y) < 0) { D[y * S + x] = pinta([16, 19, 43]); continue; } D[y * S + x] = CHAPAS[m][alt(X, Y + q) < h - 0.4 || alt(X, Y + q) < 0 ? 0 : 1]; continue; }
    let hx = Math.max(0, alt(X + 0.7, Y)) - Math.max(0, alt(X - 0.7, Y)), hy = Math.max(0, alt(X, Y + 0.7)) - Math.max(0, alt(X, Y - 0.7)), n = Math.hypot(hx, hy, 1.7), nx = -hx / n, ny = -hy / n, nz = 1.7 / n;
    let dif = Math.max(0, nx * -0.5 + ny * -0.62 + nz * 0.6), esp = Math.pow(Math.max(0, nx * -0.28 + ny * -0.35 + nz * 0.89), 26), reflexo = 0.13 * Math.sin((X * 0.5 - Y) * 0.42 + h * 0.9);      // a faixa clara e escura do metal polido
    // o metal claro tem facetas chapadas e um leve escovado; o escuro, reflexos de metal polido
    let u = X * ca + Y * sa, l = -X * sa + Y * ca, v = m === "b" || m === "y" || m === "o" ? 0.2 + dif * 0.92 + (nz < 0.97 ? esp * 0.2 : 0) + reflexo * 0.25 + (acaso2(u >> 2, l * 2 | 0) - 0.5) * 0.1 : 0.06 + dif * 0.82 + (nz < 0.97 ? esp * 0.42 : 0) + reflexo * nz; if (m === "c") v = 0.75; if (alt(X, Y + 1) < 0 || alt(X + 1, Y) < 0 || alt(X, Y - 1) < 0 || alt(X - 1, Y) < 0) { D[y * S + x] = CONTORNO; continue; }
    let r = RAMPAS[m], w = v * (r.length - 1) + TRAMA[(x & 3) + (y & 3) * 4] * 0.45 + 0.5; D[y * S + x] = r[w < 0 ? 0 : w >= r.length ? r.length - 1 : w | 0];
  }
  g.putImageData(im, 0, 0); let e = s.getContext("2d"); e.drawImage(c, 0, 0); e.globalCompositeOperation = "source-in"; e.fillStyle = "#000"; e.fillRect(0, 0, S, S); return girados[id] = { cor: c, sombra: s };
}
function silhueta(f, corS) { if (f[corS]) return f[corS]; let c = document.createElement("canvas"); c.width = c.height = f.cor.width; let g = c.getContext("2d"); g.drawImage(f.cor, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = corS; g.fillRect(0, 0, c.width, c.height); return f[corS] = c; }

// ---- as patas: cada pé fica plantado no chão enquanto o corpo anda. Quando fica para trás, dá um passo ----
const PATAS = [[15, -9, 29, -26, 0], [1, -15, 1, -38, 1], [-12, -11, -28, -25, 0], [15, 9, 29, 26, 1], [1, 15, 1, 38, 0], [-12, 11, -28, 25, 1]];      // onde nasce cada pata, onde o pé descansa e em que grupo pisa (os grupos se revezam)
let tanque = newAstrObj(); tanque.materialState = "gaseous";
let T = { h: -PI / 2, vx: 0, vy: 0, vida: BLINDAGEM, pes: [], torres: [-PI / 2, -PI / 2], armas: [], nivel: 0, troca: 0, recuo: [0, 0], cano: 0, piscar: 0, passos: 0 };
function noMundo(x, y) { let c = Math.cos(T.h), s = Math.sin(T.h); return [tanque.x + x * c - y * s, tanque.y + x * s + y * c]; }
function plantar() { T.pes = PATAS.map(function (p) { let q = noMundo(p[2], p[3]); return { x: q[0], y: q[1], t: 0, de: q, para: q, alto: 0 }; }); }
function andarPatas() {
  let L = PATAS, v = Math.hypot(T.vx, T.vy), D = 10, noAr = [false, false]; if (T.pes.length !== L.length) plantar(); T.pes.forEach(function (p, i) { if (p.t > 0) noAr[L[i][4]] = true; });
  let erro = L.map(function (l, i) { let q = noMundo(l[2], l[3]); return Math.hypot(q[0] - T.pes[i].x, q[1] - T.pes[i].y); }), g = [0, 0]; erro.forEach(function (e, i) { g[L[i][4]] = Math.max(g[L[i][4]], T.pes[i].t ? 0 : e); });
  let vez = -1, lim = v > 0.2 ? 6 : 2.5; if (!noAr[0] && !noAr[1]) { if (g[0] > lim && g[0] >= g[1]) vez = 0; else if (g[1] > lim) vez = 1; }
  T.pes.forEach(function (p, i) {
    if (vez === L[i][4] && erro[i] > 1.5) { p.t = 1; p.de = [p.x, p.y]; } if (!p.t) return;
    let q = noMundo(L[i][2], L[i][3]), k = p.t / D, s = k * k * (3 - 2 * k), px = q[0] + T.vx * 5.6, py = q[1] + T.vy * 5.6; p.x = p.de[0] + (px - p.de[0]) * s; p.y = p.de[1] + (py - p.de[1]) * s; p.alto = Math.sin(k * PI) * 3; if (++p.t > D) { p.t = 0; p.alto = 0; p.bateu = true; }
  });
  T.pes.forEach(function (p, i) { let q = noMundo(L[i][2], L[i][3]), x = p.x - q[0], y = p.y - q[1], d = Math.hypot(x, y); if (d > 11) { p.x = q[0] + x / d * 11; p.y = q[1] + y / d * 11; } });      // nenhum pé vai mais longe que isso: é o que garante a FOLGA
  if (T.pes.some(function (p) { return p.bateu; })) { T.pes.forEach(function (p) { if (p.bateu && opcoes.fundo === "cor" && Math.random() < 0.5) poeira(p.x, p.y, 1); p.bateu = false; }); T.passos++; tocar("passo"); }
}
const TELA = 128; let telaT = document.createElement("canvas"), telaS = document.createElement("canvas");
function montarTanque() {                 // desenha o tanque numa tela pequena, em pixels inteiros; dela sai também a sombra
  let q = TEMAS[opcoes.tema].q, S = TELA / q, C = S / 2, metal = opcoes.tema === "metal"; if (telaT.width !== S) { telaT.width = telaT.height = telaS.width = telaS.height = S; } let g = telaT.getContext("2d"); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, S, S);
  let poe = function (nome, a, x, y, qual) { let f = girado(nome, a), m = RAIO / q; g.drawImage(f[qual || "cor"], Math.round(C + x / q - m), Math.round(C + y / q - m)); };
  let barra = function (x0, y0, x1, y1, m, corB) { let dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; g.fillStyle = corB; for (let y = Math.floor((Math.min(y0, y1) - m) / q); y <= (Math.max(y0, y1) + m) / q; y++) for (let x = Math.floor((Math.min(x0, x1) - m) / q); x <= (Math.max(x0, x1) + m) / q; x++) { let X = (x + 0.5) * q - x0, Y = (y + 0.5) * q - y0, a = X * ux + Y * uy; if (a >= 0 && a <= d && Math.abs(-X * uy + Y * ux) <= m) g.fillRect(C + x, C + y, 1, 1); } };
  PATAS.forEach(function (l, i) {         // a haste, a placa e, separada dela, a ponta que pisa: quando a pata se estica, a fresta aumenta
    let p = T.pes[i], h = noMundo(l[0], l[1]), hx = h[0] - tanque.x, hy = h[1] - tanque.y, fx = p.x - tanque.x, fy = p.y - tanque.y - p.alto, dx = fx - hx, dy = fy - hy, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, k = d - 14.6 - (d - 24) * 0.4;
    barra(hx - ux * 4, hy - uy * 4, fx, fy, metal ? 2.4 : 3, metal ? "#0a0c10" : "#10132b"); if (metal) barra(hx, hy, fx, fy, 0.9, "#5a6376"); poe("pe", a, fx, fy); poe("pata", a, hx + ux * k, hy + uy * k);
  });
  poe("corpo", T.h, 0, 0);
  T.armas.forEach(function (w, n) {       // as duas torres, uma sobre a outra, cada uma com a sua sombra
    let a = T.torres[n], r = T.recuo[n], x = -Math.cos(a) * r, y = -Math.sin(a) * r - n * 2; g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.42; poe(w.id, a, x + 2 + n, y + 3 + n, "sombra"); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; poe(w.id, a, x, y);
  });
  let e = telaS.getContext("2d"); e.globalCompositeOperation = "source-over"; e.clearRect(0, 0, S, S); e.drawImage(telaT, 0, 0); e.globalCompositeOperation = "source-in"; e.fillStyle = "#000"; e.fillRect(0, 0, S, S);
}

// ======================================================================== TIROS, BÔNUS E INIMIGOS
let mundo = newAstrObj(), palco = null, cam = newAstrObj(), vista = { l: 0, r: 0, t: 0, b: 0 }, tempo = 0; mundo.materialState = cam.materialState = "gaseous";
let estado = "menu", fimEm = 0, pontos = 0, baixas = 0, soltou = true, tremor = 0, aviso = null;
let tiros = [], inimigos = [], caixas = [], faiscas = [], marcas = [], rastros = [];
const noCanvas = !!document.getElementById("viewport");
function novaArma(id) { let A = ARMAS[id]; return { id: id, A: A, pente: A.pente, resta: A.carga - A.pente, espera: 0, recarga: 0, parada: 0 }; }
function total(w) { return w.pente + w.resta; }
function comecar() {
  for (let k = 0; k < 12; k++) { renovarMundo(tanque.x, tanque.y); tracar(); if (trilha.D.reduce(function (s, d) { return s + (d >= 0); }, 0) > NT * NT * 0.6 && !encosta(tanque.x, tanque.y)) break; }      // sorteia até achar um lugar de onde se possa ir longe
  tiros = []; inimigos = []; caixas = []; faiscas = []; marcas = []; rastros = []; pontos = baixas = feitas = 0; alvo = null; ondas = []; raios = []; aviso = null; Object.assign(T, { h: -PI / 2, vx: 0, vy: 0, vida: BLINDAGEM, torres: [-PI / 2, -PI / 2], armas: [novaArma(opcoes.baixo), novaArma(opcoes.cima)], nivel: 0, troca: 0, recuo: [0, 0], piscar: 0 }); plantar(); estado = "jogo"; soltou = false; tocar("comeca");
}
function trocarArma(n) { if (estado !== "jogo") return; if (n === undefined) n = 1 - T.nivel; if (n === T.nivel) return; T.nivel = n; T.troca = 10; tocar("troca"); }

// ---- o tanque ----
function empurrar(o, r, voa) {                 // tira um círculo de dentro do que barra o caminho. O círculo é conferido por inteiro, em anéis
  let grande = r > 20, n = grande ? 40 : 16, aneis = grande ? [1, 0.84, 0.66, 0.46, 0.24] : [1, 0.55], passo = grande ? 0.5 : 0.8;
  for (let k = 0; k < 12; k++) { let ex = 0, ey = 0, bate = 0; for (let i = 0; i < n; i++) { let a = i / n * DOIS, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < aneis.length; j++) if (barra(tipoEm(o.x + c * r * aneis[j], o.y + s * r * aneis[j]), voa)) { ex -= c; ey -= s; bate++; } } if (!bate) return k > 0; let d = Math.hypot(ex, ey); if (d < 0.01) return true; o.x += ex / d * passo; o.y += ey / d * passo; } return true;
}
function barra(t, voa) { return voa ? t === MURO || t === ROCHA : t > 0; }
function encosta(x, y) { for (let i = 0; i < 40; i++) { let a = i / 40 * DOIS; if (tipoEm(x + Math.cos(a) * (FOLGA - 1), y + Math.sin(a) * (FOLGA - 1))) return true; } return false; }
function moverTanque() {
  let k = mundo.keyMatrix, x = (k.d || k.right ? 1 : 0) - (k.a || k.left ? 1 : 0), y = (k.s || k.down ? 1 : 0) - (k.w || k.up ? 1 : 0), d = Math.hypot(x, y), vx = 0, vy = 0;
  if (d) { let a = Math.atan2(y, x), q = volta(a - T.h); if (q > PI / 2 + 0.01) q -= PI; else if (q < -PI / 2 - 0.01) q += PI; T.h = volta(T.h + limite(q, -GIRO, GIRO)); let f = 0.2 + 0.8 * Math.pow(Math.cos(q), 2); vx = x / d * VELOCIDADE * f; vy = y / d * VELOCIDADE * f; }      // para a frente ou para trás, só anda; para os lados, gira. Enquanto gira, anda devagar
  T.vx += (vx - T.vx) * 0.2; T.vy += (vy - T.vy) * 0.2; let ax = tanque.x, ay = tanque.y, p = { x: ax + T.vx, y: ay + T.vy }; empurrar(p, FOLGA);
  if (encosta(p.x, p.y) && !encosta(ax, ay)) p = { x: ax, y: ay };      // num canto sem saída, fica onde estava
  tanque.x = p.x; tanque.y = p.y; if (Math.abs(p.x - ax) < 0.05) T.vx *= 0.5; if (Math.abs(p.y - ay) < 0.05) T.vy *= 0.5; andarPatas();
}
function mirar() {
  let a = Math.atan2(mundo.mouseY - tanque.y, mundo.mouseX - tanque.x), n = T.nivel; if (palco.mouseInside || palco.mouseDown) T.torres[n] = volta(T.torres[n] + limite(volta(a - T.torres[n]), -0.24, 0.24));
  let o = 1 - n; T.torres[o] = volta(T.torres[o] + limite(volta(T.h - T.torres[o]), -0.03, 0.03));      // a torre em descanso volta devagar para a frente
  T.recuo[0] *= 0.7; T.recuo[1] *= 0.86; if (T.troca) T.troca--; if (T.piscar) T.piscar--;
  T.armas.forEach(function (w, i) { if (w.espera) w.espera--; w.parada++; if (w.recarga) { if (--w.recarga === 0) { let q = Math.min(w.A.pente - w.pente, w.resta); w.pente += q; w.resta -= q; tocar(i ? "pronto2" : "pronto"); } } else if (w.resta && (w.pente === 0 || (w.parada > 70 && w.pente < w.A.pente))) { w.recarga = w.A.recarga; if (w.pente === 0) tocar("recarga"); } });
  if (!palco.mouseDown) soltou = true; if (palco.mouseDown && soltou) disparar();
}
function disparar() {
  let w = T.armas[T.nivel], A = w.A; if (w.espera || T.troca) return; if (w.recarga && w.pente === 0) return;
  if (!w.pente) { w.espera = 24; tocar("vazia"); avisar("sem munição"); let o = T.armas[1 - T.nivel]; if (total(o)) { trocarArma(); } return; }
  let a = T.torres[T.nivel], canos = A.junto ? A.canos : [A.canos[T.cano++ % A.canos.length]], cb = Math.cos(a), sb = Math.sin(a);
  if (A.tipo === "choque") { let l = aoAlcance(A.alcance); if (!l.length) return; descarregar(l, A); }      // sem ninguém no raio, não gasta a carga
  w.recarga = 0; w.parada = 0; w.espera = A.cadencia; if (A.tipo === "choque") { w.pente--; tocar(A.som); return; }
  canos.forEach(function (k) {
    if (!w.pente) return; w.pente--; let l = k.length ? k[0] : k, dir = a + (k.length ? k[1] * PI / 180 : 0), c = Math.cos(dir), s = Math.sin(dir), x = tanque.x + c * A.ponta - sb * l, y = tanque.y + s * A.ponta + cb * l - T.nivel * 2, g = dir + entre(-1, 1) * A.abre * PI / 180; if (!linhaLivre(tanque.x, tanque.y, x, y)) { x = tanque.x + c * 8; y = tanque.y + s * 8; }
    tiros.push({ x: x, y: y, vx: Math.cos(g) * A.vel, vy: Math.sin(g) * A.vel, resta: A.alcance, dano: A.dano, cor: A.cor, meu: true, fura: A.fura, longo: A.longo, tipo: A.tipo, raio: A.raio, larg: A.largura, t: 0, feitos: [] });
    for (let i = 0; i < 2 + A.coice * 1.6; i++) faiscas.push({ x: x, y: y, vx: c * entre(0.5, 2.4) + entre(-0.7, 0.7), vy: s * entre(0.5, 2.4) + entre(-0.7, 0.7), t: 0, vida: entre(4, 11), r: entre(0.8, 2.2), cor: i % 2 ? "#ffffff" : A.cor });
  });
  T.recuo[T.nivel] = A.coice; if (A.coice > 3) { tremor = A.coice * 0.7; T.vx -= cb * 0.11 * A.coice; T.vy -= sb * 0.11 * A.coice; } tocar(A.som);
}
// ---- o choque, os mísseis e o canhão ----
let raios = [];
function aoAlcance(R) { return inimigos.filter(function (e) { return !e.morto && !e.cai && Math.hypot(e.x - tanque.x, e.y - tanque.y) < R + e.I.lado / 2 && linhaLivre(tanque.x, tanque.y, e.x, e.y); }); }
function descarregar(l, A) { l.forEach(function (e) { raios.push({ e: { x: e.x, y: e.y }, t: 0 }); acertar(e, { dano: A.dano, x: e.x, y: e.y, vx: e.x - tanque.x, vy: e.y - tanque.y, cor: A.cor, longo: true }); }); ondas.push({ x: tanque.x, y: tanque.y, t: 0, R: A.alcance, cores: ["#ffffff", A.cor], dura: 14 }); tremor = 3; }
function estourar(t) {                    // a explosão pega todos no raio; mais de longe, o dano é menor. Paredes protegem
  let x = t.x - t.vx * 1.5, y = t.y - t.vy * 1.5; ondas.push({ x: x, y: y, t: 0, R: t.raio, cores: ["#ffd21f", "#ff7a1f"], dura: 16 }); explodir(x, y, 40, ["#ffffff", "#ffe25a", "#ff7a1f", "#ff5a4a", "#5b5e69"]); marcar(x, y, 26); tremor = Math.max(tremor, 9); soar(x, y, "explosao");
  inimigos.slice().forEach(function (e) { let d = Math.max(0, Math.hypot(e.x - x, e.y - y) - e.I.lado / 2); if (e.morto || d > t.raio || (d > 14 && !linhaLivre(x, y, e.x, e.y))) return; acertar(e, { dano: t.dano * (1 - 0.55 * d / t.raio), x: e.x, y: e.y, vx: e.x - x, vy: e.y - y, cor: t.cor, longo: true }); });
}
function varrer(t) {                      // o tiro largo do canhão: atinge quem estiver na frente dele, em toda a largura
  let v = Math.hypot(t.vx, t.vy), ux = t.vx / v, uy = t.vy / v; inimigos.slice().forEach(function (e) { if (e.morto || t.feitos.indexOf(e) >= 0) return; let dx = e.x - t.x, dy = e.y - t.y, r = e.I.lado / 2; if (Math.abs(dx * ux + dy * uy) < r + 6 && Math.abs(-dx * uy + dy * ux) < r + t.larg && linhaLivre(t.x, t.y, e.x, e.y)) { t.feitos.push(e); acertar(e, t); } });
}
function ferir(q) { if (estado !== "jogo") return; T.vida -= q; T.piscar = 10; tremor = Math.max(tremor, 4); tocar("ferido"); if (T.vida <= 0) { T.vida = 0; estado = "fim"; fimEm = tempo; explodir(tanque.x, tanque.y, 46, ["#ffffff", "#ffe25a", "#ff7a1f", "#8791a3", "#1c212b"]); marcar(tanque.x, tanque.y, 24); tremor = 16; tocar("fim"); if (pontos > recorde) { recorde = pontos; guardar(); } } }
function avisar(t) { aviso = { texto: t, t: 0 }; }

// ---- os tiros ----
function moverTiros() {
  tiros = tiros.filter(function (t) {
    t.t++; if (t.tipo === "missil") { t.vx *= 1.012; t.vy *= 1.012; faiscas.push({ x: t.x - t.vx * 1.6, y: t.y - t.vy * 1.6, vx: entre(-0.25, 0.25), vy: entre(-0.25, 0.25), t: 0, vida: entre(14, 30), r: entre(1.4, 2.8), cor: t.t % 3 ? "#c9ced8" : "#ff9f45" }); }      // ganha velocidade e deixa fumaça
    let v = Math.hypot(t.vx, t.vy), n = Math.ceil(v / 3), x0 = t.x, y0 = t.y, vivo = true;
    for (let i = 0; i < n && vivo; i++) {
      t.x += t.vx / n; t.y += t.vy / n; t.resta -= v / n; if (t.resta <= 0) { vivo = false; if (t.tipo === "missil") estourar(t); break; }
      if (barraTiro(tipoEm(t.x, t.y))) { vivo = false; if (t.tipo === "missil") { estourar(t); break; } lascas(t.x - t.vx / n, t.y - t.vy / n, t.longo ? 9 : 3, t.cor); soar(t.x, t.y, "parede"); break; }
      if (t.tipo === "onda") varrer(t);
      else if (t.meu) for (let e of inimigos) { if (e.morto) continue; let r = e.I.lado / 2 + 1.5; if (Math.abs(e.x - t.x) < r && Math.abs(e.y - t.y) < r && t.feitos.indexOf(e) < 0) { if (t.tipo === "missil") { estourar(t); vivo = false; break; } t.feitos.push(e); acertar(e, t); if (!t.fura) { vivo = false; break; } } }
      else if (Math.hypot(tanque.x - t.x, tanque.y - t.y) < 21 && estado === "jogo") { vivo = false; lascas(t.x, t.y, 6, "#ffe25a"); ferir(t.dano); }
    }
    if (t.longo) rastros.push({ x: x0, y: y0, X: t.x, Y: t.y, t: 0, cor: t.cor }); return vivo;
  });
  raios = raios.filter(function (r) { return ++r.t < 14; }); rastros = rastros.filter(function (r) { return ++r.t < 12; });
}
function acertar(e, t) { if (e.morto) return; e.vida -= t.dano; e.clarao = 4; e.acordado = true; let v = Math.hypot(t.vx, t.vy) || 1, f = (t.longo || t.larg ? 5 : 0.7) * 10 / e.I.lado; if (!e.I.fixo) { e.kx += t.vx / v * f; e.ky += t.vy / v * f; } lascas(t.x, t.y, 3, t.cor); if (e.vida <= 0) morrer(e); else soar(e.x, e.y, "acerto"); }
function morrer(e) {                      // o quadrado se parte em quadrados menores
  e.morto = true; let l = e.I.lado, n = Math.max(2, Math.round(l / 6)); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let x = (i + 0.5) / n - 0.5, y = (j + 0.5) / n - 0.5; faiscas.push({ x: e.x + x * l, y: e.y + y * l, vx: x * 5 + e.kx * 0.4 + entre(-0.5, 0.5), vy: y * 5 + e.ky * 0.4 + entre(-0.5, 0.5), t: 0, vida: entre(22, 46), r: l / n / 2, cor: (i + j) % 3 ? "#262a3a" : "#ff3b2f", preto: true }); }
  explodir(e.x, e.y, 5 + l / 2, ["#ffffff", "#ffe25a", "#ff7a1f"]); marcar(e.x, e.y, l * 0.6); soar(e.x, e.y, l > 20 ? "explosao" : "estouro"); if (l > 20) tremor = 6;
  if (e.id === "centro") derrubar(e.base); if (estado !== "jogo") return; pontos += e.I.pontos; baixas++; if (Math.random() < e.I.cai) deixar(e.x, e.y, l > 20);
}
function lascas(x, y, n, c) { for (let i = 0; i < n; i++) faiscas.push({ x: x, y: y, vx: entre(-1.3, 1.3), vy: entre(-1.3, 1.3), t: 0, vida: entre(6, 14), r: entre(0.6, 1.2), cor: i % 2 ? "#ffffff" : c }); }
function explodir(x, y, n, cores) { for (let i = 0; i < n; i++) { let a = entre(0, DOIS), v = entre(0.3, 2.6); faiscas.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, vida: entre(12, 34), r: entre(1.2, 3.6), cor: um(cores) }); } }
function poeira(x, y, n) { let R = REGIOES[regiaoEm(x, y)]; for (let i = 0; i < n; i++) faiscas.push({ x: x + entre(-2, 2), y: y + entre(-2, 2), vx: entre(-0.3, 0.3), vy: entre(-0.3, 0.3), t: 0, vida: entre(8, 18), r: entre(0.8, 1.6), cor: R.linha }); }
function marcar(x, y, r) { let p = []; for (let i = 0; i < r * 3; i++) { let a = entre(0, DOIS), d = r * Math.pow(Math.random(), 0.7), X = Math.round(x + Math.cos(a) * d), Y = Math.round(y + Math.sin(a) * d); if (!tipoEm(X, Y)) p.push(X, Y); } marcas.push(p); if (marcas.length > 50) marcas.shift(); }

// ---- o que os inimigos deixam ----
function deixar(x, y, grande) {
  let livres = Object.keys(ARMAS).filter(function (id) { return ARMAS[id].bonus && !caixas.some(function (c) { return c.id === id; }) && !T.armas.some(function (w) { return w.id === id; }); }), a = T.armas.map(function (w) { return total(w) / w.A.max; }), n = a[0] <= a[1] ? 0 : 1, q;
  if (livres.length && Math.random() < (grande ? 0.5 : 0.08)) q = { tipo: "arma", id: um(livres) }; else if (T.vida < BLINDAGEM * 0.7 && Math.random() < 0.35) q = { tipo: "reparo" }; else q = { tipo: "municao", nivel: Math.random() < 0.75 ? n : 1 - n };
  caixas.push(Object.assign(q, { x: x, y: y, z: 0, t: 0 }));
}
function moverCaixas() {
  let seco = T.armas.every(function (w) { return total(w) < w.A.carga * 0.12; }); if (seco && tempo % 90 === 0 && caixas.filter(function (c) { return c.tipo === "municao" && Math.hypot(c.x - tanque.x, c.y - tanque.y) < 220; }).length < 1) { let p = lugarLivre(90, 170); if (p) caixas.push({ tipo: "municao", nivel: seco && total(T.armas[0]) > 60 ? 1 : 0, x: p[0], y: p[1], z: 160, t: 0 }); }      // quase sem munição nenhuma, cai uma caixa do céu
  let novas = []; caixas = caixas.filter(function (c) {
    c.t++; if (c.z > 0) { c.z = Math.max(0, c.z - 3); if (!c.z) { poeira(c.x, c.y, 8); soar(c.x, c.y, "caixa"); } return true; } if (estado !== "jogo" || c.t > 1500) return c.t <= 1500; let d = Math.hypot(c.x - tanque.x, c.y - tanque.y), serve = c.tipo !== "arma" && (c.tipo === "reparo" ? T.vida < BLINDAGEM : total(T.armas[c.nivel]) < T.armas[c.nivel].A.max); if (d < 95 && d > 1 && serve) { c.x += (tanque.x - c.x) / d * 2.6; c.y += (tanque.y - c.y) / d * 2.6; } if (c.solta) { if (d > 75) c.solta = false; return true; } if (d > 30) return true;      // de perto, a caixa vem até o tanque
    if (c.tipo === "reparo") { if (T.vida >= BLINDAGEM) return true; T.vida = Math.min(BLINDAGEM, T.vida + 50); avisar("blindagem +50"); }
    else if (c.tipo === "arma") { let A = ARMAS[c.id], w = c.w || novaArma(c.id), v = T.armas[A.nivel]; T.armas[A.nivel] = w; novas.push({ tipo: "arma", id: v.id, w: v, solta: true, x: c.x, y: c.y, z: 0, t: -1500 }); if (T.nivel !== A.nivel) trocarArma(A.nivel); avisar(A.nome + "!"); }
    else { let w = T.armas[c.nivel]; if (total(w) >= w.A.max) return true; let q = Math.min(w.A.caixa, w.A.max - total(w)); w.resta += q; avisar(w.A.nome + " +" + q); }
    tocar(c.tipo === "arma" ? "arma" : "pega"); lascas(c.x, c.y, 10, "#ffe25a"); return false;
  }).concat(novas);      // a arma trocada fica ali: dá para voltar e pegá-la
}

// ---- por onde andar: a distância até o tanque, casa por casa, contornando os obstáculos ----
const NT = 80; let trilha = null, trilhaAr = null;
function mapear(teto) {                   // teto 1: contorna tudo; 2: só o que barra quem voa
  let cx = Math.floor(tanque.x / CASA), cy = Math.floor(tanque.y / CASA), x0 = cx - NT / 2, y0 = cy - NT / 2, D = new Int16Array(NT * NT).fill(-1), F1 = [(NT / 2) * NT + NT / 2]; D[F1[0]] = 0;
  for (let k = 0; k < F1.length; k++) { let o = F1[k], x = o % NT, y = (o / NT) | 0, d = D[o] + 1; for (let q = 0; q < 4; q++) { let X = x + [1, -1, 0, 0][q], Y = y + [0, 0, 1, -1][q], p = Y * NT + X; if (X < 0 || Y < 0 || X >= NT || Y >= NT || D[p] >= 0 || casaFechada(x0 + X, y0 + Y) >= teto) continue; D[p] = d; F1.push(p); } } return { x: x0, y: y0, D: D };
}
function tracar() { trilha = mapear(1); trilhaAr = mapear(2); }
function falta(cx, cy, M) { M = M || trilha; if (!M) return -1; let x = cx - M.x, y = cy - M.y; return x < 0 || y < 0 || x >= NT || y >= NT ? -1 : M.D[y * NT + x]; }
function rumo(e, passos) {                // olha algumas casas à frente no caminho até o tanque, para não andar aos trancos
  let M = e.I.voa ? trilhaAr : trilha, cx = Math.floor(e.x / CASA), cy = Math.floor(e.y / CASA), d = falta(cx, cy, M), m = d < 0 ? 9999 : d, r = null;
  for (let k = 0; k < (passos || 1); k++) { let melhor = null; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { if (!i && !j) continue; let f = falta(cx + i, cy + j, M); if (f < 0 || (i && j && (falta(cx + i, cy, M) < 0 || falta(cx, cy + j, M) < 0))) continue; if (f < m) { m = f; melhor = [cx + i, cy + j]; } } if (!melhor) break; r = melhor; cx = r[0]; cy = r[1]; }
  return r ? Math.atan2(r[1] * CASA + 8 - e.y, r[0] * CASA + 8 - e.x) : null;
}
function lugarLivre(perto, longe) { for (let k = 0; k < 30; k++) { let a = entre(0, DOIS), d = entre(perto, longe), x = tanque.x + Math.cos(a) * d, y = tanque.y + Math.sin(a) * d, cx = Math.floor(x / CASA), cy = Math.floor(y / CASA); if (falta(cx, cy) > 0) return [cx * CASA + 8, cy * CASA + 8]; } return null; }
function surgir() {                       // sempre fora da tela, de qualquer lado
  let quer = Math.min(INIMIGOS_MAX, INIMIGOS_MIN + Math.floor(baixas / 10) + feitas), soltos = inimigos.filter(function (e) { return !e.I.fixo; }).length, aqui = dentroDaBase(tanque.x, tanque.y, 40); if (aqui && !aqui.caiu) quer = Math.min(quer, 3); if (soltos >= quer || !trilha) return; let fora = Math.min(Math.hypot(vista.r - vista.l, vista.b - vista.t) / 2, 480), p = lugarLivre(Math.min(fora, 480) * 0.72, fora + 110); if (!p || (p[0] > vista.l - 20 && p[0] < vista.r + 20 && p[1] > vista.t - 20 && p[1] < vista.b + 20) || dentroDaBase(p[0], p[1], 30)) return;
  let s = Math.random(), id = baixas > 7 && s < Math.min(0.2, 0.06 + baixas * 0.002) && !inimigos.some(function (e) { return e.id === "grande"; }) ? "grande" : s < 0.52 ? "pequeno" : "medio", n = id === "pequeno" ? 1 + Math.floor(Math.random() * 3) : 1;
  for (let i = 0; i < n; i++) inimigos.push(Object.assign(novoInimigo(id, p[0] + (i % 2) * 9, p[1] + (i >> 1) * 9), { acordado: Math.random() < 0.6, lado: Math.random() < 0.5 ? 1 : -1 }));      // uns vêm atrás do tanque; outros guardam o lugar até vê-lo
}
function novoInimigo(id, x, y) { return { id: id, I: INIMIGOS[id], x: x, y: y, vida: INIMIGOS[id].vida, kx: 0, ky: 0, espera: 60 + entre(0, 60), clarao: 0, ve: false, acordado: false, h: entre(-PI, PI), t: entre(-PI, PI), v: 0, vx: 0, vy: 0, re: 0, anda: 0, inclina: 0, lado: 1, abrigo: null, preso: 0, sono: 0, n: Math.floor(Math.random() * 60) }; }
// ---- as bases: os defensores existem enquanto o tanque está por perto, e quem morreu não volta ----
let alvo = null, feitas = 0, ondas = [];
function cuidarDasBases() {
  if (tempo % 15 === 0) { let I = Math.floor(tanque.x / ENTRE_BASES), J = Math.floor(tanque.y / ENTRE_BASES), m = 1e9; alvo = null; for (let j = J - 2; j <= J + 2; j++) for (let i = I - 2; i <= I + 2; i++) {
    let B = base(i, j); if (!B || B.caiu) continue; let d = Math.hypot(B.x - tanque.x, B.y - tanque.y); if (d < m) { m = d; alvo = B; }
    if (d < 1050 && !B.perto) { B.perto = true; if (!B.guardas) { B.guardas = []; B.c.forEach(function (l, y) { l.forEach(function (k, x) { let id = { T: "torre", G: "canhao", N: "centro" }[k]; if (id) { let e = novoInimigo(id, (B.cx + x * 2 + 1) * 16, (B.cy + y * 2 + 1) * 16); e.base = B; B.guardas.push(e); } }); }); } B.guardas.forEach(function (e) { if (!e.morto) inimigos.push(e); }); }
    else if (d > 1200 && B.perto) { B.perto = false; inimigos = inimigos.filter(function (e) { return e.base !== B; }); }
  } if (alvo && !alvo.vista && m < 620) { alvo.vista = true; avisar("base inimiga: destrua o centro"); } }
  ondas = ondas.filter(function (o) { return ++o.t < (o.dura || 50); });
}
function derrubar(B) {                    // sem o centro, a base inteira cai: cada defensor explode, do mais perto ao mais longe
  B.caiu = true; feitas++; tiros = tiros.filter(function (t) { return t.meu; }); tremor = 22; ondas.push({ x: B.x, y: B.y, t: 0 }); explodir(B.x, B.y, 60, ["#ffffff", "#ffe25a", "#ff7a1f", "#ff5a4a"]); marcar(B.x, B.y, 40); tocar("base"); avisar("base destruída! +" + INIMIGOS.centro.pontos);
  B.guardas.filter(function (e) { return !e.morto; }).sort(function (a, b) { return Math.hypot(a.x - B.x, a.y - B.y) - Math.hypot(b.x - B.x, b.y - B.y); }).forEach(function (e, i) { e.cai = 12 + i * 8; });
  let livres = Object.keys(ARMAS).filter(function (id) { return ARMAS[id].bonus && !caixas.some(function (c) { return c.id === id; }) && !T.armas.some(function (w) { return w.id === id; }); }), l = [{ tipo: "reparo" }, { tipo: "municao", nivel: 0 }, { tipo: "municao", nivel: 1 }]; if (livres.length) l.push({ tipo: "arma", id: um(livres) }); l.forEach(function (c, i) { let a = i / l.length * DOIS + PI / 4; caixas.push(Object.assign(c, { x: B.x + Math.cos(a) * 26, y: B.y + Math.sin(a) * 26, z: 0, t: -900 })); });
}
function abrigar(e) { let m = null, md = 1e9; for (let k = 0; k < 20; k++) { let a = k / 20 * DOIS, d = 26 + (k % 4) * 20, x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d; if (tipoEm(x, y) || casaFechada(Math.floor(x / CASA), Math.floor(y / CASA)) || linhaLivre(x, y, tanque.x, tanque.y) || !linhaLivre(e.x, e.y, x, y)) continue; if (d < md) { md = d; m = [x, y]; } } return m; }
function moverInimigos() {
  if (!trilha || tempo % 20 === 0) trilha = mapear(1); if (!trilhaAr || tempo % 20 === 10) trilhaAr = mapear(2); if (estado === "jogo") { cuidarDasBases(); if (tempo % 14 === 0) surgir(); }
  inimigos.forEach(function (e) {
    let I = e.I, dx = tanque.x - e.x, dy = tanque.y - e.y, d = Math.hypot(dx, dy) || 1, a = null, r = I.lado / 2; if (e.clarao) e.clarao--; if (e.coice) e.coice = e.coice > 0.3 ? e.coice * 0.85 : 0; e.espera = Math.max(0, e.espera - 1); if ((tempo + e.n) % 8 === 0) { e.ve = d < 400 && linhaLivre(e.x, e.y, tanque.x, tanque.y); if ((e.ve && d < 320) || (!I.fixo && ++e.sono > 110)) e.acordado = true; }      // quem guarda um lugar se cansa em 15 segundos
    let ativo = e.acordado && estado === "jogo", mira = Math.atan2(dy, dx); if (I.torre && e.ve && d < I.alcance * 1.2) e.t = volta(e.t + limite(volta(mira - e.t), -I.torre, I.torre)); else if (I.esteira) e.t = volta(e.t + limite(volta(e.h - e.t), -I.torre * 0.5, I.torre * 0.5));      // o canhão gira por conta própria
    if (I.fixo) {                         // não sai do lugar: vigia, atira e barra a passagem
      if (e.cai && --e.cai === 0) { morrer(e); return; } if (estado !== "jogo" || e.cai) return; if (e.ve && d < I.alcance && !e.espera && (!I.torre || Math.abs(volta(mira - e.t)) < 0.1)) { atirarEm(e, I.torre ? e.t : mira); e.espera = I.tiro + entre(0, 25); }
      let u = limite(tanque.x, e.x - r - 4, e.x + r + 4), v = limite(tanque.y, e.y - r - 4, e.y + r + 4), f = Math.hypot(tanque.x - u, tanque.y - v); if (f < FOLGA - 4 && f > 0.01) { let k = (FOLGA - 4 - f) / f, x = tanque.x + (tanque.x - u) * k, y = tanque.y + (tanque.y - v) * k; if (!encosta(x, y)) { tanque.x = x; tanque.y = y; } } return;
    }
    let X = e.x, Y = e.y; if (I.voa) voar(e, d, mira, ativo); else manobrar(e, d, mira, ativo);
    inimigos.forEach(function (o) { if (o === e || !!o.I.voa !== !!I.voa) return; let x = e.x - o.x, y = e.y - o.y, q = Math.hypot(x, y) || 0.1, f = r + o.I.lado / 2 + 5 - q; if (f > 0) { let k = Math.min(f, 0.9) * 0.6; e.x += x / q * k; e.y += y / q * k; } });
    e.x += e.kx; e.y += e.ky; e.kx *= 0.8; e.ky *= 0.8; let bateu = empurrar(e, Math.min(r, 14), I.voa); if (barra(tipoEm(e.x, e.y), I.voa)) { e.x = X; e.y = Y; }
    let andou = Math.hypot(e.x - X, e.y - Y); if (I.esteira && Math.abs(e.v) > 0.2 && andou < Math.abs(e.v) * 0.35) { if (++e.preso > 12) { e.preso = 0; e.re = e.re > 0 ? -45 : 50; e.lado *= -1; } } else if (bateu && I.voa) { if (++e.preso > 25) { e.preso = 0; e.lado *= -1; } } else e.preso = Math.max(0, e.preso - 1);
    let perto = I.voa ? 30 + r : 38 + r; if (d < perto && estado === "jogo") { e.x -= dx / d * Math.min(2, perto - d); e.y -= dy / d * Math.min(2, perto - d); if (barra(tipoEm(e.x, e.y), I.voa)) { e.x = X; e.y = Y; } if (d < perto - 8 && (tempo + e.n) % 45 === 0) ferir(I.choque); }
    if (d > 900) e.morto = true;
  });
  inimigos = inimigos.filter(function (e) { return !e.morto; });
}
// ---- o drone: vai de frente para onde se move; perto do tanque, vira-se para ele e desliza de lado, atirando só para a frente ----
function voar(e, d, mira, ativo) {
  let I = e.I, ax = 0, ay = 0, quer = e.h, luta = ativo && e.ve && d < I.alcance * 1.15;
  if (luta) { quer = mira; if ((tempo + e.n) % 100 === 0 && Math.random() < 0.7) e.lado *= -1; let f = d > I.alcance * 0.8 ? 0.8 : d < I.alcance * 0.55 ? -0.7 : 0, c = Math.cos(e.h), s = Math.sin(e.h); ax = c * f - s * e.lado * 0.75; ay = s * f + c * e.lado * 0.75; if (!e.espera && Math.abs(volta(mira - e.h)) < 0.14) { atirarEm(e, e.h); e.espera = I.tiro + entre(0, 50); } }
  else if (ativo) { let a = rumo(e, 4); if (a !== null) { quer = a; let k = Math.max(0.25, Math.cos(volta(a - e.h))); ax = Math.cos(a) * k; ay = Math.sin(a) * k; } }
  e.h = volta(e.h + limite(volta(quer - e.h), -I.giro, I.giro)); e.vx += (ax * I.vel - e.vx) * 0.06; e.vy += (ay * I.vel - e.vy) * 0.06; e.x += e.vx; e.y += e.vy; e.inclina = (-e.vx * Math.sin(e.h) + e.vy * Math.cos(e.h)) / I.vel;      // o quanto desliza de lado: positivo, para a direita
}
// ---- o tanque inimigo: a esteira só vira andando. Se o destino está atrás, dá ré virando, até poder seguir de frente ----
function manobrar(e, d, mira, ativo) {
  let I = e.I, a = null; if (ativo) {
    if (e.ve && d < I.alcance && !e.espera && Math.abs(volta(mira - e.t)) < 0.05) { atirarEm(e, e.t); e.espera = I.tiro + entre(0, 40); if (I.cobre) { let q = abrigar(e); if (q) e.abrigo = [q[0], q[1], entre(130, 200)]; } }
    if (e.abrigo) { let x = e.abrigo[0] - e.x, y = e.abrigo[1] - e.y; if (Math.hypot(x, y) > 10) a = Math.atan2(y, x); if (--e.abrigo[2] < 0) e.abrigo = null; }
    else if (e.ve && d < I.alcance * 0.85) { if ((tempo + e.n) % 260 === 0) e.lado *= -1; a = d < I.alcance * 0.42 ? mira + PI : mira + e.lado * (I.cobre ? 1.45 : 1.7); if (!I.cobre && d > I.alcance * 0.55 && (tempo + e.n) % 400 < 200) a = null; }      // de longe, o pesado às vezes para e só atira
    else a = rumo(e, 4);
  }
  let vai = 0, vira = 0; if (a !== null) { let q = volta(a - e.h), m = Math.abs(q); if (e.re > 0) { e.re--; if (m < 0.5) e.re = 0; } else if (e.re < 0) e.re++; else if (m > 1.35) e.re = 70; vai = e.re > 0 ? -0.75 : m > 0.8 ? 0.7 : 1; vira = limite(q * 3, -1, 1); }
  e.v += limite(vai * I.vel - e.v, -0.035, 0.035); e.h = volta(e.h + vira * I.giro * limite(Math.abs(e.v) / I.vel * 1.4 - 0.1, 0, 1)); e.x += Math.cos(e.h) * e.v; e.y += Math.sin(e.h) * e.v; e.anda += e.v; if (Math.abs(e.v) > 0.4 && tempo % 9 === 0 && opcoes.fundo === "cor") poeira(e.x - Math.cos(e.h) * I.lado * 0.6 * Math.sign(e.v), e.y - Math.sin(e.h) * I.lado * 0.6 * Math.sign(e.v), 1);
}
function atirarEm(e, a) { let I = e.I; e.coice = I.torre ? 5 : 2; if (I.torre || I.voa) for (let i = 0; i < I.bala * 2; i++) faiscas.push({ x: e.x + Math.cos(a) * I.ponta, y: e.y + Math.sin(a) * I.ponta, vx: Math.cos(a) * entre(0.4, 2) + entre(-0.5, 0.5), vy: Math.sin(a) * entre(0.4, 2) + entre(-0.5, 0.5), t: 0, vida: entre(5, 12), r: entre(0.8, 2), cor: i % 2 ? "#ffffff" : "#ff7a1f" }); for (let i = 0; i < I.balas; i++) { let g = I.roda ? a + i / I.balas * DOIS : a + (i - (I.balas - 1) / 2) * 0.22; let k = linhaLivre(e.x, e.y, e.x + Math.cos(g) * I.ponta, e.y + Math.sin(g) * I.ponta) ? I.ponta : 2; tiros.push({ x: e.x + Math.cos(g) * k, y: e.y + Math.sin(g) * k, vx: Math.cos(g) * I.vbala, vy: Math.sin(g) * I.vbala, resta: I.alcance * 1.4, dano: I.dano, r: I.bala, meu: false }); } soar(e.x, e.y, I.dano > 10 ? "canhaoDeles" : "deles"); }

// ======================================================================== O QUE SE VÊ
function medirVista() { let s = mundo.scale; vista = { l: palco.left / s, r: palco.right / s, t: palco.top / s, b: palco.bottom / s }; }
function camada(desenho) { let c = newAstrObj(); c.draw = desenho; mundo.addChild(c); return c; }
function naTela(x, y, m) { return x > vista.l - m && x < vista.r + m && y > vista.t - m && y < vista.b + m; }
let obra = null;
function porBloco(ctx, c, i, j) { let n = opcoes.fundo === "vazio" ? LADO : LADO + 1; ctx.drawImage(c, 0, 0, n, n, i * LADO, j * LADO, n, n); }      // com um pixel a mais, para não haver emendas
camada(function (ctx) {                   // o terreno: pinta os blocos que faltam, poucos por quadro
  if (!palco) return; medirVista(); ctx.imageSmoothingEnabled = false; let x0 = Math.floor(vista.l / LADO), x1 = Math.floor(vista.r / LADO), y0 = Math.floor(vista.t / LADO), y1 = Math.floor(vista.b / LADO), faltam = [];
  for (let j = y0 - 1; j <= y1 + 1; j++) for (let i = x0 - 1; i <= x1 + 1; i++) { let id = i + "," + j, f = figuras.get(id), dentro = i >= x0 && i <= x1 && j >= y0 && j <= y1; if (!f) { faltam.push([dentro ? 0 : 1, Math.hypot((i + 0.5) * LADO - cam.x, (j + 0.5) * LADO - cam.y), i, j]); if (dentro && opcoes.fundo === "cor") { ctx.fillStyle = REGIOES[regiaoEm(i * LADO + 128, j * LADO + 128)].chao; ctx.fillRect(i * LADO, j * LADO, LADO, LADO); } continue; } f.uso = tempo; if (dentro) porBloco(ctx, f.c, i, j); }
  faltam.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); let q = faltam[0], id = q && q[2] + "," + q[3]; if (q) {
    let pronta = function (q, c) { figuras.set(q[2] + "," + q[3], { c: c, uso: tempo }); if (!q[0]) porBloco(ctx, c, q[2], q[3]); };
    if (!figuras.size || tempo < 4) faltam.forEach(function (q) { if (!q[0]) pronta(q, pintor(q[2], q[3])(999)); });      // a primeira vez, tudo de uma vez
    else { if (!obra || (obra.id !== id && !q[0]) || figuras.has(obra.id)) obra = { id: id, q: q, f: pintor(q[2], q[3]) }; let c = obra.f(q[0] ? 20 : 110); if (c) { pronta(obra.q, c); obra = null; } }      // depois, um bloco por vez, em fatias, antes que ele apareça
  }
  if (tempo % 120 === 0) { let teto = Math.max(60, (x1 - x0 + 5) * (y1 - y0 + 5)); [[figuras, teto], [dados, teto * 2]].forEach(function (p) { if (p[0].size > p[1]) Array.from(p[0]).sort(function (a, b) { return a[1].uso - b[1].uso; }).slice(0, p[0].size - p[1]).forEach(function (q) { p[0].delete(q[0]); }); }); }      // esquece o que ficou longe
  ctx.fillStyle = "rgba(8,9,14,0.4)"; marcas.forEach(function (p) { if (p.length && naTela(p[0], p[1], 40)) for (let i = 0; i < p.length; i += 2) ctx.fillRect(p[i], p[i + 1], 2, 2); });
});
const ICONES = {                          // desenhos em pixels, uma letra por cor: b borda, c caixa, x sinal, l brilho
  rajada: ["............", ".x..x..x..x.", ".x..x..x..x.", ".l..l..l..l.", ".l..l..l..l.", ".l..l..l..l.", "............"], sniper: ["............", "............", ".xllllllx...", ".xlllllllxx.", ".xllllllx...", "............", "............"],
  reparo: ["....xxxx....", "....xxxx....", ".xxxxxxxxxx.", ".xxxxxxxxxx.", "....xxxx....", "....xxxx....", "............"], arma: ["............", "..xxxx......", ".xxxxxxllll.", ".xxxxxxllll.", "..xxxx......", "............", "............"],
  quadrupla: ["............", ".x.......ll.", "...xxxlll...", ".xxx.....ll.", ".xxx.....ll.", "...xxxlll...", ".x.......ll."], verso: ["............", "............", "..l......l..", ".lllxxxxlll.", "..l......l..", "............", "............"], canhao: ["............", ".xxxxx..l...", ".xxxxxx..l..", ".xxxxxx..ll.", ".xxxxxx..l..", ".xxxxx..l...", "............"],
  misseis: ["............", ".x..........", ".xxxxxxll...", ".xxxxxxxlll.", ".xxxxxxll...", ".x..........", "............"], choque: [".....xx.....", "....xx......", "...xxxxx....", "......xx....", ".....xx.....", "....xx......", "....x......."]
};
function porCaixa(ctx, c) {
  if (c.t > 1200 && c.t % 16 < 7) return; let x = Math.round(c.x), y = Math.round(c.y - (c.z || Math.abs(Math.sin(c.t * 0.07)) * 2)), arma = c.tipo === "arma", cx = arma ? "#b14be0" : c.tipo === "reparo" ? "#e8edf4" : c.nivel ? "#1f7fb0" : "#c98a12", clara = arma ? "#e29bff" : c.tipo === "reparo" ? "#ffffff" : c.nivel ? "#6fd4ff" : "#ffd257", sinal = c.tipo === "reparo" ? "#1f9d4d" : "#fff6cf", ic = ICONES[arma ? c.id : c.tipo === "reparo" ? "reparo" : c.nivel ? "sniper" : "rajada"];
  ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.fillRect(Math.round(c.x) - 8 + 3, Math.round(c.y) - 6 + 4, 18, 14); ctx.fillStyle = "#0a0c10"; ctx.fillRect(x - 9, y - 7, 18, 14); ctx.fillStyle = cx; ctx.fillRect(x - 8, y - 6, 16, 12); ctx.fillStyle = clara; ctx.fillRect(x - 8, y - 6, 16, 1); ctx.fillRect(x - 8, y - 6, 1, 12);
  ic.forEach(function (l, j) { for (let i = 0; i < 12; i++) if (l[i] !== ".") { ctx.fillStyle = l[i] === "x" ? sinal : clara; ctx.fillRect(x - 6 + i, y - 3 + j, 1, 1); } }); if (arma) { ctx.font = "bold 7px system-ui, sans-serif"; ctx.textAlign = "center"; let n = ARMAS[c.id].nome, w = ctx.measureText(n).width + 6; ctx.fillStyle = "#0a0c10"; ctx.fillRect(x - w / 2, y + 9, w, 9); ctx.fillStyle = "#ffffff"; ctx.fillText(n, x, y + 16); }
}
function porCentro(ctx, e) {              // o centro da base: um losango de energia que encolhe com o dano
  let v = e.vida / e.I.vida, r = 5 + 12 * v + Math.sin(tempo * 0.1) * 1.5, x = Math.round(e.x), y = Math.round(e.y); ctx.fillStyle = v < 0.35 && tempo % 10 < 5 ? "#ffffff" : "#ff7a1f"; for (let j = -Math.round(r); j <= r; j++) { let w = Math.round(r - Math.abs(j)); ctx.fillRect(x - w, y + j, w * 2 + 1, 1); } ctx.fillStyle = "#ffd21f"; r *= 0.55; for (let j = -Math.round(r); j <= r; j++) { let w = Math.round(r - Math.abs(j)); ctx.fillRect(x - w, y + j, w * 2 + 1, 1); }
  ctx.fillStyle = "#ffd21f"; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { ctx.fillRect(x + c[0] * 19 - 1, y + c[1] * 19 - 1, 3, 3); }); if (v < 1) { ctx.fillStyle = "#000"; ctx.fillRect(x - 23, y - 32, 46, 5); ctx.fillStyle = "#ff7a1f"; ctx.fillRect(x - 22, y - 31, Math.round(44 * v), 3); }
}
camada(function (ctx) {                   // caixas, inimigos e tanque
  if (!palco) return; ctx.imageSmoothingEnabled = false; caixas.forEach(function (c) { porCaixa(ctx, c); });
  inimigos.forEach(function (e) { if (!e.I.fixo || e.id === "centro") return; let l = e.I.lado + 8, x = Math.round(e.x - l / 2), y = Math.round(e.y - l / 2); ctx.fillStyle = "#17171b"; ctx.fillRect(x, y, l, l); ctx.fillStyle = "#ffd21f"; ctx.fillRect(x + 1, y + 1, l - 2, l - 2); ctx.fillStyle = "#8d95a6"; ctx.fillRect(x + 3, y + 3, l - 6, l - 6); });      // quem é fixo tem uma base amarela
  let q0 = TEMAS[opcoes.tema].q, vazio = opcoes.fundo === "vazio", poe = function (nome, a, x, y, modo, alfa) { let f = girado(nome, a), im = modo ? modo === "sombra" ? f.sombra : silhueta(f, modo) : f.cor, X = Math.round(x / q0) * q0 - RAIO, Y = Math.round(y / q0) * q0 - RAIO; if (alfa) ctx.globalAlpha = alfa; ctx.drawImage(im, X, Y, RAIO * 2, RAIO * 2); ctx.globalAlpha = 1; };
  let inteiro = function (nome, a, x, y, e) { if (vazio) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (k) { poe(nome, a, x + k[0] * q0, y + k[1] * q0, "#c3c8d4"); }); poe(nome, a, x, y, e.clarao ? "#ffffff" : ""); };      // sobre fundo desconhecido, um contorno claro
  let ordem = inimigos.slice().sort(function (a, b) { return (a.I.voa ? 1 : 0) - (b.I.voa ? 1 : 0); });      // os drones, por cima
  ordem.forEach(function (e) {
    let I = e.I; if (!naTela(e.x, e.y, 60)) return;
    if (!I.peca) { let l = I.lado, x = Math.round(e.x - l / 2), y = Math.round(e.y - l / 2), s = Math.round(2 + l / 6); ctx.fillStyle = "rgba(0,0,0,0.36)"; ctx.fillRect(x + s, y + s, l, l); if (vazio) { ctx.fillStyle = "#9aa0ac"; ctx.fillRect(x - 1, y - 1, l + 2, l + 2); } ctx.fillStyle = e.clarao > 3 ? "#ffffff" : "#000000"; ctx.fillRect(x, y, l, l); porCentro(ctx, e); return; }
    if (I.voa) { let n = I.peca + (e.inclina > 0.35 ? "D" : e.inclina < -0.35 ? "E" : ""), b = Math.sin((tempo + e.n * 7) * 0.08) * 1.5; poe(n, e.h, e.x + 8, e.y + 15 - b, "sombra", 0.32); if (Math.hypot(e.vx, e.vy) > 0.5) { ctx.fillStyle = tempo % 6 < 3 ? "#ff8a24" : "#ffd21f"; ctx.fillRect(Math.round((e.x - Math.cos(e.h) * 11) / 2) * 2 - 1, Math.round((e.y + b - Math.sin(e.h) * 11) / 2) * 2 - 1, 4, 4); } inteiro(n, e.h, e.x, e.y + b, e); return; }
    if (I.esteira) { let n = I.peca + ((Math.floor(e.anda / 2) % 3) + 3) % 3; poe(n, e.h, e.x + 4, e.y + 6, "sombra", 0.4); inteiro(n, e.h, e.x, e.y, e); }
    let k = e.coice || 0, x = e.x - Math.cos(e.t) * k, y = e.y - 1 - Math.sin(e.t) * k; poe(I.peca + "T", e.t, x + 3, y + 5, "sombra", 0.4); if (!vazio) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (c) { poe(I.peca + "T", e.t, x + c[0] * q0, y + c[1] * q0, "#5d6581"); }); inteiro(I.peca + "T", e.t, x, y, e);
  });
  if (estado === "fim") return; let q = TEMAS[opcoes.tema].q; montarTanque(); let x = Math.round(tanque.x / q) * q - TELA / 2, y = Math.round(tanque.y / q) * q - TELA / 2; ctx.globalAlpha = 0.4; ctx.drawImage(telaS, x + 5, y + 8, TELA, TELA); ctx.globalAlpha = T.piscar && T.piscar % 4 < 2 ? 0.45 : 1; ctx.drawImage(telaT, x, y, TELA, TELA); ctx.globalAlpha = 1;
});
camada(function (ctx) {                   // tiros, faíscas e a mira
  if (!palco) return; let P = function (x, y, r, c) { ctx.fillStyle = c; let d = Math.max(1, Math.round(r * 2)); ctx.fillRect(Math.round(x - r), Math.round(y - r), d, d); };
  ondas.forEach(function (o) { let r = o.R ? o.R * Math.sqrt(o.t / o.dura) : o.t * 6, C = o.cores || ["#ffd21f", "#ff7a1f"], n = o.R ? 72 : 120; for (let i = 0; i < n; i++) { let a = i / n * DOIS; P(o.x + Math.cos(a) * r, o.y + Math.sin(a) * r, o.R ? 2.4 - o.t / o.dura * 1.6 : 3 - o.t / 20, C[i % 2]); } });
  raios.forEach(function (r) { for (let f = 0; f < 2; f++) { let x = tanque.x, y = tanque.y - 2, dx = r.e.x - x, dy = r.e.y - y, d = Math.hypot(dx, dy) || 1, n = Math.max(3, Math.round(d / 11)), px = x, py = y; for (let i = 1; i <= n; i++) { let k = i === n ? 0 : entre(-8, 8), X = x + dx * i / n - dy / d * k, Y = y + dy * i / n + dx / d * k, m = Math.ceil(Math.hypot(X - px, Y - py) / 1.5); for (let j = 0; j < m; j++) P(px + (X - px) * j / m, py + (Y - py) * j / m, f ? 0.5 : 1.2 - r.t * 0.05, f ? "#ffffff" : "#6f9bff"); px = X; py = Y; } } });
  rastros.forEach(function (r) { let n = Math.ceil(Math.hypot(r.X - r.x, r.Y - r.y) / 2); for (let i = 0; i < n; i++) if ((i + r.t) % (r.t > 5 ? 3 : 1) === 0) P(r.x + (r.X - r.x) * i / n, r.y + (r.Y - r.y) * i / n, r.t < 4 ? 1 : 0.5, r.t < 3 ? "#ffffff" : r.cor); });
  tiros.forEach(function (t) { if (!t.meu) { let r = t.r || 2; P(t.x, t.y, r + 1, "#0a0c10"); if (r > 3) { P(t.x - t.vx * 1.5, t.y - t.vy * 1.5, r * 0.7, "#ff7a1f"); P(t.x - t.vx * 3, t.y - t.vy * 3, r * 0.4, "#ffd21f"); } P(t.x, t.y, r, tempo % 6 < 3 ? "#ff3b2f" : "#ffb13c"); return; } if (t.longo) return; let v = Math.hypot(t.vx, t.vy), ux = t.vx / v, uy = t.vy / v;
    if (t.tipo === "missil") { for (let i = -7; i <= 7; i++) { let m = i > 4 ? 1 : i < -4 ? 2.6 : 1.7; P(t.x + ux * i, t.y + uy * i, m + 1, "#0a0c10"); } for (let i = -7; i <= 7; i++) P(t.x + ux * i, t.y + uy * i, i > 4 ? 0.8 : i < -4 ? 2 : 1.4, i > 3 ? "#ff5a4a" : i < -4 ? "#8d95a6" : "#ffffff"); P(t.x - ux * 9, t.y - uy * 9, 1.5 + tempo % 3 * 0.6, "#ffd21f"); return; }
    if (t.tipo === "onda") { for (let c = 0; c < 3; c++) for (let i = -14; i <= 14; i++) { let l = i / 14 * t.larg, f = -Math.pow(i / 14, 2) * 13 - c * 5; P(t.x + ux * f - uy * l, t.y + uy * f + ux * l, 2.6 - c * 0.7, c ? (c === 1 ? "#ffd21f" : t.cor) : "#ffffff"); } return; } for (let i = 0; i < 4; i++) P(t.x - t.vx / v * i * 1.6, t.y - t.vy / v * i * 1.6, 1, i ? t.cor : "#ffffff"); });
  faiscas.forEach(function (f) { P(f.x, f.y, f.r * (1 - 0.6 * f.t / f.vida), f.cor); }); if (estado !== "jogo") return;
  let w = T.armas[T.nivel], A = w.A, a = T.torres[T.nivel], c = Math.cos(a), s = Math.sin(a), mx = mundo.mouseX, my = mundo.mouseY, d = Math.hypot(mx - tanque.x, my - tanque.y), chega = d < A.alcance + A.ponta, toque = palco.stick && !palco.mouseInside;
  let anel = function (x, y, R, c, n) { for (let i = 0; i < n; i++) if ((i + (tempo >> 3)) % 2) { let g = i / n * DOIS; P(x + Math.cos(g) * R, y + Math.sin(g) * R, 0.6, c); } };
  if (A.tipo === "choque") { anel(tanque.x, tanque.y, A.alcance, w.pente ? A.cor : "#6b7280", 90); if (w.pente) aoAlcance(A.alcance).forEach(function (e) { let r = e.I.lado / 2 + 4; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (k) { P(e.x + k[0] * r, e.y + k[1] * r, 1.2, A.cor); }); }); }      // até onde vai o choque, e quem ele pega
  if (A.laser) { let i = A.ponta + 4, claro = "rgba(255,70,70,0.85)"; for (; i < A.alcance; i += 6) { let x = tanque.x + c * i, y = tanque.y + s * i; if (barraTiro(tipoEm(x, y))) break; if (((i / 6) | 0) % 2 === (tempo >> 3) % 2) P(x, y, 0.5, claro); } }      // a mira a laser do sniper
  if (!palco.mouseInside && !palco.mouseDown) return; mx = Math.round(mx); my = Math.round(my); let cor = w.recarga && !w.pente ? "#ff7a1f" : chega ? "#ffffff" : "#ff5a4a", r = A.laser ? 5 : 7, risco = function (x, y, l, h) { ctx.fillStyle = "#0a0c10"; ctx.fillRect(x - 1, y - 1, l + 2, h + 2); ctx.fillStyle = cor; ctx.fillRect(x, y, l, h); };
  risco(mx - r - 4, my, 5, 1); risco(mx + r, my, 5, 1); risco(mx, my - r - 4, 1, 5); risco(mx, my + r, 1, 5); if (A.laser) risco(mx, my, 1, 1); if (A.tipo === "missil" && chega) anel(mx, my, A.raio, "#ff5a4a", 60); if (A.tipo === "onda") [-1, 1].forEach(function (k) { for (let i = A.ponta + 6; i < A.alcance; i += 9) P(tanque.x + c * i - s * k * A.largura, tanque.y + s * i + c * k * A.largura, 0.6, A.cor); });
  if (w.recarga && !w.pente) { let q = 1 - w.recarga / A.recarga; ctx.fillStyle = "#0a0c10"; ctx.fillRect(mx - 11, my + r + 8, 23, 4); ctx.fillStyle = "#ff7a1f"; ctx.fillRect(mx - 10, my + r + 9, Math.round(21 * q), 2); }
});
// ---- letras em pixels: o texto é escrito pequeno e ampliado sem suavizar ----
let letreiros = {};
function pixels(ctx, texto, x, y, tam, corT, e, alinha) {
  let id = texto + "|" + tam + "|" + corT, l = letreiros[id]; if (!l) { let c = document.createElement("canvas"), g = c.getContext("2d"), Fo = "900 " + tam + "px 'Arial Black', Impact, system-ui, sans-serif"; g.font = Fo; c.width = Math.ceil(g.measureText(texto).width) + 6; c.height = Math.ceil(tam * 1.35); g.font = Fo; g.fillStyle = "#fff"; g.fillText(texto, 2, tam); let im = g.getImageData(0, 0, c.width, c.height), v = rgb(corT); for (let i = 0; i < im.data.length; i += 4) { let a = im.data[i + 3] > 120; im.data[i] = v[0]; im.data[i + 1] = v[1]; im.data[i + 2] = v[2]; im.data[i + 3] = a ? 255 : 0; } g.putImageData(im, 0, 0); if (Object.keys(letreiros).length > 80) letreiros = {}; l = letreiros[id] = c; }
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(l, x - (alinha === "left" ? 0 : l.width * e / 2), y - tam * e, l.width * e, l.height * e); ctx.restore();
}
const LISTRAS = ["#2f62e6", "#23a06b", "#ffe14d", "#ff8a24", "#d8332b"];
function quadro(ctx, w, h) { ctx.fillStyle = "#000"; ctx.fillRect(-w / 2, -h / 2, w, h); LISTRAS.forEach(function (c, i) { ctx.fillStyle = c; ctx.fillRect(-w / 2, h / 2 - 20 + i * 4, w, 4); }); }
camada(function (ctx) {                   // letreiros, sempre do mesmo tamanho na tela
  if (!palco) return; let s = mundo.scale, L = (vista.r - vista.l) * s, H = (vista.b - vista.t) * s; ctx.save(); ctx.translate((vista.l + vista.r) / 2, (vista.t + vista.b) / 2); ctx.scale(1 / s, 1 / s); ctx.textAlign = "center"; let fonte = function (t, n) { ctx.font = (n ? "bold " : "") + t + "px system-ui, sans-serif"; ctx.fillStyle = "#fff"; };
  if (estado === "jogo") {                // quem está fora da tela, e de que lado
    inimigos.forEach(function (e) { let x = (e.x - (vista.l + vista.r) / 2) * s, y = (e.y - (vista.t + vista.b) / 2) * s; if (Math.abs(x) < L / 2 && Math.abs(y) < H / 2 || !e.acordado) return; let k = Math.min((L / 2 - 14) / Math.max(1, Math.abs(x)), (H / 2 - 14) / Math.max(1, Math.abs(y))), t = 8 + e.I.lado / 4; ctx.fillStyle = "#fff"; ctx.fillRect(x * k - t / 2 - 2, y * k - t / 2 - 2, t + 4, t + 4); ctx.fillStyle = "#000"; ctx.fillRect(x * k - t / 2, y * k - t / 2, t, t); });
    if (alvo) { let x = (alvo.x - (vista.l + vista.r) / 2) * s, y = (alvo.y - (vista.t + vista.b) / 2) * s; if (Math.abs(x) > L / 2 - 20 || Math.abs(y) > H / 2 - 20) {      // a seta para a base mais próxima
      let k = Math.min((L / 2 - 44) / Math.max(1, Math.abs(x)), (H / 2 - 44) / Math.max(1, Math.abs(y))), X = x * k, Y = y * k, a = Math.atan2(y, x); ctx.save(); ctx.translate(X, Y); ctx.rotate(a); [["#000", 0], ["#ffd21f", 3]].forEach(function (c) { let m = c[1]; ctx.fillStyle = c[0]; ctx.beginPath(); ctx.moveTo(20 - m * 1.6, 0); ctx.lineTo(-10 + m, -15 + m * 1.5); ctx.lineTo(-10 + m, 15 - m * 1.5); ctx.fill(); }); ctx.restore();
      ctx.font = "bold 13px system-ui, sans-serif"; let tx = "base " + Math.round(Math.hypot(alvo.x - tanque.x, alvo.y - tanque.y) / 10) + " m", w = ctx.measureText(tx).width + 12, bx = X - Math.cos(a) * (w / 2 + 16), by = Y - Math.sin(a) * 26; ctx.fillStyle = "#000"; ctx.fillRect(bx - w / 2, by - 10, w, 20); ctx.fillStyle = "#ffd21f"; ctx.fillText(tx, bx, by + 5); } }
    if (aviso && aviso.t < 90) { fonte(18, true); let w = ctx.measureText(aviso.texto).width + 32, y = H * 0.3; ctx.fillStyle = "#000"; ctx.fillRect(-w / 2, y - 20, w, 36); ctx.fillStyle = "#ffe14d"; ctx.fillText(aviso.texto, 0, y + 4); }
  } else if (estado === "menu") {
    let e = Math.min(L * (L < H ? 0.92 : 0.6) / 560, H * 0.5 / 210); ctx.translate(0, H * 0.24); ctx.scale(e, e); quadro(ctx, 560, 212); pixels(ctx, "ROBOTANK", 0, -36, 20, "#ffe14d", 3.8); fonte(16);
    ctx.fillText(tocavel() ? "à esquerda, anda · à direita, mira e atira · o botão troca a arma" : "W A S D andam · o mouse mira e atira · espaço, 1 e 2 trocam de arma", 0, 0); ctx.fillText("siga a seta, invada a base e destrua o centro", 0, 25); fonte(17, true); if (tempo % 60 < 42) ctx.fillText(tocavel() ? "toque para começar" : "clique para começar", 0, 63);
  } else if (tempo - fimEm > 60) {
    let e = Math.min(L * (L < H ? 0.8 : 0.45) / 400, H * 0.6 / 220); ctx.scale(e, e); quadro(ctx, 400, 220); pixels(ctx, "FIM", 0, -38, 20, "#ff5a4a", 2.8); fonte(20, true); ctx.fillText(pontos + " pontos", 0, 0); fonte(15); ctx.fillText(feitas + (feitas === 1 ? " base · " : " bases · ") + baixas + " inimigos · recorde " + recorde, 0, 25); fonte(16, true); if (tempo % 60 < 42) ctx.fillText(tocavel() ? "toque para jogar de novo" : "clique para jogar de novo", 0, 62);
  }
  ctx.restore();
});
function tocavel() { return !!(window.matchMedia && matchMedia("(hover: none) and (pointer: coarse)").matches); }
// ---- placar: um painel fixo ----
let placar = newAstrObj(); const PW = 206, PH = 142;
placar.draw = function (ctx) {
  ctx.fillStyle = "#000"; ctx.fillRect(-PW / 2, -PH / 2, PW, PH); LISTRAS.forEach(function (c, i) { ctx.fillStyle = c; ctx.fillRect(-PW / 2, PH / 2 - 10 + i * 2, PW, 2); }); let x = -PW / 2 + 12, X = PW / 2 - 12, y = -PH / 2, txt = function (t, a, b, c, n, al) { ctx.textAlign = al || "left"; ctx.font = (n || "13px") + " system-ui, sans-serif"; ctx.fillStyle = c; ctx.fillText(t, a, b); };
  txt(String(pontos), x, y + 25, "#ffe14d", "bold 19px"); txt("bases " + feitas, X, y + 24, "#ffffff", "bold 13px", "right"); ctx.fillStyle = "#2a2d35"; ctx.fillRect(x, y + 34, PW - 24, 9); let v = T.vida / BLINDAGEM; ctx.fillStyle = v < 0.3 ? (tempo % 20 < 10 ? "#ff5a4a" : "#7a1b14") : "#3ecf5e"; ctx.fillRect(x, y + 34, (PW - 24) * v, 9);
  T.armas.forEach(function (w, i) {
    let b = y + 50 + i * 39, A = w.A, sel = T.nivel === i; if (sel) { ctx.fillStyle = "#262b38"; ctx.fillRect(-PW / 2 + 5, b, PW - 10, 36); ctx.fillStyle = A.cor; ctx.fillRect(-PW / 2 + 5, b, 3, 36); } let c = sel ? "#ffffff" : "#8d95a6"; txt((i + 1) + "  " + A.nome, x + 2, b + 16, c, "bold 13px"); txt(w.pente + " / " + w.resta, X, b + 16, total(w) < w.A.carga * 0.15 ? "#ff5a4a" : c, "bold 13px", "right");
    let q = w.recarga ? 1 - w.recarga / A.recarga : w.pente / A.pente; ctx.fillStyle = "#2a2d35"; ctx.fillRect(x + 2, b + 23, PW - 28, 5); ctx.fillStyle = w.recarga ? "#ff7a1f" : A.cor; ctx.globalAlpha = sel ? 1 : 0.55; ctx.fillRect(x + 2, b + 23, (PW - 28) * q, 5); ctx.globalAlpha = 1;
  });
};

// ======================================================================== SONS
let agenda = [];
function nota(q, som) { agenda.push({ em: tempo + q, som: som }); }
const SONS = {
  comeca: function () { nota(0, { wave: "square", time: 0.5, volume: 0.035, steps: [196, 262, 392, 523] }); }, passo: function () { nota(0, { wave: "noise", from: 520, to: 120, time: 0.05, volume: 0.05 }); nota(0, { wave: "square", from: 96, to: 60, time: 0.035, volume: 0.014 }); },
  rajada: function () { nota(0, { wave: "noise", from: 2600, to: 400, time: 0.06, volume: 0.13 }); nota(0, { wave: "square", from: 330, to: 90, time: 0.05, volume: 0.03 }); }, sniper: function () { nota(0, { wave: "noise", from: 5200, to: 120, time: 0.42, volume: 0.32 }); nota(0, { wave: "sawtooth", from: 900, to: 50, time: 0.2, volume: 0.07 }); nota(0, { wave: "sine", from: 150, to: 40, time: 0.3, volume: 0.28 }); },
  recarga: function () { nota(4, { wave: "bits", from: 3000, to: 1500, time: 0.05, volume: 0.03 }); }, pronto: function () { nota(0, { wave: "bits", from: 5200, to: 2600, time: 0.05, volume: 0.035 }); }, pronto2: function () { nota(0, { wave: "bits", from: 2400, to: 1200, time: 0.07, volume: 0.045 }); nota(6, { wave: "bits", from: 5200, to: 3000, time: 0.06, volume: 0.045 }); }, vazia: function () { nota(0, { wave: "square", from: 1500, to: 1100, time: 0.025, volume: 0.035 }); },
  troca: function () { nota(0, { wave: "square", time: 0.11, volume: 0.025, steps: [240, 360] }); nota(5, { wave: "bits", from: 3800, to: 2000, time: 0.04, volume: 0.03 }); }, parede: function (v) { nota(0, { wave: "noise", from: 3200, to: 900, time: 0.05, volume: 0.06 * v }); }, acerto: function (v) { nota(0, { wave: "square", from: 210, to: 120, time: 0.05, volume: 0.045 * v }); },
  estouro: function (v) { nota(0, { wave: "noise", from: 1600, to: 90, time: 0.28, volume: 0.24 * v }); nota(0, { wave: "bits", from: 1500, to: 200, time: 0.2, volume: 0.05 * v }); }, explosao: function (v) { nota(0, { wave: "noise", from: 1800, to: 50, time: 0.8, volume: 0.42 * v }); nota(0, { wave: "sine", from: 120, to: 34, time: 0.5, volume: 0.3 * v }); },
  deles: function (v) { nota(0, { wave: "square", from: 520, to: 170, time: 0.12, volume: 0.035 * v }); }, ferido: function () { nota(0, { wave: "noise", from: 900, to: 100, time: 0.16, volume: 0.24 }); nota(0, { wave: "triangle", from: 300, to: 110, time: 0.14, volume: 0.12 }); }, fim: function () { nota(0, { wave: "noise", from: 2200, to: 40, time: 1.4, volume: 0.5 }); nota(0, { wave: "sine", from: 130, to: 30, time: 0.9, volume: 0.34 }); },
  base: function () { nota(0, { wave: "noise", from: 2400, to: 36, time: 2, volume: 0.5 }); nota(0, { wave: "sine", from: 110, to: 26, time: 1.4, volume: 0.36 }); nota(40, { wave: "square", time: 0.7, volume: 0.035, steps: [262, 330, 392, 523, 659] }); },
  quadrupla: function () { nota(0, { wave: "noise", from: 3000, to: 300, time: 0.07, volume: 0.17 }); nota(0, { wave: "square", from: 260, to: 70, time: 0.06, volume: 0.036 }); }, missil: function () { nota(0, { wave: "noise", from: 500, to: 2600, time: 0.5, volume: 0.15 }); nota(0, { wave: "sine", from: 180, to: 60, time: 0.16, volume: 0.2 }); },
  choque: function () { nota(0, { wave: "bits", from: 6200, to: 900, time: 0.28, volume: 0.07 }); nota(0, { wave: "sawtooth", time: 0.24, volume: 0.03, steps: [1400, 300, 1100, 240, 900, 200, 700, 160] }); }, canhao: function () { nota(0, { wave: "noise", from: 1500, to: 40, time: 0.6, volume: 0.46 }); nota(0, { wave: "sine", from: 170, to: 30, time: 0.45, volume: 0.36 }); },
  canhaoDeles: function (v) { nota(0, { wave: "noise", from: 1300, to: 70, time: 0.3, volume: 0.26 * v }); nota(0, { wave: "sine", from: 150, to: 45, time: 0.22, volume: 0.2 * v }); },
  pega: function () { nota(0, { wave: "square", time: 0.14, volume: 0.035, steps: [660, 990] }); }, arma: function () { nota(0, { wave: "square", time: 0.36, volume: 0.04, steps: [392, 523, 659, 784] }); }, caixa: function (v) { nota(0, { wave: "noise", from: 700, to: 90, time: 0.14, volume: 0.24 * v }); }
};
function tocar(n, v) { if (opcoes.som) SONS[n](v === undefined ? 1 : v); }
function soar(x, y, n) { let d = Math.hypot(x - tanque.x, y - tanque.y); if (d < 420) tocar(n, 1 - d / 420 * 0.8); }

// ======================================================================== O CICLO DO JOGO
function apertou() { if (estado === "menu" || (estado === "fim" && tempo - fimEm > 60)) comecar(); }
mundo.keyAction("w", null, "↑"); mundo.keyAction("a", null, "←"); mundo.keyAction("s", null, "↓"); mundo.keyAction("d", null, "→"); mundo.keyAction("space", function () { if (estado === "jogo") trocarArma(); else apertou(); }, "troca de arma"); if (!tocavel()) { mundo.keyAction("1", function () { trocarArma(0); }, ""); mundo.keyAction("2", function () { trocarArma(1); }, ""); }      // no celular, basta um botão
if (!noCanvas) ["up", "down", "left", "right"].forEach(function (k) { mundo.keyAction(k, null, ""); });      // na página, as setas também servem
mundo.onEnterFrame = function () {
  if (!palco) return; medirVista(); tempo++; adiantar();
  if (estado === "jogo") { moverTanque(); mirar(); moverCaixas(); } if (estado !== "menu") { moverInimigos(); moverTiros(); } else T.torres[0] = T.torres[1] = volta(T.torres[0] + 0.01);
  faiscas = faiscas.filter(function (f) { f.x += f.vx; f.y += f.vy; f.vx *= 0.93; f.vy *= 0.93; return ++f.t < f.vida; }); if (aviso) aviso.t++; agenda = agenda.filter(function (n) { if (tempo < n.em) return true; palco.playSound(n.som); return false; });
  let dx = 0, dy = 0; if (estado === "jogo" && palco.mouseInside) { let L = (vista.r - vista.l) / 2, H = (vista.b - vista.t) / 2; dx = limite((mundo.mouseX - (vista.l + vista.r) / 2) / L, -1, 1) * Math.min(L, 200) * 0.28; dy = limite((mundo.mouseY - (vista.t + vista.b) / 2) / H, -1, 1) * Math.min(H, 160) * 0.28; }      // a tela se adianta um pouco para o lado da mira
  olhar.x += (dx - olhar.x) * 0.06; olhar.y += (dy - olhar.y) * 0.06; let t = tremor > 0 ? tremor-- * 0.35 : 0; cam.x = tanque.x + olhar.x + entre(-t, t); cam.y = tanque.y + olhar.y + entre(-t, t); { let f = mundo.scale * (window.devicePixelRatio || 1); cam.x = Math.round(cam.x * f) / f; cam.y = Math.round(cam.y * f) / f; } palco.cursor = estado === "jogo" ? "none" : null;
};
let olhar = { x: 0, y: 0 };
// ---- as peças são pintadas aos poucos, antes de fazerem falta ----
let preparar = [], preparado = "";
function adiantar() {
  if (preparado !== opcoes.tema) { preparado = opcoes.tema; preparar = []; let usa = {}; Object.keys(PECAS[preparado]).forEach(function (n) { usa[n] = true; }); let N = preparado === "metal" ? 72 : 24; Object.keys(usa).forEach(function (n) { if (PECAS[preparado][n]) for (let k = 0; k < N; k++) preparar.push([n, k / N * DOIS]); }); }
  let t0 = performance.now(); while (preparar.length && performance.now() - t0 < 3) { let q = preparar.shift(); girado(q[0], q[1]); }
}
T.armas = [novaArma(opcoes.baixo), novaArma(opcoes.cima)]; plantar(); mundo.addChild(cam); mundo.addChild(tanque);
palco = createAstrStage(mundo, "center center");
{ let dpr = window.devicePixelRatio || 1; mundo.scale = Math.max(1, Math.round(limite(Math.min(palco.height / VISTA, palco.width / 200), 1, 8) * dpr) / dpr); }      // um número inteiro de pontos da tela para cada pixel do jogo
medirVista(); palco.follow(cam); palco.aimStick(tanque, 130 * mundo.scale); palco.onMousePress = apertou;
placar.scale = Math.min(1, palco.width / 520); palco.addPanel(placar, "top left", PW * placar.scale, PH * placar.scale, "Placar");

// ======================================================================== JANELA DE OPÇÕES
// No Canvas Infinito, é uma janela, que só se abre com um clique no botão; numa página, um quadro no canto.
function montarOpcoes(lugar) {
  let lista = function (nome, titulo, pares) { return '<label style="display:grid;gap:4px"><span>' + titulo + '</span><select name="' + nome + '" style="font:inherit;padding:5px 4px;width:100%">' + pares.map(function (p) { return '<option value="' + p[0] + '">' + p[1] + '</option>'; }).join("") + '</select></label>'; };
  lugar.innerHTML = '<div style="padding:10px 14px;font:14px/1.3 system-ui,sans-serif;display:grid;gap:9px"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" name="som" style="width:18px;height:18px;margin:0">Som</label>' + lista("tema", "Visual", Object.keys(TEMAS).map(function (k) { return [k, TEMAS[k].nome]; })) + lista("fundo", "Terreno", [["cor", "Colorido"], ["vazio", "Transparente"]]) + ["baixo", "cima"].map(function (k, n) { return lista(k, "Arma da torre de " + k, Object.keys(ARMAS).filter(function (id) { return ARMAS[id].nivel === n; }).map(function (id) { return [id, ARMAS[id].nome]; })); }).join("") + '</div>';
  lugar.querySelectorAll("[name]").forEach(function (c) {
    if (c.type === "checkbox") c.checked = opcoes[c.name]; else c.value = opcoes[c.name];
    c.addEventListener("input", function () { opcoes[c.name] = c.type === "checkbox" ? c.checked : c.value; if (c.name === "tema" || c.name === "fundo") { figuras.clear(); obra = null; } if (c.name === "baixo" || c.name === "cima") { let n = c.name === "cima" ? 1 : 0; T.armas[n] = novaArma(c.value); if (estado === "jogo") trocarArma(n); } if (c.name === "tema") plantar(); guardar(); });
    c.addEventListener("change", function () { c.blur(); });     // devolve o teclado ao jogo
  });
}
let encerrar = palco.remove;
if (noCanvas && window.widget && !window.widget._astrVazia) {
  let v = document.getElementById("viewport"), W = v.clientWidth, H = v.clientHeight; if (exist("Opções")) remove("Opções");
  window.approbotankopcoes = function (id) { montarOpcoes(document.getElementById(id)); };
  let botao = document.createElement("button"); botao.type = "button"; botao.textContent = "Opções";
  botao.style.cssText = "position:absolute;top:12px;right:12px;z-index:1;padding:9px 16px;font:600 13px system-ui,sans-serif;background:var(--win-bg,#fff);color:var(--text,#1c1c22);border:1px solid var(--win-border,#c9cbd6);border-radius:8px;cursor:pointer";
  ["pointerdown", "mousedown", "touchstart"].forEach(function (t) { botao.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });      // o clique é do botão, não do Canvas
  botao.addEventListener("click", function () { botao.blur(); if (exist("Opções")) { remove("Opções"); return; } run("Opções", "approbotankopcoes", {}, 236, 338); widget("Opções", 236, 338, v.clientWidth - 248, 58); });
  palco._el.appendChild(botao); if (W >= 1000) widget("Controles", 420, 142, 12, H - 154);
  palco.remove = function () { encerrar(); botao.remove(); if (exist("Opções")) remove("Opções"); };
} else {
  let q = document.createElement("details");
  q.style.cssText = "position:" + (palco._el === document.body ? "fixed" : "absolute") + ";top:10px;right:10px;z-index:2;background:#fff;color:#26282b;border:1px solid #26282b;color-scheme:light";
  q.innerHTML = '<summary style="padding:8px 14px;font:bold 14px system-ui,sans-serif;cursor:pointer">Opções</summary><div></div>';
  q.firstChild.addEventListener("click", function () { let s = this; setTimeout(function () { s.blur(); }, 0); });
  montarOpcoes(q.lastChild); palco._el.appendChild(q); palco.remove = function () { encerrar(); q.remove(); };
}
