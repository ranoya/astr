// ALTO CONTRASTE VETORIAL SOFT, parte 2: cenário e coisas de usar. Precisa de vetorial.js.
// Num jogo de outro tema, troque os desenhos e mantenha a construção: planos chapados de luz e sombra, silhuetas pretas e coisas rosa.
(function () {
const { Q, mistura, macio, PRETO, VERMELHO, rosa, grad, poli, bola, linha, tracado, pintura, por, PARALAXE, tingir } = VETORIAL;
// ---- fundo: cada figura é feita de polígonos chapados; o desfoque entra depois, em pintura() ----
function esfinge(x, w, h) {               // cubista: planos chapados de luz e sombra, como no fundo original
  let manto = [-150, -h, 150, -h, 262, -h + 90, 390, -90, 330, 0, -330, 0, -390, -90, -262, -h + 90];
  poli(x, "#6b3a1c", manto.map(function (v, i) { return i % 2 ? v : v - 26; })); poli(x, "#dba233", manto); x.save(); x.beginPath(); for (let i = 0; i < manto.length; i += 2) x.lineTo(manto[i], manto[i + 1]); x.clip();
  for (let y = -h + 40; y < 0; y += 52) { x.fillStyle = "#b8501c"; x.fillRect(-400, y, 800, 12); x.fillStyle = "#a07a24"; x.fillRect(-400, y + 12, 800, 5); } poli(x, "rgba(120,92,20,0.55)", [-150, -h, -60, -h, -150, -h * 0.5, -120, 0, -250, 0, -230, -h * 0.5]); poli(x, "rgba(255,206,110,0.5)", [170, -h, 262, -h, 330, 0, 236, 0]); x.restore();
  let t = -h + 120; poli(x, "#c98a2c", [-158, t, 158, t, 176, t + 190, 120, t + 390, 40, t + 450, -40, t + 450, -120, t + 390, -176, t + 190]); poli(x, "#b5701f", [-158, t, -20, t, -40, t + 450, -120, t + 390, -176, t + 190]); poli(x, "#f0bf5e", [112, t, 158, t, 176, t + 190, 120, t + 390, 84, t + 420, 128, t + 190]);
  poli(x, "#7a2410", [-46, t + 40, 46, t + 40, 26, t + 100, 34, t + 210, 62, t + 262, -62, t + 262, -34, t + 210, -26, t + 100]); poli(x, "#a63a18", [-46, t + 40, 8, t + 40, 4, t + 262, -62, t + 262, -34, t + 210, -26, t + 100]);
  [-1, 1].forEach(function (l) { poli(x, "#5e2c0e", [l * 34, t + 92, l * 96, t + 74, l * 160, t + 104, l * 160, t + 116, l * 96, t + 94, l * 36, t + 108]); poli(x, "#4a2208", [l * 40, t + 146, l * 92, t + 120, l * 146, t + 150, l * 92, t + 168]); poli(x, "#f7d98a", [l * 70, t + 144, l * 92, t + 134, l * 112, t + 148, l * 92, t + 156]); });
  poli(x, "#7a200e", [-68, t + 334, -34, t + 310, -9, t + 306, 0, t + 311, 9, t + 306, 34, t + 310, 68, t + 334, 40, t + 328, -40, t + 328]); poli(x, "#4e1206", [-68, t + 334, -40, t + 327, 40, t + 327, 68, t + 334, 38, t + 333, -38, t + 333]); poli(x, "#8a2812", [-42, t + 333, 42, t + 333, 27, t + 349, -27, t + 349]);      // boca fechada, com os cantos para baixo
  poli(x, "#a0561c", [-60, t + 446, 60, t + 446, 120, 0, -120, 0]); poli(x, "#8a2812", [-34, t + 446, 34, t + 446, 44, 0, -44, 0]); poli(x, "#7a2410", [-24, -h - 14, 24, -h - 14, 34, t + 20, -34, t + 20]);
}
function lotus(x, y, w, cor) { x.strokeStyle = cor; x.lineWidth = 8; for (let i = 0; i < 4; i++) { let k = 1 - i * 0.24; x.beginPath(); x.moveTo(-w * 0.5 * k, y); x.quadraticCurveTo(-w * 0.42 * k, y - 100 * k, 0, y - 150 * k); x.quadraticCurveTo(w * 0.42 * k, y - 100 * k, w * 0.5 * k, y); x.stroke(); } }
function colunaClara(x, w, h) { x.fillStyle = grad(x, -w / 2, 0, w / 2, 0, ["#a87b58", "#94694a", "#7e5a42"]); x.beginPath(); x.moveTo(-w * 0.4, -h); x.lineTo(w * 0.4, -h); x.lineTo(w * 0.5, -60); x.quadraticCurveTo(w * 0.5, -20, w * 0.3, -14); x.lineTo(-w * 0.3, -14); x.quadraticCurveTo(-w * 0.5, -20, -w * 0.5, -60); x.closePath(); x.fill(); x.save(); x.clip(); lotus(x, -20, w, "#6d4a34"); [-0.24, 0, 0.24].forEach(function (k) { x.fillStyle = "#7a553c"; x.fillRect(k * w - 1.5, -h, 3, h * 0.7); bola(x, k * w, -h * 0.3 + 6, 7, "#6d4a34"); }); x.restore(); poli(x, "#8d7866", [-w * 0.36, 0, w * 0.36, 0, w * 0.44, -14, -w * 0.44, -14]); }
function colunaEscura(x, w, h, tipo) {
  let topo = tipo === 2 ? -h * 0.62 : -h; x.fillStyle = grad(x, -w / 2, 0, w / 2, 0, ["#4f2a14", "#5e341a", "#54301a", "#472510"]); let c = [-w * 0.42, topo, w * 0.42, topo, w * 0.5, 0, -w * 0.5, 0]; x.beginPath(); x.moveTo(c[0], c[1]); x.lineTo(c[2], c[3]); x.lineTo(c[4], c[5]); x.lineTo(c[6], c[7]); x.closePath(); x.fill(); x.save(); x.clip();
  if (tipo === 1) { for (let y = -h; y < 0; y += 92) poli(x, y > -h * 0.55 ? "rgba(74,34,14,0.0)" : "#4a220e", [-w, y + 60, w, y - 20, w, y + 14, -w, y + 96]); } else for (let i = -3; i <= 3; i++) { x.fillStyle = "#4a240f"; x.fillRect(i * w * 0.13 - 3, topo, 6, h * 0.5); bola(x, i * w * 0.13, topo + h * 0.5, 9, "#4a240f"); }
  lotus(x, 0, w * 1.05, "#4a220e"); lotus(x, -170, w, "#4a220e"); x.restore();
  if (tipo === 2) { x.fillStyle = "#421a06"; x.beginPath(); x.ellipse(0, topo, w * 0.42, 34, 0.03, 0, 7); x.fill(); poli(x, "#421a06", [20, topo, 70, topo + 10, 48, topo + 120, 56, topo + 260, 26, topo + 150]); }
}
function rochas(x, w, h, cor, luz, semente) { let p = [-w / 2, 0], n = 7; for (let i = 0; i <= n; i++) { let k = Math.sin(i * 2.3 + semente) * 0.5 + 0.5; p.push(-w / 2 + w * i / n, -h * (0.35 + 0.62 * k), -w / 2 + w * (i + 0.42) / n, -h * (0.3 + 0.6 * k)); } p.push(w / 2, 0); poli(x, cor, p); for (let i = 1; i < n; i++) poli(x, luz, [p[i * 4 + 2], p[i * 4 + 3], p[i * 4 + 4], p[i * 4 + 5], -w / 2 + w * (i + 0.3) / n, 0, -w / 2 + w * (i - 0.15) / n, -h * 0.12]); }
function fundoDentro(ctx, cenas, tinta) {
  let L = Q.vista.w / 2, H = Q.vista.h / 2, f = PARALAXE.longe, X = function (x, k) { return (x - Q.cam.x) * k; }, Y = function (y, k) { return (y - Q.cam.y) * k; };
  ctx.fillStyle = grad(ctx, 0, -H, 0, H, ["#d99a48", "#e8b45c", "#f3d67a", "#f7dc62"]); ctx.fillRect(-L - 1, -H - 1, L * 2 + 2, H * 2 + 2); let y = Y(0, f) + 175; ctx.fillStyle = "#f2d05c"; ctx.fillRect(-L, y - 60, L * 2, H * 2);
  [[-600, 330], [900, 250], [3400, 300], [5200, 260], [7400, 320], [9300, 250]].forEach(function (p) { let x = X(p[0], f); poli(ctx, "#5a4a40", [x - p[1] * 1.5, y, x, y - p[1], x + 20, y]); poli(ctx, "#4b4039", [x, y - p[1], x + p[1] * 1.5, y, x + 20, y]); });
  let e = pintura("esfinge", 860, 760, 3, esfinge); (cenas || [1750, 7600]).forEach(function (q) { por(ctx, e, X(q, f), y + 130, Math.max(0.9, Q.vista.h / 640)); }); let fd = PARALAXE.fundo, base = Y(20, fd) + 90, viga = Y(-300, fd) + 8;
  ctx.fillStyle = "#6b4830"; ctx.fillRect(-L - 1, -H - 1, L * 2 + 2, viga + H); let i0 = Math.floor((Q.cam.x - L / fd) / 640) - 1, i1 = Math.ceil((Q.cam.x + L / fd) / 640) + 1; for (let i = i0; i < i1; i++) { let x = X(i * 640, fd); poli(ctx, "#5a3820", [x + 60, -H, x + 330, -H, x + 290, viga, x + 96, viga]); } ctx.fillStyle = "rgba(60,30,12,0.5)"; ctx.fillRect(-L, viga, L * 2, 5);
  let c = pintura("clara", 124, 760, 1.2, colunaClara); for (let i = i0; i < i1; i++) por(ctx, c, X(i * 640 + 30, fd), base); if (tinta) tingir(ctx, tinta);
}
function fundoFora(ctx, cenas, tinta) {
  let L = Q.vista.w / 2, H = Q.vista.h / 2, X = function (x, k) { return (x - Q.cam.x) * k; }, Y = function (y, k) { return (y - Q.cam.y) * k; }, y0 = Y(0, PARALAXE.longe) + 170; ctx.fillStyle = grad(ctx, 0, y0 - 720, 0, y0, ["#d8330c", "#f4581c", "#ff9a26", "#ffe233", "#fff04a"]); ctx.fillRect(-L - 1, -H - 1, L * 2 + 2, H * 2 + 2);
  (cenas || [1150, 5600]).forEach(function (q) { let x = X(q, PARALAXE.longe), a = 560; poli(ctx, "#fdb924", [x, y0 - a, x + 560, y0 + 80, x - 170, y0 + 80]); poli(ctx, "#a5341a", [x, y0 - a, x - 170, y0 + 80, x - 560, y0 + 80]); });
  let r1 = pintura("rocha1", 900, 300, 2, function (c, w, h) { rochas(c, w, h, "#8a5844", "#7a4a38", 1.4); }), r2 = pintura("rocha2", 820, 330, 1, function (c, w, h) { rochas(c, w, h, "#6e4230", "#5e2c18", 4.1); }), y1 = Y(0, PARALAXE.meio) + 160, y2 = Y(0, PARALAXE.fundo) + 60;
  let i0 = Math.floor(Q.cam.x / 1500) - 2; for (let i = i0; i < i0 + 6; i++) { por(ctx, r1, X(i * 1500 + 200, PARALAXE.meio), y1, 1.1); por(ctx, r2, X(i * 1250 - 120, PARALAXE.fundo), y2); } ctx.fillStyle = "#6e4230"; ctx.fillRect(-L, y2 - 20, L * 2, H * 2); if (tinta) tingir(ctx, tinta);
}
function planoDaFrente(ctx, colunas, y) {      // colunas desfocadas que atrapalham a visão de passagem. colunas: [[x, tipo 0 a 2]]
  let w = Math.min(210, Q.vista.w * 0.27), k = w / 210; colunas.forEach(function (p) { let q = pintura("escura" + p[1], 210, 1300, 5, function (x, w, h) { colunaEscura(x, w, h, p[1]); }); por(ctx, { c: q.c, w: q.w * k, h: q.h, m: q.m }, (p[0] - Q.cam.x) * PARALAXE.frente, ((y || 150) - Q.cam.y) * PARALAXE.frente * 0.72 + 330, 1); });
}
// ---- frisos: gente, bichos e barcos em vermelho escuro sobre o preto ----
let VERMELHO_DA_FIGURA = null;             // a abertura usa as mesmas figuras em outras cores
function figura(x, X, tipo) {
  x.save(); x.translate(X, 0); let c = VERMELHO_DA_FIGURA || VERMELHO; x.strokeStyle = x.fillStyle = c; x.lineCap = "round"; x.lineJoin = "round"; let corpo = function (y) { poli(x, c, [-12, y - 44, 12, y - 44, 5, y - 24, 9, y - 12, -8, y - 12, -5, y - 24]); poli(x, c, [-3, y - 44, -4, y - 60, 4, y - 60, 5, y - 55, 8, y - 53, 5, y - 51, 4, y - 48, 2, y - 44]); poli(x, c, [-4, y - 60, 4, y - 61, 2, y - 57, -4, y - 42, -8, y - 44]); }, andando = function () { linha(x, [-3, -14, -10, -1, -5, -1], 5); linha(x, [4, -14, 10, -1, 15, -1], 5); };
  if (tipo === 0) { corpo(0); andando(); linha(x, [11, -42, 20, -30, 19, -40], 3); linha(x, [20, -66, 20, 0], 2); }
  if (tipo === 1) { corpo(0); poli(x, c, [-7, -26, 7, -26, 10, 0, -9, 0]); linha(x, [11, -42, 18, -34, 24, -44], 3); poli(x, c, [20, -48, 30, -48, 27, -58, 23, -58]); }
  if (tipo === 2) { corpo(8); linha(x, [-4, -6, -14, -1, -20, -1], 6); linha(x, [4, -6, 14, -16, 15, -1], 5); linha(x, [11, -34, 26, -34], 3); x.lineWidth = 2; x.beginPath(); x.arc(20, -34, 17, -1.2, 1.2); x.stroke(); }
  if (tipo === 3) { poli(x, c, [-22, -30, 14, -30, 18, -18, -20, -16]); [[-18, -20], [-12, -8], [10, 14], [16, 22]].forEach(function (p) { linha(x, [p[0], -20, p[1], -1], 3.4); }); linha(x, [14, -27, 24, -42], 6); poli(x, c, [20, -46, 28, -46, 36, -37, 26, -37]); linha(x, [22, -46, 12, -56, 4, -52], 2.4); linha(x, [-22, -28, -28, -34], 2.4); }
  if (tipo === 4) { x.lineWidth = 6; x.beginPath(); x.moveTo(-42, -22); x.quadraticCurveTo(0, 10, 42, -22); x.stroke(); linha(x, [-42, -22, -46, -34], 4); linha(x, [42, -22, 48, -36], 4); linha(x, [0, -8, 0, -60], 2.4); poli(x, c, [3, -58, 32, -26, 3, -22]); linha(x, [-18, -10, -18, -26], 5); bola(x, -18, -31, 4, c); linha(x, [-30, -14, -30, -28], 5); bola(x, -30, -33, 4, c); }
  if (tipo === 5) { corpo(6); poli(x, c, [-10, -8, 14, -8, 16, -2, -10, -2]); linha(x, [14, -5, 15, 0], 5); linha(x, [-14, -26, -14, 0], 3); linha(x, [-14, -6, 10, -6], 3); linha(x, [11, -36, 22, -28], 3); poli(x, c, [20, -28, 34, -28, 31, -4, 23, -4]); }
  if (tipo === 6) { linha(x, [-10, -1, -2, -1, -2, -22], 3); linha(x, [4, -1, 10, -1, 4, -22], 3); poli(x, c, [-18, -22, -6, -36, 10, -34, 8, -22, -4, -18]); linha(x, [8, -33, 12, -46, 8, -54], 4); bola(x, 8, -56, 5, c); linha(x, [11, -56, 26, -46], 2.6); }
  if (tipo === 7) { x.lineWidth = 5; x.beginPath(); x.moveTo(0, -34); x.bezierCurveTo(-18, -48, -12, -64, 0, -64); x.bezierCurveTo(12, -64, 18, -48, 0, -34); x.lineTo(0, -2); x.moveTo(-14, -31); x.lineTo(14, -31); x.stroke(); }
  x.restore();
}
function friso() { return pintura("friso", 760, 110, 0, function (x, w) { x.strokeStyle = VERMELHO; x.lineWidth = 3; for (let i = -w / 2; i < w / 2 - 2; i += 20) { x.beginPath(); x.moveTo(i, -96); x.lineTo(i + 16, -96); x.lineTo(i + 16, -106); x.lineTo(i + 6, -106); x.lineTo(i + 6, -101); x.moveTo(i, -96); x.lineTo(i, -108); x.stroke(); } x.fillStyle = VERMELHO; x.fillRect(-w / 2, -88, w, 1.4); [0, 1, 7, 3, 2, 5, 6, 4, 1, 2].forEach(function (t, i) { x.save(); x.translate(0, -8); figura(x, -w / 2 + 38 + i * 76, t); x.restore(); }); }); }
function faixaDeFriso(ctx, x1, x2, y) { let p = friso(), i = Math.floor((Math.max(x1, Q.cam.x - Q.vista.w / 2) - x1) / 760), x; ctx.save(); ctx.beginPath(); ctx.rect(x1, y - 200, x2 - x1, 400); ctx.clip(); for (x = x1 + i * 760; x < Math.min(x2, Q.cam.x + Q.vista.w / 2); x += 760) ctx.drawImage(p.c, x, y); ctx.restore(); }
function chao(ctx, x1, x2, base) {        // o chão preto com o friso; embaixo, o alicerce vermelho
  ctx.fillStyle = PRETO; ctx.fillRect(x1, 0, x2 - x1, 138); faixaDeFriso(ctx, x1, x2, 22); ctx.fillStyle = VERMELHO; ctx.fillRect(x1, 138, x2 - x1, 34); ctx.fillStyle = "#330702"; ctx.fillRect(x1, 170, x2 - x1, Math.max(0, (base || 400) - 168));
}
// ---- silhuetas pretas ----
const ENFEITES = {
  // traçados sobre as capturas do protótipo; os números são os pontos da imagem ampliada
  orbe: function (c) { tracado(c, 0.128, 233, 415, "M98 415V342H151V302H218V268H250V302H311V342H343L411 415Z"); bola(c, 0, -31, 12.4, PRETO); },
  estatua: function (c) { tracado(c, 0.22, 228, 569, "M195 466L210 345Q210 280 178 230L138 214L215 75Q225 60 243 62L283 90L289 142H274L269 180Q298 230 288 310Q283 380 261 446L277 464H270V478H281V504H320V530H356V571H100V530H137V504H181V478H197V466Z"); },
  busto: function (c) { tracado(c, 0.2, 40, 515, "M30 405H100L255 352Q268 330 266 300Q266 270 253 255L210 230Q255 70 310 66Q350 66 356 135L384 175L361 177V195H349L341 243H376V279H337V320Q337 405 260 411H213L246 515H402L334 592L30 690Z"); },
  falcao: function (c) { tracado(c, -0.3, 358, 352, "M32 250L68 165Q128 118 188 160L178 186L318 32L364 48V227L290 207L257 233L353 322Q320 345 280 348V352H313V360H334V372H364V592L141 416V373H179V361H201V352H238V348Q180 335 148 270Q140 235 110 232L68 245V237Z"); },
  globo: function (c) { tracado(c, 0.085, 0, 448, "M-20 420H248V432H299V450L437 448L183 582L-20 620ZM47 378H213V405H171V424H101V405H47Z"); bola(c, 12.6, -19, 13.4, PRETO); },
  vaso: function (c) { poli(c, PRETO, [-26, 0, 26, 0, 20, -8, -20, -8]); c.beginPath(); c.moveTo(-12, -8); c.bezierCurveTo(-46, -50, -30, -84, -14, -92); c.lineTo(-20, -102); c.lineTo(20, -102); c.lineTo(14, -92); c.bezierCurveTo(30, -84, 46, -50, 12, -8); c.fill(); },
  cabos: function (c) { c.strokeStyle = PRETO; [0, 14, 28].forEach(function (i) { c.lineWidth = 1.5; c.beginPath(); c.moveTo(-560, -420); c.quadraticCurveTo(-200, -40 - i, 0, -i); c.stroke(); }); }
};
function piso(ctx, x1, x2, y) { let i = Math.min(28, (x2 - x1) / 5); poli(ctx, PRETO, [x1, y, x2, y, x2 - i, y + 18, x1 + i, y + 18]); }      // a prateleira, chanfrada embaixo
function pilastra(ctx, x, w, topo, base) { ctx.fillStyle = PRETO; ctx.fillRect(x, topo - 2, w, base - topo + 3); for (let i = 0; i < 4; i++) { let d = (4 - i) * 10; ctx.fillRect(x - d, topo - 2, w + d * 2, (i + 1) * 13); } }      // diante dela, só se veem os olhos de quem passa
function sustento(ctx, x, y, base) {      // a coluna fina, de capitel em degraus, que segura uma prateleira
  let b = (base || 0) + 4, t = y + 14, l = 6 + (b - t) * 0.022; poli(ctx, PRETO, [x - 24, t, x + 24, t, x + 24, t + 6, x + 17, t + 6, x + 17, t + 12, x + 10, t + 12, x + 10, t + 18, x + 5.5, t + 18, x + l, b, x - l, b, x - 5.5, t + 18, x - 10, t + 18, x - 10, t + 12, x - 17, t + 12, x - 17, t + 6, x - 24, t + 6]);
}
function escadaria(ctx, e) {
  let n = Math.round(Math.abs(e.yt - e.yb) / 10), dx = (e.xt - e.xb) / n, dy = (e.yt - e.yb) / n; ctx.fillStyle = PRETO; ctx.beginPath(); ctx.moveTo(e.xb, e.yb + 4); for (let i = 0; i < n; i++) { ctx.lineTo(e.xb + dx * i, e.yb + dy * (i + 0.5)); ctx.lineTo(e.xb + dx * (i + 1), e.yb + dy * (i + 0.5)); } ctx.lineTo(e.xt, e.yt); ctx.lineTo(e.xt + e.lado * 46, e.yt); ctx.lineTo(e.xt + e.lado * 26, e.yt + 18); ctx.lineTo(e.xb + e.lado * 46, e.yb + 4); ctx.closePath(); ctx.fill();
}
// ---- ferro art nouveau: o único lugar em que o estilo usa linhas finas ----
function roda(ctx, x, y, r, a) { ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 7); ctx.stroke(); bola(ctx, x, y, r * 0.3, PRETO); linha(ctx, [x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r], 1.2); }
function trelica(ctx, x, y, w) { ctx.strokeStyle = PRETO; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.moveTo(x, y + 12); ctx.lineTo(x + w, y + 12); for (let i = 0; i < w - 20; i += 40) { ctx.moveTo(x + i, y + 12); ctx.lineTo(x + i + 20, y); ctx.lineTo(x + i + 40, y + 12); } ctx.stroke(); [0, w].forEach(function (p, k) { let s = k ? -1 : 1; roda(ctx, x + p + s * 14, y + 4, 9, 0); roda(ctx, x + p + s * 30, y - 2, 6, 0); roda(ctx, x + p + s * 29, y + 15, 5, 0); }); for (let i = 170; i < w - 60; i += 170) roda(ctx, x + i, y + 6, 6, 0); }
function painelNouveau(ctx, x, y, w, h) {      // um módulo de ferro: círculo grande, diagonais e quatro volutas
  ctx.lineWidth = 1.4; ctx.strokeRect(x, y, w, h); let cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) / 2; ctx.beginPath(); [1, 0.88, 0.34].forEach(function (k) { ctx.moveTo(cx + r * k, cy); ctx.arc(cx, cy, r * k, 0, 7); }); ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); ctx.moveTo(x + w, y); ctx.lineTo(x, y + h); ctx.moveTo(x, cy); ctx.lineTo(x + w, cy); [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (q) { let px = x + q[0] * w + (q[0] ? -9 : 9), py = y + q[1] * h + (q[1] ? -9 : 9); ctx.moveTo(px + 8, py); ctx.arc(px, py, 8, 0, 7); ctx.moveTo(px + 3, py); ctx.arc(px, py, 3, 0, 7); }); ctx.stroke();
}
// ---- parede e porta de pedra ----
const PORTA = "#6e1a0a";
function paredeVermelha(ctx, p) {      // cor chapada, sem contorno
  let x = p[0], w = p[1], b = p[3]; ctx.fillStyle = VERMELHO; ctx.fillRect(x, p[2], w, b - p[2]); if (w >= 100) return;
  for (let i = 0; i < 3; i++) ctx.fillRect(x - 6 - i * 6, b - (i + 1) * 9, w + 12 + i * 12, 9.5);
}
function porta(ctx, p) {                  // uma laje de pedra que gira sobre o próprio eixo. Fechada, vemos a quina; aberta, a face, em trapézio
  let an = p.a * Math.PI / 2, cx = p.x + p.w / 2 + (p.move ? Math.sin(Q.tempo * 1.7) * 0.5 : 0), T = p.w * Math.cos(an), L = 96 * Math.sin(an), e = -(T + L) / 2, m = e + L, d = m + T, k = 0.76, b = p.base, t = p.topo, cor = p.aberta ? "#fff" : rosa();
  let plano = function (x0, x1, c) { poli(ctx, c, [cx + x0, b, cx + x1, b, cx + x1 * k, t, cx + x0 * k, t]); }; poli(ctx, "#1c0402", [p.x, b, p.x + p.w, b, p.x + p.w, t, p.x, t]); if (T > 0.5) plano(m, d, "#58140a"); if (L > 0.5) plano(e, m, p.a < 0.6 ? PORTA : "rgb(" + Math.round(mistura(110, 72, (p.a - 0.6) / 0.4)) + "," + Math.round(mistura(26, 15, (p.a - 0.6) / 0.4)) + "," + Math.round(mistura(10, 6, (p.a - 0.6) / 0.4)) + ")");      // aberta, fica na sombra
  let icone = function (x, larg, a) { if (larg < 0.08) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(cx + x * 0.88, b - 58); ctx.scale(larg, 1); if (p.chave) desenhoDeChave(ctx, 0, 0, 0.9, cor); else { ctx.fillStyle = cor; ctx.fillRect(-13, 6, 26, 5); poli(ctx, cor, [-7, -8, 7, -8, 0, 1]); } ctx.restore(); }; icone((m + d) / 2, Math.cos(an), 1); icone((e + m) / 2, Math.sin(an), 1 - 0.8 * p.a);
}
// ---- coisas de usar: rosa enquanto esperam, brancas quando ativas ----
function seta(ctx, x, y) { ctx.fillStyle = rosa(); ctx.beginPath(); ctx.moveTo(x - 38, y - 92); ctx.lineTo(x + 8, y - 92); ctx.lineTo(x + 8, y - 107); ctx.lineTo(x + 36, y - 58); ctx.lineTo(x + 8, y - 9); ctx.lineTo(x + 8, y - 24); ctx.lineTo(x - 38, y - 24); ctx.fill(); }
function desenhoDeChave(ctx, x, y, k, cor) {      // argola, haste e dois dentes; em pé, o centro no (x, y)
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(0, -11, 10, 0, 7); ctx.moveTo(4.6, -11); ctx.arc(0, -11, 4.6, 0, 7, true); ctx.fill("evenodd"); ctx.fillRect(-2.6, -2.5, 5.2, 25); ctx.fillRect(2, 10, 7.5, 4.6); ctx.fillRect(2, 17.6, 6, 4.8); ctx.restore();
}
function placa(ctx, p) {                  // a pedra que afunda. p: { x, y, w, on, desce de 0 a 1 }
  let y = p.y - 6 + p.desce * 5, w = p.w / 2, cor = p.on ? "#fff" : rosa(); poli(ctx, PRETO, [p.x - w - 7, p.y + 1, p.x + w + 7, p.y + 1, p.x + w + 2, p.y - 3, p.x - w - 2, p.y - 3]); poli(ctx, cor, [p.x - w, p.y, p.x + w, p.y, p.x + w - 4, y, p.x - w + 4, y]); poli(ctx, p.on ? "#fff" : "#a8687c", [p.x - 6, p.y + 8, p.x + 6, p.y + 8, p.x, p.y + 15]);
}
function alcapao(ctx, o) {                // duas folhas de pedra que giram para baixo; os cravos rosa mostram onde o piso cede
  let w = (o.x2 - o.x1) / 2, an = macio(o.a) * 1.42, e = o.y === 0 ? 16 : 18, cor = o.a > 0.05 ? "#fff" : rosa(); [-1, 1].forEach(function (l) { ctx.save(); ctx.translate(l < 0 ? o.x1 : o.x2, o.y); ctx.scale(-l, 1); ctx.rotate(an); ctx.fillStyle = PRETO; ctx.fillRect(-1, 0, w + 0.6, e); ctx.fillStyle = cor; ctx.fillRect(w - 13, 5, 8, 3.4); ctx.fillRect(7, 5, 3.4, 3.4); ctx.restore(); });
}
const CORES_DAS_JOIAS = [["#c9fff4", "#45d6c8", "#1f9f98", "#0f6a6c"], ["#ffd0c4", "#f04a4a", "#b81a34", "#740c26"], ["#fff3c0", "#ffcf3a", "#d99614", "#94600a"], ["#e4d4ff", "#9a6cf0", "#6436bc", "#3c1c80"], ["#d4ecff", "#4c9cf4", "#2060c0", "#123a84"]];
function desenhoDeJoia(ctx, x, y, k, i, luz) {
  let c = CORES_DAS_JOIAS[i % 5], f = function (p, cor) { poli(ctx, cor, p); }; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); f([-13, -4, -7, -12, 7, -12, 13, -4, 0, 14], c[1]); f([-13, -4, -7, -12, -4, -4], c[0]); f([-7, -12, 7, -12, 4, -4, -4, -4], luz ? "#fff" : c[0]); f([7, -12, 13, -4, 4, -4], c[1]); f([-13, -4, -4, -4, 0, 14], c[2]); f([-4, -4, 4, -4, 0, 14], c[1]); f([4, -4, 13, -4, 0, 14], c[3]); ctx.restore();
}
function joia(ctx, j) { let k = j.grande ? 2.3 : 1, y = j.y - (j.grande ? 52 : 30) + Math.sin(Q.tempo * 0.045 + j.n) * 3; if (!j.pega) desenhoDeJoia(ctx, j.x, y, k, j.cor, (Q.tempo + j.n * 40) % 130 < 9); else if (j.pega < 26) { let q = j.pega / 26; for (let i = 0; i < 8; i++) { let a = i * 0.785 + 0.3, d = 34 * macio(q) * k; poli(ctx, CORES_DAS_JOIAS[j.cor % 5][i % 3], [j.x + Math.cos(a) * d - 3 * (1 - q), y + Math.sin(a) * d, j.x + Math.cos(a) * d, y + Math.sin(a) * d - 5 * (1 - q), j.x + Math.cos(a) * d + 3 * (1 - q), y + Math.sin(a) * d, j.x + Math.cos(a) * d, y + Math.sin(a) * d + 5 * (1 - q)]); } } }
function desenhoDeAnkh(ctx, x, y, k, cor) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(-2.6, -1); ctx.bezierCurveTo(-15, -11, -12, -25, 0, -25); ctx.bezierCurveTo(12, -25, 15, -11, 2.6, -1); ctx.closePath(); ctx.moveTo(0, -5.4); ctx.bezierCurveTo(8, -12, 7, -19.6, 0, -19.6); ctx.bezierCurveTo(-7, -19.6, -8, -12, 0, -5.4); ctx.closePath(); ctx.fill("evenodd"); poli(ctx, cor, [-2.4, -2, 2.4, -2, 4.4, 24, -4.4, 24]); poli(ctx, cor, [-14, -3.6, 0, -1.6, 14, -3.6, 14, 4, 0, 2, -14, 4]); ctx.restore();
}
Object.assign(VETORIAL, { esfinge, lotus, colunaClara, colunaEscura, rochas, fundoDentro, fundoFora, planoDaFrente, figuraDoFriso: figura, friso, faixaDeFriso, chao, ENFEITES, piso, pilastra, sustento, escadaria, roda, trelica, painelNouveau, paredeVermelha, porta, seta, desenhoDeChave, placa, alcapao, CORES_DAS_JOIAS, desenhoDeJoia, joia, desenhoDeAnkh });
})();
