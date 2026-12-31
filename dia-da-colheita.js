// DIA DA COLHEITA: um disco voador sai da nave-mãe, desce até uma cidadezinha do deserto e abduz gente e vacas. Feito com o Asteroids Engine.
// Estilo Pseudo 3D: veículos e casas são placas retas, com volume; gente e vaca são chapadas, e a vida delas está no movimento.
// O disco e os helicópteros seguem os desenhos de Guilherme (disco_voador.svg e inimigos.svg).
//
// ---- para experimentar: tudo o que muda o jogo fica aqui ----
const VISTA = 400;                        // quantas unidades cabem na altura da tela. Menor: tudo maior. O disco tem 80 de largura; uma pessoa, 17
const VELOZ = 5.4, EMBALO = 0.075, FREIO = 0.07;      // o disco: velocidade máxima, quanto ganha por quadro e quanto perde quando se solta a tecla
const SOBE = 3.4, INCLINA = 0.6;          // velocidade para cima e para baixo; inclinação na velocidade máxima, em radianos (1,57 é a vertical)
const PAIRA = 106, FEIXE = 134;           // a altura mais baixa a que ele chega, pouco acima da caixa-d'água, e a altura abaixo da qual o feixe acende
const PUXA_GENTE = 1, PUXA_VACA = 0.4;      // quanto cada um sobe por quadro no feixe. A vaca pesa mais
const RAIO = 8.5, CADENCIA = 9;           // velocidade dos tiros e quadros entre um e outro
const META = 12, A_MAIS = 3;               // quantos abduzir na primeira cidade, e quantos a mais em cada uma das seguintes
const VALE_GENTE = 100, VALE_VACA = 500;
const BANDANA = 3, BRUTO = 5;             // com quantas construções destruídas aparecem os da bandana e os do lança-mísseis
const HELICES = 1, DEMORA = 800;          // helicópteros ao mesmo tempo na primeira cidade; quadros até chegar o primeiro
const CASCO = 100, DISCOS = 3;            // resistência do disco e quantos discos se tem
const CIDADE = 1350;                      // meia largura da primeira cidade. Cada uma é um pouco maior que a anterior

// ---- opções e recorde ----
const CHAVE = "diadacolheita";
const VERSAO = 2;                         // das opções guardadas. Aumente quando um padrão mudar: a escolha antiga não pode vencer o novo
let opcoes = { som: true, traco: "pixels", fundo: "deserto" }, recorde = 0;
try { let g = JSON.parse(localStorage.getItem(CHAVE + ":opcoes")) || {}; if (g.som === false) opcoes.som = false; if (g.versao === VERSAO && g.traco === "liso") opcoes.traco = "liso"; if (g.fundo === "vazio") opcoes.fundo = "vazio"; recorde = +(localStorage.getItem(CHAVE + ":recorde") || localStorage.getItem("vacasaoalto:recorde")) || 0; } catch (e) {}
function guardar() { try { localStorage.setItem(CHAVE + ":opcoes", JSON.stringify(Object.assign({ versao: VERSAO }, opcoes))); localStorage.setItem(CHAVE + ":recorde", recorde); } catch (e) {} }
// ---- contas de uso geral ----
function entre(a, b) { return a + Math.random() * (b - a); }
function limite(v, a, b) { return Math.max(a, Math.min(b, v)); }
function sorteia(l) { return l[Math.floor(Math.random() * l.length)]; }
function acaso(i, s) { let v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }      // sempre o mesmo para o mesmo lugar
function macio(t) { t = limite(t, 0, 1); return t * t * (3 - 2 * t); }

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

// ==================================================================================================================
// BONECO: gente em figuras chapadas. O traço é duro e geométrico; o movimento, não.
// Nada aqui tem volume: cada parte é um polígono de uma cor. A vida vem de quatro coisas:
//   1. os ciclos são curvas contínuas de ângulos (coxa, joelho, pé, ombro, cotovelo), não posições trocadas;
//   2. o corpo se apoia no pé que está no chão, e a altura do quadril sai daí;
//   3. nada troca de pose de uma vez: pernas, braços e cabeça chegam com atrasos diferentes;
//   4. o que está solto (aba do paletó, gravata) e o peso do corpo seguem molas, e quem morre desaba com o próprio peso.
// ==================================================================================================================
const BONECO = (function () {
  const PI = Math.PI, COXA = 10.2, CANELA = 10, TORNO = 1.3, TRONCO = 13, BRACO = 7.3, ANTE = 6.8, G = PI / 180, FOLGA = 0.45;      // medidas de uma pessoa de 42 unidades. FOLGA: quanto o corpo se volta para quem olha
  // a pose: 0 inclina, 1 curva das costas, 2 cabeça; coxa, joelho e pé (3 a 5 direita, 6 a 8 esquerda); ombro e cotovelo (9, 10 e 11, 12); 13 cotovelos abertos, 14 joelhos abertos, 15 quadril acima, 16 cabeça para o lado
  const LENTO = [0.8, 0.8, 0.88, 0.74, 0.74, 0.7, 0.74, 0.74, 0.7, 0.85, 0.87, 0.85, 0.87, 0.84, 0.8, 0.78, 0.9];      // quanto sobra da diferença a cada quadro
  function curva(q, u) {                  // passa suave pelos pontos [momento, valor] de um ciclo que se repete
    u -= Math.floor(u); let n = q.length, i = 0; while (i < n - 1 && q[i + 1][0] <= u) i++; let P = function (k) { let c = Math.floor(k / n), v = q[((k % n) + n) % n]; return [v[0] + c, v[1]]; }, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), h = c[0] - b[0], t = (u - b[0]) / h, m = (c[1] - a[1]) / (c[0] - a[0]) * h, r = (d[1] - b[1]) / (d[0] - b[0]) * h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * r;
  }
  // os ciclos, em graus. 0 é o instante em que o calcanhar toca o chão
  const CORRE = { coxa: [[0, 27], [0.09, 17], [0.2, -4], [0.31, -25], [0.44, -17], [0.57, 4], [0.72, 27], [0.87, 34]], joelho: [[0, 16], [0.09, 34], [0.2, 27], [0.31, 15], [0.44, 58], [0.57, 88], [0.72, 70], [0.87, 28]], pe: [[0, 9], [0.08, 0], [0.2, -3], [0.31, -36], [0.44, -62], [0.57, -58], [0.72, -22], [0.88, 10]] };
  const ANDA = { coxa: [[0, 21], [0.12, 15], [0.3, 0], [0.5, -17], [0.62, -11], [0.75, 11], [0.88, 23]], joelho: [[0, 4], [0.12, 15], [0.3, 6], [0.5, 9], [0.62, 40], [0.75, 55], [0.88, 24]], pe: [[0, 17], [0.1, 0], [0.38, -2], [0.5, -20], [0.62, -48], [0.76, -22], [0.9, 13]] };
  const VOLTA = { corre: 58, anda: 23 };  // quanto se avança num ciclo inteiro: é o que impede o pé de patinar
  function perna(x, y) { let d = Math.min(COXA + CANELA - 0.05, Math.max(5, Math.hypot(x, y))), k = PI - Math.acos((COXA * COXA + CANELA * CANELA - d * d) / (2 * COXA * CANELA)); return [Math.atan2(x, y) + Math.acos((COXA * COXA + d * d - CANELA * CANELA) / (2 * COXA * d)), k]; }      // do quadril ao tornozelo
  function braco(x, y) { let d = Math.min(BRACO + ANTE - 0.05, Math.max(2.5, Math.hypot(x, y))), k = PI - Math.acos((BRACO * BRACO + ANTE * ANTE - d * d) / (2 * BRACO * ANTE)); return [Math.atan2(x, y) - Math.acos((BRACO * BRACO + d * d - ANTE * ANTE) / (2 * BRACO * d)), k]; }      // do ombro ao pulso
  function apoiado(h, x1, x2, a1, a2) { let e = function (x, a) { return perna(x + (1 - Math.cos(a || 0)) * 3, h - TORNO + Math.min(0, Math.sin(a || 0)) * 3.6).concat(a || 0); }; return e(x1, a1).concat(e(x2, a2)); }
  function locomove(q, u, amp) {
    let L = function (v) { return [curva(q.coxa, v) * G * amp, curva(q.joelho, v) * G * (0.35 + 0.65 * amp), curva(q.pe, v) * G * amp]; }, c = q === CORRE, s = Math.sin((u + 0.03) * PI * 2), s2 = Math.sin((u - 0.03) * PI * 2);
    return [(c ? 9 + 1.5 * Math.cos(u * PI * 4) : 2.5) * G * amp, (c ? 5 : 2) * G, (c ? -5 - 2 * Math.cos(u * PI * 4 + 0.7) : -1.5 * Math.cos(u * PI * 4)) * G].concat(L(u), L(u + 0.5), c ? [(-6 - 36 * s * amp) * G, (76 - 20 * s2) * G, (-6 + 36 * s * amp) * G, (76 + 20 * s2) * G, 0.4] : [(3 - 19 * s * amp) * G, (15 - 9 * s2) * G, (3 + 19 * s * amp) * G, (15 + 9 * s2) * G, 0.25], [0.1, c ? 1.5 * amp * Math.pow(Math.max(0, Math.sin((u * 2 - 0.62) * PI / 0.38 * ((u * 2) % 1 > 0.62 ? 1 : 0))), 1) : 0, 0]);
  }
  function misturar(a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); }
  function anda(c, amp) {                 // passo e corrida são o mesmo movimento em velocidades diferentes
    let v = Math.abs(c.vx), k = Math.max(0, Math.min(1, (v - 0.75) / 0.7)); k = k * k * (3 - 2 * k); let A = amp || Math.min(1, 0.55 + v * 0.22), a = v < 0.75 ? Math.min(1, 0.45 + v) : 1; c.u += v / (VOLTA.anda * a * (1 - k) + VOLTA.corre * A * k); return k <= 0 ? locomove(ANDA, c.u, a) : k >= 1 ? locomove(CORRE, c.u, A) : misturar(locomove(ANDA, c.u, a), locomove(CORRE, c.u, A), k);
  }
  const POSES = {
    parado: function (t, n) { let s = Math.sin(t * 0.017 + n), r = Math.sin(t * 0.05 + n), b = s * 1.1; return [-0.015 + s * 0.02, 0.05 + r * 0.012, 0.02 + r * 0.012].concat(apoiado(21.25 - Math.abs(s) * 0.25 + r * 0.08, 2.2 - b, -2.4 - b), [0.02 - s * 0.05, 0.2 + r * 0.03, 0.05 - s * 0.04, 0.24 - r * 0.03, 0.35 + r * 0.05, 0.15, 0, 0]); },
    freia: function () { return [-0.34, 0.16, 0.24].concat(apoiado(16.4, 9.5, -3.5, 0.18, -0.5), [0.95, 0.75, -0.75, 0.55, 0.7, 0.2, 0, 0]); },
    abaixa: function (t) { let r = Math.sin(t * 0.06) * 0.02; return [0.5, 0.2 + r, -0.42].concat(apoiado(9.6, 4.8, -4.2, 0, -0.95), [0.6, 1.15, 0.35, 1.05, 0.5, 0.5, 0, 0]); },
    sobe: function () { return [0.14, 0.06, -0.12, 46 * G, 66 * G, -18 * G, -20 * G, 26 * G, -52 * G, 1.55, 0.75, -0.85, 0.7, 0.5, 0.1, 0, 0]; },
    cai: function (t) { let s = Math.sin(t * 0.3) * 0.16; return [0.02, -0.04, 0.16, 26 * G + s * 0.4, 34 * G, -12 * G, -9 * G - s * 0.4, 30 * G, -34 * G, 2.05 + s, 0.55, -1.75 + s, 0.45, 0.8, 0.2, 0, 0]; },
    desaba: function (t) { let s = Math.sin(t * 0.42), c = Math.cos(t * 0.42); return [0.2, -0.12, 0.35, 0.7 + s * 0.45, 0.8, -0.3, -0.2 - s * 0.45, 0.9, -0.5, 2.2 + c * 0.6, 0.5, -2 + s * 0.6, 0.5, 1, 0.4, 0, 0]; },
    mira: function () { return [-0.03, 0.02, 0.02].concat(apoiado(19.7, 4.2, -4.6, 0, -0.08), [PI / 2 - 0.02, 0.03, 0.1, 0.5, 0.2, 0.3, 0, 0]); },
    miraBaixo: function () { return [0.12, 0.1, -0.06].concat(apoiado(9.8, 5.4, -4.4, 0, -0.95), [PI / 2 + 0.02, 0.03, 0.75, 0.9, 0.2, 0.5, 0, 0]); },
    escala: function (y) {                // cada mão e cada pé espera no seu degrau enquanto o corpo passa, e salta para o próximo
      let D = 8.8, q = -y / (2 * D), f = function (d) { let v = q + d, n = v - Math.floor(v); n = Math.max(0, (n - 0.5) / 0.5); n = n * n * (3 - 2 * n); return (v - Math.floor(v) - n) * 2 * D; }, m1 = f(0), m2 = f(0.5), p1 = f(0.55), p2 = f(0.05), b = Math.sin(q * PI * 2);
      return [0.04, 0.03, -0.16].concat(perna(4.5, 9.2 + p1 * 0.62), 0.05, perna(4.5, 9.2 + p2 * 0.62), 0.05, braco(4.2, -11.5 + m1 * 0.72), braco(4.2, -11.5 + m2 * 0.72), [0.9, 0.75, 0, b * 0.12]); },
    desliza: function (t) { let r = Math.sin(t * 0.5) * 0.35; return [-0.1, 0.04, 0.24].concat(perna(5, 16.8 + r), 0.3, perna(5, 16.8 - r), 0.3, braco(5, -7.5 + r), braco(5, -7.5 - r), [0.9, 0.7, 0, 0.12]); },
    mastro: function (t) { let r = Math.sin(t * 0.35) * 0.4; return [-0.12, 0.1, 0.22].concat(perna(5.2, 11.5 + r), -0.6, perna(4.4, 15.5 - r), -0.7, braco(4.6, -9), braco(4.9, -3.5), [0.3, 0.3, 0, 0]); },
    pendura: function (t, n, v) { let r = Math.sin(t * 0.045), q = Math.sin(t * 0.045 - 0.7); return [0.03 + r * 0.03, 0.05, -0.05 + q * 0.06, 0.12 + q * 0.13 - v * 0.2, 0.32 + q * 0.12, -0.6, -0.04 + q * 0.17 - v * 0.2, 0.42 - q * 0.12, -0.7].concat(braco(2.2, -12.4), braco(2.6, -12.2), [0.45, 0.2, 0, 0]); },
    escorrega: function (t) { let s = Math.sin(t * 0.38), q = Math.cos(t * 0.38); return [-0.2 + s * 0.1, -0.05, 0.2 - s * 0.1].concat(apoiado(18.6 + s * 0.5, 7.5 + q * 0.8, -4.5, 0.12, -0.1), [1.5 + s * 1.1, 0.35, -1.3 + q * 1, 0.4, 0.9, 0.35, 0, 0]); },
    moto: function (t) { let r = Math.sin(t * 0.5) * 0.02; return [0.82 + r, 0.12, 0.62].concat(perna(4.5, 14.6), 0.05, perna(3.6, 14.2), 0.05, braco(11.6, 1.6), braco(11.9, 1.2), [0.25, 0.2, 0, 0]); },
    recua: function () { return [-0.42, -0.1, 0.3].concat(apoiado(19, 5, -6, 0.3, 0), [1.4, 0.4, -1, 0.5, 0.8, 0.3, 0, 0]); }
  };
  // ---- os gestos de quem está à toa. Cada um devolve só o que muda; e sobe e desce suave no começo e no fim ----
  // mão: [x, y] a partir do ombro. Um braço, a cabeça e, às vezes, as costas
  const GESTOS = {
    cabeca: { dura: 120, f: function (t, p) { let k = Math.sin(t * 0.62) * 0.7; braco(1.2 + k, -7 + Math.abs(k) * 0.4).forEach(function (v, i) { p[9 + i] = v; }); p[13] = 1; p[2] = -0.16; p[16] = 0.25; } },
    celular: { dura: 260, objeto: "celular", f: function (t, p) { let k = Math.max(0, Math.sin(t * 0.35)) * 0.25; braco(5.6, 4.2 + k).forEach(function (v, i) { p[9 + i] = v; }); p[2] = -0.42 + Math.sin(t * 0.03) * 0.04; p[1] += 0.1; p[11] = -0.12; p[12] = 0.75; } },
    gravata: { dura: 95, f: function (t, p) { let k = Math.sin(t * 0.3); braco(3, 1.6 + k * 0.5).forEach(function (v, i) { p[9 + i] = v; }); p[2] = 0.14 + k * 0.05; p[13] = 0.7; } },
    relogio: { dura: 105, f: function (t, p) { braco(4.4, 2.8).forEach(function (v, i) { p[11 + i] = v; }); p[2] = -0.36; p[13] = 0.8; } },
    olha: { dura: 170, f: function (t, p) { p[16] = t < 85 ? 1.1 : -0.35; p[2] = 0.03; p[0] -= 0.02; } },
    bolso: { dura: 300, f: function (t, p) { p[9] = -0.22; p[10] = 0.8; p[11] = -0.18; p[12] = 0.78; p[13] = 0.7; p[2] = 0.08 + Math.sin(t * 0.035) * 0.08; p[0] -= 0.03; } },
    calcanhar: { dura: 190, f: function (t, p) { let k = Math.max(0, Math.sin(t * 0.09)); p[5] -= k * 0.38; p[8] -= k * 0.38; p[0] += k * 0.05; p[9] = -0.45; p[10] = 0.55; p[11] = -0.4; p[12] = 0.5; } },
    bocejo: { dura: 130, f: function (t, p) { let k = Math.sin(Math.min(1, t / 130) * PI); braco(3.8, -2.6).forEach(function (v, i) { p[9 + i] = v; }); p[2] = 0.32 * k; p[0] -= 0.07 * k; p[1] -= 0.12 * k; p[13] = 0.7; } },
    cruza: { dura: 320, f: function (t, p) { braco(4.4, 5).forEach(function (v, i) { p[9 + i] = v; }); braco(4.6, 4.2).forEach(function (v, i) { p[11 + i] = v; }); p[13] = 0.7; p[2] = 0.05 + Math.sin(t * 0.03) * 0.06; p[16] = Math.sin(t * 0.02) * 0.5; } },
    pe: { dura: 150, f: function (t, p) { p[5] += Math.max(0, Math.sin(t * 0.42)) * 0.42; p[9] = -0.3; p[10] = 1.15; p[13] = 0.9; p[16] = 0.35; } },
    radio: { dura: 170, objeto: "radio", f: function (t, p) { braco(3.4, -3.2).forEach(function (v, i) { p[9 + i] = v; }); p[2] = -0.12 + Math.sin(t * 0.2) * 0.05; p[13] = 0.6; p[16] = 0.3; } }
  };
  function novo() { return { alvo: null, resto: null, nome: "", pose: null, solo: 1, m: { aba: 0, abaV: 0, abaY: 0, abaYV: 0, peso: 0, pesoV: 0, inc: 0, incV: 0 }, vx0: 0, gesto: null, gt: 0, folga: 90 + Math.random() * 120, n: Math.random() * 6, pisca: 0 }; }
  function mola(m, a, alvo, k, d) { m[a + "V"] = (m[a + "V"] + (alvo - m[a]) * k) * d; m[a] += m[a + "V"]; }
  // agir: recebe a pose que se quer agora e devolve a que se vê, com os atrasos e as molas
  function agir(c, nome, p, solo) {
    let b = c.b; if (b.nome !== nome) { b.resto = b.pose ? b.pose.map(function (v, i) { return v - p[i]; }) : null; b.nome = nome; } p = p.slice();
    if (b.gesto && nome === "parado") { let g = GESTOS[b.gesto]; b.gt++; let e = Math.min(1, b.gt / 22, (g.dura - b.gt) / 26); e = Math.max(0, e); e = e * e * (3 - 2 * e); let q = p.slice(); g.f(b.gt, q); p = misturar(p, q, e); b.forca = e; if (b.gt >= g.dura) { b.gesto = null; b.folga = 110 + Math.random() * 260; } } else if (b.gesto) { b.gesto = null; b.folga = 150; }
    if (b.resto) { let m = 0; b.resto = b.resto.map(function (v, i) { v *= LENTO[i]; m = Math.max(m, Math.abs(v)); return v; }); p = p.map(function (v, i) { return v + b.resto[i]; }); if (m < 0.004) b.resto = null; } b.pose = p;
    let dir = Math.cos(c.rumo || 0), acel = (c.vx - b.vx0) * dir; b.vx0 = c.vx; mola(b.m, "inc", Math.max(-0.35, Math.min(0.35, acel * 1.1)), 0.09, 0.78); mola(b.m, "aba", -c.vx * dir * 0.75 + b.m.inc * 2, 0.1, 0.84); mola(b.m, "abaY", Math.max(-1.5, Math.min(7, (c.vy || 0) * 1.3)), 0.12, 0.82); mola(b.m, "peso", 0, 0.16, 0.74); b.solo += ((solo ? 1 : 0) - b.solo) * 0.35; if (--b.pisca < -5) b.pisca = 60 + Math.random() * 190;
  }
  function ocioso(c, lista) { let b = c.b; if (b.gesto) return; if (--b.folga <= 0) { b.gesto = lista[Math.floor(Math.random() * lista.length)]; b.gt = 0; } }

  // ---- dos ângulos às juntas. x para a frente dela, y para baixo (pés em 0), z para a sua direita ----
  function juntas(c) {
    if (c.b.corpo) return c.b.corpo.j(); let p = c.b.pose, m = c.b.m, peso = Math.max(-0.1, m.peso), inc = p[0] + m.inc * 0.5, L = [0, 1].map(function (i) {
      let t = p[3 + i * 3] + peso, k = Math.max(0, p[4 + i * 3] + peso * 2), f = p[5 + i * 3], jx = Math.sin(t) * COXA, jy = Math.cos(t) * COXA, tx = jx + Math.sin(t - k) * CANELA, ty = jy + Math.cos(t - k) * CANELA; return { jx: jx, jy: jy, tx: tx, ty: ty, f: f, baixo: ty + Math.max(TORNO * Math.cos(f) + 1.4 * Math.sin(f), TORNO * Math.cos(f) - 4.3 * Math.sin(f)) }; });
    let hy = -(Math.max(L[0].baixo, L[1].baixo) * c.b.solo + 21 * (1 - c.b.solo)) - p[15], z1 = 1.7, ab = p[14], a = inc - p[1], b = inc + p[1] * 1.6, meio = [Math.sin(a) * TRONCO * 0.45, hy - Math.cos(a) * TRONCO * 0.45], topo = [meio[0] + Math.sin(b) * TRONCO * 0.55, meio[1] - Math.cos(b) * TRONCO * 0.55];
    let J = { quadril: [0, hy, 0], meio: [meio[0], meio[1], 0], pescoco: [topo[0], topo[1], 0], cab: p[2] + inc * 0.4 + m.inc * 0.3, olha: p[16], pernas: L.map(function (q, i) { let s = i ? -1 : 1; return [[0, hy, s * z1], [q.jx, hy + q.jy, s * (z1 + ab * 3)], [q.tx, hy + q.ty, s * (z1 + ab * 0.8)], q.f]; }) };
    J.bracos = [0, 1].map(function (i) { let s = i ? -1 : 1, o = p[9 + i * 2], k = p[10 + i * 2], ox = topo[0] - Math.sin(b) * 1.6, oy = topo[1] + Math.cos(b) * 1.6, r = o + k; return [[ox, oy, s * 4.3], [ox + Math.sin(o) * BRACO, oy + Math.cos(o) * BRACO, s * (4.5 + p[13] * 2)], [ox + Math.sin(o) * BRACO + Math.sin(r) * ANTE, oy + Math.cos(o) * BRACO + Math.cos(r) * ANTE, s * (4.3 - p[13] * 1.4)]]; }); return J;
  }

  // ---- desenhar: polígonos de uma cor só. pinta(material, tom) devolve a cor ----
  function desenhar(ctx, c, T, onde, pinta) {      // onde: { x, y, k } na tela
    let J = juntas(c), g = c.rumo || 0, tr = c.costas || 0, gg = FOLGA + (PI - 2 * FOLGA) * g / PI; if (c.giro !== undefined) gg = c.giro + FOLGA * 0.7 * Math.cos(c.giro); else if (tr) gg += ((g < PI / 2 ? -PI / 2 : PI * 1.5) - gg) * tr; let C = Math.cos(gg), S = Math.sin(gg), K = onde.k, ach = c.achata || 1, b = c.b;
    let P = function (v) { return [onde.x + (v[0] * C - v[2] * S) * K * (ach < 1 ? 1.5 - ach * 0.5 : 1), onde.y + v[1] * K * ach]; }, fundo = function (v) { return v[0] * S + v[2] * C; }, pol = function (q, cor) { ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath(); ctx.fill(); };
    let fita = function (pts, larg, cor) {      // uma tira que engrossa e afina ao longo de uma linha, com quinas
      let e = [], d = []; pts.forEach(function (p, i) { let a = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], u = [p[0] - a[0], p[1] - a[1]], v = [q[0] - p[0], q[1] - p[1]], lu = Math.hypot(u[0], u[1]) || 1, lv = Math.hypot(v[0], v[1]) || 1; if (!i) { u = v; lu = lv; } if (i === pts.length - 1) { v = u; lv = lu; } let nx = -(u[1] / lu + v[1] / lv), ny = u[0] / lu + v[0] / lv, n = Math.hypot(nx, ny); if (n < 0.2) { nx = -u[1] / lu; ny = u[0] / lu; n = 1; } let w = larg[i] * K; e.push([p[0] + nx / n * w, p[1] + ny / n * w]); d.unshift([p[0] - nx / n * w, p[1] - ny / n * w]); }); pol(e.concat(d), cor);
    };
    let raio = function (f, l) { return Math.sqrt(C * C * f * f + S * S * l * l); };
    let Perna = function (q, tom) { let a = P(q[0]), j = P(q[1]), t = P(q[2]), f = q[3], cs = Math.cos(f), sn = Math.sin(f), pe = function (x, y) { let r = Math.max(0.35, Math.abs(C)); let h = q[2][1] + y * cs - x * sn; return P([q[2][0] + (x * cs + y * sn) * (Math.abs(C) > 0.35 ? 1 : r), h, q[2][2]]); }, l = (1 - Math.abs(C)) * 1.1 * K; let sola = [pe(-1.5, 1.3), pe(4.4, 1.3), pe(3.2, 0), pe(0.9, -0.9), pe(-1.4, -0.9)]; if (l > 0.35 * K) { let m = P([q[2][0], q[2][1], q[2][2]]); sola = [[m[0] - 1.6 * K, m[1] + 1.3 * K], [m[0] + 1.6 * K, m[1] + 1.3 * K], [m[0] + 1.1 * K, m[1] - 0.8 * K], [m[0] - 1.1 * K, m[1] - 0.8 * K]]; } pol(sola, pinta(T.sapato, tom)); fita([a, j, t], [2.75, 2.05, 1.5], pinta(T.calca, tom)); };
    let Braco = function (i, tom) {
      let q = J.bracos[i], a = P(q[0]), j = P(q[1]), t = P(q[2]), dx = t[0] - j[0], dy = t[1] - j[1], d = Math.hypot(dx, dy) || 1; dx /= Math.max(d, 2 * K); dy /= Math.max(d, 2 * K); let H = function (x, y) { return [t[0] + (dx * x - dy * y) * K, t[1] + (dy * x + dx * y) * K]; };
      let obj = i === 0 && (c.arma ? "arma" : b.gesto && b.forca > 0.75 ? GESTOS[b.gesto].objeto : null), lado = C >= 0 ? 1 : -1; if (obj === "arma") { pol([H(0.6, 0.9 * lado), H(0.6, -1.1 * lado), H(6.6, -1.1 * lado), H(6.6, 0.1 * lado), H(2.6, 0.3 * lado), H(2.2, 2.2 * lado), H(0.9, 2.2 * lado)], pinta(T.arma || "arma", 0.4)); }
      pol([H(-0.5, -0.9), H(1.2, -1.2), H(2.5, -0.5), H(2.3, 0.8), H(0.8, 1.2), H(-0.5, 0.9)], pinta("pele", tom)); if (obj === "celular") { let m = H(1.9, 0); pol([[m[0] - 0.9 * K, m[1] + 0.8 * K], [m[0] + 0.3 * K * lado, m[1] - 2.9 * K], [m[0] + 1.7 * K * lado, m[1] - 2.5 * K], [m[0] + 0.7 * K, m[1] + 1.2 * K]], pinta("sapato", 0.3)); pol([[m[0] - 0.4 * K, m[1] + 0.2 * K], [m[0] + 0.1 * K * lado, m[1] - 2.3 * K], [m[0] + 0.6 * K * lado, m[1] - 2.2 * K], [m[0] + 0.1 * K, m[1] + 0.4 * K]], "#bff4ff"); } if (obj === "radio") { let m = H(1.4, 0); pol([[m[0] - 1 * K, m[1] + 1.4 * K], [m[0] - 1 * K, m[1] - 2 * K], [m[0] - 0.7 * K, m[1] - 4.6 * K], [m[0] - 0.3 * K, m[1] - 2 * K], [m[0] + 1 * K, m[1] - 2 * K], [m[0] + 1 * K, m[1] + 1.4 * K]], pinta("sapato", 0.4)); }
      fita([a, j, t], T.manga ? [2.3, 1.9, 1.5] : [1.95, 1.6, 1.25], pinta(T.manga || T.paleto, tom)); if (T.gravata) fita([H(-1, 0), H(0, 0)], [1.3, 1.25], pinta("camisa", 0.5));
    };
    let ord = [0, 1].map(function (i) { return { i: i, z: (fundo(J.bracos[i][1]) + fundo(J.bracos[i][2])) / 2 }; }).sort(function (a, b) { return a.z - b.z; }), pr = [0, 1].sort(function (a, b) { return fundo(J.pernas[a][1]) + fundo(J.pernas[a][2]) - fundo(J.pernas[b][1]) - fundo(J.pernas[b][2]); }), lado = Math.abs(C) > 0.4;
    if (c.parte !== 2) { ord.forEach(function (o) { if (o.z < -0.6) Braco(o.i, lado ? 0.2 : 0.42); }); Perna(J.pernas[pr[0]], 0.22); } if (c.parte === 1) return; Perna(J.pernas[pr[1]], 0.5);
    // o tronco: uma só mancha, larga em cima, que segue a espinha; a aba balança com atraso
    let Q = P(J.quadril), M = P(J.meio), N = P(J.pescoco), dir = function (a, z) { let x = z[0] - a[0], y = z[1] - a[1], d = Math.hypot(x, y) || 1; return [x / d, y / d]; }, d1 = dir(Q, M), d2 = dir(M, N), s1 = C >= 0 ? 1 : -1, ponto = function (o, d, t, e) { return [o[0] + d[0] * t * K - d[1] * e * K, o[1] + d[1] * t * K + d[0] * e * K]; };      // e: para a direita da tela
    let aba = b.corpo ? 0 : b.m.aba, sobe = b.corpo ? 0 : b.m.abaY, r0 = raio(2.7, 3.8), H1 = T.gravata ? -4.4 : -1.6; let E = [ponto(Q, d1, H1 + Math.max(0, sobe) * (s1 > 0 ? 0.8 : 0.35), -r0 - 0.5 + (s1 > 0 ? Math.min(0, aba) : Math.max(-0.5, aba * -0.4) * 0.3) - Math.max(0, sobe) * 0.25), ponto(Q, d1, 1, -raio(2.5, 3.5)), ponto(M, d2, 0, -raio(2.3, 3.3)), ponto(M, d2, 4.2, -raio(2.9, 4.5)), ponto(N, d2, -1.1, -raio(2.2, 5.1)), ponto(N, d2, 0.3, -raio(1.3, 1.9))], R = [ponto(N, d2, 0.3, raio(1.3, 1.9)), ponto(N, d2, -1.1, raio(2.2, 5.1)), ponto(M, d2, 4.2, raio(2.9, 4.5)), ponto(M, d2, 0, raio(2.3, 3.3)), ponto(Q, d1, 1, raio(2.5, 3.5)), ponto(Q, d1, H1 + Math.max(0, sobe) * (s1 > 0 ? 0.35 : 0.8), r0 + 0.5 - (s1 < 0 ? Math.min(0, aba) : 0) + Math.max(0, sobe) * 0.25)];
    fita([ponto(N, d2, -1, 0), ponto(N, d2, 2.4, 0.3 * s1)], [1.4, 1.25], pinta("pele", 0.3)); pol(E.concat(R), pinta(T.paleto, 0.5)); if (T.cinta) pol([ponto(N, d2, -0.8, -raio(1.6, 4)), ponto(N, d2, -0.8, -raio(0.6, 2.2)), ponto(Q, d1, 2.4, raio(2.4, 3.4)), ponto(Q, d1, 0.6, raio(2.4, 3.4))], pinta(T.cinta, 0.6));      // a cartucheira, de um ombro ao quadril
    if (S > 0.1) { let fr = function (o, d, t, f, z) { return ponto(o, d, t, f * C - z * S); };
      if (T.gravata) { let w = b.corpo ? 0 : b.m.aba * 0.5 * s1; pol([fr(N, d2, 0.4, 1.4, -1.5), fr(N, d2, 0.4, 1.4, 1.5), fr(M, d2, 3.6, 2.8, 1), fr(M, d2, 0.2, 2.4, 0), fr(M, d2, 3.6, 2.8, -1.6)], pinta("camisa", 0.55)); pol([fr(N, d2, 0.1, 1.7, -0.45), fr(N, d2, 0.1, 1.7, 0.55), fr(M, d2, 3.4, 2.9, 0.75), [fr(M, d2, 0.6, 2.6, 0)[0] + w * K * 0.5, fr(M, d2, 0.6, 2.6, 0)[1]], fr(M, d2, 3.4, 2.9, -0.75)], pinta(T.gravata, 0.5)); }
      else if (T.insignia) { let q = fr(M, d2, 4.6, 2.6, -2); pol([[q[0], q[1] - 1.1 * K], [q[0] + 0.9 * K, q[1]], [q[0], q[1] + 1.1 * K], [q[0] - 0.9 * K, q[1]]], pinta("insignia", 0.6)); } }
    if (!T.gravata) pol([ponto(Q, d1, -0.2, -raio(2.7, 3.7)), ponto(Q, d1, -0.2, raio(2.7, 3.7)), ponto(Q, d1, 1.2, raio(2.6, 3.6)), ponto(Q, d1, 1.2, -raio(2.6, 3.6))], pinta(T.cinto || "sapato", 0.4));
    // a cabeça
    let gc = gg + J.olha * (s1 > 0 ? 1 : -1) * 0.9, c1 = Math.cos(gc), n1 = Math.sin(gc), ci = c1 >= 0 ? 1 : -1, pt = J.cab * s1, B = ponto(N, d2, 1.5, 0.35 * s1), up = b.corpo ? dir(N, P(J.cabeca)) : [-Math.sin(pt), -Math.cos(pt)];
    let ra = function (f, l) { return Math.sqrt(c1 * c1 * f * f + n1 * n1 * l * l); }, h = function (y, e) { return ponto(B, up, y, e); }, V = [[0, 1, 1.3, 0.9], [1.5, 0.5, 2.1, 1.75], [3.4, 0.15, 2.55, 2.1], [5, 0, 2.6, 2.1], [6.8, -0.3, 1.9, 1.6]], rosto = V.map(function (v) { return h(v[0], v[1] * c1 - ra(v[2], v[3])); }).concat(V.slice().reverse().map(function (v) { return h(v[0], v[1] * c1 + ra(v[2], v[3])); })); pol(rosto, pinta("pele", 0.5));
    if (Math.abs(c1) > 0.3 && n1 > -0.75) { let f = function (y, x) { return h(y, x * c1); }; pol([f(4, 2.2), f(2.7, 3.75), f(2.2, 2.2)], pinta("pele", 0.5)); }
    let lim = function (y, x) { let v = y > 4 ? V[3] : V[2], at = v[1] * c1 - ra(v[2], v[3]) * ci * 1.03, fr = v[1] * c1 + ra(v[2], v[3]) * ci * 1.03, q = x * c1; return n1 > 0 ? q + (at - q) * Math.max(0, n1 * 1.25 - 0.45) / 0.8 : q + (fr - q) * Math.min(1, -n1 * 1.1); }, at = function (y, k) { let v = V[y < 2.5 ? 1 : y < 4.4 ? 2 : y < 6 ? 3 : 4]; return v[1] * c1 - ra(v[2], v[3]) * ci * (k || 1.06); }, fre = function (y, k) { let v = V[y < 6 ? 3 : 4]; return v[1] * c1 + ra(v[2], v[3]) * ci * (k || 1.04); };
    if (T.quepe) { pol([h(5, at(5)), h(1.9, at(1.9)), h(1.9, lim(1.9, -0.9)), h(5, lim(5, -0.2))], pinta("cabelo", 0.4)); pol([h(4.7, at(5, 1.12)), h(4.7, fre(5, 1.1)), h(6.6, fre(5, 1.5)), h(8, fre(7, 0.9)), h(7.5, at(7, 1.3)), h(6.2, at(5, 1.25))], pinta(T.quepe, 0.5)); if (n1 > -0.6) pol([h(4.6, fre(5, 0.2)), h(5.3, fre(5, 1.1)), h(4.3, fre(5, 1) + 2.1 * c1), h(4.1, fre(5, 1) + 1.7 * c1)], pinta("sapato", 0.4)); }
    else if (T.chapeu) { pol([h(5, at(5)), h(2.2, at(2)), h(2.2, lim(2, -1)), h(5, lim(5, -0.4))], pinta("cabelo", 0.4)); pol([h(5, at(5, 1) - 3 * ci), h(5.2, fre(5, 1) + 3.2 * ci), h(5.9, fre(5, 1)), h(8.6, fre(7, 1)), h(8.2, 0), h(8.6, at(7, 1)), h(5.9, at(5, 1))], pinta(T.chapeu, 0.55)); }
    else pol([h(5, at(5)), h(1.7, at(1.7)), h(1.6, lim(1.7, -0.8)), h(3.6, lim(3.4, -0.3)), h(4.9, lim(5, 1)), h(5, fre(5, 1)), h(6.6, fre(5, 1.22)), h(7.9, fre(7, 0.8)), h(7.5, at(7, 1)), h(6.6, at(7, 1.3))], pinta("cabelo", 0.45));
    if (T.bandana) {                      // a faixa na testa e as duas pontas, que voam atrás de quem corre
      pol([h(4.5, at(5, 1.12)), h(4.5, fre(5, 1.08)), h(6, fre(5, 1.12)), h(6, at(5, 1.18))], pinta(T.bandana, 0.6)); let v = b.m.aba, t = b.gt + (c.u || 0) * 9 + b.pisca * 0.15, nx = at(5, 1.1); [0, 1].forEach(function (i) { let w = Math.sin(t + i) * 0.8, x = nx - ci * (2.6 + Math.abs(v) * 0.7), y = 3.4 - i * 1.5 + Math.abs(v) * 0.5 + w; pol([h(5.4, nx), h(4.6, nx), h(y - 0.6, x - ci * 2.4), h(y + 0.7, x - ci * 2.9)], pinta(T.bandana, 0.35 + i * 0.3)); });
    }
    if (n1 > -0.35 && b.pisca > 0) [1, -1].forEach(function (l) { let x = 2.05 * c1 - l * 0.95 * n1, vis = c1 * 0.95 * 0 + 1; if (Math.abs(c1) > 0.75 && l * ci < 0) return; let q = h(3.9, x); pol([[q[0] - 0.42 * K, q[1] - 0.6 * K], [q[0] + 0.42 * K, q[1] - 0.6 * K], [q[0] + 0.42 * K, q[1] + 0.6 * K], [q[0] - 0.42 * K, q[1] + 0.6 * K]], pinta("sapato", 0.2)); });
    ord.forEach(function (o) { if (o.z >= -0.6) Braco(o.i, 0.68); });
  }

  // ---- cair: quem é atingido é atirado para trás, de peito e braços abertos, e desliza de costas até parar ----
  // O corpo vira um conjunto de pontos ligados, com o quadril na origem; quem anda pelo mundo é c.x. A gravidade e o chão fazem o
  // resto, e uma força suave abre os braços e estica as pernas: é ela que impede o corpo de acabar dobrado.
  // forca: 1 é um tiro; 0, uma queda. onde(x, y): a altura do chão ali. limite(x): até onde se pode ir
  function desabar(c, forca, onde, limite) {
    if (!c.b.pose) agir(c, "parado", POSES.parado(0, 0), true); let J = juntas(c), pts = {}, por = function (n, v, m, vx, vy) { pts[n] = { x: v[0], y: v[1], px: v[0] - vx * forca, py: v[1] - vy * forca - (forca ? 0 : Math.min(7, c.vy || 0) * 0.5), m: m || 1 }; }, k = 0.88 + Math.random() * 0.3, alto = Math.random() < 0.5 ? 0 : 1, joelho = Math.random() < 0.5 ? 0 : 1;
    por("q", J.quadril, 0.5, -2.5 * k, -2.3 * k); por("p", J.pescoco, 0.6, -3.7 * k, -1.9 * k); por("c", J.cabeca || [J.pescoco[0] + 0.8, J.pescoco[1] - 5], 1, -3.3 * k, -1.6 * k);
    J.pernas.forEach(function (l, i) { por("j" + i, l[1], 1, -1.3 * k, -2.4 * k - i * 0.4); por("t" + i, l[2], 0.8, -0.4 * k + i * 0.5, -2 * k - i * 0.5); }); J.bracos.forEach(function (l, i) { por("k" + i, l[1], 1, -2.2 * k, -2.6 * k); por("m" + i, l[2], 1, -0.9 * k, -3 * k); });
    let O = [["q", "p", TRONCO], ["p", "c", 5]], t = 0, toque = 0, dir = c.lado >= 0 ? 1 : -1, nomes = Object.keys(pts); [0, 1].forEach(function (i) { O.push(["q", "j" + i, COXA], ["j" + i, "t" + i, CANELA], ["p", "k" + i, BRACO + 0.6], ["k" + i, "m" + i, ANTE]); });
    let liga = function (a, b, d, min) { let A = pts[a], B = pts[b], x = B.x - A.x, y = B.y - A.y, r = Math.hypot(x, y) || 0.01; if (min && r > d) return; let e = (r - d) / r / (A.m + B.m); A.x += x * e * A.m; A.y += y * e * A.m; B.x -= x * e * B.m; B.y -= y * e * B.m; }, puxa = function (n, x, y, f) { let p = pts[n], dx = (x - p.x) * f, dy = (y - p.y) * f; p.x += dx; p.y += dy; p.px += dx * 0.45; p.py += dy * 0.45; };
    c.b.corpo = {
      passo: function () {
        t++; nomes.forEach(function (n) { let p = pts[n], vx = (p.x - p.px) * 0.99, vy = (p.y - p.py) * 0.99; p.px = p.x; p.py = p.y; p.x += Math.max(-7, Math.min(7, vx)); p.y += Math.min(9, vy) + 0.25; });
        // a força que abre o corpo, medida ao longo das costas (u) e para o lado do peito (n)
        let q = pts.q, p = pts.p, ux = (p.x - q.x) / TRONCO, uy = (p.y - q.y) / TRONCO, nx = -uy, ny = ux, f = Math.min(1, t / 9), chao = Math.min(1, toque / 16), G2 = function (n, o, a, e, k) { puxa(n, o.x + ux * a + nx * e, o.y + uy * a + ny * e, k * f); };
        if (forca && t < 20 && ux > -0.45) { let k = 0.5 * Math.min(1, (ux + 0.45) * 2); p.x -= k; pts.c.x -= k * 1.3; q.x += k * 0.5; }      // sempre de costas, mesmo quem vinha curvado para a frente
        let deBruco = toque && ny > 0.2 ? 0.05 : 1; [0, 1].forEach(function (i) { let cima = i === alto, a = cima ? 0.72 + 0.2 * chao : -0.1 - 0.62 * chao, e = cima ? 0.62 * (1 - chao) + 0.06 : 0.95 * (1 - chao) + 0.12; e *= deBruco; G2("k" + i, p, a * BRACO, e * BRACO, 0.16); G2("m" + i, p, a * (BRACO + ANTE), e * (BRACO + ANTE), 0.16); let d = i === joelho ? 1 : 0, sol = Math.max(0, 1 - t / 16); G2("j" + i, q, -COXA * (0.96 - d * 0.1), (1.2 + d * 3.2) + sol * 5, 0.13); G2("t" + i, q, -(COXA + CANELA) * (0.97 - d * 0.08), 0.6 + sol * 7 - d * 0.4, 0.12); });
        let h = onde(c.x, c.y + q.y) - c.y, bate = 0; for (let i = 0; i < 10; i++) { O.forEach(function (o) { liga(o[0], o[1], o[2]); }); liga("q", "c", TRONCO + 4.2, true); [0, 1].forEach(function (i) { liga("p", "j" + i, 20, true); liga("q", "t" + i, 17, true); });
          nomes.forEach(function (n) { let p = pts[n], r = { q: 2.7, p: 2.4, c: 2.7 }[n] || 1.2; if (p.y > h - r) { let v = p.y - p.py; if (n === "p" || n === "q") bate = Math.max(bate, v); p.y = h - r; p.py = p.y + Math.min(1.3, Math.max(0, v) * 0.26); p.px += (p.x - p.px) * (n === "q" || n === "p" ? 0.03 : 0.018); } }); }
        if (pts.q.y > h - 4) toque++; if (toque > 45) nomes.forEach(function (n) { let p = pts[n]; p.px += (p.x - p.px) * 0.35; p.py += (p.y - p.py) * 0.25; });
        // o quadril volta à origem: o que ele andou passa para o personagem. O corpo gira depressa até ficar de frente para o tiro
        let dx = q.x, nova = c.x + dx * dir, lim = limite(nova); nomes.forEach(function (n) { pts[n].x -= dx; pts[n].px -= dx; if (lim !== nova) pts[n].px += (pts[n].x - pts[n].px) * 0.6; }); c.x = lim; let novoY = q.y > h - 60 ? c.y + h : c.y + q.y + 24, dy = novoY - c.y; if (dy) { nomes.forEach(function (n) { pts[n].y -= dy; pts[n].py -= dy; }); c.y = novoY; }
        let alvo = dir > 0 ? 0 : Math.PI; c.rumo += (alvo - c.rumo) * 0.22; this.pancada = bate > 1.6 && !this.caiu; if (this.pancada) this.caiu = true;
      },
      j: function () { let v = function (n, z) { return [pts[n].x, pts[n].y, z || 0]; }, meio = [(pts.q.x + pts.p.x) / 2, (pts.q.y + pts.p.y) / 2, 0]; return { quadril: v("q"), meio: meio, pescoco: v("p"), cabeca: v("c"), cab: 0, olha: 0, pernas: [0, 1].map(function (i) { let s = i ? -1.7 : 1.7, a = pts["j" + i], b = pts["t" + i], f = Math.atan2(b.x - a.x, b.y - a.y); return [v("q", s), v("j" + i, s), v("t" + i, s), Math.max(-1.1, Math.min(1.25, f * 0.85))]; }), bracos: [0, 1].map(function (i) { let s = i ? -3 : 3, o = [pts.p.x + (pts.q.x - pts.p.x) * 0.1, pts.p.y + (pts.q.y - pts.p.y) * 0.1, s]; return [o, v("k" + i, s), v("m" + i, s)]; }) }; }
    };
  }
  function passaro(ctx, x, y, k, b, vira, cor, cor2) {      // chapado também: corpo e duas asas de três pedaços, em que a ponta chega atrasada
    let asa = function (l, c) { let a = Math.sin(b) * 0.75 + 0.12, q = [[0, 0]], w = [2.6, 2.7, 2, 0.3], s = [7, 7, 8]; for (let i = 0; i < 3; i++) { let g = a + (i ? Math.sin(b - i * 0.75) * 0.55 - i * 0.05 : 0), p = q[i]; q.push([p[0] - (i ? 1.6 : -0.6), p[1] - Math.sin(g) * s[i] * (l ? 1 : 0.86)]); q[i + 1].push(Math.cos(g) * s[i]); } let e = q.map(function (p, i) { return [p[0] + w[i] * 0.8, p[1]]; }), d = q.map(function (p, i) { return [p[0] - w[i] * 1.35 - (i === 3 ? 2.5 : 0), p[1] + 0.7]; }).reverse(), v = e.concat(d); ctx.fillStyle = c; ctx.beginPath(); v.forEach(function (p, i) { ctx[i ? "lineTo" : "moveTo"](x + (p[0] + (l ? 0.4 : -1.2)) * k * vira, y + p[1] * k - (l ? 0 : 0.8 * k)); }); ctx.closePath(); ctx.fill(); }, u = -Math.sin(b - 0.5) * 0.9; y -= u * k;
    asa(0, cor2); ctx.fillStyle = cor; ctx.beginPath(); [[10, 0.6], [8, -0.9], [5.5, -0.9], [2, -1.3], [-5, -0.8], [-12, -1.5], [-12.5, 1.2], [-5, 1], [1, 1.9], [6, 0.9]].forEach(function (p, i) { ctx[i ? "lineTo" : "moveTo"](x + p[0] * k * vira, y + p[1] * k); }); ctx.closePath(); ctx.fill(); asa(1, cor);
  }
  return { POSES: POSES, GESTOS: GESTOS, novo: novo, agir: agir, anda: anda, ocioso: ocioso, desenhar: desenhar, desabar: desabar, passaro: passaro, locomove: locomove, CORRE: CORRE, ANDA: ANDA };
})();
BONECO.virar = function (c, v) { let alvo = c.lado > 0 ? 0 : Math.PI, d = alvo - c.rumo; c.rumo += Math.sign(d) * Math.min(Math.abs(d) * 0.4 + 0.02, v || 0.26); if (Math.abs(alvo - c.rumo) < 0.01) c.rumo = alvo; };      // o corpo gira passando de frente, nunca espelha de uma vez

// ==================================================================================================================
// OS MODELOS DESTE JOGO
// ==================================================================================================================
const V = PSEUDO3D, F = V.F, M = V.MODELOS, na = V.na, juntar = V.juntar;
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

// ==================================================================================================================
// O ESTADO DO JOGO
// ==================================================================================================================
let mundo = newAstrObj(), palco = null; mundo.materialState = "gaseous";
const noCanvas = !!document.getElementById("viewport");
const E = 0.4;                            // a escala das pessoas: elas vivem nas medidas do BONECO (42 de altura) e aparecem com 17
const NX = 0, NY = -3000, NZ = -400, TETO = -330;      // onde está a nave-mãe; e o ponto mais alto da cidade
const CIDADES = ["Curral de Cima", "Pedra Rachada", "Vila Mandacaru", "Poço Sem Fundo", "Serra Torta", "Arraial da Vaca Mansa"], HORA = [2, 3, 0, 1];      // cada cidade numa hora do dia: tarde, noite, manhã, meio-dia
let estado = "menu", tempo = 0, q = 0, fimEm = 0, pontos = 0, discos = DISCOS, fase = 1, L = CIDADE, meta = META, levados = 0, vacasLevadas = 0, ruinas = 0, cheio = false, vista = { l: -350, r: 350, t: -200, b: 200 };
let s = null, predios = [], enfeites = [], gente = [], vacas = [], helis = [], tiros = [], pecas = [], cacos = [], fumos = [], fogos = [], avisos = [], faixa = null, cam = { x: 0, cy: NY, zoom: 0.5, treme: 0 }, naveGiro = 0, chegaHeli = 0, chegaArma = 0, disse = {};
function novoDisco(x, y) { return { x: x, y: y, z: 0, vx: 0, vy: 0, tilt: 0, tv: 0, rola: 0, gira: 0, vg: 0.03, lado: 1, casco: CASCO, feixe: 0, recarga: { m: 0, n: 0 }, golpe: [0, -1], imune: 90, t: 0, bate: 0, esc: 1, vivo: true }; }
function px(c) { return c.x * c.e; }      // o x de uma pessoa, nas medidas do mundo
function py(c) { return c.y * c.e; }

// ---- a cidade ----
const TRAJES = [["cal", "brim", null], ["rosa", "calca", null], ["amarelo", "brim", "chapeu"], ["lilas", "fardaCalca", null], ["menta", "calca", "chapeu"], ["roupa", "brim", "chapeu"], ["vermelho", "calca", null], ["azul", "fardaCalca", "chapeu"]].map(function (t) { return { paleto: t[0], calca: t[1], chapeu: t[2], sapato: "sapato", cinto: "tronco" }; });
const BANDOLEIRO = { paleto: "pele", manga: "pele", calca: "oliva", sapato: "sapato", cinto: "tronco", bandana: "bandana", cinta: "ouro" }, BRUTAMONTES = { paleto: "colete", manga: "pele", calca: "oliva", sapato: "sapato", cinto: "ouro", cinta: "tronco" };
function pessoa(x, tipo) {                // tipo: "civil", "bandana" ou "bruto"
  let e = tipo === "bruto" ? 0.56 : tipo === "bandana" ? 0.43 : E, l = Math.random() < 0.5 ? 1 : -1; return { x: x / e, y: 0, z: entre(4, 34), e: e, vx: 0, vy: 0, lado: l, rumo: l > 0 ? 0 : Math.PI, costas: 0, u: Math.random(), achata: 1, b: BONECO.novo(), tipo: tipo, modo: "rua", t: 0, anda: entre(40, 200), para: Math.random() < 0.6, medo: 0, traje: tipo === "bruto" ? BRUTAMONTES : tipo === "bandana" ? BANDOLEIRO : sorteia(TRAJES), arma: false, mira: 0, espera: entre(60, 130), arco: Math.random() < 0.5, vida: tipo === "bruto" ? 2 : 1, voa: 0, alvo: 1.57 };
}
function construir() {
  L = CIDADE + (fase - 1) * 170; predios = []; enfeites = []; gente = []; vacas = []; let x = -L + 110, n = 0, ultimo = "", dentro = 0;
  while (x < L - 110) {
    let borda = Math.abs(x) / L, r = Math.random(), t = r < (borda > 0.45 ? 0.42 : 0.12) ? "celeiro" : borda > 0.55 ? "casa" : sorteia(["casa", "sobrado", "loja", "casa"]); if (n === 2 && !predios.some(function (p) { return p.t === "celeiro"; })) t = "celeiro"; if (t === ultimo && t !== "casa") t = "casa"; ultimo = t;
    let T = TIPOS[t], m = T.gente || T.vacas, p = { t: t, x: x + T.l, z: -46 - acaso(n, fase) * 26, l: T.l, h: T.h, vida: T.vida + (fase > 3 ? 1 : 0), f: T.f[Math.floor(Math.random() * T.f.length)], quem: m[0] + Math.floor(Math.random() * (m[1] - m[0] + 1)), danos: [], n: n, treme: 0, fogo: 0 }; predios.push(p); dentro += p.quem; x += T.l * 2;
    if (t === "celeiro") { enfeites.push({ f: SILO, x: x + 18, z: -88 }, { f: CERCA, x: x + 34, z: -30 }, { f: FARDO, x: x + 20, z: -26, g: acaso(n, 4) * 3 }); x += 66; }
    let vao = entre(34, 120); if (vao > 70) enfeites.push({ f: sorteia(n % 5 === 3 ? [CAIXA_DAGUA] : [M.arvores[n % 3], M.cactos[n % 5], M.cactos[(n + 2) % 5]]), x: x + vao / 2, z: -70 - acaso(n, 7) * 40, g: acaso(n, 8) * 6, e: n % 5 === 3 ? 1 : 0.9 + acaso(n, 9) * 0.4 }); x += vao; n++;
  }
  for (let i = -L; i < L; i += 230) enfeites.push({ f: POSTE, x: i, z: -24, poste: true });
  for (let i = 0; i < 4 + fase; i++) gente.push(pessoa(entre(-L * 0.8, L * 0.8), "civil")); for (let i = 0; i < 2; i++) vacas.push(VACA.nova(entre(L * 0.45, L * 0.9) * (i ? 1 : -1)));
  meta = Math.min(META + (fase - 1) * A_MAIS, dentro);
}
function comecar(outra) {                 // outra: a cidade seguinte
  if (!outra) { pontos = 0; discos = DISCOS; fase = 1; vacasLevadas = 0; } construir(); helis = []; tiros = []; pecas = []; cacos = []; fumos = []; fogos = []; avisos = []; levados = ruinas = 0; cheio = false; disse = {}; chegaHeli = DEMORA; chegaArma = 200; s = novoDisco(NX + 98, NY); s.esc = 0.4; s.z = -120; estado = "desce"; q = 0; cam.x = NX; cam.cy = NY; tocar("comeca"); anunciar(CIDADES[(fase - 1) % CIDADES.length] + ": colha " + meta);
}
function terminar() { estado = "fim"; fimEm = tempo; calar(); if (pontos > recorde) { recorde = pontos; guardar(); } tocar("fim"); }
function anunciar(t, cor) { faixa = { s: t, t: 0, cor: cor || "#ffd23f" }; }
function avisar(k, t, cor) { if (disse[k]) return; disse[k] = true; anunciar(t, cor); }      // cada dica, uma vez por cidade
function balao(tipo, x, y, t, o) { avisos.push(Object.assign({ tipo: tipo, x: x, y: y, s: t, t: 0, vida: tipo === "fala" ? 70 : 46, tam: tipo === "fala" ? 8.5 : 13, giro: entre(-0.14, 0.14), n: Math.random() * 99 }, o)); if (avisos.length > 9) avisos.shift(); }
function fala(c, t) { if (Math.abs(px(c) - cam.x) > (vista.r - vista.l) / 2 - 20 || avisos.filter(function (a) { return a.de; }).length > 2) return; balao("fala", 0, 0, t, { de: c }); }

// ---- fogo, fumaça e pedaços ----
function fumaca(x, y, n, r, escura) { for (let i = 0; i < n; i++) fumos.push({ x: x + entre(-r, r) * 0.5, y: y + entre(-r, r) * 0.4, vx: entre(-0.5, 0.5), vy: entre(-1, -0.2), r: r * entre(0.5, 1), t: 0, vida: entre(36, 80), c: escura }); if (fumos.length > 240) fumos.splice(0, fumos.length - 240); }
function pedacos(faces, o, forca, max) {  // o modelo se desfaz nas próprias faces
  let G = Math.cos(o.g || 0), H = Math.sin(o.g || 0); faces.slice().sort(function () { return Math.random() - 0.5; }).slice(0, max || 26).forEach(function (f) { if (f.brilha) return; let c = [0, 0, 0]; f.p.forEach(function (v) { for (let i = 0; i < 3; i++) c[i] += v[i] / f.p.length; }); let e = (o.esc || 1) * 0.72, p = f.p.map(function (v) { return [(v[0] - c[0]) * e, (v[1] - c[1]) * e, (v[2] - c[2]) * e]; }); pecas.push({ f: [{ m: f.m, dupla: true, p: p }], x: o.x + c[0] * G - c[2] * H, y: o.y + c[1], z: (o.z || 0) + c[2] * G + c[0] * H, vx: c[0] * 0.05 * forca + entre(-1, 1) * forca + (o.vx || 0) * 0.5, vy: entre(-4.6, -1) * forca, vz: entre(-0.3, 0.9), a: 0, b: 0, va: entre(-0.2, 0.2), vb: entre(-0.2, 0.2), t: 0, vida: entre(130, 280) }); }); if (pecas.length > 110) pecas.splice(0, pecas.length - 110);
}
function explode(x, y, r, palavra) { fogos.push({ x: x, y: y, r: r, t: 0, n: Math.random() * 9 }); fumaca(x, y, Math.round(r / 4), r * 0.55, true); cam.treme = Math.max(cam.treme, r * 0.1 * limite(1.4 - Math.abs(x - s.x) / 400, 0, 1)); if (palavra) balao("estouro", x, y - 10, palavra, { tam: 9 + r * 0.16 }); }

// ==================================================================================================================
// O DISCO
// ==================================================================================================================
function moverDisco(k) {
  let dx = (k.d ? 1 : 0) - (k.a ? 1 : 0), dy = (k.s ? 1 : 0) - (k.w ? 1 : 0), baixo = s.y > -FEIXE - 40; s.t++; ["imune", "bate"].forEach(function (n) { if (s[n] > 0) s[n]--; }); ["m", "n"].forEach(function (n) { if (s.recarga[n] > 0) s.recarga[n]--; });
  // inércia: ele demora a embalar, demora a parar, e freia com mais força quando se inverte o sentido
  let alvo = dx * VELOZ, a = dx ? (s.vx * dx < 0 ? EMBALO * 1.9 : EMBALO) : FREIO + (baixo ? 0.03 : 0); s.vx += limite(alvo - s.vx, -a, a); if (dx) s.lado = dx;
  let quer = dy * SOBE; if (!dy && baixo && Math.abs(s.vx) < 2) quer = limite((-PAIRA + Math.sin(tempo * 0.05) * 1.2 - s.y) * 0.05, -1.4, 1.4);      // perto do chão, ele estaciona sozinho
  s.vy += limite(quer - s.vy, -0.13, 0.13); s.x += s.vx; s.y += s.vy; if (s.y > -PAIRA + 3) { s.y = -PAIRA + 3; s.vy = Math.min(0, s.vy); } if (s.y < TETO) { if (cheio && k.w && estado === "jogo") { estado = "sobe"; q = 0; s.feixe = 0; calar(); tocar("vence"); return; } s.y = TETO; s.vy = Math.max(0, s.vy); }
  if (Math.abs(s.x) > L + 60) { s.vx -= Math.sign(s.x) * 0.35; s.x = limite(s.x, -L - 120, L + 120); }
  inclinar(s, Math.sign(s.vx) * INCLINA * Math.pow(Math.min(1, Math.abs(s.vx) / VELOZ), 1.25)); s.rola += (-0.16 - s.vy * 0.13 - s.rola) * 0.09; s.vg += (0.025 + Math.abs(s.vx) * 0.012 + Math.abs(s.vy) * 0.008 - s.vg) * 0.05; s.gira += s.vg * (s.lado > 0 ? 1 : -1);
  if (k.m && s.recarga.m <= 0) atirar("m", 1); if (k.n && s.recarga.n <= 0) atirar("n", -1);
  let liga = s.y > -FEIXE && Math.abs(s.vx) < 1.25 && !k.w && Math.abs(s.tilt) < 0.36; if (liga && s.feixe < 0.05) tocar("feixe"); s.feixe = limite(s.feixe + (liga ? 0.07 : -0.16), 0, 1);
  if (s.casco < 35 && tempo % 9 === 0) fumaca(s.x + entre(-20, 20), s.y, 1, 7, true);
}
function inclinar(c, alvo) { c.tv = (c.tv + (alvo - c.tilt) * 0.022) * 0.83; c.tilt += c.tv; }      // uma mola: passa um pouco do ponto e volta
function atirar(tecla, l) {               // N: pela borda esquerda; M: pela direita. O raio segue o plano do disco: inclinado, um lado aponta para o chão e o outro, para o céu
  let a = s.tilt * l, c = Math.cos(a) * l, n = Math.sin(a); s.recarga[tecla] = CADENCIA; tiros.push({ tipo: "raio", x: s.x + c * 40, y: s.y + n * 40, vx: c * RAIO + s.vx * 0.8, vy: n * RAIO + s.vy * 0.3, t: 0 }); s.vx -= c * 0.12; s.tv -= l * 0.008; tocar("raio");
}
function acertaDisco(x, y, folga) { if (!s.vivo || s.imune > 0 || estado !== "jogo") return false; let dx = x - s.x, dy = y - s.y, c = Math.cos(-s.tilt), n = Math.sin(-s.tilt), u = dx * c - dy * n, v = dx * n + dy * c; return Math.abs(u) < 40 + folga && Math.abs(v) < 9 + folga - Math.abs(u) * 0.1; }
function ferir(d, x, y, forca) {          // (x, y): de que lado veio a pancada, a partir do disco
  if (!s.vivo || s.imune > 0) return; let r = Math.hypot(x, y) || 1; s.golpe = [x / r, y / r]; s.casco -= d; s.bate = 12; s.tv -= limite(s.golpe[0] * d * 0.0016, -0.04, 0.04); s.vx -= s.golpe[0] * (forca || 0) * 0.15; cam.treme = Math.max(cam.treme, d * 0.16); estilhacar(s.x - s.golpe[0] * 30, s.y - s.golpe[1] * 8, Math.round(2 + d * 0.35), 2.6, 0.7); tocar(d > 9 ? "pancada" : "tinido"); if (s.casco > 0) return;
  let x0 = s.x, y0 = s.y, dx = -s.golpe[0], dy = -s.golpe[1], g = Math.atan2(dy, dx), antes = pecas.slice(); explode(x0, y0, 74); balao("estouro", x0 - dx * 56, y0 - 26 - dy * 34, "CABRUM!", { tam: 14 }); fogos.push({ x: x0 + dx * 30, y: y0 + dy * 30, r: 40, t: -5, n: 5 });      // explode ali mesmo: tudo segue o caminho do projétil (dx, dy), para o lado oposto ao de onde ele veio
  estilhacar(x0, y0, 70, 8, 0.6, g); estilhacar(x0, y0, 34, 5, 1.3, g); pedacos(DISCOS_GIRADOS[0], { x: x0, y: y0, z: 0 }, 1.3, 24);
  pecas.forEach(function (c) { if (antes.indexOf(c) < 0) { let f = entre(2.5, 6.5); c.vx = c.vx * 0.5 + dx * f; c.vy = (c.vy + 3.6) * 0.5 + dy * f; } }); fumaca(x0, y0, 14, 26, true); cam.treme = 11; tocar("explode"); tocar("morre");
  s.vivo = false; s.casco = 0; s.feixe = 0; s.t = 0; s.y = 9999; discos--;
}
// placas de luz que se soltam do disco. Voam para o lado oposto ao de onde veio o impacto, num leque; abre: a meia largura dele, em radianos
const BRILHOS = ["#b2fcff", "#ffffff", "#7df0ff", "#ffe14d", "#ff5a3c", "#b2fcff"];
function estilhacar(x, y, n, forca, abre, para) {
  let g = para === undefined ? Math.atan2(-s.golpe[1], -s.golpe[0]) : para; for (let i = 0; i < n; i++) { let a = g + (Math.random() + Math.random() - 1) * abre, v = forca * entre(0.35, 1.15), r = entre(1.8, 3 + forca * 0.7), p = [], m = 3 + Math.floor(Math.random() * 3); for (let j = 0; j < m; j++) { let b = (j + entre(-0.25, 0.25)) / m * 6.283; p.push([Math.cos(b) * r * entre(0.7, 1.5), Math.sin(b) * r * entre(0.5, 1)]); } cacos.push({ x: x + entre(-10, 10), y: y + entre(-4, 4), vx: Math.cos(a) * v + s.vx * 0.15, vy: Math.sin(a) * v + s.vy * 0.15, p: p, a: entre(0, 6), va: entre(-0.35, 0.35), b: entre(0, 6), vb: entre(0.12, 0.4), cor: sorteia(BRILHOS), t: 0, vida: entre(34, 60 + forca * 7) }); } if (cacos.length > 200) cacos.splice(0, cacos.length - 200);
}
function esperarOutro() { if (++s.t < 120) return; if (discos <= 0) { terminar(); return; } let x = limite(s.x, -L + 100, L - 100); s = novoDisco(x, TETO - 260); s.vy = 6; s.imune = 200; anunciar(discos === 1 ? "último disco!" : "mais " + discos + " discos"); }

// ---- o feixe: quem estiver embaixo sobe devagar. Se ele se apaga, cai; da metade para cima, não sobrevive ----
function abduzir() {
  let topo = s.y + 9, meio = topo / 2, puxa = function (c, x, y, v, vaca) {      // devolve o novo y, ou null quando embarca
    c.voa++; let n = y - v * Math.min(1, c.voa / 24) * s.feixe; c.puxado = Math.min(c.puxado || 0, n); return n < topo + 4 ? null : n;
  };
  gente.forEach(function (c) {
    if (c.modo === "rua" && s.feixe > 0.9 && Math.abs(px(c) - s.x) < 17 && c.tipo !== "bruto") { c.modo = "sobe"; c.voa = 0; c.puxado = 0; c.arma = false; c.b.gesto = null; tocar("grito"); if (Math.random() < 0.6) fala(c, sorteia(["Socorro!", "Aaaah!", "Me larga!", "Mãe!", "De novo, não!", "Uai!"])); }
    else if (c.modo === "rua" && c.tipo === "bruto" && s.feixe > 0.9 && Math.abs(px(c) - s.x) < 17 && !c.riu) { c.riu = true; fala(c, "Nem adianta!"); }
    if (c.modo !== "sobe") return; if (s.feixe < 0.5 || !s.vivo) { c.modo = "cai"; c.vy = 0; return; }
    let n = puxa(c, px(c), py(c), PUXA_GENTE); if (n === null) { embarca(c, VALE_GENTE * (c.tipo === "bandana" ? 2 : 1), false); c.modo = "dentro"; return; } c.y = n / c.e; c.x += (s.x / c.e - c.x) * 0.06; c.vx = 0; c.z += (0 - c.z) * 0.04; c.giro = (c.giro || 1.57) + 0.035;
  });
  vacas.forEach(function (v) {
    if (!v.voa && !v.cai && !v.morta && s.feixe > 0.9 && Math.abs(v.x - s.x) < 18) { v.voa = 1; v.puxado = 0; tocar("muu"); balao("fala", v.x, v.y - 20, "Muuu!", { de: v, vaca: true }); }
    if (!v.voa) return; if (s.feixe < 0.5 || !s.vivo) { v.voa = 0; v.cai = true; v.vy = 0; return; }
    let n = puxa(v, v.x, v.y, PUXA_VACA, true); if (n === null) { embarca(v, VALE_VACA, true); v.fora = true; return; } v.y = n; v.vx = 0; v.x += (s.x - v.x) * 0.04; v.z += (0 - v.z) * 0.04; v.giro += (Math.sin(tempo * 0.04 + v.n) * 0.5 - v.giro) * 0.03; if (v.voa % 80 === 0) tocar("muu");
  });
  gente = gente.filter(function (c) { return c.modo !== "dentro" && !(c.modo === "morto" && c.t > 420); }); vacas = vacas.filter(function (v) { return !v.fora && !(v.morta > 420); });
}
function embarca(c, v, vaca) {
  pontos += v; levados++; if (vaca) { vacasLevadas++; s.casco = Math.min(CASCO, s.casco + 12); } else s.casco = Math.min(CASCO, s.casco + 3); tocar(vaca ? "vaca" : "pega"); balao("nota", s.x, s.y - 24, "+" + v); if (levados >= meta && !cheio) { cheio = true; anunciar("nave cheia! suba até a nave-mãe", "#7df0ff"); tocar("cheio"); }
}
function espatifa(v, x, y) { pontos = Math.max(0, pontos - v); balao("estouro", x, y - 14, "PLOFT!", { nota: "-" + v, tam: 12 }); tocar("ploft"); }

// ==================================================================================================================
// QUEM MORA NA CIDADE
// ==================================================================================================================
const CORRIDA = 2.5, CALMA = 0.62;        // nas medidas do BONECO
function andar(c, alvo, a) { c.vx += limite(alvo - c.vx, -a, a); c.x += c.vx; let b = (L + 40) / c.e; if (Math.abs(c.x) > b) { c.x = limite(c.x, -b, b); c.lado = -Math.sign(c.x); } }
function moverPessoa(c) {
  let P = BONECO.POSES, age = BONECO.agir; c.t++; if (c.imune > 0) c.imune--;
  if (c.modo === "morto") { if (c.b.corpo) c.b.corpo.passo(); return; }
  if (c.modo === "sobe") { age(c, "desaba", P.desaba(tempo * 0.8 + c.b.n * 9), false); BONECO.virar(c, 0.03); return; }
  if (c.modo === "cai") {
    c.vy += 0.27; c.y += c.vy; age(c, "desaba", P.desaba(tempo + c.b.n * 9), false); if (c.y < 0) return; c.y = 0; c.giro = undefined;
    if (c.puxado < (-PAIRA + 9) / 2) { c.modo = "morto"; c.t = 0; c.vy = 6; BONECO.desabar(c, 0, function () { return 0; }, function (x) { return x; }); espatifa(VALE_GENTE, px(c), 0); return; }
    c.modo = "rua"; c.b.m.pesoV += 0.34; c.medo = 200; c.vy = 0; tocar("pousa"); if (Math.random() < 0.5) fala(c, sorteia(["Ufa!", "Quase!", "Sai fora!"])); return;
  }
  if (c.tombo > 0) { c.tombo--; c.vx *= 0.93; c.x += c.vx; age(c, "abaixa", P.abaixa(tempo), true); return; }
  if (c.tipo !== "civil") { moverArmado(c); return; }
  let dx = px(c) - s.x, d = Math.abs(dx), perto = s.vivo && d < 190 && s.y > -270 && estado === "jogo"; if (perto && c.medo <= 0) { c.b.m.pesoV += 0.08; if (Math.random() < 0.16) fala(c, sorteia(["Um disco!", "Corre!", "Eita!", "Valha-me!", "ETs!", "Acode!"])); } if (perto) c.medo = 90; else if (c.medo > 0) c.medo--;
  if (c.medo > 0) {                       // foge do disco; quando ele passa por cima, trava o pé e vira
    let foge = d < 26 ? c.lado : Math.sign(dx) || 1; if (px(c) * foge > L - 30) foge = -foge; if (foge !== c.lado && !c.freia) { if (Math.abs(c.vx) > 1) c.freia = 1; c.lado = foge; } if (c.freia) { c.vx -= Math.sign(c.vx) * Math.min(Math.abs(c.vx), 0.2); c.x += c.vx; if (Math.abs(c.vx) < 0.2) c.freia = 0; BONECO.virar(c, 0.13); age(c, "freia", P.freia(), true); return; }
    andar(c, c.lado * CORRIDA * (0.86 + (c.b.n % 1) * 0.2), 0.12); BONECO.virar(c, 0.24); let p = BONECO.anda(c).slice(), k = 0.5 + 0.5 * Math.sin(c.b.n * 3); if (k > 0.45) { let t = tempo * 0.34 + c.b.n; p[9] = 2.7 + Math.sin(t) * 0.35; p[10] = 0.4 + Math.sin(t + 1) * 0.3; p[11] = 2.6 - Math.sin(t) * 0.35; p[12] = 0.4 - Math.sin(t + 1) * 0.3; p[13] = 0.7; } age(c, "anda", p, true); return;      // uns correm; outros, de braços para cima
  }
  if (--c.anda < 0) { c.para = !c.para; c.anda = c.para ? entre(120, 380) : entre(90, 260); if (!c.para && Math.random() < 0.5) c.lado = -c.lado; c.b.folga = entre(8, 60); }
  andar(c, c.para ? 0 : c.lado * CALMA, 0.05); BONECO.virar(c, 0.12); if (Math.abs(c.vx) > 0.12) age(c, "anda", BONECO.anda(c), true); else { BONECO.ocioso(c, ["cabeca", "celular", "olha", "bolso", "bocejo", "cruza", "pe", "relogio"]); age(c, "parado", P.parado(tempo, c.b.n), true); }
}
// ---- os armados: chegam perto, apontam (dá tempo de fugir) e só então atiram ----
function moverArmado(c) {
  let P = BONECO.POSES, age = BONECO.agir, bruto = c.tipo === "bruto", x = px(c), dx = s.x - x, d = Math.abs(dx), y = -30 * c.e, alcance = bruto ? 260 : c.arco ? 190 : 170, ve = s.vivo && estado === "jogo"; if (Math.abs(dx) > 12) c.lado = Math.sign(dx);
  let vai = !ve ? 0 : d > alcance ? c.lado * (bruto ? 1.5 : 2.2) : d < 46 && !bruto ? -c.lado * 1.6 : 0; if (c.mira > 0) vai = 0; andar(c, vai, 0.09); BONECO.virar(c, 0.18);
  let alt = Math.atan2(y - s.y, Math.max(8, d)), quer = Math.PI / 2 + limite(alt, -0.1, 1.45); c.alvo += (quer - c.alvo) * 0.12; if (c.espera > 0) c.espera--; c.coice = (c.coice || 0) * 0.8;
  if (ve && c.mira <= 0 && c.espera <= 0 && d < alcance + 40) { c.mira = bruto ? 66 : c.arco ? 52 : 74; if (bruto) { fala(c, sorteia(["Hora de limpar!", "Volta pra casa!", "Esse é meu!"])); tocar("trava"); } }
  if (c.mira > 0) { c.mira--; let a = c.alvo - Math.PI / 2, co = Math.cos(a) * c.lado, si = -Math.sin(a), ox = x + co * 9, oy = y + si * 9;
    if (bruto && c.mira === 14) { tiros.push({ tipo: "missil", x: ox, y: oy, vx: co * 1.6, vy: si * 1.6, r: Math.atan2(si, co), t: 0 }); fumaca(x - co * 12, y - si * 12, 6, 8); c.coice = 1; tocar("missil"); c.espera = entre(170, 260); }
    if (!bruto && c.arco && c.mira === 12) { let t = Math.max(18, Math.hypot(dx, y - s.y) / 5.4), g = 0.05; tiros.push({ tipo: "flecha", x: ox, y: oy, vx: limite((dx + s.vx * t * 0.5) / t, -6, 6), vy: limite((s.y - y - g * t * t / 2) / t, -6.4, 0), g: g, t: 0 }); c.coice = 1; tocar("arco"); c.espera = entre(90, 170); }
    if (!bruto && !c.arco && c.mira < 44 && c.mira % 5 === 0) { let b = a + entre(-0.14, 0.14), cb = Math.cos(b) * c.lado, sb = -Math.sin(b); tiros.push({ tipo: "bala", x: x + cb * 12, y: y + sb * 12, vx: cb * 6, vy: sb * 6, t: 0 }); c.coice = 0.5; c.alvo += 0.02; tocar("rajada"); pecas.push({ f: M.lasca.bala, x: x, y: y, z: c.z, vx: -c.lado * entre(0.5, 1.4), vy: entre(-2, -1), vz: 0.3, a: 0, b: 0, va: 0.4, vb: 0.3, t: 0, vida: 60, esc: 0.8 }); if (!c.mira) c.espera = entre(80, 150); }
  }
  let p = (Math.abs(c.vx) > 0.15 ? BONECO.anda(c) : P.mira()).slice(); p[9] = c.alvo + c.coice * 0.2; p[10] = 0.05 + c.coice * 0.2; if (bruto) { p[9] = c.alvo - 0.5; p[10] = 1; } p[11] = c.arco && !bruto ? c.alvo - 0.35 : c.alvo - 0.4; p[12] = c.arco && !bruto ? 1.7 : 0.9; p[2] += (c.alvo - Math.PI / 2) * 0.55; p[0] -= (c.alvo - Math.PI / 2) * 0.16; age(c, Math.abs(c.vx) > 0.15 ? "anda" : "mira", p, true);
}
function abater(c, l) {                   // o raio acerta alguém: civil tropeça, armado voa para trás
  if (c.modo !== "rua") return; if (c.tipo === "civil") { if (c.tombo > 0 || c.imune > 0) return; c.tombo = 46; c.vx = l * 1.6; c.medo = 160; return; }
  if (--c.vida > 0) { c.coice = 1; c.mira = 0; c.vx = l * 2; balao("estouro", px(c), -30, "TUM!", { tam: 9 }); return; } c.modo = "morto"; c.t = 0; c.arma = false; c.lado = -l || 1; BONECO.desabar(c, 1.15, function () { return 0; }, function (x) { return x; }); let v = c.tipo === "bruto" ? 400 : 200; pontos += v; balao("estouro", px(c), -26, "ZAP!", { nota: "+" + v, tam: 12 }); tocar("abate");
}
function moverVaca(v) {
  if (v.morta) { v.morta++; v.giro += (Math.PI * v.tomba - v.giro) * 0.2; return; } if (v.voa) { VACA.agir(v, tempo); return; }
  if (v.cai) { v.vy += 0.16; v.y += v.vy; v.giro += 0.03 * v.lado; if (v.y < 0) return; v.y = 0; v.cai = false; if (v.puxado < (-PAIRA + 9) / 2) { v.morta = 1; v.tomba = v.lado; espatifa(VALE_VACA, v.x, 0); fumaca(v.x, -3, 8, 8); cam.treme = 4; return; } tocar("muu"); v.giro = 0; v.medo = 200; fumaca(v.x, -2, 4, 6); return; }
  v.giro *= 0.8; let dx = v.x - s.x, d = Math.abs(dx), perto = s.vivo && d < 130 && s.y > -210 && estado === "jogo"; if (perto) v.medo = 70; else if (v.medo > 0) v.medo--; let alvo = 0;
  if (v.medo > 0) { let l = d < 20 ? v.lado : Math.sign(dx); if (v.x * l > L - 40) l = -l; v.lado = l; alvo = l * 1.05; v.pasta = false; if (tempo % 50 === 0 && Math.random() < 0.15) { tocar("muu"); balao("fala", 0, 0, "Muuu!", { de: v, vaca: true }); } } else { if (--v.muda < 0) { v.muda = entre(120, 420); let r = Math.random(); v.pasta = r < 0.55; v.passeia = r > 0.7; if (Math.random() < 0.4) v.lado = -v.lado; } alvo = v.passeia ? v.lado * 0.22 : 0; }
  v.vx += limite(alvo - v.vx, -0.03, 0.03); v.x = limite(v.x + v.vx, -L - 20, L + 20); VACA.agir(v, tempo);
}

// ---- as construções caem, e quem estava dentro sai correndo ----
function danificar(p, x, y) {
  if (p.vida <= 0) return; p.vida--; p.treme = 10; fumaca(x, y, 4, 9); let r = entre(4, 7), g = []; for (let i = 0; i < 7; i++) { let a = i / 7 * 6.283; g.push([Math.cos(a) * r * entre(0.6, 1.2), Math.sin(a) * r * entre(0.6, 1.2)]); } p.danos.push({ x: limite(x - p.x, -p.l * 0.7, p.l * 0.7), y: limite(y, -p.h * 0.55, -7), p: g }); pedacos(p.f, { x: p.x, y: 0, z: p.z }, 0.5, 3); tocar("racha"); if (p.vida === 1) { p.fogo = 1; if (p.quem) balao("fala", p.x, -p.h - 4, p.t === "celeiro" ? "Muuu?!" : sorteia(["Fogo!", "O telhado!", "Que é isso?!"]), { vida: 60 }); } if (p.vida > 0) return;
  ruinas++; explode(p.x, -p.h * 0.45, 48, sorteia(["BUM!", "CRÁS!", "CABUM!"])); pedacos(p.f, { x: p.x, y: 0, z: p.z }, 1, 26); p.ruina = ruinaDe(p.l, p.n); p.fogo = 1; pontos += 50; tocar("explode");
  for (let i = 0; i < p.quem; i++) if (p.t === "celeiro") { let v = VACA.nova(p.x + entre(-p.l, p.l) * 0.7); v.lado = i % 2 ? 1 : -1; v.vx = v.lado * 0.8; v.medo = 160; v.z = entre(4, 34); vacas.push(v); } else { let c = pessoa(p.x + entre(-p.l, p.l) * 0.7, "civil"); c.lado = i % 2 ? 1 : -1; c.vx = c.lado * 1.8; c.medo = 200; c.imune = 80; gente.push(c); } p.quem = 0;
  if (ruinas === BANDANA) avisar("bandana", "cuidado: os da bandana chegaram!", "#ff6a4a"); if (ruinas === BRUTO) avisar("bruto", "lança-mísseis nas ruas!", "#ff6a4a");
}

// ==================================================================================================================
// OS HELICÓPTEROS: como o disco, inclinam-se para ir e para frear
// ==================================================================================================================
// chegam sempre de fora do mundo, além de onde a câmera alcança, e vêm voando até o disco
function novoHeli() { let l = s.x > 0 ? -1 : 1; l = Math.random() < 0.25 ? -l : l; return { x: l * (L + 260), y: entre(-230, -120), z: -4, vx: -l * 2, vy: 0, lado: -l, g: l > 0 ? Math.PI : 0, arma: l > 0 ? Math.PI : 0, vg: 0, tilt: 0, tv: 0, vida: 3, espera: entre(120, 200), rajada: 0, dist: entre(130, 210), alto: entre(-75, 0), n: Math.random() * 9, t: 0, foge: 0 }; }
function bocaDaArma(h, r) {               // um ponto a r unidades do eixo da arma, na linha do cano
  let c = Math.cos(h.tilt), n = Math.sin(h.tilt), x = EIXO_ARMA[0] * Math.cos(h.g), y = EIXO_ARMA[1]; r -= (h.coice || 0) * 2; return [h.x + x * c - y * n + Math.cos(h.arma) * r, h.y + x * n + y * c + Math.sin(h.arma) * r];
}
function moverHeli(h) {
  h.t++; h.helice = (h.helice || 0) + 0.9; let dx = s.x - h.x, d = Math.abs(dx);
  if (h.vida <= 0) { h.vy += 0.07; h.vx *= 0.995; h.x += h.vx; h.y += h.vy; h.g += 0.16; h.tilt += 0.012; if (h.t % 2 === 0) fumaca(h.x, h.y + 12, 1, 10, true); if (h.y > -22) { explode(h.x, -14, 50, "CABUM!"); pedacos(HELI, { x: h.x, y: -20, z: 0, vx: h.vx }, 1.2, 26); tocar("explode"); predios.forEach(function (p) { if (p.vida > 0 && Math.abs(p.x - h.x) < p.l + 14) { danificar(p, h.x, -14); danificar(p, h.x, -20); } }); return false; } return true; }
  if (!s.vivo || estado !== "jogo") { dx = h.lado * 400; d = 400; } let alvo = d > 520 ? Math.sign(dx) * 4.6 : d > h.dist + 40 ? Math.sign(dx) * 3.3 : d < h.dist - 40 ? -Math.sign(dx) * 2.4 : Math.sin(h.t * 0.02 + h.n) * 0.8, ay = limite((estado === "jogo" && s.vivo ? limite(s.y - 14 + h.alto, TETO, -PAIRA - 14) : -200) + Math.sin(h.t * 0.017 + h.n) * 16 - h.y, -60, 60) * 0.035;
  if (d < 130 && s.vivo && Math.abs(h.y + 12 - s.y) < 62) { ay = (h.y + 12 < s.y || s.y > -PAIRA - 50) && h.y > TETO + 20 ? -3.4 : 3.4; }      // se o disco vem em cima, ele sai da frente
  helis.forEach(function (o) { if (o !== h && Math.abs(o.x - h.x) < 90 && Math.abs(o.y - h.y) < 44) { alvo += Math.sign(h.x - o.x || 1) * 1.6; ay += Math.sign(h.y - o.y || 1) * 0.8; } }); h.vx += limite(alvo - h.vx, -0.05, 0.05); h.vy += limite(ay - h.vy, -0.09, 0.09); h.x += h.vx; h.y = Math.min(-70, h.y + h.vy);
  if (Math.abs(dx) > 30) h.lado = Math.sign(dx); let r = h.lado > 0 ? 0 : Math.PI, ve = s.vivo && estado === "jogo"; h.vg = (h.vg + (r - h.g) * 0.012) * 0.86; h.g += h.vg; inclinar(h, limite(h.vx * 0.13, -0.5, 0.5));
  // a arma gira no seu eixo e persegue o disco; ele só abre fogo quando ela está apontada, e os tiros saem na linha do cano
  let o = bocaDaArma(h, 0), quer = ve && d < 380 ? Math.atan2(s.y - o[1], s.x - o[0]) : h.g > 1.57 ? Math.PI - 0.15 : 0.15, dif = ((quer - h.arma) % 6.283 + 9.425) % 6.283 - 3.1416; h.arma += limite(dif * 0.12, -0.055, 0.055); h.coice = (h.coice || 0) * 0.75;
  if (h.espera > 0) h.espera--; else if (d < 330 && ve && Math.abs(dif) < 0.12) { h.rajada = 14 + fase * 5; h.missil = fase > 1 && Math.random() < 0.35; if (h.missil) h.rajada = 22; h.espera = entre(210, 340) - Math.min(130, fase * 22); }
  if (h.rajada > 0) { h.rajada--; if (h.missil ? h.rajada === 12 : h.rajada % 6 === 0) { let b = bocaDaArma(h, 18), a = h.arma + (h.missil ? 0 : entre(-0.1, 0.1)), v = h.missil ? 2.2 : 4.5; tiros.push({ tipo: h.missil ? "missil" : "bala", x: b[0], y: b[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: h.arma, t: 0 }); h.coice = 1; tocar(h.missil ? "missil" : "rajada"); } }
  if (s.vivo && s.imune <= 0 && estado === "jogo" && Math.hypot(h.x - s.x, (h.y + 12 - s.y) * 1.5) < 34) { ferir(25, h.x - s.x, h.y + 12 - s.y, 6); h.vida = 0; h.t = 0; pontos += 150; explode(h.x, h.y + 10, 30, "CRÁS!"); tocar("explode"); }
  return Math.abs(h.x) < L + 1200;
}

// ---- tudo o que voa e machuca ----
function moverTiros() {
  tiros = tiros.filter(function (t) {
    t.t++; if (t.g) t.vy += t.g; if (t.tipo === "missil") { let a = Math.atan2(s.y - t.y, s.x - t.x), d = ((a - t.r) % 6.283 + 9.425) % 6.283 - 3.1416, v = Math.min(3.5 + fase * 0.12, 1.6 + t.t * 0.03); if (s.vivo && t.t < 260) t.r += limite(d, -0.026, 0.026); t.vx = Math.cos(t.r) * v; t.vy = Math.sin(t.r) * v; if (t.t % 2 === 0) fumaca(t.x - t.vx * 2, t.y - t.vy * 2, 1, 5); }
    for (let k = 0; k < 2; k++) {
      t.x += t.vx / 2; t.y += t.vy / 2;
      if (t.tipo === "raio") {
        let h = helis.find(function (h) { if (h.vida <= 0) return false; let x = t.x - h.x, y = t.y - h.y - 13, c = Math.cos(-h.tilt), n = Math.sin(-h.tilt), u = (x * c - y * n) * (Math.cos(h.g) >= 0 ? 1 : -1), v = x * n + y * c; return u > -62 && u < 30 && Math.abs(v) < (u > -30 ? 14 : 8); });
        if (h) { h.vida--; h.tv += 0.03; h.vx += t.vx * 0.08; fumaca(t.x, t.y, 3, 7, true); if (h.vida <= 0) { h.t = 0; h.vy = -0.5; pontos += 300; explode(h.x, h.y + 10, 30); balao("estouro", h.x, h.y - 12, "ZAP!", { nota: "+300", tam: 14 }); tocar("explode"); } else { tocar("racha"); fogos.push({ x: t.x, y: t.y, r: 10, t: 4, n: 1 }); } return false; }
        let m = tiros.find(function (o) { return (o.tipo === "missil" || o.tipo === "flecha") && !o.fim && Math.hypot(o.x - t.x, o.y - t.y) < 12; }); if (m) { m.fim = true; explode(m.x, m.y, 20); pontos += 25; tocar("racha"); return false; }
        let p = predios.find(function (p) { return p.vida > 0 && Math.abs(t.x - p.x) < p.l && t.y > -p.h * (0.62 + 0.38 * (1 - Math.abs(t.x - p.x) / p.l)); }); if (p) { fogos.push({ x: t.x, y: t.y, r: 14, t: 2, n: 2 }); danificar(p, t.x, t.y); return false; }
        if (t.y > -17) gente.forEach(function (c) { if (c.modo === "rua" && Math.abs(px(c) - t.x) < 9) abater(c, Math.sign(t.vx)); });
        if (t.y > 3) { fogos.push({ x: t.x, y: 2, r: 12, t: 3, n: 3 }); fumaca(t.x, 2, 3, 6); gente.forEach(function (c) { if (c.modo === "rua" && Math.abs(px(c) - t.x) < 14) abater(c, Math.sign(t.vx)); }); vacas.forEach(function (v) { if (Math.abs(v.x - t.x) < 24) v.medo = 120; }); tocar("chao"); return false; }
      } else {
        if (acertaDisco(t.x, t.y, t.tipo === "bala" ? 1 : 4)) { if (t.tipo === "bala") { ferir(2, -t.vx, -t.vy, 1); fogos.push({ x: t.x, y: t.y, r: 7, t: 5, n: 1 }); } else { ferir(t.tipo === "missil" ? 24 : 14, -t.vx, -t.vy, 4); explode(t.x, t.y, 28, !s.vivo ? "" : t.tipo === "missil" ? "BUM!" : "TOIM!"); } return false; }
        if (t.y > 3) { if (t.tipo !== "bala") explode(t.x, 0, 22); return false; }
      }
    }
    if (t.fim) return false; if (t.tipo === "missil" && t.t > 330) { explode(t.x, t.y, 18); return false; } return t.t < (t.tipo === "missil" ? 340 : 110) && t.y > TETO - 200;
  });
}

// ---- quem vem e quando: a cidade reage ao estrago ----
function reforcos() {
  let W = (vista.r - vista.l) / 2, max = Math.min(5, HELICES + Math.floor((fase - 1) / 2) + Math.floor(ruinas / 4)); if (--chegaHeli < 0 && helis.length < max) { helis.push(novoHeli()); avisar("heli", "helicóptero à vista!", "#ff6a4a"); chegaHeli = Math.max(200, DEMORA - fase * 50 - ruinas * 20) * entre(0.7, 1.2); }
  let armados = gente.filter(function (c) { return c.tipo !== "civil" && c.modo === "rua"; }), limiteA = ruinas < BANDANA ? 0 : Math.min(6, 1 + Math.floor((ruinas - BANDANA) / 2) + Math.floor(fase / 2)); if (--chegaArma < 0 && armados.length < limiteA) { let bruto = ruinas >= BRUTO && Math.random() < 0.45 && armados.filter(function (c) { return c.tipo === "bruto"; }).length < 1 + Math.floor(fase / 2), l = Math.random() < 0.5 ? -1 : 1, x = s.x + l * (W + 40); if (Math.abs(x) > L) x = s.x - l * (W + 40); gente.push(pessoa(limite(x, -L, L), bruto ? "bruto" : "bandana")); chegaArma = entre(170, 330); }
  if (tempo % 300 === 0 && !cheio) {      // nunca falta quem levar: se a cidade esvaziar, chegam curiosos
    let ha = gente.filter(function (c) { return c.tipo === "civil" && c.modo !== "morto"; }).length + vacas.filter(function (v) { return !v.morta; }).length + predios.reduce(function (a, p) { return a + p.quem; }, 0); if (ha < meta - levados + 2) { let l = s.x > 0 ? -1 : 1; for (let i = 0; i < 2; i++) { let c = pessoa(limite(s.x + l * (W + 60 + i * 30), -L, L), "civil"); c.lado = -l; c.para = false; c.anda = 300; gente.push(c); } avisar("curiosos", "chegaram uns curiosos", "#7df0ff"); }
  }
}

// ==================================================================================================================
// A NAVE-MÃE: o disco sai do vão de um tambor e mergulha até a cidade. Na volta, o caminho é o contrário
// ==================================================================================================================
const PASSO = Math.PI * 2 / 24;           // de um vão ao seguinte
function cenaDaNave() {
  q++; let W = (vista.r - vista.l), perto = Math.min(1, W * 0.96 / 1330, (vista.b - vista.t) * 0.94 / 520), vao = NX + 98 * 0.636;
  if (estado === "desce") {
    if (q < 100) naveGiro += PASSO * 0.055 * (1 - macio((q - 40) / 60)); else if (q === 100) naveGiro = Math.round(naveGiro / PASSO) * PASSO; else naveGiro += (Math.round(naveGiro / PASSO) * PASSO - naveGiro) * 0.2;
    if (q === 104) tocar("sai"); let k = macio((q - 104) / 80); if (q < 205) { s.x = vao; s.y = NY + k * 26; s.z = -110 + k * 110; s.esc = 0.36 + k * 0.64; s.rola = -0.16 - Math.sin(k * 3.14) * 0.3; s.tilt = 0; s.vy = 0; }
    else { let falta = -215 - s.y; s.vy = Math.min(s.vy + 0.16, 19, Math.max(0.6, falta * 0.055)); s.y += s.vy; s.x += Math.sin(q * 0.05) * 0.4; s.rola += (-0.16 - Math.min(1, s.vy * 0.06) - s.rola) * 0.06; inclinar(s, Math.sin(q * 0.05) * 0.22); if (falta < 14) { estado = "jogo"; s.z = 0; s.esc = 1; s.imune = 120; avisar("feixe", (matchMedia("(hover: none) and (pointer: coarse)").matches ? "cada botão atira para um lado." : "N e M atiram, um para cada lado.") + " Desça para usar o feixe"); } }
    cam.zoom = perto + (1 - perto) * macio((q - 120) / 130); cam.x += (s.x - cam.x) * (q > 150 ? 0.05 : 0); s.gira += 0.03 + Math.abs(s.vy) * 0.004; return;
  }
  s.gira += 0.04 + Math.abs(s.vy) * 0.004;      // a volta
  if (s.y > NY + 60) { let falta = NY + 26 - s.y; s.vy = Math.max(s.vy - 0.2, -20, Math.min(-0.8, falta * 0.05)); s.y += s.vy; s.x += (vao - s.x) * limite((-600 - s.y) / 60000, 0, 0.05); s.rola += (0.5 - s.rola) * 0.05; s.vx *= 0.96; inclinar(s, 0); naveGiro += PASSO * 0.05; cam.zoom = 1 - (1 - perto) * macio((-1500 - s.y) / 1300); q = 0; }
  else { if (q === 1) naveGiro = Math.round(naveGiro / PASSO) * PASSO; let k = macio((q - 20) / 90); s.x += (vao - s.x) * 0.1; s.y += (NY + 26 * (1 - k) - s.y) * 0.1; s.z = -110 * k; s.esc = 1 - 0.64 * k; s.rola += (-0.1 - s.rola) * 0.1; if (q === 112) { let b = 500 * fase; pontos += b; anunciar("cidade " + fase + " completa: +" + b, "#7df0ff"); tocar("vence"); s.guardado = true; } if (q > 112) naveGiro += PASSO * 0.055 * macio((q - 112) / 40); if (q > 250) { fase++; comecar(true); } }
  cam.x += ((s.y < -1700 ? NX : s.x) - cam.x) * 0.05;
}

// ---- um passo do jogo ----
let antes = {};
function mover() {
  let k = mundo.keyMatrix; k = { a: k.a || k.left, d: k.d || k.right, w: k.w || k.up, s: k.s || k.down, m: k.m || clique === "m", n: k.n || clique === "n" }; if (estado === "menu") { naveGiro += PASSO * 0.05; return; }
  if (estado === "desce" || estado === "sobe") { if (estado === "desce" && q > 30 && (k.m && !antes.m || k.n && !antes.n) && q < 200) { q = 205; s.x = 0; s.y = Math.max(s.y, -900); s.z = 0; s.esc = 1; s.vy = 12; cam.x = 0; cam.zoom = 1; } antes = k; cenaDaNave(); } else if (estado === "jogo") { if (s.vivo) moverDisco(k); else esperarOutro(); }
  antes = k; if (estado === "fim") s.feixe = 0; if (estado === "jogo") { abduzir(); reforcos(); } gente.forEach(moverPessoa); vacas.forEach(moverVaca); helis = helis.filter(moverHeli); moverTiros();
  predios.forEach(function (p) { if (p.treme > 0) p.treme--; if (p.fogo && tempo % 14 === p.n % 14 && Math.abs(p.x - cam.x) < 500) fumaca(p.x + entre(-p.l, p.l) * 0.6, p.vida > 0 ? -p.h * 0.8 : -8, 1, 10, true); });
}
function animar() {                       // o que continua mesmo quando a partida para
  pecas = pecas.filter(function (p) { p.t++; if (p.y < 0 || p.vy < 0) { p.vy += 0.17; p.x += p.vx; p.y += p.vy; p.z = Math.min(44, p.z + p.vz); p.a += p.va; p.b += p.vb; if (p.y > 0) { p.y = 0; p.vy *= -0.34; p.vx *= 0.6; p.va *= 0.5; p.vb *= 0.5; if (p.vy > -0.6) { p.vy = 0; p.b = 0; p.a = Math.round(p.a / Math.PI) * Math.PI; } } } return p.t < p.vida; });
  cacos = cacos.filter(function (c) { c.vy += 0.045; c.vx *= 0.985; c.vy *= 0.985; c.x += c.vx; c.y += c.vy; c.a += c.va; c.b += c.vb; if (c.y > 0) { c.y = 0; c.vy *= -0.5; c.vx *= 0.7; } return ++c.t < c.vida; });
  fumos = fumos.filter(function (o) { o.x += o.vx; o.y += o.vy; o.vx *= 0.97; o.vy = o.vy * 0.98 - 0.006; return ++o.t < o.vida; }); fogos = fogos.filter(function (f) { return ++f.t < 24; }); avisos = avisos.filter(function (a) { return ++a.t < a.vida; }); if (faixa && ++faixa.t > 170) faixa = null; agenda = agenda.filter(function (n) { if (tempo < n.em) return true; palco.playSound(n.som); return false; });
}

// ==================================================================================================================
// OS SONS: feitos em código, curtos e bem audíveis
// ==================================================================================================================
let agenda = [], loops = {};
function nota(n, som) { agenda.push({ em: tempo + n, som: som }); }
function bip(n, f, d, v, w) { nota(n, { wave: w || "square", from: f, to: f, time: d, volume: v }); }
const SONS = {
  comeca: function () { [196, 262, 247, 330, 392].forEach(function (f, i) { bip(i * 9, f, 0.22, 0.1, "triangle"); }); }, sai: function () { nota(0, { wave: "sine", from: 90, to: 520, time: 1.3, volume: 0.16 }); nota(0, { wave: "noise", from: 300, to: 1800, time: 0.9, volume: 0.09 }); },
  raio: function () { nota(0, { wave: "sawtooth", from: 1500, to: 240, time: 0.13, volume: 0.06 }); nota(0, { wave: "square", from: 900, to: 180, time: 0.09, volume: 0.04 }); }, chao: function () { nota(0, { wave: "noise", from: 900, to: 120, time: 0.09, volume: 0.13 }); }, racha: function () { nota(0, { wave: "noise", from: 1500, to: 160, time: 0.16, volume: 0.24 }); nota(0, { wave: "triangle", from: 190, to: 70, time: 0.1, volume: 0.2 }); },
  explode: function () { nota(0, { wave: "noise", from: 1900, to: 50, time: 0.85, volume: 0.42 }); nota(0, { wave: "sine", from: 130, to: 34, time: 0.55, volume: 0.32 }); nota(7, { wave: "noise", from: 500, to: 60, time: 0.5, volume: 0.2 }); }, feixe: function () { nota(0, { wave: "sine", from: 260, to: 780, time: 0.32, volume: 0.1 }); },
  muu: function () { nota(0, { wave: "sawtooth", from: 150, to: 205, time: 0.26, volume: 0.07 }); nota(14, { wave: "sawtooth", from: 205, to: 118, time: 0.55, volume: 0.07 }); }, grito: function () { nota(0, { wave: "square", from: 620, to: 980, time: 0.1, volume: 0.035 }); nota(6, { wave: "square", from: 980, to: 520, time: 0.18, volume: 0.035 }); },
  pega: function () { [660, 880].forEach(function (f, i) { bip(i * 5, f, 0.1, 0.07); }); }, vaca: function () { [392, 523, 659, 784, 1047].forEach(function (f, i) { bip(i * 5, f, 0.12, 0.08); }); }, ploft: function () { nota(0, { wave: "noise", from: 420, to: 60, time: 0.2, volume: 0.32 }); bip(6, 150, 0.22, 0.09); bip(18, 110, 0.32, 0.09); }, pousa: function () { nota(0, { wave: "noise", from: 380, to: 120, time: 0.06, volume: 0.14 }); },
  abate: function () { nota(0, { wave: "square", from: 720, to: 90, time: 0.24, volume: 0.07 }); }, rajada: function () { nota(0, { wave: "noise", from: 2600, to: 500, time: 0.045, volume: 0.1 }); }, arco: function () { nota(0, { wave: "triangle", from: 240, to: 620, time: 0.12, volume: 0.17 }); }, missil: function () { nota(0, { wave: "noise", from: 500, to: 2400, time: 0.6, volume: 0.2 }); }, trava: function () { [0, 10, 20].forEach(function (n) { bip(n, 1180, 0.05, 0.045); }); },
  tinido: function () { nota(0, { wave: "triangle", from: 1500, to: 900, time: 0.06, volume: 0.13 }); }, pancada: function () { nota(0, { wave: "noise", from: 1200, to: 80, time: 0.3, volume: 0.32 }); nota(0, { wave: "square", from: 210, to: 60, time: 0.25, volume: 0.09 }); }, morre: function () { nota(0, { wave: "sawtooth", from: 700, to: 40, time: 0.9, volume: 0.1 }); [0, 5, 11, 18].forEach(function (n, i) { nota(n, { wave: "triangle", from: 2200 - i * 380, to: 900 - i * 120, time: 0.12, volume: 0.1 }); }); }, cheio: function () { [523, 659, 784, 659, 784, 1047].forEach(function (f, i) { bip(i * 7, f, 0.14, 0.08); }); },
  vence: function () { [392, 494, 587, 784, 988].forEach(function (f, i) { bip(i * 8, f, 0.24, 0.1, "triangle"); }); }, fim: function () { [440, 392, 330, 262, 196].forEach(function (f, i) { bip(i * 14, f, 0.3, 0.1, "triangle"); }); }
};
function tocar(n) { if (opcoes.som && estado !== "menu") SONS[n](); }
function laco(n, liga, som, muda) { if (liga && opcoes.som) { if (!loops[n]) loops[n] = palco.playSound(Object.assign({ loop: true }, som)); if (loops[n] && loops[n].set) loops[n].set(muda); } else if (loops[n]) { loops[n].stop(); loops[n] = null; } }      // sons contínuos: o zumbido do disco, o feixe e a hélice mais próxima
function calar() { Object.keys(loops).forEach(function (n) { if (loops[n]) loops[n].stop(); loops[n] = null; }); }
function zumbir() {
  let voa = s && s.vivo && (estado === "jogo" || estado === "desce" || estado === "sobe") && !s.guardado, h = helis.filter(function (h) { return h.vida > 0; }).map(function (h) { return Math.abs(h.x - s.x); }).sort(function (a, b) { return a - b; })[0], v = voa ? Math.min(6, Math.hypot(s.vx, s.vy)) : 0;
  laco("disco", voa, { wave: "triangle", from: 90, volume: 0.05 }, { from: 88 + v * 17 + Math.sin(tempo * 0.21) * 7, volume: 0.05 + v * 0.004 }); laco("feixe", voa && s.feixe > 0.2, { wave: "sine", from: 420, volume: 0.03 }, { from: 420 + Math.sin(tempo * 0.35) * 60, volume: 0.035 }); laco("helice", estado === "jogo" && h < 520, { wave: "square", from: 34, volume: 0.02 }, { from: 34 + (tempo % 4 < 2 ? 0 : 9), volume: 0.05 * limite(1 - h / 520, 0, 1) });
}

// ==================================================================================================================
// O QUE SE VÊ
// ==================================================================================================================
const CONTROLES = noCanvas || matchMedia("(hover: none) and (pointer: coarse)").matches;      // com os controles na tela (no celular ou no Canvas), a rua e o mapa ficam mais altos
function hora() { return V.HORAS[HORA[(fase - 1) % 4]]; }
function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
function mescla(a, b, t) { if (typeof a === "string") a = rgb(a); if (typeof b === "string") b = rgb(b); return a.map(function (v, i) { return v + (b[i] - v) * t; }); }
function css(c, a) { return "rgba(" + c.map(Math.round).join() + "," + (a === undefined ? 1 : a) + ")"; }
const pol = V.pol;
function iluminar(espaco) { let h = hora(), o = { traco: opcoes.traco }; if (espaco) V.iluminar({ luz: [-0.45, -0.6, 0.66], claro: "#fff6ea", escuro: "#15102a", horizonte: "#2a2350", tinta: "#ffffff", contra: null }, o); else V.iluminar(h, o); }

// o céu: faixas de cor, sem degradê contínuo. Lá no alto, elas viram espaço
function ceu(ctx, W, H, cy) {
  let h = hora(), t = cy - H / 2, b = cy + H / 2, chao = -95, n = Math.ceil(H / 26) + 1, passo = 26, y0 = Math.floor(t / passo) * passo; for (let y = y0; y < b; y += passo) {
    let m = y + passo / 2, k = limite((m + 480) / 385, 0, 1), alto = macio((-m - 420) / 1500), c = mescla(mescla(h.ceu[0], h.ceu[1], Math.pow(k, 1.3)), "#07060f", alto); ctx.fillStyle = css(c); ctx.fillRect(-W / 2 - 2, y, W + 4, passo + 1); }
  let e = Math.max(macio((-cy - 700) / 900), HORA[(fase - 1) % 4] === 1 ? 0 : HORA[(fase - 1) % 4] === 3 ? 0.8 : 0); if (e > 0.03) for (let i = 0; i < 90; i++) { let x = (acaso(i, 40) - 0.5) * (W + 40), y = t + ((acaso(i, 41) * 900 - cy * 0.12) % (H + 20) + H + 20) % (H + 20) - 10, r = (0.5 + acaso(i, 42) * 1.3) * e * (0.8 + 0.2 * Math.sin(tempo * 0.05 + i)); if (y > -115) continue; pol(ctx, [[x, y - r], [x + r * 0.8, y], [x, y + r], [x - r * 0.8, y]], i % 7 ? "#d9d4ee" : "#ffd9a8"); }
  if (h.astro && b > -500) { let r = 25, x = W * h.astro[1], y = chao - h.astro[2], p = []; for (let i = 0; i < 8; i++) p.push([x + Math.cos((i + 0.5) * Math.PI / 4) * r, y + Math.sin((i + 0.5) * Math.PI / 4) * r]); pol(ctx, p, h.astro[0]); }
}
function nuvens(ctx, W, H, cy) {          // as da cidade andam devagar; as do alto passam depressa na descida
  let h = hora(), claro = css(mescla(h.ceu[1], h.claro, 0.62)), barriga = css(mescla(h.ceu[1], h.claro, 0.26)), passo = 330, a = cam.x * 0.12 + tempo * 0.08; if (cy > -700) for (let i = Math.floor((a - W / 2 - 150) / passo); i <= (a + W / 2 + 150) / passo; i++) { let x = i * passo + acaso(i, 50) * 160 - a; V.nuvem(ctx, x, -315 + acaso(i, 51) * 110, 48 + acaso(i, 52) * 46, 15 + acaso(i, 53) * 10, (acaso(i, 54) - 0.5) * 50, claro, barriga); }
  if (cy < -350 && cy > -2500) for (let i = 0; i < 26; i++) { let z = 0.5 + acaso(i, 60) * 1.1, y = cy + (-520 - i * 66 - cy) * z, x = (acaso(i, 61) - 0.5) * W * 1.3 - cam.x * 0.2 * z, k = macio((i - 6) / 20); if (y < cy - H / 2 - 60 || y > cy + H / 2 + 60) continue; ctx.globalAlpha = 0.92 - k * 0.5; V.nuvem(ctx, x, y, (60 + acaso(i, 62) * 60) * z, (17 + acaso(i, 63) * 12) * z, (acaso(i, 64) - 0.5) * 60, css(mescla(mescla(h.ceu[1], h.claro, 0.6), "#5b4a86", k)), css(mescla(mescla(h.ceu[1], h.claro, 0.2), "#3a2d63", k))); ctx.globalAlpha = 1; }
}
function chao(ctx, W, B) {
  let h = hora(), no = function (p, c) { pol(ctx, p.map(function (v) { return F.ponto(v[0], 0, v[1]); }), c); }, X = cam.x; [[-9000, 0.6], [-2600, 0.38], [-1100, 0.2], [-480, 0.08], [-150, 0]].forEach(function (f, i) { let y = i ? F.ponto(0, 0, f[0])[1] : F.cam.y; ctx.fillStyle = css(mescla(h.chao, h.horizonte, f[1])); ctx.fillRect(-W / 2 - 2, y, W + 4, B - y + 2); });
  let passo = 260, m = W * 1.3; for (let i = Math.floor((X - m) / passo); i <= Math.ceil((X + m) / passo); i++) { let x = i * passo + acaso(i, 60) * 200, z = -220 - acaso(i, 61) * 700, w = 90 + acaso(i, 62) * 150, d = 40 + acaso(i, 63) * 80; no([[x - w, z], [x - w * 0.5, z - d], [x + w * 0.6, z - d * 0.8], [x + w, z - d * 0.1], [x + w * 0.4, z + d * 0.7], [x - w * 0.6, z + d * 0.5]], css(mescla(h.chao, acaso(i, 65) < 0.5 ? h.escuro : h.claro, 0.16))); }
  let a = Math.max(X - W, -L - 160), b = Math.min(X + W, L + 160); if (b > a) { no([[a, -22], [b, -22], [b, 44], [a, 44]], css(mescla(h.chao, h.claro, 0.24))); no([[a, -22], [b, -22], [b, -18], [a, -18]], css(mescla(h.chao, h.escuro, 0.2))); no([[a, 42], [b, 42], [b, 46], [a, 46]], css(mescla(h.chao, h.escuro, 0.2))); let f = F.ponto(0, 0, 46)[1]; ctx.fillStyle = css(mescla(h.chao, h.escuro, 0.36)); ctx.fillRect(-W / 2 - 2, f, W + 4, B - f + 2);      // o primeiro plano é mais escuro: é sobre ele que fica o mapa
    for (let x = Math.floor(a / 90) * 90; x < b; x += 90) no([[x, 10], [x + 34, 10], [x + 32, 14], [x - 2, 14]], css(mescla(h.chao, h.escuro, 0.14))); }
}
function brilho(ctx, x, y, r, r2, g, cor, forca) { ctx.save(); ctx.translate(x, y); ctx.rotate(g || 0); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = cor; for (let i = 3; i > 0; i--) { ctx.globalAlpha = forca / 3; ctx.beginPath(); for (let j = 0; j < 8; j++) { let a = (j + 0.5) * Math.PI / 4, k = 0.45 + i * 0.28; ctx[j ? "lineTo" : "moveTo"](Math.cos(a) * r * k, Math.sin(a) * r2 * k); } ctx.closePath(); ctx.fill(); } ctx.restore(); ctx.globalAlpha = 1; }      // luz em camadas chapadas
function desenharDisco(ctx, d) {
  let p = F.ponto(d.x, d.y, d.z), e = d.esc * p[2], pulsa = 0.8 + 0.2 * Math.sin(tempo * 0.16), i = Math.floor(((d.gira / (Math.PI * 2 / 3)) % 1 + 1) % 1 * 24) % 24; if (d.imune > 0 && estado === "jogo" && tempo % 8 < 3) return;
  F.desenhar(ctx, DISCOS_GIRADOS[i], { x: d.x, y: d.y, z: d.z, esc: d.esc, arfa: -d.tilt, rola: d.rola, contra: d.bate > 6 ? "#ffffff" : hora().contra, fio: d.bate > 6 ? 3 : 1.4 });
  let c = Math.cos(d.tilt), n = Math.sin(d.tilt); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.35 + 0.4 * pulsa; for (let j = 0; j < 3; j++) { let a = d.gira * 1.6 + j * 2.094, u = Math.cos(a) * 38 * e; if (Math.sin(a) < 0) continue; pol(ctx, [[u - 6 * e, 0], [u, -1.8 * e], [u + 6 * e, 0], [u, 1.8 * e]].map(function (v) { let y = v[1] + Math.sin(a) * 38 * e * Math.sin(-d.rola); return [p[0] + v[0] * c - y * n, p[1] + v[0] * n + y * c]; }), "#ffffff"); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";      // faíscas que correm pelo anel e mostram o giro
}
function feixe(ctx, frente) {             // sai do portal vermelho. Uma metade passa atrás de quem sobe; a outra, na frente
  if (!s || s.feixe <= 0) return; let k = s.feixe, a = F.ponto(s.x, s.y + 8, 0), x = a[0], y0 = a[1], y1 = y0 + (3 - y0) * macio(k), w0 = 13, w1 = 13 + 13 * k, t = Math.sin(tempo * 0.3) * 0.05; ctx.globalCompositeOperation = "lighter";
  if (!frente) { ctx.globalAlpha = 0.34 + t; pol(ctx, [[x - w0, y0], [x + w0, y0], [x + w1, y1], [x - w1, y1]], "#ff5a3c"); ctx.globalAlpha = 0.4 + t; pol(ctx, [[x - w0 * 0.6, y0], [x + w0 * 0.6, y0], [x + w1 * 0.62, y1], [x - w1 * 0.62, y1]], "#ffc98a"); if (k > 0.8) { ctx.globalAlpha = 0.5; let p = []; for (let i = 0; i < 10; i++) { let g = i / 10 * 6.283; p.push([x + Math.cos(g) * w1 * 1.25, 3 + Math.sin(g) * 5]); } pol(ctx, p, "#ff8a5a"); } }
  else { for (let i = 0; i < 5; i++) { let u = ((i / 5 - tempo * 0.012) % 1 + 1) % 1, y = y0 + (y1 - y0) * u, w = w0 + (w1 - w0) * u, h = 2.6; ctx.globalAlpha = 0.3 * Math.sin(u * 3.14); pol(ctx, [[x - w, y], [x, y + h], [x + w, y], [x + w, y + 1.6], [x, y + h + 1.8], [x - w, y + 1.6]], "#ffe9b8"); } ctx.globalAlpha = 0.1; pol(ctx, [[x - w0, y0], [x + w0, y0], [x + w1, y1], [x - w1, y1]], "#fff2cf"); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
}
function desenharHeli(ctx, h) {           // a hélice é luz: um disco transparente, duas pás que piscam e um clarão que dá a volta
  let o = { x: h.x, y: h.y, z: h.z, guinada: h.g, arfa: -h.tilt * Math.cos(h.g), esc: 1 }, A = bocaDaArma(h, 0); F.desenhar(ctx, HELI, o); F.desenhar(ctx, ARMA_HELI, { x: A[0] - Math.cos(h.arma) * (h.coice || 0) * 2, y: A[1] - Math.sin(h.arma) * (h.coice || 0) * 2, z: 4, arfa: -h.arma }); if (h.coice > 0.4) { let b = bocaDaArma(h, 22), q = F.ponto(b[0], b[1], 4), g = []; for (let i = 0; i < 10; i++) { let r = i % 2 ? 2.4 : 6.5; g.push([q[0] + Math.cos(i * 0.628 + h.arma) * r, q[1] + Math.sin(i * 0.628 + h.arma) * r]); } pol(ctx, g, "#fff0a8"); } let p = F.ponto(h.x, h.y - 1, h.z), g = h.tilt, c = Math.cos(g), n = Math.sin(g), acha = 0.09 + limite((h.y - F.cam.y) / 700, -0.16, 0.2), P = function (a, r) { let u = Math.cos(a) * r, v = Math.sin(a) * r * acha; return [p[0] + u * c - v * n, p[1] + u * n + v * c]; }, roda = [], a = h.helice * 1.7, viva = h.vida > 0;
  for (let i = 0; i < 16; i++) roda.push(P(i / 16 * 6.283, 41)); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = viva ? 0.17 : 0.08; pol(ctx, roda, "#bff9f9"); [0, 3.1416].forEach(function (d) { ctx.globalAlpha = 0.5; pol(ctx, [P(0, 0), P(a + d - 0.5, 41), P(a + d - 0.25, 42), P(a + d, 41)], "#8fe9ee"); ctx.globalAlpha = 0.95; pol(ctx, [P(a + d + 1.57, 1.6), P(a + d - 0.03, 41), P(a + d + 0.05, 41), P(a + d - 1.57, 1.6)], "#e9ffff"); });
  let b = h.helice * 0.31; ctx.globalAlpha = 0.6; let q = P(b, 38), e = 5 + 3 * Math.sin(b); pol(ctx, [[q[0] - e * 2.4, q[1]], [q[0], q[1] - e * 0.4], [q[0] + e * 2.4, q[1]], [q[0], q[1] + e * 0.4]], "#ffffff"); let ca = Math.cos(o.arfa), sa = Math.sin(o.arfa), rx = -72 * ca + 14 * sa, T = F.ponto(h.x + rx * Math.cos(h.g), h.y + 14 * ca + 72 * sa, h.z + rx * Math.sin(h.g)); ctx.globalAlpha = 0.24; pol(ctx, [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return [T[0] + Math.cos(i * 0.785) * 8 * Math.max(0.3, Math.abs(Math.cos(h.g))), T[1] + Math.sin(i * 0.785) * 8]; }), "#8fe9ee"); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
}
const tinta = function (m, u) { return F.cor(m, u, 0); };
function desenharPessoa(ctx, c) {
  if (!c.b.pose && !c.b.corpo) return; let p = F.ponto(px(c), py(c), c.z), k = p[2] * c.e; if (c.modo === "morto" && c.t > 380) ctx.globalAlpha = (420 - c.t) / 40; BONECO.desenhar(ctx, c, c.traje, { x: p[0], y: p[1], k: k }, tinta); if (c.tipo !== "civil" && c.modo === "rua" && !(c.tombo > 0)) arma(ctx, c, p, k); ctx.globalAlpha = 1;
}
function arma(ctx, c, p, k) {             // a arma fica na linha da mira; o cinto de balas balança
  let a = c.alvo - Math.PI / 2, l = c.lado, co = Math.cos(a), n = -Math.sin(a), x0 = p[0] + l * k * 0.5, y0 = p[1] - 31.5 * k, R = (c.coice || 0) * -2, Q = function (x, y) { x += R; return [x0 + (x * co - y * n) * l * k, y0 + (x * n + y * co) * k]; }, P = function (q, m, u) { pol(ctx, q.map(function (v) { return Q(v[0], v[1]); }), F.cor(m, u, 0)); };
  if (c.tipo === "bruto") { P([[-12, -5.4], [14, -5.4], [14, -1], [-12, -1]], "oliva", 0.6); P([[-12, -2.6], [14, -2.6], [14, -1], [-12, -1]], "oliva", 0.2); P([[13, -6.4], [16.5, -6.8], [16.5, 0.4], [13, 0]], "carvao", 0.5); P([[-15.5, -6.6], [-12, -5.8], [-12, -0.6], [-15.5, 0.2]], "carvao", 0.5); P([[1, 0], [3.4, 0], [2.6, 5], [0.4, 5]], "carvao", 0.4); if (c.mira > 0 && c.mira % 12 < 7) P([[18, -3], [21, -2.2], [18, -1.2]], "vermelho", 1); return; }
  if (c.arco) { let t = c.mira > 12 ? limite((52 - c.mira) / 26, 0, 1) : 0, v = 13, g = []; for (let i = 0; i <= 8; i++) { let u = i / 4 - 1; g.push([v + 3.4 - u * u * (5 + t * 2), u * 13]); } P(g.concat(g.slice().reverse().map(function (w) { return [w[0] - 1.5, w[1]]; })), "madeiraArma", 0.6); let f = v - 2 - t * 9; ctx.strokeStyle = "rgba(255,246,220,0.85)"; ctx.lineWidth = 0.5 * k; ctx.beginPath(); [[g[0][0], -13], [f, 0], [g[8][0], 13]].forEach(function (w, i) { let z = Q(w[0], w[1]); ctx[i ? "lineTo" : "moveTo"](z[0], z[1]); }); ctx.stroke(); if (c.mira > 12) { P([[f, -0.4], [f + 17, -0.4], [f + 17, 0.4], [f, 0.4]], "ripa", 0.7); P([[f + 16, -1.6], [f + 21, 0], [f + 16, 1.6]], "vermelho", 0.9); } return; }
  P([[6, -1.8], [17, -1.8], [17, 1.6], [6, 2.4]], "arma", 0.4); P([[16, -1.2], [29, -0.8], [29, 0.5], [16, 0.6]], "arma", 0.65); P([[0, -1], [7, -1.4], [7, 1.6], [0, 3.4]], "madeiraArma", 0.45); P([[11, 1.4], [13, 1.4], [12.6, 4.6], [10.8, 4.6]], "arma", 0.2);
  for (let i = 0; i < 11; i++) { let u = i / 10, bx = 12 - u * 7 + Math.sin(tempo * 0.12 - i * 0.5) * u * 2.2 - (c.coice || 0) * u * 3, by = 2 + u * 15 + u * u * 4, z = Q(12, 1.6), w = [z[0] + (bx - 12) * l * k, z[1] + by * k]; pol(ctx, [[w[0] - 1.8 * k, w[1]], [w[0] + 1.4 * k, w[1] - 0.2 * k], [w[0] + 2.2 * k, w[1] + 0.5 * k], [w[0] - 1.8 * k, w[1] + 1.1 * k]], F.cor("ouro", i % 2 ? 0.75 : 0.35, 0)); }      // o pente comprido
  if (c.coice > 0.25) { let g = []; for (let i = 0; i < 10; i++) { let r = i % 2 ? 2 : 6; g.push([32 + Math.cos(i * 0.628) * r, Math.sin(i * 0.628) * r]); } pol(ctx, g.map(function (v) { return Q(v[0], v[1]); }), "#fff0a8"); }
}
function desenharPredio(ctx, p) {
  let o = { x: p.x + (p.treme ? Math.sin(tempo * 2.6) * p.treme * 0.18 : 0), y: 0, z: p.z }; if (p.vida <= 0) { F.desenhar(ctx, p.ruina, o); chamas(ctx, p.x, -2, p.z + 6, p.l * 0.7, p.n); return; }
  F.desenhar(ctx, p.f, o); let z = p.z + (p.t === "celeiro" ? 30.8 : 21.6); p.danos.forEach(function (d) { pol(ctx, d.p.map(function (v) { return F.ponto(o.x + d.x + v[0], Math.min(-0.5, d.y + v[1]), z); }), F.cor("carvao", 0.35, 0)); pol(ctx, d.p.map(function (v) { return F.ponto(o.x + d.x + v[0] * 0.6 + 0.8, Math.min(-0.5, d.y + v[1] * 0.6 + 1), z); }), "#120c18"); }); if (p.fogo) chamas(ctx, p.x, -p.h * 0.62, z, p.l * 0.5, p.n);
}
function chamas(ctx, x, y, z, l, n) { for (let i = 0; i < 5; i++) { let q = F.ponto(x + (i - 2) * l * 0.42 + Math.sin(n + i) * 3, y, z), h = (9 + 6 * Math.sin(tempo * 0.21 + i * 1.9 + n)) * q[2], w = 4.4 * q[2], v = Math.sin(tempo * 0.16 + i * 2.3) * 2; pol(ctx, [[q[0] - w, q[1]], [q[0] - w * 0.7, q[1] - h * 0.5], [q[0] + v, q[1] - h], [q[0] + w * 0.8, q[1] - h * 0.45], [q[0] + w, q[1]]], "#ff6a24"); pol(ctx, [[q[0] - w * 0.5, q[1]], [q[0] + v * 0.6, q[1] - h * 0.56], [q[0] + w * 0.5, q[1]]], "#ffd84a"); } }
function desenharTiro(ctx, t) {
  let p = F.ponto(t.x, t.y, 0), a = Math.atan2(t.vy, t.vx), c = Math.cos(a), n = Math.sin(a), Q = function (x, y) { return [p[0] + x * c - y * n, p[1] + x * n + y * c]; }; if (t.tipo === "missil") { F.desenhar(ctx, MISSIL, { x: t.x, y: t.y, z: 0, arfa: -t.r, esc: 0.9 }); pol(ctx, [Q(-7, -1.6), Q(-15 - Math.random() * 6, 0), Q(-7, 1.6)], "#ffb03a"); return; }
  if (t.tipo === "flecha") { pol(ctx, [Q(-9, -0.5), Q(6, -0.5), Q(6, 0.5), Q(-9, 0.5)], F.cor("ripa", 0.7, 0)); pol(ctx, [Q(5, -1.8), Q(10, 0), Q(5, 1.8)], "#ff4a3c"); pol(ctx, [Q(-9, 0), Q(-12, -2), Q(-10, 0), Q(-12, 2)], F.cor("vermelho", 0.6, 0)); if (tempo % 4 < 2) pol(ctx, [Q(8, -2.2), Q(12, 0), Q(8, 2.2), Q(6, 0)], "#ffe14d"); return; }
  let eu = t.tipo === "raio", k = eu ? 1.25 : 0.72, L2 = function (r, h, cor, al) { ctx.globalAlpha = al; pol(ctx, [Q(6 * k, 0), Q(0, -h), Q(-r, 0), Q(0, h)], cor); }; L2(eu ? 28 : 16, 1.7 * k, eu ? "#7df0ff" : "#ff8a66", 0.6); L2(9.5 * k, 3 * k, eu ? "#123a66" : "#2a1230", 0.9); L2(7.6 * k, 2 * k, eu ? "#4fe3ff" : "#ff5a3c", 1); L2(4 * k, 1 * k, "#ffffff", 1); ctx.globalAlpha = 1;
}
function desenharFogo(ctx, f) {           // três estrelas que crescem uma dentro da outra
  let p = F.ponto(f.x, f.y, 6), v = f.t / 24; [["#ff6a24", 1, 0], ["#ffb03a", 0.76, 0.1], ["#fff0a8", 0.48, 0.2]].forEach(function (c, i) { let r = f.r * c[1] * Math.min(1, v * 3.4 + 0.25) * (1 - Math.max(0, v - 0.35 + c[2]) * 1.5); if (r <= 1) return; let g = []; for (let j = 0; j < 14; j++) { let a = j / 14 * 6.283 + f.n + i, k = (j % 2 ? 0.62 : 1) * (0.8 + acaso(j, f.n + i) * 0.35); g.push([p[0] + Math.cos(a) * r * k, p[1] + Math.sin(a) * r * k]); } pol(ctx, g, c[0]); });
}
function desenharCaco(ctx, c) {           // gira em torno de dois eixos: quando a face pega a luz, fica branca
  let p = F.ponto(c.x, c.y, 8), e = Math.min(1, (c.vida - c.t) / 16), co = Math.cos(c.a), n = Math.sin(c.a), k = Math.cos(c.b), v = Math.hypot(c.vx, c.vy), q = c.p.map(function (w) { let x = w[0] * e, y = w[1] * e * (0.2 + 0.8 * Math.abs(k)); return [p[0] + x * co - y * n, p[1] + x * n + y * co]; });
  if (v > 1.4) { ctx.globalAlpha = 0.45 * e; pol(ctx, [[p[0] - c.vy / v * 1.6 * e, p[1] + c.vx / v * 1.6 * e], [p[0] - c.vx * 3.6, p[1] - c.vy * 3.6], [p[0] + c.vy / v * 1.6 * e, p[1] - c.vx / v * 1.6 * e]], c.cor); ctx.globalAlpha = 1; } pol(ctx, q, Math.abs(k) > 0.82 ? "#ffffff" : c.cor);
}
function nave(ctx, W, H, cy) {
  let o = { x: NX, y: NY, z: NZ, esc: 1, contra: null }; if (cy > NY + 1500) return; F.desenhar(ctx, NAVE.garras, o); F.desenhar(ctx, NAVE.maquina, o); F.desenhar(ctx, NAVE.colares[1], o); F.desenhar(ctx, NAVE.colares[0], o); F.desenhar(ctx, NAVE.tambores[0], Object.assign({ rola: naveGiro }, o)); F.desenhar(ctx, NAVE.tambores[1], Object.assign({ rola: -naveGiro - PASSO / 2 }, o)); F.desenhar(ctx, NAVE.lombo, o);
  [-1, 1].forEach(function (l) { for (let i = 0; i < 11; i++) { let x = NX + l * (330 + i * 32), y = NY, on = Math.floor(tempo / 7) % 11 === (l > 0 ? i : 10 - i), q = [[x - 9, y - 11], [x + 9, y - 11], [x + 9, y + 11], [x - 9, y + 11]].map(function (v) { return F.ponto(v[0], v[1], NZ + 353); }); pol(ctx, q, on ? "#ffd23f" : i % 3 === tempo % 60 / 20 ? "#7a2f3a" : "#1a1430"); if (on) { let c = F.ponto(x, y, NZ + 353); brilho(ctx, c[0], c[1], 22, 16, 0, "#ffd23f", 0.4); } } let c = F.ponto(NX + l * 250, NY, NZ + 361); brilho(ctx, c[0], c[1], 20, 20, 0, "#ffffff", 0.3 + 0.25 * Math.sin(tempo * 0.08)); });
}

function cena(ctx, W, H) {                // (0, 0): o meio da tela. O mundo é desenhado com o chão em y = 0
  let cy = cam.cy, z = cam.zoom, longe = limite((-cy - 500) / 900, 0, 1), W2 = W / z, H2 = H / z, treme = cam.treme; ctx.save(); ctx.scale(z, z); ctx.translate(entre(-1, 1) * treme * 0.5, -cy + entre(-1, 1) * treme * 0.5); F.cam.foco = 700; F.cam.x = cam.x; F.cam.y = -95 * (1 - longe) + cy * longe;
  if (opcoes.fundo === "deserto") ceu(ctx, W2 + 20, H2 + 20, cy); iluminar(true); nave(ctx, W2, H2, cy); iluminar(false); if (opcoes.fundo === "deserto") nuvens(ctx, W2, H2, cy);
  if (cy + H2 / 2 > -480 && s) {
    let X = cam.x, fila = [], perto = function (x, f) { return Math.abs(x - X) < W2 / 2 * 1.16 + f; }, porZ = function (a, b) { return a.z - b.z; }; if (opcoes.fundo === "deserto") {
      let ps = 780, m = W2 * 3.4, S = []; for (let i = Math.floor((X - m) / ps); i <= Math.ceil((X + m) / ps); i++) S.push({ f: M.serras[((i % 6) + 6) % 6], x: i * ps + acaso(i, 70) * 500, y: 0, z: -2300 - acaso(i, 71) * 2200, esc: 0.8 + acaso(i, 72) * 0.7 }); chao(ctx, W2 + 20, cy + H2 / 2 + 10); S.sort(porZ).forEach(function (o) { F.desenhar(ctx, o.f, o); });
      let D = []; for (let i = Math.floor((X - W2 * 1.1) / 120); i <= (X + W2 * 1.1) / 120; i++) { if (acaso(i, 17) < 0.3) continue; let t = acaso(i, 13), n = ((i % 5) + 5) % 5; D.push({ f: t < 0.6 ? M.cactos[n] : t < 0.75 ? M.arvores[n % 3] : M.pedras[n], x: i * 120 + acaso(i, 10) * 90, y: 0, z: -190 - acaso(i, 11) * 520, esc: 0.8 + acaso(i, 15) * 0.6, guinada: acaso(i, 16) * 6.28 }); } D.sort(porZ).forEach(function (o) { F.desenhar(ctx, o.f, o); }); }
    let C = predios.filter(function (p) { return perto(p.x, 60); }), N = enfeites.filter(function (e) { return perto(e.x, 60); }).map(function (e) { return { f: e.f, x: e.x, y: 0, z: e.z, guinada: e.g || 0, esc: e.e || 1, poste: e.poste }; }), sombra = css(mescla(hora().escuro, hora().chao, 0.1), 0.42); ctx.fillStyle = sombra; ctx.beginPath(); C.forEach(function (p) { F.sombra(ctx, p.vida > 0 ? p.f : p.ruina, { x: p.x, y: 0, z: p.z }); }); N.forEach(function (o) { F.sombra(ctx, o.f, o); }); if (s.y > -900 && s.y < 0) F.sombra(ctx, DISCOS_GIRADOS[0], { x: s.x, y: s.y, z: 0, voa: true, arfa: -s.tilt, rola: s.rola }); helis.forEach(function (h) { F.sombra(ctx, HELI, { x: h.x, y: h.y, z: 0, voa: true, guinada: h.g }); }); ctx.fill();
    C.forEach(function (p) { fila.push({ z: p.z, d: function () { desenharPredio(ctx, p); } }); }); N.forEach(function (o) { fila.push({ z: o.z, d: function () { F.desenhar(ctx, o.f, o); if (o.poste && HORA[(fase - 1) % 4] === 3) brilho(ctx, F.ponto(o.x + 8, -53, o.z)[0], F.ponto(o.x, -53, o.z)[1], 9, 9, 0, "#ffd890", 0.6); } }); });
    fila.push({ z: -1, d: function () { feixe(ctx, false); } }); gente.forEach(function (c) { if (perto(px(c), 20)) fila.push({ z: c.z, d: function () { if (c.modo === "rua" || c.modo === "morto") V.sombra(ctx, px(c), 0, c.z, c.modo === "morto" ? 7 : 4); desenharPessoa(ctx, c); } }); });
    vacas.forEach(function (v) { if (perto(v.x, 30)) fila.push({ z: v.z, d: function () { if (v.y > -1) V.sombra(ctx, v.x, 0, v.z, 11); let p = F.ponto(v.x, v.y - (v.morta ? 3 : 0), v.z); if (v.morta > 380) ctx.globalAlpha = Math.max(0, (420 - v.morta) / 40); VACA.desenhar(ctx, v, { x: p[0], y: p[1], k: p[2] }, tempo, tinta); ctx.globalAlpha = 1; } }); });
    pecas.forEach(function (p) { if (perto(p.x, 20)) fila.push({ z: p.z, d: function () { F.desenhar(ctx, p.f, { x: p.x, y: p.y - 0.4, z: p.z, arfa: p.a, rola: p.y >= 0 ? 1.45 : p.b, esc: (p.esc || 1) * Math.min(1, (p.vida - p.t) / 30), contra: null }); } }); }); fila.sort(porZ).forEach(function (o) { o.d(); }); feixe(ctx, true); helis.forEach(function (h) { if (perto(h.x, 90)) desenharHeli(ctx, h); }); tiros.forEach(function (t) { desenharTiro(ctx, t); });
  }
  if (s && s.vivo && !s.guardado && estado !== "menu" && estado !== "fim") { if (!(estado === "desce" && q < 104)) desenharDisco(ctx, s); }
  fumos.forEach(function (o) { let p = F.ponto(o.x, o.y, 0), v = o.t / o.vida, r = o.r * (0.7 + v * 1.7); if (Math.abs(p[0]) > W2 / 2 + 30) return; ctx.globalAlpha = 0.55 * (1 - v); pol(ctx, [0, 1, 2, 3, 4, 5, 6].map(function (i) { let g = i / 7 * 6.283 + o.r; return [p[0] + Math.cos(g) * r, p[1] + Math.sin(g) * r]; }), o.c ? (v < 0.35 ? "#5a4a55" : "#8a7a86") : "#efe6df"); }); ctx.globalAlpha = 1; fogos.forEach(function (f) { desenharFogo(ctx, f); }); cacos.forEach(function (c) { desenharCaco(ctx, c); }); avisos.forEach(function (a) { balaoNaTela(ctx, a, W2); }); ctx.restore(); painel(ctx, W, H);
}

// ---- balões e caixas de quadrinhos ----
const letreiro = V.letreiro, largura = V.largura, quadro = V.quadro, legenda = V.legenda;
function balaoNaTela(ctx, a, W) {
  if (a.tipo === "nota") { let p = F.ponto(a.x, a.y - a.t * 0.6, 0); legenda(ctx, a.s, p[0], p[1], 10, "#ffd23f", "#14101f"); return; } let c = a.de, o = Object.assign({}, a, { de: null }); if (c) { let p = c.vaca || a.vaca ? F.ponto(c.x + c.lado * 8, c.y - 20, c.z) : F.ponto(px(c), py(c) - 43 * c.e, c.z); o.de = { x: p[0] + F.cam.x, y: p[1] + 43 }; } let f = F.cam.foco; F.cam.foco = 1e9; V.balao(ctx, o, W); F.cam.foco = f;      // o balão já recebe a posição na tela
}

// ---- o painel: pontos, discos, casco, quantos faltam e o mapa da cidade ----
function painel(ctx, W, H) {
  let E0 = -W / 2 + 8, T = -H / 2 + 8, estreito = W < 330; if (estado === "menu" || estado === "fim") { cartaz(ctx, W, H); return; }
  let w = Math.max(legenda(ctx, pontos, E0, T, 14, "#ffd23f", "#14101f", "left"), 30); quadro(ctx, E0 + w + 6, T, 8 + discos * 20, 24.5, "#fffaf0"); for (let i = 0; i < discos; i++) { let x = E0 + w + 20 + i * 20, y = T + 12; pol(ctx, [[x - 8, y - 1], [x, y - 4], [x + 8, y - 1]], "#34354a"); pol(ctx, [[x - 8, y + 1], [x, y + 4], [x + 8, y + 1]], "#34354a"); pol(ctx, [[x - 7, y - 0.8], [x + 7, y - 0.8], [x + 7, y + 0.8], [x - 7, y + 0.8]], "#2fb9c9"); }
  if (faixa) { let e = faixa.t < 8 ? faixa.t / 8 : faixa.t > 158 ? (170 - faixa.t) / 12 : 1, m = Math.min(13, 13 * (W - 30) / largura(ctx, faixa.s, 14.5)); ctx.save(); ctx.translate(0, T + (estreito ? 62 : 38)); ctx.scale(e, e); legenda(ctx, faixa.s, 0, 0, m, faixa.cor, faixa.cor === "#ff6a4a" ? "#fffaf0" : "#14101f"); ctx.restore(); }
  if (estado !== "jogo") { if (estado === "desce" && q > 40 && q < 200) legenda(ctx, matchMedia("(hover: none) and (pointer: coarse)").matches ? "atira: pular" : "N ou M: pular", 0, H / 2 - 30, 9, "#fffaf0", "#14101f"); return; }
  let tm = "colheita: " + Math.min(levados, meta) + " de " + meta; if (cheio) tm = "suba!"; legenda(ctx, tm, estreito ? E0 : 0, estreito ? T + 30 : T, 11, cheio ? "#7df0ff" : "#fffaf0", "#14101f", estreito ? "left" : undefined);
  mapa(ctx, W, H);
  if (cheio && tempo % 40 < 26) pol(ctx, [[0, 0], [-9, 12], [-3.5, 12], [-3.5, 22], [3.5, 22], [3.5, 12], [9, 12]].map(function (v) { return [v[0], v[1] + T + (estreito ? 90 : 62)]; }), "#7df0ff");
}
// o mapa é transparente: marcas claras, com uma sombra fina, direto sobre o terreno
function mapa(ctx, W, H) {
  let m = Math.min(320, W - 20), x0 = -m / 2, y0 = H / 2 - (CONTROLES ? 155 : 38), X = function (x) { return x0 + 4 + (limite(x, -L - 60, L + 60) + L + 60) / (2 * L + 120) * (m - 8); }, Y = function (y) { return y0 + 5 + limite((y - TETO) / -TETO, 0, 1) * 18; };
  let marca = function (p, cor, a) { ctx.globalAlpha = 0.5 * (a || 1); pol(ctx, p.map(function (v) { return [v[0] + 0.8, v[1] + 0.9]; }), "#1a0f24"); ctx.globalAlpha = a || 1; pol(ctx, p, cor); ctx.globalAlpha = 1; }, r = function (x, y, w, h, cor, a) { marca([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], cor, a); };
  let c = s.casco / CASCO; r(0, y0, m - 8, 2.6, "#ffffff", 0.28); if (c > 0) { let w = (m - 8) * c; r(x0 + 4 + w / 2, y0, w, 2.6, c > 0.5 ? "#c9fbff" : c > 0.25 ? "#ffe98a" : tempo % 20 < 12 ? "#ffc2b5" : "#ffffff"); }      // o casco
  let a = X(cam.x - W / 2), b = X(cam.x + W / 2); [[a, 1], [b, -1]].forEach(function (k) { r(k[0], y0 + 16, 0.9, 20, "#ffffff", 0.6); r(k[0] + k[1] * 2, y0 + 6, 4, 0.9, "#ffffff", 0.6); r(k[0] + k[1] * 2, y0 + 26, 4, 0.9, "#ffffff", 0.6); }); r(0, y0 + 26.4, m - 8, 0.8, "#ffffff", 0.5);      // o que a tela mostra, entre colchetes
  predios.forEach(function (p) { let x = X(p.x), w = Math.max(3, p.l / L * m * 0.8); if (p.vida <= 0) { r(x, y0 + 25, w, 1.4, "#ffffff", 0.45); return; } if (p.t === "celeiro") marca([[x - w / 2, y0 + 26], [x - w / 2, y0 + 21], [x, y0 + 18], [x + w / 2, y0 + 21], [x + w / 2, y0 + 26]], "#ffd3c4"); else r(x, y0 + 23.2, w, 5.6, "#fff3d6"); });
  gente.forEach(function (c) { if (c.tipo === "civil" && c.modo !== "morto") r(X(px(c)), y0 + 29.2, 1.3, 2.6, "#ffffff"); }); vacas.forEach(function (v) { if (!v.morta) r(X(v.x), y0 + 29.2, 3.2, 2.2, "#ffffff"); });
  gente.forEach(function (c) { if (c.tipo === "civil" || c.modo !== "rua") return; let x = X(px(c)), k = tempo % 30 < 20 ? 1 : 0.65, h = c.tipo === "bruto" ? 1.35 : 1; marca([[x, y0 + 27.6], [x - 3 * k * h, y0 + 27.6 + 5.4 * h], [x + 3 * k * h, y0 + 27.6 + 5.4 * h]], c.tipo === "bruto" ? "#ffb0a0" : "#ffe95c"); });
  helis.forEach(function (h) { let x = X(h.x), y = Y(h.y); r(x, y - 2, 8, 1, "#ffffff"); marca([[x - 3, y - 0.6], [x + 3, y - 0.6], [x + 1.6, y + 2.2], [x - 1.6, y + 2.2]], "#ffc9ba"); }); if (s.vivo) { let x = X(s.x), y = Y(s.y); marca([[x - 6, y], [x, y - 2.6], [x + 6, y], [x, y + 2.6]], tempo % 40 < 30 ? "#9ff6ff" : "#ffffff"); }
}
function cartaz(ctx, W, H) {
  if (estado === "fim" && tempo - fimEm < 50) return; let fim = estado === "fim", e = Math.min(1.25, W / 344), toque = matchMedia("(hover: none) and (pointer: coarse)").matches, cabe = function (t, y, tam, cor, max) { letreiro(ctx, t, 0, y, Math.min(tam, tam * max / largura(ctx, t, tam)), cor); }; ctx.save(); ctx.translate(0, fim ? -20 : CONTROLES ? Math.max(-10, H * 0.5 - 250 * e) : H * 0.5 - 92 * e); ctx.scale(e, e); quadro(ctx, -160, -52, 320, 126, "#c8342d", 4); quadro(ctx, -152, -45, 304, 60, "#ffd23f", 3); cabe(fim ? "Fim da colheita" : "Dia da Colheita", 0, 40, "#14101f", 280);
  if (fim) { cabe(pontos + " pontos", 36, 17, "#fffaf0", 290); cabe("cidade " + fase + "   vacas " + vacasLevadas + "   recorde " + recorde, 51, 9.5, "#ffe1c4", 290); } else { cabe("destrua as casas e os celeiros, desça e leve todo mundo", 31, 10, "#fffaf0", 288); cabe(toque ? "direcional: voa   atira: raio   perto do chão: feixe" : "W A S D: voa   N e M: atiram   perto do chão: feixe", 45, 9, "#ffe1c4", 288); } if (tempo % 60 < 44) cabe(toque ? "toque para começar" : noCanvas ? "clique para começar" : "N, M ou clique para começar", 64, 10, "#fffaf0", 288); ctx.restore();
}

// ---- pôr na tela, liso ou em pixels ----
const PIXEL = 0.8; let miudo = document.createElement("canvas"), tela = newAstrObj(), clique = "";
tela.draw = function (ctx) {
  if (!palco) return; let e = mundo.scale; vista = { l: palco.left / e, r: palco.right / e, t: palco.top / e, b: palco.bottom / e }; let W = vista.r - vista.l, H = vista.b - vista.t, X = (vista.l + vista.r) / 2, Y = (vista.t + vista.b) / 2;
  if (opcoes.traco === "pixels") { let w = Math.ceil(W / PIXEL), h = Math.ceil(H / PIXEL); if (miudo.width !== w || miudo.height !== h) { miudo.width = w; miudo.height = h; } let g = miudo.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(1 / PIXEL, 0, 0, 1 / PIXEL, w / 2, h / 2); g.save(); cena(g, W, H); g.restore(); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(miudo, X - w * PIXEL / 2, Y - h * PIXEL / 2, w * PIXEL, h * PIXEL); ctx.restore(); }
  else { ctx.save(); ctx.beginPath(); ctx.rect(vista.l, vista.t, W, H); ctx.clip(); ctx.translate(X, Y); cena(ctx, W, H); ctx.restore(); }
};
mundo.addChild(tela);

// ---- controles ----
function apertou() { if (estado === "menu" || (estado === "fim" && tempo - fimEm > 60)) { comecar(); antes = { m: true, n: true }; } }
mundo.keyAction("w", null, "↑"); mundo.keyAction("a", null, "←"); mundo.keyAction("s", null, "↓"); mundo.keyAction("d", null, "→"); mundo.keyAction("n", apertou, "atira ←"); mundo.keyAction("m", apertou, "atira →"); if (!noCanvas) ["up", "down", "left", "right"].forEach(function (k) { mundo.keyAction(k, null, ""); });

// ---- o ciclo ----
mundo.onEnterFrame = function () {
  if (!palco) return; tempo++; mover(); animar(); if (opcoes.som && s) zumbir(); else calar(); let H = vista.b - vista.t, W = vista.r - vista.l; if (estado === "menu") { cam.zoom = Math.min(1, W * 0.96 / 1330, H * 0.94 / 520); cam.x = NX; cam.cy = NY + H * 0.16 / cam.zoom; cam.treme = 0; return; }
  let base = (CONTROLES ? 184 : 62) - H / 2; if (estado === "jogo") { let x = s.vivo ? s.x + s.vx * 22 + s.lado * 26 : cam.x, lim = Math.max(0, L + 130 - W / 2); cam.x += (limite(x, -lim, lim) - cam.x) * 0.055; }
  let alvo = estado === "fim" ? base : Math.min(base, s.y > 5000 ? base : s.y + (estado === "jogo" ? 100 : 40)); if (estado === "desce" && q < 205) alvo = NY; if (estado === "sobe" && s.y < NY + 700) alvo = NY; cam.cy += (alvo - cam.cy) * (estado === "jogo" || estado === "fim" ? 0.07 : 0.14); cam.zoom += ((estado === "jogo" || estado === "fim" ? 1 : cam.zoom) - cam.zoom) * 0.06; cam.treme *= 0.88; if (cam.treme < 0.3) cam.treme = 0;
};
palco = createAstrStage(mundo, "center center"); mundo.scale = limite(Math.min(palco.height / VISTA, palco.width / 320), 0.4, 5);
palco.onMousePress = function () { if (estado === "menu" || estado === "fim") apertou(); else clique = mundo.mouseX - (vista.l + vista.r) / 2 < s.x - cam.x ? "n" : "m"; }; palco.onMouseRelease = function () { clique = ""; };      // com o mouse, atira para o lado em que se clica

// ---- opções ----
function montarOpcoes(lugar) {
  let lista = function (n, t, p) { return '<label style="display:grid;gap:4px"><span>' + t + '</span><select name="' + n + '" style="font:inherit;padding:5px 4px;width:100%">' + p.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + "</option>"; }).join("") + "</select></label>"; };
  lugar.innerHTML = '<div style="padding:10px 14px;font:14px/1.3 system-ui,sans-serif;display:grid;gap:10px"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" name="som" style="width:18px;height:18px;margin:0">Som</label>' + lista("traco", "Traço", [["liso", "Liso"], ["pixels", "Pixels"]]) + lista("fundo", "Fundo", [["deserto", "Deserto"], ["vazio", "Transparente"]]) + "</div>";
  lugar.querySelectorAll("[name]").forEach(function (c) { if (c.type === "checkbox") c.checked = opcoes[c.name]; else c.value = opcoes[c.name]; c.addEventListener("input", function () { opcoes[c.name] = c.type === "checkbox" ? c.checked : c.value; guardar(); }); c.addEventListener("change", function () { c.blur(); }); });
}
let encerrar = palco.remove;
if (noCanvas && window.widget && !window.widget._astrVazia) {
  let v = document.getElementById("viewport"), botao = document.createElement("button"); if (exist("Opções")) remove("Opções"); window.appopcoesdojogo = function (id) { montarOpcoes(document.getElementById(id)); };
  botao.type = "button"; botao.textContent = "Opções"; botao.style.cssText = "position:absolute;top:12px;right:12px;z-index:1;padding:9px 16px;font:600 13px system-ui,sans-serif;background:var(--win-bg,#fff);color:var(--text,#1c1c22);border:1px solid var(--win-border,#c9cbd6);border-radius:8px;cursor:pointer";
  ["pointerdown", "mousedown", "touchstart"].forEach(function (t) { botao.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
  botao.addEventListener("click", function () { botao.blur(); if (exist("Opções")) { remove("Opções"); return; } let h = Math.min(236, v.clientHeight - 80); run("Opções", "appopcoesdojogo", {}, 236, h); widget("Opções", 236, h, v.clientWidth - 248, 58); });
  palco._el.appendChild(botao); palco.remove = function () { calar(); encerrar(); botao.remove(); if (exist("Opções")) remove("Opções"); };
} else {
  let q = document.createElement("details"); q.style.cssText = "position:" + (palco._el === document.body ? "fixed" : "absolute") + ";top:10px;right:10px;z-index:2;background:#fff;color:#26282b;color-scheme:light";
  q.innerHTML = '<summary style="padding:8px 14px;font:bold 14px system-ui,sans-serif;cursor:pointer">Opções</summary><div></div>'; q.firstChild.addEventListener("click", function () { let s = this; setTimeout(function () { s.blur(); }, 0); });
  montarOpcoes(q.lastChild); palco._el.appendChild(q); palco.remove = function () { calar(); encerrar(); q.remove(); };
}

// A letra do jogo é a TF2 Build, da Valve. Ela não vem nesta cópia: sem ela, os letreiros usam Impact. Confira a licença antes de distribuí-la.
