// ==================================================================================================================
// PSEUDO 3D: desenho 2D que sugere volume com superfícies simples, retas e chapadas. Tirado do Serviço Arriscado e do estudo de
// formas que veio antes dele. Tudo fica dentro de PSEUDO3D; não precisa de nenhum outro módulo.
// Objetos, prédios, veículos, árvores e nuvens têm volume: são listas de faces, e a direção de cada uma escolhe um de 4 tons.
// GENTE E BICHOS NÃO: são chapados, e a vida deles está no movimento. Veja boneco.js.
// ==================================================================================================================
const PSEUDO3D = (function () {
const PE = 92, FUNDO = 92, ZP = -18, ZE = -60, ROLANTE = 0.62, VAO_ESC = 13;      // pé-direito, profundidade de um cômodo; z das pessoas e das escadas; velocidade dos degraus e meia profundidade da escada
// quatro horas do dia: a luz muda o tom das faces, e não os objetos. luz: de onde ela vem [x, y, z]; y para baixo, z na direção de quem olha
const HORAS = [
  { nome: "Manhã", luz: [-0.62, -0.5, 0.6], ceu: ["#3f8fd0", "#a9dcec"], horizonte: "#cfe6e2", chao: "#d59a5b", claro: "#fff3cf", escuro: "#5a3f78", tinta: "#ffffff", contra: null, astro: null },
  { nome: "Meio-dia", luz: [0.28, -0.9, 0.36], ceu: ["#0d6fd6", "#6cc4f0"], horizonte: "#e8dcb8", chao: "#e0a55e", claro: "#ffffff", escuro: "#4a3a80", tinta: "#ffffff", contra: null, astro: null },
  { nome: "Tarde", luz: [0.86, -0.34, 0.4], ceu: ["#5b3f95", "#ff9d5c"], horizonte: "#ffc27a", chao: "#c9713f", claro: "#ffd98a", escuro: "#45205f", tinta: "#ffe0c4", contra: "#ffe9a8", astro: ["#fff0b0", 0.3, 44] },
  { nome: "Noite", luz: [-0.5, -0.5, 0.7], ceu: ["#070b1c", "#1d3350"], horizonte: "#23435a", chao: "#2b2a3f", claro: "#8f8fb4", escuro: "#0b0a18", tinta: "#9890bc", contra: "#5fe0d2", astro: ["#dff7f0", 0.27, 175] }
];
const CORES = {
  parede0: "#d9a441", parede1: "#3e8f92", parede2: "#c9644b", parede3: "#7d8f5a", parede4: "#8a6a9c", parede5: "#d08a6a", piso: "#8d6f63", teto: "#b9a78f", laje: "#2a2740", quina: "#565170", poco: "#4a4560", trilho: "#8b8aa0",
  porta: "#efe3c8", batente: "#5b3a3a", docs: "#d8382e", ouro: "#f0c14b", saida: "#3fae7a", cabine: "#e0762f", cabine2: "#f1dfb4", metal: "#a9b2c0", degrau: "#c9c3d6", madeira: "#a5673f", madeira2: "#6f4433", estofado: "#3f7f8f", muro: "#cfc3ae", folha: "#4f9a58", vaso: "#b5573a", caixa: "#c79454", luz: "#ffe9a6", vidro: "#5e8fb0", quadro: "#efe6d2", tela: "#d98a4a",
  rival: "#c22a2f", rivalCalca: "#82181f", gravataPreta: "#17131c", terno: "#323c68", camisa: "#fbf6ea", vinho: "#e03a30", calca: "#2a3259", sapato: "#0e0f1c", pele: "#e0a27c", cabelo: "#2a1c22", arma: "#3a3d4c", farda: "#c89238", fardaCalca: "#5a4653", quepe: "#8f6228", insignia: "#ffe9a0", borracha: "#1d1b2c", agua: "#6fb6d6", placa: "#ffd23f", moto: "#d8382e", aco: "#8f97ab", vidraca: "#a9d3dd", pano1: "#f4efe2", pano2: "#e0762f", corda: "#d9d3c4", bala: "#fff0a8", balaRuim: "#ff7a5c", carro: "#c8342d", pneu: "#23212e", rua: "#3b3a52", calcada: "#6d6a80", po: "#d9cdb8",
  // do estudo de formas: avião, casas e natureza
  vermelho: "#d8382e", creme: "#f4e6c4", preto: "#33303d", cal: "#f1ead8", rosa: "#e79a8e", azul: "#6fa9c9", amarelo: "#eec04f", telha: "#c4532d", cacto: "#4c8a4e", copa: "#5f8f3f", tronco: "#7a5138", pedra: "#a5897b", serra: "#a5647a", serra2: "#8a5a8c", chapeu: "#e2b96a", roupa: "#e8683f", urubu: "#2a2433", vidroAviao: "#24476b", portaAzul: "#2f7d8c"
};
const REGRAS = { tons: "4", passagem: "seca", contraluz: "auto", projecao: "perspectiva", traco: "liso" };      // as aprovadas. tons: "2" a "4"; passagem: "seca" ou "trama"; contraluz: "auto", "sempre" ou "nunca"; projecao: ou "obliqua"

// ---- contas ----
function limite(v, a, b) { return Math.max(a, Math.min(b, v)); }
function acaso(i, s) { let v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }      // sempre o mesmo para o mesmo lugar
function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
function mistura(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function css(c, a) { return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + (a === undefined ? 1 : a) + ")"; }
function normal(v) { let d = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / d, v[1] / d, v[2] / d]; }

// ==================================================================================================================
// FACETAS: o estilo. Um modelo é uma lista de faces { m: material, p: pontos [x, y, z] }.
// ==================================================================================================================
const FACETAS = (function () {
  let luz = normal(HORAS[0].luz), amb = null, regras = REGRAS, cam = { x: 0, y: -60, foco: 430 }, guardadas = new Map(), tramas = new Map();

  // ---- montar: peças convexas simples. orienta() vira cada face para fora da peça ----
  function orienta(faces, m) {
    let c = [0, 0, 0], n = 0; faces.forEach(function (p) { p.forEach(function (v) { c[0] += v[0]; c[1] += v[1]; c[2] += v[2]; n++; }); }); c = c.map(function (v) { return v / n; });
    return faces.map(function (p, i) { let q = cruz(p), a = p[0]; if (q[0] * (a[0] - c[0]) + q[1] * (a[1] - c[1]) + q[2] * (a[2] - c[2]) < 0) p = p.slice().reverse(); return { m: typeof m === "function" ? m(i) : m, p: p }; });
  }
  function cruz(p) {                      // a direção para onde a face olha
    let x = 0, y = 0, z = 0; for (let i = 0; i < p.length; i++) { let a = p[i], b = p[(i + 1) % p.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } return [x, y, z];
  }
  function entreAneis(aneis, m) {         // liga anéis de pontos em faixas e fecha as pontas
    let f = [], n = aneis[0].length; for (let k = 0; k + 1 < aneis.length; k++) for (let i = 0; i < n; i++) f.push([aneis[k][i], aneis[k][(i + 1) % n], aneis[k + 1][(i + 1) % n], aneis[k + 1][i]]);
    f.push(aneis[0], aneis[aneis.length - 1]); return orienta(f, m);
  }
  function caixa(x0, x1, y0, y1, z0, z1, m) { let a = function (x) { return [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]]; }; return entreAneis([a(x0), a(x1)], m); }
  function tronco(n, y0, r0, y1, r1, m, o) {      // de pé: base em y0, topo em y1. o: { x, z, giro, torto, achata }
    o = o || {}; let anel = function (y, r, s) { let q = []; for (let i = 0; i < n; i++) { let a = (i + (o.giro || 0)) / n * Math.PI * 2, k = r * (1 + (o.torto ? (acaso(i + 1, o.torto + s * 0) - 0.5) * 0.5 : 0)); q.push([(o.x || 0) + Math.cos(a) * k, y, (o.z || 0) + Math.sin(a) * k * (o.achata || 1)]); } return q; };
    return entreAneis([anel(y0, r0, 0), anel(y1, r1, 1)], m);
  }
  const SECAO = [[0.5, -1], [1, -0.4], [1, 0.5], [0.5, 1], [-0.5, 1], [-1, 0.5], [-1, -0.4], [-0.5, -1]];
  function tubo(secoes, m) { return entreAneis(secoes.map(function (s) { return SECAO.map(function (v) { return [s[0], s[1] + v[1] * s[2], v[0] * s[3]]; }); }), m); }      // deitado: [x, y do meio, meia altura, meia largura]
  function mudar(faces, fn) { return faces.map(function (f) { return Object.assign({}, f, { p: f.p.map(fn) }); }); }

  // ---- a cor de uma face: material + tom + distância ----
  function cor(m, u, longe) {             // u: 0 sombra, 0.5 cor própria, 1 luz
    let nv = Math.round(longe * 12), ch = m + "|" + Math.round(u * 60) + "|" + nv, c = guardadas.get(ch); if (c) return c;
    let b = rgb(CORES[m]).map(function (v, i) { return v * amb.tinta[i] / 255; }), s = mistura(b.map(function (v) { return v * 0.62; }), amb.escuro, 0.42), l = mistura(b, amb.claro, 0.18 + (b[0] + b[1] + b[2]) / 765 * 0.36);
    c = css(mistura(u < 0.5 ? mistura(s, b, u * 2) : mistura(b, l, u * 2 - 1), amb.horizonte, nv / 12)); guardadas.set(ch, c); return c;
  }
  function trama(ctx, a, b) {             // xadrez de dois tons, como nas placas de vídeo de poucas cores
    let ch = a + b, t = tramas.get(ch); if (t) return t; if (tramas.size > 900) tramas.clear();
    let c = document.createElement("canvas"); c.width = c.height = 4; let g = c.getContext("2d"); g.fillStyle = a; g.fillRect(0, 0, 4, 4); g.fillStyle = b; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i, j, 1, 1);
    t = ctx.createPattern(c, "repeat"); if (t.setTransform) t.setTransform(new DOMMatrix([1.8, 0, 0, 1.8, 0, 0])); tramas.set(ch, t); return t;
  }
  function tinta(ctx, m, n, longe, fino) {      // a regra central do estilo: a direção da face escolhe um de poucos tons
    let v = limite(n[0] * luz[0] + n[1] * luz[1] + n[2] * luz[2], -0.2, 1) * 0.88 - n[1] * 0.12, t = limite(v + 0.12, 0, 0.999);
    if (regras.tons === "livre") return cor(m, t, longe);
    let N = +regras.tons + (fino ? 2 : 0), i = Math.floor(t * N), r = t * N - i; if (regras.passagem === "trama" && r > 0.62 && i < N - 1) return trama(ctx, cor(m, i / (N - 1), longe), cor(m, (i + 1) / (N - 1), longe));
    return cor(m, i / (N - 1), longe);
  }

  // ---- projetar: do lugar no mundo ao lugar na tela ----
  function ponto(x, y, z) { let k = cam.foco / (cam.foco - Math.min(z, cam.foco * 0.6)); return [(x - cam.x) * k, cam.y + (y - cam.y) * k, k]; }
  function obliqua(o) { return regras.projecao === "obliqua" && (o.z || 0) > -900; }      // as serras ficam longe demais para ela
  function projetor(o) {                  // oblíqua: todo objeto mostra os mesmos lados, esteja onde estiver na tela
    if (!obliqua(o)) return function (v) { return ponto(v[0], v[1], v[2]); };
    let c = ponto(o.x, o.y, o.z || 0), k = c[2]; return function (v) { let d = v[2] - (o.z || 0); return [c[0] + (v[0] - o.x - d * 0.42) * k, c[1] + (v[1] - o.y + d * 0.36) * k, k]; };
  }
  function girado(o) {                    // rola (asas), arfa (nariz) e guinada (rumo), nesta ordem
    let e = o.esc || 1, cr = Math.cos(o.rola || 0), sr = Math.sin(o.rola || 0), ca = Math.cos(o.arfa || 0), sa = Math.sin(o.arfa || 0), cg = Math.cos(o.guinada || 0), sg = Math.sin(o.guinada || 0);
    return function (p) { let y = p[1] * cr - p[2] * sr, z = p[1] * sr + p[2] * cr, x = p[0] * ca + y * sa; y = y * ca - p[0] * sa; return [o.x + (x * cg - z * sg) * e, o.y + y * e, (o.z || 0) + (x * sg + z * cg) * e]; };
  }
  function area(q) { let a = 0; for (let i = 0; i < q.length; i++) { let u = q[(i + 1) % q.length]; a += q[i][0] * u[1] - u[0] * q[i][1]; } return a; }
  function risca(ctx, q) { ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath(); }

  function desenhar(ctx, faces, o) {      // o: { x, y, z, esc, guinada, arfa, rola }
    let g = girado(o), P = projetor(o), z = o.z || 0, longe = limite((-z - 350) / 5200, 0, 0.6), lista = [];
    let olhar = obliqua(o) ? [0.42, -0.36, 1] : normal([cam.x - o.x, cam.y - o.y, cam.foco - z]);
    faces.forEach(function (f) {
      let w = f.p.map(g), q = w.map(P), a = area(q); if (a <= 0.02) { if (!f.dupla || a > -0.02) return; w.reverse(); q.reverse(); }
      let d = 0; w.forEach(function (v) { d += v[0] * olhar[0] + v[1] * olhar[1] + v[2] * olhar[2]; }); lista.push({ q: q, d: d / w.length + (f.frente || 0) * (o.esc || 1), n: normal(cruz(w)), m: f.m, fino: f.fino, brilha: f.brilha });
    });
    lista.sort(function (a, b) { return a.d - b.d; });
    let c = regras.contraluz === "nunca" ? null : o.contra || amb.contra || (regras.contraluz === "sempre" ? css(amb.claro) : null);
    if (c && z > -900) {                  // contraluz: a mesma silhueta, deslocada para o lado da luz de trás
      let e = (o.fio || 1.7) * ponto(0, 0, z)[2]; ctx.save(); ctx.translate(amb.lado[0] * e, amb.lado[1] * e); ctx.fillStyle = c; ctx.beginPath(); lista.forEach(function (f) { risca(ctx, f.q); }); ctx.fill(); ctx.restore();
    }
    ctx.lineWidth = regras.traco === "pixels" ? 1 : 0.35; ctx.lineJoin = "round"; lista.forEach(function (f) { ctx.fillStyle = ctx.strokeStyle = f.brilha || tinta(ctx, f.m, f.n, longe, f.fino); ctx.beginPath(); risca(ctx, f.q); ctx.fill(); ctx.stroke(); });
  }
  function sombra(ctx, faces, o) {        // soma ao caminho aberto a sombra do modelo, deitada no chão. Quem chama preenche tudo de uma vez
    let g = girado(o), P = projetor({ x: o.x, y: 0, z: o.z }), f = (o.voa ? 0.22 : 1) / Math.max(0.3, -luz[1]);
    faces.forEach(function (F) { let q = F.p.map(function (p) { let v = g(p), h = -v[1]; return P([v[0] - luz[0] * f * h, 0, v[2] - luz[2] * f * h]); }); if (area(q) < 0) q.reverse(); risca(ctx, q); });
  }
  return { caixa: caixa, tronco: tronco, tubo: tubo, orienta: orienta, mudar: mudar, desenhar: desenhar, sombra: sombra, cruz: cruz, ponto: ponto, risca: risca, cor: cor, cam: cam,
    ambiente: function (a, l, r, mudou) { amb = a; luz = normal(l); regras = r; if (mudou) { guardadas.clear(); tramas.clear(); } } };
})();
const F = FACETAS;

// ---- a luz do quadro. Chame antes de desenhar. a: um item de HORAS, ou { luz, claro, escuro, horizonte, tinta, contra, lado } ----
let ultima = "";
function iluminar(a, regras) {
  let r = Object.assign({}, REGRAS, regras), k = function (c) { return typeof c === "string" ? rgb(c) : c; }, q = { claro: k(a.claro), escuro: k(a.escuro), horizonte: k(a.horizonte), tinta: k(a.tinta), contra: a.contra || null, lado: a.lado || [0.75, -0.66] }, s = JSON.stringify([q, r]);
  F.ambiente(q, a.luz, r, s !== ultima); ultima = s;
}

// ---- superfícies soltas: com elas se fazem paredes, pisos, lajes e janelas ----
function pol(ctx, p, cor) { ctx.fillStyle = cor; ctx.beginPath(); F.risca(ctx, p); ctx.fill(); }
function face(ctx, p, m, u) { ctx.fillStyle = ctx.strokeStyle = F.cor(m, u, 0); ctx.beginPath(); F.risca(ctx, p.map(function (v) { return F.ponto(v[0], v[1], v[2]); })); ctx.fill(); ctx.lineWidth = 0.3; ctx.stroke(); }
function parede(ctx, x0, x1, y0, y1, z, m, u) { if (x1 > x0) face(ctx, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], m, u); }
function chapa(ctx, x0, x1, y, z0, z1, m, u) { if (x1 > x0) face(ctx, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], m, u); }
function talho(p, y0, y1) {               // corta um polígono entre duas alturas do mundo
  [[y0, 1], [y1, -1]].forEach(function (c) { let r = []; p.forEach(function (a, i) { let b = p[(i + 1) % p.length], da = (a[1] - c[0]) * c[1], db = (b[1] - c[0]) * c[1]; if (da >= 0) r.push(a); if (da * db < 0) { let t = da / (da - db); r.push([a[0] + (b[0] - a[0]) * t, c[0], a[2] + (b[2] - a[2]) * t]); } }); p = r; }); return p;
}
function faceEntre(ctx, p, m, u, y0, y1, alfa) { p = talho(p, y0, y1); if (p.length < 3) return; if (alfa) ctx.globalAlpha = alfa; face(ctx, p, m, u); ctx.globalAlpha = 1; }
// O cenário se vê por aberturas: recorta o que vem depois pelo retângulo da frente, em pontos inteiros da tela. É o que impede fios de luz
// nas emendas e escadas que vazam por cima da laje. Use entre ctx.save() e ctx.restore()
function abertura(ctx, x0, x1, y0, y1) {
  let M = ctx.getTransform(), X = function (v) { return (Math.round((v - F.cam.x) * M.a + M.e) - M.e) / M.a; }, Y = function (v) { return (Math.round(v * M.d + M.f) - M.f) / M.d; }, a = X(x0), b = Y(y0); ctx.beginPath(); ctx.rect(a, b, X(x1) - a, Y(y1) - b); ctx.clip();
}
// um cômodo vazio em corte, do fundo para a frente. o: { e, d, y, cor, pe, luzes: [x], semParede: 1 (a da direita) ou -1 }
function comodo(ctx, o) {
  let e = o.e, d = o.d, y = o.y, yt = y - (o.pe || PE), Z = -FUNDO, m = o.cor; parede(ctx, e, d, yt, y, Z, m, 0.5); parede(ctx, e, d, yt, yt + 9, Z, m, 0.22); parede(ctx, e, d, y - 7, y, Z, "batente", 0.5);
  (o.luzes || []).forEach(function (x) { face(ctx, [[x - 13, yt + 17, Z], [x + 13, yt + 17, Z], [x + 40, y - 18, Z], [x + 22, y - 7, Z], [x - 22, y - 7, Z], [x - 40, y - 18, Z]], m, 0.72); });
  if (o.semParede !== -1) face(ctx, [[e, yt, 0], [e, yt, Z], [e, y, Z], [e, y, 0]], m, 0.85); if (o.semParede !== 1) face(ctx, [[d, yt, 0], [d, yt, Z], [d, y, Z], [d, y, 0]], m, 0.15);
  if (F.cam.y > yt) chapa(ctx, e, d, yt, 0, Z, "teto", 0.12); if (F.cam.y < y) chapa(ctx, e, d, y, 0, Z, "piso", 0.62);
}
function laje(ctx, x0, x1, y, h) { parede(ctx, x0, x1, y, y + (h || 18), 0, "laje", 0.4); parede(ctx, x0, x1, y, y + 2.6, 0, "quina", 0.6); }      // lisa, só com a quina de cima mais clara
function janela(ctx, x, y) { let Z = -FUNDO; parede(ctx, x - 15, x + 15, y - 68, y - 28, Z, "batente", 0.5); parede(ctx, x - 12.5, x + 12.5, y - 65.5, y - 30.5, Z, "vidro", 0.2); face(ctx, [[x - 12.5, y - 44, Z], [x + 4, y - 65.5, Z], [x + 11, y - 65.5, Z], [x - 12.5, y - 35, Z]], "vidro", 0.55); parede(ctx, x - 1, x + 1, y - 65.5, y - 30.5, Z, "batente", 0.5); }
function porta(ctx, x, y, abre, tipo) { let Z = -FUNDO; parede(ctx, x - 13, x + 13, y - 58, y, Z, "poco", 0.02); F.desenhar(ctx, BATENTE, { x: x, y: y, z: 0 }); F.desenhar(ctx, PORTAS[tipo || "comum"], { x: x - 13, y: y, z: Z + 1.4, guinada: (abre || 0) * 1.75 }); }      // plana; o volume está só na maçaneta
function sombra(ctx, x, y, z, r) { let p = []; for (let i = 0; i < 8; i++) { let a = (i + 0.5) * Math.PI / 4; p.push(F.ponto(x + Math.cos(a) * (r || 8), y, z + Math.sin(a) * 5)); } pol(ctx, p, "rgba(26,16,44,0.36)"); }      // a de quem está em pé no chão: um octógono
function nuvem(ctx, x, y, w, h, m, claro, fundo) {      // duas superfícies: o corpo e a barriga. m: para que lado fica o alto
  pol(ctx, [[x - w, y], [x - w * 0.8, y - h * 0.7], [x - w * 0.4, y - h * 0.8], [x + m - 14, y - h * 1.7], [x + m + 18, y - h * 1.6], [x + w * 0.62, y - h * 0.6], [x + w, y - h * 0.3], [x + w * 0.9, y + h * 0.4], [x - w * 0.86, y + h * 0.5]], claro);
  pol(ctx, [[x - w, y], [x - w * 0.35, y - h * 0.05], [x + m, y + h * 0.1], [x + w * 0.5, y - h * 0.1], [x + w, y - h * 0.3], [x + w * 0.9, y + h * 0.4], [x + w * 0.4, y + h * 0.75], [x - w * 0.5, y + h * 0.8], [x - w * 0.86, y + h * 0.5]], fundo);
}
function ceu(ctx, W, T, B, hora, n) { let a = rgb(hora.ceu[0]), b = rgb(hora.ceu[1]); n = n || 9; for (let i = 0; i < n; i++) { let y0 = T + (B - T) * i / n; ctx.fillStyle = css(mistura(a, b, Math.pow(i / (n - 1), 1.3))); ctx.fillRect(-W / 2 - 2, y0, W + 4, (B - T) / n + 1); } }      // em faixas, sem degradê

// ---- os objetos: placas, poucas e retas. A origem é o pé do objeto ----
const juntar = function () { return [].concat.apply([], arguments); };
const deitar = function (f, fn) { return F.mudar(f, fn).map(function (q) { q.p = q.p.slice().reverse(); return q; }); };
const na = function (n, faces) { faces.forEach(function (f) { f.frente = n; }); return faces; };
const MACANETA = juntar(na(3, F.caixa(20.4, 23.6, -23.5, -16.5, 1.2, 1.8, "ouro")), na(6, deitar(F.tronco(8, 0, 0.9, 2, 2.1, "ouro"), function (v) { return [v[0] + 22, v[2] - 20, v[1] + 1.8]; })), na(7, deitar(F.tronco(8, 2, 2.1, 3.6, 1.2, "ouro"), function (v) { return [v[0] + 22, v[2] - 20, v[1] + 1.8]; })));
function folha(m) { return juntar(F.caixa(0, 26, -58, 0, -1.2, 1.2, m), MACANETA); }
const PORTAS = { comum: folha("porta"), docs: folha("docs"), saida: folha("saida") };
const BATENTE = juntar(F.caixa(-16.5, -13, -62, 0, -FUNDO, -FUNDO + 3.5, "batente"), F.caixa(13, 16.5, -62, 0, -FUNDO, -FUNDO + 3.5, "batente"), F.caixa(-16.5, 16.5, -62, -58, -FUNDO, -FUNDO + 3.5, "batente"));
const MOVEIS = {                          // l: meia largura; h: altura. Todos se pulam, e todos param os tiros baixos
  mesa: { l: 22, h: 23, f: juntar(F.caixa(-22, 22, -23, -19.5, -40, -6, "madeira"), F.caixa(-19, -8, -19.5, 0, -37, -9, "madeira2"), F.caixa(8, 19, -19.5, 0, -37, -9, "madeira2"), na(9, F.caixa(-15, -3, -24, -23, -28, -14, "quadro")), na(12, F.caixa(6, 15, -31, -23, -30, -24, "metal"))) },
  muro: { l: 9, h: 25, f: juntar(F.caixa(-8, 8, -22, 0, -46, -4, "muro"), F.caixa(-9.5, 9.5, -25, -22, -48, -2.5, "degrau")) },
  sofa: { l: 25, h: 22, f: juntar(F.caixa(-19, 19, -26, -2, -46, -37, "estofado"), F.caixa(-19, 19, -13, -3, -37, -8, "estofado"), F.caixa(-25, -19, -20, -2, -46, -7, "estofado"), F.caixa(19, 25, -20, -2, -46, -7, "estofado")) },
  caixote: { l: 13, h: 25, f: juntar(F.caixa(-13, 13, -25, 0, -38, -8, "caixa"), na(8, F.caixa(-13.4, 13.4, -25.4, -21.5, -38.4, -7.6, "madeira")), na(8, F.caixa(-13.4, 13.4, -4, 0, -38.4, -7.6, "madeira"))) }
};
Object.keys(MOVEIS).forEach(function (k) { let m = MOVEIS[k], e = 0.8; m.l *= e; m.h *= e; m.f = F.mudar(m.f, function (v) { return [v[0] * e, v[1] * e, v[2]]; }); });      // na medida das pessoas
const AVISO = juntar(F.orienta([[[-6, 0, -31], [6, 0, -31], [4, -19, -37], [-4, -19, -37]], [[-6, 0, -43], [6, 0, -43], [4, -19, -37], [-4, -19, -37]], [[-6, 0, -31], [-6, 0, -43], [-4, -19, -37]], [[6, 0, -31], [6, 0, -43], [4, -19, -37]]], "placa"), na(3, [{ m: "sapato", dupla: true, p: [[-2.6, -4.5, -32.2], [2.8, -4, -32.1], [0.3, -12, -34.6]] }]));      // a placa de piso molhado
const LUMINARIA = juntar(F.caixa(-0.5, 0.5, -PE, -PE + 9, -46.5, -45.5, "arma"), F.tronco(8, -PE + 17, 10, -PE + 9, 3, "arma", { z: -46 }), F.tronco(8, -PE + 18.4, 6, -PE + 17, 8, "luz", { z: -46 }));
const PLANTA = juntar(F.tronco(6, 0, 4.5, -11, 6.5, "vaso", { z: -76 }), [0, 1, 2, 3, 4, 5, 6].map(function (i) { let a = i * 0.9 + 0.3, c = Math.cos(a), s = Math.sin(a), h = -30 - acaso(i, 3) * 14, r = 9 + acaso(i, 4) * 5; return { m: "folha", dupla: true, frente: 4, p: [[0, -10, -76], [c * r * 0.6 - s * 3.4, h * 0.75, -76 + s * r * 0.6 + c * 3.4], [c * r, h, -76 + s * r], [c * r * 0.6 + s * 3.4, h * 0.7, -76 + s * r * 0.6 - c * 3.4]] }; }));
const SIRENE = juntar(F.tronco(6, -PE + 3, 4, -PE, 5, "arma", { z: -30 }), F.tronco(6, -PE + 9, 2.4, -PE + 3, 3.4, "docs", { z: -30 }));
const CABINE = { atras: juntar(F.caixa(-29, 29, -84, 0, -FUNDO + 4, -FUNDO + 7, "cabine"), na(4, F.caixa(-25, 25, -78, -34, -FUNDO + 7, -FUNDO + 8, "cabine2")), na(8, F.caixa(-25, 25, -31, -28.5, -FUNDO + 8, -FUNDO + 12, "ouro"))), piso: F.caixa(-30, 30, 0, 6, -FUNDO + 4, -1, "cabine"), teto: juntar(F.caixa(-30, 30, -92, -84, -FUNDO + 4, -1, "cabine"), na(-3, F.caixa(-9, 9, -96, -92, -60, -36, "metal"))), luz: na(2, F.caixa(-12, 12, -84.2, -82.6, -60, -36, "luz")) };
const POSTES = [-1, 1].map(function (l) { return F.caixa(l * 28 - 1.2, l * 28 + 1.2, -84, 0, -FUNDO + 7, -FUNDO + 9.6, "ouro"); });
const barra = function (a, b, e, z0, z1, m) { let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), nx = -dy / d * e, ny = dx / d * e, q = [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], P = function (z) { return q.map(function (v) { return [v[0], v[1], z]; }); }, A = P(z0), B = P(z1); return F.orienta([A, B].concat([0, 1, 2, 3].map(function (i) { let j = (i + 1) % 4; return [A[i], A[j], B[j], B[i]]; })), m); };
const EIXO = 37, MOTO = (function () {    // a origem é o ponto em que a roda de trás toca o chão: é em torno dele que ela empina
  let roda = function (x) { let G = function (n, z, r, m, f) { return na(f, deitar(F.tronco(n, -z, r, z, r, m), function (v) { return [v[0] + x, v[2] - 9.5, v[1]]; })); }; return juntar(G(12, 2.3, 9.5, "pneu", 0), G(10, 2.7, 6.2, "metal", 1), G(8, 3, 4.4, "pneu", 2), G(6, 3.4, 1.8, "ouro", 3)); };
  return juntar(roda(0), roda(EIXO), barra([0, -9.5], [15, -13], 1.3, 3.4, 5, "aco"), barra([0, -9.5], [15, -13], 1.3, -5, -3.4, "aco"), barra([30, -31], [EIXO, -9.5], 1.2, 3.4, 5, "ouro"), barra([30, -31], [EIXO, -9.5], 1.2, -5, -3.4, "ouro"),
    na(2, F.caixa(11, 25, -17, -6, -4.4, 4.4, "metal")), na(4, F.caixa(13, 23, -14, -9, -5, 5, "aco")), na(6, F.mudar(F.tubo([[18, -5.5, 1.5, 1.4], [2, -7, 1.7, 1.6], [-13, -11, 2.4, 2.1]], "ouro"), function (v) { return [v[0], v[1], v[2] + 5.8]; })),
    na(5, F.tubo([[32, -25, 2.6, 3], [25, -26.5, 4.8, 4.6], [13, -24, 3, 3.4]], "moto")), na(5, F.tubo([[14, -23, 2, 3.4], [2, -23, 2.2, 3.8], [-7, -25.5, 1.4, 2.8]], "sapato")), na(5, F.tubo([[2, -20.5, 1.8, 3], [-8, -23.5, 1.8, 2.8], [-15, -27, 0.8, 1.4]], "moto")),
    na(6, F.tubo([[43, -23, 1.6, 2], [38, -26, 5, 4.6], [30, -27, 4, 4.4]], "moto")), na(9, F.caixa(41.4, 43.4, -26, -22, -2.4, 2.4, "luz")), na(9, F.orienta([[[37, -30, -3.4], [37, -30, 3.4], [31, -36, 2.4], [31, -36, -2.4]], [[30, -30, 0]]], "vidro").slice(0, 1).map(function (f) { f.dupla = true; return f; })), na(8, F.caixa(27.5, 29, -33, -31.6, -8, 8, "sapato")));
})(), SELA = [5, -24.5];
const VELAME = (function () { let n = 12, A = [[-40, 40], [-54, 37], [-64, 26], [-69, 11], [-70, 1]], f = []; for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { let P = function (r, j) { let a = (j + 0.5) / n * Math.PI * 2; return [Math.cos(a) * r[1], r[0] + (r === A[0] && j % 1 ? 2 : 0), Math.sin(a) * r[1] * 0.8]; }; f.push({ m: i % 2 ? "pano1" : "pano2", dupla: true, p: [P(A[k], i), P(A[k], i + 1), P(A[k + 1], i + 1), P(A[k + 1], i)] }); } return f; })();
const LASCA = {}; ["agua", "bala", "balaRuim", "po", "pano2", "docs", "metal"].forEach(function (m) { LASCA[m] = [{ m: m, dupla: true, p: [[0, -2.6, 0], [1.3, 0, 0], [0, 2.6, 0], [-1.3, 0, 0]] }]; });
const PASTA = juntar(F.caixa(-9, 9, -7, 7, -1.5, 1.5, "ouro"), na(3, F.caixa(-7.5, 7.5, -8.5, 5, 1.5, 2, "quadro")), na(5, F.caixa(-9, 9, -3.5, 7, 2, 2.8, "ouro")), na(8, F.caixa(-2.5, 2.5, -0.5, 3.5, 2.8, 3.2, "docs")));
const SETA = F.orienta([[[14, 0, 0], [-8, -11, 0], [-3, 0, 6]], [[14, 0, 0], [-3, 0, 6], [-8, 11, 0]], [[14, 0, 0], [-8, -11, 0], [-3, 0, -6]], [[14, 0, 0], [-3, 0, -6], [-8, 11, 0]], [[-8, -11, 0], [-3, 0, 6], [-3, 0, -6]], [[-8, 11, 0], [-3, 0, 6], [-3, 0, -6]]], "luz");

// ---- do estudo de formas ----
const espelho = function (faces) { return faces.concat(faces.map(function (f) { return Object.assign({}, f, { p: f.p.map(function (v) { return [v[0], v[1], -v[2]]; }).reverse() }); })); };
const AVIAO = [].concat(
  F.tubo([[31, 0, 6, 5.5], [27, 0, 8.4, 7.6], [14, 0, 9.4, 8]], "creme"),                        // o motor
  F.tubo([[14, 0, 9.4, 8], [-6, -0.5, 9.4, 8], [-40, -4, 3.2, 2.4]], "vermelho"),                // o corpo
  F.orienta([[[13, -9, -5], [13, -9, 5], [7, -16, 4.4], [7, -16, -4.4]], [[7, -16, -4.4], [7, -16, 4.4], [-8, -16, 4.4], [-8, -16, -4.4]], [[-8, -16, -4.4], [-8, -16, 4.4], [-14, -9, 5], [-14, -9, -5]], [[13, -9, 5], [7, -16, 4.4], [-8, -16, 4.4], [-14, -9, 5]], [[13, -9, -5], [7, -16, -4.4], [-8, -16, -4.4], [-14, -9, -5]]], "vidroAviao"),
  espelho([].concat(
    F.orienta([[[11, -17, 0], [9, -18.5, 46], [-3, -18.5, 46], [-9, -17, 0]], [[11, -15, 0], [9, -17, 46], [-3, -17, 46], [-9, -15, 0]], [[11, -17, 0], [11, -15, 0], [9, -17, 46], [9, -18.5, 46]], [[-9, -17, 0], [-9, -15, 0], [-3, -17, 46], [-3, -18.5, 46]], [[9, -18.5, 46], [-3, -18.5, 46], [-3, -17, 46], [9, -17, 46]]], "creme").map(function (f) { f.frente = 2; return f; }),      // a asa, alta
    F.orienta([[[-31, -5, 1], [-34, -5, 17], [-41, -5, 17], [-42, -5, 1]], [[-31, -3.8, 1], [-34, -4, 17], [-41, -4, 17], [-42, -3.8, 1]], [[-31, -5, 1], [-34, -5, 17], [-34, -4, 17], [-31, -3.8, 1]], [[-34, -5, 17], [-41, -5, 17], [-41, -4, 17], [-34, -4, 17]]], "creme"),
    F.caixa(9, 12, 8, 17, 6, 8, "metal"), F.mudar(F.tronco(6, -1.6, 5, 1.6, 5, "preto"), function (v) { return [v[0] + 10, v[2] + 18, v[1] + 9]; })
  )),
  F.orienta([[[-29, -5, 0.9], [-39, -20, 0.6], [-45, -20, 0.6], [-42, -4, 0.9]], [[-29, -5, -0.9], [-39, -20, -0.6], [-45, -20, -0.6], [-42, -4, -0.9]], [[-29, -5, 0.9], [-39, -20, 0.6], [-39, -20, -0.6], [-29, -5, -0.9]], [[-39, -20, 0.6], [-45, -20, 0.6], [-45, -20, -0.6], [-39, -20, -0.6]]], "vermelho"),
  F.tubo([[36, 0, 1, 1], [31, 0, 3, 3]], "metal")
);
function helice(g) { let f = []; [0, 1].forEach(function (i) { let a = g + i * Math.PI, c = Math.cos(a), s = Math.sin(a); f.push({ m: "preto", dupla: true, frente: 6, p: [[33, 0, 0], [33.8, c * 9 - s * 2, s * 9 + c * 2], [33, c * 17, s * 17], [32.4, c * 9 + s * 2, s * 9 - c * 2]] }); }); return f; }
function casa(parede) {
  let L = 34, A = 27, T = 20; return [].concat(F.caixa(-L, L, -A, 0, -T, T, parede),
    F.orienta([[[-L, -A, T], [L, -A, T], [0, -A, T]], [[-L - 5, -A + 2, T + 6], [L + 5, -A + 2, T + 6], [L + 5, -A - 17, 0], [-L - 5, -A - 17, 0]], [[-L - 5, -A + 2, -T - 6], [L + 5, -A + 2, -T - 6], [L + 5, -A - 17, 0], [-L - 5, -A - 17, 0]], [[-L - 5, -A + 2, T + 6], [-L - 5, -A + 2, -T - 6], [-L - 5, -A - 17, 0]], [[L + 5, -A + 2, T + 6], [L + 5, -A + 2, -T - 6], [L + 5, -A - 17, 0]]].slice(1), function (i) { return i < 2 ? "telha" : parede; }).map(function (f) { f.frente = 9; return f; }),
    F.orienta([[[-6, 0, T + 0.4], [6, 0, T + 0.4], [6, -18, T + 0.4], [-6, -18, T + 0.4]], [[0, -5, 0]]], "portaAzul").slice(0, 1).map(function (f) { f.frente = 3; return f; }),
    [-22, 22].map(function (x) { return Object.assign(F.orienta([[[x - 5, -9, T + 0.4], [x + 5, -9, T + 0.4], [x + 5, -18, T + 0.4], [x - 5, -18, T + 0.4]], [[0, -5, 0]]], "portaAzul")[0], { frente: 3 }); }));
}
const CASAS = ["cal", "rosa", "azul", "amarelo"].map(casa);
const CISTERNA = F.tronco(8, 0, 15, -13, 15, "cal", { giro: 0.5 }).slice(0, 8).concat(F.tronco(8, -13, 15, -19, 5, "cal", { giro: 0.5 }));
function cacto(s) { let f = F.tronco(6, 0, 4.4, -48 - acaso(s, 1) * 22, 3.4, "cacto"); [1, -1].forEach(function (l, i) { if (acaso(s, 5 + i) < 0.2) return; let y = -16 - acaso(s, 2 + i) * 14, t = y - 14 - acaso(s, 8 + i) * 14; f = f.concat(F.caixa(l * 3, l * 13, y - 3, y + 3, -2.6, 2.6, "cacto"), F.tronco(6, y + 3, 3.3, t, 2.6, "cacto", { x: l * 13 })); }); return f; }
function pedra(s) { return F.tronco(5 + s % 3, 0, 15, -9 - acaso(s, 1) * 12, 8, "pedra", { torto: s + 1, achata: 0.8 }); }
function arvore(s) { return F.tronco(5, 0, 3.4, -24, 2.4, "tronco").concat(F.tronco(7, -18, 14, -29, 27, "copa", { torto: s + 3 }), F.tronco(7, -29, 27, -44, 11, "copa", { torto: s + 3 })); }
function serra(s) { let n = 6 + s % 3, m = s % 2 ? "serra" : "serra2", h = 190 + acaso(s, 1) * 230; return F.tronco(n, 0, 520, -h * 0.45, 330, m, { torto: s + 9, giro: acaso(s, 3) }).concat(F.tronco(n, -h * 0.45, 330, -h, 285, m, { torto: s + 9, giro: acaso(s, 3) })); }      // rampa embaixo, paredão em cima
const CACTOS = [1, 2, 3, 4, 5].map(cacto), PEDRAS = [1, 2, 3, 4, 5].map(pedra), ARVORES = [1, 2, 3].map(arvore), SERRAS = [1, 2, 3, 4, 5, 6].map(serra);

// ---- escadas. l: { tipo: "vertical" ou "mastro", x } ou { tipo: "escada", x0 (pé), x1 (alto), s: 1 ou -1, larg, sobe: 1 ou -1, tempo }, com topo e base ----
function alturaRolante(l, d) { return l.base - (l.base - l.topo) * limite((d - 13) / (l.larg - 26), 0, 1); }      // plana no começo e no fim
function desenharLiga(ctx, l, y0, y1, quem) {      // só o pedaço entre y0 e y1. quem: desenha quem está nela, na profundidade certa
  let b = l.base, t = l.topo, Q = function (x0, x1, a, c, z, m, u) { faceEntre(ctx, [[x0, a, z], [x1, a, z], [x1, c, z], [x0, c, z]], m, u, y0, y1); };
  if (l.tipo === "vertical") { [-8, 6.2].forEach(function (x) { Q(l.x + x, l.x + x + 1.8, t - 15, b, ZE, "metal", 0.55); Q(l.x + x + 1.2, l.x + x + 1.8, t - 15, b, ZE, "metal", 0.15); }); for (let y = b - 6; y > t - 13; y -= 8.8) Q(l.x - 6.2, l.x + 6.2, y - 1.6, y, ZE, "metal", 0.7); if (quem) quem(); return; }
  if (l.tipo === "mastro") { Q(l.x - 1.3, l.x + 1.3, t - PE, b, ZE, "ouro", 0.55); Q(l.x + 0.5, l.x + 1.3, t - PE, b, ZE, "ouro", 0.15); Q(l.x - 5, l.x + 5, b - 2, b, ZE, "ouro", 0.3); if (quem) quem(); return; }
  // a rolante, inteira: a estrutura por baixo, os degraus em movimento, e um guarda-corpo só, ao fundo, opaco
  let D = l.larg, X = function (d) { return l.x0 + l.s * d; }, h = function (d) { return alturaRolante(l, d); }, E = [-11, 13, D - 13, D + 13], z0 = ZE - VAO_ESC, z1 = ZE + VAO_ESC, baixo = [[D + 13, t + 12], [D - 2, t + 12], [28, b], [-11, b]];
  let faixa = function (z, a, c, m, u, alfa) { faceEntre(ctx, E.map(function (d) { return [X(d), h(d) + a, z]; }).concat(E.slice().reverse().map(function (d) { return [X(d), h(d) + c, z]; })), m, u, y0, y1, alfa); }, guarda = function (z) { faixa(z, 3, -16.5, "vidraca", 0.42); faixa(z, -16, -19.4, "borracha", 0.45); [-11, D + 13].forEach(function (d, i) { let e = i ? 1 : -1; faceEntre(ctx, [[X(d), h(d) - 19, z], [X(d + e * 4), h(d) - 16, z], [X(d + e * 4), h(d) - 8, z], [X(d + e), h(d) - 5, z], [X(d + e * 1.4), h(d) - 9, z], [X(d + e * 1.4), h(d) - 15, z], [X(d), h(d) - 16, z]], "borracha", 0.45, y0, y1); }); };
  for (let i = 0; i < 3; i++) faceEntre(ctx, [[X(baixo[i][0]), baixo[i][1], z0], [X(baixo[i + 1][0]), baixo[i + 1][1], z0], [X(baixo[i + 1][0]), baixo[i + 1][1], z1], [X(baixo[i][0]), baixo[i][1], z1]], "aco", 0.05, y0, y1); guarda(z0);
  let p = 9.6, o = (((l.tempo || 0) * ROLANTE * l.sobe) % p + p) % p; for (let d = -9 + o - p; d < D + 11; d += p) { let a = Math.max(-9, d), c = Math.min(D + 11, d + p), y = h((d + d + p) / 2), v = h(d - p / 2); if (c <= a) continue; faceEntre(ctx, [[X(a), v, z0], [X(a), v, z1], [X(a), y, z1], [X(a), y, z0]], "aco", 0.12, y0, y1); faceEntre(ctx, [[X(a), y - 0.01, z0], [X(c), y, z0], [X(c), y, z1], [X(a), y - 0.01, z1]], "aco", 0.75, y0, y1); faceEntre(ctx, [[X(a), y, z1], [X(c), y, z1], [X(c), y + 12, z1], [X(a), y + 12, z1]], "aco", 0.3, y0, y1); }
  // a estrutura da frente vai por baixo dos degraus: eles e quem está neles ficam inteiros à vista
  faceEntre(ctx, E.map(function (d) { return [X(d), h(d) + 2.5, z1]; }).concat(baixo.map(function (q) { return [X(q[0]), q[1], z1]; })), "aco", 0.5, y0, y1); faceEntre(ctx, E.map(function (d) { return [X(d), h(d) + 2.5, z1]; }).concat(E.slice().reverse().map(function (d) { return [X(d), h(d) + 4.6, z1]; })), "aco", 0.85, y0, y1); if (quem) quem();
}

// ---- tiros, letreiros e balões de quadrinhos: nenhum texto fica solto na tela ----
// a fonte do Serviço Arriscado é a TF2 Build, da Valve. Ela não vai aqui: confira a licença antes de distribuí-la
let FONTE = "'TF2 Build','Impact','Arial Black',sans-serif";
function tiro(ctx, t) {                   // chapado, igual para os dois lados: rastro, contorno escuro e miolo claro
  let p = F.ponto(t.x, t.y, ZP), l = Math.sign(t.vx), k = t.meu ? 1 : 1.15, L = function (a, h, cor) { pol(ctx, [[p[0] + 6 * k * l, p[1]], [p[0] + 1 * l, p[1] - h], [p[0] - a * l, p[1]], [p[0] + 1 * l, p[1] + h]], cor); }, r = Math.min(26, 6 + t.t * 5); ctx.globalAlpha = 0.45; L(r, 1.3 * k, t.meu ? "#fff3b8" : "#ff8a66"); ctx.globalAlpha = 1; L(7.5 * k, 2.7 * k, "#1a1230"); L(5.5 * k, 1.7 * k, t.meu ? "#ffe45c" : "#ff5a3c");
  if (t.t < 4) { let g = [], x = p[0] - t.vx * t.t; for (let i = 0; i < 12; i++) { let r = (i % 2 ? 2.6 : 8) * (1 - t.t * 0.18); g.push([x + Math.cos(i * Math.PI / 6) * r, p[1] + Math.sin(i * Math.PI / 6) * r]); } pol(ctx, g, "#fff0a8"); }
}
function letreiro(ctx, s, x, y, tam, cor, alinha) { ctx.font = tam + "px " + FONTE; ctx.textAlign = alinha || "center"; ctx.fillStyle = cor; ctx.fillText(String(s).toUpperCase(), x, y); }
function largura(ctx, s, tam) { ctx.font = tam + "px " + FONTE; return ctx.measureText(String(s).toUpperCase()).width; }
function quadro(ctx, x, y, w, h, fundo, torto) {      // uma caixa de quadrinho, um pouco torta, com contorno e sombra duros
  let k = torto === undefined ? 1.2 : torto, q = [[x, y + k], [x + w, y - k * 0.6], [x + w - k, y + h - k * 0.4], [x + k, y + h + k * 0.6]]; pol(ctx, q.map(function (v) { return [v[0] + 2.4, v[1] + 2.6]; }), "rgba(14,9,26,0.6)"); pol(ctx, q, fundo); ctx.strokeStyle = "#14101f"; ctx.lineWidth = 1.7; ctx.lineJoin = "miter"; ctx.beginPath(); F.risca(ctx, q); ctx.stroke();
}
function legenda(ctx, s, x, y, tam, fundo, tinta, alinha) { let w = largura(ctx, s, tam) + tam * 1.1, h = tam * 1.75, a = alinha === "left" ? x : x - w / 2; quadro(ctx, a, y, w, h, fundo); letreiro(ctx, s, a + w / 2, y + h * 0.5 + tam * 0.36, tam, tinta); return w; }
function balao(ctx, a, W) {
  let q = a.de, p = F.ponto(q ? q.x : a.x, q ? q.y - 43 : a.y, ZP), e = a.t < 5 ? a.t / 5 * 1.28 : a.t < 10 ? 1.28 - (a.t - 5) / 5 * 0.28 : 1; if (a.vida - a.t < 7) e *= Math.max(0.05, (a.vida - a.t) / 7); let T = a.tam, w = largura(ctx, a.s, T), m = w / 2 + T, bx = limite(p[0] + (q ? 14 : 0), -W / 2 + m + 6, W / 2 - m - 6);
  ctx.save(); ctx.lineJoin = "miter"; ctx.miterLimit = 3;
  if (a.tipo === "estouro") {
    ctx.translate(bx, p[1] - 8); ctx.rotate(a.giro + (a.t < 12 ? Math.sin(a.t * 2.3) * 0.05 : 0)); ctx.scale(e, e); let n = 13, S = function (k, d) { let r = []; for (let i = 0; i < n * 2; i++) { let g = i / n / 2 * Math.PI * 2, z = i % 2 ? 0.66 : 0.95 + acaso(i, a.n) * 0.38; r.push([Math.cos(g) * (w / 2 + T * 0.95) * z * k + d, Math.sin(g) * T * 1.75 * z * k + d]); } return r; };
    pol(ctx, S(1.06, 3), "rgba(14,9,26,0.6)"); let f = S(1.06, 0); pol(ctx, f, a.cor || "#ff8a2b"); ctx.strokeStyle = "#14101f"; ctx.lineWidth = 2; ctx.beginPath(); F.risca(ctx, f); ctx.stroke(); pol(ctx, S(0.84, 0), "#ffe14d");
    ctx.font = T + "px " + FONTE; ctx.textAlign = "center"; ctx.lineWidth = T * 0.24; ctx.strokeStyle = "#14101f"; ctx.strokeText(a.s, 0, T * 0.36); ctx.fillStyle = "#fffaf0"; ctx.fillText(a.s, 0, T * 0.36); if (a.nota) legenda(ctx, a.nota, w * 0.42, T * 0.75, 9, "#fffaf0", "#14101f");
  } else {
    let h = T * 2.1, L = w / 2 + T * 0.8, y = -h - 11, c = T * 0.55, tx = p[0] - bx; ctx.translate(bx, p[1]); ctx.scale(e, e); let f = [[-L + c, y], [L - c, y - 1], [L, y + c], [L, y + h - c], [L - c, y + h], [limite(tx + 9, -L + c + 8, L - c), y + h], [tx + 1, -1], [limite(tx + 1, -L + c, L - c - 8), y + h], [-L + c, y + h], [-L, y + h - c], [-L, y + c]];
    pol(ctx, f.map(function (v) { return [v[0] + 2.2, v[1] + 2.4]; }), "rgba(14,9,26,0.55)"); pol(ctx, f, "#fffaf0"); ctx.strokeStyle = "#14101f"; ctx.lineWidth = 1.7; ctx.beginPath(); F.risca(ctx, f); ctx.stroke(); letreiro(ctx, a.s, 0, y + h * 0.5 + T * 0.36, T, "#14101f"); if (a.nota) legenda(ctx, a.nota, L - 4, y + h - 5, 9, "#ffd23f", "#14101f");
  } ctx.restore();
}
return { F: F, HORAS: HORAS, CORES: CORES, REGRAS: REGRAS, PE: PE, FUNDO: FUNDO, ZP: ZP, ZE: ZE, iluminar: iluminar, limite: limite, acaso: acaso, juntar: juntar, na: na, deitar: deitar, barra: barra, espelho: espelho,
  pol: pol, face: face, parede: parede, chapa: chapa, faceEntre: faceEntre, abertura: abertura, comodo: comodo, laje: laje, janela: janela, porta: porta, sombra: sombra, nuvem: nuvem, ceu: ceu, escada: desenharLiga, alturaRolante: alturaRolante,
  tiro: tiro, letreiro: letreiro, largura: largura, quadro: quadro, legenda: legenda, balao: balao,
  MODELOS: { portas: PORTAS, moveis: MOVEIS, aviso: AVISO, luminaria: LUMINARIA, planta: PLANTA, sirene: SIRENE, cabine: CABINE, postes: POSTES, moto: MOTO, velame: VELAME, lasca: LASCA, pasta: PASTA, seta: SETA, aviao: AVIAO, helice: helice, casas: CASAS, cisterna: CISTERNA, cactos: CACTOS, pedras: PEDRAS, arvores: ARVORES, serras: SERRAS } };
})();
