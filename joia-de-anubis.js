// O SEGREDO DA JOIA DE ANÚBIS: um arqueólogo, um ajudante com uma mala enorme e os alienígenas que moram na tumba.
// Criação de Guilherme Ranoya (2010, em Flash), refeita com o Asteroids Engine.
//
// Como este código está organizado:
//   1. números para experimentar    2. as fases, em dados    3. contas e estado    4. o movimento    5. mecanismos
//   6. alienígenas    7. sons    8. letras    9. personagens    10. cenário    11. abertura em quadrinhos    12. telas e ciclo

// ======== 1. PARA EXPERIMENTAR ========  (medidas em unidades do jogo por quadro; são 60 quadros por segundo)
const VISTA = 520;                        // quantas unidades cabem na altura da tela. Menor: tudo maior
const PROFESSOR = { vel: 5.0, acelera: 0.3, freia: 0.26, vira: 0.33, giro: 15, noAr: 0.42, pulo: 12.4, peso: 1, altura: 54 };
const AJUDANTE = { vel: 3.7, acelera: 0.15, freia: 0.155, vira: 0.18, giro: 18, noAr: 0.12, pulo: 0, peso: 3, altura: 50 };
// acelera, freia (ao soltar a tecla) e vira (ao inverter) são a inércia: menores, mais peso. giro: quadros de esforço, com a perna de trás esticada, até sair para o outro lado
const GRAVIDADE = 0.62, QUEDA = 0.86;     // subindo, a gravidade é menor; caindo, maior. É o que deixa o pulo ágil
const PORTA_ABRE = 100, PORTA_ESPERA = 130, PORTA_FECHA = 210;      // quadros: o giro ao abrir, a demora antes de começar a fechar e o giro ao fechar
const TOLERANCIA = 7;                     // quadros em que ainda dá para pular depois de sair da beirada, ou antes de pousar
const ARMADILHAS = 2, PRESO = 420;        // quantas o ajudante leva; por quantos quadros prendem (420 = 7 segundos)
const ALIEN = { ronda: 1.7, caca: 4.3, ve: 330, veAtras: 80, susto: 24 };      // a caça é mais lenta que o professor e mais rápida que o ajudante
const PODER = 330;                        // quadros em que o Ankh permite desfazer aliens com um toque (330 = 5 segundos e meio)
const SUAVE = { segue: 17, troca: 32 };   // atraso da câmera, em quadros: ao seguir alguém e ao trocar de personagem
const VOLUME_DA_MUSICA = 0.55;            // de 0 a 1
const PARALAXE = { longe: 0.22, meio: 0.45, fundo: 0.72, frente: 1.55 };       // 1 = anda junto com o jogo; maior que 1 = mais perto da câmera

// ======== 2. AS FASES ========
// Tudo tem x, y do chão onde se apoia; y cresce para baixo, e o térreo é y = 0. Preto é passagem e esconderijo; vermelho é parede.
//   pisos [x1, x2, y]   escadas [x de baixo, y de baixo, x de cima, y de cima]   blocos (pretos, para se esconder) [x, largura, topo, base]
//   saida: onde fica a seta. A parede da direita (em dir) tem sempre um vão de 170 de altura no nível da saída: é por ele que os dois passam
//   paredes (vermelhas) [x, largura, topo, base]   enfeites [tipo, x, y, lado]
//   portas: abre com "chave" ou com placas; junto: precisa de todas; fica: não fecha mais
const FASES = [{
  nome: "A GALERIA DA ESFINGE", lugar: "dentro", esq: -90, dir: 3560, topo: -470, inicio: [70, 130, -230], saida: [3500, 0],
  chaoes: [[-400, 3900, 0]], joias: [[2690, -330]],
  pisos: [[-400, 420, -230], [2655, 2725, -330], [540, 800, -262], [2030, 2510, -230], [2890, 2960, -335]],
  escadas: [[650, 0, 420, -230], [1900, 0, 2130, -230]],
  blocos: [[250, 80, -470, 0], [840, 70, -470, 0], [1180, 90, -470, 0], [1590, 92, -470, 0], [1770, 84, -470, 0], [2290, 96, -470, 0], [3110, 60, -470, 0]],
  paredes: [[-400, 390, -470, -400], [-400, 390, -213, 0], [990, 44, -470, -112], [1400, 44, -470, -112], [2960, 44, -470, -112], [3270, 44, -470, -112], [3560, 400, -470, -170]],
  portas: [{ x: 990, w: 44, topo: -112, base: 0, chave: true }, { x: 1400, w: 44, topo: -112, base: 0, placas: ["a", "b"] }, { x: 2960, w: 44, topo: -112, base: 0, chave: true }, { x: 3270, w: 44, topo: -112, base: 0, placas: ["dois"], fica: true }],
  placas: [{ id: "a", x: 1300, y: 0, w: 56 }, { id: "b", x: 1520, y: 0, w: 56 }, { id: "dois", x: 3205, y: 0, w: 92, dupla: true }],
  chaves: [[745, -262], [2925, -335]],
  balancas: [{ a: 2510, b: 2770, w: 104, alto: -230, baixo: -7, polia: -430 }],
  aliens: [{ rota: [[1720, 0], [1900, 0], [2130, -230], [2470, -230]], x: 2300 }],
  volta: [[70, -230], [1480, 0], [2560, 0]],
  enfeites: [["orbe", 402, -230], ["orbe", 668, 0], ["estatua", 600, -262, 1], ["coluna", 560, -262], ["coluna", 780, -262], ["trelica", 1034, -372, 366], ["falcao", 1034, -238, 1], ["falcao", 1400, -238, -1], ["orbe", 1882, 0], ["orbe", 2150, -230], ["coluna", 2175, -230], ["coluna", 2480, -230], ["estatua", 2060, 0, -1], ["estatua", 2235, -230, -1], ["trelica", 1444, -330, 850], ["busto", 1444, -190, 1], ["busto", 2960, -190, -1], ["falcao", 3560, -243, -1], ["orbe", 3040, 0], ["coluna", 2905, -335]],
  dicas: [[0, 190, "p", "{lados} ANDA.  {acao} PULA."], [320, 560, "p", "O PROFESSOR PULA ALTO. A CHAVE ESTÁ LOGO ALI."], [320, 460, "a", "O AJUDANTE NÃO PULA: {baixo} DESCE A ESCADA."], [840, 985, "", "{troca} TROCA DE PERSONAGEM."], [1040, 1390, "", "UM SEGURA A PLACA. O OUTRO PASSA."], [1395, 1590, "", "ESCONDIDO NA SOMBRA DAS PILASTRAS, OS ALIENS NÃO LHE ENXERGAM."], [1591, 1900, "a", "{acao} ARMA UMA ARMADILHA."], [1700, 1960, "p", "{cima} SOBE A ESCADA."], [2380, 2890, "", "O MAIS PESADO DESCE. O MAIS LEVE SOBE."], [3120, 3269, "", "OS DOIS JUNTOS, AQUI."]]
}, {
  nome: "A SUBIDA DA PIRÂMIDE", lugar: "fora", esq: -90, dir: 2060, topo: -1120, inicio: [60, 120, 0], saida: [2000, -700],
  chaoes: [[-400, 2400, 0]], joias: [[1305, -795, 1]],
  pisos: [[230, 390, -98], [40, 170, -196], [230, 420, -292], [810, 1480, -330], [1170, 1300, -436], [130, 700, -700], [810, 1110, -700], [1265, 1345, -795], [1500, 2460, -700]],
  escadas: [],
  blocos: [[440, 60, -480, 0], [600, 70, -330, 0], [866, 84, -480, -330], [1040, 84, -700, 0], [1360, 90, -700, 0], [230, 84, -850, -700], [380, 90, -1120, -700], [1560, 80, -1120, 0], [930, 60, -1120, -700]],
  paredes: [[-400, 390, -1120, -170], [500, 44, -500, -112], [2060, 400, -1120, -870], [2060, 400, -683, 0]],
  portas: [{ x: 500, w: 44, topo: -112, base: 0, chave: true }],
  placas: [{ id: "a", x: 905, y: -330, w: 56 }, { id: "b", x: 1235, y: -436, w: 56 }, { id: "c", x: 270, y: -700, w: 56 }, { id: "d", x: 1730, y: -700, w: 56 }],
  chaves: [[395, -292]],
  elevadores: [{ x: 700, w: 110, niveis: [-7, -330, -700], livre: 1, trava: ["a", "b"] }],
  carros: [{ x1: 1110, x2: 1500, w: 96, y: -700, placas: ["c", "d"] }],
  aliens: [{ rota: [[985, -330], [1450, -330]], x: 1420 }, { rota: [[170, -700], [560, -700]], x: 200 }],
  volta: [[60, 0], [640, 0], [832, -330], [760, -700], [1520, -700]],
  enfeites: [["busto", -10, -206, 1], ["coluna", 250, -98], ["coluna", 370, -98], ["orbe", 60, -196], ["estatua", 260, -292, 1], ["coluna", 1460, -330], ["coluna", 835, -330], ["coluna", 1185, -436], ["coluna", 1285, -436], ["orbe", 1140, -330], ["vaso", 1200, 0], ["vaso", 1330, 0], ["estatua", 960, 0, -1], ["falcao", 2060, -200, -1], ["orbe", 150, -700], ["estatua", 590, -700, 1], ["coluna", 1085, -700], ["orbe", 1520, -700], ["vaso", 1820, 0], ["busto", 2060, -906, -1], ["cabos", 694, -700], ["orbe", 1090, -700]],
  dicas: [[0, 200, "p", "SÓ O PROFESSOR ALCANÇA A CHAVE."], [640, 860, "", "NO ELEVADOR: {cima} E {baixo}."], [861, 1330, "", "DUAS PLACAS AO MESMO TEMPO SOLTAM O ELEVADOR."], [560, 693, "", "ALGUÉM PRECISA LIGAR O CARRINHO."], [817, 1100, "", "O CARRINHO SÓ ANDA COM UMA PLACA APERTADA."]]
}];

// ======== 3. CONTAS E ESTADO ========
const CHAVE = "tumbadeanubis";
let opcoes = { som: true, musica: true, audio: "sb", fundo: "cor" }, chegou = 0;
let corrida = { semente: Math.floor(Math.random() * 1e9), joias: {} }, novaCorrida = false;      // a semente sorteia as fases; uma corrida nova só apaga a anterior depois de vencida a primeira fase
try { Object.assign(opcoes, JSON.parse(localStorage.getItem(CHAVE + ":ajustes")) || {}); chegou = +localStorage.getItem(CHAVE + ":fase") || 0; Object.assign(corrida, JSON.parse(localStorage.getItem(CHAVE + ":corrida")) || {}); } catch (e) {}
function guardar() { try { localStorage.setItem(CHAVE + ":ajustes", JSON.stringify(opcoes)); if (novaCorrida) return; localStorage.setItem(CHAVE + ":fase", chegou); localStorage.setItem(CHAVE + ":corrida", JSON.stringify(corrida)); } catch (e) {} }

function entre(a, b) { return a + Math.random() * (b - a); }
function limite(v, a, b) { return Math.max(a, Math.min(b, v)); }
function mistura(a, b, t) { return a + (b - a) * t; }
function macio(t) { t = limite(t, 0, 1); return t * t * (3 - 2 * t); }                       // começa e termina devagar
function rumo(v, alvo, passo) { return v < alvo ? Math.min(alvo, v + passo) : Math.max(alvo, v - passo); }
function amortecer(o, k, alvo, t) {       // aproxima o[k] do alvo sem trancos: uma mola que nunca passa do ponto. t: atraso, em quadros
  let w = 2 / t, e = 1 / (1 + w + 0.48 * w * w + 0.235 * w * w * w), d = o[k] - alvo, v = o["v" + k] || 0, tmp = v + w * d;
  o["v" + k] = (v - w * tmp) * e; o[k] = alvo + (d + tmp) * e;
}
const noCanvas = !!document.getElementById("viewport"), dedo = window.matchMedia && matchMedia("(hover: none) and (pointer: coarse)").matches;

let mundo = newAstrObj(), palco = null; mundo.materialState = "gaseous";
let estado = "titulo", tempo = 0, desde = 0, vista = { l: 0, r: 0, t: 0, b: 0, cx: 0, cy: 0, w: 1, h: 1 };
let F = null, nFase = 0, herois = [], ativo = 0, cam = { x: 0, y: 0, foco: 0, focoY: 0 }, trocaEm = -999;      // F: a fase em jogo, já montada
let faiscas = [], sustos = 0, inicioDoJogo = 0, dica = { texto: "", a: 0 }, cortina = null;

function novoHeroi(quem, x, y) {
  let c = quem === "p" ? PROFESSOR : AJUDANTE;
  return { quem: quem, c: c, x: x, y: y, px: x, py: y, vx: 0, vy: 0, dir: 1, chao: null, escada: null, fase: 0, ar: 0, buffer: 99, parado: 0, pouso: 0, freio: 0, pivo: 0, apoioX: 0, perna: 0, mescla: 0, g: 0.8, gc: 0.8, gm: 0.8, incl: 0, voo: 0, bal: 0, cab: 0, agacha: 0, pe: [{ x: 5, y: 0, a: 0 }, { x: -5, y: 0, a: 0 }], coloca: 0, pego: 0, volta: [x, y], barra: 0, vbarra: 0, sobe: 0, vsobe: 0, lanterna: 0, vlanterna: 0, pisca: 0, oculto: false, escuro: false };
}
function montarFase(n) {                  // transforma os dados da fase em objetos com movimento
  let D = faseEm(n); nFase = n;
  F = { D: D, apoios: [], escadas: [], placas: [], portas: [], chaves: [], balancas: [], elevadores: [], carros: [], aliens: [], armadilhas: [], alcapoes: [], joias: [], ankhs: [], naMao: 0, t: 0, abriu: false };
  D.chaoes.concat(D.pisos).forEach(function (p, i) { F.apoios.push({ x1: p[0], x2: p[1], y: p[2], dx: 0, dy: 0, terreo: i < D.chaoes.length }); });
  (D.alcapoes || []).forEach(function (a) { let o = Object.assign({ a: 0, trava: false, espera: 0 }, a); o.S = { x1: a.x1, x2: a.x2, y: a.y, dx: 0, dy: 0, fora: false }; F.apoios.push(o.S); F.alcapoes.push(o); });
  (D.joias || []).forEach(function (j, i) { F.joias.push({ x: j[0], y: j[1], cor: j[2] || 0, grande: j[3], pega: 0, n: i }); }); (D.ankhs || []).forEach(function (a) { F.ankhs.push({ x: a[0], y: a[1], pega: 0 }); });
  D.escadas.forEach(function (e) { F.escadas.push({ xb: e[0], yb: e[1], xt: e[2], yt: e[3], lado: Math.sign(e[2] - e[0]), incl: (e[3] - e[1]) / (e[2] - e[0]) }); });
  D.placas.forEach(function (p) { F.placas.push(Object.assign({ desce: 0, on: false, quem: [] }, p)); });
  D.portas.forEach(function (p) { F.portas.push(Object.assign({ a: 0, aberta: false, trava: false }, p)); });
  D.chaves.forEach(function (c) { F.chaves.push({ x: c[0], y: c[1], pega: 0 }); });
  (D.balancas || []).forEach(function (b) {
    let o = Object.assign({ p: 0, v: 0 }, b); o.A = { x1: b.a, x2: b.a + b.w, y: b.alto, dx: 0, dy: 0, move: true }; o.B = { x1: b.b, x2: b.b + b.w, y: b.baixo, dx: 0, dy: 0, move: true };
    F.apoios.push(o.A, o.B); F.balancas.push(o);
  });
  (D.elevadores || []).forEach(function (e) { let o = { D: e, alvo: 0, solto: false, v: 0, S: { x1: e.x, x2: e.x + e.w, y: e.niveis[0], dx: 0, dy: 0, move: true } }; F.apoios.push(o.S); F.elevadores.push(o); });
  (D.carros || []).forEach(function (c) { let o = { D: c, v: 0, dir: 1, espera: 0, S: { x1: c.x1, x2: c.x1 + c.w, y: c.y, dx: 0, dy: 0, move: true } }; F.apoios.push(o.S); F.carros.push(o); });
  D.aliens.forEach(function (a) { F.aliens.push(novoAlien(a)); });
  herois = [novoHeroi("p", D.inicio[1], D.inicio[2]), novoHeroi("a", D.inicio[0], D.inicio[2])]; ativo = 0; faiscas = [];
  herois.forEach(function (h) { h.chao = apoioEm(h.x, h.y, 4); });
  let a = alvoDaCamera(); cam = { x: a.x, y: a.y, foco: 0, focoY: 0 }; trocaEm = -999;
}

// ======== 4. O MOVIMENTO ========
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
  if (h.pego) { h.pego++; if (h.pego === PO.some) reaparecer(h); if (h.pego > PO.some + PO.volta) { h.pego = 0; h.po = null; h.renasce = 40; h.espera = ESPERA_AO_VOLTAR; h.presas = teclasPresas(); } else soprar(h); return; }
  if (h.coloca) { h.coloca--; ix = 0; if (h.coloca === 12) armar(h); }
  if (h.escada && !ix) ix = k.cima ? h.escada.lado : k.baixo ? -h.escada.lado : 0;
  if (h.chao && !ix && (k.cima || k.baixo)) ix = puxaoDaEscada(h, k);

  // inverter tem três tempos: o pé da frente freia, o corpo gira sobre ele, e ele dá o impulso para o outro lado
  let contra = ix && h.vx * ix < 0, max = c.vel * (h.escada ? 0.86 : 1);
  if (noChao) {
    if (contra && !h.freio && Math.abs(h.vx) > c.vel * 0.32) { h.freio = Math.sign(h.vx); h.perna = h.pe[0].x * h.freio > h.pe[1].x * h.freio ? 0 : 1; h.mescla = 5; }
    if (h.freio && !contra) { h.freio = 0; h.mescla = 6; }
    if (h.pivo) { h.pivo--; let q = 1 - h.pivo / c.giro; h.vx = h.dir * c.vel * 0.4 * Math.pow(q, 1.7); if (!h.pivo) { largar(h); tocar(h.quem === "p" ? "pousa" : "baque", h.x); } }
    else if (h.freio) { h.vx = rumo(h.vx, 0, c.vira); if (Math.abs(h.vx) < 0.05) { h.apoioX = h.x + h.pe[h.perna].x; h.dir = ix; h.freio = 0; h.pivo = c.giro; h.mescla = 4; } }
    else { h.vx = ix ? rumo(h.vx, ix * max, contra ? c.vira : c.acelera) : rumo(h.vx, 0, c.freia); if (ix) h.dir = ix; }
  } else { if (ix) { h.vx = rumo(h.vx, ix * max, c.noAr); h.dir = ix; } h.freio = h.pivo = 0; }

  // pulo: aceita a tecla um pouco antes de pousar e um pouco depois de sair da beirada; soltar cedo encurta o pulo
  h.buffer = k.acao ? 0 : h.buffer + 1; h.ar = noChao ? 0 : h.ar + 1;
  if (c.pulo && h.buffer <= TOLERANCIA && h.ar <= TOLERANCIA && h.vy >= 0 && !h.coloca) { h.vy = -c.pulo; h.chao = h.escada = null; h.ar = 99; h.buffer = 99; h.pulou = true; tocar("pulo", h.x); tocar("puloAr", h.x); }
  else if (!c.pulo && k.acao && noChao && !h.coloca) comecarArmadilha(h);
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
  if (h.y > 340) { h.po = null; h.pego = PO.some - 1; h.vx = h.vy = 0; sustos++; somDoPo(h.x, false); return; }      // caiu no abismo: volta do último lugar seguro
  let achou = null;
  F.apoios.forEach(function (s) { if (!s.fora && h.x >= s.x1 - 3 && h.x <= s.x2 + 3 && h.py <= s.y - Math.min(0, s.dy) + 2 && h.y >= s.y && (!achou || s.y < achou.y)) achou = s; });
  if (!k.baixo) F.escadas.forEach(function (e) { if (!naEscada(e, h.x)) return; let y = yDaEscada(e, h.x); if (h.py <= yDaEscada(e, h.px) + 2 && h.y >= y && (!achou || y < (achou.xb === undefined ? achou.y : 1e9))) achou = e; });
  if (!achou) return;
  let forte = h.vy; h.vy = 0; h.pulou = false; h.pouso = limite(forte * 0.9, 3, 12);
  if (achou.xb !== undefined) { h.escada = achou; h.y = yDaEscada(achou, h.x); } else { h.chao = achou; h.y = achou.y; }
  h.vsobe += forte * 0.5; if (h.quem === "a") poeira(h.x, h.y, 0, Math.round(forte / 2)); tocar(h.quem === "a" && forte > 7 ? "baque" : "pousa", h.x);
}
function paredes(h) {
  let bater = function (x, w, topo, base) {
    if (h.vy < 0 && h.x + 9 > x && h.x - 9 < x + w && h.py - h.c.altura + 6 >= base && h.y - h.c.altura + 6 < base) { h.y = base + h.c.altura - 5.9; h.vy = 0; return; }      // bateu a cabeça na verga
    if (h.y - 4 < topo || h.y - h.c.altura + 6 > base || h.x + 13 < x || h.x - 13 > x + w) return;
    h.x = h.px + 0.01 < x + w / 2 ? x - 13.1 : x + w + 13.1; if (h.vx * (x + w / 2 - h.x) > 0) h.vx = 0;
  };
  F.D.paredes.forEach(function (p) { bater(p[0], p[1], p[2], p[3]); });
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
    let so = limite(-h.vy / 8, 0, 1), ca = limite(h.vy / 7, 0, 1), m = Math.min(1, v / 4); if (p) alvo = [{ x: s * mistura(6, 17, Math.max(so, ca * 0.6) * (0.4 + m * 0.6)), y: mistura(-4, -12, so), a: 0.1 }, { x: s * mistura(-5, -17, 0.3 + m * 0.7), y: mistura(-2, -5, so) + ca * 1.5, a: 0.8 * so + 0.3 }]; else alvo = [{ x: s * 9, y: -3 + Math.sin(tempo * 0.7) * 3, a: 0.2 }, { x: s * -8, y: -3 - Math.sin(tempo * 0.7) * 3, a: 0.4 }];
  } else if (h.freio) { let f = h.freio, resta = h.vx * h.vx / (2 * h.c.vira), l = p ? 1 : 0.72; alvo = [{ x: f * Math.min(23, resta + 13) * l, a: -0.3 }, { x: -f * mistura(9, 5, 1 - v / h.c.vel) * l, a: 0.5 }]; if (h.perna) alvo.reverse(); }
  else if (h.pivo) { let q = 1 - h.pivo / h.c.giro; u = macio((q - 0.12) / 0.6), l = p ? 1 : 0.72; alvo = [{ x: h.apoioX - h.x, a: 0.75 * macio((q - 0.35) / 0.65) }, { x: s * mistura(5, 17, u) * l, y: -Math.sin(Math.PI * u) * 5, a: -0.15 * Math.sin(Math.PI * u) }]; if (h.perna) alvo.reverse(); }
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
  if (andando) { if (h.parado) { h.mescla = Math.max(h.mescla, 6); h.parado = 0; } h.fase = (h.fase + v / (2 * p.L / p.apoio)) % 1; if (Math.floor(antes * 2) !== Math.floor(h.fase * 2)) { pisar(h.quem, h.x, v / h.c.vel, Math.floor(h.fase * 2)); h.vsobe += h.quem === "p" ? 0.5 : 1.3; } }
  else if (!h.freio && !h.pivo) { if (!h.parado) h.mescla = Math.max(h.mescla, 8); h.parado++; if (noChao) h.fase = 0; }
  if (!!noChao !== h.tocava) h.mescla = 5; h.tocava = !!noChao; h.pouso = Math.max(0, h.pouso - 0.9);
  // molas: a barra do sobretudo, a mala e a lanterna chegam sempre um pouco depois do corpo
  let vento = -(h.x - h.px); h.vbarra += (vento * 1.5 - h.barra) * 0.16; h.vbarra *= 0.8; h.barra += h.vbarra;
  h.vsobe += (limite(-(h.y - h.py), -9, 9) * (noChao ? 0 : 0.9) - h.sobe) * 0.24; h.vsobe *= 0.72; h.sobe += h.vsobe;
  h.vlanterna += (vento * 0.1 - h.lanterna) * 0.09 + (h.vsobe * 0.01); h.vlanterna *= 0.93; h.lanterna += h.vlanterna; posar(h);
  h.escuro = noPreto(h); h.oculto = h.escuro && !!noChao && Math.abs(h.vx) < 0.5 && !h.pego; if (--h.pisca < -entre(90, 400)) h.pisca = 7;
}
function noPreto(h) { return F.D.blocos.some(function (b) { return b[1] >= 40 && h.x > b[0] + 7 && h.x < b[0] + b[1] - 7 && h.y - h.c.altura + 8 > b[2] && h.y <= b[3] + 1; }); }
function pegar(h, a) { h.coloca = 0; h.freio = h.pivo = 0; h.po = virarPo(h, Math.sign(h.x - a.x) || a.dir, false); h.pego = 1; h.vx = h.vy = 0; h.chao = h.escada = null; sustos++; somDoPo(h.x, false); }
const ESPERA_AO_VOLTAR = 30;             // quadros parado ao voltar, se as teclas já vinham apertadas. Soltar ou trocar de tecla vale na hora
function teclasPresas() { return comandos.lado + " " + comandos.cima + " " + comandos.baixo; }
function reaparecer(h) {                  // recompõe-se no último ponto de volta por onde passou
  let vistas = h.vistas || [], cerca = function (v) { return F.aliens.some(function (a) { return a.modo !== "po" && a.modo !== "preso" && a.tipo !== "sentinela" && Math.abs(a.y - v[1]) < 80 && Math.abs(a.x - v[0]) < 400 && (a.tipo !== "guarda" || Math.abs(a.x - v[0]) < 90) && !tapa(a.x, v[0], v[1] - 40); }); };
  let volta = cerca(h.volta) ? vistas.slice().reverse().find(function (v) { return !cerca(v); }) || h.volta : h.volta, som = opcoes.som;      // o último lugar seguro: se há um alien rondando ali, um anterior
  Object.assign(h, novoHeroi(h.quem, volta[0], volta[1])); h.volta = volta; h.vistas = vistas; h.po = null; h.chao = apoioEm(h.x, h.y, 12); opcoes.som = false; for (let i = 0; i < 45; i++) andar(h, { lado: 0 }); opcoes.som = som;      // um corpo novo, que nada herda da pose em que se desfez, e que já assentou parado
  h.po = virarPo(h, h.dir, true); h.pego = PO.some; somDoPo(h.x, true); if (h === herois[ativo]) trocaEm = tempo;
}
function trocar() {
  if (estado !== "jogo") return; ativo = 1 - ativo; trocaEm = tempo; cam.foco = 0; tocar("troca");
}
// ---- a desintegração: uma linha acesa varre o corpo, a partir do lado do toque, e a silhueta se solta em quadradinhos. Os olhos ficam por último ----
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
function poeira(x, y, lado, n) { for (let i = 0; i < n; i++) faiscas.push({ x: x + entre(-6, 6), y: y - entre(0, 3), vx: lado * entre(0.4, 2) + entre(-0.9, 0.9), vy: entre(-1.4, -0.1), t: 0, vida: entre(12, 26), r: entre(1.5, 4) }); }

// ---- a câmera acompanha, mas não prende o personagem no centro: ele tem uma folga para andar antes de ela sair do lugar ----
function alvoDaCamera() {
  let h = herois[ativo], fx = limite(vista.w * 0.11, 40, 120), fy = 46, D = F.D;
  let frente = h.pego ? 0 : h.dir * Math.min(1, Math.abs(h.vx) / 3) * vista.w * 0.1; cam.foco += (frente - (cam.foco || 0)) * 0.03;
  let x = cam.ax === undefined ? h.x : limite(cam.ax, h.x - fx, h.x + fx), alto = h.y - 40, y = cam.ay === undefined ? alto : limite(cam.ay, alto - fy, alto + fy); cam.ax = x; cam.ay = y;
  let mw = vista.w / 2, mh = vista.h / 2, x1 = D.esq + mw, x2 = D.dir + 130 - mw, y1 = D.topo - 70 + mh, y2 = 150 - mh + (dedo && vista.w < vista.h ? 190 : 0);      // no celular em pé, o chão sobe para os botões não cobrirem ninguém
  return { x: x1 > x2 ? (x1 + x2) / 2 : limite(x + (cam.foco || 0), x1, x2), y: y1 > y2 ? y2 : limite(y - 20, y1, y2) };
}
function moverCamera() { let a = alvoDaCamera(), t = mistura(SUAVE.troca, SUAVE.segue, macio((tempo - trocaEm) / 80)); amortecer(cam, "x", a.x, t); amortecer(cam, "y", a.y, t); }

// ======== 5. MECANISMOS ========
function guardarJoias() { let q = F.joias.filter(function (j) { return j.pega; }).length; if (q > (corrida.joias[nFase] || 0)) corrida.joias[nFase] = q; }
function totalDeJoias() { return Object.keys(corrida.joias).reduce(function (n, k) { return n + corrida.joias[k]; }, 0); }
function pesoEm(s) { return herois.reduce(function (n, h) { return n + (h.chao === s && !h.pego ? h.c.peso : 0); }, 0); }
function placaOn(id) { return F.placas.some(function (p) { return p.id === id && p.on; }); }
function mecanismos() {
  F.placas.forEach(function (p) {
    p.quem = herois.filter(function (h) { return !h.pego && h.chao && Math.abs(h.y - p.y) < 6 && Math.abs(h.x - p.x) < p.w / 2 + 5; });
    let on = p.quem.length >= (p.dupla ? 2 : 1); let pisada = p.quem.length > 0; if (pisada !== !!p.pisada) moverPlaca(p.x, !pisada); if (p.dupla && on && !p.on) tocar("placa", p.x); p.pisada = pisada; p.on = on; p.desce = rumo(p.desce, pisada ? 1 : 0, pisada ? 0.05 : 0.08);      // vale na hora; a pedra é que demora a descer
  });
  F.portas.forEach(function (p) {
    let abre = p.trava;
    if (p.placas) { abre = abre || p.placas.some(placaOn); if (abre && p.fica) p.trava = true; }
    if (p.chave && !p.trava && F.naMao > F.chaves.filter(function (c) { return c.pega && c.pega < VOO.junta + VOO.voa + 4; }).length && herois.some(function (h) { return !h.pego && Math.abs(h.x - p.x - p.w / 2) < 62 && Math.abs(h.y - p.base) < 8; })) { p.trava = abre = true; F.naMao--; tocar("destranca", p.x); }
    let alguem = p.a > 0.3 && herois.some(function (h) { return Math.abs(h.x - p.x - p.w / 2) < p.w / 2 + 20 && Math.abs(h.y - p.base) < 60; }); p.aberta = abre;
    if (abre || alguem) p.espera = PORTA_ESPERA; else if (p.espera) p.espera--;      // nunca fecha em cima de alguém
    // gira aos trancos, como quem empurra pedra: ganha força, emperra um pouco, ganha força de novo
    let para = abre || p.espera ? (abre || p.a > 0.6 ? 1 : p.a) : 0, antes = p.a, forca = 0.3 + 1.4 * Math.pow(Math.sin(p.a * Math.PI * 4.5 + 0.5), 2); p.a = rumo(p.a, para, forca / (para ? PORTA_ABRE : PORTA_FECHA)); p.move = p.a !== antes;
    p.vel = Math.abs(p.a - antes); if (p.move && (p.a === 0 || p.a === 1)) { tocar("placa", p.x); tocar("baque", p.x); }      // o som do arrasto segue p.vel (veja arrastarPedra)
  });
  F.chaves.forEach(function (c) { if (c.pega) { c.pega++; return; } if (herois.some(function (h) { return !h.pego && Math.abs(h.x - c.x) < 24 && Math.abs(h.y - 26 - (c.y - 26)) < 36; })) { c.pega = 1; F.naMao++; tocar("chave"); } });
  F.alcapoes.forEach(function (o) {       // a placa abre o piso em outro lugar; ao soltar, ele se fecha devagar
    let abre = o.trava || o.placas.some(placaOn); if (abre && o.fica) o.trava = true; if (abre) o.espera = 24; else if (o.espera) o.espera--; let antes = o.a; o.a = rumo(o.a, abre || o.espera ? 1 : 0, abre || o.espera ? 0.13 : 0.035); if (!antes && o.a) tocar("alcapao", (o.x1 + o.x2) / 2); if (antes && !o.a) encostar((o.x1 + o.x2) / 2, 0.8);
    o.S.fora = o.a > 0.3; if (o.S.fora) F.armadilhas = F.armadilhas.filter(function (r) { return r.preso || r.x < o.x1 || r.x > o.x2 || Math.abs(r.y - o.y) > 6; });
  });
  let toca = function (c, r) { return herois.find(function (h) { return !h.pego && Math.abs(h.x - c.x) < r && Math.abs(h.y - c.y) < 38; }); };
  F.joias.forEach(function (j) { if (j.pega) { j.pega++; return; } if (toca(j, 24)) { j.pega = 1; tocar("joia"); } });
  F.ankhs.forEach(function (a) { if (a.pega) { a.pega++; return; } let h = toca(a, 24); if (h) { a.pega = 1; h.ankh = PODER; tocar("ankh"); } });
  F.balancas.forEach(function (b) {
    let a = pesoEm(b.A), z = pesoEm(b.B), f = a || z ? (a - z) * 0.0011 : -0.0006; b.v = limite((b.v + f) * 0.955, -0.024, 0.024); b.p += b.v;
    if (b.p < 0 || b.p > 1) { if (Math.abs(b.v) > 0.006) encostar(b.a, limite(Math.abs(b.v) / 0.02, 0.3, 1)); b.p = limite(b.p, 0, 1); b.v = 0; }
    let ya = mistura(b.alto, b.baixo, b.p), yb = mistura(b.baixo, b.alto, b.p); b.A.dy = ya - b.A.y; b.A.y = ya; b.B.dy = yb - b.B.y; b.B.y = yb;
  });
  F.elevadores.forEach(moverElevador); F.carros.forEach(moverCarro);
}
function moverElevador(e) {
  let D = e.D, h = herois[ativo], cheio = pesoEm(e.S) > 0, k = comandos;
  if (!e.solto && D.trava.length && D.trava.every(placaOn)) { e.solto = true; tocar("destranca", D.x); }
  let max = e.solto ? D.niveis.length - 1 : D.livre, quieto = Math.abs(e.S.y - D.niveis[e.alvo]) < 2;
  if (h.chao === e.S && quieto) { let quer = (k.apertouCima ? 1 : 0) - (k.apertouBaixo ? 1 : 0); if (quer) { if (e.alvo + quer < 0) quer = 0; else if (e.alvo + quer > max) tocar("placaSolta", D.x); else e.alvo += quer; } }
  else if (!cheio && h.chao && Math.abs(h.x - D.x - D.w / 2) < D.w / 2 + 80) D.niveis.forEach(function (y, i) { if (Math.abs(h.y - y) < 12 && i <= max) e.alvo = i; });      // vazio, vem até quem está perto
  let d = D.niveis[e.alvo] - e.S.y; e.v = rumo(e.v, Math.sign(d) * Math.min(6, Math.sqrt(Math.abs(d)) * 0.6), 0.22); let y = Math.abs(d) < 0.6 ? D.niveis[e.alvo] : e.S.y + e.v; e.S.dy = y - e.S.y; e.S.y = y;
  if (Math.abs(e.S.dy) > 1) e.andou = true; else if (e.andou && y === D.niveis[e.alvo]) { e.andou = false; encostar(D.x, 0.6); }
}
function moverCarro(c) {
  let D = c.D, liga = D.placas.some(placaOn), alvo = c.dir > 0 ? D.x2 - D.w : D.x1, d = alvo - c.S.x1;
  if (c.espera > 0) c.espera--; let v = liga && !c.espera ? Math.sign(d) * Math.min(3.2, Math.sqrt(Math.abs(d)) * 0.5 + 0.2) : 0; c.v = rumo(c.v, v, 0.12);
  if (Math.abs(d) < 1.2 && !c.espera) { c.dir = -c.dir; c.espera = 55; c.v = 0; } c.S.dx = c.v; c.S.x1 += c.v; c.S.x2 += c.v; c.giro = (c.giro || 0) + c.v * 0.12; if (Math.abs(c.v) > 0.6 && tempo % 8 === 0) tocar("corrente", c.S.x1);
}
// ---- as armadilhas do ajudante ----
function comecarArmadilha(h) {
  let perto = F.armadilhas.findIndex(function (a) { return !a.preso && Math.hypot(a.x - h.x, a.y - h.y) < 26; });
  if (perto >= 0) { F.armadilhas.splice(perto, 1); h.coloca = 11; tocar("placaSolta", h.x); return; }                   // em cima de uma armada, recolhe
  if (F.armadilhas.length >= ARMADILHAS || h.escada) { tocar("placaSolta", h.x); return; } h.coloca = 24;
}
function armar(h) { F.armadilhas.push({ x: h.x + h.dir * 14, y: h.y, t: 0, preso: null, sobe: 0 }); tocar("arma", h.x); }

// ======== 6. ALIENÍGENAS ========
// Cada um anda sobre uma rota (uma linha pelo chão e pelas escadas), sempre com os pés plantados: um pé só sai do lugar quando fica para trás.
// guarda: faz a sua ronda e não liga para ninguém. sentinela: nem sai do lugar. vigia: persegue quem vê, sem deixar a sua rota.
// cacador: vai atrás, sobe escadas, atravessa portas abertas e se joga de plataformas; só desiste de quem se esconde ou sai do seu território.
function faroDoAlien(n) {                 // com as fases, eles andam mais, enxergam mais longe, reagem antes e, da sétima em diante, escutam quem corre
  let k = limite((n - 1) / 20, 0, 1); return { ronda: mistura(ALIEN.ronda, 2.2, k), caca: mistura(ALIEN.caca, 4.8, k), ve: mistura(ALIEN.ve, 430, k), veAtras: mistura(ALIEN.veAtras, 120, k), susto: mistura(ALIEN.susto, 14, k), ouve: n < 6 ? 0 : mistura(120, 220, k), fareja: mistura(150, 330, k) };
}
function novoAlien(a) {
  let o = { terra: a.terra || [-1e6, 1e6], rota: a.rota, tipo: a.tipo || "vigia", P: faroDoAlien(nFase), x: a.x, y: 0, vx: 0, vy: 0, dir: -1, modo: "ronda", t: 0, alvo: null, pes: [], preso: 0, abre: 1, olhar: { x: -1, y: 0 }, n: entre(0, 9), corpo: 0, vcorpo: 0, incl: 0, casa: { rota: a.rota, x: a.x }, fora: false, longe: 0 };
  o.casa.y = yDaRota(o, a.x); o.y = yDaRota(o, o.x); for (let i = 0; i < 4; i++) { let d = [-22, -9, 9, 22][i]; o.pes.push({ d: d, x: o.x + d, y: yDaRota(o, o.x + d), t: 1, x0: 0, y0: 0, x1: 0, y1: 0 }); } return o;
}
function yDaRota(a, x) { let r = a.rota; if (x <= r[0][0]) return r[0][1]; for (let i = 1; i < r.length; i++) if (x <= r[i][0]) return mistura(r[i - 1][1], r[i][1], (x - r[i - 1][0]) / (r[i][0] - r[i - 1][0])); return r[r.length - 1][1]; }
function tapa(x1, x2, y) {                // há parede ou porta fechada entre os dois pontos, na altura y?
  let entreEles = function (x, w) { x += w / 2; return (x - x1) * (x - x2) < 0; };
  return F.portas.some(function (p) { return p.a < 0.5 && entreEles(p.x, p.w) && p.topo < y && p.base > y; }) || F.D.paredes.some(function (p) { return entreEles(p[0], p[1]) && p[2] < y && p[3] > y; });
}
function ve(a, h) {
  if (h.pego || h.oculto || h.renasce) return false; let dx = h.x - a.x, d = Math.abs(dx), alcance = Math.sign(dx) === a.dir ? a.P.ve : a.P.veAtras; if (h.escuro) alcance = Math.min(alcance, 120); if (d > alcance) return false;
  if (a.tipo === "cacador") { if (h.x < a.terra[0] - 40 || h.x > a.terra[1] + 40) return false; if (Math.abs(h.y - a.y) > (a.modo === "caca" ? 260 : 74)) return false; }
  else if (Math.abs(h.y - yDaRota(a, h.x)) > 74 || h.x < a.rota[0][0] - 110 || h.x > a.rota[a.rota.length - 1][0] + 110) return false;
  return !tapa(a.x, h.x, a.y - 40);
}
// ---- por onde ele pode andar a partir de um piso: até a beirada, a parede ou a porta fechada ----
function trechoLivre(x, y) {
  let S = apoioEm(x, y, 14); if (!S || S.move) return null; let l = S.x1, r = S.x2, mudou = true;
  while (mudou) { mudou = false; F.apoios.forEach(function (s) { if (s.move || s.fora || Math.abs(s.y - S.y) > 1) return; if (s.x1 < l && s.x2 >= l - 3) { l = s.x1; mudou = true; } if (s.x2 > r && s.x1 <= r + 3) { r = s.x2; mudou = true; } }); }
  let T = { l: l, r: r, y: S.y, abertoL: true, abertoR: true }, corta = function (px, w, topo, base) { if (topo > S.y - 20 || base < S.y - 30) return; if (px + w / 2 > x) { if (px - 26 < T.r) { T.r = px - 26; T.abertoR = false; } } else if (px + w + 26 > T.l) { T.l = px + w + 26; T.abertoL = false; } };
  F.D.paredes.forEach(function (p) { corta(p[0], p[1], p[2], p[3]); }); F.portas.forEach(function (p) { if (p.a < 0.6) corta(p.x, p.w, p.topo, p.base); }); if (T.abertoL) T.l += 16; if (T.abertoR) T.r -= 16; if (T.l < F.D.esq + 20) T.l = F.D.esq + 20; if (T.r > F.D.dir) { T.r = F.D.dir; T.abertoR = false; } return T;
}
function planoDeCaca(a) {                 // refaz a rota do caçador: o piso em que está e, se o alvo mudou de andar, a escada que leva até lá
  let T = trechoLivre(a.x, a.y); if (!T) return; if (T.l < a.terra[0]) { T.l = a.terra[0]; T.abertoL = false; } if (T.r > a.terra[1]) { T.r = a.terra[1]; T.abertoR = false; } if (T.r - T.l < 10) return; let h = a.alvo, R = [[T.l, T.y], [T.r, T.y]], sobe = h ? h.y - T.y : 0; a.trecho = T;
  if (h && Math.abs(sobe) > 60) F.escadas.some(function (e) {
    let daqui = Math.abs(e.yb - T.y) < 4 ? 0 : Math.abs(e.yt - T.y) < 4 ? 1 : -1; if (daqui < 0 || (daqui ? sobe < 0 : sobe > 0)) return false; let x0 = daqui ? e.xt : e.xb; if (x0 < T.l - 30 || x0 > T.r + 30) return false;
    let U = daqui ? trechoLivre(e.xb, e.yb) : trechoLivre(e.xt + e.lado * 8, e.yt); if (!U) return false; let baixo = daqui ? U : T, alto = daqui ? T : U;
    R = e.lado > 0 ? [[Math.min(baixo.l, e.xb - 1), e.yb], [e.xb, e.yb], [e.xt, e.yt], [Math.max(alto.r, e.xt + 1), e.yt]] : [[Math.min(alto.l, e.xt - 1), e.yt], [e.xt, e.yt], [e.xb, e.yb], [Math.max(baixo.r, e.xb + 1), e.yb]]; return true;
  });
  let velha = a.rota; a.rota = R; if (Math.abs(yDaRota(a, a.x) - a.y) > 6) a.rota = velha;
}
function largarAlien(a, vx) { a.modo = "cai"; a.vy = 0; a.vx = vx || 0; a.t = 0; a.vcorpo = -5; tocar("alien", a.x); }
function cairComoAlien(a) {
  let y0 = a.y; a.vy = Math.min(15, a.vy + 0.62); a.y += a.vy; a.x += a.vx; a.corpo += (Math.sin(tempo * 0.9) * 3 - a.corpo) * 0.3; a.pes.forEach(function (p, i) { p.t = 1; p.x = a.x + p.d * 0.85 + Math.sin(tempo * 0.8 + i * 2) * 5; p.y = a.y + 2 + Math.cos(tempo * 0.7 + i * 1.7) * 7; }); encontrar(a);
  if (a.y > 620) { a.fora = true; return; } let S = null; F.apoios.forEach(function (s) { if (!s.fora && a.x >= s.x1 && a.x <= s.x2 && y0 <= s.y + 1 && a.y >= s.y && (!S || s.y < S.y)) S = s; }); if (!S) return;
  a.y = S.y; let T = trechoLivre(a.x, a.y); if (T) a.rota = [[Math.max(T.l, a.x - 200), T.y], [Math.max(Math.min(T.r, a.x + 250), T.l + 1), T.y]]; a.x = limite(a.x, a.rota[0][0], a.rota[1][0]); a.modo = "procura"; a.t = 0; a.vx = 0; a.vcorpo = 6; if (a.tipo !== "cacador") a.casa = { rota: a.rota, x: a.x, y: a.y }; a.longe = 1; a.pes.forEach(function (p) { p.x = a.x + p.d; p.y = a.y; }); tocar("baque", a.x);
}
function encontrar(a) {                   // o toque: pega o herói ou, se ele leva o Ankh, é desfeito por ele
  herois.forEach(function (h) {
    if (h.pego || h.renasce || a.modo === "po") return; let d = Math.abs(h.x - a.x), perto = h.y > a.y - 66 && h.y - 40 < a.y; if (!perto) return;
    if (h.ankh > 0) { if (d < 36) { a.po = virarPo(a, Math.sign(a.x - h.x) || 1, false, function (c) { desenharAlien(c, a, PRETO); }, 170, 150); a.modo = "po"; a.vx = 0; a.t = 0; F.armadilhas = F.armadilhas.filter(function (r) { return r.preso !== a; }); somDoPo(a.x, false); } }
    else if (d < 25 && !h.oculto) pegar(h, a);
  });
}
function moverAlien(a) {
  a.t++; if (a.modo === "po") { soprar(a); if (a.t > 74) a.fora = true; return; } if (a.modo === "cai") return cairComoAlien(a);
  let P = a.P, ini = a.rota[0][0], fim = a.rota[a.rota.length - 1][0], quer = 0, cega = a.tipo === "guarda" || a.tipo === "sentinela", foge = null;
  if (a.modo === "preso") { a.vx = 0; if (a.t > PRESO) { a.modo = "procura"; a.t = 0; F.armadilhas = F.armadilhas.filter(function (r) { return r.preso !== a; }); tocar("solta", a.x); } }
  else {
    let vistos = cega ? [] : herois.filter(function (h) { return ve(a, h); }).sort(function (p, q) { return Math.abs(p.x - a.x) - Math.abs(q.x - a.x); }), visto = vistos.filter(function (h) { return !h.ankh; })[0]; foge = vistos.filter(function (h) { return h.ankh; })[0];
    if (visto && a.modo !== "caca" && a.modo !== "susto") { a.modo = "susto"; a.t = 0; a.alvo = visto; a.dir = Math.sign(visto.x - a.x) || 1; a.vcorpo = -3.4; tocar("alien", a.x); }
    if (!cega && P.ouve && a.modo === "ronda" && a.t % 12 === 0) { let r = herois.filter(function (h) { return !h.pego && (h.chao || h.escada) && Math.abs(h.vx) > 3 && Math.abs(h.y - a.y) < 74 && Math.abs(h.x - a.x) < P.ouve && !tapa(a.x, h.x, a.y - 40); })[0]; if (r && Math.sign(r.x - a.x) !== a.dir) { a.dir = Math.sign(r.x - a.x); a.modo = "procura"; a.t = 1; } }
    if (a.modo === "susto" && a.t > P.susto) { a.modo = "caca"; a.t = 0; a.longe = 1; }
    if (a.modo === "caca") {
      if (visto) { a.alvo = visto; a.t = 0; } let h = a.alvo, livre = a.tipo === "cacador", dura = livre ? P.fareja : 26; if (h.pego || h.oculto) dura = Math.min(dura, 26);
      if (livre && (a.t % 9 === 0 || visto)) { planoDeCaca(a); ini = a.rota[0][0]; fim = a.rota[a.rota.length - 1][0]; }
      let d = h.x - a.x; if (livre && Math.abs(h.y - a.y) > 60 && a.rota.length > 2) { let r = a.rota, altoAEsquerda = r[1][1] < r[2][1]; d = (altoAEsquerda === (h.y < a.y) ? r[0][0] : r[3][0]) - a.x; }
      if (a.t < dura) quer = Math.abs(d) > 5 ? Math.sign(d) * P.caca : 0; else { a.modo = "procura"; a.t = 0; }
      if (livre && a.trecho && a.rota.length === 2 && h.y > a.y + 60 && quer && ((quer > 0 && a.x >= fim - 3 && a.trecho.abertoR) || (quer < 0 && a.x <= ini + 3 && a.trecho.abertoL))) return largarAlien(a, Math.sign(quer) * 3);
    }
    if (a.modo === "procura") { if (a.t % 46 === 0) a.dir = -a.dir; if (a.t > 138) { a.modo = "ronda"; a.t = 0; } }
    if (a.modo === "ronda" && a.tipo === "cacador" && a.longe) {      // perdeu a presa: volta para o lugar onde fazia a ronda
      a.longe++; if (a.t % 9 === 0) { a.alvo = a.casa; planoDeCaca(a); ini = a.rota[0][0]; fim = a.rota[a.rota.length - 1][0]; } let r = a.rota, d = a.casa.x - a.x; if (r.length > 2 && Math.abs(a.casa.y - a.y) > 60) d = ((r[1][1] < r[2][1]) === (a.casa.y < a.y) ? r[0][0] : r[3][0]) - a.x;
      if (Math.abs(a.casa.y - a.y) < 5 && Math.abs(a.x - a.casa.x) < 30) { a.rota = a.casa.rota; a.longe = 0; } else if (r.length === 2 && ((d > 0 && a.x > fim - 6) || (d < 0 && a.x < ini + 6))) { if (a.trecho && a.casa.y > a.y + 60 && (d > 0 ? a.trecho.abertoR : a.trecho.abertoL)) return largarAlien(a, Math.sign(d) * 3); if (a.longe > 200) { a.casa = { rota: [[Math.max(ini, a.x - 300), a.y], [Math.min(fim, a.x + 300), a.y]], x: a.x, y: a.y }; a.rota = a.casa.rota; a.longe = 0; } }      // uma porta fechou o caminho: muda de casa
      quer = Math.abs(d) > 5 ? Math.sign(d) * P.ronda * 1.5 : 0;
    } else if (a.modo === "ronda" && a.tipo !== "sentinela") { quer = a.dir * P.ronda; if (a.x <= ini + 4) { a.dir = 1; quer = P.ronda; } if (a.x >= fim - 4) { a.dir = -1; quer = -P.ronda; } }
    if (foge) { quer = Math.sign(a.x - foge.x || 1) * P.caca; a.modo = "ronda"; }      // de quem leva o Ankh, eles correm
    encontrar(a); if (a.modo === "po") return;
    F.armadilhas.forEach(function (r) { if (!r.preso && r.t > 8 && Math.abs(r.x - a.x) < 12 && Math.abs(r.y - a.y) < 10 && a.modo !== "preso") { r.preso = a; r.t = 0; a.modo = "preso"; a.t = 0; a.vx = 0; quer = 0; a.x = r.x; a.vcorpo = -4; tocar("prende", a.x); } });
  }
  for (let i = 0; i < F.alcapoes.length; i++) {      // piso aberto: quem está em cima cai; quem vem chegando para na beirada
    let o = F.alcapoes[i]; if (!o.S.fora || Math.abs(o.y - a.y) > 8) continue; if (a.x > o.x1 + 4 && a.x < o.x2 - 4) { F.armadilhas = F.armadilhas.filter(function (r) { return r.preso !== a; }); return largarAlien(a, a.vx * 0.4); }
    let q = a.x + a.vx + quer * 0.4; if (q > o.x1 - 26 && q < o.x2 + 26 && (o.x1 + o.x2) / 2 * Math.sign(quer) > a.x * Math.sign(quer)) { quer = 0; a.vx *= 0.5; if (a.modo === "ronda") a.dir = -a.dir; }
  }
  a.vx = rumo(a.vx, quer, 0.2); if (quer) a.dir = Math.sign(quer); a.x = limite(a.x + a.vx, ini, fim); a.y = yDaRota(a, a.x);
  if ((a.x <= ini || a.x >= fim) && a.modo === "caca") a.vx = 0;
  passosDoAlien(a);
  let perto = cega ? herois.slice().sort(function (p, q) { return Math.abs(p.x - a.x) - Math.abs(q.x - a.x); })[0] : null; if (perto && (a.tipo === "guarda" || Math.abs(perto.x - a.x) > 420)) perto = null;
  let alvo = perto ? { x: perto.x, y: perto.y - 34 } : a.modo === "ronda" || a.modo === "procura" ? { x: a.x + a.dir * 90, y: a.y - 40 + Math.sin(a.t * 0.03) * 30 } : a.modo === "preso" || !a.alvo ? { x: a.x + Math.sin(tempo * 0.3) * 60, y: a.y - 90 } : { x: a.alvo.x, y: a.alvo.y - 34 }, an = Math.atan2(alvo.y - a.y + 48, alvo.x - a.x);
  a.olhar.x += (Math.cos(an) - a.olhar.x) * 0.16; a.olhar.y += (Math.sin(an) - a.olhar.y) * 0.16; a.abre += ((a.modo === "susto" || a.modo === "caca" ? 1.15 : 1) - a.abre) * 0.2;
}
function passosDoAlien(a) {               // as patas se revezam em dois pares. O ciclo anda com a distância: enquanto apoia, a ponta não sai do lugar
  let v = Math.abs(a.vx), s = Math.sign(a.vx) || a.dir, volta = mistura(28, 41, limite(v / ALIEN.caca, 0, 1)), alcance = volta / 4, andando = v > 0.25; a.fase = ((a.fase || 0) + v / volta) % 1;
  a.pes.forEach(function (p, i) {
    let f = (a.fase + (i % 2) * 0.5 + i * 0.035) % 1, ideal = a.x + p.d * (1 - 0.25 * limite(v / ALIEN.caca, 0, 1)); if (p.t >= 1 && andando && f < 0.5 && !p.jaFoi) { p.t = 0; p.x0 = p.x; p.y0 = p.y; p.jaFoi = true; } if (f >= 0.5) p.jaFoi = false;
    if (p.t >= 1 && !andando && Math.abs(p.x - ideal) > 5 && !a.pes.some(function (q) { return q.t < 1; })) { p.t = 0; p.x0 = p.x; p.y0 = p.y; }
    if (p.t < 1) {
      p.t = andando ? Math.max(p.t + 0.03, Math.min(1, f < 0.5 ? f * 2 : 1)) : p.t + 0.13; if (p.t >= 1) { p.t = 1; if (a === alienQueSeOuve()) pisar("alien", a.x, a.modo === "caca" ? 1.5 : 0.8, i, a.y); } p.x1 = ideal + (andando ? s * (alcance + (1 - p.t) * volta / 2) : 0); p.y1 = yDaRota(a, p.x1);
      let q = macio(p.t); p.x = mistura(p.x0, p.x1, q); p.y = mistura(p.y0, p.y1, q) - Math.sin(Math.PI * Math.pow(p.t, 0.6)) * (9 + v * 0.8);
    }
  });
  // o tronco sobe a cada par que empurra, gira de leve, e a cabeça vem atrás
  let onda = a.fase * Math.PI * 4, k = Math.min(1, v / 1.5); a.vcorpo += (Math.sin(onda) * (1.6 + v * 0.35) * k + Math.sin(tempo * 0.06 + a.n) * 1.2 * (1 - k) - a.corpo) * 0.3; a.vcorpo *= 0.62; a.corpo += a.vcorpo; a.gira = Math.sin(a.fase * Math.PI * 2) * 0.16 * k;
  a.baly = (a.baly || 0) + (-a.vcorpo * 2.2 - (a.baly || 0)) * 0.25; a.balx = (a.balx || 0) + (Math.sin(a.fase * Math.PI * 2 - 0.8) * 3 * k - (a.balx || 0)) * 0.3; a.incl += (limite(a.vx * 0.055, -0.3, 0.3) - a.incl) * 0.12;
}

// ======== 6b. AS FASES SORTEADAS ========
// Da terceira em diante, cada fase é uma fila de câmaras, e cada câmara é um quebra-cabeça que se resolve sozinho: tem tudo de que precisa e
// termina com os dois personagens do lado direito. O sorteio escolhe câmaras, medidas, aliens e joias; o verificador confere se dá para alcançar
// tudo e, se não der, sorteia de novo. A mesma semente faz sempre as mesmas fases, então voltar pelo túnel encontra tudo como estava.
const NOMES = ["A GALERIA DA ESFINGE", "A SUBIDA DA PIRÂMIDE", "O CHÃO QUE RESPIRA", "A CHAVE DA VIDA", "QUEM CAVOU POR DENTRO?", "A COISA QUE SEGUE PEGADAS", "A BALANÇA DE MAAT", "A CHUVA DE OLHOS", "AS OFERENDAS INTACTAS", "O NOME RASPADO",
  "O ESCRIBA QUE VIU AS LUZES", "A BARCA QUE DESCEU DO CÉU", "O SONO DOS GUARDIÕES", "A PORTA SEM FECHADURA", "O RIO DEBAIXO DA AREIA", "A OFICINA DOS DEUSES", "OS QUE NÃO PARTIRAM", "O PESO DE UM CORAÇÃO", "A ANTESSALA DE ANÚBIS", "A JOIA DE ANÚBIS"];
const DIARIO = ["CAIRO, 1926. A ESFINGE TINHA UMA PORTA. NINGUÉM ANOTOU ISSO ANTES.", "AS ESCADAS SOBEM MAIS DO QUE A PIRÂMIDE TEM DE ALTURA.", "AS LAJES CEDEM QUANDO ALGUÉM PISA LONGE DALI. NÃO É ARQUITETURA: É ARMADILHA.", "ACHEI UM ANKH QUENTE COMO PELE. OS BICHOS RECUAM DIANTE DELE.",
  "OS TÚNEIS FORAM ABERTOS DE DENTRO PARA FORA.", "UM DELES NÃO VOLTOU PARA A SUA RONDA. ESTÁ ATRÁS DE NÓS.", "AQUI SE PESAVAM CORAÇÕES. A MALA DO MEU AJUDANTE PESA MAIS.", "ELES DORMEM NO TETO.", "TRÊS MIL ANOS DE OURO, E NENHUM LADRÃO SAIU COM NADA.", "RASPARAM UM NOME DE TODAS AS PAREDES. SEMPRE O MESMO.",
  "\"DESCERAM NUMA NOITE SEM LUA\", ESCREVEU ELE. \"E PEDIRAM UM TEMPLO.\"", "A BARCA SOLAR NÃO É DE MADEIRA. NEM DE METAL ALGUM QUE EU CONHEÇA.", "ANÚBIS NÃO GUARDAVA OS MORTOS. GUARDAVA A SAÍDA.", "ESTA PORTA SÓ TEM MAÇANETA DO LADO DE LÁ.", "OUÇO ÁGUA. ESTAMOS MUITO ABAIXO DO NILO.", "ENCONTREI FERRAMENTAS DO TAMANHO DE MÃOS QUE NÃO SÃO MÃOS.",
  "ELES NÃO INVADIRAM A TUMBA. FORAM ENTERRADOS NELA.", "O MEU AJUDANTE PAROU DE FAZER PIADAS.", "A MESMA LUZ DA JOIA, ATRÁS DA ÚLTIMA PAREDE.", "NÃO É UMA JOIA. É UM OVO."];
const ABAIXO = { a: ["A CÂMARA", "O POÇO", "A ESCADARIA", "O ALTAR", "A CRIPTA", "O CORREDOR", "A NAVE", "O NINHO", "O ESPELHO", "A RAIZ"], b: ["DOS NOVE OLHOS", "DE QUEM NÃO DORME", "SEM ESTRELAS", "DO SEGUNDO SOL", "DAS MÃOS COMPRIDAS", "DE SETH", "DO SILÊNCIO", "DOS QUE ESPERAM", "DO FARAÓ SEM ROSTO", "DEPOIS DO FIM", "DE VIDRO E OSSO", "DA MARÉ NEGRA"], c: ["O MAPA ACABOU HÁ MUITO TEMPO.", "CONTINUAMOS DESCENDO.", "JÁ NÃO SEI SE ISTO É O EGITO.", "O OVO PULSA QUANDO ELES SE APROXIMAM.", "ALGUÉM DESENHOU NÓS DOIS NESTA PAREDE.", "O RELÓGIO ANDA PARA TRÁS AQUI.", "ELES COMEÇARAM A NOS IMITAR.", "HÁ ESTRELAS NO FUNDO DO ABISMO."] };
const ULTIMA = 19;                        // a fase da joia. Depois dela, a tumba continua descendo, sem fim

function sorteio(s) { let f = function () { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.entre = function (a, b) { return Math.round(a + f() * (b - a)); }; f.um = function (L) { return L[Math.floor(f() * L.length)]; }; f.sim = function (k) { return f() < k; }; return f; }
function nomeDe(n) { if (n < NOMES.length) return NOMES[n]; let r = sorteio(corrida.semente + n * 977); return r.um(ABAIXO.a) + " " + r.um(ABAIXO.b); }
function diarioDe(n) { return n < DIARIO.length ? DIARIO[n] : sorteio(corrida.semente + n * 313).um(ABAIXO.c); }

// ---- as câmaras: recebem a prancheta G, desenham a partir de G.x e devolvem a largura que ocuparam ----
// passos verticais de até 100 e vãos de até 155 estão ao alcance do pulo do professor. O ajudante só anda, usa escadas, máquinas e buracos
const CAMARAS = {
  chave: function (G, r) {                // a chave no alto das prateleiras, e uma porta que ela abre
    let x = G.x + 90, k = r.entre(2, 3), passo = r.entre(86, 98), esq = r.sim(0.5), A = [x + 130, x + 240], B = [x + 285, x + 395], u; for (let i = 1; i <= k; i++) { u = (i % 2 === 1) === esq ? A : B; G.estante(u[0], u[1], -passo * i); }
    G.D.chaves.push([(u[0] + u[1]) / 2, -passo * k]); if (G.joia()) { let b = (u === A ? x + 130 : x + 285) - r.entre(130, 144); G.estante(b - 96, b, -passo * k); G.poeJoia(b - 62, -passo * k); }
    G.portal(x + 520, { chave: true }); G.dica("chave", x, x + 510, "", "SÓ O PROFESSOR ALCANÇA A CHAVE."); return 90 + 600;
  },
  turnos: function (G, r) {               // uma placa de cada lado: um segura, o outro passa
    let x = G.x, a = G.id(), b = G.id(), alto = r.sim(0.45); if (alto) { G.estante(x + 40, x + 160, -92); G.placa(a, x + 100, -92); } else G.placa(a, x + 100, 0); G.portal(x + 230, { placas: [a, b] }); G.placa(b, x + 380, 0);
    if (G.joia()) { G.estante(x + 330, x + 430, -98); G.estante(x + 470, x + 545, -192); G.poeJoia(x + 508, -192); return 590; } return 480;
  },
  dupla: function (G) { let x = G.x, a = G.id(); G.placa(a, x + 140, 0, true); G.portal(x + 240, { placas: [a], fica: true }); return 330; },
  patio: function (G, r) {                // um alien na ronda e pilastras para se esconder
    let x = G.x, L = r.entre(900, 1040), m = x + 60 + Math.round(L * 0.47); G.bloco(x + 50, 92); G.bloco(m, 88); G.bloco(x + L - 90, 88); G.alien({ tipo: "vigia", rota: [[x + 300, 0], [x + L - 130, 0]], x: x + L - 190 });
    if (G.joia()) { G.estante(m - 130, m - 40, -94); G.estante(m + 66, m + 140, -178); G.poeJoia(m + 103, -178); } else if (r.sim(0.5)) G.enfeite("estatua", m + 190, 0, -1);
    G.dica("patio", x, x + 200, "", "PARADO DIANTE DO PRETO, VOCÊ SOME."); return L + 40;
  },
  guardas: function (G, r) {              // dois guardas em circuitos fixos: não perseguem, mas também não param
    let x = G.x, a = r.entre(330, 390), b = r.entre(330, 390), m = x + 160 + a; G.bloco(x + 50, 92); G.bloco(x + 130 + Math.round(a * 0.5), 74); G.bloco(m + 4, 92); G.bloco(m + 100 + Math.round(b * 0.5), 74); G.bloco(m + b + 160, 88);
    G.alien({ tipo: "guarda", rota: [[x + 175, 0], [m - 30, 0]], x: x + 220 }); G.alien({ tipo: "guarda", rota: [[m + 130, 0], [m + b + 130, 0]], x: m + b + 90 });
    if (G.joia()) { G.estante(m + 10, m + 90, -98); G.estante(m - 120, m - 45, -192); G.poeJoia(m - 82, -192); } G.dica("guardas", x, x + 180, "", "OS GUARDAS NÃO PERSEGUEM. DECORE A RONDA."); return a + b + 440;
  },
  cacada: function (G, r) {               // um caçador solto: sobe escadas e se joga das plataformas atrás de quem viu
    let x = G.x, a = G.id(); G.bloco(x + 50, 96); G.escada(x + 340, 0, x + 560, -220); G.piso(x + 560, x + 860, -220); G.colunas(x + 560, x + 860, -220); G.bloco(x + 660, 90, -220); G.bloco(x + 960, 92); G.alien({ tipo: "cacador", terra: [x - 30, x + 1220], rota: [[x + 420, 0], [x + 920, 0]], x: x + 800 });
    if (G.joia()) { G.estante(x + 940, x + 1010, -300, true); G.poeJoia(x + 975, -300); } G.placa(a, x + 1130, 0, true); G.portal(x + 1230, { placas: [a], fica: true }); G.dica("cacada", x, x + 320, "", "ESTE VAI ATRÁS DE VOCÊ. ATÉ PELAS ESCADAS."); return 1320;
  },
  balanca: function (G) {                 // o mais pesado desce, o mais leve sobe até a chave
    let x = G.x; G.escada(x + 60, 0, x + 290, -230); G.piso(x + 290, x + 560, -230); G.enfeite("coluna", x + 330, -230); G.enfeite("orbe", x + 312, -230); G.bloco(x + 400, 92); G.D.balancas.push({ a: x + 560, b: x + 820, w: 104, alto: -230, baixo: -7, polia: -430 });
    G.estante(x + 940, x + 1010, -335); G.D.chaves.push([x + 975, -335]); if (G.joia()) { G.estante(x + 705, x + 775, -330, true); G.poeJoia(x + 740, -330); } G.portal(x + 1010, { chave: true }); G.dica("balanca", x + 60, x + 900, "", "O MAIS PESADO DESCE. O MAIS LEVE SOBE."); return 1100;
  },
  elevador: function (G, r) {             // por cima da parede; às vezes, a trava precisa de duas placas ao mesmo tempo
    let x = G.x + 40, H = r.entre(270, 310), t = r.sim(0.35 + G.dif * 0.5), T = []; if (t) { let a = G.id(), b = G.id(); G.estante(x - 10, x + 90, -94); G.placa(a, x + 40, -94); G.placa(b, x + 165, 0); T = [a, b]; x += 170; }
    G.D.elevadores.push({ x: x + 80, w: 110, niveis: [-7, -H], livre: t ? 0 : 1, trava: T }); G.piso(x + 198, x + 480, -H); G.parede(x + 300, 44, -H + 17, 0); G.enfeite("coluna", x + 440, -H); G.enfeite("orbe", x + 260, -H); G.escada(x + 780, 0, x + 480, -H);
    G.D.volta.push([x + 230, -H]); if (G.joia()) G.poeJoia(x + 392, 0); else G.enfeite("vaso", x + 400, 0); G.dica("elevador", x, x + 200, "", t ? "DUAS PLACAS AO MESMO TEMPO SOLTAM O ELEVADOR." : "NO ELEVADOR: {cima} E {baixo}."); return (t ? 210 : 40) + 880;
  },
  carrinho: function (G, r) {             // o abismo e o carrinho, que só anda com uma placa apertada
    let x = G.x, P = r.entre(350, 450), a = G.id(), b = G.id(), p = x + 190; G.placa(a, x + 95, 0); G.abismo(p, p + P); G.D.carros.push({ x1: p, x2: p + P, w: 96, y: 0, placas: [a, b] }); G.placa(b, p + P + 110, 0); G.D.volta.push([p + P + 50, 0]);
    if (G.joia()) { let c = p + P / 2; G.estante(c - 42, c + 42, -96, true); G.poeJoia(c, -96); } G.dica("carrinho", x, p, "", "O CARRINHO SÓ ANDA COM UMA PLACA APERTADA."); return P + 390;
  },
  alcapao: function (G, r) {              // o corredor é do alien; o chão, de quem pisa na placa
    let x = G.x, a = G.id(), w = r.entre(150, 190), p = x + r.entre(520, 580), fim = x + 940; G.bloco(x + 55, 100); G.placa(a, x + 105, 0); G.abismo(p, p + w); G.D.alcapoes.push({ x1: p, x2: p + w, y: 0, placas: [a] });
    G.alien({ tipo: G.dif < 0.2 || r.sim(0.4) ? "guarda" : "vigia", rota: [[x + 320, 0], [fim - 70, 0]], x: x + 420 }); if (G.joia()) { G.estante(x + 330, x + 420, -96); G.estante(x + 460, x + 520, -190, true); G.poeJoia(x + 490, -190); }
    G.D.volta.push([fim, 0]); G.dica("alcapao", x, x + 260, "", "ESTA PLACA ABRE O CHÃO LÁ ADIANTE. ESPERE A HORA."); return 1000;
  },
  ankh: function (G, r) {                 // duas sentinelas e poder para uma só: a da direita guarda a passagem; a da esquerda, uma joia
    let x = G.x, X = x + r.entre(930, 990); G.estante(x + 40, x + 190, -184); G.estante(x + 240, x + 330, -92); G.parede(x + 92, 84, G.D.topo, -184 - 94); G.alien({ tipo: "sentinela", rota: [[x + 134, -184], [x + 135, -184]], x: x + 134 }); G.poeJoia(x + 66, -184);
    G.D.ankhs.push([x + 450, 0]); G.parede(X, 112, G.D.topo, -94); G.alien({ tipo: "sentinela", rota: [[X + 56, 0], [X + 57, 0]], x: X + 56 }); if (r.sim(0.5)) G.enfeite("estatua", x + 700, 0, -1); G.D.volta.push([X + 170, 0]);
    G.dica("ankh", x + 340, x + 640, "", "O ANKH DESFAZ ALIENS, MAS DURA POUCO. ESCOLHA BEM."); G.dica("ankh", x + 641, x + 900, "", "GASTOU À TOA? VOLTE AO TÚNEL DE ENTRADA: TUDO RECOMEÇA."); return X - x + 200;
  },
  queda: function (G, r) {                // um fica sobre o alçapão, o outro pisa na placa, e a única entrada da câmara é cair nela
    let x = G.x, a = G.id(), b = G.id(); G.placa(a, x + 90, 0); G.escada(x + 170, 0, x + 400, -230); G.piso(x + 400, x + 560, -230); G.piso(x + 660, x + 820, -230); G.solto(x + 610); G.D.alcapoes.push({ x1: x + 560, x2: x + 660, y: -230, placas: [a] });
    G.parede(x + 500, 44, -212, 0); G.D.portas.push({ x: x + 700, w: 44, topo: -212, base: 0, placas: [b], fica: true }); G.D.chaves.push([x + 580, 0]); G.placa(b, x + 660, 0, false, 44); G.escada(x + 1050, 0, x + 820, -230); G.portal(x + 1120, { chave: true }); G.D.volta.push([x + 430, -230], [x + 800, 0]);
    if (G.joia()) { G.estante(x + 690, x + 752, -322, true); G.estante(x + 820, x + 890, -410, true); G.poeJoia(x + 855, -410); } G.dica("queda", x + 30, x + 720, "", "UM ESPERA LÁ EM CIMA. O OUTRO PISA NA PLACA."); return 1210;
  },
  surpresa: function (G, r) {             // a placa da porta também abre o teto, e alguém dorme lá em cima
    let x = G.x, a = G.id(), b = G.id(), p = x + r.entre(350, 390); G.bloco(x + 50, 104); G.placa(a, x + 102, 0); G.piso(x + 250, p, -230); G.piso(p + 110, x + 600, -230); G.solto(p + 55); G.D.alcapoes.push({ x1: p, x2: p + 110, y: -230, placas: [a] }); G.alien({ tipo: "vigia", rota: [[x + 275, -230], [x + 575, -230]], x: x + 330 });
    G.portal(x + 680, { placas: [a, b] }); G.placa(b, x + 830, 0); G.bloco(x + 560, 80, null, 0, -212); if (G.joia()) { G.estante(x + 760, x + 840, -98); G.estante(x + 880, x + 950, -190); G.poeJoia(x + 915, -190); return 1000; } G.dica("surpresa", x, x + 240, "", "OLHE PARA CIMA ANTES DE PISAR."); return 930;
  }
};
// a ordem em que cada ideia aparece. Da nona em diante, o sorteio decide tudo
const PLANO = { 2: ["turnos", "alcapao", "chave"], 3: ["patio", "ankh", "dupla"], 4: ["queda", "guardas", "elevador"], 5: ["carrinho", "chave", "cacada"], 6: ["balanca", "ankh", "turnos", "guardas"], 7: ["surpresa", "elevador", "alcapao", "dupla"] };
const NOVIDADE = { 2: ["alcapao"], 3: ["patio", "ankh"], 4: ["queda", "guardas"], 5: ["cacada", "carrinho"], 6: ["balanca"], 7: ["surpresa"] };      // as dicas só acompanham o que é novo
const TINTAS = [null, "#ffd9c0", "#c9d4ff", "#ffc0b0", "#cfe8c8", "#e6c8ff", "#ffe6a8", "#b8d8e8"];

function novaPrancheta(n, r) {
  let fora = r.sim(0.36), G = { n: n, x: 210, dif: limite((n - 2) / 18, 0, 1), conta: 0, abismos: [], semColuna: [], quer: false, licoes: NOVIDADE[n] || [] };
  let D = G.D = { nome: nomeDe(n), n: n, sorteada: true, lugar: fora ? "fora" : "dentro", esq: -90, dir: 0, topo: fora ? -640 : -470, inicio: [60, 120, 0], chaoes: [], pisos: [], escadas: [], blocos: [], paredes: [], portas: [], placas: [], chaves: [], balancas: [], elevadores: [], carros: [], aliens: [], alcapoes: [], ankhs: [], joias: [], volta: [[60, 0]], enfeites: [], dicas: [], abismos: G.abismos, camaras: [], frente: [], tinta: r.um(TINTAS), cor: r.entre(0, 4) };
  G.id = function () { return "p" + ++G.conta; }; G.joia = function () { let q = G.quer; G.quer = false; return q; }; G.poeJoia = function (x, y) { D.joias.push([x, y, (D.cor + D.joias.length) % 5]); };
  G.piso = function (a, b, y) { D.pisos.push([a, b, y]); }; G.colunas = function (a, b, y) { D.enfeites.push(["coluna", a + 40, y], ["coluna", b - 40, y]); }; G.solto = function (x) { G.semColuna.push(x); };
  G.estante = function (a, b, y, semColuna) { D.pisos.push([a, b, y]); D.enfeites.push(semColuna ? ["pendura", (a + b) / 2, y, b - a] : ["coluna", (a + b) / 2, y]); };
  G.bloco = function (x, w, base, _, topo) { D.blocos.push([x, w, topo || D.topo, base || 0]); }; G.parede = function (x, w, topo, base) { D.paredes.push([x, w, topo, base]); }; G.escada = function (xb, yb, xt, yt) { D.escadas.push([xb, yb, xt, yt]); };
  G.placa = function (id, x, y, dupla, w) { D.placas.push({ id: id, x: x, y: y, w: w || (dupla ? 92 : 56), dupla: !!dupla }); }; G.alien = function (a) { D.aliens.push(a); }; G.enfeite = function (t, x, y, l) { D.enfeites.push([t, x, y, l]); }; G.abismo = function (a, b) { G.abismos.push([a, b]); };
  G.portal = function (x, o) { D.paredes.push([x, 44, D.topo, -112]); D.portas.push(Object.assign({ x: x, w: 44, topo: -112, base: 0 }, o)); if (r.sim(0.4)) D.enfeites.push(["falcao", x + 44, -238, 1]); if (r.sim(0.3)) D.enfeites.push(["trelica", x + 44, -372, 366]); };
  G.dica = function (qual, a, b, quem, t) { if (G.licoes.indexOf(qual) >= 0) D.dicas.push([a, b, quem, t]); }; return G;
}
function construirFase(n, r, camaras) {
  let G = novaPrancheta(n, r), D = G.D, todas = Object.keys(CAMARAS), quantas = Math.min(6, 3 + Math.floor((n - 2) / 4)), L = camaras || PLANO[n];
  if (!L) { L = []; let sorte = todas.filter(function (c) { return c !== "dupla"; }); while (L.length < quantas) { let c = r.um(sorte); if (c === L[L.length - 1] || L.filter(function (q) { return q === c; }).length > 1 || ((c === "ankh" || c === "cacada") && L.indexOf(c) >= 0)) continue; L.push(c); } if (!L.some(function (c) { return /alcapao|ankh|surpresa|cacada|patio|guardas/.test(c); })) L[1] = "ankh"; if (r.sim(0.5)) L.push("dupla"); }
  let comJoia = [r.entre(0, L.length - 1)]; if (n > 5 && r.sim(0.6)) comJoia.push(r.entre(0, L.length - 1)); if (L[comJoia[0]] === "dupla") comJoia[0] = 0;
  L.forEach(function (c, i) {
    G.quer = comJoia.indexOf(i) >= 0; D.volta.push([G.x + 20, 0]); let x0 = G.x, w = CAMARAS[c](G, r, G.dif); D.camaras.push({ tipo: c, x: x0, w: w }); D.frente.push([x0 + w + 10, r.entre(0, 2)]); G.quer = false; G.x += w + r.entre(40, 110);
    if (r.sim(0.5)) D.enfeites.push([r.um(["orbe", "vaso", "orbe"]), G.x - 34, 0]);
  });
  if (n === ULTIMA) { D.joias.push([G.x + 60, 0, 1, true]); G.x += 130; }
  D.dir = G.x + 130; D.saida = [D.dir - 60, 0]; D.volta.push([D.dir - 110, 0]); D.paredes.push([-400, 390, D.topo, -170], [D.dir, 400, D.topo, -170]); D.enfeites.push(["busto", -10, -206, 1], ["falcao", D.dir, -243, -1]);
  let a = -400; G.abismos.sort(function (p, q) { return p[0] - q[0]; }).forEach(function (p) { D.chaoes.push([a, p[0], 0]); a = p[1]; }); D.chaoes.push([a, D.dir + 420, 0]); D.quantas = L.length; return D;
}
// ---- o verificador: anda pelo mapa como um grafo, sem jogar. Devolve a lista do que não dá para alcançar ----
function verificarFase(D) {
  let S = [], erros = [], ids = {}; D.chaoes.concat(D.pisos).forEach(function (p) { S.push([p[0], p[1], p[2]]); }); D.alcapoes.forEach(function (a) { S.push([a.x1, a.x2, a.y]); }); D.carros.forEach(function (c) { S.push([c.x1, c.x2, c.y]); });
  D.balancas.forEach(function (b) { [b.a, b.b].forEach(function (x) { S.push([x, x + b.w, b.alto], [x, x + b.w, b.baixo]); }); }); D.elevadores.forEach(function (e) { e.niveis.forEach(function (y) { S.push([e.x, e.x + e.w, y]); }); });
  let maquina = function (a, b) { return D.balancas.some(function (q) { return a[2] !== b[2] && [q.a, q.b].indexOf(a[0]) >= 0 && a[0] === b[0] && a[1] === b[1]; }) || D.elevadores.some(function (e) { return a[0] === e.x && b[0] === e.x && a[1] === b[1]; }); };
  let vao = function (a, b) { return Math.max(0, b[0] - a[1], a[0] - b[1]); }, perto = function (S, x, y) { return Math.abs(S[2] - y) < 4 && x >= S[0] - 4 && x <= S[1] + 4; };
  let pode = function (a, b, pula) {
    if (maquina(a, b)) return true; let v = vao(a, b), sobe = a[2] - b[2]; if (v < 4 && Math.abs(sobe) < 12) return true; if (D.escadas.some(function (e) { return (perto(a, e[0], e[1]) && perto(b, e[2], e[3])) || (perto(b, e[0], e[1]) && perto(a, e[2], e[3])); })) return true;
    if (sobe < 0 && v < 30) return true; if (!pula || sobe > 106) return false; return v <= PROFESSOR.vel * (PROFESSOR.pulo / GRAVIDADE + Math.sqrt(2 * (124 - sobe) / QUEDA)) * 0.87;
  };
  let alcanca = function (pula) { let visto = S.map(function (s) { return perto(s, D.inicio[0], D.inicio[2]); }), fila = visto.map(function (v, i) { return v ? i : -1; }).filter(function (i) { return i >= 0; }); while (fila.length) { let i = fila.pop(); S.forEach(function (s, j) { if (!visto[j] && pode(S[i], s, pula)) { visto[j] = true; fila.push(j); } }); } return function (x, y) { return S.some(function (s, i) { return visto[i] && perto(s, x, y); }); }; };
  let P = alcanca(true), A = alcanca(false); D.chaves.forEach(function (c) { if (!P(c[0], c[1])) erros.push("chave " + c); }); D.joias.forEach(function (c) { if (!P(c[0], c[1])) erros.push("joia " + c); }); D.ankhs.forEach(function (c) { if (!P(c[0], c[1])) erros.push("ankh " + c); });
  D.placas.forEach(function (p) { ids[p.id] = 1; if (!P(p.x, p.y) || (p.dupla && !A(p.x, p.y))) erros.push("placa " + p.id); }); if (!P(D.saida[0], D.saida[1]) || !A(D.saida[0], D.saida[1])) erros.push("saida");
  D.portas.concat(D.alcapoes, D.carros).forEach(function (p) { (p.placas || []).forEach(function (i) { if (!ids[i]) erros.push("sem placa " + i); }); }); if (D.portas.filter(function (p) { return p.chave; }).length !== D.chaves.length) erros.push("chaves e portas"); return erros;
}
let fasesProntas = {};
function faseEm(n) {
  if (n < FASES.length) return FASES[n]; let nome = corrida.semente + "/" + n; if (fasesProntas[nome]) return fasesProntas[nome]; let D = null;
  for (let i = 0; i < 40 && !D; i++) { let q = construirFase(n, sorteio(corrida.semente * 31 + n * 7919 + i * 104729)); if (!verificarFase(q).length) D = q; } if (!D) D = construirFase(n, sorteio(n), ["turnos", "chave", "dupla"]); return (fasesProntas[nome] = D);
}

// ======== 7. SONS ========  sempre baixos; os que vêm de longe, mais baixos ainda
let agenda = [], ultimo = {};
function nota(q, som) { agenda.push({ em: tempo + q, som: som }); }
const SONS = {
  pulo: { wave: "triangle", from: 290, to: 820, time: 0.17, volume: 0.24 }, puloAr: { wave: "noise", from: 500, to: 2400, time: 0.18, volume: 0.1 }, pousa: { wave: "noise", from: 500, to: 90, time: 0.08, volume: 0.12 }, baque: { wave: "noise", from: 300, to: 50, time: 0.2, volume: 0.25 },
  troca: { wave: "triangle", time: 0.12, volume: 0.09, steps: [330, 494] }, chave: { wave: "triangle", time: 0.36, volume: 0.13, steps: [587, 740, 880, 1175] }, joia: { wave: "triangle", time: 0.5, volume: 0.12, steps: [1047, 1319, 1568, 2093, 0, 1568, 2093, 2637] }, ankh: { wave: "triangle", time: 0.8, volume: 0.13, steps: [349, 370, 466, 523, 698, 740, 932, 1047, 1397] }, alcapao: { wave: "noise", from: 520, to: 60, time: 0.4, volume: 0.3 }, guarda: { wave: "triangle", time: 0.14, volume: 0.1, steps: [1175, 1760] }, placa: { wave: "noise", from: 260, to: 60, time: 0.12, volume: 0.25 }, placaSolta: { wave: "noise", from: 160, to: 240, time: 0.08, volume: 0.14 },
  destranca: { wave: "square", time: 0.2, volume: 0.03, steps: [196, 0, 294] }, porta: { wave: "noise", from: 130, to: 70, time: 0.8, volume: 0.24 }, corrente: { wave: "noise", from: 1500, to: 800, time: 0.03, volume: 0.04 },
  arma: { wave: "square", time: 0.1, volume: 0.025, steps: [440, 330] }, prende: { wave: "square", time: 0.24, volume: 0.035, steps: [220, 660, 880, 660] }, solta: { wave: "noise", from: 900, to: 2600, time: 0.22, volume: 0.12 },
  alien: { wave: "sawtooth", time: 0.4, volume: 0.045, steps: [190, 150, 260, 120, 230, 100] }, pego: { wave: "triangle", time: 0.8, volume: 0.09, steps: [1480, 0, 1245, 1397, 0, 1108, 932, 0, 1046, 784, 0, 831, 698, 0, 554, 622, 0, 466, 392, 0, 349, 277, 0, 233, 0, 0, 174, 0] }, recompoe: { wave: "triangle", time: 0.42, volume: 0.07, steps: [233, 0, 349, 415, 0, 554, 698, 0, 831, 1046, 0, 1397] }, coracao: { wave: "sine", from: 70, to: 42, time: 0.13, volume: 0.28 },
  passou: { wave: "triangle", time: 1.1, volume: 0.13, steps: [294, 370, 440, 587, 554, 440, 587] }, quadro: { wave: "noise", from: 300, to: 1200, time: 0.35, volume: 0.06 }, abre: { wave: "triangle", time: 0.9, volume: 0.11, steps: [147, 220, 233, 294, 370] }
};
function tocar(n, x) {
  if (!opcoes.som || !palco || ultimo[n] === tempo) return; ultimo[n] = tempo; let s = SONS[n], k = x === undefined ? 1 : limite(1.35 - Math.abs(x - cam.x) / 620, 0, 1);
  if (placaDeSom() !== "sb") { bipar(n, s, k); return; }
  if (k > 0.03) nota(0, k < 1 ? Object.assign({}, s, { volume: s.volume * k }) : s);
}
const FREADA = [630, 565, 604, 627, 602, 561, 650, 576, 548, 608, 644, 586, 623, 545, 602, 586, 606, 646, 565, 628, 578, 541, 567, 604];      // a freada do Battle Ostrichs: treme a cada quadro
function cantarPneu(h) {                  // soa enquanto os pés deslizam e para quando o pé trava
  let desliza = opcoes.som && h.freio && !h.pego && (estado === "jogo" || estado === "saindo"); if (!desliza) { if (h.guincho) { h.guincho.stop(); h.guincho = null; } return; }
  let modo = placaDeSom(); if (modo !== "sb") { let f = [FREADA[tempo % FREADA.length]]; if (orquestra) { if (modo === "pc") orquestra.pc.efeito(f, 0.03, 1); else orquestra.fm.efeito(f, 0.03, 1, false, 0.1, 2); } return; }
  if (h.guincho ? tempo - h.guinchou < 24 : tempo - (h.guinchou || -99) < 12) return;
  h.guinchou = tempo; h.guincho = palco.playSound({ wave: "square", time: 0.4, volume: 0.075, highpass: 300, steps: FREADA });
}

// ======== 8. LETRAS ========  TF2 Secondary nos textos e TF2 Build, a pesada, nos títulos (os dados estão no fim do código)
const CAIXA = { "TF2 Secondary": 0.700, "TF2 Build": 0.698 };      // altura das maiúsculas em relação ao corpo da letra
function fonte(ctx, alto, forte) { let n = forte ? "TF2 Build" : "TF2 Secondary"; ctx.font = (alto / CAIXA[n]).toFixed(2) + 'px "' + n + '", "Trebuchet MS", sans-serif'; }
let regua = document.createElement("canvas").getContext("2d");
function larguraDe(t, alto, forte) { fonte(regua, 100, forte); return regua.measureText(t).width * alto / 100; }
function escrever(ctx, t, x, y, alto, cor, o) {      // y é a base das letras. o: { onde: "left" ou "right", forte: true, contorno: cor }
  o = o || {}; ctx.save(); fonte(ctx, alto, o.forte); ctx.textAlign = o.onde || "center"; ctx.textBaseline = "alphabetic"; if (o.contorno) { ctx.strokeStyle = o.contorno; ctx.lineWidth = alto * 0.22; ctx.lineJoin = "round"; ctx.strokeText(t, x, y); } ctx.fillStyle = cor; ctx.fillText(t, x, y); ctx.restore();
}
function escreverEm(ctx, t, x, y, alto, cor, max, o) { let w = larguraDe(t, alto, o && o.forte); escrever(ctx, t, x, y, w > max ? alto * max / w : alto, cor, o); }      // encolhe se não couber

// ======== 9. PERSONAGENS ========  silhuetas com esqueleto: quadril, joelhos e pés calculados a cada quadro
function poli(ctx, cor, p) { ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fill(); }
function bola(ctx, x, y, r, cor) { ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function linha(ctx, p, w) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.stroke(); }
function membro(ctx, x1, y1, x2, y2, l1, l2, lado, w1, w2) {      // dois ossos: acha o joelho (ou o cotovelo) e desenha
  let dx = x2 - x1, dy = y2 - y1, d = limite(Math.hypot(dx, dy), 0.1, l1 + l2 - 0.2), a = Math.atan2(dy, dx), b = Math.acos(limite((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * lado, jx = x1 + Math.cos(a - b) * l1, jy = y1 + Math.sin(a - b) * l1, fx = x1 + Math.cos(a) * d, fy = y1 + Math.sin(a) * d;
  linha(ctx, [x1, y1, jx, jy], w1); linha(ctx, [jx, jy, fx, fy], w2); return [fx, fy];
}
function sapato(ctx, x, y, a, s, n) { ctx.save(); ctx.translate(x, y); ctx.scale(Math.sign(s) * Math.max(0.55, Math.abs(s)), 1); ctx.rotate(a); poli(ctx, ctx.strokeStyle, [-2.6 * n, -4, 2 * n, -4, 7 * n, -1.4, 7 * n, 0, -3 * n, 0]); ctx.restore(); }
function osso(ctx, p, w) {                // dois segmentos retos e afilados num polígono só: coxa e canela, braço e antebraço
  let n = function (a) { let x = p[a + 2] - p[a], y = p[a + 3] - p[a + 1], d = Math.hypot(x, y) || 1; return [-y / d, x / d]; }, a = n(0), b = n(2), m = [a[0] + b[0], a[1] + b[1]], d = Math.max(1.1, m[0] * m[0] + m[1] * m[1]); m = [m[0] * 2 / d, m[1] * 2 / d]; let N = [a, m, b], q = [];
  [0, 1, 2].forEach(function (i) { q.push(p[i * 2] + N[i][0] * w[i] / 2, p[i * 2 + 1] + N[i][1] * w[i] / 2); }); [2, 1, 0].forEach(function (i) { q.push(p[i * 2] - N[i][0] * w[i] / 2, p[i * 2 + 1] - N[i][1] * w[i] / 2); }); poli(ctx, ctx.fillStyle, q);
}
function perna(ctx, qx, qy, f, l1, l2, s, g, w1, w2, n, reta) {      // devolve o joelho e um ponto logo abaixo dele, onde o casaco termina
  let tx = f.x - Math.sin(f.a) * 2 * s, ty = f.y - 3 - Math.max(0, Math.sin(f.a)) * 4, dx = tx - qx, dy = ty - qy, d = limite(Math.hypot(dx, dy), 0.1, l1 + l2 - 0.1), a = Math.atan2(dy, dx), b = Math.acos(limite((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * s * Math.max(0.35, Math.abs(g)), kx = qx + Math.cos(a - b) * l1, ky = qy + Math.sin(a - b) * l1, px = qx + Math.cos(a) * d, py = qy + Math.sin(a) * d;
  if (reta) osso(ctx, [qx, qy, kx, ky, px, py], [w1 + 1, w1, w2]); else { linha(ctx, [qx, qy, kx, ky], w1); linha(ctx, [kx, ky, px, py], w2); } sapato(ctx, px, py + 3, f.a, g, n); return { kx: kx, ky: ky, x: mistura(kx, px, 0.5), y: mistura(ky, py, 0.5) };
}
function olhos(ctx, h, x, y, g, t) {      // dois quadrados brancos. Diante do preto, é só o que se vê
  if (h.pisca > 0) return; let e = h.escuro || h.pego ? 1.35 : 1, d = t * (0.62 + 0.75 * (1 - Math.abs(g))) * e; ctx.fillStyle = h.ankh > 0 && (h.ankh > 90 || h.ankh % 12 < 7) ? "#ff7ad9" : "#fff"; [-1, 1].forEach(function (l) { ctx.fillRect(x + g * 2.1 + l * d - t * e / 2, y - t * e / 2, t * e, t * e); });
}
// Os dois são desenhados sem espelhar: g diz para onde o corpo está virado (-1 esquerda, 0 de frente, 1 direita). De frente, os ombros alargam.
function desenharProfessor(ctx, h, cor) {      // só linhas retas: planos recortados, como no desenho original
  let ar = !h.chao && !h.escada, r = h.freio || h.pivo ? 0 : passada(h).r, g = h.g, s = g < 0 ? -1 : 1, fr = 1 - Math.abs(g), parado = !ar && !h.freio && !h.pivo && Math.abs(h.vx) < 0.15, resp = parado ? Math.sin(tempo * 0.05) * 0.4 : 0, cai = ar ? limite(h.vy / 7, 0, 1) : 0, sobe = ar ? limite(-h.vy / 8, 0, 1) : 0;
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
  let ar = !h.chao && !h.escada, r = h.freio || h.pivo ? 0 : passada(h).r, g = h.g, s = g < 0 ? -1 : 1, fr = 1 - Math.abs(g), M = h.gm, k = h.coloca ? Math.sin(Math.PI * (1 - h.coloca / 24)) : 0, passo = Math.sin(h.fase * Math.PI * 4) * r, qy = -18 + h.pouso * 0.5 + k * 6 + passo * 1.2 + (r ? 0 : Math.sin(tempo * 0.06) * 0.5) + h.agacha * 0.55, inc = h.incl + k * 0.22 * s;
  ctx.save(); ctx.strokeStyle = ctx.fillStyle = cor; ctx.lineCap = ctx.lineJoin = "round"; perna(ctx, -1.6 * s, qy, h.pe[1], 9.4, 9.4, s, g, 3.8, 3, 0.95); perna(ctx, 1.6 * s, qy, h.pe[0], 9.4, 9.4, s, g, 3.8, 3, 0.95); ctx.translate(0, qy); ctx.rotate(inc);
  // a mala, maior que ele, deitada sobre as costas: vira por último e balança a cada passo
  let q = limite(h.sobe, -7, 7) * 0.6; ctx.save(); ctx.translate(-7 * M, -28.4 + q); ctx.rotate(0.34 * M + q * 0.012 * s); ctx.scale(0.88, 0.88); poli(ctx, cor, [-17, -17, -15, -20, 15, -20, 17, -17, 17, 13, 15, 16, -15, 16, -17, 13]); [[-18, -14], [14, -14], [-18, 6], [14, 6]].forEach(function (p) { ctx.fillRect(p[0], p[1], 4, 5); }); linha(ctx, [-11, -25, 9, -25], 8); bola(ctx, 11 * (M < 0 ? -1 : 1), -26, 6.4, cor); linha(ctx, [-4, -29, -3, -33, 3, -33, 4, -29], 1.6);
  ctx.translate(-19 * (M < 0 ? -1 : 1) * Math.max(0.3, Math.abs(M)), -8); ctx.rotate(-0.3 * M - inc + limite(h.lanterna, -0.9, 0.9)); linha(ctx, [0, 0, 0, 7], 1.2); poli(ctx, cor, [-3.2, 9, 0, 6, 3.2, 9, 2.8, 17, -2.8, 17]); ctx.fillStyle = "#ffd76a"; ctx.fillRect(-1.5, 10.5, 3, 4.6); ctx.restore();
  // o corpo magro, dobrado para a frente sob o peso
  ctx.strokeStyle = ctx.fillStyle = cor; let nx = 11 * g, ny = -9 + fr; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-0.6 * s, 0); ctx.quadraticCurveTo(-5 * g, -15, nx, ny); ctx.stroke(); if (fr > 0.1) linha(ctx, [-6.5 * fr, -10, 6.5 * fr, -10], 5.5);
  // um braço vai para trás, de punho fechado, guardando a bagagem; o outro segura a mala por baixo. Só se soltam para armar, frear ou cair
  let tras = [-14.5 * M, -2.5 + passo * 1.2], cima = [2 * M, -16 + q], m = k ? [s * (11 + k * 5), 7 + k * 8] : ar ? [s * 14, -14 + Math.sin(tempo * 0.6) * 5] : h.freio ? [h.freio * 14, -4] : cima; let f = membro(ctx, nx * 0.45, ny - 0.5, tras[0], tras[1], 9, 9.5, -s, 3.4, 2.8); bola(ctx, f[0], f[1], 2.7, cor); membro(ctx, nx * 0.75, ny + 1, m[0], m[1], 7.5, 8, -s, 3.2, 2.7);
  let G = h.gc; ctx.translate(nx + 5 * G, ny - 0.5 + fr * 2); ctx.scale(1.14, 1.14); ctx.rotate(-inc * 0.6 + (h.parado > 150 && h.parado % 360 > 290 ? -0.2 * s : 0)); linha(ctx, [-3.6 * G, 0.6, 0, 0], 3.4); poli(ctx, cor, [-3.6, 3, -4, -5, 4, -5, 4.2, 1, 2.4 + 1.4 * G, 4.6, -1 + 1.4 * G, 4.4]); poli(ctx, cor, [3 * G, -2.6, 7.4 * G, 0.4, 3.2 * G, 1.6]); poli(ctx, cor, [-4.8, -4, -3.8, -8.4, 3.8, -8.4, 4.8, -4, (4.8 + 3.4 * Math.abs(G)) * (G < 0 ? -1 : 1), -3.4, 0, -3]); olhos(ctx, h, 0.4 * G, -0.9, G, 1.7); ctx.restore();
}
function tentaculo(ctx, x0, y0, x1, y1, x2, y2, x3, y3, g0, g1) {      // uma curva que afina
  let px = x0, py = y0; for (let i = 1; i <= 9; i++) { let q = i / 9, u = 1 - q, x = u * u * u * x0 + 3 * u * u * q * x1 + 3 * u * q * q * x2 + q * q * q * x3, y = u * u * u * y0 + 3 * u * u * q * y1 + 3 * u * q * q * y2 + q * q * q * y3; ctx.lineWidth = mistura(g0, g1, q); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke(); px = x; py = y; }
}
function pata(ctx, x0, y0, jx, jy, x1, y1, g) {      // uma pata que afina até a ponta; o joelho puxa a curva, e o comprimento não muda
  let E = [], D = [], n = 10; for (let i = 0; i <= n; i++) { let q = i / n, u = 1 - q, cx = mistura(jx, x1, 0.22), cy = mistura(jy, y1, 0.22), ax = mistura(x0, jx, 0.8), ay = mistura(y0, jy, 0.8), x = u * u * u * x0 + 3 * u * u * q * ax + 3 * u * q * q * cx + q * q * q * x1, y = u * u * u * y0 + 3 * u * u * q * ay + 3 * u * q * q * cy + q * q * q * y1, dx = 3 * u * u * (ax - x0) + 6 * u * q * (cx - ax) + 3 * q * q * (x1 - cx), dy = 3 * u * u * (ay - y0) + 6 * u * q * (cy - ay) + 3 * q * q * (y1 - cy), d = Math.hypot(dx, dy) || 1, w = g * (1 - Math.pow(q, 1.25)) / 2; E.push(x - dy / d * w, y + dx / d * w); D.unshift(x + dy / d * w, y - dx / d * w); }
  poli(ctx, ctx.fillStyle, E.concat(D));
}
function desenharAlien(ctx, a, cor) {     // desfeito pelo Ankh, vira pó como os heróis
  if (a.po) return desenharPo(ctx, a);
  // aqui x e y já são os do mundo, porque as pontas ficam plantadas nele
  let cx = a.x, cy = a.y - 22 + a.corpo, pr = a.modo === "preso", treme = pr ? Math.sin(tempo * 1.1) * (a.t > PRESO - 90 ? 2.6 : 0.9) : 0, hx = cx + a.incl * 26 + treme + (a.balx || 0), hy = cy - 20 + (a.baly || 0); ctx.strokeStyle = ctx.fillStyle = cor; ctx.lineCap = "round";
  a.pes.forEach(function (p, i) { let l = Math.sign(p.d), bx = cx + p.d * 0.32, by = cy + 1, dx = p.x - bx, dy = p.y - by, L1 = i % 3 ? 12 : 15, L2 = i % 3 ? 17 : 21, d = limite(Math.hypot(dx, dy), 4, L1 + L2 - 0.4), an = Math.atan2(dy, dx), b = Math.acos(limite((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)); pata(ctx, bx, by, bx + Math.cos(an - b * l) * L1 * 1.25, by + Math.sin(an - b * l) * L1 * 1.25, bx + Math.cos(an) * d, by + Math.sin(an) * d, 5.8); });
  ctx.beginPath(); ctx.ellipse(cx + treme * 0.5, cy, 10, 6.4, a.incl * 0.4 + (a.gira || 0), 0, 7); ctx.fill(); ctx.lineWidth = 8.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx - a.incl * 10, cy - 10, hx, hy); ctx.stroke();
  let furia = a.modo === "caca" || a.modo === "susto" ? 1 : 0, pontas = [];
  [[-1, 0.5], [1, 0.62], [-1, -0.25], [1, -0.35]].forEach(function (b, i) {
    let o = Math.sin(tempo * (pr ? 0.4 : 0.07 + furia * 0.12) + i * 1.9 + a.n) * 5, ex = hx + b[0] * (31 - i * 1.5) + o * 0.7, ey = hy - b[1] * 26 - 2 + Math.cos(tempo * 0.06 + i * 2.1) * 5; if (furia) { ex = mistura(ex, hx + a.dir * (30 - i * 5), 0.45); ey = mistura(ey, hy - 14 + i * 7, 0.5); }
    tentaculo(ctx, hx + b[0] * 4, hy + 4, hx + b[0] * 20, hy + 12 + o, ex - b[0] * 14, ey + 13, ex, ey, 5.4, 2.6); bola(ctx, ex, ey, 4.4, cor); pontas.push([ex, ey, 2.6]);
  });
  bola(ctx, hx, hy, 11, cor); [[-9, -4], [-4, -10], [4, -10], [9, -4], [-5, -1], [1, -4], [6, 2]].forEach(function (p, i) { bola(ctx, hx + p[0], hy + p[1], 4.6, cor); pontas.push([hx + p[0] * 1.03, hy + p[1], i < 4 ? 2.9 : 2.5]); });
  // olhos: quadrados brancos, sempre de pé, mesmo quando o corpo se inclina
  let branco = a.tipo === "cacador" ? "#ffd23c" : "#fff", palpebra = a.tipo === "guarda" ? 0.5 : 1; pontas.forEach(function (p, i) { if ((tempo + i * 37 + Math.floor(a.n * 50)) % 230 < 6) return; let R = p[2] * a.abre * 0.86, n = i < 4 ? 0 : 1.6; let x = p[0] + a.olhar.x * n - R, y = p[1] + a.olhar.y * n - R, q = R * 0.62; ctx.fillStyle = branco; ctx.fillRect(x, y + R * 2 * (1 - palpebra), R * 2, R * 2 * palpebra); if (a.tipo === "sentinela") return; ctx.fillStyle = "#000"; ctx.fillRect(x + (R * 2 - q) * (0.5 + a.olhar.x * 0.3), palpebra < 1 ? y + R * 1.2 : y + (R * 2 - q) * (0.5 + a.olhar.y * 0.3), q, q); });      // caçador: olhos amarelos. guarda: pálpebras pesadas. sentinela: olhar vazio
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
function auraDoAnkh(ctx, h) {             // o poder: fagulhas que sobem e, sobre a cabeça, um Ankh que vai se apagando de cima para baixo
  let q = h.ankh / PODER, y = h.y - (h.quem === "p" ? 84 : 96), fim = h.ankh < 90 && h.ankh % 12 > 6; for (let i = 0; i < 9; i++) { let t = (tempo * 0.018 + i * 0.111) % 1, x = h.x + Math.sin(i * 2.4 + tempo * 0.03) * 19; ctx.fillStyle = i % 3 ? "#ff7ad9" : "#ffd0f0"; let r = 3.4 * (1 - t); ctx.fillRect(x - r / 2, h.y - 4 - t * 66, r, r); }
  desenhoDeAnkh(ctx, h.x, y, 0.72, "rgba(0,0,0,0.55)"); if (fim) return; ctx.save(); ctx.beginPath(); ctx.rect(h.x - 20, y + 18 - 37 * q, 40, 60); ctx.clip(); desenhoDeAnkh(ctx, h.x, y, 0.72, "#ff7ad9"); ctx.restore();
}
function desenharHeroi(ctx, h) {
  if (h.po) return desenharPo(ctx, h); let y = h.y; ctx.save(); ctx.translate(h.x, y);
  if (h.quem === "p") desenharProfessor(ctx, h, "#000"); else desenharAjudante(ctx, h, "#000"); ctx.restore();
}
// ======== 7b. MÚSICA ========  a trilha de Guilherme: cinco faixas paralelas, em fá frígio dominante, com 16 compassos a 100 batidas por minuto
// Três modos: "Sound Blaster" toca as gravações; "AdLib" toca as mesmas notas em síntese FM, com nove canais; "PC Speaker", numa única voz quadrada.
// As gravações vêm em window.TRILHA_DE_ANUBIS, num <script> da página, fora deste código. Sem elas, o jogo usa o AdLib.
const PASSO_DA_MUSICA = 0.15, VOLTA = 256, DURACAO = 38.4, SOBRA = 0.5;      // segundos por semicolcheia, passos por volta, segundos por volta, e a sobra gravada antes e depois do loop
const FAIXAS = ["base", "ritmo", "detalhe1", "flauta", "detalhe2"];
// quanto cada faixa soa em cada meia volta (8 compassos). As listas têm tamanhos diferentes, então a combinação demora horas para se repetir
const ARRANJO = { base: [1, 0.9, 1, 0.6, 1], ritmo: [0.8, 1, 1, 0.3, 1, 0.9, 1], detalhe1: [0, 1.1, 1.5], flauta: [1.4, 0, 1.1, 1.7], detalhe2: [0, 0, 1.6, 1.1, 0, 1.5, 0, 1.3, 0, 1, 1.6] };
const CENAS = {                           // e o peso de cada uma conforme o lugar
  titulo: { base: 1, ritmo: 0.3, detalhe1: 1, flauta: 1.2, detalhe2: 0.7 }, abertura: { base: 1, ritmo: 1.1, detalhe1: 1.2, flauta: 0.6, detalhe2: 1 },
  fase0: { base: 1, ritmo: 1, detalhe1: 1, flauta: 1, detalhe2: 1 }, fase1: { base: 0.85, ritmo: 1, detalhe1: 1.3, flauta: 1, detalhe2: 1.4 }
};
const PERIGO = { base: 1.15, ritmo: 1.6, detalhe1: 0.3, flauta: 0, detalhe2: 1.9 };      // com um alien atrás: o baixo na frente e a flauta calada
function lerPauta(t) {      // devolve, para cada passo, a nota que soa
  let r = [], p = 0, N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }; t.replace(/\|/g, " ").trim().split(/\s+/).forEach(function (n) { let m = /^(?:([A-G])([#b]?)(\d)|-)(?:\*(\d+))?$/.exec(n), d = +m[4] || 1; if (m[1]) { let x = { m: 12 * (+m[3] + 1) + N[m[1]] + (m[2] === "#" ? 1 : m[2] ? -1 : 0), ini: p, fim: p + d }; for (let k = 0; k < d; k++) r[p + k] = x; } p += d; }); r.tamanho = p; return r; }
// as notas, tiradas das gravações. "D4*6" é um ré que dura 6 passos; "-" é pausa; "|" separa os compassos
const ANDA = "F2*2 C2 F2 Gb2*2 F2 F2 C2 F2 Bb1*2 C2*2 F2*2", SOBE = "A2 F2 F2*2 Bb2 F2 A2*2 F2 A2 Eb2 F2 F2*2 A2 F2";
const NOTAS = {
  ritmo: [ANDA, SOBE, ANDA, SOBE, ANDA, ANDA, ANDA, ANDA, ANDA, SOBE, ANDA, SOBE, "Bb2*2 F2*2 C3*2 Bb2 C3 Bb2 Gb2 F2 Gb2 Gb2*2 Bb2 Gb2", "Bb2*2 F2 Bb2 C3*2 Bb2 C3 Gb2 Bb2 F2 Gb2 Gb2*2 F2 Gb2", "A2*2 F2 A2 Eb2*2 F2 Eb2 C2*2 Eb2*2 Bb1*2 C2*2", ANDA].join(" | "),
  detalhe1: "-*6 C4*2 F4*4 F4*2 F4*2 | F4*2 C5*2 C5*2 Bb4*2 Bb4*8 | -*6 Db4*2 F4*3 F4 F4*2 Db4 F4 | F4*4 -*12 | -*2 A4*2 A4*2 C5*2 Db4 C5*5 A4*2 | -*6 C4 C4 F4*2 F4 F4*5 | -*16 | -*2 C4*4 F4 F4 Eb4*8 | -*6 C4 C4 F4*3 F4*3 F4*2 | F4*4 -*2 F4*2 F4*6 F4*2 | -*4 C4*2 -*4 Bb3*2 Eb4*2 F4*2 | F4 A4*7 F4*4 -*4 | -*6 Db4*2 F4 F4*3 F4*4 | - F4*8 -*2 F4*5 | -*8 Eb4*2 Bb4*2 E4*2 C5*2 | C5*6 -*6 C5*4",
  flauta: "-*4 C4*3 E4 E4*2 Db4*2 C4 E4 E4*2 | E4*5 E4*3 E4*2 E4*6 | - E4*2 E4*8 -*5 | -*4 F4 F4 A4 A4*2 Gb4 Gb4 A4*2 A4*2 A4 | - A4*3 A4 A4 C5 C5*2 Bb4 A4 A4*2 A4 Gb4 Gb4 | Gb4 Gb4 A4*6 Gb4 Gb4 Gb4*6 | -*16 | -*5 A3 A3 C4 C4*2 Bb3 A3 A3 C4 A3*2 | A3*3 -*13 | -*5 Gb4 Gb4 F4 F4*2 Db4 F4 F4 C4 F4 C4 | C4*2 C4*2 C4 C4 C4*3 C4*6 F4 | F4*3 -*13 | -*5 F4 A4 A4 A4 A4*2 F4 A4 A4*2 F4 | -*16 | -*16 | -*16",
  detalhe2: "-*10 F5 F5*3 F5 C5 | C5*5 - C5*2 F5*2 F5 F5 F5*3 - | - F5*2 F5*2 -*11 | -*16 | -*2 Eb5*4 Eb5*2 Eb5*5 -*3 | -*7 Gb5 Db5 Gb5 Db5 Gb5 Db5 Gb5*2 Db5 | Gb5 C5*8 -*4 C5 -*2 | -*16 | -*16 | -*2 A5*4 A5*8 -*2 | -*16 | -*16 | -*6 Db5 Gb5*3 Gb5 Gb5*3 -*2 | -*7 Gb5 Db5 Gb5 Db5 Gb5 Db5 Gb5*2 Db5 | Gb5 C5*5 Db5*2 Db5*2 C5*2 -*4 | -*16"
};
// as segundas vozes, que só o AdLib tem canais para tocar
Object.assign(NOTAS, {
  detalhe1b: "-*8 C4*4 C4*4 | C4*2 F4*2 F4*2 F4*2 -*8 | -*8 Db4*4 Db4*4 | Db4*4 -*12 | -*4 C4*2 C4*2 -*8 | -*8 C4 C4*7 | -*16 | -*8 F4*8 | -*8 C4*3 C4*5 | -*6 C4*2 C4*8 | -*12 Bb3*4 | Bb3*8 -*8 | -*8 Db4*8 | -*16 | -*14 F4*2 | F4*6 -*6 F4*4",
  flautab: "-*7 C4*2 -*3 C4*4 | -*6 C4*4 - C4*2 -*3 | - C4*4 -*11 | -*6 F4 F4*2 -*2 F4*2 F4*2 - | -*16 | -*2 Gb4*6 -*8 | -*2 Gb4*8 -*6 | -*8 A3*2 -*6 | -*16 | -*9 Db4 Db4 Db4*2 -*3 | -*6 F4*2 -*8 | -*16 | -*6 F4*2 - Gb4 Gb4 - F4 F4 -*2 | -*16 | -*16 | -*16"
});
const PAUTAS = {}; Object.keys(NOTAS).forEach(function (n) { PAUTAS[n] = lerPauta(NOTAS[n]); });
const ACORDES = [[65, 72, 77], [65, 69, 72], [65, 70, 77], [65, 72, 77], [63, 70, 75], [61, 70, 73], [61, 65, 72], [65, 72, 77], [65, 72, 77], [65, 69, 72], [65, 70, 77], [65, 70, 72], [66, 70, 72], [66, 73, 78], [65, 68, 73], [65, 72, 77]];      // a faixa "base", um acorde por compasso

function novaOrquestra(AC) {
  let O = { AC: AC, t0: AC.currentTime + 0.12, em: 0, perigo: 0, vol: {}, faixas: {}, gravado: {}, chip: {}, pronta: false }, no = function (g, para) { let n = AC.createGain(); n.gain.value = g; n.connect(para); return n; };
  let aperta = AC.createDynamicsCompressor(); aperta.threshold.value = -12; aperta.ratio.value = 3; aperta.release.value = 0.25; O.mestre = no(0, AC.destination); aperta.connect(O.mestre); O.abafa = AC.createBiquadFilter(); O.abafa.type = "lowpass"; O.abafa.frequency.value = 18000; O.abafa.connect(aperta);
  let sala = AC.createConvolver(), n = Math.floor(AC.sampleRate * 2.4), b = AC.createBuffer(2, n, AC.sampleRate); for (let c = 0; c < 2; c++) { let d = b.getChannelData(c), q = 0; for (let i = 0; i < n; i++) { let k = i / n; q += (Math.random() * 2 - 1 - q) * mistura(0.7, 0.12, k); d[i] = q * Math.pow(1 - k, 3.2); } } sala.buffer = b; O.sala = sala; sala.connect(no(0.25, AC.destination));      // o eco de pedra das portas e placas
  FAIXAS.forEach(function (f) { O.vol[f] = 0; O.faixas[f] = no(0, O.abafa); O.gravado[f] = no(0, O.faixas[f]); O.chip[f] = no(0, O.faixas[f]); });      // gravação e AdLib passam pelo mesmo volume
  let T = window.TRILHA_DE_ANUBIS; O.temGravacao = !!T;
  if (T) Promise.all(FAIXAS.map(function (f) { let t = atob(T[f].mp3), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return new Promise(function (sim, nao) { AC.decodeAudioData(u.buffer, sim, nao); }); })).then(function (B) {
    let t = AC.currentTime + 0.08, onde = (((t - O.t0) % DURACAO) + DURACAO) % DURACAO;      // todas partem no mesmo instante e repetem o mesmo trecho: nunca saem de sincronia
    B.forEach(function (b, i) { let s = AC.createBufferSource(), f = FAIXAS[i]; s.buffer = b; s.loop = true; s.loopStart = SOBRA; s.loopEnd = SOBRA + DURACAO; s.connect(no(T[f].ganho, O.gravado[f])); s.start(t, SOBRA + onde); }); O.pronta = true;
  }).catch(function () { O.temGravacao = false; });
  O.pc = novoAltoFalante(AC); O.fm = novoAdLib(AC, O.chip); return O;
}

// ---- PC Speaker: uma voz só, ligada ou desligada, sem volume. Várias notas ao mesmo tempo viram um revezamento rápido, e cada efeito cala a música ----
const VOLUME_DO_PC = 0.05;
function suavizar(f) { return VOLUME_DO_PC * Math.pow(Math.min(1, 260 / f), 0.75); }      // quanto mais aguda a nota, mais baixa: a onda quadrada fere o ouvido lá em cima
function novoAltoFalante(AC) {
  let agudo = AC.createBiquadFilter(), grave = AC.createBiquadFilter(), voz = function (para) { let o = AC.createOscillator(), g = AC.createGain(); o.type = "square"; g.gain.value = 0; o.connect(g); g.connect(para); o.start(); return { o: o, g: g }; };
  agudo.type = "lowpass"; agudo.frequency.value = 2300; agudo.Q.value = 0.3; grave.type = "highpass"; grave.frequency.value = 170; grave.connect(agudo); agudo.connect(AC.destination);      // o cone minúsculo dentro do gabinete
  let vez = AC.createGain(); vez.connect(grave); let M = voz(vez), E = voz(grave), P = { ate: 0, prio: 0 };
  P.nota = function (m, t) { let f = 440 * Math.pow(2, (m - 69) / 12); if (m) M.o.frequency.setValueAtTime(f, t); M.g.gain.setValueAtTime(m ? suavizar(f) : 0, t); };
  P.calar = function () { let t = AC.currentTime; M.g.gain.cancelScheduledValues(t); M.o.frequency.cancelScheduledValues(t); M.g.gain.setValueAtTime(0, t); };
  P.efeito = function (notas, dur, prio) {      // frequências em sequência; 0 é silêncio
    let t = AC.currentTime + 0.004; if (t < P.ate && prio < P.prio) return; P.ate = t + dur; P.prio = prio; [E.o.frequency, E.g.gain, vez.gain].forEach(function (p) { p.cancelScheduledValues(t); });
    notas.forEach(function (f, i) { f = Math.min(f, 1800); let q = t + dur * i / notas.length; if (f) E.o.frequency.setValueAtTime(f, q); E.g.gain.setValueAtTime(f ? suavizar(f) * 1.25 : 0, q); }); E.g.gain.setValueAtTime(0, t + dur); vez.gain.setValueAtTime(0, t); vez.gain.setValueAtTime(1, t + dur);
  };
  return P;
}

// ---- AdLib: o chip YM3812 em miniatura. Em cada canal, uma onda (o modulador) entorta outra (a portadora), e o timbre sai desse empurrão ----
// razao: a frequência do modulador em relação à nota. brilho: quanto ele entorta, no ataque e depois. ataque, cai, solta: tempos do envelope, em segundos
const TIMBRES = {
  base: { razao: 1, brilho: [1.1, 0.75], ataque: 0.09, cai: 0.9, sustenta: 0.7, solta: 0.22, treme: 3.7, vol: 0.1 }, ritmo: { razao: 1, brilho: [4.4, 1.6], ataque: 0.004, cai: 0.13, sustenta: 0.5, solta: 0.05, vol: 0.21 },
  detalhe1: { razao: 3, brilho: [2.1, 0.25], ataque: 0.004, cai: 0.22, sustenta: 0.3, solta: 0.28, vol: 0.12 }, flauta: { razao: 1, brilho: [0.9, 0.32], ataque: 0.035, cai: 0.2, sustenta: 0.8, solta: 0.09, vibra: 6.1, vol: 0.13 },
  detalhe2: { razao: 4, brilho: [1.5, 0.12], ataque: 0.003, cai: 0.3, sustenta: 0.2, solta: 0.4, vol: 0.075 }
};
const CANAIS = [["base", 0], ["base", 1], ["base", 2], ["ritmo", "ritmo"], ["flauta", "flauta"], ["flauta", "flautab"], ["detalhe1", "detalhe1"], ["detalhe1", "detalhe1b"], ["detalhe2", "detalhe2"]];      // nove, como na placa
function novoAdLib(AC, saidas) {
  let P = { ate: 0, prio: 0 }, no = function (g, para) { let n = AC.createGain(); n.gain.value = g; n.connect(para); return n; }, hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  let canal = function (para) { let c = AC.createOscillator(), m = AC.createOscillator(), i = AC.createGain(), g = no(0, para); i.gain.value = 0; m.connect(i); i.connect(c.frequency); c.connect(g); c.start(); m.start(); return { c: c, m: m, i: i, g: g }; };
  let onda = function (f) { let o = AC.createOscillator(); o.frequency.value = f; o.start(); return o; }, tremor = onda(3.7), vibra = onda(6.1);
  let C = CANAIS.map(function (q) { let t = TIMBRES[q[0]], k = canal(saidas[q[0]]); if (t.vibra) { let v = AC.createGain(); v.gain.value = 9; vibra.connect(v); v.connect(k.c.detune); v.connect(k.m.detune); } if (t.treme) { let v = no(0.012, k.g.gain); tremor.connect(v); k.tremor = v; v.gain.value = 0; } return k; });
  P.nota = function (n, m, t, dur) {
    let k = C[n], T = TIMBRES[CANAIS[n][0]], f = hz(m), fm = f * T.razao, v = T.vol * Math.pow(Math.min(1, 520 / f), 0.45); k.c.frequency.setValueAtTime(f, t); k.m.frequency.setValueAtTime(fm, t);
    k.i.gain.setValueAtTime(T.brilho[0] * fm, t); k.i.gain.setTargetAtTime(T.brilho[1] * fm, t, T.cai); k.g.gain.setTargetAtTime(v, t, T.ataque); k.g.gain.setTargetAtTime(v * T.sustenta, t + T.ataque * 4, T.cai); k.g.gain.setTargetAtTime(0, t + Math.max(T.ataque * 4 + 0.01, dur * 0.93), T.solta / 3); if (k.tremor) k.tremor.gain.setValueAtTime(v * 0.12, t);
  };
  P.calar = function () { let t = AC.currentTime; C.forEach(function (k) { k.g.gain.cancelScheduledValues(t); k.g.gain.setTargetAtTime(0, t, 0.03); if (k.tremor) { k.tremor.gain.cancelScheduledValues(t); k.tremor.gain.setValueAtTime(0, t); } }); };
  let E = [0, 1, 2, 3, 4, 5, 6, 7].map(function () { return canal(AC.destination); }), vez = 0;
  P.efeito = function (notas, dur, prio, ruido, vol, canalFixo) {      // os efeitos também em FM; o ruído é um modulador desafinado e forte demais
    let t = AC.currentTime + 0.004, k = canalFixo === undefined ? E[vez = (vez + 1) % 2] : E[canalFixo], v = vol === undefined ? 0.1 : vol; [k.c.frequency, k.m.frequency, k.i.gain, k.g.gain].forEach(function (p) { p.cancelScheduledValues(t); });
    notas.forEach(function (f, i) { let q = t + dur * i / notas.length, fm = Math.max(1, f) * (ruido ? 1.414 : 2); if (f) { k.c.frequency.setValueAtTime(f, q); k.m.frequency.setValueAtTime(fm, q); k.i.gain.setValueAtTime(fm * (ruido ? 5 : 0.8), q); } k.g.gain.setTargetAtTime(f ? v : 0, q, 0.003); }); k.g.gain.setTargetAtTime(0, t + dur, ruido ? 0.02 : 0.05);
  };
  return P;
}
function passoDoAdLib(O, p, t) {          // cada canal toca a sua pauta; o volume de cada faixa fica por conta de conduzir
  let A = ACORDES[Math.floor(p / 16)]; if (p % 16 === 0) [-24, -24, -12].forEach(function (d, i) { O.fm.nota(i, A[i] + d, t, 16 * PASSO_DA_MUSICA); });
  CANAIS.forEach(function (c, i) { let n = i > 2 && PAUTAS[c[1]][p]; if (n && n.ini === p) O.fm.nota(i, n.m, t, (n.fim - n.ini) * PASSO_DA_MUSICA); });
}
function placaDeSom() { let a = opcoes.audio; return a === "sb" && orquestra && !orquestra.temGravacao ? "adlib" : a; }      // "sb", "adlib" ou "pc"
function passoDoPC(O, p, t) {             // uma semicolcheia em 8 fatias: o baixo leva as duas primeiras, e o resto se reveza
  let tem = function (f) { return O.vol[f] > 0.5; }, i = p % 16, T = PASSO_DA_MUSICA / 8, R = tem("ritmo") && PAUTAS.ritmo[p], canto = ["flauta", "detalhe1", "detalhe2"].filter(tem).map(function (f) { return PAUTAS[f][p]; }).filter(Boolean), A = ACORDES[Math.floor(p / 16)], perto = O.perigo > 0.4;
  for (let k = 0; k < 8; k++) {
    let m = 0; if (R && (k < 2 || (perto && k < 4))) m = R.m + (perto && k > 1 ? 24 : 12); else if (canto.length) { let n = canto[k % canto.length]; m = n.fim === p + 1 && k > 5 ? 0 : n.m; } else if (tem("base") && !perto && k < 6 && i % 4 !== 3) m = A[(k + i) % 3];
    trocarNota(O, m, t + k * T);
  }
}
function trocarNota(O, m, t) { if (m !== O.pc.m) { O.pc.m = m; O.pc.nota(m, t); } }
const IMPORTA = { corrente: 0, coracao: 0, chave: 2, guarda: 2, pego: 3, passou: 3, alien: 2 };
function bipar(n, s, k) {                 // traduz um som do jogo para o alto-falante ou para o chip FM
  if (!orquestra || k < 0.3) return; let q = Math.max(2, Math.round(s.time * 60)), L = s.steps; if (!L) { L = []; for (let i = 0; i < q; i++) { let f = mistura(s.from, s.to, i / (q - 1)); L.push(limite(s.wave === "noise" ? f * (0.45 + Math.random()) : f, 45, 4000)); } }
  let ruido = s.wave === "noise"; if (placaDeSom() === "pc") orquestra.pc.efeito(L, s.time, IMPORTA[n] === undefined ? 1 : IMPORTA[n]); else orquestra.fm.efeito(L, s.time, 1, ruido, limite(s.volume * k * (s.wave === "square" || s.wave === "sawtooth" ? 2.2 : 0.8), 0, 0.22));
}

// ---- pedra arrastada: um ronco contínuo, com raspados irregulares. O volume, o brilho e o tom seguem a velocidade de quem se move ----
function novaPedra(AC, eco) {
  let R = AC.sampleRate, n = R * 4, b = AC.createBuffer(1, n, R), d = b.getChannelData(0), grave = 0, medio = 0, fino = 0, prende = 0, treme = 1, alvo = 1;
  for (let i = 0; i < n; i++) {
    let r = Math.random() * 2 - 1; grave += (r - grave) * 0.012; medio += (r - medio) * 0.05; fino += (r - fino) * 0.2;
    if (Math.random() < 26 / R) prende = 0.5 + Math.random() * 0.8; prende *= 1 - 24 / R;      // a pedra agarra e solta, umas 26 vezes por segundo
    if (Math.random() < 7 / R) alvo = 0.55 + Math.random() * 0.75; treme += (alvo - treme) * 14 / R;
    d[i] = (grave * 8.5 * treme + (medio - grave) * (0.6 + 2.6 * prende) + (fino - medio) * 0.4 * prende) * 0.5;
  }
  let f = Math.floor(R * 0.08); for (let i = 0; i < f; i++) d[n - f + i] = mistura(d[n - f + i], d[Math.max(0, f - 1 - i)], i / f);      // emenda o fim no começo, sem estalo
  let s = AC.createBufferSource(), y = AC.createBiquadFilter(), c = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; s.loop = true; y.type = "lowpass"; y.frequency.value = 400; y.Q.value = 0.5; c.type = "peaking"; c.frequency.value = 105; c.Q.value = 0.9; c.gain.value = 6; g.gain.value = 0; s.connect(y); y.connect(c); c.connect(g); g.connect(AC.destination); if (eco) { let e = AC.createGain(); e.gain.value = 0.5; g.connect(e); e.connect(eco); } s.start();
  return { b: b, mover: function (v, longe, t) { let k = limite(v, 0, 1.7); g.gain.setTargetAtTime(k > 0.01 ? VOLUME_DA_PEDRA * longe * (0.35 + 0.65 * Math.min(1, k)) : 0, t, k > 0.01 ? 0.05 : 0.09); y.frequency.setTargetAtTime(190 + 480 * k, t, 0.06); s.playbackRate.setTargetAtTime(0.5 + 0.2 * k, t, 0.08); } };
}
const VOLUME_DA_PEDRA = 0.6;
function arrastarPedra() {                // a cada quadro: a porta que mais se ouve manda no som
  let O = orquestra; if (!O) return; if (!O.pedra) O.pedra = novaPedra(O.AC, O.sala); let v = 0, longe = 0;
  if (opcoes.som && F && (estado === "jogo" || estado === "saindo")) F.portas.forEach(function (p) { let q = limite(1.35 - Math.abs(p.x - cam.x) / 620, 0, 1); if (p.move && q > longe) { longe = q; v = p.vel * PORTA_ABRE; } });
  let modo = placaDeSom(); if (modo !== "sb") { if (v > 0.01 && longe > 0.3) { let f = [46 + Math.random() * (40 + 50 * v)]; if (modo === "pc") O.pc.efeito(f, 0.03, 1); else O.fm.efeito(f, 0.04, 1, true, 0.16 * longe * (0.4 + 0.6 * Math.min(1, v)), 2); } v = 0; }      // sem as gravações, a pedra vira um ronco de notas graves
  O.pedra.mover(v * (longe > 0 ? 1 : 0), longe, O.AC.currentTime);
}
// ---- a placa: a pedra raspa para baixo, a catraca estala três vezes, e ela encaixa no fundo. Ao soltar, sobe mais leve ----
function somDaPlaca(AC, b, t, v, sobe, eco) {
  let saida = AC.createGain(); saida.gain.value = v * (sobe ? 0.5 : 1); saida.connect(AC.destination); if (eco) { let e = AC.createGain(); e.gain.value = 0.6; saida.connect(e); e.connect(eco); }
  let raspa = function (em, dur, tom, tipo, f, q, vol, ataque) { let s = AC.createBufferSource(), y = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = tom; y.type = tipo; y.frequency.value = f; y.Q.value = q; g.gain.setValueAtTime(0.0001, t + em); g.gain.linearRampToValueAtTime(vol, t + em + ataque); if (dur > 0.2) g.gain.linearRampToValueAtTime(vol * 0.8, t + em + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.001, t + em + dur); s.connect(y); y.connect(g); g.connect(saida); s.start(t + em, Math.random() * 3); s.stop(t + em + dur + 0.02); };
  let bate = function (em, de, para, dur, vol, tipo) { let o = AC.createOscillator(), g = AC.createGain(); o.type = tipo || "sine"; o.frequency.setValueAtTime(de, t + em); o.frequency.exponentialRampToValueAtTime(para, t + em + dur * 0.6); g.gain.setValueAtTime(vol, t + em); g.gain.exponentialRampToValueAtTime(0.001, t + em + dur); o.connect(g); g.connect(saida); o.start(t + em); o.stop(t + em + dur + 0.02); };
  let estalo = function (em, vol) { bate(em, 410, 230, 0.045, vol, "triangle"); raspa(em, 0.035, 4, "bandpass", 1500, 1.5, vol * 3, 0.002); };
  if (sobe) { raspa(0, 0.24, 1.5, "lowpass", 900, 0.6, 0.6, 0.05); estalo(0.07, 0.16); estalo(0.17, 0.2); return; }
  raspa(0, 0.36, 1.15, "lowpass", 760, 0.7, 0.75, 0.05); estalo(0.07, 0.17); estalo(0.17, 0.19); estalo(0.26, 0.22);
  bate(0.33, 118, 50, 0.3, 0.62); bate(0.33, 236, 120, 0.09, 0.26, "triangle"); raspa(0.33, 0.13, 1.8, "lowpass", 620, 0.7, 1.3, 0.004);
}
const VOLUME_DA_PLACA = 0.55;
function moverPlaca(x, sobe) {
  if (!opcoes.som || !palco) return; let O = orquestra, k = limite(1.35 - Math.abs(x - cam.x) / 620, 0, 1); if (!O || !O.pedra) return tocar(sobe ? "placaSolta" : "placa", x);
  let modo = placaDeSom(); if (modo !== "sb") { let L = sobe ? [110, 130, 0, 150, 175, 0, 200] : [170, 150, 0, 140, 122, 0, 110, 95, 0, 62, 55, 50], q = sobe ? 0.22 : 0.38; if (k > 0.3) { if (modo === "pc") O.pc.efeito(L, q, 1); else O.fm.efeito(L, q, 1, true, 0.17 * k); } return; }
  if (k > 0.03) somDaPlaca(O.AC, O.pedra.b, O.AC.currentTime + 0.005, VOLUME_DA_PLACA * k, sobe, O.sala);
}
// ---- balanças e elevadores: o zunido macio da roldana e da corda, que sobe e desce com a velocidade, e um estalinho de madeira de tempos em tempos ----
const VOLUME_DAS_MAQUINAS = 0.24;
function novaMaquina(AC, b, eco, tom) {
  let no = function (g, para) { let n = AC.createGain(); n.gain.value = g; n.connect(para); return n; }, sai = no(0, AC.destination), y = AC.createBiquadFilter(), s = AC.createBufferSource(), n = AC.createBiquadFilter(); if (eco) sai.connect(no(0.7, eco)); y.type = "lowpass"; y.frequency.value = 420; y.connect(sai);
  let O = [[1, 0.2], [1.5, 0.1], [2.01, 0.07]].map(function (p) { let o = AC.createOscillator(); o.type = "triangle"; o.frequency.value = tom * p[0]; o.connect(no(p[1], y)); o.start(); return [o, p[0]]; });
  s.buffer = b; s.loop = true; s.playbackRate.value = 1.7; n.type = "bandpass"; n.frequency.value = 520; n.Q.value = 0.8; s.connect(n); n.connect(no(0.9, sai)); s.start();      // a corda roçando na madeira
  return function (v, k, t) { sai.gain.setTargetAtTime(v > 0.02 ? VOLUME_DAS_MAQUINAS * k * (0.25 + 0.75 * v) : 0, t, v > 0.02 ? 0.12 : 0.16); O.forEach(function (o) { o[0].frequency.setTargetAtTime(tom * o[1] * (0.75 + 0.5 * v), t, 0.1); }); n.frequency.setTargetAtTime(330 + 420 * v, t, 0.1); };
}
function toque(de, para, vol, dur, k) {   // uma batida macia, sem ataque
  let A = orquestra.AC, t = A.currentTime + 0.004, o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(para, t + dur * 0.7); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * k, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0004, t + dur); o.connect(g); g.connect(A.destination); let e = A.createGain(); e.gain.value = 0.6; g.connect(e); e.connect(orquestra.sala); o.start(t); o.stop(t + dur + 0.02);
}
function ouveDe(x, y) { return limite(1.3 - Math.hypot(x - cam.x, y - herois[ativo].y) / 620, 0, 1); }
function encostar(x, forca) {             // o fim do curso
  let O = orquestra, k = limite(1.3 - Math.abs(x - cam.x) / 620, 0, 1) * forca, modo = placaDeSom(); if (!opcoes.som || !O || k < 0.05) return;
  if (modo === "sb") toque(105, 62, 0.3, 0.2, k); else if (modo === "pc") O.pc.efeito([90, 65], 0.04, 0); else O.fm.efeito([105, 80, 62], 0.12, 0, false, 0.12 * k);
}
function rodarMaquinas() {                // a cada quadro: uma voz para as balanças e outra para os elevadores, sempre a que está mais perto
  let O = orquestra; if (!O || !O.pedra) return; if (!O.maquinas) O.maquinas = [novaMaquina(O.AC, O.pedra.b, O.sala, 82), novaMaquina(O.AC, O.pedra.b, O.sala, 98)];
  let modo = placaDeSom(), vale = opcoes.som && F && estado === "jogo", L = vale ? [F.balancas.map(function (b) { return { x: (b.a + b.b) / 2, y: b.A.y, v: Math.abs(b.A.dy) }; }), F.elevadores.map(function (e) { return { x: e.D.x + e.D.w / 2, y: e.S.y, v: Math.abs(e.S.dy) }; })] : [[], []];
  L.forEach(function (q, i) {
    let m = q.filter(function (a) { return a.v > 0.12; }).sort(function (a, b) { return ouveDe(b.x, b.y) - ouveDe(a.x, a.y); })[0], v = m ? limite(m.v / 5, 0.05, 1) : 0, k = m ? ouveDe(m.x, m.y) : 0; O.maquinas[i](modo === "sb" ? v : 0, k, O.AC.currentTime); if (!m || k < 0.05) return;
    if (modo === "adlib") O.fm.efeito([(i ? 98 : 82) * (0.75 + 0.5 * v)], 0.05, 0, false, 0.05 * k * (0.3 + 0.7 * v), 6 + i);
    let c = O.corda || (O.corda = [0, 0]); c[i] += m.v; if (c[i] < 34) return; c[i] = 0;      // um estalinho a cada tanto de corda
    let f = (i ? 620 : 480) * (0.94 + Math.random() * 0.12); if (modo === "sb") toque(f, f * 0.7, 0.05, 0.05, k); else if (modo === "pc") { if (k > 0.4) O.pc.efeito([i ? 230 : 180], 0.014, 0); } else O.fm.efeito([f], 0.02, 0, false, 0.03 * k);
  });
}
// ---- a desintegração: areia que se solta, cada vez mais fina, e vidrinhos caindo de tom. Ao recompor, o caminho inverso ----
function areia(AC, b, t, volta, v, eco) {
  let dur = volta ? 0.42 : 0.95, s = AC.createBufferSource(), y = AC.createBiquadFilter(), g = AC.createGain(), sai = AC.createGain(); sai.gain.value = v; sai.connect(AC.destination); if (eco) { let e = AC.createGain(); e.gain.value = 0.9; sai.connect(e); e.connect(eco); }
  s.buffer = b; s.playbackRate.setValueAtTime(volta ? 9 : 4, t); s.playbackRate.linearRampToValueAtTime(volta ? 4 : 9, t + dur); y.type = "bandpass"; y.Q.value = 0.9; y.frequency.setValueAtTime(volta ? 4200 : 900, t); y.frequency.exponentialRampToValueAtTime(volta ? 900 : 4200, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(3.4, t + dur * (volta ? 0.8 : 0.18)); g.gain.exponentialRampToValueAtTime(0.002, t + dur); s.connect(y); y.connect(g); g.connect(sai); s.start(t, Math.random() * 2); s.stop(t + dur + 0.02);
  let n = volta ? 9 : 20; for (let i = 0; i < n; i++) { let q = i / n, em = t + dur * 0.85 * q + Math.random() * 0.03, m = 89 - Math.round((volta ? 1 - q : q) * 30), G = [5, 6, 9, 10, 0, 1, 3], o = AC.createOscillator(), a = AC.createGain(); while (G.indexOf(m % 12) < 0) m--; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); a.gain.setValueAtTime(0.0001, em); a.gain.linearRampToValueAtTime(0.13, em + 0.004); a.gain.exponentialRampToValueAtTime(0.0005, em + 0.13); o.connect(a); a.connect(sai); o.start(em); o.stop(em + 0.14); }      // na escala da música
}
const VOLUME_DA_AREIA = 0.4;
function somDoPo(x, volta) {
  let O = orquestra; if (!opcoes.som || !palco) return; if (placaDeSom() !== "sb" || !O || !O.pedra) return tocar(volta ? "recompoe" : "pego", volta ? undefined : x); areia(O.AC, O.pedra.b, O.AC.currentTime + 0.004, volta, VOLUME_DA_AREIA * (volta ? 0.7 : 1), O.sala);
}
// ---- os passos: um som para cada pé que toca o chão ----
const VOLUME_DOS_PASSOS = 0.5;
const PERNAS_DO_ALIEN = [1, 1.498, 1.06, 1.682, 0.89, 1.335];      // cada perna tem a sua nota, e o andar vira um arpejo torto
function somDoPasso(AC, b, t, quem, v, forca, pe, eco) {
  let saida = AC.createGain(), alien = quem === "alien", solta = function (g, em, vol, dur) { g.gain.setValueAtTime(vol, t + em); g.gain.exponentialRampToValueAtTime(0.0008, t + em + dur); }, r = 0.93 + Math.random() * 0.14; saida.gain.value = v; saida.connect(AC.destination); if (eco) { let e = AC.createGain(); e.gain.value = alien ? 1.3 : 0.45; saida.connect(e); e.connect(eco); }
  let raspa = function (em, tom, tipo, f, q, vol, dur) { let s = AC.createBufferSource(), y = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = tom; y.type = tipo; y.frequency.value = f; y.Q.value = q; solta(g, em, vol, dur); s.connect(y); y.connect(g); g.connect(saida); s.start(t + em, Math.random() * 3); s.stop(t + em + dur + 0.01); };
  let bate = function (em, de, para, vol, dur) { let o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(de, t + em); o.frequency.exponentialRampToValueAtTime(para, t + em + dur * 0.7); solta(g, em, vol, dur); o.connect(g); g.connect(saida); o.start(t + em); o.stop(t + em + dur + 0.01); };
  if (quem === "p") { let y = pe ? 1.08 : 0.96; bate(0, 210 * y * r, 95, 0.5, 0.05); raspa(0, 5, "bandpass", 1500 * y * r, 1.6, 3.3, 0.03); raspa(0.03, 6, "bandpass", 2500 * r, 2, 1.8 * forca, 0.022); return; }      // sola de couro: o salto, e logo depois a ponta
  if (quem === "a") {                     // bota pesada
    bate(0, 128 * r, 52, 0.8, 0.12); bate(0, 270 * r, 120, 0.34, 0.05); raspa(0, 2.4, "lowpass", 900, 0.7, 1.3, 0.06); return;
  }
  // o alien: uma gota de vidro que escorrega para cima, modulada por um tom desafinado, e um estalo de casca
  let f = 310 * PERNAS_DO_ALIEN[pe % 6] * (forca > 1 ? 1.5 : 1) * (0.985 + Math.random() * 0.03), dur = forca > 1 ? 0.1 : 0.15, c = AC.createOscillator(), m = AC.createOscillator(), n = AC.createGain(), g = AC.createGain(), w = AC.createOscillator(), wg = AC.createGain();
  c.frequency.setValueAtTime(f * 0.6, t); c.frequency.exponentialRampToValueAtTime(f * 1.9, t + dur * 0.35); c.frequency.exponentialRampToValueAtTime(f * 1.2, t + dur); m.frequency.value = f * 1.414; n.gain.setValueAtTime(f * 3.2, t); n.gain.exponentialRampToValueAtTime(f * 0.1, t + dur); w.frequency.value = 43; wg.gain.value = 0.16; w.connect(wg); wg.connect(g.gain);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.36, t + 0.012); g.gain.setTargetAtTime(0, t + 0.03, dur / 4); wg.gain.setValueAtTime(0.16, t); wg.gain.exponentialRampToValueAtTime(0.0005, t + dur); m.connect(n); n.connect(c.frequency); c.connect(g); g.connect(saida); [c, m, w].forEach(function (o) { o.start(t); o.stop(t + dur + 0.08); }); raspa(0, 8, "bandpass", 4300 * r, 6, 7, 0.014);
}
function longeDoHeroi(a) { let h = herois[ativo]; return Math.hypot(a.x - h.x, (a.y - h.y) * 1.6); }      // a altura pesa mais: outro andar é mais longe
function alienQueSeOuve() {               // só o mais próximo de quem está em jogo faz som; o outro só toma a vez se chegar bem mais perto
  let perto = F.aliens.reduce(function (m, a) { return a.modo === "po" || a.modo === "cai" || a.tipo === "sentinela" ? m : !m || longeDoHeroi(a) < longeDoHeroi(m) ? a : m; }, null); if (!perto) return null; if (F.aliens.indexOf(F.ouvido) < 0 || longeDoHeroi(perto) < longeDoHeroi(F.ouvido) - 50) F.ouvido = perto; return F.ouvido;
}
function pisar(quem, x, forca, pe, y) {
  let O = orquestra, alien = quem === "alien", k = limite(1.35 - Math.abs(x - cam.x) / 620, 0, 1); if (!opcoes.som || !palco || !O || !O.pedra) return; if (alien) { k = limite(1.35 - Math.hypot(x - cam.x, (y - herois[ativo].y) * 1.6) / 620, 0, 1); k = k * k * Math.min(1, forca); }      // o alien se ouve de longe, mas só de perto fica nítido
  if (k < 0.03) return; let modo = placaDeSom(); if (modo === "sb") return somDoPasso(O.AC, O.pedra.b, O.AC.currentTime + 0.004, quem, VOLUME_DOS_PASSOS * k * (alien ? 1 : 0.6 + 0.4 * Math.min(1, forca)), forca, pe, O.sala);
  let f = 310 * PERNAS_DO_ALIEN[pe % 6] * (forca > 1 ? 1.5 : 1), L = quem === "p" ? [pe ? 190 : 170, 95] : quem === "a" ? [105, 74, 52] : [f * 0.6, f * 1.9, f * 1.2], q = quem === "p" ? 0.026 : 0.045;
  if (modo === "pc") { if (!alien || (k > 0.45 && pe % 2 === 0)) O.pc.efeito(L, q, 0); } else O.fm.efeito(L, alien ? 0.08 : q, 0, !alien || pe % 2 === 1, (quem === "a" ? 0.2 : alien ? 0.09 : 0.13) * k, quem === "p" ? 3 : quem === "a" ? 4 : 5);
}
let orquestra = null;
function acordarMusica() { if (orquestra) { if (orquestra.AC.state === "suspended" && !document.hidden) orquestra.AC.resume(); return; } let A = window.AudioContext || window.webkitAudioContext; if (!A || !palco || !(opcoes.musica || opcoes.som)) return; try { orquestra = novaOrquestra(new A()); } catch (e) {} }      // o navegador só permite som depois de um gesto
function calarMusica() { if (orquestra && document.hidden) orquestra.AC.suspend(); else acordarMusica(); }
function conduzir() {                     // a cada quadro: vê o que acontece no jogo e decide quanto cada faixa deve soar
  let O = orquestra; if (!O) return; let agora = O.AC.currentTime, jogo = estado === "jogo", h = herois[ativo], cena = CENAS[estado === "quadrinhos" ? "abertura" : jogo || estado === "saindo" ? "fase" + (nFase < 2 ? nFase : F.D.lugar === "fora" ? 1 : 0) : "titulo"] || CENAS.fase0, modo = placaDeSom(), oculto = jogo && h.oculto;
  let alvo = jogo && F.aliens.some(function (a) { return a.modo === "caca" || a.modo === "susto"; }) ? 1 : 0, meia = Math.max(0, Math.floor((agora - O.t0) / (DURACAO / 2))), quieto = jogo && h.parado > 300;
  O.perigo = rumo(O.perigo, alvo, alvo ? 0.05 : 0.006);
  FAIXAS.forEach(function (f) {
    let L = ARRANJO[f], v = L[meia % L.length] * cena[f]; if (estado === "titulo" && f === "flauta") v = Math.max(v, 1.1);
    if (jogo) v *= h.quem === "p" ? { flauta: 1.2, detalhe1: 1.1 }[f] || 1 : { ritmo: 1.25, base: 1.1, flauta: 0.7 }[f] || 1;      // o professor puxa a flauta; o ajudante, o baixo
    if (quieto && f === "ritmo") v *= 0.35;      // parado há 5 segundos: o baixo recua e a música respira
    v = mistura(v, PERIGO[f], O.perigo); O.vol[f] = v; O.faixas[f].gain.setTargetAtTime(v, agora, alvo ? 0.3 : 0.9); O.gravado[f].gain.setTargetAtTime(modo === "sb" ? 1 : 0, agora, 0.05); O.chip[f].gain.setTargetAtTime(modo === "adlib" ? 1 : 0, agora, 0.05);
  });
  O.mestre.gain.setTargetAtTime(opcoes.musica && modo !== "pc" ? VOLUME_DA_MUSICA * (cortina && !cortina.feito ? 0.35 : 1) : 0, agora, 0.12); O.abafa.frequency.setTargetAtTime(oculto ? 480 : 18000, agora, oculto ? 0.16 : 0.3);      // escondido, a música soa abafada, como atrás da pedra
  let toca = opcoes.musica && modo !== "sb" && !(modo === "pc" && cortina && !cortina.feito) ? modo : ""; if (O.tocando && O.tocando !== toca) { O.pc.calar(); O.pc.m = 0; O.fm.calar(); } if (!toca) { O.tocando = ""; return; }
  let p = Math.ceil((agora + 0.02 - O.t0) / PASSO_DA_MUSICA); if (O.tocando !== toca || O.p < p) O.p = Math.max(0, p); O.tocando = toca;
  while (O.t0 + O.p * PASSO_DA_MUSICA < agora + 0.2) { if (modo === "adlib") passoDoAdLib(O, O.p % VOLTA, O.t0 + O.p * PASSO_DA_MUSICA); else if (!oculto || O.p % 4 === 0) passoDoPC(O, O.p % VOLTA, O.t0 + O.p * PASSO_DA_MUSICA); else trocarNota(O, 0, O.t0 + O.p * PASSO_DA_MUSICA); O.p++; }      // escondido, só um fiapo da música
}

// ======== 10. CENÁRIO ========  planos com velocidades diferentes; os desfocados são pintados uma vez só e guardados
const PRETO = "#000", VERMELHO = "#450c04", ROSA = ["#f6dcdc", "#e9b4ee", "#f4a3c4"];
function rosa() { let p = (tempo * 0.02) % 3, i = Math.floor(p), q = p - i, a = ROSA[i], b = ROSA[(i + 1) % 3], v = function (k) { return Math.round(mistura(parseInt(a.substr(k, 2), 16), parseInt(b.substr(k, 2), 16), q)); }; return "rgb(" + v(1) + "," + v(3) + "," + v(5) + ")"; }
let pinturas = {};
function pintura(nome, w, h, borrao, desenho) {      // desenha fora da tela, desfoca e guarda. O (0, 0) do desenho é o meio da base
  if (pinturas[nome]) return pinturas[nome]; let m = borrao * 3, novo = function (a, b) { let c = document.createElement("canvas"); c.width = Math.ceil(a); c.height = Math.ceil(b); return c; }, c = novo(w + m * 2, h + m * 2), x = c.getContext("2d"); x.translate(w / 2 + m, h + m); desenho(x, w, h);
  if (borrao) {
    let d = novo(c.width, c.height), y = d.getContext("2d");
    if ("filter" in y) { y.filter = "blur(" + borrao + "px)"; y.drawImage(c, 0, 0); }
    else { let k = 1 / Math.max(2, borrao), p = novo(c.width * k, c.height * k), z = p.getContext("2d"); z.imageSmoothingQuality = "high"; z.drawImage(c, 0, 0, p.width, p.height); y.imageSmoothingQuality = "high"; y.drawImage(p, 0, 0, d.width, d.height); }
    c = d;
  }
  return (pinturas[nome] = { c: c, w: w, h: h, m: m });
}
function por(ctx, p, x, y, k) { k = k || 1; let l = (p.w / 2 + p.m) * k; if (x + l < -vista.w / 2 || x - l > vista.w / 2) return; ctx.drawImage(p.c, x - l, y - (p.h + p.m) * k, p.c.width * k, p.c.height * k); }
function grad(ctx, x0, y0, x1, y1, cores) { let g = ctx.createLinearGradient(x0, y0, x1, y1); cores.forEach(function (c, i) { g.addColorStop(i / (cores.length - 1), c); }); return g; }

function esfinge(x, w, h) {               // cubista: planos chapados de luz e sombra, como no fundo original
  let manto = [-150, -h, 150, -h, 262, -h + 90, 390, -90, 330, 0, -330, 0, -390, -90, -262, -h + 90];
  poli(x, "#6b3a1c", manto.map(function (v, i) { return i % 2 ? v : v - 26; })); poli(x, "#dba233", manto); x.save(); x.beginPath(); for (let i = 0; i < manto.length; i += 2) x.lineTo(manto[i], manto[i + 1]); x.clip();
  for (let y = -h + 40; y < 0; y += 52) { x.fillStyle = "#b8501c"; x.fillRect(-400, y, 800, 12); x.fillStyle = "#a07a24"; x.fillRect(-400, y + 12, 800, 5); } poli(x, "rgba(120,92,20,0.55)", [-150, -h, -60, -h, -150, -h * 0.5, -120, 0, -250, 0, -230, -h * 0.5]); poli(x, "rgba(255,206,110,0.5)", [170, -h, 262, -h, 330, 0, 236, 0]); x.restore();
  let t = -h + 120; poli(x, "#c98a2c", [-158, t, 158, t, 176, t + 190, 120, t + 390, 40, t + 450, -40, t + 450, -120, t + 390, -176, t + 190]); poli(x, "#b5701f", [-158, t, -20, t, -40, t + 450, -120, t + 390, -176, t + 190]); poli(x, "#f0bf5e", [112, t, 158, t, 176, t + 190, 120, t + 390, 84, t + 420, 128, t + 190]);
  poli(x, "#7a2410", [-46, t + 40, 46, t + 40, 26, t + 100, 34, t + 210, 62, t + 262, -62, t + 262, -34, t + 210, -26, t + 100]); poli(x, "#a63a18", [-46, t + 40, 8, t + 40, 4, t + 262, -62, t + 262, -34, t + 210, -26, t + 100]);
  [-1, 1].forEach(function (l) { poli(x, "#5e2c0e", [l * 34, t + 92, l * 96, t + 74, l * 160, t + 104, l * 160, t + 116, l * 96, t + 94, l * 36, t + 108]); poli(x, "#4a2208", [l * 40, t + 146, l * 92, t + 120, l * 146, t + 150, l * 92, t + 168]); poli(x, "#f7d98a", [l * 70, t + 144, l * 92, t + 134, l * 112, t + 148, l * 92, t + 156]); });
  poli(x, "#7a200e", [-68, t + 334, -34, t + 310, -9, t + 306, 0, t + 311, 9, t + 306, 34, t + 310, 68, t + 334, 40, t + 328, -40, t + 328]); poli(x, "#4e1206", [-68, t + 334, -40, t + 327, 40, t + 327, 68, t + 334, 38, t + 333, -38, t + 333]); poli(x, "#8a2812", [-42, t + 333, 42, t + 333, 27, t + 349, -27, t + 349]);      // boca fechada, com os cantos para baixo
  poli(x, "#a0561c", [-60, t + 446, 60, t + 446, 120, 0, -120, 0]); poli(x, "#8a2812", [-34, t + 446, 34, t + 446, 44, 0, -44, 0]); poli(x, "#7a2410", [-24, -h - 14, 24, -h - 14, 34, t + 20, -34, t + 20]);
}
function lotus(x, y, w, cor) { x.strokeStyle = cor; x.lineWidth = 8; for (let i = 0; i < 4; i++) { let k = 1 - i * 0.24; x.beginPath(); x.moveTo(-w * 0.5 * k, y); x.quadraticCurveTo(-w * 0.42 * k, y - 100 * k, 0, y - 150 * k); x.quadraticCurveTo(w * 0.42 * k, y - 100 * k, w * 0.5 * k, y); x.stroke(); } }
function colunaClara(x, w, h) { x.fillStyle = grad(x, -w / 2, 0, w / 2, 0, ["#a87b58", "#94694a", "#7e5a42"]); x.beginPath(); x.moveTo(-w * 0.4, -h); x.lineTo(w * 0.4, -h); x.lineTo(w * 0.5, -60); x.quadraticCurveTo(w * 0.5, -20, w * 0.3, -14); x.lineTo(-w * 0.3, -14); x.quadraticCurveTo(-w * 0.5, -20, -w * 0.5, -60); x.closePath(); x.fill(); x.save(); x.clip(); lotus(x, -20, w, "#6d4a34"); [-0.24, 0, 0.24].forEach(function (k) { x.fillStyle = "#7a553c"; x.fillRect(k * w - 1.5, -h, 3, h * 0.7); bola(x, k * w, -h * 0.3 + 6, 7, "#6d4a34"); }); x.restore(); poli(x, "#8d7866", [-w * 0.36, 0, w * 0.36, 0, w * 0.44, -14, -w * 0.44, -14]); }
function colunaEscura(x, w, h, tipo) {
  let topo = tipo === 2 ? -h * 0.62 : -h; x.fillStyle = grad(x, -w / 2, 0, w / 2, 0, ["#4f2a14", "#5e341a", "#54301a", "#472510"]); let c = [-w * 0.42, topo, w * 0.42, topo, w * 0.5, 0, -w * 0.5, 0]; x.beginPath(); x.moveTo(c[0], c[1]); x.lineTo(c[2], c[3]); x.lineTo(c[4], c[5]); x.lineTo(c[6], c[7]); x.closePath(); x.fill(); x.save(); x.clip();
  if (tipo === 1) { for (let y = -h; y < 0; y += 92) poli(x, y > -h * 0.55 ? "rgba(74,34,14,0.0)" : "#4a220e", [-w, y + 60, w, y - 20, w, y + 14, -w, y + 96]); } else for (let i = -3; i <= 3; i++) { x.fillStyle = "#4a240f"; x.fillRect(i * w * 0.13 - 3, topo, 6, h * 0.5); bola(x, i * w * 0.13, topo + h * 0.5, 9, "#4a240f"); }
  lotus(x, 0, w * 1.05, "#4a220e"); lotus(x, -170, w, "#4a220e"); x.restore();
  if (tipo === 2) { x.fillStyle = "#421a06"; x.beginPath(); x.ellipse(0, topo, w * 0.42, 34, 0.03, 0, 7); x.fill(); poli(x, "#421a06", [20, topo, 70, topo + 10, 48, topo + 120, 56, topo + 260, 26, topo + 150]); }
}
function blocoVazado(x, w, h) {           // a parede com janela em trapézio, no mesmo plano das colunas da frente
  x.fillStyle = "#54301a"; x.beginPath(); x.moveTo(-w / 2, -h); x.lineTo(w / 2, -h); x.lineTo(w / 2 - 16, 0); x.lineTo(-w / 2 + 16, 0); x.closePath(); let b = [-190, -h * 0.5 + 190, -120, -h * 0.5 - 190, 160, -h * 0.5 - 190, 230, -h * 0.5 + 190]; x.moveTo(b[0], b[1]); x.lineTo(b[2], b[3]); x.lineTo(b[4], b[5]); x.lineTo(b[6], b[7]); x.closePath(); x.fill("evenodd");
  poli(x, "#3a1a0a", [-120, -h * 0.5 - 190, 160, -h * 0.5 - 190, 140, -h * 0.5 - 160, -100, -h * 0.5 - 160]); poli(x, "#6b3d20", [-190, -h * 0.5 + 190, -120, -h * 0.5 - 190, -100, -h * 0.5 - 160, -160, -h * 0.5 + 190]); poli(x, "#42200e", [230, -h * 0.5 + 190, 160, -h * 0.5 - 190, 140, -h * 0.5 - 160, 200, -h * 0.5 + 190]); for (let y = -h + 60; y < 0; y += 150) { x.fillStyle = "#4a2812"; x.fillRect(-w / 2, y, w, 7); }
}
function rochas(x, w, h, cor, luz, semente) { let p = [-w / 2, 0], n = 7; for (let i = 0; i <= n; i++) { let k = Math.sin(i * 2.3 + semente) * 0.5 + 0.5; p.push(-w / 2 + w * i / n, -h * (0.35 + 0.62 * k), -w / 2 + w * (i + 0.42) / n, -h * (0.3 + 0.6 * k)); } p.push(w / 2, 0); poli(x, cor, p); for (let i = 1; i < n; i++) poli(x, luz, [p[i * 4 + 2], p[i * 4 + 3], p[i * 4 + 4], p[i * 4 + 5], -w / 2 + w * (i + 0.3) / n, 0, -w / 2 + w * (i - 0.15) / n, -h * 0.12]); }

function tingir(ctx) { if (!F.D.tinta) return; ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = F.D.tinta; ctx.fillRect(-vista.w / 2 - 1, -vista.h / 2 - 1, vista.w + 2, vista.h + 2); ctx.restore(); }      // cada fase sorteada tem a sua luz
function fundoDentro(ctx) {
  let L = vista.w / 2, H = vista.h / 2, f = PARALAXE.longe, X = function (x, k) { return (x - cam.x) * k; }, Y = function (y, k) { return (y - cam.y) * k; };
  ctx.fillStyle = grad(ctx, 0, -H, 0, H, ["#d99a48", "#e8b45c", "#f3d67a", "#f7dc62"]); ctx.fillRect(-L - 1, -H - 1, L * 2 + 2, H * 2 + 2); let y = Y(0, f) + 175; ctx.fillStyle = "#f2d05c"; ctx.fillRect(-L, y - 60, L * 2, H * 2);
  [[-600, 330], [900, 250], [3400, 300], [5200, 260], [7400, 320], [9300, 250]].forEach(function (p) { let x = X(p[0], f); poli(ctx, "#5a4a40", [x - p[1] * 1.5, y, x, y - p[1], x + 20, y]); poli(ctx, "#4b4039", [x, y - p[1], x + p[1] * 1.5, y, x + 20, y]); });
  let e = pintura("esfinge", 860, 760, 3, esfinge); [1750, 7600].forEach(function (q) { por(ctx, e, X(q, f), y + 130, Math.max(0.9, vista.h / 640)); }); let fd = PARALAXE.fundo, base = Y(20, fd) + 90, viga = Y(-300, fd) + 8;
  ctx.fillStyle = "#6b4830"; ctx.fillRect(-L - 1, -H - 1, L * 2 + 2, viga + H); let i0 = Math.floor((cam.x - L / fd) / 640) - 1, i1 = Math.ceil((cam.x + L / fd) / 640) + 1; for (let i = i0; i < i1; i++) { let x = X(i * 640, fd); poli(ctx, "#5a3820", [x + 60, -H, x + 330, -H, x + 290, viga, x + 96, viga]); } ctx.fillStyle = "rgba(60,30,12,0.5)"; ctx.fillRect(-L, viga, L * 2, 5);
  let c = pintura("clara", 124, 760, 1.2, colunaClara); for (let i = i0; i < i1; i++) por(ctx, c, X(i * 640 + 30, fd), base); tingir(ctx);
}
function fundoFora(ctx) {
  let L = vista.w / 2, H = vista.h / 2, X = function (x, k) { return (x - cam.x) * k; }, Y = function (y, k) { return (y - cam.y) * k; }, y0 = Y(0, PARALAXE.longe) + 170; ctx.fillStyle = grad(ctx, 0, y0 - 720, 0, y0, ["#d8330c", "#f4581c", "#ff9a26", "#ffe233", "#fff04a"]); ctx.fillRect(-L - 1, -H - 1, L * 2 + 2, H * 2 + 2);
  [1150, 5600].forEach(function (q) { let x = X(q, PARALAXE.longe), a = 560; poli(ctx, "#fdb924", [x, y0 - a, x + 560, y0 + 80, x - 170, y0 + 80]); poli(ctx, "#a5341a", [x, y0 - a, x - 170, y0 + 80, x - 560, y0 + 80]); });
  let r1 = pintura("rocha1", 900, 300, 2, function (c, w, h) { rochas(c, w, h, "#8a5844", "#7a4a38", 1.4); }), r2 = pintura("rocha2", 820, 330, 1, function (c, w, h) { rochas(c, w, h, "#6e4230", "#5e2c18", 4.1); }), y1 = Y(0, PARALAXE.meio) + 160, y2 = Y(0, PARALAXE.fundo) + 60;
  let i0 = Math.floor(cam.x / 1500) - 2; for (let i = i0; i < i0 + 6; i++) { por(ctx, r1, X(i * 1500 + 200, PARALAXE.meio), y1, 1.1); por(ctx, r2, X(i * 1250 - 120, PARALAXE.fundo), y2); } ctx.fillStyle = "#6e4230"; ctx.fillRect(-L, y2 - 20, L * 2, H * 2); tingir(ctx);
}
function planoDaFrente(ctx) {             // está ali para atrapalhar a visão, mas sempre estreito e de passagem
  let f = PARALAXE.frente, y = (150 - cam.y) * f * 0.72 + 330, w = Math.min(210, vista.w * 0.27), X = function (x) { return (x - cam.x) * f; }, k = w / 210;
  let c = [0, 1, 2].map(function (t) { return pintura("escura" + t, 210, 1300, 5, function (x, w, h) { colunaEscura(x, w, h, t); }); });
  if (nFase !== 1) (F.D.frente || [[690, 1], [1235, 0], [2010, 2], [2660, 1], [3120, 0]]).forEach(function (p) { let q = c[p[1]]; por(ctx, { c: q.c, w: q.w * k, h: q.h, m: q.m }, X(p[0]), y, 1); });
  else {
    let b = pintura("vazado", 620, 1000, 5, blocoVazado); por(ctx, b, X(314), (-730 - cam.y) * f + 500, 1);
    let r = pintura("rochaF", 520, 330, 5, function (x, w, h) { rochas(x, w, h, "#54301a", "#472510", 2.2); }); por(ctx, r, X(420), (60 - cam.y) * f + 190); por(ctx, r, X(1900), (-560 - cam.y) * f + 190); let q = c[2]; por(ctx, { c: q.c, w: q.w * k, h: q.h, m: q.m }, X(1240), (-700 - cam.y) * f + 900, 1);
  }
}
let VERMELHO_DA_FIGURA = null;             // a abertura usa as mesmas figuras em outras cores
// ---- frisos: gente, bichos e barcos em vermelho escuro ----
function figura(x, X, tipo) {
  x.save(); x.translate(X, 0); let c = VERMELHO_DA_FIGURA || VERMELHO; x.strokeStyle = x.fillStyle = c; x.lineCap = "round"; x.lineJoin = "round"; let corpo = function (y) { poli(x, c, [-12, y - 44, 12, y - 44, 5, y - 24, 9, y - 12, -8, y - 12, -5, y - 24]); poli(x, c, [-3, y - 44, -4, y - 60, 4, y - 60, 5, y - 55, 8, y - 53, 5, y - 51, 4, y - 48, 2, y - 44]); poli(x, c, [-4, y - 60, 4, y - 61, 2, y - 57, -4, y - 42, -8, y - 44]); }, andando = function () { linha(x, [-3, -14, -10, -1, -5, -1], 5); linha(x, [4, -14, 10, -1, 15, -1], 5); };
  if (tipo === 0) { corpo(0); andando(); linha(x, [11, -42, 20, -30, 19, -40], 3); linha(x, [20, -66, 20, 0], 2); }
  if (tipo === 1) { corpo(0); poli(x, c, [-7, -26, 7, -26, 10, 0, -9, 0]); linha(x, [11, -42, 18, -34, 24, -44], 3); poli(x, c, [20, -48, 30, -48, 27, -58, 23, -58]); }
  if (tipo === 2) { corpo(8); linha(x, [-4, -6, -14, -1, -20, -1], 6); linha(x, [4, -6, 14, -16, 15, -1], 5); linha(x, [11, -34, 26, -34], 3); x.lineWidth = 2; x.beginPath(); x.arc(20, -34, 17, -1.2, 1.2); x.stroke(); }
  if (tipo === 3) { poli(x, c, [-22, -30, 14, -30, 18, -18, -20, -16]); [[-18, -20], [-12, -8], [10, 14], [16, 22]].forEach(function (p) { linha(x, [p[0], -20, p[1], -1], 3.4); }); linha(x, [14, -27, 24, -42], 6); poli(x, c, [20, -46, 28, -46, 36, -37, 26, -37]); linha(x, [22, -46, 12, -56, 4, -52], 2.4); linha(x, [-22, -28, -28, -34], 2.4); }
  if (tipo === 4) { x.lineWidth = 6; x.beginPath(); x.moveTo(-42, -22); x.quadraticCurveTo(0, 10, 42, -22); x.stroke(); linha(x, [-42, -22, -46, -34], 4); linha(x, [42, -22, 48, -36], 4); linha(x, [0, -8, 0, -60], 2.4); poli(x, c, [3, -58, 32, -26, 3, -22]); linha(x, [-18, -10, -18, -26], 5); bola(x, -18, -31, 4, c); linha(x, [-30, -14, -30, -28], 5); bola(x, -30, -33, 4, c); }
  if (tipo === 5) { corpo(6); poli(x, c, [-10, -8, 14, -8, 16, -2, -10, -2]); linha(x, [14, -5, 15, 0], 5); linha(x, [-14, -26, -14, 0], 3); linha(x, [-14, -6, 10, -6], 3); linha(x, [11, -36, 22, -28], 3); poli(x, c, [20, -28, 34, -28, 31, -4, 23, -4]); }
  if (tipo === 6) { linha(x, [-10, -1, -2, -1, -2, -22], 3); linha(x, [4, -1, 10, -1, 4, -22], 3); poli(x, c, [-18, -22, -6, -36, 10, -34, 8, -22, -4, -18]); linha(x, [8, -33, 12, -46, 8, -54], 4); bola(x, 8, -56, 5, c); linha(x, [11, -56, 26, -46], 2.6); }
  if (tipo === 7) { x.lineWidth = 5; x.beginPath(); x.moveTo(0, -34); x.bezierCurveTo(-18, -48, -12, -64, 0, -64); x.bezierCurveTo(12, -64, 18, -48, 0, -34); x.lineTo(0, -2); x.moveTo(-14, -31); x.lineTo(14, -31); x.stroke(); }
  x.restore();
}
function friso() { return pintura("friso", 760, 110, 0, function (x, w) { x.strokeStyle = VERMELHO; x.lineWidth = 3; for (let i = -w / 2; i < w / 2 - 2; i += 20) { x.beginPath(); x.moveTo(i, -96); x.lineTo(i + 16, -96); x.lineTo(i + 16, -106); x.lineTo(i + 6, -106); x.lineTo(i + 6, -101); x.moveTo(i, -96); x.lineTo(i, -108); x.stroke(); } x.fillStyle = VERMELHO; x.fillRect(-w / 2, -88, w, 1.4); [0, 1, 7, 3, 2, 5, 6, 4, 1, 2].forEach(function (t, i) { x.save(); x.translate(0, -8); figura(x, -w / 2 + 38 + i * 76, t); x.restore(); }); }); }
function faixaDeFriso(ctx, x1, x2, y) { let p = friso(), i = Math.floor((Math.max(x1, cam.x - vista.w / 2) - x1) / 760), x; ctx.save(); ctx.beginPath(); ctx.rect(x1, y - 200, x2 - x1, 400); ctx.clip(); for (x = x1 + i * 760; x < Math.min(x2, cam.x + vista.w / 2); x += 760) ctx.drawImage(p.c, x, y); ctx.restore(); }
// ---- enfeites pretos ----
function tracado(c, k, x, y, d) { c.save(); c.scale(k, Math.abs(k)); c.translate(-x, -y); c.fillStyle = PRETO; c.fill(caminho(d)); c.restore(); }      // o ponto (x, y) da imagem vira a origem; k negativo espelha
const ENFEITES = {
  // traçados sobre as capturas do protótipo; os números são os pontos da imagem ampliada
  orbe: function (c) { tracado(c, 0.128, 233, 415, "M98 415V342H151V302H218V268H250V302H311V342H343L411 415Z"); bola(c, 0, -31, 12.4, PRETO); },
  estatua: function (c) { tracado(c, 0.22, 228, 569, "M195 466L210 345Q210 280 178 230L138 214L215 75Q225 60 243 62L283 90L289 142H274L269 180Q298 230 288 310Q283 380 261 446L277 464H270V478H281V504H320V530H356V571H100V530H137V504H181V478H197V466Z"); },
  busto: function (c) { tracado(c, 0.2, 40, 515, "M30 405H100L255 352Q268 330 266 300Q266 270 253 255L210 230Q255 70 310 66Q350 66 356 135L384 175L361 177V195H349L341 243H376V279H337V320Q337 405 260 411H213L246 515H402L334 592L30 690Z"); },
  falcao: function (c) { tracado(c, -0.3, 358, 352, "M32 250L68 165Q128 118 188 160L178 186L318 32L364 48V227L290 207L257 233L353 322Q320 345 280 348V352H313V360H334V372H364V592L141 416V373H179V361H201V352H238V348Q180 335 148 270Q140 235 110 232L68 245V237Z"); },
  globo: function (c) { tracado(c, 0.085, 0, 448, "M-20 420H248V432H299V450L437 448L183 582L-20 620ZM47 378H213V405H171V424H101V405H47Z"); bola(c, 12.6, -19, 13.4, PRETO); },
  vaso: function (c) { poli(c, PRETO, [-26, 0, 26, 0, 20, -8, -20, -8]); c.beginPath(); c.moveTo(-12, -8); c.bezierCurveTo(-46, -50, -30, -84, -14, -92); c.lineTo(-20, -102); c.lineTo(20, -102); c.lineTo(14, -92); c.bezierCurveTo(30, -84, 46, -50, 12, -8); c.fill(); },
  cabos: function (c) { c.strokeStyle = PRETO; [0, 14, 28].forEach(function (i) { c.lineWidth = 1.5; c.beginPath(); c.moveTo(-560, -420); c.quadraticCurveTo(-200, -40 - i, 0, -i); c.stroke(); }); }
};
function trelica(ctx, x, y, w) { ctx.strokeStyle = PRETO; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.moveTo(x, y + 12); ctx.lineTo(x + w, y + 12); for (let i = 0; i < w - 20; i += 40) { ctx.moveTo(x + i, y + 12); ctx.lineTo(x + i + 20, y); ctx.lineTo(x + i + 40, y + 12); } ctx.stroke(); [0, w].forEach(function (p, k) { let s = k ? -1 : 1; roda(ctx, x + p + s * 14, y + 4, 9, 0); roda(ctx, x + p + s * 30, y - 2, 6, 0); roda(ctx, x + p + s * 29, y + 15, 5, 0); }); for (let i = 170; i < w - 60; i += 170) roda(ctx, x + i, y + 6, 6, 0); }
function roda(ctx, x, y, r, a) { ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 7); ctx.stroke(); bola(ctx, x, y, r * 0.3, PRETO); linha(ctx, [x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r], 1.2); }
function painelNouveau(ctx, x, y, w, h) {      // um módulo de ferro: círculo grande, diagonais e quatro volutas
  ctx.lineWidth = 1.4; ctx.strokeRect(x, y, w, h); let cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) / 2; ctx.beginPath(); [1, 0.88, 0.34].forEach(function (k) { ctx.moveTo(cx + r * k, cy); ctx.arc(cx, cy, r * k, 0, 7); }); ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); ctx.moveTo(x + w, y); ctx.lineTo(x, y + h); ctx.moveTo(x, cy); ctx.lineTo(x + w, cy); [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (q) { let px = x + q[0] * w + (q[0] ? -9 : 9), py = y + q[1] * h + (q[1] ? -9 : 9); ctx.moveTo(px + 8, py); ctx.arc(px, py, 8, 0, 7); ctx.moveTo(px + 3, py); ctx.arc(px, py, 3, 0, 7); }); ctx.stroke();
}
function baseDaColuna(x, y) { let b = 0; F.D.pisos.forEach(function (p) { if (x > p[0] && x < p[1] && p[2] > y + 30 && p[2] < b) b = p[2]; }); return b; }
function sustento(ctx, x, y) { let P = F.D.pisos.find(function (p) { return p[2] === y && x >= p[0] && x <= p[1]; }); if (P) x = P[1] - P[0] < 110 ? (P[0] + P[1]) / 2 : limite(x, P[0] + 54, P[1] - 54); let b = baseDaColuna(x, y) + 4, t = y + 14, l = 6 + (b - t) * 0.022; poli(ctx, PRETO, [x - 24, t, x + 24, t, x + 24, t + 6, x + 17, t + 6, x + 17, t + 12, x + 10, t + 12, x + 10, t + 18, x + 5.5, t + 18, x + l, b, x - l, b, x - 5.5, t + 18, x - 10, t + 18, x - 10, t + 12, x - 17, t + 12, x - 17, t + 6, x - 24, t + 6]); }
function escadaria(ctx, e) {
  let n = Math.round(Math.abs(e.yt - e.yb) / 10), dx = (e.xt - e.xb) / n, dy = (e.yt - e.yb) / n; ctx.fillStyle = PRETO; ctx.beginPath(); ctx.moveTo(e.xb, e.yb + 4); for (let i = 0; i < n; i++) { ctx.lineTo(e.xb + dx * i, e.yb + dy * (i + 0.5)); ctx.lineTo(e.xb + dx * (i + 1), e.yb + dy * (i + 0.5)); } ctx.lineTo(e.xt, e.yt); ctx.lineTo(e.xt + e.lado * 46, e.yt); ctx.lineTo(e.xt + e.lado * 26, e.yt + 18); ctx.lineTo(e.xb + e.lado * 46, e.yb + 4); ctx.closePath(); ctx.fill();
}
function seta(ctx, x, y) { ctx.fillStyle = rosa(); ctx.beginPath(); ctx.moveTo(x - 38, y - 92); ctx.lineTo(x + 8, y - 92); ctx.lineTo(x + 8, y - 107); ctx.lineTo(x + 36, y - 58); ctx.lineTo(x + 8, y - 9); ctx.lineTo(x + 8, y - 24); ctx.lineTo(x - 38, y - 24); ctx.fill(); }

function pintarFase(ctx) {
  let D = F.D, l = cam.x - vista.w / 2 - 140, r = cam.x + vista.w / 2 + 140, t = cam.y - vista.h / 2, b = cam.y + vista.h / 2, ve = function (x1, x2) { return x2 > l && x1 < r; };
  seta(ctx, D.inicio[1] + 6, D.inicio[2]); seta(ctx, D.saida[0], D.saida[1]);
  F.elevadores.forEach(function (e) { let E = e.D; if (ve(E.x, E.x + E.w)) torre(ctx, e); });
  // blocos pretos: passagem e esconderijo, com os cantos em degraus
  D.blocos.forEach(function (p) { if (!ve(p[0], p[0] + p[1])) return; ctx.fillStyle = PRETO; ctx.fillRect(p[0], p[2] - 2, p[1], p[3] - p[2] + 3); if (p[2] === D.topo && D.lugar === "dentro") for (let i = 0; i < 4; i++) { let w = (4 - i) * 10; ctx.fillRect(p[0] - w, p[2] - 2, p[1] + w * 2, (i + 1) * 13); } else { ctx.fillRect(p[0] - 10, p[2] - 2, p[1] + 20, 9); suporteDuplo(ctx, p); } });
  D.enfeites.forEach(function (e) { let w = e[3] || 0; if (!ve(e[1] - 60, e[1] + Math.max(60, w))) return; if (e[0] === "trelica") return trelica(ctx, e[1], e[2], e[3]); if (e[0] === "coluna") return sustento(ctx, e[1], e[2]); if (e[0] === "pendura") { ctx.strokeStyle = PRETO; [-1, 1].forEach(function (l) { let x = e[1] + l * (w / 2 - 12); linha(ctx, [x, e[2] + 4, x, D.topo], 1.8); bola(ctx, x, e[2] - 2, 3, PRETO); }); return; } ctx.save(); ctx.translate(e[1], e[2]); if (w === -1) ctx.scale(-1, 1); ENFEITES[e[0]](ctx); ctx.restore(); });
  D.pisos.forEach(function (p) { if (!ve(p[0], p[1])) return; let preso = function (x) { return D.paredes.some(function (q) { return x > q[0] - 12 && x < q[0] + q[1] + 12 && q[2] < p[2]; }) || D.escadas.some(function (e) { return Math.abs(e[2] - x) < 8 && Math.abs(e[3] - p[2]) < 3; }) || F.alcapoes.some(function (o) { return Math.abs(o.y - p[2]) < 3 && (Math.abs(o.x1 - x) < 3 || Math.abs(o.x2 - x) < 3); }); }, i = Math.min(28, (p[1] - p[0]) / 5); poli(ctx, PRETO, [p[0], p[2], p[1], p[2], p[1] - (preso(p[1]) ? 0 : i), p[2] + 18, p[0] + (preso(p[0]) ? 0 : i), p[2] + 18]); });
  F.escadas.forEach(function (e) { if (ve(Math.min(e.xb, e.xt), Math.max(e.xb, e.xt))) escadaria(ctx, e); });
  F.balancas.forEach(function (o) { if (ve(o.a, o.b + o.w)) balanca(ctx, o); }); F.carros.forEach(function (c) { if (ve(c.D.x1, c.D.x2)) carro(ctx, c); });
  D.paredes.forEach(function (p) { if (ve(p[0], p[0] + p[1])) paredeVermelha(ctx, p, D); }); F.portas.forEach(function (p) { if (ve(p.x, p.x + p.w)) porta(ctx, p); });
  // o chão, com o friso; embaixo, o alicerce vermelho rachado
  (D.abismos || []).forEach(function (p) { if (!ve(p[0], p[1])) return; ctx.fillStyle = grad(ctx, 0, 0, 0, 150, ["rgba(58,8,4,0.75)", "#230401", "#000"]); ctx.fillRect(p[0] - 1, 0, p[1] - p[0] + 2, Math.max(150, b)); });
  let U = D.chaoes.length - 1; D.chaoes.forEach(function (c, i) { let x1 = i ? c[0] : Math.min(l, c[0]), x2 = i < U ? c[1] : Math.max(r, c[1]); if (x2 < l || x1 > r) return; x1 = Math.max(x1, l); x2 = Math.min(x2, r); ctx.fillStyle = PRETO; ctx.fillRect(x1, 0, x2 - x1, 138); faixaDeFriso(ctx, c[0], c[1], 22); if (b > 136) { ctx.fillStyle = VERMELHO; ctx.fillRect(x1, 138, x2 - x1, 34); ctx.fillStyle = "#330702"; ctx.fillRect(x1, 170, x2 - x1, Math.max(0, b - 168)); } });
  if (b > 136 && !(D.abismos || []).length) { for (let x = Math.floor(l / 900) * 900; x < r; x += 900) poli(ctx, "#120200", [x + 180, 138, x + 330, 138, x + 280, 176, x + 300, 420, x + 200, 420, x + 170, 190]); }
  if (D.lugar === "dentro") { ctx.fillStyle = PRETO; ctx.fillRect(l, Math.min(t, D.topo) - 2, r - l, Math.max(0, D.topo - Math.min(t, D.topo)) + 3); if (t < D.topo) faixaDeFriso(ctx, D.chaoes[0][0], D.chaoes[U][1], D.topo - 134); }
  F.alcapoes.forEach(function (o) { if (ve(o.x1, o.x2)) alcapao(ctx, o); });
  F.placas.forEach(function (p) { placa(ctx, p); }); F.chaves.forEach(function (c) { chave(ctx, c); }); F.joias.forEach(function (j) { if (ve(j.x - 30, j.x + 30)) joia(ctx, j); });
  F.ankhs.forEach(function (a) { if (!a.pega) desenhoDeAnkh(ctx, a.x, a.y - 34 + Math.sin(tempo * 0.05) * 4, 1, rosa()); else if (a.pega < 16) { ctx.globalAlpha = 1 - a.pega / 16; desenhoDeAnkh(ctx, a.x, a.y - 34 - a.pega * 2, 1 + a.pega * 0.05, "#fff"); ctx.globalAlpha = 1; } });
}
function suporteDuplo(ctx, p) { for (let y = p[2] + 130; y < p[3] - 90; y += 190) [-1, 1].forEach(function (s) { ctx.save(); ctx.translate(s < 0 ? p[0] : p[0] + p[1], y); ctx.scale(s, 1); ENFEITES.globo(ctx); ctx.restore(); }); }
const PORTA = "#6e1a0a";
function paredeVermelha(ctx, p, D) {      // cor chapada, sem contorno
  let x = p[0], w = p[1], b = p[3]; ctx.fillStyle = VERMELHO; ctx.fillRect(x, p[2], w, b - p[2]); if (w >= 100) return;
  for (let i = 0; i < 3; i++) ctx.fillRect(x - 6 - i * 6, b - (i + 1) * 9, w + 12 + i * 12, 9.5); if (D.lugar === "fora") ctx.fillRect(x - 12, p[2] - 8, w + 24, 10);
}
function porta(ctx, p) {                  // uma laje de pedra que gira sobre o próprio eixo. Fechada, vemos a quina; aberta, a face, em trapézio
  let an = p.a * Math.PI / 2, cx = p.x + p.w / 2 + (p.move ? Math.sin(tempo * 1.7) * 0.5 : 0), T = p.w * Math.cos(an), L = 96 * Math.sin(an), e = -(T + L) / 2, m = e + L, d = m + T, k = 0.76, b = p.base, t = p.topo, cor = p.aberta ? "#fff" : rosa();
  let plano = function (x0, x1, c) { poli(ctx, c, [cx + x0, b, cx + x1, b, cx + x1 * k, t, cx + x0 * k, t]); }; poli(ctx, "#1c0402", [p.x, b, p.x + p.w, b, p.x + p.w, t, p.x, t]); if (T > 0.5) plano(m, d, "#58140a"); if (L > 0.5) plano(e, m, p.a < 0.6 ? PORTA : "rgb(" + Math.round(mistura(110, 72, (p.a - 0.6) / 0.4)) + "," + Math.round(mistura(26, 15, (p.a - 0.6) / 0.4)) + "," + Math.round(mistura(10, 6, (p.a - 0.6) / 0.4)) + ")");      // aberta, fica na sombra
  let icone = function (x, larg, a) { if (larg < 0.08) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(cx + x * 0.88, b - 58); ctx.scale(larg, 1); if (p.chave) desenhoDeChave(ctx, 0, 0, 0.9, cor); else { ctx.fillStyle = cor; ctx.fillRect(-13, 6, 26, 5); poli(ctx, cor, [-7, -8, 7, -8, 0, 1]); } ctx.restore(); }; icone((m + d) / 2, Math.cos(an), 1); icone((e + m) / 2, Math.sin(an), 1 - 0.8 * p.a);
}
function desenhoDeChave(ctx, x, y, k, cor) {      // argola, haste e dois dentes; em pé, o centro no (x, y)
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(0, -11, 10, 0, 7); ctx.moveTo(4.6, -11); ctx.arc(0, -11, 4.6, 0, 7, true); ctx.fill("evenodd"); ctx.fillRect(-2.6, -2.5, 5.2, 25); ctx.fillRect(2, 10, 7.5, 4.6); ctx.fillRect(2, 17.6, 6, 4.8); ctx.restore();
}
function placa(ctx, p) {                  // a pedra que afunda. Dupla: os dois desenhos acendem, um para cada
  let y = p.y - 6 + p.desce * 5, w = p.w / 2, cor = p.on ? "#fff" : rosa(); poli(ctx, PRETO, [p.x - w - 7, p.y + 1, p.x + w + 7, p.y + 1, p.x + w + 2, p.y - 3, p.x - w - 2, p.y - 3]); poli(ctx, cor, [p.x - w, p.y, p.x + w, p.y, p.x + w - 4, y, p.x - w + 4, y]);
  if (p.dupla) ["p", "a"].forEach(function (q, i) { let on = p.quem.some(function (h) { return h.quem === q; }); icone(ctx, q, p.x + (i ? 24 : -24), p.y + 23, 0.32, on ? "#fff" : "#a8687c"); }); else if (F.alcapoes.some(function (o) { return o.placas.indexOf(p.id) >= 0; })) { let c = p.on ? "#fff" : "#a8687c"; poli(ctx, c, [p.x - 13, p.y + 8, p.x - 3, p.y + 8 + (p.on ? 7 : 3), p.x - 3, p.y + 12 + (p.on ? 7 : 3), p.x - 13, p.y + 12]); poli(ctx, c, [p.x + 13, p.y + 8, p.x + 3, p.y + 8 + (p.on ? 7 : 3), p.x + 3, p.y + 12 + (p.on ? 7 : 3), p.x + 13, p.y + 12]); } else if (F.D.placas.length) poli(ctx, p.on ? "#fff" : "#a8687c", [p.x - 6, p.y + 8, p.x + 6, p.y + 8, p.x, p.y + 15]);
}
function alcapao(ctx, o) {                // duas folhas de pedra que giram para baixo; os cravos rosa mostram onde o piso cede
  let w = (o.x2 - o.x1) / 2, an = macio(o.a) * 1.42, e = o.y === 0 ? 16 : 18, cor = o.a > 0.05 ? "#fff" : rosa(); [-1, 1].forEach(function (l) { ctx.save(); ctx.translate(l < 0 ? o.x1 : o.x2, o.y); ctx.scale(-l, 1); ctx.rotate(an); ctx.fillStyle = PRETO; ctx.fillRect(-1, 0, w + 0.6, e); ctx.fillStyle = cor; ctx.fillRect(w - 13, 5, 8, 3.4); ctx.fillRect(7, 5, 3.4, 3.4); ctx.restore(); });
}
// ---- joias: só facetas de cor chapada, sem contorno. O brilho é uma faceta que clareia de vez em quando ----
const CORES_DAS_JOIAS = [["#c9fff4", "#45d6c8", "#1f9f98", "#0f6a6c"], ["#ffd0c4", "#f04a4a", "#b81a34", "#740c26"], ["#fff3c0", "#ffcf3a", "#d99614", "#94600a"], ["#e4d4ff", "#9a6cf0", "#6436bc", "#3c1c80"], ["#d4ecff", "#4c9cf4", "#2060c0", "#123a84"]];
function desenhoDeJoia(ctx, x, y, k, i, luz) {
  let c = CORES_DAS_JOIAS[i % 5], f = function (p, cor) { poli(ctx, cor, p); }; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); f([-13, -4, -7, -12, 7, -12, 13, -4, 0, 14], c[1]); f([-13, -4, -7, -12, -4, -4], c[0]); f([-7, -12, 7, -12, 4, -4, -4, -4], luz ? "#fff" : c[0]); f([7, -12, 13, -4, 4, -4], c[1]); f([-13, -4, -4, -4, 0, 14], c[2]); f([-4, -4, 4, -4, 0, 14], c[1]); f([4, -4, 13, -4, 0, 14], c[3]); ctx.restore();
}
function joia(ctx, j) { let k = j.grande ? 2.3 : 1, y = j.y - (j.grande ? 52 : 30) + Math.sin(tempo * 0.045 + j.n) * 3; if (!j.pega) desenhoDeJoia(ctx, j.x, y, k, j.cor, (tempo + j.n * 40) % 130 < 9); else if (j.pega < 26) { let q = j.pega / 26; for (let i = 0; i < 8; i++) { let a = i * 0.785 + 0.3, d = 34 * macio(q) * k; poli(ctx, CORES_DAS_JOIAS[j.cor % 5][i % 3], [j.x + Math.cos(a) * d - 3 * (1 - q), y + Math.sin(a) * d, j.x + Math.cos(a) * d, y + Math.sin(a) * d - 5 * (1 - q), j.x + Math.cos(a) * d + 3 * (1 - q), y + Math.sin(a) * d, j.x + Math.cos(a) * d, y + Math.sin(a) * d + 5 * (1 - q)]); } } }
function desenhoDeAnkh(ctx, x, y, k, cor) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(-2.6, -1); ctx.bezierCurveTo(-15, -11, -12, -25, 0, -25); ctx.bezierCurveTo(12, -25, 15, -11, 2.6, -1); ctx.closePath(); ctx.moveTo(0, -5.4); ctx.bezierCurveTo(8, -12, 7, -19.6, 0, -19.6); ctx.bezierCurveTo(-7, -19.6, -8, -12, 0, -5.4); ctx.closePath(); ctx.fill("evenodd"); poli(ctx, cor, [-2.4, -2, 2.4, -2, 4.4, 24, -4.4, 24]); poli(ctx, cor, [-14, -3.6, 0, -1.6, 14, -3.6, 14, 4, 0, 2, -14, 4]); ctx.restore();
}
let bonecos = {};
function icone(ctx, q, x, y, k, cor) { let h = bonecos[q] || (bonecos[q] = novoHeroi(q, 0, 0)); h.chao = h; h.parado = 1; posar(h); ctx.save(); ctx.translate(x, y); ctx.scale(k, k); if (q === "p") desenharProfessor(ctx, h, cor); else desenharAjudante(ctx, h, cor); ctx.restore(); }
function chave(ctx, c) {
  if (!c.pega) desenhoDeChave(ctx, c.x, c.y - 32 + Math.sin(tempo * 0.06) * 4, 1.05, rosa());      // depois de pega, quem a desenha é chavesNoAr
}
function balanca(ctx, o) {
  let xa = o.a + o.w / 2, xb = o.b + o.w / 2, g = o.p * 5; ctx.strokeStyle = PRETO; trelica(ctx, xa - 60, o.polia - 26, xb - xa + 120); [xa, xb].forEach(function (x) { poli(ctx, PRETO, [x - 5, o.polia - 30, x + 5, o.polia - 30, x + 3, o.polia, x - 3, o.polia]); ctx.strokeStyle = PRETO; roda(ctx, x, o.polia, 17, g); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, o.polia, 17, 0, 7); ctx.stroke(); });
  linha(ctx, [xa + 17, o.polia, xb - 17, o.polia], 1.6); [[xa, o.A.y, -17], [xb, o.B.y, 17]].forEach(function (p) { let x = p[0], y = p[1], w = o.w / 2; linha(ctx, [x + p[2], o.polia, x, y - 92], 1.6); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y - 92); ctx.quadraticCurveTo(x - 10, y - 60, x - w + 4, y); ctx.moveTo(x, y - 92); ctx.quadraticCurveTo(x + 10, y - 60, x + w - 4, y); ctx.stroke(); roda(ctx, x, y - 94, 6, 0); poli(ctx, PRETO, [x - w, y, x + w, y, x + w - 10, y + 8, x + 12, y + 11, x, y + 18, x - 12, y + 11, x - w + 10, y + 8]); });
}
function torre(ctx, e) {
  let E = e.D, x = E.x, w = E.w, topo = E.niveis[E.niveis.length - 1] - 150; ctx.strokeStyle = PRETO; for (let y = -4; y > topo; y -= 118) { painelNouveau(ctx, x + 6, y - 92, w - 12, 90); ctx.beginPath(); ctx.arc(x + w / 2, y - 105, 12, 0, 7); ctx.stroke(); } [x + 1, x + 6, x + w - 6, x + w - 1].forEach(function (q) { linha(ctx, [q, 0, q, topo], 1.6); });
  ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + w / 2, topo, w / 2 + 6, Math.PI, 0); ctx.arc(x + w / 2, topo, w / 2 - 8, 0, Math.PI, true); ctx.stroke(); roda(ctx, x + w / 2, topo - 12, 16, e.S.y * 0.05); linha(ctx, [x + w / 2 - 16, topo - 12, x + w / 2 - 16, e.S.y - 78], 1.2); linha(ctx, [x + w / 2 + 16, topo - 12, x + w / 2 + 16, e.S.y - 78], 1.2);
  let y = e.S.y; poli(ctx, PRETO, [x - 5, y, x + w + 5, y, x + w - 4, y + 13, x + 4, y + 13]); linha(ctx, [x + 2, y, x + 2, y - 26, x + 12, y - 40], 2); linha(ctx, [x + w - 2, y, x + w - 2, y - 26, x + w - 12, y - 40], 2); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x + w / 2, y - 30, 48, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  if (!e.solto && E.trava.length) { let t = E.niveis[E.livre] - 118; ctx.strokeStyle = PRETO; linha(ctx, [x - 4, t, x + w + 4, t], 9); linha(ctx, [x + 10, t - 10, x + w - 10, t + 10, x + 10, t + 10, x + w - 10, t - 10], 2); E.trava.forEach(function (id, i) { bola(ctx, x + w / 2 + (i ? 14 : -14), t, 4, placaOn(id) ? "#fff" : rosa()); }); }
}
function carro(ctx, c) { let D = c.D, y = D.y + 20, x = c.S.x1, w = D.w, on = D.placas.some(placaOn); trelica(ctx, D.x1 - 40, y, D.x2 - D.x1 + 80); poli(ctx, PRETO, [x, D.y, x + w, D.y, x + w - 12, D.y + 10, x + 12, D.y + 10]); ctx.strokeStyle = PRETO; [18, w - 18].forEach(function (i) { roda(ctx, x + i, y - 2, 9, c.giro || 0); }); bola(ctx, x + w / 2, D.y + 6, 3, on ? "#fff" : rosa()); }
function armadilha(ctx, a) {              // um disco no chão; quando prende, uma gaiola de ferro floresce em volta
  let p = a.preso, s = macio(p ? a.t / 9 : 0), tremor = p && p.t > PRESO - 90 ? Math.sin(tempo * 1.3) * 2 : 0; ctx.save(); ctx.translate(a.x + tremor, a.y); poli(ctx, PRETO, [-17, 0, 17, 0, 12, -5, 4, -7, -4, -7, -12, -5]); if (!p) { bola(ctx, 0, -7, 2.4 + (tempo % 40 < 20 ? 0.8 : 0), rosa()); ctx.strokeStyle = PRETO; [-1, 1].forEach(function (l) { ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(l * 11, -6, 5, l < 0 ? 2.6 : -2.2, l < 0 ? 5.4 : 0.6); ctx.stroke(); }); }
  else { ctx.strokeStyle = PRETO; let H = 98 * s; [-46, -24, 0, 24, 46].forEach(function (d) { ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(d * 0.7, 0); ctx.bezierCurveTo(d * 1.15, -H * 0.4, d * 1.1, -H * 0.86, 0, -H); ctx.stroke(); }); ctx.beginPath(); ctx.ellipse(0, -H * 0.44, 46 * s, 5, 0, 0, 7); ctx.stroke(); roda(ctx, 0, -H - 7, 7, 0); let q = 1 - p.t / PRESO; ctx.strokeStyle = rosa(); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -H - 7, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, q)); ctx.stroke(); } ctx.restore();
}

// ======== 11. ABERTURA ========  título, desmonte e duas cenas, redesenhados sobre os quadros do protótipo de 2010
// Tudo se passa num retângulo deitado, entre barras pretas. As medidas são as do vídeo: 798 de largura, 204 de altura (com uma sobra em cima e embaixo).
const QUADRO = { w: 798, titulo: 204, cena: 236 };      // altura do retângulo no título e nas cenas
const TEMPOS = { abre: 58, desmonta: 6, dura: 48, olhos: 26, junta: 38, apaga: 60, cena1: 32, passa: 454, cena2: 474, desce: 904 };      // em quadros, a partir do "jogar"
let entrada = null;                                      // a passagem da última cena para o jogo, dentro do retângulo
function zoomDoQuadro() { let z = Math.min(vista.w * 0.97 / 798, vista.h * 0.8 / QUADRO.cena); return vista.w < vista.h ? Math.max(z, vista.w / 540) : z; }
function via(c, d) { return caminho(d); }
let caminhos = {};
function caminho(d) { return caminhos[d] || (caminhos[d] = new Path2D(d)); }
function forma(c, cor, d, a) { c.globalAlpha = a === undefined ? 1 : a; c.fillStyle = cor; c.fill(caminho(d)); c.globalAlpha = 1; }
function recorte(c, W, H) { c.beginPath(); c.rect(-W / 2, -H / 2, W, H); c.clip(); }

// ---- a colagem: o faraó geométrico, desenhado por Guilherme em Montado.svg, com os mesmos nomes de peça e as mesmas medidas ----
// vai: [x, y] é o deslocamento até a posição de Desmontado.svg (já descontada a diferença entre as duas pranchetas); atraso, em quadros.
// As que não aparecem em Desmontado.svg saem na vertical, pela borda mais próxima. O olho do alienígena (Rectangle 46 a 48) anda um pouco mais que no arquivo (-177), a pedido, mas menos que os do faraó. As de "olho" vão para o centro e se apagam por último.
const PECAS = [
  { id: "Vector 85", cor: "#A40000", a: 0.11, vai: [0, -620], atraso: 6, d: "M1394.5 724H1218V0L1349.5 553L1297 618H1366L1394.5 724Z" },
  { id: "Vector 89", cor: "#FFBF00", a: 0.23, vai: [0, 640], atraso: 9, d: "M1374.5 1063.5H1167.5V212.5L1321.72 862.504L1260.15 938.906H1341.08L1374.5 1063.5Z" },
  { id: "Subtract", cor: "#FFBB3B", a: 1, olho: true, brilho: 13.8, vai: [-373, 0], atraso: 12, d: "M1374.5 511.521C1335 564.52 1289.5 567.52 1251 511.521C1250.99 511.473 1262 511.521 1265 511.521L1301.3 511.521C1298.35 514.26 1296.5 518.174 1296.5 522.52C1296.5 530.804 1303.22 537.52 1311.5 537.52C1319.78 537.52 1326.5 530.804 1326.5 522.52C1326.5 518.174 1324.65 514.26 1321.7 511.521L1374.5 511.521Z" },
  { id: "Vector 84", cor: "#D21A1A", a: 0.65, vai: [0, -560], atraso: 10, d: "M1339.5 386.494L1396 671.994H1584.5V616H1738.5C1752 616 1790.02 616.13 1790 616C1729.5 273.5 1439.33 350.487 1358 380.494C1348.5 383.999 1346.5 384 1339.5 386.494Z" },
  { id: "Vector 86", cor: "#B51B00", a: 0.31, vai: [0, 440], atraso: 2, d: "M442.086 450.541L894.529 450.539L949.028 566.539C949.53 566.536 941.336 571.492 937.528 573.539C745.03 677.036 643.782 607.314 505.027 499.039C452.301 457.895 443.019 451.1 442.086 450.541Z" },
  { id: "Vector 87", cor: "#890101", a: 0.39, vai: [0, 404.4], atraso: 5, d: "M773.5 438.501V555.001L1188.5 555.501C1189 555.501 1190.53 549.829 1147.5 512.001C1011 392 884 408.501 796.5 431.001C782.5 434.601 775.333 437.501 773.5 438.501Z" },
  { id: "Vector 88", cor: "#FFF5CE", a: 0.38, vai: [0, -422.5], atraso: 0, d: "M809.5 369V595H991.5L892 369H809.5Z" },
  { id: "Vector 91", cor: "#C35A0F", a: 0.31, vai: [-576, 528], atraso: 3, d: "M1189 798.5L1189 572.5L1007 572.5L1106.5 798.5L1189 798.5Z" },
  { id: "Vector 92", cor: "#C35A0F", a: 0.14, vai: [-887, 768], atraso: 7, d: "M1135 975.5L1135 621.5L850 621.5L1005.81 975.5L1135 975.5Z" },
  { id: "Vector 83", cor: "#FF7700", a: 0.43, vai: [0, -925.7], atraso: 4, d: "M1279 431.501L1349.5 647.001L1389 779.002H1545.5V581.002H1572C1574.5 581.006 1582.51 581.081 1582.5 581.002C1543.83 327.756 1360.5 403.501 1325 413.501C1296.6 421.501 1282.5 428.835 1279 431.501Z" },
  { id: "Vector 90", cor: "#500404", a: 0.33, vai: [0, -440], atraso: 8, d: "M895 376.5L973.5 555.5H1246C1246 555.5 1246.52 555.523 1246.5 555.5C1180 461.5 1043.5 376.5 904.5 376.5H895Z" },
  { id: "Rectangle 46", cor: "#BC0A0A", a: 0.49, olho: true, vai: [-244, 0], atraso: 6, d: "M860 498.5H905V543.5H860Z" },
  { id: "Rectangle 47", cor: "#FFA600", a: 0.52, olho: true, vai: [-244, 0], atraso: 6, d: "M876 511.5H898V533.5H876Z" },
  { id: "Rectangle 48", cor: "#FFFFFF", a: 0.52, olho: true, vai: [-244, 0], atraso: 6, d: "M884 520.5H890V526.5H884Z" },
  { id: "Rectangle 49", cor: "#FFBB3B", a: 1, vai: [0, 330], atraso: 1, d: "M1387 526.5H1470V542.5H1387Z" },
  { id: "Rectangle 50", cor: "#FFBB3B", a: 1, vai: [0, 330], atraso: 1, d: "M1470 526.5H1568.28L1569.5 530.5H1470V526.5Z" },
  { id: "Subtract_2", cor: "#FFBB3B", a: 1, olho: true, brilho: 12.45, vai: [-373, 0], atraso: 12, d: "M1385 514.499C1424.5 461.499 1470 458.5 1508.5 514.499C1508.53 514.547 1497.5 514.499 1494.5 514.499H1385ZM1448 481.504C1439.72 481.504 1433 488.22 1433 496.504C1433 504.788 1439.72 511.504 1448 511.504C1456.28 511.504 1463 504.788 1463 496.504C1463 488.22 1456.28 481.504 1448 481.504Z" },
  { id: "Rectangle 51", cor: "#BE1111", a: 0.18, vai: [0, -260], atraso: 3, d: "M126 159.5H758V395.5H126Z" }
];
// enquadramento do título original: o quadrado do olho do alienígena sob a primeira letra do nome, o olho esquerdo do faraó entre o N e o B de ANÚBIS
const COLAGEM = { escala: 0.6725, x: -367.4, y: -232.2 };
const AO_CENTRO = (399 - COLAGEM.x) / COLAGEM.escala - 1007;      // os olhos terminam centrados no quadro, como em Desmontado.svg
function colagem(c, t, desvio) {      // t: quadros desde o começo do desmonte (0 = montada). desvio: quanto o painel já andou, para os olhos não irem com ele
  c.save(); c.translate(COLAGEM.x, COLAGEM.y); c.scale(COLAGEM.escala, COLAGEM.escala); c.fillStyle = grad(c, 0, 212.5, 0, 779.5, ["#DA7120", "#F2BF2F"]); c.fillRect(-2500, 200, 7000, 592); let m = c.getTransform().a;
  PECAS.forEach(function (p) {
    let u = limite((t - (p.olho ? TEMPOS.olhos : p.atraso)) / (p.olho ? TEMPOS.junta : TEMPOS.dura - p.atraso), 0, 1), k = p.olho ? macio(u) : Math.pow(u, 1.9), some = p.olho ? 1 - macio((t - TEMPOS.apaga) / 22) : 1; if ((!p.olho && u >= 1) || some <= 0) return;
    c.save(); c.translate((p.vai[0] + (p.olho ? AO_CENTRO : 0)) * k + (p.olho ? (desvio || 0) / COLAGEM.escala : 0), p.vai[1] * k); c.globalAlpha = p.a * some; c.fillStyle = p.cor; if (p.brilho) { c.shadowColor = "rgba(0,0,0,0.25)"; c.shadowBlur = p.brilho * 2 * m; } c.fill(caminho(p.d), p.id.indexOf("Subtract") ? "nonzero" : "evenodd"); c.restore();
  }); c.restore();
}
// ---- a máscara: dois planos pretos inclinados, que se afastam. sobe: a abertura do título, de baixo para cima; m: 0 trapézio, 1 retângulo ----
function mascara(c, sobe, m) {
  let e = m * 470; c.fillStyle = PRETO; if (sobe < 1) c.fillRect(-80, -40, 960, mistura(246, 40, sobe)); if (m >= 1) return;
  poli(c, PRETO, [-900, -40, 410.5 - e, -40, 346 - e, 0, 17 - e, 204, 1 - e, 214, -900, 214]); poli(c, PRETO, [1700, -40, 411 + e, -40, 471 + e, 0, 778 + e, 204, 793 + e, 214, 1700, 214]);
}
function piramide(c, y) { c.save(); c.shadowColor = "rgba(70,40,0,0.75)"; c.shadowBlur = 22; poli(c, "#43240c", [188, 205 + y, 408, 104.4 + y, 585, 205 + y]); c.restore(); c.fillStyle = grad(c, 408, 150 + y, 560, 205 + y, ["#c8780c", "#f0961c", "#e07c10", "#f09a24"]); c.beginPath(); c.moveTo(408, 104.4 + y); c.lineTo(585, 205 + y); c.lineTo(433, 205 + y); c.fill(); poli(c, "#43240c", [188, 205 + y, 408, 104.4 + y, 433.4, 205 + y]); }
function letreiro(c, cor, a, y) { if (a <= 0) return; c.globalAlpha = a; escrever(c, "O SEGREDO DA", 400, 64.4 + y, 22, cor); let t = "JOIA DE ANÚBIS"; escrever(c, t, 407, 109.6 + y, 36 * Math.min(1, 366 / larguraDe(t, 36)), cor);      // as pontas encostam na máscara, mas ainda se leem
  c.globalAlpha = 1; }
const ROXO = "#fb00cf", MARROM = "#32000a";

function pintarTitulo(ctx) {              // a pirâmide e o nome em roxo; o painel se abre de baixo para cima, e o nome escurece
  let t = tempo - desde, z = zoomDoQuadro(), sobe = macio((t - 84) / 44), escuro = macio((t - 88) / 26); preto(ctx); if (t === 86) tocar("abre"); ctx.save(); ctx.scale(z, z); recorte(ctx, vista.w / z, QUADRO.titulo); ctx.translate(-399, -102); if (sobe > 0) { colagem(ctx, 0); }
  let p = (1 - macio(t / 34)) * 110; if (sobe < 1) { mascara(ctx, sobe, 0); letreiro(ctx, MARROM, escuro, 0); } else { mascara(ctx, 1, 0); letreiro(ctx, MARROM, 1, 0); } letreiro(ctx, ROXO, macio((t - 32) / 22) * (1 - escuro), 0); piramide(ctx, p);      // a pirâmide passa na frente do nome
  let a = macio((t - 126) / 22), L = chegou > 0 ? ["JOGAR", "CONTINUAR", "INSTRUÇÕES"] : ["JOGAR", "INSTRUÇÕES"], y0 = L.length > 2 ? 146 : 156, passo = L.length > 2 ? 23 : 30, alto = L.length > 2 ? 13.5 : 15.5; itens = []; ctx.globalAlpha = a;
  L.forEach(function (n, i) { let on = i === escolhido, y = y0 + i * passo; escrever(ctx, n, 401, y, alto, on ? "#fff" : "#62d2e0"); if (on) [-1, 1].forEach(function (s) { let w = larguraDe(n, alto) / 2 + 9; poli(ctx, ROXO, [401 + s * w, y - alto / 2, 401 + s * (w + 9), y - alto / 2 - 5, 401 + s * (w + 9), y - alto / 2 + 5]); }); itens.push({ n: n, y: (y - 102) * z, h: passo * z / 2 }); }); ctx.restore(); moldar(ctx, z, QUADRO.titulo);
}
function preto(ctx) { ctx.fillStyle = PRETO; ctx.fillRect(-vista.w / 2 - 1, -vista.h / 2 - 1, vista.w + 2, vista.h + 2); }
function moldar(c, z, H) { c.save(); c.scale(z, z); c.translate(-399, -102); c.fillStyle = PRETO; c.fillRect(-900, 102 - H / 2 - 3, 2600, 3.8); c.fillRect(-900, 102 + H / 2 - 0.8, 2600, 3.8); c.restore(); }      // cobre o fiapo de cor que sobra na beira do recorte

function pintarQuadrinhos(ctx) {
  let t = tempo - desde, z = zoomDoQuadro(), T = TEMPOS, H = mistura(QUADRO.titulo, QUADRO.cena, macio((t - 16) / 44)), estreita = vista.w / z < 700; preto(ctx); if (t === 6 || t === T.cena1 || t === T.passa) tocar("quadro"); if (t === T.desmonta) tocar("porta");
  // o painel do título se desmonta, e a cena da escadaria o empurra para fora, vinda da direita, passando por cima dos olhos, que vão para o centro
  let L = vista.w / z + 90, e = 1 - macio((t - T.cena1) / 62), beira = 399 - vista.w / z / 2 - 45; ctx.save(); ctx.scale(z, z); recorte(ctx, vista.w / z, H);
  if (e < 1) { ctx.save(); ctx.translate(e * L, 0); cenas(ctx, t, estreita, e); ctx.restore(); }
  if (e > 0) {
    let k = macio(t / T.abre), d = Math.max(0, t - T.desmonta); ctx.save(); ctx.translate(-399 - (1 - e) * L, -102); if (e < 1) { let x = beira + L - 34; ctx.beginPath(); ctx.moveTo(-900, -40); ctx.lineTo(x - 9, -40); ctx.lineTo(x + 9, 240); ctx.lineTo(-900, 240); ctx.clip(); }
colagem(ctx, d, (1 - e) * L); if (t < T.abre + 4) { let q = Math.pow(limite(t / 46, 0, 1), 1.7); letreiro(ctx, MARROM, 1 - macio((t - 12) / 26), q * 120); piramide(ctx, q * 150); } ctx.restore();
    if (t < T.abre + 4) { ctx.save(); ctx.translate(-399, -102); mascara(ctx, 1, k); ctx.restore(); }
  }
  ctx.restore(); if (t < T.abre + 4) moldar(ctx, z, H); if (t > T.cena1 + 60) setaDeAvancar(ctx, dedo || estreita ? 0 : vista.w / 2 - 74, (vista.h / 2 + H * z / 2) / 2);
  if (t >= T.desce && !entrada) entrarNoJogo();
}
function cenas(ctx, t, estreita, entra) {        // a fita com as duas cenas. A segunda empurra a primeira, que ainda fica à vista num canto
  let T = TEMPOS, k = macio((t - T.passa) / 64), foco = estreita ? mistura(300, 505, k) : 399, esq = foco - vista.w / zoomDoQuadro() / 2 - 45, a = mistura(840, 152, k), b = mistura(858, 170, k); ctx.save(); ctx.translate(-foco, -102);
  { ctx.save(); ctx.beginPath(); ctx.moveTo(esq - 9, -40); ctx.lineTo(a, -40); ctx.lineTo(b, 240); ctx.lineTo(esq + 9, 240); ctx.clip(); ctx.translate((entra || 0) * 90 - 470 * k, 0); cenaDaEscada(ctx, limite((t - T.cena1) / 430, 0, 1)); ctx.restore(); }
  if (k > 0) { ctx.save(); ctx.translate((1 - k) * 630, 0); ctx.beginPath(); ctx.moveTo(184, -40); ctx.lineTo(860, -40); ctx.lineTo(860, 240); ctx.lineTo(202, 240); ctx.clip(); cenaDaPorta(ctx, t - T.cena2); ctx.restore(); } ctx.restore();
}
function avancarQuadro() { let t = tempo - desde, T = TEMPOS; if (t < 24) return; if (t < T.cena1 + 70) desde = tempo - T.cena1 - 70; else if (t < T.passa) desde = tempo - T.passa; else if (t < T.desce) desde = tempo - T.desce; }

// ---- cena 1: vista de baixo da escadaria. Ninguém se mexe: só os planos deslizam, cada um no seu passo. q vai de 0 a 1, devagar ----
function cenaDaEscada(c, q) {
  q = q * (2 - q); let r = 1 - q, desl = function (x, y, f) { c.save(); c.translate(x * r, y * r); f(); c.restore(); };
  c.fillStyle = grad(c, 0, 190, 640, -30, ["#ff7e10", "#ff9a1e", "#ffc832", "#fff24e", "#ffff66"]); c.fillRect(-480, -40, 1360, 290);
  desl(20, 0, function () { c.save(); c.lineCap = "round"; [["#ffb43c", 0.26, 16, "M-500 70C-100 60 120 6 330 14C520 20 700 -30 900 -60"], ["#f08014", 0.2, 20, "M-500 120C-100 116 170 66 300 72C480 76 640 10 900 -30"], ["#ffb43c", 0.2, 11, "M-500 150C-60 150 180 96 330 102C480 106 640 60 900 30"], ["#ffffa0", 0.3, 24, "M-500 10C100 30 420 40 560 14C680 -4 780 0 900 -10"]].forEach(function (n) { c.globalAlpha = n[1]; c.strokeStyle = n[0]; c.lineWidth = n[2]; c.stroke(caminho(n[3])); }); c.restore(); });
  // os contornos da tumba se erguem atrás da rampa
  desl(36, 26, function () {
    poli(c, "#c40404", [380, 150, 402, 114, 410, 104, 424, 97, 438, 81, 462, 59, 501, 38, 541, 30, 550, 38, 566, 31, 577, 39, 640, 60, 640, 150]); poli(c, "#e01010", [438, 90, 462, 62, 501, 41, 541, 33, 505, 58]); poli(c, "#4a0806", [577, 39, 613, 24, 627, 30, 700, 60, 600, 60]);
    c.fillStyle = grad(c, 455, 50, 430, 110, ["#7e3210", "#8a4210", "#e0a01c"]); c.beginPath(); c.moveTo(418, 126); c.lineTo(450.4, 53.6); c.lineTo(459.2, 46); c.lineTo(458, 52); c.lineTo(438, 120); c.fill(); poli(c, "#ff5a34", [459.2, 46, 464, 52.6, 457, 118, 436, 124]);
    c.fillStyle = grad(c, 505, 14, 512, 95, ["#5e2a0e", "#7e4412"]); c.beginPath(); c.moveTo(493, 100); c.lineTo(505.8, 21.5); c.lineTo(516, 12.6); c.lineTo(527, 90); c.fill(); poli(c, "#ff5a34", [516, 12.6, 523, 19, 549, 82, 526, 90]);
  });
  desl(7, -1, function () { poli(c, "#8a2c0a", [221.5, 145.8, 222, 210, 160, 210]); poli(c, "#dff07a", [221.5, 145.8, 262, 182, 222, 210]); });
  desl(-5, 3, function () { c.globalAlpha = 0.86; ajudanteFixo(c); c.globalAlpha = 1; }); desl(17, 7, function () { professorFixo(c); });
  // a rampa desce: quanto mais perto, mais depressa
  desl(14, -9, function () { poli(c, "#7e2204", [130, 218, 171, 203, 323, 146, 375, 125.2, 695, 3, 860, -60, 900, 250, 100, 250]); }); desl(4, -13, function () { poli(c, "#350800", [170, 218, 375, 142, 695, 41.7, 797, 9.5, 900, -23, 900, 250, 100, 250]); }); desl(0, -24, function () { poli(c, "#1a0000", [190, 214, 375, 164, 695, 93.6, 797, 70, 900, 46, 900, 280, 60, 280]); });
  // bem perto da câmera, um rosto em contraluz vai descendo
  desl(-60, -46, function () { forma(c, "#160a02", "M-900 -60H67L70 10L68 19.7L73.4 20.6Q121.7 25 134.3 66L114 69.2Q121 82 115.6 91.5L99 116.5Q103 122 99.5 129L91.5 141Q99 152 89 158Q80 164 65 167.8Q62 158 62.6 148.8Q54 149 46.3 146.4Q24 138 15.5 191L15 230H-900Z"); }); desl(-24, -26, function () { forma(c, "#160a02", "M-900 170L10 190Q34 190 52 206L70 250H-900Z"); });
}
function professorFixo(c) {
  poli(c, "#5e1408", [319, 143, 330, 146, 331, 150, 318, 150]); forma(c, "#ff4a22", "M344 58L349 57L364 62L363 86L366 104L372 127L374 134L352 134L345 118L332 147L318 146Q333 122 343 98L340 92Q335 76 338.5 68Q340 60 344 58Z"); forma(c, "#ff7c54", "M344 58L352 58Q356 64 354 78L350 84L342 90Q335 76 338.5 68ZM343 98L349 100Q340 126 326 146L318 146Q333 122 343 98Z", 0.75); forma(c, "#ffb040", "M341.5 70Q345 68 344.5 76Q342 80 341 76Z"); forma(c, "#ff8a3c", "M353 104L362 104L368 124L356 122Z", 0.6);
  forma(c, "#4a1206", "M342 87Q352 80 361 83.5L366 93L345 95.5Z"); forma(c, "#ffb48c", "M349 94L357 88L366 96L363 103L352 103Z"); forma(c, "#c40000", "M343 45L371 63L367.8 64L365.5 66.2L372.8 71.8L365 89L363.3 86.2L358.3 70.7L360.5 61.8L346 51.8L345 61.8Z"); forma(c, "#7e0000", "M343 45L346 51.8L345 61.8ZM365.5 66.2L372.8 71.8L365 89Z");
  forma(c, "#ffa184", "M351 26H368.4V48.4L362 57L347 48L349 31Z"); forma(c, "#ff4426", "M354 34.4H368.2L367.4 41L370 47.4L367.2 48.6L364 55.4L353.6 49.4Z"); forma(c, "#4a0a06", "M354 32.2L368 31.4L372 34V41H367.6V39.6H370.4V35.6L354 35Z"); forma(c, "#ffe6b0", "M368 35.6H370.4V39.6H368Z"); forma(c, "#3c0404", "M340.2 28Q345 20 361 20Q369 22 380 29.8L371 34L367 27.4Q360 24 351.5 28.5L347.5 32.6Q341.5 32 340.2 28Z"); forma(c, "#d82008", "M349.6 21.4L351 17L355.5 16L362 16.6L365.6 15.8L368 17L368.6 21.6Q358 19.4 349.6 21.4Z");
}
function ajudanteFixo(c) {                // traçado sobre a captura ampliada: a mala enorme, o punho para trás, a cabeça baixa
  c.save(); c.translate(94.8, 114.7); c.scale(0.0955, 0.0955); bola(c, 302, 338, 60, "#b8761a");
  poli(c, "#e27a0e", [505, 740, 690, 622, 742, 660, 790, 705, 705, 772, 652, 792, 700, 905, 860, 1100, 640, 1100, 545, 935, 492, 815]); poli(c, "#e27a0e", [655, 770, 722, 768, 800, 890, 900, 1060, 800, 1060, 730, 890]); poli(c, "#cc6a0c", [540, 850, 690, 880, 700, 905, 860, 1100, 640, 1100, 545, 935]); poli(c, "#f08a1c", [560, 740, 690, 650, 730, 690, 640, 760]);
  poli(c, "#dc7410", [470, 752, 530, 742, 500, 812, 476, 842, 442, 826]); poli(c, "#b84a08", [432, 838, 462, 826, 482, 850, 474, 880, 448, 890, 424, 868]);
  poli(c, "#c4540e", [155, 545, 166, 512, 494, 205, 602, 215, 756, 505, 742, 575, 492, 740, 434, 738, 160, 596]); poli(c, "#cf5c18", [155, 545, 166, 512, 494, 205, 566, 211, 268, 484, 182, 566]); poli(c, "#b64606", [268, 484, 566, 211, 602, 215, 612, 236, 300, 508]); poli(c, "#b64a08", [434, 738, 492, 740, 742, 575, 752, 526, 720, 556, 486, 704]);
  c.strokeStyle = "#b25a10"; linha(c, [688, 618, 770, 690], 15); poli(c, "#bb5210", [764, 596, 790, 562, 858, 560, 876, 588, 872, 650, 846, 700, 802, 694, 774, 650]); poli(c, "#cc6226", [796, 632, 868, 624, 866, 652, 846, 690, 806, 684]); poli(c, "#ae4c0e", [764, 596, 790, 562, 858, 560, 876, 588, 874, 606, 780, 622]); c.restore();
}
// ---- cena 2: diante da porta. O quadro sobe devagar, o chapéu aparece, a laje corre para o lado ----
function cenaDaPorta(c, t) {
  let r = 1 - macio((t - 10) / 250), Y = 41 * r; c.fillStyle = grad(c, 240, 0, 798, 0, ["#ff6434", "#ff5a24", "#e24a06", "#e84e0a"]); c.fillRect(170, -40, 700, 290); c.save(); c.translate(0, Y);
  c.fillStyle = grad(c, 0, -40, 0, 205, ["#4e0a02", "#7e1200", "#a81a00", "#b01c00"]); c.beginPath(); c.moveTo(315, -50); c.lineTo(661, -50); c.lineTo(722, 250); c.lineTo(246, 250); c.fill(); c.fillStyle = grad(c, 330, 0, 290, 90, ["#360600", "#7e1200", "#a81a00"]); c.beginPath(); c.moveTo(315, -50); c.lineTo(362, -50); c.lineTo(322, 110); c.lineTo(277, 120); c.fill(); poli(c, "#b42000", [366, -50, 408, -50, 408, 6, 390, 250, 318, 250]); poli(c, "#8a1400", [362, -50, 640, -50, 594.5, 5.7, 408, 5]);
  // a face da frente, à direita da porta, na sombra; depois da quina, um filete mais claro. As duas linhas seguem a inclinação do templo
  c.fillStyle = grad(c, 0, -40, 0, 205, ["#4a0c02", "#380a02", "#2e0802"]); c.beginPath(); c.moveTo(590, -50); c.lineTo(640, -50); c.lineTo(714, 250); c.lineTo(622, 250); c.lineTo(594.5, 5.7); c.fill(); poli(c, "#6e1404", [640, -50, 661, -50, 722, 250, 714, 250]);
  // figuras escavadas: a borda de cima fica na sombra, a de baixo pega luz. k é a inclinação da parede naquele ponto
  let escava = function (x, y, e, tipo, k, cores) { [[0.85, 0.85, cores[2]], [-0.45, -0.45, cores[0]], [0.3, 0.3, cores[1]]].forEach(function (p) { c.save(); c.translate(x + p[0], y + p[1]); c.transform(e * 0.9, 0, k * e, e, 0, 0); VERMELHO_DA_FIGURA = p[2]; figura(c, 0, tipo); c.restore(); }); VERMELHO_DA_FIGURA = null; };
  let clara = ["#2e0400", "#861600", "#f0602a"], verga = ["#2e0600", "#6a1002", "#a83410"], sombra = ["#0c0100", "#4a1004", "#a84a28"];
  [0, 2, 1, 6, 7, 5, 1, 3, 0, 2, 6].forEach(function (n, i) { escava(386 + i * 23.4, -9, 0.36, n, (i - 5) * 0.012, verga); escava(388 + i * 23, -36, 0.32, (n + 3) % 8, (i - 5) * 0.012, verga); }); c.fillStyle = "#4a0c02"; c.fillRect(372, -4, 252, 0.9); c.fillStyle = "#a83410"; c.fillRect(372, -3.1, 252, 0.5);
  [0, 2, 5, 1].forEach(function (n, i) { let y = 58 + i * 50, e = 0.5 + i * 0.05; escava(378.5 - (y - 40) * 0.115, y, e, n, -0.115, clara); escava(631 + (y - 40) * 0.185, y, e, n, 0.185, sombra); });
  poli(c, "#240800", [408, 5, 594.5, 5.7, 569.5, 39, 432, 39, 423, 250, 388, 250]); poli(c, "#120300", [432, 39, 569.5, 39, 580, 250, 421, 250]);
  c.save(); c.beginPath(); c.moveTo(432, 39); c.lineTo(569.5, 39); c.lineTo(580, 250); c.lineTo(421, 250); c.clip(); c.fillStyle = grad(c, 520, 0, 580, 0, ["rgba(94,16,2,0)", "rgba(94,16,2,0.5)"]); c.fillRect(420, 39, 170, 220); olhosNoFundo(c, t - 300);
  let abre = macio((t - 190) / 84) * 178; c.translate(-abre, 0); poli(c, "#2b2c2e", [410, 30, 575, 30, 584, 260, 410, 260]); forma(c, "#36383a", "M410 30H474Q520 110 524 260H410Z"); forma(c, "#303234", "M410 30H450Q494 120 498 260H410Z"); c.restore();
  poli(c, "#ff5c1e", [594.5, 5.7, 569.5, 39, 580, 250, 622, 250]); c.fillStyle = grad(c, 0, 5, 0, 205, ["#ff7a54", "#ff6428", "#ff5a08"]); c.beginPath(); c.moveTo(594.5, 5.7); c.lineTo(569.5, 39); c.lineTo(580, 250); c.lineTo(622.4, 250); c.fill(); c.restore();
  // os dois Anúbis guardam a entrada, de costas um para o outro. Mais perto, deslizam mais que a parede
  c.save(); c.translate(0, 47 * r - 12); estatuaDeAnubis(c, 1); estatuaDeAnubis(c, -1); c.restore();
  let y = (1 - macio((t - 40) / 150)) * 78; c.save(); c.translate(0, y); poli(c, "#ff9c78", [480, 188, 528.5, 188, 530, 250, 478, 250]); poli(c, "#e07a58", [480, 188, 528.5, 188, 528.6, 194, 479.8, 194]); c.fillStyle = grad(c, 450, 0, 560, 0, ["#e23a08", "#ff5a14", "#f04a0c", "#d83806"]); c.beginPath(); c.moveTo(446, 148); c.lineTo(474, 143); c.lineTo(531, 143); c.lineTo(562, 169); c.quadraticCurveTo(540, 189, 508, 190.5); c.quadraticCurveTo(470, 191, 446, 148); c.fill(); c.fillStyle = grad(c, 474, 0, 532, 0, ["#e8480c", "#ff6420", "#f0540e"]); c.beginPath(); c.moveTo(474, 160); c.lineTo(474.6, 131); c.lineTo(481, 124); c.lineTo(499, 123.4); c.lineTo(508, 127); c.lineTo(525, 125); c.lineTo(530.4, 131); c.lineTo(530.4, 158); c.quadraticCurveTo(503, 165, 474, 160); c.fill(); c.restore();
}
function olhosNoFundo(c, t) {            // pequenos, quadrados e distantes: três grupos, em três profundidades
  if (t < 0) return; [[503, 84, 3, 0, 1], [462, 100, 2, 34, 0.65], [543, 68, 1.5, 58, 0.45]].forEach(function (g, j) { c.fillStyle = "#fff"; [[-3.6, -1.6], [-1.6, -3.8], [1.4, -3.9], [3.7, -1.7], [-2, 0.3], [0.5, -1.4], [2.4, 1], [-7.4, -5.4], [7.8, -5], [-6.6, 2.8], [7, 3.2]].forEach(function (p, i) { let a = limite((t - g[3] - i * 5) / 10, 0, 1); if (!a || (t + i * 29 + j * 50) % 150 < 5) return; c.globalAlpha = a * g[4]; let s = g[2], b = i > 6 ? Math.sin(t * 0.04 + i * 2 + j) * 0.8 : 0; c.fillRect(g[0] + (p[0] + b) * s - s / 2, g[1] + (p[1] + b * 0.7) * s - s / 2, s, s); }); }); c.globalAlpha = 1;
}
// Vistas de baixo, todas as verticais da fachada fogem para um mesmo ponto, bem acima do quadro: é onde se encontram as laterais da porta e do templo.
const FUGA = { x: 498, y: -849, base: 60 };
function emFuga(d, lado) {                // leva um desenho plano para a perspectiva da fachada. lado: 1 à direita, -1 espelhado à esquerda
  let nome = lado + d; return caminhos[nome] || (caminhos[nome] = new Path2D(d.replace(/(-?[\d.]+) (-?[\d.]+)/g, function (m, x, y) { x = 615 + x / 4.737; y = y / 4.737 - 2; if (lado < 0) x = 2 * FUGA.x - 23 - x; return (FUGA.x + (x - FUGA.x) * (y - FUGA.y) / (FUGA.base - FUGA.y)).toFixed(2) + " " + y.toFixed(2); })));
}
function estatuaDeAnubis(c, lado) {
  c.fillStyle = "#651400"; c.fill(emFuga("M470 -140L500 -60L520 -160L560 -40L600 -20L650 10L690 66L828 88Q836 112 806 136L690 146Q668 156 684 196L780 214Q812 218 822 236L900 380L900 520L810 366L790 330L757 440L757 640L790 710L820 840L870 1400L516 1400L526 960L505 800L520 752L455 455L388 448Q376 330 378 220Q384 130 440 45Q452 0 470 -140ZM532 460L568 458L580 540L606 600L590 690L598 742L570 726L555 650Z", lado)); c.fillStyle = "#ff5a28"; c.fill(emFuga("M608 62L625 36L652 44Z", lado)); c.strokeStyle = "#651400"; c.lineWidth = 5.4; c.lineJoin = "round"; c.stroke(emFuga("M560 760L600 900M610 780Q680 800 640 880L540 960M560 850L660 930", lado));
}
function setaDeAvancar(ctx, x, y) { let c = rosa(), k = 0.56; ctx.save(); ctx.translate(x + Math.sin(tempo * 0.08) * 4, y); ctx.scale(k, k); ctx.strokeStyle = c; ctx.lineWidth = 9; ctx.lineCap = "butt"; ctx.lineJoin = "miter"; ctx.beginPath(); ctx.moveTo(-68, -16); ctx.lineTo(-68, 6); ctx.lineTo(-40, 6); ctx.lineTo(-40, -12); ctx.lineTo(-20, -12); ctx.moveTo(-32, 6); ctx.lineTo(-2, 6); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-6, -24); ctx.lineTo(48, 0); ctx.lineTo(-6, 24); ctx.closePath(); ctx.moveTo(18, 0); ctx.arc(12, 0, 6, 0, 7, true); ctx.fill("evenodd"); ctx.restore(); }

// ---- do quadrinho para o jogo: a página rola, o jogo aparece no retângulo, e as barras se abrem ----
function entrarNoJogo() { sortearDeNovo(); montarFase(0); mudarTela("jogo"); sustos = 0; inicioDoJogo = tempo; entrada = { t: 0 }; tocar("quadro"); }
function pintarEntrada(ctx) {
  let t = entrada.t, z = zoomDoQuadro(), H = QUADRO.cena * z, k = macio(t / 58), a = macio((t - 84) / 60), h = mistura(H, vista.h + 4, a), passo = (H + 60) * k; preto(ctx);
  ctx.save(); recorte(ctx, vista.w + 2, h);
  if (k < 1) { ctx.save(); ctx.translate(0, -passo); ctx.beginPath(); ctx.moveTo(-vista.w, -H); ctx.lineTo(vista.w, -H); ctx.lineTo(vista.w, H / 2 + 14); ctx.lineTo(-vista.w, H / 2 - 14); ctx.clip(); ctx.scale(z, z); cenas(ctx, TEMPOS.desce + t, vista.w / z < 700); ctx.restore(); }
  ctx.save(); ctx.beginPath(); let y = H / 2 + 60 - passo - (k < 1 ? 0 : 60 * 0); if (k < 1) { ctx.moveTo(-vista.w, y - 14); ctx.lineTo(vista.w, y + 14); ctx.lineTo(vista.w, vista.h); ctx.lineTo(-vista.w, vista.h); ctx.clip(); } pintarJogo(ctx, a < 1); ctx.restore(); ctx.restore();
}

// ======== 11b. A MURALHA ========  entre uma fase e outra, os dois atravessam uma parede enorme, no plano mais perto da câmera.
// Ela é mais larga que a tela: quando cobre tudo, a fase troca. Pelo vão no meio, dá para vê-los correndo lá dentro.
const TRAVESSIA = 240;                    // quadros, da parede entrando até ela sair
let travessia = null;
function medidasDaMuralha() { let inclina = vista.h * 0.2; return { inclina: inclina, w: vista.w + inclina * 2 + 60, fora: vista.w + inclina * 2 + 40 }; }
const RE = { cobre: 74, para: 104, vira: 124, fim: 196 };      // a volta pelo túnel: a parede cobre a tela, eles freiam lá dentro, giram e correm de novo para a fase
function darRe() {                        // conduz a primeira metade; a segunda é a travessia de sempre, mas para a mesma fase, que recomeça do zero
  let V = travessia; V.r++; if (V.r === 1) { V.cam = cam.x; V.y0 = herois[ativo].y - cam.y; tocar("quadro"); }
  if (V.r < RE.cobre) { F.D = Object.assign({}, F.D, { paredes: [] }); andar(herois[ativo], { lado: -1 }); herois[ativo].x = Math.max(herois[ativo].x, -380); F.D = faseEm(nFase); cam.x = V.cam - macio(V.r / RE.cobre) * 200; F.t++; F.aliens.forEach(moverAlien); F.aliens = F.aliens.filter(function (a) { return !a.fora; }); }
  if (V.r >= RE.fim) { V.re = false; V.para = nFase; V.t = TRAVESSIA / 2 - 1; }
}
function atravessar() {                   // conduz personagens e câmera, sem o jogador
  if (travessia.re) return darRe();
  let V = travessia, meio = TRAVESSIA / 2, corre = { lado: 1 }; V.t++; if (V.t === 1) { V.cam = cam.x; V.y0 = herois[0].y - cam.y; tocar("quadro"); }
  if (V.t < meio) { herois.forEach(function (h) { andar(h, corre); h.x = Math.min(h.x, F.D.dir + 330); }); cam.x = V.cam + macio(V.t / meio) * 220; F.t++; mecanismos(); F.aliens.forEach(moverAlien); F.aliens = F.aliens.filter(function (a) { return !a.fora; }); return; }
  if (V.t === meio) {
    if (V.para === undefined) { if (nFase === 0) novaCorrida = false; guardarJoias(); chegou = novaCorrida ? chegou : Math.max(nFase === 0 ? 1 : chegou, nFase + 1); guardar(); V.ultima = nFase === ULTIMA; if (V.ultima) { pagina.tempo = tempo - inicioDoJogo; mudarTela("fim"); return; } }
    montarFase(V.para === undefined ? nFase + 1 : V.para); V.cam = cam.x; V.lugar = { x1: -1e5, x2: 1e5, y: herois[0].y, dx: 0, dy: 0 }; V.fim = herois.map(function (h) { return h.x; });
    herois.forEach(function (h) { h.x = h.px = h.x - h.c.vel * (meio - 26); h.xpe = h.x; h.vx = h.c.vel; h.chao = V.lugar; });
  }
  if (estado === "saindo") {
    F.t++; F.aliens.forEach(moverAlien); let k = V.t - meio, paredes0 = F.D.paredes; F.D.paredes = []; F.apoios.push(V.lugar); herois.forEach(function (h, i) { let falta = V.fim[i] - h.x; andar(h, { lado: falta > h.vx * h.vx / (2 * h.c.freia) + 1 ? 1 : 0 }); }); F.apoios.pop(); F.D.paredes = paredes0; cam.x = V.cam - (1 - macio(k / (meio - 8))) * 220;
  }
  if (V.t >= TRAVESSIA) { travessia = null; if (estado === "saindo") { herois.forEach(function (h) { h.chao = apoioEm(h.x, h.y, 12); }); cam.vx = cam.vy = 0; mudarTela("jogo"); } }
}
function pintarMuralha(ctx) {
  let V = travessia, M = medidasDaMuralha(), cx = V.re ? -M.fora * (1 - macio(V.r / RE.cobre)) : M.fora * (1 - 2 * V.t / TRAVESSIA), H = vista.h, piso = limite(herois.length ? (V.y0 || 0) : 0, -H * 0.1, H * 0.36), W = M.w + M.inclina * 2, S = 1.6;
  let P = pintura("muralha" + Math.round(W) + "x" + Math.round(H) + "y" + Math.round(piso), W, H + 40, 4, function (c, w, h) {
    c.translate(0, -h / 2); let y = piso, q = M.inclina, f = function (p) { return p.map(function (v, i) { return i % 2 ? y + (v - 226) * S : (v - 312) * S; }); }; c.save(); c.beginPath(); c.moveTo(-w / 2, -h / 2); c.lineTo(w / 2, -h / 2); c.lineTo(w / 2 - q * 2, h / 2); c.lineTo(-w / 2 + q * 2, h / 2); c.clip(); c.fillStyle = "#572818"; c.fillRect(-w / 2, -h / 2, w, h);
    c.fillStyle = "rgba(52,16,4,0.22)"; c.fillRect(-w / 2, y - 101 * S, w / 2 - 110 * S, 110 * S); c.fillStyle = "rgba(40,12,2,0.06)"; c.fillRect(-w / 2, y - 190 * S, w, 34 * S); c.fillRect(-w / 2, y + 60 * S, w, 22 * S);
    poli(c, "#47190b", f([160, 125, 265, 132, 227, 226, 195, 235])); poli(c, "#421404", f([480, 125, 360, 132, 397, 226, 435, 235])); poli(c, "#331004", f([160, 125, 480, 125, 360, 132, 265, 132])); poli(c, "#4e1e0e", f([195, 235, 435, 235, 397, 226, 227, 226])); c.fillStyle = grad(c, 0, y - 94 * S, 0, y, ["#3a0500", "#4c0a02"]); c.beginPath(); f([265, 132, 360, 132, 397, 226, 227, 226]).forEach(function (v, i, a) { if (i % 2) c.lineTo(a[i - 1], v); }); c.fill(); c.restore();
  });
  ctx.drawImage(P.c, cx - P.c.width / 2, -P.c.height / 2);
  // o corredor lá dentro: os dois passam correndo, vistos só pelo vão
  let x = function (v) { return cx + (v - 312) * S; }, topo = piso - 94 * S, andam = V.re ? (V.r < RE.para ? mistura(vista.w * 0.5, -40, macio(V.r / RE.para)) : mistura(-40, -vista.w * 0.02, macio((V.r - RE.vira) / (RE.fim - RE.vira)))) : mistura(vista.w * 0.3, -vista.w * 0.34, V.t / TRAVESSIA), relogio = V.re ? "r" + V.r : V.t; ctx.save(); ctx.beginPath(); ctx.moveTo(x(265), topo); ctx.lineTo(x(360), topo); ctx.lineTo(x(397), piso); ctx.lineTo(x(227), piso); ctx.clip();
  [["p", 34], ["a", -30]].forEach(function (p) { let h = boneco("m" + p[0], p[0]); if (V.anda !== relogio) { if (V.re) correrDeRe(h, V.r); else correr(h, 0.95); } ctx.save(); ctx.translate(andam + p[1], piso - 5); if (p[0] === "p") desenharProfessor(ctx, h, PRETO); else desenharAjudante(ctx, h, PRETO); ctx.restore(); }); V.anda = relogio; ctx.restore();
  poli(ctx, "#0a0000", [x(262), topo - 2, x(363), topo - 2, x(366), topo + 10, x(259), topo + 10]); poli(ctx, "#0a0000", [x(226), piso - 7, x(398), piso - 7, x(400), piso + 3, x(224), piso + 3]);
}

// ======== 12. TELAS E CICLO ========
let itens = [], escolhido = 0;
function mudarTela(e) { estado = e; desde = tempo; escolhido = 0; }
function comCortina(meio) { if (cortina && !cortina.feito) return; cortina = { t: 0, meio: meio, feito: false }; }      // as barras pretas se fecham, a tela troca, e elas se abrem
let pagina = {};
function sortearDeNovo() { corrida = { semente: Math.floor(Math.random() * 1e9), joias: {} }; fasesProntas = {}; novaCorrida = true; }
function comecarFase(n) { comCortina(function () { travessia = entrada = null; montarFase(n); mudarTela("jogo"); if (n === 0) { sustos = 0; inicioDoJogo = tempo; } if (n > 0) novaCorrida = false; if (n > chegou) { chegou = n; guardar(); } tocar("abre"); }); }
function escalaDaTela() { return vista.w > vista.h * 1.1 ? { W: 1160, H: 540, z: Math.min(vista.w / 1160, vista.h / 560) } : { W: 720, H: 620, z: Math.min(vista.w / 690, vista.h / 700) }; }
function pintarInstrucoes(ctx) {
  let E = escalaDaTela(), larga = E.W > 1000; ctx.fillStyle = PRETO; ctx.fillRect(-vista.w / 2 - 1, -vista.h / 2 - 1, vista.w + 2, vista.h + 2); ctx.save(); ctx.scale(E.z, E.z);
  let bloco = function (cx, cy, w, q, nome, linhas, cor) { ctx.save(); ctx.beginPath(); ctx.moveTo(cx - w / 2 + 16, cy - 130); ctx.lineTo(cx + w / 2, cy - 130); ctx.lineTo(cx + w / 2 - 16, cy + 130); ctx.lineTo(cx - w / 2, cy + 130); ctx.closePath(); ctx.fillStyle = grad(ctx, cx - w / 2, cy + 130, cx + w / 2, cy - 130, cor); ctx.fill(); ctx.clip(); poli(ctx, PRETO, [cx - w, cy + 96, cx + w, cy + 96, cx + w, cy + 140, cx - w, cy + 140]); let h = boneco("i" + q, q); correr(h, 0.75); let k = q === "p" ? 2.7 : 2.35; ctx.translate(cx - w / 2 + (q === "p" ? 104 : 122), cy + 96); ctx.scale(k, k); if (q === "p") desenharProfessor(ctx, h, PRETO); else desenharAjudante(ctx, h, PRETO); ctx.restore(); escrever(ctx, nome, cx - w / 2 + 206, cy - 70, 30, "#2a0404", { onde: "left", forte: true }); linhas.forEach(function (l, i) { escrever(ctx, trocarTeclas(l), cx - w / 2 + 206, cy - 26 + i * 32, 16.5, "#2a0404", { onde: "left" }); }); };
  let A = ["{lados}: ANDA", "{acao}: PULA", "RÁPIDO E LEVE"], B = ["{lados}: ANDA", "{acao}: ARMADILHA", "PESADO: NÃO PULA"]; if (larga) { bloco(-284, -112, 548, "p", "O PROFESSOR", A, ["#ffcc2c", "#ee6a1c"]); bloco(284, -112, 548, "a", "O AJUDANTE", B, ["#f08a1e", "#c8261a"]); } else { bloco(0, -196, 640, "p", "O PROFESSOR", A, ["#ffcc2c", "#ee6a1c"]); bloco(0, 80, 640, "a", "O AJUDANTE", B, ["#f08a1e", "#c8261a"]); }
  let y = larga ? 74 : 256; ["{troca}: TROCA DE PERSONAGEM", "{cima} E {baixo}: ESCADAS E ELEVADOR", "PARADO DIANTE DO PRETO, VOCÊ SOME", "TUDO O QUE É ROSA SE USA. OS DOIS PRECISAM SAIR"].forEach(function (l, i) { escreverEm(ctx, trocarTeclas(l), 0, y + i * (larga ? 40 : 27), larga ? 20 : 15, i === 3 ? "#f4b4cc" : "#ffcf7a", E.W * 0.92); }); if (!dedo || !larga) setaDeAvancar(ctx, larga ? 500 : 0, larga ? 236 : 372); ctx.restore();
}
function pintarFim(ctx) {
  let t = tempo - desde, z = zoomDoQuadro(), s = Math.round((pagina.tempo || 0) / 60); preto(ctx); ctx.save(); ctx.scale(z, z); recorte(ctx, vista.w / z, QUADRO.titulo); ctx.translate(-399, -102); colagem(ctx, 0); escrever(ctx, "A TUMBA CONTINUA...", 401, 80, 17, MARROM); escrever(ctx, "O CHÃO TREME. HÁ MAIS PORTAS LÁ EMBAIXO.", 401, 99, 9.5, MARROM); mascara(ctx, macio(t / 50), 0); mascara(ctx, 1, 0); ctx.fillStyle = PRETO; ctx.fillRect(-60, 172, 920, 60);
  [["p", 432], ["a", 362]].forEach(function (p) { let h = boneco("i" + p[0], p[0]); correr(h, 0.7); ctx.save(); ctx.translate(p[1], 172); ctx.scale(0.95, 0.95); if (p[0] === "p") desenharProfessor(ctx, h, PRETO); else desenharAjudante(ctx, h, PRETO); ctx.restore(); });
  escrever(ctx, Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2) + "  -  " + sustos + (sustos === 1 ? " SUSTO" : " SUSTOS") + "  -  " + totalDeJoias() + (totalDeJoias() === 1 ? " JOIA" : " JOIAS"), 399, 194, 12, "#ffcf7a"); ctx.restore(); moldar(ctx, z, QUADRO.titulo);
}
function boneco(nome, q) { let h = bonecos[nome] || (bonecos[nome] = novoHeroi(q, 0, 0)); h.chao = h; return h; }
function correrDeRe(h, r) {               // dentro do túnel: corre para a esquerda, crava o pé, gira e sai para a direita
  if (r < RE.cobre + 14) { correr(h, 0.95, -1); return; } if (r < RE.para) { h.vx = -h.c.vel * (1 - (r - RE.cobre - 14) / (RE.para - RE.cobre - 14)); h.dir = -1; if (!h.freio) { h.freio = -1; h.mescla = 5; h.perna = 0; } posar(h); return; }
  if (r < RE.vira) { if (h.freio) { h.freio = 0; h.apoioX = h.x + h.pe[0].x; h.mescla = 4; tocar("baque"); } h.vx = 0; h.dir = 1; h.pivo = Math.max(1, Math.round(h.c.giro * (1 - (r - RE.para) / (RE.vira - RE.para)))); posar(h); return; } h.pivo = h.freio = 0; correr(h, 0.95);
}
function correr(h, v, lado) { h.vx = h.c.vel * v; h.px = h.x; h.dir = lado || 1; let P = passada(h); h.fase = (h.fase + h.vx / (2 * P.L / P.apoio)) % 1; h.vx *= h.dir; h.barra = -5 + Math.sin(tempo * 0.25); h.sobe = Math.sin(h.fase * 12.5) * 1.5; h.lanterna = Math.sin(tempo * 0.1) * 0.3; posar(h); }      // corre parado no lugar, para as telas
function trocarTeclas(t) { let T = dedo ? { lados: "DIRECIONAL", acao: "BOTÃO AÇÃO", troca: "BOTÃO TROCA", cima: "PARA CIMA", baixo: "PARA BAIXO" } : { lados: "A D", acao: "ESPAÇO", troca: "Q", cima: "W", baixo: "S" }; return t.replace(/\{(\w+)\}/g, function (m, k) { return T[k]; }); }
// ---- a chave pega salta para o inventário: agacha, sobe numa curva passando na frente de tudo, e cai no lugar dela ----
const VOO = { junta: 9, voa: 40, fim: 66 };      // quadros: até quando toma impulso, quanto dura a curva, e quando termina o quique da chegada
function chavesNoAr(ctx) {
  F.chaves.forEach(function (c) {
    if (!c.pega || c.pega > VOO.fim || !c.vaga) return; let t = c.pega, A = c.sai || (c.sai = { x: c.x - cam.x, y: c.y - 32 - cam.y }), B = c.vaga, lado = A.x > B.x ? 1 : -1, x, y, k, giro = 0, sx = 1, sy = 1;
    if (t <= VOO.junta) { let q = Math.sin(t / VOO.junta * Math.PI * 0.5); x = A.x + lado * 5 * q; y = A.y + 11 * q; k = 1.05; giro = lado * 0.3 * q; sx = 1 + 0.22 * q; sy = 1 - 0.26 * q; }      // impulso para baixo, achatada
    else if (t <= VOO.junta + VOO.voa) {
      let q = (t - VOO.junta) / VOO.voa, e = mistura(q, macio(q), 0.75), r = 1 - e, a = r * r * r, b = 3 * r * r * e, d = 3 * r * e * e, f = e * e * e, teto = -vista.h / 2 - 14, x0 = A.x + lado * 5, y0 = A.y + 11;
      x = a * x0 + b * (x0 + lado * 70) + d * (B.x + (x0 - B.x) * 0.42) + f * B.x; y = a * y0 + b * Math.min(y0 - 150, mistura(y0, teto, 0.8)) + d * teto + f * B.y;
      k = mistura(1.05, 1.05 * B.z, e) + 0.55 * Math.sin(Math.PI * e); giro = lado * (0.3 * (1 - e) - Math.PI * 2 * e); sy = 1 + 0.2 * Math.sin(Math.PI * q); sx = 1 / sy;      // vem para perto de quem olha e volta, dando uma volta completa
      if (t >= VOO.junta + VOO.voa && !c.soou) { c.soou = true; tocar("guarda"); }
    } else { if (F.naMao < 1) return; let q = t - VOO.junta - VOO.voa, m = Math.cos(q * 0.75) * Math.exp(-q * 0.2); x = B.x; y = B.y + 5 * m; k = 1.05 * B.z; sx = 1 + 0.3 * m; sy = 1 - 0.3 * m; }      // chega, amassa e quica
    ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(sx, sy); desenhoDeChave(ctx, 0, 0, k, rosa()); ctx.restore();
  });
}
function pintarPlacar(ctx) {              // discreto: quem está em jogo, as chaves, as armadilhas e a dica do lugar
  let z = limite(Math.min(vista.w / 800, vista.h / 480), 0.8, 1.2), x = -vista.w / 2 + 18, y = -vista.h / 2 + 18, h = herois[ativo]; ctx.save(); ctx.translate(x, y); ctx.scale(z, z);
  ["p", "a"].forEach(function (q, i) { let on = h.quem === q; ctx.fillStyle = on ? "rgba(0,0,0,0.92)" : "rgba(0,0,0,0.5)"; ctx.fillRect(i * 50, 0, 46, 46); icone(ctx, q, i * 50 + (q === "p" ? 23 : 27), q === "p" ? 41 : 42, q === "p" ? 0.62 : 0.46, on ? "#ffcf7a" : "#8a6a48"); if (on) { ctx.fillStyle = rosa(); ctx.fillRect(i * 50, 46, 46, 3); } });
  let u = 112, voando = F.chaves.filter(function (c) { return c.pega && c.pega <= VOO.fim; }), guardadas = Math.max(0, F.naMao - voando.length); for (let i = 0; i < guardadas; i++) { chave(ctx, { x: u + 10, y: 53, pega: 0 }); u += 28; } voando.forEach(function (c) { c.vaga = { x: x + (u + 10) * z, y: y + 21 * z, z: z }; u += 28; }); if (h.quem === "a") for (let i = 0; i < ARMADILHAS; i++) { let livre = i < ARMADILHAS - F.armadilhas.length; ctx.fillStyle = "rgba(0,0,0,0.8)"; ctx.fillRect(u, 12, 24, 22); poli(ctx, livre ? "#ffcf7a" : "#5a4430", [u + 4, 29, u + 20, 29, u + 16, 24, u + 8, 24]); bola(ctx, u + 12, 20, 2.6, livre ? rosa() : "#5a4430"); u += 28; } F.joias.forEach(function (j) { let k = j.pega ? 0.62 + 0.5 * Math.max(0, 1 - j.pega / 18) : 0.62; if (j.pega) desenhoDeJoia(ctx, u + 12, 24, k, j.cor, j.pega < 20); else { ctx.save(); ctx.translate(u + 12, 24); ctx.scale(k, k); poli(ctx, "rgba(0,0,0,0.55)", [-13, -4, -7, -12, 7, -12, 13, -4, 0, 14]); ctx.restore(); } u += 26; }); ctx.restore();
  let D = F.D.dicas.filter(function (d) { return h.x >= d[0] && h.x <= d[1] && (!d[2] || d[2] === h.quem); })[0], texto = D && !h.pego ? trocarTeclas(D[3]) : ""; if (texto && (dica.texto === texto || dica.a <= 0.02)) { dica.texto = texto; dica.a = Math.min(1, dica.a + 0.06); } else dica.a = Math.max(0, dica.a - 0.08);
  if (dica.a > 0.02) { let alto = vista.w < vista.h ? 17 : limite(vista.w / 52, 11, 15), cabe = vista.w * 0.94 - 44, L = [dica.texto], yy = -vista.h / 2 + 96 * z + (vista.w < vista.h ? 16 : 0);      // sempre em cima: embaixo fica o nome da fase
    if (larguraDe(dica.texto, alto) > cabe) { let p = dica.texto.split(" "), n = 1; while (n < p.length - 1 && p.slice(0, n).join(" ").length < dica.texto.length / 2) n++; L = [p.slice(0, n).join(" "), p.slice(n).join(" ")]; }      // não coube: duas linhas
    let w = Math.min(cabe, Math.max.apply(null, L.map(function (l) { return larguraDe(l, alto); }))) + 44, b = yy + 17 + (L.length - 1) * alto * 1.5;
    ctx.globalAlpha = dica.a; poli(ctx, "rgba(0,0,0,0.88)", [-w / 2 + 8, yy - 17, w / 2, yy - 17, w / 2 - 8, b, -w / 2, b]); L.forEach(function (l, i) { escreverEm(ctx, l, 0, yy + alto / 2 + i * alto * 1.5, alto, "#ffcf7a", w - 36); }); ctx.globalAlpha = 1; }
}
function pintarJogo(ctx, semPlacar) {
  let v = opcoes.fundo === "vazio"; if (!v) { if (F.D.lugar === "dentro") fundoDentro(ctx); else fundoFora(ctx); } ctx.save(); ctx.translate(-cam.x, -cam.y); pintarFase(ctx); F.armadilhas.forEach(function (a) { armadilha(ctx, a); });
  if (v) { ctx.shadowColor = "#ffcf7a"; ctx.shadowBlur = 5; } F.aliens.forEach(function (a) { desenharAlien(ctx, a, PRETO); }); herois.forEach(function (h) { if (h.ankh > 0 && !h.pego) auraDoAnkh(ctx, h); }); desenharHeroi(ctx, herois[1 - ativo]); desenharHeroi(ctx, herois[ativo]); ctx.shadowBlur = 0; ctx.shadowColor = "transparent";
  faiscas.forEach(function (f) { ctx.globalAlpha = 0.7 * (1 - f.t / f.vida); bola(ctx, f.x, f.y, f.r * (1 + f.t / f.vida), F.D.lugar === "dentro" ? "#d8a868" : "#e8b080"); }); ctx.globalAlpha = 1;
  let q = tempo - trocaEm, h = herois[ativo]; if (q < 60) { let k = macio(q / 16), y = h.y - (h.quem === "p" ? 74 : 84) - 6 * Math.abs(Math.sin(q * 0.12)); ctx.globalAlpha = q > 44 ? (60 - q) / 16 : 1; poli(ctx, rosa(), [h.x - 9 * k, y - 12, h.x + 9 * k, y - 12, h.x, y]); ctx.globalAlpha = 1; } ctx.restore();
  planoDaFrente(ctx); if (semPlacar || travessia) return; pintarPlacar(ctx); nomeDaFase(ctx, tempo - desde); chavesNoAr(ctx);
}
function nomeDaFase(ctx, t) {             // uma tarja preta que nasce na beira esquerda da tela, fica um pouco e some
  let a = Math.min(limite((t - 6) / 20, 0, 1), limite((400 - t) / 60, 0, 1)); if (a <= 0) return; let alto = limite(vista.w / 52, 11, 15) * 1.25, x = -vista.w / 2, titulo = (nFase + 1) + ". " + F.D.nome, w = larguraDe(titulo, alto) + 52, y = vista.h / 2 - (dedo ? 190 / mundo.scale : 42); ctx.globalAlpha = a;
  poli(ctx, "rgba(0,0,0,0.88)", [x - 2, y - 19, x + w, y - 19, x + w - 9, y + 19, x - 2, y + 19]); escrever(ctx, titulo, x + 24, y + alto / 2, alto, "#ffcf7a", { onde: "left" });
  let D = diarioDe(nFase), m = alto * 0.7, L = [D], cabe = vista.w - 70; if (larguraDe(D, m) > cabe) { let p = D.split(" "), n = Math.ceil(p.length / 2); L = [p.slice(0, n).join(" "), p.slice(n).join(" ")]; } L.forEach(function (l, i) { let yy = y - 34 - (L.length - 1 - i) * m * 1.75, lw = larguraDe(l, m) + 44; poli(ctx, "rgba(0,0,0,0.78)", [x - 2, yy - m * 0.95, x + lw, yy - m * 0.95, x + lw - 6, yy + m * 0.95, x - 2, yy + m * 0.95]); escrever(ctx, l, x + 24, yy + m / 2, m, "#e8a87a", { onde: "left" }); }); ctx.globalAlpha = 1;      // uma linha do diário do professor
}
function medirVista() { let s = mundo.scale, l = palco.left / s, r = palco.right / s, t = palco.top / s, b = palco.bottom / s; vista = { l: l, r: r, t: t, b: b, cx: (l + r) / 2, cy: (t + b) / 2, w: r - l, h: b - t }; }
let tela = newAstrObj(); tela.autosize = false; tela.width = tela.height = 2;
tela.draw = function (ctx) {
  if (!palco) return; medirVista(); ctx.save(); ctx.translate(vista.cx, vista.cy); ctx.beginPath(); ctx.rect(-vista.w / 2 - 1, -vista.h / 2 - 1, vista.w + 2, vista.h + 2); ctx.clip();
  if (entrada) pintarEntrada(ctx); else if (estado === "titulo") pintarTitulo(ctx); else if (estado === "instrucoes") pintarInstrucoes(ctx); else if (estado === "quadrinhos") pintarQuadrinhos(ctx); else if (estado === "fim") pintarFim(ctx); else pintarJogo(ctx);
  if (travessia) pintarMuralha(ctx);
  if (cortina) {                          // duas barras pretas: fecham, abrem até o retângulo e, daí, até a tela toda
    let t = cortina.t, m = vista.h / 2 + 2, r = QUADRO.cena * zoomDoQuadro() / 2, a = !cortina.feito ? m * (1 - macio(t / 26)) : estado !== "jogo" ? m * macio(t / 30) : t < 36 ? r * macio(t / 26) : mistura(r, m, macio((t - 36) / 36)); ctx.fillStyle = PRETO; ctx.fillRect(-vista.w / 2 - 2, -m, vista.w + 4, m - a); ctx.fillRect(-vista.w / 2 - 2, a, vista.w + 4, m - a);
  } ctx.restore();
};
mundo.addChild(tela);

// ---- controles: A D andam, W S são das escadas e do elevador, espaço é a única ação de cada um, Q troca ----
let comandos = { lado: 0, cima: false, baixo: false }, acaoAgora = false, antes = {};
function confirmar() { if (cortina) return; if (estado === "titulo") { if (tempo - desde < 124) { desde = tempo - 150; return; } let n = itens[escolhido] && itens[escolhido].n; tocar("troca"); if (n === "INSTRUÇÕES") mudarTela("instrucoes"); else if (n === "CONTINUAR") comecarFase(chegou); else { mudarTela("quadrinhos"); } } else if (estado === "instrucoes") mudarTela("titulo"); else if (estado === "quadrinhos") avancarQuadro(); else if (estado === "fim" && tempo - desde > 80) comecarFase(ULTIMA + 1); }
function acao() { if (estado === "jogo") acaoAgora = true; else confirmar(); }
function apertou() { if (estado === "titulo" && tempo - desde > 124) { let y = mundo.mouseY - vista.cy, i = itens.findIndex(function (o) { return Math.abs(y - o.y + 10) < o.h; }); if (i < 0) return; escolhido = i; } if (estado !== "jogo") confirmar(); }
mundo.keyAction("w", null, "sobe"); mundo.keyAction("a", null, "esquerda"); mundo.keyAction("s", null, "desce"); mundo.keyAction("d", null, "direita"); mundo.keyAction("space", acao, "ação"); mundo.keyAction("q", trocar, "troca");
if (!noCanvas) ["up", "down", "left", "right"].forEach(function (k) { mundo.keyAction(k, null, ""); });      // na página, as setas também servem
function lerComandos() {
  let k = mundo.keyMatrix, c = !!(k.w || k.up), b = !!(k.s || k.down); comandos = { lado: (k.d || k.right ? 1 : 0) - (k.a || k.left ? 1 : 0), cima: c, baixo: b, apertouCima: c && !antes.c, apertouBaixo: b && !antes.b, acao: acaoAgora, segura: !!k.space }; antes = { c: c, b: b }; acaoAgora = false;
}
function jogar() {
  F.t++; mecanismos(); let nada = { lado: 0 }; herois.forEach(function (h, i) { if (h.renasce) h.renasce--; let k = i === ativo && estado === "jogo" && !(entrada && entrada.t < 100) ? comandos : nada; if (h.espera) { h.espera = teclasPresas() === h.presas ? h.espera - 1 : 0; if (h.espera && k === comandos) k = { lado: 0, acao: comandos.acao }; } andar(h, k); h.x = limite(h.x, F.D.esq + 40, F.D.dir + 60); if ((h.chao || h.escada) && !h.pego) F.D.volta.forEach(function (v) { if (Math.abs(h.x - v[0]) < 60 && Math.abs(h.y - v[1]) < 12 && h.volta !== v) { h.volta = v; let L = h.vistas || (h.vistas = [[F.D.inicio[0], F.D.inicio[2]]]); if (L.indexOf(v) < 0) L.push(v); } }); });
  F.armadilhas.forEach(function (a) { a.t++; }); F.aliens.forEach(moverAlien); F.aliens = F.aliens.filter(function (a) { return !a.fora; }); herois.forEach(function (h) { if (h.ankh > 0) h.ankh--; });
  let h = herois[ativo], perigo = h.oculto && F.aliens.some(function (a) { return a.modo !== "preso" && a.modo !== "po" && Math.abs(a.x - h.x) < 170 && Math.abs(a.y - h.y) < 80; }); if (perigo && (F.t % 44 === 0 || F.t % 44 === 11)) tocar("coracao");
  if (estado === "jogo" && herois.every(function (h) { return !h.pego && h.x > F.D.dir - 60 && Math.abs(h.y - F.D.saida[1]) < 20; })) { mudarTela("saindo"); travessia = { t: 0 }; tocar("passou"); }
  if (estado === "jogo" && !h.pego && h.chao && h.x < F.D.esq + 54 && comandos.lado < 0 && Math.abs(h.y - F.D.inicio[2]) < 12) { mudarTela("saindo"); travessia = { t: 0, re: true, r: 0 }; tocar("quadro"); }      // de volta ao túnel de entrada
  moverCamera();
}
mundo.onEnterFrame = function () {
  if (!palco) return; tempo++; if (!noCanvas) { let s = Math.max(0.3, Math.min(palco.height / VISTA, palco.width / 560)); if (Math.abs(s - mundo.scale) > 0.001) mundo.scale = s; } lerComandos();
  if (travessia) atravessar(); else if (estado === "jogo") jogar(); else if (estado === "titulo") { let n = itens.length || 1; if (comandos.apertouCima) escolhido = (escolhido + n - 1) % n; if (comandos.apertouBaixo) escolhido = (escolhido + 1) % n; if (palco.mouseInside && !dedo) { let y = mundo.mouseY - vista.cy; if (y !== antes.y) { itens.forEach(function (o, i) { if (Math.abs(y - o.y + 10) < o.h) escolhido = i; }); } antes.y = y; } }
  conduzir(); arrastarPedra(); rodarMaquinas(); herois.forEach(cantarPneu);
  if (cortina) { cortina.t++; if (!cortina.feito && cortina.t > 28) { cortina.feito = true; cortina.t = 0; cortina.meio(); } else if (cortina.feito && cortina.t > 72) cortina = null; }
  if (entrada) { entrada.t++; if (entrada.t === 144) desde = tempo; if (entrada.t > 144) entrada = null; }
  faiscas = faiscas.filter(function (f) { f.x += f.vx; f.y += f.vy; f.vx *= 0.93; f.vy *= 0.95; return ++f.t < f.vida; }); agenda = agenda.filter(function (n) { if (tempo < n.em) return true; palco.playSound(n.som); return false; });
};
palco = createAstrStage(mundo, "center center"); mundo.scale = Math.max(0.3, Math.min(palco.height / VISTA, palco.width / 560)); palco.onMousePress = apertou;

// ---- opções: no Canvas Infinito, uma janela aberta por um botão; numa página, um quadro no canto ----
function montarOpcoes(lugar) {
  let lista = function (nome, titulo, pares) { return '<label style="display:grid;gap:4px"><span>' + titulo + '</span><select name="' + nome + '" style="font:inherit;padding:5px 4px;width:100%">' + pares.map(function (p) { return '<option value="' + p[0] + '">' + p[1] + "</option>"; }).join("") + "</select></label>"; };
  lugar.innerHTML = '<div style="padding:10px 14px;font:14px/1.3 system-ui,sans-serif;display:grid;gap:9px"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" name="som" style="width:18px;height:18px;margin:0">Sons</label><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" name="musica" style="width:18px;height:18px;margin:0">Música</label>' + lista("audio", "Placa de som", [["sb", "Sound Blaster"], ["adlib", "AdLib"], ["pc", "PC Speaker"]]) + lista("fundo", "Fundo", [["cor", "Completo"], ["vazio", "Transparente"]]) + lista("ir", "Ir para a fase", [["", "Escolha"], ["r", "Recomeçar esta fase"], ["s", "Sortear outras fases"]].concat(Array.from({ length: Math.max(NOMES.length, chegou + 2) }, function (_, i) { return [i + 1, (i + 1) + ". " + nomeDe(i)]; }))) + "</div>";
  lugar.querySelectorAll("[name]").forEach(function (c) {
    if (c.type === "checkbox") c.checked = opcoes[c.name]; else c.value = c.name === "ir" ? "" : opcoes[c.name];
    c.addEventListener("change", function () { if (c.name === "ir") { let v = c.value; c.value = ""; if (v === "s") { corrida = { semente: Math.floor(Math.random() * 1e9), joias: {} }; fasesProntas = {}; guardar(); comecarFase(nFase < 2 ? 2 : nFase); } else if (v === "r") comecarFase(nFase); else if (v) comecarFase(v - 1); } else { opcoes[c.name] = c.type === "checkbox" ? c.checked : c.value; guardar(); } c.blur(); });      // o blur devolve o teclado ao jogo
  });
}
["pointerdown", "keydown", "touchend"].forEach(function (t) { window.addEventListener(t, acordarMusica, true); }); document.addEventListener("visibilitychange", calarMusica);
let encerrarPalco = palco.remove, encerrar = function () { encerrarPalco(); ["pointerdown", "keydown", "touchend"].forEach(function (t) { window.removeEventListener(t, acordarMusica, true); }); document.removeEventListener("visibilitychange", calarMusica); if (orquestra) orquestra.AC.close(); orquestra = null; };
if (noCanvas && window.widget && !window.widget._astrVazia) {
  let v = document.getElementById("viewport"), botao = document.createElement("button"); if (exist("Opções")) remove("Opções"); window.appopcoesdojogo = function (id) { montarOpcoes(document.getElementById(id)); };
  botao.type = "button"; botao.textContent = "Opções"; botao.style.cssText = "position:absolute;top:12px;right:12px;z-index:1;padding:9px 16px;font:600 13px system-ui,sans-serif;background:var(--win-bg,#fff);color:var(--text,#1c1c22);border:1px solid var(--win-border,#c9cbd6);border-radius:8px;cursor:pointer";
  ["pointerdown", "mousedown", "touchstart"].forEach(function (t) { botao.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });      // o clique é do botão, não do Canvas
  botao.addEventListener("click", function () { botao.blur(); if (exist("Opções")) { remove("Opções"); return; } run("Opções", "appopcoesdojogo", {}, 250, 345); widget("Opções", 250, 345, v.clientWidth - 262, 58); });
  palco._el.appendChild(botao); palco.remove = function () { encerrar(); botao.remove(); if (exist("Opções")) remove("Opções"); };
} else {
  let q = document.createElement("details"); q.style.cssText = "position:" + (palco._el === document.body ? "fixed" : "absolute") + ";top:10px;right:10px;z-index:2;background:#120604;color:#ffcf7a;border:1px solid #6b3410;color-scheme:dark;max-width:260px";
  q.innerHTML = '<summary style="padding:8px 14px;font:14px system-ui,sans-serif;cursor:pointer">Opções</summary><div></div>'; q.firstChild.addEventListener("click", function () { let s = this; setTimeout(function () { s.blur(); }, 0); });
  montarOpcoes(q.lastChild); palco._el.appendChild(q); palco.remove = function () { encerrar(); q.remove(); };
}

// ======== 13. FONTES ========  TF2 Secondary (textos) e TF2 Build (títulos), da Valve, reduzidas às letras do português. Ficam no fim por serem longas
(function () {
  if (!window.FontFace) return;
  letra("TF2 Secondary", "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");
  letra("TF2 Build", "d09GMgABAAAAACNEABAAAAAAVUgAACLoAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAG5NuBmAWi2AAgggIAgmCcwrnFNxOEpQYATYCJAODMguBXAAEIAWBMAcgDAQbEE5HRM+mxuzc3aoqYENJEUUNoJxY8f//f0KCHEMSgl7QrvbX/RTuzgvCDnZ0uC/yTyen7u58705ccWIHqePqWGp3GSQjHkFCrvgQxFm5M0faFoSTHRDETl5LOVbs3On5Le6ZXPA7pqdoueVD8Q/3d5I73gQg21bbVlAABQmIL59A3PJUus7oPtIFIykw+mgKeIBHW1Kw/Pc86HdeHsmlzHQjJJmFoHJaPSSwHSKF7ACtFhDxmcr6kEED8zzYhPb8UCs86bQMOndIv0hQHmFVEGFLnW+2UQMoCq2HQCosjaGGgoKMkGWaCj/8EPYO0DY7QpgiiNUIVmAWJkbSghKKUQv7FlbtXxdmvBG1cpUIi+5fxKPGQimUA9zDq6+pDpUR31At//0BNpeLkc9OrrqH/UO3Zc5IxhT+JdOp4II2Y/pfZ4qFOt7xUsHOa3zHl0pLoU9LodJSqFRaCoWWlkKfcj4K9TrOlu2E/H/wHzRdqCtCrSIout+cUJsR6ihNbl5SR6hNJsEPQ3Ekk1GUttAH59COS5CkISrQmA9k7IUR1/oD7nyfsAjMw7aNuW3AykYV7iADD1duhmw+Hn4IXIDa91LxORVLRYdx7TJWpwxNBmy2BVD//1srs/VT2xsA6gC5FXJeJSoywsaYX79TPdU1nbc1PYs9gVqECQC6uAMj7nmcPVaELqfGHZA/YVYdCnMsDLJlK9Edz/O/rJT21d+qM638pIx0WslhUAGmREHt79nwKyjkdu8Ock4jOaM9Q5iZCY2JkAgIE+Cm0DZl2A7a2iRz8jLAivz8fi1rSoy9bEz7yCLBLymhgug+h9s8YgQQooBPzBq/aA4OGmBhSGdOXnAj5lIbGlldj5MB9P8HJeZ41q1hiB3NEfG11LKHHCcPtKfl9ypbrVEPqsd1VG/oZ/unJtm0MaNM9fDaSrQWWW/b7ewbs23ODOdZN+R2Q6IRTitsINZx2Gff2+l3WweVRmZCZtlCrQzBGMbNkoQmDAIyizgmIJFKgmxLBZDY553ZsikJfEVWxMGSKmONa7hZ/vZIZUOLfiLxiFJ0mCDQJH+j8skQokfh0Tpq3uyvD/ZE+/YdQ0aU7hBx8wXhkcnWkPgvJCKrbyyS6qiWlhaHgEF8+wpwXjzT+TGUL+4dHbteNdcDnymEsVZQOEbZ01R5VfzVzKLAa9TqatqC+yON2SZs7rBF/fK1GM3GGWGaBHXUPaO+FbK5joNRbIe1BV+gHcZR09A2VDFWkPeYSKZcy7SylEeUk1RhM6gvgUWWsEnTlKqun+hFQWFLsSm3xzC+U2v2qy9UhW1N35jdSjGiZt3GttmabQfjc8JZSuYEDTa2iSyH1WN1c7+lhwWCa0BNqVuaebyRK1Tqwh8fyryiVTXQ1ovcdqyP1zSNWJOLpvio3ab1NchAL5UOHVycbM+jpzVzfg2zuvK9KQo/CWQvJLamKfJhkEUFZkadXPNxEuPU61xRNzzuE2hksk661hArcCPBe3mF+QT/nXucfWUeh6i5ZT6CrG2mVnZoomKsbVcO70bZhIzcQlXGnRxYMdWrbRXioMr7znmue7cq7JjfvJNNtqqHdUvK9ZObGFUPx3zli59oY6a/heVoYTXHBaq53LyUGtSNr7dC6rGSijK/WgbZwisHU8Kbe3ufy6lP7wpa+EbEdKQ6GM0vrPBVdisbqAE+qYftxAxrNreVGk/qVJpj7rtoi9nDpUVZGwkvUt+4OwIkdVF7YGwANJtszuyl+qX/i3alD+XgYnGijpCOmyB5XyyBAWgtD9DBASjYnLbpiDfz2/RYr5nCcvKFufCl0OWd7Ijpuj52fU/FAR0WvlT7lZYoeEl3mQ9KKO+0RIC6+5XclCSnhjuhajAkrmiADpjZYJsxuaGrQZXqG/Miyk/Ej4qyAS67+IFXcnkhvVCxL08u0F0u2wfywgv/wghRqyCKvDguCRlkBNzEq4uJgSNJToYm38dfcJyUA0dJIZ6jZVjesYyVyhnnXx+VS9CITUrzxiHRtVk0F9lQT2ydONofdaiGch9g3kh489h0J5fbeYPbPbD/8YTLXv8h9v0GelibhhCIPeMD6t9fCWo9VM8/pd/wXh/aEfVf/H8CrJ1YAARAM2sgekCchP6jIv5MAGHnL+LoxNwkQsNUOD+ZSHIJKSSWclgp8lUr06gC1IGaIOB0C+YDh0Ch2jB4yJG8CTQSi8KLjiGGlsyLo+LpdEx69vTA5WnMxGfWZdFnNQw3Yx6OTTkxl9OcWYbn1txd2IINQAKiAqEDYzx2BwQbFBcMH5wwJIjZkaRQ5EKHgYSFDjlYNjw8AiIiMhKKvFsp6KiYaNjouBj4oUnIwiIWOw4pLjkeZehTMwtoCemJGCUeJsxMUlYydnJOCm5K3umKn1GdRpBWmE407MUZDJKM0kyyMmeRD1dFepsyuyqHOqfm9KVN585Tl5c+b0M+xuHXlNbPnL+lwAeB1iGypcHawznCOyO4IrpJu5oMiwKPioiGHOqoVAx0MWNhYgNxwKELpeRh4+MS4Es4jAgpxMQkpKTkZJTk1NMFLbkyFT01Iw1z2LKS6djpORm4ZczEG878pBZBVmE2UXZxDolzl7ikuWV55HkVw0+Z2K9KdwI4XsBATgR2cog4lXtQp4M5E9zZEM4hd3dRzod2IYyLcbsUj8tDryu5w+dq8SfAmiDbMMSe28IciXAmypUYoMSHCWBuSYKSAicNSQY6zMJyUw5e8ikgUkSmhBqW0bmhgkmVOzWeUh82eHNdky8t/rQF0hFMV+h0TzgS/QxEMhTNSGw4Fo/YRCJTycykyjwL6eFSJltWslnLZSOfrUJ2ivY7kQM1R1pO9JwZwwsz11xZubHLPQ9Ontzhi5er3vx8BPkK8xP5r1dWCqqlYxZGNL/+dxuI0qQqUqpSPc211NYI463wiLiUrKqWjrG5la2r1x8gWvzEcrXU10L7TPCgZCkbWPZnigGDDw0I/gTBZ/hBmU5d2rVpcVi9Ogxza0sTA9Psd0IDAY3cCmiHfsbEdCTFsQbcSNDOMdS8Af9Uca+ur0K8D1cR7BU65d9wqadHq4gjRL91IsZ5pfJIEQc0n5Q6wiCqNPQmhvESvXRfXKIBN9OF6NJKXpdZXoYXURg4bKv3HzSMpB1nzhyyZC5ZRcO4xgpSPe4wfCdb9LvbZI7qdB9VWWfSncg6l5F2jjNE6OVB57MHm4k5W2vxlWZ7so2Yg523DlrsoHR/6HatneE7dlxyhmTd6Mxcivnr2pQHTxsVeO0KCnZ3VepVrOvXQK+DyShraFrOnIY7q7hH9az1jrAnFvT02TDubW+1ReBOkfQG4h68KEjdhwBFkMTJkyIR3uByLBcaB5AgL6EwW6M3xQ3ROWYUUtbM6udjyTouuydFJh7Sg8P0UIs9QDMGSPYSnh5lWsgoAGDg4GBZdjHo98E+SEG+vyz06jnZOzL1UQ/qruZgf//o8E/Mw5nNLUO6yf3DZLjiwu8vFGwX4Z6cBhcXT+hvbVGbC0Ui49V4HTvZAkHNVrR5vrW8w5sSybkZnZ6r4mvNGpFEpuF7xPMo4KJohky1eAZE/IZB3d2sDP0vTn2rRcUE6labJBzc+tYUGvAXOxScciAvhC3QxBrfo68PYploIELNZOYVKELRfDCfkQFFU/hgdePRITIQNBQKRBhg9UFwWWlQ2QI0PDOWxwd5eSCv8MfgfuftRPQYXOiHl86c2TxltCK5dQtMSqAImdwCATORitJ+voAJgvfIjc2jpXBkC9BgviyIzi+IY5B5DCBDFrwon19zxkD6RuaR88C6ZsDmdW6rLvVwbnRh6+LtckJhG4VHEZ6qi0hfNgsNo312CZQUDjZ4Wob6RHN8ZAztQMdcpeEj09gW04blq1+1hNaLoYx1yQ0OSXo8RTSNNi9+gIbiMIlt68REK5jPLeCyQCaILrx+Q/qAW9NNSNHWXlOzAJHhQq1oJDot9QNugnn8AkE+KBHvSPJk355eVJArjKclCgUJidT4ZDCJw43NEWSnUhN5lAIIiIHlQ/OQRTMb51A1Z9amgMLJ1dMy1WfXp5N7xL59p1cn1ZvHlpYMDikdWjWmDmxQn+bIRGfHfdMcF7amqDVdDt7WAYLD7W2jxk2rNAr6tJEN1UbVeTG+pXdjxejUFuSzum0EEMWgsSh0BoVlDkFAah4oUpFCGxECWxB0nwMdpM7+xEA0e00o4qesjIwF7cOZ6iYT4z7v2nHdXlkrRrAuJYSeH3S/spdXlQbPXxYRE2kgL+/hbB7tlFaLrw4Rc60yVzIRnw1jVa8ChWuhvkTNFwuqfZzyBu7yLu7y0dVhVM8Pt0CKrqFqrgDrLicWoPJSMqlpuRh6OpjHBym0RBALWeC3TCIRe6xPd2M1qpN6KfESUdB0ejSiZGVCo2P9rFhcLUMbnHnL8dr6KMxpt63QobWprSzB8cBBQAYqC8PQQDQnjRcjoEnoA+c2JjQ7j8VkNxmkPBQDVNCOMIJJGtO59dKZIspiAlobV4wkDWHrwce0LJ88oX9apN08tLRpNHBuo1fAB9NY+dDJVAhcm6RUUdU3M3PcbN0MH/XQjGrR+Umg8OiFeI27dLzG9EVxXs25jZnbHV8+K1N9enEUKNwCO22/QekSDQHeOIOwKirQOi69imU2ta+dsR84tTKh2Tm9fFL/hGiZ6KZTKSDtnIKNGxnctDY2hrsZUW3UpB5aXV00rF4eHy6ULCo1qYFR8wo0cG6NocvwiPOGh5qAwv65uaUx9Ug+FBrt8OapFc2i4fn55WHNhtbGAdXF8hrvSB5V97dvfnhco6VzZAE1MDfUrt7cNjgomL2qE4/igNHCBe32I6Asgw/y8rmxLMaZL52t4/NWnk35M0ZueVF+GZa1YPn5GQ9/cfj1adcgkwmJnpy7hU/fu58kmzI58j77/eX89UjNK7uty9T2ICZ3QbP/LVfSjwK4dqa8l9z/89vTYxwzzY5X3i8mwXxRofftqY9pCnFwgZw2yluKAo3BBpmakV39nX34eqVS4Qht8hGaG9cgVSkDacNdtRim1uelHHIb48KTTU4yxyvr5pMeOJfTW9RycGQdYXpoFC5Vba/MVyOhYqp5vH+gULcCTUUHxKWVk7v1u6AHdL3lqMdT1EoIjxNWug+cE75x3gs/iDwqun0hVIhf/slymX2IdJiB16DMgsECuX1P1rKHzbUm6Y+m/YmRPYg0mJ9VclAI1zpJKx0lAKiuuDjwEElNSlJ9ZBzWWqmExHrhFCAGTVU01ZJiJMSvLSBCD0n9pfT0KGRjHaZo72tglKiUZh4fECjEVWComLDYnaX+HVphiNHR55dYemFyFdxVs+GI+l0p9W4jYfqbzInK+nIPnSvozWrZuCCdnBfo/v2HcmVQG6Bz2cEY1MEhdNMoYLB09Ot5eY0vumeRlYqwuZZKJdhcM0rXryNVwR46h7wdei9/W2XusZJ/BI/nmqBV7wXbh92J51m7xT0+xLWpbyI69xE60WqIg6q+vot/ksQvHjs28cr4Vaki/MneUgWlHyM//vuK4Aqbqy9XgGa1zOnIQFDEB1Vqj56jkZDsKG8Y7GG6D6ZOzmlEeSoNYt9ga6FyLR7iE18ESLUQjD7VQWeKyLKQhB1oJYJl9mz6pt1gXFUFt9duTZhgt8ztriod5Gzapieu2/Zxykvjuu2WhEK7tbje8oq+uHU7RFYXp917Z4ZXXQTD68DOpHYXDvWQS0aS5wFGhGddRsYh7+N+JzDm0Ej5YCOyryrPPgOfq5CxjQfgi7MUodkN5YoGdEBoZ2O9Md6YHX4UvlXe+VBZXxgdEicXYmIRFEx2ChIY1UrTESjO9KWC8Pv1C2eLQU3p1r7Lx+j5ypLi7nXOm6IEu6W47rLS3tgVW2HqCdvB2MpSbrfd0rc8dpv7jiSv2nCa1787ktqc2ZR659Qkj39p4R61qUn17mc8+VfeRxGZeLbSoYK9x8bPbpPZtlNxavzHG3heulRrNN2PxncsgHubQUOVgs2CsJPJTkF846ptdEQ2JkCKCcQlhZiZh2ZfPJyTOOE6nhvj7c315ZPo7pU+cVK2ZAIblXFPJSKlqIG1bC2kH5Yr1c93bTseurrdL8d0pzRbyy3I09GCQg7geHK9mUEkDj4bEYIg+wkT3QtVSfDicLlgVT/NO/64Hwb+klN7CP1Ia5EQos/Yjob4sjoVpS3DjhhJ41GAaVl+BBdIY/RWQrIKifHwePiecN9/VM9C/nfpccC6K0Dp9h7oBN7LOVg5Mg3F2ifHTurqyb3mA+atGx7yTI8OZdgwttrkglBp0o1S16RaPjs7TH8zwlORsGWCi1VXPKd68Ily5I4HmGt3It1U+n3d8WhFbYWZCK6yQWatpaxiHLY37irWmtL1DPe67nLzsQ9fqi/2X1X/VX6W37C5sHfqgYoc/fPPt90NZ+IVjbvd3CA3hWmnys1O1C/IiBTqi22X5jl8dGxFlKeXnKxuyT7lmzrM9hVDXVcOU0eXxXHVNVxpZznlv2Z7iqfRWtvCnGmypcK2uxeiesn+YadG9n+1MMGOicd1U8bOc+u8tDdcZXU3n87hdPufbhbqZuf46egKK+J1cAnlCbo4qpC6w/CYlR1ZTuPZ3mVxWKD/Qf6Ft7VvfRx2hX0z/3NcEuOFbNDBzXGRxb48eKgn/y9ZpuRhscwV1BAEz02FafAVAUNuOYz9I4+qwoveXk/TK72DgvsDjVYv/+sSRX0HioAyv2fFJ5cGsgJ2nvwQ6RIdHiHwyDasDOGZt5P3xMUm+Mdb7ve5zjNqAEhv7hdYhrjAJSYsLySJaSxgCYv6Q/2j5adSWD0EDayP+t4levUfc+Swll9KAZE7AqrIaNX3UnS0KL3d+omoABu+ZwDJrr7CgW0VwtDLhRcZF5MFJ0La8kll5oeV6cIl8wZKym6ViHvo7UZxjiH0umgvwKtRcA3HRfwRDY3u0UOrfX4Ug2cAx1103Opx+kiBtR0XEHVYRRIu4CMtLfER5yL1rGwoeq8IEZaWhMg3FALRg/A/uT8EY22Cnq6RjyUxivCGEEW0ujMsCk+0peJHU6QVMf6f1x8qwSZIEV15T8HIy9CMa6Qf/3+8ZwgQIhIuYs6rN2GI+CeIbqlxGeTmFhTSpJ8L63dnykNtB5kx/SeJ5soeWDP7R71pprt8djK5Qr9M9Uz11P/X81AFhFzyn6fkdq1gG4FttnGZOpmYKp2qk+AczXGvQMfuV9vrkB+yo4ibXZjiLtc4lXmEZLrTlCMTiPktwJI6boWgw+BBWpCLy8dMuL6KjLcDQuVSzYbAQIeLfkuMMGu+/Q6zvZokqx0yWTrb7WMonjnSEUkqPItIT5JGhHuKsb+aundstVRAM9YnVlhB6lEfVOjxVScr1L+6UYMra4BcrLiGMZN6lSOPhKA4zhpqxk8j4d4KC4mT58xdT0RpZCJ2QwsRrvxH+we3mjdNc0Lt0pCkEIzASkBh7wuetFG9jBMCoxEF1aRFaCJ0j8td/mpFa1f2bFicYqGgSCXFVhzjHhrlnCxLetJ3OFK+RXE3OXqPDA1JsqlK294TYMdt2adFouUbBEXhO7NUTxyUNbmCnNFSrMUJ4jvlpfaSiHCCMmnXsjM+xZ1DCdW8aJ/mGuizN4vdak+nN9vvYpP2Bmpb/a6I7/UPsonWjHOOjRys27NJzkpfI9fuiRzUwloEqe5+Y0AgD5KVDcwjlE+R9Q3etEWpwncZaZfOdmurDG6UaBsczHRScQ0L/T8GT3YEYJpQtfZ5sca+AaCGDr5p06kgqlBYmJNdJCQZnPr2tbMhy5Ufxoj1Tb91NUs7H5FrmUAh52Mi9sMTNOPt4kLDkl30Tvn+obdEHsnsaNGE3H8+2KsvzAlptFVG6yLWMLP2RDVbTHK5FhNRjVm7axhdVjR6l1UtI2t3VKPFBJdrMRnVnLWnltlFlMpKISZbMBkuJXSabRk1JtXK2SXVKjrGpoxGdyyhM5ItjgNmH6f4y/PeVBRc/4439ctFTjEKMC3Jxl/bdYyKFnaoyB2/dXE6OrDaduq6F77g8i0VFfWNKwvasKzvxceuzlz1s8uplrN7TDBMPAZ5OFbBDAbqcd565ruqt5/KVGT/p7DscN6N0mlZaTP/SOIuNV84ZHc3//AJBDbeogaXA8Uc+r/HpVwNSU7vcNxWAaJDoH3+uu3eM/RmtRxc0L7rfd8dqywM67pgq6L2ZFhbgahTdRUK6Q35JI3xJuKhU0l3sRGeKvoPVV30mtYqG2PicJsuOAW9LwoY/nPbsYbyBsXrX/kOmn9Cqkqk8ty//kLFb+D1+pDqENW1u5BWq+twKfxd/sB0F+B7aZAsozOwadhc8dWlNY3a2ry2pknzI+Vpu8ZNtcWrtk8iz9C6/qaWfHW6o42ijGP1ZGPxxZJYPNW+w+ljTdpSXts1bhM5tqYXeQHjGe1atRF6rV0Y51nSXZcU8FzXJR9Dd13KlSs9PtO8SoUqfeMpz5/+3EvjpQ+9FVsmhOgoyQK+oej6pf95I6TbZaWwDgo43rFym/s61qdxQDj6nT/+/F3pMyYE8croJN2kiufQVYgLf30RIAVPyUK8gOBmHlmfje5aGX60HvHfyoOtF6i7dNmCl05cjjyKQLzqfnRnupFu4x+ND1GcZupTtaiRVWp4JS5EFi6uUpvXq08N439LmgKqViU1OewLNezkGqEX1VL3+63Iiw25CcNX4xTavcmjceNo41z5UlyKRJiUtyPvGvemjYe6FW98uJWxFiNvJ5HYwsMuFrdp+pSui4/60D/ZZbV/WAAxRdtesGM1R/3GUN04jYWTktocXs19Q9whXbjCKOHXTFGca87EpITZ3/OoQFVVG45NvV8SK+3J2/S+Vr9Ejm6fyyUmR6nUXHfDTbfcdsddd9dTH5cwugb73ZN6y23GuCm/pFZtn8uilkylTBNdDDHFElsccUW1x39Jwuj2htcYfKYmid8kf6h+hZEnMQ3nUJZUiW8ml5DUvXIi9AAAAArn7c0V8TJ3SxWcJEmSJPWp5DZsn0ZGj9F5YNWE+/7AHiGEEEIIIYSw4Elc3rqsJsmsPiKokTu2j+d7uaiZiOrpbSiJNRg2Y3040AMAAAAAAAAAFABv5ZrcEYZz5kQZZ8I3I3JjAlw2ToKOXzeL+Nm0P2u+gwQ6Uy+Z0Br70CPs04uIiIiIiNgT8f24o20HrqK5i0cnFknrs9S8jX9j4bCSUkoppZRSyj6lnFgYnfxEtxM/H51e1uG7xQ3QzU96uz77nb2yn7F8GcwjPucTkeOiDyGEEEIIIYQoYXLXPpz1+DGzYowxxhhjjLHeGLupv7ZcyPEaf+gBAAAAAAAAP+/P5fA4d2PunHPOOeecc947v+LfOSxxc6su0q5G83D5PD+icKgXERERERHRpERs6fV5JUfLKqOVUkoppZRSqi+l9iittdZaa6217lvrM2bTb5YYvTko49B4NDn1NkK+vlPRXJ28TbvHm8/xocbuSAx2yMJb+oW4CTlO/PSc9aK5Vf/80nBHO3nHgtF4mq11dZyWju423xxDuq7Ri72B+aisDa1vjmOnZysFOFs+n+N4i2JmsHxlMqA95tZeHSX6PgP0vuu6ruu6ruu6ruuHuGZmtjoubQXW+qZpmqZpmqZpmta125Nvy8A/AjuJb92SilvYfjG1KN0XsLSQjebhmP7hej6ZV+s9z/8Jksp+ibhE7U4nWNjWjL7PnnEsBNevn7Q+btCx0PuKb+1XvtVq5fP5fD6fzy+r2PWjxev+Ei0rkKW3hhouXnx4KIryeDwej8fj9RQtVMMvlI2qjHfNXKCfgX86jNQq27X1WZ7QEooYPcsjCjQ7/ZXP2T8w4HjuH09Sf4ANl2DABneFYtjGMb/RRwDIKgskN1kvnkby3K80M3VzQJaqOe9XaEFZqjEkLFP649yEV4//AZ0axIAUpaabRkpSMiY0J6AEJOtquQOgg3U63ozSoj5qSnZQ63o28ipBdfnBLrPkNWiFSEfAZ4YKmoelOyQwLi4GOjGjNDcvQ16xH0IQHpHGWyA2UcQfG4UoFBuBtjQpeKzdkdiRpHKQFbesN233fq3veJUSUMTsdMlE+ZQVESmUeKhJHDWvPWnSve3CRdth9lx+v2lGJ1cydU9EjlzKwCtva4LViBNQAgfNw9KdLs3oxSWPrr8PbtLv/f7vtdMchsdhRU213A/K3ovZJ/60tAQBFYqZ4FATjZEz65ZrCvLREAo2PeL/YdfCVF9Rp6W2duxAHxNBbyIuk8ViugHBy5mhguZh2XI9Jd00aYSMg5MsFNkcv4hlXqUENG8DXAjcola0HUmkQiiU2GPFIefW7vpqthxXKldx8241m/4u/RpD02blWEpn3VG4227ItXy10m1StHRUZaLErljl3Npdf8D6uM5yQ4UwxiqrXnYi75rmZr5yvjk9v7qlIsZBrLXcqmW5Z+5BR6HEhKxZ8XicA26FGQcwnsnSa4MJxowPxXmzchI2BNOKqrsardpBmmUJG8c+gT6f9d5RKDEla2b5dgOjcuoYlw2Jq9HJRxtta0o7wQSzyiEmgkOhfg/WGd1dz7Jsf4P4xDmebIyOQokZWTPPWcsguBp3533Mwjwmh+KKd9rmPU4cmeLGU979UKcFpy7Y3pSGdd3+JRlGvRelVCBvQWWwiTGTNQucuUEr3W+lxJiqtAHwywUMofXiYalhDnTHK6XkY95IXZd14L3N63riX+DTGOXeG7EYOwrFIq+sQmTNII+6A6MzcI37DEQShwigB0NMXwC8rhPDJk/1irpsmmpMhtCnlBKiUOKICFBg7YLOF12zuBKYpzWsORZIIES48IyhMKSME1vkJkewzPIMMaghbMjhIaeVih+2bSos545CiROyZpgnFQ3msSJcUcp13mCguSGGEK71KBWJIsYF9VVZkhhXRYkxQwBjyI+OBNuT7MeU5sYqxUqxVABJMc7TigbHa82lEVy6AjHkpGOOc2XdaiyLYi4kjXVV84Q1Zc2YJIjSVoahZAeG/USIwltrWSmWCVpSTPLMBeenoFuvEhXoKyxwbwbZS2n64dR3Mk6EVCyBBsiUwxoIoRnmnNgwVPzYi58oVQ226xyFYrlHqixZM8PzigbXl0j7wRg/1VTR2c16MdpP8+Uw6iSVSvOCINSZahuolBNUKdZFkRZnPfupMfVsx5Elg2WFgJFa6K0tKhrc37aun73v14ZZvvWb3Zwblu12XlyaSW04tm3rcoNha22nuDFiiGMjLyb2M++bzS4LK8UqgSDFel5VNPh41biezdN2gfSgL9fL8XIat/PLV/pszHMNNhGM0rHsOabDsHjd93ZLEpuup+wX84wu7fk5K8UagSHFVt644Nf3XFbo+uT4/I64xd+f3W8P23Z+e/9dvNmKsijrVEsptnrWTKzr6ejnpT9PU5+fX4lfnZyQ+91ub6+utjPFoKAjxc44bOv8IKg9qI3zX39xSa1+26buAPDw88bDxkP5TO4ET3faNOt/wEWCW2JxPrIz4/KLLp+sr9KsriHo52CZHijzAiz9O+jvYZkRwd9SBXlZh+4muzBOvVFilaNNe7OsJegH0rZIyHNYPxX8Ngwwf4NVFfzscZh7RcxnsPRjsMQliDjE3vwRqxCfwBGdkGo2qIagCkHFEPq54K/4DnovR40C+Z7FU1fZX4G+BFMLdDdQbwT/6wro3dAE/xk2UgyCGvx4yMLgZ4KCp2FzIlnx2pICpaJVXtIhmJAoAKLQYS/9PCzTVRzvDxgJKl53OJ8ZZLaC5+FJ4GX+Cffxz7MesyrtGjyJiDwRNCwIFJMRR8+2mGEAnVYW2k0iFiIvHmzRh0Jod2xPRZUpVynKpF6ob64yeJo9OYtkAwzSRQNRHSw23SyT1FdHvb8HtzTPcgsstIH1iVVxiMm3b2i6ueaIup7avqDQmwmmNAX9u2hqAQ==");
  function letra(nome, dados) { let t = atob(dados), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); new FontFace(nome, b.buffer).load().then(function (f) { document.fonts.add(f); }).catch(function () {}); }
})();
