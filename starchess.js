// STARCHESS: um jogo de estratégia em tempo real que se joga como um xadrez de movimentos livres. Ideia, peças e interface de Guilherme.
// Feito com o Asteroids Engine, no estilo Vectrex: só linhas de luz, com o rastro do fósforo.
//
// Clique numa nave e depois num lugar: ela vai até lá. Clique numa nave e depois em outra: ela se aproxima da outra.
// Espaço abre o mapa · arrastar, ou W A S D, move a câmera · a roda do mouse aproxima e afasta · vence quem destruir as naves-mãe
// Com o zoom do mapa: sem nave escolhida, o clique mergulha naquele lugar; o botão do meio mergulha sempre. Dois cliques numa nave levam a tela até ela
// O mapa e a tela só mostram o que as suas naves enxergam.

// ---- para experimentar ----
const MUNDO = 15000;                      // o raio do mundo. Uma tela mostra uns 900
const PONTOS_FROTA = [80, 120, 180, 280];      // orçamentos que se pode escolher
const RITMO = 5;                          // quanto vale, no mundo, um ponto de velocidade. Aumente para acelerar todas as naves por igual
const ALTA = 1, MEDIA = 0.5, BAIXA = 0.15, NENHUMA = 0;      // a efetividade: que parte do dano o alvo sofre
const LENTA = 30;                         // abaixo desta velocidade, a nave é um alvo lento: Corvet, Frigates, Destroyer, Mothership, Sentry e Beacon
const TIPOS = {      // vel: velocidade, em que a do Scout é 100 · vida: blindagem · ace: aceleração · giro: graus por segundo, só com o motor ligado
  // kam: no Kamikaze, que parte de uma Mothership a nave destrói; num Destroyer, é o triplo · puxao: quanto a gravidade pesa nas naves grandes
  // arma: modo "frente" só atira para onde aponta; "todos", com n canos, em vários alvos ao mesmo tempo (até três canos em cada); "gira", em volta, um de cada vez; "raio", o canhão
  //       dano: de cada tiro · espera: segundos entre tiros · rapido e lento: a efetividade contra cada tipo de alvo
  scout: { nome: "SCOUT", custo: 2, vel: 100, vida: 300, ace: 420, giro: 170, raio: 7, kam: 0.06, pequena: true, foge: true, leva: ["beacon", 4] },
  fighter: { nome: "FIGHTER", custo: 3, vel: 60, vida: 100, ace: 190, giro: 135, raio: 22, kam: 0.2, pequena: true, arma: { modo: "frente", rapido: ALTA, lento: BAIXA, alcance: 340, dano: 4.5, espera: 0.5, tiro: 900, cone: 13 } },
  defender: { nome: "DEFENDER", custo: 5, vel: 50, vida: 300, ace: 140, giro: 100, raio: 9, kam: 0.2, pequena: true, leva: ["sentry", 4], arma: { modo: "frente", rapido: MEDIA, lento: MEDIA, alcance: 350, dano: 14, espera: 0.6, tiro: 800, cone: 13 } },
  bomber: { nome: "BOMBER", custo: 4, vel: 40, vida: 200, ace: 100, giro: 78, raio: 14, kam: 0.2, pequena: true, arma: { modo: "frente", rapido: BAIXA, lento: ALTA, alcance: 250, dano: 55, espera: 1.6, tiro: 330, cone: 16, bomba: true } },
  corvet: { nome: "CORVET", custo: 5, vel: 20, vida: 600, ace: 50, giro: 55, raio: 15, kam: 0.2, pequena: true, arma: { modo: "todos", rapido: ALTA, lento: BAIXA, n: 3, alcance: 300, dano: 5, espera: 0.4 } },
  medical: { nome: "MEDICAL FRIGATE", custo: 7, vel: 8, vida: 800, ace: 14, giro: 26, raio: 20, kam: 0.4, puxao: 0.35, cura: 25, arma: { modo: "todos", rapido: BAIXA, lento: BAIXA, n: 2, alcance: 260, dano: 10, espera: 0.5 } },
  frigate: { nome: "FRIGATE", custo: 8, vel: 8, vida: 800, ace: 14, giro: 22, raio: 24, kam: 0.3, puxao: 0.35, arma: { modo: "raio", rapido: NENHUMA, lento: ALTA, alcance: Infinity, dano: 350, espera: 9, carga: 1 } },
  destroyer: { nome: "DESTROYER", custo: 14, vel: 4, vida: 1500, ace: 7, giro: 13, raio: 48, kam: 0.5, puxao: 0.24, arma: { modo: "todos", rapido: MEDIA, lento: ALTA, n: 8, alcance: 560, dano: 8, espera: 0.42 } },
  mothership: { nome: "MOTHERSHIP", vel: 1, vida: 2500, ace: 2, giro: 5, raio: 120, kam: 0, puxao: 0.1, arma: { modo: "todos", rapido: BAIXA, lento: BAIXA, n: 14, alcance: 700, dano: 8, espera: 0.4 } },
  sentry: { nome: "SENTRY", vel: 0, vida: 200, ace: 0, giro: 150, raio: 7, kam: 0, fixa: true, arma: { modo: "gira", rapido: ALTA, lento: ALTA, alcance: 380, dano: 10, espera: 0.3, tiro: 950, cone: 6 } },
  beacon: { nome: "BEACON", vel: 0, vida: 1500, ace: 0, giro: 0, raio: 5, kam: 0, fixa: true }      // só pode ser atacado se a opção BEACONS disser que sim
};
Object.keys(TIPOS).forEach(function (t) { let T = TIPOS[t]; T.pontos = T.vel; T.lenta = T.vel < LENTA; T.vel *= RITMO; });      // daqui em diante, vel é a distância por segundo
const COMPRAR = ["scout", "fighter", "bomber", "defender", "corvet", "medical", "frigate", "destroyer"], MAXIMO = 30;      // o que se compra, e quantas de cada
const ESQUEMAS = { BALANCED: { scout: 3, fighter: 5, bomber: 3, defender: 2, corvet: 2, medical: 1, frigate: 2, destroyer: 2 }, SWARM: { scout: 3, fighter: 14, bomber: 8, defender: 1, corvet: 3 }, FORTRESS: { scout: 2, fighter: 2, defender: 4, corvet: 2, medical: 2, frigate: 3, destroyer: 3 }, ARTILLERY: { scout: 4, fighter: 4, corvet: 2, medical: 1, frigate: 7, destroyer: 1 } };      // proporções: são ajustadas ao orçamento
const CHANCE_ESTRELA = 0.85;              // em quantas partidas há uma estrela. Havendo, ela tem sempre de um a três planetas
const ASTROS = { planeta: { raio: 929, forca: 60, alcance: 3 }, estrela: { raio: 1993, forca: 46, alcance: 2.6 }, pequeno: { raio: 98 }, medio: { raio: 158 }, grande: { raio: 285 } };      // forca: a gravidade na superfície. alcance: até onde ela vai, em raios
const ZOOM = 1.3;                         // o tamanho das peças na tela
const CLASSES = ["beacon", "sentry", "scout", "fighter", "defender", "bomber", "corvet", "medical", "frigate", "destroyer", "mothership"];      // da menor para a maior: o Kamikaze só vai contra naves de classe maior
const DIFICULDADES = { facil: ["Fácil", 0.75], normal: ["Normal", 1], dificil: ["Difícil", 1.3] };      // multiplica o orçamento dos adversários

// As peças, tiradas de StarChess.svg: linhas em volta do Pivot, com a frente para cima. "simbolo" é o fleetsymbol, e "visao", o raiodevisao.
const DESENHO = {
  scout: { visao: 768, simbolo: [[[-0,-4.2],[3.5,4.3],[-3.5,4.3],[-0.1,-4.2],[-0,-4.3]]], partes: [[[[0.5,-6.4],[4,2],[-3,2],[0.4,-6.4],[0.5,-6.5]]]] },
  bomber: { visao: 219, simbolo: [[[5.3,0.8],[5.3,2.1],[0,3.8],[-5.3,2.1],[-5.3,0.8],[0,-3.8],[5.3,0.8]]], partes: [[[[5.4,0.6],[5.4,1.8],[0.1,3.5],[-5.3,1.8],[-5.3,0.6],[0.1,-4],[5.4,0.6]]],[[[-3.3,10.8],[-3.3,12],[-8.7,13.7],[-14,12],[-14,10.8],[-8.7,6.2],[-3.3,10.8]]],[[[14.1,10.8],[14.1,12],[8.8,13.7],[3.4,12],[3.4,10.8],[8.8,6.2],[14.1,10.8]]]] },
  fighter: { visao: 390, simbolo: [[[6.3,3.6],[0,3.6],[-6.3,3.6],[0,-3.6],[6.3,3.6]]], partes: [[[[6,2.3],[-0.3,2.3],[-6.6,2.3],[-0.3,-5],[6,2.3]]],[[[-3.7,11.5],[-10,11.5],[-16.3,11.5],[-10,4.2],[-3.7,11.5]]],[[[-12.4,22.6],[-18.7,22.6],[-25,22.6],[-18.7,15.4],[-12.4,22.6]]],[[[25.4,22.6],[19.1,22.6],[12.8,22.6],[19.1,15.4],[25.4,22.6]]],[[[15.7,11.5],[9.4,11.5],[3.1,11.5],[9.4,4.2],[15.7,11.5]]]] },
  corvet: { visao: 261, simbolo: [[[0,-4.3],[4.3,0],[0,4.3],[-4.3,0],[0,-4.3]]], partes: [[[[7.1,-1.7],[7.3,-1.4],[0.6,5],[7.3,13.1],[7,13.4],[0.1,21.3],[-6.7,13.4],[-7,13.1],[-0.4,5],[-7,-1.4],[-6.8,-1.7],[0.1,-11.6],[7.1,-1.7]]]] },
  frigate: { visao: 545, simbolo: [[[-2,-3.5],[2,-3.5],[2,3.5],[-2,3.5],[-2,-3.5]]], partes: [[[[-6.5,-36.5],[3.5,-36.5],[3.5,13.5],[-6.5,13.5],[-6.5,-36.5]]],[[[5.5,-5.5],[9.5,-5.5],[9.5,3.5],[5.5,3.5],[5.5,-5.5]]]] },
  destroyer: { visao: 768, simbolo: [[[-3.5,-3.5],[3.5,-3.5],[3.5,3.5],[-3.5,3.5],[-3.5,-3.5]]], partes: [[[[1,-67],[12.3,-67],[19.8,1.7],[20,1.2],[12.3,20.6],[12.3,40],[1,40],[1,-67]]],[[[0,-67],[-11.3,-67],[-18.8,1.7],[-19,1.2],[-11.3,20.6],[-11.3,40],[0,40],[0,-67]]]] },
  defender: { visao: 493, simbolo: [[[3.5,0],[2.8,2.1],[1.1,3.3],[-1.1,3.3],[-2.8,2.1],[-3.5,0],[-2.8,-2.1],[-1.1,-3.3],[1.1,-3.3],[2.8,-2.1],[3.5,0]]], partes: [[[[4.5,-4.5],[3.9,-2.7],[2.4,-1.6],[0.6,-1.6],[-0.9,-2.7],[-1.5,-4.5],[-0.9,-6.3],[0.6,-7.4],[2.4,-7.4],[3.9,-6.3],[4.5,-4.5]]],[[[0.5,2.5],[-0.1,4.3],[-1.6,5.4],[-3.4,5.4],[-4.9,4.3],[-5.5,2.5],[-4.9,0.7],[-3.4,-0.4],[-1.6,-0.4],[-0.1,0.7],[0.5,2.5]]],[[[8.5,2.5],[7.9,4.3],[6.4,5.4],[4.6,5.4],[3.1,4.3],[2.5,2.5],[3.1,0.7],[4.6,-0.4],[6.4,-0.4],[7.9,0.7],[8.5,2.5]]]] },
  medical: { visao: 256, simbolo: [[[1.5,-1.5],[4,-1.5],[4,1.5],[1.5,1.5],[1.5,4],[-1.5,4],[-1.5,1.5],[-4,1.5],[-4,-1.5],[-1.5,-1.5],[-1.5,-4],[1.5,-4],[1.5,-1.5]]], partes: [[[[6,-8.7],[6,13.4],[1.4,18.5],[4.3,22.4],[1,26],[-2.3,22.4],[0.6,18.5],[-4,13.4],[-4,-8.7],[1,-15],[6,-8.7]]]] },
  mothership: { visao: 1441, simbolo: [[[-26.7,41.5],[-193.1,19.9],[-181.8,-32],[-9.4,-72.5],[-9.4,-46.1],[9.4,-46.1],[9.4,-72.5],[181.8,-32],[193.1,19.9],[26.7,41.5],[9.4,72.5],[9.4,7.1],[0,4.4],[-9.4,7.1],[-9.4,72.5],[-26.7,41.5]]], partes: [[[[-26.6,61],[-193,39.4],[-181.7,-12.5],[-9.3,-53],[-9.3,-26.6],[9.5,-26.6],[9.5,-53],[181.9,-12.5],[193.2,39.4],[26.8,61],[9.5,92],[9.5,26.6],[0.1,23.9],[-9.3,26.6],[-9.3,92],[-26.6,61]]]] },
  beacon: { visao: 768, simbolo: [[[0,-4],[3.5,-2],[3.5,2],[0,4],[-3.5,2],[-3.5,-2],[0,-4]]], partes: [[[[0.5,-4],[3.5,-2.2],[3.5,1.2],[0.5,3],[-2.5,1.2],[-2.5,-2.2],[0.5,-4]]]] },
  sentry: { visao: 401, simbolo: [[[1.7,-0.8],[1.8,-0.7],[1.7,2],[4.8,3.8],[4.3,4.7],[-1.6,1.3],[-4.3,2.8],[-4.8,1.9],[0.7,-1.2],[0.7,-4.7],[1.7,-4.7],[1.7,-0.8]],[[-0.6,0.7],[0.7,1.5],[0.7,-0.1],[-0.6,0.7]]], partes: [[[[0,-8],[1.5,-1.6],[6,3],[0,1],[-6,3],[-1.5,-1.6],[0,-8]]]] },
  pequeno: { visao: 0, simbolo: [[[3.5,3.5],[0.5,3.5],[0.5,0.5],[3.5,0.5],[3.5,3.5]],[[1.5,2.5],[2.5,2.5],[2.5,1.5],[1.5,1.5],[1.5,2.5]],[[0.4,-0],[-0.4,3.1],[-3.5,2.3],[-2.7,-0.9],[0.4,-0]],[[-2.3,1.6],[-1.1,1.9],[-0.8,0.7],[-1.9,0.4],[-2.3,1.6]],[[2.5,-0.5],[-0.5,-0.5],[-0.5,-3.5],[2.5,-3.5],[2.5,-0.5]],[[0.5,-1.5],[1.5,-1.5],[1.5,-2.5],[0.5,-2.5],[0.5,-1.5]]], partes: [[[[-24.7,-91.2],[-66.4,-60.7],[-62,-35.8],[-105.8,-17.3],[-87.8,40.5],[-56.7,61.9],[-44.1,54.8],[-16.2,88.6],[23.2,96.5],[76.6,76.8],[91.6,40.5],[82.2,14.4],[104.2,-26.7],[86.3,-70.4],[34.9,-96.5],[9.4,-78],[-24.7,-91.2]]]] },
  medio: { visao: 0, simbolo: [[[3.5,3.5],[-3.5,3.5],[-3.5,-3.5],[3.5,-3.5],[3.5,3.5]],[[-2.5,-0.5],[0.5,-0.5],[0.5,2.5],[2.5,2.5],[2.5,-0.5],[0.5,-0.5],[0.5,-2.5],[-2.5,-2.5],[-2.5,-0.5]],[[-2.5,2.5],[-0.5,2.5],[-0.5,0.5],[-2.5,0.5],[-2.5,2.5]],[[1.5,-1.5],[2.5,-1.5],[2.5,-2.5],[1.5,-2.5],[1.5,-1.5]]], partes: [[[[-38.6,-145.1],[-104.9,-96.6],[-97.9,-56.9],[-167.5,-27.5],[-139,64.4],[-89.5,98.4],[-69.4,87.2],[-25,140.9],[37.6,153.5],[122.6,122.2],[146.4,64.4],[131.5,22.9],[166.5,-42.5],[138,-112],[56.3,-153.5],[15.6,-124.1],[-38.6,-145.1]]]] },
  grande: { visao: 0, simbolo: [[[3.5,3.5],[-3.5,3.5],[-3.5,-3.5],[3.5,-3.5],[3.5,3.5]],[[1.5,1.5],[0.5,1.5],[0.5,2.5],[2.5,2.5],[2.5,0.5],[1.5,0.5],[1.5,1.5]],[[-2.5,1.5],[-2.5,2.5],[-0.5,2.5],[-0.5,1.5],[-2.5,1.5]],[[-2.5,0.5],[-1.5,0.5],[-1.5,-1.5],[0.5,-1.5],[0.5,-2.5],[-2.5,-2.5],[-2.5,0.5]],[[-0.5,0.5],[0.5,0.5],[0.5,-0.5],[-0.5,-0.5],[-0.5,0.5]],[[1.5,-0.5],[2.5,-0.5],[2.5,-2.5],[1.5,-2.5],[1.5,-0.5]]], partes: [[[[-93.7,-261.3],[-213.5,-173.8],[-200.8,-102.2],[-326.5,-49.2],[-275.1,116.7],[-185.7,178.2],[-149.4,157.9],[-69.3,254.8],[43.7,277.5],[197.2,221.1],[240.2,116.7],[213.2,41.8],[276.5,-76.1],[225.1,-201.6],[77.5,-276.5],[4.1,-223.5],[-93.7,-261.3]]]] },
  estrela: { raio: 2847, simbolo: [[[0.5,-2.2],[1.3,-3.2],[2.1,-2.6],[1,-1.2],[2.8,-2.2],[3.3,-1.3],[1.9,-0.5],[3.5,-0.5],[3.5,0.5],[1.5,0.5],[3.2,1.5],[2.7,2.3],[1.6,1.7],[2.2,2.8],[1.3,3.3],[0.5,1.9],[0.5,3.5],[-0.5,3.5],[-0.5,1.9],[-1.4,3.4],[-2.3,2.9],[-1.4,1.4],[-2.8,2.2],[-3.3,1.3],[-1.9,0.5],[-3.5,0.5],[-3.5,-0.5],[-2.2,-0.5],[-3.4,-1.2],[-2.9,-2],[-1.2,-1],[-2.2,-2.8],[-1.3,-3.3],[-0.5,-1.9],[-0.5,-3.5],[0.5,-3.5],[0.5,-2.2]],[[-0.4,-0.4],[-0.5,-0.1],[-0.5,0.1],[-0.3,0.5],[0.1,0.5],[0.4,0.4],[0.5,0.1],[0.5,-0.1],[0.3,-0.5],[-0.1,-0.5],[-0.4,-0.4]]], raios: [[[[446,3241],[405,2935]],[[-407,3244],[-368,2939]],[[1271,3016],[1152,2732]],[[-1116,2742],[-1233,3027]],[[2008,2586],[1820,2342]],[[-1787,2358],[-1974,2603]],[[2609,1979],[2364,1793]],[[-2336,1813],[-2580,2002]],[[3033,1238],[2747,1122]],[[-2726,1145],[-3010,1265]],[[3250,413],[2944,374]],[[2941,-399],[3246,-441]],[[-3234,441],[-2929,399]],[[2737,-1145],[3021,-1264]],[[-2932,-374],[-3238,-413]],[[2348,-1813],[2591,-2002]],[[-2735,-1121],[-3020,-1238]],[[1798,-2357],[1985,-2603]],[[-2351,-1793],[-2596,-1979]],[[-1807,-2342],[-1996,-2585]],[[1244,-3026],[1127,-2741]],[[-1139,-2731],[-1258,-3015]],[[418,-3243],[379,-2938]],[[-435,-3239],[-394,-2934]]],[[[206,2956],[227,3263]],[[-566,2907],[-625,3209]],[[965,2803],[1064,3094]],[[-1434,2936],[-1298,2660]],[[1829,2715],[1657,2459]],[[-1942,2231],[-2145,2463]],[[2470,2151],[2238,1948]],[[-2453,1651],[-2709,1823]],[[2666,1304],[2942,1440]],[[-2797,958],[-3088,1058]],[[2912,571],[3215,631]],[[2961,-200],[3268,-221]],[[-3256,221],[-2949,200]],[[2808,-958],[3100,-1058]],[[-2900,-571],[-3202,-631]],[[2465,-1651],[2720,-1823]],[[-2930,-1440],[-2653,-1304]],[[2156,-2463],[1953,-2231]],[[-2225,-1948],[-2457,-2150]],[[-1645,-2459],[-1816,-2714]],[[1445,-2936],[1310,-2659]],[[-952,-2802],[-1052,-3094]],[[577,-2906],[636,-3208]],[[-195,-2954],[-216,-3262]]],[[[592,2904],[653,3206]],[[-199,3264],[-179,2956]],[[1324,2653],[1461,2929]],[[-1036,3100],[-938,2808]],[[1966,2221],[2170,2452]],[[-1803,2724],[-1633,2468]],[[2474,1638],[2730,1809]],[[-2215,1960],[-2446,2163]],[[3106,1042],[2814,944]],[[-2923,1455],[-2647,1318]],[[2962,185],[3270,204]],[[2909,-586],[3211,-648]],[[-2897,586],[-3199,648]],[[2658,-1318],[2934,-1455]],[[-3258,-204],[-2950,-185]],[[2227,-1959],[2458,-2163]],[[-3093,-1042],[-2801,-944]],[[1644,-2467],[1814,-2724]],[[-2718,-1808],[-2461,-1638]],[[-1953,-2221],[-2157,-2452]],[[949,-2807],[1047,-3099]],[[-1449,-2928],[-1311,-2652]],[[190,-2956],[210,-3263]],[[-581,-2902],[-642,-3205]]],[[[751,3184],[681,2884]],[[-98,3269],[-88,2961]],[[1405,2611],[1551,2882]],[[-940,3130],[-851,2835]],[[2033,2160],[2244,2384]],[[-1718,2779],[-1556,2517]],[[2523,1562],[2785,1724]],[[-2379,2238],[-2154,2027]],[[2841,857],[3136,946]],[[-2876,1544],[-2605,1399]],[[2966,94],[3274,104]],[[-3178,746],[-2878,676]],[[2890,-676],[3190,-746]],[[2616,-1399],[2888,-1544]],[[-3262,-104],[-2954,-94]],[[2165,-2027],[2390,-2238]],[[-3124,-946],[-2829,-857]],[[-2772,-1724],[-2510,-1561]],[[1729,-2778],[1567,-2516]],[[-2231,-2384],[-2020,-2159]],[[862,-2835],[952,-3130]],[[-1392,-2610],[-1538,-2882]],[[99,-2960],[109,-3268]],[[-670,-2883],[-740,-3183]]],[[[503,2920],[554,3224]],[[-299,3256],[-270,2949]],[[1371,2972],[1242,2692]],[[-1024,2777],[-1131,3066]],[[1897,2280],[2093,2517]],[[-1708,2416],[-1886,2668]],[[2674,1891],[2422,1713]],[[-2274,1890],[-2512,2087]],[[2783,1029],[3072,1137]],[[-2966,1364],[-2686,1236]],[[2955,276],[3262,304]],[[2926,-497],[3229,-549]],[[-2914,497],[-3218,549]],[[2977,-1364],[2697,-1236]],[[-3250,-304],[-2943,-276]],[[2286,-1890],[2523,-2087]],[[-2771,-1029],[-3060,-1136]],[[-2410,-1713],[-2661,-1891]],[[1719,-2416],[1897,-2667]],[[-1884,-2280],[-2081,-2517]],[[1035,-2777],[1142,-3066]],[[-1229,-2691],[-1358,-2971]],[[281,-2948],[310,-3255]],[[-492,-2919],[-543,-3223]]],[[[335,3254],[304,2947]],[[-518,3228],[-469,2924]],[[1167,3057],[1058,2769]],[[-1209,2702],[-1336,2982]],[[1918,2653],[1738,2403]],[[-2062,2534],[-1867,2295]],[[2301,1873],[2540,2067]],[[-2647,1912],[-2397,1732]],[[2988,1341],[2707,1215]],[[-2763,1051],[-3051,1160]],[[2930,474],[3234,524]],[[-3247,330],[-2941,299]],[[2953,-299],[3259,-330]],[[3063,-1160],[2775,-1051]],[[-3222,-524],[-2918,-474]],[[2658,-1912],[2408,-1732]],[[-2695,-1215],[-2976,-1341]],[[-2527,-2067],[-2288,-1872]],[[2073,-2533],[1878,-2295]],[[-1906,-2652],[-1726,-2402]],[[1347,-2982],[1220,-2701]],[[-1045,-2769],[-1154,-3057]],[[480,-2923],[529,-3227]],[[-293,-2946],[-324,-3253]]],[[[115,3269],[105,2961]],[[-735,3185],[-665,2885]],[[868,2834],[958,3129]],[[-1389,2613],[-1534,2885]],[[1735,2776],[1572,2514]],[[-2228,2388],[-2017,2163]],[[2395,2234],[2170,2023]],[[-2508,1566],[-2770,1729]],[[2619,1394],[2891,1539]],[[-3123,952],[-2828,862]],[[3191,740],[2891,670]],[[2966,-99],[3274,-109]],[[-3262,109],[-2954,99]],[[2839,-862],[3134,-952]],[[-3179,-740],[-2879,-670]],[[2781,-1729],[2520,-1566]],[[-2879,-1539],[-2607,-1394]],[[-2382,-2233],[-2157,-2023]],[[2239,-2388],[2029,-2163]],[[-1559,-2514],[-1722,-2775]],[[1545,-2885],[1400,-2613]],[[-945,-3128],[-855,-2833]],[[746,-3185],[676,-2884]],[[-94,-2960],[-104,-3268]]],[[[6,3352],[6,2962]],[[-761,2861],[-862,3238]],[[874,3238],[773,2861]],[[-1670,2903],[-1475,2565]],[[1682,2903],[1487,2565]],[[-2364,2370],[-2089,2094]],[[2376,2370],[2101,2094]],[[-2897,1676],[-2559,1481]],[[2909,1676],[2571,1481]],[[2867,767],[3244,868]],[[-2855,767],[-3232,868]],[[-3346,0],[-2956,0]],[[2968,0],[3358,0]],[[2867,-767],[3243,-868]],[[-2855,-767],[-3231,-868]],[[2571,-1481],[2908,-1676]],[[-2559,-1481],[-2896,-1676]],[[-2088,-2094],[-2364,-2370]],[[2376,-2370],[2100,-2094]],[[1486,-2565],[1681,-2902]],[[-1474,-2565],[-1669,-2902]],[[-760,-2860],[-861,-3237]],[[772,-2860],[873,-3237]],[[6,-2961],[6,-3351]]]] },
  planeta: { raio: 1327, circulos: [97,645,1072,1255,1327], simbolo: [[[0,-3.5],[1.3,-3.3],[2.3,-2.6],[3.1,-1.7],[3.5,-0.5],[3.5,0.5],[3.1,1.7],[2.3,2.6],[1.3,3.3],[0,3.5],[-1.4,3.2],[-2.5,2.5],[-3.2,1.4],[-3.5,0],[-3.2,-1.4],[-2.5,-2.5],[-1.4,-3.2],[0,-3.5]],[[0,-2.5],[-1,-2.3],[-1.8,-1.8],[-2.3,-1],[-2.5,0],[-2.3,1],[-1.8,1.8],[-1,2.3],[0,2.5],[0.9,2.3],[1.6,1.9],[2.1,1.3],[2.5,0.5],[1.4,0.5],[1.2,0.9],[0.9,1.2],[0.5,1.4],[0,1.5],[-0.6,1.4],[-1.1,1.1],[-1.4,0.6],[-1.5,0],[-1.4,-0.6],[-1.1,-1.1],[-0.6,-1.4],[0,-1.5],[0.5,-1.4],[0.9,-1.2],[1.2,-0.9],[1.4,-0.5],[2.5,-0.5],[2.1,-1.3],[1.6,-1.9],[0.9,-2.3],[0,-2.5]],[[0,-0.5],[-0.2,-0.5],[-0.4,-0.4],[-0.5,-0.2],[-0.5,0],[-0.5,0.2],[-0.4,0.4],[-0.2,0.5],[0,0.5],[0.2,0.5],[0.4,0.4],[0.5,0.2],[0.5,0],[0.5,-0.2],[0.4,-0.4],[0.2,-0.5],[0,-0.5]]], aneis: [
    {"contorno":[[[-0,-2052],[140,-2047],[278,-2033],[413,-2010],[545,-1978],[673,-1938],[798,-1890],[919,-1835],[1035,-1771],[1147,-1701],[1253,-1624],[1355,-1540],[1450,-1450],[1540,-1355],[1624,-1253],[1701,-1147],[1771,-1035],[1835,-919],[1890,-798],[1938,-673],[1978,-545],[2010,-413],[2033,-278],[2047,-140],[2052,0],[2047,141],[2033,279],[2010,414],[1978,546],[1938,674],[1890,799],[1835,920],[1771,1036],[1701,1148],[1624,1254],[1540,1356],[1450,1451],[1355,1541],[1253,1625],[1147,1702],[1035,1772],[919,1836],[798,1891],[673,1939],[545,1979],[413,2011],[278,2034],[140,2048],[-0,2052],[-141,2048],[-279,2034],[-414,2011],[-546,1979],[-674,1939],[-799,1891],[-920,1836],[-1036,1772],[-1148,1702],[-1254,1625],[-1356,1541],[-1451,1451],[-1541,1356],[-1625,1254],[-1702,1148],[-1772,1036],[-1836,920],[-1891,799],[-1939,674],[-1979,546],[-2011,414],[-2034,279],[-2048,141],[-2052,0],[-2048,-140],[-2034,-278],[-2011,-413],[-1979,-545],[-1939,-673],[-1891,-798],[-1836,-919],[-1772,-1035],[-1702,-1147],[-1625,-1253],[-1541,-1355],[-1451,-1450],[-1356,-1540],[-1254,-1624],[-1148,-1701],[-1036,-1771],[-920,-1835],[-799,-1890],[-674,-1938],[-546,-1978],[-414,-2010],[-279,-2033],[-141,-2047],[-0,-2052]],[[-0,-1646],[-113,-1643],[-224,-1631],[-332,-1613],[-438,-1588],[-541,-1556],[-642,-1517],[-738,-1472],[-832,-1422],[-921,-1365],[-1007,-1303],[-1088,-1236],[-1165,-1164],[-1237,-1087],[-1304,-1006],[-1366,-920],[-1423,-831],[-1473,-737],[-1518,-641],[-1557,-540],[-1589,-437],[-1614,-331],[-1632,-223],[-1644,-112],[-1648,0],[-1644,113],[-1632,224],[-1614,332],[-1589,438],[-1557,541],[-1518,642],[-1473,738],[-1423,832],[-1366,921],[-1304,1007],[-1237,1088],[-1165,1165],[-1088,1237],[-1007,1304],[-921,1366],[-832,1423],[-738,1473],[-642,1518],[-541,1557],[-438,1589],[-332,1614],[-224,1632],[-113,1644],[-0,1648],[112,1644],[223,1632],[331,1614],[437,1589],[540,1557],[641,1518],[737,1473],[831,1423],[920,1366],[1006,1304],[1087,1237],[1164,1165],[1236,1088],[1303,1007],[1365,921],[1422,832],[1472,738],[1517,642],[1556,541],[1588,438],[1613,332],[1631,224],[1643,113],[1646,0],[1643,-112],[1631,-223],[1613,-331],[1588,-437],[1556,-540],[1517,-641],[1472,-737],[1422,-831],[1365,-920],[1303,-1006],[1236,-1087],[1164,-1164],[1087,-1236],[1006,-1303],[920,-1365],[831,-1422],[737,-1472],[641,-1517],[540,-1556],[437,-1588],[331,-1613],[223,-1631],[112,-1643],[-0,-1646]]]},
    {"contorno":[[[-0,-2052],[77,-2047],[153,-2033],[227,-2010],[300,-1978],[370,-1938],[439,-1890],[505,-1835],[569,-1771],[631,-1701],[689,-1624],[745,-1540],[798,-1450],[847,-1355],[893,-1253],[936,-1147],[974,-1035],[1009,-919],[1040,-798],[1066,-673],[1088,-545],[1106,-413],[1118,-278],[1126,-140],[1128,0],[1126,141],[1118,279],[1106,414],[1088,546],[1066,674],[1040,799],[1009,920],[974,1036],[936,1148],[893,1254],[847,1356],[798,1451],[745,1541],[689,1625],[631,1702],[569,1772],[505,1836],[439,1891],[370,1939],[300,1979],[227,2011],[153,2034],[77,2048],[-0,2052],[-58,2050],[-114,2042],[-170,2030],[-224,2012],[-278,1990],[-331,1963],[-383,1932],[-433,1896],[-483,1856],[-531,1813],[-578,1765],[-623,1713],[-667,1657],[-709,1598],[-750,1536],[-789,1470],[-826,1400],[-861,1328],[-895,1253],[-927,1174],[-956,1093],[-984,1010],[-1009,924],[-1032,835],[-1019,852],[-1005,868],[-991,884],[-977,900],[-962,915],[-947,930],[-932,945],[-917,960],[-901,975],[-886,989],[-870,1003],[-854,1017],[-837,1031],[-821,1044],[-804,1057],[-787,1070],[-769,1082],[-752,1094],[-734,1106],[-716,1118],[-698,1129],[-680,1140],[-662,1151],[-643,1162],[-622,1199],[-601,1234],[-579,1269],[-556,1302],[-533,1334],[-509,1364],[-484,1393],[-459,1421],[-434,1447],[-408,1472],[-381,1495],[-354,1517],[-327,1537],[-299,1556],[-271,1573],[-242,1588],[-213,1602],[-184,1614],[-154,1624],[-124,1632],[-93,1639],[-63,1644],[-32,1647],[-0,1648],[62,1644],[122,1632],[182,1614],[240,1589],[297,1557],[352,1518],[406,1473],[457,1423],[506,1366],[553,1304],[598,1237],[640,1165],[680,1088],[717,1007],[751,921],[782,832],[810,738],[834,642],[856,541],[873,438],[887,332],[897,224],[904,113],[906,0],[904,-112],[897,-223],[887,-331],[873,-437],[856,-540],[834,-641],[810,-737],[782,-831],[751,-920],[717,-1006],[680,-1087],[640,-1164],[598,-1236],[553,-1303],[506,-1365],[457,-1422],[406,-1472],[352,-1517],[297,-1556],[240,-1588],[182,-1613],[122,-1631],[62,-1643],[-0,-1646],[-32,-1646],[-63,-1643],[-93,-1638],[-124,-1631],[-154,-1623],[-184,-1613],[-213,-1601],[-242,-1587],[-271,-1572],[-299,-1555],[-327,-1536],[-354,-1516],[-381,-1494],[-408,-1471],[-434,-1446],[-459,-1420],[-484,-1392],[-509,-1363],[-533,-1333],[-556,-1301],[-579,-1268],[-601,-1233],[-622,-1198],[-643,-1161],[-662,-1150],[-680,-1139],[-698,-1128],[-716,-1117],[-734,-1105],[-752,-1093],[-769,-1081],[-787,-1069],[-804,-1056],[-821,-1043],[-837,-1030],[-854,-1016],[-870,-1002],[-886,-988],[-901,-974],[-917,-959],[-932,-944],[-947,-929],[-962,-914],[-977,-899],[-991,-883],[-1005,-867],[-1019,-851],[-1032,-834],[-1009,-923],[-984,-1009],[-956,-1092],[-927,-1173],[-895,-1252],[-861,-1327],[-826,-1399],[-789,-1469],[-750,-1535],[-709,-1597],[-667,-1656],[-623,-1712],[-578,-1764],[-531,-1812],[-483,-1855],[-433,-1895],[-383,-1931],[-331,-1962],[-278,-1989],[-224,-2011],[-170,-2029],[-114,-2041],[-58,-2049],[-0,-2052]]]},
    {"contorno":[[[1833,-1013],[1866,-942],[1889,-869],[1904,-792],[1911,-714],[1909,-632],[1899,-549],[1881,-464],[1856,-378],[1823,-291],[1783,-203],[1735,-114],[1681,-25],[1620,64],[1553,152],[1479,240],[1399,327],[1313,413],[1221,497],[1123,579],[1021,659],[913,737],[799,812],[682,884],[559,952],[434,1017],[309,1075],[184,1128],[59,1175],[-64,1216],[-187,1252],[-308,1282],[-427,1306],[-543,1325],[-657,1338],[-768,1345],[-876,1347],[-980,1343],[-1080,1334],[-1176,1318],[-1267,1298],[-1353,1271],[-1433,1239],[-1508,1201],[-1576,1158],[-1639,1109],[-1694,1054],[-1742,994],[-1783,928],[-1808,876],[-1828,823],[-1843,768],[-1853,711],[-1859,654],[-1861,594],[-1857,534],[-1850,473],[-1838,410],[-1822,347],[-1802,283],[-1778,219],[-1750,154],[-1718,89],[-1682,23],[-1642,-42],[-1599,-108],[-1552,-173],[-1501,-239],[-1447,-303],[-1390,-368],[-1329,-432],[-1265,-495],[-1198,-557],[-1206,-537],[-1214,-517],[-1221,-497],[-1229,-477],[-1235,-457],[-1242,-437],[-1248,-417],[-1254,-396],[-1259,-376],[-1265,-355],[-1269,-334],[-1274,-314],[-1278,-293],[-1282,-272],[-1285,-251],[-1289,-230],[-1292,-209],[-1294,-187],[-1296,-166],[-1298,-145],[-1300,-124],[-1301,-102],[-1302,-81],[-1302,-59],[-1325,-24],[-1346,12],[-1366,48],[-1384,84],[-1401,119],[-1417,155],[-1431,190],[-1444,225],[-1455,260],[-1464,295],[-1472,329],[-1479,363],[-1483,397],[-1487,430],[-1488,463],[-1488,495],[-1486,527],[-1483,559],[-1478,590],[-1471,620],[-1463,650],[-1452,680],[-1440,708],[-1426,736],[-1393,789],[-1355,838],[-1310,881],[-1260,921],[-1205,956],[-1145,986],[-1081,1012],[-1012,1033],[-939,1050],[-862,1062],[-782,1070],[-698,1073],[-612,1072],[-522,1066],[-431,1055],[-337,1040],[-242,1021],[-145,996],[-47,968],[53,935],[152,897],[253,854],[353,808],[454,756],[552,701],[647,643],[737,583],[824,521],[907,456],[985,390],[1059,323],[1128,254],[1192,184],[1251,114],[1305,43],[1354,-28],[1398,-100],[1436,-171],[1468,-242],[1495,-312],[1515,-381],[1529,-449],[1537,-516],[1538,-581],[1533,-644],[1521,-706],[1502,-765],[1476,-821],[1461,-848],[1444,-874],[1425,-899],[1405,-923],[1383,-945],[1360,-967],[1336,-987],[1310,-1006],[1283,-1024],[1255,-1041],[1225,-1057],[1194,-1071],[1162,-1085],[1129,-1097],[1095,-1108],[1060,-1118],[1024,-1127],[987,-1135],[948,-1142],[909,-1147],[869,-1151],[829,-1155],[787,-1157],[745,-1158],[727,-1169],[708,-1180],[690,-1191],[671,-1202],[653,-1212],[634,-1222],[615,-1231],[595,-1241],[576,-1250],[557,-1258],[537,-1267],[517,-1275],[498,-1282],[478,-1290],[458,-1297],[437,-1304],[417,-1310],[397,-1316],[376,-1322],[356,-1328],[335,-1333],[314,-1337],[294,-1342],[273,-1346],[362,-1368],[450,-1386],[536,-1401],[622,-1413],[706,-1423],[788,-1429],[868,-1432],[947,-1432],[1024,-1428],[1098,-1422],[1170,-1413],[1240,-1400],[1307,-1385],[1371,-1366],[1433,-1345],[1491,-1320],[1546,-1292],[1598,-1262],[1647,-1228],[1692,-1191],[1733,-1151],[1771,-1108],[1804,-1062],[1833,-1013]]]}] }
};

// ======================================================================== CONTAS
const PI2 = Math.PI * 2, RAD = Math.PI / 180;
function entre(a, b) { return a + Math.random() * (b - a); }
function limite(v, a, b) { return Math.max(a, Math.min(b, v)); }
function volta(a) { a = (a + Math.PI) % PI2; return a < 0 ? a + Math.PI : a - Math.PI; }
function longe(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function rumo(a, b) { return Math.atan2(b.x - a.x, a.y - b.y); }          // 0 é para cima, e cresce no sentido do relógio
function sorteia(l) { return l[Math.floor(Math.random() * l.length)]; }
function doSegmento(ax, ay, bx, by, p) { let dx = bx - ax, dy = by - ay, q = dx * dx + dy * dy, t = q ? limite(((p.x - ax) * dx + (p.y - ay) * dy) / q, 0, 1) : 0; return [Math.hypot(p.x - ax - dx * t, p.y - ay - dy * t), t]; }      // a distância de um ponto a um segmento, e em que altura dele

// ======================================================================== O MUNDO
let estado = "inicio", tempo = 0, relogio = 0, times = [], naves = [], astros = [], tiros = [], raios = [], pedacos = [], faiscas = [], avisos = [], numero = 0, fimEm = 0;
const TINTAS = ["nave", "adv1", "adv2", "adv3", "adv4"], TIPOS_ASTRO = ["pequeno", "medio", "grande", "planeta", "estrela"];

function criarAstros() {
  astros = []; let estrela = null, n;
  if (Math.random() < CHANCE_ESTRELA) {     // de um a três planetas em volta da estrela, em uma ou duas órbitas. Na mesma órbita, ficam em lados opostos
    let a = entre(0, PI2), d = entre(0, 0.35) * MUNDO, r = entre(5700, 6300), giro = sorteia([-1, 1]), desde = entre(0, PI2); estrela = novoAstro("estrela", Math.sin(a) * d, Math.cos(a) * d); n = sorteia([1, 2, 2, 3, 3]); let orbitas = n === 1 ? [0] : n === 2 ? sorteia([[0, 0], [0, 1]]) : sorteia([[0, 0, 1], [0, 1, 1]]), fora = r + entre(2700, 3200);
    orbitas.forEach(function (o, i) { let p = novoAstro("planeta", 0, 0), R = o ? fora : r; p.orbita = { em: estrela, raio: R, ang: desde + o * entre(1, 5), vel: 26 / R * giro }; if (i && orbitas[i - 1] === o) p.orbita.ang = astros[astros.length - 2].orbita.ang + Math.PI + entre(-0.5, 0.5); girarPlaneta(p, 0); });
  }
  else { n = Math.floor(entre(0, 3)); for (let i = 0; i < n; i++) for (let q = 0; q < 60; q++) { let a = entre(0, PI2), d = Math.sqrt(Math.random()) * MUNDO * 0.6, o = { x: Math.sin(a) * d, y: Math.cos(a) * d }; if (astros.every(function (b) { return longe(b, o) > 7000; })) { novoAstro("planeta", o.x, o.y); break; } } }
}
function novoAstro(tipo, x, y) { let o = { id: ++numero, astro: true, tipo: tipo, x: x, y: y, raio: ASTROS[tipo].raio, r: tipo === "planeta" ? 0 : entre(0, PI2) }; if (tipo === "planeta") o.anel = Math.floor(entre(0, 4)) - 1; astros.push(o); return o; }      // anel: um dos três, ou nenhum. É só enfeite
function girarPlaneta(p, dt) { let o = p.orbita; if (!o) return; o.ang += o.vel * dt; let x = o.em.x + Math.cos(o.ang) * o.raio, y = o.em.y + Math.sin(o.ang) * o.raio; p.vx = dt ? (x - p.x) / dt : 0; p.vy = dt ? (y - p.y) / dt : 0; p.x = x; p.y = y; }
function espalharAsteroides() {           // alguns campos e muitos soltos; nunca em cima de uma nave-mãe ou do caminho de um planeta
  let cabe = function (x, y, r) { let o = { x: x, y: y }; return Math.hypot(x, y) < MUNDO - 400 && naves.every(function (n) { return n.tipo !== "mothership" || longe(n, o) > 1500; }) && astros.every(function (a) { return longe(a, o) > (a.raio + r) * 1.25; }) && astros.every(function (a) { return !a.orbita || Math.abs(Math.hypot(x - a.orbita.em.x, y - a.orbita.em.y) - a.orbita.raio) > ASTROS.planeta.raio * 1.3; }); };
  let por = function (x, y) { let t = sorteia(["pequeno", "pequeno", "pequeno", "medio", "medio", "grande"]); if (cabe(x, y, ASTROS[t].raio)) novoAstro(t, x, y); };
  for (let c = 0; c < 6; c++) { let a = entre(0, PI2), d = Math.sqrt(Math.random()) * MUNDO * 0.9, x = Math.sin(a) * d, y = Math.cos(a) * d; for (let i = 0; i < 9; i++) por(x + entre(-1, 1) * entre(200, 1500), y + entre(-1, 1) * entre(200, 1500)); }
  for (let i = 0; i < 46; i++) { let a = entre(0, PI2), d = Math.sqrt(Math.random()) * MUNDO; por(Math.sin(a) * d, Math.cos(a) * d); }
}
function perigoEm(x, y, folga) {                 // longe da gravidade e do caminho dos planetas?
  let o = { x: x, y: y }; return astros.some(function (a) { let A = ASTROS[a.tipo]; return A.forca && (longe(a, o) < a.raio * A.alcance + (folga || 300) || a.orbita && Math.abs(longe(a.orbita.em, o) - a.orbita.raio) < a.raio * A.alcance + (folga || 300)); });
}
function pontosDePartida(n) {             // o mais afastados possível uns dos outros, e em lugares seguros
  let melhor = null, nota = -1; for (let q = 0; q < 260; q++) { let l = []; for (let i = 0; i < n; i++) { for (let k = 0; k < 30; k++) { let a = entre(0, PI2), d = MUNDO * entre(0.5, 0.94), x = Math.sin(a) * d, y = Math.cos(a) * d; if (!perigoEm(x, y, 700)) { l.push({ x: x, y: y }); break; } } } if (l.length < n) continue; let m = 1e9; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) m = Math.min(m, longe(l[i], l[j])); if (m > nota) { nota = m; melhor = l; } }
  return nota > 7000 ? melhor : null;
}
function novaNave(time, tipo, x, y, r) {
  let T = TIPOS[tipo], D = DESENHO[tipo], u = { id: ++numero, tipo: tipo, T: T, D: D, time: time, x: x, y: y, r: r || 0, v: 0, gx: 0, gy: 0, vida: T.vida, ordem: null, guarda: { x: x, y: y }, espera: Math.random(), carga: 0, combate: 0, motor: false, alvo: null, mira: [] }; naves.push(u); times[time].frota.push(u); return u;
}
function criarFrota(time, frota, p) {     // a nave-mãe, virada para o centro, e a frota distribuída à frente dela
  let r = rumo(p, { x: 0, y: 0 }) + entre(-0.4, 0.4), fr = [Math.sin(r), -Math.cos(r)], la = [Math.cos(r), Math.sin(r)]; times[time].mae = novaNave(time, "mothership", p.x, p.y, r); let d = 200;
  ["destroyer", "medical", "frigate", "defender", "corvet", "bomber", "fighter", "scout"].forEach(function (t) {
    let n = frota[t] || 0, larg = Math.max(46, TIPOS[t].raio * 2.7), passo = Math.max(50, TIPOS[t].raio * 2.6), porLinha = Math.max(3, Math.floor(640 / larg)); for (let i = 0; i < n; i++) {
      let lin = Math.floor(i / porLinha), nesta = Math.min(porLinha, n - lin * porLinha), k = (i % porLinha - (nesta - 1) / 2) * larg, e = d + lin * passo, u = novaNave(time, t, p.x + fr[0] * e + la[0] * k, p.y + fr[1] * e + la[1] * k, r);
      if (u.T.leva) { u.leva = []; for (let q = 0; q < u.T.leva[1]; q++) { let b = novaNave(time, u.T.leva[0], u.x, u.y, 0); b.guardada = u; u.leva.push(b); } } } if (n) d += Math.ceil(n / porLinha) * passo + 26;
  });
}
function ajustarFrota(esquema, pontos) {  // reparte o orçamento conforme as proporções
  let f = {}, soma = 0, total = 0; COMPRAR.forEach(function (t) { f[t] = 0; total += (esquema[t] || 0) * TIPOS[t].custo; });
  COMPRAR.forEach(function (t) { f[t] = Math.min(MAXIMO, Math.floor((esquema[t] || 0) * pontos / total)); soma += f[t] * TIPOS[t].custo; });
  for (let q = 0; q < 300 && pontos - soma >= 2; q++) { let l = COMPRAR.filter(function (t) { return esquema[t] && f[t] < MAXIMO && TIPOS[t].custo <= pontos - soma; }), t = l.length ? l.sort(function (a, b) { return f[a] / esquema[a] - f[b] / esquema[b]; })[0] : f.scout < MAXIMO ? "scout" : null; if (!t) break; f[t]++; soma += TIPOS[t].custo; } return f;
}
function custo(f) { return COMPRAR.reduce(function (s, t) { return s + (f[t] || 0) * TIPOS[t].custo; }, 0); }
function comecar(adversarios, frota, pontos) {
  naves = []; tiros = []; raios = []; pedacos = []; faiscas = []; avisos = []; times = []; relogio = 0; let p; for (let q = 0; q < 40 && !p; q++) { criarAstros(); p = pontosDePartida(adversarios + 1); } if (!p) { astros = []; p = pontosDePartida(adversarios + 1); }
  p.sort(function () { return Math.random() - 0.5; }); let nomes = Object.keys(ESQUEMAS).sort(function () { return Math.random() - 0.5; });
  for (let i = 0; i <= adversarios; i++) {
    times.push({ i: i, viva: true, frota: [], ve: new Set(), veAstros: new Set(), tinta: TINTAS[i], ia: i ? { conhece: {}, visita: {}, atacaEm: entre(70, 170), kamikaze: entre(0.15, 0.7), esquema: nomes[(i - 1) % nomes.length] } : null });
    let e = i && {}; if (i) COMPRAR.forEach(function (t) { let b = ESQUEMAS[nomes[(i - 1) % nomes.length]][t] || 0; e[t] = b * entre(0.6, 1.4); }); criarFrota(i, i ? ajustarFrota(e, Math.round(pontos * DIFICULDADES[opcoes.dificuldade][1])) : frota, p[i]);      // cada adversário monta a sua frota com um esquema diferente
  }
  espalharAsteroides(); selecao = []; piloto = null; modo = null; mover = true; mapaAberto = false; mapa = 0; roda = 1; let m = times[0].mae; camera.x = m.x + Math.sin(m.r) * 330; camera.y = m.y - Math.cos(m.r) * 330; estado = "jogo"; olhar(); tubo.limpa(); tocar("comeca"); avisar("DESTROY EVERY ENEMY MOTHERSHIP");
}

// ======================================================================== O VOO
// Uma nave só gira com o motor ligado. Para se virar, ela precisa avançar: as curvas são arcos, mais abertos quanto maior a nave.
function gravidade(u) {                   // a soma dos puxões, e o astro que mais puxa
  let ax = 0, ay = 0, quem = null, maior = 0; astros.forEach(function (a) { let A = ASTROS[a.tipo]; if (!A.forca) return; let d = longe(a, u), k = d / a.raio; if (k > A.alcance) return; let f = A.forca / (k * k) * limite((A.alcance - k) / 0.5, 0, 1); ax += (a.x - u.x) / d * f; ay += (a.y - u.y) / d * f; if (f > maior) { maior = f; quem = a; } }); return { x: ax, y: ay, quem: quem, f: maior };
}
function folgaDe(u, a) { let A = ASTROS[a.tipo]; return A.forca ? (u.T.pequena ? a.raio * 1.2 : u.time ? a.raio * (a.tipo === "planeta" ? 2.75 : 2.35) : 0) : a.raio * 1.12 + u.T.raio + 14; }      // as naves pequenas contornam planetas e estrelas. As grandes do jogador não: cuidar delas é tarefa dele
function desviar(u, x, y, menos) {        // se há um astro no caminho, devolve um ponto ao lado dele
  let pior = null, onde = 2; astros.forEach(function (a) { if (a === menos) return; let R = folgaDe(u, a); if (!R) return; let s = doSegmento(u.x, u.y, x, y, a); if (s[0] < R && s[1] < onde) { let dentro = Math.hypot(a.x - x, a.y - y) < R; if (dentro && longe(a, u) < R * 1.15 && s[1] > 0.95) return; pior = a; onde = s[1]; } });
  if (!pior) return [x, y]; let R = folgaDe(u, pior) * 1.1, d = longe(u, pior), base = Math.atan2(u.y - pior.y, u.x - pior.x), fim = Math.atan2(y - pior.y, x - pior.x), lado = volta(fim - base) > 0 ? 1 : -1; if (Math.hypot(x - pior.x, y - pior.y) < R / 1.1 && d < R * 1.5) return [pior.x + Math.cos(fim) * R, pior.y + Math.sin(fim) * R];
  let abre = d > R ? Math.acos(R / d) : 0.35; abre = Math.min(Math.max(abre, 0.3), 1.2); return [pior.x + Math.cos(base + lado * abre) * R * 1.05, pior.y + Math.sin(base + lado * abre) * R * 1.05];
}
function guiar(u, x, y, dt, passa, forca) {      // leva a nave na direção de um ponto. passa: não freia ao chegar. Devolve a distância
  let T = u.T, d = Math.hypot(x - u.x, y - u.y), erro = volta(rumo(u, { x: x, y: y }) - u.r), max = T.vel * (forca || 1), curva = max / (T.giro * RAD), quer = max; if (Math.abs(erro) > 0.35) quer = max * (d < curva * 1.6 ? 0.22 : Math.abs(erro) > 1.2 ? 0.45 : 0.7);
  if (!passa) quer = Math.min(quer, Math.sqrt(2 * T.ace * 1.5 * Math.max(0, d - 3)) + 2); acelerar(u, quer, dt, forca); if (u.motor) virar(u, erro, dt, forca); return d;
}
function acelerar(u, quer, dt, forca) { let a = u.T.ace * (forca ? forca * 1.6 : 1); u.motor = quer > Math.min(1, u.T.vel * 0.1); u.v += limite(quer - u.v, -a * 1.7 * dt, a * dt); }
function virar(u, erro, dt, forca) { let g = u.T.giro * RAD * (forca || 1) * dt; u.r = volta(u.r + limite(erro, -g, g)); }
function parar(u, dt) { u.motor = false; u.v = Math.max(0, u.v - u.T.ace * 1.7 * dt); }
function alvoVivo(a) { return a && !a.morto && !a.inerte && !a.guardada && (a.tipo !== "beacon" || opcoes.beacons); }
function efeito(A, a) { return a.T.lenta ? A.lento : A.rapido; }

// Com o Kamikaze ligado, a nave age como sempre, até encontrar uma de classe maior: aí se lança contra ela
function procurarMaior(u) {
  if (u.ordem && u.ordem.tipo === "kamikaze") return; let c = CLASSES.indexOf(u.tipo), a = null, m = Math.max(620, u.D.visao + 60); times[u.time].ve.forEach(function (e) { let d = longe(e, u) - e.T.raio; if (d < m && alvoVivo(e) && CLASSES.indexOf(e.tipo) > c && !e.T.fixa) { m = d; a = e; } });
  if (a) { u.ordem = { tipo: "kamikaze", alvo: a, dada: tempo, volta: u.ordem }; u.passe = u.presa = null; if (!u.time) tocar("kamikaze", u); }
}
// FOLLOW: a nave acompanha outra, no seu lugar atrás dela. Desvia-se para lutar com quem chega perto, e volta
function acompanhar(u, dt) {
  let a = u.segue; if (a.guardada) a = a.guardada; if (a.morto || a.inerte) { u.segue = null; u.guarda = { x: u.x, y: u.y }; return; } u.guarda = { x: a.x, y: a.y }; if (lutar(u, dt)) { u.parada = false; return; }
  let l = times[u.time].frota.filter(function (o) { return !o.morto && o.segue === u.segue; }), i = l.indexOf(u), fila = Math.floor(i / 5), g = a.r + Math.PI + [0, 0.6, -0.6, 1.2, -1.2][i % 5], d = a.T.raio * 1.1 + u.T.raio + 34 + fila * 60, vx = Math.sin(a.r) * a.v + a.gx, vy = -Math.cos(a.r) * a.v + a.gy, anda = a.T.fixa ? 0 : Math.hypot(vx, vy), x = a.x + Math.sin(g) * d, y = a.y - Math.cos(g) * d, falta = Math.hypot(x - u.x, y - u.y);
  if (anda < Math.min(4, a.T.vel * 0.5)) { if (u.parada ? falta < 80 : falta < 22 + u.T.raio * 0.4) { u.parada = true; parar(u, dt); return; } u.parada = false; let p = desviar(u, x, y); guiar(u, p[0], p[1], dt, p[0] !== x); return; }      // a outra está parada: chega ao seu lugar e para
  u.parada = false; let p = desviar(u, x + vx * 1.3, y + vy * 1.3), passou = (x - u.x) * vx + (y - u.y) * vy < 0; guiar(u, p[0], p[1], dt, true); u.v = Math.min(u.v, passou ? Math.max(anda * 0.6, anda - falta) : anda + falta * 0.7);      // a outra anda: iguala a velocidade dela
}
function mandarSeguir(u, a) {             // sem deixar que duas naves sigam uma à outra, nem em roda
  if (u === a || u.T.fixa) return false; for (let o = a, n = 0; o && n < 60; o = o.segue, n++) if (o.segue === u) { o.segue = null; o.guarda = { x: o.x, y: o.y }; } u.segue = a; u.ordem = null; u.presa = u.passe = null; u.parada = false; return true;
}
// A borda do mundo: a nave passa um pouco do limite, em voo automático, faz meia-volta e segue para dentro. Depois retoma o que fazia
function retornar(u, dt) {
  let m = Math.hypot(u.x, u.y), dentro = Math.max(0, MUNDO - 900) / m; guiar(u, u.x * dentro, u.y * dentro, dt, true); u.passe = null; let paraDentro = Math.sin(u.r) * u.x - Math.cos(u.r) * u.y < -0.5 * m;
  if (m < MUNDO - (u === piloto || u.ordem || u.segue ? 40 : 160) && paraDentro) { u.retorno = false; if (u !== piloto && !u.ordem && !u.segue) u.guarda = { x: u.x, y: u.y }; }
}
function voar(u, dt) {
  let T = u.T, g = gravidade(u), O = u.ordem; u.puxa = g.quem && g.f > 1.5 ? g.quem : null; u.orbita = null;
  if (u.kamikaze && u !== piloto && (tempo + u.id) % 10 === 0) procurarMaior(u); O = u.ordem;
  if (u.retorno) retornar(u, dt);
  else if (u === piloto) { let k = mundo.keyMatrix, w = k.w || k.up, s = k.s || k.down, l = (k.d || k.right ? 1 : 0) - (k.a || k.left ? 1 : 0); if (w) acelerar(u, T.vel, dt); else if (s) parar(u, dt); else u.motor = false; if (w && l) { u.vr = (u.vr || 0) + (l - (u.vr || 0)) * Math.min(1, dt * 7); u.r = volta(u.r + u.vr * T.giro * RAD * dt); } else u.vr = 0; u.ordem = null; u.guarda = { x: u.x, y: u.y }; }      // nas mãos do jogador: sem motor, ela desliza em linha reta e não gira
  else if (O) seguir(u, O, dt);
  else if (u.segue) acompanhar(u, dt);
  else if (T.pequena && u.puxa && !lutar(u, dt)) orbitar(u, u.puxa, dt);
  else if (!(T.pequena && u.puxa) && !lutar(u, dt)) { let d = longe(u, u.guarda); if (!u.puxa && u.voltando && d > 40) { let p = desviar(u, u.guarda.x, u.guarda.y); guiar(u, p[0], p[1], dt); } else { u.voltando = false; parar(u, dt); if (u.puxa) u.guarda = { x: u.x, y: u.y }; } }
  let vx = Math.sin(u.r) * u.v, vy = -Math.cos(u.r) * u.v;
  if (T.pequena && u !== piloto) { let a = (g.x * Math.sin(u.r) - g.y * Math.cos(u.r)); u.gx *= 0.98; u.gy *= 0.98; if (a > 0 && O && !u.orbita) { u.gx += Math.sin(u.r) * a * dt; u.gy -= Math.cos(u.r) * a * dt; } }      // as pequenas corrigem o curso e só aproveitam o empurrão
  else { let f = Math.exp(-dt * (g.f ? 0.15 : 0.5)); let q = u.T.puxao || 1; u.gx = u.gx * f + g.x * q * dt; u.gy = u.gy * f + g.y * q * dt; }      // as grandes são puxadas. Perto demais, o motor já não vence
  u.x += (vx + u.gx) * dt; u.y += (vy + u.gy) * dt; let m = Math.hypot(u.x, u.y); if (m > MUNDO) u.retorno = true; if (m > MUNDO + 1200) { u.x *= (MUNDO + 1200) / m; u.y *= (MUNDO + 1200) / m; }
  for (let i = 0; i < astros.length; i++) {
    let a = astros[i], d = Math.hypot(a.x - u.x, a.y - u.y), A = ASTROS[a.tipo]; if (A.forca) { if (d < a.raio + T.raio * 0.3) { if (!u.time) avisar(T.nome + " LOST TO GRAVITY"); morrer(u); return; } }
    else if (d < a.raio * 0.92 + T.raio * 0.6) { let q = a.raio * 0.92 + T.raio * 0.6; u.x = a.x + (u.x - a.x) / (d || 1) * q; u.y = a.y + (u.y - a.y) / (d || 1) * q; if (u.v > 20) { ferir(u, u.v * dt * 0.09); u.v *= 1 - dt * 1.5; } }
  }
}
function orbitar(u, a, dt) {              // sem ordens perto de um planeta ou estrela, as naves pequenas entram em órbita
  let R = limite(longe(u, a), a.raio * 1.3, a.raio * 2.4), g = Math.atan2(u.y - a.y, u.x - a.x), s = u.sentido || (u.sentido = volta(u.r - (g + Math.PI)) > 0 ? -1 : 1), k = g + s * 0.3; guiar(u, a.x + Math.cos(k) * R + (a.vx || 0), a.y + Math.sin(k) * R + (a.vy || 0), dt, true, 0.8); u.orbita = a; u.guarda = { x: u.x, y: u.y };
}
function seguir(u, O, dt) {
  O.t = (O.t || 0) + dt;
  if (O.tipo === "ir") {
    let x = O.x, y = O.y, perto = 6 + u.T.raio * 0.35; if (O.junto) { if (O.junto.morto || O.junto.guardada) { u.ordem = null; return; } x = O.junto.x; y = O.junto.y; perto = O.recolhe ? 26 : O.junto.T.raio + u.T.raio + 34; }
    let p = desviar(u, x, y), direto = p[0] === x && p[1] === y, d; if (direto && O.junto && Math.hypot(x - u.x, y - u.y) < perto + 60 && !O.recolhe) { let q = Math.hypot(x - u.x, y - u.y) || 1; p = [x + (u.x - x) / q * perto * 0.9, y + (u.y - y) / q * perto * 0.9]; } d = guiar(u, p[0], p[1], dt, !direto); let resta = Math.hypot(x - u.x, y - u.y);
    if (resta < perto || (direto && resta < perto * 4 + 30 && u.v < 5 && O.t > 3)) { if (O.solta) soltar(u, O.solta); if (O.recolhe) recolher(u, O.recolhe); u.guarda = { x: u.x, y: u.y }; u.ordem = null; u.sentido = 0; if (!u.time) tocar("chegou", u); }
  } else if (O.tipo === "atacar") {
    if (!alvoVivo(O.alvo)) { u.ordem = null; u.guarda = { x: u.x, y: u.y }; return; } if (times[u.time].ve.has(O.alvo)) { O.x = O.alvo.x; O.y = O.alvo.y; investir(u, O.alvo, dt); } else { let p = desviar(u, O.x, O.y); guiar(u, p[0], p[1], dt, true); if (Math.hypot(O.x - u.x, O.y - u.y) < 140) { u.ordem = null; u.guarda = { x: u.x, y: u.y }; } }      // sumiu de vista: vai até onde o viu pela última vez
  } else if (O.tipo === "fugir") {
    let p = desviar(u, O.x, O.y); guiar(u, p[0], p[1], dt, true); if (O.t > O.dura || Math.hypot(O.x - u.x, O.y - u.y) < 80) { u.ordem = O.volta; if (!O.volta) u.guarda = { x: u.x, y: u.y }; }
  } else if (O.tipo === "kamikaze") {
    if (!alvoVivo(O.alvo)) { u.ordem = O.volta || null; if (!O.volta) u.guarda = { x: u.x, y: u.y }; return; }
    if (u.kamikaze) { O.some = times[u.time].ve.has(O.alvo) ? 0 : (O.some || 0) + dt; if (O.some > 2) { u.ordem = O.volta || null; if (!O.volta) u.guarda = { x: u.x, y: u.y }; return; } }      // o alvo fugiu de vista: a nave volta ao que fazia
    let p = desviar(u, O.alvo.x, O.alvo.y); guiar(u, p[0], p[1], dt, true, 1.55); if (longe(u, O.alvo) < O.alvo.T.raio * 0.62 + u.T.raio * 0.6) colidir(u, O.alvo);
  }
}
function investir(u, a, dt) {             // como cada arma se aproxima do alvo
  let A = u.T.arma, d = longe(u, a), p; if (!A) { if (d > 300) { p = desviar(u, a.x, a.y); guiar(u, p[0], p[1], dt); } else parar(u, dt); return; }
  if (A.modo === "todos") { if (d > A.alcance * 0.72 + a.T.raio * 0.5) { p = desviar(u, a.x, a.y); guiar(u, p[0], p[1], dt, true); } else parar(u, dt); return; }
  if (A.modo === "raio") { let e = Math.abs(volta(rumo(u, a) - u.r)); if (!efeito(A, a) || !livre(u, a)) { p = desviar(u, a.x, a.y); guiar(u, p[0], p[1], dt, true); } else if (e > 0.012) { guiar(u, a.x, a.y, dt, true); u.v = Math.min(u.v, u.T.vel * 0.35); } else parar(u, dt); return; }      // a Frigate não precisa chegar perto: basta alinhar-se
  // caças: mergulham atirando, passam pelo alvo, afastam-se e voltam
  if (u.passe) { let q = Math.hypot(u.passe.x - u.x, u.passe.y - u.y); p = desviar(u, u.passe.x, u.passe.y); guiar(u, p[0], p[1], dt, true); u.passe.t -= dt; if (q < 60 || u.passe.t < 0) u.passe = null; return; }
  p = desviar(u, a.x, a.y); guiar(u, p[0], p[1], dt, true); if (d < a.T.raio * 0.7 + u.T.raio + 34) { let g = u.r + entre(-0.7, 0.7), l = A.alcance * 0.9 + a.T.raio; u.passe = { x: u.x + Math.sin(g) * l, y: u.y - Math.cos(g) * l, t: 4 }; }
}
function lutar(u, dt) {                   // sem ordens, uma nave que só atira para a frente vai atrás de quem aparece, mas não se afasta demais do seu posto
  let A = u.T.arma; if (!A || A.modo === "todos") return false; let a = u.presa, longo = A.modo === "raio", max = longo ? 1e9 : Math.max(560, u.D.visao + 60); if (!alvoVivo(a) || !times[u.time].ve.has(a) || !longo && longe(a, u.guarda) > Math.max(560, u.D.visao) + 380 || longo && !livre(u, a)) { a = null; let m = 1e9; if ((tempo + u.id) % 12 === 0) times[u.time].ve.forEach(function (e) { let d = longe(e, u), q = efeito(A, e); if (d < max && q && d / (0.3 + q) < m && alvoVivo(e) && (!longo || livre(u, e))) { m = d / (0.3 + q); a = e; } }); u.presa = a; }
  if (!a) { if (u.lutava) { u.lutava = false; u.voltando = !longo; if (longo) u.guarda = { x: u.x, y: u.y }; u.passe = null; } return false; } u.lutava = true; investir(u, a, dt); return true;
}

// ======================================================================== O COMBATE
function livre(u, a) { for (let i = 0; i < astros.length; i++) { let o = astros[i]; if (o.x + o.raio < Math.min(u.x, a.x) || o.x - o.raio > Math.max(u.x, a.x) || o.y + o.raio < Math.min(u.y, a.y) || o.y - o.raio > Math.max(u.y, a.y)) continue; if (doSegmento(u.x, u.y, a.x, a.y, o)[0] < o.raio * 0.85) return false; } return true; }      // os asteroides servem de abrigo: nada os atravessa
function atirar(u, dt) {
  let A = u.T.arma; if (u.combate > 0) u.combate -= dt; if (u.T.cura) curar(u, dt); if (!A) return; u.espera -= dt;
  if ((tempo + u.id) % 8 === 0) { let l = []; times[u.time].ve.forEach(function (e) { if (!alvoVivo(e)) return; let d = longe(e, u) - e.T.raio * 0.7, q = efeito(A, e); if (q && d < A.alcance && livre(u, e)) l.push([d / (0.3 + q), e]); }); l.sort(function (a, b) { return a[0] - b[0]; }); u.mira = l.map(function (q) { return q[1]; }); if (l.length) u.combate = 2; }
  u.mira = u.mira.filter(alvoVivo); if (!u.mira.length) { u.carga = 0; if (A.modo === "gira") u.r = volta(u.r + 0.35 * dt); return; }
  if (A.modo === "todos") { if (u.espera > 0) return; u.espera = A.espera * entre(0.85, 1.15); for (let i = 0; i < Math.min(A.n, u.mira.length * 3); i++) { let a = u.mira[i % u.mira.length], g = rumo(u, a), k = Math.min(u.T.raio * 0.55, 60), lado = (i % 2 ? 1 : -1) * k * 0.7; novoTiro(u, a, u.x + Math.sin(g) * k + Math.cos(g) * lado, u.y - Math.cos(g) * k + Math.sin(g) * lado, 900, A.dano); } tocar("tiro", u); return; }
  let a = u.mira[0], erro; if (A.modo === "gira") { erro = volta(rumo(u, a) - u.r); virar(u, erro, dt); } else { let m = 9; u.mira.forEach(function (q) { let e = Math.abs(volta(rumo(u, q) - u.r)); if (e < m) { m = e; a = q; } }); } erro = Math.abs(volta(rumo(u, a) - u.r)); let cone = (A.cone || 0.8) * RAD + Math.atan(a.T.raio * 0.5 / Math.max(30, longe(u, a)));
  if (A.modo === "raio") { if (u.espera > 0) return; if (erro < cone) { if (!u.carga) tocar("carrega", u); u.carga += dt / A.carga; if (u.carga >= 1) { u.carga = 0; u.espera = A.espera; disparar(u, A, a); } } else u.carga = 0; return; }
  if (u.espera > 0 || erro > cone) return; u.espera = A.espera * entre(0.9, 1.1); membros(u).forEach(function (p) { let q = noMundo(u, p); novoTiro(u, a, q[0], q[1], A.tiro, A.dano, A.bomba); }); tocar(A.bomba ? "bomba" : "tiro", u);
}
function noMundo(u, p) { let c = Math.cos(u.r), s = Math.sin(u.r); return [u.x + p[0] * c - p[1] * s, u.y + p[0] * s + p[1] * c]; }
function membros(u) {                     // um esquadrão são várias naves: cada uma tem a sua arma, e elas caem uma a uma
  let P = u.D.partes; if (!u.D.centros) u.D.centros = P.map(function (l) { let x = 0, y = 0, n = 0; l.forEach(function (t) { t.forEach(function (p) { x += p[0]; y += p[1]; n++; }); }); return [x / n, y / n - 5]; }); return esquadrao(u) ? u.D.centros.slice(0, vivos(u)) : [[0, -u.T.raio * 0.6]];
}
function esquadrao(u) { return u.tipo === "fighter" || u.tipo === "bomber" || u.tipo === "defender"; }
function vivos(u) { return Math.max(1, Math.ceil(u.vida / u.T.vida * u.D.partes.length)); }
function novoTiro(u, a, x, y, vel, dano, bomba) { let d = Math.hypot(a.x - x, a.y - y), t = d / vel, ax = a.x + Math.sin(a.r) * a.v * t + entre(-1, 1) * a.T.raio * 0.4, ay = a.y - Math.cos(a.r) * a.v * t + entre(-1, 1) * a.T.raio * 0.4, g = Math.atan2(ay - y, ax - x); tiros.push({ x: x, y: y, vx: Math.cos(g) * vel, vy: Math.sin(g) * vel, vida: t + 0.25, dano: dano * efeito(u.T.arma, a), de: u, alvo: a, time: u.time, bomba: bomba }); }
function disparar(u, A, alvo) {           // o canhão da Frigate: a qualquer distância, atravessa todos os que estão na linha, até o primeiro asteroide
  let g = rumo(u, alvo), fx = Math.sin(g), fy = -Math.cos(g), L = longe(u, alvo) + 900, visto = !u.time, x = u.x + fx * 28, y = u.y + fy * 28; astros.forEach(function (o) { let dx = o.x - x, dy = o.y - y, t = dx * fx + dy * fy, d = Math.abs(dx * fy - dy * fx), r = o.raio * 0.9; if (t > 0 && d < r) L = Math.min(L, Math.max(10, t - Math.sqrt(r * r - d * d))); });
  naves.forEach(function (e) { if (e.time === u.time || !alvoVivo(e)) return; let dx = e.x - x, dy = e.y - y, t = dx * fx + dy * fy; if (t > 0 && t < L + e.T.raio * 0.5 && Math.abs(dx * fy - dy * fx) < e.T.raio * 0.7 + 7) { let q = efeito(A, e); if (!q) return; if (!e.time || times[0].ve.has(e)) visto = true; ferir(e, A.dano * q, u); faiscar(e.x, e.y, 12); } }); raios.push({ x: x, y: y, fx: x + fx * L, fy: y + fy * L, t: 0, time: u.time, visto: visto }); tocar("raio", u);
}
function moverTiros(dt) {
  tiros = tiros.filter(function (t) { t.x += t.vx * dt; t.y += t.vy * dt; t.vida -= dt; let a = t.alvo; if (alvoVivo(a) && Math.hypot(a.x - t.x, a.y - t.y) < a.T.raio * 0.8 + 5) { ferir(a, t.dano, t.de); if (Math.random() < 0.4 || t.bomba) faiscar(t.x, t.y, t.bomba ? 6 : 2); return false; } return t.vida > 0; });
  raios = raios.filter(function (r) { return (r.t += dt) < 0.32; });
}
function curar(u, dt) { if ((tempo + u.id) % 20) return; let m = null, pior = 1; times[u.time].frota.forEach(function (a) { if (a === u || a.morto || a.guardada || a.vida >= a.T.vida || longe(a, u) > u.D.visao + a.T.raio * 0.6) return; let k = a.vida / a.T.vida; if (k < pior) { pior = k; m = a; } }); u.paciente = m; if (m) m.vida = Math.min(m.T.vida, m.vida + u.T.cura / 3); }      // a Medical Frigate recupera a nave mais ferida em volta
function fugir(u, de) {                   // um Scout atacado larga o que fazia, foge para um lado qualquer e depois retoma a ordem que tinha
  let O = u.ordem; if (O && O.tipo === "fugir") { if (O.t > 1.2) O.dura = O.t + 2; return; } let a = 0, x, y, base = rumo(de, u); for (let q = 0; q < 12; q++) { a = base + entre(-1.5, 1.5); x = u.x + Math.sin(a) * 1700; y = u.y - Math.cos(a) * 1700; if (Math.hypot(x, y) < MUNDO && !perigoEm(x, y)) break; } u.ordem = { tipo: "fugir", x: x, y: y, dura: entre(2.2, 3.6), volta: O || null };
}
function ferir(u, d, de) {
  if (u.morto || u.inerte) return; let n = esquadrao(u) ? vivos(u) : 0; u.vida -= d; u.ferida = 12; u.combate = Math.max(u.combate, 1); if (u.tipo === "mothership" && !u.time && tempo - (u.avisou || -999) > 900) { u.avisou = tempo; avisar("MOTHERSHIP UNDER ATTACK"); tocar("alarme"); }
  if (de && u.T.arma && !u.presa && alvoVivo(de) && efeito(u.T.arma, de)) { if (times[u.time].ve.has(de)) u.presa = de; else if (!u.ordem && u !== piloto && u.T.arma.modo === "frente" && longe(u, de) < 1100) u.ordem = { tipo: "atacar", alvo: de, x: de.x, y: de.y }; }      // quem é atingido revida, e vai atrás de quem não vê
  if (de && u.T.foge && !u.kamikaze && u !== piloto && u.vida > 0) fugir(u, de);
  if (u.vida <= 0) morrer(u); else if (n && vivos(u) < n) for (let i = vivos(u); i < n; i++) { let q = noMundo(u, u.D.centros ? u.D.centros[i] : [0, 0]); despedacar(u, [u.D.partes[i]]); faiscar(q[0], q[1], 5); tocar("estala", u); }
}
function colidir(u, a) { let k = u.T.kam * (a.tipo === "mothership" ? a.T.vida : 3 * TIPOS.destroyer.vida) * (esquadrao(u) ? vivos(u) / u.D.partes.length : 1); faiscar(u.x, u.y, 26); ferir(a, k); u.vida = 0; morrer(u, true); }      // o Kamikaze: um esquadrão desfalcado causa menos estrago
function morrer(u) {
  if (u.morto) return; u.morto = true; u.vida = 0; despedacar(u, esquadrao(u) ? u.D.partes.slice(0, 1) : u.D.partes); faiscar(u.x, u.y, 10 + u.T.raio * 0.5); tocar(u.T.raio > 40 ? "estrondo" : "explode", u); (u.leva || []).forEach(function (b) { b.morto = true; b.guardada = null; naves.splice(naves.indexOf(b), 1); }); naves.splice(naves.indexOf(u), 1); if (u === piloto) piloto = null; selecao = selecao.filter(function (s) { return s !== u; });
  if (u.tipo !== "mothership") return; let T = times[u.time]; T.viva = false; T.frota.forEach(function (n) { n.inerte = true; n.motor = false; n.ordem = null; n.mira = []; }); tubo.clarao = 0.35; for (let i = 0; i < 4; i++) faiscar(u.x + entre(-90, 90), u.y + entre(-50, 50), 20);      // sem a nave-mãe, todas param de funcionar
  if (!u.time) { estado = "derrota"; fimEm = tempo; piloto = null; selecao = []; tocar("perde"); } else { avisar("OPPONENT " + u.time + " DEFEATED"); if (times.slice(1).every(function (t) { return !t.viva; })) { estado = "vitoria"; fimEm = tempo; tocar("vence"); } }
}
function despedacar(u, partes) { let c = Math.cos(u.r), s = Math.sin(u.r); partes.forEach(function (ls) { ls.forEach(function (l) { let passo = l.length > 9 ? 2 : 1; for (let i = passo; i < l.length; i += passo) { let p = l[i - passo], q = l[i], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; pedacos.push({ a: [p[0] - mx, p[1] - my], b: [q[0] - mx, q[1] - my], x: u.x + mx * c - my * s, y: u.y + mx * s + my * c, r: u.r, vr: entre(-3, 3), vx: Math.sin(u.r) * u.v * 0.4 + entre(-40, 40), vy: -Math.cos(u.r) * u.v * 0.4 + entre(-40, 40), t: 0, vida: entre(0.8, 2.2), tinta: TINTAS[u.time] }); } }); }); if (pedacos.length > 260) pedacos.splice(0, pedacos.length - 260); }
function faiscar(x, y, n) { if (faiscas.length > 300) return; for (let i = 0; i < n; i++) { let a = entre(0, PI2), v = entre(20, 90 + n * 6); faiscas.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, vida: entre(0.25, 0.9) }); } }

// ---- Sentry e Beacon: saem de uma nave, ficam onde ela os deixa, e ela pode recolhê-los ----
function soltar(u, b) { if (!u.leva || b.morto || b.guardada !== u) return; b.guardada = null; u.leva.splice(u.leva.indexOf(b), 1); b.x = u.x - Math.sin(u.r) * (u.T.raio + 10); b.y = u.y + Math.cos(u.r) * (u.T.raio + 10); b.guarda = { x: b.x, y: b.y }; b.r = u.r; tocar("solta", u); }
function recolher(u, b) { if (b.morto || b.guardada || b.time !== u.time) return; b.guardada = u; b.ordem = null; b.mira = []; b.vida = b.T.vida; u.leva.push(b); selecao = selecao.filter(function (s) { return s !== b; }); tocar("solta", u); }

// ======================================================================== A VISÃO
// Cada time enxerga a soma do que as suas naves enxergam. O que sai da vista some, da tela e do mapa.
function olhar() {
  times.forEach(function (T) {
    T.ve.clear(); T.veAstros.clear(); if (!T.viva) return; T.frota.forEach(function (u) {
      if (u.morto || u.guardada) return; let v = u.D.visao; naves.forEach(function (e) { if (e.time === T.i || e.guardada || T.ve.has(e)) return; let dx = e.x - u.x, dy = e.y - u.y, r = v + e.T.raio * 0.5; if (dx * dx + dy * dy < r * r) T.ve.add(e); });
      astros.forEach(function (a) { if (!T.veAstros.has(a) && Math.hypot(a.x - u.x, a.y - u.y) - a.raio < v) T.veAstros.add(a); });
    });
  });
}

// ======================================================================== OS ADVERSÁRIOS
// Cada um só sabe o que as suas naves viram. Exploram, guardam a nave-mãe e, quando acham outra, atacam. Também lutam entre si.
function pesada(u) { return u.tipo === "frigate" || u.tipo === "destroyer"; }      // lentas demais para o assalto: vão por conta própria, e as Frigates atiram de longe
function pensar(T) {
  let I = T.ia, mae = T.mae, meus = T.frota.filter(function (u) { return !u.morto && !u.guardada; }), t = relogio, setor = function (x, y) { return Math.round(x / 2600) + "," + Math.round(y / 2600); }, perigo = null, menor = 1900;
  T.ve.forEach(function (e) { if (!alvoVivo(e)) return; if (e.tipo === "mothership") I.conhece[e.time] = { alvo: e, x: e.x, y: e.y }; else if (!I.pista || t - I.pista.t > 20) I.pista = { x: e.x, y: e.y, t: t }; let d = longe(e, mae); if (d < menor) { menor = d; perigo = e; } });
  meus.forEach(function (u) { if (u.tipo !== "beacon") I.visita[setor(u.x, u.y)] = t; });
  let novoLugar = function () { let m = null, q = 1e9; for (let i = 0; i < 9; i++) { let a = entre(0, PI2), d = Math.sqrt(Math.random()) * MUNDO * 0.95, x = Math.sin(a) * d, y = Math.cos(a) * d, k = (I.visita[setor(x, y)] || -200) + Math.hypot(x - mae.x, y - mae.y) / 400; if (k < q && !perigoEm(x, y)) { q = k; m = { tipo: "ir", x: x, y: y }; } } return m || { tipo: "ir", x: mae.x, y: mae.y }; };
  let presas = Object.keys(I.conhece).filter(function (k) { return times[k].viva; }).map(function (k) { return I.conhece[k]; }).sort(function (a, b) { return Math.hypot(a.x - mae.x, a.y - mae.y) - Math.hypot(b.x - mae.x, b.y - mae.y); }), alvo = presas[0], hora = t > I.atacaEm;
  // o assalto: quem ataca se reúne a certa distância da nave-mãe encontrada, e só então avança junto
  let forca = meus.filter(function (u) { return u.papel === "ataca" && u.T.arma && !pesada(u); }), S = I.assalto; if (S && (!alvoVivo(S.alvo.alvo) || !times[S.alvo.alvo.time].viva || !forca.length)) S = I.assalto = null;
  if (!S && hora && alvo && forca.length) { let d = Math.hypot(alvo.x - mae.x, alvo.y - mae.y), k = Math.max(0, d - 2300) / d, l = { x: mae.x + (alvo.x - mae.x) * k, y: mae.y + (alvo.y - mae.y) * k }; for (let q = 0; q < 20 && perigoEm(l.x, l.y); q++) { let a = entre(0, PI2); l = { x: alvo.x + Math.sin(a) * 2500, y: alvo.y + Math.cos(a) * 2500 }; } S = I.assalto = { alvo: alvo, x: l.x, y: l.y, desde: t, vai: false }; forca.forEach(function (u) { if (!(u.combate > 0)) u.ordem = null; }); }
  if (S && !S.vai && (forca.filter(function (u) { return longe(u, S) < 900; }).length > forca.length * 0.75 || t - S.desde > 210)) { S.vai = true; forca.forEach(function (u) { u.ordem = null; }); }
  if (!forca.length && t > 300) { let g = meus.filter(function (u) { return u.papel === "guarda"; }); if (g.length > 2) g.slice(1).forEach(function (u) { u.papel = "ataca"; u.ordem = null; }); else if (alvo && !perigo && !mae.ordem) mae.ordem = { tipo: "atacar", alvo: alvo.alvo, x: alvo.x, y: alvo.y }; }      // sem mais ninguém, vai a guarda, e por fim a própria nave-mãe
  if (S && S.vai) forca.forEach(function (u) { if (S.vai && u.T.kam && u.tipo !== "destroyer" && times[T.i].ve.has(S.alvo.alvo) && u.combate > 0 && S.alvo.alvo.vida < forca.length * 220 && Math.random() < I.kamikaze * 0.12) u.ordem = { tipo: "kamikaze", alvo: S.alvo.alvo }; });
  meus.forEach(function (u) {
    if (u.T.fixa || u === mae) return; let O = u.ordem, longeDeCasa = longe(u, mae); if (!u.papel) u.papel = u.tipo === "scout" ? "explora" : u.tipo === "defender" || u.tipo === "corvet" && Math.random() < 0.6 || u.tipo === "fighter" && Math.random() < 0.25 ? "guarda" : "ataca";
    if (O && O.tipo === "kamikaze") return;
    if (u.combate > 0 && u.T.kam && u.T.arma && u.tipo !== "medical" && u.vida < u.T.vida * 0.45 && Math.random() < I.kamikaze * 0.3) { let g = u.mira.filter(function (a) { return a.tipo === "mothership" || a.tipo === "destroyer"; })[0]; if (g) { u.ordem = { tipo: "kamikaze", alvo: g }; return; } }      // quase perdida, a nave pode se sacrificar
    if (perigo && u.T.arma && (u.papel === "guarda" || longeDeCasa < 4200) && !(O && O.tipo === "atacar" && O.alvo === perigo)) { u.ordem = { tipo: "atacar", alvo: perigo, x: perigo.x, y: perigo.y }; return; }
    if (O) return;
    if (u.papel === "explora" && hora && alvo && !T.ve.has(alvo.alvo) && !meus.some(function (o) { return o !== u && o.espia > t; }) && u.vida > 120) { u.espia = t + 40; let a = entre(0, PI2); u.ordem = { tipo: "ir", x: alvo.x + Math.sin(a) * 800, y: alvo.y + Math.cos(a) * 800 }; return; }      // um Scout vai vigiar a nave-mãe encontrada, para as Frigates terem em que mirar
    if (u.papel === "explora") { let b = u.leva && u.leva[0]; if (b && longeDeCasa > 2500 && Math.random() < 0.55 && !meus.some(function (o) { return o.tipo === "beacon" && longe(o, u) < 1500; })) soltar(u, b); u.ordem = novoLugar(); return; }
    if (u.tipo === "defender" && u.leva.length) { let a = mae.r + entre(-1.5, 1.5), d = entre(330, 620); u.ordem = { tipo: "ir", x: mae.x + Math.sin(a) * d, y: mae.y - Math.cos(a) * d, solta: u.leva[0] }; return; }
    if (u.papel === "guarda") { if (longeDeCasa > 900) { let a = entre(0, PI2); u.ordem = { tipo: "ir", x: mae.x + Math.sin(a) * 480, y: mae.y + Math.cos(a) * 480 }; } return; }
    if (u.tipo === "medical") { let g = meus.filter(function (o) { return o.tipo === "destroyer" || o.tipo === "frigate"; })[0] || mae; if (longe(g, u) > 260) u.ordem = { tipo: "ir", junto: g }; return; }
    if (pesada(u) && hora && alvo) { u.ordem = { tipo: "atacar", alvo: alvo.alvo, x: alvo.x, y: alvo.y }; return; }
    if (I.assalto && u.T.arma && !pesada(u)) { let S = I.assalto; if (S.vai) u.ordem = { tipo: "atacar", alvo: S.alvo.alvo, x: S.alvo.x, y: S.alvo.y }; else if (longe(u, S) > 500) u.ordem = { tipo: "ir", x: S.x + entre(-330, 330), y: S.y + entre(-330, 330) }; return; }
    if (hora && I.pista && t - I.pista.t < 40 && Math.random() < 0.3) { u.ordem = { tipo: "ir", x: I.pista.x + entre(-300, 300), y: I.pista.y + entre(-300, 300) }; return; }
    if ((u.tipo === "fighter" || u.tipo === "bomber") && t > I.atacaEm * 0.6 || t > I.atacaEm * 2) u.ordem = novoLugar();
  });
}

// ======================================================================== UM PASSO DO JOGO
function passo(dt) {
  tempo++; relogio += dt; astros.forEach(function (a) { girarPlaneta(a, dt); }); let vivas = naves.slice();
  vivas.forEach(function (u) { if (u.morto || u.guardada) return; if (u.ferida) u.ferida--; if (u.inerte) { u.v *= 0.995; u.x += (Math.sin(u.r) * u.v + u.gx) * dt; u.y += (-Math.cos(u.r) * u.v + u.gy) * dt; return; } if (!u.T.fixa) voar(u, dt); else { let g = gravidade(u); if (g.f && g.quem && longe(u, g.quem) < g.quem.raio) { morrer(u); return; } } if (!u.morto) atirar(u, dt); });
  naves.forEach(function (u) { if (u.guardada) { u.x = u.guardada.x; u.y = u.guardada.y; } }); moverTiros(dt); if (tempo % 14 === 0) olhar();
  if (estado === "jogo" || estado === "derrota") times.forEach(function (T) { if (T.ia && T.viva && (tempo + T.i * 13) % 60 === 0) pensar(T); });
  pedacos = pedacos.filter(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; return (p.t += dt) < p.vida; }); faiscas = faiscas.filter(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy *= 0.97; return (p.t += dt) < p.vida; });
}
function avisar(t) { avisos.push({ texto: t, t: 0 }); if (avisos.length > 3) avisos.shift(); }

// ======================================================================== O TUBO
// Tudo o que se move passa pela memória: a cada quadro, as linhas vão para o começo dela, e desenhar é riscar de novo a memória,
// do quadro mais velho, já quase apagado, ao mais novo. Planetas, mapa e letras são riscados só no quadro de agora.
const CORES = {      // o fósforo aceso e a cauda. No colorido, cada jogador tem o seu par
  colorido: { nome: "Colorido", aceso: "#eaf2ff", cauda: "#6f8fd8", nave: ["#d2fbff", "#00b4e6"], adv1: ["#ffd0dc", "#ff2f62"], adv2: ["#fff0c8", "#ff9d00"], adv3: ["#f1d3ff", "#b04dff"], adv4: ["#d8ffd9", "#1fc24a"], astro: ["#c9d3ea", "#6b7fae"], brasa: ["#ffe2b8", "#ff5a1f"], cura: ["#d4ffdc", "#12c24a"] },
  branco: { nome: "Branco azulado", aceso: "#f2f8ff", cauda: "#4d7dff" }, verde: { nome: "Verde", aceso: "#d4ffdc", cauda: "#12c24a" }, ambar: { nome: "Âmbar", aceso: "#fff0c8", cauda: "#ff8a00" }
};
let opcoes = { cor: "colorido", rastro: 45, halo: 60, vidro: true, som: true, volume: "medio", velocidade: "1", dificuldade: "normal", beacons: false, cenario: true };
try { Object.assign(opcoes, JSON.parse(localStorage.getItem("starchess:ajustes")) || {}); } catch (e) {} if (!CORES[opcoes.cor]) opcoes.cor = "colorido"; if (!DIFICULDADES[opcoes.dificuldade]) opcoes.dificuldade = "normal";
function guardar() { try { localStorage.setItem("starchess:ajustes", JSON.stringify(opcoes)); } catch (e) {} }
const FOSFORO = { clarao: 0.5, cai: 2.2, cauda: 0.34, some: 0.016, guarda: 90 };
let tubo = { memoria: [], clarao: 0, media: 0.016, folga: 1, antes: 0, tons: {}, papel: "#000000", limpa: function () { this.memoria = []; } };
function rgb(c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }
function cor(tinta, n) {                  // da cor acesa à da cauda, em 24 passos. Sem o vidro, uma cor que se leia em qualquer fundo
  let C = CORES[opcoes.cor], par = C[tinta] || [C.aceso, C.cauda]; if (!opcoes.vidro) return C[tinta] ? C[tinta][1] : opcoes.cor === "verde" || opcoes.cor === "ambar" ? C.cauda : tubo.papel; let id = par.join(), k = Math.min(23, Math.round(n * 1.6));
  if (!tubo.tons[id]) { let a = rgb(par[0]), b = rgb(par[1]); tubo.tons[id] = Array.from({ length: 24 }, function (v, i) { let u = 1 - Math.pow(1 - i / 23, 2); return "rgb(" + a.map(function (x, j) { return Math.round(x + (b[j] - x) * u); }) + ")"; }); } return tubo.tons[id][k];
}
function brilho(n) { let p = opcoes.rastro / 100; return n === 0 ? 1 : !p ? 0 : FOSFORO.clarao * Math.exp(-n / FOSFORO.cai) * Math.min(1, p * 3) + FOSFORO.cauda * Math.exp(-n / (3 + p * p * 58)); }

// ---- as letras: pares de algarismos (x de 0 a 4, y de 0 a 7); no espaço, o feixe se apaga e muda de lugar ----
const LETRAS = { A: "0602204246 0444", B: "06003041423303 3344453606", C: "40000646", D: "00204244260600", E: "40000646 0333", F: "400006 0333", G: "41400006464323", H: "0006 4046 0343", I: "0040 2026 0646", J: "40460604", K: "0006 400346", L: "000646", M: "0600224046", N: "06004640", O: "0040460600", P: "0600404303", Q: "004044260600 2446", R: "0600404303 1346", S: "400003434606", T: "0040 2026", U: "00064640", V: "002640", W: "0006244640", X: "0046 4006", Y: "002240 2226", Z: "00400646",
  0: "0040460600", 1: "2026", 2: "004043030646", 3: "00404606 0343", 4: "000343 4046", 5: "400003434606", 6: "0006464303", 7: "004046", 8: "0040460600 0343", 9: "4303004046", "-": "1333", "+": "0343 2125", "/": "0640", "%": "0640 0010110100 3545463635", ".": "2526", ":": "2122 2425", ">": "014305" };
function largura(t, tam) { return (t.length * 6 - 2) * tam / 6; }
function escrever(P, t, x, y, tam, alinha) { let u = tam / 6; x -= largura(t, tam) * (alinha || 0); for (let i = 0; i < t.length; i++) (LETRAS[t[i]] || "").split(" ").forEach(function (l) { for (let k = 0; k < l.length; k += 2) P[k ? "lineTo" : "moveTo"](x + (i * 6 + +l[k]) * u, y + l[k + 1] * u); }); }

// ---- o que é riscado neste quadro: uma camada fixa na tela, em grupos de tinta e força ----
let fixos = {};
function fixo(tinta, forca) { let k = tinta + ":" + forca; return (fixos[k] || (fixos[k] = { p: new Path2D(), tinta: tinta, forca: forca })).p; }
function riscar(P, linhas, x, y, e, r) { let c = Math.cos(r || 0) * e, s = Math.sin(r || 0) * e; linhas.forEach(function (l) { l.forEach(function (p, i) { P[i ? "lineTo" : "moveTo"](x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c); }); }); }
function caixa(P, x, y, w, h) { P.moveTo(x, y); P.lineTo(x + w, y); P.lineTo(x + w, y + h); P.lineTo(x, y + h); P.closePath(); }
function roda12(P, x, y, r, n) { n = n || 24; for (let i = 0; i <= n; i++) P[i ? "lineTo" : "moveTo"](x + Math.cos(i / n * PI2) * r, y + Math.sin(i / n * PI2) * r); }

// ======================================================================== A CENA
let mundo = newAstrObj(), foco = newAstrObj(), palco = null; mundo.materialState = "gaseous"; foco.materialState = "gaseous";
const noCanvas = !!document.getElementById("viewport"), noDedo = matchMedia("(hover: none) and (pointer: coarse)").matches;
// camera é onde o jogador está no jogo; vista é o que a tela mostra: a câmera, ou o caminho entre ela e o mundo inteiro
let vista = { x: 0, y: 0, z: 1 };
let camera = { x: 0, y: 0, z: 1 }, tela = { l: 0, t: 0, w: 1000, h: 700, x: 0, y: 0 }, roda = 1, mapaAberto = false, mapa = 0, selecao = [], piloto = null, modo = null, mover = true, botoes = [], laco = null, marcas = [];
function escalaTela() { return Math.max(0.6, Math.min(1.5, Math.min(tela.h / 1018, tela.w / 1000 + 0.12))); }
function olharDeLonge() {                 // o mapa é o próprio jogo, visto de muito longe: o mundo inteiro cabe no círculo
  if (!mapa) { ceu.x0 = camera.x; ceu.y0 = camera.y; }      // com o mundo inteiro à vista, a tela não anda, e o céu também não: ele fica onde estava e só acompanha a câmera na volta
  mapa = limite(mapa + (mapaAberto && estado === "jogo" ? 0.034 : -0.04), 0, 1); let q = mapa * mapa * (3 - 2 * mapa), L = lugarDoMapa(), k = L.R * 457 / 483 / MUNDO, z = camera.z * Math.pow(k / camera.z, q), s = q; ceu.x = camera.x + (ceu.x0 - camera.x) * s; ceu.y = camera.y + (ceu.y0 - camera.y) * s; let t = q ? (1 / z - 1 / camera.z) / (1 / k - 1 / camera.z) : 0; vista.z = z; vista.x = camera.x + ((tela.x - L.x) / k - camera.x) * t; vista.y = camera.y + ((tela.y - L.y) / k - camera.y) * t;
}
function zoomQuer() { return ZOOM * escalaTela() * roda; }
function naTela(o) { return [tela.x + (o.x - vista.x) * vista.z, tela.y + (o.y - vista.y) * vista.z]; }
function doMundo(x, y) { return { x: vista.x + (x - tela.x) / vista.z, y: vista.y + (y - tela.y) / vista.z }; }
function vejo(u) { return u.time === 0 || times[0].ve.has(u) || estado !== "jogo"; }
const LONGE = 0.09;                       // com menos zoom do que isto, as naves dão lugar aos seus símbolos
function capturar() {                     // junta as linhas de tudo o que se move e está à vista
  let q = { n: tempo, g: {}, pesos: 0 }, mx = tela.w / 2 / vista.z, my = tela.h / 2 / vista.z, G = function (t) { return q.g[t] || (q.g[t] = { p: new Path2D(), pontos: [] }); }, cabe = function (o, r) { return Math.abs(o.x - vista.x) < mx + r && Math.abs(o.y - vista.y) < my + r; };
  naves.forEach(function (u) {
    if (u.guardada || u.inerte || vista.z < LONGE || !cabe(u, u.T.raio * 1.5) || !vejo(u)) return; let g = G(TINTAS[u.time]), P = esquadrao(u) ? u.D.partes.slice(0, vivos(u)) : u.D.partes; P.forEach(function (l) { q.pesos += 6; riscar(g.p, l, u.x, u.y, 1, u.r); });
    if (u.motor && tempo % 4 < 2) { let F = G("brasa").p, e = Math.min(1, u.v / u.T.vel + 0.3); (u.tipo === "mothership" ? [[-9, 92], [9, 92]] : u.tipo === "destroyer" ? [[-6, 40], [6, 40]] : esquadrao(u) ? membros(u).map(function (p) { return [p[0], p[1] + 10]; }) : [[0, u.T.raio * (u.tipo === "scout" ? 0.4 : 1)]]).forEach(function (p) { let c = Math.min(20, 5 + u.T.raio * 0.35) * (0.6 + Math.random() * 0.6) * e, w = Math.min(5, 1.5 + u.T.raio * 0.06); riscar(F, [[[p[0] - w, p[1]], [p[0], p[1] + c], [p[0] + w, p[1]]]], u.x, u.y, 1, u.r); }); }
    if (u.carga > 0) { let k = noMundo(u, [0, -36]); G(TINTAS[u.time]).pontos.push([k[0], k[1], 1 + u.carga * 4.5]); } if (u.paciente && !u.paciente.morto && tempo % 6 < 3) { let F = G("cura").p; F.moveTo(u.x, u.y); F.lineTo(u.paciente.x, u.paciente.y); }
  });
  let ve = function (o) { return !o.time || estado !== "jogo" || times[0].ve.size && visivel(o); };
  tiros.forEach(function (t) { if (!cabe(t, 10) || !ve(t)) return; let g = G(TINTAS[t.time]); if (t.bomba) g.pontos.push([t.x, t.y, 2.6]); else { let k = 0.012; g.p.moveTo(t.x, t.y); g.p.lineTo(t.x - t.vx * k, t.y - t.vy * k); } });
  raios.forEach(function (r) { if (!r.visto && !ve(r)) return; let g = G(TINTAS[r.time]).p, n = Math.max(1, 4 - Math.floor(r.t * 12)), a = Math.atan2(r.fy - r.y, r.fx - r.x) + Math.PI / 2; for (let i = 0; i < n; i++) { let d = (i - (n - 1) / 2) * 2.4 + entre(-0.8, 0.8); g.moveTo(r.x, r.y); g.lineTo(r.fx + Math.cos(a) * d, r.fy + Math.sin(a) * d); } });
  pedacos.forEach(function (p) { if (cabe(p, 60) && (p.tinta === "nave" || visivel(p))) riscar(G(p.tinta).p, [[p.a, p.b]], p.x, p.y, 1, p.r); }); faiscas.forEach(function (f) { if (cabe(f, 5) && visivel(f)) G("brasa").pontos.push([f.x, f.y, 1.3 * (1 - f.t / f.vida) + 0.3]); });
  tubo.memoria.unshift(q); if (tubo.memoria.length > FOSFORO.guarda) tubo.memoria.pop(); tubo.clarao *= 0.94;
}
function visivel(o) { if (estado !== "jogo") return true; return times[0].frota.some(function (u) { return !u.morto && !u.guardada && Math.abs(u.x - o.x) < u.D.visao && Math.hypot(u.x - o.x, u.y - o.y) < u.D.visao; }); }
// ---- o cenário: pontos em três distâncias, galáxias e nuvens cósmicas. É só enfeite, e quanto mais longe, menos acompanha a câmera ----
// Cada figura é pintada uma vez, com pontos, e depois só copiada. A semente é fixa: cada lugar do céu tem sempre as mesmas
const CEU = { pontos: [[620, 0.10, 760], [760, 0.2, 520], [940, 0.36, 260]], galaxias: { passo: 760, longe: 0.13, chance: 0.6 }, nuvens: { passo: 1050, longe: 0.17, chance: 0.75 } };      // pontos: tamanho do ladrilho, quanto acompanha a câmera, quantidade
const TONS_CEU = [["#7a6fd0", "#3f8fb8"], ["#b06a9a", "#6d63c8"], ["#3fa39a", "#4f78c4"], ["#a9835c", "#8a5f9e"]];
let ceu = { chave: "" };
function sementeDe(n) { let s = (n % 2147483646) + 1; for (let i = 0; i < 4; i++) s = s * 16807 % 2147483647; return function () { return (s = s * 16807 % 2147483647) / 2147483647; }; }
function pintura(w, h, n) { let q = document.createElement("canvas"), e = n || Math.min(2, window.devicePixelRatio || 1); q.width = Math.ceil(w * e); q.height = Math.ceil(h * e); q.w = w; q.h = h; let c = q.getContext("2d"); c.scale(e, e); return [q, c]; }
function ponto(c, x, y, r, tom, a) { c.globalAlpha = a; c.fillStyle = tom; if (r < 1) c.fillRect(x - r, y - r, r * 2, r * 2); else { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
function pintarCeu() {
  let col = opcoes.cor === "colorido", base = cor("astro", 3), forca = opcoes.vidro ? 1 : 0.8, tom = function (R) { let t = R(); return !col ? base : t < 0.12 ? "#ffd9b0" : t < 0.24 ? "#a9c4ff" : t < 0.3 ? "#ffb9c4" : base; }; if (!opcoes.vidro) tom = function () { return base; };
  ceu.pontos = CEU.pontos.map(function (p, i) { let R = sementeDe(77 + i * 31), P = pintura(p[0], p[0]); for (let k = 0; k < p[2]; k++) { let b = Math.pow(R(), 3); ponto(P[1], 2 + R() * (p[0] - 4), 2 + R() * (p[0] - 4), 0.35 + b * (0.7 + i * 0.25), tom(R), (0.2 + b * 0.65) * forca); } return P[0]; });
  ceu.galaxias = [0, 1, 2, 3, 4, 5, 6].map(function (i) {
    let R = sementeDe(900 + i * 57), T = 60 + R() * 95, P = pintura(T * 2.3, T * 2.3), c = P[1], achata = i % 3 === 2 ? 0.16 : 0.35 + R() * 0.5, g = R() * 6.3, bracos = 2 + Math.floor(R() * 2) * (i % 2), torce = 2.6 + R() * 1.8, lado = R() < 0.5 ? 1 : -1, par = TONS_CEU[i % 4], n = Math.round(T * 11); c.translate(T * 1.15, T * 1.15); c.rotate(g);
    for (let k = 0; k < n; k++) { let d = Math.pow(R(), 0.75), nucleo = k < n * 0.24, x, y; if (nucleo) { d = Math.pow(R(), 2) * 0.26; let a = R() * 6.3; x = Math.cos(a) * d; y = Math.sin(a) * d * (achata + (1 - achata) * 0.45); } else { let a = Math.floor(R() * bracos) / bracos * 6.283 + lado * torce * Math.log(1 + d * 3) + (R() + R() + R() - 1.5) * (0.62 - d * 0.22); x = Math.cos(a) * d; y = Math.sin(a) * d * achata; } ponto(c, x * T, y * T, 0.4 + R() * (nucleo ? 0.55 : 0.42), !col || !opcoes.vidro || R() < 0.45 ? base : nucleo ? "#ffe6c4" : par[R() < 0.5 ? 0 : 1], (nucleo ? 0.5 + R() * 0.35 : 0.55 * (1 - d * 0.65) * (0.4 + R())) * forca); }
    return P[0];
  });
  ceu.nuvens = [0, 1, 2, 3, 4].map(function (i) {      // um campo de ruído diz onde a nuvem é densa: ali caem mais pontos, sobre um véu muito fraco
    let R = sementeDe(4000 + i * 91), W = 760 + R() * 420, H = 520 + R() * 260, P = pintura(W, H, 1), c = P[1], g = [], N = 64; for (let k = 0; k < N * N; k++) g.push(R()); let liso = function (t) { return t * t * (3 - 2 * t); }, ruido = function (x, y) { let X = Math.floor(x), Y = Math.floor(y), u = liso(x - X), v = liso(y - Y), q = function (a, b) { return g[(a & 63) + (b & 63) * N]; }; return (q(X, Y) * (1 - u) + q(X + 1, Y) * u) * (1 - v) + (q(X, Y + 1) * (1 - u) + q(X + 1, Y + 1) * u) * v; };
    let densa = function (x, y) { let s = 0, a = 0.5, f = 3.2, dx = (x - 0.5) * 2, dy = (y - 0.5) * 2, w = ruido(x * 3 + 9, y * 3) - 0.5; for (let o = 0; o < 4; o++) { s += a * ruido(x * f * 1.4 + o * 11 + w * 1.6, y * f + o * 7 + w); a *= 0.5; f *= 2.1; } return limite((s - 0.4) * 3.4, 0, 1) * Math.pow(limite(1 - dx * dx - dy * dy, 0, 1), 0.8); };
    let par = TONS_CEU[(i + 1) % 4].map(function (t) { return !col || !opcoes.vidro ? base : t; }), rg = par.map(function (t) { return t[0] === "#" ? rgb(t) : t.match(/\d+/g).map(Number); }), w = 150, h = 100, m = document.createElement("canvas"); m.width = w; m.height = h; let mc = m.getContext("2d"), I = mc.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let d = densa(x / w, y / h), t = limite(ruido(x / w * 4 + 30, y / h * 4) * 1.6 - 0.3, 0, 1), k = (x + y * w) * 4; for (let z = 0; z < 3; z++) I.data[k + z] = rg[0][z] * (1 - t) + rg[1][z] * t; I.data[k + 3] = d * 62 * forca; } mc.putImageData(I, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(m, 0, 0, W, H);
    for (let k = 0; k < 9000; k++) { let x = R(), y = R(), d = densa(x, y); if (R() > d * d * 1.1) continue; let b = Math.pow(R(), 5); ponto(c, x * W, y * H, 0.4 + b * 0.8, R() < 0.35 ? base : par[R() < 0.5 ? 0 : 1], (0.22 + d * 0.35 + b * 0.3) * forca); }
    return P[0];
  });
}
function fundo(d) {                       // o céu fica guardado numa pintura do tamanho da tela, refeita só quando a câmera anda
  let e = Math.min(2, window.devicePixelRatio || 1), W = Math.ceil(tela.w * e), H = Math.ceil(tela.h * e), q = ceu.tela || (ceu.tela = document.createElement("canvas")), menu = estado === "inicio" || estado === "frota" || estado === "ajuda", X = menu ? 900 + tempo * 0.3 : ceu.x, Y = menu ? 5200 : ceu.y, onde = [opcoes.cor, opcoes.vidro, opcoes.cenario, tubo.papel, menu, W, H, Math.round(X * 0.7 * e), Math.round(Y * 0.7 * e)].join();
  if (ceu.onde !== onde) { ceu.onde = onde; if (q.width !== W || q.height !== H) { q.width = W; q.height = H; } let c = q.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.setTransform(e, 0, 0, e, -tela.l * e, -tela.t * e); pintarFundo(c, X, Y, menu); } d.drawImage(q, tela.l, tela.t, W / e, H / e);
}
function pintarFundo(c, X, Y, menu) {
  let chave = [opcoes.cor, opcoes.vidro, tubo.papel].join(); if (ceu.chave !== chave) { ceu.chave = chave; pintarCeu(); } let mx = tela.w / 2, my = tela.h / 2;
  let figuras = function (l, F, sal, a) { let ox = X * F.longe, oy = Y * F.longe, p = F.passo; for (let i = Math.floor((ox - mx) / p) - 1; i * p < ox + mx + p; i++) for (let j = Math.floor((oy - my) / p) - 1; j * p < oy + my + p; j++) { let R = sementeDe(Math.abs(i * 7919 + j * 104729 + sal) + 13); if (R() > F.chance) continue; let q = l[Math.floor(R() * l.length)], x = tela.x + (i + R() * 0.8) * p - ox, y = tela.y + (j + R() * 0.8) * p - oy; if (x + q.w / 2 < tela.l || x - q.w / 2 > tela.l + tela.w || y + q.h / 2 < tela.t || y - q.h / 2 > tela.t + tela.h) continue; c.globalAlpha = a * (0.65 + R() * 0.35); c.drawImage(q, x - q.w / 2, y - q.h / 2, q.w, q.h); } };
  if (opcoes.cenario) figuras(ceu.nuvens, CEU.nuvens, 501, menu ? 0.6 : 1); c.globalAlpha = 1;
  CEU.pontos.forEach(function (p, i) { let L = p[0], ox = X * p[1] - mx, oy = Y * p[1] - my; for (let x = Math.floor(ox / L) * L; x < ox + tela.w; x += L) for (let y = Math.floor(oy / L) * L; y < oy + tela.h; y += L) c.drawImage(ceu.pontos[i], tela.l + x - ox, tela.t + y - oy, L, L); });
  if (opcoes.cenario) figuras(ceu.galaxias, CEU.galaxias, 77, menu ? 0.7 : 1); c.globalAlpha = 1;
}
const ANEL = 0.1;                         // o único preenchimento do jogo: a transparência dos anéis
const PLANETA = ASTROS.planeta.raio / DESENHO.planeta.raio, ESTRELA = ASTROS.estrela.raio / DESENHO.estrela.raio;      // o tamanho no jogo em relação ao do desenho
function caminhosDosAstros() {            // planetas, estrela, asteroides e destroços: parados ou quase, não deixam rastro
  let g = {}, G = function (t, f) { let k = t + f; return (g[k] || (g[k] = { p: new Path2D(), tinta: t, forca: f })).p; }, mx = tela.w / 2 / vista.z, my = tela.h / 2 / vista.z;
  astros.forEach(function (a) {
    let R = a.tipo === "planeta" ? 2100 * PLANETA : a.tipo === "estrela" ? 3400 * ESTRELA : a.raio * 1.2; if (vista.z < LONGE && !ASTROS[a.tipo].forca) return; if (Math.abs(a.x - vista.x) > mx + R || Math.abs(a.y - vista.y) > my + R || estado === "jogo" && !times[0].veAstros.has(a)) return;
    if (a.tipo === "planeta") { let P = DESENHO.planeta, p = G("astro", 0.62), q = G("cheio", ANEL); P.circulos.forEach(function (r) { r *= PLANETA; p.moveTo(a.x + r, a.y); p.arc(a.x, a.y, r, 0, 7); }); if (a.anel >= 0) { riscar(q, P.aneis[a.anel].contorno, a.x, a.y, PLANETA, 0); } }
    else if (a.tipo === "estrela") { let p = G("astro", 0.75); p.moveTo(a.x + a.raio, a.y); p.arc(a.x, a.y, a.raio, 0, 7); DESENHO.estrela.raios.forEach(function (l) { riscar(G("astro", 0.42), l, a.x, a.y, ESTRELA, 0); }); }
    else DESENHO[a.tipo].partes.forEach(function (l) { riscar(G("astro", 0.6), l, a.x, a.y, 1, a.r); });
  });
  naves.forEach(function (u) { if (u.inerte && vejo(u)) u.D.partes.forEach(function (l) { riscar(G(TINTAS[u.time], 0.22), l, u.x, u.y, 1, u.r); }); }); return Object.keys(g).map(function (k) { return g[k]; });
}
function desenhar(c) {
  let agora = performance.now(), dt = Math.min(0.05, (agora - tubo.antes) / 1000), T = tubo, z = vista.z; T.antes = agora; T.papel = String(c.strokeStyle); T.media += (dt - T.media) * 0.05; T.folga = T.media > 0.021 ? Math.max(0.2, T.folga * 0.985) : T.media < 0.0178 ? Math.min(1, T.folga * 1.004) : T.folga; let vidro = opcoes.vidro, h = opcoes.halo / 100 * (vidro ? 1 : 0.4); c.save();
  if (vidro) { c.fillStyle = "#030407"; c.fillRect(tela.l - 1, tela.t - 1, tela.w + 2, tela.h + 2); let g = c.createRadialGradient(tela.x, tela.y, 0, tela.x, tela.y, Math.hypot(tela.w, tela.h) * 0.55), k = rgb(CORES[opcoes.cor].cauda).join(); g.addColorStop(0, "rgba(" + k + "," + (0.06 + T.clarao) + ")"); g.addColorStop(1, "rgba(" + k + ",0)"); c.fillStyle = g; c.fillRect(tela.l - 1, tela.t - 1, tela.w + 2, tela.h + 2); }
  c.lineJoin = c.lineCap = "round"; let somar = function () { if (vidro) c.globalCompositeOperation = "lighter"; }, normal = function () { c.globalCompositeOperation = "source-over"; };
  // o céu não é desenhado dentro dos planetas e da estrela: eles continuam só linhas, mas não parecem vazados
  c.save(); c.beginPath(); c.rect(tela.l, tela.t, tela.w, tela.h); if (times.length) astros.forEach(function (a) { if (!ASTROS[a.tipo].forca || estado === "jogo" && !times[0].veAstros.has(a)) return; let p = naTela(a), R = a.raio * z; if (Math.abs(p[0] - tela.x) < tela.w / 2 + R && Math.abs(p[1] - tela.y) < tela.h / 2 + R) { c.moveTo(p[0] + R, p[1]); c.arc(p[0], p[1], R, 0, 7); } });
  c.clip("evenodd"); fundo(c); c.restore(); c.save(); c.translate(tela.x, tela.y); c.scale(z, z); c.translate(-vista.x, -vista.y);
  let A = times.length ? caminhosDosAstros() : []; A.forEach(function (g) { if (g.tinta === "cheio") { c.fillStyle = cor("astro", 0); c.globalAlpha = g.forca; c.fill(g.p, "evenodd"); return; } c.strokeStyle = cor(g.tinta, 0); c.lineWidth = 1.4 / z; c.globalAlpha = g.forca; c.stroke(g.p); }); if (h) { somar(); A.forEach(function (g) { if (g.forca < 0.3) return; c.strokeStyle = cor(g.tinta, 9); c.lineWidth = 6 / z; c.globalAlpha = 0.16 * h * g.forca; c.stroke(g.p); }); normal(); }
  let traco = function (g, tinta, n, luz) { c.globalAlpha = Math.min(1, luz); c.strokeStyle = c.fillStyle = cor(tinta, n); c.lineWidth = (n ? 1.4 : 1.7) / z; c.stroke(g.p); if (g.pontos.length) { c.beginPath(); g.pontos.forEach(function (p) { c.moveTo(p[0] + p[2], p[1]); c.arc(p[0], p[1], p[2], 0, 7); }); c.fill(); } };
  let M0 = T.memoria[0], max = M0 ? Math.min(FOSFORO.guarda, Math.max(12, 26000 / Math.max(1, M0.pesos))) * T.folga : 0;
  for (let n = T.memoria.length - 1; n >= 0; n--) { let M = T.memoria[n], de = n > 48 ? 4 : n > 16 ? 2 : 1, b = brilho(n) * (n ? limite((max - n) / 10, 0, 1) : 1); if (b < FOSFORO.some || M.n % de && n) continue; b *= Math.sqrt(de); for (let t in M.g) traco(M.g[t], t, n, n ? b * 0.8 : 0.95); }
  if (h && M0) { somar(); for (let t in M0.g) { c.strokeStyle = cor(t, 9); [[10, 0.08], [5, 0.17]].forEach(function (k) { c.lineWidth = k[0] / z; c.globalAlpha = k[1] * h * 1.3; c.stroke(M0.g[t].p); }); } normal(); } c.restore();
  // daqui em diante, o que fica parado na tela
  if (estado !== "jogo") { mapaAberto = false; palco.cursor = null; }      // a mira do mapa esconde o cursor: fora da partida, ele sempre volta
  fixos = {}; botoes = []; if (estado === "jogo" || estado === "vitoria" || estado === "derrota") { if (estado === "jogo") { marcasNoMundo(); oMapa(); aInterface(); } if (estado !== "jogo") oFim(); } else if (estado === "inicio") aAbertura(); else if (estado === "ajuda") aAjuda(); else oArranjo();
  osAvisos();
  let lista = Object.keys(fixos).map(function (k) { return fixos[k]; }); lista.forEach(function (g) { c.strokeStyle = cor(g.tinta, 0); c.lineWidth = 1.25; c.globalAlpha = g.forca; c.stroke(g.p); }); if (h) { somar(); lista.forEach(function (g) { if (g.forca < 0.3) return; c.strokeStyle = cor(g.tinta, 9); c.lineWidth = 5; c.globalAlpha = 0.17 * h * g.forca; c.stroke(g.p); }); normal(); } c.restore();
}
function claro(k) { let m = k.match(/[\da-f]{2}/gi); return m && parseInt(m[1], 16) > 128; }

// ---- marcas em volta das naves escolhidas, e o caminho das ordens ----
function marcasNoMundo() {
  let S = fixo("texto", 0.9), D = fixo("texto", 0.34), z = vista.z; selecao.concat(piloto ? [piloto] : []).forEach(function (u) {
    if (u.guardada) return; let p = naTela(u), r = Math.max(13, u.T.raio * z * 1.25) + (u === piloto ? 4 : 0), k = r * 0.4; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { S.moveTo(p[0] + q[0] * r, p[1] + q[1] * (r - k)); S.lineTo(p[0] + q[0] * r, p[1] + q[1] * r); S.lineTo(p[0] + q[0] * (r - k), p[1] + q[1] * r); }); let w = r * 1.6; S.moveTo(p[0] - w / 2, p[1] + r + 6); S.lineTo(p[0] - w / 2 + w * limite(u.vida / u.T.vida, 0, 1), p[1] + r + 6);
  });
  selecao.forEach(function (u) { let q = u.segue && (u.segue.guardada || u.segue); if (!q || u.guardada) return; let a = naTela(u), b = naTela(q), n = Math.min(80, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7)); for (let i = 1; i < n; i++) { let x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; D.moveTo(x, y); D.lineTo(x + 1, y + 1); } });      // pontilhado: quem ela segue
  times[0].frota.forEach(function (u) { let O = u.ordem; if (!O || u.morto || u.guardada || !(selecao.indexOf(u) >= 0 || tempo - (O.dada || 0) < 150)) return; let q = O.junto || O.alvo && times[0].ve.has(O.alvo) && O.alvo || O, a = naTela(u), b = naTela(q), d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.min(60, Math.floor(d / 13)); for (let i = 1; i < n; i++) { D.moveTo(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); D.lineTo(a[0] + (b[0] - a[0]) * (i + 0.4) / n, a[1] + (b[1] - a[1]) * (i + 0.4) / n); } if (q === O) { D.moveTo(b[0] - 6, b[1]); D.lineTo(b[0] + 6, b[1]); D.moveTo(b[0], b[1] - 6); D.lineTo(b[0], b[1] + 6); } });
  marcas = marcas.filter(function (m) { m.t++; let p = naTela(m), k = m.t / 24; roda12(fixo(m.tinta, 0.8), p[0], p[1], 22 - k * 16, 12); return m.t < 24; }); if (laco) caixa(D, Math.min(laco.x, laco.x2), Math.min(laco.y, laco.y2), Math.abs(laco.x2 - laco.x), Math.abs(laco.y2 - laco.y));
  if (opcoes.cor !== "colorido") naves.forEach(function (u) { if (u.time && !u.inerte && !u.guardada && times[0].ve.has(u)) { let p = naTela(u), r = u.T.raio * z + 9; S.moveTo(p[0] - 4, p[1] - r - 5); S.lineTo(p[0], p[1] - r); S.lineTo(p[0] + 4, p[1] - r - 5); } });      // num fósforo de uma cor só, uma marca aponta os inimigos
}

// ======================================================================== A INTERFACE
// Nas posições de Screen.svg. Cada símbolo é uma nave: aceso, está em jogo; mais fraco, vai guardado em outra; quase apagado, foi destruído.
const FILAS = ["scout", "beacon", "fighter", "bomber", "defender", "sentry", "corvet", "medical", "frigate", "destroyer"];
function botao(x, y, w, h, fn, folga) { let f = folga || 0; botoes.push({ x: x - f, y: y - f, w: w + f * 2, h: h + f * 2, fn: fn }); }
function simbolo(tipo) { return DESENHO[tipo].simbolo; }
function escalaUI() { return Math.max(0.84, escalaTela() * 1.1); }
function aInterface() {
  let k = escalaUI(), x0 = tela.l + 46 * k + (tela.w > 900 ? 25 * k : -20), y = tela.t + (tela.h > 640 ? 70 : 26) * k, S = selecao, T = fixo("texto", 0.85), podeMover = S.length > 0, um = S.length === 1 ? S[0] : null, tem = um && um.leva;
  escrever(T, "ACTION", x0, y, 9 * k); y += 21 * k;
  let dono = S.length ? S : piloto ? [piloto] : [], pilotando = piloto && dono[0] === piloto, kam = dono.filter(function (u) { return u.T.kam && u !== piloto; });      // os botões falam da nave escolhida; sem nenhuma, da que está sendo pilotada
  [["MOVE", mover, !pilotando, function () { mover = !mover; }], ["FOLLOW", modo === "follow" || S.length > 0 && S.every(function (u) { return u.segue; }), S.some(function (u) { return !u.T.fixa && u !== piloto; }), function () { modo = modo === "follow" ? null : "follow"; tocar("toque"); }], ["TAKE CONTROL", pilotando, pilotando || um && !um.T.fixa && !um.kamikaze, tomar], ["KAMIKAZE", kam.length > 0 && kam.every(function (u) { return u.kamikaze; }), kam.length > 0, kamikaze], ["DEPLOY", modo === "deploy", tem && um.leva.length > 0, function () { modo = modo === "deploy" ? null : "deploy"; }]].forEach(function (b) {
    let w = largura(b[0], 7.4 * k) + 11 * k, h = 15 * k, F = fixo("texto", b[2] ? (b[1] ? 1 : 0.62) : 0.2); caixa(F, x0, y, w, h); escrever(F, b[0], x0 + 5.5 * k, y + 3.8 * k, 7.4 * k); if (b[1] && b[2]) { caixa(F, x0 - 2.5 * k, y - 2.5 * k, w + 5 * k, h + 5 * k); } if (b[2]) botao(x0, y, w, h, b[3], 2 * k); y += 19 * k + (noDedo ? 7 * k : 0); });
  if (noDedo && tela.h < 520) { x0 += 150 * k; y = tela.t + 26 * k; } else y += 18 * k; escrever(T, "FLEET", x0, y, 9 * k); y += 26 * k; let frota = times[0].frota, mae = times[0].mae, passo = 19.5 * k, e = 1.12 * k;
  icone(mae, "mothership", x0 + 15 * k, y, 0.074 * k); y += 25 * k;
  let altura = function (l, c, vao) { return l.reduce(function (s, n) { return s + (n ? Math.ceil(n / c) * 15.5 * k + vao * k : 0); }, 0); }, colunas = function (l, cabe, vao) { let c = 6; while (c < 14 && altura(l, c, vao) > cabe) c++; return c; };      // uma frota grande usa mais colunas, para a lista caber na altura da tela
  let col = colunas(FILAS.map(function (t) { return frota.filter(function (u) { return u.tipo === t; }).length; }), tela.t + tela.h * (tela.h > 640 ? 0.66 : 0.95) - y, 9);
  FILAS.forEach(function (t) { let l = frota.filter(function (u) { return u.tipo === t; }); if (!l.length) return; l.sort(function (a, b) { return a.morto - b.morto || a.id - b.id; }); l.forEach(function (u, i) { icone(u, t, x0 + 6 * k + (i % col) * passo, y + Math.floor(i / col) * 15.5 * k, e); }); y += Math.ceil(l.length / col) * 15.5 * k + (t === "scout" && l.length || t === "defender" ? 2 : 11) * k; });
  let lin = function (nome, l) { if (y > tela.t + tela.h - 60 * k) return; y += 14 * k; escrever(T, nome, x0, y, 9 * k); y += 24 * k; let col = colunas(l.map(function (g) { return g.length; }), tela.t + tela.h - 20 * k - y, 7); l.forEach(function (g) { g.forEach(function (q, i) { let F = fixo(q.time === undefined ? "astro" : TINTAS[q.time], 0.95), X = x0 + 6 * k + (i % col) * passo, Y = y + Math.floor(i / col) * 15.5 * k; riscar(F, simbolo(q.tipo), X, Y, q.tipo === "mothership" ? 0.05 * k : e, 0); botao(X - 7 * k, Y - 7 * k, 14 * k, 14 * k, function () { if (q.time) clicarInimigo(q); else centrar(q); }); }); y += Math.ceil(g.length / col) * 15.5 * k + 7 * k; }); y += 10 * k; };
  let grupos = function (it, ordem) { let m = {}; it.forEach(function (q) { (m[q.tipo] || (m[q.tipo] = [])).push(q); }); return ordem.filter(function (t) { return m[t]; }).map(function (t) { return m[t].sort(function (a, b) { return a.time - b.time || a.id - b.id; }); }); };
  let ini = []; times[0].ve.forEach(function (u) { if (!u.inerte) ini.push(u); }); let esp = []; times[0].veAstros.forEach(function (a) { esp.push(a); }); if (ini.length) lin("ENEMIES", grupos(ini, ["mothership"].concat(FILAS))); if (esp.length) lin("SPACE", grupos(esp, TIPOS_ASTRO));
  let base = tela.t + tela.h - 30 * k, foco = um || piloto, txt = ""; if (foco) txt = foco.T.nome + "  " + Math.max(1, Math.round(foco.vida / foco.T.vida * 100)) + "%" + (foco.kamikaze ? "  KAMIKAZE" : "") + (foco.segue ? "  FOLLOWS " + foco.segue.T.nome : "") + (foco.leva ? "  " + foco.leva.length + " " + (foco.T.leva[0] === "sentry" ? foco.leva.length === 1 ? "SENTRY" : "SENTRIES" : foco.leva.length === 1 ? "BEACON" : "BEACONS") : ""); else if (S.length > 1) txt = S.length + " SHIPS"; let xt = tela.x, L = lugarDoMapa(); if (mapa > 0.5) { xt = L.x; base = L.y + L.R * 0.8; }      // com o mapa aberto, os textos vão para dentro dele
  if (txt) escrever(T, txt, xt, base - 16 * k, 9 * k, 0.5); let dica = foco && foco.retorno ? "EDGE OF THE WORLD   TURNING BACK" : foco && foco === piloto ? (noDedo ? "STICK FLIES THE SHIP" : "W THRUST   A D TURN   S BRAKE   X RELEASE") : modo === "follow" ? "CLICK THE SHIP TO FOLLOW" : modo === "deploy" ? "CLICK WHERE TO PLACE THE " + TIPOS[um && um.T.leva ? um.T.leva[0] : "beacon"].nome : um && !mover ? "MOVE IS OFF" : ""; if (dica) escrever(fixo("texto", 0.5), dica, xt, base + 2 * k, 7.6 * k, 0.5);
  let puxadas = frota.filter(function (u) { return !u.morto && !u.T.pequena && !u.T.fixa && u.puxa; }); if (puxadas.length && tempo % 60 < 40) escrever(fixo("adv1", 0.95), "GRAVITY PULLS " + puxadas[0].T.nome, xt, base - 36 * k, 9 * k, 0.5);
}
function icone(u, t, x, y, e) {
  let S = selecao.indexOf(u) >= 0 || u === piloto, F = u.ferida && tempo % 8 < 4 ? fixo("adv1", 1) : fixo("nave", u.morto ? 0.17 : u.guardada ? 0.45 : 0.95), k = escalaUI(); riscar(F, simbolo(t), x, y, e, 0); if (u.morto) return; if (u.kamikaze) { let K = fixo("brasa", 1); K.moveTo(x - 5 * k, y + 6 * k); K.lineTo(x + 5 * k, y + 6 * k); } let w = t === "mothership" ? 17 * k : 9 * k, h = t === "mothership" ? 9 * k : 7.6 * k; if (S) caixa(fixo("texto", 0.9), x - w, y - h, w * 2, h * 2); botao(x - w, y - h, w * 2, h * 2, function () { clicarUnidade(u); });
}
function centrar(o) { let m = Math.max(1, Math.hypot(o.x, o.y) / MUNDO); camera.vai = { x: o.x / m, y: o.y / m }; olhando = true; mapaAberto = false; }      // leva a tela a um lugar; se o mundo inteiro estava à vista, mergulha nele. Pilotando, a câmera volta à nave no próximo comando de voo
let olhando = false;

// ---- o mapa: o jogo visto de longe, com o mundo inteiro na tela. Os círculos são enfeite: dizem que o zoom é muito grande ----
function lugarDoMapa() { let R = Math.min(tela.h * 0.474, tela.w * 0.46); return { x: tela.w > tela.h * 1.15 ? Math.min(tela.x + 45 * escalaTela(), tela.l + tela.w - R - 10) : tela.x, y: tela.y, R: R }; }
function oMapa() {
  if (!mapaAberto) palco.cursor = null; if (mapa <= 0) return; let q = mapa * mapa * (3 - 2 * mapa), L = lugarDoMapa(), R = L.R * (1.45 - 0.45 * q), F = function (t, f) { return fixo(t, Math.round(f * q * q * 50) / 50); }, B = F("texto", 0.7), s = 1.25 * Math.max(0.8, L.R / 483);
  roda12(B, L.x, L.y, R, 96); roda12(B, L.x, L.y, R * 476 / 483, 96); roda12(B, L.x, L.y, R * 457 / 483, 96); for (let i = 0; i < 8; i++) { let a = i / 8 * PI2, c = Math.cos(a), n = Math.sin(a); B.moveTo(L.x + c * R * 448 / 483, L.y + n * R * 448 / 483); B.lineTo(L.x + c * R * 476 / 483, L.y + n * R * 476 / 483); }
  times[0].veAstros.forEach(function (a) { let o = a.orbita, G = F("astro", 0.42); if (o) for (let i = 0, n = 200; i < n; i++) { let g = i / n * PI2, h = (i + 1) / n * PI2, A = { x: o.em.x + Math.cos(g) * o.raio, y: o.em.y + Math.sin(g) * o.raio }, Z = { x: o.em.x + Math.cos(h) * o.raio, y: o.em.y + Math.sin(h) * o.raio }; if (Math.hypot(A.x, A.y) < MUNDO && Math.hypot(Z.x, Z.y) < MUNDO && longe(A, a) > a.raio && longe(Z, a) > a.raio) { A = naTela(A); Z = naTela(Z); G.moveTo(A[0], A[1]); G.lineTo(Z[0], Z[1]); } } if (!ASTROS[a.tipo].forca) { let p = naTela(a); riscar(F("astro", 0.95), simbolo(a.tipo), p[0], p[1], s, 0); } });      // a trajetória só aparece enquanto alguém vê o planeta
  let peca = function (u, t) { let p = naTela(u); riscar(F(t, 1), simbolo(u.tipo), p[0], p[1], u.tipo === "mothership" ? 0.075 * s : s, 0); }; times[0].frota.forEach(function (u) { if (!u.morto && !u.guardada) peca(u, "nave"); }); times[0].ve.forEach(function (u) { if (!u.inerte) peca(u, TINTAS[u.time]); });
  let c = naTela(camera), w = tela.w / camera.z * vista.z / 2, h = tela.h / camera.z * vista.z / 2, C = F("texto", 0.35); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (t) { C.moveTo(c[0] + t[0] * w, c[1] + t[1] * h * 0.6); C.lineTo(c[0] + t[0] * w, c[1] + t[1] * h); C.lineTo(c[0] + t[0] * w * 0.6, c[1] + t[1] * h); });      // os cantos do lugar para onde a tela volta
  miraNoMapa(L, q);
}
function sobreOMapa() { return mapaAberto && mapa > 0.6; }
function miraNoMapa(L, q) {               // dentro do círculo, o cursor vira uma mira
  let x = palco.mouseX, y = palco.mouseY, em = !noDedo && palco.mouseInside && sobreOMapa() && Math.hypot(x - L.x, y - L.y) < L.R; palco.cursor = em ? "none" : null; if (!em) return; let F = fixo("texto", 1), f = fixo("texto", 0.16), h = Math.sqrt(Math.max(0, L.R * L.R * 0.895 - (y - L.y) * (y - L.y))), v = Math.sqrt(Math.max(0, L.R * L.R * 0.895 - (x - L.x) * (x - L.x)));
  [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { F.moveTo(x + d[0] * 4, y + d[1] * 4); F.lineTo(x + d[0] * 15, y + d[1] * 15); }); if (h > 1) { f.moveTo(L.x - h, y); f.lineTo(L.x + h, y); } if (v > 1) { f.moveTo(x, L.y - v); f.lineTo(x, L.y + v); }
}

// ---- antes da partida: contra quantos, e com que frota ----
let adversarios = 1, orcamento = 120, frota = null, esquemaAtual = "BALANCED";
function cartela(t, x, y, w, h, aceso, fn, tam) { let F = fixo("texto", aceso ? 1 : 0.5); caixa(F, x, y, w, h); if (aceso) caixa(F, x - 3, y - 3, w + 6, h + 6); escrever(F, t, x + w / 2, y + (h - tam) / 2, tam, 0.5); botao(x, y, w, h, fn, 2); }
// a janela Controles do Canvas Infinito fica embaixo: enquanto está aberta, os menus sobem e encolhem
let recolhida = false;            // no começo da partida ela vai para o canto, menor: fechá-la encerraria o jogo
function areaLivre() { let e = noCanvas && !recolhida && window.exist && exist("Controles") ? Math.min(225, tela.h * 0.35) : 0; return { y: tela.y - e / 2, h: tela.h - e }; }
function aAbertura() {
  let V = areaLivre(), k = Math.min(1.3, tela.w / 820, V.h / 660), x = tela.x, y = V.y - 25 * k, T = fixo("texto", 0.95), n = Math.min(9, Math.floor(tempo / 7)); escrever(T, "STARCHESS".slice(0, n), x - largura("STARCHESS", 74 * k) / 2, y - 235 * k, 74 * k); let g = tempo * 0.0025;
  [["mothership", 0, 0, 1], ["destroyer", 1, 250], ["frigate", 2, 250], ["fighter", 3, 250], ["corvet", 4, 250], ["bomber", 5, 250], ["medical", 6, 250]].forEach(function (p, i) { let D = DESENHO[p[0]], a = g + p[1] * PI2 / 6, X = x + Math.sin(a) * (p[2] || 0) * 1.25 * k, Y = y - 38 * k - Math.cos(a) * (p[2] || 0) * 0.3 * k; D.partes.forEach(function (l) { riscar(fixo(i ? "nave" : "texto", i ? 0.8 : 0.6), l, X, Y, (i ? 0.95 : 0.62) * k, i ? a + Math.PI / 2 : 0); }); });
  escrever(fixo("texto", 0.75), "HOW MANY OPPONENTS", x, y + 96 * k, 13 * k, 0.5); [1, 2, 3, 4].forEach(function (i) { cartela(String(i), x + (i - 2.5) * 74 * k - 24 * k, y + 130 * k, 48 * k, 44 * k, adversarios === i, function () { adversarios = i; tocar("toque"); }, 17 * k); }); cartela("CHOOSE YOUR FLEET", x - 132 * k, y + 208 * k, 264 * k, 44 * k, true, function () { estado = "frota"; if (!frota) frota = ajustarFrota(ESQUEMAS[esquemaAtual], orcamento); tocar("toque"); }, 13 * k);
  cartela("HELP", x - 55 * k, y + 266 * k, 110 * k, 34 * k, false, function () { estado = "ajuda"; tocar("toque"); }, 12 * k); escrever(fixo("texto", 0.45), "DESTROY THE ENEMY MOTHERSHIPS   KEEP YOURS ALIVE", x, y + 318 * k, 8.5 * k, 0.5);
}
// ---- a ajuda: como comandar, o que faz cada botão e quais são as teclas ----
const AJUDA = {
  comandar: ["HOW TO COMMAND", ["CLICK A SHIP IN SPACE OR ITS ICON IN THE FLEET LIST", "THEN CLICK WHERE IT MUST GO", "BOTH WAYS WORK THE SAME. THE LIST ALSO REACHES", "SHIPS THAT ARE FAR AWAY", "", "CLICK ANOTHER SHIP TO SEND IT CLOSE TO THAT SHIP", "CLICK AN ENEMY TO ATTACK IT", "CLICK A SHIP TWICE TO LOOK AT IT", "SHIPS FIRE BY THEMSELVES WHEN AN ENEMY IS NEAR"]],
  botoes: ["ACTIONS", [["MOVE", "WHEN ON. YOUR NEXT CLICK SENDS THE SHIP THERE"], ["FOLLOW", "THEN CLICK ANOTHER SHIP. IT GOES WHERE THAT ONE GOES", "ONLY MOVE OR TAKE CONTROL ENDS IT"], ["TAKE CONTROL", "YOU FLY THE SHIP YOURSELF"], ["KAMIKAZE", "ON OR OFF. IT CRASHES INTO THE FIRST BIGGER SHIP", "IT FINDS. UNTIL THEN IT ACTS AS USUAL"], ["DEPLOY", "THEN CLICK A PLACE. SCOUTS LEAVE BEACONS THAT SEE", "DEFENDERS LEAVE SENTRIES THAT FIRE", "CLICK A SCOUT AND THEN A BEACON TO PICK IT UP"]]],
  teclas: ["KEYS", [["SPACE", "SEE THE WHOLE WORLD"], ["W A S D", "MOVE THE VIEW"], ["C", "GO TO YOUR MOTHERSHIP"], ["X", "CANCEL. LEAVE THE SHIP"], ["WHEEL", "ZOOM"], ["DRAG", "MOVE THE VIEW"], ["SHIFT", "CLICK OR DRAG TO CHOOSE MANY SHIPS"]]],
  voar: ["TAKE CONTROL KEYS", [["W", "THRUST"], ["A D", "TURN. ONLY WHILE THRUSTING"], ["S", "BRAKE"]]],
  toque: ["TOUCH", [["STICK", "MOVE THE VIEW OR FLY THE SHIP"], ["MAP", "SEE THE WHOLE WORLD"], ["HOME", "GO TO YOUR MOTHERSHIP"], ["CANCEL", "CANCEL. LEAVE THE SHIP"], ["DRAG", "MOVE THE VIEW"]]]
};
function aAjuda() {
  let V = areaLivre(), duas = tela.w > V.h * 0.95, k = duas ? Math.min(1.3, tela.w / 960, V.h / 560) : Math.min(1.2, tela.w / 460, V.h / 900), x = tela.x - (duas ? 450 : 215) * k, y0 = V.y - (duas ? 255 : 425) * k, y = y0, T = fixo("texto", 0.95), C = fixo("texto", 0.62), f = 7.6 * k, linha = 17 * k;
  let titulo = function (t, x) { escrever(T, t, x, y, 12 * k); y += 27 * k; }, teclas = function (B, x) { titulo(B[0], x); B[1].forEach(function (l) { caixa(fixo("texto", 0.8), x, y - 4.5 * k, largura(l[0], f) + 12 * k, 17 * k); escrever(T, l[0], x + 6 * k, y, f); escrever(C, l[1], x + 92 * k, y, f); y += 22 * k; }); y += 16 * k; };
  escrever(T, "HELP", x, y, 24 * k); cartela("BACK", x + (duas ? 804 : 130) * k, y - 5 * k, 96 * k, 34 * k, true, function () { estado = "inicio"; tocar("toque"); }, 12 * k); y += 52 * k; let topo = y;
  titulo(AJUDA.comandar[0], x); AJUDA.comandar[1].forEach(function (l) { escrever(C, l, x, y, f); y += l ? linha : 7 * k; }); y += 18 * k; let abaixo = y;
  if (duas) { x += 480 * k; y = topo; }
  titulo(AJUDA.botoes[0], x); AJUDA.botoes[1].forEach(function (b) { caixa(fixo("texto", 0.8), x, y - 4.5 * k, largura(b[0], f) + 12 * k, 17 * k); escrever(T, b[0], x + 6 * k, y, f); y += 21 * k; b.slice(1).forEach(function (l) { escrever(C, l, x, y, f); y += linha; }); y += 11 * k; }); y += 8 * k; let fim = y;
  if (duas) { x -= 480 * k; y = abaixo; } if (noDedo) teclas(AJUDA.toque, x); else { teclas(AJUDA.teclas, x); if (duas) { x += 480 * k; y = fim; } teclas(AJUDA.voar, x); }
}
function oArranjo() {
  let V = areaLivre(), k = Math.min(1.25, tela.w / 640, V.h / 740), x = tela.x - 290 * k, y = V.y - 340 * k, T = fixo("texto", 0.95), usado = custo(frota), sobra = orcamento - usado, em = function (n, d) { return function () { let c = TIPOS[n].custo; if (d > 0 && (frota[n] >= MAXIMO || c > orcamento - custo(frota)) || d < 0 && !frota[n]) { tocar("nao"); return; } frota[n] += d; esquemaAtual = null; tocar("toque"); }; };
  escrever(T, "YOUR FLEET", x, y, 24 * k); escrever(T, usado + " / " + orcamento, x + 580 * k, y, 24 * k, 1); y += 44 * k; let bx = x; escrever(fixo("texto", 0.6), "POINTS", x, y + 9 * k, 10 * k); PONTOS_FROTA.forEach(function (p, i) { cartela(String(p), x + (88 + i * 57) * k, y, 47 * k, 28 * k, orcamento === p, function () { orcamento = p; frota = ajustarFrota(ESQUEMAS[esquemaAtual || "BALANCED"], p); esquemaAtual = esquemaAtual || "BALANCED"; tocar("toque"); }, 10 * k); });
  escrever(fixo("texto", 0.6), "BEACONS", x + 330 * k, y + 9 * k, 10 * k); cartela(opcoes.beacons ? "DESTRUCTIBLE" : "PROTECTED", x + 412 * k, y, 168 * k, 28 * k, false, function () { opcoes.beacons = !opcoes.beacons; guardar(); document.querySelectorAll("input[name=beacons]").forEach(function (c) { c.checked = opcoes.beacons; }); tocar("toque"); }, 10 * k);
  y += 42 * k;
  Object.keys(ESQUEMAS).forEach(function (n) { let w = largura(n, 9 * k) + 22 * k; cartela(n, bx, y, w, 28 * k, esquemaAtual === n, function () { esquemaAtual = n; frota = ajustarFrota(ESQUEMAS[n], orcamento); tocar("toque"); }, 9 * k); bx += w + 14 * k; }); y += 54 * k;
  COMPRAR.forEach(function (t) {
    let P = TIPOS[t], n = frota[t], f = n ? 0.95 : 0.4, D = DESENHO[t], alto = 0, cx = x + 34 * k; D.partes.forEach(function (l) { l.forEach(function (s) { s.forEach(function (p) { alto = Math.max(alto, Math.abs(p[0]), Math.abs(p[1])); }); }); }); let e = Math.min(1.7, 24 / alto) * k; D.partes.forEach(function (l) { riscar(fixo("nave", f), l, cx, y + 19 * k, e, t === "frigate" || t === "destroyer" || t === "medical" ? Math.PI / 2 : 0); });
    escrever(fixo("texto", f), P.nome, x + 88 * k, y + 8 * k, 12 * k); escrever(fixo("texto", 0.45), "SPEED " + P.pontos + "  ARMOR " + P.vida + "  " + RESUMO[t], x + 88 * k, y + 27 * k, 6.6 * k); escrever(fixo("texto", 0.7), P.custo + (P.custo > 1 ? " PTS" : " PT"), x + 432 * k, y + 13 * k, 9 * k, 1);
    let pode = P.custo <= sobra && n < MAXIMO; cartela("-", x + 450 * k, y + 5 * k, 30 * k, 28 * k, false, em(t, -1), 11 * k); escrever(fixo("texto", f), String(n), x + 506 * k, y + 12 * k, 14 * k, 0.5); let F = fixo("texto", pode ? 0.5 : 0.18); caixa(F, x + 532 * k, y + 5 * k, 30 * k, 28 * k); escrever(F, "+", x + 547 * k, y + 13.5 * k, 11 * k, 0.5); botao(x + 532 * k, y + 5 * k, 30 * k, 28 * k, em(t, 1), 2); y += 56 * k; });
  y += 14 * k; cartela("BACK", x, y, 96 * k, 40 * k, false, function () { estado = "inicio"; tocar("toque"); }, 12 * k); cartela("START", x + 420 * k, y, 160 * k, 40 * k, usado > 0, function () { if (!usado) return; comecar(adversarios, frota, orcamento); if (noCanvas && window.exist && !recolhida && exist("Controles")) { recolhida = true; let v = document.getElementById("viewport"); widget("Controles", 330, 110, 12, v.clientHeight - 36); } }, 14 * k); escrever(fixo("texto", 0.5), adversarios + (adversarios > 1 ? " OPPONENTS" : " OPPONENT") + "   " + orcamento + " POINTS EACH", x + 258 * k, y + 15 * k, 8 * k, 0.5);
}
const RESUMO = { scout: "4 BEACONS  FLEES", fighter: "STRONG VS FAST", bomber: "STRONG VS SLOW", defender: "4 SENTRIES  EVEN", corvet: "STRONG VS FAST", medical: "REPAIRS  WEAK GUNS", frigate: "LONG RAY VS SLOW", destroyer: "STRONG VS SLOW" };
function oFim() { let k = Math.min(1.2, tela.w / 700), x = tela.x, y = tela.y, T = fixo(estado === "vitoria" ? "nave" : "adv1", 1); escrever(T, estado === "vitoria" ? "VICTORY" : "DEFEAT", x, y - 90 * k, 60 * k, 0.5); escrever(fixo("texto", 0.8), estado === "vitoria" ? "THE BOARD IS YOURS" : "YOUR MOTHERSHIP IS GONE", x, y + 2 * k, 13 * k, 0.5); let s = Math.floor(relogio), viv = times[0].frota.filter(function (u) { return !u.morto; }).length; escrever(fixo("texto", 0.6), "TIME " + Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2) + "   SHIPS LEFT " + viv, x, y + 32 * k, 10 * k, 0.5); if (tempo - fimEm > 70) cartela("PLAY AGAIN", x - 100 * k, y + 74 * k, 200 * k, 44 * k, true, function () { estado = "inicio"; times = []; naves = []; astros = []; tubo.limpa(); tocar("toque"); }, 13 * k); }
function osAvisos() { avisos = avisos.filter(function (a) { return ++a.t < 260; }); let k = Math.max(0.78, escalaTela()), L = lugarDoMapa(), m = estado === "jogo" && mapa > 0.5, x = m ? L.x : tela.x, y = m ? L.y - L.R * 0.82 : tela.t + (tela.w < 700 ? tela.h * 0.7 : 30 * k); avisos.forEach(function (a, i) { let f = Math.round(Math.min(1, a.t / 12, (260 - a.t) / 40) * 20) / 20; if (f > 0) escrever(fixo("texto", f), a.texto.slice(0, Math.floor(a.t * 1.2)), x - largura(a.texto, m ? 9 * k : 12 * k) / 2, y + i * (m ? 18 : 24) * k, m ? 9 * k : 12 * k); }); }

// ======================================================================== O COMANDO
function ordenar(l, f) { let n = l.length; l.forEach(function (u, i) { if (u.T.fixa || u === piloto || u.guardada) return; let a = i / n * PI2, d = n > 1 ? 34 + n * 9 : 0, O = f(u, Math.cos(a) * d, Math.sin(a) * d); if (O) { O.dada = tempo; u.ordem = O; if (O.tipo === "ir" && !O.solta && !O.recolhe) u.segue = null; u.presa = u.passe = null; u.sentido = 0; } }); }
function clicarVazio(p, noMapa) {         // um lugar do mundo
  if (modo === "follow") { modo = null; tocar("nao"); return; } let S = selecao; if (noMapa && modo !== "deploy" && (!mover || S.every(function (u) { return u.T.fixa; }))) { centrar(p); return; }      // no mapa, sem ninguém para mandar, o clique leva a tela até lá
  if (Math.hypot(p.x, p.y) > MUNDO) { let m = MUNDO / Math.hypot(p.x, p.y); p = { x: p.x * m, y: p.y * m }; } if (modo === "deploy" && S.length === 1 && S[0].leva && S[0].leva.length) { let u = S[0]; ordenar(S, function () { return { tipo: "ir", x: p.x, y: p.y, solta: u.leva[0] }; }); if (u === piloto) soltar(u, u.leva[0]); modo = null; marcas.push({ x: p.x, y: p.y, t: 0, tinta: "nave" }); selecao = []; tocar("ordem"); return; }
  if (!S.length || !mover || S.every(function (u) { return u.T.fixa; })) { if (S.length && !mover) selecao = []; return; } ordenar(S, function (u, dx, dy) { return { tipo: "ir", x: p.x + dx, y: p.y + dy }; }); marcas.push({ x: p.x, y: p.y, t: 0, tinta: "nave" }); selecao = []; tocar("ordem");
}
let clicada = null;
function clicarUnidade(u, soma) {         // uma nave sua, na tela, na lista ou no mapa
  let agora = performance.now(), V = clicada; clicada = { u: u, t: agora, selecao: selecao.slice(), ordens: selecao.map(function (s) { return [s, s.ordem, s.segue]; }) };
  if (V && V.u === u && agora - V.t < 420 && !soma) { V.ordens.forEach(function (o) { if (!o[0].morto) { o[0].ordem = o[1]; o[0].segue = o[2]; } }); clicada = null; selecao = u.guardada || u === piloto ? [] : [u]; modo = null; if (u === piloto) olhando = false; else centrar(u.guardada || u); tocar("toque"); return; }      // dois cliques na mesma nave: a tela vai até ela, e o primeiro clique não vale como ordem
  if (modo === "follow" && !soma) { let a = u.guardada || u, n = selecao.filter(function (s) { return s !== piloto && mandarSeguir(s, a); }).length; modo = null; if (n) { marcas.push({ x: a.x, y: a.y, t: 0, tinta: "nave" }); selecao = []; } tocar(n ? "ordem" : "nao"); return; }
  let S = selecao, eu = S[0]; if (soma) { let i = S.indexOf(u); if (i >= 0) S.splice(i, 1); else if (!u.guardada) S.push(u); tocar("toque"); return; }
  if (S.indexOf(u) >= 0) { selecao = []; modo = null; tocar("toque"); return; }
  if (S.length === 1 && eu.T.leva && eu.T.leva[0] === u.tipo) { if (u.guardada === eu) { modo = "deploy"; eu.leva.splice(eu.leva.indexOf(u), 1); eu.leva.unshift(u); } else if (!u.guardada) { ordenar(S, function () { return { tipo: "ir", junto: u, recolhe: u }; }); selecao = []; } tocar("ordem"); return; }      // o Scout recolhe um Beacon; o Defender, uma Sentry
  if (u.guardada) { selecao = [u.guardada]; modo = "deploy"; u.guardada.leva.splice(u.guardada.leva.indexOf(u), 1); u.guardada.leva.unshift(u); tocar("toque"); return; }
  if (S.length && mover && !S.every(function (s) { return s.T.fixa; })) { ordenar(S, function () { return { tipo: "ir", junto: u }; }); marcas.push({ x: u.x, y: u.y, t: 0, tinta: "nave" }); selecao = []; tocar("ordem"); return; } selecao = [u]; modo = null; tocar("toque");
}
function clicarInimigo(e) { if (modo === "follow") { tocar("nao"); return; } if (!selecao.length || !mover) { centrar(e); return; } ordenar(selecao, function () { return { tipo: "atacar", alvo: e, x: e.x, y: e.y }; }); marcas.push({ x: e.x, y: e.y, t: 0, tinta: "adv1" }); selecao = []; tocar("ordem"); }
function tomar() {                        // assume a nave escolhida; sem outra escolhida, solta a que está pilotando
  let u = selecao.length === 1 && selecao[0] !== piloto ? selecao[0] : null; if (u && (u.T.fixa || u.kamikaze)) return; if (piloto) { piloto.guarda = { x: piloto.x, y: piloto.y }; piloto = null; } if (u) { piloto = u; olhando = false; piloto.ordem = piloto.segue = null; selecao = []; camera.vai = null; } modo = null; tocar("ordem");
}
function kamikaze() {                     // liga ou desliga. Quem está nas mãos do jogador não pode ser Kamikaze
  let l = selecao.filter(function (u) { return u.T.kam && u !== piloto; }), liga = !l.every(function (u) { return u.kamikaze; }); l.forEach(function (u) { u.kamikaze = liga; if (!liga && u.ordem && u.ordem.tipo === "kamikaze") { u.ordem = u.ordem.volta || null; u.guarda = { x: u.x, y: u.y }; } }); if (l.length) tocar(liga ? "ordem" : "toque");
}
function desistir() { if (estado !== "jogo") return; if (piloto && !selecao.length) tomar(); else if (modo) modo = null; else selecao = []; }
function acharEm(x, y) {                  // o que há neste ponto da tela
  let p = doMundo(x, y), melhor = null, m = 1e9; naves.forEach(function (u) { if (u.guardada || u.inerte || u.time && !times[0].ve.has(u)) return; let d = longe(u, p) * vista.z, r = Math.max(noDedo ? 24 : 15, u.T.raio * vista.z * (u.tipo === "mothership" ? 1.1 : 1.15)); if (d < r && d / r < m) { m = d / r; melhor = u; } }); return { u: melhor, p: p };
}
let toque = null;
function apertar(e) {
  let noMapa = estado === "jogo" && sobreOMapa(); toque = { noMapa: noMapa, meio: e.button === "middle", x: e.stageX, y: e.stageY, cx: camera.x, cy: camera.y, andou: false, soma: e.shiftKey || mundo.keyMatrix.shift, b: botoes.find(function (b) { return e.stageX > b.x && e.stageX < b.x + b.w && e.stageY > b.y && e.stageY < b.y + b.h; }) }; if (toque.meio) { toque.b = null; if (noMapa) centrar(doMundo(e.stageX, e.stageY)); } if (e.button === "right") { desistir(); toque = null; }
}
function arrastar(e) {
  if (!toque || toque.b || estado !== "jogo") return; let dx = e.stageX - toque.x, dy = e.stageY - toque.y; if (!toque.andou && Math.hypot(dx, dy) < (noDedo ? 12 : 6)) return; toque.andou = true; if (toque.soma && !toque.meio) { laco = { x: toque.x, y: toque.y, x2: e.stageX, y2: e.stageY }; return; } if (toque.noMapa) { let p = doMundo(e.stageX, e.stageY); camera.x = p.x; camera.y = p.y; camera.vai = null; olhando = true; return; } camera.vai = null; if (piloto && !olhando) return; camera.x = toque.cx - dx / vista.z; camera.y = toque.cy - dy / vista.z;
}
function soltarBotao(e) {
  let t = toque; toque = null; if (!t) return; if (laco) { let f = doMundo, a = f(Math.min(laco.x, laco.x2), Math.min(laco.y, laco.y2)), b = f(Math.max(laco.x, laco.x2), Math.max(laco.y, laco.y2)); selecao = naves.filter(function (u) { return !u.time && !u.guardada && !u.T.fixa && u.tipo !== "mothership" && u.x > a.x && u.x < b.x && u.y > a.y && u.y < b.y; }); laco = null; tocar("toque"); return; } if (t.andou || t.meio) return;
  if (t.b) { t.b.fn(); return; } if (estado !== "jogo") return; let a = acharEm(t.x, t.y); if (a.u) { if (a.u.time) clicarInimigo(a.u); else clicarUnidade(a.u, t.soma); } else if (!t.soma) clicarVazio(a.p, t.noMapa);
}
["w", "a", "s", "d"].forEach(function (k, i) { mundo.keyAction(k, null, ["up", "left", "down", "right"][i]); });
mundo.keyAction("space", function () { if (estado === "jogo") { mapaAberto = !mapaAberto; tocar("mapa"); } }, "map"); mundo.keyAction("x", desistir, "cancel"); mundo.keyAction("c", function () { if (estado === "jogo") centrar(times[0].mae); }, "home"); if (!noDedo) mundo.keyAction("shift", null, "group"); if (!noCanvas) ["up", "down", "left", "right"].forEach(function (k) { mundo.keyAction(k, null, ""); });

// ======================================================================== O CICLO
mundo.onEnterFrame = function () {
  if (!palco) return; tela = { l: palco.left, t: palco.top, w: palco.right - palco.left, h: palco.bottom - palco.top }; tela.x = tela.l + tela.w / 2; tela.y = tela.t + tela.h / 2; let k = mundo.keyMatrix;
  if (times.length) { let n = estado === "jogo" ? +opcoes.velocidade : 1; for (let i = 0; i < n; i++) if (times.length) passo(1 / 60); } else tempo++;
  if (estado === "jogo") {
    if (piloto && (k.w || k.a || k.s || k.d || k.up || k.left || k.right || k.down)) olhando = false; if (!piloto) olhando = false;
    if (piloto && !olhando) { camera.x += (piloto.x + Math.sin(piloto.r) * piloto.v * 0.35 - camera.x) * 0.09; camera.y += (piloto.y - Math.cos(piloto.r) * piloto.v * 0.35 - camera.y) * 0.09; }
    else { let v = mapaAberto ? 4 / vista.z : 15 / camera.z, dx = piloto ? 0 : (k.d || k.right ? 1 : 0) - (k.a || k.left ? 1 : 0), dy = piloto ? 0 : (k.s || k.down ? 1 : 0) - (k.w || k.up ? 1 : 0); camera.vx = (camera.vx || 0) + (dx * v - (camera.vx || 0)) * 0.16; camera.vy = (camera.vy || 0) + (dy * v - (camera.vy || 0)) * 0.16; camera.x += camera.vx; camera.y += camera.vy; if (dx || dy) camera.vai = null; if (camera.vai) { camera.x += (camera.vai.x - camera.x) * 0.16; camera.y += (camera.vai.y - camera.y) * 0.16; if (Math.hypot(camera.vai.x - camera.x, camera.vai.y - camera.y) < 3) camera.vai = null; } }
    let m = Math.hypot(camera.x, camera.y); if (m > MUNDO) { camera.x *= MUNDO / m; camera.y *= MUNDO / m; }
  }
  camera.z += (zoomQuer() - camera.z) * 0.12; olharDeLonge(); capturar();
};

// ---- sons: discretos, e mais fracos longe da câmera ----
const SONS = {
  tiro: { wave: "square", from: 980, to: 320, time: 0.06, volume: 0.011 }, bomba: { wave: "triangle", from: 260, to: 110, time: 0.14, volume: 0.05 }, carrega: { wave: "sawtooth", from: 90, to: 520, time: 0.95, volume: 0.02 }, raio: { wave: "sawtooth", from: 1400, to: 90, time: 0.45, volume: 0.06 }, estala: { wave: "noise", from: 2600, to: 300, time: 0.12, volume: 0.07 }, explode: { wave: "noise", from: 1700, to: 60, time: 0.45, volume: 0.14 }, estrondo: { wave: "noise", from: 1200, to: 35, time: 1.5, volume: 0.28 },
  solta: { wave: "square", time: 0.16, volume: 0.02, steps: [660, 990] }, chegou: { wave: "square", time: 0.06, volume: 0.008, steps: [520] }, toque: { wave: "square", time: 0.04, volume: 0.016, steps: [740] }, nao: { wave: "square", time: 0.1, volume: 0.016, steps: [180, 140] }, ordem: { wave: "square", time: 0.1, volume: 0.018, steps: [560, 840] }, kamikaze: { wave: "sawtooth", from: 220, to: 880, time: 0.5, volume: 0.035 }, mapa: { wave: "triangle", from: 300, to: 620, time: 0.16, volume: 0.05 },
  alarme: { wave: "square", time: 0.7, volume: 0.022, steps: [620, 0, 620, 0, 620] }, comeca: { wave: "square", time: 0.6, volume: 0.022, steps: [220, 330, 440, 660] }, vence: { wave: "square", time: 1.1, volume: 0.028, steps: [440, 554, 659, 880, 0, 880] }, perde: { wave: "square", time: 1.2, volume: 0.028, steps: [330, 262, 196, 147] }
}, VOLUMES = { baixo: 0.6, medio: 1.3, alto: 2.4 }; let ultimo = {};
function tocar(n, em) { if (!opcoes.som || !palco || !SONS[n]) return; let k = 1; if (em) { if (em.time && n !== "raio" && estado === "jogo" && !times[0].ve.has(em) && !visivel(em)) return; k = limite(1.25 - Math.hypot(em.x - camera.x, em.y - camera.y) / 1500, 0, 1); } if (k < 0.05 || tempo - (ultimo[n] || -99) < (n === "tiro" ? 4 : 3)) return; ultimo[n] = tempo; palco.playSound(Object.assign({}, SONS[n], { volume: Math.min(0.6, SONS[n].volume * k * VOLUMES[opcoes.volume]) })); }

// ---- o palco ----
// no Canvas Infinito, o botão do meio move o fundo. Com o mapa do jogo aberto, e só sobre ele, o botão fica com o jogo.
// Entra antes do palco para o teclado continuar ligado
let meio = function (e) { if (e.button !== 1 || !palco || estado !== "jogo" || !palco.mouseInside || !sobreOMapa()) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === "pointerdown") centrar(doMundo(palco.mouseX, palco.mouseY)); };
if (noCanvas) ["pointerdown", "mousedown"].forEach(function (t) { window.addEventListener(t, meio, true); });
let quadro = newAstrObj(); quadro.materialState = "gaseous"; quadro.draw = desenhar; mundo.addChild(foco); mundo.addChild(quadro); palco = createAstrStage(mundo, "center center"); palco.follow(foco); palco.contextMenu = false; camera.z = 1;
palco.onMousePress = apertar; palco.onMouseDrag = arrastar; palco.onMouseMove = arrastar; palco.onMouseRelease = soltarBotao; palco.onMouseWheel = function (e) { if (estado === "jogo" && !mapaAberto) roda = limite(roda * Math.pow(0.88, Math.sign(e.wheel)), 0.35, 2.2); };

// ---- opções: no Canvas Infinito, uma janela aberta por um botão; numa página, um quadro no canto ----
function montarOpcoes(lugar) {
  let lista = function (n, t, p) { return '<label style="display:grid;gap:4px"><span>' + t + '</span><select name="' + n + '" style="font:inherit;padding:5px 4px;width:100%">' + p.map(function (v) { return '<option value="' + v[0] + '">' + v[1] + "</option>"; }).join("") + "</select></label>"; }, marca = function (n, t) { return '<label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" name="' + n + '" style="width:18px;height:18px;margin:0">' + t + "</label>"; }, regua = function (n, t) { return '<label style="display:grid;gap:2px"><span>' + t + '</span><input type="range" name="' + n + '" min="0" max="100" step="5" style="width:100%;margin:0"></label>'; };
  lugar.innerHTML = '<div style="padding:10px 14px;font:14px/1.3 system-ui,sans-serif;display:grid;gap:9px">' + lista("velocidade", "Velocidade do jogo", [["1", "Normal"], ["2", "Dobrada"], ["3", "Tripla"]]) + lista("dificuldade", "Adversários", Object.keys(DIFICULDADES).map(function (k) { return [k, DIFICULDADES[k][0]]; })) + lista("cor", "Fósforo", Object.keys(CORES).map(function (k) { return [k, CORES[k].nome]; })) + regua("rastro", "Rastro") + regua("halo", "Halo") + marca("beacons", "Beacons podem ser destruídos") + marca("cenario", "Galáxias e nuvens ao fundo") + marca("vidro", "Fundo escuro do tubo") + marca("som", "Som") + lista("volume", "Volume", [["baixo", "Baixo"], ["medio", "Médio"], ["alto", "Alto"]]) + "</div>";
  lugar.querySelectorAll("[name]").forEach(function (c) { if (c.type === "checkbox") c.checked = opcoes[c.name]; else c.value = opcoes[c.name]; c.addEventListener("input", function () { opcoes[c.name] = c.type === "checkbox" ? c.checked : c.type === "range" ? +c.value : c.value; guardar(); }); c.addEventListener("change", function () { c.blur(); }); });
}
let encerrar = palco.remove;
if (noCanvas && window.widget && !window.widget._astrVazia) {
  let v = document.getElementById("viewport"), b = document.createElement("button"); if (exist("Opções")) remove("Opções"); window.appstarchessopcoes = function (id) { let e = document.getElementById(id); e.style.overflow = "auto"; montarOpcoes(e); };
  b.type = "button"; b.textContent = "Opções"; b.style.cssText = "position:absolute;top:12px;right:12px;z-index:1;padding:9px 16px;font:600 13px system-ui,sans-serif;background:var(--win-bg,#fff);color:var(--text,#1c1c22);border:1px solid var(--win-border,#c9cbd6);border-radius:8px;cursor:pointer";
  ["pointerdown", "mousedown", "touchstart"].forEach(function (t) { b.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
  b.addEventListener("click", function () { b.blur(); if (exist("Opções")) { remove("Opções"); return; } let h = Math.min(470, v.clientHeight - 90); run("Opções", "appstarchessopcoes", {}, 236, h); widget("Opções", 236, h, v.clientWidth - 248, 58); });
  palco._el.appendChild(b); palco.remove = function () { encerrar(); ["pointerdown", "mousedown"].forEach(function (t) { window.removeEventListener(t, meio, true); }); b.remove(); if (exist("Opções")) remove("Opções"); };
} else {
  let q = document.createElement("details"); q.style.cssText = "position:" + (palco._el === document.body ? "fixed" : "absolute") + ";top:10px;right:10px;z-index:3;max-height:calc(100% - 20px);overflow-y:auto;background:#fff;color:#26282b;border:1px solid #26282b;color-scheme:light";
  q.innerHTML = '<summary style="padding:8px 14px;font:bold 14px system-ui,sans-serif;cursor:pointer">Opções</summary><div style="width:230px"></div>'; q.firstChild.addEventListener("click", function () { let s = this; setTimeout(function () { s.blur(); }, 0); });
  montarOpcoes(q.lastChild); palco._el.appendChild(q); palco.remove = function () { encerrar(); q.remove(); };
}
