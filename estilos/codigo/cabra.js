// A CABRA ENGENHEIRA: a personagem do Goat Engineer, pronta para outros jogos, em LCD (cabra) e em pixel art (cabraPixel).
// Precisa de base.js, movimento.js e plataforma.js; em pixel art, também de pixel.js.
// h vem de nascer(x, y). A cada quadro: h.relogio = tempo; passo(h, teclas, tempo, andares); se devolver "pousou", h.pouso = 11; animar(h).
// No LCD: vivo(ctx, tema, function (c) { cabra(c, h); }). Em pixel art: cabraPixel(ctx, h).
const PERNA = 7, BRACO = 7.8;           // o tamanho de cada osso (coxa e canela; braço e antebraço)
function poseDe(h) {
  let r = Math.sin(h.tempo * 0.055), v, parada = pose([-0.6, -12.3 + r * 0.25], [0.4, -21.4 + r * 0.6], [2, -28 + r * 0.8], [3.8, -11.5 + r * 0.5], [-3.2, -11.5 + r * 0.5], [2.8, 0], [-3, 0]);
  if (h.modo === "tomba") { let s = Math.sin(h.tempo * 0.35), k = h.parada ? 0.25 : 1; return pose([0, -11], [0, -20], [1.5 + s * k, -27], [9, -23 - s * 5 * k], [-8, -22 + s * 5 * k], [6 + s * 2 * k, -1], [-5 + s * 3 * k, -2.5]); }
  if (h.modo === "escada") {              // de costas; as duas mãos e os dois cascos alternados, nos degraus
    let e = h.em, m1 = apoio(h.y, e.y0, 9.5, 0, -35.5), m2 = apoio(h.y, e.y0, 9.5, 0.5, -35.5), g = (m1 - m2) * 0.13; return pose([g, -12.5], [-g * 0.6, -21.6], [-g * 0.3, -28.6], [6.2, m1], [-6.2, m2], [4.6, m2 + 28.5], [-4.6, m1 + 28.5]);
  }
  if (h.modo === "corda") {               // de costas, abraçada na corda: as mãos se alternam no meio e as pernas, cruzadas, apertam e soltam
    let c = h.em, m1 = apoio(h.y, c.y0, 7, 0, -34), m2 = apoio(h.y, c.y0, 7, 0.5, -34), g = (m1 - m2) / 7, a = Math.max(0, g), z = Math.max(0, -g);
    return pose([-g * 1.2, -13.5 - Math.abs(g) * 0.8], [g * 0.9, -22], [g * 1.4, -28.8], [-1.6, m1], [1.6, m2], [-4.2 - a * 1.2, -1.5 - z * 5], [4.2 + z * 1.2, -1.5 - a * 5]);
  }
  if (h.modo === "agarra") {              // pende, puxa, passa o peito, apoia um joelho e fica de pé
    let s = h.em ? vai(h.em, h.relogio || 0) : h.gy, d = h.y - s, w = Math.sin(h.t * 0.33) * Math.max(0, 1 - h.t / 20) * 3, curva = suave((20 - d) / 12) * suave(d / 5), joelho = suave((17 - d) / 9), outro = suave((7 - d) / 6), pende = 8 * suave((d - 14) / 16) * suave(h.t / 7);
    let p = pose([-3 - w * 0.6 - curva * 1.5, -12.4 - curva * 1.5 + pende], [mistura(-2.5 - w * 0.3, 5, curva), -21.5 + curva * 2.5 + pende], [mistura(-2.5, 8, curva), -27.5 + curva * 3 + pende], [7.5, -d - 0.5], [4, -d - 0.5], [mistura(-1 - w, 5, joelho), mistura(-0.5 + pende, -d, joelho)], [mistura(-3.5 - w * 1.4, -2, outro), mistura(-1 + pende + Math.sin(h.t * 0.6) * 1.5, -d, outro)]);
    return misturaPose(p, parada, suave((4 - d) / 4) * suave((h.t - PUXA + 9) / 8));
  }
  if (h.modo === "ar") {
    v = suave((h.vy + 4.5) / 8.5); let bate = h.pulou ? 0 : Math.sin(h.tempo * 0.6) * 3;
    return misturaPose(pose([-1, -13.5], [1.5, -22.6], [4, -29.2], [10.5, -29.5], [-8, -15], [5.5, -7.5], [-6.5, -1.5]), pose([0, -12.6], [0.6, -21.8], [2.4, -28.2], [11.5, -26 + bate], [-10.5, -25 - bate], [4.5, -2.5], [-3.5, -5]), v);
  }
  if (h.freia) {                          // freando: o casco da frente trava no chão, o corpo cai para trás e os joelhos dobram
    let f = Math.min(12, Math.max(2, (h.planta - h.x) * h.lado)); return pose([-2.5, -10], [-5, -18.6], [-4.4, -25.4], [5.5, -17], [-11.5, -14], [f, 0], [-6, -0.5]);
  }
  let u = h.fase / (Math.PI * 2), a = passada(u), b = passada(u + 0.5), sobe = 1 - Math.cos((u - 0.17) * Math.PI * 4), s = Math.sin((u + 0.08) * Math.PI * 2);      // correndo
  let corre = pose([0, -11.6 - sobe * 0.9], [3, -20.6 - sobe * 0.8], [6, -26.8 - sobe * 0.6], [3.4 - s * 7.5, -14.5 - Math.max(0, -s) * 5], [2.6 + s * 7.5, -14.5 - Math.max(0, s) * 5], a, b);
  let p = misturaPose(parada, corre, suave(h.anda)), k = h.pouso ? Math.sin(h.pouso / 11 * Math.PI) : 0, e = suave(h.impulso / 9 || 0);
  if (e) p = misturaPose(p, pose([1, -10.8], [4.8, -18.8], [8, -24.6], [-3, -11.5], [9.5, -15.5], [Math.max(-13, (h.planta - h.x) * h.lado), 0], [7, -4.5]), e);      // virou: o mesmo casco, agora atrás, empurra o corpo para o outro lado
  p[0] -= k; p[1] += k * 4.2; p[3] += k * 4.4; p[2] += k * 1.5; p[5] += k * 4.4; p[4] += k * 2; p[6] += k * 3; p[8] -= k * 2; p[7] += k * 2; p[9] -= k * 2; return p;
}
function animar(h) {                      // chame uma vez por quadro, depois de passo()
  h.tempo = (h.tempo || 0) + 1;
  h.anda = Math.max(0, Math.min(1, (h.anda || 0) + (h.modo === "chao" && h.v && !h.freia ? 0.2 : -0.16))); if (h.pouso) h.pouso--;
  let gira = h.modo === "tomba" || h.modo === "agarra" || h.modo === "ar" || h.modo === "chao", l = gira ? h.lado : 1, p = poseDe(h).map(function (v, i) { return i % 2 ? v : v * l; }), nome = h.modo + l + (h.freia ? "f" : "");
  transicao(h, nome, p, h.modo === "chao" ? 12 : 9);
  olhar(h, h.freia ? -h.lado * 0.2 : h.lado);      // a cabeça vira antes do corpo, passando de frente
  h.costas = h.modo === "escada" || h.modo === "corda";
}
function membros(h) {                     // joelhos dobram para a frente; cotovelos, para trás. De costas, tudo dobra para fora, a partir de ombros e quadris separados
  let p = h.pose, l = h.lado, c = h.costas, om = c ? 4 : 0, qu = c ? 2.6 : 0;
  let braco = function (i, s) { let x = p[2] + s * om, y = p[3] + (c ? 1.5 : 0), r = dobra(x, y, p[i], p[i + 1], BRACO, c ? s : l); r.ox = x; r.oy = y + (c ? 0 : 1.5); return r; };
  let perna = function (i, s) { let x = p[0] + s * qu, r = dobra(x, p[1], p[i], p[i + 1], PERNA, c ? -s : -l); r.ox = x; r.oy = p[1]; return r; };
  return { b1: braco(6, 1), b2: braco(8, -1), p1: perna(10, 1), p2: perna(12, -1) };
}
function cabra(c, h) {
  if (!h.pose) return; if (h.sumiu) return; let p = h.pose, m = membros(h), l = h.vira < 0 ? -1 : 1, frente = Math.abs(h.vira) < 0.55, qx = p[0], qy = p[1], tx = p[2], ty = p[3];
  c.save(); c.translate(h.x, h.y); if (h.modo === "tomba") { c.translate(0, mistura(-13, -7, Math.min(1, h.parada / 8))); c.rotate(h.ang); c.translate(0, 15); } c.lineCap = "round"; c.lineJoin = "round";
  let perna = function (a) { traco(c, 4, [[a.ox, a.oy], [a.mx, a.my]]); traco(c, 3.2, [[a.mx, a.my], [a.x, a.y - 1.6]]); let o = h.costas ? 0 : h.lado; forma(c, [[a.x - 2.2, a.y - 3], [a.x + 2.2, a.y - 3], [a.x + 2.2 + o * 1.6, a.y], [a.x - 2.2 + o * 0.6, a.y]]); };
  let braco = function (a) { traco(c, 3.3, [[a.ox, a.oy], [a.mx, a.my], [a.x, a.y]]); oval(c, a.x, a.y, 2.3, 2.3); };
  if (!h.costas) { braco(m.b2); perna(m.p2); perna(m.p1); } else { perna(m.p1); if (h.modo === "corda") vaza(c, function () { traco(c, 5.8, [[mistura(m.p2.ox, m.p2.mx, 0.7), mistura(m.p2.oy, m.p2.my, 0.7)], [m.p2.mx, m.p2.my], [m.p2.x, m.p2.y - 1.6]]); }); perna(m.p2); }      // uma perna passa por cima da outra
  traco(c, 8.6, [[qx, qy - 1], [tx, ty + 3]]);                                                         // o tronco
  if (h.costas) { oval(c, qx, qy + 3, 2.3, 3); vaza(c, function () { traco(c, 1.5, [[tx - 4, ty - 0.5], [qx + 3.5, qy - 2]]); traco(c, 1.5, [[tx + 4, ty - 0.5], [qx - 3.5, qy - 2]]); }); }
  else { forma(c, [[qx - 4 * l, qy - 2], [qx - 10.5 * l, qy - 5.5], [qx - 9 * l, qy - 1.5], [qx - 4 * l, qy + 2]]); vaza(c, function () { traco(c, 1.5, [[qx - 4 * l, qy - 3.5], [qx + 4.4 * l, qy - 3.5]]); }); }
  c.save(); c.translate(p[4], p[5]); c.rotate(h.costas ? 0 : Math.atan2(p[4] - tx, ty - p[5]) * 0.45 - h.lado * 0.1); c.scale(0.84, 0.84);      // a cabeça acompanha a inclinação do pescoço
  if (h.costas) {
    [-1, 1].forEach(function (s) { c.lineWidth = 3; c.beginPath(); c.moveTo(s * 4, -5); c.quadraticCurveTo(s * 11, -9, s * 9.5, -14); c.stroke(); forma(c, [[s * 4, 0], [s * 10, 2], [s * 4, 3]]); });
    oval(c, 0, 0.5, 6, 5.4); c.beginPath(); c.ellipse(0, -2, 7.4, 7.6, 0, Math.PI, 0); c.fill(); vaza(c, function () { ret(c, -7, -1.8, 14, 1.4); ret(c, -1, -8.5, 2, 4); });
  } else if (frente) {                    // no meio da virada, o rosto passa de frente: dois chifres, dois olhos, o focinho no meio
    let g = h.vira * 7; [-1, 1].forEach(function (s) { c.lineWidth = 3; c.beginPath(); c.moveTo(s * 5 - g * 0.3, -6); c.quadraticCurveTo(s * 13 - g * 0.5, -10, s * 11 - g * 0.6, -3); c.stroke(); forma(c, [[s * 4, -1], [s * 10.5 - g * 0.4, 1.5], [s * 4, 3]]); });
    oval(c, g * 0.2, 0.5, 6.2, 5.6); forma(c, [[g * 0.6 - 4.4, 1], [g * 0.6 + 4.4, 1], [g + 3, 7.4], [g - 3, 7.4]]); forma(c, [[g - 1.8, 7], [g + 1.8, 7], [g, 12]]);
    vaza(c, function () { traco(c, 1.4, [[-7, -2], [7, -2]]); [-1, 1].forEach(function (s) { oval(c, g * 0.6 + s * 3, 0.9, 1.5, 1.7); oval(c, g + s * 1.2, 5.8, 0.6, 0.8); }); });
    c.beginPath(); c.ellipse(g * 0.1, -3, 7.6, 7.4, 0, Math.PI, 0); c.fill(); ret(c, g * 0.5 - 8.4, -5, 16.8, 2.4); vaza(c, function () { ret(c, g * 0.5 - 0.9, -9.4, 1.8, 3.8); });
  } else {
    c.scale(l, 1); c.lineWidth = 3.2; c.beginPath(); c.moveTo(-3, -6); c.quadraticCurveTo(-8, -16, -13, -10); c.quadraticCurveTo(-14, -6, -11.5, -4); c.stroke();
    vaza(c, function () { traco(c, 1.5, [[-6, 6], [5, 6.4]]); }); oval(c, 0, 0.5, 6.4, 5.4); forma(c, [[3, -3], [14, 1.5], [15, 4.5], [12, 6.2], [2, 5.6]]); forma(c, [[7.5, 5.5], [11, 5.5], [8, 11.5]]);      // focinho e barbicha
    vaza(c, function () { traco(c, 1.4, [[-7, -2], [12, -2]]); if (h.modo === "tomba") { traco(c, 1.3, [[3, -0.6], [6.4, 2.8]]); traco(c, 1.3, [[6.4, -0.6], [3, 2.8]]); } else if (h.tempo % 190 > 6) oval(c, 5, 1.2, 1.7, 1.8); else traco(c, 1.3, [[3.4, 1.4], [6.8, 1.4]]); forma(c, [[-2, 0], [-7, 2.5], [-2, 3]]); });
    c.beginPath(); c.ellipse(0.5, -3, 7.6, 7.4, 0, Math.PI, 0); c.fill(); ret(c, 0, -5, 12.5, 2.4); vaza(c, function () { ret(c, -0.4, -9.4, 1.8, 3.8); });      // capacete
  }
  c.restore();
  if (h.costas) { [m.b1, m.b2].forEach(function (a) { vaza(c, function () { traco(c, 5.6, [[a.ox, a.oy + 1], [a.mx, a.my], [mistura(a.mx, a.x, 0.7), mistura(a.my, a.y, 0.7)]]); }); braco(a); }); }
  else { vaza(c, function () { traco(c, 6.2, [[tx, ty + 2], [m.b1.mx, m.b1.my], [mistura(m.b1.mx, m.b1.x, 0.6), mistura(m.b1.my, m.b1.y, 0.6)]]); }); braco(m.b1); }
  c.restore();
  if (h.freia) for (let i = 0; i < 3; i++) oval(c, h.planta + h.lado * (3 + (h.tempo * 1.3 + i * 5) % 12), h.y - 1.5 - i * 1.6, 1.8, 1.5);      // a poeira da freada
  if (h.parada) for (let i = 0; i < 3; i++) { let a = h.tempo * 0.09 + i * 2.1; estrela(c, h.x + Math.cos(a) * 15, h.y - 23 + Math.sin(a) * 4, 3.2); }
}
function cabraPixel(ctx, h) {
  if (!h.pose || h.sumiu) return;
  if (!h.grade) { h.grade = document.createElement("canvas"); h.grade.width = h.grade.height = 32; h.gradeEm = -9; }
  if (h.tempo - h.gradeEm >= 3) {
    h.gradeEm = h.tempo; let c = h.grade.getContext("2d"), p = h.pose, m = membros(h), l = h.vira < 0 ? -1 : 1, tomba = h.modo === "tomba", g = tomba ? Math.round(h.ang / 0.785) * 0.785 : 0, cs = Math.cos(g), sn = Math.sin(g); c.clearRect(0, 0, 32, 32);
    let P = function (x, y) { if (tomba) { y += 15; let a = x * cs - y * sn; y = x * sn + y * cs - (h.parada ? 6 : 13); x = a; } return [Math.round(x / 2 + 16), Math.round(y / 2 + 27)]; };
    let risco = function (a, b, w) { let n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1); for (let i = 0; i <= n; i++) c.fillRect(Math.round(a[0] + (b[0] - a[0]) * i / n - w / 2), Math.round(a[1] + (b[1] - a[1]) * i / n - w / 2), w, w); };
    let membro = function (a, w) { risco(P(a.ox, a.oy), P(a.mx, a.my), w); risco(P(a.mx, a.my), P(a.x, a.y - 1), w); };
    c.fillStyle = "#a8a8d8"; if (!h.costas) membro(m.b2, 2); [m.p2, m.p1].forEach(function (a, i) { c.fillStyle = i || h.modo === "escada" ? "#ffffff" : "#a8a8d8"; membro(a, 2); if (!h.costas) { let q = P(a.x + l * 2, a.y - 1); c.fillRect(q[0] - 1, q[1] - 1, 2, 2); } });
    c.fillStyle = "#28a888"; risco(P(p[0], p[1] - 1), P(p[2], p[3] + 2), 4); c.fillStyle = "#ffffff";      // macacão verde; o braço e a perna de trás, mais escuros
    let k = P(p[4], p[5]); c.fillRect(k[0] - 3, k[1] - 1, 6, 4);
    if (h.costas) { c.fillStyle = CORES.ouro; c.fillRect(k[0] - 3, k[1] - 4, 6, 4); c.fillStyle = "#ffffff"; c.fillRect(k[0] - 5, k[1] - 5, 1, 3); c.fillRect(k[0] + 4, k[1] - 5, 1, 3); c.fillRect(k[0] - 4, k[1] - 3, 1, 1); c.fillRect(k[0] + 3, k[1] - 3, 1, 1); }
    else if (Math.abs(h.vira) < 0.55) { let g = Math.round(h.vira * 3); c.fillRect(k[0] - 1 + g, k[1] + 2, 3, 3); c.fillRect(k[0] - 5, k[1] - 3, 1, 3); c.fillRect(k[0] + 4, k[1] - 3, 1, 3); c.fillRect(k[0] - 4, k[1] - 4, 1, 1); c.fillRect(k[0] + 3, k[1] - 4, 1, 1); c.fillStyle = CORES.ouro; c.fillRect(k[0] - 3, k[1] - 4, 6, 3); c.fillRect(k[0] - 4, k[1] - 2, 8, 1); c.fillStyle = "#000000"; c.fillRect(k[0] - 2 + g, k[1], 1, 1); c.fillRect(k[0] + 1 + g, k[1], 1, 1); }      // de frente, no meio da virada
    else { let f = function (x, y, w, a) { c.fillRect(l > 0 ? k[0] + x : k[0] - x - w, k[1] + y, w, a); }; f(3, 0, 4, 2); f(4, 2, 1, 2); f(-5, -5, 3, 1); f(-6, -4, 1, 3); c.fillStyle = CORES.ouro; f(-3, -4, 5, 3); f(-3, -2, 8, 1); c.fillStyle = "#000000"; f(2, 0, 1, 1); }      // focinho, barbicha, chifre, capacete, olho
    c.fillStyle = "#ffffff"; membro(m.b1, 2); if (h.costas) { if (h.modo === "corda") c.fillStyle = "#a8a8d8"; membro(m.b2, 2); }      // os braços, por cima
  }
  let a = Math.round((h.x - 32) / 2) * 2, b = Math.round((h.y - 54) / 2) * 2; ctx.imageSmoothingEnabled = false; ctx.drawImage(h.grade, a, b, 64, 64);
  if (h.parada) for (let i = 0; i < 3; i++) { let g = Math.floor(h.tempo / 6) * 0.6 + i * 2.1; px(ctx, h.x + Math.cos(g) * 16, h.y - 24 + Math.sin(g) * 4, 4, 4, CORES.ouro); }
}
