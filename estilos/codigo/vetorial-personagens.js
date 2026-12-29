// ALTO CONTRASTE VETORIAL SOFT, parte 3: personagens, o movimento deles e a desintegração. Precisa de vetorial.js.
// O corpo é calculado a cada quadro (quadril, joelhos, pés, mãos). Para outro personagem, mude o desenho e as medidas e mantenha andar() e posar().
// Uso: VETORIAL.terreno(F); h = VETORIAL.novoHeroi("p", x, y); a cada quadro, VETORIAL.andar(h, teclas) e, no plano do jogo, VETORIAL.desenharHeroi(ctx, h).
(function () {
const { Q, entre, limite, mistura, macio, rumo, rosa, poli, bola, linha, osso } = VETORIAL;
const PROFESSOR = { vel: 5.0, acelera: 0.3, freia: 0.26, vira: 0.33, giro: 15, noAr: 0.42, pulo: 12.4, peso: 1, altura: 54 };
const AJUDANTE = { vel: 3.7, acelera: 0.15, freia: 0.155, vira: 0.18, giro: 18, noAr: 0.12, pulo: 0, peso: 3, altura: 50 };
const GRAVIDADE = 0.62, QUEDA = 0.86;     // subindo, a gravidade é menor; caindo, maior. É o que deixa o pulo ágil
const TOLERANCIA = 7;                     // quadros em que ainda dá para pular depois de sair da beirada, ou antes de pousar
const ALIEN = { ronda: 1.7, caca: 4.3, ve: 330, veAtras: 80, susto: 24 };      // a caça é mais lenta que o professor e mais rápida que o ajudante
let F = { apoios: [], escadas: [], paredes: [], portas: [], blocos: [] };
function terreno(f) { F = Object.assign({ apoios: [], escadas: [], paredes: [], portas: [], blocos: [] }, f); }      // apoios: { x1, x2, y, dx: 0, dy: 0 } · escadas: { xb, yb, xt, yt, lado, incl } · paredes e blocos: [x, largura, topo, base] · portas: { x, w, topo, base, a: 0 fechada a 1 aberta }
let avisar = function () {};
function ouvir(f) { avisar = f; }        // f(nome, x): "pulo", "pousa", "baque", "passo", "pata". Ligue aqui os sons do jogo
function novoHeroi(quem, x, y) {
  let c = quem === "p" ? PROFESSOR : AJUDANTE;
  return { quem: quem, c: c, x: x, y: y, px: x, py: y, vx: 0, vy: 0, dir: 1, chao: null, escada: null, fase: 0, ar: 0, buffer: 99, parado: 0, pouso: 0, freio: 0, pivo: 0, apoioX: 0, perna: 0, mescla: 0, g: 0.8, gc: 0.8, gm: 0.8, incl: 0, voo: 0, bal: 0, cab: 0, agacha: 0, pe: [{ x: 5, y: 0, a: 0 }, { x: -5, y: 0, a: 0 }], coloca: 0, pego: 0, volta: [x, y], barra: 0, vbarra: 0, sobe: 0, vsobe: 0, lanterna: 0, vlanterna: 0, pisca: 0, oculto: false, escuro: false };
}
// ======== movimento ========
function apoioEm(x, y, folga) {           // o piso que está debaixo dos pés; os que se movem têm preferência
  let melhor = null;
  F.apoios.forEach(function (s) { if (s.fora || x < s.x1 || x > s.x2 || Math.abs(s.y - y) > folga) return; if (!melhor || (s.move && !melhor.move) || (!!s.move === !!melhor.move && s.y < melhor.y)) melhor = s; });
  return melhor;
}
function yDaEscada(e, x) { return e.yb + (x - e.xb) * e.incl; }
function naEscada(e, x) { return x >= Math.min(e.xb, e.xt) && x <= Math.max(e.xb, e.xt); }
function entrarNaEscada(h, ix, k) {       // cima ou baixo escolhem a escada; se não há mais piso adiante, ela é o caminho natural
  for (let i = 0; i < F.escadas.length; i++) {
    let e = F.escadas[i], pontas = [[e.xb, e.yb, e.lado, k.cima], [e.xt, e.yt, -e.lado, k.baixo]];
    for (let j = 0; j < 2; j++) {
      let p = pontas[j]; if (Math.abs(h.y - p[1]) > 9 || Math.abs(h.x - p[0]) > 16) continue;
      let segue = apoioEm(p[0] + p[2] * 12, p[1], 9), quer = p[3] && (!ix || ix === p[2]);
      if (quer || (!segue && ix === p[2] && (h.x - p[0]) * p[2] >= -1)) { h.escada = e; h.chao = null; if ((h.x - p[0]) * p[2] < 0) h.x = p[0]; h.y = yDaEscada(e, h.x); return true; }
    }
  }
  return false;
}
function andar(h, k) {                    // um passo de um personagem. k: { lado, cima, baixo, acao (apertou agora), segura }
  let c = h.c, ix = k.lado, noChao = h.chao || h.escada; h.px = h.x; h.py = h.y;
  if (h.pego) return sumir(h);
  if (h.escada && !ix) ix = k.cima ? h.escada.lado : k.baixo ? -h.escada.lado : 0;
  if (h.chao && !ix && (k.cima || k.baixo)) ix = puxaoDaEscada(h, k);

  // inverter tem três tempos: o pé da frente freia, o corpo gira sobre ele, e ele dá o impulso para o outro lado
  let contra = ix && h.vx * ix < 0, max = c.vel * (h.escada ? 0.86 : 1);
  if (noChao) {
    if (contra && !h.freio && Math.abs(h.vx) > c.vel * 0.32) { h.freio = Math.sign(h.vx); h.perna = h.pe[0].x * h.freio > h.pe[1].x * h.freio ? 0 : 1; h.mescla = 5; }
    if (h.freio && !contra) { h.freio = 0; h.mescla = 6; }
    if (h.pivo) { h.pivo--; let q = 1 - h.pivo / c.giro; h.vx = h.dir * c.vel * 0.4 * Math.pow(q, 1.7); if (!h.pivo) { largar(h); avisar(h.quem === "p" ? "pousa" : "baque", h.x); } }
    else if (h.freio) { h.vx = rumo(h.vx, 0, c.vira); if (Math.abs(h.vx) < 0.05) { h.apoioX = h.x + h.pe[h.perna].x; h.dir = ix; h.freio = 0; h.pivo = c.giro; h.mescla = 4; } }
    else { h.vx = ix ? rumo(h.vx, ix * max, contra ? c.vira : c.acelera) : rumo(h.vx, 0, c.freia); if (ix) h.dir = ix; }
  } else { if (ix) { h.vx = rumo(h.vx, ix * max, c.noAr); h.dir = ix; } h.freio = h.pivo = 0; }

  // pulo: aceita a tecla um pouco antes de pousar e um pouco depois de sair da beirada; soltar cedo encurta o pulo
  h.buffer = k.acao ? 0 : h.buffer + 1; h.ar = noChao ? 0 : h.ar + 1;
  if (c.pulo && h.buffer <= TOLERANCIA && h.ar <= TOLERANCIA && h.vy >= 0) { h.vy = -c.pulo; h.chao = h.escada = null; h.ar = 99; h.buffer = 99; h.pulou = true; avisar("pulo", h.x); }
  if (h.pulou && h.vy < -4.5 && !k.segura) h.vy = -4.5;

  if (h.escada) andarNaEscada(h);
  else if (h.chao) andarNoPiso(h, ix, k);
  else voar(h, k);
  paredes(h); pernas(h);
}
function puxaoDaEscada(h, k) {            // com só cima ou baixo apertado, perto de uma ponta, ele vai até ela
  for (let i = 0; i < F.escadas.length; i++) { let e = F.escadas[i], p = k.cima ? [e.xb, e.yb, e.lado] : [e.xt, e.yt, -e.lado]; if (Math.abs(h.y - p[1]) < 9 && Math.abs(h.x - p[0]) < 46) return (h.x - p[0]) * p[2] < 0 ? p[2] : Math.abs(h.x - p[0]) < 14 ? p[2] : -p[2]; }
  return 0;
}
function andarNaEscada(h) {
  let e = h.escada; h.x += h.vx; h.vy = 0;
  if (naEscada(e, h.x)) { h.y = yDaEscada(e, h.x); return; }
  let emCima = (h.x - e.xb) * e.lado > 0; h.y = emCima ? e.yt : e.yb; h.escada = null; h.chao = apoioEm(h.x, h.y, 9); if (h.chao) h.y = h.chao.y;
}
function andarNoPiso(h, ix, k) {
  h.x += h.vx + h.chao.dx; h.vy = 0;
  if (entrarNaEscada(h, ix, k)) return;
  let s = apoioEm(h.x, h.y + (h.chao.dy || 0), 10); if (s) { h.chao = s; h.y = s.y; return; }
  h.chao = null; h.pulou = false;
}
function voar(h, k) {
  h.vy = Math.min(14, h.vy + (h.vy < 0 ? GRAVIDADE : QUEDA)); h.x += h.vx; h.y += h.vy; if (h.vy < 0) return;
  let achou = null;
  F.apoios.forEach(function (s) { if (!s.fora && h.x >= s.x1 - 3 && h.x <= s.x2 + 3 && h.py <= s.y - Math.min(0, s.dy) + 2 && h.y >= s.y && (!achou || s.y < achou.y)) achou = s; });
  if (!k.baixo) F.escadas.forEach(function (e) { if (!naEscada(e, h.x)) return; let y = yDaEscada(e, h.x); if (h.py <= yDaEscada(e, h.px) + 2 && h.y >= y && (!achou || y < (achou.xb === undefined ? achou.y : 1e9))) achou = e; });
  if (!achou) return;
  let forte = h.vy; h.vy = 0; h.pulou = false; h.pouso = limite(forte * 0.9, 3, 12);
  if (achou.xb !== undefined) { h.escada = achou; h.y = yDaEscada(achou, h.x); } else { h.chao = achou; h.y = achou.y; }
  h.vsobe += forte * 0.5; avisar(h.quem === "a" && forte > 7 ? "baque" : "pousa", h.x);
}
function paredes(h) {
  let bater = function (x, w, topo, base) {
    if (h.vy < 0 && h.x + 9 > x && h.x - 9 < x + w && h.py - h.c.altura + 6 >= base && h.y - h.c.altura + 6 < base) { h.y = base + h.c.altura - 5.9; h.vy = 0; return; }      // bateu a cabeça na verga
    if (h.y - 4 < topo || h.y - h.c.altura + 6 > base || h.x + 13 < x || h.x - 13 > x + w) return;
    h.x = h.px + 0.01 < x + w / 2 ? x - 13.1 : x + w + 13.1; if (h.vx * (x + w / 2 - h.x) > 0) h.vx = 0;
  };
  F.paredes.forEach(function (p) { bater(p[0], p[1], p[2], p[3]); });
  F.portas.forEach(function (p) { if (p.a < 0.6) bater(p.x, p.w, p.topo, p.base); });      // passa-se quando a laje já girou mais da metade
}
function largar(h) {                      // depois do giro, o ciclo recomeça com o pé plantado lá atrás, empurrando
  let P = passada(h), p = P.apoio * limite((P.L + 9) / (2 * P.L), 0.5, 0.96); h.fase = (p + (h.perna ? 0.5 : 0)) % 1; h.mescla = 10;
}
function passada(h) { let r = limite(Math.abs(h.vx) / h.c.vel, 0, 1), p = h.quem === "p"; return { r: r, L: p ? mistura(7, 20, r) : mistura(6, 12.5, r), apoio: p ? mistura(0.6, 0.36, r) : mistura(0.64, 0.5, r) }; }
function pe(p, L, apoio, alto) { p = ((p % 1) + 1) % 1; if (p < apoio) return { x: L - 2 * L * p / apoio, y: 0, a: 0 }; let q = (p - apoio) / (1 - apoio); return { x: -L + 2 * L * macio(q), y: -alto * Math.sin(Math.PI * Math.pow(q, 0.8)), a: (1 - q) * 0.9 - 0.25 * q }; }
function posar(h) {                       // onde fica cada pé (a partir do personagem; x cresce para a direita) e para onde o corpo se vira
  let ar = !h.chao && !h.escada, s = h.dir, v = Math.abs(h.vx), P = passada(h), p = h.quem === "p", e = h.escada, alvo, alto = p ? 13 : 7, chao = function (dx) { return e ? yDaEscada(e, limite(h.x + dx, Math.min(e.xb, e.xt), Math.max(e.xb, e.xt))) - h.y : 0; }; h.voo = 0; let bal = 0;
  if (ar) {
    let so = limite(-h.vy / 8, 0, 1), ca = limite(h.vy / 7, 0, 1), m = Math.min(1, v / 4); if (p) alvo = [{ x: s * mistura(6, 17, Math.max(so, ca * 0.6) * (0.4 + m * 0.6)), y: mistura(-4, -12, so), a: 0.1 }, { x: s * mistura(-5, -17, 0.3 + m * 0.7), y: mistura(-2, -5, so) + ca * 1.5, a: 0.8 * so + 0.3 }]; else alvo = [{ x: s * 9, y: -3 + Math.sin(Q.tempo * 0.7) * 3, a: 0.2 }, { x: s * -8, y: -3 - Math.sin(Q.tempo * 0.7) * 3, a: 0.4 }];
  } else if (h.freio) { let f = h.freio, resta = h.vx * h.vx / (2 * h.c.vira), l = p ? 1 : 0.72; alvo = [{ x: f * Math.min(23, resta + 13) * l, a: -0.3 }, { x: -f * mistura(9, 5, 1 - v / h.c.vel) * l, a: 0.5 }]; if (h.perna) alvo.reverse(); }
  else if (h.pivo) { let q = 1 - h.pivo / h.c.giro, u = macio((q - 0.12) / 0.6), l = p ? 1 : 0.72; alvo = [{ x: h.apoioX - h.x, a: 0.75 * macio((q - 0.35) / 0.65) }, { x: s * mistura(5, 17, u) * l, y: -Math.sin(Math.PI * u) * 5, a: -0.15 * Math.sin(Math.PI * u) }]; if (h.perna) alvo.reverse(); }
  else if (v > 0.15) {
    alvo = [0, 0.5].map(function (k) { let o = pe(h.fase + k, P.L, P.apoio, alto * mistura(0.4, 1, P.r)); o.x *= s * (h.vx * s < 0 ? -1 : 1); return o; });
    let f = h.fase % 0.5; if (p && P.apoio < 0.5 && f > P.apoio) h.voo = Math.pow(Math.sin(Math.PI * (f - P.apoio) / (0.5 - P.apoio)), 2) * 2.4 * P.r;      // correndo, há um instante com os dois pés no ar
    if (p) bal = 3.6 * P.r * (0.5 + 0.5 * Math.cos(Math.PI * 4 * (h.fase - (P.apoio + 0.5) / 2)));      // o corpo sobe e desce numa onda contínua: o ponto mais alto é o meio do salto
  } else alvo = [{ x: s * (p ? 3.6 : 5.5), a: 0 }, { x: s * (p ? -3.6 : -5), a: 0 }];
  let andou = h.x - (h.xpe === undefined ? h.x : h.xpe); h.xpe = h.x; alvo.forEach(function (o, i) { o.y = (o.y || 0) + (ar ? 0 : chao(o.x)); if (h.mescla > 0) { let k = 1 / h.mescla, a = h.pe[i]; o.x = mistura(a.x - andou, o.x, k); o.y = mistura(a.y, o.y, k); o.a = mistura(a.a, o.a, k); } }); h.pe = alvo; if (h.mescla) h.mescla--;
  h.bal += (bal - h.bal) * 0.6; h.cab += (h.bal - h.cab) * 0.3;      // a cabeça acompanha o corpo com um pequeno atraso
  // a cabeça vira primeiro, depois o corpo e, por último, a mala
  let olha = h.freio ? -h.freio : s, corpo = h.freio ? (v < h.c.vel * 0.45 ? 0.15 : 0.8) * h.freio : s * (v > 0.15 || ar ? 0.9 : 0.72), lento = p ? 1 : 0.62; h.gc = rumo(h.gc, olha * 0.92, (h.pivo || h.freio ? 0.15 : 0.24) * lento); h.g = rumo(h.g, corpo, (h.pivo || h.freio ? 0.105 : 0.17) * lento); h.gm += (h.g - h.gm) * 0.16;
  let q = h.pivo ? 1 - h.pivo / h.c.giro : 0, ag = h.freio ? mistura(7, 2, v / h.c.vel) : h.pivo ? mistura(9, 6, q) : 0; h.agacha += (ag - h.agacha) * 0.22;      // o corpo abaixa para juntar força
  let i = h.freio ? -h.freio * 0.34 : h.pivo ? s * mistura(0.05, 0.42, q) : ar ? s * 0.08 : s * P.r * (p ? 0.13 : 0.07); h.incl += (i - h.incl) * 0.26;
}
function pernas(h) {                      // o ciclo das pernas anda com a distância, não com o relógio: por isso os pés não patinam
  let v = Math.abs(h.vx), noChao = h.chao || h.escada, p = passada(h), antes = h.fase, andando = noChao && v > 0.15 && !h.freio && !h.pivo;
  if (andando) { if (h.parado) { h.mescla = Math.max(h.mescla, 6); h.parado = 0; } h.fase = (h.fase + v / (2 * p.L / p.apoio)) % 1; if (Math.floor(antes * 2) !== Math.floor(h.fase * 2)) { avisar("passo", h.x); h.vsobe += h.quem === "p" ? 0.5 : 1.3; } }
  else if (!h.freio && !h.pivo) { if (!h.parado) h.mescla = Math.max(h.mescla, 8); h.parado++; if (noChao) h.fase = 0; }
  if (!!noChao !== h.tocava) h.mescla = 5; h.tocava = !!noChao; h.pouso = Math.max(0, h.pouso - 0.9);
  // molas: a barra do sobretudo, a mala e a lanterna chegam sempre um pouco depois do corpo
  let vento = -(h.x - h.px); h.vbarra += (vento * 1.5 - h.barra) * 0.16; h.vbarra *= 0.8; h.barra += h.vbarra;
  h.vsobe += (limite(-(h.y - h.py), -9, 9) * (noChao ? 0 : 0.9) - h.sobe) * 0.24; h.vsobe *= 0.72; h.sobe += h.vsobe;
  h.vlanterna += (vento * 0.1 - h.lanterna) * 0.09 + (h.vsobe * 0.01); h.vlanterna *= 0.93; h.lanterna += h.vlanterna; posar(h);
  h.escuro = noPreto(h); h.oculto = h.escuro && !!noChao && Math.abs(h.vx) < 0.5 && !h.pego; if (--h.pisca < -entre(90, 400)) h.pisca = 7;
}
function noPreto(h) { return F.blocos.some(function (b) { return b[1] >= 40 && h.x > b[0] + 7 && h.x < b[0] + b[1] - 7 && h.y - h.c.altura + 8 > b[2] && h.y <= b[3] + 1; }); }
// ======== desenho dos heróis ========
function membro(ctx, x1, y1, x2, y2, l1, l2, lado, w1, w2) {      // dois ossos: acha o joelho (ou o cotovelo) e desenha
  let dx = x2 - x1, dy = y2 - y1, d = limite(Math.hypot(dx, dy), 0.1, l1 + l2 - 0.2), a = Math.atan2(dy, dx), b = Math.acos(limite((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * lado, jx = x1 + Math.cos(a - b) * l1, jy = y1 + Math.sin(a - b) * l1, fx = x1 + Math.cos(a) * d, fy = y1 + Math.sin(a) * d;
  linha(ctx, [x1, y1, jx, jy], w1); linha(ctx, [jx, jy, fx, fy], w2); return [fx, fy];
}
function sapato(ctx, x, y, a, s, n) { ctx.save(); ctx.translate(x, y); ctx.scale(Math.sign(s) * Math.max(0.55, Math.abs(s)), 1); ctx.rotate(a); poli(ctx, ctx.strokeStyle, [-2.6 * n, -4, 2 * n, -4, 7 * n, -1.4, 7 * n, 0, -3 * n, 0]); ctx.restore(); }
function perna(ctx, qx, qy, f, l1, l2, s, g, w1, w2, n, reta) {      // devolve o joelho e um ponto logo abaixo dele, onde o casaco termina
  let tx = f.x - Math.sin(f.a) * 2 * s, ty = f.y - 3 - Math.max(0, Math.sin(f.a)) * 4, dx = tx - qx, dy = ty - qy, d = limite(Math.hypot(dx, dy), 0.1, l1 + l2 - 0.1), a = Math.atan2(dy, dx), b = Math.acos(limite((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * s * Math.max(0.35, Math.abs(g)), kx = qx + Math.cos(a - b) * l1, ky = qy + Math.sin(a - b) * l1, px = qx + Math.cos(a) * d, py = qy + Math.sin(a) * d;
  if (reta) osso(ctx, [qx, qy, kx, ky, px, py], [w1 + 1, w1, w2]); else { linha(ctx, [qx, qy, kx, ky], w1); linha(ctx, [kx, ky, px, py], w2); } sapato(ctx, px, py + 3, f.a, g, n); return { kx: kx, ky: ky, x: mistura(kx, px, 0.5), y: mistura(ky, py, 0.5) };
}
function olhos(ctx, h, x, y, g, t) {      // dois quadrados brancos. Diante do preto, é só o que se vê
  if (h.pisca > 0) return; let e = h.escuro || h.pego ? 1.35 : 1, d = t * (0.62 + 0.75 * (1 - Math.abs(g))) * e; ctx.fillStyle = h.corDosOlhos || "#fff"; [-1, 1].forEach(function (l) { ctx.fillRect(x + g * 2.1 + l * d - t * e / 2, y - t * e / 2, t * e, t * e); });
}
function desenharProfessor(ctx, h, cor) {      // só linhas retas: planos recortados, como no desenho original
  let ar = !h.chao && !h.escada, r = h.freio || h.pivo ? 0 : passada(h).r, g = h.g, s = g < 0 ? -1 : 1, fr = 1 - Math.abs(g), parado = !ar && !h.freio && !h.pivo && Math.abs(h.vx) < 0.15, resp = parado ? Math.sin(Q.tempo * 0.05) * 0.4 : 0, cai = ar ? limite(h.vy / 7, 0, 1) : 0, sobe = ar ? limite(-h.vy / 8, 0, 1) : 0;
  let qy = -mistura(28, 25.4, r) - h.bal + h.pouso * 0.7 + h.agacha, ci = Math.cos(h.incl), si = Math.sin(h.incl), V = function (x, y) { y += resp; return [x * ci - y * si, qy + x * si + y * ci]; };
  ctx.save(); ctx.strokeStyle = ctx.fillStyle = cor; let pes = h.pe.map(function (p) { return { x: p.x, y: p.y - h.voo, a: p.a }; });
  let A = perna(ctx, 1.4 * s, qy, pes[0], 13.5, 13.5, s, g, 5, 3.8, 1, true), B = perna(ctx, -1.4 * s, qy, pes[1], 13.5, 13.5, s, g, 5, 3.8, 1, true), E = A.x < B.x ? A : B, D = A.x < B.x ? B : A;
  // cada braço é um par de ângulos: o do ombro (0 = solto para baixo, positivo = para a frente) e o do cotovelo, que só dobra para a frente.
  // na corrida, os dois cotovelos passam à mesma altura; atrás, o antebraço desce, e à frente ele avança
  let W = mistura(5.6, 8, fr), o = Math.sin(h.fase * Math.PI * 2 + 0.9) * r, balanca = function (q) { return [mistura(0.08, -0.12, r) + 0.72 * q, mistura(0.35, 1.25, r) + 0.42 * q]; }, m = [balanca(o), balanca(-o)];
  if (parado) m = [[0.2, 0.5], [-0.16, 0.3]]; if (h.freio) { let f = h.freio * s; m = [[0.95 * f, 0.7], [-0.9 * f, 0.5]]; } if (h.pivo) { let q = 1 - h.pivo / h.c.giro; m = [[mistura(0.2, 1, q), 1.1], [mistura(-0.3, -1.05, q), 0.9]]; } if (ar) m = [[1.1 + sobe * 0.7 + cai * 0.7, 0.7], [-0.9 - cai * 0.8, 0.5]]; if (parado && h.parado > 300 && h.parado % 560 < 80) m[0] = [1.2, 1.9];
  if (!h.maos) h.maos = m; h.maos = h.maos.map(function (a, i) { return [a[0] + (m[i][0] - a[0]) * 0.4, a[1] + (m[i][1] - a[1]) * 0.4]; });
  let vira = limite(g * 1.15, -1, 1), braco = function (i, x) { let a = h.maos[i][0], b = a + h.maos[i][1], O = [x, -12.4], C = [x + Math.sin(a) * 7.6 * vira, O[1] + Math.cos(a) * 7.6], M = [C[0] + Math.sin(b) * 7.4 * vira, C[1] + Math.cos(b) * 7.4], F = [M[0] + Math.sin(b) * 2.8 * vira, M[1] + Math.cos(b) * 2.8]; O = V(O[0], O[1]); C = V(C[0], C[1]); M = V(M[0], M[1]); F = V(F[0], F[1]); osso(ctx, [O[0], O[1], C[0], C[1], M[0], M[1]], [5, 4.2, 3.2]); osso(ctx, [M[0], M[1], (M[0] + F[0]) / 2, (M[1] + F[1]) / 2, F[0], F[1]], [2.6, 4, 2.4]); };
  braco(1, -s * (0.8 + W * 0.7 * fr)); braco(0, s * (0.8 + W * 0.7 * fr));
  // o sobretudo: ombros marcados, cintura e uma saia que veste as pernas até abaixo dos joelhos
  let cin = mistura(4.6, 5.8, fr), tr = -0.9 * g, lag = limite(h.barra * 0.42, -4.5, 4.5), ab = 3 + (parado ? 0.8 : 0) + cai * 0.8, sb = cai * 2.5 - sobe * 1.5, cE = V(-cin + tr, -2), cD = V(cin + tr * 0.4, -2), eE = [E.x - ab + lag, E.y - sb], eD = [D.x + ab + lag, D.y - sb], P = [], j = function (q) { P.push(q[0], q[1]); }, barra = function (k, d) { j([mistura(eE[0], eD[0], k), mistura(eE[1], eD[1], k) + d]); };
  j(V(-2.6, -16.4)); j(V(-W + tr + 1, -14.8)); j(V(-W + tr - 0.4, -11.5)); j(cE); j([Math.min(cE[0] - 1, E.kx - 3.4), E.ky - 1.5]); j(eE); barra(0.26, 2.2); barra(0.5, 0.4); barra(0.74, 2.4); j(eD); j([Math.max(cD[0] + 1, D.kx + 3.4), D.ky - 1.5]); j(cD); j(V(W + 0.2, -10.5)); j(V(W - 1, -14.8)); j(V(2.6, -16.4)); poli(ctx, cor, P);
  // a cabeça: pescoço, gola, queixo, nariz e o chapéu de aba curta e reta
  let c = V(0.8 * g, -15.4), G = h.gc; ctx.translate(c[0], c[1] + h.bal - h.cab); ctx.rotate(h.incl * 0.35 + (parado && h.parado % 420 > 350 ? -0.1 * s : 0)); poli(ctx, cor, [-4.6 - g, 2.6, -4 - g * 1.4, -2.6, -1.8, -0.6, 2, -0.6, 4 - g, -2, 4.6, 2.6]);
  poli(ctx, cor, [-2.2, 2.4, -3.3, -3.4, -3.3, -9, 3.3, -9, 3.4 + 0.4 * G, -3.4, 2 + 1.6 * G, -0.6, -1 + 1.6 * G, -0.4, 1.6, 2.4]); poli(ctx, cor, [2.6 * G, -7, 5.9 * G, -4.4, 2.8 * G, -3.4]);
  let cha = cai * 2.4; ctx.translate(0, -cha); poli(ctx, cor, [-8 + G * 0.4, -8.4, -4.6, -9.6, -4.3, -13.6, -2.2, -14.6, 0.4, -13.9, 2.6, -14.6, 4.3, -13.8, 4.7, -9.6, 8 + G * 0.9, -8.2, 7.4 + G * 0.9, -7.2, -7.4 + G * 0.4, -7.4]); ctx.translate(0, cha); olhos(ctx, h, 0.5 * G, -5.8, G, 1.9); ctx.restore();
}
function desenharAjudante(ctx, h, cor) {
  let ar = !h.chao && !h.escada, r = h.freio || h.pivo ? 0 : passada(h).r, g = h.g, s = g < 0 ? -1 : 1, fr = 1 - Math.abs(g), M = h.gm, k = h.coloca ? Math.sin(Math.PI * (1 - h.coloca / 24)) : 0, passo = Math.sin(h.fase * Math.PI * 4) * r, qy = -18 + h.pouso * 0.5 + k * 6 + passo * 1.2 + (r ? 0 : Math.sin(Q.tempo * 0.06) * 0.5) + h.agacha * 0.55, inc = h.incl + k * 0.22 * s;
  ctx.save(); ctx.strokeStyle = ctx.fillStyle = cor; ctx.lineCap = ctx.lineJoin = "round"; perna(ctx, -1.6 * s, qy, h.pe[1], 9.4, 9.4, s, g, 3.8, 3, 0.95); perna(ctx, 1.6 * s, qy, h.pe[0], 9.4, 9.4, s, g, 3.8, 3, 0.95); ctx.translate(0, qy); ctx.rotate(inc);
  // a mala, maior que ele, deitada sobre as costas: vira por último e balança a cada passo
  let q = limite(h.sobe, -7, 7) * 0.6; ctx.save(); ctx.translate(-7 * M, -28.4 + q); ctx.rotate(0.34 * M + q * 0.012 * s); ctx.scale(0.88, 0.88); poli(ctx, cor, [-17, -17, -15, -20, 15, -20, 17, -17, 17, 13, 15, 16, -15, 16, -17, 13]); [[-18, -14], [14, -14], [-18, 6], [14, 6]].forEach(function (p) { ctx.fillRect(p[0], p[1], 4, 5); }); linha(ctx, [-11, -25, 9, -25], 8); bola(ctx, 11 * (M < 0 ? -1 : 1), -26, 6.4, cor); linha(ctx, [-4, -29, -3, -33, 3, -33, 4, -29], 1.6);
  ctx.translate(-19 * (M < 0 ? -1 : 1) * Math.max(0.3, Math.abs(M)), -8); ctx.rotate(-0.3 * M - inc + limite(h.lanterna, -0.9, 0.9)); linha(ctx, [0, 0, 0, 7], 1.2); poli(ctx, cor, [-3.2, 9, 0, 6, 3.2, 9, 2.8, 17, -2.8, 17]); ctx.fillStyle = "#ffd76a"; ctx.fillRect(-1.5, 10.5, 3, 4.6); ctx.restore();
  // o corpo magro, dobrado para a frente sob o peso
  ctx.strokeStyle = ctx.fillStyle = cor; let nx = 11 * g, ny = -9 + fr; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-0.6 * s, 0); ctx.quadraticCurveTo(-5 * g, -15, nx, ny); ctx.stroke(); if (fr > 0.1) linha(ctx, [-6.5 * fr, -10, 6.5 * fr, -10], 5.5);
  // um braço vai para trás, de punho fechado, guardando a bagagem; o outro segura a mala por baixo. Só se soltam para armar, frear ou cair
  let tras = [-14.5 * M, -2.5 + passo * 1.2], cima = [2 * M, -16 + q], m = k ? [s * (11 + k * 5), 7 + k * 8] : ar ? [s * 14, -14 + Math.sin(Q.tempo * 0.6) * 5] : h.freio ? [h.freio * 14, -4] : cima; let f = membro(ctx, nx * 0.45, ny - 0.5, tras[0], tras[1], 9, 9.5, -s, 3.4, 2.8); bola(ctx, f[0], f[1], 2.7, cor); membro(ctx, nx * 0.75, ny + 1, m[0], m[1], 7.5, 8, -s, 3.2, 2.7);
  let G = h.gc; ctx.translate(nx + 5 * G, ny - 0.5 + fr * 2); ctx.scale(1.14, 1.14); ctx.rotate(-inc * 0.6 + (h.parado > 150 && h.parado % 360 > 290 ? -0.2 * s : 0)); linha(ctx, [-3.6 * G, 0.6, 0, 0], 3.4); poli(ctx, cor, [-3.6, 3, -4, -5, 4, -5, 4.2, 1, 2.4 + 1.4 * G, 4.6, -1 + 1.4 * G, 4.4]); poli(ctx, cor, [3 * G, -2.6, 7.4 * G, 0.4, 3.2 * G, 1.6]); poli(ctx, cor, [-4.8, -4, -3.8, -8.4, 3.8, -8.4, 4.8, -4, (4.8 + 3.4 * Math.abs(G)) * (G < 0 ? -1 : 1), -3.4, 0, -3]); olhos(ctx, h, 0.4 * G, -0.9, G, 1.7); ctx.restore();
}
function desenharHeroi(ctx, h) {
  if (h.po) return desenharPo(ctx, h); let y = h.y; ctx.save(); ctx.translate(h.x, y);
  if (h.quem === "p") desenharProfessor(ctx, h, "#000"); else desenharAjudante(ctx, h, "#000"); ctx.restore();
}
// ======== alienígena de muitos olhos: corpo e pescoço em curvas, patas que afinam até a ponta ========
function tentaculo(ctx, x0, y0, x1, y1, x2, y2, x3, y3, g0, g1) {      // uma curva que afina
  let px = x0, py = y0; for (let i = 1; i <= 9; i++) { let q = i / 9, u = 1 - q, x = u * u * u * x0 + 3 * u * u * q * x1 + 3 * u * q * q * x2 + q * q * q * x3, y = u * u * u * y0 + 3 * u * u * q * y1 + 3 * u * q * q * y2 + q * q * q * y3; ctx.lineWidth = mistura(g0, g1, q); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke(); px = x; py = y; }
}
function pata(ctx, x0, y0, jx, jy, x1, y1, g) {      // uma pata que afina até a ponta; o joelho puxa a curva, e o comprimento não muda
  let E = [], D = [], n = 10; for (let i = 0; i <= n; i++) { let q = i / n, u = 1 - q, cx = mistura(jx, x1, 0.22), cy = mistura(jy, y1, 0.22), ax = mistura(x0, jx, 0.8), ay = mistura(y0, jy, 0.8), x = u * u * u * x0 + 3 * u * u * q * ax + 3 * u * q * q * cx + q * q * q * x1, y = u * u * u * y0 + 3 * u * u * q * ay + 3 * u * q * q * cy + q * q * q * y1, dx = 3 * u * u * (ax - x0) + 6 * u * q * (cx - ax) + 3 * q * q * (x1 - cx), dy = 3 * u * u * (ay - y0) + 6 * u * q * (cy - ay) + 3 * q * q * (y1 - cy), d = Math.hypot(dx, dy) || 1, w = g * (1 - Math.pow(q, 1.25)) / 2; E.push(x - dy / d * w, y + dx / d * w); D.unshift(x + dy / d * w, y - dx / d * w); }
  poli(ctx, ctx.fillStyle, E.concat(D));
}
function novoAlien(x, rota, tipo) {       // rota: [[x, y], [x, y]...], por onde ele ronda. tipo: "vigia", "guarda", "cacador" ou "sentinela"
  let o = { rota: rota, tipo: tipo || "vigia", x: x, y: 0, vx: 0, dir: -1, modo: "ronda", t: 0, pes: [], abre: 1, olhar: { x: -1, y: 0 }, n: entre(0, 9), corpo: 0, vcorpo: 0, incl: 0 }; o.y = yDaRota(o, x);
  [-22, -9, 9, 22].forEach(function (d) { o.pes.push({ d: d, x: x + d, y: yDaRota(o, x + d), t: 1, x0: 0, y0: 0, x1: 0, y1: 0 }); }); return o;
}
function yDaRota(a, x) { let r = a.rota; if (x <= r[0][0]) return r[0][1]; for (let i = 1; i < r.length; i++) if (x <= r[i][0]) return mistura(r[i - 1][1], r[i][1], (x - r[i - 1][0]) / (r[i][0] - r[i - 1][0])); return r[r.length - 1][1]; }
function rondar(a) {                      // só a ronda; perseguir é regra de cada jogo. Quem persegue muda a.modo para "caca" e dá a velocidade em quer
  a.t++; let ini = a.rota[0][0], fim = a.rota[a.rota.length - 1][0]; if (a.x <= ini + 4) a.dir = 1; if (a.x >= fim - 4) a.dir = -1; a.vx = rumo(a.vx, a.tipo === "sentinela" ? 0 : a.dir * ALIEN.ronda, 0.2); a.x = limite(a.x + a.vx, ini, fim); a.y = yDaRota(a, a.x); passosDoAlien(a);
  let an = Math.atan2(8 + Math.sin(a.t * 0.03) * 30, a.dir * 90); a.olhar.x += (Math.cos(an) - a.olhar.x) * 0.16; a.olhar.y += (Math.sin(an) - a.olhar.y) * 0.16;
}
function passosDoAlien(a) {               // as patas se revezam em dois pares. O ciclo anda com a distância: enquanto apoia, a ponta não sai do lugar
  let v = Math.abs(a.vx), s = Math.sign(a.vx) || a.dir, volta = mistura(28, 41, limite(v / ALIEN.caca, 0, 1)), alcance = volta / 4, andando = v > 0.25; a.fase = ((a.fase || 0) + v / volta) % 1;
  a.pes.forEach(function (p, i) {
    let f = (a.fase + (i % 2) * 0.5 + i * 0.035) % 1, ideal = a.x + p.d * (1 - 0.25 * limite(v / ALIEN.caca, 0, 1)); if (p.t >= 1 && andando && f < 0.5 && !p.jaFoi) { p.t = 0; p.x0 = p.x; p.y0 = p.y; p.jaFoi = true; } if (f >= 0.5) p.jaFoi = false;
    if (p.t >= 1 && !andando && Math.abs(p.x - ideal) > 5 && !a.pes.some(function (q) { return q.t < 1; })) { p.t = 0; p.x0 = p.x; p.y0 = p.y; }
    if (p.t < 1) {
      p.t = andando ? Math.max(p.t + 0.03, Math.min(1, f < 0.5 ? f * 2 : 1)) : p.t + 0.13; if (p.t >= 1) { p.t = 1; avisar("pata", a.x); } p.x1 = ideal + (andando ? s * (alcance + (1 - p.t) * volta / 2) : 0); p.y1 = yDaRota(a, p.x1);
      let q = macio(p.t); p.x = mistura(p.x0, p.x1, q); p.y = mistura(p.y0, p.y1, q) - Math.sin(Math.PI * Math.pow(p.t, 0.6)) * (9 + v * 0.8);
    }
  });
  // o tronco sobe a cada par que empurra, gira de leve, e a cabeça vem atrás
  let onda = a.fase * Math.PI * 4, k = Math.min(1, v / 1.5); a.vcorpo += (Math.sin(onda) * (1.6 + v * 0.35) * k + Math.sin(Q.tempo * 0.06 + a.n) * 1.2 * (1 - k) - a.corpo) * 0.3; a.vcorpo *= 0.62; a.corpo += a.vcorpo; a.gira = Math.sin(a.fase * Math.PI * 2) * 0.16 * k;
  a.baly = (a.baly || 0) + (-a.vcorpo * 2.2 - (a.baly || 0)) * 0.25; a.balx = (a.balx || 0) + (Math.sin(a.fase * Math.PI * 2 - 0.8) * 3 * k - (a.balx || 0)) * 0.3; a.incl += (limite(a.vx * 0.055, -0.3, 0.3) - a.incl) * 0.12;
}
function desenharAlien(ctx, a, cor) {     // desfeito pelo Ankh, vira pó como os heróis
  if (a.po) return desenharPo(ctx, a);
  // aqui x e y já são os do mundo, porque as pontas ficam plantadas nele
  let cx = a.x, cy = a.y - 22 + a.corpo, pr = a.modo === "preso", treme = pr ? Math.sin(Q.tempo * 1.1) * (a.t > 330 ? 2.6 : 0.9) : 0, hx = cx + a.incl * 26 + treme + (a.balx || 0), hy = cy - 20 + (a.baly || 0); ctx.strokeStyle = ctx.fillStyle = cor; ctx.lineCap = "round";
  a.pes.forEach(function (p, i) { let l = Math.sign(p.d), bx = cx + p.d * 0.32, by = cy + 1, dx = p.x - bx, dy = p.y - by, L1 = i % 3 ? 12 : 15, L2 = i % 3 ? 17 : 21, d = limite(Math.hypot(dx, dy), 4, L1 + L2 - 0.4), an = Math.atan2(dy, dx), b = Math.acos(limite((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)); pata(ctx, bx, by, bx + Math.cos(an - b * l) * L1 * 1.25, by + Math.sin(an - b * l) * L1 * 1.25, bx + Math.cos(an) * d, by + Math.sin(an) * d, 5.8); });
  ctx.beginPath(); ctx.ellipse(cx + treme * 0.5, cy, 10, 6.4, a.incl * 0.4 + (a.gira || 0), 0, 7); ctx.fill(); ctx.lineWidth = 8.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx - a.incl * 10, cy - 10, hx, hy); ctx.stroke();
  let furia = a.modo === "caca" || a.modo === "susto" ? 1 : 0, pontas = [];
  [[-1, 0.5], [1, 0.62], [-1, -0.25], [1, -0.35]].forEach(function (b, i) {
    let o = Math.sin(Q.tempo * (pr ? 0.4 : 0.07 + furia * 0.12) + i * 1.9 + a.n) * 5, ex = hx + b[0] * (31 - i * 1.5) + o * 0.7, ey = hy - b[1] * 26 - 2 + Math.cos(Q.tempo * 0.06 + i * 2.1) * 5; if (furia) { ex = mistura(ex, hx + a.dir * (30 - i * 5), 0.45); ey = mistura(ey, hy - 14 + i * 7, 0.5); }
    tentaculo(ctx, hx + b[0] * 4, hy + 4, hx + b[0] * 20, hy + 12 + o, ex - b[0] * 14, ey + 13, ex, ey, 5.4, 2.6); bola(ctx, ex, ey, 4.4, cor); pontas.push([ex, ey, 2.6]);
  });
  bola(ctx, hx, hy, 11, cor); [[-9, -4], [-4, -10], [4, -10], [9, -4], [-5, -1], [1, -4], [6, 2]].forEach(function (p, i) { bola(ctx, hx + p[0], hy + p[1], 4.6, cor); pontas.push([hx + p[0] * 1.03, hy + p[1], i < 4 ? 2.9 : 2.5]); });
  // olhos: quadrados brancos, sempre de pé, mesmo quando o corpo se inclina
  let branco = a.tipo === "cacador" ? "#ffd23c" : "#fff", palpebra = a.tipo === "guarda" ? 0.5 : 1; pontas.forEach(function (p, i) { if ((Q.tempo + i * 37 + Math.floor(a.n * 50)) % 230 < 6) return; let R = p[2] * a.abre * 0.86, n = i < 4 ? 0 : 1.6; let x = p[0] + a.olhar.x * n - R, y = p[1] + a.olhar.y * n - R, q = R * 0.62; ctx.fillStyle = branco; ctx.fillRect(x, y + R * 2 * (1 - palpebra), R * 2, R * 2 * palpebra); if (a.tipo === "sentinela") return; ctx.fillStyle = "#000"; ctx.fillRect(x + (R * 2 - q) * (0.5 + a.olhar.x * 0.3), palpebra < 1 ? y + R * 1.2 : y + (R * 2 - q) * (0.5 + a.olhar.y * 0.3), q, q); });      // caçador: olhos amarelos. guarda: pálpebras pesadas. sentinela: olhar vazio
}
// ======== a desintegração: uma linha acesa varre o corpo e a silhueta se solta em quadradinhos. Os olhos ficam por último ========
const PO = { some: 74, volta: 34, lado: 2.4, varre: 26, olhos: 50 };      // quadros até sumir de vez, quadros para se recompor, tamanho do grão, quanto dura a varredura, e quando os olhos se apagam
function virarPo(h, dir, volta, desenho, W, H) {      // serve para os heróis e para os aliens
  W = W || 110; H = H || 116; let e = 3, novo = function () { let c = document.createElement("canvas"); c.width = W * e; c.height = H * e; return c; }, inteiro = novo(), x = inteiro.getContext("2d", { willReadFrequently: true }), pisca = h.pisca, po = h.po, ren = h.renasce, pego = h.pego, g = Math.round(PO.lado * e), L = [];
  h.pisca = 0; h.po = null; h.renasce = 0; h.pego = 0; x.scale(e, e); x.translate(W / 2 - h.x, H - 14 - h.y); if (desenho) desenho(x); else desenharHeroi(x, h); h.pisca = pisca; h.po = po; h.renasce = ren; h.pego = pego;
  let d = x.getImageData(0, 0, W * e, H * e).data, x1 = W * e, x2 = 0, y1 = H * e, y2 = 0;
  for (let j = 0; j + g <= H * e; j += g) for (let i = 0; i + g <= W * e; i += g) {      // cada grão guarda a sua cor
    let cheio = 0, claro = 0, k = 0; for (let v = 0; v < g; v += 2) for (let u = 0; u < g; u += 2) { let q = ((j + v) * W * e + i + u) * 4; if (d[q + 3] > 90) { cheio++; k = q; if (d[q] + d[q + 1] + d[q + 2] > 720) claro++; } }
    if (!cheio) continue; x1 = Math.min(x1, i); x2 = Math.max(x2, i); y1 = Math.min(y1, j); y2 = Math.max(y2, j); L.push({ i: i, j: j, olho: claro > 1, meio: claro > cheio * 0.5, cor: "rgb(" + d[k] + "," + d[k + 1] + "," + d[k + 2] + ")" });
  }
  L.forEach(function (p) {
    let u = (p.i - x1) / Math.max(1, x2 - x1), v = (p.j - y1) / Math.max(1, y2 - y1); if (dir < 0) u = 1 - u; p.x = p.i / e - W / 2; p.y = p.j / e - H + 14; p.dx = p.dy = 0; p.t = -1; p.vida = entre(20, 36); p.vx = dir * entre(0.3, 1.7); p.vy = entre(-1.5, 0.1); p.onda = entre(0, 6.3);
    p.em = volta ? (p.olho ? 0 : 2 + (1 - v) * 14 + entre(0, 5)) : p.olho ? PO.olhos + entre(0, 2) : 2 + (u * 0.75 + v * 0.25) * PO.varre + entre(0, 6); if (volta) { p.ox = -dir * entre(10, 46); p.oy = -entre(14, 60); }
  });
  let corpo = volta ? novo() : inteiro; return { L: L, corpo: corpo, x: corpo.getContext("2d"), inteiro: inteiro, volta: volta, W: W, H: H, e: e, g: g, t: 0 };
}
function soprar(h) {                      // a cada quadro: solta ou encaixa os grãos da vez
  let P = h.po, t = ++P.t; P.L.forEach(function (p) {
    if (P.volta) { if (p.t < 0 && t >= p.em) p.t = 0; if (p.t >= 0 && p.t < 13 && ++p.t === 13) P.x.drawImage(P.inteiro, p.i, p.j, P.g, P.g, p.i, p.j, P.g, P.g); return; }
    if (p.t < 0) { if (t < p.em) return; p.t = 0; if (!P.x.setT) { P.x.setTransform(1, 0, 0, 1, 0, 0); P.x.setT = true; } P.x.clearRect(p.i, p.j, P.g, P.g); }
    p.t++; if (p.olho) return; p.vx *= 1.015; p.vy -= 0.035; p.dx += p.vx + Math.sin(p.onda + p.t * 0.16) * 0.5; p.dy += p.vy + Math.cos(p.onda + p.t * 0.12) * 0.35;
  });
}
function desenharPo(ctx, h) {
  let P = h.po, l = PO.lado, fogo = rosa(); ctx.save(); ctx.translate(h.x, h.y); ctx.drawImage(P.corpo, -P.W / 2, -P.H + 14, P.W, P.H);
  P.L.forEach(function (p) {
    let k = l; if (P.volta) { if (p.t < 0 || p.t >= 13) return; let q = 1 - macio(p.t / 13); ctx.fillStyle = p.olho ? "#fff" : p.t > 9 ? fogo : p.cor; k = l * (1 - q * 0.6); ctx.fillRect(p.x + p.ox * q, p.y + p.oy * q, k, k); return; }
    if (p.t < 0) { if (!p.olho && p.em - P.t < 4) { ctx.fillStyle = fogo; ctx.fillRect(p.x, p.y, l + 0.2, l + 0.2); } return; }      // a linha acesa, pouco antes de se soltar
    if (p.olho) { if (p.meio && p.t < 5) { ctx.fillStyle = "#fff"; ctx.fillRect(p.x, p.y + l * p.t * 0.1, l, l * (1 - p.t * 0.2)); } return; }      // os olhos se fecham
    if (p.t > p.vida) return; k = l * (1 - Math.pow(p.t / p.vida, 1.6)); ctx.fillStyle = p.t < 6 ? fogo : p.cor; ctx.fillRect(p.x + p.dx + (l - k) / 2, p.y + p.dy + (l - k) / 2, k, k);
  }); ctx.restore();
}
function desfazer(h, dir) { if (h.pego) return; h.po = virarPo(h, dir || h.dir, false); h.pego = 1; h.vx = h.vy = 0; h.freio = h.pivo = 0; h.chao = h.escada = null; }
function refazer(h, x, y) { Object.assign(h, novoHeroi(h.quem, x, y)); h.chao = apoioEm(x, y, 12); let fala = avisar; avisar = function () {}; for (let i = 0; i < 45; i++) andar(h, { lado: 0 }); avisar = fala; h.po = virarPo(h, h.dir, true); h.pego = PO.some; }
function sumir(h) { h.pego++; if (h.pego === PO.some) refazer(h, h.volta[0], h.volta[1]); if (h.pego > PO.some + PO.volta) { h.pego = 0; h.po = null; } else soprar(h); }      // some, volta em h.volta e se recompõe, já parado
Object.assign(VETORIAL, { PROFESSOR, AJUDANTE, ALIEN, PO, terreno, ouvir, novoHeroi, apoioEm, andar, desenharProfessor, desenharAjudante, desenharHeroi, tentaculo, pata, novoAlien, rondar, desenharAlien, virarPo, soprar, desenharPo, desfazer, refazer });
})();
