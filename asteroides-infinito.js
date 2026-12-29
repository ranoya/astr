// ASTEROIDES, espaço infinito: a nave voa sem bordas, e a tela a acompanha. Rochas e discos surgem em volta dela, fora da vista,
// e somem quando ficam longe. O desenho imita um monitor vetorial antigo, com o rastro do fósforo. Feito com o Asteroids Engine.
//
// A e D (ou as setas) giram · W acelera · Espaço atira (segure para repetir) · P pausa
//
// Tudo se ajusta em Opções. Para começar com outros valores, escreva-os aqui; eles valem mais do que os que ficaram salvos.
// Ex.: let ajustes = { vidro: false, cor: "ambar", rastro: 90, quantidade: 60, atracao: 20 };
let ajustes = {};

// ======================================================================== AS OPÇÕES
// réguas: [nome, título, mínimo, máximo, passo, padrão, unidade] · listas: [nome, título, [[valor, texto]...], padrão] · caixas: [nome, título, padrão]
const CORES = { // o fósforo aceso e a cauda, quando ele está quase apagado. Uma tinta pode ter o seu próprio par
  branco: { nome: "Branco azulado", aceso: "#f2f8ff", cauda: "#4d7dff" },
  verde: { nome: "Verde", aceso: "#d4ffdc", cauda: "#12c24a" },
  ambar: { nome: "Âmbar", aceso: "#fff0c8", cauda: "#ff8a00" },
  colorido: { nome: "Colorido", aceso: "#eaf2ff", cauda: "#4d7dff", nave: ["#c9fbff", "#00b4e6"], escudo: ["#c9fbff", "#00b4e6"], tiro: ["#fff6c4", "#ff9d00"], disco: ["#ffd0dc", "#ff2f62"], brasa: ["#ffe2b8", "#ff5a1f"] }
};
const GRUPOS = [
  ["Tubo", [
    ["cor", "Fósforo", Object.keys(CORES).map(function (k) { return [k, CORES[k].nome]; }), "branco"],
    ["rastro", "Rastro", 0, 100, 5, 55, "%"], ["halo", "Halo", 0, 100, 5, 60, "%"],
    ["vidro", "Fundo escuro do tubo", true], ["preso", "Rastro preso ao vidro: tudo borra ao voar", false], ["estrelas", "Estrelas", true]]],
  ["Nave", [
    ["giro", "Giro", 60, 540, 10, 250, "°/s"], ["inercia", "Inércia do giro", 0, 1, 0.05, 0.25, ""], ["aceleracao", "Aceleração", 50, 1500, 10, 430, " /s²"],
    ["velmax", "Velocidade máxima", 100, 2000, 20, 720, " /s"], ["atrito", "Atrito", 0, 3, 0.05, 0.3, ""], ["invencivel", "Nave invencível", false]]],
  ["Tiros", [
    ["tirovel", "Velocidade", 200, 2000, 20, 800, " /s"], ["tiroalcance", "Alcance", 100, 1500, 10, 1000, ""], ["cadencia", "Cadência", 1, 20, 1, 6, "/s"], ["leque", "Tiros por disparo", 1, 9, 1, 1, ""]]],
  ["Asteroides", [
    ["quantidade", "Quantidade por perto", 0, 80, 1, 30, ""], ["astvel", "Velocidade", 0, 500, 5, 90, " /s"], ["asttam", "Tamanho", 0.4, 3, 0.05, 1, "×"],
    ["fragmentos", "Pedaços ao quebrar", 0, 6, 1, 2, ""], ["atracao", "Atração pela nave", -100, 100, 5, 0, ""], ["distancia", "Somem a", 2500, 6000, 100, 6000, ""]]],
  ["Disco voador", [
    ["discocada", "Aparece a cada", 3, 90, 1, 22, " s"], ["discovel", "Velocidade", 50, 700, 10, 190, " /s"], ["discocadencia", "Cadência de tiro", 0, 5, 0.1, 0.8, "/s"], ["pontaria", "Pontaria", 0, 100, 5, 45, "%"]]],
  ["Ambiente", [
    ["tempo", "Passagem do tempo", 0.1, 2, 0.05, 1, "×"], ["camera", "Câmera", [["folga", "Acompanha com folga"], ["centro", "Nave sempre no centro"]], "folga"],
    ["mapa", "Radar", true], ["radar", "Alcance do radar", 1000, 6000, 100, 2500, ""], ["som", "Som", true], ["volume", "Volume", [["baixo", "Baixo"], ["medio", "Médio"], ["alto", "Alto"]], "medio"]]]
];
const CAMPOS = {}; GRUPOS.forEach(function (g) { g[1].forEach(function (c) { CAMPOS[c[0]] = Array.isArray(c[2]) ? { tipo: "lista", titulo: c[1], valores: c[2], padrao: c[3] } : typeof c[2] === "boolean" ? { tipo: "caixa", titulo: c[1], padrao: c[2] } : { tipo: "regua", titulo: c[1], min: c[2], max: c[3], passo: c[4], padrao: c[5], un: c[6] }; }); });
const CHAVE = "asteroidesinfinito", VOLUMES = { baixo: 1, medio: 2.2, alto: 4 };
let opcoes = {}, recorde = 0;
function definir(o) { // só aceita o que existe, dentro dos limites
  Object.keys(o || {}).forEach(function (k) {
    let c = CAMPOS[k], v = o[k]; if (!c) return;
    if (c.tipo === "caixa") opcoes[k] = !!v; else if (c.tipo === "lista") { if (c.valores.some(function (p) { return p[0] === v; })) opcoes[k] = v; } else if (isFinite(+v)) opcoes[k] = Math.min(c.max, Math.max(c.min, +v));
  });
}
function padroes() { let o = {}; Object.keys(CAMPOS).forEach(function (k) { o[k] = CAMPOS[k].padrao; }); return o; }
definir(padroes()); try { definir(JSON.parse(localStorage.getItem(CHAVE + ":ajustes"))); recorde = +localStorage.getItem(CHAVE + ":recorde") || 0; } catch (e) {} definir(ajustes);
function guardar() { try { localStorage.setItem(CHAVE + ":ajustes", JSON.stringify(opcoes)); localStorage.setItem(CHAVE + ":recorde", recorde); } catch (e) {} }

// ======================================================================== O TUBO
// Nenhum objeto do jogo usa draw: cada um diz quais são as suas linhas (obj.linhas) e com que tinta. A cada quadro, o tubo junta as
// que estão à vista num traçado e o põe no começo da memória. Desenhar é riscar de novo a memória, do mais velho ao mais novo.
const FOSFORO = { clarao: 0.5, cai: 2.2, cauda: 0.34, some: 0.014, guarda: 120 };     // a curva do brilho, em quadros de 1/60 s
const FORCA = { rocha: 0.62, nave: 0.85, tiro: 1, disco: 0.85, brasa: 0.8, escudo: 0.4, texto: 0.7, mapa: 0.5, estrela: 0.25 };      // o feixe riscava umas coisas com mais força que outras
let mundo = newAstrObj(), palco = null; mundo.materialState = "gaseous";
let tubo = newAstrObj(); tubo.materialState = "gaseous"; tubo.autosize = false; tubo.width = tubo.height = 10;
let olho = newAstrObj(); olho.materialState = "gaseous";      // o ponto que a tela acompanha
let memoria = [], fantasmas = [], letreiro = { sig: "", path: null }, radar = null, clarao = 0, media = 0.016, folga = 1, antes = 0;

function campo() { let s = mundo.scale; return { l: palco.left / s, r: palco.right / s, t: palco.top / s, b: palco.bottom / s, w: palco.width / s, h: palco.height / s }; }
function capturar() {
  let q = { n: tempo, tracos: {}, pesos: 0 }, F = campo(), m = 60;      // m: uma sobra em volta, porque a câmera ainda vai andar neste quadro
  mundo.children.forEach(function (o) {
    let r = (o.raio || 30) * o.scale; if (!o.linhas || o.sumido || o.x + r < F.l - m || o.x - r > F.r + m || o.y + r < F.t - m || o.y - r > F.b + m) return;
    let g = q.tracos[o.tinta] || (q.tracos[o.tinta] = { linhas: new Path2D(), pontos: [] }), a = o.rotate * Math.PI / 180, c = Math.cos(a) * o.scale, s = Math.sin(a) * o.scale;
    o.linhas.forEach(function (l) { q.pesos += l.length; l.forEach(function (p, i) { g.linhas[i ? "lineTo" : "moveTo"](o.x + p[0] * c - p[1] * s, o.y + p[0] * s + p[1] * c); }); }); if (o.ponto) g.pontos.push([o.x, o.y, o.ponto]);
  });
  if (opcoes.estrelas) q.tracos.estrela = { linhas: new Path2D(), pontos: estrelas(F) };
  memoria.unshift(q); if (memoria.length > FOSFORO.guarda) memoria.pop();
  fantasmas = fantasmas.filter(function (f) { return ++f.n < FOSFORO.guarda; }); clarao *= 0.9;
}
function estrelas(F) {                    // sempre as mesmas em cada lugar. Estão mais longe: andam a 60% da velocidade
  let P = [], lado = 170, dx = (F.l + F.w / 2) * 0.4, dy = (F.t + F.h / 2) * 0.4;
  for (let i = Math.floor((F.l - dx) / lado) - 1; i * lado < F.r - dx + lado; i++) for (let j = Math.floor((F.t - dy) / lado) - 1; j * lado < F.b - dy + lado; j++) {
    let h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, k = Math.sin(i * 269.5 + j * 183.3) * 43758.5453; h -= Math.floor(h); k -= Math.floor(k); P.push([(i + h) * lado + dx, (j + k) * lado + dy, 0.5 + h * k * 0.9]);
  }
  return P;
}
function brilho(n) {                      // o quanto ainda brilha uma linha riscada há n quadros
  if (n === 0) return 1; let p = opcoes.rastro / 100; if (!p) return 0;
  return FOSFORO.clarao * Math.exp(-n / FOSFORO.cai) * Math.min(1, p * 3) + FOSFORO.cauda * Math.exp(-n / (3 + p * p * 58));
}
function rgb(c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }
let tons = {};
function tom(tinta, n) {                  // da cor acesa à da cauda, em 24 passos
  let C = CORES[opcoes.cor], par = C[tinta] || [C.aceso, C.cauda], id = par.join(), k = Math.min(23, Math.round(n * 1.6));
  if (!tons[id]) { let a = rgb(par[0]), b = rgb(par[1]); tons[id] = Array.from({ length: 24 }, function (v, i) { let u = 1 - Math.pow(1 - i / 23, 2); return "rgb(" + a.map(function (x, j) { return Math.round(x + (b[j] - x) * u); }) + ")"; }); }
  return tons[id][k];
}
tubo.draw = function (ctx) {
  let F = campo(), vidro = opcoes.vidro, papel = ctx.strokeStyle, C = CORES[opcoes.cor], agora = performance.now(), dt = Math.min(0.05, (agora - antes) / 1000), vazio = []; antes = agora;
  media += (dt - media) * 0.05; folga = media > 0.021 ? Math.max(0.2, folga * 0.985) : media < 0.0178 ? Math.min(1, folga * 1.004) : folga;      // se o computador não acompanha, o rastro encurta até caber
  let cor = function (tinta, n) { return vidro ? tom(tinta, n) : C[tinta] ? C[tinta][1] : opcoes.cor === "branco" || opcoes.cor === "colorido" ? papel : C.cauda; };      // sem o vidro, cores que se leem em qualquer fundo
  if (vidro) {
    ctx.fillStyle = "#030407"; ctx.fillRect(F.l - 1, F.t - 1, F.w + 2, F.h + 2);
    let g = ctx.createRadialGradient(F.l + F.w / 2, F.t + F.h / 2, 0, F.l + F.w / 2, F.t + F.h / 2, Math.hypot(F.w, F.h) * 0.55), c = rgb(C.cauda).join();
    g.addColorStop(0, "rgba(" + c + "," + (0.07 + clarao) + ")"); g.addColorStop(1, "rgba(" + c + ",0)"); ctx.fillStyle = g; ctx.fillRect(F.l - 1, F.t - 1, F.w + 2, F.h + 2);
  }
  ctx.lineJoin = ctx.lineCap = "round";
  let traco = function (g, tinta, n, luz) {
    ctx.globalAlpha = Math.min(1, luz); ctx.strokeStyle = ctx.fillStyle = cor(tinta, n); ctx.lineWidth = n ? 1.5 : 1.7; ctx.stroke(g.linhas);
    g.pontos.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], p[2] * (n ? 0.85 : 1), 0, 7); ctx.fill(); });
  };
  let limite = memoria[0] ? Math.min(FOSFORO.guarda, Math.max(14, 45000 / Math.max(1, memoria[0].pesos))) * folga : 0;
  for (let n = memoria.length - 1; n >= 0; n--) {
    let M = memoria[n], de = n > 60 ? 4 : n > 24 ? 2 : 1, b = brilho(n) * (n ? Math.max(0, Math.min(1, (limite - n) / 10)) : 1); if (!M.vista) M.vista = [F.l, F.t];
    if (b < FOSFORO.some || M.n % de) continue; b *= Math.sqrt(de);      // na cauda, menos quadros e um pouco mais fortes
    if (opcoes.preso && n) { ctx.save(); ctx.translate(F.l - M.vista[0], F.t - M.vista[1]); }      // como no tubo de verdade: a luz fica onde o feixe tocou o vidro
    for (let tinta in M.tracos) if (tinta !== "estrela" || !n || opcoes.preso) traco(M.tracos[tinta], tinta, n, n ? b * FORCA[tinta] * (tinta === "tiro" ? 1.5 : 1) : 0.45 + FORCA[tinta] * 0.55);
    if (opcoes.preso && n) ctx.restore();
  }
  let h = opcoes.halo / 100 * (vidro ? 1 : 0.45), espalha = function (g, tinta) { ctx.strokeStyle = ctx.fillStyle = cor(tinta, 9); [[11, 0.075], [5, 0.17]].forEach(function (k) { ctx.lineWidth = k[0]; ctx.globalAlpha = Math.min(1, k[1] * h * (0.5 + FORCA[tinta])); ctx.stroke(g.linhas); if (tinta !== "estrela" && tinta !== "mapa") g.pontos.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], p[2] + k[0] * 0.8, 0, 7); ctx.fill(); }); }); };
  let misto = function () { if (vidro) ctx.globalCompositeOperation = "lighter"; };
  if (h && memoria[0]) { misto(); for (let tinta in memoria[0].tracos) espalha(memoria[0].tracos[tinta], tinta); ctx.globalCompositeOperation = "source-over"; }
  ctx.translate(F.l, F.t);                // daqui em diante, o que fica parado na tela: o texto e o radar
  fantasmas.forEach(function (f) { let b = brilho(f.n) * 1.4; if (b > FOSFORO.some) traco({ linhas: f.path, pontos: vazio }, "texto", f.n, b); });
  let fixos = []; if (letreiro.path) fixos.push([{ linhas: letreiro.path, pontos: vazio }, "texto", 0.9]); if (radar) fixos.push([radar, "mapa", 0.6]);
  fixos.forEach(function (f) { traco(f[0], f[1], 0, f[2]); }); if (h) { misto(); fixos.forEach(function (f) { espalha(f[0], f[1]); }); ctx.globalCompositeOperation = "source-over"; }
  if (radar) { ctx.globalAlpha = 1; ctx.fillStyle = cor("disco", 0); radar.disco.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 2.4, 0, 7); ctx.fill(); }); }
  ctx.globalAlpha = 1;
};

// ---- as letras também são vetores: pares de algarismos (x de 0 a 4, y de 0 a 7), com um espaço onde o feixe se apaga ----
const LETRAS = { A: "0602204246 0444", B: "06003041423303 3344453606", C: "40000646", "Ç": "40000646 2617", D: "00204244260600", E: "40000646 0333", F: "400006 0333", G: "41400006464323", H: "0006 4046 0343", I: "0040 2026 0646", J: "40460604", K: "0006 400346", L: "000646", M: "0600224046", N: "06004640", O: "0040460600", P: "0600404303", Q: "004044260600 2446", R: "0600404303 1346", S: "400003434606", T: "0040 2026", U: "00064640", V: "002640", W: "0006244640", X: "0046 4006", Y: "002240 2226", Z: "00400646",
  0: "0040460600", 1: "2026", 2: "004043030646", 3: "00404606 0343", 4: "000343 4046", 5: "400003434606", 6: "0006464303", 7: "004046", 8: "0040460600 0343", 9: "4303004046" };
LETRAS["^"] = "062046 1434";              // o desenho da nave, para contar as vidas
function escrever(tracos, texto, x, y, tam, alinha) {      // tam: a altura. alinha: 0 esquerda, 0.5 centro, 1 direita
  let u = tam / 6, larg = texto.length * 6 * u - 2 * u; x -= larg * alinha;
  for (let i = 0; i < texto.length; i++) (LETRAS[texto[i]] || "").split(" ").forEach(function (l) { let t = []; for (let k = 0; k < l.length; k += 2) t.push([x + (i * 6 + +l[k]) * u, y + l[k + 1] * u]); if (t.length > 1) tracos.push(t); });
}
function textos() {                       // as posições são contadas a partir do canto da tela
  let F = campo(), k = Math.min(1, F.w / 760), cx = F.w / 2, cy = F.h / 2, T = [], ate = Infinity, pisca = Math.floor(tempo / 32) % 2 === 0, sig = [estado, pausa, pontos, vidas, recorde, Math.round(F.w), Math.round(F.h)];
  if (estado !== "menu") { escrever(T, String(pontos), 26 * k, 24 * k, 26 * k, 0); if (vidas > 0) escrever(T, vidas > 8 ? "^ " + vidas : "^".repeat(vidas), 26 * k, 62 * k, 17 * k, 0); }
  escrever(T, String(recorde), cx, 24 * k, 13 * k, 0.5);
  if (estado === "menu") {
    escrever(T, "ASTEROIDES", cx, cy - 190 * k, 62 * k, 0.5); escrever(T, noDedo ? "DIRECIONAL GIRA E ACELERA" : "A D GIRA   W ACELERA", cx, cy + 92 * k, 14 * k, 0.5);
    escrever(T, noDedo ? "SEGURE PARA ATIRAR" : "ESPAÇO ATIRA   P PAUSA", cx, cy + 120 * k, 14 * k, 0.5); ate = tempo * 0.9;      // o feixe escreve o título aos poucos
  }
  if (estado === "fim") escrever(T, "FIM DE JOGO", cx, cy - 150 * k, 44 * k, 0.5);
  if (estado === "menu" || (estado === "fim" && tempo - desde > 60)) { sig.push(pisca); if (pisca) escrever(T, noDedo ? "TOQUE PARA COMEÇAR" : "ESPAÇO COMEÇA", cx, cy + 165 * k, 21 * k, 0.5); }
  if (pausa) escrever(T, "PAUSA", cx, cy - 150 * k, 34 * k, 0.5);
  if (ate < T.length) sig.push(Math.floor(ate)); sig = sig.join("|"); if (sig === letreiro.sig) return;
  let p = new Path2D(); T.slice(0, ate).forEach(function (l) { l.forEach(function (q, i) { p[i ? "lineTo" : "moveTo"](q[0], q[1]); }); });
  if (letreiro.path && ate >= T.length) fantasmas.push({ path: letreiro.path, n: 0 }); letreiro = { sig: sig, path: p };      // o texto que mudou também demora a sumir
}
function varrer() {                       // o radar: a nave no meio, um ponto por rocha, e um ponto maior para o disco
  if (!opcoes.mapa || estado === "menu") { radar = null; return; }
  let F = campo(), R = Math.max(42, Math.min(76, F.w * 0.1)), x = F.w - R - 22, y = R + 74 / mundo.scale, k = R / opcoes.radar, g = { linhas: new Path2D(), pontos: [], disco: [] }, a = nave.rotate * Math.PI / 180;
  for (let i = 0; i <= 24; i++) g.linhas[i ? "lineTo" : "moveTo"](x + Math.cos(i / 24 * Math.PI * 2) * R, y + Math.sin(i / 24 * Math.PI * 2) * R);
  [[6, 0], [-4, -3.4], [-4, 3.4], [6, 0]].forEach(function (p, i) { g.linhas[i ? "lineTo" : "moveTo"](x + p[0] * Math.cos(a) - p[1] * Math.sin(a), y + p[0] * Math.sin(a) + p[1] * Math.cos(a)); });
  rochas.forEach(function (r) { let dx = (r.x - nave.x) * k, dy = (r.y - nave.y) * k; if (Math.hypot(dx, dy) < R - 2) g.pontos.push([x + dx, y + dy, [0, 0.7, 1, 1.4][r.t]]); });
  if (disco) { let dx = (disco.x - nave.x) * k, dy = (disco.y - nave.y) * k, d = Math.hypot(dx, dy), q = d > R ? R / d : 1; g.disco.push([x + dx * q, y + dy * q]); }      // longe demais, ele aparece na borda, na direção em que está
  radar = g;
}

// ======================================================================== O JOGO
let estado = "menu", pausa = false, tempo = 0, desde = 0, pontos = 0, vidas = 3, disco = null, proximoDisco = 0, pulso = 0, grave = false;
let rochas = [], tiros = [], brasas = [], motor = null, sirene = null;
const noCanvas = !!document.getElementById("viewport"), noDedo = matchMedia("(hover: none) and (pointer: coarse)").matches, RAIOS = { 3: 58, 2: 31, 1: 16 }, PONTOS = { 3: 20, 2: 50, 1: 100 }, MAXIMO = 260;
function acaso(a, b) { return a + Math.random() * (b - a); }
function longe(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function objeto(tinta, linhas, x, y) { let o = newAstrObj(); o.materialState = "gaseous"; o.tinta = tinta; o.linhas = linhas; o.x = x; o.y = y; o.vx = o.vy = 0; mundo.addChild(o); return o; }
function tirar(o, lista) { if (o.parent) o.parent.removeChild(o); if (lista) { let i = lista.indexOf(o); if (i >= 0) lista.splice(i, 1); } }

// ---- a nave. As velocidades são em unidades por segundo; dt é o tempo que passou, em segundos ----
const CASCO = [[[17, 0], [-12, -10]], [[17, 0], [-12, 10]], [[-8, -8.6], [-8, 8.6]]];
let nave = objeto("nave", CASCO, 0, 0), chama = objeto("brasa", [], 0, 0), escudo = objeto("escudo", [], 0, 0); chama.sumido = true; nave.rotate = -90; nave.giro = 0; nave.volta = 0; nave.espera = 0; nave.protegida = 2.5;
escudo.linhas = Array.from({ length: 14 }, function (v, i) { let g = i / 14 * Math.PI * 2; return [[Math.cos(g) * 25, Math.sin(g) * 25], [Math.cos(g + 0.22) * 25, Math.sin(g + 0.22) * 25]]; });
nave.keyAction("a", null, "gira").keyAction("d", null, "gira").keyAction("w", null, "acelera");
nave.keyAction("space", function () { if (pausa) pausa = false; else if (estado !== "jogo" && podeComecar()) comecar(); }, "atira");
if (!noDedo) nave.keyAction("p", function () { if (estado === "jogo") pausa = !pausa; }, "pausa");
if (!noCanvas) nave.keyAction("left", null, "").keyAction("right", null, "").keyAction("up", null, "");
function podeComecar() { return estado === "menu" || (estado === "fim" && tempo - desde > 60); }
function protegida() { return estado !== "jogo" || nave.protegida > 0 || opcoes.invencivel; }
function pilotar(dt) {
  let k = nave.keyMatrix, vivo = !nave.sumido, joga = estado === "jogo", quer = joga ? (k.d || k.right ? 1 : 0) - (k.a || k.left ? 1 : 0) : 0, a;
  nave.acelera = vivo && joga && !!(k.w || k.up);
  if (vivo) {
    nave.giro += (quer * opcoes.giro - nave.giro) * (opcoes.inercia ? 1 - Math.exp(-dt / (opcoes.inercia * 0.2)) : 1); nave.rotate += nave.giro * dt; a = nave.rotate * Math.PI / 180;      // o giro demora um pouco a pegar e a parar
    if (nave.acelera) { nave.vx += Math.cos(a) * opcoes.aceleracao * dt; nave.vy += Math.sin(a) * opcoes.aceleracao * dt; }
    let f = Math.exp(-opcoes.atrito * dt), v; nave.vx *= f; nave.vy *= f; v = Math.hypot(nave.vx, nave.vy); if (v > opcoes.velmax) { nave.vx *= opcoes.velmax / v; nave.vy *= opcoes.velmax / v; }
    nave.x += nave.vx * dt; nave.y += nave.vy * dt; if (joga && nave.protegida > 0) nave.protegida -= dt; nave.espera -= dt;
    if (joga && k.space && nave.espera <= 0) {
      nave.espera = 1 / opcoes.cadencia; tocar("tiro");
      for (let i = 0; i < opcoes.leque; i++) { let g = a + (i - (opcoes.leque - 1) / 2) * 0.13; disparo(nave.x + Math.cos(a) * 18, nave.y + Math.sin(a) * 18, nave.vx + Math.cos(g) * opcoes.tirovel, nave.vy + Math.sin(g) * opcoes.tirovel, true); }
    }
  } else if (joga) {                      // volta onde caiu, assim que o lugar ficar livre
    nave.volta -= dt; let livre = !rochas.some(function (r) { return longe(r, nave) < r.raio * r.scale + 170; });
    if (nave.volta <= 0 && (livre || nave.volta < -2)) { nave.sumido = false; nave.vx = nave.vy = nave.giro = 0; nave.rotate = -90; nave.protegida = 2.5; }
  }
}
function disparo(x, y, vx, vy, meu) { let t = objeto(meu ? "tiro" : "disco", [], x, y); t.ponto = 2.1; t.vx = vx; t.vy = vy; t.meu = meu; t.foi = 0; tiros.push(t); }
function morrer() {
  if (nave.sumido || protegida()) return; nave.sumido = true; nave.volta = 1.8; vidas--; clarao = 0.1; tocar("morre");
  let a = nave.rotate * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);      // o casco se desmancha nas próprias linhas
  CASCO.concat([[[17, 0], [2, -5]], [[2, 5], [-12, 10]]]).forEach(function (l) { let mx = (l[0][0] + l[1][0]) / 2, my = (l[0][1] + l[1][1]) / 2, b = brasa(nave.x + mx * c - my * s, nave.y + mx * s + my * c, acaso(1.6, 2.6)); b.tinta = "nave"; b.linhas = [[[l[0][0] - mx, l[0][1] - my], [l[1][0] - mx, l[1][1] - my]]]; b.rotate = nave.rotate; b.giro = acaso(-180, 180); b.vx = nave.vx * 0.4 + acaso(-50, 50); b.vy = nave.vy * 0.4 + acaso(-50, 50); });
  soltarBrasas(nave.x, nave.y, 16, 190); if (vidas <= 0) { estado = "fim"; desde = tempo; } guardar();
}

// ---- rochas ----
function contorno() { let n = 10 + Math.floor(Math.random() * 3), p = []; for (let i = 0; i < n; i++) { let a = (i + acaso(-0.28, 0.28)) / n * Math.PI * 2, r = Math.random() < 0.25 ? acaso(0.5, 0.68) : acaso(0.84, 1.06); p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; }
function novaRocha(x, y, t, ang) {
  let p = contorno().map(function (q) { return [q[0] * RAIOS[t], q[1] * RAIOS[t]]; }), v = acaso(0.5, 1.35) * (t === 3 ? 0.8 : t === 2 ? 1.2 : 1.6), o = objeto("rocha", [p.concat([p[0]])], x, y);
  o.pontas = p; o.raio = RAIOS[t] * 1.06; o.t = t; o.dx = Math.cos(ang) * v; o.dy = Math.sin(ang) * v; o.gx = o.gy = 0; o.giro = acaso(-50, 50); o.scale = opcoes.asttam; rochas.push(o); return o;      // dx, dy: relativos, para a régua de velocidade valer na hora
}
function semear() {                       // o campo inicial: algumas já à vista, longe da nave, e as outras em volta
  rochas.slice().forEach(function (r) { tirar(r, rochas); }); let F = campo(), feitas = 0;
  for (let i = 0; i < 40 && feitas < Math.min(5, opcoes.quantidade); i++) { let p = { x: acaso(F.l, F.r), y: acaso(F.t, F.b) }; if (longe(p, nave) > 230) { novaRocha(p.x, p.y, 3, acaso(0, 7)); feitas++; } }
  for (let i = feitas; i < opcoes.quantidade; i++) { let a = acaso(0, 7), d = Math.sqrt(acaso(0.05, 1)) * 2000; novaRocha(nave.x + Math.cos(a) * d, nave.y + Math.sin(a) * d, Math.random() < 0.7 ? 3 : 2, acaso(0, 7)); }
}
function pontoFora() {                    // um lugar em volta da nave, fora da vista
  let F = campo(), perto = Math.max(900, Math.hypot(F.w, F.h) / 2 + 120), fim = Math.min(opcoes.distancia - 200, Math.max(2000, perto + 700)); perto = Math.min(perto, fim - 100);
  for (let i = 0; i < 12; i++) { let a = acaso(0, 7), d = acaso(perto, fim), x = nave.x + Math.cos(a) * d, y = nave.y + Math.sin(a) * d; if (x < F.l - 190 || x > F.r + 190 || y < F.t - 190 || y > F.b + 190) return { x: x, y: y }; } return null;
}
function repor() {                        // é o que faz o espaço não ter fim: mantém a quantidade pedida perto da nave, aonde quer que ela vá
  let perto = 0; rochas.forEach(function (r) { if (longe(r, nave) < 2000) perto += r.t === 3 ? 1 : r.t === 2 ? 0.5 : 0.25; });
  for (let k = 0; k < 3 && perto + 1 <= opcoes.quantidade && rochas.length < MAXIMO; k++, perto++) { let p = pontoFora(); if (!p) return; novaRocha(p.x, p.y, Math.random() < 0.75 ? 3 : 2, Math.atan2(nave.y + acaso(-700, 700) - p.y, nave.x + acaso(-700, 700) - p.x)); }
}
function dentroDa(r, x, y) {              // o ponto (x, y) do mundo está dentro do contorno da rocha?
  let a = -r.rotate * Math.PI / 180, c = Math.cos(a) / r.scale, s = Math.sin(a) / r.scale, px = (x - r.x) * c - (y - r.y) * s, py = (x - r.x) * s + (y - r.y) * c, P = r.pontas, d = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > py !== P[j][1] > py && px < (P[j][0] - P[i][0]) * (py - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d;
}
function bateNave(r) {
  if (longe(r, nave) > r.raio * r.scale + 18) return false; let a = nave.rotate * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [[17, 0], [-11, -9], [-11, 9], [-8, 0], [3, -5], [3, 5]].some(function (p) { return dentroDa(r, nave.x + p[0] * c - p[1] * s, nave.y + p[0] * s + p[1] * c); });
}
function quebrar(r, meu) {
  tirar(r, rochas); let d = longe(r, nave), n = opcoes.fragmentos; if (d < 1600) soltarBrasas(r.x, r.y, 6 + r.t * 4, 60 + r.t * 36); clarao = Math.max(clarao, r.t * 0.018 * Math.max(0, 1 - d / 1500)); tocar("quebra", r.t, d); if (meu) marcar(PONTOS[r.t]);
  if (r.t > 1) for (let k = 0; k < n && rochas.length < MAXIMO + 60; k++) { let g = Math.atan2(r.dy, r.dx) + (n === 1 ? 0 : (k / (n - 1) - 0.5) * 2.2) + acaso(-0.35, 0.35), q = r.raio * r.scale * 0.4; novaRocha(r.x + Math.cos(g) * q, r.y + Math.sin(g) * q, r.t - 1, g); }
}
function brasa(x, y, dura) { let b = objeto("brasa", [], x, y); b.dura = dura; b.giro = 0; b.raio = 12; brasas.push(b); return b; }
function soltarBrasas(x, y, n, forca) { for (let i = 0; i < n && brasas.length < 160; i++) { let b = brasa(x, y, acaso(0.25, 0.8)), a = Math.random() * 7, v = acaso(0.2, 1) * forca; b.ponto = 0.95; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; } }
function marcar(n) { let antes = Math.floor(pontos / 10000); pontos += n; if (pontos > recorde) recorde = pontos; if (Math.floor(pontos / 10000) > antes) { vidas++; tocar("vida"); } }

// ---- o disco voador ----
const DISCO = [[[-24, 3], [-9, -6], [9, -6], [24, 3], [9, 11], [-9, 11], [-24, 3], [24, 3]], [[-9, -6], [-5, -15], [5, -15], [9, -6]]];
function tirarDisco(estourou, meu) {
  if (sirene) sirene.stop(); sirene = null; if (estourou) { let d = longe(disco, nave); if (d < 1600) { soltarBrasas(disco.x, disco.y, 20, 190); clarao = Math.max(clarao, 0.06 * Math.max(0, 1 - d / 1500)); } tocar("quebra", 2, d); if (meu) marcar(disco.pequeno ? 1000 : 200); }
  tirar(disco); disco = null; proximoDisco = opcoes.discocada * acaso(0.7, 1.3);
}
function voarDisco(dt) {
  if (!disco) {
    if (estado !== "jogo") return; proximoDisco = Math.min(proximoDisco, opcoes.discocada * 1.3) - dt; if (proximoDisco > 0) return; let p = pontoFora(); if (!p) return;
    disco = objeto("disco", DISCO, p.x, p.y); disco.pequeno = Math.random() < Math.min(0.7, 0.15 + pontos / 20000); disco.scale = disco.pequeno ? 0.6 : 1; disco.raio = 26; disco.rumo = disco.muda = 0; disco.recarga = 1.2; disco.dura = 45; return;
  }
  let d = longe(disco, nave), a = Math.atan2(nave.y - disco.y, nave.x - disco.x), r = disco.raio * disco.scale; disco.muda -= dt; disco.dura -= dt;
  if (disco.muda <= 0) { disco.muda = acaso(0.8, 2.2); disco.rumo = a + acaso(-1, 1) * (d < 450 ? 2.4 : 0.8); } if (disco.dura < 0 || estado !== "jogo") disco.rumo = a + Math.PI;      // cansou: vai embora
  let k = 1 - Math.exp(-dt * 3.5); disco.vx += (Math.cos(disco.rumo) * opcoes.discovel - disco.vx) * k; disco.vy += (Math.sin(disco.rumo) * opcoes.discovel - disco.vy) * k; disco.x += disco.vx * dt; disco.y += disco.vy * dt;      // muda de rumo com inércia
  disco.recarga -= dt * opcoes.discocadencia;
  if (disco.recarga <= 0) { disco.recarga = 1; if (!nave.sumido && estado === "jogo" && d < 1000) { let g = Math.atan2(nave.y + nave.vy * d / 520 - disco.y, nave.x + nave.vx * d / 520 - disco.x) + acaso(-1, 1) * (1 - opcoes.pontaria / 100) * 1.1; disparo(disco.x + Math.cos(g) * r, disco.y + Math.sin(g) * r, Math.cos(g) * 520, Math.sin(g) * 520, false); tocar("tiroDisco", 0, d); } }
  if (!nave.sumido && !protegida() && d < r + 10) { tirarDisco(true, true); morrer(); return; }
  if (d > Math.min(opcoes.distancia, disco.dura < 0 || estado !== "jogo" ? 2500 : 6000)) { tirarDisco(false); return; }
  let q = d < 1600 && rochas.find(function (q) { return longe(q, disco) < q.raio * q.scale * 0.78 + r * 0.7; }); if (q) { quebrar(q, false); tirarDisco(true, false); }
}

// ---- um passo do jogo ----
function passo(dt) {
  pilotar(dt);
  for (let i = rochas.length - 1; i >= 0; i--) {
    let r = rochas[i], d = longe(r, nave); if (!r || d > opcoes.distancia) { if (r) tirar(r, rochas); continue; } r.scale = opcoes.asttam;
    if (opcoes.atracao && !nave.sumido) { let g = opcoes.atracao * 220 / Math.max(d, 220) * dt / (d || 1); r.gx += (nave.x - r.x) * g; r.gy += (nave.y - r.y) * g; let v = Math.hypot(r.gx, r.gy); if (v > 450) { r.gx *= 450 / v; r.gy *= 450 / v; } } else { r.gx *= 1 - 0.8 * dt; r.gy *= 1 - 0.8 * dt; }
    r.x += (r.dx * opcoes.astvel + r.gx) * dt; r.y += (r.dy * opcoes.astvel + r.gy) * dt; r.rotate += r.giro * dt;
    if (!nave.sumido && !protegida() && bateNave(r)) { quebrar(r, true); morrer(); }
  }
  voarDisco(dt);
  tiros.slice().forEach(function (t) {
    t.x += t.vx * dt; t.y += t.vy * dt; t.foi += Math.hypot(t.vx, t.vy) * dt; if (t.foi > (t.meu ? opcoes.tiroalcance : 1000)) { tirar(t, tiros); return; }
    let r = rochas.find(function (r) { return longe(r, t) < r.raio * r.scale + 14 && [0, 0.5].some(function (k) { return dentroDa(r, t.x - t.vx * dt * k, t.y - t.vy * dt * k); }); }); if (r) { tirar(t, tiros); quebrar(r, t.meu); return; }
    if (t.meu && disco && longe(disco, t) < disco.raio * disco.scale + 3) { tirar(t, tiros); tirarDisco(true, true); } else if (!t.meu && !nave.sumido && !protegida() && longe(nave, t) < 13) { tirar(t, tiros); morrer(); }
  });
  brasas.slice().forEach(function (b) { b.x += b.vx * dt; b.y += b.vy * dt; b.rotate += b.giro * dt; b.dura -= dt; if (b.dura < 0) tirar(b, brasas); });
}
function comecar() {
  tiros.concat(brasas).forEach(function (o) { tirar(o); }); tiros = []; brasas = []; if (disco) tirarDisco(false);
  estado = "jogo"; desde = tempo; pontos = 0; vidas = 3; nave.vx = nave.vy = nave.giro = 0; nave.rotate = -90; nave.sumido = false; nave.protegida = 2.5; nave.espera = 0.3; proximoDisco = opcoes.discocada * 0.6; semear(); tocar("vida");
}
function mirar() {                        // a câmera. Com folga, ela só anda quando a nave sai do meio da tela, e chega macia
  let F = campo(), dx = nave.x - olho.x, dy = nave.y - olho.y, mx = opcoes.camera === "centro" ? 0 : F.w * 0.14, my = opcoes.camera === "centro" ? 0 : F.h * 0.13, k = opcoes.camera === "centro" ? 0.22 : 0.11;
  olho.x += (dx > mx ? dx - mx : dx < -mx ? dx + mx : 0) * k; olho.y += (dy > my ? dy - my : dy < -my ? dy + my : 0) * k;
}
mundo.onEnterFrame = function () {
  if (!palco) return; tempo++; ajustar(); let anda = !pausa;
  if (anda) { if (tempo % 10 === 0) repor(); let dt = opcoes.tempo / 60, n = Math.ceil(opcoes.tempo * 2); for (let i = 0; i < n; i++) passo(dt / n); mirar(); }
  escudo.sumido = nave.sumido || !protegida(); escudo.x = nave.x; escudo.y = nave.y; if (anda) escudo.rotate -= 0.7;
  chama.sumido = !nave.acelera || pausa || nave.sumido || tempo % 4 > 2; chama.x = nave.x; chama.y = nave.y; chama.rotate = nave.rotate; chama.linhas = [[[-9, -5], [-17 - Math.random() * 11, 0], [-9, 5]]];
  if (nave.acelera && anda && !motor && opcoes.som) motor = palco.playSound({ wave: "bits", from: 1500, time: 1, volume: 0.05 * VOLUMES[opcoes.volume], loop: true }); else if (motor && (!nave.acelera || !anda || !opcoes.som)) { motor.stop(); motor = null; }
  let perto = disco && anda && opcoes.som ? Math.max(0, 1 - longe(disco, nave) / 1300) : 0;      // a sirene cresce quando o disco se aproxima
  if (perto && !sirene) sirene = palco.playSound({ wave: "square", from: 500, time: 1, volume: 0.001, loop: true }); if (sirene && !perto) { sirene.stop(); sirene = null; }
  if (sirene) sirene.set({ from: (disco.pequeno ? 900 : 480) + Math.sin(tempo * (disco.pequeno ? 0.7 : 0.45)) * 190, volume: 0.022 * perto * VOLUMES[opcoes.volume] });
  if (estado === "jogo" && anda && tempo > pulso) { let n = rochas.filter(function (r) { return longe(r, nave) < 480; }).length; pulso = tempo + (n ? Math.max(16, 62 - n * 7) : 20); if (n) { grave = !grave; tocar("pulso", grave); } }      // o coração bate mais rápido quanto mais rochas houver por perto
  textos(); varrer(); capturar();
};

// ---- sons. d: a distância até a nave; longe demais, não se ouve ----
const SONS = {
  tiro: function () { return { wave: "square", from: 1250, to: 190, time: 0.15, volume: 0.04 }; },
  tiroDisco: function () { return { wave: "sawtooth", from: 760, to: 240, time: 0.16, volume: 0.04 }; },
  quebra: function (t) { return { wave: "noise", from: 2600 / t, to: 70, time: 0.2 + t * 0.17, volume: 0.11 + t * 0.03 }; },
  morre: function () { return { wave: "bits", from: 2400, to: 160, time: 1.1, volume: 0.09 }; },
  vida: function () { return { wave: "square", steps: [880, 0, 1175, 0, 1760], time: 0.36, volume: 0.035 }; },
  pulso: function (g) { return { wave: "triangle", from: g ? 82 : 98, to: g ? 60 : 72, time: 0.13, volume: 0.17 }; }
};
function tocar(n, a, d) { let k = Math.max(0, 1 - (d || 0) / 1800); if (!opcoes.som || k < 0.04) return; let s = SONS[n](a); s.volume = Math.min(0.7, s.volume * k * VOLUMES[opcoes.volume]); palco.playSound(s); }

// ---- o palco ----
mundo.addChild(olho); mundo.addChild(tubo); let medida = "";
function ajustar() { let e = palco._el, id = e.clientWidth + "x" + e.clientHeight; if (id === medida) return; medida = id; mundo.scale = Math.max(0.5, Math.min(1.5, Math.sqrt(e.clientWidth * e.clientHeight / 900000))); memoria = []; fantasmas = []; }      // o tamanho das coisas acompanha o da tela
palco = createAstrStage(mundo, "center center"); ajustar(); palco.follow(noCanvas ? nave : olho); semear();      // no Canvas Infinito, quem dá a folga é ele
palco.onMousePress = function () { if (podeComecar()) comecar(); };

// ---- a janela de opções: no Canvas Infinito, uma janela; numa página, um quadro no canto ----
function montarOpcoes(lugar) {
  let caixa = function (n, c) { return '<label style="display:flex;gap:8px;align-items:center;cursor:pointer;min-height:28px"><input type="checkbox" name="' + n + '" style="width:18px;height:18px;margin:0;flex:none">' + c.titulo + "</label>"; }, grade = "display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) 62px;gap:8px;align-items:center;min-height:28px";
  let campo = function (n) {
    let c = CAMPOS[n]; if (c.tipo === "caixa") return caixa(n, c);
    if (c.tipo === "lista") return '<label style="' + grade + '"><span>' + c.titulo + '</span><select name="' + n + '" style="grid-column:2/4;font:inherit;padding:4px;min-width:0">' + c.valores.map(function (v) { return '<option value="' + v[0] + '">' + v[1] + "</option>"; }).join("") + "</select></label>";
    return '<label style="' + grade + '"><span>' + c.titulo + '</span><input type="range" name="' + n + '" min="' + c.min + '" max="' + c.max + '" step="' + c.passo + '" style="width:100%;margin:0"><output style="text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap"></output></label>';
  };
  lugar.innerHTML = '<div style="padding:2px 14px 14px;font:13px/1.3 system-ui,sans-serif">' + GRUPOS.map(function (g) { return '<div style="font-weight:700;font-size:14px;margin:12px 0 3px">' + g[0] + "</div>" + g[1].map(function (c) { return campo(c[0]); }).join(""); }).join("") + '<button type="button" style="margin-top:12px;width:100%;min-height:36px;font:inherit;cursor:pointer">Restaurar o padrão</button></div>';
  let todos = [].slice.call(lugar.querySelectorAll("[name]")), pintar = function () { todos.forEach(function (c) { let v = opcoes[c.name]; if (c.type === "checkbox") c.checked = v; else { c.value = v; if (c.type === "range") c.nextElementSibling.textContent = String(+(+v).toFixed(2)).replace(".", ",") + CAMPOS[c.name].un; } }); };
  todos.forEach(function (c) {
    c.addEventListener("input", function () { let o = {}; o[c.name] = c.type === "checkbox" ? c.checked : c.value; definir(o); guardar(); pintar(); }); c.addEventListener("change", function () { c.blur(); });      // o blur devolve o teclado ao jogo
  });
  lugar.querySelector("button").addEventListener("click", function () { definir(padroes()); guardar(); pintar(); this.blur(); }); pintar();
}
let encerrar = palco.remove;
if (noCanvas && window.widget && !window.widget._astrVazia) {
  let v = document.getElementById("viewport"), botao = document.createElement("button"); if (exist("Opções")) remove("Opções"); window.appopcoesdojogo = function (id) { let e = document.getElementById(id); e.style.overflow = "auto"; montarOpcoes(e); };
  botao.type = "button"; botao.textContent = "Opções"; botao.style.cssText = "position:absolute;top:12px;right:12px;z-index:1;padding:9px 16px;font:600 13px system-ui,sans-serif;background:var(--win-bg,#fff);color:var(--text,#1c1c22);border:1px solid var(--win-border,#c9cbd6);border-radius:8px;cursor:pointer";
  ["pointerdown", "mousedown", "touchstart"].forEach(function (t) { botao.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
  botao.addEventListener("click", function () { botao.blur(); if (exist("Opções")) { remove("Opções"); return; } let w = Math.min(340, v.clientWidth - 24), h = Math.min(560, v.clientHeight - 130); run("Opções", "appopcoesdojogo", {}, w, h); widget("Opções", w, h, v.clientWidth - w - 12, 58); });
  palco._el.appendChild(botao); palco.remove = function () { encerrar(); botao.remove(); if (exist("Opções")) remove("Opções"); };
} else {
  let q = document.createElement("details"), pagina = palco._el === document.body; q.style.cssText = "position:" + (pagina ? "fixed" : "absolute") + ";top:10px;right:10px;z-index:3;max-width:calc(100% - 20px);max-height:calc(100% - 20px);overflow-y:auto;overscroll-behavior:contain;background:#fff;color:#26282b;border:1px solid #26282b;color-scheme:light";
  q.innerHTML = '<summary style="padding:8px 14px;font:bold 14px system-ui,sans-serif;cursor:pointer;position:sticky;top:0;background:#fff;z-index:1">Opções</summary><div style="width:330px;max-width:100%"></div>'; q.firstChild.addEventListener("click", function () { let s = this; setTimeout(function () { s.blur(); }, 0); });
  montarOpcoes(q.lastChild); palco._el.appendChild(q); palco.remove = function () { encerrar(); q.remove(); };
}