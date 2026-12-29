// CENÁRIO DE OBRA: tábua, escada e corda do Goat Engineer, nos dois estilos. Precisa de base.js; os de pixel, de pixel.js.
// As mesmas medidas valem para os dois: a tábua tem 8 de espessura e os degraus ficam a cada 9,5, que é onde a cabra põe as mãos.
function tabuaLCD(c, p) {                 // p: { x0, x1, y0, y1 }; inclinada se y0 e y1 forem diferentes
  let n = p.x1 - p.x0, g = (p.y1 - p.y0) / n; c.save(); c.translate(p.x0, p.y0); c.rotate(Math.atan(g)); let d = Math.hypot(n, p.y1 - p.y0); ret(c, 0, 0, d, 8.5);
  vaza(c, function () { for (let x = 46; x < d - 14; x += 46) ret(c, x, 0, 1.6, 8.5); for (let x = 6, k = 0; x < d - 14; x += 23, k++) ret(c, x + 3, k % 2 ? 3 : 5, 11, 1.3); }); c.restore();      // emendas e veios
}
function escadaLCD(c, x, y0, y1) { let topo = y0 - 14; [-9, 9].forEach(function (d) { vaza(c, function () { ret(c, x + d - 3, topo, 6, y1 - topo); }); ret(c, x + d - 1.6, topo, 3.2, y1 - topo); }); for (let y = y0 - 7; y < y1 - 2; y += 9.5) ret(c, x - 9, y, 18, 2.6); }
function cordaLCD(c, k, t) {              // as setas correm no sentido em que ela leva. k: { x, y0, y1, dir }; t: o tempo em quadros
  let anda = (t * 0.9 * k.dir % 20 + 20) % 20; traco(c, 2, [[k.x, k.y0], [k.x, k.y1 - 2]]); oval(c, k.x, k.y0 + 1, 5, 5); vaza(c, function () { oval(c, k.x, k.y0 + 1, 2, 2); });
  for (let y = k.y0 + 6 + anda; y < k.y1 - 6; y += 20) { let s = k.dir * 5; forma(c, [[k.x - 6, y], [k.x, y + s], [k.x + 6, y], [k.x + 6, y + s * 0.5], [k.x, y + s * 1.6], [k.x - 6, y + s * 0.5]]); }
}
function tabuaPixel(c, p) {               // nas rampas, a tábua vira uma escadinha de blocos
  let n = p.x1 - p.x0, g = (p.y1 - p.y0) / n;
  for (let x = 0; x < n; x += 8) { let y = p.y0 + g * (x + 4), w = Math.min(8, n - x); px(c, p.x0 + x, y, w, 8, CORES.tabua); if (x % 32 === 24) px(c, p.x0 + x + 6, y, 2, 8, "#000000"); if (x % 32 === 8) px(c, p.x0 + x, y + 4, 6, 2, "#000000"); }
}
function escadaPixel(c, x, y0, y1) { let topo = y0 - 14; for (let y = y0 - 8; y < y1 - 2; y += 9.5) px(c, x - 8, y, 16, 4, CORES.escada); [-12, 8].forEach(function (d) { px(c, x + d, topo, 4, y1 - topo, CORES.escada); }); }
function cordaPixel(c, k, t) {            // verde sobe, rosa desce
  let anda = (t * 0.9 * k.dir % 20 + 20) % 20, cor = k.dir < 0 ? CORES.sobe : CORES.desce; for (let y = k.y0 + 4; y < k.y1; y += 4) px(c, k.x - 1 + (((y - k.y0) / 4 | 0) % 2 ? 2 : -2), y, 2, 4, cor);
  for (let y = k.y0 + anda; y < k.y1 - 6; y += 20) for (let i = 0; i < 3; i++) px(c, k.x - 6 + i * 2, y + (k.dir < 0 ? 4 - i * 2 : i * 2), 14 - i * 4, 2, cor); px(c, k.x - 5, k.y0 - 2, 10, 6, CORES.ouro);
}
