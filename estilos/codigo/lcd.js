// LCD: tinta preta sobre papel claro, com sombra e película. Precisa de base.js.
// Serve aos dois estilos: "segmentos" (visorSegmentos: tudo salta entre posições) e "fluido" (vivo e placa: movimento contínuo).
const TEMAS_LCD = {      // pelicula: a cor apagada do cenário. Troque-a a cada jogo; papel e tinta são a identidade do estilo
  laranja: { papel: "#dce0d3", tinta: "#0b0d0c", sombra: "#bcc0b4", pelicula: "#dcb68c" },
  azul: { papel: "#dce0d3", tinta: "#0b0d0c", sombra: "#bcc0b4", pelicula: "#93b7c2" },
  rosa: { papel: "#dce0d3", tinta: "#0b0d0c", sombra: "#bcc0b4", pelicula: "#d3a0ae" }
};
function textoLCD(c, t, x, y, tam, alinha) { c.font = "800 " + tam + "px 'Arial Narrow', 'Roboto Condensed', system-ui, sans-serif"; c.textAlign = alinha || "center"; c.fillText(t, x, y); }
const SETE = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];      // que traços formam cada algarismo
function digito(c, x, y, tracos) {
  let P = { a: [2, 0, 14, 4], b: [14, 2, 4, 13], c: [14, 17, 4, 13], d: [2, 28, 14, 4], e: [0, 17, 4, 13], f: [0, 2, 4, 13], g: [2, 14, 14, 4] };
  for (let t of tracos) ret(c, x + P[t][0], y + P[t][1], P[t][2], P[t][3]);
}
function numeroLCD(c, n, x, y, casas) { let s = String(n); for (let i = 0; i < s.length; i++) digito(c, x + (casas - s.length + i) * 25, y, SETE[+s[i]]); }      // alinhado à direita, em algarismos de 7 traços
function deslocar(solto) { return solto ? [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]] : [[1.8, 2.6]]; }      // solto (fundo transparente): contorno claro no lugar da sombra

// ---- fluido: cada figura que se mexe passa duas vezes, a sombra e a tinta ----
function vivo(ctx, tema, desenho, solto) {
  recorte = null; deslocar(solto).forEach(function (d) { ctx.save(); ctx.translate(d[0], d[1]); pinta(ctx, solto ? tema.papel : tema.sombra); desenho(ctx); ctx.restore(); });
  ctx.save(); recorte = tema.papel; pinta(ctx, tema.tinta); desenho(ctx); ctx.restore();
}
// o cenário parado vira uma imagem só, com película, sombra e tinta. k: pixels por unidade (escala x devicePixelRatio)
function placa(w, h, k, tema, pelicula, tinta, solto) {
  let nova = function () { let f = document.createElement("canvas"); f.width = Math.round(w * k); f.height = Math.round(h * k); let c = f.getContext("2d"); c.setTransform(k, 0, 0, k, 0, 0); return c; };
  let c = nova(), t = nova(), s = nova(); pinta(c, tema.pelicula); if (pelicula) pelicula(c); recorte = tema.papel; pinta(t, tema.tinta); tinta(t); c.setTransform(1, 0, 0, 1, 0, 0); s.setTransform(1, 0, 0, 1, 0, 0);
  deslocar(solto).forEach(function (d) { s.drawImage(t.canvas, d[0] * k, d[1] * k); }); s.globalCompositeOperation = "source-in"; s.fillStyle = solto ? tema.papel : tema.sombra; s.fillRect(0, 0, s.canvas.width, s.canvas.height);
  c.drawImage(s.canvas, 0, 0); c.drawImage(t.canvas, 0, 0); return c.canvas;
}

// ---- segmentos: o visor só muda quando a assinatura muda. O fantasma mostra, bem fraco, todas as posições possíveis ----
// o = { w, h, tema, fantasma(c), pelicula(c) }. mostrar(ctx, k, assinatura, desenho): desenho(c) pinta só o que está aceso, com furo() para os detalhes
function visorSegmentos(o) {
  let folha = document.createElement("canvas"), apagados = document.createElement("canvas"), filme = document.createElement("canvas"), antes = "", medida = 0;
  let abre = function (f, cor) { let c = f.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, f.width, f.height); c.setTransform(f.width / o.w, 0, 0, f.height / o.h, 0, 0); pinta(c, cor); return c; };
  return { mostrar: function (ctx, k, assinatura, desenho) {
    if (medida !== k) { medida = k; [folha, apagados, filme].forEach(function (f) { f.width = Math.round(o.w * k); f.height = Math.round(o.h * k); }); if (o.fantasma) o.fantasma(abre(apagados, o.tema.tinta)); if (o.pelicula) o.pelicula(abre(filme, o.tema.pelicula)); antes = null; }
    if (assinatura !== antes) { antes = assinatura; desenho(abre(folha, o.tema.tinta)); }
    ctx.fillStyle = o.tema.papel; ctx.fillRect(0, 0, o.w, o.h); ctx.drawImage(filme, 0, 0, o.w, o.h);
    ctx.globalAlpha = 0.05; ctx.drawImage(apagados, 0, 0, o.w, o.h); ctx.globalAlpha = 0.16; ctx.drawImage(folha, 1.8, 2.6, o.w, o.h); ctx.globalAlpha = 1; ctx.drawImage(folha, 0, 0, o.w, o.h);
  } };
}
