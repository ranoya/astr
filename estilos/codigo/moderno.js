// ==================================================================================================================
// MODERNO: pixel art com luz, do jogo Ryū no kage. Três arquivos, nesta ordem: moderno.js (este: tons, pontilhado, luz, partículas e a tela),
// moderno-cenario.js (folhagem, pedra, telhado, portas, vasos e lanternas) e moderno-gente.js (personagens, brilho, sombra e smear frames).
// Um pixel do desenho vale uma unidade do jogo. Desenha-se tudo numa tela pequena, e só no fim ela é ampliada, sem suavizar.
//
//   const V = MODERNO, tela = V.novaTela(520, 292), g = tela.getContext("2d");
//   V.montar(cena);                                             // pinta o cenário uma vez. cena: cores, camadas do fundo e mundo (veja moderno-cenario.js)
//   V.quadro({ x: cam.x, y: cam.y, treme: 0 }, 520, 292);       // a cada quadro: conta o tempo e move as partículas
//   V.cena(g, 520, 292, function (g, ox, oy) { V.sombraDe(g, heroi, ox, oy); V.figura(g, heroi, heroi.x + ox, heroi.y + oy); });
//   V.ampliar(ctx, tela, 0, 0, 1366, 768);                      // põe na tela de verdade, com as scanlines
// ==================================================================================================================
const MODERNO = (function () {
  // o que os três arquivos dividem. C: as cores e as peças do cenário atual. Os outros dois são avisados a cada quadro
  let C = null, tempo = 0, cam = { x: 0, y: -100, treme: 0 }, vista = { W: 520, H: 292 }, cenaAtual = 0, po = [], estouros = [], sorte = null; const ouvintes = [];
  const opcoes = { fundo: "pintado", sombra: true, linhas: "fortes", cartum: true };      // fundo: "vazio" deixa transparente. linhas: "nao", "leves" ou "fortes"
  function avisar() { ouvintes.forEach(function (f) { f({ C: C, tempo: tempo, cam: cam, vista: vista }); }); }
  function usar(cena) { C = cena; cenaAtual++; po = []; estouros = []; avisar(); }
  function relogio(n) { tempo = n; avisar(); }      // para desenhar algo em outro ritmo, como uma câmera lenta
  function az() { return sorte(); }                // o sorteio do cenário: a mesma semente dá sempre o mesmo desenho
  function semear(n) { sorte = acasoDe(n); }
  function entre(a, b) { return a + Math.random() * (b - a); }
  function limite(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function sorteia(l) { return l[Math.floor(Math.random() * l.length)]; }
  function suave(t) { t = limite(t, 0, 1); return t * t * (3 - 2 * t); }
  function acasoDe(s) { return function () { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }      // sorteio que se repete igual: o cenário é sempre o mesmo
  function ruido(x, s) { let i = Math.floor(x), f = x - i, h = function (n) { let v = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }; f = f * f * (3 - 2 * f); return h(i) * (1 - f) + h(i + 1) * f; }
  function rgb(c) { let n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  let guardaMistura = {};
  function misto(a, b, t) {                 // mistura duas cores; as já feitas ficam guardadas
    t = Math.round(limite(t, 0, 1) * 40); let k = a + b + t, v = guardaMistura[k]; if (v) return v; let p = rgb(a), q = rgb(b); t /= 40;
    return guardaMistura[k] = "#" + [0, 1, 2].map(function (i) { return Math.round(p[i] + (q[i] - p[i]) * t).toString(16).padStart(2, "0"); }).join("");
  }
  function novaTela(w, h) { let c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
  function R(g, x, y, w, h, cor) { g.fillStyle = cor; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }
  function tom(cor, n) { return n < 0 ? misto(cor, C.sombra, Math.min(0.88, -n * 0.2)) : misto(cor, C.luz, Math.min(0.8, n * 0.16)); }      // n: de -4 (escuro) a 4 (claro)
  function pol(g, q, cor) {                 // polígono sem borrão na borda: preenche linha por linha
    let a = 1e9, b = -1e9; q.forEach(function (p) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }); g.fillStyle = cor;
    for (let y = Math.round(a); y < Math.round(b); y++) { let m = y + 0.5, x = []; q.forEach(function (p, i) { let r = q[(i + 1) % q.length]; if ((p[1] <= m) !== (r[1] <= m)) x.push(p[0] + (m - p[1]) / (r[1] - p[1]) * (r[0] - p[0])); }); x.sort(function (u, v) { return u - v; }); for (let i = 0; i + 1 < x.length; i += 2) { let e = Math.round(x[i]); g.fillRect(e, y, Math.max(1, Math.round(x[i + 1]) - e), 1); } }
  }
  function bola(g, x, y, r, cor, rude) { g.fillStyle = cor; for (let i = -Math.ceil(r); i <= r; i++) { let w = Math.sqrt(Math.max(0, r * r - i * i)); if (w < 0.4) continue; let e = rude ? (az() - 0.5) * rude : 0, d = rude ? (az() - 0.5) * rude : 0; g.fillRect(Math.round(x - w + e), Math.round(y + i), Math.max(1, Math.round(w * 2 + d)), 1); } }
  function elipse(g, x, y, a, b, cor) { g.fillStyle = cor; for (let i = -Math.round(b); i <= b; i++) { let w = a * Math.sqrt(Math.max(0, 1 - i * i / (b * b))); if (w >= 0.5) g.fillRect(Math.round(x - w), Math.round(y + i), Math.round(w * 2), 1); } }
  const TRAMA = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function ponto(x, y) { return (TRAMA[(y & 3) * 4 + (x & 3)] + 0.5) / 16; }      // o pontilhado que finge tons entre duas cores
  function degrade(g, x, y, w, h, cor, de, ate) {      // uma sombra que some, em pontilhado de opacidade
    g.fillStyle = cor; for (let j = 0; j < h; j++) { let a = de + (ate - de) * j / h, q = Math.floor(a * 8), f = a * 8 - q; for (let k = 0; k < 2; k++) { g.globalAlpha = Math.max(0, (q + k) / 8); if (!g.globalAlpha) continue; for (let i = 0; i < w; i++) if ((ponto(x + i, y + j) < f) === (k === 1)) g.fillRect(x + i, y + j, 1, 1); } } g.globalAlpha = 1;
  }
  function ceu(w, h, faixas) {              // céu em pontilhado. faixas: [posição de 0 a 1, cor]
    let c = novaTela(w, h), g = c.getContext("2d"), d = g.createImageData(c.width, c.height), N = 30, cor = function (t) { let i = 0; while (i < faixas.length - 2 && faixas[i + 1][0] < t) i++; let a = faixas[i], b = faixas[i + 1]; return rgb(misto(a[1], b[1], (t - a[0]) / (b[0] - a[0]))); }, P = []; for (let i = 0; i <= N + 1; i++) P.push(cor(Math.min(1, i / N)));
    for (let y = 0; y < c.height; y++) { let v = y / c.height * N, i = Math.floor(v), f = v - i; for (let x = 0; x < c.width; x++) { let q = P[ponto(x, y) < f ? i + 1 : i], k = (y * c.width + x) * 4; d.data[k] = q[0]; d.data[k + 1] = q[1]; d.data[k + 2] = q[2]; d.data[k + 3] = 255; } } g.putImageData(d, 0, 0); return c;
  }
  // ---- o brilho na beirada, do lado da luz: intenso e com halo no herói, médio nos inimigos, nos vasos e nas lanternas ----
  // lado e cima: quanto a cor da luz cobre a beirada lateral e a de cima. dentro: quanto passa para o segundo pixel. branco: quanto a luz clareia. halo: o tamanho da luz que vaza para fora
  const BRILHOS = { heroi: { lado: 1, cima: 0.95, dentro: 0.62, branco: 0.5, halo: 6 }, outros: { lado: 0.82, cima: 0.64, dentro: 0.24, branco: 0.12, halo: 0 } };
  function acender(p, w, h, B, resto) {     // p: os pixels. B: um dos BRILHOS. resto(k, y): o que fazer com os que não estão na beirada
    let L = C.lado, luz = rgb(misto(C.borda, "#ffffff", B.branco)), n = w * h, cheio = new Uint8Array(n); for (let i = 0; i < n; i++) cheio[i] = p[i * 4 + 3] > 105 ? 1 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let i = y * w + x, k = i * 4; if (!cheio[i]) { p[k + 3] = 0; continue; } p[k + 3] = 255; let f = !cheio[i + L] ? B.lado : !cheio[i - w] ? B.cima : B.dentro && (!cheio[i + L * 2] || !cheio[i - w * 2]) ? B.dentro : 0; if (resto) resto(k, y); if (f) for (let c = 0; c < 3; c++) p[k + c] += (luz[c] - p[k + c]) * f; }
  }
  // ---- o que voa, some e brilha ----
  function poeira(x, y, n, vx) { for (let i = 0; i < n; i++) po.push({ x: x + entre(-5, 5), y: y - 1, vx: vx + entre(-0.8, 0.8), vy: entre(-0.7, 0), t: 0, vida: entre(10, 22), tam: entre(1.4, 3.4), tipo: "poeira" }); }
  function fumacear(x, y, n) { for (let i = 0; i < n; i++) { let a = entre(0, 6.283), v = entre(0.2, 1.8); po.push({ x: x + entre(-6, 6), y: y + entre(-14, 14), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.3, t: 0, vida: entre(18, 40), tam: entre(4, 9), tipo: "fumaca" }); } }
  function solta(x, y, vx, vy) { po.push({ x: x, y: y, vx: vx, vy: vy, t: Math.floor(entre(0, 9)), vida: entre(30, 70), tam: 1, tipo: "petala", cor: sorteia(C.clima) }); }
  function estourar(x, y, r, cor) { estouros.push({ x: x, y: y, r: r, cor: cor, t: 0, a: entre(0, 6) }); for (let i = 0; i < r * 0.5; i++) { let a = entre(0, 6.283), v = entre(1, 4.6); po.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, vida: entre(8, 20), tam: 1, tipo: "faisca" }); } }
  // ---- letras de 5 por 7: cada número é uma coluna, e cada bit, um ponto ----
  const LETRAS = { A: "7C1211127C", B: "7F49494936", C: "3E41414122", D: "7F4141413E", E: "7F49494941", F: "7F09090901", G: "3E41415173", H: "7F0808087F", I: "417F41", J: "2040413F01", K: "7F08142241", L: "7F40404040", M: "7F021C027F", N: "7F0408107F", O: "3E4141413E", P: "7F09090906", Q: "3E4151215E", R: "7F09192946", S: "2649494932", T: "01017F0101", U: "3F4040403F", V: "0718601807", W: "3F4038403F", X: "6314081463", Y: "0304780403", Z: "6159494D43", 0: "3E5149453E", 1: "427F40", 2: "7249494946", 3: "2141494D33", 4: "1814127F10", 5: "2745454539", 6: "3C4A494931", 7: "4121110907", 8: "3649494936", 9: "464949291E", ".": "6060", ",": "806000", "!": "5F", "-": "080808", ":": "3636", "·": "1818", "?": "0201590906", "+": "08083E0808", "/": "6010080403" };
  function medir(s) { let n = 0; for (let l of s.normalize("NFD").toUpperCase()) { if (l === " ") n += 3; else if (LETRAS[l]) n += LETRAS[l].length / 2 + 1; } return n - 1; }
  function texto(g, s, x, y, cor, e, alinha, sombra) {      // e: a escala. alinha: 0 esquerda, 0.5 centro, 1 direita
    e = e || 1; x = Math.round(x - medir(s) * e * (alinha || 0)); y = Math.round(y); if (sombra !== null) { let v = sombra || "#140c1c"; texto(g, s, x + e, y + e, v, e, 0, null); texto(g, s, x, y + e, v, e, 0, null); texto(g, s, x + e, y, v, e, 0, null); } g.fillStyle = cor; let w = 0;
    for (let l of s.normalize("NFD").toUpperCase()) { let P = function (a, b, c, d) { g.fillRect(x + a * e, y + b * e, (c || 1) * e, (d || 1) * e); }; if (l === " ") { x += 3 * e; continue; } if (l === "\u0301") { x -= (w + 1) * e; P(w / 2, -2); P(w / 2 - 0.5 + 1, -3); x += (w + 1) * e; continue; } if (l === "\u0303") { x -= (w + 1) * e; P(0, -2); P(1, -3, 1); P(2, -3); P(3, -2); P(4, -3); x += (w + 1) * e; continue; } if (l === "\u0302") { x -= (w + 1) * e; P(1, -2); P(2, -3); P(3, -2); x += (w + 1) * e; continue; } if (l === "\u0327") { x -= (w + 1) * e; P(2, 7); P(1, 8, 2); x += (w + 1) * e; continue; } let q = LETRAS[l]; if (!q) continue; w = q.length / 2; for (let i = 0; i < w; i++) { let v = parseInt(q.substr(i * 2, 2), 16); for (let j = 0; j < 8; j++) if (v >> j & 1) P(i, j); } x += (w + 1) * e; }
  }
  // a sombra difusa, opcional, que fica atrás de cada personagem
  const SOMBRA = { cor: "rgba(12, 6, 26, 0.6)", desfoque: 7, desce: 3, lado: 2 };      // em pixels do jogo. A cor termina com a força: 0 some, 1 é opaca
  function estrela(g, x, y, r, a) { let q = []; for (let i = 0; i < 8; i++) { let t = a + i * Math.PI / 4, d = i % 2 ? r * 0.36 : r; q.push([x + Math.cos(t) * d, y + Math.sin(t) * d]); } pol(g, q, "#e8f2ff"); R(g, x - 0.5, y - 0.5, 2, 2, "#3a4258"); }
  // ---- luzes: manchas redondas somadas ao desenho ----
  let guardaLuz = {};
  function manchaDe(cor) { if (guardaLuz[cor]) return guardaLuz[cor]; let c = novaTela(96, 96), g = c.getContext("2d"), q = rgb(cor), d = g.createImageData(96, 96); for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) { let v = Math.max(0, 1 - Math.hypot(x - 48, y - 48) / 48); v = v * v * (3 - 2 * v); let k = (y * 96 + x) * 4; d.data[k] = q[0]; d.data[k + 1] = q[1]; d.data[k + 2] = q[2]; d.data[k + 3] = v * 255; } g.putImageData(d, 0, 0); return guardaLuz[cor] = c; }
  function clarear(g, x, y, r, cor, f) { g.globalAlpha = limite(f, 0, 1); g.drawImage(manchaDe(cor), Math.round(x - r), Math.round(y - r), r * 2, r * 2); }
  function raios(g, W, H, f) { let op = g.globalCompositeOperation; g.globalCompositeOperation = "lighter"; for (let i = 0; i < 7; i++) { let x = ((i * 137 - cam.x * 0.3) % (W + 260) + W + 260) % (W + 260) - 60, w = 18 + i % 3 * 16; g.globalAlpha = f * (0.6 + 0.4 * Math.sin(tempo * 0.012 + i * 1.9)); pol(g, [[x, -4], [x + w, -4], [x + w - H * 0.55, H], [x - H * 0.55 - w * 0.4, H]], "#f6ffc0"); } g.globalAlpha = 1; g.globalCompositeOperation = op; }
  const SOLTAS = Array.from({ length: 58 }, function (_, i) { return { x: Math.random() * 900, y: Math.random() * 500, p: 0.35 + (i % 5) * 0.27, n: Math.random() * 6 }; });
  function clima(g, W, H, ox, oy) {         // pétalas, folhas, vaga-lumes ou brasas. As de perto passam mais depressa
    let tipo = C.solta; SOLTAS.forEach(function (s, i) { let t = tempo + s.n * 100, vx, vy; if (tipo === "vagalume") { if (i % 2) return; vx = Math.sin(t * 0.013) * 0.3; vy = Math.cos(t * 0.017) * 0.22; } else if (tipo === "brasa") { vx = 0.3 + Math.sin(t * 0.03) * 0.4; vy = -0.35 - s.p * 0.3; } else { vx = -0.35 * s.p + Math.sin(t * 0.025) * 0.45; vy = 0.28 + s.p * 0.26; } s.x += vx; s.y += vy; let w = W + 40, h = H + 40, x = ((s.x - cam.x * s.p) % w + w) % w - 20, y = ((s.y - cam.y * s.p) % h + h) % h - 20, cor = C.clima[i % 2];
      if (tipo === "vagalume") { let f = Math.max(0, Math.sin(t * 0.04)); if (f < 0.1) return; g.globalAlpha = f; R(g, x, y, 1, 1, "#fbffd0"); g.globalCompositeOperation = "lighter"; clarear(g, x, y, 7, "#c8ff6a", f * 0.7); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; return; } if (tipo === "brasa") { R(g, x, y, s.p > 1 ? 2 : 1, 1, cor); return; } let k = Math.floor(t / 7) % 4, m = s.p > 1.1 ? 3 : 2; R(g, x, y, k % 2 ? m : 1 + (k > 1 ? 1 : 0), k % 2 ? 1 : m - (k ? 0 : 1), cor); if (m > 2) R(g, x + 1, y, 1, 1, misto(cor, "#ffffff", 0.5)); });
  }
  let cantos = null;
  function sombraDosCantos(g, W, H) { let w = Math.ceil(W), h = Math.ceil(H); if (!cantos || cantos.width !== w || cantos.height !== h || cantos.cena !== cenaAtual) { cantos = novaTela(w, h); cantos.cena = cenaAtual; let c = cantos.getContext("2d"), d = c.createImageData(w, h), q = rgb(misto(C.sombra, "#000000", 0.4)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = Math.hypot((x / w - 0.5) * 1.75, (y / h - 0.5) * 1.6), v = Math.max(0, a - 0.62) * 1.15 * 8, i = Math.floor(v), k = (y * w + x) * 4; if (v - i > ponto(x, y)) i++; d.data[k] = q[0]; d.data[k + 1] = q[1]; d.data[k + 2] = q[2]; d.data[k + 3] = Math.min(150, i * 26); } c.putImageData(d, 0, 0); } g.drawImage(cantos, 0, 0); }
  // ---- placar, avisos, abertura e fim ----
  function flor(g, x, y, r, cheia) { for (let i = 0; i < 5; i++) { let a = -Math.PI / 2 + i * Math.PI * 0.4, px = x + Math.cos(a) * r * 0.62, py = y + Math.sin(a) * r * 0.62; bola(g, px, py, r * 0.55 + 1, "#140c1c"); } for (let i = 0; i < 5; i++) { let a = -Math.PI / 2 + i * Math.PI * 0.4, px = x + Math.cos(a) * r * 0.62, py = y + Math.sin(a) * r * 0.62; bola(g, px, py, r * 0.55, cheia ? (i === 2 || i === 3 ? "#f07a9e" : "#ffb0c6") : "#4a3a4c"); } bola(g, x, y, r * 0.3, cheia ? "#ffe9a0" : "#2c2230"); }
  // ---- as linhas de varredura (scanlines) das telas de tubo: uma faixa escura a cada linha de pixels do jogo ----
  const LINHAS = { nao: { nome: "Desligadas", forca: 0, escurece: 0 }, leves: { nome: "Leves", forca: 0.22, escurece: 0.14 }, fortes: { nome: "Fortes", forca: 0.46, escurece: 0.23 } };      // forca: 0 não escurece nada, 1 é preto. escurece: quanto o cenário se apaga atrás de pessoas, vasos e luminárias
  function linhasDe() { return LINHAS[opcoes.linhas] || LINHAS.fortes; }
  let trama = { chave: "", p: null };
  function varredura(ctx) {                 // em pixels da tela, e não do jogo, para todas as linhas saírem com a mesma altura
    let Q = linhasDe(), F = Q.forca; if (!F) return; let n = Math.max(2, Math.round(Math.abs(ctx.getTransform().d))), k = n + "/" + F; if (trama.chave !== k) { let c = novaTela(1, n), g = c.getContext("2d"); for (let y = 0; y < n; y++) { let u = Math.abs((y + 0.5) / n - 0.5) * 2; g.fillStyle = "rgba(8, 4, 20, " + F * (n < 4 ? (y === n - 1 ? 1 : 0) : u * u * 1.15) + ")"; g.fillRect(0, y, 1, 1); } trama = { chave: k, p: ctx.createPattern(c, "repeat") }; }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-atop"; ctx.fillStyle = trama.p; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();      // source-atop: com o fundo transparente, só o que foi desenhado ganha linhas
  }
  semear(7);
  // ---- partículas. poeira, fumacear, solta (pétalas) e estourar criam; quadro move; particulas desenha ----
  function quadro(camera, W, H) {
    tempo++; if (camera) cam = Object.assign({ treme: 0 }, camera); if (W) vista = { W: W, H: H };
    po = po.filter(function (p) { p.x += p.vx; p.y += p.vy; if (p.tipo === "petala") { p.vx = p.vx * 0.94 + Math.sin((tempo + p.vida * 9) * 0.07) * 0.04; p.vy = p.vy * 0.93 + 0.045; } else if (p.tipo === "luz") { /* vai reto */ } else if (p.tipo === "caco") { p.vy += 0.2; p.vx *= 0.985; } else if (p.tipo === "faisca") { p.vx *= 0.9; p.vy = p.vy * 0.9 + 0.08; } else { p.vx *= p.tipo === "fogo" ? 0.96 : 0.9; p.vy = p.vy * 0.92 - (p.tipo === "fogo" ? 0.04 : 0.012); } return ++p.t < p.vida; }); if (po.length > 420) po.splice(0, po.length - 420);
    estouros = estouros.filter(function (e) { return ++e.t < 11; }); avisar();
  }
  function particulas(g, W, ox, oy) {
  po.forEach(function (p) { let x = p.x + ox, y = p.y + oy, u = p.t / p.vida; if (x < -8 || x > W + 8) return; if (p.tipo === "petala") { R(g, x, y, p.t % 16 < 8 ? 2 : 1, p.t % 16 < 8 ? 1 : 2, p.cor); return; } if (p.tipo === "luz") { R(g, x, y, 2, 2, u > 0.6 ? "#ffffff" : "#ffc2d4"); return; } if (p.tipo === "caco") { R(g, x, y, p.tam * (1 - u * 0.4), p.tam * (p.t % 8 < 4 ? 1 : 0.5), p.cor); return; } if (p.tipo === "faisca") { R(g, x, y, u < 0.5 ? 2 : 1, 1, u < 0.4 ? "#fffbe0" : u < 0.75 ? "#ffd75a" : "#ff8a3a"); return; } let r = p.tam * (p.tipo === "fogo" ? 0.6 + Math.sin(u * 3) * 0.8 : 1 - u * 0.7); if (r < 0.5) return; if (p.tipo === "fogo") { bola(g, x, y, r, u < 0.25 ? "#fffbd0" : u < 0.5 ? "#ffc63a" : u < 0.8 ? "#f4642a" : "#8a2a2a"); return; } g.globalAlpha = 0.75; bola(g, x, y, r, p.tipo === "fumaca" ? misto("#f2ecf4", C.sombra, u * 0.55) : misto(C.nevoa, "#ffffff", 0.3)); g.globalAlpha = 1; });
  estouros.forEach(function (e) { let x = e.x + ox, y = e.y + oy, u = e.t / 11, faz = function (r, r2, cor) { let q = []; for (let i = 0; i < 18; i++) { let a = e.a + i * Math.PI / 9, d = i % 2 ? r2 : r * (0.65 + 0.6 * ruido(i * 3.1, e.a)); q.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85]); } pol(g, q, cor); }; let r = e.r * (0.7 + u * 0.7); if (e.t < 7) { faz(r, r * 0.42, e.cor); faz(r * 0.72, r * 0.3, "#fff8e0"); } else { g.globalAlpha = 1 - u; for (let i = 0; i < 9; i++) { let a = e.a + i * 0.7; pol(g, [[x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.6], [x + Math.cos(a + 0.06) * r * 1.2, y + Math.sin(a + 0.06) * r], [x + Math.cos(a + 0.14) * r * 0.7, y + Math.sin(a + 0.14) * r * 0.6]], e.cor); } g.globalAlpha = 1; } });
  }
  function clarao(g, ox, oy) { estouros.forEach(function (e) { clarear(g, e.x + ox, e.y + oy, e.r * 2.6, e.cor, 0.5 * (1 - e.t / 11)); }); }      // cada estouro ilumina o que está em volta
  // a tela pequena vai para a de verdade sem suavizar, e as linhas de varredura entram por cima. ctx já pode ter escala
  function ampliar(ctx, tela, x, y, w, h) { ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(tela, x, y, w, h); ctx.transform(1, 0, 0, h / tela.height, 0, 0); varredura(ctx); ctx.restore(); }
  return { opcoes, ouvintes, relogio, usar, az, semear, quadro, particulas, clarao, ampliar, caco: function (p) { po.push(p); }, get C() { return C; }, get tempo() { return tempo; },
    misto, rgb, tom, limite, suave, entre, sorteia, ruido, acasoDe, novaTela, R, pol, bola, elipse, ponto, degrade, ceu, acender, BRILHOS, SOMBRA, LINHAS, linhasDe, varredura, clarear, raios, clima, sombraDosCantos, texto, medir, estrela, flor, poeira, fumacear, solta, estourar };
})();
