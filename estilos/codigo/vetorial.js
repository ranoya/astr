// ALTO CONTRASTE VETORIAL SOFT, parte 1: formas, luz, desfoque e paralaxe. Saiu de "O Segredo da Joia de Anúbis".
// Tudo mora dentro de VETORIAL, para não brigar com os nomes do seu jogo. Não depende do engine nem de base.js.
// A cada quadro, conte ao estilo onde está a câmera:  VETORIAL.quadro(tempo, cam, { w: largura, h: altura })
const VETORIAL = (function () {
let Q = { tempo: 0, cam: { x: 0, y: 0 }, vista: { w: 924, h: 520 } };      // o quadro atual. (0, 0) da tela é o centro da vista
function quadro(tempo, cam, vista) { Q.tempo = tempo; if (cam) Q.cam = cam; if (vista) Q.vista = vista; }
// ---- números ----
function entre(a, b) { return a + Math.random() * (b - a); }
function limite(v, a, b) { return Math.max(a, Math.min(b, v)); }
function mistura(a, b, t) { return a + (b - a) * t; }
function macio(t) { t = limite(t, 0, 1); return t * t * (3 - 2 * t); }                       // começa e termina devagar
function rumo(v, alvo, passo) { return v < alvo ? Math.min(alvo, v + passo) : Math.max(alvo, v - passo); }
function amortecer(o, k, alvo, t) {       // aproxima o[k] do alvo sem trancos: uma mola que nunca passa do ponto. t: atraso, em quadros
  let w = 2 / t, e = 1 / (1 + w + 0.48 * w * w + 0.235 * w * w * w), d = o[k] - alvo, v = o["v" + k] || 0, tmp = v + w * d;
  o["v" + k] = (v - w * tmp) * e; o[k] = alvo + (d + tmp) * e;
}
// ---- cores: preto para o que se pisa, vermelho para paredes, rosa que pulsa para tudo o que se usa ----
const PRETO = "#000", VERMELHO = "#450c04", ROSA = ["#f6dcdc", "#e9b4ee", "#f4a3c4"];
function rosa() { let p = (Q.tempo * 0.02) % 3, i = Math.floor(p), q = p - i, a = ROSA[i], b = ROSA[(i + 1) % 3], v = function (k) { return Math.round(mistura(parseInt(a.substr(k, 2), 16), parseInt(b.substr(k, 2), 16), q)); }; return "rgb(" + v(1) + "," + v(3) + "," + v(5) + ")"; }
function grad(ctx, x0, y0, x1, y1, cores) { let g = ctx.createLinearGradient(x0, y0, x1, y1); cores.forEach(function (c, i) { g.addColorStop(i / (cores.length - 1), c); }); return g; }
// ---- formas: sempre cor chapada, nunca contorno ----
function poli(ctx, cor, p) { ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fill(); }
function bola(ctx, x, y, r, cor) { ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function linha(ctx, p, w) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.stroke(); }
function osso(ctx, p, w) {                // dois segmentos retos e afilados num polígono só: coxa e canela, braço e antebraço
  let n = function (a) { let x = p[a + 2] - p[a], y = p[a + 3] - p[a + 1], d = Math.hypot(x, y) || 1; return [-y / d, x / d]; }, a = n(0), b = n(2), m = [a[0] + b[0], a[1] + b[1]], d = Math.max(1.1, m[0] * m[0] + m[1] * m[1]); m = [m[0] * 2 / d, m[1] * 2 / d]; let N = [a, m, b], q = [];
  [0, 1, 2].forEach(function (i) { q.push(p[i * 2] + N[i][0] * w[i] / 2, p[i * 2 + 1] + N[i][1] * w[i] / 2); }); [2, 1, 0].forEach(function (i) { q.push(p[i * 2] - N[i][0] * w[i] / 2, p[i * 2 + 1] - N[i][1] * w[i] / 2); }); poli(ctx, ctx.fillStyle, q);
}
let caminhos = {};
function caminho(d) { return caminhos[d] || (caminhos[d] = new Path2D(d)); }
function tracado(c, k, x, y, d) { c.save(); c.scale(k, Math.abs(k)); c.translate(-x, -y); c.fillStyle = PRETO; c.fill(caminho(d)); c.restore(); }      // o ponto (x, y) da imagem vira a origem; k negativo espelha
// ---- desfoque: pintado uma vez só e guardado. É o que separa os planos ----
let pinturas = {};
function pintura(nome, w, h, borrao, desenho) {      // desenha fora da tela, desfoca e guarda. O (0, 0) do desenho é o meio da base
  if (pinturas[nome]) return pinturas[nome]; let m = borrao * 3, novo = function (a, b) { let c = document.createElement("canvas"); c.width = Math.ceil(a); c.height = Math.ceil(b); return c; }, c = novo(w + m * 2, h + m * 2), x = c.getContext("2d"); x.translate(w / 2 + m, h + m); desenho(x, w, h);
  if (borrao) {
    let d = novo(c.width, c.height), y = d.getContext("2d");
    if ("filter" in y) { y.filter = "blur(" + borrao + "px)"; y.drawImage(c, 0, 0); }
    else { let k = 1 / Math.max(2, borrao), p = novo(c.width * k, c.height * k), z = p.getContext("2d"); z.imageSmoothingQuality = "high"; z.drawImage(c, 0, 0, p.width, p.height); y.imageSmoothingQuality = "high"; y.drawImage(p, 0, 0, d.width, d.height); }
    c = d;
  }
  return (pinturas[nome] = { c: c, w: w, h: h, m: m });
}
function por(ctx, p, x, y, k) { k = k || 1; let l = (p.w / 2 + p.m) * k; if (x + l < -Q.vista.w / 2 || x - l > Q.vista.w / 2) return; ctx.drawImage(p.c, x - l, y - (p.h + p.m) * k, p.c.width * k, p.c.height * k); }
const PARALAXE = { longe: 0.22, meio: 0.45, fundo: 0.72, frente: 1.55 };       // 1 = anda junto com o jogo; maior que 1 = mais perto da câmera
function noPlano(x, k) { return (x - Q.cam.x) * k; }      // onde um ponto do mundo cai na tela, num plano de velocidade k
function tingir(ctx, cor) { ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = cor; ctx.fillRect(-Q.vista.w / 2 - 1, -Q.vista.h / 2 - 1, Q.vista.w + 2, Q.vista.h + 2); ctx.restore(); }      // muda a luz da fase sem repintar nada: passe só no fundo, antes do preto
function noMundo(ctx, desenho) { ctx.save(); ctx.translate(-Q.cam.x, -Q.cam.y); desenho(ctx); ctx.restore(); }      // o plano do jogo
return { Q, quadro, entre, limite, mistura, macio, rumo, amortecer, PRETO, VERMELHO, ROSA, rosa, grad, poli, bola, linha, osso, caminho, tracado, pintura, por, PARALAXE, noPlano, tingir, noMundo };
})();
