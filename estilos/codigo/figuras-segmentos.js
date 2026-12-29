// Três figuras do Zepelim, como exemplo de desenho para o LCD de segmentos: poses fixas, recortes no lugar de cinzas. Precisa de base.js.
function encomenda(c, x, y, nivel, giro) {      // y: a base. A cada esteira ela ganha barbante, etiqueta e tinta
  c.save(); c.translate(x, y); c.rotate(giro || 0);
  ret(c, -13, -19, 26, 18);
  furo(c, function () {
    if (nivel < 3) ret(c, -10.5, -16.5, 21, 13); else if (nivel === 3) ret(c, -10.5, -16.5, 21, 6);
    if (nivel === 4) ret(c, -8, -14, 9, 6);
    if (nivel === 5) { ret(c, -9, -15, 7, 5); ret(c, 2, -19, 2.5, 18); ret(c, -13, -7, 26, 2.5); }
  });
  if (nivel === 1 || nivel === 2) ret(c, -1.5, -19, 3, 18);
  if (nivel === 2) ret(c, -13, -11.5, 26, 3);
  c.restore();
}
function capivara(c, pose) {              // de frente para a direita, pés no (0, 0)
  let d = pose === 3 ? 7 : 0, a = pose === 1 ? 3 : 0;
  bloco(c, -19 + a, -36 + d, 27, 34 - d, 11);
  if (pose !== 3) { ret(c, -15, -5, 8, 5); ret(c, 0, -5, 9, 5); } else bloco(c, -4, -7, 22, 7, 3);
  furo(c, function () { traco(c, 2.5, [[-8 + a, -34 + d], [10 + a, -29 + d]]); });
  bloco(c, -11 + a, -54 + d, 40, 20, 6); oval(c, -6 + a, -54 + d, 3.6, 4);
  furo(c, function () {
    if (pose === 3) traco(c, 2, [[3, -40], [9, -40]]); else oval(c, 7 + a, -48, pose === 2 ? 3.4 : 2.2, pose === 2 ? 3.4 : 2.2);
    oval(c, 25 + a, -49 + d, 1.5, 2); traco(c, 2, [[17 + a, -39 + d], [29 + a, -39 + d]]);
  });
  c.lineCap = "round";
  if (pose === 0) { furo(c, function () { traco(c, 9, [[-6, -24], [7, -20]]); }); traco(c, 5.5, [[-6, -24], [6, -19], [16, -23]]); }
  if (pose === 1) { traco(c, 5.5, [[4, -26], [33, -29]]); traco(c, 5.5, [[4, -18], [33, -22]]); }
  if (pose === 2) { traco(c, 5.5, [[-14, -28], [-26, -43]]); traco(c, 5.5, [[4, -25], [24, -28]]); traco(c, 3, [[2, -64], [0, -71]]); traco(c, 3, [[12, -64], [14, -71]]); }
  c.lineCap = "butt";
}
function tamandua(c, pose) {              // também de frente para a direita; o jogo o espelha
  let d = pose === 3 ? 6 : 0, a = pose === 1 ? 3 : 0;
  c.save(); c.translate(-13, -8); c.rotate(pose === 2 ? -0.75 : pose === 3 ? -1.25 : -0.35);      // a cauda, um grande leque
  forma(c, [[-4, 6], [-13, -8], [-17, -26], [-14, -44], [-9, -36], [-6, -47], [-2, -36], [3, -43], [4, -26], [6, -4]]); furo(c, function () { traco(c, 1.8, [[-9, -12], [-10, -30]]); traco(c, 1.8, [[-2, -10], [-3, -28]]); }); c.restore();
  furo(c, function () { oval(c, -4 + a, -21 + d, 14, 21 - d / 2); });
  oval(c, -3 + a, -21 + d, 11, 19 - d / 2); if (pose !== 3) { ret(c, -11, -6, 7, 6); ret(c, 1, -6, 8, 6); } else bloco(c, -4, -7, 20, 7, 3);
  let q = pose === 2 ? -12 : 0;           // o focinho levanta no susto
  forma(c, [[-7 + a, -36 + d], [-6 + a, -49 + d], [3 + a, -52 + d], [12 + a, -46 + d + q * 0.4], [33 + a, -33 + d + q], [32 + a, -29 + d + q], [10 + a, -36 + d + q * 0.4], [4 + a, -31 + d]]); oval(c, -4 + a, -50 + d, 3.5, 4);
  furo(c, function () { if (pose === 3) traco(c, 2, [[3, -38], [8, -36]]); else oval(c, 5 + a, -44, pose === 2 ? 3 : 2, pose === 2 ? 3 : 2); forma(c, [[-13 + a, -16 + d], [6 + a, -31 + d], [8 + a, -27 + d], [-11 + a, -11 + d]]); });
  c.lineCap = "round";
  if (pose === 0) traco(c, 5, [[0, -21], [8, -16], [17, -20]]);
  if (pose === 1) { traco(c, 5, [[4, -24], [34, -27]]); traco(c, 5, [[4, -16], [34, -20]]); }
  if (pose === 2) { traco(c, 5, [[2, -24], [22, -20]]); traco(c, 5, [[-4, -26], [-14, -46]]); traco(c, 3, [[2, -62], [0, -69]]); traco(c, 3, [[12, -62], [15, -69]]); }
  c.lineCap = "butt";
}
