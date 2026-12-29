// PLATAFORMA: a física do Goat Engineer, com inércia ao virar, escadas, cordas, elevadores e o corpo que se puxa até a tábua.
// Andar: { tabuas: [{ x0, x1, y0, y1 }], escadas: [{ x, y0, y1 }], cordas: [{ x, y0, y1, dir }], elevadores: [{ x0, x1, a, b, vel, fase }], moveis: [{ a, b, y0, y1, vel, fase }] }. y cresce para baixo.
// passo(h, teclas, tempo, [andares]) não toca em mais nada: serve ao jogo e a um robô que verifique se a fase é possível.
const ANDA = 2.1, SOBE = 1.8, CORDA = 1.5;      // velocidades a pé, na escada e na corda
const ARRANCA = 0.3, FREIA = 0.2;          // inércia: quanto ela ganha de velocidade por quadro, e quanto perde ao inverter o sentido
const PULO = 5, GRAVIDADE = 0.3;          // força do pulo e peso. Assim ela salta uns 2,5 blocos de altura e 4,5 de distância
const ALCANCE = 34;                       // até que altura, acima dos cascos, ela agarra uma tábua ao pular
const PUXA = 38;                          // quantos quadros ela leva para se puxar até a tábua
const QUEDA_FATAL = 8.6;                  // em blocos: cair mais que isso custa uma vida
function nascer(x, y) { return { x: x, y: y, vx: 0, vy: 0, lado: 1, modo: "chao", em: null, topo: y, pulou: false, solta: 0, evita: null, fase: 0, t: 0, gx: 0, gy: 0 }; }      // y: onde estão os cascos
function altura(t, x) { return t.y0 + (t.y1 - t.y0) * (x - t.x0) / (t.x1 - t.x0); }      // a superfície da tábua naquele x
function vai(m, t) {                      // elevadores e escadas que andam: vão, esperam um pouco, voltam. Só depende do tempo
  let d = Math.abs(m.b - m.a) / m.vel, c = d + 45, u = (t + m.fase * 2 * c) % (2 * c), k = u < c ? Math.min(1, u / d) : 1 - Math.min(1, (u - c) / d); return m.a + (m.b - m.a) * k;
}
function escadasDe(A) { return A.escadas.concat(A.moveis, A.feito && A.escadaFinal ? [A.escadaFinal] : []); }
function escadaX(e, t) { return e.vel ? vai(e, t) : e.x; }
function apoioEm(perto, x, y, dy, t) {    // a superfície mais próxima de (x, y), até dy de distância: tábua ou elevador
  let m = null, d = dy;
  for (let A of perto) {
    for (let p of A.tabuas) if (x >= p.x0 - 3 && x <= p.x1 + 3) { let s = altura(p, Math.max(p.x0, Math.min(p.x1, x))), e = Math.abs(s - y); if (e <= d) { d = e; m = { y: s, em: null }; } }
    for (let p of A.elevadores) if (x >= p.x0 - 3 && x <= p.x1 + 3) { let s = vai(p, t), e = Math.abs(s - y); if (e <= d) { d = e; m = { y: s, em: p }; } }
  }
  return m;
}
function soltar(h, vx, vy, pulou) { h.modo = "ar"; h.vx = vx; h.vy = vy; h.pulou = pulou; h.topo = h.y; h.em = null; }
function subirNa(h, e) { h.modo = "escada"; h.em = e; h.vx = h.vy = 0; h.topo = h.y; }
function passo(h, k, t, perto) {          // k: { x: -1, 0 ou 1, y: -1 (sobe), 0 ou 1 (desce), pula }. Devolve o que aconteceu, ou ""
  if (h.solta) h.solta--; if (k.x && h.modo !== "chao") h.lado = k.x; if (h.modo !== "chao" && h.modo !== "ar") h.v = 0;
  if (h.modo === "agarra") {              // puxa o corpo para cima da tábua
    h.t++; let s = h.em ? vai(h.em, t) : h.gy, u = Math.max(0, Math.min(1, (h.t - 8) / (PUXA - 10))); u = u * u * (3 - 2 * u);      // primeiro pende pelas mãos, depois sobe
    h.y = s + h.dy * (1 - u) + (h.t < 9 ? Math.sin(h.t * 0.35) * 1.5 : 0); h.x += (h.gx - h.x) * 0.2;
    if (h.t >= PUXA) { h.y = s; h.x = h.gx; h.modo = "chao"; h.topo = s; } return "";
  }
  if (h.modo === "chao") {
    if (h.em) h.y = vai(h.em, t);
    if (k.y) for (let A of perto) for (let e of escadasDe(A)) if (Math.abs(escadaX(e, t) - h.x) < 9 && (k.y < 0 ? h.y > e.y0 + 3 && h.y <= e.y1 + 3 : h.y >= e.y0 - 3 && h.y < e.y1 - 3)) { subirNa(h, e); return ""; }
    if (k.y) for (let A of perto) for (let c of A.cordas) if (c.dir === k.y && Math.abs(c.x - h.x) < 9 && h.y >= c.y0 - 4 && h.y <= c.y1 + 6) { h.modo = "corda"; h.em = c; h.topo = h.y; return "corda"; }
    if (k.pula) { soltar(h, k.x * ANDA, -PULO, true); return "pulo"; }
    let v = h.v || 0, contra = k.x && v * k.x < 0;      // indo para um lado com a tecla do outro: primeiro freia, depois arranca
    if (contra) { if (!h.freia) { h.freia = 1; h.planta = h.x + h.lado * 9; } v += k.x * FREIA; if (v * k.x >= 0) v = 0; }
    else if (k.x) { if (h.lado !== k.x) { h.lado = k.x; h.impulso = 13; if (!h.freia) h.planta = h.x - k.x * 6; } h.freia = 0; v = k.x * Math.min(ANDA, Math.abs(v) + ARRANCA); }
    else { h.freia = 0; v = Math.abs(v) < 0.36 ? 0 : v - Math.sign(v) * 0.36; }
    if (h.impulso) h.impulso--; h.v = v; h.x += v; h.fase = v && !h.freia ? h.fase + 0.314 * Math.abs(v) / ANDA : h.freia ? h.fase : 0;
    let a = apoioEm(perto, h.x, h.y, 7, t); if (a) { h.y = a.y; h.em = a.em; h.topo = a.y; } else soltar(h, v * 0.7, 0, false);
    return "";
  }
  if (h.modo === "escada") {
    let e = h.em; h.x = escadaX(e, t); h.topo = h.y; let a = apoioEm(perto, h.x, h.y, 9, t);
    if (k.pula) { h.evita = e; h.solta = 16; soltar(h, k.x * ANDA, k.x ? -PULO * 0.86 : -1, true); return "pulo"; }
    if (k.x && !k.y && a) { h.modo = "chao"; h.y = a.y; h.em = a.em; return ""; }
    h.y += k.y * SOBE; if (k.y) h.fase += 0.2;
    if (h.y <= e.y0) { h.y = e.y0; if (a && k.y < 0) { h.modo = "chao"; h.y = a.y; h.em = a.em; } }
    if (h.y >= e.y1) { h.y = e.y1; if (a) { h.modo = "chao"; h.y = a.y; h.em = a.em; } else if (k.y > 0) { h.evita = e; h.solta = 16; soltar(h, 0, 0, false); } }
    return "";
  }
  if (h.modo === "corda") {
    let c = h.em; h.x += (c.x - h.x) * 0.4; h.y += c.dir * CORDA; h.fase += 0.16; h.topo = h.y;
    if (k.pula) { h.evita = c; h.solta = 24; soltar(h, k.x * ANDA, -PULO * 0.86, true); return "pulo"; }
    let fim = c.dir < 0 ? h.y <= c.y0 : h.y >= c.y1; if (!fim) return "";
    h.y = c.dir < 0 ? c.y0 : c.y1; let a = apoioEm(perto, h.x, h.y, 10, t); if (a) { h.modo = "chao"; h.y = a.y; h.em = a.em; h.evita = c; h.solta = 24; } else if (c.dir > 0) { h.evita = c; h.solta = 24; soltar(h, 0, 0, false); }
    return "";
  }
  // no ar
  h.vx += (k.x * ANDA - h.vx) * 0.045; h.vy = Math.min(7, h.vy + GRAVIDADE); let antes = h.y; h.x += h.vx; h.y += h.vy; h.topo = Math.min(h.topo, h.y);
  for (let A of perto) {
    if (k.y) for (let e of escadasDe(A)) if ((e !== h.evita || !h.solta) && Math.abs(escadaX(e, t) - h.x) < 10 && h.y > e.y0 && h.y < e.y1) { subirNa(h, e); return "agarra"; }
    for (let c of A.cordas) if ((c !== h.evita || !h.solta) && Math.abs(c.x - h.x) < 7 && h.y - 14 > c.y0 - 6 && h.y < c.y1 + 8) { h.modo = "corda"; h.em = c; h.topo = h.y; return "corda"; }
  }
  if (h.vy >= 0) for (let A of perto) for (let i = 0; i < A.tabuas.length + A.elevadores.length; i++) {      // pousar
    let el = i >= A.tabuas.length, p = el ? A.elevadores[i - A.tabuas.length] : A.tabuas[i]; if (h.x < p.x0 - 4 || h.x > p.x1 + 4) continue;
    let s = el ? vai(p, t) : altura(p, Math.max(p.x0, Math.min(p.x1, h.x))); if (antes > s + 3 || h.y < s) continue;
    let q = s - h.topo; h.y = s; h.modo = "chao"; h.em = el ? p : null; h.topo = s; h.v = h.vx; h.vx = h.vy = 0; return q > QUEDA_FATAL * 16 ? "quebrou" : "pousou";
  }
  if (h.pulou && h.vy > -4.5 && k.y <= 0) {      // agarrar: só depois de um pulo, assim que as mãos tocam a tábua
    let m = null, d = 0;
    for (let A of perto) for (let i = 0; i < A.tabuas.length + A.elevadores.length; i++) {
      let el = i >= A.tabuas.length, p = el ? A.elevadores[i - A.tabuas.length] : A.tabuas[i], x = Math.max(p.x0 + 5, Math.min(p.x1 - 5, h.x)); if (Math.abs(x - h.x) > 10) continue;
      let s = el ? vai(p, t) : altura(p, x), f = h.y - s; if (f > 4 && f < ALCANCE && f > d) { d = f; m = { x: x, y: s, em: el ? p : null }; }
    }
    if (m) { h.modo = "agarra"; h.t = 0; h.gx = m.x; h.gy = m.y; h.dy = h.y - m.y; h.em = m.em; h.vx = h.vy = 0; return "agarra"; }
  }
  return "";
}
