// GOAT ENGINEER: uma cabra de capacete recolhe as peças perdidas de um prédio em obras, andar por andar. Feito com o Asteroids Engine.
//
// A e D: andar.   W e S: subir e descer escadas.   Espaço: pular (e agarrar a tábua de cima, se ela estiver perto).
// V: troca o visual, entre LCD e pixel art de 8 bits. As cordas levam sozinhas: há as que só sobem e as que só descem.
// Com todas as peças de um andar, desce uma escada do andar seguinte. Os andares prontos continuam lá: dá para voltar.

// ---- para experimentar: movimento (unidades e quadros; 60 quadros = 1 segundo) ----
const ANDA = 2.1, SOBE = 1.8, CORDA = 1.5;      // velocidades a pé, na escada e na corda
const ARRANCA = 0.3, FREIA = 0.2;          // inércia: quanto ela ganha de velocidade por quadro, e quanto perde ao inverter o sentido
const PULO = 5, GRAVIDADE = 0.3;          // força do pulo e peso. Assim ela salta uns 2,5 blocos de altura e 4,5 de distância
const ALCANCE = 34;                       // até que altura, acima dos cascos, ela agarra uma tábua ao pular
const PUXA = 38;                          // quantos quadros ela leva para se puxar até a tábua
const QUEDA_FATAL = 8.6;                  // em blocos: cair mais que isso custa uma vida
// ---- os tambores de tinta, que caem do andar de cima ----
const TAMBOR = { pausa: 260, encurta: 13, minimo: 120, velocidade: 1.35, acelera: 0.05, juntos: 2, desceEscada: 0.8, procura: 0.8, quica: 0.46, quiques: 2 };      // "encurta" e "acelera": quanto mudam a cada andar. "desceEscada": a chance de descer ao passar por uma. "procura": a de rolar na direção dela. "quica": quanto da batida volta; "quiques": quantas vezes, no máximo
const RITMOS = { calmo: 0.7, normal: 1, veloz: 1.3 };      // multiplicam a quantidade e a velocidade dos tambores
const VIDAS = 5, ANDARES = 12, SEMENTE = 0;      // SEMENTE: 0 sorteia um prédio novo a cada partida; outro número repete sempre o mesmo

// ---- os andares desenhados à mão. Tudo em blocos: 40 de largura, 24 de altura (24 é a laje, 4 a tábua mais alta) ----
// tabuas [x0, x1, y] ou, inclinada, [x0, x1, y0, y1] · escadas [x, topo, base] · sobe e desce: cordas [x, topo, base]
// elevadores [x0, x1, topo, base] · moveis: escadas que andam [de x, até x, topo, base] · pecas [x, y]
// bocas: de onde caem os tambores [x, para que lado] · saida: onde desce a escada para o próximo andar
const PLANTAS = [
  { nome: "Canteiro", tabuas: [[2, 19, 19], [22, 38, 19], [6, 34, 14], [1, 14, 9], [17, 24, 9], [27, 39, 9], [8, 32, 4]],
    escadas: [[5, 19, 24], [34, 19, 24], [12, 14, 19], [28, 14, 19], [8, 9, 14], [31, 9, 14], [11, 4, 9], [29, 4, 9]], sobe: [], desce: [], elevadores: [], moveis: [],
    pecas: [[37, 24], [17, 19], [37, 19], [20.5, 17.2], [20, 14], [2, 9], [20.5, 9], [38, 9]], bocas: [[17, 1]], saida: 23 },
  { nome: "Telhados", tabuas: [[1, 13, 20], [13, 20, 20, 18], [20, 27, 18, 20], [27, 39, 20], [1, 10, 13], [10, 16, 13, 15], [16, 24, 15], [24, 30, 15, 13], [30, 39, 13], [4, 16, 9], [18, 22, 11.6], [24, 36, 9], [10, 30, 4]],
    escadas: [[7, 20, 24], [33, 20, 24], [3, 13, 20], [37, 13, 20], [7, 9, 13], [33, 9, 13], [13, 4, 9], [27, 4, 9]], sobe: [], desce: [], elevadores: [], moveis: [],
    pecas: [[20, 24], [20, 18], [1.8, 20], [20, 15], [38, 13], [20, 11.6], [5, 9], [35, 9], [20, 7.8]], bocas: [[16, -1], [24, 1]], saida: 20 },
  { nome: "Varal", tabuas: [[1, 12, 19], [16, 24, 19], [28, 39, 19], [5, 15, 14], [18, 22, 14], [25, 35, 14], [1, 9, 9], [13, 27, 9], [31, 39, 9], [5, 16, 4], [18.5, 21.5, 4], [24, 35, 4]],
    escadas: [[20, 19, 24], [20, 9, 14]], sobe: [[8, 19, 24], [32, 19, 24], [10, 14, 19], [30, 14, 19], [7, 9, 14], [33, 9, 14], [14.5, 4, 9], [25.5, 4, 9]], desce: [[2.5, 9, 19], [37.5, 9, 19], [20, 4, 9]], elevadores: [], moveis: [],
    pecas: [[2, 24], [38, 24], [23, 19], [16.5, 12.3], [23.5, 12.3], [1.6, 9], [38.4, 9], [6, 4], [34, 4]], bocas: [[12, -1], [28, 1]], saida: 32 },
  { nome: "Poço duplo", tabuas: [[1, 12, 19], [17, 23, 19], [28, 39, 19], [3, 12, 14], [18, 22, 14], [28, 37, 14], [1, 12, 9], [17, 23, 9], [28, 39, 9], [5, 12, 4], [17, 23, 4], [28, 35, 4]],
    escadas: [[6, 19, 24], [20, 14, 19], [34, 9, 14]], sobe: [], desce: [[2, 9, 19]], elevadores: [[13, 16, 4, 23.9], [24, 27, 4, 23.9]], moveis: [],
    pecas: [[38, 24], [1.8, 19], [38, 19], [20, 19], [4, 14], [20, 9], [10, 9], [6, 4], [34, 4]], bocas: [[30, -1], [33, 1]], saida: 9 },
  { nome: "Escada solta", tabuas: [[1, 16, 19], [24, 39, 19], [9, 31, 14], [1, 14, 9], [17, 23, 9], [26, 39, 9], [6, 34, 4]],
    escadas: [[36, 19, 24], [12, 14, 19]], sobe: [], desce: [[37.5, 9, 19]], elevadores: [], moveis: [[4, 15, 19, 24], [25, 30, 14, 19], [10, 30, 9, 14], [8, 32, 4, 9]],
    pecas: [[20, 24], [2, 19], [25, 19], [20, 14], [2, 9], [20, 9], [38.4, 9], [15.5, 7.2], [7, 4], [33, 4]], bocas: [[14, -1], [26, 1]], saida: 20 },
  { nome: "Prateleiras", tabuas: [[1, 9, 19], [15, 25, 19], [31, 39, 19], [11, 13.5, 21], [26.5, 29, 21], [11, 14, 16.2], [26, 29, 16.2], [1, 8, 13.5], [16, 24, 13.5], [32, 39, 13.5], [10, 14, 10.5], [26, 30, 10.5], [1, 8, 7.5], [16, 24, 7.5], [32, 39, 7.5], [10, 30, 4]],
    escadas: [[4, 19, 24], [36, 19, 24], [20, 13.5, 19], [22, 4, 7.5], [18, 7.5, 13.5]], sobe: [], desce: [[2, 7.5, 13.5], [38, 7.5, 13.5]], elevadores: [], moveis: [],
    pecas: [[20, 24], [12.2, 21], [27.8, 21], [12.5, 16.2], [27.5, 16.2], [6.5, 13.5], [33.5, 13.5], [20, 7.5], [5, 7.5], [35, 7.5]], bocas: [[13, 1], [27, -1]], saida: 16 }
];

// ---- opções e recorde ----
const CHAVE = "andaime";                  // o primeiro nome do jogo: mantido para não perder o recorde e as opções
const TEMAS = {                           // papel e tinta: o LCD. película: o cenário impresso no vidro
  lcd: { nome: "LCD claro", papel: "#dce0d3", tinta: "#0b0d0c", sombra: "#bcc0b4", pelicula: "#dcb68c" },
  pixel: { nome: "Pixel art", papel: "#000000", tinta: "#ffffff", sombra: "#000000", pelicula: "#1d1d3a", pixel: true }
};
const VOLUMES = { baixo: 1.5, medio: 3, alto: 5 };      // multiplicam o volume de todos os sons
let opcoes = { som: true, volume: "medio", tema: "lcd", fundo: "cor", ritmo: "normal", predio: "projeto" }, recorde = 0;
try { Object.assign(opcoes, JSON.parse(localStorage.getItem(CHAVE + ":ajustes")) || {}); recorde = +localStorage.getItem(CHAVE + ":recorde") || 0; } catch (e) {}
if (!TEMAS[opcoes.tema]) opcoes.tema = "lcd";
if (!RITMOS[opcoes.ritmo]) opcoes.ritmo = "normal";
if (!VOLUMES[opcoes.volume]) opcoes.volume = "medio";
function guardar() { try { localStorage.setItem(CHAVE + ":ajustes", JSON.stringify(opcoes)); localStorage.setItem(CHAVE + ":recorde", recorde); } catch (e) {} }
function T() { return TEMAS[opcoes.tema]; }

// ---- da planta, em blocos, para o andar de verdade, em unidades do mundo ----
const B = 16, W = 640, H = 400;           // um bloco; e o tamanho de um andar
function erguer(P, n) {                   // o andar n fica n * H unidades acima do térreo
  let Y = function (y) { return y * B - n * H; }, corda = function (dir) { return function (c) { return { x: c[0] * B, y0: Y(c[1]), y1: Y(c[2]), dir: dir }; }; };
  let vaivem = function (k, i) { return { vel: 0.9 + (i % 2) * 0.15, fase: i * 0.37 }; };
  let A = { n: n, nome: P.nome, feito: false, abriu: 0, saida: P.saida * B, arte: null,
    tabuas: [[0, 40, 24]].concat(P.tabuas).map(function (t, i) { return { x0: i ? t[0] * B : -12, x1: i ? t[1] * B : W + 12, y0: Y(t[2]), y1: Y(t.length > 3 ? t[3] : t[2]), laje: !i }; }),
    escadas: P.escadas.map(function (e) { return { x: e[0] * B, y0: Y(e[1]), y1: Y(e[2]) }; }),
    cordas: P.sobe.map(corda(-1)).concat(P.desce.map(corda(1))),
    elevadores: P.elevadores.map(function (e, i) { return Object.assign({ x0: e[0] * B, x1: e[1] * B, a: Y(e[2]), b: Y(e[3]) }, vaivem(e, i)); }),
    moveis: P.moveis.map(function (e, i) { return Object.assign({ a: e[0] * B, b: e[1] * B, y0: Y(e[2]), y1: Y(e[3]) }, vaivem(e, i)); }),
    pecas: P.pecas.map(function (p, i) { return { x: p[0] * B, y: Y(p[1]) - 10, tipo: i % 3, pega: false }; }),
    bocas: P.bocas.map(function (b) { return { x: b[0] * B, dir: b[1], abre: 0 }; }) };
  let topo = A.tabuas.filter(function (t) { return !t.laje && t.x0 <= A.saida && t.x1 >= A.saida; }).sort(function (a, b) { return a.y0 - b.y0; })[0];
  if (topo) A.escadaFinal = { x: A.saida, y0: Y(-1), y1: altura(topo, A.saida), final: true };
  return A;
}
function altura(t, x) { return t.y0 + (t.y1 - t.y0) * (x - t.x0) / (t.x1 - t.x0); }      // a superfície da tábua naquele x
function vai(m, t) {                      // elevadores e escadas que andam: vão, esperam um pouco, voltam. Só depende do tempo
  let d = Math.abs(m.b - m.a) / m.vel, c = d + 45, u = (t + m.fase * 2 * c) % (2 * c), k = u < c ? Math.min(1, u / d) : 1 - Math.min(1, (u - c) / d); return m.a + (m.b - m.a) * k;
}

// ---- andares sorteados. O sorteio liga cada nível ao de cima e nunca deixa um vão maior que o pulo ----
function dados(s) { return function () { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const NOMES = ["Vigas", "Vergalhão", "Reboco", "Prumo", "Laje fria", "Contrapeso", "Argamassa", "Escoras", "Cumeeira", "Nível torto", "Hora extra", "Fachada"];
function sortearPlanta(semente) {
  let r = dados(semente), int = function (a, b) { return a + Math.floor(r() * (b - a + 1)); }, um = function (l) { return l[Math.floor(r() * l.length)]; };
  let P = { nome: NOMES[Math.floor(r() * NOMES.length)], tabuas: [], escadas: [], sobe: [], desce: [], elevadores: [], moveis: [], pecas: [], bocas: [] };
  let niveis = [[[0, 40, 24]]], sobre = function (nv, x, folga) { let t = nv.find(function (s) { return x >= s[0] + folga && x <= s[1] - folga; }); return t ? t[2] + ((t.length > 3 ? t[3] : t[2]) - t[2]) * (x - t[0]) / (t[1] - t[0]) : null; };
  [19, 14, 9, 4].forEach(function (y) {   // as tábuas de cada nível, com vãos de 2,5 ou 3 blocos. Metade das vezes, espelhadas
    let nv = [], x = int(1, 4), fim = 39;
    if (r() < 0.5) {
      while (x < 16) { let c = int(5, 10), e = Math.min(x + c, 20); if (e >= 13) e = um([20, 18.5]); nv.push([x, e, y]); x = e + um([2.5, 3]); }
      nv = nv.concat(nv.slice().reverse().map(function (s) { return [40 - s[1], 40 - s[0], y]; })); let i = nv.findIndex(function (s) { return s[1] === 20; }); if (i >= 0) { nv[i][1] = nv[i + 1][1]; nv.splice(i + 1, 1); }
    } else while (x < 34) { let e = Math.min(x + int(6, 13), fim); if (fim - e < 5) e = fim - int(0, 3); nv.push([x, e, y]); x = e + um([2.5, 3]); }
    if (y !== 4 && r() < 0.45) [0, nv.length - 1].forEach(function (i, k) { let s = nv[i]; if (s.length < 4 && s[1] - s[0] >= 7) nv[i] = k ? [s[0], s[1], y, y - 1] : [s[0], s[1], y - 1, y]; });      // as pontas sobem um pouco
    niveis.push(nv); P.tabuas = P.tabuas.concat(nv);
  });
  let antes = [];
  for (let i = 1; i < 5; i++) {           // as ligações entre um nível e o seguinte
    let baixo = niveis[i - 1], cima = niveis[i], xs = [];
    for (let folga of [1.2, 0.8, 0.4]) { if (xs.length) break; for (let x = 2; x <= 38; x++) if (sobre(baixo, x, folga) !== null && sobre(cima, x, folga) !== null && antes.every(function (u) { return Math.abs(u - x) >= folga * 2.5; })) xs.push(x); }      // sem lugar? aperta as exigências
    let feitas = [], plano = function (nv) { return nv.every(function (s) { return s.length < 4; }); };
    for (let k = 0; k < 3 && xs.length; k++) {
      let x = um(xs), y0 = sobre(cima, x, 0), y1 = sobre(baixo, x, 0), q = r(); xs = xs.filter(function (v) { return Math.abs(v - x) >= 8; });
      if (k === 0) P.escadas.push([x, y0, y1]);
      else if (k === 1 && q < 0.3 && plano(baixo) && plano(cima)) { let a = Math.max(3, x - int(3, 6)), b = Math.min(37, x + int(3, 6)); if (feitas.every(function (u) { return u < a - 2 || u > b + 2; })) P.moveis.push([a, b, y0, y1]); else P.sobe.push([x, y0, y1]); }
      else if (q < 0.6) P.sobe.push([x, y0, y1]); else if (q < 0.8 || k === 2) P.desce.push([x, y0, y1]); else P.escadas.push([x, y0, y1]);
      feitas.push(x);
    }
    let vao = cima.slice(1).map(function (s, j) { return [cima[j][1], s[0]]; }).filter(function (v) { return v[1] - v[0] >= 3 && sobre(baixo, (v[0] + v[1]) / 2, 1) !== null; });
    if (vao.length && r() < 0.4 && plano(baixo)) { let v = um(vao); P.elevadores.push([v[0] + 0.3, v[1] - 0.3, cima[0].length > 3 ? cima[0][3] : cima[0][2], sobre(baixo, (v[0] + v[1]) / 2, 0) - 0.1]); }
    else if (i > 1 && r() < 0.6) { let x = int(4, 34), y = niveis[i - 1][0].length > 3 ? niveis[i - 1][0][3] : niveis[i - 1][0][2]; if (feitas.every(function (u) { return u < x - 2 || u > x + 5; }) && P.moveis.every(function (m) { return m[3] !== y || m[1] < x - 2 || m[0] > x + 5; }) && sobre(baixo, x + 1.5, 0.5) !== null) { P.tabuas.push([x, x + 3, y - 2.7]); P.pecas.push([x + 1.5, y - 2.7]); } }
    antes = feitas;
  }
  let lugares = []; niveis.forEach(function (nv) { nv.forEach(function (s) { for (let x = Math.max(2, Math.ceil(s[0] + 1)); x <= Math.min(38, s[1] - 1); x += 2) lugares.push([x, sobre([s], x, 0)]); }); nv.slice(1).forEach(function (s, j) { lugares.push([(nv[j][1] + s[0]) / 2, Math.max(nv[j].length > 3 ? nv[j][3] : nv[j][2], s[2]) - 1.7]); }); });
  let topo = niveis[4], pontos = lugares.filter(function (l) { return l[1] === 4; }).map(function (l) { return l[0]; }); P.saida = um(pontos.filter(function (x) { return x > 4 && x < 36; }));
  let quantas = int(8, 10); for (let k = 0; k < 400 && P.pecas.length < quantas; k++) { let l = um(lugares); if (P.pecas.every(function (p) { return Math.hypot(p[0] - l[0], (p[1] - l[1]) * 1.6) > 6; }) && P.escadas.every(function (e) { return Math.abs(e[0] - l[0]) > 1; })) P.pecas.push(l); }
  for (let k = 0; k < 60 && P.bocas.length < 2; k++) { let x = um(pontos); if (Math.abs(x - P.saida) > 4 && P.bocas.every(function (b) { return Math.abs(b[0] - x) > 6; })) P.bocas.push([x, x < 20 ? 1 : -1]); }
  if (!P.bocas.length) P.bocas.push([P.saida > 20 ? topo[0][0] + 1 : topo[topo.length - 1][1] - 1, 1]);
  return P;
}
const TERRACO = { nome: "Terraço", tabuas: [], escadas: [], sobe: [], desce: [], elevadores: [], moveis: [], pecas: [], bocas: [], saida: -9 };
let predio = [];
function construir() {
  let s = SEMENTE || Math.floor(Math.random() * 1e9); predio = [];
  for (let n = 0; n < ANDARES; n++) predio.push(erguer(opcoes.predio === "projeto" && n < PLANTAS.length ? PLANTAS[n] : sortearPlanta(s + n * 7919), n));
  predio.push(erguer(TERRACO, ANDARES));
}

// ---- o estado ----
let mundo = newAstrObj(), palco = null; mundo.materialState = "gaseous";
let estado = "menu", tempo = 0, desde = 0;      // estados: menu, jogo, morto, fim, vitoria
let eu = null, atual = 0, pontos = 0, vidas = VIDAS, bonus = 0, tambores = [], cacos = [], avisos = [], proximo = 0, pedido = 0;
let cam = { y: 0, de: 0, para: 0, t: 99 };      // a câmera: parada no andar; só anda quando ele muda
const noCanvas = !!document.getElementById("viewport"), noDedo = matchMedia("(hover: none) and (pointer: coarse)").matches;
function mudar(novo) { estado = novo; desde = tempo; }
function nascer(x, y) { return { x: x, y: y, vx: 0, vy: 0, lado: 1, modo: "chao", em: null, topo: y, pulou: false, solta: 0, evita: null, fase: 0, t: 0, gx: 0, gy: 0 }; }      // y: onde estão os cascos
function comecar() {
  if (estado !== "menu") construir();
  predio.forEach(function (A) { A.arte = null; }); pontos = 0; vidas = VIDAS; atual = 0; tambores = []; cacos = []; avisos = []; entrada = { x: 40, y: 24 * B }; eu = nascer(entrada.x, entrada.y);
  bonus = 1500; proximo = tempo + 150; mudar("jogo"); enquadrar(); tocar("comeca");
}
let entrada = { x: 40, y: 24 * B };       // onde ela renasce
function enquadrar() { cam.de = cam.y; cam.para = -atual * H; cam.t = 0; }

// ---- a cabra. passo() só depende do que recebe: serve ao jogo e ao verificador de andares ----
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
    let q = s - h.topo; h.y = s; h.modo = "chao"; h.em = el ? p : null; h.topo = s; h.v = h.vx; h.vx = h.vy = 0; return q > QUEDA_FATAL * B ? "quebrou" : "pousou";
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

// ---- os tambores ----
function soltarTambor(A) {
  let b = A.bocas[Math.floor(Math.random() * A.bocas.length)]; b.abre = tempo + 70; proximo = tempo + Math.max(TAMBOR.minimo, TAMBOR.pausa - A.n * TAMBOR.encurta) * (0.6 + Math.random() * 0.9) / RITMOS[opcoes.ritmo];
  tambores.push({ x: b.x, y: 18 - A.n * H, vx: 0, vy: 0, dir: Math.random() < 0.75 ? b.dir : -b.dir, modo: "espera", ate: tempo + 50, em: null, ang: 0, n: A.n, visto: null }); tocar("boca");
}
function rolar(b) {
  let A = predio[b.n], v = (TAMBOR.velocidade + A.n * TAMBOR.acelera) * Math.sqrt(RITMOS[opcoes.ritmo]);
  if (b.modo === "espera") { if (tempo >= b.ate) b.modo = "ar"; return true; }
  if (b.modo === "escada") { let y = b.y; b.x = escadaX(b.em, tempo); b.y += 1.3; b.ang += 0.12; if (Math.floor(y / 19) !== Math.floor(b.y / 19)) tocar("degrauLata"); if (b.y >= b.em.y1) { b.y = b.em.y1; b.modo = "chao"; b.visto = null; b.dir = Math.random() < 0.5 ? 1 : -1; } return true; }
  if (b.modo === "ar") {
    let y = b.y; b.vy = Math.min(6, b.vy + 0.25); b.y += b.vy; b.x += b.vx; b.ang += b.vx / 9;
    for (let p of A.tabuas) if (b.x >= p.x0 && b.x <= p.x1) { let s = altura(p, b.x); if (y > s + 2 || b.y < s || b.vy < 0) continue;
      b.y = s; tocar("lata", b.vy); if (!b.batidas) {                   // ao pousar, costuma rolar para onde há uma escada que desce daquela tábua
        let e = A.escadas.concat(A.moveis).filter(function (e) { let x = escadaX(e, tempo); return Math.abs(e.y0 - s) < 5 && x > p.x0 && x < p.x1; })[0];
        if (e && Math.random() < TAMBOR.procura) b.dir = escadaX(e, tempo) > b.x ? 1 : -1; else if (Math.random() < 0.3) b.dir *= -1;
      }
      if (b.vy > 1.3 && (b.batidas || 0) < TAMBOR.quiques) { b.batidas = (b.batidas || 0) + 1; b.vy *= -TAMBOR.quica; b.vx = b.dir * v * 0.75; } else { b.modo = "chao"; b.vy = 0; }
      break;
    }
  } else {
    let p = A.tabuas.find(function (p) { return b.x >= p.x0 - 1 && b.x <= p.x1 + 1 && Math.abs(altura(p, b.x) - b.y) < 6; });
    if (!p) { b.modo = "ar"; b.vx = b.dir * 1.1; b.vy = 0; b.batidas = 0; return true; }
    b.y = altura(p, b.x); let ladeira = (p.y1 - p.y0) / (p.x1 - p.x0); if (Math.abs(ladeira) > 0.05) b.dir = Math.sign(ladeira);      // na rampa, rola para baixo
    b.x += b.dir * v * (Math.abs(ladeira) > 0.05 ? 1.2 : 1); b.ang += b.dir * v / 9;
    for (let e of A.escadas.concat(A.moveis)) if (Math.abs(escadaX(e, tempo) - b.x) < v + 0.6 && e !== b.visto && Math.abs(e.y0 - b.y) < 5) { b.visto = e; if (Math.random() < TAMBOR.desceEscada) { b.modo = "escada"; b.em = e; tocar("lata", 2); } }
  }
  return b.y < 24 * B + 200 - b.n * H;      // sem paredes: quem passa da borda cai no abismo e some no meio do andar de baixo
}
function estourar(x, y) { for (let i = 0; i < 9; i++) cacos.push({ x: x, y: y, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3.5, t: 0 }); tocar("quebra"); }
function dizer(x, y, texto) { avisos.push({ x: x, y: y, texto: texto, t: 0 }); }

// ---- as regras, um passo por quadro ----
function perder(vx) {
  vidas--; mudar("morto"); eu.modo = "tomba"; eu.em = null; eu.vx = vx || -eu.lado * 1.2; eu.vy = -3.4; eu.gira = eu.vx * 0.09; eu.ang = 0; eu.fura = null; eu.parada = 0; tambores.forEach(function (b) { if (b.modo !== "espera") estourar(b.x, b.y - 9); }); tambores = []; tocar("morre");
}
function noAbismo(o) { return o.x < -14 || o.x > W + 14 ? o.y - (24 * B - atual * H) : -1; }      // fora do prédio: quanto já passou da laje do andar
function tombar(h) {                       // atingida, ela cai de tábua em tábua: bate, quica, atravessa e continua, até a laje
  if (h.parada) { h.parada++; let alvo = Math.round((h.ang - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2; h.ang += (alvo - h.ang) * 0.2; return; }
  let antes = h.y; h.vy = Math.min(5.5, h.vy + 0.24); h.y += h.vy; h.x += h.vx; h.ang += h.gira; if (noAbismo(h) > 200) { h.sumiu = true; h.parada = 25; return; }
  if (h.vy <= 0) return;
  for (let A of predio.slice(Math.max(0, atual - 1), atual + 1)) for (let p of A.tabuas) {
    if (p === h.fura || h.x < p.x0 - 4 || h.x > p.x1 + 4) continue; let s = altura(p, Math.max(p.x0, Math.min(p.x1, h.x))); if (antes > s + 2 || h.y < s) continue;
    h.y = s; tocar("baque", h.vy); for (let i = 0; i < 4; i++) cacos.push({ x: h.x, y: s - 2, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 1.8, t: 14 });
    if (p.laje) { if (h.vy > 2.2) { h.vy *= -0.38; h.vx *= 0.6; h.gira *= 0.7; } else { h.parada = 1; h.vx = h.vy = 0; } }
    else { h.fura = p; h.vy = -Math.min(2.9, h.vy * 0.62); h.vx = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.9); h.gira = h.vx * 0.13; }
    return;
  }
}
function jogar() {
  let fundo = noAbismo(eu);
  if (fundo > 4) {                        // caiu para fora: não há mais o que fazer. Some no meio do andar de baixo
    if (!eu.caindo) { eu.caindo = true; eu.modo = "ar"; eu.pulou = false; tocar("abismo"); } eu.vy = Math.min(7, eu.vy + GRAVIDADE); eu.y += eu.vy; eu.x += eu.vx * 0.5;
    if (fundo > 200) { perder(); eu.sumiu = true; eu.parada = 25; } return;
  }
  let k = mundo.keyMatrix, A = predio[atual]; pedido = Math.max(0, pedido - 1);
  let r = passo(eu, { x: (k.d || k.right ? 1 : 0) - (k.a || k.left ? 1 : 0), y: (k.s || k.down ? 1 : 0) - (k.w || k.up ? 1 : 0), pula: pedido > 0 }, tempo, predio.slice(Math.max(0, atual - 1), atual + 2));
  if (r === "pulo") pedido = 0;
  if (r === "quebrou") { perder(); return; }
  if (eu.freia === 1) { eu.freia = 2; tocar("freia"); }
  if (r === "pousou") { eu.pouso = 11; tocar("casco"); }
  if (eu.modo === "escada" && Math.floor(eu.y / 9.5) !== eu.degrau) { eu.degrau = Math.floor(eu.y / 9.5); tocar("degrau"); }
  if (r && r !== "pousou") tocar(r);
  if (eu.modo === "chao" && Math.floor(eu.fase / Math.PI) !== eu.pe) { eu.pe = Math.floor(eu.fase / Math.PI); if (eu.fase) tocar("casco"); }
  let local = eu.y + atual * H;           // mudou de andar?
  if (local < -4 && atual < ANDARES) trocarAndar(1); else if (local > H - 6 && atual > 0) trocarAndar(-1);
  A = predio[atual];
  A.pecas.forEach(function (p) {
    if (p.pega || Math.abs(p.x - eu.x) > 14 || Math.abs(p.y - (eu.y - 15)) > 22) return;
    p.pega = true; pontos += 100; let n = A.pecas.filter(function (q) { return q.pega; }).length; tocar("peca", n); if (n === A.pecas.length) terminar(A);
  });
  if (!A.feito) {
    if (bonus && tempo % 6 === 0) bonus -= 1;
    if (tempo >= proximo && A.bocas.length && tambores.length < TAMBOR.juntos + Math.floor(A.n / 3)) soltarTambor(A);
  }
  for (let b of tambores) {
    if (b.modo === "espera") continue; let dx = Math.abs(b.x - eu.x), dy = (b.y - 9) - (eu.y - 15);
    if (dx < 13 && Math.abs(dy) < 20) { perder(Math.sign(eu.x - b.x || b.dir) * 1.5); return; }
    if (!b.pulado && dx < 5 && dy > 0 && dy < 60 && eu.modo === "ar") { b.pulado = true; pontos += 50; dizer(b.x, eu.y - 40, "+50"); }
  }
}
function trocarAndar(d) {
  atual += d; tambores = []; enquadrar(); proximo = tempo + 150; entrada = { x: predio[atual - (d > 0 ? 1 : 0)].saida, y: (d > 0 ? 24 : 4) * B - atual * H };
  if (d < 0) entrada.y = predio[atual].escadaFinal.y1;
  if (!predio[atual].feito) bonus = 1500;
  if (atual === ANDARES) { pontos += 2000; if (pontos > recorde) recorde = pontos; guardar(); mudar("vitoria"); tocar("vitoria"); }
}
function terminar(A) {
  A.feito = true; A.abriu = tempo; pontos += bonus; dizer(eu.x, eu.y - 44, "BÔNUS " + bonus); tambores.forEach(function (b) { estourar(b.x, b.y - 9); }); tambores = []; tocar("completo");
}

// ---- sons ----
let agenda = [];
function nota(q, som) { som.volume = Math.min(som.wave === "square" ? 0.3 : 0.6, som.volume * VOLUMES[opcoes.volume]); agenda.push({ em: tempo + q, som: som }); }
function bip(q, f, d, v) { nota(q, { wave: "square", from: f, to: f, time: d, volume: v }); }
const ESCALA = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175];
const SONS = {
  comeca: function () { bip(0, 330, 0.07, 0.03); bip(7, 494, 0.07, 0.03); bip(14, 659, 0.12, 0.03); },
  casco: function () { nota(0, { wave: "noise", from: 1900, to: 900, time: 0.02, volume: 0.035 }); },
  pulo: function () { nota(0, { wave: "square", from: 210, to: 620, time: 0.16, volume: 0.05 }); nota(0, { wave: "triangle", from: 210, to: 620, time: 0.18, volume: 0.12 }); },
  agarra: function () { bip(0, 247, 0.03, 0.025); bip(4, 330, 0.04, 0.025); },
  corda: function () { nota(0, { wave: "noise", from: 700, to: 1500, time: 0.1, volume: 0.05 }); },
  peca: function (n) { let f = ESCALA[Math.min(n, 12) - 1]; bip(0, f, 0.05, 0.034); bip(4, f * 1.5, 0.08, 0.03); },
  completo: function () { [392, 494, 440, 587, 523, 784].forEach(function (f, i) { bip(8 + i * 8, f, 0.09, 0.032); }); },
  boca: function () { bip(0, 147, 0.04, 0.03); bip(12, 147, 0.04, 0.03); },
  freia: function () { nota(0, { wave: "noise", from: 2400, to: 1200, time: 0.09, volume: 0.05 }); },
  abismo: function () { nota(0, { wave: "triangle", from: 900, to: 110, time: 0.85, volume: 0.09 }); },
  degrauLata: function () { nota(0, { wave: "noise", from: 600, to: 150, time: 0.04, volume: 0.05 }); },
  degrau: function () { bip(0, 165, 0.015, 0.014); },
  lata: function (f) { let k = Math.min(1, f / 6); nota(0, { wave: "noise", from: 500 + k * 500, to: 80, time: 0.05 + k * 0.08, volume: 0.05 + k * 0.13 }); nota(0, { wave: "triangle", from: 150 + k * 60, to: 70, time: 0.09 + k * 0.1, volume: 0.06 + k * 0.12 }); if (k > 0.35) nota(1, { wave: "square", from: 620, to: 540, time: 0.07, volume: 0.012 * k }); },      // f: a força da batida
  baque: function (f) { let k = Math.min(1, f / 5); nota(0, { wave: "noise", from: 380, to: 60, time: 0.12, volume: 0.08 + k * 0.1 }); nota(0, { wave: "square", from: 230 - k * 60, to: 90, time: 0.1, volume: 0.03 }); },
  quebra: function () { nota(0, { wave: "noise", from: 1500, to: 200, time: 0.12, volume: 0.06 }); },
  morre: function () { bip(0, 740, 0.04, 0.034); bip(3, 494, 0.05, 0.034); bip(8, 330, 0.08, 0.03); },
  fim: function () { [294, 247, 220, 147].forEach(function (f, i) { bip(i * 14, f, 0.16, 0.034); }); },
  vitoria: function () { [523, 659, 784, 698, 880, 784, 1047].forEach(function (f, i) { bip(i * 10, f, 0.11, 0.032); }); }
};
function tocar(n, a) { if (opcoes.som) SONS[n](a); }

// ---- desenhos: os mesmos objetos em dois visuais. No LCD, vetores de uma tinta só; em pixel art, blocos de 2 x 2 unidades ----
const CORES = { tabua: "#e0702c", laje: "#7a6fb0", escada: "#f0d878", sobe: "#58d878", desce: "#f878b0", elevador: "#58c8f0", ouro: "#f8d030", tambor: "#e04048" };      // poucas cores chapadas, como nos micros de 8 bits
let recorte = null;                       // a cor dos detalhes vazados; null: não desenha (é a passada da sombra)
function pinta(c, cor) { c.fillStyle = c.strokeStyle = cor; }
function ret(c, x, y, w, h) { c.fillRect(x, y, w, h); }
function forma(c, p) { c.beginPath(); p.forEach(function (q) { c.lineTo(q[0], q[1]); }); c.closePath(); c.fill(); }
function oval(c, x, y, rx, ry, g) { c.beginPath(); c.ellipse(x, y, rx, ry, g || 0, 0, 7); c.fill(); }
function traco(c, l, p) { c.lineWidth = l; c.beginPath(); p.forEach(function (q) { c.lineTo(q[0], q[1]); }); c.stroke(); }
function vaza(c, desenho) { if (!recorte) return; c.save(); pinta(c, recorte); desenho(); c.restore(); }
function texto(c, t, x, y, tam, alinha) { c.font = (T().pixel ? "bold " + tam + "px 'Courier New', ui-monospace, monospace" : "800 " + tam + "px 'Arial Narrow', 'Roboto Condensed', system-ui, sans-serif"); c.textAlign = alinha || "center"; c.fillText(t, x, y); }
function px(c, x, y, w, h, cor) { c.fillStyle = cor; let a = Math.round(x / 2) * 2, b = Math.round(y / 2) * 2; c.fillRect(a, b, Math.max(2, Math.round(w / 2) * 2), Math.max(2, Math.round(h / 2) * 2)); }

// ---- sprites da versão em pixels: uma letra por cor ----
const LETRAS = { R: "#e04048", Y: "#f8d030", A: "#58c8f0", T: "#f0f0f0" };
const PIXEL = {
  tambor: ["..RRRRR..", ".RRRRRRR.", "RRR...RRR", "RR.....RR", "RR.RRR.RR", "RR.....RR", "RRR...RRR", ".RRRRRRR.", "..RRRRR.."],
  porca: ["..YYYY..", ".YYYYYY.", "YYY..YYY", "YY....YY", "YY....YY", "YYY..YYY", ".YYYYYY.", "..YYYY.."],
  chave: ["AA....AA", "AA....AA", "AAA..AAA", ".AAAAAA.", "...AA...", "...AA...", "...AA...", "...AA..."],
  tijolo: ["........", "TTTTTTTT", "T.TT.TTT", "T.TT.TTT", "TTTTTTTT", "TTTTTTTT", "........", "........"]
};
let figuras = {};
function figura(nome, espelho, giro) {    // monta o sprite uma vez e guarda
  let id = nome + (espelho ? "-" : "+") + (giro || 0); if (figuras[id]) return figuras[id];
  let l = PIXEL[nome], f = document.createElement("canvas"), g = document.createElement("canvas"); g.width = l[0].length; g.height = l.length; let c = g.getContext("2d");
  l.forEach(function (s, y) { for (let x = 0; x < s.length; x++) if (LETRAS[s[x]]) { c.fillStyle = LETRAS[s[x]]; c.fillRect(espelho ? s.length - 1 - x : x, y, 1, 1); } });
  if (!giro) return figuras[id] = g;
  f.width = g.width; f.height = g.height; c = f.getContext("2d"); c.translate(f.width / 2, f.height / 2); c.rotate(giro * Math.PI / 2); c.drawImage(g, -g.width / 2, -g.height / 2); return figuras[id] = f;
}
function carimbo(ctx, f, x, y) {          // (x, y): o meio da base. Com um contorno escuro, para separar do fundo
  let w = f.width * 2, h = f.height * 2, a = Math.round((x - w / 2) / 2) * 2, b = Math.round((y - h) / 2) * 2; ctx.imageSmoothingEnabled = false; ctx.drawImage(f, a, b, w, h);
}

// ---- as peças do cenário que não se mexem ----
function tabua(c, p) {
  let n = p.x1 - p.x0, g = (p.y1 - p.y0) / n;
  if (T().pixel) {
    if (p.laje) { px(c, -12, p.y0, W + 24, 16, CORES.laje); return; }
    for (let x = 0; x < n; x += 8) { let y = p.y0 + g * (x + 4), w = Math.min(8, n - x); px(c, p.x0 + x, y, w, 8, CORES.tabua); if (x % 32 === 24) px(c, p.x0 + x + 6, y, 2, 8, T().papel); if (x % 32 === 8) px(c, p.x0 + x, y + 4, 6, 2, T().papel); }      // degraus de 4 pixels nas rampas
    return;
  }
  if (p.laje) { ret(c, -12, p.y0, W + 24, 16); return; }
  c.save(); c.translate(p.x0, p.y0); c.rotate(Math.atan(g)); let d = Math.hypot(n, p.y1 - p.y0); ret(c, 0, 0, d, 8.5);
  vaza(c, function () { for (let x = 46; x < d - 14; x += 46) ret(c, x, 0, 1.6, 8.5); for (let x = 6, k = 0; x < d - 14; x += 23, k++) ret(c, x + 3, k % 2 ? 3 : 5, 11, 1.3); }); c.restore();      // emendas e veios da madeira
}
function escada(c, x, y0, y1, rodas) {
  let topo = y0 - 14;
  if (T().pixel) { for (let y = y0 - 8; y < y1 - 2; y += 9.5) px(c, x - 8, y, 16, 4, CORES.escada); [-12, 8].forEach(function (d) { px(c, x + d, topo, 4, y1 - topo, CORES.escada); }); }
  else { [-9, 9].forEach(function (d) { vaza(c, function () { ret(c, x + d - 3, topo, 6, y1 - topo); }); ret(c, x + d - 1.6, topo, 3.2, y1 - topo); }); for (let y = y0 - 7; y < y1 - 2; y += 9.5) ret(c, x - 9, y, 18, 2.6); }
  if (rodas) [[-9, topo], [9, topo], [-9, y1 - 3], [9, y1 - 3]].forEach(function (r) { if (T().pixel) px(c, x + r[0] - 3, r[1] - 2, 6, 6, CORES.ouro); else { oval(c, x + r[0], r[1], 4.4, 4.4); vaza(c, function () { oval(c, x + r[0], r[1], 1.7, 1.7); }); } });
}
function peliculaDoAndar(c, A) {          // o andaime e o canteiro ao fundo: sorteados, mas sempre iguais no mesmo andar
  if (T().pixel && A.n < ANDARES) { [-10, 646].forEach(function (x) { ret(c, x, 0, 4, 384); }); return; }      // em 8 bits, o fundo é preto e pronto
  let r = dados(A.n * 97 + 5), y0 = 0, terraco = A.n === ANDARES;
  if (!terraco) {
    [-6, 154, 320, 486, 646].forEach(function (x) { ret(c, x - 2.5, y0, 5, 384); [60, 200, 330].forEach(function (y) { ret(c, x - 5, y, 10, 7); }); });
    [70, 210].forEach(function (y) { ret(c, -6, y, 652, 3); });
    for (let k = 0; k < 4; k++) { let x = [-6, 154, 320, 486][k], e = r() < 0.5, y = r() < 0.5 ? 72 : 212; traco(c, 3, [[x, e ? y : y + 138], [x + 163, e ? y + 138 : y]]); }
    let vagas = [70, 236, 402, 566].sort(function () { return r() - 0.5; });
    let x = vagas[0]; ret(c, x - 34, 370, 62, 14); ret(c, x - 26, 356, 44, 12); ret(c, x - 16, 343, 24, 11);                         // tijolos
    x = vagas[1]; oval(c, x, 352, 22, 17, -0.5); ret(c, x - 3, 360, 6, 24); traco(c, 4, [[x - 16, 384], [x, 362], [x + 16, 384]]);      // betoneira
    x = vagas[2]; ret(c, x - 1, 0, 2, 34); forma(c, [[x - 13, 46], [x - 5, 34], [x + 5, 34], [x + 13, 46]]); oval(c, x, 47, 5, 4);         // luminária
    x = vagas[3]; for (let k = 0; k < 3; k++) { c.beginPath(); c.roundRect(x - 26 + (k % 2) * 5, 371 - k * 12, 46, 11, 5); c.fill(); }      // sacos de cimento
  } else { for (let x = 8; x < W; x += 52) ret(c, x, 352, 4, 32); ret(c, 8, 352, 628, 3); ret(c, 8, 366, 628, 2); }
  ret(c, 686, y0, 4, 400); ret(c, 726, y0, 4, 400); for (let y = 0; y < 400; y += 40) { ret(c, 686, y, 44, 3); traco(c, 3, [[688, y + ((y / 40) % 2 ? 40 : 0)], [728, y + ((y / 40) % 2 ? 0 : 40)]]); }      // a torre da grua, do chão ao topo
}
const ARTE = { x: -60, w: 820 };          // a parte de cada andar que fica guardada como imagem
function arteDoAndar(A) {
  let k = T().pixel ? 0.5 : Math.min(2.4, Math.max(1, mundo.scale * (window.devicePixelRatio || 1))), id = opcoes.tema + k + opcoes.fundo; if (A.arte && A.arteId === id) return A.arte;
  let nova = function () { let f = document.createElement("canvas"); f.width = Math.round(ARTE.w * k); f.height = Math.round(H * k); let c = f.getContext("2d"); c.setTransform(k, 0, 0, k, -ARTE.x * k, 0); c.imageSmoothingEnabled = false; return c; };
  let c = nova(), tinta = nova(), dy = A.n * H; pinta(c, T().pelicula); peliculaDoAndar(c, A); pinta(tinta, T().tinta); recorte = T().papel;
  A.escadas.forEach(function (e) { escada(tinta, e.x, e.y0 + dy, e.y1 + dy); });
  A.tabuas.forEach(function (p) { tabua(tinta, { x0: p.x0, x1: p.x1, y0: p.y0 + dy, y1: p.y1 + dy, laje: p.laje }); });
  A.escadas.forEach(function (e) { if (!T().pixel) { let y = e.y0 + dy; ret(tinta, e.x - 10.6, y - 14, 3.2, 14); ret(tinta, e.x + 7.4, y - 14, 3.2, 14); } });
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (!T().pixel) {                       // a sombra da tinta no fundo do visor; com fundo transparente, um contorno claro
    let s = tinta.canvas, h = nova(), solto = opcoes.fundo === "vazio"; h.setTransform(1, 0, 0, 1, 0, 0);
    (solto ? [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]] : [[1.8, 2.6]]).forEach(function (d) { h.drawImage(s, d[0] * k, d[1] * k); }); h.globalCompositeOperation = "source-in"; h.fillStyle = solto ? T().papel : T().sombra; h.fillRect(0, 0, s.width, s.height); c.drawImage(h.canvas, 0, 0);
  }
  c.drawImage(tinta.canvas, 0, 0); A.arte = c.canvas; A.arteId = id; return A.arte;
}

// ---- o que se mexe ----
function corda(c, k) {                    // as setas correm no sentido em que ela leva
  let anda = (tempo * CORDA * 0.6 * k.dir % 20 + 20) % 20;
  if (T().pixel) { let cor = k.dir < 0 ? CORES.sobe : CORES.desce; for (let y = k.y0 + 4; y < k.y1; y += 4) px(c, k.x - 1 + (((y - k.y0) / 4 | 0) % 2 ? 2 : -2), y, 2, 4, cor); for (let y = k.y0 + anda; y < k.y1 - 6; y += 20) for (let i = 0; i < 3; i++) px(c, k.x - 6 + i * 2, y + (k.dir < 0 ? 4 - i * 2 : i * 2), 14 - i * 4, 2, cor); px(c, k.x - 5, k.y0 - 2, 10, 6, CORES.ouro); return; }
  traco(c, 2, [[k.x, k.y0], [k.x, k.y1 - 2]]); oval(c, k.x, k.y0 + 1, 5, 5); vaza(c, function () { oval(c, k.x, k.y0 + 1, 2, 2); });
  for (let y = k.y0 + 6 + anda; y < k.y1 - 6; y += 20) { let s = k.dir * 5; forma(c, [[k.x - 6, y], [k.x, y + s], [k.x + 6, y], [k.x + 6, y + s * 0.5], [k.x, y + s * 1.6], [k.x - 6, y + s * 0.5]]); }
}
function elevador(c, e) {
  let y = vai(e, tempo), n = e.x1 - e.x0;
  if (T().pixel) { px(c, e.x0, y, n, 10, CORES.elevador); px(c, e.x0 + n * 0.28, y + 4, n * 0.44, 2, T().papel); return; }
  ret(c, e.x0, y, n, 11); vaza(c, function () { ret(c, e.x0 + n * 0.25, y + 4.4, n * 0.5, 2.4); });
}
const DESENHO_PECA = [
  function (c) { forma(c, [0, 1, 2, 3, 4, 5].map(function (i) { return [Math.cos(i * 1.0472) * 9.5, Math.sin(i * 1.0472) * 9.5]; })); vaza(c, function () { oval(c, 0, 0, 4, 4); }); },      // porca
  function (c) { c.rotate(0.6); ret(c, -2.2, -5, 4.4, 14); oval(c, 0, -6, 6, 6); vaza(c, function () { ret(c, -2, -13, 4, 8); oval(c, 0, 7, 1.2, 1.2); }); },                              // chave
  function (c) { ret(c, -10, -6, 20, 12); vaza(c, function () { [-5.5, 0, 5.5].forEach(function (x) { oval(c, x, 0, 1.7, 1.7); }); }); }                                                    // tijolo
];
function peca(c, p) {
  let y = p.y + Math.round(Math.sin(tempo * 0.07 + p.x) * 1.5);
  if (T().pixel) { carimbo(c, figura(["porca", "chave", "tijolo"][p.tipo]), p.x, y + 8); return; }
  c.save(); c.translate(p.x, y); DESENHO_PECA[p.tipo](c); c.restore();
}
function tamborDeFrente(c, b) {           // descendo a escada: deitado, visto de frente, com a faixa de tinta dando a volta
  let y = b.y - 9, volta = b.ang * 2.2 % (Math.PI * 2);
  if (T().pixel) { px(c, b.x - 12, y - 8, 24, 16, CORES.tambor); px(c, b.x - 8, y - 8, 2, 16, "#000000"); px(c, b.x + 6, y - 8, 2, 16, "#000000"); if (Math.cos(volta) > 0) px(c, b.x - 4, y + Math.round(Math.sin(volta) * 3) * 2 - 1, 8, 2, "#000000"); return; }
  c.beginPath(); c.roundRect(b.x - 12.5, y - 8.5, 25, 17, 3); c.fill();
  vaza(c, function () { [-8, 6.4].forEach(function (x) { ret(c, b.x + x, y - 8.5, 1.6, 17); }); [0, Math.PI].forEach(function (g) { let q = Math.cos(volta + g); if (q > 0.1) oval(c, b.x, y + Math.sin(volta + g) * 7, 4.2, 2.6 * q); }); });
}
function tambor(c, b) {
  if (b.modo === "escada") { tamborDeFrente(c, b); return; }
  let y = b.modo === "espera" ? b.y - 9 + Math.max(0, 14 - (b.ate - tempo)) * 0.5 : b.y - 9;
  if (T().pixel) { carimbo(c, figura("tambor", false, ((Math.round(b.ang / 1.5708) % 4) + 4) % 4), b.x, y + 9); return; }
  c.save(); c.translate(b.x, y); c.rotate(b.ang); oval(c, 0, 0, 9.5, 9.5);      // a boca da lata, com a tampa e um pingo de tinta
  vaza(c, function () { c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 6.6, 0, 7); c.stroke(); forma(c, [[-3.6, -2.4], [3.6, -2.4], [2.4, 3.4], [0, 1.2], [-2.4, 3.4]]); }); c.restore();
}
// ---- a cabra é um esqueleto: a cada quadro, animar() decide onde ficam quadril, peito, cabeça, mãos e cascos,
// e a dobra() acha joelhos e cotovelos. Mãos e cascos se apoiam de verdade: no chão, nos degraus, na borda da tábua ----
const PERNA = 7, BRACO = 7.8;           // o tamanho de cada osso (coxa e canela; braço e antebraço)
function mistura(a, b, u) { return a + (b - a) * u; }
function suave(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function dobra(ax, ay, bx, by, osso, lado) {      // a articulação do meio, e a ponta (que não passa do comprimento do membro)
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 0.01, m = Math.min(d, osso * 2 - 0.05), k = Math.sqrt(osso * osso - m * m / 4) * lado; dx /= d; dy /= d;
  return { mx: ax + dx * m / 2 - dy * k, my: ay + dy * m / 2 + dx * k, x: ax + dx * m, y: ay + dy * m };
}
function pose(q, p, c, m1, m2, p1, p2) { return [].concat(q, p, c, m1, m2, p1, p2); }      // sete pontos [x, y]; x para a frente dela, y para baixo, cascos em 0
function misturaPose(a, b, u) { return a.map(function (v, i) { return mistura(v, b[i], u); }); }
function passada(u) {                     // o caminho de um casco: apoiado, vai para trás na velocidade do chão; no ar, dobra e avança
  u -= Math.floor(u); if (u < 0.34) return [7 - 14 * u / 0.34, 0]; let v = (u - 0.34) / 0.66; return [-7 + 14 * suave(v) + Math.sin(v * Math.PI) * 1.5, -Math.sin(Math.pow(v, 0.8) * Math.PI) * 6.5];
}
function apoio(y, y0, passo, defasa, base) {      // subindo: cada mão ou casco fica num degrau, espera o corpo passar e salta para o próximo
  let q = -(y - y0) / (2 * passo) + defasa, n = Math.floor(q), f = q - n; return y0 - (n + suave((f - 0.45) / 0.55) - defasa) * 2 * passo + base - y;
}
function poseDe(h) {
  let r = Math.sin(tempo * 0.055), v, parada = pose([-0.6, -12.3 + r * 0.25], [0.4, -21.4 + r * 0.6], [2, -28 + r * 0.8], [3.8, -11.5 + r * 0.5], [-3.2, -11.5 + r * 0.5], [2.8, 0], [-3, 0]);
  if (h.modo === "tomba") { let s = Math.sin(tempo * 0.35), k = h.parada ? 0.25 : 1; return pose([0, -11], [0, -20], [1.5 + s * k, -27], [9, -23 - s * 5 * k], [-8, -22 + s * 5 * k], [6 + s * 2 * k, -1], [-5 + s * 3 * k, -2.5]); }
  if (h.modo === "escada") {              // de costas; as duas mãos e os dois cascos alternados, nos degraus
    let e = h.em, m1 = apoio(h.y, e.y0, 9.5, 0, -35.5), m2 = apoio(h.y, e.y0, 9.5, 0.5, -35.5), g = (m1 - m2) * 0.13; return pose([g, -12.5], [-g * 0.6, -21.6], [-g * 0.3, -28.6], [6.2, m1], [-6.2, m2], [4.6, m2 + 28.5], [-4.6, m1 + 28.5]);
  }
  if (h.modo === "corda") {               // de costas, abraçada na corda: as mãos se alternam no meio e as pernas, cruzadas, apertam e soltam
    let c = h.em, m1 = apoio(h.y, c.y0, 7, 0, -34), m2 = apoio(h.y, c.y0, 7, 0.5, -34), g = (m1 - m2) / 7, a = Math.max(0, g), z = Math.max(0, -g);
    return pose([-g * 1.2, -13.5 - Math.abs(g) * 0.8], [g * 0.9, -22], [g * 1.4, -28.8], [-1.6, m1], [1.6, m2], [-4.2 - a * 1.2, -1.5 - z * 5], [4.2 + z * 1.2, -1.5 - a * 5]);
  }
  if (h.modo === "agarra") {              // pende, puxa, passa o peito, apoia um joelho e fica de pé
    let s = h.em ? vai(h.em, tempo) : h.gy, d = h.y - s, w = Math.sin(h.t * 0.33) * Math.max(0, 1 - h.t / 20) * 3, curva = suave((20 - d) / 12) * suave(d / 5), joelho = suave((17 - d) / 9), outro = suave((7 - d) / 6), pende = 8 * suave((d - 14) / 16) * suave(h.t / 7);
    let p = pose([-3 - w * 0.6 - curva * 1.5, -12.4 - curva * 1.5 + pende], [mistura(-2.5 - w * 0.3, 5, curva), -21.5 + curva * 2.5 + pende], [mistura(-2.5, 8, curva), -27.5 + curva * 3 + pende], [7.5, -d - 0.5], [4, -d - 0.5], [mistura(-1 - w, 5, joelho), mistura(-0.5 + pende, -d, joelho)], [mistura(-3.5 - w * 1.4, -2, outro), mistura(-1 + pende + Math.sin(h.t * 0.6) * 1.5, -d, outro)]);
    return misturaPose(p, parada, suave((4 - d) / 4) * suave((h.t - PUXA + 9) / 8));
  }
  if (h.modo === "ar") {
    v = suave((h.vy + 4.5) / 8.5); let bate = h.pulou ? 0 : Math.sin(tempo * 0.6) * 3;
    return misturaPose(pose([-1, -13.5], [1.5, -22.6], [4, -29.2], [10.5, -29.5], [-8, -15], [5.5, -7.5], [-6.5, -1.5]), pose([0, -12.6], [0.6, -21.8], [2.4, -28.2], [11.5, -26 + bate], [-10.5, -25 - bate], [4.5, -2.5], [-3.5, -5]), v);
  }
  if (h.freia) {                          // freando: o casco da frente trava no chão, o corpo cai para trás e os joelhos dobram
    let f = Math.min(12, Math.max(2, (h.planta - h.x) * h.lado)); return pose([-2.5, -10], [-5, -18.6], [-4.4, -25.4], [5.5, -17], [-11.5, -14], [f, 0], [-6, -0.5]);
  }
  let u = h.fase / (Math.PI * 2), a = passada(u), b = passada(u + 0.5), sobe = 1 - Math.cos((u - 0.17) * Math.PI * 4), s = Math.sin((u + 0.08) * Math.PI * 2);      // correndo
  let corre = pose([0, -11.6 - sobe * 0.9], [3, -20.6 - sobe * 0.8], [6, -26.8 - sobe * 0.6], [3.4 - s * 7.5, -14.5 - Math.max(0, -s) * 5], [2.6 + s * 7.5, -14.5 - Math.max(0, s) * 5], a, b);
  let p = misturaPose(parada, corre, suave(h.anda)), k = h.pouso ? Math.sin(h.pouso / 11 * Math.PI) : 0, e = suave(h.impulso / 9 || 0);
  if (e) p = misturaPose(p, pose([1, -10.8], [4.8, -18.8], [8, -24.6], [-3, -11.5], [9.5, -15.5], [Math.max(-13, (h.planta - h.x) * h.lado), 0], [7, -4.5]), e);      // virou: o mesmo casco, agora atrás, empurra o corpo para o outro lado      // ao pousar, os joelhos amortecem
  p[0] -= k; p[1] += k * 4.2; p[3] += k * 4.4; p[2] += k * 1.5; p[5] += k * 4.4; p[4] += k * 2; p[6] += k * 3; p[8] -= k * 2; p[7] += k * 2; p[9] -= k * 2; return p;
}
function animar(h) {
  h.anda = Math.max(0, Math.min(1, (h.anda || 0) + (h.modo === "chao" && h.v && !h.freia ? 0.2 : -0.16))); if (h.pouso) h.pouso--;
  let gira = h.modo === "tomba" || h.modo === "agarra" || h.modo === "ar" || h.modo === "chao", l = gira ? h.lado : 1, p = poseDe(h).map(function (v, i) { return i % 2 ? v : v * l; }), nome = h.modo + l + (h.freia ? "f" : "");
  if (h.nome !== nome) { h.resto = h.pose ? h.pose.map(function (v, i) { return v - p[i]; }) : null; h.passou = 0; h.dura = h.modo === "chao" ? 12 : 9; h.nome = nome; }      // mudou de movimento: o que falta para a nova pose se desfaz em poucos quadros
  h.passou++; let k = Math.max(0, 1 - h.passou / h.dura); k *= k; h.pose = h.resto && k ? p.map(function (v, i) { return v + h.resto[i] * k; }) : p;
  let olha = h.freia ? -h.lado * 0.2 : h.lado, dif = olha - (h.vira === undefined ? olha : h.vira); h.vira = olha - dif + Math.sign(dif) * Math.min(Math.abs(dif), 0.16);      // a cabeça vira antes do corpo, passando de frente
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
    vaza(c, function () { traco(c, 1.4, [[-7, -2], [12, -2]]); if (h.modo === "tomba") { traco(c, 1.3, [[3, -0.6], [6.4, 2.8]]); traco(c, 1.3, [[6.4, -0.6], [3, 2.8]]); } else if (tempo % 190 > 6) oval(c, 5, 1.2, 1.7, 1.8); else traco(c, 1.3, [[3.4, 1.4], [6.8, 1.4]]); forma(c, [[-2, 0], [-7, 2.5], [-2, 3]]); });
    c.beginPath(); c.ellipse(0.5, -3, 7.6, 7.4, 0, Math.PI, 0); c.fill(); ret(c, 0, -5, 12.5, 2.4); vaza(c, function () { ret(c, -0.4, -9.4, 1.8, 3.8); });      // capacete
  }
  c.restore();
  if (h.costas) { [m.b1, m.b2].forEach(function (a) { vaza(c, function () { traco(c, 5.6, [[a.ox, a.oy + 1], [a.mx, a.my], [mistura(a.mx, a.x, 0.7), mistura(a.my, a.y, 0.7)]]); }); braco(a); }); }
  else { vaza(c, function () { traco(c, 6.2, [[tx, ty + 2], [m.b1.mx, m.b1.my], [mistura(m.b1.mx, m.b1.x, 0.6), mistura(m.b1.my, m.b1.y, 0.6)]]); }); braco(m.b1); }
  c.restore();
  if (h.freia) for (let i = 0; i < 3; i++) oval(c, h.planta + h.lado * (3 + (tempo * 1.3 + i * 5) % 12), h.y - 1.5 - i * 1.6, 1.8, 1.5);      // a poeira da freada
  if (h.parada) for (let i = 0; i < 3; i++) { let a = tempo * 0.09 + i * 2.1; estrela(c, h.x + Math.cos(a) * 15, h.y - 23 + Math.sin(a) * 4, 3.2); }
}
function estrela(c, x, y, r) { forma(c, [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { let q = i % 2 ? r * 0.4 : r; return [x + Math.cos(i * 0.785) * q, y + Math.sin(i * 0.785) * q]; })); }

// a mesma cabra em 8 bits: o esqueleto é riscado numa grade de 32 x 32 pontos, com três cores, e a figura troca a cada 3 quadros
let grade = document.createElement("canvas"); grade.width = grade.height = 32; let gradeEm = -9;
function cabraPixel(ctx, h) {
  if (!h.pose || h.sumiu) return;
  if (tempo - gradeEm >= 3 || tempo < gradeEm) {
    gradeEm = tempo; let c = grade.getContext("2d"), p = h.pose, m = membros(h), l = h.vira < 0 ? -1 : 1, tomba = h.modo === "tomba", g = tomba ? Math.round(h.ang / 0.785) * 0.785 : 0, cs = Math.cos(g), sn = Math.sin(g); c.clearRect(0, 0, 32, 32);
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
  let a = Math.round((h.x - 32) / 2) * 2, b = Math.round((h.y - 54) / 2) * 2; ctx.imageSmoothingEnabled = false; ctx.drawImage(grade, a, b, 64, 64);
  if (h.parada) for (let i = 0; i < 3; i++) { let g = Math.floor(tempo / 6) * 0.6 + i * 2.1; px(ctx, h.x + Math.cos(g) * 16, h.y - 24 + Math.sin(g) * 4, 4, 4, CORES.ouro); }
}
function vivo(ctx, desenho) {             // no LCD, cada figura passa duas vezes: a sombra (ou o contorno) e a tinta
  if (!T().pixel) { let solto = opcoes.fundo === "vazio"; recorte = null; (solto ? [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]] : [[1.8, 2.6]]).forEach(function (d) { ctx.save(); ctx.translate(d[0], d[1]); pinta(ctx, solto ? T().papel : T().sombra); desenho(ctx); ctx.restore(); }); }
  ctx.save(); recorte = T().papel; pinta(ctx, T().tinta); desenho(ctx); ctx.restore();
}
function escadaQueDesce(A) { let e = A.escadaFinal, u = Math.min(1, (tempo - A.abriu) / 45); return { x: e.x, y0: e.y0, y1: e.y0 + (e.y1 - e.y0) * u }; }
function boca(ctx, A, b) {                // o alçapão no teto: pisca antes de soltar um tambor
  let aberto = tempo < b.abre, y = -A.n * H; pinta(ctx, T().pixel ? (aberto && tempo % 16 < 8 ? CORES.ouro : CORES.tambor) : T().tinta); ret(ctx, b.x - 16, y, 32, 4); if (aberto) { ret(ctx, b.x - 18, y, 4, 13); ret(ctx, b.x + 14, y, 4, 13); if (tempo % 16 < 8) forma(ctx, [[b.x - 24, y + 5], [b.x - 34, y + 5], [b.x - 29, y + 13]]), forma(ctx, [[b.x + 24, y + 5], [b.x + 34, y + 5], [b.x + 29, y + 13]]); }
}
function cidade(ctx, v) {                 // fora do prédio: o chão, os vizinhos e o braço da grua
  let pel = T().pelicula, topo = -ANDARES * H; pinta(ctx, pel);
  for (let k = -9; k < 12; k++) { let r = dados(k * 31 + 400), x = k * 120 + 40, w = 70 + r() * 44, h = 120 + r() * 300; if (x + w > -70 && x < 770) continue; ret(ctx, x, 400 - h, w, h); pinta(ctx, opcoes.fundo === "vazio" ? T().tinta : T().papel); for (let y = 412 - h; y < 380; y += 26) for (let j = 10; j < w - 14; j += 20) if (r() < 0.6) ret(ctx, x + j, y, 9, 12); pinta(ctx, pel); }
  for (let k = 0; k < 9; k++) { let x = (k % 2 ? -330 : 830) + (k * 53) % 120, y = -300 - k * 480; ret(ctx, x - 40, y, 90, 12); ret(ctx, x - 20, y - 12, 48, 12); }
  ret(ctx, 684, topo - 60, 48, 460); ret(ctx, 120, topo + 20, 720, 5); ret(ctx, 120, topo + 42, 720, 4); for (let x = 120; x < 840; x += 24) traco(ctx, 3, [[x, topo + 44], [x + 12, topo + 22], [x + 24, topo + 44]]);
  ret(ctx, 800, topo + 46, 44, 40); traco(ctx, 3, [[708, topo - 58], [160, topo + 22]]); traco(ctx, 3, [[708, topo - 58], [830, topo + 22]]); ret(ctx, 199, topo + 46, 3, 90); ret(ctx, 186, topo + 134, 28, 12);
  pinta(ctx, T().pixel ? CORES.sobe : T().tinta); ret(ctx, v.l - 9, 400, -130 - v.l + 9, 6); ret(ctx, 770, 400, v.r - 770 + 9, 6); pinta(ctx, pel); ret(ctx, v.l - 9, 406, -130 - v.l + 9, 230); ret(ctx, 770, 406, v.r - 770 + 9, 230);      // a rua acaba na escavação: quem cai do térreo também some
  [0, 154, 320, 486, 640].forEach(function (x) { ret(ctx, x - 6, 400, 12, 236); }); ret(ctx, -6, 470, 652, 5); ret(ctx, 684, 400, 48, 236);
}
function bandeira(ctx) { let y = 384 - ANDARES * H, o = Math.sin(tempo * 0.1) * 4; if (T().pixel) { px(ctx, 500, y - 90, 4, 90, CORES.escada); px(ctx, 504, y - 90 + (o > 0 ? 2 : 0), 44, 26, CORES.desce); px(ctx, 516, y - 82 + (o > 0 ? 2 : 0), 20, 10, CORES.ouro); return; } ret(ctx, 498, y - 92, 4, 92); forma(ctx, [[502, y - 90], [526, y - 90 + o], [550, y - 88], [550, y - 60], [526, y - 62 + o], [502, y - 62]]); vaza(ctx, function () { oval(ctx, 526, y - 76 + o * 0.6, 7, 7); }); }
function letreiro(ctx) {
  let y = -atual * H + 112, menu = estado === "menu", ganhou = estado === "vitoria", P = T().pixel; if (!menu && tempo - desde < 60) return;
  pinta(ctx, T().papel); ret(ctx, 134, y - 8, 372, 196); pinta(ctx, P ? CORES.tabua : T().tinta); ret(ctx, 142, y, 356, 180); pinta(ctx, T().papel); ret(ctx, 146, y + 4, 348, 172);
  pinta(ctx, P ? CORES.ouro : T().tinta); texto(ctx, menu ? "GOAT ENGINEER" : ganhou ? "OBRA ENTREGUE" : pontos + " PONTOS", 320, y + 56, menu ? 40 : 38); pinta(ctx, T().tinta);
  texto(ctx, menu ? "Recolha as peças de cada andar e suba." : ganhou ? pontos + " pontos · recorde " + recorde : "andar " + (atual + 1) + " · recorde " + recorde, 320, y + 84, 14);
  if (menu) texto(ctx, noDedo ? "Direcional anda e escala · Botão pula" : "W A S D anda e escala · Espaço pula", 320, y + 105, 14);
  if (Math.floor(tempo / 30) % 3 < 2) { pinta(ctx, P ? CORES.tabua : T().tinta); ret(ctx, 200, y + 128, 240, 30); pinta(ctx, P ? T().tinta : T().papel); texto(ctx, noDedo ? "TOQUE PARA COMEÇAR" : "ESPAÇO OU CLIQUE COMEÇA", 320, y + 149, 15); }
}
function placar(ctx, s) {                 // escrito na laje do andar; em telas pequenas, numa faixa logo abaixo
  let A = predio[atual], y = 384 - atual * H, pegas = A.pecas.filter(function (p) { return p.pega; }).length;
  let partes = [(atual === ANDARES ? "" : "ANDAR " + (atual + 1) + " · ") + A.nome.toUpperCase(), "PEÇAS " + pegas + "/" + A.pecas.length, "PONTOS " + pontos, "BÔNUS " + (A.feito ? "-" : bonus), "VIDAS " + vidas], claro = T().pixel ? T().tinta : T().papel;
  if (s * 11 > 11) { pinta(ctx, T().pixel ? CORES.laje : T().tinta); ret(ctx, 0, y + 2, W, 13); pinta(ctx, claro); [4, 216, 320, 440, 636].forEach(function (x, i) { texto(ctx, partes[i], x, y + 12.2, 11, i === 0 ? "left" : i === 4 ? "right" : "center"); }); return; }
  let t = 13 / s; pinta(ctx, T().pixel ? CORES.laje : T().tinta); ret(ctx, -12, y + 15, W + 24, t * 3.3); pinta(ctx, claro); texto(ctx, partes[0], 4, y + 15 + t * 1.2, t, "left"); texto(ctx, partes[4], 636, y + 15 + t * 1.2, t, "right"); texto(ctx, partes[1], 4, y + 15 + t * 2.6, t, "left"); texto(ctx, partes[2], 340, y + 15 + t * 2.6, t); texto(ctx, partes[3], 636, y + 15 + t * 2.6, t, "right");
}

// ---- a tela: só os andares visíveis são desenhados ----
let visor = newAstrObj(); visor.autosize = false; visor.width = W; visor.height = H;
visor.draw = function (ctx) {
  if (!palco || !eu) return;
  let s = mundo.scale, v = { l: palco.left / s + W / 2, r: palco.right / s + W / 2, t: palco.top / s + H / 2, b: palco.bottom / s + H / 2 };
  if (opcoes.fundo === "cor") { ctx.fillStyle = T().papel; ctx.fillRect(v.l - W / 2 - 1, v.t - H / 2 - 1, v.r - v.l + 2, v.b - v.t + 2); }
  ctx.save(); ctx.translate(-W / 2, -H / 2); ctx.lineCap = "butt"; cidade(ctx, v); ctx.imageSmoothingEnabled = !T().pixel;
  let visiveis = predio.filter(function (A) { return -A.n * H < v.b && -A.n * H + H > v.t; });
  visiveis.forEach(function (A) { ctx.imageSmoothingEnabled = !T().pixel; ctx.drawImage(arteDoAndar(A), ARTE.x, -A.n * H, ARTE.w, H); });
  visiveis.forEach(function (A) {
    pinta(ctx, T().pelicula); A.elevadores.forEach(function (e) { let x = (e.x0 + e.x1) / 2; ret(ctx, x - 1.5, e.a, 3, e.b - e.a); }); A.moveis.forEach(function (e) { ret(ctx, e.a - 10, e.y1 - 3, e.b - e.a + 20, 3); });      // trilhos
    vivo(ctx, function (c) { A.cordas.forEach(function (k) { corda(c, k); }); A.elevadores.forEach(function (e) { elevador(c, e); }); A.moveis.forEach(function (e) { escada(c, vai(e, tempo), e.y0, e.y1, true); }); if (A.feito && A.escadaFinal) { let e = escadaQueDesce(A); escada(c, e.x, e.y0, e.y1); } });
    vivo(ctx, function (c) { A.pecas.forEach(function (p) { if (!p.pega) peca(c, p); }); }); A.bocas.forEach(function (b) { boca(ctx, A, b); });
  });
  if (visiveis.length && visiveis[visiveis.length - 1].n === ANDARES) vivo(ctx, bandeira);
  if (estado !== "menu") placar(ctx, s);
  vivo(ctx, function (c) { tambores.forEach(function (b) { tambor(c, b); }); });
  if (T().pixel) cabraPixel(ctx, eu); else vivo(ctx, function (c) { cabra(c, eu); });
  pinta(ctx, T().pixel ? CORES.tambor : T().tinta); cacos.forEach(function (k) { let q = 5 * (1 - k.t / 40); ret(ctx, k.x - q / 2, k.y - q / 2, q, q); });
  avisos.forEach(function (a) { pinta(ctx, T().papel); ctx.lineWidth = 4; ctx.lineJoin = "round"; texto(ctx, a.texto, a.x, a.y, 14); ctx.strokeText(a.texto, a.x, a.y); pinta(ctx, T().pixel ? CORES.ouro : T().tinta); texto(ctx, a.texto, a.x, a.y, 14); });
  if (estado === "menu" || estado === "fim" || estado === "vitoria") letreiro(ctx);
  ctx.restore();
};
mundo.addChild(visor);

// ---- controles. Num celular, W A S D vira um direcional e o espaço, um botão ----
[["w", "up", "sobe"], ["a", "left", "esquerda"], ["s", "down", "desce"], ["d", "right", "direita"]].forEach(function (k) { mundo.keyAction(k[0], null, k[2]); if (!noCanvas) mundo.keyAction(k[1], null, ""); });
function espaco() { if (estado === "jogo") pedido = 7; else if (estado === "menu" || tempo - desde > 70) comecar(); }      // 7: o pulo pedido um pouco antes de pousar ainda vale
mundo.keyAction("space", espaco, "pula");
if (!noDedo) mundo.keyAction("v", function () { let l = Object.keys(TEMAS); opcoes.tema = l[(l.indexOf(opcoes.tema) + 1) % l.length]; guardar(); }, "visual");

// ---- o ciclo ----
mundo.onEnterFrame = function () {
  if (!palco) return; tempo++;
  if (estado === "jogo") jogar();
  else if (estado === "morto" && (tombar(eu), eu.parada > 60)) {
    if (vidas > 0) { eu = nascer(entrada.x, entrada.y); proximo = tempo + 120; mudar("jogo"); } else { if (pontos > recorde) recorde = pontos; guardar(); mudar("fim"); tocar("fim"); }
  }
  tambores = tambores.filter(function (b) { return estado !== "jogo" || rolar(b); });
  cacos = cacos.filter(function (c) { c.x += c.vx; c.y += c.vy; c.vy += 0.2; return ++c.t < 34; }); avisos = avisos.filter(function (a) { a.y -= 0.5; return ++a.t < 70; });
  agenda = agenda.filter(function (n) { if (tempo < n.em) return true; palco.playSound(n.som); return false; });
  if (eu) animar(eu); moverCamera();
};
let foco = newAstrObj(), baixo = 0; mundo.addChild(foco);      // na página, a tela segue este ponto
function moverCamera() {
  if (cam.t > 55) return; cam.t++; let u = Math.min(1, cam.t / 55), s = mundo.scale; cam.y = cam.de + (cam.para - cam.de) * u * u * (3 - 2 * u); foco.y = cam.y + baixo / 2 / s;
  if (noCanvas && window.setPan) {        // no Canvas, desliza o pan até o andar e depois o deixa livre: dá para passear pelo prédio
    let m = /scale\(([-\d.e]+)\)\s*translate\(([-\d.e]+)px(?:,\s*([-\d.e]+)px)?/.exec(document.getElementById("canvas").style.transform || ""); if (!m) return;
    let f = u < 1 ? 0.25 : 1, dx = -(palco.left + palco.right) / 2, dy = (cam.y * s + baixo / 2) - (palco.top + palco.bottom) / 2; window.setPan(+m[2] - dx * f, +(m[3] || 0) - dy * f);
  }
}
construir(); eu = nascer(entrada.x, entrada.y);
palco = createAstrStage(mundo, "center center"); palco.onMousePress = function () { if (estado !== "jogo") espaco(); };
function ajustar() {
  baixo = !noCanvas ? (noDedo && palco.width < palco.height ? 150 : 0) : palco.width < 700 ? 290 : 226;      // a faixa de baixo é dos controles
  mundo.scale = Math.max(0.4, Math.min(4, (palco.height - baixo) * 0.97 / (H + 4), palco.width * 0.98 / (W + 12))); cam.t = 54; moverCamera();
}
ajustar(); if (!noCanvas) { palco.follow(foco); window.addEventListener("resize", ajustar); }
else { cam.t = 54; moverCamera(); }

// ---- opções: no Canvas Infinito, uma janela aberta por um botão; numa página, um quadro no canto ----
function montarOpcoes(lugar) {
  let lista = function (nome, titulo, pares) { return '<label style="display:grid;gap:4px"><span>' + titulo + '</span><select name="' + nome + '" style="font:inherit;padding:5px 4px;width:100%">' + pares.map(function (p) { return '<option value="' + p[0] + '">' + p[1] + "</option>"; }).join("") + "</select></label>"; };
  lugar.innerHTML = '<div style="padding:10px 14px;font:14px/1.3 system-ui,sans-serif;display:grid;gap:9px"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" name="som" style="width:18px;height:18px;margin:0">Som</label>' + lista("ritmo", "Ritmo", [["calmo", "Calmo"], ["normal", "Normal"], ["veloz", "Veloz"]]) + lista("tema", "Visual", Object.keys(TEMAS).map(function (k) { return [k, TEMAS[k].nome]; })) + lista("volume", "Volume", [["baixo", "Baixo"], ["medio", "Médio"], ["alto", "Alto"]]) + lista("predio", "Prédio (na próxima partida)", [["projeto", "6 desenhados + 6 sorteados"], ["sorteado", "Todos sorteados"]]) + lista("fundo", "Fundo", [["cor", "Colorido"], ["vazio", "Transparente"]]) + "</div>";
  lugar.querySelectorAll("[name]").forEach(function (c) {
    if (c.type === "checkbox") c.checked = opcoes[c.name]; else c.value = opcoes[c.name];
    c.addEventListener("input", function () { opcoes[c.name] = c.type === "checkbox" ? c.checked : c.value; guardar(); }); c.addEventListener("change", function () { c.blur(); });      // o blur devolve o teclado ao jogo
  });
}
let encerrar = palco.remove;
if (noCanvas && window.widget && !window.widget._astrVazia) {
  let v = document.getElementById("viewport"), botao = document.createElement("button"); if (exist("Opções")) remove("Opções"); window.appopcoesdojogo = function (id) { montarOpcoes(document.getElementById(id)); };
  botao.type = "button"; botao.textContent = "Opções"; botao.style.cssText = "position:absolute;top:12px;right:12px;z-index:1;padding:9px 16px;font:600 13px system-ui,sans-serif;background:var(--win-bg,#fff);color:var(--text,#1c1c22);border:1px solid var(--win-border,#c9cbd6);border-radius:8px;cursor:pointer";
  ["pointerdown", "mousedown", "touchstart"].forEach(function (t) { botao.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });      // o clique é do botão, não do Canvas
  botao.addEventListener("click", function () { botao.blur(); if (exist("Opções")) { remove("Opções"); return; } run("Opções", "appopcoesdojogo", {}, 236, 384); widget("Opções", 236, 384, v.clientWidth - 248, 58); });
  palco._el.appendChild(botao); palco.remove = function () { encerrar(); botao.remove(); if (exist("Opções")) remove("Opções"); };
} else {
  let q = document.createElement("details"); q.style.cssText = "position:" + (palco._el === document.body ? "fixed" : "absolute") + ";" + "top" + ":10px;right:10px;z-index:2;background:#fff;color:#26282b;border:1px solid #26282b;color-scheme:light";
  q.innerHTML = '<summary style="padding:8px 14px;font:bold 14px system-ui,sans-serif;cursor:pointer">Opções</summary><div></div>'; q.firstChild.addEventListener("click", function () { let s = this; setTimeout(function () { s.blur(); }, 0); });
  montarOpcoes(q.lastChild); palco._el.appendChild(q); palco.remove = function () { encerrar(); q.remove(); window.removeEventListener("resize", ajustar); };
}