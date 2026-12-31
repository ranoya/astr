// ASTEROIDES 2: o clássico das rochas, num monitor vetorial antigo. Feito com o Asteroids Engine.
//
// Nos fliperamas vetoriais não havia pixels: um feixe riscava cada linha direto no vidro, 60 vezes por segundo. O fósforo que
// ele acendia demorava a apagar, e tudo o que se movia deixava um rastro. Aqui, cada quadro de linhas é guardado e vai se
// apagando do mesmo jeito: um clarão que cai depressa e uma cauda fraca, que demora.
//
// A e D giram · W acelera · Espaço atira · S salta para outro lugar (hiperespaço). Num celular, o salto é um botão à parte

// ---- para experimentar (60 quadros = 1 segundo) ----
const NAVE = { giro: 4.6, embalo: 0.3, empuxo: 0.13, atrito: 0.992, maxima: 9 };      // embalo: quanto o giro demora a pegar e a parar (1 = na hora)
const TIRO = { velocidade: 9.5, dura: 58, juntos: 4 };
const ROCHA = { 3: { raio: 46, vel: 0.8, pontos: 20 }, 2: { raio: 24, vel: 1.35, pontos: 50 }, 1: { raio: 12, vel: 2, pontos: 100 } };
const FOSFORO = { clarao: 0.5, cai: 2.2, cauda: 0.34, some: 0.014, guarda: 120 };     // a curva do brilho; "guarda": quantos quadros, no máximo

let opcoes = { rastro: 55, halo: 60, cor: "branco", fundo: "tubo", som: true, volume: "medio" }, recorde = 0;
try { Object.assign(opcoes, JSON.parse(localStorage.getItem("asteroides2:ajustes"))); recorde = +localStorage.getItem("asteroides2:recorde") || 0; } catch (e) {}
function guardar() { try { localStorage.setItem("asteroides2:ajustes", JSON.stringify(opcoes)); localStorage.setItem("asteroides2:recorde", recorde); } catch (e) {} }

// a cor do fósforo aceso e a da cauda, quando ele está quase apagado
const CORES = {
  branco: { nome: "Branco azulado", aceso: "#f2f8ff", cauda: "#4d7dff" },
  verde: { nome: "Verde", aceso: "#d4ffdc", cauda: "#12c24a" },
  ambar: { nome: "Âmbar", aceso: "#fff0c8", cauda: "#ff8a00" },
  colorido: { nome: "Colorido", aceso: "#eaf2ff", cauda: "#4d7dff", nave: ["#c9fbff", "#00b4e6"], tiro: ["#fff6c4", "#ff9d00"], disco: ["#ffd0dc", "#ff2f62"], brasa: ["#ffe2b8", "#ff5a1f"] }
};
const FORCA = { rocha: 0.62, nave: 0.85, tiro: 1, disco: 0.85, brasa: 0.8, texto: 0.7 };      // o feixe riscava umas coisas com mais força que outras
const VOLUMES = { baixo: 1, medio: 2.2, alto: 4 };
if (!CORES[opcoes.cor]) opcoes.cor = "branco"; if (!VOLUMES[opcoes.volume]) opcoes.volume = "medio";

// ======================================================================== O TUBO
// Nenhum objeto do jogo usa draw: cada um só diz quais são as suas linhas (obj.linhas) e com que tinta. A cada quadro, o tubo as
// junta num traçado, já no lugar certo, e o põe no começo da memória. Desenhar é riscar de novo a memória, do mais velho ao mais novo.
let mundo = newAstrObj(), palco = null; mundo.materialState = "gaseous";
let tubo = newAstrObj(); tubo.materialState = "gaseous"; tubo.autosize = false; tubo.width = tubo.height = 10;
let memoria = [], fantasmas = [], letreiro = { sig: "", path: null }, clarao = 0;

function campo() { let s = mundo.scale; return { l: palco.left / s, r: palco.right / s, t: palco.top / s, b: palco.bottom / s, w: palco.width / s, h: palco.height / s }; }
function riscar(path, o, dx, dy) {        // as linhas do objeto, giradas e no lugar
  let a = o.rotate * Math.PI / 180, c = Math.cos(a) * o.scale, s = Math.sin(a) * o.scale, x = o.x + dx, y = o.y + dy;
  o.linhas.forEach(function (l) { l.forEach(function (p, i) { path[i ? "lineTo" : "moveTo"](x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c); }); });
}
function capturar() {
  let q = {}, F = campo();
  mundo.children.forEach(function (o) {
    if (!o.linhas || o.sumido) return;
    let g = q[o.tinta] || (q[o.tinta] = { linhas: new Path2D(), pontos: [] }), r = o.raio || 20;
    let xs = [0], ys = [0]; if (o.x - r < F.l) xs.push(F.w); if (o.x + r > F.r) xs.push(-F.w); if (o.y - r < F.t) ys.push(F.h); if (o.y + r > F.b) ys.push(-F.h);
    xs.forEach(function (dx) { ys.forEach(function (dy) { riscar(g.linhas, o, dx, dy); if (o.ponto) g.pontos.push([o.x + dx, o.y + dy, o.ponto]); }); });      // na borda, aparece dos dois lados
  });
  memoria.unshift({ n: tempo, tracos: q }); if (memoria.length > FOSFORO.guarda) memoria.pop();
  fantasmas = fantasmas.filter(function (f) { return ++f.n < FOSFORO.guarda; }); clarao *= 0.9;
}
function brilho(n) {                      // o quanto ainda brilha uma linha riscada há n quadros
  if (n === 0) return 1; let p = opcoes.rastro / 100; if (!p) return 0;
  return FOSFORO.clarao * Math.exp(-n / FOSFORO.cai) * Math.min(1, p * 3) + FOSFORO.cauda * Math.exp(-n / (3 + p * p * 58));
}
function rgb(c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }
let tons = {};                            // da cor acesa à da cauda, em 24 passos
function tom(tinta, n) {
  let C = CORES[opcoes.cor], par = C[tinta] || [C.aceso, C.cauda], id = par.join(), k = Math.min(23, Math.round(n * 1.6));
  if (!tons[id]) { let a = rgb(par[0]), b = rgb(par[1]); tons[id] = Array.from({ length: 24 }, function (v, i) { let u = 1 - Math.pow(1 - i / 23, 2); return "rgb(" + a.map(function (x, j) { return Math.round(x + (b[j] - x) * u); }) + ")"; }); }
  return tons[id][k];
}
tubo.draw = function (ctx) {
  let F = campo(), vidro = opcoes.fundo === "tubo", papel = ctx.strokeStyle, C = CORES[opcoes.cor];      // papel: a cor do texto da página, para o fundo transparente
  let cor = function (tinta, n) { return vidro ? tom(tinta, n) : C[tinta] ? C[tinta][1] : papel; };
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
  for (let n = memoria.length - 1; n >= 0; n--) {
    let b = brilho(n), M = memoria[n], de = n > 60 ? 4 : n > 24 ? 2 : 1; if (b < FOSFORO.some || M.n % de) continue; b *= Math.sqrt(de);      // na cauda, menos quadros e um pouco mais fortes
    for (let tinta in M.tracos) traco(M.tracos[tinta], tinta, n, n ? b * FORCA[tinta] * (tinta === "tiro" ? 1.5 : 1) : 0.45 + FORCA[tinta] * 0.55);
  }
  let vazio = [];
  fantasmas.forEach(function (f) { let b = brilho(f.n) * 1.4; if (b > FOSFORO.some) traco({ linhas: f.path, pontos: vazio }, "texto", f.n, b); });      // o texto que mudou também demora a sumir
  if (letreiro.path) traco({ linhas: letreiro.path, pontos: vazio }, "texto", 0, 0.9);
  // o halo: a luz que se espalha dentro do vidro
  let h = opcoes.halo / 100 * (vidro ? 1 : 0.45); if (h && memoria[0]) {
    if (vidro) ctx.globalCompositeOperation = "lighter";
    let espalha = function (g, tinta) { ctx.strokeStyle = ctx.fillStyle = cor(tinta, 9); [[11, 0.075], [5, 0.17]].forEach(function (k) { ctx.lineWidth = k[0]; ctx.globalAlpha = Math.min(1, k[1] * h * (0.5 + FORCA[tinta])); ctx.stroke(g.linhas); g.pontos.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], p[2] + k[0] * 0.8, 0, 7); ctx.fill(); }); }); };
    for (let tinta in memoria[0].tracos) espalha(memoria[0].tracos[tinta], tinta); if (letreiro.path) espalha({ linhas: letreiro.path, pontos: vazio }, "texto");
    ctx.globalCompositeOperation = "source-over";
  }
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
function textos() {
  let F = campo(), k = Math.min(1, F.w / 760), cx = F.l + F.w / 2, cy = F.t + F.h / 2, dedo = noDedo, T = [], sig = [estado, pontos, vidas, onda, Math.round(F.l), Math.round(F.t), Math.round(F.w), Math.round(F.h)], ate = Infinity;
  let pisca = Math.floor(tempo / 32) % 2 === 0;
  if (estado !== "menu") { escrever(T, String(pontos), F.l + 26 * k, F.t + 24 * k, 26 * k, 0); if (vidas > 0) escrever(T, "^".repeat(Math.min(vidas, 8)), F.l + 26 * k, F.t + 62 * k, 17 * k, 0); }
  escrever(T, String(recorde), cx, F.t + 24 * k, 13 * k, 0.5);
  if (estado === "menu") { escrever(T, "ASTEROIDES 2", cx, cy - 74 * k, 56 * k, 0.5); escrever(T, dedo ? "DIRECIONAL GIRA E ACELERA" : "A D GIRA  W ACELERA  S SALTA", cx, cy + 12 * k, 13 * k, 0.5); ate = tempo * 0.9; }      // o feixe escreve o título aos poucos
  if (estado === "fim") escrever(T, "FIM DE JOGO", cx, cy - 60 * k, 44 * k, 0.5);
  if (estado === "menu" || (estado === "fim" && tempo - desde > 70)) { sig.push(pisca); if (pisca) escrever(T, dedo ? "TOQUE PARA COMEÇAR" : "ESPAÇO COMEÇA", cx, cy + 50 * k, 20 * k, 0.5); }
  if (estado === "jogo" && tempo - desdeOnda < 90) { sig.push("onda"); escrever(T, "ONDA " + onda, cx, cy - 120 * k, 24 * k, 0.5); }
  if (ate < T.length) sig.push(Math.floor(ate)); sig = sig.join("|"); if (sig === letreiro.sig) return;
  let p = new Path2D(); T.slice(0, ate).forEach(function (l) { l.forEach(function (q, i) { p[i ? "lineTo" : "moveTo"](q[0], q[1]); }); });
  if (letreiro.path && ate >= T.length) fantasmas.push({ path: letreiro.path, n: 0 }); letreiro = { sig: sig, path: p };
}

// ======================================================================== O JOGO
let estado = "menu", tempo = 0, desde = 0, onda = 0, desdeOnda = 0, pontos = 0, vidas = 3, disco = null, proximoDisco = 0, pulso = 0, grave = false, limpou = 0;
let rochas = [], tiros = [], motor = null, sirene = null;
const noCanvas = !!document.getElementById("viewport"), noDedo = matchMedia("(hover: none) and (pointer: coarse)").matches;
function acaso(a, b) { return a + Math.random() * (b - a); }
function objeto(tinta, linhas, x, y) { let o = newAstrObj(); o.materialState = "gaseous"; o.tinta = tinta; o.linhas = linhas; o.x = x; o.y = y; o.vx = o.vy = 0; mundo.addChild(o); return o; }
function tirar(o, lista) { if (o.parent) o.parent.removeChild(o); if (lista) { let i = lista.indexOf(o); if (i >= 0) lista.splice(i, 1); } }
function andar(o) { let F = campo(); o.x += o.vx; o.y += o.vy; if (o.x < F.l) o.x += F.w; else if (o.x > F.r) o.x -= F.w; if (o.y < F.t) o.y += F.h; else if (o.y > F.b) o.y -= F.h; if (o.x < F.l || o.x > F.r) o.x = acaso(F.l, F.r); if (o.y < F.t || o.y > F.b) o.y = acaso(F.t, F.b); }
function falta(a, b) {                    // de a até b, pelo caminho mais curto: a tela dá a volta
  let F = campo(), x = b.x - a.x, y = b.y - a.y; if (x > F.w / 2) x -= F.w; else if (x < -F.w / 2) x += F.w; if (y > F.h / 2) y -= F.h; else if (y < -F.h / 2) y += F.h; return { x: x, y: y, d: Math.hypot(x, y) };
}

// ---- a nave ----
const CASCO = [[[17, 0], [-12, -10]], [[17, 0], [-12, 10]], [[-8, -8.6], [-8, 8.6]]];
let nave = objeto("nave", CASCO, 0, 0); nave.sumido = true; nave.rotate = -90; nave.giro = 0; nave.volta = 0; nave.protegida = 0;
let chama = objeto("brasa", [], 0, 0); chama.sumido = true;
nave.keyAction("a", null, "gira").keyAction("d", null, "gira").keyAction("w", null, "acelera");
nave.keyAction("space", function () { if (estado === "jogo") atirar(); else if (estado === "menu" || tempo - desde > 70) comecar(); }, "atira");
nave.keyAction(noDedo ? "h" : "s", function () { if (estado !== "jogo" || nave.sumido) return; soltarBrasas(nave.x, nave.y, 14, 2.4); nave.sumido = true; nave.volta = 34; nave.salto = true; tocar("salto"); }, "salta");
if (!noCanvas) { nave.keyAction("left", null, "").keyAction("right", null, "").keyAction("up", null, ""); }
function pilotar() {
  let k = nave.keyMatrix, quer = (k.d || k.right ? 1 : 0) - (k.a || k.left ? 1 : 0), acelera = (k.w || k.up) && !nave.sumido && estado === "jogo";
  nave.giro += (quer * NAVE.giro - nave.giro) * NAVE.embalo;
  if (nave.sumido) { if (estado === "jogo") voltar(); }
  else {
    nave.rotate += nave.giro; let a = nave.rotate * Math.PI / 180;
    if (acelera) { nave.vx += Math.cos(a) * NAVE.empuxo; nave.vy += Math.sin(a) * NAVE.empuxo; }
    nave.vx *= NAVE.atrito; nave.vy *= NAVE.atrito; let v = Math.hypot(nave.vx, nave.vy); if (v > NAVE.maxima) { nave.vx *= NAVE.maxima / v; nave.vy *= NAVE.maxima / v; }
    andar(nave); if (nave.protegida) nave.protegida--;
    if (!nave.protegida) for (let r of rochas) if (bateNave(r)) { quebrar(r, true); morrer(); break; }
  }
  chama.sumido = !acelera || nave.sumido || tempo % 4 > 1; chama.x = nave.x; chama.y = nave.y; chama.rotate = nave.rotate; chama.linhas = [[[-9, -5], [-17 - Math.random() * 11, 0], [-9, 5]]];
  if (acelera && !motor && opcoes.som) motor = palco.playSound({ wave: "bits", from: 1500, time: 1, volume: 0.05 * VOLUMES[opcoes.volume], loop: true }); else if (!acelera && motor) { motor.stop(); motor = null; }
}
function voltar() {                       // depois de morrer, espera o centro ficar livre; no salto, cai em qualquer lugar
  if (--nave.volta > 0) return; let F = campo();
  if (nave.salto) { nave.x = acaso(F.l + 60, F.r - 60); nave.y = acaso(F.t + 60, F.b - 60); nave.vx *= 0.3; nave.vy *= 0.3; nave.protegida = 18; }
  else {
    let c = { x: F.l + F.w / 2, y: F.t + F.h / 2 }; if (nave.volta > -240 && rochas.some(function (r) { return falta(c, r).d < r.raio + 110; })) return;
    nave.x = c.x; nave.y = c.y; nave.vx = nave.vy = 0; nave.rotate = -90; nave.giro = 0; nave.protegida = 110;
  }
  nave.salto = false; nave.sumido = false;
}
function atirar() {
  if (nave.sumido || tiros.filter(function (t) { return t.meu; }).length >= TIRO.juntos) return; let a = nave.rotate * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  disparo(nave.x + c * 18, nave.y + s * 18, nave.vx + c * TIRO.velocidade, nave.vy + s * TIRO.velocidade, true); tocar("tiro");
}
function disparo(x, y, vx, vy, meu) { let t = objeto(meu ? "tiro" : "disco", [], x, y); t.ponto = 2.1; t.vx = vx; t.vy = vy; t.meu = meu; t.dura = TIRO.dura; tiros.push(t); }
function morrer() {
  nave.sumido = true; nave.salto = false; nave.volta = 110; vidas--; clarao = 0.1; tocar("morre");
  let a = nave.rotate * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);      // o casco se desmancha nas próprias linhas
  CASCO.concat([[[17, 0], [2, -5]], [[2, 5], [-12, 10]]]).forEach(function (l) { let mx = (l[0][0] + l[1][0]) / 2, my = (l[0][1] + l[1][1]) / 2, b = brasa(nave.x + mx * c - my * s, nave.y + mx * s + my * c, 100 + Math.random() * 50); b.tinta = "nave"; b.linhas = [[[l[0][0] - mx, l[0][1] - my], [l[1][0] - mx, l[1][1] - my]]]; b.rotate = nave.rotate; b.giro = acaso(-3, 3); b.vx = nave.vx * 0.4 + acaso(-0.8, 0.8); b.vy = nave.vy * 0.4 + acaso(-0.8, 0.8); });
  soltarBrasas(nave.x, nave.y, 16, 3);
  if (vidas <= 0) { estado = "fim"; desde = tempo; if (pontos > recorde) recorde = pontos; guardar(); }
}

// ---- rochas e estilhaços ----
function contorno() { let n = 10 + Math.floor(Math.random() * 3), p = []; for (let i = 0; i < n; i++) { let a = (i + acaso(-0.28, 0.28)) / n * Math.PI * 2, r = Math.random() < 0.25 ? acaso(0.5, 0.68) : acaso(0.84, 1.06); p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; }
function novaRocha(x, y, t, ang) {
  let R = ROCHA[t], o, p = contorno().map(function (q) { return [q[0] * R.raio, q[1] * R.raio]; }), v = R.vel * acaso(0.65, 1.35) * (1 + Math.min(onda, 10) * 0.045);
  o = objeto("rocha", [p.concat([p[0]])], x, y); o.pontas = p; o.raio = R.raio * 1.06; o.t = t; o.vx = Math.cos(ang) * v; o.vy = Math.sin(ang) * v; o.giro = acaso(-0.7, 0.7); rochas.push(o); return o;
}
function dentroDa(r, x, y) {              // o ponto (x, y), contado a partir do centro da rocha, está dentro do contorno?
  let a = -r.rotate * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), px = x * c - y * s, py = x * s + y * c, P = r.pontas, d = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > py !== P[j][1] > py && px < (P[j][0] - P[i][0]) * (py - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d;
}
function bateNave(r) {
  let f = falta(r, nave); if (f.d > r.raio + 18) return false; let a = nave.rotate * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [[17, 0], [-11, -9], [-11, 9], [-8, 0], [3, -5], [3, 5]].some(function (p) { return dentroDa(r, f.x + p[0] * c - p[1] * s, f.y + p[0] * s + p[1] * c); });
}
function atingeRocha(t) {                 // confere o caminho todo do quadro, para o tiro não pular uma rocha pequena
  for (let r of rochas) { let f = falta(r, t); if (f.d > r.raio + 12) continue; for (let k = 0; k <= 1; k += 0.25) if (dentroDa(r, f.x - t.vx * k, f.y - t.vy * k)) return r; } return null;
}
function quebrar(r, meu) {
  tirar(r, rochas); soltarBrasas(r.x, r.y, 6 + r.t * 4, 1 + r.t * 0.6); clarao = Math.max(clarao, r.t * 0.018); tocar("quebra", r.t); if (meu) marcar(ROCHA[r.t].pontos);
  if (r.t > 1) { let a = Math.atan2(r.vy, r.vx), d = acaso(0.4, 1.1); novaRocha(r.x, r.y, r.t - 1, a + d); novaRocha(r.x, r.y, r.t - 1, a - acaso(0.4, 1.1)); }
}
let brasas = [];
function brasa(x, y, dura) { let b = objeto("brasa", [], x, y); b.dura = dura; b.giro = 0; brasas.push(b); return b; }
function soltarBrasas(x, y, n, forca) { for (let i = 0; i < n && brasas.length < 160; i++) { let b = brasa(x, y, acaso(16, 46)), a = Math.random() * 7, v = acaso(0.2, 1) * forca; b.ponto = 0.95; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; } }
function marcar(n) { let antes = Math.floor(pontos / 10000); pontos += n; if (Math.floor(pontos / 10000) > antes) { vidas++; tocar("vida"); } }

// ---- o disco voador ----
const DISCO = [[[-24, 3], [-9, -6], [9, -6], [24, 3], [9, 11], [-9, 11], [-24, 3], [24, 3]], [[-9, -6], [-5, -15], [5, -15], [9, -6]]];
function chamarDisco() {
  let F = campo(), lado = Math.random() < 0.5 ? 1 : -1, pequeno = Math.random() < Math.min(0.8, pontos / 16000); disco = objeto("disco", DISCO, lado > 0 ? F.l + 2 : F.r - 2, acaso(F.t + F.h * 0.15, F.b - F.h * 0.2));
  disco.scale = pequeno ? 0.58 : 1; disco.pequeno = pequeno; disco.raio = 24 * disco.scale; disco.vx = lado * (pequeno ? 2.3 : 1.7); disco.muda = 50; disco.recarga = 60; disco.foi = 0; disco.querY = 0;
  if (opcoes.som) sirene = palco.playSound({ wave: "square", from: 500, time: 1, volume: 0.02 * VOLUMES[opcoes.volume], loop: true });
}
function tirarDisco(estourou) { if (sirene) sirene.stop(); sirene = null; if (estourou) { soltarBrasas(disco.x, disco.y, 20, 3); clarao = 0.06; tocar("quebra", 2); } tirar(disco); disco = null; proximoDisco = tempo + acaso(620, 1200); }
function voarDisco() {
  if (!disco) { if (estado === "jogo" && tempo > proximoDisco && rochas.length) chamarDisco(); return; }
  if (--disco.muda < 0) { disco.muda = acaso(35, 80); disco.querY = [-1.5, 0, 1.5][Math.floor(Math.random() * 3)]; } disco.vy += (disco.querY - disco.vy) * 0.06;      // muda de rumo com inércia
  let F = campo(); disco.foi += Math.abs(disco.vx); andar(disco); if (sirene) sirene.set({ from: (disco.pequeno ? 900 : 480) + Math.sin(tempo * (disco.pequeno ? 0.7 : 0.45)) * 190 });
  if (disco.foi > F.w - 6 || estado !== "jogo") { tirarDisco(false); return; }
  if (--disco.recarga < 0) { disco.recarga = disco.pequeno ? 52 : 72; let f = falta(disco, nave), a = disco.pequeno && !nave.sumido ? Math.atan2(f.y, f.x) + acaso(-1, 1) * Math.max(0.05, 0.4 - pontos / 60000) : Math.random() * 7; disparo(disco.x + Math.cos(a) * disco.raio, disco.y + Math.sin(a) * disco.raio, Math.cos(a) * 6.5, Math.sin(a) * 6.5, false); tocar("tiroDisco"); }
  let r = rochas.find(function (r) { return falta(r, disco).d < r.raio * 0.8 + disco.raio * 0.6; }); if (r) { quebrar(r, false); tirarDisco(true); return; }
  if (!nave.sumido && !nave.protegida && falta(disco, nave).d < disco.raio + 10) { marcar(disco.pequeno ? 1000 : 200); tirarDisco(true); morrer(); }
}

// ---- as regras ----
function novaOnda() {
  onda++; desdeOnda = tempo; limpou = 0; pulso = tempo + 40; let F = campo(), n = Math.min(11, Math.round((2 + onda * 2) * Math.max(0.6, Math.min(1.5, F.w * F.h / 800000))));
  for (let i = 0; i < n; i++) { let x, y, k = 0; do { x = acaso(F.l, F.r); y = Math.random() < 0.5 ? F.t : F.b; if (Math.random() < 0.5) { x = Math.random() < 0.5 ? F.l : F.r; y = acaso(F.t, F.b); } } while (k++ < 20 && falta({ x: x, y: y }, nave).d < 170); novaRocha(x, y, 3, Math.random() * 7); }
}
function comecar() {
  rochas.concat(tiros, brasas).forEach(function (o) { tirar(o); }); rochas = []; tiros = []; brasas = []; if (disco) tirarDisco(false);
  let F = campo(); estado = "jogo"; desde = tempo; pontos = 0; vidas = 3; onda = 0; nave.x = F.l + F.w / 2; nave.y = F.t + F.h / 2; nave.vx = nave.vy = nave.giro = 0; nave.rotate = -90; nave.sumido = false; nave.salto = false; nave.protegida = 90; proximoDisco = tempo + 900; novaOnda(); tocar("vida");
}
mundo.onEnterFrame = function () {
  if (!palco) return; tempo++; ajustar();
  if (!rochas.length && estado === "menu") { onda = 0; let F = campo(); for (let i = 0; i < 7; i++) novaRocha(acaso(F.l, F.r), acaso(F.t, F.b), i < 4 ? 3 : i < 6 ? 2 : 1, Math.random() * 7); }
  rochas.forEach(function (r) { andar(r); r.rotate += r.giro; }); pilotar(); voarDisco();
  tiros.slice().forEach(function (t) {
    andar(t); if (--t.dura < 0) { tirar(t, tiros); return; } let r = atingeRocha(t); if (r) { quebrar(r, t.meu); tirar(t, tiros); return; }
    if (t.meu && disco && falta(disco, t).d < disco.raio + 5) { marcar(disco.pequeno ? 1000 : 200); tirarDisco(true); tirar(t, tiros); }
    else if (!t.meu && !nave.sumido && !nave.protegida && falta(nave, t).d < 12) { tirar(t, tiros); morrer(); }
  });
  brasas.slice().forEach(function (b) { andar(b); b.rotate += b.giro; if (--b.dura < 0) tirar(b, brasas); });
  if (estado === "jogo") {
    if (!rochas.length && !disco && ++limpou > 80) novaOnda();
    if (rochas.length && tempo > pulso) { grave = !grave; tocar("pulso", grave); pulso = tempo + Math.max(15, 58 - (tempo - desdeOnda) / 55); }      // o coração, cada vez mais rápido
  }
  nave.piscando = nave.protegida && Math.floor(nave.protegida / 5) % 2; let s = nave.sumido; if (nave.piscando) nave.sumido = true; textos(); capturar(); nave.sumido = s;
};

// ---- sons ----
const SONS = {
  tiro: function () { return { wave: "square", from: 1250, to: 190, time: 0.17, volume: 0.05 }; },
  tiroDisco: function () { return { wave: "sawtooth", from: 760, to: 240, time: 0.16, volume: 0.04 }; },
  quebra: function (t) { return { wave: "noise", from: 2600 / t, to: 70, time: 0.2 + t * 0.17, volume: 0.11 + t * 0.03 }; },
  morre: function () { return { wave: "bits", from: 2400, to: 160, time: 1.1, volume: 0.09 }; },
  salto: function () { return { wave: "triangle", from: 180, to: 1500, time: 0.4, volume: 0.09 }; },
  vida: function () { return { wave: "square", steps: [880, 0, 1175, 0, 1760], time: 0.36, volume: 0.035 }; },
  pulso: function (g) { return { wave: "triangle", from: g ? 82 : 98, to: g ? 60 : 72, time: 0.13, volume: 0.2 }; }
};
function tocar(n, a) { if (!opcoes.som) return; let s = SONS[n](a); s.volume = Math.min(0.7, s.volume * VOLUMES[opcoes.volume]); palco.playSound(s); }

// ---- o palco ----
mundo.addChild(tubo); let medida = "";
function ajustar() {                      // numa página, o tamanho das coisas acompanha o da tela
  let e = palco._el, id = e.clientWidth + "x" + e.clientHeight; if (id === medida) return; medida = id; mundo.scale = Math.max(0.5, Math.min(1.5, Math.sqrt(e.clientWidth * e.clientHeight / 800000))); memoria = []; fantasmas = [];
}
palco = createAstrStage(mundo, "center center"); ajustar();
palco.onMousePress = function () { if (estado === "menu" || (estado === "fim" && tempo - desde > 70)) comecar(); };

// ---- opções: no Canvas Infinito, uma janela; numa página, um quadro no canto ----
function montarOpcoes(lugar) {
  let linha = function (t, c) { return '<label style="display:grid;gap:4px"><span>' + t + "</span>" + c + "</label>"; };
  let regua = function (n, t) { return linha(t, '<input type="range" name="' + n + '" min="0" max="100" step="5" style="width:100%;margin:0">'); };
  let lista = function (n, t, p) { return linha(t, '<select name="' + n + '" style="font:inherit;padding:5px 4px;width:100%">' + p.map(function (q) { return '<option value="' + q[0] + '">' + q[1] + "</option>"; }).join("") + "</select>"); };
  lugar.innerHTML = '<div style="padding:10px 14px;font:14px/1.3 system-ui,sans-serif;display:grid;gap:9px">' + regua("rastro", "Rastro") + regua("halo", "Halo") + lista("cor", "Fósforo", Object.keys(CORES).map(function (k) { return [k, CORES[k].nome]; })) + lista("fundo", "Fundo", [["tubo", "Tubo escuro"], ["vazio", "Transparente"]]) +
    '<label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" name="som" style="width:18px;height:18px;margin:0">Som</label>' + lista("volume", "Volume", [["baixo", "Baixo"], ["medio", "Médio"], ["alto", "Alto"]]) + "</div>";
  lugar.querySelectorAll("[name]").forEach(function (c) {
    if (c.type === "checkbox") c.checked = opcoes[c.name]; else c.value = opcoes[c.name];
    c.addEventListener("input", function () { opcoes[c.name] = c.type === "checkbox" ? c.checked : c.type === "range" ? +c.value : c.value; if (!opcoes.som) { if (motor) motor.stop(); if (sirene) sirene.stop(); motor = sirene = null; } guardar(); });
    c.addEventListener("change", function () { c.blur(); });      // devolve o teclado ao jogo
  });
}
let encerrar = palco.remove;
if (noCanvas && window.widget && !window.widget._astrVazia) {
  let v = document.getElementById("viewport"), botao = document.createElement("button"); if (exist("Opções")) remove("Opções"); window.appopcoesdojogo = function (id) { montarOpcoes(document.getElementById(id)); };
  botao.type = "button"; botao.textContent = "Opções"; botao.style.cssText = "position:absolute;top:12px;right:12px;z-index:1;padding:9px 16px;font:600 13px system-ui,sans-serif;background:var(--win-bg,#fff);color:var(--text,#1c1c22);border:1px solid var(--win-border,#c9cbd6);border-radius:8px;cursor:pointer";
  ["pointerdown", "mousedown", "touchstart"].forEach(function (t) { botao.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
  botao.addEventListener("click", function () { botao.blur(); if (exist("Opções")) { remove("Opções"); return; } run("Opções", "appopcoesdojogo", {}, 236, 370); widget("Opções", 236, 370, v.clientWidth - 248, 58); });
  palco._el.appendChild(botao); palco.remove = function () { encerrar(); botao.remove(); if (exist("Opções")) remove("Opções"); };
} else {
  let q = document.createElement("details"); q.style.cssText = "position:" + (palco._el === document.body ? "fixed" : "absolute") + ";top:10px;right:10px;z-index:3;background:#fff;color:#26282b;border:1px solid #26282b;color-scheme:light";
  q.innerHTML = '<summary style="padding:8px 14px;font:bold 14px system-ui,sans-serif;cursor:pointer">Opções</summary><div></div>'; q.firstChild.addEventListener("click", function () { let s = this; setTimeout(function () { s.blur(); }, 0); });
  montarOpcoes(q.lastChild); palco._el.appendChild(q); palco.remove = function () { encerrar(); q.remove(); };
}
