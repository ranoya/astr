// ==================================================================================================================
// PSEUDO 3D EM CAMPO ABERTO: disco voador, helicóptero, cidadezinha do deserto, vaca, explosões e minimapa. Tirado do Dia da Colheita.
// Precisa de pseudo3d.js, antes dele. Tudo fica dentro de CAMPO. As medidas são unidades do jogo, com 400 na altura da tela e foco 700.
// Os trajes "bandoleiro" e "brutamontes", de boneco.js, usam cores que são acrescentadas aqui.
// ==================================================================================================================
const CAMPO = (function () {
const V = PSEUDO3D, F = V.F, na = V.na, juntar = V.juntar, limite = V.limite, acaso = V.acaso, pol = V.pol;
function entre(a, b) { return a + Math.random() * (b - a); }
function sorteia(l) { return l[Math.floor(Math.random() * l.length)]; }
Object.assign(V.CORES, { disco: "#34354a", disco2: "#454762", aro: "#24253a", heli: "#4d5a4a", heli2: "#38433b", heliVidro: "#5f93a8", nave: "#cdc4d8", nave2: "#8f86a6", nave3: "#4a4362", nave4: "#2b2640", tabua: "#b4472f", tabua2: "#8e3527", ripa: "#f1e4cf", palha: "#e0b850", reboco: "#e9d9bb", ruina: "#6b5a58", carvao: "#2a2229", vaca: "#f6efe2", mancha: "#2d2530", focinho: "#e8a39a", chifre: "#d9c79c", verde: "#5d7a3c", brim: "#3f5d8f", lilas: "#9a6fb0", menta: "#5fae98", oliva: "#56603a", colete: "#3b4030", bandana: "#d8232a", madeiraArma: "#8a5a34" });
const LUZ = "#b2fcff", PORTAL = "#ff1f1f";

// o disco: dois hexágonos rasos, um de cada lado do anel de luz, com o portal vermelho no meio. Medidas do SVG, com 44 de raio
const RD = 44, aneis = function (r, y, g) { return [0, 1, 2, 3, 4, 5].map(function (i) { let a = (i + 0.5) * Math.PI / 3 + (g || 0); return [Math.cos(a) * RD * r, y, Math.sin(a) * RD * r]; }); };
const DISCOS_GIRADOS = (function () {     // 24 posições de um terço de volta: as placas alternam dois tons, e é assim que se vê o giro
  let cinta = function (a, b, m) { return F.orienta([0, 1, 2, 3, 4, 5].map(function (i) { let j = (i + 1) % 6; return [a[i], a[j], b[j], b[i]]; }), m); }, faz = function (g) {
    let par = function (i) { return i % 2 ? "disco" : "disco2"; }, C = function (r, y) { return aneis(r, y, g); }, luz = function (f) { f.forEach(function (q) { q.brilha = LUZ; }); return f; }, tampa = function (y, r) { let p = C(r, y); return F.orienta([p, [[0, 0, 0]]], "docs").slice(0, 1).map(function (q) { q.brilha = PORTAL; q.frente = 3; return q; }); };
    return juntar(cinta(C(0.256, -8.7), C(1, -3.56), par), cinta(C(1, -3.56), C(0.955, -1.65), "aro"), cinta(C(0.955, 1.65), C(1, 3.56), "aro"), cinta(C(1, 3.56), C(0.333, 8.7), par), na(1, luz(cinta(C(0.95, -1.7), C(0.95, 1.7), "luz"))), tampa(-8.7, 0.256), tampa(8.7, 0.333));
  };
  let r = []; for (let i = 0; i < 24; i++) r.push(faz(i / 24 * Math.PI * 2 / 3)); return r;
})();

// o helicóptero: o perfil do SVG, com largura. A origem é o eixo da hélice; o nariz fica à direita
const HELI = (function () {
  let S = [[-66, 20.4, 25.6, 1.5], [-36, 17.1, 24, 3.2], [-12, 6.6, 22.8, 7.6], [1, 1.5, 21.9, 7.6], [12, 5.4, 21.3, 7], [22, 12.4, 20.7, 4.6], [27, 15.8, 17.4, 1.4]], R = S.map(function (s) { let x = s[0], a = s[1], b = s[2], w = s[3], m = a + (b - a) * 0.5; return [[x, a, -w * 0.4], [x, a, w * 0.4], [x, m, w], [x, b, w * 0.6], [x, b, -w * 0.6], [x, m, -w]]; }), f = [];
  for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < 6; i++) f.push({ v: k > 2 && k < 6 && (i < 2 || i === 5) && !(k === 5 && i) , p: [R[k][i], R[k][(i + 1) % 6], R[k + 1][(i + 1) % 6], R[k + 1][i]] });
  let casco = F.orienta(f.map(function (q) { return q.p; }), function (i) { return f[i].v ? "heliVidro" : i < 6 ? "heli2" : "heli"; });
  return juntar(casco, na(3, F.caixa(-3, 3, -0.5, 4, -2, 2, "heli2")), na(2, V.barra([-76, 10], [-66.5, 22.5], 2.6, -0.8, 0.8, "heli2")), na(2, V.barra([-69.5, 30.5], [-65, 24], 1.8, -0.7, 0.7, "heli2")), na(3, V.barra([-62, 18.5], [-55, 23], 1.4, -7, 7, "heli")),
    [-6.5, 6.5].map(function (z) { return na(2, juntar(V.barra([-18, 30], [16, 30], 0.7, z - 0.7, z + 0.7, "aco"), V.barra([-10, 22], [-12, 30], 0.6, z - 0.6, z + 0.6, "aco"), V.barra([8, 21], [10, 30], 0.6, z - 0.6, z + 0.6, "aco"))); }).reduce(function (a, b) { return a.concat(b); }));
})();

// a arma do helicóptero é uma peça à parte: gira no próprio eixo e aponta para onde ele vai atirar
const EIXO_ARMA = [-1, 25], ARMA_HELI = juntar(F.caixa(-7, 7, -3.4, 3.4, -4, 4, "metal"), na(2, F.caixa(-7.4, -3.5, -2.2, 2.2, -4.6, 4.6, "heli2")), na(3, F.caixa(7, 17, -1.1, 1.1, -1.3, 1.3, "arma")), na(4, F.caixa(15, 18, -1.7, 1.7, -1.8, 1.8, "arma")));

// a nave-mãe: uma homenagem às naves dos jogos de 1985. Dois tambores que giram em sentidos opostos, com os vãos de onde saem os discos
const NAVE = (function () {
  let L = 24, R = 330, cil = function (x0, x1, r, n, m, giro) { let a = function (x) { let q = []; for (let i = 0; i < n; i++) { let g = (i + (giro || 0)) / n * Math.PI * 2; q.push([x, Math.sin(g) * r, Math.cos(g) * r]); } return q; }, A = a(x0), B = a(x1); return F.orienta(A.map(function (p, i) { let j = (i + 1) % n; return [A[i], A[j], B[j], B[i]]; }).concat([A, B]), m); };
  let tambor = function (x0, x1, fase) {      // cada placa tem um vão preto no meio
    let f = cil(x0, x1, R, L, function (i) { return i % 6 === 0 ? "nave2" : "nave"; }, 0.5), c = (x0 + x1) / 2; for (let i = 0; i < L; i++) { let a = (i + fase) / L * Math.PI * 2, d = 0.075, r = R + 1, P = function (x, g) { return [x, Math.sin(g) * r, Math.cos(g) * r]; }, v = [P(c - 54, a - d), P(c + 54, a - d), P(c + 54, a + d), P(c - 54, a + d)]; f.push(Object.assign(F.orienta([v, [[0, 0, 0]]], "nave4")[0], { brilha: "#08060f", frente: 4 })); } return f;
  };
  let maquina = [], S = 7; [-1, 1].forEach(function (l) {      // de cada lado, tubos, antenas e caixas sorteadas, sempre as mesmas
    let X = function (a, b) { return [Math.min(l * a, l * b), Math.max(l * a, l * b)]; };
    for (let i = 0; i < 9; i++) { let y = -200 + i * 50, q = X(236, 330); maquina = maquina.concat(F.mudar(cil(q[0], q[1], 19, 8, "nave3", 0.5), function (v) { return [v[0], v[1] + y, v[2] + Math.sqrt(Math.max(0, 200 * 200 - y * y * 0.7)) * 0.7]; })); }
    for (let i = 0; i < 46; i++) { let a = 330 + acaso(i, S + l) * 210, y = (acaso(i, S + 2 * l) - 0.5) * (420 - (a - 330) * 0.7), w = 16 + acaso(i, S + 3) * 44, h = 9 + acaso(i, S + 4) * 26, z = 30 + acaso(i, S + 5) * 110, q = X(a, a + w); maquina = maquina.concat(F.caixa(q[0], q[1], y - h, y + h, z - 60, z + 20, sorteado(i + l))); }
    [-150, -72, 78, 150].forEach(function (y, k) { let q = [[340, 24], [420, 26], [430, 12], [500, 12], [510, 20], [528, 20], [538, 9], [600, 8], [690, 2]]; for (let i = 0; i + 1 < q.length; i += 1) maquina = maquina.concat(F.mudar(F.tronco(8, q[i][0] - (k % 3 ? 0 : 60), q[i][1], q[i + 1][0] - (k % 3 ? 0 : 60), q[i + 1][1], i % 2 ? "nave2" : "nave"), function (v) { return [v[1] * l, v[0] + y, v[2] + 150]; }).map(function (f) { if (l > 0) f.p.reverse(); return f; })); });
  });
  function sorteado(i) { return ["nave3", "nave2", "nave3", "nave4", "nave"][Math.floor(acaso(i, 21) * 5)]; }
  let garras = []; [-1, 1].forEach(function (l) { [-1, 1].forEach(function (c) { let P = [[205, 356], [250, 372], [430, 322], [690, 214], [640, 214], [420, 282], [236, 318]].map(function (p) { return [p[0] * l, p[1] * c]; }), lado = function (z) { return P.map(function (p) { return [p[0], p[1], z]; }); }, A = lado(-26), B = lado(46); garras = garras.concat(F.orienta([A, B].concat(P.map(function (p, i) { let j = (i + 1) % P.length; return [A[i], A[j], B[j], B[i]]; })), "nave3")); }); });
  let lombo = []; [-1, 1].forEach(function (l) { let q = [Math.min(l * 200, l * 706), Math.max(l * 200, l * 706)]; lombo = lombo.concat(F.caixa(q[0], q[1], -26, 26, 300, 352, "nave2"), na(4, F.caixa(Math.min(l * 200, l * 300), Math.max(l * 200, l * 300), -34, 34, 296, 360, "nave"))); });
  return { garras: garras, maquina: maquina, colares: [juntar(cil(-240, -186, 344, L, "nave"), cil(186, 240, 344, L, "nave")), cil(-12, 12, 300, L, "nave3")], tambores: [tambor(-184, -12, 0), tambor(12, 184, 0.5)], lombo: lombo };
})();

// ---- as construções. Cada uma diz quanto aguenta e quem mora nela ----
const telhado = function (L, A, T, C, sobra, m, m2) { let e = L + sobra, z = T + sobra; return na(9, F.orienta([[[-e, -A + 2, z], [e, -A + 2, z], [e, -C, 0], [-e, -C, 0]], [[-e, -A + 2, -z], [e, -A + 2, -z], [e, -C, 0], [-e, -C, 0]], [[-e, -A + 2, z], [-e, -A + 2, -z], [-e, -C, 0]], [[e, -A + 2, z], [e, -A + 2, -z], [e, -C, 0]]], function (i) { return i < 2 ? m : m2; })); };
const placa = function (x0, x1, y0, y1, z, m) { return Object.assign(F.orienta([[[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [[(x0 + x1) / 2, (y0 + y1) / 2, z - 9]]], m)[0], { frente: 4 }); };
const janelinha = function (x, y, z) { return [placa(x - 5, x + 5, y - 6, y + 6, z + 0.3, "ripa"), Object.assign(placa(x - 3.8, x + 3.8, y - 4.8, y + 4.8, z + 0.6, "vidroAviao"), { frente: 6 })]; };
function casa(cor, m) { let L = 32, A = 27, T = 20; return juntar(F.caixa(-L, L, -A, 0, -T, T, cor), telhado(L, A, T, 46, 5, m, cor), na(12, F.caixa(12, 19, -54, -34, -12, -5, "ruina")), [placa(-6, 6, -20, 0, T + 0.3, "portaAzul")], janelinha(-20, -14, T), janelinha(20, -14, T)); }
function sobrado(cor) { let L = 25, A = 50, T = 20; return juntar(F.caixa(-L, L, -A, 0, -T, T, cor), telhado(L, A, T, 68, 4, "telha", cor), na(5, F.caixa(-L - 2, L + 2, -26, -23.5, T, T + 11, "tronco")), na(6, juntar(F.caixa(-L, -L + 2, -24, 0, T + 8, T + 10, "tronco"), F.caixa(L - 2, L, -24, 0, T + 8, T + 10, "tronco"))), [placa(-6, 6, -19, 0, T + 0.3, "vinho")], janelinha(-16, -12, T), janelinha(16, -12, T), janelinha(-14, -38, T), janelinha(0, -38, T), janelinha(14, -38, T)); }
function loja(cor) { let L = 36, A = 30, T = 19; return juntar(F.caixa(-L, L, -A, 0, -T, T, cor), na(6, F.caixa(-L - 2, L + 2, -45, -26, T - 3, T + 1, "reboco")), na(9, F.caixa(-L, L, -22, -20, T, T + 13, "vermelho")), [Object.assign(placa(-26, 26, -41, -31, T + 1.4, "vermelho"), { frente: 9 }), placa(-5, 5, -18, 0, T + 0.3, "portaAzul"), placa(-30, -10, -17, -5, T + 0.3, "vidroAviao"), placa(10, 30, -17, -5, T + 0.3, "vidroAviao")]); }
function celeiro() {                      // o telhado de quatro águas, dobrado, e a porta com o X
  let L = 34, T = 30, p = [[-L, 0], [-L, -32], [-22, -50], [0, -60], [22, -50], [L, -32], [L, 0]], A = p.map(function (v) { return [v[0], v[1], -T]; }), B = p.map(function (v) { return [v[0], v[1], T]; }), fecha = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]].map(function (k) { return [A[k[0]], A[k[1]], B[k[1]], B[k[0]]]; });
  let x = function (a, b) { return na(8, V.barra(a, b, 1, T + 0.4, T + 1.2, "ripa")); };
  return juntar(F.orienta([A, B].concat(fecha), function (i) { return i < 2 ? "tabua" : i === 2 || i === 7 ? "tabua2" : "nave3"; }), [placa(-13, 13, -24, 0, T + 0.3, "tabua2"), placa(-5, 5, -46, -36, T + 0.3, "carvao")], x([-13, -24], [13, 0]), x([13, -24], [-13, 0]), x([-14, -25], [14, -25]), x([-14, -25], [-14, 0]), x([14, -25], [14, 0]), x([0, -25], [0, 0]));
}
const SILO = juntar(F.tronco(8, 0, 13, -58, 13, "nave2"), na(4, F.tronco(8, -58, 14, -70, 4, "telha"))), CAIXA_DAGUA = juntar([-12, 12].map(function (x) { return juntar(F.caixa(x - 1.4, x + 1.4, -44, 0, -13, -10, "tronco"), F.caixa(x - 1.4, x + 1.4, -44, 0, 10, 13, "tronco")); }).reduce(function (a, b) { return a.concat(b); }), na(6, F.tronco(8, -44, 19, -70, 18, "madeira")), na(8, F.tronco(8, -70, 21, -82, 3, "telha")));
const POSTE = juntar(F.caixa(-1.3, 1.3, -62, 0, -1.3, 1.3, "tronco"), F.caixa(-10, 10, -57, -55, -1, 1, "tronco")), CERCA = juntar(F.caixa(-22, 22, -11, -9, -0.6, 0.6, "ripa"), F.caixa(-22, 22, -6, -4, -0.6, 0.6, "ripa"), [-20, -7, 7, 20].map(function (x) { return na(1, F.caixa(x - 1.2, x + 1.2, -14, 0, -1, 1, "ripa")); }).reduce(function (a, b) { return a.concat(b); }));
const FARDO = V.deitar(F.tronco(9, -8, 8, 8, 8, "palha"), function (v) { return [v[0], v[2] - 8, v[1]]; });
const TIPOS = {
  casa: { l: 37, h: 46, vida: 4, gente: [2, 3], f: ["cal", "rosa", "azul", "amarelo"].map(function (c) { return casa(c, "telha"); }) },
  sobrado: { l: 29, h: 68, vida: 6, gente: [3, 5], f: ["reboco", "lilas", "menta"].map(sobrado) },
  loja: { l: 38, h: 45, vida: 5, gente: [3, 4], f: ["amarelo", "azul", "rosa"].map(loja) },
  celeiro: { l: 35, h: 60, vida: 6, vacas: [2, 3], f: [celeiro()] }
};
function ruinaDe(l, s) { let f = []; for (let i = 0; i < 6; i++) { let x = -l + i * l * 2 / 6, w = l * 2 / 6 - 1, h = 5 + acaso(i, s) * 15; f = f.concat(F.caixa(x, x + w, -h, 0, -18, -13, "ruina")); if (i === 0 || i === 5) f = f.concat(F.caixa(i ? x + w - 4 : x, i ? x + w : x + 4, -h * 0.8, 0, -13, 14, "ruina")); } return juntar(f, na(3, V.barra([-l * 0.7, -2], [l * 0.1, -14 - acaso(9, s) * 8], 1.4, -6, -3, "carvao")), na(5, V.barra([l * 0.75, -1], [l * 0.05, -11], 1.4, 4, 7, "carvao")), na(6, F.caixa(-l * 0.4, l * 0.2, -4, 0, 2, 14, "carvao"))); }
const MISSIL = juntar(F.tubo([[9, 0, 0.5, 0.5], [5, 0, 2, 2], [-7, 0, 2, 2]], "oliva"), na(2, juntar(F.caixa(-9, -5, -4.4, 4.4, -0.4, 0.4, "vermelho"), F.caixa(-9, -5, -0.4, 0.4, -4.4, 4.4, "vermelho"))));

// ==================================================================================================================
// A VACA: chapada como as pessoas, com quatro patas que se revezam, cabeça que chega atrasada, rabo em três pedaços e muita preguiça
// ==================================================================================================================
const VACA = (function () {
  const PI = Math.PI;
  function nova(x) { return { x: x, y: 0, z: entre(6, 34), vx: 0, lado: Math.random() < 0.5 ? 1 : -1, rumo: 0, u: Math.random(), cab: 0, cabV: 0, giro: 0, n: Math.random() * 9, pasta: 0, muda: 0 }; }
  function agir(v, t) {                   // a cabeça e o corpo seguem molas; as patas, a distância andada
    let a = Math.abs(v.vx); v.u += a / 26; let alvo = v.voa ? 0.5 + Math.sin(t * 0.13 + v.n) * 0.35 : a > 0.8 ? 0.15 + Math.sin(v.u * PI * 4) * 0.14 : v.pasta ? -1.05 + Math.sin(t * 0.22) * 0.07 : 0.22 + Math.sin(t * 0.03 + v.n) * 0.12; v.cabV = (v.cabV + (alvo - v.cab) * 0.03) * 0.84; v.cab += v.cabV;
    let r = v.lado > 0 ? 0 : PI, d = r - v.rumo; v.rumo += limite(d, -0.13, 0.13);
  }
  function desenhar(ctx, v, o, t, pinta) {      // o: { x, y, k } na tela
    let C = Math.cos(v.rumo), S = Math.sin(v.rumo), K = o.k, a = Math.abs(v.vx), corre = limite((a - 0.8) / 0.8, 0, 1), anda = limite(a / 0.3, 0, 1), sobe = -Math.abs(Math.sin(v.u * PI * 2)) * 1.8 * corre, g = v.giro + Math.sin(v.u * PI * 2 + 0.6) * 0.09 * corre * (C < 0 ? -1 : 1), cg = Math.cos(g), sg = Math.sin(g);
    let P = function (x, y, z) { let X = x * C + (z || 0) * S + (Math.abs(x) > 3 ? Math.sign(x) * S * 3.4 : 0) * (z === undefined ? 1 : 0), Y = y + 9 + sobe; return [o.x + (X * cg - Y * sg) * K, o.y + (X * sg + Y * cg - 9) * K]; }, pol = function (q, cor) { ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath(); ctx.fill(); };
    let tira = function (p, w, cor) { let e = [], d = []; p.forEach(function (q, i) { let A = p[Math.max(0, i - 1)], B = p[Math.min(p.length - 1, i + 1)], x = B[0] - A[0], y = B[1] - A[1], n = Math.hypot(x, y) || 1; e.push([q[0] - y / n * w[i] * K, q[1] + x / n * w[i] * K]); d.unshift([q[0] + y / n * w[i] * K, q[1] - x / n * w[i] * K]); }); pol(e.concat(d), cor); };
    let pata = function (x, z, f, tom) {      // trote: as patas em diagonal andam juntas. Galope: as da frente e as de trás
      let q = v.voa ? Math.sin(t * 0.24 + f * 7) * 0.75 : Math.sin((v.u + f) * PI * 2) * (0.42 + corre * 0.42) * anda, dobra = v.voa ? 0.5 + Math.cos(t * 0.24 + f * 7) * 0.4 : Math.max(0, Math.cos((v.u + f) * PI * 2)) * (0.6 + corre * 0.7) * anda, c = x < 0 ? 1 : -1, j = [x + Math.sin(q) * 3.8, -7.4 + Math.cos(q) * 3.8], h = [j[0] + Math.sin(q - dobra * (x < 0 ? 1 : 0.8)) * 3.9, j[1] + Math.cos(q - dobra) * 3.7];
      tira([P(x, -8.5, z), P(j[0], j[1], z), P(h[0], h[1], z)], [1.6, 1.1, 0.85], pinta("vaca", tom)); tira([P(h[0], h[1] - 1.1, z), P(h[0] + 0.3, h[1] + 0.2, z)], [1, 1.15], pinta("mancha", tom));
    };
    let f = corre > 0.5 ? [0, 0.08, 0.5, 0.58] : [0, 0.5, 0.5, 0]; pata(-8, -2, f[1], 0.2); pata(7.6, -2, f[3], 0.2);
    // o rabo: cada pedaço repete o anterior com atraso
    let q = -11.6, y = -14.2, an = -0.5 - corre * 0.9, rabo = [P(q, y)]; for (let i = 0; i < 3; i++) { an += Math.sin(t * (0.05 + corre * 0.2) - i * 0.9 + v.n) * (0.22 + (v.voa ? 0.5 : 0)); q += Math.sin(an) * 3.1; y += Math.cos(an) * 3.1; rabo.push(P(q, y)); } tira(rabo, [0.7, 0.5, 0.45, 0.9], pinta("vaca", 0.3)); tira([rabo[3], P(q + Math.sin(an) * 2, y + Math.cos(an) * 2)], [1.1, 0.5], pinta("mancha", 0.4));
    pol([P(-12, -13.6), P(-10.4, -15.4), P(-2, -14.8), P(6, -15.4), P(9.6, -15), P(11, -11.6), P(8.8, -7.6), P(3, -6.4), P(-5, -6.6), P(-9.6, -7.2), P(-12.2, -9.6)], pinta("vaca", 0.55)); pol([P(-5.4, -6.7), P(-2, -6.6), P(-2.4, -5), P(-4.6, -5)], pinta("focinho", 0.5));
    pol([P(-9.5, -15.3), P(-3.6, -14.9), P(-3, -11.4), P(-6.4, -9.8), P(-9.8, -12)], pinta("mancha", 0.5)); pol([P(1.6, -12.4), P(5.4, -13), P(6.6, -9.8), P(3.4, -8.2), P(1, -9.6)], pinta("mancha", 0.5)); pol([P(-12.2, -10), P(-10.6, -10.6), P(-9.8, -7.4), P(-10, -7.3)], pinta("mancha", 0.4));
    pata(-9, 2, f[0], 0.55); pata(8.4, 2, f[2], 0.55);
    // pescoço e cabeça, girando em torno do ombro
    let h = v.cab, ch = Math.cos(h), sh = Math.sin(h), H = function (x, y) { return P(9 + x * ch + y * sh, -13.4 - x * sh + y * ch); }; pol([P(5.4, -15.2), H(5, -2.4), H(6, 1.4), P(9.4, -8.6)], pinta("vaca", 0.5));
    pol([H(3.6, -2.2), H(1.6, -3.8), H(3.4, -0.6)], pinta("mancha", 0.35)); pol([H(3.8, -2.8), H(6.6, -3.2), H(11.4, -0.8), H(11.8, 1.4), H(9.8, 2.2), H(5.2, 1.8)], pinta("vaca", 0.6)); pol([H(3.8, -2.8), H(6.6, -3.2), H(7.4, 0), H(5.2, 1.6)], pinta("mancha", 0.5)); pol([H(10, -1.4), H(11.6, -0.8), H(12.1, 1.3), H(10.4, 2.3), H(9.3, 0.8)], pinta("focinho", 0.55)); tira([H(5, -2.8), H(5.4, -4.8), H(6.6, -5.7)], [0.7, 0.5, 0.15], pinta("chifre", 0.6)); pol([H(7.7, -1.9), H(8.7, -1.6), H(8.6, -0.6), H(7.6, -0.8)], v.voa ? "#fff" : pinta("mancha", 0.1)); if (v.voa) pol([H(8, -1.5), H(8.5, -1.4), H(8.5, -0.9), H(8, -1)], "#1a1230");
  }
  return { nova: nova, agir: agir, desenhar: desenhar };
})();

// ---- o voo ----
function inclinar(c, alvo) { c.tv = (c.tv + (alvo - c.tilt) * 0.022) * 0.83; c.tilt += c.tv; }      // uma mola: passa um pouco do ponto e volta
// a velocidade de quem voa: embala aos poucos, freia com mais força ao inverter e desliza quando se solta a tecla. d: -1, 0 ou 1
function embalar(c, d, max, embalo, freio) { let a = d ? (c.vx * d < 0 ? embalo * 1.9 : embalo) : freio; c.vx += limite(d * max - c.vx, -a, a); }
function inclinacao(vx, max, teto) { return Math.sign(vx) * teto * Math.pow(Math.min(1, Math.abs(vx) / max), 1.25); }      // quanto se inclinar em cada velocidade: quase nada devagar, tudo no fim
function desenharDisco(ctx, d, t) {       // d: { x, y, z, esc, tilt, rola, gira, bate }. bate > 0: o contorno branco de quem levou um tiro
  let p = F.ponto(d.x, d.y, d.z || 0), E = d.esc || 1, e = E * p[2], i = Math.floor(((d.gira / (Math.PI * 2 / 3)) % 1 + 1) % 1 * 24) % 24, c = Math.cos(d.tilt), n = Math.sin(d.tilt), o = { x: d.x, y: d.y, z: d.z || 0, esc: E, arfa: -d.tilt, rola: d.rola, fio: d.bate > 0 ? 3 : 1.4 }; if (d.bate > 0) o.contra = "#ffffff"; F.desenhar(ctx, DISCOS_GIRADOS[i], o);
  ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.67 + 0.08 * Math.sin(t * 0.16); for (let j = 0; j < 3; j++) { let a = d.gira * 1.6 + j * 2.094, u = Math.cos(a) * 38 * e; if (Math.sin(a) < 0) continue; pol(ctx, [[u - 6 * e, 0], [u, -1.8 * e], [u + 6 * e, 0], [u, 1.8 * e]].map(function (v) { let y = v[1] + Math.sin(a) * 38 * e * Math.sin(-d.rola); return [p[0] + v[0] * c - y * n, p[1] + v[0] * n + y * c]; }), "#ffffff"); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";      // faíscas que correm pelo anel e mostram o giro. Nada de halo em volta
}
function feixe(ctx, x, y, k, t, frente) { // k: de 0 (apagado) a 1. Desenhe uma metade antes de quem sobe e a outra depois
  if (k <= 0) return; let a = F.ponto(x, y + 8, 0), X = a[0], y0 = a[1], y1 = y0 + (3 - y0) * k * k * (3 - 2 * k), w0 = 13, w1 = 13 + 13 * k, s = Math.sin(t * 0.3) * 0.05; ctx.globalCompositeOperation = "lighter";
  if (!frente) { ctx.globalAlpha = 0.34 + s; pol(ctx, [[X - w0, y0], [X + w0, y0], [X + w1, y1], [X - w1, y1]], "#ff5a3c"); ctx.globalAlpha = 0.4 + s; pol(ctx, [[X - w0 * 0.6, y0], [X + w0 * 0.6, y0], [X + w1 * 0.62, y1], [X - w1 * 0.62, y1]], "#ffc98a"); if (k > 0.8) { ctx.globalAlpha = 0.5; let p = []; for (let i = 0; i < 10; i++) { let g = i / 10 * 6.283; p.push([X + Math.cos(g) * w1 * 1.25, 3 + Math.sin(g) * 5]); } pol(ctx, p, "#ff8a5a"); } }
  else for (let i = 0; i < 5; i++) { let u = ((i / 5 - t * 0.012) % 1 + 1) % 1, q = y0 + (y1 - y0) * u, w = w0 + (w1 - w0) * u, h = 2.6; ctx.globalAlpha = 0.3 * Math.sin(u * 3.14); pol(ctx, [[X - w, q], [X, q + h], [X + w, q], [X + w, q + 1.6], [X, q + h + 1.8], [X - w, q + 1.6]], "#ffe9b8"); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
}
// h: { x, y, z, g (guinada: 0 direita, PI esquerda), tilt, arma (ângulo do cano), coice, helice (cresce 0.9 por quadro), vida }
function bocaDaArma(h, r) {               // um ponto a r unidades do eixo da arma, na linha do cano
  let c = Math.cos(h.tilt), n = Math.sin(h.tilt), x = EIXO_ARMA[0] * Math.cos(h.g), y = EIXO_ARMA[1]; r -= (h.coice || 0) * 2; return [h.x + x * c - y * n + Math.cos(h.arma) * r, h.y + x * n + y * c + Math.sin(h.arma) * r];
}
function desenharHeli(ctx, h) {           // a hélice é luz: um disco transparente, duas pás que piscam e um clarão que dá a volta
  let o = { x: h.x, y: h.y, z: h.z, guinada: h.g, arfa: -h.tilt * Math.cos(h.g), esc: 1 }, A = bocaDaArma(h, 0); F.desenhar(ctx, HELI, o); F.desenhar(ctx, ARMA_HELI, { x: A[0] - Math.cos(h.arma) * (h.coice || 0) * 2, y: A[1] - Math.sin(h.arma) * (h.coice || 0) * 2, z: 4, arfa: -h.arma }); if (h.coice > 0.4) { let b = bocaDaArma(h, 22), q = F.ponto(b[0], b[1], 4), g = []; for (let i = 0; i < 10; i++) { let r = i % 2 ? 2.4 : 6.5; g.push([q[0] + Math.cos(i * 0.628 + h.arma) * r, q[1] + Math.sin(i * 0.628 + h.arma) * r]); } pol(ctx, g, "#fff0a8"); } let p = F.ponto(h.x, h.y - 1, h.z), g = h.tilt, c = Math.cos(g), n = Math.sin(g), acha = 0.09 + limite((h.y - F.cam.y) / 700, -0.16, 0.2), P = function (a, r) { let u = Math.cos(a) * r, v = Math.sin(a) * r * acha; return [p[0] + u * c - v * n, p[1] + u * n + v * c]; }, roda = [], a = h.helice * 1.7, viva = h.vida > 0;
  for (let i = 0; i < 16; i++) roda.push(P(i / 16 * 6.283, 41)); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = viva ? 0.17 : 0.08; pol(ctx, roda, "#bff9f9"); [0, 3.1416].forEach(function (d) { ctx.globalAlpha = 0.5; pol(ctx, [P(0, 0), P(a + d - 0.5, 41), P(a + d - 0.25, 42), P(a + d, 41)], "#8fe9ee"); ctx.globalAlpha = 0.95; pol(ctx, [P(a + d + 1.57, 1.6), P(a + d - 0.03, 41), P(a + d + 0.05, 41), P(a + d - 1.57, 1.6)], "#e9ffff"); });
  let b = h.helice * 0.31; ctx.globalAlpha = 0.6; let q = P(b, 38), e = 5 + 3 * Math.sin(b); pol(ctx, [[q[0] - e * 2.4, q[1]], [q[0], q[1] - e * 0.4], [q[0] + e * 2.4, q[1]], [q[0], q[1] + e * 0.4]], "#ffffff"); let ca = Math.cos(o.arfa), sa = Math.sin(o.arfa), rx = -72 * ca + 14 * sa, T = F.ponto(h.x + rx * Math.cos(h.g), h.y + 14 * ca + 72 * sa, h.z + rx * Math.sin(h.g)); ctx.globalAlpha = 0.24; pol(ctx, [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return [T[0] + Math.cos(i * 0.785) * 8 * Math.max(0.3, Math.abs(Math.cos(h.g))), T[1] + Math.sin(i * 0.785) * 8]; }), "#8fe9ee"); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
}

// ---- explosões: tudo o que se solta segue o caminho do projétil ----
const BRILHOS = ["#b2fcff", "#ffffff", "#7df0ff", "#ffe14d", "#ff5a3c", "#b2fcff"];
function estilhacos(x, y, n, forca, abre, dx, dy) {      // (dx, dy): para onde ia o projétil, e para onde eles voam. abre: meia largura do leque, em radianos
  let g = Math.atan2(dy, dx), l = []; for (let i = 0; i < n; i++) { let a = g + (Math.random() + Math.random() - 1) * abre, v = forca * entre(0.35, 1.15), r = entre(1.8, 3 + forca * 0.7), p = [], m = 3 + Math.floor(Math.random() * 3); for (let j = 0; j < m; j++) { let b = (j + entre(-0.25, 0.25)) / m * 6.283; p.push([Math.cos(b) * r * entre(0.7, 1.5), Math.sin(b) * r * entre(0.5, 1)]); } l.push({ x: x + entre(-10, 10), y: y + entre(-4, 4), vx: Math.cos(a) * v, vy: Math.sin(a) * v, p: p, a: entre(0, 6), va: entre(-0.35, 0.35), b: entre(0, 6), vb: entre(0.12, 0.4), cor: sorteia(BRILHOS), t: 0, vida: entre(34, 60 + forca * 7) }); } return l;
}
function moverCaco(c) { c.vy += 0.045; c.vx *= 0.985; c.vy *= 0.985; c.x += c.vx; c.y += c.vy; c.a += c.va; c.b += c.vb; if (c.y > 0) { c.y = 0; c.vy *= -0.5; c.vx *= 0.7; } return ++c.t < c.vida; }      // use em cacos.filter(CAMPO.moverCaco)
function explosao(x, y, dx, dy) {         // a do disco: a estrela no lugar, outra menor adiante e dois leques. Devolve { fogos, cacos }; some 1 ao t de cada fogo por quadro, até 40
  let r = Math.hypot(dx, dy) || 1; dx /= r; dy /= r; return { fogos: [{ x: x, y: y, r: 74, t: 0, n: entre(0, 9) }, { x: x + dx * 30, y: y + dy * 30, r: 40, t: -5, n: 5 }], cacos: estilhacos(x, y, 70, 8, 0.6, dx, dy).concat(estilhacos(x, y, 34, 5, 1.3, dx, dy)) };
}
function desenharFogo(ctx, f) {           // três estrelas que crescem uma dentro da outra
  let p = F.ponto(f.x, f.y, 6), v = f.t / 24; [["#ff6a24", 1, 0], ["#ffb03a", 0.76, 0.1], ["#fff0a8", 0.48, 0.2]].forEach(function (c, i) { let r = f.r * c[1] * Math.min(1, v * 3.4 + 0.25) * (1 - Math.max(0, v - 0.35 + c[2]) * 1.5); if (r <= 1) return; let g = []; for (let j = 0; j < 14; j++) { let a = j / 14 * 6.283 + f.n + i, k = (j % 2 ? 0.62 : 1) * (0.8 + acaso(j, f.n + i) * 0.35); g.push([p[0] + Math.cos(a) * r * k, p[1] + Math.sin(a) * r * k]); } pol(ctx, g, c[0]); });
}
function desenharCaco(ctx, c) {           // gira em torno de dois eixos: quando a face pega a luz, fica branca
  let p = F.ponto(c.x, c.y, 8), e = Math.min(1, (c.vida - c.t) / 16), co = Math.cos(c.a), n = Math.sin(c.a), k = Math.cos(c.b), v = Math.hypot(c.vx, c.vy), q = c.p.map(function (w) { let x = w[0] * e, y = w[1] * e * (0.2 + 0.8 * Math.abs(k)); return [p[0] + x * co - y * n, p[1] + x * n + y * co]; });
  if (v > 1.4) { ctx.globalAlpha = 0.45 * e; pol(ctx, [[p[0] - c.vy / v * 1.6 * e, p[1] + c.vx / v * 1.6 * e], [p[0] - c.vx * 3.6, p[1] - c.vy * 3.6], [p[0] + c.vy / v * 1.6 * e, p[1] - c.vx / v * 1.6 * e]], c.cor); ctx.globalAlpha = 1; } pol(ctx, q, Math.abs(k) > 0.82 ? "#ffffff" : c.cor);
}
function chamas(ctx, x, y, z, l, n, tempo) { for (let i = 0; i < 5; i++) { let q = F.ponto(x + (i - 2) * l * 0.42 + Math.sin(n + i) * 3, y, z), h = (9 + 6 * Math.sin(tempo * 0.21 + i * 1.9 + n)) * q[2], w = 4.4 * q[2], v = Math.sin(tempo * 0.16 + i * 2.3) * 2; pol(ctx, [[q[0] - w, q[1]], [q[0] - w * 0.7, q[1] - h * 0.5], [q[0] + v, q[1] - h], [q[0] + w * 0.8, q[1] - h * 0.45], [q[0] + w, q[1]]], "#ff6a24"); pol(ctx, [[q[0] - w * 0.5, q[1]], [q[0] + v * 0.6, q[1] - h * 0.56], [q[0] + w * 0.5, q[1]]], "#ffd84a"); } }

// ---- o chão: planos que clareiam até o horizonte, a rua e um primeiro plano mais escuro, onde fica o mapa. h: um item de V.HORAS ----
function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
function tom(a, b, t) { a = rgb(a); b = rgb(b); return "rgb(" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join() + ")"; }
function chao(ctx, W, B, h, a, b) {       // B: a borda de baixo da tela; a e b: onde a rua começa e acaba
  let faixa = function (z0, z1, c) { pol(ctx, [[a, z0], [b, z0], [b, z1], [a, z1]].map(function (v) { return F.ponto(v[0], 0, v[1]); }), c); };
  [[-9000, 0.6], [-2600, 0.38], [-1100, 0.2], [-480, 0.08], [-150, 0]].forEach(function (f, i) { let y = i ? F.ponto(0, 0, f[0])[1] : F.cam.y; ctx.fillStyle = tom(h.chao, h.horizonte, f[1]); ctx.fillRect(-W / 2 - 2, y, W + 4, B - y + 2); });
  faixa(-22, 44, tom(h.chao, h.claro, 0.24)); faixa(-22, -18, tom(h.chao, h.escuro, 0.2)); let f = F.ponto(0, 0, 46)[1]; ctx.fillStyle = tom(h.chao, h.escuro, 0.36); ctx.fillRect(-W / 2 - 2, f, W + 4, B - f + 2);
}

// ---- o minimapa transparente: marcas claras com uma sombra fina, direto sobre o primeiro plano escuro ----
// o: { x, y (canto de cima), w, de, ate (o mundo), teto (o y mais alto), vista: [esquerda, direita], casco: 0 a 1, marcas: [{ tipo, x, y, l }], t }
const MARCAS = { casa: "#fff3d6", celeiro: "#ffd3c4", ruina: "#ffffff", gente: "#ffffff", vaca: "#ffffff", armado: "#ffe95c", bruto: "#ffb0a0", heli: "#ffc9ba", disco: "#9ff6ff" };
function mapa(ctx, o) {
  let y0 = o.y, m = o.w, t = o.t || 0, X = function (x) { return o.x + 4 + (limite(x, o.de, o.ate) - o.de) / (o.ate - o.de) * (m - 8); }, Y = function (y) { return y0 + 5 + limite((y - o.teto) / -o.teto, 0, 1) * 18; };
  let marca = function (p, cor, a) { ctx.globalAlpha = 0.5 * (a || 1); pol(ctx, p.map(function (v) { return [v[0] + 0.8, v[1] + 0.9]; }), "#1a0f24"); ctx.globalAlpha = a || 1; pol(ctx, p, cor); ctx.globalAlpha = 1; }, r = function (x, y, w, h, cor, a) { marca([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], cor, a); }, meio = o.x + m / 2, c = o.casco;
  if (c !== undefined) { r(meio, y0, m - 8, 2.6, "#ffffff", 0.28); if (c > 0) r(o.x + 4 + (m - 8) * c / 2, y0, (m - 8) * c, 2.6, c > 0.5 ? "#c9fbff" : c > 0.25 ? "#ffe98a" : t % 20 < 12 ? "#ffc2b5" : "#ffffff"); }
  if (o.vista) [[X(o.vista[0]), 1], [X(o.vista[1]), -1]].forEach(function (k) { r(k[0], y0 + 16, 0.9, 20, "#ffffff", 0.6); r(k[0] + k[1] * 2, y0 + 6, 4, 0.9, "#ffffff", 0.6); r(k[0] + k[1] * 2, y0 + 26, 4, 0.9, "#ffffff", 0.6); }); r(meio, y0 + 26.4, m - 8, 0.8, "#ffffff", 0.5);
  o.marcas.forEach(function (q) {
    let x = X(q.x), y = Y(q.y || 0), w = Math.max(3, (q.l || 0) * 2 / (o.ate - o.de) * m * 0.8), cor = MARCAS[q.tipo], k = t % 30 < 20 ? 1 : 0.65, h = q.tipo === "bruto" ? 1.35 : 1;
    if (q.tipo === "ruina") r(x, y0 + 25, w, 1.4, cor, 0.45); else if (q.tipo === "casa") r(x, y0 + 23.2, w, 5.6, cor); else if (q.tipo === "celeiro") marca([[x - w / 2, y0 + 26], [x - w / 2, y0 + 21], [x, y0 + 18], [x + w / 2, y0 + 21], [x + w / 2, y0 + 26]], cor); else if (q.tipo === "gente") r(x, y0 + 29.2, 1.3, 2.6, cor); else if (q.tipo === "vaca") r(x, y0 + 29.2, 3.2, 2.2, cor);
    else if (q.tipo === "heli") { r(x, y - 2, 8, 1, "#ffffff"); marca([[x - 3, y - 0.6], [x + 3, y - 0.6], [x + 1.6, y + 2.2], [x - 1.6, y + 2.2]], cor); } else if (q.tipo === "disco") marca([[x - 6, y], [x, y - 2.6], [x + 6, y], [x, y + 2.6]], cor); else marca([[x, y0 + 27.6], [x - 3 * k * h, y0 + 27.6 + 5.4 * h], [x + 3 * k * h, y0 + 27.6 + 5.4 * h]], cor);
  });
}

return { MODELOS: { discos: DISCOS_GIRADOS, heli: HELI, armaHeli: ARMA_HELI, nave: NAVE, construcoes: TIPOS, ruina: ruinaDe, silo: SILO, caixaDagua: CAIXA_DAGUA, poste: POSTE, cerca: CERCA, fardo: FARDO, missil: MISSIL }, VACA: VACA,
  inclinar: inclinar, embalar: embalar, inclinacao: inclinacao, disco: desenharDisco, feixe: feixe, heli: desenharHeli, bocaDaArma: bocaDaArma, estilhacos: estilhacos, moverCaco: moverCaco, explosao: explosao, caco: desenharCaco, fogo: desenharFogo, chamas: chamas, chao: chao, mapa: mapa, MARCAS: MARCAS };
})();
