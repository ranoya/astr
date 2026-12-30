// VETORIAL COM TEXTURAS: o estilo do BlackFox. Figuras de geometria forte e cor sólida sobre um chão feito de texturas:
// linhas, pontos, losangos e quadradinhos, com vãos por onde se vê o que está embaixo. Saiu do jogo, sem reescrever.
// Funciona sozinho, em qualquer contexto 2D: não precisa do base.js. Tudo fica dentro de TEXTURAS.
//
//   TEXTURAS.tema("snow");  TEXTURAS.sortear(7);                       // cores; e o terreno (o mesmo número, o mesmo terreno)
//   // a cada passo do jogo:  TEXTURAS.andar(2);                       // o chão e as nuvens descem 2
//   // no desenho, de baixo para cima, com o (0, 0) no centro da tela:
//   TEXTURAS.quadro({ l: -350, r: 350, t: -200, b: 200 }, 0);          // o que aparece, e o x que a tela acompanha
//   TEXTURAS.terreno(ctx);  TEXTURAS.sombrasDasNuvens(ctx);
//   TEXTURAS.sombra(nave);  ... as figuras em COR.sombra, em nave.x + nave.sx, nave.y + nave.sy
//   TEXTURAS.nuvens(ctx, false);  ... as figuras  ...;  TEXTURAS.nuvens(ctx, true);
const TEXTURAS = (function () {
const LARGURA = 4800;                     // distância até o cenário se repetir, na horizontal
const LT = 8800, RELEVO = LARGURA / LT;   // o terreno é desenhado com LT de largura (múltiplo de 8800) e encolhido para caber: aqui, 55%
let ladrilhos = new Map(), semente = 1, tempo = 0, rolagem = 0, cam = { x: 0 }, vista = { l: -400, r: 400, t: -300, b: 300 };

// ---- cores ----
const PRETO = "#141517", COR = {};
const CLARO = { escuro: false, fundo: "#f7f8fa", tinta: "#26282b", nave: PRETO, inimigo: PRETO, sombra: "rgba(38,40,43,0.30)", sombraChao: "rgba(38,40,43,0.20)", tom: 0.2, mata: "#a4a4a6", agua: "#b9cbd1", brilho: "#ffffff",
  nuvem: "#7d7f88", nuvemForte: 0.42, nuvemSombra: 0.1, portador: "#e88a00", perigo: "#dc3b2a", lava: "#ff0000", cume: "#a0a0a0", raio: "#4b3cff", clarao: "#ffffff", matiz: null };
const ESCURO = Object.assign({}, CLARO, { escuro: true, cume: null, fundo: "#141519", tinta: "#d9dae0", nave: "#f4f4f6", inimigo: "#f4f4f6", sombra: "rgba(0,0,0,0.5)", sombraChao: "rgba(0,0,0,0.38)", tom: 0.42, mata: "#5b5d66", agua: "#24485a", nuvem: "#ffffff", nuvemForte: 0.3, nuvemSombra: 0.3, raio: "#9fb2ff" });
const TEMAS = {
  snow: { nome: "Snow", cores: CLARO },
  night: { nome: "Night", cores: ESCURO },
  infrared: { nome: "Infrared", cores: Object.assign({}, ESCURO, { fundo: "#220b0c", tinta: "#d0463f", nave: "#fff3f0", inimigo: "#fff3f0", mata: "#8b2e2e", agua: "#5e2020", brilho: "#ffd3cb", sombra: "rgba(10,0,0,0.55)", sombraChao: "rgba(10,0,0,0.45)", nuvem: "#b83c3c", nuvemForte: 0.52, portador: "#ff9c7a", perigo: "#ff5140", raio: "#ff9d85", clarao: "#ffe6e0", matiz: [350, 45] }) },
  terracota: { nome: "Terracota", cores: Object.assign({}, CLARO, { agua: "#dbb7a5", brilho: "#000000" }) },
  military: { nome: "Military", cores: Object.assign({}, CLARO, { fundo: "#eef0e6", cume: "#a2a98e", tinta: "#3b4f1e", mata: "#8f9e6e", agua: "#9cb47c", brilho: "#1f2813", sombra: "rgba(40,50,20,0.32)", sombraChao: "rgba(40,50,20,0.22)", nuvem: "#77805f" }) },
  riverraid: { nome: "River Raid", cores: Object.assign({}, CLARO, { fundo: "#6a9e41", cume: null, tinta: "#4a2708", mata: "#7b5226", agua: "#2730bd", brilho: "#ffffff", sombra: "rgba(22,36,8,0.40)", sombraChao: "rgba(22,36,8,0.30)", tom: 0.3, nuvem: "#ffffff", nuvemForte: 0.5, nuvemSombra: 0.16, portador: "#ffd21f", perigo: "#d8261c", raio: "#fff36b" }) }
};
// transparente: não pinta o fundo; a página aparece entre as linhas. Escolha "snow" para páginas claras e "night" para escuras
function tema(nome, transparente) { Object.assign(COR, TEMAS[nome].cores); if (transparente) COR.fundo = null; ladrilhos.clear(); }

// ---- contas ----
function entre(a, b) { return a + Math.random() * (b - a); }
function limite(v, a, b) { return Math.max(a, Math.min(b, v)); }
function dist(a, b) { let d = (a - b) % LARGURA; return d > LARGURA / 2 ? d - LARGURA : d < -LARGURA / 2 ? d + LARGURA : d; }   // o caminho mais curto de b até a
function acaso(i, j, s) {                 // sempre o mesmo número (0 a 1) para os mesmos i, j, s
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s + semente, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function ruido(x, y, casa, s) {           // relevo suave ao acaso; na horizontal, fecha em LT
  let n = LT / casa, u = x / casa, v = y / casa, i = Math.floor(u), j = Math.floor(v);
  u -= i; v -= j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  let a = ((i % n) + n) % n, b = (a + 1) % n;
  return (acaso(a, j, s) * (1 - u) + acaso(b, j, s) * u) * (1 - v) + (acaso(a, j + 1, s) * (1 - u) + acaso(b, j + 1, s) * u) * v;
}
function copias(x, folga, f) {            // chama f(x) para cada repetição de x que aparece na tela
  let k = Math.ceil((vista.l - folga - x) / LARGURA);
  for (x += k * LARGURA; x <= vista.r + folga; x += LARGURA) f(x);
}

// ======================================================================== O CHÃO
// Criado em faixas, conforme entra na tela. Cada faixa sorteia a altura numa grade, e o contorno sai daí. Cada tipo de
// terreno é uma textura: planície, linhas compridas e esparsas; areia, pontos; lavoura, linhas em pé; mata, losangos
// cheios com sombra; planalto, linhas cerradas; serra, riscos em diagonal e curvas de nível; água, cor chapada e brilhos.
const FAIXA = 220, CASA = 55, NC = LT / CASA, NL = FAIXA / CASA;
let faixas = {};
function aguaEm(x, y) {                   // positivo dentro d'água: três rios e alguns lagos
  let longe = function (c) { let d = (((x - c) % LT) + LT) % LT; return Math.min(d, LT - d); };
  let c = 600 + 260 * Math.sin(y / 760) + 150 * Math.sin(y / 331 + 1);
  let r1 = 1 - longe(c) / (120 + 130 * ruido(0, y, 400, 5)), r2 = 1 - longe(c + 2900 + 420 * Math.sin(y / 1130 + 2)) / (60 + 260 * ruido(800, y, 400, 6)), r3 = 1 - longe(c + 5700 + 500 * Math.sin(y / 890 + 4)) / (70 + 150 * ruido(1600, y, 400, 9));
  return Math.max(r1, r2, r3, (ruido(x, y, 400, 7) - 0.84) * 6) + (ruido(x, y, 100, 8) - 0.5) * 0.45;
}
function alturaBase(x, y, agua) {
  let h = 0.5 * ruido(x, y, 800, 1) + 0.33 * ruido(x, y, 275, 2) + 0.17 * ruido(x, y, 100, 3);
  return h - Math.max(0, agua + 0.9) * 0.4;
}
// percorre a área em que os valores da grade passam do nível: poligono(pontos) e margem(x1, y1, x2, y2)
function regiao(vals, cols, lins, casa, nivel, poligono, margem) {
  let P = function (c, l) { return [c * casa, l * casa, vals[l * (cols + 1) + c] - nivel]; };
  function triangulo(t) {
    let p = [], m = [];
    for (let i = 0; i < 3; i++) {
      let a = t[i], b = t[(i + 1) % 3];
      if (a[2] >= 0) p.push(a);
      if ((a[2] >= 0) !== (b[2] >= 0)) { let k = a[2] / (a[2] - b[2]), q = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; p.push(q); m.push(q); }
    }
    if (p.length > 2) poligono(p);
    if (m.length === 2 && margem) margem(m[0][0], m[0][1], m[1][0], m[1][1]);
  }
  for (let l = 0; l < lins; l++) {
    let ini = -1;
    for (let c = 0; c <= cols; c++) {
      let q = c < cols ? [P(c, l), P(c + 1, l), P(c + 1, l + 1), P(c, l + 1)] : null;
      if (q && q.every(function (v) { return v[2] >= 0; })) { if (ini < 0) ini = c; continue; }
      if (ini >= 0) { let f = c * casa; poligono([[ini * casa, l * casa], [f, l * casa], [f, (l + 1) * casa], [ini * casa, (l + 1) * casa]]); ini = -1; }
      if (q && q.some(function (v) { return v[2] >= 0; })) { triangulo([q[0], q[1], q[2]]); triangulo([q[0], q[2], q[3]]); }
    }
  }
}
function trechos(vals, nivel, y) {        // onde a linha de altura y passa por dentro da região
  let l = Math.min(NL - 1, Math.floor(y / CASA)), f = y / CASA - l, r = [], xa = 0, va, ini = null;
  let V = function (c, l) { return vals[l * (NC + 1) + c] - nivel; };
  va = V(0, l) * (1 - f) + V(0, l + 1) * f; if (va >= 0) ini = 0;
  function passo(x, v) {
    if ((v >= 0) !== (va >= 0)) { let q = xa + (x - xa) * va / (va - v); if (v >= 0) ini = q; else { r.push([ini, q]); ini = null; } }
    xa = x; va = v;
  }
  for (let c = 0; c < NC; c++) {
    passo((c + f) * CASA, V(c, l) * (1 - f) + V(c + 1, l + 1) * f);
    passo((c + 1) * CASA, V(c + 1, l) * (1 - f) + V(c + 1, l + 1) * f);
  }
  if (ini !== null) r.push([ini, LT]);
  return r;
}
function fechado(caminho) { return function (p) { caminho.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) caminho.lineTo(p[i][0], p[i][1]); caminho.closePath(); }; }
function aberto(caminho) { return function (a, b, c, d) { caminho.moveTo(a, b); caminho.lineTo(c, d); }; }

const PARTES = ["linhas", "lavoura", "sombraMata", "mata", "agua", "planalto", "texPlanalto", "serra", "texSerra", "curvas"];
const N1 = 0.5, N2 = 0.6;                 // alturas em que começam o planalto e a serra
function criarFaixa(n) {
  let topo = -(n + 1) * FAIXA, A = [], H = [], F = { brilhos: [], A: A, H: H };
  PARTES.forEach(function (k) { F[k] = new Path2D(); });
  for (let l = 0; l <= NL; l++) for (let c = 0; c <= NC; c++) {
    let x = (c % NC) * CASA, y = topo + l * CASA, a = aguaEm(x, y); A.push(a); H.push(alturaBase(x, y, a));
  }
  let sorte = 0, r = function () { return acaso(n, sorte++, 11); };
  let noChao = function (x, y) { let i = Math.round(y / CASA) * (NC + 1) + Math.round(x / CASA) % NC; return A[i] < -0.12 && H[i] < N1 - 0.02; };
  function traco(cam, x, larg, y) {       // um traço horizontal, que pode dar a volta no mundo
    x = ((x % LT) + LT) % LT;
    let fim = x + larg; cam.moveTo(x, y); cam.lineTo(Math.min(fim, LT), y);
    if (fim > LT) { cam.moveTo(0, y); cam.lineTo(fim - LT, y); }
  }
  // planície: linhas de espaçamento irregular; onde é areia, viram pontos; onde é mata, rareiam
  for (let y = 4 + r() * 14; y < FAIXA; y += 17 + 62 * Math.pow(r(), 1.6)) {
    let x0 = r() * LT;
    for (let x = x0; x < x0 + LT;) {
      let tipo = ruido(x, topo + y, 400, 21), larg = Math.min(x0 + LT - x, 60 + 640 * r() * r());
      if (tipo > 0.62) { larg = Math.min(larg, 200); for (let i = 0; i < larg; i += 12 + r() * 20) traco(F.linhas, x + i, 2.5, y); x += larg; }
      else { if (tipo < 0.36) larg = Math.min(larg, 40 + 50 * r()); traco(F.linhas, x, larg, y); x += larg + (tipo < 0.36 ? 60 : 8) + 70 * r() * r(); }
    }
  }
  // lavouras: retângulos de linhas em pé
  let plantado = [];
  for (let i = 0; i < 14; i++) {
    let w = 90 + Math.floor(r() * 12) * 12, h = 50 + r() * 90, x = r() * (LT - w), y = 8 + r() * (FAIXA - h - 16), t = ruido(x, topo + y, 400, 21);
    if (t < 0.4 || t > 0.6 || ![[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2], [w / 2, 0], [w / 2, h]].every(function (q) { return noChao(x + q[0], y + q[1]); })) continue;
    if (plantado.some(function (q) { return x < q[0] + q[2] + 12 && q[0] < x + w + 12; })) continue;
    plantado.push([x, y, w]);
    let passo = r() < 0.5 ? 6 : 12, inclina = (r() - 0.5) * 30; F.lavoura.rect(x, y, w, h);
    for (let a = 0; a <= w; a += passo) { F.lavoura.moveTo(limite(x + a, x, x + w), y); F.lavoura.lineTo(limite(x + a + inclina, x, x + w), y + h); }
  }
  // mata: copas sólidas, com sombra
  for (let i = 0; i < 900; i++) {
    let x = r() * LT, y = r() * FAIXA, s = 4 + r() * 7, t = ruido(x, topo + y, 400, 21) + (r() - 0.5) * 0.08;
    if (t > 0.35 || !noChao(x, y)) continue;
    [[F.sombraMata, 5, 9], [F.mata, 0, 0]].forEach(function (q) { fechado(q[0])([[x + q[1], y - s + q[2]], [x + s + q[1], y + q[2]], [x + q[1], y + s + q[2]], [x - s + q[1], y + q[2]]]); });
  }
  regiao(A, NC, NL, CASA, 0, fechado(F.agua), null);
  regiao(H, NC, NL, CASA, N1, fechado(F.planalto), null);
  regiao(H, NC, NL, CASA, N2, fechado(F.serra), null);
  [0.65, 0.7, 0.75].forEach(function (k) { regiao(H, NC, NL, CASA, k, function () {}, aberto(F.curvas)); });   // curvas de nível
  for (let y = 7; y < FAIXA; y += 15) trechos(H, N1, y).forEach(function (t) {                                    // planalto: linhas cerradas
    let fim = t[1] === LT ? LT : t[1] - 5;
    for (let x = t[0] ? t[0] + 5 : 0; x < fim;) { let f = Math.min(fim, x + 30 + r() * 260); aberto(F.texPlanalto)(x, y, f, y); x = f + 6 + r() * 26; }
  });
  for (let i = 0; i < 330; i++) {                                                                                 // serra: riscos em diagonal
    let x = r() * (LT - 40), y = r() * (FAIXA - 14), j = Math.round(y / CASA) * (NC + 1) + Math.round(x / CASA);
    if (H[j] > N2 + 0.02) for (let a = 0; a < 3; a++) aberto(F.texSerra)(x + a * 6, y + 12, x + a * 6 + 9, y);
  }
  for (let i = 0; i < 900 && F.brilhos.length < 80; i++) {
    let x = r() * LT, y = r() * FAIXA, j = Math.round(y / CASA) * (NC + 1) + Math.round(x / CASA);
    if (A[j] > 0.16) F.brilhos.push({ x: x, y: y, fase: r(), ritmo: 0.0025 + r() * 0.004, lado: r() < 0.8 ? 1 : -1 });
  }
  return F;
}
function altura(x, y) {                   // 0 planície e água, 1 planalto, 2 serra (x, y na tela)
  x /= RELEVO; let g = (y - rolagem) / RELEVO, n = Math.floor(-g / FAIXA), F = faixas[n]; if (!F) return 0;
  let c = Math.round((((x % LT) + LT) % LT) / CASA), l = Math.round((g + (n + 1) * FAIXA) / CASA), h = F.H[limite(l, 0, NL) * (NC + 1) + c];
  return h > N2 ? 2 : h > N1 ? 1 : 0;
}

// O terreno não é redesenhado a cada quadro: ele é pintado uma vez, em ladrilhos, e os ladrilhos é que descem na tela.
// De longe, cada ladrilho cobre uma área maior.
const SOMBRA_CIMA = 0.5, SOMBRA_BAIXO = 2, SOMBRA_RIO = 1 / 3;
let sombraViva = true, ritmo = { antes: 0, soma: 0, n: 0, media: 16 };
function vigiarRitmo() {                  // se o aparelho não dá conta (menos de 38 quadros por segundo), as sombras param de crescer
  let agora = performance.now(), d = agora - ritmo.antes; ritmo.antes = agora; if (d < 400) ritmo.media += (d - ritmo.media) * 0.03; if (!sombraViva || d > 400) return;
  ritmo.soma += d; if (++ritmo.n < 120) return;
  if (ritmo.soma / ritmo.n > 26) { sombraViva = false; ladrilhos.clear(); } ritmo.soma = ritmo.n = 0;
}
function pintarLadrilho(L, n, linhas, col, colunas, escala, perto) {
  let q = escala * RELEVO, w = LT / colunas, fino = Math.max(1, 0.55 / perto) / RELEVO, detalhe = perto > 0.3, M = {};
  L.escala = escala; L.cv.width = Math.max(1, Math.round(w * q)); L.cv.height = Math.max(1, Math.round(linhas * FAIXA * q));
  let c = L.cv.getContext("2d"), topo = -(n + linhas) * FAIXA;
  c.lineCap = "butt"; c.lineJoin = "round";
  PARTES.forEach(function (p) {           // junta as faixas vizinhas, para as sombras e as bordas passarem de um ladrilho a outro
    M[p] = new Path2D();
    for (let i = n - 1; i <= n + linhas; i++) (col === 0 ? [-1, 0] : col === colunas - 1 ? [0, 1] : [0]).forEach(function (volta) {     // nas pontas, também o outro lado do mundo
      M[p].addPath(faixas[i][p], new DOMMatrix([1, 0, 0, 1, volta * LT, -(i + 1) * FAIXA]));
    });
  });
  let risca = function (p, cor, larg, alfa) { c.strokeStyle = cor; c.lineWidth = larg; c.globalAlpha = alfa; c.stroke(M[p]); c.globalAlpha = 1; };
  let cheia = function (p, cor) { c.fillStyle = cor; c.fill(M[p]); };
  let recorta = function (p) { c.globalCompositeOperation = "destination-out"; cheia(p, "#000"); c.globalCompositeOperation = "source-over"; };     // apaga o que está embaixo: a superfície fica transparente
  c.setTransform(q, 0, 0, q, -col * w * q, -topo * q);
  risca("linhas", COR.tinta, fino, 0.6); risca("lavoura", COR.tinta, fino, 0.5);
  if (detalhe) cheia("sombraMata", COR.sombraChao); cheia("mata", COR.mata);
  cheia("agua", COR.agua);
  recorta("planalto"); risca("texPlanalto", COR.tinta, fino, detalhe ? 0.45 : 0.3);
  recorta("serra"); if (detalhe) risca("texSerra", COR.tinta, fino, 0.55); risca("curvas", COR.tinta, fino, 0.55);
  let z = Math.min(1, 1.5 / (window.devicePixelRatio || 1));     // numa tela muito densa, a sombra dispensa parte dos pontos
  // as silhuetas que fazem sombra neste ladrilho, com uma folga em cima e à esquerda, de onde vêm as sombras dos vizinhos
  L.fator = null; L.silhuetas = {}; L.w = Math.ceil(L.cv.width * z); L.h = Math.ceil(L.cv.height * z); L.mx = Math.ceil(14 * q * z * SOMBRA_BAIXO * 1.2) + 1; L.my = Math.ceil(28 * q * z * SOMBRA_BAIXO * 1.2) + 1;
  let c0 = Math.floor(col * NC / colunas) - 2, c1 = Math.ceil((col + 1) * NC / colunas) + 1;
  [["agua", "A", 0], ["planalto", "H", N1], ["serra", "H", N2]].forEach(function (k) {
    let dentro = 0, fora = 0;
    for (let i = n; i <= n + linhas; i++) for (let l = 0; l <= NL; l++) for (let x = c0; x <= c1; x++) if (faixas[i][k[1]][l * (NC + 1) + (x + NC) % NC] >= k[2]) dentro++; else fora++;
    if (!dentro || !fora) return;           // sem borda, não há sombra
    let m = L.silhuetas[k[0]] = document.createElement("canvas"), d; m.width = L.w + L.mx + 1; m.height = L.h + L.my + 1;
    d = m.getContext("2d"); let zx = q * L.w / L.cv.width, zy = q * L.h / L.cv.height; d.setTransform(zx, 0, 0, zy, L.mx - col * w * zx, L.my - topo * zy); d.fillStyle = "#000"; d.fill(M[k[0]]);
  });
  L.sombra = Object.keys(L.silhuetas).length ? document.createElement("canvas") : null; if (L.sombra) { L.sombra.width = L.w; L.sombra.height = L.h; L.unidade = q * z; }
}
// As sombras do terreno crescem conforme o trecho desce na tela e se afasta da luz: de SOMBRA_CIMA a SOMBRA_BAIXO vezes a
// medida básica. Cada ladrilho guarda a sua sombra pronta e só a refaz quando ela cresceu quase um pixel: assim, não pesa.
// No rio, que é fundo, é a margem de cima que faz sombra na água, com um terço da medida.
function sombrear(L, fator, cresce) {     // fator: o tamanho da sombra no alto do ladrilho; cresce: quanto aumenta por pixel
  let q = L.unidade, c = L.sombra.getContext("2d"), s = L.silhuetas; cresce *= L.cv.height / L.h;
  let passa = function (qual, modo, k) {  // k: 0 é a própria silhueta, no lugar; 1 é a sombra inteira
    if (!s[qual]) return; let u = 14 * q * k, v = 28 * q * k;
    c.globalCompositeOperation = modo; c.setTransform(1, 0, u * cresce, 1 + v * cresce, u * fator, v * fator); c.drawImage(s[qual], -L.mx, -L.my);
  };
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, L.w, L.h);
  passa("agua", "source-over", 0); passa("agua", "destination-out", SOMBRA_RIO);
  passa("planalto", "source-over", 1); passa("planalto", "destination-out", 0);
  passa("serra", "source-over", 1); passa("serra", "destination-out", 0);
  L.fator = fator;
}
// a água é uma cor chapada, com quadradinhos que andam devagar para o lado, ficam cada vez mais fortes e somem
function terreno(ctx) {
  vigiarRitmo();
  if (COR.fundo) { ctx.fillStyle = COR.fundo; ctx.fillRect(vista.l, vista.t, vista.r - vista.l, vista.b - vista.t); }
  let tr = ctx.getTransform(), escala = tr.a, perto = escala / (window.devicePixelRatio || 1), A = FAIXA * RELEVO;
  let colunas = perto > 0.6 ? 12 : perto > 0.3 ? 6 : 3, linhas = perto > 0.6 ? 1 : perto > 0.3 ? 2 : 4, lw = LARGURA / colunas, lh = A * linhas;
  let j0 = Math.floor((rolagem - vista.b) / lh), j1 = Math.floor((rolagem - vista.t) / lh), i0 = Math.floor(vista.l / lw), i1 = Math.floor(vista.r / lw), folga = 4;
  for (let n in faixas) if (+n < j0 * linhas - 3 || +n > (j1 + 1) * linhas + 3) delete faixas[n];
  for (let n = j0 * linhas - 1; n <= (j1 + 1) * linhas; n++) if (!faixas[n]) faixas[n] = criarFaixa(n);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  let Y = function (j) { return Math.round((rolagem - j * lh) * escala + tr.f); }, X = function (i) { return Math.round(i * lw * escala + tr.e); };
  let cresce = sombraViva ? (SOMBRA_BAIXO - SOMBRA_CIMA) / ctx.canvas.height : 0, tom = COR.tom, passo = 0.8 * (window.devicePixelRatio || 1), refaz = 6;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    let col = ((i % colunas) + colunas) % colunas, chave = colunas + ":" + j + ":" + col, L = ladrilhos.get(chave);
    if (!L) { L = { cv: document.createElement("canvas"), escala: 0 }; ladrilhos.set(chave, L); }
    if (!L.escala || (L.escala !== escala && folga-- > 0)) pintarLadrilho(L, j * linhas, linhas, col, colunas, escala, perto);     // no zoom, refaz poucos por vez
    let fator = sombraViva ? SOMBRA_CIMA + cresce * Y(j + 1) : 1; if (L.sombra && (L.fator === null || (Math.abs(fator - L.fator) * 28 * RELEVO * escala > passo && refaz-- > 0))) sombrear(L, fator, cresce);
    if (L.sombra && !sombraViva) { let c = L.cv.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = tom; c.drawImage(L.sombra, 0, 0, L.cv.width, L.cv.height); c.globalAlpha = 1; L.sombra = null; L.silhuetas = {}; }     // fixa: vai para dentro do ladrilho
    L.uso = tempo; ctx.drawImage(L.cv, X(i), Y(j + 1), X(i + 1) - X(i), Y(j) - Y(j + 1));
    if (L.sombra) { ctx.globalAlpha = tom; ctx.drawImage(L.sombra, X(i), Y(j + 1), X(i + 1) - X(i), Y(j) - Y(j + 1)); ctx.globalAlpha = 1; }
  }
  ctx.restore();
  ladrilhos.forEach(function (L, k) { if (tempo - L.uso > 90) ladrilhos.delete(k); });

  // brilhos do rio: andam devagar para o lado, ficam cada vez mais fortes e somem
  let niveis = [0, 1, 2, 3, 4, 5].map(function () { return new Path2D(); });
  for (let n = j0 * linhas; n < (j1 + 1) * linhas; n++) faixas[n].brilhos.forEach(function (b, i, todos) {
    let t = tempo * b.ritmo + b.fase, ciclo = Math.floor(t); t -= ciclo;
    let p = todos[(i + ciclo * 7) % todos.length], y = (p.y - (n + 1) * FAIXA) * RELEVO + rolagem; if (y < vista.t - 9 || y > vista.b + 9) return;
    copias(p.x * RELEVO + (t - 0.5) * 22 * b.lado, 9, function (x) { niveis[Math.floor(t * 6)].rect(x - 2.2, y - 2.2, 4.4, 4.4); });
  });
  ctx.fillStyle = COR.brilho; niveis.forEach(function (c, i) { ctx.globalAlpha = 0.08 + i * 0.18; ctx.fill(c); });
  ctx.globalAlpha = 1;
}

// ======================================================================== NUVENS
// Cada forma nasce de círculos e ruído. A textura é uma trama de losangos, como um meio-tom: eles ficam em ordem, nunca
// se sobrepõem, e crescem onde a nuvem é mais densa. A malha pode ser fina ou aberta.
const MALHAS = [16, 20, 24, 30];          // distância entre os losangos
let formas = [], nuvens = [];
function criarFormas() { formas = []; for (let i = 0; i < 9; i++) {
  let casa = 24, w = 12 + Math.floor(Math.random() * 14), h = 9 + Math.floor(Math.random() * 7), W = w * casa, H = h * casa, bolas = [];
  for (let k = 0; k < 4 + w / 4; k++) { let r = entre(0.22, 0.42) * H, f = r * 1.16; bolas.push([entre(f, W - f), entre(f, H - f), r]); }
  let dens = function (x, y) {
    let d = 0; bolas.forEach(function (b) { d = Math.max(d, 1 - (Math.pow(x - b[0], 2) + Math.pow(y - b[1], 2)) / (b[2] * b[2])); });
    return d + (ruido(x + i * 500, y, 50, 31) - 0.5) * 0.5 - (x < 4 || y < 4 || x > W - 4 || y > H - 4 ? 9 : 0);
  };
  let F = { w: W, h: H, trama: new Path2D() }, m = MALHAS[i % MALHAS.length], linha = 0;
  for (let y = m / 2; y < H; y += m / 2) {
    linha++;
    for (let x = m * 0.78 * (linha % 2 ? 0.5 : 1); x < W; x += m * 0.78) {
      let d = dens(x, y); if (d < 0.06) continue;
      let s = m * Math.min(0.46, 0.1 + d * 0.5), a = s * 0.78;     // no máximo 46% da malha: sobra sempre um vão
      fechado(F.trama)([[x, y - s], [x + a, y], [x, y + s], [x - a, y]]);
    }
  }
  formas.push(F);
} }
function novaNuvem(alta, y) {
  let n = { f: formas[Math.floor(Math.random() * formas.length)], y: y, alta: alta, e: alta ? entre(1.2, 1.6) : entre(0.7, 1.05), v: alta ? 1.8 : 0.7, vira: Math.random() < 0.5 ? -1 : 1 };
  for (let i = 0; i < 12; i++) {          // procura um lugar livre, para uma trama não cair sobre outra
    n.x = Math.random() * LARGURA;
    if (!nuvens.some(function (o) { return o !== n && o.alta === alta && Math.abs(dist(o.x, n.x)) < (o.f.w * o.e + n.f.w * n.e) / 2 && Math.abs(o.y - n.y) < (o.f.h * o.e + n.f.h * n.e) / 2; })) break;
  }
  return n;
}
function cadaNuvem(ctx, alta, dx, dy, f) {
  nuvens.forEach(function (n) {
    if (alta !== null && n.alta !== alta) return;
    let k = n.alta ? 2 : 1, w = n.f.w * n.e / 2, h = n.f.h * n.e / 2, y = n.y + dy * k;
    if (y + h < vista.t || y - h > vista.b) return;
    copias(n.x + dx * k, w, function (x) { ctx.save(); ctx.translate(x, y); ctx.scale(n.e * n.vira, n.e); ctx.translate(-n.f.w / 2, -n.f.h / 2); f(n); ctx.restore(); });
  });
}
function imagem(n, cor, escala) {          // a trama já pintada, refeita só quando a cor ou o zoom mudam
  let chave = cor + escala, k = cor === COR.nuvem ? "clara" : "sombra"; n = n.arte || n; let I = n[k];      // arte: a imagem que várias nuvens iguais repartem
  if (I && I.chave === chave) return I.cv;
  if (I && I.cor === cor && tempo - I.quando < 12) return I.cv;
  I = n[k] = { chave: chave, cor: cor, quando: tempo, cv: I ? I.cv : document.createElement("canvas") };
  I.cv.width = Math.ceil(n.f.w * escala); I.cv.height = Math.ceil(n.f.h * escala);
  let c = I.cv.getContext("2d"); c.scale(I.cv.width / n.f.w, I.cv.height / n.f.h); c.fillStyle = cor; c.fill(n.f.trama);
  return I.cv;
}
function sombrasDasNuvens(ctx) { let e = ctx.getTransform().a; cadaNuvem(ctx, null, 60, 105, function (n) { ctx.globalAlpha = COR.nuvemSombra; ctx.drawImage(imagem(n, "#1b1c1f", e * n.e * 0.7), 0, 0, n.f.w, n.f.h); }); ctx.globalAlpha = 1; }
function pintarNuvens(ctx, alta) {        // alta: false, abaixo das figuras; true, acima delas
  let e = ctx.getTransform().a;
  cadaNuvem(ctx, alta, 0, 0, function (n) { ctx.globalAlpha = Math.min(0.8, COR.nuvemForte * (alta ? 0.8 : 1)); ctx.drawImage(imagem(n, COR.nuvem, e * n.e), 0, 0, n.f.w, n.f.h); }); ctx.globalAlpha = 1;
}
// uma retícula que se abre e se fecha: serve para títulos, passagens de tela e qualquer sombra em meio-tom.
// Depois dela, "destination-in" com a silhueta deixa só o que está dentro da forma.
function trama(c, m, x0, y0, x1, y1, tamanho) {   // losangos em ordem; tamanho(x, y) vai de 0 (nada) a 1 (eles se tocam, e a cor fica sólida)
  let linha = 0;
  for (let y = y0; y < y1 + m; y += m / 2) {
    linha++; c.beginPath();               // uma linha por vez: um caminho só, com milhares de losangos, seria muito lento
    for (let x = x0 + (linha % 2) * m * 0.39; x < x1 + m; x += m * 0.78) {
      let t = tamanho(x, y), s = m * (t >= 1 ? 0.58 : 0.52 * t), a = s * 0.78; if (s < m * 0.03) continue;
      c.moveTo(x, y - s); c.lineTo(x + a, y); c.lineTo(x, y + s); c.lineTo(x - a, y); c.closePath();
    }
    c.fill();
  }
}

// ======================================================================== SOMBRAS DO QUE VOA
// A luz fica acima e à esquerda da tela: quanto mais longe dela, mais a sombra se afasta de quem a projeta.
// Por isso a sombra anda mais do que a nave. Sobre um planalto ou uma serra, o chão está mais perto, e ela encurta.
function atualizarSombra(o) {
  let h = 1 - 0.2 * altura(o.x + 20, o.y + 35), ar = o.ar === undefined ? 1 : o.ar;
  o.chao = o.chao === undefined ? h : o.chao + (h - o.chao) * 0.12;
  o.sx = (20 + 95 * Math.tanh(dist(o.x, cam.x) / 420)) * o.chao * ar;
  o.sy = (44 + 34 * Math.tanh((o.y + 40) / 300)) * o.chao * ar;
}

// ======================================================================== FIGURAS
// Cada peça tem os mesmos pontos na versão reta e na virada: o desenho passa aos poucos de uma para a outra. Virando para a
// direita, é o espelho. As figuras são sólidas, e os detalhes são furos por onde se vê o chão.
const NAVE = {
  reta: [[-13, 62, -41, 38.4, -23.2, 38.4, -13, -30], [23.2, 38.4, 41, 38.4, 13, 62, 13, -30], [8, 44, -8, 44, -8, -62, 8, -62], [-27, 35, -54.9, 35, -63, 14.7, -23, 5], [63, 14.7, 54.9, 35, 27, 35, 23, 5]],
  virada: [[-8, 62, -36, 38.4, -18.2, 38.4, -8, -30], [20.2, 38.4, 38, 38.4, 10, 62, 10, -30], [8, 44, -8, 44, -8, -62, 8, -62], [-17.7, 35, -44.9, 35, -44.9, 24, -13.2, 5.1], [59, 14.5, 64, 35, 21, 35, 17, 5]]
};
const SOMBRA_NAVE = {
  reta: [[5.5, -21, 9.3, 3.1, 38.5, 9.4, 32.5, 23, 12.4, 23, 12.7, 25, 25.3, 25, 5.5, 41, 5.5, 29, -5.5, 29, -5.5, 41, -25.3, 25, -12.7, 25, -12.4, 23, -32.5, 23, -38.5, 9.4, -9.3, 3.1, -5.5, -21, -5.5, -42, 5.5, -42]],
  virada: [[4.8, -16.1, 7.5, 3.4, 31.2, 9.3, 34.1, 22.8, 10.1, 22.8, 10.4, 25, 21, 25, 4.3, 40.6, 4.3, 28.7, -4.8, 28.7, -4.8, 40.6, -21.6, 25, -10.9, 25, -10.6, 22.8, -26.9, 22.8, -26.9, 15.6, -7.9, 3.2, -4.8, -20, -4.8, -41, 4.8, -41]]
};
const DRONE = {
  reta: [[-2, 13.1, -11, 25, -24, 13.1, -2, -25], [24, 13.1, 11, 25, 2, 13.1, 2, -25]],
  virada: [[0, 13.9, -6.1, 25, -15.6, 13.1, -0.3, -24], [21.4, 13.1, 8.4, 25, 0, 13.9, 0.2, -24]]
};
const SOMBRA_DRONE = { reta: [[16.2, 8.7, 6.6, 16.5, 0, 8.7, -6.6, 16.5, -16.2, 8.7, 0, -16.5]], virada: [[14, 7.6, 5.7, 14.5, 0, 7.6, -3.3, 14.5, -8, 7.6, 0, -14.5]] };

function desenhar(ctx, D, cor, x, y, esc, virar, giro) {     // virar: de -1 (esquerda) a 1 (direita)
  let q = Math.abs(virar), e = virar > 0 ? -1 : 1, c = Math.cos(giro || 0) * esc, s = Math.sin(giro || 0) * esc;
  ctx.fillStyle = cor; ctx.beginPath();
  D.reta.forEach(function (p, i) {
    let v = D.virada[i];
    for (let j = 0; j < p.length; j += 2) {
      let a = (p[j] + (v[j] - p[j]) * q) * e, b = p[j + 1] + (v[j + 1] - p[j + 1]) * q;
      let X = x + a * c - b * s, Y = y + a * s + b * c;
      if (j) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    }
    ctx.closePath();
  });
  ctx.fill();
}
const FIGURAS = {
  pequeno: { cx: 21.17, cy: 22.16, tam: 38, esc: 1, d: "M42.6621 28.999L38.043 37L4.61816 36.999L0 28.999L16.7432 0H25.9189L42.6621 28.999ZM8 27C6.34315 27 5 28.3431 5 30C5 31.6569 6.34315 33 8 33C9.65685 33 11 31.6569 11 30C11 28.3431 9.65685 27 8 27ZM34 27C32.3431 27 31 28.3431 31 30C31 31.6569 32.3431 33 34 33C35.6569 33 37 31.6569 37 30C37 28.3431 35.6569 27 34 27ZM21.1738 13.7881C16.5506 13.7881 12.8027 17.536 12.8027 22.1592C12.803 26.7822 16.5508 30.5293 21.1738 30.5293C25.7969 30.5293 29.5447 26.7822 29.5449 22.1592C29.5449 17.536 25.797 13.7881 21.1738 13.7881ZM21 16C24.3137 16 27 18.6863 27 22C27 25.3137 24.3137 28 21 28C17.6863 28 15 25.3137 15 22C15 18.6863 17.6863 16 21 16ZM21 4C19.3431 4 18 5.34315 18 7C18 8.65685 19.3431 10 21 10C22.6569 10 24 8.65685 24 7C24 5.34315 22.6569 4 21 4Z" },
  grande: { cx: 37, cy: 37, tam: 74, esc: 1.3, d: "M37 74H23.5L15.5 69H37V74ZM51.0586 74H38.5V69H58.5L51.0586 74ZM67.5 68H5.5V6H67.5V68ZM14.2891 38L17.9092 56.8252L24 56.8223L24.002 60.0703L18.5342 60.0732L19.0508 62.7588L33.0566 60.0645L25.0146 60.0693L25.0127 56.8213L34.125 56.8164L37.9619 59.1211L57.748 55.3164L57.7441 49.0068L61.1191 49.0049L61.1221 54.667L62.2588 54.4492L61.0234 48.0303L57.7451 48.0322L57.7393 39.2617L58.5566 38H55.4395C55.2973 39.7719 54.9041 41.4726 54.2979 43.0684L51.7061 41.9971L50.9424 43.8457L53.4883 44.8975C52.7002 46.4417 51.7006 47.8596 50.5293 49.1152L48.667 47.2529L47.2529 48.667L49.0889 50.5029C47.8108 51.6073 46.3797 52.5383 44.832 53.2627L43.8652 50.9326L42.0186 51.6992L42.9785 54.0117C41.4038 54.5492 39.7337 54.8793 38 54.9717V52.5H36V54.9717C34.2753 54.8798 32.6134 54.553 31.0459 54.0205L32.0029 51.7061L30.1543 50.9424L29.1895 53.2734C27.6332 52.5476 26.1944 51.6127 24.9102 50.5029L26.7471 48.667L25.333 47.2529L23.4697 49.1152C22.3044 47.8659 21.3086 46.4561 20.5225 44.9209L23.0674 43.8652L22.3008 42.0176L19.71 43.0918C19.0987 41.4894 18.7034 39.7804 18.5605 38H14.2891ZM5 58.5L0 51.0586V38.5H5V58.5ZM74 50.5L69 58.5V37H74V50.5ZM27.6914 43.25C29.7816 46.1276 33.1713 48 37 48C40.8287 48 44.2184 46.1276 46.3086 43.25H27.6914ZM35.8096 25.0605C30.0176 25.6562 25.5 30.5507 25.5 36.5C25.5 38.17 25.8588 39.7555 26.499 41.1875L35.8096 25.0605ZM47.5 41.1875C48.1403 39.7554 48.5 38.1701 48.5 36.5C48.5 30.5503 43.9819 25.6557 38.1895 25.0605L47.5 41.1875ZM5 37H0V23.5L5 15.5V37ZM43.3369 13.2812L47.9346 13.2793L47.9365 16.5283L38.8242 16.5342L35.8184 14.7275L15.876 18.5625L15.8809 24.9922L12.5059 24.9941L12.501 19.2119L10.7412 19.5508L12.5068 28.7354L12.5059 25.9688L15.8809 25.9668L15.8867 34.7373L15.0674 36H18.5068C18.5548 34.1911 18.8631 32.4473 19.3945 30.8037L22.2939 32.0029L23.0576 30.1543L20.1113 28.9365C20.852 27.2852 21.8278 25.7622 22.9961 24.4102L25.333 26.7471L26.7471 25.333L24.3838 22.9697C25.6983 21.7435 27.1915 20.7066 28.8203 19.9023L30.1348 23.0674L31.9814 22.3008L30.6592 19.1152C32.3391 18.5024 34.1328 18.1268 36 18.0273V21.5H38V18.0273C39.8575 18.1263 41.6421 18.4992 43.3145 19.1064L41.9971 22.2939L43.8457 23.0576L45.1543 19.8906C46.7926 20.6965 48.2941 21.7374 49.6152 22.9697L47.2529 25.333L48.667 26.7471L51.0029 24.4102C52.1655 25.7555 53.1376 27.2701 53.877 28.9121L50.9326 30.1348L51.6992 31.9814L54.5967 30.7783C55.1331 32.4293 55.4449 34.1818 55.4932 36H58.71L54.9648 16.5234L48.9492 16.5273L48.9473 13.2793L54.3398 13.2754L53.9492 11.2412L43.3369 13.2812ZM74 22.9414V35.5H69V15.5L74 22.9414ZM35.5 5H15.5L22.9414 0H35.5V5ZM58.5 5H37V0H50.5L58.5 5Z" }
};
for (let k in FIGURAS) FIGURAS[k].caminho = new Path2D(FIGURAS[k].d);
function figura(ctx, nome, x, y, esc, giro) { let F = FIGURAS[nome]; ctx.save(); ctx.translate(x, y); ctx.rotate(giro || 0); ctx.scale(esc * F.esc, esc * F.esc); ctx.translate(-F.cx, -F.cy); ctx.fill(F.caminho); ctx.restore(); }
function triangulo(ctx, x, y, r, g) { ctx.beginPath(); for (let i = 0; i < 3; i++) ctx.lineTo(x + Math.cos(g + i * 2.1) * r, y + Math.sin(g + i * 2.1) * r); ctx.closePath(); ctx.fill(); }
function quadrado(ctx, x, y, r, g) { ctx.beginPath(); for (let i = 0; i < 4; i++) ctx.lineTo(x + Math.cos(g + i * Math.PI / 2 + Math.PI / 4) * r, y + Math.sin(g + i * Math.PI / 2 + Math.PI / 4) * r); ctx.closePath(); ctx.fill(); }

// ======================================================================== O QUADRO
function sortear(n) { semente = Math.floor(n); faixas = {}; ladrilhos.clear(); nuvens = []; criarFormas(); }
function andar(v, fartura) {              // um passo do jogo: o chão desce v, e as nuvens, mais altas, um pouco mais. fartura: 1 é a quantidade do jogo; 3, um céu cheio
  tempo++; rolagem += v; if (!formas.length) criarFormas();
  nuvens.forEach(function (n, i) { n.y += v * (1 + n.v * 0.4); if (n.y > vista.b + 700) nuvens[i] = novaNuvem(n.alta, vista.t - entre(500, 900)); });
  let quantas = Math.round((vista.b - vista.t + 1400) / 260 * (fartura || 1)); while (nuvens.length < quantas) nuvens.push(novaNuvem(nuvens.length % 3 === 0, entre(vista.t - 700, vista.b + 500)));
}
function rio(y) { y = (y - rolagem) / RELEVO; return (600 + 260 * Math.sin(y / 760) + 150 * Math.sin(y / 331 + 1)) * RELEVO; }      // o x do meio do rio principal, na altura y da tela
function quadro(v, x) { vista = v; cam.x = x || 0; }
tema("snow");
return { COR: COR, TEMAS: TEMAS, LARGURA: LARGURA, tema: tema, sortear: sortear, andar: andar, quadro: quadro, terreno: terreno, altura: altura, rio: rio, nuvens: pintarNuvens, sombrasDasNuvens: sombrasDasNuvens,
  trama: trama, sombra: atualizarSombra, copias: copias, desenhar: desenhar, figura: figura, triangulo: triangulo, quadrado: quadrado, NAVE: NAVE, SOMBRA_NAVE: SOMBRA_NAVE, DRONE: DRONE, SOMBRA_DRONE: SOMBRA_DRONE, FIGURAS: FIGURAS };
})();
