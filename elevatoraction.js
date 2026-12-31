// SERVIÇO ARRISCADO: um espião engravatado pousa no terraço, rouba os documentos e desce até a rua. A cada três fases, um rival de vermelho os disputa. Feito com o Asteroids Engine.
// Estilo Pseudo 3D: tudo acontece num plano só, e o volume vem do desenho. Objetos têm volume; gente é chapada, e a vida dela está no movimento (veja BONECO).
//
// ---- para experimentar: tudo o que muda o jogo fica aqui ----
const VISTA = 428;                        // quantas unidades cabem na altura da tela. Um andar tem 110; uma porta, 58; uma pessoa, 42
const ANDARES = 8, CRESCE = 2, MAXIMO = 32;      // andares do primeiro prédio, quantos ganha por fase (um a mais ou a menos, no sorteio) e o limite
const RIVAL = 3;                          // de quantas em quantas fases aparece o espião vermelho
const CORRE = 2.35, ARRANCA = 0.12, FREIA = 0.13, VIRADA = 0.2;      // velocidade; e a inércia: quanto ela muda por quadro ao arrancar, ao parar e ao frear para virar
const MOLHADO = 0.14;                     // no piso molhado, sobra só esta fração da aderência. Menor: escorrega mais
const PULO = 5.2, GRAVIDADE = 0.27;
const SOBE_ESCADA = 0.85, DESLIZA = 4.4, MASTRO = 5.4; // escada vertical: devagar para cima, escorregando para baixo
const ROLANTE = 0.62, NA_ROLANTE = 1.6;  // a escada rolante, e quanto o espião anda sobre ela
const PEGA = 20;                          // a que distância da entrada W ou S já pegam a escada
const ELEVADOR = 1.55, PARADA = 75;       // velocidade do elevador e quantos quadros ele espera em cada andar
const TIRO = 8, TIRO_DELES = 3.6;         // velocidade dos tiros
const ESCONDE = 300;                      // quantos quadros se pode ficar escondido atrás de uma porta (60 por segundo)
const REACAO = 48, REACAO_ALARME = 26;    // quantos quadros um segurança leva para reagir ao ver o espião
const CHEGAM = 330, CHEGAM_ALARME = 150;  // intervalo entre os seguranças que saem das portas
const VIDAS = 3;
// ---- o que os guardas aprendem, e em que fase ----
const OUVEM = 2, DESVIAM = 3, SEGUEM = 4, CONFEREM = 5, RAJADA = 6;      // viram-se para o barulho do tiro; abaixam-se dos seus tiros e miram conforme a sua postura; seguem pelas escadas; tiram você de trás da porta; atiram duas vezes

// ---- medidas do prédio ----
const FH = 110, LAJE = 18, PE = FH - LAJE, FUNDO = 92, POCO = 31, CASA = 38, ZP = -18, ZE = -60;      // andar, laje, pé-direito, profundidade, meio poço, casa da grade; z do espião e das escadas
const FOCO = 430;                         // a câmera. Menor: mais perspectiva nas lajes
const CORES = {
  parede0: "#d9a441", parede1: "#3e8f92", parede2: "#c9644b", parede3: "#7d8f5a", parede4: "#8a6a9c", parede5: "#d08a6a", piso: "#8d6f63", teto: "#b9a78f", laje: "#2a2740", quina: "#565170", poco: "#4a4560", trilho: "#8b8aa0",
  porta: "#efe3c8", batente: "#5b3a3a", docs: "#d8382e", ouro: "#f0c14b", saida: "#3fae7a", cabine: "#e0762f", cabine2: "#f1dfb4", metal: "#a9b2c0", degrau: "#c9c3d6", madeira: "#a5673f", madeira2: "#6f4433", estofado: "#3f7f8f", muro: "#cfc3ae", folha: "#4f9a58", vaso: "#b5573a", caixa: "#c79454", luz: "#ffe9a6", vidro: "#5e8fb0", quadro: "#efe6d2", tela: "#d98a4a",
  rival: "#c22a2f", rivalCalca: "#82181f", gravataPreta: "#17131c", terno: "#323c68", camisa: "#fbf6ea", vinho: "#e03a30", calca: "#2a3259", sapato: "#0e0f1c", pele: "#e0a27c", cabelo: "#2a1c22", arma: "#3a3d4c", farda: "#c89238", fardaCalca: "#5a4653", quepe: "#8f6228", insignia: "#ffe9a0", borracha: "#1d1b2c", agua: "#6fb6d6", placa: "#ffd23f", moto: "#d8382e", aco: "#8f97ab", vidraca: "#a9d3dd", pano1: "#f4efe2", pano2: "#e0762f", corda: "#d9d3c4", bala: "#fff0a8", balaRuim: "#ff7a5c", carro: "#c8342d", pneu: "#23212e", rua: "#3b3a52", calcada: "#6d6a80", po: "#d9cdb8"
};
// ---- opções e recorde. No Canvas Infinito o fundo é transparente; numa página, a cidade ----
const CHAVE = "servicoarriscado", PADRAO = { tons: "4", passagem: "seca", contraluz: "auto", projecao: "perspectiva", traco: "pixels" };
let opcoes = Object.assign({ som: true, fundo: document.getElementById("viewport") ? "vazio" : "cor" }, PADRAO), recorde = 0;
try { let g = JSON.parse(localStorage.getItem(CHAVE + ":opcoes")) || {}; if (g.som === false) opcoes.som = false; if (g.traco === "liso") opcoes.traco = "liso"; recorde = +(localStorage.getItem(CHAVE + ":recorde") || localStorage.getItem("saidadeservico:recorde")) || 0; } catch (e) {}
function guardar() { try { localStorage.setItem(CHAVE + ":opcoes", JSON.stringify({ som: opcoes.som, traco: opcoes.traco })); localStorage.setItem(CHAVE + ":recorde", recorde); } catch (e) {} }
// ---- contas de uso geral ----
function entre(a, b) { return a + Math.random() * (b - a); }
function limite(v, a, b) { return Math.max(a, Math.min(b, v)); }
function sorteia(l) { return l[Math.floor(Math.random() * l.length)]; }
function acaso(i, s) { let v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }
function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
function mistura(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function css(c, a) { return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + (a === undefined ? 1 : a) + ")"; }
function normal(v) { let d = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / d, v[1] / d, v[2] / d]; }
const OLHO = 0, HORAS = [{ luz: [-0.5, -0.55, 0.65] }];

// ==================================================================================================================
// FACETAS: o estilo. Um modelo é uma lista de faces { m: material, p: pontos [x, y, z] }.
// ==================================================================================================================
const FACETAS = (function () {
  let luz = normal(HORAS[0].luz), amb = null, regras = PADRAO, cam = { x: 0, y: -OLHO }, guardadas = new Map(), tramas = new Map();

  // ---- montar: peças convexas simples. orienta() vira cada face para fora da peça ----
  function orienta(faces, m) {
    let c = [0, 0, 0], n = 0; faces.forEach(function (p) { p.forEach(function (v) { c[0] += v[0]; c[1] += v[1]; c[2] += v[2]; n++; }); }); c = c.map(function (v) { return v / n; });
    return faces.map(function (p, i) { let q = cruz(p), a = p[0]; if (q[0] * (a[0] - c[0]) + q[1] * (a[1] - c[1]) + q[2] * (a[2] - c[2]) < 0) p = p.slice().reverse(); return { m: typeof m === "function" ? m(i) : m, p: p }; });
  }
  function cruz(p) {                      // a direção para onde a face olha
    let x = 0, y = 0, z = 0; for (let i = 0; i < p.length; i++) { let a = p[i], b = p[(i + 1) % p.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } return [x, y, z];
  }
  function entreAneis(aneis, m) {         // liga anéis de pontos em faixas e fecha as pontas
    let f = [], n = aneis[0].length; for (let k = 0; k + 1 < aneis.length; k++) for (let i = 0; i < n; i++) f.push([aneis[k][i], aneis[k][(i + 1) % n], aneis[k + 1][(i + 1) % n], aneis[k + 1][i]]);
    f.push(aneis[0], aneis[aneis.length - 1]); return orienta(f, m);
  }
  function caixa(x0, x1, y0, y1, z0, z1, m) { let a = function (x) { return [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]]; }; return entreAneis([a(x0), a(x1)], m); }
  function tronco(n, y0, r0, y1, r1, m, o) {      // de pé: base em y0, topo em y1. o: { x, z, giro, torto, achata }
    o = o || {}; let anel = function (y, r, s) { let q = []; for (let i = 0; i < n; i++) { let a = (i + (o.giro || 0)) / n * Math.PI * 2, k = r * (1 + (o.torto ? (acaso(i + 1, o.torto + s * 0) - 0.5) * 0.5 : 0)); q.push([(o.x || 0) + Math.cos(a) * k, y, (o.z || 0) + Math.sin(a) * k * (o.achata || 1)]); } return q; };
    return entreAneis([anel(y0, r0, 0), anel(y1, r1, 1)], m);
  }
  const SECAO = [[0.5, -1], [1, -0.4], [1, 0.5], [0.5, 1], [-0.5, 1], [-1, 0.5], [-1, -0.4], [-0.5, -1]];
  function tubo(secoes, m) { return entreAneis(secoes.map(function (s) { return SECAO.map(function (v) { return [s[0], s[1] + v[1] * s[2], v[0] * s[3]]; }); }), m); }      // deitado: [x, y do meio, meia altura, meia largura]
  function mudar(faces, fn) { return faces.map(function (f) { return Object.assign({}, f, { p: f.p.map(fn) }); }); }

  // ---- a cor de uma face: material + tom + distância ----
  function cor(m, u, longe) {             // u: 0 sombra, 0.5 cor própria, 1 luz
    let nv = Math.round(longe * 12), ch = m + "|" + Math.round(u * 60) + "|" + nv, c = guardadas.get(ch); if (c) return c;
    let b = rgb(CORES[m]).map(function (v, i) { return v * amb.tinta[i] / 255; }), s = mistura(b.map(function (v) { return v * 0.62; }), amb.escuro, 0.42), l = mistura(b, amb.claro, 0.18 + (b[0] + b[1] + b[2]) / 765 * 0.36);
    c = css(mistura(u < 0.5 ? mistura(s, b, u * 2) : mistura(b, l, u * 2 - 1), amb.horizonte, nv / 12)); guardadas.set(ch, c); return c;
  }
  function trama(ctx, a, b) {             // xadrez de dois tons, como nas placas de vídeo de poucas cores
    let ch = a + b, t = tramas.get(ch); if (t) return t; if (tramas.size > 900) tramas.clear();
    let c = document.createElement("canvas"); c.width = c.height = 4; let g = c.getContext("2d"); g.fillStyle = a; g.fillRect(0, 0, 4, 4); g.fillStyle = b; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i, j, 1, 1);
    t = ctx.createPattern(c, "repeat"); if (t.setTransform) t.setTransform(new DOMMatrix([1.8, 0, 0, 1.8, 0, 0])); tramas.set(ch, t); return t;
  }
  function tinta(ctx, m, n, longe, fino) {      // a regra central do estilo: a direção da face escolhe um de poucos tons
    let v = limite(n[0] * luz[0] + n[1] * luz[1] + n[2] * luz[2], -0.2, 1) * 0.88 - n[1] * 0.12, t = limite(v + 0.12, 0, 0.999);
    if (regras.tons === "livre") return cor(m, t, longe);
    let N = +regras.tons + (fino ? 2 : 0), i = Math.floor(t * N), r = t * N - i; if (regras.passagem === "trama" && r > 0.62 && i < N - 1) return trama(ctx, cor(m, i / (N - 1), longe), cor(m, (i + 1) / (N - 1), longe));
    return cor(m, i / (N - 1), longe);
  }

  // ---- projetar: do lugar no mundo ao lugar na tela ----
  function ponto(x, y, z) { let k = FOCO / (FOCO - Math.min(z, FOCO * 0.6)); return [(x - cam.x) * k, cam.y + (y - cam.y) * k, k]; }
  function obliqua(o) { return regras.projecao === "obliqua" && (o.z || 0) > -900; }      // as serras ficam longe demais para ela
  function projetor(o) {                  // oblíqua: todo objeto mostra os mesmos lados, esteja onde estiver na tela
    if (!obliqua(o)) return function (v) { return ponto(v[0], v[1], v[2]); };
    let c = ponto(o.x, o.y, o.z || 0), k = c[2]; return function (v) { let d = v[2] - (o.z || 0); return [c[0] + (v[0] - o.x - d * 0.42) * k, c[1] + (v[1] - o.y + d * 0.36) * k, k]; };
  }
  function girado(o) {                    // rola (asas), arfa (nariz) e guinada (rumo), nesta ordem
    let e = o.esc || 1, cr = Math.cos(o.rola || 0), sr = Math.sin(o.rola || 0), ca = Math.cos(o.arfa || 0), sa = Math.sin(o.arfa || 0), cg = Math.cos(o.guinada || 0), sg = Math.sin(o.guinada || 0);
    return function (p) { let y = p[1] * cr - p[2] * sr, z = p[1] * sr + p[2] * cr, x = p[0] * ca + y * sa; y = y * ca - p[0] * sa; return [o.x + (x * cg - z * sg) * e, o.y + y * e, (o.z || 0) + (x * sg + z * cg) * e]; };
  }
  function area(q) { let a = 0; for (let i = 0; i < q.length; i++) { let u = q[(i + 1) % q.length]; a += q[i][0] * u[1] - u[0] * q[i][1]; } return a; }
  function risca(ctx, q) { ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath(); }

  function desenhar(ctx, faces, o) {      // o: { x, y, z, esc, guinada, arfa, rola }
    let g = girado(o), P = projetor(o), z = o.z || 0, longe = limite((-z - 350) / 5200, 0, 0.6), lista = [];
    let olhar = obliqua(o) ? [0.42, -0.36, 1] : normal([cam.x - o.x, cam.y - o.y, FOCO - z]);
    faces.forEach(function (f) {
      let w = f.p.map(g), q = w.map(P), a = area(q); if (a <= 0.02) { if (!f.dupla || a > -0.02) return; w.reverse(); q.reverse(); }
      let d = 0; w.forEach(function (v) { d += v[0] * olhar[0] + v[1] * olhar[1] + v[2] * olhar[2]; }); lista.push({ q: q, d: d / w.length + (f.frente || 0) * (o.esc || 1), n: normal(cruz(w)), m: f.m, fino: f.fino });
    });
    lista.sort(function (a, b) { return a.d - b.d; });
    let c = regras.contraluz === "nunca" ? null : o.contra || amb.contra || (regras.contraluz === "sempre" ? css(amb.claro) : null);
    if (c && z > -900) {                  // contraluz: a mesma silhueta, deslocada para o lado da luz de trás
      let e = (o.fio || 1.7) * ponto(0, 0, z)[2]; ctx.save(); ctx.translate(amb.lado[0] * e, amb.lado[1] * e); ctx.fillStyle = c; ctx.beginPath(); lista.forEach(function (f) { risca(ctx, f.q); }); ctx.fill(); ctx.restore();
    }
    ctx.lineWidth = regras.traco === "pixels" ? 1 : 0.35; ctx.lineJoin = "round"; lista.forEach(function (f) { ctx.fillStyle = ctx.strokeStyle = tinta(ctx, f.m, f.n, longe, f.fino); ctx.beginPath(); risca(ctx, f.q); ctx.fill(); ctx.stroke(); });
  }
  function sombra(ctx, faces, o) {        // soma ao caminho aberto a sombra do modelo, deitada no chão. Quem chama preenche tudo de uma vez
    let g = girado(o), P = projetor({ x: o.x, y: 0, z: o.z }), f = (o.voa ? 0.22 : 1) / Math.max(0.3, -luz[1]);
    faces.forEach(function (F) { let q = F.p.map(function (p) { let v = g(p), h = -v[1]; return P([v[0] - luz[0] * f * h, 0, v[2] - luz[2] * f * h]); }); if (area(q) < 0) q.reverse(); risca(ctx, q); });
  }
  return { caixa: caixa, tronco: tronco, tubo: tubo, orienta: orienta, mudar: mudar, desenhar: desenhar, sombra: sombra, cruz: cruz, ponto: ponto, risca: risca, cor: cor, cam: cam,
    ambiente: function (a, l, r, mudou) { amb = a; luz = normal(l); regras = r; if (mudou) { guardadas.clear(); tramas.clear(); } } };
})();
const F = FACETAS;

// ==================================================================================================================
// BONECO: gente em figuras chapadas. O traço é duro e geométrico; o movimento, não.
// Nada aqui tem volume: cada parte é um polígono de uma cor. A vida vem de quatro coisas:
//   1. os ciclos são curvas contínuas de ângulos (coxa, joelho, pé, ombro, cotovelo), não posições trocadas;
//   2. o corpo se apoia no pé que está no chão, e a altura do quadril sai daí;
//   3. nada troca de pose de uma vez: pernas, braços e cabeça chegam com atrasos diferentes;
//   4. o que está solto (aba do paletó, gravata) e o peso do corpo seguem molas, e quem morre desaba com o próprio peso.
// ==================================================================================================================
const BONECO = (function () {
  const PI = Math.PI, COXA = 10.2, CANELA = 10, TORNO = 1.3, TRONCO = 13, BRACO = 7.3, ANTE = 6.8, G = PI / 180, FOLGA = 0.45;      // medidas de uma pessoa de 42 unidades. FOLGA: quanto o corpo se volta para quem olha
  // a pose: 0 inclina, 1 curva das costas, 2 cabeça; coxa, joelho e pé (3 a 5 direita, 6 a 8 esquerda); ombro e cotovelo (9, 10 e 11, 12); 13 cotovelos abertos, 14 joelhos abertos, 15 quadril acima, 16 cabeça para o lado
  const LENTO = [0.8, 0.8, 0.88, 0.74, 0.74, 0.7, 0.74, 0.74, 0.7, 0.85, 0.87, 0.85, 0.87, 0.84, 0.8, 0.78, 0.9];      // quanto sobra da diferença a cada quadro
  function curva(q, u) {                  // passa suave pelos pontos [momento, valor] de um ciclo que se repete
    u -= Math.floor(u); let n = q.length, i = 0; while (i < n - 1 && q[i + 1][0] <= u) i++; let P = function (k) { let c = Math.floor(k / n), v = q[((k % n) + n) % n]; return [v[0] + c, v[1]]; }, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), h = c[0] - b[0], t = (u - b[0]) / h, m = (c[1] - a[1]) / (c[0] - a[0]) * h, r = (d[1] - b[1]) / (d[0] - b[0]) * h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * r;
  }
  // os ciclos, em graus. 0 é o instante em que o calcanhar toca o chão
  const CORRE = { coxa: [[0, 27], [0.09, 17], [0.2, -4], [0.31, -25], [0.44, -17], [0.57, 4], [0.72, 27], [0.87, 34]], joelho: [[0, 16], [0.09, 34], [0.2, 27], [0.31, 15], [0.44, 58], [0.57, 88], [0.72, 70], [0.87, 28]], pe: [[0, 9], [0.08, 0], [0.2, -3], [0.31, -36], [0.44, -62], [0.57, -58], [0.72, -22], [0.88, 10]] };
  const ANDA = { coxa: [[0, 21], [0.12, 15], [0.3, 0], [0.5, -17], [0.62, -11], [0.75, 11], [0.88, 23]], joelho: [[0, 4], [0.12, 15], [0.3, 6], [0.5, 9], [0.62, 40], [0.75, 55], [0.88, 24]], pe: [[0, 17], [0.1, 0], [0.38, -2], [0.5, -20], [0.62, -48], [0.76, -22], [0.9, 13]] };
  const VOLTA = { corre: 58, anda: 23 };  // quanto se avança num ciclo inteiro: é o que impede o pé de patinar
  function perna(x, y) { let d = Math.min(COXA + CANELA - 0.05, Math.max(5, Math.hypot(x, y))), k = PI - Math.acos((COXA * COXA + CANELA * CANELA - d * d) / (2 * COXA * CANELA)); return [Math.atan2(x, y) + Math.acos((COXA * COXA + d * d - CANELA * CANELA) / (2 * COXA * d)), k]; }      // do quadril ao tornozelo
  function braco(x, y) { let d = Math.min(BRACO + ANTE - 0.05, Math.max(2.5, Math.hypot(x, y))), k = PI - Math.acos((BRACO * BRACO + ANTE * ANTE - d * d) / (2 * BRACO * ANTE)); return [Math.atan2(x, y) - Math.acos((BRACO * BRACO + d * d - ANTE * ANTE) / (2 * BRACO * d)), k]; }      // do ombro ao pulso
  function apoiado(h, x1, x2, a1, a2) { let e = function (x, a) { return perna(x + (1 - Math.cos(a || 0)) * 3, h - TORNO + Math.min(0, Math.sin(a || 0)) * 3.6).concat(a || 0); }; return e(x1, a1).concat(e(x2, a2)); }
  function locomove(q, u, amp) {
    let L = function (v) { return [curva(q.coxa, v) * G * amp, curva(q.joelho, v) * G * (0.35 + 0.65 * amp), curva(q.pe, v) * G * amp]; }, c = q === CORRE, s = Math.sin((u + 0.03) * PI * 2), s2 = Math.sin((u - 0.03) * PI * 2);
    return [(c ? 9 + 1.5 * Math.cos(u * PI * 4) : 2.5) * G * amp, (c ? 5 : 2) * G, (c ? -5 - 2 * Math.cos(u * PI * 4 + 0.7) : -1.5 * Math.cos(u * PI * 4)) * G].concat(L(u), L(u + 0.5), c ? [(-6 - 36 * s * amp) * G, (76 - 20 * s2) * G, (-6 + 36 * s * amp) * G, (76 + 20 * s2) * G, 0.4] : [(3 - 19 * s * amp) * G, (15 - 9 * s2) * G, (3 + 19 * s * amp) * G, (15 + 9 * s2) * G, 0.25], [0.1, c ? 1.5 * amp * Math.pow(Math.max(0, Math.sin((u * 2 - 0.62) * PI / 0.38 * ((u * 2) % 1 > 0.62 ? 1 : 0))), 1) : 0, 0]);
  }
  function misturar(a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); }
  function anda(c, amp) {                 // passo e corrida são o mesmo movimento em velocidades diferentes
    let v = Math.abs(c.vx), k = Math.max(0, Math.min(1, (v - 0.75) / 0.7)); k = k * k * (3 - 2 * k); let A = amp || Math.min(1, 0.55 + v * 0.22), a = v < 0.75 ? Math.min(1, 0.45 + v) : 1; c.u += v / (VOLTA.anda * a * (1 - k) + VOLTA.corre * A * k); return k <= 0 ? locomove(ANDA, c.u, a) : k >= 1 ? locomove(CORRE, c.u, A) : misturar(locomove(ANDA, c.u, a), locomove(CORRE, c.u, A), k);
  }
  const POSES = {
    parado: function (t, n) { let s = Math.sin(t * 0.017 + n), r = Math.sin(t * 0.05 + n), b = s * 1.1; return [-0.015 + s * 0.02, 0.05 + r * 0.012, 0.02 + r * 0.012].concat(apoiado(21.25 - Math.abs(s) * 0.25 + r * 0.08, 2.2 - b, -2.4 - b), [0.02 - s * 0.05, 0.2 + r * 0.03, 0.05 - s * 0.04, 0.24 - r * 0.03, 0.35 + r * 0.05, 0.15, 0, 0]); },
    freia: function () { return [-0.34, 0.16, 0.24].concat(apoiado(16.4, 9.5, -3.5, 0.18, -0.5), [0.95, 0.75, -0.75, 0.55, 0.7, 0.2, 0, 0]); },
    abaixa: function (t) { let r = Math.sin(t * 0.06) * 0.02; return [0.5, 0.2 + r, -0.42].concat(apoiado(9.6, 4.8, -4.2, 0, -0.95), [0.6, 1.15, 0.35, 1.05, 0.5, 0.5, 0, 0]); },
    sobe: function () { return [0.14, 0.06, -0.12, 46 * G, 66 * G, -18 * G, -20 * G, 26 * G, -52 * G, 1.55, 0.75, -0.85, 0.7, 0.5, 0.1, 0, 0]; },
    cai: function (t) { let s = Math.sin(t * 0.3) * 0.16; return [0.02, -0.04, 0.16, 26 * G + s * 0.4, 34 * G, -12 * G, -9 * G - s * 0.4, 30 * G, -34 * G, 2.05 + s, 0.55, -1.75 + s, 0.45, 0.8, 0.2, 0, 0]; },
    desaba: function (t) { let s = Math.sin(t * 0.42), c = Math.cos(t * 0.42); return [0.2, -0.12, 0.35, 0.7 + s * 0.45, 0.8, -0.3, -0.2 - s * 0.45, 0.9, -0.5, 2.2 + c * 0.6, 0.5, -2 + s * 0.6, 0.5, 1, 0.4, 0, 0]; },
    mira: function () { return [-0.03, 0.02, 0.02].concat(apoiado(19.7, 4.2, -4.6, 0, -0.08), [PI / 2 - 0.02, 0.03, 0.1, 0.5, 0.2, 0.3, 0, 0]); },
    miraBaixo: function () { return [0.12, 0.1, -0.06].concat(apoiado(9.8, 5.4, -4.4, 0, -0.95), [PI / 2 + 0.02, 0.03, 0.75, 0.9, 0.2, 0.5, 0, 0]); },
    escala: function (y) {                // cada mão e cada pé espera no seu degrau enquanto o corpo passa, e salta para o próximo
      let D = 8.8, q = -y / (2 * D), f = function (d) { let v = q + d, n = v - Math.floor(v); n = Math.max(0, (n - 0.5) / 0.5); n = n * n * (3 - 2 * n); return (v - Math.floor(v) - n) * 2 * D; }, m1 = f(0), m2 = f(0.5), p1 = f(0.55), p2 = f(0.05), b = Math.sin(q * PI * 2);
      return [0.04, 0.03, -0.16].concat(perna(4.5, 9.2 + p1 * 0.62), 0.05, perna(4.5, 9.2 + p2 * 0.62), 0.05, braco(4.2, -11.5 + m1 * 0.72), braco(4.2, -11.5 + m2 * 0.72), [0.9, 0.75, 0, b * 0.12]); },
    desliza: function (t) { let r = Math.sin(t * 0.5) * 0.35; return [-0.1, 0.04, 0.24].concat(perna(5, 16.8 + r), 0.3, perna(5, 16.8 - r), 0.3, braco(5, -7.5 + r), braco(5, -7.5 - r), [0.9, 0.7, 0, 0.12]); },
    mastro: function (t) { let r = Math.sin(t * 0.35) * 0.4; return [-0.12, 0.1, 0.22].concat(perna(5.2, 11.5 + r), -0.6, perna(4.4, 15.5 - r), -0.7, braco(4.6, -9), braco(4.9, -3.5), [0.3, 0.3, 0, 0]); },
    pendura: function (t, n, v) { let r = Math.sin(t * 0.045), q = Math.sin(t * 0.045 - 0.7); return [0.03 + r * 0.03, 0.05, -0.05 + q * 0.06, 0.12 + q * 0.13 - v * 0.2, 0.32 + q * 0.12, -0.6, -0.04 + q * 0.17 - v * 0.2, 0.42 - q * 0.12, -0.7].concat(braco(2.2, -12.4), braco(2.6, -12.2), [0.45, 0.2, 0, 0]); },
    escorrega: function (t) { let s = Math.sin(t * 0.38), q = Math.cos(t * 0.38); return [-0.2 + s * 0.1, -0.05, 0.2 - s * 0.1].concat(apoiado(18.6 + s * 0.5, 7.5 + q * 0.8, -4.5, 0.12, -0.1), [1.5 + s * 1.1, 0.35, -1.3 + q * 1, 0.4, 0.9, 0.35, 0, 0]); },
    moto: function (t) { let r = Math.sin(t * 0.5) * 0.02; return [0.82 + r, 0.12, 0.62].concat(perna(4.5, 14.6), 0.05, perna(3.6, 14.2), 0.05, braco(11.6, 1.6), braco(11.9, 1.2), [0.25, 0.2, 0, 0]); },
    recua: function () { return [-0.42, -0.1, 0.3].concat(apoiado(19, 5, -6, 0.3, 0), [1.4, 0.4, -1, 0.5, 0.8, 0.3, 0, 0]); }
  };
  // ---- os gestos de quem está à toa. Cada um devolve só o que muda; e sobe e desce suave no começo e no fim ----
  // mão: [x, y] a partir do ombro. Um braço, a cabeça e, às vezes, as costas
  const GESTOS = {
    cabeca: { dura: 120, f: function (t, p) { let k = Math.sin(t * 0.62) * 0.7; braco(1.2 + k, -7 + Math.abs(k) * 0.4).forEach(function (v, i) { p[9 + i] = v; }); p[13] = 1; p[2] = -0.16; p[16] = 0.25; } },
    celular: { dura: 260, objeto: "celular", f: function (t, p) { let k = Math.max(0, Math.sin(t * 0.35)) * 0.25; braco(5.6, 4.2 + k).forEach(function (v, i) { p[9 + i] = v; }); p[2] = -0.42 + Math.sin(t * 0.03) * 0.04; p[1] += 0.1; p[11] = -0.12; p[12] = 0.75; } },
    gravata: { dura: 95, f: function (t, p) { let k = Math.sin(t * 0.3); braco(3, 1.6 + k * 0.5).forEach(function (v, i) { p[9 + i] = v; }); p[2] = 0.14 + k * 0.05; p[13] = 0.7; } },
    relogio: { dura: 105, f: function (t, p) { braco(4.4, 2.8).forEach(function (v, i) { p[11 + i] = v; }); p[2] = -0.36; p[13] = 0.8; } },
    olha: { dura: 170, f: function (t, p) { p[16] = t < 85 ? 1.1 : -0.35; p[2] = 0.03; p[0] -= 0.02; } },
    bolso: { dura: 300, f: function (t, p) { p[9] = -0.22; p[10] = 0.8; p[11] = -0.18; p[12] = 0.78; p[13] = 0.7; p[2] = 0.08 + Math.sin(t * 0.035) * 0.08; p[0] -= 0.03; } },
    calcanhar: { dura: 190, f: function (t, p) { let k = Math.max(0, Math.sin(t * 0.09)); p[5] -= k * 0.38; p[8] -= k * 0.38; p[0] += k * 0.05; p[9] = -0.45; p[10] = 0.55; p[11] = -0.4; p[12] = 0.5; } },
    bocejo: { dura: 130, f: function (t, p) { let k = Math.sin(Math.min(1, t / 130) * PI); braco(3.8, -2.6).forEach(function (v, i) { p[9 + i] = v; }); p[2] = 0.32 * k; p[0] -= 0.07 * k; p[1] -= 0.12 * k; p[13] = 0.7; } },
    cruza: { dura: 320, f: function (t, p) { braco(4.4, 5).forEach(function (v, i) { p[9 + i] = v; }); braco(4.6, 4.2).forEach(function (v, i) { p[11 + i] = v; }); p[13] = 0.7; p[2] = 0.05 + Math.sin(t * 0.03) * 0.06; p[16] = Math.sin(t * 0.02) * 0.5; } },
    pe: { dura: 150, f: function (t, p) { p[5] += Math.max(0, Math.sin(t * 0.42)) * 0.42; p[9] = -0.3; p[10] = 1.15; p[13] = 0.9; p[16] = 0.35; } },
    radio: { dura: 170, objeto: "radio", f: function (t, p) { braco(3.4, -3.2).forEach(function (v, i) { p[9 + i] = v; }); p[2] = -0.12 + Math.sin(t * 0.2) * 0.05; p[13] = 0.6; p[16] = 0.3; } }
  };
  function novo() { return { alvo: null, resto: null, nome: "", pose: null, solo: 1, m: { aba: 0, abaV: 0, abaY: 0, abaYV: 0, peso: 0, pesoV: 0, inc: 0, incV: 0 }, vx0: 0, gesto: null, gt: 0, folga: 90 + Math.random() * 120, n: Math.random() * 6, pisca: 0 }; }
  function mola(m, a, alvo, k, d) { m[a + "V"] = (m[a + "V"] + (alvo - m[a]) * k) * d; m[a] += m[a + "V"]; }
  // agir: recebe a pose que se quer agora e devolve a que se vê, com os atrasos e as molas
  function agir(c, nome, p, solo) {
    let b = c.b; if (b.nome !== nome) { b.resto = b.pose ? b.pose.map(function (v, i) { return v - p[i]; }) : null; b.nome = nome; } p = p.slice();
    if (b.gesto && nome === "parado") { let g = GESTOS[b.gesto]; b.gt++; let e = Math.min(1, b.gt / 22, (g.dura - b.gt) / 26); e = Math.max(0, e); e = e * e * (3 - 2 * e); let q = p.slice(); g.f(b.gt, q); p = misturar(p, q, e); b.forca = e; if (b.gt >= g.dura) { b.gesto = null; b.folga = 110 + Math.random() * 260; } } else if (b.gesto) { b.gesto = null; b.folga = 150; }
    if (b.resto) { let m = 0; b.resto = b.resto.map(function (v, i) { v *= LENTO[i]; m = Math.max(m, Math.abs(v)); return v; }); p = p.map(function (v, i) { return v + b.resto[i]; }); if (m < 0.004) b.resto = null; } b.pose = p;
    let dir = Math.cos(c.rumo || 0), acel = (c.vx - b.vx0) * dir; b.vx0 = c.vx; mola(b.m, "inc", Math.max(-0.35, Math.min(0.35, acel * 1.1)), 0.09, 0.78); mola(b.m, "aba", -c.vx * dir * 0.75 + b.m.inc * 2, 0.1, 0.84); mola(b.m, "abaY", Math.max(-1.5, Math.min(7, (c.vy || 0) * 1.3)), 0.12, 0.82); mola(b.m, "peso", 0, 0.16, 0.74); b.solo += ((solo ? 1 : 0) - b.solo) * 0.35; if (--b.pisca < -5) b.pisca = 60 + Math.random() * 190;
  }
  function ocioso(c, lista) { let b = c.b; if (b.gesto) return; if (--b.folga <= 0) { b.gesto = lista[Math.floor(Math.random() * lista.length)]; b.gt = 0; } }

  // ---- dos ângulos às juntas. x para a frente dela, y para baixo (pés em 0), z para a sua direita ----
  function juntas(c) {
    if (c.b.corpo) return c.b.corpo.j(); let p = c.b.pose, m = c.b.m, peso = Math.max(-0.1, m.peso), inc = p[0] + m.inc * 0.5, L = [0, 1].map(function (i) {
      let t = p[3 + i * 3] + peso, k = Math.max(0, p[4 + i * 3] + peso * 2), f = p[5 + i * 3], jx = Math.sin(t) * COXA, jy = Math.cos(t) * COXA, tx = jx + Math.sin(t - k) * CANELA, ty = jy + Math.cos(t - k) * CANELA; return { jx: jx, jy: jy, tx: tx, ty: ty, f: f, baixo: ty + Math.max(TORNO * Math.cos(f) + 1.4 * Math.sin(f), TORNO * Math.cos(f) - 4.3 * Math.sin(f)) }; });
    let hy = -(Math.max(L[0].baixo, L[1].baixo) * c.b.solo + 21 * (1 - c.b.solo)) - p[15], z1 = 1.7, ab = p[14], a = inc - p[1], b = inc + p[1] * 1.6, meio = [Math.sin(a) * TRONCO * 0.45, hy - Math.cos(a) * TRONCO * 0.45], topo = [meio[0] + Math.sin(b) * TRONCO * 0.55, meio[1] - Math.cos(b) * TRONCO * 0.55];
    let J = { quadril: [0, hy, 0], meio: [meio[0], meio[1], 0], pescoco: [topo[0], topo[1], 0], cab: p[2] + inc * 0.4 + m.inc * 0.3, olha: p[16], pernas: L.map(function (q, i) { let s = i ? -1 : 1; return [[0, hy, s * z1], [q.jx, hy + q.jy, s * (z1 + ab * 3)], [q.tx, hy + q.ty, s * (z1 + ab * 0.8)], q.f]; }) };
    J.bracos = [0, 1].map(function (i) { let s = i ? -1 : 1, o = p[9 + i * 2], k = p[10 + i * 2], ox = topo[0] - Math.sin(b) * 1.6, oy = topo[1] + Math.cos(b) * 1.6, r = o + k; return [[ox, oy, s * 4.3], [ox + Math.sin(o) * BRACO, oy + Math.cos(o) * BRACO, s * (4.5 + p[13] * 2)], [ox + Math.sin(o) * BRACO + Math.sin(r) * ANTE, oy + Math.cos(o) * BRACO + Math.cos(r) * ANTE, s * (4.3 - p[13] * 1.4)]]; }); return J;
  }

  // ---- desenhar: polígonos de uma cor só. pinta(material, tom) devolve a cor ----
  function desenhar(ctx, c, T, onde, pinta) {      // onde: { x, y, k } na tela
    let J = juntas(c), g = c.rumo || 0, tr = c.costas || 0, gg = FOLGA + (PI - 2 * FOLGA) * g / PI; if (c.giro !== undefined) gg = c.giro + FOLGA * 0.7 * Math.cos(c.giro); else if (tr) gg += ((g < PI / 2 ? -PI / 2 : PI * 1.5) - gg) * tr; let C = Math.cos(gg), S = Math.sin(gg), K = onde.k, ach = c.achata || 1, b = c.b;
    let P = function (v) { return [onde.x + (v[0] * C - v[2] * S) * K * (ach < 1 ? 1.5 - ach * 0.5 : 1), onde.y + v[1] * K * ach]; }, fundo = function (v) { return v[0] * S + v[2] * C; }, pol = function (q, cor) { ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath(); ctx.fill(); };
    let fita = function (pts, larg, cor) {      // uma tira que engrossa e afina ao longo de uma linha, com quinas
      let e = [], d = []; pts.forEach(function (p, i) { let a = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], u = [p[0] - a[0], p[1] - a[1]], v = [q[0] - p[0], q[1] - p[1]], lu = Math.hypot(u[0], u[1]) || 1, lv = Math.hypot(v[0], v[1]) || 1; if (!i) { u = v; lu = lv; } if (i === pts.length - 1) { v = u; lv = lu; } let nx = -(u[1] / lu + v[1] / lv), ny = u[0] / lu + v[0] / lv, n = Math.hypot(nx, ny); if (n < 0.2) { nx = -u[1] / lu; ny = u[0] / lu; n = 1; } let w = larg[i] * K; e.push([p[0] + nx / n * w, p[1] + ny / n * w]); d.unshift([p[0] - nx / n * w, p[1] - ny / n * w]); }); pol(e.concat(d), cor);
    };
    let raio = function (f, l) { return Math.sqrt(C * C * f * f + S * S * l * l); };
    let Perna = function (q, tom) { let a = P(q[0]), j = P(q[1]), t = P(q[2]), f = q[3], cs = Math.cos(f), sn = Math.sin(f), pe = function (x, y) { let r = Math.max(0.35, Math.abs(C)); let h = q[2][1] + y * cs - x * sn; return P([q[2][0] + (x * cs + y * sn) * (Math.abs(C) > 0.35 ? 1 : r), h, q[2][2]]); }, l = (1 - Math.abs(C)) * 1.1 * K; let sola = [pe(-1.5, 1.3), pe(4.4, 1.3), pe(3.2, 0), pe(0.9, -0.9), pe(-1.4, -0.9)]; if (l > 0.35 * K) { let m = P([q[2][0], q[2][1], q[2][2]]); sola = [[m[0] - 1.6 * K, m[1] + 1.3 * K], [m[0] + 1.6 * K, m[1] + 1.3 * K], [m[0] + 1.1 * K, m[1] - 0.8 * K], [m[0] - 1.1 * K, m[1] - 0.8 * K]]; } pol(sola, pinta(T.sapato, tom)); fita([a, j, t], [2.75, 2.05, 1.5], pinta(T.calca, tom)); };
    let Braco = function (i, tom) {
      let q = J.bracos[i], a = P(q[0]), j = P(q[1]), t = P(q[2]), dx = t[0] - j[0], dy = t[1] - j[1], d = Math.hypot(dx, dy) || 1; dx /= Math.max(d, 2 * K); dy /= Math.max(d, 2 * K); let H = function (x, y) { return [t[0] + (dx * x - dy * y) * K, t[1] + (dy * x + dx * y) * K]; };
      let obj = i === 0 && (c.arma ? "arma" : b.gesto && b.forca > 0.75 ? GESTOS[b.gesto].objeto : null), lado = C >= 0 ? 1 : -1; if (obj === "arma") { pol([H(0.6, 0.9 * lado), H(0.6, -1.1 * lado), H(6.6, -1.1 * lado), H(6.6, 0.1 * lado), H(2.6, 0.3 * lado), H(2.2, 2.2 * lado), H(0.9, 2.2 * lado)], pinta(T.arma || "arma", 0.4)); }
      pol([H(-0.5, -0.9), H(1.2, -1.2), H(2.5, -0.5), H(2.3, 0.8), H(0.8, 1.2), H(-0.5, 0.9)], pinta("pele", tom)); if (obj === "celular") { let m = H(1.9, 0); pol([[m[0] - 0.9 * K, m[1] + 0.8 * K], [m[0] + 0.3 * K * lado, m[1] - 2.9 * K], [m[0] + 1.7 * K * lado, m[1] - 2.5 * K], [m[0] + 0.7 * K, m[1] + 1.2 * K]], pinta("sapato", 0.3)); pol([[m[0] - 0.4 * K, m[1] + 0.2 * K], [m[0] + 0.1 * K * lado, m[1] - 2.3 * K], [m[0] + 0.6 * K * lado, m[1] - 2.2 * K], [m[0] + 0.1 * K, m[1] + 0.4 * K]], "#bff4ff"); } if (obj === "radio") { let m = H(1.4, 0); pol([[m[0] - 1 * K, m[1] + 1.4 * K], [m[0] - 1 * K, m[1] - 2 * K], [m[0] - 0.7 * K, m[1] - 4.6 * K], [m[0] - 0.3 * K, m[1] - 2 * K], [m[0] + 1 * K, m[1] - 2 * K], [m[0] + 1 * K, m[1] + 1.4 * K]], pinta("sapato", 0.4)); }
      fita([a, j, t], [1.95, 1.6, 1.25], pinta(T.paleto, tom)); if (T.gravata) fita([H(-1, 0), H(0, 0)], [1.3, 1.25], pinta("camisa", 0.5));
    };
    let ord = [0, 1].map(function (i) { return { i: i, z: (fundo(J.bracos[i][1]) + fundo(J.bracos[i][2])) / 2 }; }).sort(function (a, b) { return a.z - b.z; }), pr = [0, 1].sort(function (a, b) { return fundo(J.pernas[a][1]) + fundo(J.pernas[a][2]) - fundo(J.pernas[b][1]) - fundo(J.pernas[b][2]); }), lado = Math.abs(C) > 0.4;
    if (c.parte !== 2) { ord.forEach(function (o) { if (o.z < -0.6) Braco(o.i, lado ? 0.2 : 0.42); }); Perna(J.pernas[pr[0]], 0.22); } if (c.parte === 1) return; Perna(J.pernas[pr[1]], 0.5);
    // o tronco: uma só mancha, larga em cima, que segue a espinha; a aba balança com atraso
    let Q = P(J.quadril), M = P(J.meio), N = P(J.pescoco), dir = function (a, z) { let x = z[0] - a[0], y = z[1] - a[1], d = Math.hypot(x, y) || 1; return [x / d, y / d]; }, d1 = dir(Q, M), d2 = dir(M, N), s1 = C >= 0 ? 1 : -1, ponto = function (o, d, t, e) { return [o[0] + d[0] * t * K - d[1] * e * K, o[1] + d[1] * t * K + d[0] * e * K]; };      // e: para a direita da tela
    let aba = b.corpo ? 0 : b.m.aba, sobe = b.corpo ? 0 : b.m.abaY, r0 = raio(2.7, 3.8), H1 = T.gravata ? -4.4 : -1.6; let E = [ponto(Q, d1, H1 + Math.max(0, sobe) * (s1 > 0 ? 0.8 : 0.35), -r0 - 0.5 + (s1 > 0 ? Math.min(0, aba) : Math.max(-0.5, aba * -0.4) * 0.3) - Math.max(0, sobe) * 0.25), ponto(Q, d1, 1, -raio(2.5, 3.5)), ponto(M, d2, 0, -raio(2.3, 3.3)), ponto(M, d2, 4.2, -raio(2.9, 4.5)), ponto(N, d2, -1.1, -raio(2.2, 5.1)), ponto(N, d2, 0.3, -raio(1.3, 1.9))], R = [ponto(N, d2, 0.3, raio(1.3, 1.9)), ponto(N, d2, -1.1, raio(2.2, 5.1)), ponto(M, d2, 4.2, raio(2.9, 4.5)), ponto(M, d2, 0, raio(2.3, 3.3)), ponto(Q, d1, 1, raio(2.5, 3.5)), ponto(Q, d1, H1 + Math.max(0, sobe) * (s1 > 0 ? 0.35 : 0.8), r0 + 0.5 - (s1 < 0 ? Math.min(0, aba) : 0) + Math.max(0, sobe) * 0.25)];
    fita([ponto(N, d2, -1, 0), ponto(N, d2, 2.4, 0.3 * s1)], [1.4, 1.25], pinta("pele", 0.3)); pol(E.concat(R), pinta(T.paleto, 0.5));
    if (S > 0.1) { let fr = function (o, d, t, f, z) { return ponto(o, d, t, f * C - z * S); };
      if (T.gravata) { let w = b.corpo ? 0 : b.m.aba * 0.5 * s1; pol([fr(N, d2, 0.4, 1.4, -1.5), fr(N, d2, 0.4, 1.4, 1.5), fr(M, d2, 3.6, 2.8, 1), fr(M, d2, 0.2, 2.4, 0), fr(M, d2, 3.6, 2.8, -1.6)], pinta("camisa", 0.55)); pol([fr(N, d2, 0.1, 1.7, -0.45), fr(N, d2, 0.1, 1.7, 0.55), fr(M, d2, 3.4, 2.9, 0.75), [fr(M, d2, 0.6, 2.6, 0)[0] + w * K * 0.5, fr(M, d2, 0.6, 2.6, 0)[1]], fr(M, d2, 3.4, 2.9, -0.75)], pinta(T.gravata, 0.5)); }
      else if (T.insignia) { let q = fr(M, d2, 4.6, 2.6, -2); pol([[q[0], q[1] - 1.1 * K], [q[0] + 0.9 * K, q[1]], [q[0], q[1] + 1.1 * K], [q[0] - 0.9 * K, q[1]]], pinta("insignia", 0.6)); } }
    if (!T.gravata) pol([ponto(Q, d1, -0.2, -raio(2.7, 3.7)), ponto(Q, d1, -0.2, raio(2.7, 3.7)), ponto(Q, d1, 1.2, raio(2.6, 3.6)), ponto(Q, d1, 1.2, -raio(2.6, 3.6))], pinta(T.cinto || "sapato", 0.4));
    // a cabeça
    let gc = gg + J.olha * (s1 > 0 ? 1 : -1) * 0.9, c1 = Math.cos(gc), n1 = Math.sin(gc), ci = c1 >= 0 ? 1 : -1, pt = J.cab * s1, B = ponto(N, d2, 1.5, 0.35 * s1), up = b.corpo ? dir(N, P(J.cabeca)) : [-Math.sin(pt), -Math.cos(pt)];
    let ra = function (f, l) { return Math.sqrt(c1 * c1 * f * f + n1 * n1 * l * l); }, h = function (y, e) { return ponto(B, up, y, e); }, V = [[0, 1, 1.3, 0.9], [1.5, 0.5, 2.1, 1.75], [3.4, 0.15, 2.55, 2.1], [5, 0, 2.6, 2.1], [6.8, -0.3, 1.9, 1.6]], rosto = V.map(function (v) { return h(v[0], v[1] * c1 - ra(v[2], v[3])); }).concat(V.slice().reverse().map(function (v) { return h(v[0], v[1] * c1 + ra(v[2], v[3])); })); pol(rosto, pinta("pele", 0.5));
    if (Math.abs(c1) > 0.3 && n1 > -0.75) { let f = function (y, x) { return h(y, x * c1); }; pol([f(4, 2.2), f(2.7, 3.75), f(2.2, 2.2)], pinta("pele", 0.5)); }
    let lim = function (y, x) { let v = y > 4 ? V[3] : V[2], at = v[1] * c1 - ra(v[2], v[3]) * ci * 1.03, fr = v[1] * c1 + ra(v[2], v[3]) * ci * 1.03, q = x * c1; return n1 > 0 ? q + (at - q) * Math.max(0, n1 * 1.25 - 0.45) / 0.8 : q + (fr - q) * Math.min(1, -n1 * 1.1); }, at = function (y, k) { let v = V[y < 2.5 ? 1 : y < 4.4 ? 2 : y < 6 ? 3 : 4]; return v[1] * c1 - ra(v[2], v[3]) * ci * (k || 1.06); }, fre = function (y, k) { let v = V[y < 6 ? 3 : 4]; return v[1] * c1 + ra(v[2], v[3]) * ci * (k || 1.04); };
    if (T.quepe) { pol([h(5, at(5)), h(1.9, at(1.9)), h(1.9, lim(1.9, -0.9)), h(5, lim(5, -0.2))], pinta("cabelo", 0.4)); pol([h(4.7, at(5, 1.12)), h(4.7, fre(5, 1.1)), h(6.6, fre(5, 1.5)), h(8, fre(7, 0.9)), h(7.5, at(7, 1.3)), h(6.2, at(5, 1.25))], pinta(T.quepe, 0.5)); if (n1 > -0.6) pol([h(4.6, fre(5, 0.2)), h(5.3, fre(5, 1.1)), h(4.3, fre(5, 1) + 2.1 * c1), h(4.1, fre(5, 1) + 1.7 * c1)], pinta("sapato", 0.4)); }
    else if (T.chapeu) { pol([h(5, at(5)), h(2.2, at(2)), h(2.2, lim(2, -1)), h(5, lim(5, -0.4))], pinta("cabelo", 0.4)); pol([h(5, at(5, 1) - 3 * ci), h(5.2, fre(5, 1) + 3.2 * ci), h(5.9, fre(5, 1)), h(8.6, fre(7, 1)), h(8.2, 0), h(8.6, at(7, 1)), h(5.9, at(5, 1))], pinta(T.chapeu, 0.55)); }
    else pol([h(5, at(5)), h(1.7, at(1.7)), h(1.6, lim(1.7, -0.8)), h(3.6, lim(3.4, -0.3)), h(4.9, lim(5, 1)), h(5, fre(5, 1)), h(6.6, fre(5, 1.22)), h(7.9, fre(7, 0.8)), h(7.5, at(7, 1)), h(6.6, at(7, 1.3))], pinta("cabelo", 0.45));
    if (n1 > -0.35 && b.pisca > 0) [1, -1].forEach(function (l) { let x = 2.05 * c1 - l * 0.95 * n1, vis = c1 * 0.95 * 0 + 1; if (Math.abs(c1) > 0.75 && l * ci < 0) return; let q = h(3.9, x); pol([[q[0] - 0.42 * K, q[1] - 0.6 * K], [q[0] + 0.42 * K, q[1] - 0.6 * K], [q[0] + 0.42 * K, q[1] + 0.6 * K], [q[0] - 0.42 * K, q[1] + 0.6 * K]], pinta("sapato", 0.2)); });
    ord.forEach(function (o) { if (o.z >= -0.6) Braco(o.i, 0.68); });
  }

  // ---- cair: quem é atingido é atirado para trás, de peito e braços abertos, e desliza de costas até parar ----
  // O corpo vira um conjunto de pontos ligados, com o quadril na origem; quem anda pelo mundo é c.x. A gravidade e o chão fazem o
  // resto, e uma força suave abre os braços e estica as pernas: é ela que impede o corpo de acabar dobrado.
  // forca: 1 é um tiro; 0, uma queda. onde(x, y): a altura do chão ali. limite(x): até onde se pode ir
  function desabar(c, forca, onde, limite) {
    if (!c.b.pose) agir(c, "parado", POSES.parado(0, 0), true); let J = juntas(c), pts = {}, por = function (n, v, m, vx, vy) { pts[n] = { x: v[0], y: v[1], px: v[0] - vx * forca, py: v[1] - vy * forca - (forca ? 0 : Math.min(7, c.vy || 0) * 0.5), m: m || 1 }; }, k = 0.88 + Math.random() * 0.3, alto = Math.random() < 0.5 ? 0 : 1, joelho = Math.random() < 0.5 ? 0 : 1;
    por("q", J.quadril, 0.5, -2.5 * k, -2.3 * k); por("p", J.pescoco, 0.6, -3.7 * k, -1.9 * k); por("c", J.cabeca || [J.pescoco[0] + 0.8, J.pescoco[1] - 5], 1, -3.3 * k, -1.6 * k);
    J.pernas.forEach(function (l, i) { por("j" + i, l[1], 1, -1.3 * k, -2.4 * k - i * 0.4); por("t" + i, l[2], 0.8, -0.4 * k + i * 0.5, -2 * k - i * 0.5); }); J.bracos.forEach(function (l, i) { por("k" + i, l[1], 1, -2.2 * k, -2.6 * k); por("m" + i, l[2], 1, -0.9 * k, -3 * k); });
    let O = [["q", "p", TRONCO], ["p", "c", 5]], t = 0, toque = 0, dir = c.lado >= 0 ? 1 : -1, nomes = Object.keys(pts); [0, 1].forEach(function (i) { O.push(["q", "j" + i, COXA], ["j" + i, "t" + i, CANELA], ["p", "k" + i, BRACO + 0.6], ["k" + i, "m" + i, ANTE]); });
    let liga = function (a, b, d, min) { let A = pts[a], B = pts[b], x = B.x - A.x, y = B.y - A.y, r = Math.hypot(x, y) || 0.01; if (min && r > d) return; let e = (r - d) / r / (A.m + B.m); A.x += x * e * A.m; A.y += y * e * A.m; B.x -= x * e * B.m; B.y -= y * e * B.m; }, puxa = function (n, x, y, f) { let p = pts[n], dx = (x - p.x) * f, dy = (y - p.y) * f; p.x += dx; p.y += dy; p.px += dx * 0.45; p.py += dy * 0.45; };
    c.b.corpo = {
      passo: function () {
        t++; nomes.forEach(function (n) { let p = pts[n], vx = (p.x - p.px) * 0.99, vy = (p.y - p.py) * 0.99; p.px = p.x; p.py = p.y; p.x += Math.max(-7, Math.min(7, vx)); p.y += Math.min(9, vy) + 0.25; });
        // a força que abre o corpo, medida ao longo das costas (u) e para o lado do peito (n)
        let q = pts.q, p = pts.p, ux = (p.x - q.x) / TRONCO, uy = (p.y - q.y) / TRONCO, nx = -uy, ny = ux, f = Math.min(1, t / 9), chao = Math.min(1, toque / 16), G2 = function (n, o, a, e, k) { puxa(n, o.x + ux * a + nx * e, o.y + uy * a + ny * e, k * f); };
        if (forca && t < 20 && ux > -0.45) { let k = 0.5 * Math.min(1, (ux + 0.45) * 2); p.x -= k; pts.c.x -= k * 1.3; q.x += k * 0.5; }      // sempre de costas, mesmo quem vinha curvado para a frente
        let deBruco = toque && ny > 0.2 ? 0.05 : 1; [0, 1].forEach(function (i) { let cima = i === alto, a = cima ? 0.72 + 0.2 * chao : -0.1 - 0.62 * chao, e = cima ? 0.62 * (1 - chao) + 0.06 : 0.95 * (1 - chao) + 0.12; e *= deBruco; G2("k" + i, p, a * BRACO, e * BRACO, 0.16); G2("m" + i, p, a * (BRACO + ANTE), e * (BRACO + ANTE), 0.16); let d = i === joelho ? 1 : 0, sol = Math.max(0, 1 - t / 16); G2("j" + i, q, -COXA * (0.96 - d * 0.1), (1.2 + d * 3.2) + sol * 5, 0.13); G2("t" + i, q, -(COXA + CANELA) * (0.97 - d * 0.08), 0.6 + sol * 7 - d * 0.4, 0.12); });
        let h = onde(c.x, c.y + q.y) - c.y, bate = 0; for (let i = 0; i < 10; i++) { O.forEach(function (o) { liga(o[0], o[1], o[2]); }); liga("q", "c", TRONCO + 4.2, true); [0, 1].forEach(function (i) { liga("p", "j" + i, 20, true); liga("q", "t" + i, 17, true); });
          nomes.forEach(function (n) { let p = pts[n], r = { q: 2.7, p: 2.4, c: 2.7 }[n] || 1.2; if (p.y > h - r) { let v = p.y - p.py; if (n === "p" || n === "q") bate = Math.max(bate, v); p.y = h - r; p.py = p.y + Math.min(1.3, Math.max(0, v) * 0.26); p.px += (p.x - p.px) * (n === "q" || n === "p" ? 0.03 : 0.018); } }); }
        if (pts.q.y > h - 4) toque++; if (toque > 45) nomes.forEach(function (n) { let p = pts[n]; p.px += (p.x - p.px) * 0.35; p.py += (p.y - p.py) * 0.25; });
        // o quadril volta à origem: o que ele andou passa para o personagem. O corpo gira depressa até ficar de frente para o tiro
        let dx = q.x, nova = c.x + dx * dir, lim = limite(nova); nomes.forEach(function (n) { pts[n].x -= dx; pts[n].px -= dx; if (lim !== nova) pts[n].px += (pts[n].x - pts[n].px) * 0.6; }); c.x = lim; let novoY = q.y > h - 60 ? c.y + h : c.y + q.y + 24, dy = novoY - c.y; if (dy) { nomes.forEach(function (n) { pts[n].y -= dy; pts[n].py -= dy; }); c.y = novoY; }
        let alvo = dir > 0 ? 0 : Math.PI; c.rumo += (alvo - c.rumo) * 0.22; this.pancada = bate > 1.6 && !this.caiu; if (this.pancada) this.caiu = true;
      },
      j: function () { let v = function (n, z) { return [pts[n].x, pts[n].y, z || 0]; }, meio = [(pts.q.x + pts.p.x) / 2, (pts.q.y + pts.p.y) / 2, 0]; return { quadril: v("q"), meio: meio, pescoco: v("p"), cabeca: v("c"), cab: 0, olha: 0, pernas: [0, 1].map(function (i) { let s = i ? -1.7 : 1.7, a = pts["j" + i], b = pts["t" + i], f = Math.atan2(b.x - a.x, b.y - a.y); return [v("q", s), v("j" + i, s), v("t" + i, s), Math.max(-1.1, Math.min(1.25, f * 0.85))]; }), bracos: [0, 1].map(function (i) { let s = i ? -3 : 3, o = [pts.p.x + (pts.q.x - pts.p.x) * 0.1, pts.p.y + (pts.q.y - pts.p.y) * 0.1, s]; return [o, v("k" + i, s), v("m" + i, s)]; }) }; }
    };
  }
  function passaro(ctx, x, y, k, b, vira, cor, cor2) {      // chapado também: corpo e duas asas de três pedaços, em que a ponta chega atrasada
    let asa = function (l, c) { let a = Math.sin(b) * 0.75 + 0.12, q = [[0, 0]], w = [2.6, 2.7, 2, 0.3], s = [7, 7, 8]; for (let i = 0; i < 3; i++) { let g = a + (i ? Math.sin(b - i * 0.75) * 0.55 - i * 0.05 : 0), p = q[i]; q.push([p[0] - (i ? 1.6 : -0.6), p[1] - Math.sin(g) * s[i] * (l ? 1 : 0.86)]); q[i + 1].push(Math.cos(g) * s[i]); } let e = q.map(function (p, i) { return [p[0] + w[i] * 0.8, p[1]]; }), d = q.map(function (p, i) { return [p[0] - w[i] * 1.35 - (i === 3 ? 2.5 : 0), p[1] + 0.7]; }).reverse(), v = e.concat(d); ctx.fillStyle = c; ctx.beginPath(); v.forEach(function (p, i) { ctx[i ? "lineTo" : "moveTo"](x + (p[0] + (l ? 0.4 : -1.2)) * k * vira, y + p[1] * k - (l ? 0 : 0.8 * k)); }); ctx.closePath(); ctx.fill(); }, u = -Math.sin(b - 0.5) * 0.9; y -= u * k;
    asa(0, cor2); ctx.fillStyle = cor; ctx.beginPath(); [[10, 0.6], [8, -0.9], [5.5, -0.9], [2, -1.3], [-5, -0.8], [-12, -1.5], [-12.5, 1.2], [-5, 1], [1, 1.9], [6, 0.9]].forEach(function (p, i) { ctx[i ? "lineTo" : "moveTo"](x + p[0] * k * vira, y + p[1] * k); }); ctx.closePath(); ctx.fill(); asa(1, cor);
  }
  return { POSES: POSES, GESTOS: GESTOS, novo: novo, agir: agir, anda: anda, ocioso: ocioso, desenhar: desenhar, desabar: desabar, passaro: passaro, locomove: locomove, CORRE: CORRE, ANDA: ANDA };
})();

// ==================================================================================================================
// OS OBJETOS: placas, poucas e retas. A origem é o pé do objeto
// ==================================================================================================================
const juntar = function () { return [].concat.apply([], arguments); };
const deitar = function (f, fn) { return F.mudar(f, fn).map(function (q) { q.p = q.p.slice().reverse(); return q; }); };
const na = function (n, faces) { faces.forEach(function (f) { f.frente = n; }); return faces; };
const MACANETA = juntar(na(3, F.caixa(20.4, 23.6, -23.5, -16.5, 1.2, 1.8, "ouro")), na(6, deitar(F.tronco(8, 0, 0.9, 2, 2.1, "ouro"), function (v) { return [v[0] + 22, v[2] - 20, v[1] + 1.8]; })), na(7, deitar(F.tronco(8, 2, 2.1, 3.6, 1.2, "ouro"), function (v) { return [v[0] + 22, v[2] - 20, v[1] + 1.8]; })));
function folha(m) { return juntar(F.caixa(0, 26, -58, 0, -1.2, 1.2, m), MACANETA); }
const PORTAS = { comum: folha("porta"), docs: folha("docs"), saida: folha("saida") };
const BATENTE = juntar(F.caixa(-16.5, -13, -62, 0, -FUNDO, -FUNDO + 3.5, "batente"), F.caixa(13, 16.5, -62, 0, -FUNDO, -FUNDO + 3.5, "batente"), F.caixa(-16.5, 16.5, -62, -58, -FUNDO, -FUNDO + 3.5, "batente"));
const MOVEIS = {                          // l: meia largura; h: altura. Todos se pulam, e todos param os tiros baixos
  mesa: { l: 22, h: 23, f: juntar(F.caixa(-22, 22, -23, -19.5, -40, -6, "madeira"), F.caixa(-19, -8, -19.5, 0, -37, -9, "madeira2"), F.caixa(8, 19, -19.5, 0, -37, -9, "madeira2"), na(9, F.caixa(-15, -3, -24, -23, -28, -14, "quadro")), na(12, F.caixa(6, 15, -31, -23, -30, -24, "metal"))) },
  muro: { l: 9, h: 25, f: juntar(F.caixa(-8, 8, -22, 0, -46, -4, "muro"), F.caixa(-9.5, 9.5, -25, -22, -48, -2.5, "degrau")) },
  sofa: { l: 25, h: 22, f: juntar(F.caixa(-19, 19, -26, -2, -46, -37, "estofado"), F.caixa(-19, 19, -13, -3, -37, -8, "estofado"), F.caixa(-25, -19, -20, -2, -46, -7, "estofado"), F.caixa(19, 25, -20, -2, -46, -7, "estofado")) },
  caixote: { l: 13, h: 25, f: juntar(F.caixa(-13, 13, -25, 0, -38, -8, "caixa"), na(8, F.caixa(-13.4, 13.4, -25.4, -21.5, -38.4, -7.6, "madeira")), na(8, F.caixa(-13.4, 13.4, -4, 0, -38.4, -7.6, "madeira"))) }
};
Object.keys(MOVEIS).forEach(function (k) { let m = MOVEIS[k], e = 0.8; m.l *= e; m.h *= e; m.f = F.mudar(m.f, function (v) { return [v[0] * e, v[1] * e, v[2]]; }); });      // na medida das pessoas
const AVISO = juntar(F.orienta([[[-6, 0, -31], [6, 0, -31], [4, -19, -37], [-4, -19, -37]], [[-6, 0, -43], [6, 0, -43], [4, -19, -37], [-4, -19, -37]], [[-6, 0, -31], [-6, 0, -43], [-4, -19, -37]], [[6, 0, -31], [6, 0, -43], [4, -19, -37]]], "placa"), na(3, [{ m: "sapato", dupla: true, p: [[-2.6, -4.5, -32.2], [2.8, -4, -32.1], [0.3, -12, -34.6]] }]));      // a placa de piso molhado
const LUMINARIA = juntar(F.caixa(-0.5, 0.5, -PE, -PE + 9, -46.5, -45.5, "arma"), F.tronco(8, -PE + 17, 10, -PE + 9, 3, "arma", { z: -46 }), F.tronco(8, -PE + 18.4, 6, -PE + 17, 8, "luz", { z: -46 }));
const PLANTA = juntar(F.tronco(6, 0, 4.5, -11, 6.5, "vaso", { z: -76 }), [0, 1, 2, 3, 4, 5, 6].map(function (i) { let a = i * 0.9 + 0.3, c = Math.cos(a), s = Math.sin(a), h = -30 - acaso(i, 3) * 14, r = 9 + acaso(i, 4) * 5; return { m: "folha", dupla: true, frente: 4, p: [[0, -10, -76], [c * r * 0.6 - s * 3.4, h * 0.75, -76 + s * r * 0.6 + c * 3.4], [c * r, h, -76 + s * r], [c * r * 0.6 + s * 3.4, h * 0.7, -76 + s * r * 0.6 - c * 3.4]] }; }));
const SIRENE = juntar(F.tronco(6, -PE + 3, 4, -PE, 5, "arma", { z: -30 }), F.tronco(6, -PE + 9, 2.4, -PE + 3, 3.4, "docs", { z: -30 }));
const CABINE = { atras: juntar(F.caixa(-29, 29, -84, 0, -FUNDO + 4, -FUNDO + 7, "cabine"), na(4, F.caixa(-25, 25, -78, -34, -FUNDO + 7, -FUNDO + 8, "cabine2")), na(8, F.caixa(-25, 25, -31, -28.5, -FUNDO + 8, -FUNDO + 12, "ouro"))), piso: F.caixa(-30, 30, 0, 6, -FUNDO + 4, -1, "cabine"), teto: juntar(F.caixa(-30, 30, -92, -84, -FUNDO + 4, -1, "cabine"), na(-3, F.caixa(-9, 9, -96, -92, -60, -36, "metal"))), luz: na(2, F.caixa(-12, 12, -84.2, -82.6, -60, -36, "luz")) };
const POSTES = [-1, 1].map(function (l) { return F.caixa(l * 28 - 1.2, l * 28 + 1.2, -84, 0, -FUNDO + 7, -FUNDO + 9.6, "ouro"); });
const barra = function (a, b, e, z0, z1, m) { let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), nx = -dy / d * e, ny = dx / d * e, q = [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], P = function (z) { return q.map(function (v) { return [v[0], v[1], z]; }); }, A = P(z0), B = P(z1); return F.orienta([A, B].concat([0, 1, 2, 3].map(function (i) { let j = (i + 1) % 4; return [A[i], A[j], B[j], B[i]]; })), m); };
const EIXO = 37, MOTO = (function () {    // a origem é o ponto em que a roda de trás toca o chão: é em torno dele que ela empina
  let roda = function (x) { let G = function (n, z, r, m, f) { return na(f, deitar(F.tronco(n, -z, r, z, r, m), function (v) { return [v[0] + x, v[2] - 9.5, v[1]]; })); }; return juntar(G(12, 2.3, 9.5, "pneu", 0), G(10, 2.7, 6.2, "metal", 1), G(8, 3, 4.4, "pneu", 2), G(6, 3.4, 1.8, "ouro", 3)); };
  return juntar(roda(0), roda(EIXO), barra([0, -9.5], [15, -13], 1.3, 3.4, 5, "aco"), barra([0, -9.5], [15, -13], 1.3, -5, -3.4, "aco"), barra([30, -31], [EIXO, -9.5], 1.2, 3.4, 5, "ouro"), barra([30, -31], [EIXO, -9.5], 1.2, -5, -3.4, "ouro"),
    na(2, F.caixa(11, 25, -17, -6, -4.4, 4.4, "metal")), na(4, F.caixa(13, 23, -14, -9, -5, 5, "aco")), na(6, F.mudar(F.tubo([[18, -5.5, 1.5, 1.4], [2, -7, 1.7, 1.6], [-13, -11, 2.4, 2.1]], "ouro"), function (v) { return [v[0], v[1], v[2] + 5.8]; })),
    na(5, F.tubo([[32, -25, 2.6, 3], [25, -26.5, 4.8, 4.6], [13, -24, 3, 3.4]], "moto")), na(5, F.tubo([[14, -23, 2, 3.4], [2, -23, 2.2, 3.8], [-7, -25.5, 1.4, 2.8]], "sapato")), na(5, F.tubo([[2, -20.5, 1.8, 3], [-8, -23.5, 1.8, 2.8], [-15, -27, 0.8, 1.4]], "moto")),
    na(6, F.tubo([[43, -23, 1.6, 2], [38, -26, 5, 4.6], [30, -27, 4, 4.4]], "moto")), na(9, F.caixa(41.4, 43.4, -26, -22, -2.4, 2.4, "luz")), na(9, F.orienta([[[37, -30, -3.4], [37, -30, 3.4], [31, -36, 2.4], [31, -36, -2.4]], [[30, -30, 0]]], "vidro").slice(0, 1).map(function (f) { f.dupla = true; return f; })), na(8, F.caixa(27.5, 29, -33, -31.6, -8, 8, "sapato")));
})(), SELA = [5, -24.5];
const VELAME = (function () { let n = 12, A = [[-40, 40], [-54, 37], [-64, 26], [-69, 11], [-70, 1]], f = []; for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { let P = function (r, j) { let a = (j + 0.5) / n * Math.PI * 2; return [Math.cos(a) * r[1], r[0] + (r === A[0] && j % 1 ? 2 : 0), Math.sin(a) * r[1] * 0.8]; }; f.push({ m: i % 2 ? "pano1" : "pano2", dupla: true, p: [P(A[k], i), P(A[k], i + 1), P(A[k + 1], i + 1), P(A[k + 1], i)] }); } return f; })();
const LASCA = {}; ["agua", "bala", "balaRuim", "po", "pano2", "docs", "metal"].forEach(function (m) { LASCA[m] = [{ m: m, dupla: true, p: [[0, -2.6, 0], [1.3, 0, 0], [0, 2.6, 0], [-1.3, 0, 0]] }]; });
LASCA.quepe = null;
const BALA = { bala: F.orienta([[[-6, 0, 0], [0, -1.3, 0], [0, 0, 1.3]], [[-6, 0, 0], [0, 0, 1.3], [0, 1.3, 0]], [[3, 0, 0], [0, -1.3, 0], [0, 0, 1.3]], [[3, 0, 0], [0, 0, 1.3], [0, 1.3, 0]]], "bala"), balaRuim: null }; BALA.balaRuim = BALA.bala.map(function (f) { return Object.assign({}, f, { m: "balaRuim" }); });
const PASTA = juntar(F.caixa(-9, 9, -7, 7, -1.5, 1.5, "ouro"), na(3, F.caixa(-7.5, 7.5, -8.5, 5, 1.5, 2, "quadro")), na(5, F.caixa(-9, 9, -3.5, 7, 2, 2.8, "ouro")), na(8, F.caixa(-2.5, 2.5, -0.5, 3.5, 2.8, 3.2, "docs")));
const SETA = F.orienta([[[14, 0, 0], [-8, -11, 0], [-3, 0, 6]], [[14, 0, 0], [-3, 0, 6], [-8, 11, 0]], [[14, 0, 0], [-8, -11, 0], [-3, 0, -6]], [[14, 0, 0], [-3, 0, -6], [-8, 11, 0]], [[-8, -11, 0], [-3, 0, 6], [-3, 0, -6]], [[-8, 11, 0], [-3, 0, 6], [-3, 0, -6]]], "luz");
const TRAJE = { eu: { calca: "calca", sapato: "sapato", paleto: "terno", gravata: "vinho" }, rival: { calca: "rivalCalca", sapato: "sapato", paleto: "rival", gravata: "gravataPreta" }, guarda: { calca: "fardaCalca", sapato: "sapato", paleto: "farda", quepe: "quepe", insignia: "insignia" } };
const A_TOA = { eu: ["cabeca", "celular", "gravata", "relogio", "olha", "bolso", "pe"], guarda: ["cabeca", "celular", "bocejo", "cruza", "calcanhar", "radio", "olha", "bolso", "pe"] };      // o que fazem quando não há nada para fazer
const QUEPE = [{ m: "quepe", dupla: true, p: [[-4, 0, 0], [-4.4, -2.4, 0], [-2.6, -3.8, 0], [3.4, -3.6, 0], [3.4, -0.6, 0], [6, 0.4, 0]] }];
const NUMEROS = ["111101101101111", "010110010010111", "111001111100111", "111001011001111", "101101111001001", "111100111001111", "111100111101111", "111001010010010", "111101111101111", "111101111001111"];

// ==================================================================================================================
// O PRÉDIO: sorteado a cada fase. Andar 0 é o terraço e N, o térreo. Cada andar tem a sua largura, à esquerda e à direita do bloco
// dos elevadores. As casas da grade evitam que uma coisa caia em cima da outra
// ==================================================================================================================
let N = ANDARES, andares = [], ligas = [], elevs = [], docs = null, BL = POCO;      // BL: meia largura do bloco central
const Y = function (f) { return f * FH; }, casaX = function (l, i) { return l * (BL + 17 + CASA * (i + 0.5)); }, bordaX = function (l, n) { return l * (BL + 25 + CASA * n); }, saidaX = function () { return andares[N].d; };
function nomeAndar(f) { return f === 0 ? "terraço" : f === N ? "térreo" : "andar " + (N - f); }
// as cores mudam com a fase, para não parecer sempre o mesmo prédio
const PREDIOS = [
  { laje: "#2a2740", quina: "#565170", poco: "#4a4560", trilho: "#8b8aa0", cabine: "#e0762f", ceu: [[30, 32, 72], [196, 96, 92]] },
  { laje: "#2b3327", quina: "#5b6850", poco: "#454f3e", trilho: "#8f9a80", cabine: "#c9a23a", ceu: [[22, 40, 62], [214, 138, 88]] },
  { laje: "#1b1a1e", quina: "#4a474f", poco: "#35333a", trilho: "#85828c", cabine: "#c8452f", ceu: [[24, 20, 48], [150, 70, 110]] },
  { laje: "#3a2329", quina: "#6f4a50", poco: "#54383f", trilho: "#a08a8c", cabine: "#3f8f8a", ceu: [[38, 26, 66], [226, 120, 84]] },
  { laje: "#3b3d44", quina: "#6d7079", poco: "#51545d", trilho: "#9ea2ad", cabine: "#d98a2f", ceu: [[20, 36, 74], [120, 110, 150]] },
  { laje: "#1f3136", quina: "#4b666c", poco: "#36494f", trilho: "#86a0a4", cabine: "#d9653f", ceu: [[16, 34, 58], [210, 112, 110]] },
  { laje: "#3a2f22", quina: "#6e5d47", poco: "#524636", trilho: "#a39478", cabine: "#4a78a8", ceu: [[34, 28, 60], [232, 152, 82]] }
];
function pintura() { return PREDIOS[(predio - 1) % PREDIOS.length]; }
function lajeDe(f) { if (f >= N) return [-9000, 9000]; let A = andares[f], B = andares[f + 1]; return f ? [Math.min(A.e, B.e) - 12, Math.max(A.d, B.d) + 12] : [B.e - 12, B.d + 12]; }      // a laje cobre o andar de baixo e sustenta o de cima: o que sobra é varanda, ou balanço
function varanda(f, l) { if (f < 1 || f >= N) return false; let L = lajeDe(f), A = andares[f]; return l < 0 ? L[0] + 12 < A.e - 30 : L[1] - 12 > A.d + 30; }
function limites(f) { let A = andares[f], L = lajeDe(f); if (!f) return [L[0] + 12, L[1] - 12]; return [varanda(f, -1) ? L[0] + 9 : A.e, varanda(f, 1) ? L[1] - 9 : f === N && portao > 0.72 ? 9000 : A.d]; }      // até onde se anda
function pedacos(f) {                     // o andar dividido pelo que não se atravessa a pé: paredes e poços
  let L = limites(f), c = andares[f].muros.map(function (m) { return [m, m]; }); elevs.forEach(function (e) { if (f >= e.de && f <= e.ate && e.ate > e.de) c.push([e.x - POCO, e.x + POCO]); }); c.sort(function (a, b) { return a[0] - b[0]; }); let r = [], x = L[0]; c.forEach(function (v) { r.push([x, v[0]]); x = v[1]; }); r.push([x, L[1]]); return r;
}
function pedaco(P, x) { for (let i = 0; i < P.length; i++) if (x <= P[i][1] + 0.5) return i; return P.length - 1; }
function tudoSeAlcanca() {                // nenhuma parede pode prender ninguém: do terraço se chega a tudo, e de tudo se chega à saída
  let P = andares.map(function (A) { return pedacos(A.f); }), id = function (f, x) { return f * 40 + pedaco(P[f], x); }, vai = {}, volta = {}, une = function (a, b) { (vai[a] = vai[a] || []).push(b); (volta[b] = volta[b] || []).push(a); }, todos = 0;
  P.forEach(function (p) { todos += p.length; }); ligas.forEach(function (l) { let a = id(l.f, l.tipo === "escada" ? l.x1 : l.x), b = id(l.f + 1, l.tipo === "escada" ? l.x0 : l.x); une(a, b); if (l.tipo !== "mastro") une(b, a); });
  elevs.forEach(function (e, i) { let k = 90000 + i; todos++; for (let f = e.de; f <= e.ate; f++) [-POCO - 1, POCO + 1].forEach(function (d) { let n = id(f, e.x + d); une(n, k); une(k, n); }); });
  let anda = function (de, m) { let v = {}, q = [de]; v[de] = 1; while (q.length) (m[q.pop()] || []).forEach(function (n) { if (!v[n]) { v[n] = 1; q.push(n); } }); return Object.keys(v).length; }; return anda(id(0, 0), vai) >= todos && anda(id(N, andares[N].d - 5), volta) >= todos - 0;
}
function construir() {
  Object.assign(CORES, { laje: pintura().laje, quina: pintura().quina, poco: pintura().poco, trilho: pintura().trilho, cabine: pintura().cabine }); fase = -1; portao = 0;
  let R = Math.random, nEl = N > 20 ? 2 + Math.floor(R() * 3) : predio === 1 ? 1 : predio === 2 || R() < 0.45 ? 2 : 1; BL = POCO * nEl + 17 * (nEl - 1); andares = []; ligas = []; elevs = [];
  for (let i = 0; i < nEl; i++) { let f = 1 + Math.floor((N - 1) * i / nEl); elevs.push({ x: (i - (nEl - 1) / 2) * 96, de: 1, ate: N, y: Y(f), v: 0, sent: i % 2 ? -1 : 1, pausa: 160 - i * 30 }); }
  // as larguras: blocos de um a quatro andares, cada lado por sua conta. A base é larga
  let larg = [[], []], maxi = 9 + Math.min(4, Math.floor(predio / 2)); [0, 1].forEach(function (s) { let n = 9; for (let f = N; f >= 1;) { let k = f === N ? 1 + Math.floor(R() * 3) : 1 + Math.floor(R() * 4); if (f < N) { let a = n; for (let t = 0; t < 6 && n === a; t++) n = 5 + Math.floor(R() * (maxi - 4)); } else n = 8 + Math.floor(R() * (maxi - 7)); for (; k > 0 && f >= 1; k--, f--) larg[s][f] = n; } larg[s][0] = larg[s][1]; });
  for (let f = 0; f <= N; f++) { let q = { "-1": larg[0][f], "1": larg[1][f] }; andares.push({ f: f, y: Y(f), n: q, e: bordaX(-1, q[-1]), d: bordaX(1, q[1]), vaos: [], portas: [], moveis: [], molhado: [], enfeites: [], muros: [], pilares: [], maos: [], cor: "parede" + [1, 0, 4, 2, 3, 5][(f + predio - 1) % 6], ocupa: { "-1": new Array(q[-1]).fill(0), "1": new Array(q[1]).fill(0) } }); }
  let livre = function (f, l, a, b) { let o = andares[f].ocupa[l]; for (let i = a; i <= b; i++) if (i < 0 || i >= o.length || o[i]) return false; return true; }, marca = function (f, l, a, b, v) { let o = andares[f].ocupa[l]; for (let i = Math.max(0, a); i <= Math.min(o.length - 1, b); i++) o[i] = v || 1; }, dois = [-1, 1];
  andares.forEach(function (A) { dois.forEach(function (l) { A.ocupa[l][0] = 1; }); });
  { let op = []; dois.forEach(function (l) { for (let de = 2; de < N - 3; de++) { let ate = de; while (ate + 1 < N && ate - de < 5 && andares[ate + 1].n[l] >= 9) ate++; if (andares[de].n[l] >= 9 && andares[de - 1].n[l] >= 7 && ate - de >= 2) op.push([l, de, ate]); } }); if (op.length && R() < 0.8) { let o = sorteia(op), l = o[0]; elevs.push({ x: casaX(l, 6), de: o[1], ate: o[2], y: Y(o[2]), v: 0, sent: -1, pausa: 60, lateral: true }); for (let f = o[1]; f <= o[2]; f++) marca(f, l, 5, 7, 2); marca(o[1] - 1, l, 6, 6, 1); } }      // o elevador auxiliar, onde o prédio é largo
  for (let f = 0; f < N; f++) {           // as ligações entre um andar e o de baixo
    let feitas = 0; (R() < 0.5 ? dois : [1, -1]).forEach(function (l, vez) {
      let r = R(), tipo = f === 0 ? (vez ? null : "vertical") : r < 0.42 ? "escada" : r < 0.68 ? "vertical" : r < 0.85 ? "mastro" : null; if (!tipo && !feitas && f) tipo = "vertical"; if (!tipo) return; let n = Math.min(andares[f].n[l], andares[f + 1].n[l]);
      for (let t = 0; t < (f ? 16 : 200); t++) {
        let c = tipo === "escada" ? 4 : 0, i = 1 + Math.floor(R() * (n - 1 - c)); if (i < 1 || !livre(f, l, i, i + c) || !livre(f + 1, l, i, i + c)) continue; let v = 100 + ligas.length; marca(f, l, i, i + c, v); marca(f + 1, l, i, i + c, v); feitas++;
        if (tipo === "escada") { let s = R() < 0.5 ? 1 : -1, a = casaX(l, i), b = casaX(l, i + 4), e = Math.min(a, b), d = Math.max(a, b); ligas.push({ tipo: tipo, f: f, x0: s > 0 ? e : d, x1: s > 0 ? d : e, s: s, sobe: R() < 0.5 ? 1 : -1, larg: d - e }); } else ligas.push({ tipo: tipo, f: f, x: casaX(l, i) }); return;      // x0: o pé da escada; x1: o alto
      }
    });
  }
  for (let f = 1; f <= N; f++) dois.forEach(function (l) {
    let A = andares[f], o = A.ocupa[l], n = o.length, vagas = function () { return o.map(function (v, i) { return v ? -1 : i; }).filter(function (i) { return i > 0; }); }, longe = function (i) { return [i - 1, i + 1].every(function (k) { return o[k] !== 9 && o[k] !== 2; }); };
    if (f > 1 && f < N && R() < 0.4 + Math.min(0.2, predio * 0.03) && casaX(1, 0) && andares[f + 1].n[l] >= 3) { let v = vagas().filter(function (i) { return i > 1 && i < Math.min(n, andares[f + 1].n[l]) - 1 && longe(i) && !(o[i - 1] >= 100) && !(o[i + 1] >= 100); }); if (v.length) { let i = sorteia(v), x = casaX(l, i); A.vaos.push([x - 19, x + 19]); o[i] = 9; } }      // o vão na laje
    for (let k = 0; k < (n > 9 ? 3 : 2); k++) { let v = vagas(); if (v.length) { let i = sorteia(v); A.portas.push({ x: casaX(l, i), f: f, tipo: "comum", abre: 0, quer: 0, descansa: 0 }); o[i] = 4; } }
    let v = vagas().filter(longe); if (v.length && R() < 0.72) { let i = sorteia(v), t = sorteia(Object.keys(MOVEIS)); A.moveis.push({ x: casaX(l, i), t: t, l: MOVEIS[t].l, h: MOVEIS[t].h }); o[i] = 5; }
    vagas().forEach(function (i) { A.enfeites.push({ x: casaX(l, i), t: sorteia(["planta", "quadro", "janela", "janela"]) }); });
    if (R() < 0.34) { let w = []; for (let i = 1; i < n - 2; i++) if ([i - 1, i, i + 1, i + 2].every(function (k) { return o[k] !== 9 && o[k] !== 2; })) w.push(i); if (w.length) { let i = sorteia(w), a = casaX(l, i) - l * 19, b = casaX(l, i + 2) - l * 4; A.molhado.push([Math.min(a, b), Math.max(a, b)]); } }      // o piso molhado, longe dos vãos
  });
  // as paredes que obrigam a dar a volta: uma de cada vez, e só fica a que não prende ninguém
  for (let f = 1; f <= N; f++) dois.forEach(function (l) { if (R() > 0.2 + Math.min(0.36, predio * 0.065)) return; let A = andares[f], o = A.ocupa[l], v = []; for (let i = 0; i < o.length - 1; i++) { let a = o[i], b = o[i + 1], x = l * (BL + 17 + CASA * (i + 1)); if (a !== 9 && b !== 9 && a !== 2 && b !== 2 && a !== 5 && b !== 5 && a !== 4 && b !== 4 && !(a >= 100 && a === b) && !A.molhado.some(function (m) { return x > m[0] - 16 && x < m[1] + 16; })) v.push(x); } if (!v.length) return; let x = sorteia(v); A.muros.push(x); A.muros.sort(function (a, b) { return a - b; }); if (!tudoSeAlcanca()) A.muros.splice(A.muros.indexOf(x), 1); else A.enfeites = A.enfeites.filter(function (q) { return Math.abs(q.x - x) > 24; }); });      // sempre com uma casa livre entre a parede e a porta mais próxima
  // por fora: pilares sob os balanços compridos, mãos-francesas sob os curtos
  for (let f = 1; f < N; f++) dois.forEach(function (l) { let a = l < 0 ? andares[f].e : andares[f].d, b = l < 0 ? andares[f + 1].e : andares[f + 1].d, sobra = (a - b) * l; if (sobra < 30) return; if (sobra < 70) { andares[f + 1].maos.push(l); return; } let xs = [a - l * 14]; if (sobra > 170) xs.push(a - l * sobra * 0.55); xs.forEach(function (x) { for (let h = f + 1; h <= N; h++) { andares[h].pilares.push(x); let L = lajeDe(h); if (h === N || (x > L[0] && x < L[1])) break; } }); });
  andares.forEach(function (A) { A.lampadas = []; dois.forEach(function (l) { for (let x = BL + 95; x < Math.abs(l < 0 ? A.e : A.d) - 30; x += 150) A.lampadas.push(l * x); }); A.lampadas = A.lampadas.filter(function (x) { return !elevs.some(function (v) { return A.f >= v.de && A.f <= v.ate && Math.abs(v.x - x) < 46; }) && !A.muros.some(function (m) { return Math.abs(m - x) < 16; }); }); });
  let alvo = Math.round(N * entre(0.5, 0.78)), p = null; for (let d = 0; !p && d < N; d++) [alvo + d, alvo - d].forEach(function (f) { if (!p && f > 1 && f < N && andares[f].portas.length) p = sorteia(andares[f].portas); }); p.tipo = "docs"; docs = p;
}
function cortes(f) {                      // os trechos em que a laje falta: vãos e poços de elevador
  let c = andares[f].vaos.map(function (v) { return v.slice(); }); elevs.forEach(function (e) { if (f >= e.de && f < e.ate) c.push([e.x - POCO, e.x + POCO]); }); return c.sort(function (a, b) { return a[0] - b[0]; });
}
function trechos(f) { let r = [], L = lajeDe(f), x = L[0]; cortes(f).forEach(function (c) { r.push([x, c[0]]); x = c[1]; }); r.push([x, L[1]]); return r; }

// ==================================================================================================================
// O ESTADO E AS REGRAS
// ==================================================================================================================
let mundo = newAstrObj(), palco = null; mundo.materialState = "gaseous";
let estado = "menu", tempo = 0, fimEm = 0, inicio = 0, pontos = 0, vidas = VIDAS, predio = 1, alarme = 0, temDocs = false, cam = { x: 0, y: -20, treme: 0 };
let eu = null, guardas = [], tiros = [], lascas = [], avisos = [], chegada = 0, velame = null, moto = null, portao = 0, fumos = [], vista = { l: -260, r: 260, t: -150, b: 150 }, antes = {};
const noCanvas = !!document.getElementById("viewport");
function gente(x, y) { return { x: x, y: y, z: ZP, vx: 0, vy: 0, lado: 1, rumo: 0, costas: 0, u: Math.random(), arma: false, achata: 1, b: BONECO.novo() }; }
function andaresDaFase() { return Math.min(MAXIMO, ANDARES + (predio - 1) * CRESCE + (predio > 1 ? Math.floor(Math.random() * 3) - 1 : 0)); }
function comecar(outro) {                 // outro: true, a fase seguinte; "mesma", o mesmo prédio outra vez
  if (!outro) { pontos = 0; vidas = VIDAS; predio = 1; } if (outro !== "mesma") { N = andaresDaFase(); construir(); } else { portao = 0; docs.tipo = "docs"; andares.forEach(function (A) { A.portas.forEach(function (p) { p.quer = p.descansa = 0; p.usa = false; }); }); }
  guardas = []; tiros = []; lascas = []; avisos = []; fumos = []; chegada = 420; rival = null; darDocs("sala"); alarme = 0; chegaRival = predio % RIVAL === 0 ? 240 : 0; let L = lajeDe(0), x = sorteia([-1, 1]) * 150; moto = { x: saidaX() + 112, y: Y(N), z: -52, g: 0, a: 0, r: 0.1, vx: 0, marca: [], fase: "", t: 0 };
  eu = Object.assign(gente(limite(x, L[0] + 50, L[1] - 50), -400), { modo: "paraquedas", chaoY: 0, apoio: null, recarga: 0, seguro: { x: limite(120, L[0] + 50, L[1] - 50), f: 0 }, imune: 0, t: 0, alto: 40, trava: {} }); velame = { x: eu.x, y: eu.y, a: 0, solto: 0 }; inicio = tempo; estado = "jogo"; tocar("comeca"); anunciar("fase " + predio + ": " + (N - 1) + " andares");
}
function morrer(como, vem) {              // vem: o sentido em que o tiro ia
  let R = eu.rival; if (eu.modo === "morto" || (eu.modo === "moto" && !(R && moto.fase !== "roda" && moto.fase !== "empina")) || (eu.imune > 0 && como === "tiro")) return; if (R && eu.modo === "moto") { moto.fase = ""; eu.y = moto.y; } if (tenho() && (R || rival)) { derrubar(eu); anunciar(R ? "os documentos caíram: pegue-os!" : "você deixou cair os documentos!"); }
  eu.modo = "morto"; eu.como = como; eu.t = 0; eu.arma = false; eu.tonto = 0; if (!R) cam.treme = 7;
  if (como === "tiro") tombar(eu, vem); if (como === "queda") tombar(eu, 0); if (como === "esmagado") for (let i = 0; i < 14; i++) solta("po", eu.x, eu.y - 10, entre(-3, 3), entre(-2, 1)); eu.vx = 0; eu.vy = 0;
  tocar(como === "tiro" ? "morre" : "queda"); if (como === "tiro") estouro(eu.x, eu.y - 72, "BANG!", { tam: 21, cor: "#ff5a3c" }); else estouro(eu.x, eu.y - 52, como === "queda" ? "PLOFT!" : "CRAC!", { tam: 22 });
}
function chaoEm(c) { return function (x, y) { let e = c.apoio && c.apoio.e; if (e && Math.abs(x - e.x) < 30) return c.apoio.onde === "teto" ? e.y - PE : e.y; for (let f = Math.max(0, Math.ceil((y - 9) / FH)); f <= N; f++) if (!cortes(f).some(function (v) { return x > v[0] && x < v[1]; })) return Y(f); return Y(N); }; }      // a laje que houver embaixo: quem é atirado num vão continua caindo
function tombar(c, vem) { if (vem) c.lado = -vem; BONECO.desabar(c, vem ? 1 : 0, chaoEm(c), function (x) { let f = limite(Math.round(c.y / FH), 0, N), L = limites(f), a = L[0], b = L[1]; andares[f].muros.forEach(function (m) { if (m < c.x) a = Math.max(a, m + 5); else b = Math.min(b, m - 5); }); return b - a < 60 ? c.x : limite(x, Math.min(c.x, a + 26), Math.max(c.x, b - 26)); }); }
function renascer() {
  if (--vidas <= 0) { terminar(); return; } let s = eu.seguro; eu = Object.assign(eu, gente(s.x, Y(s.f)), { modo: "chao", apoio: null, imune: 150, t: 0, recarga: 0, chaoY: Y(s.f), alto: 40, trava: {}, agacha: false, freada: 0, mostra: 0, coice: 0 }); guardas = guardas.filter(function (g) { return Math.abs(g.y - eu.y) > 60 || Math.abs(g.x - eu.x) > 230; }); tiros = []; chegada = Math.max(chegada, 160);
}
function terminar() { estado = "fim"; fimEm = tempo; if (pontos > recorde) { recorde = pontos; guardar(); } tocar("fim"); }
// ---- balões de quadrinhos: estouro (barulhos), fala (com rabicho, acompanha quem diz) e, junto deles, uma legenda com os pontos ----
function estouro(x, y, s, o) { avisos.push(Object.assign({ tipo: "estouro", x: x, y: y, s: s, t: 0, vida: 52, tam: 19, giro: entre(-0.16, 0.16), n: Math.random() * 99 }, o)); }
function fala(de, s, o) { avisos = avisos.filter(function (a) { return a.de !== de; }); avisos.push(Object.assign({ tipo: "fala", de: de, s: s, t: 0, vida: 78, tam: 10.5, giro: 0, n: 0 }, o)); }
const SUSTOS = ["Ei!", "Alto lá!", "Parado aí!", "Intruso!", "Quem é você?"];
function solta(m, x, y, vx, vy, z) { lascas.push({ m: m, x: x, y: y, z: z === undefined ? ZP + entre(-6, 6) : z, vx: vx, vy: vy, arfa: entre(0, 6), guinada: entre(0, 6), g: entre(-0.3, 0.3), t: 0, vida: entre(16, 40) }); }

// ---- o que é sólido: retângulos [x0, y0, x1, y1, dono] perto de um ponto ----
function solidos(y) {
  let r = [], f0 = Math.max(0, Math.floor((y - 60) / FH)), f1 = Math.min(N, Math.ceil((y + 30) / FH));
  for (let f = f0; f <= f1; f++) { trechos(f).forEach(function (t) { r.push([t[0], Y(f), t[1], Y(f) + LAJE, null]); }); andares[f].moveis.forEach(function (m) { r.push([m.x - m.l, Y(f) - m.h, m.x + m.l, Y(f), null]); }); }
  for (let f = Math.max(1, f0); f <= f1; f++) {      // paredes de fora, com passagem para as varandas, peitoris e paredes de dentro
    let A = andares[f], y1 = Y(f), y0 = y1 - PE, L = lajeDe(f); A.muros.forEach(function (m) { r.push([m - 5, y0, m + 5, y1, null]); }); if (varanda(f, -1)) r.push([A.e - 12, y0, A.e, y1 - 60, null], [L[0] - 30, y0, L[0] + 9, y1, null]); else r.push([A.e - 40, y0, A.e, y1, null]);
    if (f === N) r.push([A.d, y0, A.d + 12, portao < 0.72 ? y1 : y1 - 66, null]); else if (varanda(f, 1)) r.push([A.d, y0, A.d + 12, y1 - 60, null], [L[1] - 9, y0, L[1] + 30, y1, null]); else r.push([A.d, y0, A.d + 40, y1, null]);
  }
  elevs.forEach(function (e) { r.push([e.x - 29.5, e.y, e.x + 29.5, e.y + 6, e, "piso"], [e.x - 29.5, e.y - PE, e.x + 29.5, e.y - 84, e, "teto"]); }); return r;
}
const LARGO = 5;
function bate(c, S) { for (let i = 0; i < S.length; i++) { let s = S[i]; if (c.x + LARGO > s[0] && c.x - LARGO < s[2] && c.y > s[1] + 0.01 && c.y - c.alto < s[3] - 0.01) return s; } return null; }
function fisica(c) {                      // anda e para nas coisas. Devolve true quando pousa neste quadro
  let S = solidos(c.y), pousou = false; c.x += c.vx; let s = bate(c, S); if (s) { if (c.apoio !== undefined && c.vy >= 0 && c.y - s[1] < 5.5) { let y = c.y; c.y = s[1]; if (bate(c, S)) { c.y = y; c.x -= c.vx; c.vx = 0; } } else { c.x -= c.vx; c.vx = 0; } }
  c.y += c.vy; s = bate(c, S); c.noChao = false; if (s) { if (c.vy >= 0) { c.y = s[1]; pousou = true; c.noChao = true; c.apoio = s[4] ? { e: s[4], onde: s[5] } : null; c.impacto = c.vy; c.vy = 0; } else { c.y = s[3] + c.alto; c.vy = 0.4; } } return pousou;
}
function andarEm(c, v) { let q = c.vx; c.vx = v; let p = BONECO.anda(c); c.vx = q; return p; }      // o passo, numa velocidade que não é a do lugar
function virar(c, v) { let alvo = c.lado > 0 ? 0 : Math.PI, d = alvo - c.rumo; c.rumo += Math.sign(d) * Math.min(Math.abs(d) * 0.4 + 0.02, v || 0.26); if (Math.abs(alvo - c.rumo) < 0.02) c.rumo = alvo; }

// ---- elevadores: sobem todos os andares, descem todos, e obedecem a quem está dentro ----
function moverElevador(e, quem) {         // quem: [{ c: pessoa, k: teclas }]
  let vale = quem.filter(function (q) { return q.c && q.c.modo === "chao" && q.c.apoio && q.c.apoio.e === e && q.c.apoio.onde === "piso"; }), dentro = vale[0], k = dentro ? dentro.k : {}, topo = Y(e.de), base = Y(e.ate), y0 = e.y;
  if (dentro && !e.dentro && estado === "jogo") { e.pausa = 0; e.alvo = Math.round(e.y / FH); } if (!dentro && e.dentro) { e.pausa = 50; e.alvo = Math.round(e.y / FH); } e.dentro = !!dentro;
  let q = 0; if (dentro) { if (k.w) q = -1; else if (k.s) q = 1; if (q) e.alvo = limite(q < 0 ? Math.ceil((e.y - 6) / FH) - 1 : Math.floor((e.y + 6) / FH) + 1, e.de, e.ate); }      // solto, segue até o andar mais próximo naquele sentido
  if (e.alvo === undefined) e.alvo = Math.round(e.y / FH);
  if (!dentro && Math.abs(e.y - Y(e.alvo)) < 0.4) { if (e.pausa > 0) e.pausa--; else { if (e.alvo >= e.ate) e.sent = -1; if (e.alvo <= e.de) e.sent = 1; e.alvo += e.sent; e.pausa = PARADA; if (perto(e)) tocar("elevador"); } }
  let d = Y(e.alvo) - e.y, V = dentro ? ELEVADOR * 1.35 : ELEVADOR, v = limite(d * 0.09, -V, V); if (q && ((q < 0 && e.y > topo + 8) || (q > 0 && e.y < base - 8))) v = q * V; e.v += (v - e.v) * 0.14; e.y += e.v; if (Math.abs(d) < 0.35 && Math.abs(e.v) < 0.12) { e.y = Y(e.alvo); e.v = 0; } e.y = limite(e.y, topo, base);
  let dy = e.y - y0; if (estado !== "jogo") return; quem.forEach(function (g) {
    let c = g.c, morre = function () { sendo(c, function () { morrer("esmagado"); }); }; if (!c) return; if (c.apoio && c.apoio.e === e && (c.modo === "chao" || c.modo === "morto")) { c.y += dy; if (c.apoio.onde === "teto" && c.modo === "chao") { let vao = e.y - PE - (Y(e.de - 1) + LAJE); if (vao < 25) morre(); } }
    else if (c.modo === "chao" || c.modo === "ar") [[e.y, e.y + 6, "piso"], [e.y - PE, e.y - 84, "teto"]].forEach(function (p) {      // a cabine encosta em quem está de pé na beira, ou embaixo dela
      if (c.y <= p[0] + 0.01 || c.y - c.alto >= p[1] || Math.abs(c.x - e.x) >= 29.5 + LARGO) return; if (Math.abs(c.x - e.x) > 22) { c.x = e.x + Math.sign(c.x - e.x) * (30 + LARGO); return; }
      if (c.y - p[0] < 14) { c.y = p[0]; c.apoio = { e: e, onde: p[2] }; c.vy = 0; } else if (dy > 0 && c.modo === "chao") morre();
    });
  });
}
function perto(o) { return eu && Math.abs(o.y - eu.y) < 150; }

// ---- o espião ----
function atirar() { if (eu && estado === "jogo") { eu.querTiro = 12; disparar(); } }      // o pedido vale por alguns quadros: se a arma ainda recarrega, sai logo depois
function disparar() {
  if (!(eu.querTiro > 0) || eu.recarga > 0 || (eu.modo !== "chao" && eu.modo !== "ar")) return; let baixo = eu.modo === "chao" && eu.agacha; eu.querTiro = 0; eu.recarga = 15; eu.mostra = 30; eu.coice = 1; eu.vx -= eu.lado * 0.25;
  tiros.push({ x: eu.x + eu.lado * 12, y: eu.y - (baixo ? 13 : 30.5), vx: eu.lado * (eu.rival ? 4.6 : TIRO), meu: !eu.rival, t: 0 }); tocar("tiro"); if (!eu.rival && predio >= OUVEM) guardas.forEach(function (g) { if (g.modo === "ronda" && g.alerta <= 0 && Math.abs(g.y - eu.y) < 30 && Math.abs(g.x - eu.x) < 340) { g.ouviu = 110; g.lado = Math.sign(eu.x - g.x) || 1; g.b.gesto = null; } });
}
function entrar(p) { eu.modo = "porta"; eu.porta = p; eu.fase = "entra"; eu.t = 0; eu.vx = 0; p.quer = 1; eu.eraX = eu.x; tocar("porta"); }
function adere(c) {                       // 1 no piso seco; no molhado, quase nada
  if (c.apoio || c.modo === "ar") return 1; let A = andares[Math.round(c.y / FH)]; return A && Math.abs(c.y - A.y) < 1 && A.molhado.some(function (m) { return c.x > m[0] && c.x < m[1]; }) ? MOLHADO : 1;
}
function respinga(c) { if (Math.abs(c.vx) > 0.7 && tempo % 5 === 0) for (let i = 0; i < 2; i++) solta("agua", c.x + entre(-4, 4), c.y - 2, c.vx * entre(0.2, 0.9), entre(-1.6, -0.6)); }
function ligaPerto(f, desce) {            // a escada que W ou S pegam daqui. Quem vem correndo pega de um pouco mais longe
  let m = null, md = 1e9; ligas.forEach(function (l) { if (l.f !== (desce ? f : f - 1) || (!desce && l.tipo === "mastro")) return; let x = l.tipo === "escada" ? (desce ? l.x1 : l.x0) : l.x, d = Math.abs(x - eu.x), indo = (x - eu.x) * eu.vx > 0 ? Math.abs(eu.vx) * 7 : 0; if (d < PEGA + indo && d < md) { md = d; m = l; } }); return m;
}
function moverEu(k, toque) {
  eu.t++; disparar(); ["querTiro", "recarga", "mostra", "imune", "pouso", "empurra"].forEach(function (n) { if (eu[n] > 0) eu[n]--; }); eu.coice = (eu.coice || 0) * 0.78; if (!k.w) eu.trava.w = false; if (!k.s) eu.trava.s = false; eu.quisW = toque.w ? 14 : Math.max(0, (eu.quisW || 0) - 1);
  let dx = (k.d ? 1 : 0) - (k.a ? 1 : 0), alvoZ = ZP, costas = 0, P = BONECO.POSES, age = BONECO.agir, f = Math.round(eu.y / FH), vf = Math.abs(eu.vx), M = eu.b.m;
  if (eu.modo === "paraquedas") {
    eu.vx += (dx * 1.3 + Math.sin(tempo * 0.03) * 0.3 - eu.vx) * 0.035; eu.x = limite(eu.x + eu.vx, lajeDe(0)[0] + 30, lajeDe(0)[1] - 30); eu.y += 1.35; if (dx) eu.lado = dx; virar(eu, 0.1); velame.x = eu.x; velame.y = eu.y; velame.a = -eu.vx * 0.09 + Math.sin(tempo * 0.045 - 0.9) * 0.03; age(eu, "pendura", P.pendura(tempo, 0, eu.vx * eu.lado), false);
    if (eu.y >= 0) { eu.y = 0; eu.modo = "chao"; eu.apoio = null; eu.vx += eu.lado * 0.8; M.pesoV += 0.2; velame.solto = 1; velame.vx = 1.6; tocar("pousa"); poeira(eu.x, 0, 8); } eu.z = ZP; return;
  }
  if (eu.modo === "chao" || eu.modo === "ar") {
    let chao = eu.modo === "chao", cab = chao && eu.apoio && eu.apoio.onde === "piso" ? eu.apoio.e : null, laje = chao && !eu.apoio && Math.abs(eu.y - Y(f)) < 1, teto = chao && eu.apoio && eu.apoio.onde === "teto" ? eu.apoio.e.y - PE - Y(eu.apoio.e.de - 1) - LAJE : 99, S = k.s && !eu.trava.s;
    if (laje && k.w && !eu.trava.w) { let l = ligaPerto(f, false), p = eu.quisW && andares[f].portas.find(function (p) { return Math.abs(p.x - eu.x) < 16 && p.descansa <= 0 && !p.usa; }); if (l) { pegar(l, 0); return; } if (p) { entrar(p); return; } }
    if (laje && S) { let l = ligaPerto(f, true); if (l) { pegar(l, 1); return; } }
    let vaiPegar = laje && S && dx && ligas.some(function (l) { let x = (l.tipo === "escada" ? l.x1 : l.x) - eu.x; return l.f === f && x * dx > 0 && x * dx < 90; });      // S com a direção apertada, a caminho de uma descida: continua andando até ela
    eu.agacha = chao && ((S && !vaiPegar && !(cab && (Math.round(cab.y / FH) < cab.ate || cab.y < Y(cab.ate) - 2))) || teto < 44); eu.alto = eu.agacha ? 24 : chao ? 40 : 36;
    let ad = chao ? adere(eu) : 1, solto = ad < 1; if (solto) { eu.freada = 0; respinga(eu); if (vf > 1.4 && !eu.molhou) { tocar("escorrega"); if (!(eu.opa > tempo)) { eu.opa = tempo + 500; fala(eu, sorteia(["Opa!", "Êpa!", "Uou!"]), { vida: 50 }); } } } eu.molhou = solto;
    if (chao && !solto && !eu.agacha && dx && dx !== eu.lado && vf > 1.1 && !eu.freada) { eu.freada = 1; eu.lado = dx; poeira(eu.x - dx * 8, eu.y, 4); tocar("freia"); }      // a virada: o pé da frente trava, o corpo cai para trás, e só depois arranca
    if (eu.freada) { eu.vx -= Math.sign(eu.vx) * Math.min(Math.abs(eu.vx), VIRADA); if (Math.abs(eu.vx) < 0.15 || !dx) { eu.freada = 0; eu.empurra = dx ? 12 : 0; } }
    else { let q = eu.agacha || (eu.mostra > 8 && chao && vf < 0.9) ? 0 : dx * CORRE * (eu.veloz || 1), a = chao ? (q ? ARRANCA * (eu.empurra > 0 ? 1.6 : 1) : FREIA) : dx ? 0.11 : 0.03; a *= ad; eu.vx += limite(q - eu.vx, -a, a); if (dx) eu.lado = dx; }
    if (chao && toque.space && teto > 48) { eu.vy = -PULO * (cab ? 0.8 : 1); eu.modo = "ar"; eu.apoio = null; eu.alto = 36; tocar("pulo"); chao = false; } eu.vy = chao ? 0.6 : Math.min(9, eu.vy + GRAVIDADE - (k.space && eu.vy < 0 ? 0.05 : 0));
    let vinha = eu.vy, pousou = fisica(eu); if (f <= 0 && eu.y < 40) eu.x = limite(eu.x, lajeDe(0)[0] + 14, lajeDe(0)[1] - 14);
    if (pousou) { if (!chao) { if (eu.y - eu.chaoY > 62) { morrer("queda"); return; } eu.modo = "chao"; if (vinha > 1.5) { M.pesoV += vinha * 0.034; poeira(eu.x, eu.y, 3); tocar("pousa"); } } eu.chaoY = eu.y; if (!eu.apoio && Math.abs(eu.y - Y(Math.round(eu.y / FH))) < 1 && tempo % 10 === 0) eu.seguro = { x: eu.x, f: Math.round(eu.y / FH) }; } else if (chao) { eu.modo = "ar"; eu.vy = Math.max(0, eu.vy - 0.6); }
    chao = eu.modo === "chao"; vf = Math.abs(eu.vx); virar(eu, eu.freada ? 0.12 : 0.24); eu.arma = eu.mostra > 0; eu.apontando = (eu.apontando || 0) + ((eu.mostra > 6 ? 1 : 0) - (eu.apontando || 0)) * (eu.mostra > 6 ? 0.55 : 0.14);
    let u0 = eu.u, nome, p; if (!chao) { nome = eu.y - eu.chaoY > 50 ? "desaba" : eu.vy < 0.6 ? "sobe" : "cai"; p = P[nome](tempo); } else if (eu.agacha) { nome = eu.mostra > 6 ? "miraBaixo" : "abaixa"; p = P[nome](tempo); } else if (eu.tonto > 24) { nome = "recua"; p = P.recua(); } else if (eu.freada) { nome = "freia"; p = P.freia(); } else if (solto && dx && (eu.vx * dx < 0.5 * CORRE)) { nome = "patina"; p = andarEm(eu, CORRE * 1.15).slice(); p[0] += 0.12; } else if (solto && vf > 0.7 && !dx) { nome = "escorrega"; p = P.escorrega(tempo); } else if (vf > 0.14) { nome = "anda"; p = BONECO.anda(eu); if (vf > 0.8 && Math.floor(u0 * 2) !== Math.floor(eu.u * 2)) tocar("passo"); } else if (eu.mostra > 6) { nome = "mira"; p = P.mira(); } else { nome = "parado"; p = P.parado(tempo, eu.b.n); if (!alarme || eu.b.gesto) BONECO.ocioso(eu, A_TOA.eu); else if (tempo % 240 === 0) { eu.b.gesto = "olha"; eu.b.gt = 0; } }
    if (eu.apontando > 0.02) { p = p.slice(); p[9] += (1.55 + eu.coice * 0.42 - p[9]) * eu.apontando; p[10] += (0.04 + eu.coice * 0.3 - p[10]) * eu.apontando; if (eu.b.resto && eu.mostra > 6) { eu.b.resto[9] *= 0.45; eu.b.resto[10] *= 0.45; } } age(eu, nome, p, chao);
    if (f === N && eu.x > saidaX() + 84 && chao && tenho()) { eu.modo = "moto"; eu.t = 0; moto.fase = "chega"; moto.t = 0; moto.quem = eu; eu.b.gesto = null; if (eu.rival) anunciar("o rival está fugindo!", "#ff6a4a"); } if (f === N && !eu.rival && !temDocs && Math.abs(eu.x - saidaX() + 6) < 8 && dx > 0 && !(eu.disse > tempo)) { eu.disse = tempo + 200; tocar("trancada"); fala(eu, "Preciso dos documentos!", { vida: 100 }); }
  }
  else if (eu.modo === "vertical" || eu.modo === "mastro") {
    let l = eu.liga, topo = Y(l.f), base = Y(l.f + 1), mastro = eu.modo === "mastro", chegou = Math.abs(eu.z - ZE - 5) < 9; alvoZ = ZE + 5; costas = mastro ? 0 : 1; eu.arma = false; eu.x += (l.x - (mastro ? 5 * eu.lado : 0) - eu.x) * 0.2; if (k.s && !mastro) eu.escorre = true; if (k.w) eu.escorre = false;
    let q = !chegou ? 0 : mastro ? MASTRO : eu.escorre ? DESLIZA : k.w ? -SOBE_ESCADA : 0; eu.vy += (q - eu.vy) * (q > 1 ? 0.09 : 0.25); eu.y += eu.vy; if (!mastro && eu.vy > 2.5 && tempo % 5 === 0) solta("metal", eu.x + sorteia([-7, 7]), eu.y - 24, entre(-0.4, 0.4), -1, ZE + 6); if (eu.vy < -0.3 && Math.floor(eu.y / 8.8) !== Math.floor((eu.y - eu.vy) / 8.8)) tocar("degrau");
    if (!chegou) age(eu, "anda", andarEm(eu, 0.8), true); else age(eu, mastro ? "mastro" : eu.escorre ? "desliza" : "escala", mastro ? P.mastro(tempo) : eu.escorre ? P.desliza(tempo) : P.escala(eu.y), false); if (eu.y >= base && eu.vy > 0.02) sair(base, eu.vy); else if (eu.y <= topo && eu.vy < 0) sair(topo, 0);
  }
  else if (eu.modo === "escada") {        // a rolante leva sozinha; andando, chega-se antes, ou se vence o sentido dela
    let l = eu.liga, q = limite((k.w ? 1 : 0) - (k.s ? 1 : 0) + dx * l.s, -1, 1), chegou = Math.abs(eu.z - ZE) < 10; alvoZ = ZE; eu.arma = false; eu.passoE = (eu.passoE || 0) + (q * NA_ROLANTE - (eu.passoE || 0)) * 0.12; let v = chegou ? eu.passoE + l.sobe * ROLANTE : 0; eu.par += v / l.larg; eu.ajuste *= 0.86; eu.x = l.x0 + l.s * l.larg * eu.par + eu.ajuste; eu.y += (alturaRolante(l, eu.par * l.larg) - eu.y) * 0.6;
    let anda = Math.abs(eu.passoE) > 0.2 || !chegou; if (q) eu.lado = q * l.s; else if (Math.abs(eu.passoE) < 0.2) eu.lado = l.sobe * l.s; virar(eu, 0.2); let p = anda ? andarEm(eu, chegou ? Math.abs(eu.passoE) * 1.05 : 0.9).slice() : P.parado(tempo, 1).slice(), sobe = eu.lado === l.s; if (anda && chegou) { p[3] = p[3] * 0.8 + 0.16; p[6] = p[6] * 0.8 + 0.16; p[4] += 0.14; p[7] += 0.14; p[0] += sobe ? 0.1 : -0.06; } else if (chegou) { let i = Math.cos(eu.rumo) > 0 ? 9 : 11; p[i] = 0.75; p[i + 1] = 0.85; }
    age(eu, anda ? "anda" : "parado", p, true); if (eu.par >= 1) sair(Y(l.f), 0, l.s); else if (eu.par <= 0) sair(Y(l.f + 1), 0, -l.s);
  }
  else if (eu.modo === "porta") {
    let p = eu.porta; alvoZ = eu.z; eu.arma = false; if (eu.fase === "entra") { costas = 1; eu.x += (p.x - eu.x) * 0.12; if (eu.t > 9) { eu.z -= Math.min(1.9, (eu.t - 9) * 0.16); age(eu, "anda", andarEm(eu, 0.95), true); } else age(eu, "parado", P.parado(tempo, 0), true); if (eu.z < -FUNDO - 14) { eu.fase = "dentro"; eu.t = 0; p.quer = 0; } }
    else if (eu.fase === "dentro") {
      costas = 0; if (p === docs && dono === "sala") { if (eu.t % 24 === 0) tocar("busca"); if (eu.t > 110) { let R = eu.rival; darDocs(R ? "rival" : "eu"); docs.tipo = "comum"; if (!R) { pontos += 500; chegada = 90; fala(eu, "Peguei!", { nota: "+500", vida: 110 }); } else { fala(eu, "Cheguei primeiro!", { vida: 110 }); anunciar("o rival pegou os documentos!", "#ff6a4a"); } tocar("documentos"); eu.t = 0; eu.fase = "sai"; p.quer = 1; } }
      else if (eu.t > ESCONDE || (eu.t > 25 && (toque.w || toque.s || toque.a || toque.d || toque.space))) { eu.fase = "sai"; eu.t = 0; p.quer = 1; tocar("porta"); }
    }
    else { eu.rumo = Math.PI / 2; eu.costas = 0; if (eu.t > 10) { eu.z += Math.min(2.1, (eu.t - 10) * 0.16); age(eu, "anda", andarEm(eu, 1), true); } if (eu.z >= ZP) { eu.z = ZP; eu.modo = "chao"; eu.apoio = null; eu.trava = { w: true, s: true }; p.quer = 0; p.descansa = 150; eu.chaoY = eu.y; } }
  }
  else if (eu.modo === "morto") { if (eu.b.corpo) { eu.b.corpo.passo(); if (eu.b.corpo.pancada) { tocar("corpo"); poeira(eu.x, eu.y, 5); } } else { eu.achata = Math.max(0.1, eu.achata * 0.75); age(eu, "abaixa", P.abaixa(0), true); } if (eu.t > 130 && !eu.rival) { renascer(); return; } }
  else if (eu.modo === "moto") { fugir(); return; }
  if (eu.modo !== "porta") eu.z += (alvoZ - eu.z) * 0.15; eu.costas += (costas - eu.costas) * 0.16;
}
// ---- a fuga: monta, liga, dá uma rodopiada derrapando no lugar e sai empinando ----
function fumaca(x, y, z, n) { for (let i = 0; i < n; i++) fumos.push({ x: x + entre(-4, 4), y: y - entre(0, 4), z: z + entre(-4, 4), vx: entre(-0.7, 0.7), vy: entre(-0.7, -0.1), r: entre(2.5, 5), t: 0, vida: entre(28, 60) }); }
function fugir() {
  let m = moto, P = BONECO.POSES, age = BONECO.agir, passa = function (f) { m.fase = f; m.t = 0; }; m.t++; eu.costas = 0; eu.rumo += (0 - eu.rumo) * 0.2; eu.arma = false;
  if (m.fase === "chega") { let d = m.x + 3 - eu.x; eu.lado = 1; eu.vx += (limite(d * 0.12, -1.7, 1.7) - eu.vx) * 0.16; eu.x += eu.vx; eu.z += (-38 - eu.z) * 0.1; age(eu, "anda", Math.abs(eu.vx) > 0.12 ? BONECO.anda(eu) : P.parado(tempo, 0), true); if (Math.abs(d) < 1.5 && m.t > 14) passa("monta"); return; }
  if (m.fase === "monta") { eu.vx = 0; m.r *= 0.9; age(eu, m.t < 13 ? "sobe" : "moto", m.t < 13 ? P.sobe() : P.moto(tempo), false); if (m.t > 28) { passa("liga"); tocar("partida"); estouro(m.x + 16, m.y - 84, "VRUMMM!", { nota: eu.rival ? null : "+1000", vida: 62 }); if (!eu.rival) pontos += 1000; } return; }
  age(eu, "moto", P.moto(tempo), false);
  if (m.fase === "liga") { if (m.t % 3 === 0) fumaca(m.x - 14, m.y - 10, m.z + 6, 1); if (m.t > 34) { passa("roda"); tocar("derrapa"); estouro(m.x + EIXO, m.y - 86, "SKRIIII!", { cor: "#6fb6d6", vida: 60 }); m.px = m.x + EIXO; m.pz = m.z; } }
  else if (m.fase === "roda") {           // gira em volta da roda da frente; a de trás derrapa e deixa a marca no chão
    let k = Math.min(1, m.t / 82), s = k * k * (3 - 2 * k); m.g = s * Math.PI * 2; m.r = -0.34 * Math.sin(k * Math.PI); m.x = m.px - Math.cos(m.g) * EIXO; m.z = m.pz - Math.sin(m.g) * EIXO; m.marca.push(m.g); fumaca(m.x, m.y, m.z, 2); if (k >= 1) { m.g = 0; m.r = 0; passa("empina"); tocar("motor"); }
  } else { m.vx = Math.min(7.5, m.vx + 0.065); m.x += m.vx; let alvo = 0.74 + Math.sin(m.t * 0.12) * 0.07; m.va = ((m.va || 0) + (alvo - m.a) * 0.035) * 0.86; m.a += m.va; if (m.t < 70) fumaca(m.x - 2, m.y, m.z, m.t < 26 ? 2 : 1); if (eu.rival) { if (m.t > 170) eu.escapou = true; } else if (m.x > cam.x + (vista.r - vista.l) / 2 + 90) { predio++; comecar(true); return; } }
  eu.x = m.x + SELA[0]; eu.vx = m.vx;
}
function naMoto(p) { let m = moto, cr = Math.cos(m.r), sr = Math.sin(m.r), ca = Math.cos(m.a), sa = Math.sin(m.a), y = p[1] * cr, z = p[1] * sr, x = p[0] * ca + y * sa; y = y * ca - p[0] * sa; return [m.x + x * Math.cos(m.g) - z * Math.sin(m.g), m.y + y, m.z + x * Math.sin(m.g) + z * Math.cos(m.g)]; }
function desenharMoto(ctx) {
  let m = moto, Q = m.quem || eu, tr = m.fase === "liga" ? Math.sin(tempo * 1.9) * 0.45 : 0, o = { x: m.x, y: m.y + tr, z: m.z, guinada: m.g, arfa: m.a, rola: m.r, fio: 1, contra: "#ffdca0" }, monta = m.fase === "monta", em = m.fase && m.fase !== "chega", q;
  m.marca.forEach(function (g, i) { if (!i) return; let h = m.marca[i - 1], A = function (a, r) { return [m.px - Math.cos(a) * r, m.y, m.pz - Math.sin(a) * r]; }; face(ctx, [A(h, EIXO - 2), A(g, EIXO - 2), A(g, EIXO + 2), A(h, EIXO + 2)], "sapato", 0.4); });
  let sombra = [[-10, -5], [EIXO + 10, -5], [EIXO + 10, 5], [-10, 5]].map(function (v) { return F.ponto(m.x + (v[0] * Math.cos(m.g) - v[1] * Math.sin(m.g)) * (v[0] > 0 ? Math.cos(m.a) : 1), m.y, m.z + v[0] * Math.sin(m.g) + v[1] * Math.cos(m.g)); }); pol(ctx, sombra, "rgba(20,12,36,0.4)");
  if (em) { let k = monta ? Math.min(1, m.t / 26) : 1; k = k * k * (3 - 2 * k); let s = naMoto(SELA), a = [Q.x, m.y - 21, Q.z]; if (monta) s = [a[0] + (s[0] - a[0]) * k, a[1] + (s[1] - a[1]) * k - Math.sin(k * Math.PI) * 9, a[2] + (s[2] - a[2]) * k]; let p = F.ponto(s[0], s[1] + tr, s[2]); q = { p: p, c: Object.assign({}, Q, { giro: m.g }) }; }
  let gente = function (parte) { let p = q.p, l = Math.cos(m.g) >= 0 ? 1 : -1; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-m.a * l); q.c.parte = parte; BONECO.desenhar(ctx, q.c, traje(Q), { x: 0, y: 21 * p[2], k: p[2] }, function (a, u) { return F.cor(a, u, 0); }); ctx.restore(); };
  if (q) gente(1); F.desenhar(ctx, MOTO, o); if (q) gente(2);
}
function alturaRolante(l, d) { return Y(l.f + 1) - FH * limite((d - 13) / (l.larg - 26), 0, 1); }      // plana no começo e no fim
function pegar(l, cima) { eu.modo = l.tipo; eu.liga = l; eu.usou = { l: l, desce: !!cima, t: tempo }; eu.t = 0; eu.passoE = eu.vx * l.s || 0; eu.vy = 0; eu.escorre = !!cima; eu.agacha = false; eu.freada = 0; eu.alto = 40; eu.apoio = null; eu.par = cima ? 0.995 : 0.005; if (l.tipo === "escada") eu.ajuste = eu.x - (cima ? l.x1 : l.x0); eu.vx = 0; tocar(l.tipo === "escada" ? "passo" : "agarra"); }
function sair(y, v, lado) { eu.y = y; eu.chaoY = y; eu.modo = "chao"; eu.apoio = null; eu.vy = 0; eu.vx = lado ? lado * 1 : 0; eu.trava = { w: true, s: true }; if (v > 2) { eu.b.m.pesoV += v * 0.04; poeira(eu.x, y, 5); tocar("pousa"); } }      // só volta a pegar uma escada depois de soltar a tecla
function poeira(x, y, n) { for (let i = 0; i < n; i++) solta("po", x + entre(-4, 4), y - 2, entre(-1.4, 1.4), entre(-1.2, -0.2)); }

// ---- os seguranças ----
function nasce(p) { let g = Object.assign(gente(p.x, Y(p.f)), { modo: "sai", porta: p, z: -FUNDO - 14, t: 0, f: p.f, lado: Math.sign(eu.x - p.x) || 1, alerta: 0, espera: 0, baixo: false, vida: 0, anda: entre(80, 220), alto: 40 }); g.rumo = Math.PI / 2; p.quer = 1; p.usa = true; guardas.push(g); if (perto(g)) tocar("porta"); }
function podeIr(g, x) { let L = limites(g.f), A = andares[g.f]; if (x < L[0] + 14 || x > Math.min(L[1], g.f === N ? A.d : 9e9) - 14) return false; return !cortes(g.f).some(function (c) { return x > c[0] - 9 && x < c[1] + 9; }) && !A.moveis.some(function (m) { return Math.abs(m.x - x) < m.l + 10; }) && !A.muros.some(function (m) { return Math.abs(m - x) < 13; }); }
function euVisivel() { return eu && !(eu.modo === "porta" && (eu.fase === "dentro" || eu.z < -60)) && eu.modo !== "morto" && eu.modo !== "moto" && eu.modo !== "paraquedas"; }
function guardaNaEscada(g) {              // a partir de certa fase, eles seguem você de um andar a outro
  let l = g.liga, P = BONECO.POSES, base = Y(l.f + 1), topo = Y(l.f), desce = g.desce; g.t++; g.vx = 0; g.arma = false; g.alto = 40; if (l.tipo === "vertical") { g.x += (l.x - g.x) * 0.2; g.z += (ZE + 5 - g.z) * 0.15; g.costas += (1 - g.costas) * 0.16; if (g.z < ZE + 14) g.y += desce ? 2.6 : -0.9; BONECO.agir(g, desce ? "desliza" : "escala", desce ? P.desliza(tempo) : P.escala(g.y), false); }
  else { g.z += (ZE - g.z) * 0.15; g.par += (desce ? -1.45 : 1.45) / l.larg; g.x = l.x0 + l.s * l.larg * g.par; g.y += (alturaRolante(l, g.par * l.larg) - g.y) * 0.6; g.lado = (desce ? -1 : 1) * l.s; virar(g, 0.2); BONECO.agir(g, "anda", andarEm(g, 1.45), true); }
  if (l.tipo === "vertical" ? (desce ? g.y >= base : g.y <= topo) : (desce ? g.par <= 0 : g.par >= 1)) { g.f = desce ? l.f + 1 : l.f; g.y = Y(g.f); g.modo = "ronda"; g.segue = null; g.alerta = 130; g.espera = 26; g.t = 0; g.lado = Math.sign(eu.x - g.x) || 1; }
  return Math.abs(g.y - eu.y) < FH * 2.8;
}
function moverGuarda(g) {
  if (g.modo === "vertical" || g.modo === "escada") return guardaNaEscada(g); if (g.costas) g.costas *= 0.84; if (g.modo === "ronda" || g.modo === "mira") g.z += (ZP - g.z) * 0.15;
  g.t++; let P = BONECO.POSES, age = BONECO.agir, q = 0; if (g.modo === "sai") { if (g.t > 10) g.z += Math.min(1.7, (g.t - 10) * 0.14); age(g, "anda", andarEm(g, 0.8), true); if (g.z >= ZP) { g.z = ZP; g.modo = "ronda"; g.porta.quer = 0; g.porta.usa = false; g.t = 0; } return true; }
  if (g.modo === "morto") { g.b.corpo.passo(); if (g.b.corpo.pancada) { if (perto(g)) tocar("corpo"); poeira(g.x, g.y, 5); } return g.t < 300; }
  let d = eu.x - g.x, ve = euVisivel() && linhaLivre(g, eu) && Math.abs(eu.y - g.y) < 42 && Math.abs(d) < 340 && (Math.sign(d) === g.lado || g.alerta > 0 || Math.abs(d) < 60);
  if (ve) { if (g.alerta <= 0) { g.espera = ((alarme ? REACAO_ALARME : REACAO) + entre(0, 22)) * Math.max(0.55, 1 - 0.055 * (predio - 1)); if (perto(g)) tocar("viu"); g.susto = 24; if (perto(g) && !avisos.some(function (a) { return a.tipo === "fala" && a.t < 40; })) fala(g, sorteia(SUSTOS), { vida: 58 }); g.b.m.pesoV += 0.05; } g.alerta = 130; } else if (g.alerta > 0) g.alerta--; if (g.susto > 0) g.susto--; g.coice = (g.coice || 0) * 0.78;
  if (g.modo === "mira") {                // aponta, dá tempo de reagir, e só então atira
    if (g.t === 28) { tiros.push({ x: g.x + g.lado * 18, y: g.y - (g.baixo ? 13 : 30.5), vx: g.lado * Math.min(6.2, TIRO_DELES + predio * 0.2 + (alarme ? 0.7 : 0)), meu: false, t: 0 }); g.coice = 1; if (perto(g)) tocar("tiroDeles"); } if (g.t === 50 && predio >= RAJADA && !g.duas && Math.random() < 0.5) { g.duas = true; g.t = 14; } if (g.t > 50) { g.duas = false; g.modo = "ronda"; g.t = 0; g.espera = entre(45, 110) * (alarme ? 0.65 : 1); }
  } else if (g.alerta > 0) {
    if (ve) g.lado = Math.sign(d) || 1; if (g.espera > 0) g.espera--; if (ve && g.espera <= 0) { g.modo = "mira"; g.t = 0; g.baixo = Math.random() < (predio >= DESVIAM && eu.agacha ? Math.min(0.85, 0.4 + predio * 0.06) : alarme ? 0.45 : 0.32); } else if (!g.susto && ve && Math.abs(d) > 150) q = g.lado * 1.7; else if (!g.susto && !ve) q = g.lado * 1.2;
    let u = eu.usou; if (!ve && predio >= SEGUEM && !g.segue && u && tempo - u.t < 160 && u.l.tipo !== "mastro" && g.f === (u.desce ? u.l.f : u.l.f + 1) && g.f !== Math.round(eu.y / FH)) g.segue = Object.assign({ prazo: 200 }, u);
    if (g.segue) { let l = g.segue.l, x = l.tipo === "escada" ? (g.segue.desce ? l.x1 : l.x0) : l.x, e = x - g.x; g.alerta = Math.max(g.alerta, 30); if (--g.segue.prazo < 0 || ve) g.segue = null; else if (Math.abs(e) < 7) { g.modo = l.tipo; g.liga = l; g.desce = g.segue.desce; g.par = g.desce ? 0.99 : 0.01; g.t = 0; return true; } else { g.lado = Math.sign(e); q = g.lado * 1.7; } }
    else if (!ve && predio >= CONFEREM && eu.modo === "porta" && eu.fase === "dentro" && Math.abs(eu.y - g.y) < 20 && linhaLivre(g, eu)) { let e = eu.porta.x - g.x; g.alerta = Math.max(g.alerta, 40); if (Math.abs(e) > 26) { g.lado = Math.sign(e); q = g.lado * 1.5; g.bate = 0; } else { q = 0; if ((g.bate = (g.bate || 0) + 1) === 34) { fala(g, "Saia daí!", { vida: 60 }); tocar("porta"); eu.t = Math.max(eu.t, ESCONDE + 1); } } }
  } else if (g.ouviu > 0) { g.ouviu--; q = g.ouviu > 80 ? 0 : g.lado * 1.2; } else { if (--g.anda <= 0 && !(g.para && g.b.gesto)) { g.para = !g.para; g.anda = g.para ? entre(70, 200) : entre(120, 320); if (g.para) g.b.folga = entre(10, 40); if (!g.para && Math.random() < 0.5) g.lado = -g.lado; } if (!g.para) q = g.lado * 0.56; }
  if (q && !podeIr(g, g.x + g.lado * 6)) { q = 0; if (Math.abs(g.vx) > 0.2) g.vx *= 0.6; if (g.alerta <= 0) { g.para = true; g.anda = entre(20, 60); g.lado = -g.lado; } } let ad = adere(g), a = 0.07 * (ad < 1 ? 0.2 : 1); if (ad < 1) respinga(g); g.vx += limite(q - g.vx, -a, a); if (podeIr(g, g.x + g.vx * 3)) g.x += g.vx; else g.vx = 0; virar(g, g.alerta > 0 ? 0.2 : 0.11); let v = Math.abs(g.vx), m = g.modo === "mira"; g.arma = g.alerta > 0 || g.ouviu > 0; if (g.esquiva > 0) g.esquiva--; if (predio >= DESVIAM && g.alerta > 0 && !m) tiros.forEach(function (t) { if (!t.meu || (t.viu = t.viu || []).indexOf(g) >= 0 || Math.abs(t.y - g.y + 30) > 9 || (g.x - t.x) * t.vx < 0 || Math.abs(g.x - t.x) > 130) return; t.viu.push(g); if (Math.random() < Math.min(0.55, 0.14 * (predio - DESVIAM + 1))) g.esquiva = 24; }); g.alto = (m && g.baixo) || g.esquiva > 0 ? 24 : 40; if (g.esquiva > 0) g.vx *= 0.7;
  let nome = g.esquiva > 0 && !m ? "abaixa" : m ? (g.baixo ? "miraBaixo" : "mira") : g.susto > 8 ? "recua" : ad < 1 && v > 0.7 && !q ? "escorrega" : v > 0.1 ? "anda" : "parado", p = nome === "anda" ? BONECO.anda(g) : P[nome](tempo, g.b.n); if (nome === "parado" && g.alerta <= 0) BONECO.ocioso(g, A_TOA.guarda); if (g.alerta > 0 && !m) { p = p.slice(); if (g.b.gesto) g.b.gesto = null; p[9] = 0.5; p[10] = 0.9; } if (m && g.coice > 0.02) { p = p.slice(); p[9] += g.coice * 0.42; p[10] += g.coice * 0.3; } age(g, nome, p, true);
  return Math.abs(g.y - eu.y) < FH * 2.6;
}
function chegar() {
  if (--chegada > 0 || !euVisivel() && !(eu.modo === "porta")) return; let f = limite(Math.round(eu.y / FH), 1, N), vivos = guardas.filter(function (g) { return g.modo !== "morto"; }).length; chegada = (alarme ? CHEGAM_ALARME : CHEGAM) * entre(0.7, 1.3) / (1 + Math.min(1.1, (predio - 1) * 0.12)); if (vivos >= Math.min(9, (alarme ? 5 : 3) + Math.floor(predio / 2))) return;
  let c = []; [f, f, f, f + 1, f - 1].forEach(function (a) { if (a > 0 && a <= N) andares[a].portas.forEach(function (p) { if (p !== docs && p !== eu.porta && !p.usa && (a !== f || Math.abs(p.x - eu.x) > 120)) c.push(p); }); }); if (c.length) nasce(sorteia(c));
}
function moverTiros() {
  tiros = tiros.filter(function (t) {
    for (let p = 0; p < 3; p++) {
      t.x += t.vx / 3; let S = solidos(t.y + 20), s = S.find(function (s) { return t.x > s[0] && t.x < s[2] && t.y > s[1] && t.y < s[3]; }); if (s) { for (let i = 0; i < 5; i++) solta(t.meu ? "bala" : "balaRuim", t.x, t.y, -Math.sign(t.vx) * entre(0, 2), entre(-1.6, 1)); tocar("ricochete"); return false; }
      if (t.meu && rival && rival.modo !== "morto" && rival.z > -46 && Math.abs(rival.x - t.x) < 7 && t.y > rival.y - rival.alto - 2 && t.y < rival.y - 2 && !(rival.modo === "moto" && (moto.fase === "roda" || moto.fase === "empina"))) { sendo(rival, function () { morrer("tiro", Math.sign(t.vx)); }); pontos += 800; avisos[avisos.length - 1].nota = "+800"; tocar("acerta"); return false; }
      if (t.meu) { let g = guardas.find(function (g) { return g.modo !== "morto" && g.z > -40 && Math.abs(g.x - t.x) < 8 && t.y > g.y - g.alto - 3 && t.y < g.y; }); if (g) { g.modo = "morto"; g.t = 0; g.arma = false; tombar(g, Math.sign(t.vx)); solta("quepe", g.x, g.y - 40, Math.sign(t.vx) * entre(0.6, 1.6), -2.4); lascas[lascas.length - 1].vida = 110; lascas[lascas.length - 1].chao = g.y; g.careca = true; pontos += 100; estouro(t.x, g.y - 66, "BANG!", { nota: "+100", tam: 16 }); tocar("acerta"); for (let i = 0; i < 7; i++) solta("bala", t.x, t.y, Math.sign(t.vx) * entre(0, 2), entre(-2, 1)); return false; } }
      else if (euVisivel() && Math.abs(eu.x - t.x) < 6 && t.y > eu.y - eu.alto - 1 && t.y < eu.y - 3) { if (eu.imune > 0) return true; morrer("tiro", Math.sign(t.vx)); return false; }
    }
    return ++t.t < 130;
  });
}
// ==================================================================================================================
// O ESPIÃO VERMELHO: a cada três fases, disputa os documentos. Ele joga pelas mesmas regras: em vez de ter um código próprio de
// movimento, aperta teclas, como quem joga. sendo(rival, ...) faz as funções do espião valerem para ele
// ==================================================================================================================
let rival = null, dono = "sala", solto = null, faixa = null, mudo = false, chegaRival = 0;      // dono dos documentos: sala, eu, rival ou chao
function sendo(c, fn) { let g = eu, m = mudo; mudo = Math.abs(c.y - g.y) > 170 || Math.abs(c.x - g.x) > 460; eu = c; try { fn(); } finally { eu = g; mudo = m; } }
function darDocs(q) { dono = q; temDocs = q === "eu"; solto = null; if (q !== "sala") alarme = 1; }
function tenho() { return dono === (eu.rival ? "rival" : "eu"); }
function anunciar(s, cor) { faixa = { s: s, t: 0, cor: cor || "#ffd23f" }; }
function derrubar(c) { let f = Math.round(c.y / FH), s = c.seguro || { x: c.x, f: f }, noPiso = Math.abs(c.y - Y(f)) < 2 && !cortes(f).some(function (v) { return c.x > v[0] - 6 && c.x < v[1] + 6; }) && c.modo !== "escada", p = noPiso ? { x: c.x, f: f } : s; darDocs("chao"); solto = { x: p.x, f: p.f, y: Y(p.f), t: 0 }; }
function pegarDoChao() {
  if (dono !== "chao" || !solto) return; solto.t++; if (solto.t < 40) return; [eu, rival].forEach(function (c) { if (dono !== "chao" || !c || c.tonto > 0 || (c.modo !== "chao" && c.modo !== "ar") || Math.abs(c.x - solto.x) > 13 || Math.abs(c.y - solto.y) > 16) return; darDocs(c === eu ? "eu" : "rival"); tocar("documentos"); if (c === eu) { fala(eu, "Agora são meus!", { nota: "+300" }); pontos += 300; } else { fala(rival, "Obrigado!"); anunciar("o rival pegou os documentos!", "#ff6a4a"); } });
}
function bote() {                         // com os documentos na sua mão, basta ele encostar para tomá-los
  if (dono !== "eu" || !rival || rival.tonto > 0 || eu.imune > 0 || (rival.modo !== "chao" && rival.modo !== "ar") || (eu.modo !== "chao" && eu.modo !== "ar" && eu.modo !== "escada")) return; if (Math.abs(rival.x - eu.x) > 11 || Math.abs(rival.y - eu.y) > 22) return;
  let l = Math.sign(eu.x - rival.x) || 1; darDocs("rival"); if (eu.modo !== "escada") eu.vx = l * 1.9; eu.tonto = 62; eu.freada = 0; eu.imune = 40; eu.b.m.pesoV += 0.12; rival.vx = -l * 1.2; rival.plano = null; rival.folga = 90; estouro((eu.x + rival.x) / 2, eu.y - 66, "POU!", { cor: "#d8382e", tam: 22 }); rival.dira = 46; anunciar("ele tomou os documentos: atrás dele!", "#ff6a4a"); tocar("acerta");
}
function nasceRival() {                   // entra por uma porta que o deixe quase empatado com você
  let ps = [], meu = rota({ f: 0, x: ligas[0].x }, { f: docs.f, x: docs.x }).custo; andares.forEach(function (A) { A.portas.forEach(function (p) { if (p !== docs && !p.usa && Math.abs(p.f - Math.round(eu.y / FH)) > 1) { let c = rota({ f: p.f, x: p.x }, { f: docs.f, x: docs.x }).custo; if (c < 1e8) ps.push([Math.abs(c - meu * Math.max(0.95, 1.4 - predio * 0.05)), p]); } }); }); if (!ps.length) return; ps.sort(function (a, b) { return a[0] - b[0]; }); let p = ps[0][1];
  rival = Object.assign(gente(p.x, Y(p.f)), { rival: true, modo: "porta", porta: p, fase: "sai", t: 0, z: -FUNDO - 14, chaoY: Y(p.f), apoio: null, recarga: 0, seguro: { x: p.x, f: p.f }, imune: 0, alto: 40, trava: {}, veloz: 0.92, antes: {}, plano: null, espera: 0, arma: false }); rival.rumo = Math.PI / 2; p.quer = 1; anunciar("um espião vermelho entrou no prédio!", "#ff6a4a"); tocar("rival");
}
function espera(v, f) { let d = Math.abs(v.y / FH - f), volta = v.sent > 0 ? v.ate - v.y / FH : v.y / FH - v.de; if ((f - v.y / FH) * v.sent < -0.1) d += 2 * volta; return d * 140; }      // quantos quadros até a cabine passar ali
// ---- o caminho mais curto entre dois pontos, por escadas, mastros e elevadores ----
function rota(de, ate) {
  let P = andares.map(function (A) { return pedacos(A.f); }), V = [{ f: de.f, x: de.x }, { f: ate.f, x: ate.x }], E = [], junta = function (a, b, c, d) { (E[a] = E[a] || []).push([b, c, d]); }; V.forEach(function (v) { v.s = pedaco(P[v.f], v.x); });
  ligas.forEach(function (l) { let e = l.tipo === "escada", a = V.length; V.push({ f: l.f, x: e ? l.x1 : l.x }, { f: l.f + 1, x: e ? l.x0 : l.x }); V[a].s = pedaco(P[l.f], V[a].x); V[a + 1].s = pedaco(P[l.f + 1], V[a + 1].x); junta(a, a + 1, e ? 100 : 55, { liga: l, desce: true }); if (l.tipo !== "mastro") junta(a + 1, a, e ? 100 : 160, { liga: l, desce: false }); });
  elevs.forEach(function (v) { for (let f = v.de; f < v.ate; f++) { let a = V.length; [-1, 1].forEach(function (l) { V.push({ f: f, x: v.x + l * (POCO + 6), s: pedaco(P[f], v.x + l * (POCO + 1)) }); }); junta(a, a + 1, 60, { salta: v, l: 1 }); junta(a + 1, a, 60, { salta: v, l: -1 }); } });
  elevs.forEach(function (v) { let ids = []; for (let f = v.de; f <= v.ate; f++) [-1, 1].forEach(function (l) { let x = v.x + l * (POCO + 9); ids.push(V.length); V.push({ f: f, x: x, s: pedaco(P[f], v.x + l * (POCO + 1)) }); }); ids.forEach(function (a) { ids.forEach(function (b) { let w = espera(v, V[a].f); if (a !== b) junta(a, b, w + 50 + 58 * Math.abs(V[a].f - V[b].f), { elev: v, f: V[b].f, x: V[b].x }); }); }); });
  let por = {}; V.forEach(function (v, i) { let k = v.f + ":" + v.s; (por[k] = por[k] || []).push(i); }); let n = V.length, D = new Array(n).fill(1e9), A = [], feito = []; D[0] = 0;
  for (;;) { let m = -1; for (let i = 0; i < n; i++) if (!feito[i] && D[i] < 1e9 && (m < 0 || D[i] < D[m])) m = i; if (m < 0 || m === 1) break; feito[m] = true; let v = V[m]; por[v.f + ":" + v.s].forEach(function (j) { let c = D[m] + Math.abs(V[j].x - v.x) / 2.1; if (c < D[j]) { D[j] = c; A[j] = [m, { anda: V[j].x, f: v.f }]; } }); (E[m] || []).forEach(function (e) { let c = D[m] + e[1]; if (c < D[e[0]]) { D[e[0]] = c; A[e[0]] = [m, e[2]]; } }); }
  let passos = [], i = 1; while (i && A[i]) { passos.unshift(A[i][1]); i = A[i][0]; } return { custo: D[1], passos: passos };
}
function linhaLivre(a, b) { return Math.abs(a.y - b.y) < 24 && !andares[limite(Math.round(a.y / FH), 0, N)].muros.some(function (m) { return (m - a.x) * (m - b.x) < 0; }); }
function pensar() {                       // devolve as teclas que ele aperta neste quadro, com um instinto: não correr para dentro de um poço
  rival.cruza = 0; let k = decidir(), r = rival, f = Math.round(r.y / FH), dir = Math.sign(r.vx) || (k.d ? 1 : k.a ? -1 : 0); if (r.modo !== "chao" || r.apoio || k.space || !dir || r.cruza === dir || f < 1 || f >= N) return k;
  let freio = r.vx * r.vx / (2 * FREIA) + 4; elevs.map(function (v) { return f >= v.de && f < v.ate && Math.abs(v.y - Y(f)) > 2.5 ? [v.x - POCO, v.x + POCO] : null; }).concat(andares[f].vaos).forEach(function (c) { if (!c) return; let d = ((dir > 0 ? c[0] : c[1]) - r.x) * dir; if (d > -4 && d < freio + 5) { k[dir > 0 ? "d" : "a"] = false; if (d < freio + 1 && Math.abs(r.vx) > 0.3) k[dir > 0 ? "a" : "d"] = true; } }); return k;
}
function decidir() {
  let r = rival, k = {}, f = Math.round(r.y / FH), A = andares[limite(f, 0, N)], alvo; if (r.solta > 0) { r.solta--; return k; } if (r.modo === "porta" || r.modo === "morto" || r.modo === "moto") return k;
  if (r.folga > 0) r.folga--; let liga = r.modo === "vertical" || r.modo === "escada" || r.modo === "mastro", passo = r.plano && r.plano[0]; if (liga) { r.usando = true; if (r.liga.desce_) k.s = true; else k.w = true; return k; } if (r.usando) { r.usando = false; r.solta = 3; if (r.plano) r.plano.shift(); return k; }
  if (r.modo === "ar") { if (r.rumoAr) k[r.rumoAr > 0 ? "d" : "a"] = true; k.space = r.vy < 0; return k; }
  if (r.apoio && r.apoio.onde === "teto") {      // em cima da cabine: espera ficar rente a um andar e pula para ele
    let e = r.apoio.e, g = Math.floor(r.y / FH), h = r.y - Y(g), l = Math.sign(r.x - e.x) || 1; if (g >= e.de && h > 1 && h < 26) { k[l > 0 ? "d" : "a"] = true; k.space = true; r.rumoAr = l; } else if (Math.abs(r.x - e.x) > 14) k[r.x > e.x ? "a" : "d"] = true; r.plano = null; return k;
  }
  let cab = r.apoio && r.apoio.onde === "piso" ? r.apoio.e : null, naLaje = !r.apoio && Math.abs(r.y - Y(f)) < 1;
  // o que ele quer
  if (dono === "sala") alvo = { f: docs.f, x: docs.x, porta: true }; else if (dono === "chao" && solto) alvo = { f: solto.f, x: solto.x }; else if (dono === "rival") alvo = { f: N, x: saidaX() - 6, saida: true }; else alvo = { f: limite(Math.round(eu.y / FH), 0, N), x: eu.modo === "porta" && eu.porta ? eu.porta.x : eu.x, cola: true };
  if (naLaje && (!r.plano || tempo > r.refaz || r.quer !== dono)) { let L = limites(f); alvo.x = limite(alvo.x, limites(alvo.f)[0] + 6, limites(alvo.f)[1] - 6); r.plano = rota({ f: f, x: limite(r.x, L[0], L[1]) }, alvo).passos; r.quer = dono; r.refaz = tempo + (alvo.cola ? 50 : 200); passo = r.plano[0]; }
  // o duelo: vira-se e atira quando você está à vista; se os documentos estão com você, prefere correr atrás
  let d = eu.x - r.x, ve = euVisivel() && !(eu.tonto > 0) && linhaLivre(r, eu) && Math.abs(d) < 330, fuga = dono === "rival"; if (r.espera > 0) r.espera--; if (ve && !r.via) r.espera = Math.max(r.espera, 58 - predio * 2); r.via = ve; if (ve && dono !== "eu" && r.espera <= 0 && naLaje && !(r.tonto > 0) && (Math.sign(d) === r.lado || Math.random() < (fuga ? 0.012 : 0.03))) { r.mirando = 20; r.espera = entre(80, 150) - Math.min(40, predio * 4); }
  tiros.forEach(function (t) { if (!t.meu || t.visto || Math.abs(t.y - r.y + 20) > 26 || (r.x - t.x) * t.vx < 0 || Math.abs(r.x - t.x) > 120) return; t.visto = true; if (Math.random() < Math.min(0.62, 0.3 + predio * 0.05)) { if (r.y - t.y > 24) r.abaixado = 18; else r.salta = true; } });
  if (r.abaixado > 0) { r.abaixado--; r.trava.s = false; return { s: !ligaPertoDe(r, f, true) }; } if (r.salta) { r.salta = false; r.rumoAr = 0; return { space: true }; }
  if (r.mirando > 0) { r.mirando--; if (r.mirando > 12) { r.lado = Math.sign(d) || 1; } if (r.mirando === 8) r.querTiro = 8; return k; }
  let ir = function (x, perto) { let e = x - r.x, freio = r.vx * r.vx / (2 * FREIA), l = Math.sign(e); if (Math.abs(e) < (perto || 5) || (r.vx * l > 0 && Math.abs(e) < freio)) return true; if (r.volta > 0) { r.volta--; l = -l; } k[l > 0 ? "d" : "a"] = true; r.rumoAr = l; if (naLaje && !(r.volta > 0)) saltar(l, Math.abs(e)); return false; };
  let saltar = function (l, falta) { A.moveis.forEach(function (m) { let q = (m.x - l * m.l - r.x) * l; if (q > 0 && q < 24 && falta > q) k.space = true; }); A.vaos.forEach(function (v) { let q = ((l > 0 ? v[0] : v[1]) - r.x) * l; if (q < -3 || q > 30 || falta < q) return; r.cruza = l; if (q < 9) { if (r.vx * l > 1.35) k.space = true; else { r.volta = 60; k[l > 0 ? "d" : "a"] = false; } } }); };
  if (cab) {                              // dentro do elevador, comanda até o andar que quer
    let s = r.plano && r.plano.find(function (p) { return p.elev === cab; }); if (!s) { let g = limite(Math.round(cab.y / FH), cab.de, cab.ate); s = { f: g, x: cab.x + (r.lado || 1) * (POCO + 12) }; } let dy = Y(s.f) - cab.y; if (Math.abs(dy) < 1.6 && Math.abs(cab.v) < 0.4) { r.saindo = s; if (r.plano) while (r.plano.length && r.plano[0].elev !== cab) r.plano.shift(); k[s.x > r.x ? "d" : "a"] = true; r.rumoAr = Math.sign(s.x - r.x); return k; }
    if (Math.abs(r.x - cab.x) > 8) ir(cab.x, 6); if (Math.abs(dy) > 62) k[dy > 0 ? "s" : "w"] = true; else if (Math.abs(dy) > 4 && Math.abs(cab.v) < 0.1) k[dy > 0 ? "s" : "w"] = true; r.trava.s = r.trava.w = false; return k;
  }
  if (r.saindo) { if (r.plano) { let i = r.plano.findIndex(function (p) { return p.elev; }); if (i === 0) r.plano.shift(); } r.saindo = null; passo = r.plano && r.plano[0]; }
  if (passo && passo.anda !== undefined && r.plano[1] && r.plano[1].salta && r.vx * r.plano[1].l > 1.2 && Math.abs(r.x - passo.anda) < 40) { r.plano.shift(); passo = r.plano[0]; }      // emenda um pulo no outro
  if (!passo && naLaje && f === alvo.f && pedaco(pedacos(f), r.x) !== pedaco(pedacos(f), alvo.x)) { r.plano = null; return k; }
  if (!passo) { if (alvo.porta && Math.abs(r.x - alvo.x) < 14) { if (tempo % 12 < 4) k.w = true; return k; } if (alvo.saida) { k.d = true; r.rumoAr = 1; if (naLaje) saltar(1, 999); return k; } if (alvo.f === f) ir(alvo.x, alvo.cola ? 2 : 4); return k; }
  if (passo.anda !== undefined) { if (ir(passo.anda, r.plano[1] ? 9 : alvo.saida ? 26 : 4) && Math.abs(r.vx) < 0.5) r.plano.shift(); }
  else if (passo.liga) { let l = passo.liga, x = l.tipo === "escada" ? (passo.desce ? l.x1 : l.x0) : l.x; if (Math.abs(x - r.x) > PEGA - 5) ir(x, 6); else { l.desce_ = passo.desce; k[passo.desce ? "s" : "w"] = true; } }
  else if (passo.salta) {                 // atravessa o poço num pulo só, com corrida
    let v = passo.salta, l = passo.l, b = v.x - l * POCO, q = (b - r.x) * l; if (q < -POCO) { r.plano.shift(); return k; } if (r.volta > 0) { r.volta--; k[l > 0 ? "a" : "d"] = true; return k; } r.cruza = l; k[l > 0 ? "d" : "a"] = true; r.rumoAr = l; if (q < 9) { if (r.vx * l > 1.95) k.space = true; else if (Math.abs(v.y - Y(f)) > 2) { r.volta = 34; k = { [l > 0 ? "a" : "d"]: true }; } } return k;
  }
  else if (passo.elev) { let v = passo.elev, l = Math.sign(v.x - r.x), beira = v.x - l * (POCO + 10); if (Math.abs(v.y - Y(f)) < 1.2 && Math.abs(v.v) < 0.25 && (v.pausa > 14 || v.dentro)) k[l > 0 ? "d" : "a"] = true; else if (Math.abs(r.x - v.x) > POCO + 5) ir(beira, 4); }
  if (r.vx === 0 && !k.w && !k.s && !(passo.elev)) { r.parado = (r.parado || 0) + 1; if (r.parado > 80) { r.parado = 0; r.plano = null; k.space = true; r.rumoAr = Math.random() < 0.5 ? 1 : -1; } } else r.parado = 0; return k;
}
function ligaPertoDe(c, f, desce) { let r = null; sendo(c, function () { r = ligaPerto(f, desce); }); return r; }
function moverRival() {
  if (!rival) { if (chegaRival > 0 && eu.modo !== "paraquedas" && --chegaRival === 0) nasceRival(); return; }
  let r = rival; if (r.tonto > 0) r.tonto--; if (r.dira > 0 && --r.dira === 0 && r.modo !== "morto") fala(r, sorteia(["É meu!", "Até mais!", "Lento demais!"])); let k = r.tonto > 0 ? {} : pensar(), toque = {}; ["a", "d", "w", "s", "space"].forEach(function (n) { toque[n] = k[n] && !r.antes[n]; }); r.antes = k; if (r.modo === "porta" && r.fase === "dentro" && (r.porta !== docs || dono !== "sala") && r.t > 20) toque.space = true;
  sendo(r, function () { moverEu(k, toque); }); if (r.modo === "morto" && r.t > 240) rival = null;
}
function rivalFugiu() { anunciar("o rival fugiu com os documentos!", "#ff6a4a"); if (--vidas <= 0) { terminar(); return; } comecar("mesma"); anunciar("ele fugiu: tente de novo!", "#ff6a4a"); }

function mover() {
  let m = mundo.keyMatrix, k = { a: m.a || m.left, d: m.d || m.right, w: m.w || m.up, s: m.s || m.down, space: m.n }, toque = {}; Object.keys(k).forEach(function (n) { toque[n] = k[n] && !antes[n]; }); antes = k;
  if (estado !== "jogo") { elevs.forEach(function (e) { moverElevador(e, []); }); return; }
  let q = dono === "eu" ? eu : dono === "rival" ? rival : solto && solto.x > saidaX() - 10 ? eu : null, abre = q && (q.modo === "moto" || (Math.round(q.y / FH) === N && q.x > saidaX() - 340)), antesP = portao; portao = limite(portao + (abre ? 0.018 : -0.03), 0, 1); if (antesP === 0 && portao > 0) tocar("portao"); if (eu.tonto > 0) { eu.tonto--; k = {}; toque = {}; }
  let pessoas = [{ c: eu, k: k }]; if (rival) pessoas.push({ c: rival, k: rival.antes }); elevs.forEach(function (e) { moverElevador(e, pessoas); }); moverEu(k, toque); if (estado !== "jogo") return; if (rival || chegaRival) moverRival(); if (rival && rival.escapou) { rivalFugiu(); return; } pegarDoChao(); bote(); guardas = guardas.filter(moverGuarda); chegar(); moverTiros();
  andares.forEach(function (A) { A.portas.forEach(function (p) { p.abre += ((p.quer ? 1 : 0) - p.abre) * 0.16; if (p.descansa > 0) p.descansa--; }); }); if (alarme && tempo % 44 === 0) tocar("sirene");
  if (velame && velame.solto) { velame.solto++; velame.vx *= 0.99; velame.x += velame.vx; velame.a += 0.02; if (velame.solto > 90) velame = null; }
}

// ---- sons ----
let agenda = [], calado = 0;
function nota(q, som) { agenda.push({ em: tempo + q, som: som }); }
function bip(q, f, d, v) { nota(q, { wave: "square", from: f, to: f, time: d, volume: v }); }
const SONS = {
  comeca: function () { [196, 233, 277, 311, 392].forEach(function (f, i) { bip(i * 8, f, 0.12, 0.08); }); }, passo: function () { nota(0, { wave: "noise", from: 1100, to: 500, time: 0.025, volume: 0.09 }); }, freia: function () { nota(0, { wave: "noise", from: 2400, to: 1100, time: 0.1, volume: 0.14 }); },
  pulo: function () { nota(0, { wave: "square", from: 190, to: 520, time: 0.15, volume: 0.09 }); nota(0, { wave: "triangle", from: 190, to: 520, time: 0.17, volume: 0.2 }); }, pousa: function () { nota(0, { wave: "noise", from: 500, to: 90, time: 0.09, volume: 0.2 }); },
  tiro: function () { nota(0, { wave: "noise", from: 3200, to: 260, time: 0.14, volume: 0.3 }); nota(0, { wave: "square", from: 720, to: 110, time: 0.09, volume: 0.09 }); }, tiroDeles: function () { nota(0, { wave: "noise", from: 1900, to: 160, time: 0.17, volume: 0.28 }); nota(0, { wave: "square", from: 400, to: 80, time: 0.1, volume: 0.08 }); },
  ricochete: function () { nota(0, { wave: "square", from: 1500, to: 2300, time: 0.07, volume: 0.04 }); }, rival: function () { [392, 370, 349, 262].forEach(function (f, i) { bip(i * 11, f, 0.16, 0.08); }); }, trancada: function () { bip(0, 140, 0.05, 0.09); bip(5, 110, 0.08, 0.09); }, portao: function () { for (let i = 0; i < 9; i++) nota(i * 6, { wave: "noise", from: 700, to: 300, time: 0.06, volume: 0.16 }); }, partida: function () { [0, 9, 16].forEach(function (q, i) { nota(q, { wave: "square", from: 55, to: 120 + i * 50, time: 0.16, volume: 0.09 }); }); }, derrapa: function () { nota(0, { wave: "noise", from: 2600, to: 1500, time: 1.2, volume: 0.2 }); nota(0, { wave: "square", from: 90, to: 260, time: 1.2, volume: 0.07 }); },
  escorrega: function () { nota(0, { wave: "sine", from: 500, to: 1300, time: 0.22, volume: 0.13 }); nota(2, { wave: "noise", from: 1800, to: 700, time: 0.2, volume: 0.09 }); }, corpo: function () { nota(0, { wave: "noise", from: 380, to: 60, time: 0.14, volume: 0.28 }); nota(0, { wave: "triangle", from: 110, to: 45, time: 0.14, volume: 0.22 }); }, acerta: function () { bip(0, 330, 0.05, 0.09); bip(4, 220, 0.09, 0.09); }, viu: function () { bip(0, 880, 0.05, 0.08); bip(5, 1175, 0.08, 0.08); },
  porta: function () { nota(0, { wave: "noise", from: 420, to: 700, time: 0.12, volume: 0.13 }); bip(9, 130, 0.03, 0.07); }, busca: function () { nota(0, { wave: "noise", from: 1500, to: 900, time: 0.07, volume: 0.12 }); }, documentos: function () { [523, 659, 784, 1047].forEach(function (f, i) { bip(i * 6, f, 0.09, 0.09); }); },
  elevador: function () { nota(0, { wave: "triangle", from: 90, to: 120, time: 0.3, volume: 0.2 }); }, agarra: function () { bip(0, 247, 0.03, 0.07); bip(4, 330, 0.04, 0.07); }, degrau: function () { bip(0, 196, 0.02, 0.05); }, sirene: function () { nota(0, { wave: "square", from: 520, to: 740, time: 0.32, volume: 0.045 }); nota(22, { wave: "square", from: 740, to: 520, time: 0.32, volume: 0.045 }); },
  morre: function () { bip(0, 740, 0.06, 0.09); bip(4, 494, 0.07, 0.09); bip(10, 311, 0.14, 0.09); bip(19, 208, 0.25, 0.09); }, queda: function () { nota(0, { wave: "noise", from: 700, to: 50, time: 0.3, volume: 0.4 }); nota(0, { wave: "triangle", from: 160, to: 45, time: 0.3, volume: 0.35 }); }, motor: function () { nota(0, { wave: "square", from: 60, to: 210, time: 1.6, volume: 0.08 }); nota(20, { wave: "noise", from: 300, to: 900, time: 1.5, volume: 0.12 }); }, fim: function () { [294, 247, 220, 147].forEach(function (f, i) { bip(i * 14, f, 0.2, 0.09); }); }
};
function tocar(n) { if (opcoes.som && estado !== "menu" && !mudo) SONS[n](); }

// ==================================================================================================================
// O QUE SE VÊ
// ==================================================================================================================
let fase = -1;
function iluminar() {                     // no alarme, a luz da sirene gira e muda o tom das faces
  let p = alarme && estado === "jogo" ? Math.round((0.5 + 0.5 * Math.sin(tempo * 0.12)) * 5) / 5 : 0, a = alarme && estado === "jogo" ? 1 : 0, c = a + p * 10 + opcoes.tons * 100 + (opcoes.traco === "pixels" ? 0.5 : 0);
  F.ambiente({ claro: a ? [255, 214, 190] : [255, 243, 207], escuro: a ? [46, 8, 34] : [26, 18, 56], horizonte: [70, 80, 120], tinta: a ? [255, 226 - p * 62, 220 - p * 70] : [255, 255, 255], contra: null, lado: [0.75, -0.66] }, [a ? Math.sin(tempo * 0.12) * 0.75 : -0.5, -0.55, 0.65], opcoes, c !== fase); fase = c;
}
function pol(ctx, p, cor) { ctx.fillStyle = cor; ctx.beginPath(); F.risca(ctx, p); ctx.fill(); }
function face(ctx, p, m, u) { ctx.fillStyle = ctx.strokeStyle = F.cor(m, u, 0); ctx.beginPath(); F.risca(ctx, p.map(function (v) { return F.ponto(v[0], v[1], v[2]); })); ctx.fill(); ctx.lineWidth = 0.3; ctx.stroke(); }
function parede(ctx, x0, x1, y0, y1, z, m, u) { if (x1 > x0) face(ctx, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], m, u); }
function chapa(ctx, x0, x1, y, z0, z1, m, u) { if (x1 > x0) face(ctx, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], m, u); }
function dentroDaVista(x, folga) { return Math.abs(x - cam.x) < (vista.r - vista.l) * 0.64 + folga; }

function cidade(ctx, W, H) {              // o fundo: céu em faixas e prédios em duas faces, em três distâncias
  let n = 8, a = pintura().ceu[0], b = pintura().ceu[1]; for (let i = 0; i < n; i++) { ctx.fillStyle = css(mistura(a, b, Math.pow(i / (n - 1), 1.7))); ctx.fillRect(-W / 2 - 1, -H / 2 + H * i / n - 1, W + 2, H / n + 2); }
  let lx = W * 0.3 - cam.x * 0.02, ly = -H * 0.3 - (cam.y - 0) * 0.02, p = []; for (let i = 0; i < 8; i++) p.push([lx + Math.cos((i + 0.5) * Math.PI / 4) * 24, ly + Math.sin((i + 0.5) * Math.PI / 4) * 24]); pol(ctx, p, "#ffe2b0");
  [[0.07, 50, [104, 62, 98], [84, 48, 88], 60], [0.14, 66, [62, 44, 86], [46, 33, 72], 24], [0.26, 90, [36, 30, 64], [27, 22, 52], -20]].forEach(function (c, j) {
    let o = cam.x * c[0], i0 = Math.floor((o - W / 2 - 60) / c[1]), sobe = (Y(N) - cam.y) * c[0] * 0.55; for (let i = i0; i <= (o + W / 2 + 60) / c[1]; i++) {
      let w = c[1] * (0.62 + acaso(i, j + 1) * 0.5), x = i * c[1] - o, h = 60 + acaso(i, j + 5) * 120, y = H / 2 - h - c[4] + sobe * 0.6, l = w * 0.26; pol(ctx, [[x, y], [x + w - l, y], [x + w - l, H], [x, H]], css(c[2])); pol(ctx, [[x + w - l, y], [x + w, y + 7], [x + w, H], [x + w - l, H]], css(c[3]));
      if (j) for (let q = 0; q < 14; q++) if (acaso(i * 17 + q, j + 9) < 0.3) { ctx.fillStyle = j > 1 ? "#f3b765" : "#b9786a"; ctx.fillRect(x + 6 + (q % 3) * (w - l - 10) / 3, y + 9 + Math.floor(q / 3) * 16, (w - l) * 0.16, 8); }
    }
  });
}
function numeroNaParede(ctx, n, x, y, u, m) { String(n).split("").forEach(function (d) { let b = NUMEROS[+d]; for (let i = 0; i < 15; i++) if (b[i] === "1") { let a = x + (i % 3) * u, c = y + Math.floor(i / 3) * u; parede(ctx, a, a + u * 1.02, c, c + u * 1.02, -FUNDO, m, 0.75); } x += u * 3.8; }); }
// O prédio é visto por janelas: cada andar só aparece pela abertura que tem na frente, entre uma laje e outra. Tudo o que é dele
// (paredes, piso, escadas, gente) é recortado por ela, e por isso nada vaza sobre as lajes nem deixa vãos no corte.
function abertura(ctx, f, parte) {        // parte: dentro, fora (varandas, pilares, a rua) ou tudo
  ctx.beginPath(); let M = ctx.getTransform(), px = function (v) { return (Math.round((v - cam.x) * M.a + M.e) - M.e) / M.a; }, py = function (v) { return (Math.round(v * M.d + M.f) - M.f) / M.d; }, R = function (x0, x1, y0, y1) { let a = px(x0), b = py(y0); ctx.rect(a, b, px(x1) - a, py(y1) - b); };      // em pontos inteiros da tela, para não sobrar um fio na emenda
  if (!f) { R(cam.x - 2500, cam.x + 2500, cam.y - 900, 0.3); ctx.clip(); return; }
  let A = andares[f], y = Y(f), yt = y - PE; if (parte !== "fora") { R(A.e, A.d, yt - 0.7, y + 0.7); if (cam.y < yt - LAJE / 2) cortes(f - 1).forEach(function (c) { R(c[0], c[1], yt - LAJE - 0.7, yt + 0.7); }); if (f < N && cam.y >= y + LAJE / 2) cortes(f).forEach(function (c) { R(c[0], c[1], y - 0.7, y + LAJE + 0.7); }); }
  if (parte !== "dentro") { R(cam.x - 2500, Math.max(cam.x - 2500, A.e - 12), yt - LAJE - 0.7, y + 0.7); R(Math.min(cam.x + 2500, A.d + 12), cam.x + 2500, yt - LAJE - 0.7, y + 0.7); if (varanda(f, -1)) R(A.e - 12, A.e, y - 60, y + 0.7); if (varanda(f, 1) || f === N) R(A.d, A.d + 12, y - 66, y + 0.7); } ctx.clip();
}
const AR = juntar(F.caixa(-9, 9, -7, 7, -62, -44, "metal"), na(2, F.caixa(-6.5, 6.5, -4.5, 4.5, -44, -43.4, "laje"))), PILAR = juntar(F.caixa(-5.5, 5.5, -PE - LAJE - 1, -5, -26, -14, "quina"), F.caixa(-8, 8, -5, 0, -29, -11, "quina"), F.caixa(-5.5, 5.5, -PE - LAJE - 1, 0, -84, -72, "quina"));
function fora(ctx, A) {                   // o que o prédio tem por fora, à altura de um andar
  let f = A.f, y = A.y, yt = y - PE, Z = -FUNDO, L = lajeDe(f), T = lajeDe(f - 1), Wm = (vista.r - vista.l) * 0.7; [-1, 1].forEach(function (l) {
    let i = l < 0 ? 0 : 1, x0 = l < 0 ? A.e : A.d, xw = x0 + l * 12, V = varanda(f, l), p = L[i], t = T[i], ch = function (a, b, yy, m, u, z) { chapa(ctx, Math.max(Math.min(a, b), cam.x - 1500), Math.min(Math.max(a, b), cam.x + 1500), yy, 0, z || Z, m, u); }; if ((cam.x - xw) * l < -Wm - 40) return;
    if (f === N && cam.y < y) ch(l > 0 ? x0 - 160 : xw, l * 9000, y, "calcada", 0.55, Z - 60); if ((cam.x - t) * l > 0) face(ctx, [[t, yt - LAJE, 0], [t, yt - LAJE, Z], [t, yt, Z], [t, yt, 0]], "laje", l < 0 ? 0.7 : 0.25); if ((t - xw) * l > 1 && cam.y > yt) ch(xw, t, yt, "laje", 0.62);
    if (V) { parede(ctx, Math.min(xw, x0), Math.max(xw, x0), y - 60, y, Z, A.cor, 0.3); if (cam.y < y) ch(x0, p, y, "teto", 0.5); }
    A.pilares.forEach(function (x) { if ((x - x0) * l > 0) F.desenhar(ctx, PILAR, { x: x, y: y, z: 0 }); });
    if ((cam.x - xw) * l > 0) { let b = V || (f === N && l > 0) ? y - 60 : y; face(ctx, [[xw, yt, 0], [xw, yt, Z], [xw, b, Z], [xw, b, 0]], "laje", l < 0 ? 0.8 : 0.3); }
    if (A.maos.indexOf(l) >= 0) face(ctx, [[xw, yt, -30], [t - l * 6, yt, -30], [t - l * 11, yt + 5, -30], [xw, yt + 34, -30]], "quina", 0.45); else if (!V && f < N && acaso(f, 31 + i + predio) < 0.45 && !A.pilares.some(function (x) { return Math.abs(x - xw) < 26; })) F.desenhar(ctx, AR, { x: xw + l * 10, y: y - 46 - acaso(f, 40 + i) * 16, z: 0 });
    if (V) {                              // a varanda: só um peitoril de vidro, ao fundo e na ponta
      let q = p - l * 4, a = Math.min(xw, q), b = Math.max(xw, q); ctx.globalAlpha = 0.42; parede(ctx, a, b, y - 25, y, Z, "vidraca", 0.6); face(ctx, [[q, y - 25, 0], [q, y - 25, Z], [q, y, Z], [q, y, 0]], "vidraca", 0.8); ctx.globalAlpha = 1; parede(ctx, a, b, y - 27, y - 25, Z, "metal", 0.7); face(ctx, [[q, y - 27, 0], [q, y - 27, Z], [q, y - 25, Z], [q, y - 25, 0]], "metal", 0.8); for (let x = a + 6; x < b; x += 34) parede(ctx, x, x + 1.6, y - 26, y, Z, "metal", 0.4); if (Math.abs(p - x0) > 60 && acaso(f, 50 + i) < 0.7) F.desenhar(ctx, PLANTA, { x: p - l * 24, y: y, z: 0 });
    }
  });
}
function talho(p, y0, y1) {               // corta um polígono entre duas alturas do mundo
  [[y0, 1], [y1, -1]].forEach(function (c) { let r = []; p.forEach(function (a, i) { let b = p[(i + 1) % p.length], da = (a[1] - c[0]) * c[1], db = (b[1] - c[0]) * c[1]; if (da >= 0) r.push(a); if (da * db < 0) { let t = da / (da - db); r.push([a[0] + (b[0] - a[0]) * t, c[0], a[2] + (b[2] - a[2]) * t]); } }); p = r; }); return p;
}
function faceEntre(ctx, p, m, u, y0, y1, alfa) { p = talho(p, y0, y1); if (p.length < 3) return; if (alfa) ctx.globalAlpha = alfa; face(ctx, p, m, u); ctx.globalAlpha = 1; }
const VAO_ESC = 13;                       // meia profundidade das escadas
function recorte(l) { if (l.tipo !== "escada") return [l.x - 12, l.x + 12]; let a = l.x0 + l.s * l.larg * 0.42, b = l.x1 + l.s * 13; return [Math.min(a, b), Math.max(a, b)]; }

function desenharLiga(ctx, l, y0, y1, quem) {      // só o pedaço entre y0 e y1. quem: desenha quem está nela, na profundidade certa
  let b = Y(l.f + 1), t = Y(l.f), Q = function (x0, x1, a, c, z, m, u) { faceEntre(ctx, [[x0, a, z], [x1, a, z], [x1, c, z], [x0, c, z]], m, u, y0, y1); };
  if (l.tipo === "vertical") { [-8, 6.2].forEach(function (x) { Q(l.x + x, l.x + x + 1.8, t - 15, b, ZE, "metal", 0.55); Q(l.x + x + 1.2, l.x + x + 1.8, t - 15, b, ZE, "metal", 0.15); }); for (let y = b - 6; y > t - 13; y -= 8.8) Q(l.x - 6.2, l.x + 6.2, y - 1.6, y, ZE, "metal", 0.7); if (quem) quem(); return; }
  if (l.tipo === "mastro") { Q(l.x - 1.3, l.x + 1.3, t - PE, b, ZE, "ouro", 0.55); Q(l.x + 0.5, l.x + 1.3, t - PE, b, ZE, "ouro", 0.15); Q(l.x - 5, l.x + 5, b - 2, b, ZE, "ouro", 0.3); if (quem) quem(); return; }
  // a rolante, inteira: a estrutura por baixo, os degraus em movimento, e um guarda-corpo só, ao fundo, opaco
  let D = l.larg, X = function (d) { return l.x0 + l.s * d; }, h = function (d) { return alturaRolante(l, d); }, E = [-11, 13, D - 13, D + 13], z0 = ZE - VAO_ESC, z1 = ZE + VAO_ESC, baixo = [[D + 13, t + 12], [D - 2, t + 12], [28, b], [-11, b]];
  let faixa = function (z, a, c, m, u, alfa) { faceEntre(ctx, E.map(function (d) { return [X(d), h(d) + a, z]; }).concat(E.slice().reverse().map(function (d) { return [X(d), h(d) + c, z]; })), m, u, y0, y1, alfa); }, guarda = function (z) { faixa(z, 3, -16.5, "vidraca", 0.42); faixa(z, -16, -19.4, "borracha", 0.45); [-11, D + 13].forEach(function (d, i) { let e = i ? 1 : -1; faceEntre(ctx, [[X(d), h(d) - 19, z], [X(d + e * 4), h(d) - 16, z], [X(d + e * 4), h(d) - 8, z], [X(d + e), h(d) - 5, z], [X(d + e * 1.4), h(d) - 9, z], [X(d + e * 1.4), h(d) - 15, z], [X(d), h(d) - 16, z]], "borracha", 0.45, y0, y1); }); };
  for (let i = 0; i < 3; i++) faceEntre(ctx, [[X(baixo[i][0]), baixo[i][1], z0], [X(baixo[i + 1][0]), baixo[i + 1][1], z0], [X(baixo[i + 1][0]), baixo[i + 1][1], z1], [X(baixo[i][0]), baixo[i][1], z1]], "aco", 0.05, y0, y1); guarda(z0);
  let p = 9.6, o = ((tempo * ROLANTE * l.sobe) % p + p) % p; for (let d = -9 + o - p; d < D + 11; d += p) { let a = Math.max(-9, d), c = Math.min(D + 11, d + p), y = h((d + d + p) / 2), v = h(d - p / 2); if (c <= a) continue; faceEntre(ctx, [[X(a), v, z0], [X(a), v, z1], [X(a), y, z1], [X(a), y, z0]], "aco", 0.12, y0, y1); faceEntre(ctx, [[X(a), y - 0.01, z0], [X(c), y, z0], [X(c), y, z1], [X(a), y - 0.01, z1]], "aco", 0.75, y0, y1); faceEntre(ctx, [[X(a), y, z1], [X(c), y, z1], [X(c), y + 12, z1], [X(a), y + 12, z1]], "aco", 0.3, y0, y1); }
  // a estrutura da frente vai por baixo dos degraus: eles e quem está neles ficam inteiros à vista
  faceEntre(ctx, E.map(function (d) { return [X(d), h(d) + 2.5, z1]; }).concat(baixo.map(function (q) { return [X(q[0]), q[1], z1]; })), "aco", 0.5, y0, y1); faceEntre(ctx, E.map(function (d) { return [X(d), h(d) + 2.5, z1]; }).concat(E.slice().reverse().map(function (d) { return [X(d), h(d) + 4.6, z1]; })), "aco", 0.85, y0, y1); if (quem) quem();
}
function vulto(ctx, c, T) {               // uma pessoa, chapada
  if (!c.b.pose || (c.imune > 0 && tempo % 8 < 3)) return; let p = F.ponto(c.x, c.y, c.z); if (c.modo === "morto" && c !== eu && c.t > 260) ctx.globalAlpha = Math.max(0, (300 - c.t) / 40); BONECO.desenhar(ctx, c, T, { x: p[0], y: p[1], k: p[2] }, function (m, u) { return F.cor(m, u, 0); }); ctx.globalAlpha = 1;
}
const CARECA = Object.assign({}, TRAJE.guarda, { quepe: null }), traje = function (c) { return c.rival ? TRAJE.rival : c === eu ? TRAJE.eu : c.careca ? CARECA : TRAJE.guarda; };
function tiro(ctx, t) {                   // chapado, igual para os dois lados: rastro, contorno escuro e miolo claro
  let p = F.ponto(t.x, t.y, ZP), l = Math.sign(t.vx), k = t.meu ? 1 : 1.15, L = function (a, h, cor) { pol(ctx, [[p[0] + 6 * k * l, p[1]], [p[0] + 1 * l, p[1] - h], [p[0] - a * l, p[1]], [p[0] + 1 * l, p[1] + h]], cor); }, r = Math.min(26, 6 + t.t * 5); ctx.globalAlpha = 0.45; L(r, 1.3 * k, t.meu ? "#fff3b8" : "#ff8a66"); ctx.globalAlpha = 1; L(7.5 * k, 2.7 * k, "#1a1230"); L(5.5 * k, 1.7 * k, t.meu ? "#ffe45c" : "#ff5a3c");
  if (t.t < 4) { let g = [], x = p[0] - t.vx * t.t; for (let i = 0; i < 12; i++) { let r = (i % 2 ? 2.6 : 8) * (1 - t.t * 0.18); g.push([x + Math.cos(i * Math.PI / 6) * r, p[1] + Math.sin(i * Math.PI / 6) * r]); } pol(ctx, g, "#fff0a8"); }
}
function sombraDe(ctx, c) { if (c.z < -FUNDO + 4 || ["ar", "vertical", "mastro", "escada", "paraquedas"].indexOf(c.modo) >= 0) return; let p = [], r = c.modo === "morto" ? 15 : 8; for (let i = 0; i < 8; i++) { let a = (i + 0.5) * Math.PI / 4; p.push(F.ponto(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * 5)); } pol(ctx, p, "rgba(26,16,44,0.36)"); }
function cabine(ctx, e, y0, y1) {         // y0 e y1: só o pedaço que cabe entre as lajes deste andar
  let o = { x: e.x, y: e.y, z: 0 }, c = function (f) { return y0 === undefined ? f : F.mudar(f.filter(function (g) { return g.p.some(function (v) { return v[1] + e.y > y0 - 0.01; }) && g.p.some(function (v) { return v[1] + e.y < y1 + 0.01; }); }), function (v) { return [v[0], limite(v[1] + e.y, y0, y1) - e.y, v[2]]; }); }; F.desenhar(ctx, c(CABINE.atras), o); POSTES.forEach(function (p) { F.desenhar(ctx, c(p), o); }); let T = function () { F.desenhar(ctx, c(CABINE.teto), o); if (cam.y > e.y - 84) F.desenhar(ctx, c(CABINE.luz), o); }; if (cam.y > e.y) T(); F.desenhar(ctx, c(CABINE.piso), o); if (cam.y <= e.y) T();
}

function sala(ctx, A, H) {                // um andar, do fundo para a frente
  let f = A.f, y = A.y, yt = y - PE, Z = -FUNDO, m = A.cor, W = (vista.r - vista.l) * 0.66, e = Math.max(A.e, cam.x - W - 60), d = Math.min(A.d, cam.x + W + 60), D = function (g, o) { if (dentroDaVista(o.x, 80)) F.desenhar(ctx, g, o); }, C = f ? cortes(f - 1) : [], S = f < N ? cortes(f) : [], todos = guardas.concat(rival ? [rival] : [], eu && estado !== "menu" ? [eu] : []), naLiga = function (c) { return c.liga && (c.modo === "vertical" || c.modo === "mastro" || c.modo === "escada"); };
  if (f) { ctx.save(); abertura(ctx, f, "fora"); fora(ctx, A); ctx.restore(); }
  ctx.save(); abertura(ctx, f, "dentro");
  if (f === N && cam.y < y) chapa(ctx, Math.max(A.d - 160, cam.x - 1500), A.d + 400, y, 0, Z - 60, "calcada", 0.55);      // a rua, vista pela saída: a parede do fundo e o piso são desenhados por cima
  if (f) {
    // pelos cortes se veem as bordas das lajes e um pouco do andar vizinho
    C.forEach(function (c) { parede(ctx, c[0], c[1], yt - LAJE - 70, yt - LAJE, Z, andares[f - 1].cor, 0.4); parede(ctx, c[0], c[1], yt - LAJE, yt, Z, "laje", 0.55); }); S.forEach(function (c) { parede(ctx, c[0], c[1], y, y + LAJE, Z, "laje", 0.55); parede(ctx, c[0], c[1], y + LAJE, y + LAJE + 90, Z, andares[f + 1].cor, 0.3); });
    parede(ctx, e, d, yt, y, Z, m, 0.5); parede(ctx, e, d, yt, yt + 9, Z, m, 0.22); parede(ctx, e, d, y - 7, y, Z, "batente", 0.5);
    if (e === A.e) { let b = varanda(f, -1) ? y - 60 : y; face(ctx, [[A.e, yt, 0], [A.e, yt, Z], [A.e, b, Z], [A.e, b, 0]], m, 0.85); } if (d === A.d) { let b = f === N ? y - 66 : varanda(f, 1) ? y - 60 : y; face(ctx, [[A.d, yt, 0], [A.d, yt, Z], [A.d, b, Z], [A.d, b, 0]], m, 0.15); if (f === N) portaDeAco(ctx, y); }
    A.lampadas.forEach(function (x) { if (!dentroDaVista(x, 60)) return; face(ctx, [[x - 13, yt + 17, Z], [x + 13, yt + 17, Z], [x + 40, y - 18, Z], [x + 22, y - 7, Z], [x - 22, y - 7, Z], [x - 40, y - 18, Z]], m, 0.72); }); numeroNaParede(ctx, N - f || "0", BL + 13, yt + 24, 5.4, m);
    A.enfeites.forEach(function (q) { if (!dentroDaVista(q.x, 40)) return; let x = q.x; if (q.t === "janela") { parede(ctx, x - 15, x + 15, y - 68, y - 28, Z, "batente", 0.5); parede(ctx, x - 12.5, x + 12.5, y - 65.5, y - 30.5, Z, "vidro", 0.2); face(ctx, [[x - 12.5, y - 44, Z], [x + 4, y - 65.5, Z], [x + 11, y - 65.5, Z], [x - 12.5, y - 35, Z]], "vidro", 0.55); parede(ctx, x - 1, x + 1, y - 65.5, y - 30.5, Z, "batente", 0.5); } else if (q.t === "quadro") { parede(ctx, x - 12, x + 12, y - 62, y - 38, Z, "madeira2", 0.5); parede(ctx, x - 10, x + 10, y - 60, y - 40, Z, "quadro", 0.6); face(ctx, [[x - 10, y - 40, Z], [x - 3, y - 54, Z], [x + 2, y - 46, Z], [x + 5, y - 50, Z], [x + 10, y - 40, Z]], "tela", 0.4); } });
    elevs.forEach(function (v) {          // o poço: contínuo de um andar ao outro
      if (f < v.de || f > v.ate || !dentroDaVista(v.x, 80)) return; let a = f === v.de ? yt : yt - 90, b = f === v.ate ? y : y + 90; parede(ctx, v.x - POCO, v.x + POCO, a, b, Z, "poco", 0.3); [-22, 19].forEach(function (x) { parede(ctx, v.x + x, v.x + x + 3, a, b, Z, "trilho", 0.35); }); [-4, 3].forEach(function (x) { let c = Math.min(b, v.y - PE - 3); if (c > a) parede(ctx, v.x + x, v.x + x + 1.2, a, c, -48, "trilho", 0.7); });
    });
    let borda = function (L, a, b) { L.forEach(function (c) { if (cam.x > c[0]) face(ctx, [[c[0], a, 0], [c[0], a, Z], [c[0], b, Z], [c[0], b, 0]], "laje", 0.7); if (cam.x < c[1]) face(ctx, [[c[1], a, 0], [c[1], a, Z], [c[1], b, Z], [c[1], b, 0]], "laje", 0.3); }); }; borda(C, yt - LAJE, yt); borda(S, y, y + LAJE);
  }
  // o que passa de um andar ao outro pelos cortes vem antes do piso e do teto, que o encobrem
  let CB = elevs.filter(function (v) { return f >= v.de && f <= v.ate && v.y > yt - 40 && v.y - PE < y + 40 && dentroDaVista(v.x, 60); }), passa = todos.filter(function (c) { return !naLiga(c) && c.z > -40 && c.y > yt - 60 && c.y - 44 < y + 60 && (c.y > y + 1 || c.y - 44 < yt); }); if (f) { CB.forEach(function (v) { if (v.y > y + 0.5 || v.y - PE < yt - 0.5) cabine(ctx, v); }); passa.forEach(function (c) { vulto(ctx, c, traje(c)); }); }
  let plano = function (L, yy, mat, u) { let Lj = lajeDe(f), x = f === 0 ? Lj[0] : yy === y && varanda(f, -1) ? Math.max(Lj[0], e - 80) : e, fim = f === 0 ? Lj[1] : yy === y && varanda(f, 1) ? Math.min(Lj[1], d + 80) : d; L.forEach(function (c) { chapa(ctx, x, limite(c[0], x, fim), yy, 0, Z, mat, u); x = Math.max(x, c[1]); }); chapa(ctx, x, fim, yy, 0, Z, mat, u); }; if (f && cam.y > yt) plano(C, yt, "teto", 0.12); if (cam.y < y) plano(S, y, f ? "piso" : "teto", f ? 0.62 : 0.45);
  if (cam.y < y) A.molhado.forEach(function (m) { if (!dentroDaVista((m[0] + m[1]) / 2, 90)) return; let L = m[1] - m[0], X = function (k) { return m[0] + L * k; }, o = Math.sin(tempo * 0.05) * 1.5; face(ctx, [[X(0.04), y, -20], [X(0.02), y, -8], [X(0.12), y, 0], [X(0.9), y, 0], [X(1), y, -12], [X(0.95), y, -34], [X(0.7), y, -56], [X(0.42), y, -48], [X(0.2), y, -52]], "agua", 0.42); [[0.16, 0.38, -12], [0.5, 0.82, -22], [0.3, 0.52, -38]].forEach(function (b) { face(ctx, [[X(b[0]) + o, y, b[2]], [X(b[1]) + o, y, b[2]], [X(b[1]) - 6 + o, y, b[2] - 5], [X(b[0]) + 6 + o, y, b[2] - 5]], "agua", 0.95); }); });      // a poça e os seus brilhos
  // as passagens das escadas: por elas se vê o que continua do outro lado da laje
  let nela = function (l) { return todos.filter(function (c) { return naLiga(c) && c.liga === l; }); };
  let furo = function (l, yy, a, b) { let q = recorte(l), p = [[q[0], yy, ZE - VAO_ESC - 1], [q[1], yy, ZE - VAO_ESC - 1], [q[1], yy, ZE + VAO_ESC + 1], [q[0], yy, ZE + VAO_ESC + 1]]; face(ctx, p, "poco", 0.06); ctx.save(); ctx.beginPath(); F.risca(ctx, p.map(function (v) { return F.ponto(v[0], v[1], v[2]); })); ctx.clip(); desenharLiga(ctx, l, a, b, nela(l).length ? function () { nela(l).forEach(function (c) { vulto(ctx, c, traje(c)); }); } : null); ctx.restore(); }, L = ligas.filter(function (l) { return (l.f === f || l.f === f - 1) && dentroDaVista(l.tipo === "escada" ? (l.x0 + l.x1) / 2 : l.x, 100); });
  L.forEach(function (l) { if (l.f === f && cam.y < y) furo(l, y, y, y + 90); if (l.f === f - 1 && cam.y > yt) furo(l, yt, yt - 90, yt); });
  if (!f) { let L0 = lajeDe(0); for (let x = L0[0] + 24; x < L0[1] - 10; x += 40) D(PARAPEITO, { x: Math.min(x, L0[1] - 22), y: 0, z: 0 }); D(CAIXA, { x: Math.min(BL + 200, L0[1] - 50), y: 0, z: 0 }); D(ANTENA, { x: Math.max(-BL - 190, L0[0] + 40), y: 0, z: 0 }); elevs.forEach(function (v) { if (v.de === 1 && !v.lateral) D(GUARITA, { x: v.x, y: 0, z: 0 }); }); }
  // o que está apoiado no piso ou preso na parede não aparece pelos cortes das lajes: ali a própria laje o esconde
  let limpo = function (fn) { if (!f) return fn(); let M = ctx.getTransform(), r = function (v) { return (Math.round(v * M.d + M.f) - M.f) / M.d; }; ctx.save(); ctx.beginPath(); ctx.rect(-2000, r(yt), 4000, r(y) - r(yt)); ctx.clip(); fn(); ctx.restore(); };
  let entre2 = function (z, fn) { let a = f ? F.ponto(0, yt, z)[1] : cam.y - 900, b = F.ponto(0, y, z)[1] + 0.4; ctx.save(); ctx.beginPath(); ctx.rect(-2000, a, 4000, b - a); ctx.clip(); fn(); ctx.restore(); };
  limpo(function () {
  // portas, e quem está atravessando uma delas
  A.portas.forEach(function (p) { if (!dentroDaVista(p.x, 40)) return; parede(ctx, p.x - 13, p.x + 13, y - 58, y, Z, "poco", 0.02); if (p.abre > 0.05) face(ctx, [[p.x - 13, y, Z], [p.x + 13, y, Z], [p.x + 8, y - 5, Z], [p.x - 8, y - 5, Z]], "luz", 0.2); });
  todos.forEach(function (c) { if (c.y !== y || c.z >= Z + 2 || !c.porta || c.fase === "dentro") return; ctx.save(); ctx.beginPath(); F.risca(ctx, [[-13, y - 58], [13, y - 58], [13, y], [-13, y]].map(function (v) { return F.ponto(c.porta.x + v[0], v[1], Z); })); ctx.clip(); vulto(ctx, c, traje(c)); ctx.restore(); });
  A.portas.forEach(function (p) { D(BATENTE, { x: p.x, y: y, z: 0 }); D(PORTAS[p.tipo], { x: p.x - 13, y: y, z: Z + 1.4, guinada: p.abre * 1.75 }); if (p.tipo === "docs") D(PASTA, { x: p.x, y: y - 72 + Math.sin(tempo * 0.09) * 1.5, z: Z + 9, esc: 0.8, guinada: Math.sin(tempo * 0.04) * 0.7 }); });
  A.molhado.forEach(function (m) { D(AVISO, { x: m[0] + 8, y: y, z: 0 }); });
  A.enfeites.forEach(function (q) { if (q.t === "planta") D(PLANTA, { x: q.x, y: y, z: 0 }); }); if (f) A.lampadas.forEach(function (x) { if (!L.some(function (l) { let q = recorte(l); return l.f === f - 1 && x > q[0] - 12 && x < q[1] + 12; })) D(LUMINARIA, { x: x, y: y, z: 0 }); }); if (alarme && f) [-BL - 59, BL + 59].forEach(function (x) { D(SIRENE, { x: x, y: y, z: 0 }); });
  L.forEach(function (l) { desenharLiga(ctx, l, l.f === f ? y - 100 : yt, y, nela(l).length ? function () { nela(l).forEach(function (c) { entre2(c.z, function () { vulto(ctx, c, traje(c)); }); }); } : null); });
  });
  if (f) A.muros.forEach(function (x) { let q = cam.x < x ? x - 5 : x + 5; if (dentroDaVista(x, 40)) face(ctx, [[q, yt, 0], [q, yt, Z], [q, y, Z], [q, y, 0]], m, cam.x < x ? 0.2 : 0.8); });
  if (f) CB.forEach(function (v) { cabine(ctx, v, yt, y); }); ctx.restore(); ctx.save(); abertura(ctx, f, "tudo");
  // móveis, gente e o que voa, por profundidade
  let noCorte = function (c) { return C.concat(S).some(function (v) { return c.x > v[0] - 3 && c.x < v[1] + 3; }); }, q = []; if (f) A.moveis.forEach(function (o) { if (dentroDaVista(o.x, 40)) q.push({ z: -24, d: function () { limpo(function () { F.desenhar(ctx, MOVEIS[o.t].f, { x: o.x, y: y, z: 0 }); }); } }); });
  todos.forEach(function (c) { if (naLiga(c) || (c.modo === "moto" && moto.fase && moto.fase !== "chega") || c.z < Z + 2 || c.fase === "dentro" && c.modo === "porta" || c.y <= yt - (!f ? 900 : noCorte(c) ? LAJE + 6 : 0) || c.y - 44 >= y + (noCorte(c) ? LAJE : 0) || !dentroDaVista(c.x, 40)) return; q.push({ z: c.z + (c === eu ? 0.5 : 0), d: function () { if (c.y <= y + 0.5) sombraDe(ctx, c); if (noCorte(c)) vulto(ctx, c, traje(c)); else entre2(c.z, function () { vulto(ctx, c, traje(c)); }); } }); });
  if (solto && solto.f === f) q.push({ z: ZP + 2, d: function () { let k = Math.min(1, solto.t / 14), p = F.ponto(solto.x, y, ZP), n = []; for (let i = 0; i < 8; i++) { let g = (i + 0.5) * Math.PI / 4; n.push([p[0] + Math.cos(g) * (13 + Math.sin(tempo * 0.1) * 2), p[1] + Math.sin(g) * 3]); } pol(ctx, n, "rgba(255,225,77,0.45)"); D(PASTA, { x: solto.x, y: y - 13 - Math.abs(Math.sin(tempo * 0.07)) * 5 - (1 - k) * 18, z: ZP, esc: 0.95, guinada: tempo * 0.05 }); } });
  if (f === N && moto && dentroDaVista(moto.x, 90)) q.push({ z: moto.fase === "chega" || !moto.fase ? -50 : -20, d: function () { desenharMoto(ctx); } });
  if (f === N) fumos.forEach(function (o) { q.push({ z: o.z + 6, d: function () { let p = F.ponto(o.x, o.y, o.z), v = o.t / o.vida, r = o.r * (1 + v * 2.2) * p[2]; ctx.globalAlpha = 0.6 * (1 - v); pol(ctx, [0, 1, 2, 3, 4, 5, 6].map(function (i) { let g = i / 7 * Math.PI * 2 + o.r; return [p[0] + Math.cos(g) * r, p[1] + Math.sin(g) * r]; }), v < 0.4 ? "#efe9f2" : "#bdb4cb"); ctx.globalAlpha = 1; } }); });
  if (velame && !f) q.push({ z: ZP - 1, d: function () { let k = velame.solto ? Math.max(0.05, 1 - velame.solto / 55) : 1, vy = velame.y - (velame.solto ? 0 : 33), g = function (x, yy) { let c = Math.cos(velame.a), s = Math.sin(velame.a); return F.ponto(velame.x + x * c + yy * s, vy + yy * c - x * s, ZP); }; if (!velame.solto) [-36, -18, 0, 18, 36].forEach(function (x) { let a = g(0, -6), b = g(x, -40); pol(ctx, [a, [b[0] - 0.4, b[1]], [b[0] + 0.4, b[1]], [a[0] + 0.5, a[1]]], F.cor("corda", 0.6, 0)); }); F.desenhar(ctx, k < 1 ? F.mudar(VELAME, function (v) { return [v[0] * (1.1 - k * 0.1), (v[1] + 40) * k - 6 * k, v[2]]; }) : VELAME, { x: velame.x, y: vy, z: ZP, arfa: velame.a, fio: 1.4, contra: "#ffdca0" }); } });
  tiros.forEach(function (t) { if (t.y < y && (t.y > yt || !f)) q.push({ z: ZP + 30, d: function () { tiro(ctx, t); } }); });
  lascas.forEach(function (l) { if (l.y <= y && (l.y > yt || !f)) q.push({ z: l.z, d: function () { F.desenhar(ctx, LASCA[l.m] || QUEPE, { x: l.x, y: l.y, z: l.z, arfa: l.arfa, guinada: l.guinada, esc: Math.min(1, (l.vida - l.t) / 10) }); } }); });
  q.sort(function (a, b) { return a.z - b.z; }).forEach(function (o) { o.d(); }); ctx.restore();
}
function portaDeAco(ctx, y) {             // a saída: uma porta de enrolar, vista de lado, que só sobe depois do roubo
  let MX = saidaX(), aberta = temDocs || dono === "rival" || portao > 0, a = y - 66, b = y - 66 * portao, Z = -FUNDO; if (b > a + 1) { face(ctx, [[MX, a, 0], [MX, a, Z], [MX, b, Z], [MX, b, 0]], "aco", 0.4); for (let i = b - 4; i > a; i -= 8) face(ctx, [[MX, i, 0], [MX, i, Z], [MX, Math.max(a, i - 2), Z], [MX, Math.max(a, i - 2), 0]], "aco", 0.12); }
  let x = MX - 58; parede(ctx, x - 27, x + 27, y - 84, y - 66, Z, "sapato", 0.4); parede(ctx, x - 25, x + 25, y - 82, y - 68, Z, "saida", aberta ? 0.55 : 0.1); let p = F.ponto(x - 4, y - 71.6, Z), q = F.ponto(x + 19, y - 75, Z); letreiro(ctx, "saída", p[0], p[1], 8.6 * p[2], aberta ? "#fffaf0" : "#8fa79b"); pol(ctx, [0, 1, 2, 3, 4, 5].map(function (i) { return [q[0] + Math.cos(i * Math.PI / 3) * 2.8, q[1] + Math.sin(i * Math.PI / 3) * 2.8]; }), aberta ? "#7dff9a" : "#ff4a3c");
}
function lajes(ctx, f) {                  // a frente das lajes: o corte do prédio, liso, com a quina de cima mais clara
  let y = Y(f), W = (vista.r - vista.l) * 0.6, e = cam.x - W, d = cam.x + W, alto = f === N ? 260 : LAJE; trechos(f).forEach(function (t) { let a = Math.max(t[0], e), b = Math.min(t[1], d); if (b <= a) return; parede(ctx, a, b, y, y + alto, 0, f === N ? "rua" : "laje", f === N ? 0.3 : 0.4); parede(ctx, a, b, y, y + 2.6, 0, f === N ? "calcada" : "quina", 0.6); });
  if (f) andares[f].molhado.forEach(function (m) { let L = m[1] - m[0]; parede(ctx, m[0] + L * 0.12, m[0] + L * 0.9, y, y + 2.6, 0, "agua", 0.7); if (f < N) [0.2, 0.37, 0.58, 0.8].forEach(function (k, i) { let x = m[0] + L * k, h = 5 + acaso(i, f) * 7; face(ctx, [[x - 1.8, y + 2, 0], [x + 1.8, y + 2, 0], [x + 1.1, y + h, 0], [x, y + h + 1.6, 0], [x - 1.1, y + h, 0]], "agua", 0.6); let g = (tempo * 0.012 + acaso(i, f + 9)) % 1; if (g > 0.6) { let q = y + h + 2 + Math.pow((g - 0.6) / 0.4, 2) * 60; if (q < y + LAJE) face(ctx, [[x, q - 2, 0], [x + 1, q, 0], [x, q + 1.2, 0], [x - 1, q, 0]], "agua", 0.7); } }); });      // a água escorre pela frente da laje
  if (f && f < N) andares[f].vaos.forEach(function (v) { parede(ctx, v[0] - 3, v[0], y, y + LAJE, 0, "ouro", 0.5); parede(ctx, v[1], v[1] + 3, y, y + LAJE, 0, "ouro", 0.5); });      // só a beira dos vãos perigosos é marcada
}
function cena(ctx, W, H) {                // (0, 0): o meio da tela
  F.cam.x = cam.x; F.cam.y = cam.y; if (opcoes.fundo === "cor") cidade(ctx, W, H); if (!andares.length) return; ctx.save(); ctx.translate(0, -cam.y);
  let f0 = Math.max(0, Math.floor((cam.y - H * 0.5) / FH)), f1 = Math.min(N, Math.ceil((cam.y + H * 0.5) / FH));
  for (let f = f0; f <= f1; f++) sala(ctx, andares[f], H); for (let f = Math.max(0, f0 - 1); f <= f1; f++) lajes(ctx, f);
  for (let f = Math.max(1, f0); f <= f1; f++) { let A = andares[f], y = A.y, yt = y - PE; parede(ctx, A.e - 12, A.e, yt, varanda(f, -1) ? y - 60 : y, 0, "laje", 0.4); parede(ctx, A.d, A.d + 12, yt, f === N ? y - 66 : varanda(f, 1) ? y - 60 : y, 0, "laje", 0.4); A.muros.forEach(function (x) { parede(ctx, x - 5, x + 5, yt, y, 0, "laje", 0.55); }); }      // as paredes, cortadas
  if (portao < 1 && f1 === N) { let y = Y(N), MX = saidaX(); parede(ctx, MX + 3, MX + 9, y - 66, y - 66 * portao, 0, "aco", 0.75); parede(ctx, MX + 1, MX + 11, y - 66 * portao - 4, y - 66 * portao, 0, "ouro", 0.5); }
  avisos.forEach(function (a) { balao(ctx, a, W); }); if (estado === "jogo" && eu.modo === "chao" && tempo - inicio > 200) dica(ctx);
  if (eu && eu.modo === "porta" && eu.fase === "dentro" && estado === "jogo") { let p = F.ponto(eu.porta.x, eu.y - 66, -FUNDO), t = eu.porta === docs && dono === "sala" ? eu.t / 110 : 1 - eu.t / ESCONDE; ctx.fillStyle = "rgba(20,14,32,0.8)"; ctx.fillRect(p[0] - 17, p[1] - 1, 34, 6); ctx.fillStyle = eu.porta === docs && dono === "sala" ? "#ffd23f" : "#a8f0e6"; ctx.fillRect(p[0] - 16, p[1], 32 * limite(t, 0, 1), 4); }
  ctx.restore(); painel(ctx, W, H);
}
const PARAPEITO = F.caixa(-20, 20, -17, 0, -FUNDO, -FUNDO + 6, "muro").concat(na(5, F.caixa(-21, 21, -20, -17, -FUNDO - 1, -FUNDO + 7, "degrau"))), GUARITA = juntar(F.caixa(-34, 34, -58, 0, -FUNDO + 2, -FUNDO + 34, "parede2"), na(6, F.caixa(-38, 38, -63, -58, -FUNDO, -FUNDO + 38, "degrau")), na(9, F.caixa(-24, 24, -46, -34, -FUNDO + 34, -FUNDO + 35, "poco"))), CAIXA = juntar(F.tronco(8, -26, 24, -62, 24, "madeira", { z: -62 }), F.tronco(8, -62, 27, -78, 3, "madeira2", { z: -62 }), [-15, 15].map(function (x) { return na(-4, F.caixa(x - 1.5, x + 1.5, -26, 0, -64, -61, "metal")); }).reduce(function (a, b) { return a.concat(b); })), ANTENA = juntar(F.tronco(4, 0, 4, -92, 0.8, "metal", { z: -70 }), F.caixa(-12, 12, -70, -68.5, -70.6, -69.4, "metal"), F.caixa(-8, 8, -80, -78.5, -70.6, -69.4, "metal"));
function dica(ctx) {                      // uma pequena seta quando há o que fazer com cima ou baixo
  let f = Math.round(eu.y / FH), c = 0, b = 0, cab = eu.apoio && eu.apoio.onde === "piso" ? eu.apoio.e : null; if (cab) { c = cab.y > Y(cab.de) + 1; b = cab.y < Y(cab.ate) - 1; } else if (!eu.apoio) { c = ligaPerto(f, false) || (andares[f] && andares[f].portas.some(function (p) { return Math.abs(p.x - eu.x) < 16 && p.descansa <= 0; })); b = ligaPerto(f, true); }
  let p = F.ponto(eu.x, eu.y - 49, ZP), v = Math.sin(tempo * 0.15) * 1.2, s = function (x, d) { let y = p[1] + v * d; pol(ctx, [[p[0] + x, y + 4 * d], [p[0] + x + 5, y - 2 * d], [p[0] + x - 5, y - 2 * d]], "#fff6dc"); }; if (c) s(b ? -7 : 0, -1); if (b) s(c ? 7 : 0, 1);
}
const FONTE = "'TF2 Build','Impact','Arial Black',sans-serif";
function letreiro(ctx, s, x, y, tam, cor, alinha) { ctx.font = tam + "px " + FONTE; ctx.textAlign = alinha || "center"; ctx.fillStyle = cor; ctx.fillText(String(s).toUpperCase(), x, y); }
function largura(ctx, s, tam) { ctx.font = tam + "px " + FONTE; return ctx.measureText(String(s).toUpperCase()).width; }
function quadro(ctx, x, y, w, h, fundo, torto) {      // uma caixa de quadrinho, um pouco torta, com contorno e sombra duros
  let k = torto === undefined ? 1.2 : torto, q = [[x, y + k], [x + w, y - k * 0.6], [x + w - k, y + h - k * 0.4], [x + k, y + h + k * 0.6]]; pol(ctx, q.map(function (v) { return [v[0] + 2.4, v[1] + 2.6]; }), "rgba(14,9,26,0.6)"); pol(ctx, q, fundo); ctx.strokeStyle = "#14101f"; ctx.lineWidth = 1.7; ctx.lineJoin = "miter"; ctx.beginPath(); F.risca(ctx, q); ctx.stroke();
}
function legenda(ctx, s, x, y, tam, fundo, tinta, alinha) { let w = largura(ctx, s, tam) + tam * 1.1, h = tam * 1.75, a = alinha === "left" ? x : x - w / 2; quadro(ctx, a, y, w, h, fundo); letreiro(ctx, s, a + w / 2, y + h * 0.5 + tam * 0.36, tam, tinta); return w; }
function balao(ctx, a, W) {
  let q = a.de, p = F.ponto(q ? q.x : a.x, q ? q.y - 43 : a.y, ZP), e = a.t < 5 ? a.t / 5 * 1.28 : a.t < 10 ? 1.28 - (a.t - 5) / 5 * 0.28 : 1; if (a.vida - a.t < 7) e *= Math.max(0.05, (a.vida - a.t) / 7); let T = a.tam, w = largura(ctx, a.s, T), m = w / 2 + T, bx = limite(p[0] + (q ? 14 : 0), -W / 2 + m + 6, W / 2 - m - 6);
  ctx.save(); ctx.lineJoin = "miter"; ctx.miterLimit = 3;
  if (a.tipo === "estouro") {
    ctx.translate(bx, p[1] - 8); ctx.rotate(a.giro + (a.t < 12 ? Math.sin(a.t * 2.3) * 0.05 : 0)); ctx.scale(e, e); let n = 13, S = function (k, d) { let r = []; for (let i = 0; i < n * 2; i++) { let g = i / n / 2 * Math.PI * 2, z = i % 2 ? 0.66 : 0.95 + acaso(i, a.n) * 0.38; r.push([Math.cos(g) * (w / 2 + T * 0.95) * z * k + d, Math.sin(g) * T * 1.75 * z * k + d]); } return r; };
    pol(ctx, S(1.06, 3), "rgba(14,9,26,0.6)"); let f = S(1.06, 0); pol(ctx, f, a.cor || "#ff8a2b"); ctx.strokeStyle = "#14101f"; ctx.lineWidth = 2; ctx.beginPath(); F.risca(ctx, f); ctx.stroke(); pol(ctx, S(0.84, 0), "#ffe14d");
    ctx.font = T + "px " + FONTE; ctx.textAlign = "center"; ctx.lineWidth = T * 0.24; ctx.strokeStyle = "#14101f"; ctx.strokeText(a.s, 0, T * 0.36); ctx.fillStyle = "#fffaf0"; ctx.fillText(a.s, 0, T * 0.36); if (a.nota) legenda(ctx, a.nota, w * 0.42, T * 0.75, 9, "#fffaf0", "#14101f");
  } else {
    let h = T * 2.1, L = w / 2 + T * 0.8, y = -h - 11, c = T * 0.55, tx = p[0] - bx; ctx.translate(bx, p[1]); ctx.scale(e, e); let f = [[-L + c, y], [L - c, y - 1], [L, y + c], [L, y + h - c], [L - c, y + h], [limite(tx + 9, -L + c + 8, L - c), y + h], [tx + 1, -1], [limite(tx + 1, -L + c, L - c - 8), y + h], [-L + c, y + h], [-L, y + h - c], [-L, y + c]];
    pol(ctx, f.map(function (v) { return [v[0] + 2.2, v[1] + 2.4]; }), "rgba(14,9,26,0.55)"); pol(ctx, f, "#fffaf0"); ctx.strokeStyle = "#14101f"; ctx.lineWidth = 1.7; ctx.beginPath(); F.risca(ctx, f); ctx.stroke(); letreiro(ctx, a.s, 0, y + h * 0.5 + T * 0.36, T, "#14101f"); if (a.nota) legenda(ctx, a.nota, L - 4, y + h - 5, 9, "#ffd23f", "#14101f");
  } ctx.restore();
}
function painel(ctx, W, H) {
  F.cam.x = 0; F.cam.y = 0; let T = -H / 2 + (W < 440 ? 33 : 0); if (estado === "jogo") {
    let f = limite(Math.round(eu.y / FH), 0, N), rf = rival ? limite(Math.round(rival.y / FH), 0, N) : 0, fa = { sala: docs.f, eu: N, rival: rf, chao: solto ? solto.f : 0 }[dono], xa = { sala: docs.x, eu: saidaX() + 112, rival: rival ? rival.x : 0, chao: solto ? solto.x : 0 }[dono], t = { sala: "documentos: " + nomeAndar(docs.f), eu: "fuja pela rua, à direita", rival: "tome do rival: " + nomeAndar(rf), chao: "documentos no chão: " + nomeAndar(fa) }[dono], quente = dono === "eu" || dono === "rival", E = -W / 2 + 12, y = -H / 2 + 12;
    let w = Math.max(legenda(ctx, pontos, E, y, 16, "#ffd23f", "#14101f", "left"), 34); quadro(ctx, E + w + 7, y, 6 + vidas * 14, 28, "#fffaf0"); for (let i = 0; i < vidas; i++) { let x = E + w + 17 + i * 14, g = y + 5; pol(ctx, [[x - 3.4, g], [x + 3.4, g], [x + 2, g + 3.6], [x - 2, g + 3.6]], "#ff6a58"); pol(ctx, [[x - 2, g + 4], [x + 2, g + 4], [x + 4, g + 14], [x, g + 18.4]], "#d8382e"); pol(ctx, [[x - 2, g + 4], [x, g + 18.4], [x - 4, g + 14]], "#8f2230"); }
    legenda(ctx, t, 0, T + 12, 12, quente ? "#ff6a4a" : "#fffaf0", quente ? "#fffaf0" : "#14101f"); legenda(ctx, "você: " + nomeAndar(f), 0, T + 31, 8.5, "#ffd23f", "#14101f");
    if (faixa) { let e = faixa.t < 8 ? faixa.t / 8 : faixa.t > 188 ? (200 - faixa.t) / 12 : 1, m = Math.min(15, 15 * (W - 40) / largura(ctx, faixa.s, 15)); ctx.save(); ctx.translate(0, T + 66); ctx.scale(e, e); legenda(ctx, faixa.s, 0, 0, m, faixa.cor, faixa.cor === "#ffd23f" ? "#14101f" : "#fffaf0"); ctx.restore(); }
    if (rival && rival.modo !== "morto" && dono !== "rival") legenda(ctx, "rival: " + nomeAndar(rf), W < 440 ? W / 2 - 58 : W / 2 - 66, W < 440 ? T + 34 : y + 30, 8.5, "#c22a2f", "#fffaf0");
    if (f !== fa) F.desenhar(ctx, SETA, { x: 0, y: H / 2 - 24, z: 0, esc: 0.7, guinada: 0, arfa: fa > f ? -Math.PI / 2 : Math.PI / 2, rola: tempo * 0.04 }); else if (Math.abs(xa - cam.x) > W * 0.42) { let l = Math.sign(xa - cam.x); F.desenhar(ctx, SETA, { x: l * (W / 2 - 24), y: 0, z: 0, esc: 0.7, guinada: l > 0 ? 0 : Math.PI, rola: tempo * 0.04 }); }
    return;
  }
  if (estado === "fim" && tempo - fimEm < 50) return; let fim = estado === "fim", e = Math.min(1.5, W / 352), toque = matchMedia("(hover: none) and (pointer: coarse)").matches; ctx.save(); ctx.translate(0, -H * 0.12); ctx.scale(e, e);
  quadro(ctx, -164, -52, 328, 124, "#e0762f", 4); quadro(ctx, -156, -45, 312, 62, "#ffd23f", 3); let cabe = function (s, y, tam, cor, max) { letreiro(ctx, s, 0, y, Math.min(tam, tam * max / largura(ctx, s, tam)), cor); };
  cabe(fim ? "Missão encerrada" : "Serviço Arriscado", 2, 40, "#14101f", 288); if (fim) { cabe(pontos + " pontos, fase " + predio, 38, 17, "#fffaf0", 290); cabe("recorde: " + recorde, 53, 10, "#14101f", 290); } else { cabe("pouse no terraço, roube os documentos e fuja pela rua", 32, 11, "#fffaf0", 296); cabe(toque ? "direcional: anda, entra, sobe, abaixa e desce" : "W: portas e escadas   S: abaixa e desce   N: pula   M: atira", 46, 9, "#14101f", 296); }
  if (tempo % 60 < 44) cabe(toque ? "toque para começar" : noCanvas ? "clique para começar" : "N ou clique para começar", 63, 10, "#fffaf0", 290); ctx.restore();
}

// ---- pôr na tela, liso ou em pixels ----
const PIXEL = 1; let miudo = document.createElement("canvas"), tela = newAstrObj();
tela.draw = function (ctx) {
  if (!palco) return; let s = mundo.scale; vista = { l: palco.left / s, r: palco.right / s, t: palco.top / s, b: palco.bottom / s }; let W = vista.r - vista.l, H = vista.b - vista.t, X = (vista.l + vista.r) / 2, V = (vista.t + vista.b) / 2; iluminar();
  if (opcoes.traco === "pixels") { let w = Math.ceil(W / PIXEL), h = Math.ceil(H / PIXEL); if (miudo.width !== w || miudo.height !== h) { miudo.width = w; miudo.height = h; } let g = miudo.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(1 / PIXEL, 0, 0, 1 / PIXEL, w / 2, h / 2); cena(g, W, H); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(miudo, X - w * PIXEL / 2, V - h * PIXEL / 2, w * PIXEL, h * PIXEL); ctx.restore(); }
  else { ctx.save(); ctx.translate(X, V); cena(ctx, W, H); ctx.restore(); }
};
mundo.addChild(tela);

// ---- controles ----
function apertou() { if (estado === "menu" || (estado === "fim" && tempo - fimEm > 60)) { comecar(); antes = { space: true }; } }
mundo.keyAction("w", null, "↑"); mundo.keyAction("a", null, "←"); mundo.keyAction("s", null, "↓"); mundo.keyAction("d", null, "→"); mundo.keyAction("n", apertou, "pula"); mundo.keyAction("m", atirar, "atira");
if (!noCanvas) { ["up", "down", "left", "right"].forEach(function (k) { mundo.keyAction(k, null, ""); }); }

// ---- o ciclo ----
mundo.onEnterFrame = function () {
  if (!palco) return; tempo++; mover();
  lascas = lascas.filter(function (l) { l.vy += 0.08; l.vx *= 0.95; l.x += l.vx; l.y += l.vy; if (l.chao && l.y > l.chao - 1) { l.y = l.chao - 1; l.vy *= -0.35; l.vx *= 0.7; l.g *= 0.6; if (Math.abs(l.vy) < 0.4) { l.vy = 0; l.g = 0; l.arfa += (Math.round(l.arfa / Math.PI) * Math.PI - l.arfa) * 0.3; l.guinada += (Math.round(l.guinada / Math.PI) * Math.PI - l.guinada) * 0.3; } } l.arfa += l.g; l.guinada += l.g; return ++l.t < l.vida; }); avisos = avisos.filter(function (a) { return ++a.t < a.vida; }); fumos = fumos.filter(function (o) { o.x += o.vx; o.y += o.vy; o.vx *= 0.97; o.vy *= 0.97; return ++o.t < o.vida; }); if (faixa && ++faixa.t > 200) faixa = null; agenda = agenda.filter(function (n) { if (tempo < n.em) return true; palco.playSound(n.som); return false; });
  let W = vista.r - vista.l, H = vista.b - vista.t, ax = 0, ay = -40; if (eu && estado !== "menu") { ax = (eu.modo === "moto" ? saidaX() + 150 : eu.x + eu.vx * 20 + eu.lado * 10); ay = eu.y - 42 + limite(eu.vy, 0, 6) * 9; if (eu.modo === "paraquedas") ay = Math.max(eu.y - 58, -110); let f = limite(Math.round(eu.y / FH), 0, N), a = 1e9, b = -1e9; for (let i = Math.max(0, f - 2); i <= Math.min(N, f + 2); i++) { let L = i < N ? lajeDe(i) : [andares[N].e - 12, andares[N].d + 12]; a = Math.min(a, L[0]); b = Math.max(b, L[1]); } if (f === N && eu.x > saidaX() - 200) b = Math.max(b, saidaX() + 215); a += W / 2 - 40; b -= W / 2 - 40; ax = a < b ? limite(ax, a, b) : (a + b) / 2; } ay = Math.min(ay, Y(N) - Math.min(H, 480) * 0.5 + 66); if (H > W) ay += H * 0.1;
  cam.x += (ax - cam.x) * 0.07; cam.y += (ay - cam.y) * (eu && eu.vy > 3 ? 0.16 : 0.09); if (cam.treme > 0) { cam.treme *= 0.86; if (cam.treme < 0.3) cam.treme = 0; cam.x += entre(-1, 1) * cam.treme * 0.4; cam.y += entre(-1, 1) * cam.treme * 0.4; }
};
construir(); palco = createAstrStage(mundo, "center center"); mundo.scale = limite(Math.min(palco.height / VISTA, palco.width / 340), 0.4, 5);
palco.onMousePress = function () { if (estado === "jogo") atirar(); else apertou(); };

// ---- opções ----
function montarOpcoes(lugar) {
  lugar.innerHTML = '<div style="padding:10px 14px;font:14px/1.3 system-ui,sans-serif;display:grid;gap:10px"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" name="som" style="width:18px;height:18px;margin:0">Som</label><label style="display:grid;gap:4px"><span>Traço</span><select name="traco" style="font:inherit;padding:5px 4px;width:100%"><option value="pixels">Pixels</option><option value="liso">Liso</option></select></label></div>';
  lugar.querySelectorAll("[name]").forEach(function (c) { if (c.type === "checkbox") c.checked = opcoes[c.name]; else c.value = opcoes[c.name]; c.addEventListener("input", function () { opcoes[c.name] = c.type === "checkbox" ? c.checked : c.value; guardar(); }); c.addEventListener("change", function () { c.blur(); }); });
}
let encerrar = palco.remove;
if (noCanvas && window.widget && !window.widget._astrVazia) {
  let v = document.getElementById("viewport"), botao = document.createElement("button"); if (exist("Opções")) remove("Opções"); window.appopcoesdojogo = function (id) { montarOpcoes(document.getElementById(id)); };
  botao.type = "button"; botao.textContent = "Opções"; botao.style.cssText = "position:absolute;top:12px;right:12px;z-index:1;padding:9px 16px;font:600 13px system-ui,sans-serif;background:var(--win-bg,#fff);color:var(--text,#1c1c22);border:1px solid var(--win-border,#c9cbd6);border-radius:8px;cursor:pointer";
  ["pointerdown", "mousedown", "touchstart"].forEach(function (t) { botao.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
  botao.addEventListener("click", function () { botao.blur(); if (exist("Opções")) { remove("Opções"); return; } let h = Math.min(170, v.clientHeight - 80); run("Opções", "appopcoesdojogo", {}, 236, h); widget("Opções", 236, h, v.clientWidth - 248, 58); });
  palco._el.appendChild(botao); palco.remove = function () { encerrar(); botao.remove(); if (exist("Opções")) remove("Opções"); };
} else {
  let q = document.createElement("details"); q.style.cssText = "position:" + (palco._el === document.body ? "fixed" : "absolute") + ";top:10px;right:10px;z-index:2;background:#fff;color:#26282b;color-scheme:light";
  q.innerHTML = '<summary style="padding:8px 14px;font:bold 14px system-ui,sans-serif;cursor:pointer">Opções</summary><div></div>'; q.firstChild.addEventListener("click", function () { let s = this; setTimeout(function () { s.blur(); }, 0); });
  montarOpcoes(q.lastChild); palco._el.appendChild(q); palco.remove = function () { encerrar(); q.remove(); };
}

// ---- a letra: TF2 Build, da Valve, a mesma do jogo de Anúbis, reduzida às letras do português. Fica no fim por ser longa ----
(function () {
  let t = atob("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"), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); if (window.FontFace) new FontFace("TF2 Build", b.buffer).load().then(function (f) { document.fonts.add(f); }).catch(function () {});
})();