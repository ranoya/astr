// VOLUME: aparelhos vetoriais que se inclinam. Parte do estilo Vetorial com Texturas; saiu do jogo Colibri, sem reescrever.
// Funciona sozinho. Tudo fica dentro de VOLUMES.
//
//   let o = { x: 0, y: 0, r: 0, frente: 0, lado: 0, rotor: 0 };        // r: o rumo; frente e lado: a inclinação, em radianos
//   o.lado += (giro * 0.45 - o.lado) * 0.1;                             // a inclinação persegue o movimento, com atraso
//   ctx.fillStyle = corDaSombra; VOLUMES.sombra(ctx, VOLUMES.MODELOS.eu, o, 1, 1);       // 1 no fim: a altura do voo
//   VOLUMES.desenhar(ctx, VOLUMES.MODELOS.eu, o, ["#fff", "#c9ccd6", "#8f94a6", "#20232b"], 1);      // dorso, lado esquerdo, lado direito, vidro
const VOLUMES = (function () {
const PI2 = Math.PI * 2;
function poli(cam, p) { cam.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) cam.lineTo(p[i][0], p[i][1]); cam.closePath(); return cam; }
function quadrado(c, x, y, r, g) { c.beginPath(); for (let i = 0; i < 4; i++) c.lineTo(x + Math.cos(g + i * Math.PI / 2) * r, y + Math.sin(g + i * Math.PI / 2) * r); c.closePath(); c.fill(); }
// Cada aparelho é um desenho vetorial com três medidas por ponto: x, y (o nariz aponta para -y) e z, a altura. Ele não é um
// modelo 3D de verdade: só se inclinam os pontos, e as faces, chapadas, mudam de forma. Na curva, um lado do corpo se abre e o
// outro some; ao acelerar, o nariz desce e o rotor vai para a frente. É isso que dá o volume.
function casco(est, dx) {                 // de seções [y, meia largura, meia largura em cima, z de baixo, z de cima] às faces: dois lados e o dorso
  let f = [], d = dx || 0; for (let i = 0; i + 1 < est.length; i++) { let a = est[i], b = est[i + 1]; f.push({ t: 1, p: [[d - a[1], a[0], a[3]], [d - a[2], a[0], a[4]], [d - b[2], b[0], b[4]], [d - b[1], b[0], b[3]]] }, { t: 2, p: [[d + a[2], a[0], a[4]], [d + a[1], a[0], a[3]], [d + b[1], b[0], b[3]], [d + b[2], b[0], b[4]]] }, { t: 0, p: [[d - a[2], a[0], a[4]], [d + a[2], a[0], a[4]], [d + b[2], b[0], b[4]], [d - b[2], b[0], b[4]]] }); } return f;
}
function espelhar(f) { return f.concat(f.map(function (q) { return { t: q.t, dupla: q.dupla, p: q.p.map(function (v) { return [-v[0], v[1], v[2]]; }) }; })); }
function montar(faces, rotores) { faces.forEach(function (f) { let a = 0, p = f.p; p.forEach(function (v, i) { let u = p[(i + 1) % p.length]; a += v[0] * u[1] - u[0] * v[1]; }); if (Math.abs(a) < 0.5) f.dupla = true; else if (a < 0) p.reverse(); }); return { faces: faces, rotores: rotores || [] }; }
const MODELOS = {
  eu: montar([].concat(espelhar([{ t: 1, p: [[6, -5, 3], [21, -2, 1], [21, 4, 1], [6, 5, 3]] }].concat(casco([[-23, 0.9, 0.5, -2, 0], [-3, 1.5, 0.9, -2, 1], [3, 1.5, 0.9, -2, 1]], 13)).concat(casco([[-13, 1.4, 0.8, -4, 0], [-10, 3.2, 1.8, -5, 1], [9, 3.2, 1.8, -5, 1]], 21))),
    casco([[-34, 1.6, 1, 0, 3], [-28, 5.4, 3, -1, 6], [-14, 8.2, 4.6, -2, 9], [4, 8.2, 5, -2, 11], [14, 5, 3, 0, 10], [20, 2.4, 1.4, 2, 9], [43, 1.5, 0.9, 5, 8]]), [{ t: 3, p: [[-2.6, -28, 6.2], [2.6, -28, 6.2], [4.3, -15, 9.2], [-4.3, -15, 9.2]] }], espelhar([{ t: 1, p: [[1.5, 35, 7], [11, 37.5, 7], [11, 42, 7], [1.5, 41, 7]] }]), [{ t: 2, dupla: true, p: [[0, 34, 8], [0, 43, 8], [0, 49, 20], [0, 43, 20]] }]), [{ y: -3, z: 17, r: 37, pas: 4, larg: 2.3, sentido: 1 }, { cauda: true, x: 2.5, y: 46, z: 17, r: 7 }]),
  aviao: montar([].concat(espelhar([{ t: 1, p: [[4, -8, 2], [36, 17, 0], [36, 24, 0], [4, 20, 2]] }, { t: 1, p: [[3.4, 21, 2], [16, 32, 2], [16, 37, 2], [3, 31, 2]] }]), casco([[-46, 0.8, 0.4, 0, 1], [-31, 3.6, 2, -1, 5], [-8, 5.6, 3.2, -1, 8], [20, 5.6, 3.2, -1, 6], [32, 3.8, 2.6, 0, 4]]), [{ t: 3, p: [[-1.9, -31, 5.2], [1.9, -31, 5.2], [2.6, -17, 7.2], [-2.6, -17, 7.2]] }], espelhar([{ t: 2, dupla: true, p: [[5, 14, 4], [5, 30, 4], [9, 35, 19], [9, 26, 19]] }]))),
  helicoptero: montar([].concat(espelhar([{ t: 1, p: [[6, 10, 3], [15, 13, 1], [15, 22, 1], [6, 22, 3]] }]), casco([[-37, 3, 2, 0, 6], [-30, 7.4, 4, -1, 9], [22, 7.4, 4, -1, 10], [34, 4, 2.5, 2, 13]]), [{ t: 3, p: [[-3.6, -31, 8.2], [3.6, -31, 8.2], [3.8, -24, 9.4], [-3.8, -24, 9.4]] }, { t: 2, p: [[-2.4, 6, 10.2], [2.4, 6, 10.2], [2.4, 18, 10.4], [-2.4, 18, 10.4]] }]), [{ y: -25, z: 14, r: 27, pas: 3, larg: 2.4, sentido: 1 }, { y: 25, z: 19, r: 27, pas: 3, larg: 2.4, sentido: -1 }]),
  drone: montar([{ t: 0, p: [[-1.4, 11, 7], [-9, 21, 3], [-20, 11, 0], [-1.4, -21, 5]] }, { t: 1, p: [[1.4, -21, 5], [20, 11, 0], [9, 21, 3], [1.4, 11, 7]] }]),
  missil: montar(casco([[-9, 0.4, 0.2, 0, 1], [-5, 1.9, 1, 0, 2], [7, 1.9, 1, 0, 2]]).concat([{ t: 1, p: [[-5, 8, 0], [-1.5, 3, 1], [1.5, 3, 1], [5, 8, 0]] }]))
};
function projetar(P, B) {                 // P: a inclinação { cp, sp, cr, sr }. Quem está mais alto fica um pouco maior
  let y = B[1] * P.cp - B[2] * P.sp, z = B[2] * P.cp + B[1] * P.sp, x = B[0] * P.cr + z * P.sr; z = z * P.cr - B[0] * P.sr; let k = 1 + z / 190; return [x * k, y * k, z];
}
function inclinado(frente, lado) { return { cp: Math.cos(frente), sp: Math.sin(frente), cr: Math.cos(lado), sr: Math.sin(lado) }; }
function desenharModelo(c, M, o, cores, esc) {      // o: { x, y, r, frente, lado, rotor }
  let P = inclinado(o.frente || 0, o.lado || 0); c.save(); c.translate(o.x, o.y); c.rotate(o.r); c.scale(esc, esc);
  M.faces.forEach(function (f) { let q = f.p.map(function (v) { return projetar(P, v); }), a = 0; for (let i = 0; i < q.length; i++) { let u = q[(i + 1) % q.length]; a += q[i][0] * u[1] - u[0] * q[i][1]; } if (!f.dupla && a <= 0) return; c.fillStyle = c.strokeStyle = cores[f.t]; c.lineWidth = 0.5; c.beginPath(); poli(c, q); c.fill(); c.stroke(); });
  M.rotores.forEach(function (R) {
    if (R.cauda) { let a = projetar(P, [R.x, R.y + Math.cos(o.rotor * 1.7) * R.r, R.z + Math.sin(o.rotor * 1.7) * R.r]), b = projetar(P, [R.x, R.y - Math.cos(o.rotor * 1.7) * R.r, R.z - Math.sin(o.rotor * 1.7) * R.r]); c.strokeStyle = cores[1]; c.lineWidth = 1.4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); return; }
    c.beginPath(); for (let i = 0; i < 20; i++) { let q = projetar(P, [Math.cos(i / 20 * PI2) * R.r, R.y + Math.sin(i / 20 * PI2) * R.r, R.z + 2]); c.lineTo(q[0], q[1]); } c.closePath(); c.fillStyle = cores[1]; c.globalAlpha = 0.1; c.fill(); c.globalAlpha = 1;
    for (let v = 1; v >= 0; v--) for (let i = 0; i < R.pas; i++) {      // as pás, e a posição de um instante atrás, mais fraca
      let a = R.sentido * (o.rotor - v * 0.22) + i / R.pas * PI2, s = Math.sin(a), k = Math.cos(a), l = R.larg / 2; c.beginPath(); poli(c, [[-s * l, k * l, 0], [k * R.r - s * l, s * R.r + k * l, 2.4], [k * R.r + s * l, s * R.r - k * l, 2.4], [s * l, -k * l, 0]].map(function (q) { return projetar(P, [q[0], R.y + q[1], R.z + q[2]]); })); c.fillStyle = cores[v ? 2 : 1]; c.globalAlpha = v ? 0.3 : 0.92; c.fill(); }
    c.globalAlpha = 1; let q = projetar(P, [0, R.y, R.z + 1]); c.fillStyle = cores[0]; quadrado(c, q[0], q[1], 3.4, o.rotor * R.sentido);
  });
  c.restore();
}
function sombraModelo(c, M, o, esc, alt, luz) { // a mesma silhueta, inteira e de um tom só
  let sol = luz || [0.42, 0.9], P = inclinado(o.frente || 0, o.lado || 0); c.save(); c.translate(o.x + sol[0] * alt * 74, o.y + sol[1] * alt * 74); c.rotate(o.r); c.scale(esc * 0.94, esc * 0.94); c.beginPath(); M.faces.forEach(function (f) { if (!f.dupla) poli(c, f.p.map(function (v) { return projetar(P, v); })); });
  M.rotores.forEach(function (R) { if (!R.cauda) for (let i = 0; i < R.pas; i++) { let a = R.sentido * o.rotor + i / R.pas * PI2, s = Math.sin(a), k = Math.cos(a), l = R.larg / 2; poli(c, [[s * l, R.y - k * l, 0], [k * R.r + s * l, R.y + s * R.r - k * l, 0], [k * R.r - s * l, R.y + s * R.r + k * l, 0], [-s * l, R.y + k * l, 0]].map(function (q) { return projetar(P, [q[0], q[1], R.z]); })); } }); c.fill(); c.restore();
}
// uma construção em pé: o telhado se afasta do centro da tela conforme a altura, e aparecem os lados voltados para o centro.
// planta: os cantos, no sentido do relógio; alto: 0 a 1; cores: telhado, lado ao sol, lado na sombra. Desenhe das mais distantes às mais próximas do centro
function construcao(c, planta, alto, centro, cores, luz) {
  let s = 1 + 0.17 * alto, sol = luz || [0.42, 0.9], sobe = function (p) { return [centro.x + (p[0] - centro.x) * s, centro.y + (p[1] - centro.y) * s]; };
  planta.forEach(function (a, i) { let b = planta[(i + 1) % planta.length], nx = b[1] - a[1], ny = a[0] - b[0]; if (nx * (centro.x - a[0]) + ny * (centro.y - a[1]) <= 0) return; c.fillStyle = cores[nx * sol[0] + ny * sol[1] < 0 ? 1 : 2]; c.beginPath(); poli(c, [a, b, sobe(b), sobe(a)]); c.fill(); });
  c.fillStyle = cores[0]; c.beginPath(); poli(c, planta.map(sobe)); c.fill();
}
return { MODELOS: MODELOS, casco: casco, espelhar: espelhar, montar: montar, desenhar: desenharModelo, sombra: sombraModelo, construcao: construcao };
})();
