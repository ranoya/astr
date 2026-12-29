// BASE: as ferramentas de desenho comuns a todos os estilos. Não depende do engine: só recebe um contexto de canvas (c).
// "recorte" é a cor dos detalhes vazados. Com null, vaza() não desenha nada: é o que se usa na passada da sombra.
let recorte = null;
function pinta(c, cor) { c.fillStyle = c.strokeStyle = cor; }
function ret(c, x, y, w, h) { c.fillRect(x, y, w, h); }
function forma(c, p) { c.beginPath(); p.forEach(function (q) { c.lineTo(q[0], q[1]); }); c.closePath(); c.fill(); }
function oval(c, x, y, rx, ry, g) { c.beginPath(); c.ellipse(x, y, rx, ry, g || 0, 0, 7); c.fill(); }
function traco(c, l, p) { c.lineWidth = l; c.beginPath(); p.forEach(function (q) { c.lineTo(q[0], q[1]); }); c.stroke(); }
function vaza(c, desenho) { if (!recorte) return; c.save(); pinta(c, recorte); desenho(); c.restore(); }
function estrela(c, x, y, r) { forma(c, [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { let q = i % 2 ? r * 0.4 : r; return [x + Math.cos(i * 0.785) * q, y + Math.sin(i * 0.785) * q]; })); }
function mistura(a, b, u) { return a + (b - a) * u; }
function suave(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function dados(s) { return function () { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function bloco(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
function em(c, x, y, espelho, desenho) { c.save(); c.translate(x, y); if (espelho) c.scale(-1, 1); desenho(); c.restore(); }
function furo(c, desenho) { c.save(); c.globalCompositeOperation = "destination-out"; desenho(); c.restore(); }      // apaga a tinta de verdade: só numa folha à parte, nunca direto na tela
