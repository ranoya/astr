// VECTREX: linhas de luz num tubo de fósforo, com o rastro do feixe. Extraído do Asteroides 2. Tudo fica dentro de VECTREX.
//
//   let tubo = VECTREX.tubo({ cor: "branco", rastro: 55, halo: 60, vidro: true });
//   a cada quadro do jogo (60 por segundo):
//     tubo.comeca(tempo);
//     tubo.linhas("nave", VECTREX.MODELOS.nave, { x: 0, y: 0, rotate: -90 });      // tinta, linhas, lugar
//     tubo.ponto("tiro", 40, 0, 2.1);
//     tubo.texto("1200", -300, -200, 26, 0);
//     tubo.fecha();
//   a cada quadro da tela: tubo.mostrar(ctx, { l: -400, t: -230, w: 800, h: 460 });
const VECTREX = (function () {
  // a curva do brilho: um clarão que cai depressa e uma cauda fraca, que demora. "guarda": quantos quadros, no máximo
  const FOSFORO = { clarao: 0.5, cai: 2.2, cauda: 0.34, some: 0.014, guarda: 120 };
  // a cor do fósforo aceso e a da cauda, quando ele está quase apagado. No colorido, cada tinta pode ter o seu par
  const CORES = {
    branco: { nome: "Branco azulado", aceso: "#f2f8ff", cauda: "#4d7dff" },
    verde: { nome: "Verde", aceso: "#d4ffdc", cauda: "#12c24a" },
    ambar: { nome: "Âmbar", aceso: "#fff0c8", cauda: "#ff8a00" },
    colorido: { nome: "Colorido", aceso: "#eaf2ff", cauda: "#4d7dff", nave: ["#c9fbff", "#00b4e6"], tiro: ["#fff6c4", "#ff9d00"], disco: ["#ffd0dc", "#ff2f62"], brasa: ["#ffe2b8", "#ff5a1f"] }
  };
  // o feixe riscava umas coisas com mais força que outras. Uma tinta nova começa em 0.75
  const FORCA = { rocha: 0.62, nave: 0.85, tiro: 1, disco: 0.85, brasa: 0.8, texto: 0.7 };

  // ---- as letras: pares de algarismos (x de 0 a 4, y de 0 a 7); no espaço, o feixe se apaga e muda de lugar ----
  const LETRAS = { A: "0602204246 0444", B: "06003041423303 3344453606", C: "40000646", "Ç": "40000646 2617", D: "00204244260600", E: "40000646 0333", F: "400006 0333", G: "41400006464323", H: "0006 4046 0343", I: "0040 2026 0646", J: "40460604", K: "0006 400346", L: "000646", M: "0600224046", N: "06004640", O: "0040460600", P: "0600404303", Q: "004044260600 2446", R: "0600404303 1346", S: "400003434606", T: "0040 2026", U: "00064640", V: "002640", W: "0006244640", X: "0046 4006", Y: "002240 2226", Z: "00400646",
    0: "0040460600", 1: "2026", 2: "004043030646", 3: "00404606 0343", 4: "000343 4046", 5: "400003434606", 6: "0006464303", 7: "004046", 8: "0040460600 0343", 9: "4303004046", "-": "1333", "^": "062046 1434" };      // ^: a nave, para contar as vidas
  function escrever(texto, x, y, altura, alinha) {      // devolve as linhas. alinha: 0 esquerda, 0.5 centro, 1 direita
    let u = altura / 6, saida = []; x -= (texto.length * 6 * u - 2 * u) * (alinha || 0);
    for (let i = 0; i < texto.length; i++) (LETRAS[texto[i]] || "").split(" ").forEach(function (l) { let t = []; for (let k = 0; k < l.length; k += 2) t.push([x + (i * 6 + +l[k]) * u, y + l[k + 1] * u]); if (t.length > 1) saida.push(t); });
    return saida;
  }

  // ---- modelos: cada um é uma lista de linhas, e cada linha, uma lista de pontos. A frente é para a direita ----
  const MODELOS = {
    nave: [[[17, 0], [-12, -10]], [[17, 0], [-12, 10]], [[-8, -8.6], [-8, 8.6]]],
    disco: [[[-24, 3], [-9, -6], [9, -6], [24, 3], [9, 11], [-9, 11], [-24, 3], [24, 3]], [[-9, -6], [-5, -15], [5, -15], [9, -6]]],
    chama: function () { return [[[-9, -5], [-17 - Math.random() * 11, 0], [-9, 5]]]; }      // muda a cada quadro, e aparece dois quadros a cada quatro
  };
  function rocha(raio, sorteio) {         // um contorno irregular, com alguns recuos fundos. A última ponta repete a primeira, para fechar
    let r = sorteio || Math.random, n = 10 + Math.floor(r() * 3), p = []; for (let i = 0; i < n; i++) { let a = (i + (r() - 0.5) * 0.56) / n * Math.PI * 2, d = raio * (r() < 0.25 ? 0.5 + r() * 0.18 : 0.84 + r() * 0.22); p.push([Math.cos(a) * d, Math.sin(a) * d]); } return [p.concat([p[0]])];
  }
  function dentro(linha, graus, x, y) {   // o ponto (x, y), a partir do centro, está dentro do contorno girado? É a colisão do estilo: pelo desenho, não por um círculo
    let a = -graus * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), px = x * c - y * s, py = x * s + y * c, d = false;
    for (let i = 0, j = linha.length - 1; i < linha.length; j = i++) if (linha[i][1] > py !== linha[j][1] > py && px < (linha[j][0] - linha[i][0]) * (py - linha[i][1]) / (linha[j][1] - linha[i][1]) + linha[i][0]) d = !d; return d;
  }
  function desmanchar(linhas, o) {        // ao ser destruído, um modelo se solta nas próprias linhas. Devolve os pedaços: { linhas, x, y, rotate, vx, vy, giro }
    let a = (o.rotate || 0) * Math.PI / 180, c = Math.cos(a) * (o.scale || 1), s = Math.sin(a) * (o.scale || 1), saida = [];
    linhas.forEach(function (l) { for (let i = 1; i < l.length; i++) { let p = l[i - 1], q = l[i], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; saida.push({ linhas: [[[p[0] - mx, p[1] - my], [q[0] - mx, q[1] - my]]], x: o.x + mx * c - my * s, y: o.y + mx * s + my * c, rotate: o.rotate || 0, scale: o.scale || 1, vx: (o.vx || 0) * 0.4 + (Math.random() - 0.5) * 1.6, vy: (o.vy || 0) * 0.4 + (Math.random() - 0.5) * 1.6, giro: (Math.random() - 0.5) * 6 }); } });
    return saida;
  }

  // ---- o tubo ----
  function rgb(c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }
  function riscar(path, linhas) { linhas.forEach(function (l) { l.forEach(function (p, i) { path[i ? "lineTo" : "moveTo"](p[0], p[1]); }); }); }
  function tubo(opcoes) {
    let T = Object.assign({ cor: "branco", rastro: 55, halo: 60, vidro: true, clarao: 0 }, opcoes), memoria = [], fantasmas = [], letreiro = { sig: "", path: null }, atual = null, textos = [], tons = {}, vazio = [];
    function forca(t) { return FORCA[t] || 0.75; }
    function brilho(n) {                  // o quanto ainda brilha uma linha riscada há n quadros
      if (n === 0) return 1; let p = T.rastro / 100; if (!p) return 0;
      return FOSFORO.clarao * Math.exp(-n / FOSFORO.cai) * Math.min(1, p * 3) + FOSFORO.cauda * Math.exp(-n / (3 + p * p * 58));
    }
    function tom(tinta, n) {              // da cor acesa à da cauda, em 24 passos
      let C = CORES[T.cor], par = C[tinta] || [C.aceso, C.cauda], id = par.join(), k = Math.min(23, Math.round(n * 1.6));
      if (!tons[id]) { let a = rgb(par[0]), b = rgb(par[1]); tons[id] = Array.from({ length: 24 }, function (v, i) { let u = 1 - Math.pow(1 - i / 23, 2); return "rgb(" + a.map(function (x, j) { return Math.round(x + (b[j] - x) * u); }) + ")"; }); }
      return tons[id][k];
    }
    function grupo(tinta) { return atual.tracos[tinta] || (atual.tracos[tinta] = { linhas: new Path2D(), pontos: [] }); }

    T.limpa = function () { memoria = []; fantasmas = []; };      // ao mudar o tamanho da tela
    T.comeca = function (n) { atual = { n: n, tracos: {} }; textos = []; };
    T.linhas = function (tinta, linhas, o) {
      let a = (o && o.rotate || 0) * Math.PI / 180, k = o && o.scale || 1, c = Math.cos(a) * k, s = Math.sin(a) * k, x = o && o.x || 0, y = o && o.y || 0;
      riscar(grupo(tinta).linhas, linhas.map(function (l) { return l.map(function (p) { return [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c]; }); }));
    };
    T.ponto = function (tinta, x, y, raio) { grupo(tinta).pontos.push([x, y, raio || 1]); };      // o feixe parado: tiros e faíscas
    T.texto = function (texto, x, y, altura, alinha, ate) { textos.push([texto, x, y, altura, alinha || 0, ate === undefined ? 999 : Math.floor(ate)]); };      // ate: quantas linhas já foram riscadas, para o feixe escrever aos poucos
    T.fecha = function () {
      memoria.unshift(atual); if (memoria.length > FOSFORO.guarda) memoria.pop(); fantasmas = fantasmas.filter(function (f) { return ++f.n < FOSFORO.guarda; }); T.clarao *= 0.9;
      let sig = JSON.stringify(textos); if (sig === letreiro.sig) return; let p = new Path2D(); textos.forEach(function (t) { riscar(p, escrever(t[0], t[1], t[2], t[3], t[4]).slice(0, t[5])); });
      if (letreiro.path) fantasmas.push({ path: letreiro.path, n: 0 }); letreiro = { sig: sig, path: textos.length ? p : null };      // o texto que mudou deixa um fantasma
    };
    T.mostrar = function (ctx, F, papel) {      // F: a área visível { l, t, w, h }. papel: a cor das linhas quando vidro é false (fundo transparente)
      let C = CORES[T.cor], cor = function (tinta, n) { return T.vidro ? tom(tinta, n) : C[tinta] ? C[tinta][1] : papel || "#000000"; }; ctx.save();
      if (T.vidro) {
        ctx.fillStyle = "#030407"; ctx.fillRect(F.l - 1, F.t - 1, F.w + 2, F.h + 2); let x = F.l + F.w / 2, y = F.t + F.h / 2, g = ctx.createRadialGradient(x, y, 0, x, y, Math.hypot(F.w, F.h) * 0.55), c = rgb(C.cauda).join();
        g.addColorStop(0, "rgba(" + c + "," + (0.07 + T.clarao) + ")"); g.addColorStop(1, "rgba(" + c + ",0)"); ctx.fillStyle = g; ctx.fillRect(F.l - 1, F.t - 1, F.w + 2, F.h + 2);
      }
      ctx.lineJoin = ctx.lineCap = "round";
      let traco = function (g, tinta, n, luz) {
        ctx.globalAlpha = Math.min(1, luz); ctx.strokeStyle = ctx.fillStyle = cor(tinta, n); ctx.lineWidth = n ? 1.5 : 1.7; ctx.stroke(g.linhas);
        g.pontos.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], p[2] * (n ? 0.85 : 1), 0, 7); ctx.fill(); });
      };
      for (let n = memoria.length - 1; n >= 0; n--) {      // do mais velho ao mais novo
        let b = brilho(n), M = memoria[n], de = n > 60 ? 4 : n > 24 ? 2 : 1; if (b < FOSFORO.some || M.n % de) continue; b *= Math.sqrt(de);      // na cauda, menos quadros e um pouco mais fortes. A escolha é pelo número do quadro, não pela idade: pela idade, o rastro cintila
        for (let tinta in M.tracos) traco(M.tracos[tinta], tinta, n, n ? b * forca(tinta) * (tinta === "tiro" ? 1.5 : 1) : 0.45 + forca(tinta) * 0.55);
      }
      fantasmas.forEach(function (f) { let b = brilho(f.n) * 1.4; if (b > FOSFORO.some) traco({ linhas: f.path, pontos: vazio }, "texto", f.n, b); });
      if (letreiro.path) traco({ linhas: letreiro.path, pontos: vazio }, "texto", 0, 0.9);
      let h = T.halo / 100 * (T.vidro ? 1 : 0.45); if (h && memoria[0]) {      // o halo: a luz que se espalha dentro do vidro. Só no quadro de agora
        if (T.vidro) ctx.globalCompositeOperation = "lighter";
        let espalha = function (g, tinta) { ctx.strokeStyle = ctx.fillStyle = cor(tinta, 9); [[11, 0.075], [5, 0.17]].forEach(function (k) { ctx.lineWidth = k[0]; ctx.globalAlpha = Math.min(1, k[1] * h * (0.5 + forca(tinta))); ctx.stroke(g.linhas); g.pontos.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], p[2] + k[0] * 0.8, 0, 7); ctx.fill(); }); }); };
        for (let tinta in memoria[0].tracos) espalha(memoria[0].tracos[tinta], tinta); if (letreiro.path) espalha({ linhas: letreiro.path, pontos: vazio }, "texto");
      }
      ctx.restore();
    };
    return T;
  }
  return { FOSFORO: FOSFORO, CORES: CORES, FORCA: FORCA, LETRAS: LETRAS, MODELOS: MODELOS, tubo: tubo, escrever: escrever, rocha: rocha, dentro: dentro, desmanchar: desmanchar };
})();
