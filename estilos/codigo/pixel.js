// PIXEL 8 BITS: fundo preto, poucas cores chapadas, tudo numa grade em que cada ponto vale 2 x 2 unidades. Precisa de base.js.
const CORES = { tabua: "#e0702c", laje: "#7a6fb0", escada: "#f0d878", sobe: "#58d878", desce: "#f878b0", elevador: "#58c8f0", ouro: "#f8d030", tambor: "#e04048" };      // poucas cores chapadas, como nos micros de 8 bits
const LETRAS = { R: "#e04048", Y: "#f8d030", A: "#58c8f0", T: "#f0f0f0" };      // uma letra por cor; acrescente as do seu jogo
const PIXEL = {
  tambor: ["..RRRRR..", ".RRRRRRR.", "RRR...RRR", "RR.....RR", "RR.RRR.RR", "RR.....RR", "RRR...RRR", ".RRRRRRR.", "..RRRRR.."],
  porca: ["..YYYY..", ".YYYYYY.", "YYY..YYY", "YY....YY", "YY....YY", "YYY..YYY", ".YYYYYY.", "..YYYY.."],
  chave: ["AA....AA", "AA....AA", "AAA..AAA", ".AAAAAA.", "...AA...", "...AA...", "...AA...", "...AA..."],
  tijolo: ["........", "TTTTTTTT", "T.TT.TTT", "T.TT.TTT", "TTTTTTTT", "TTTTTTTT", "........", "........"]
};      // os sprites, desenhados em texto: "." é vazio
function px(c, x, y, w, h, cor) { c.fillStyle = cor; let a = Math.round(x / 2) * 2, b = Math.round(y / 2) * 2; c.fillRect(a, b, Math.max(2, Math.round(w / 2) * 2), Math.max(2, Math.round(h / 2) * 2)); }      // um retângulo preso à grade
let figuras = {};
function figura(nome, espelho, giro) {    // monta o sprite uma vez e guarda
  let id = nome + (espelho ? "-" : "+") + (giro || 0); if (figuras[id]) return figuras[id];
  let l = PIXEL[nome], f = document.createElement("canvas"), g = document.createElement("canvas"); g.width = l[0].length; g.height = l.length; let c = g.getContext("2d");
  l.forEach(function (s, y) { for (let x = 0; x < s.length; x++) if (LETRAS[s[x]]) { c.fillStyle = LETRAS[s[x]]; c.fillRect(espelho ? s.length - 1 - x : x, y, 1, 1); } });
  if (!giro) return figuras[id] = g;
  f.width = g.width; f.height = g.height; c = f.getContext("2d"); c.translate(f.width / 2, f.height / 2); c.rotate(giro * Math.PI / 2); c.drawImage(g, -g.width / 2, -g.height / 2); return figuras[id] = f;
}
function carimbo(ctx, f, x, y) {          // (x, y): o meio da base
  let w = f.width * 2, h = f.height * 2, a = Math.round((x - w / 2) / 2) * 2, b = Math.round((y - h) / 2) * 2; ctx.imageSmoothingEnabled = false; ctx.drawImage(f, a, b, w, h);
}
function textoPixel(c, t, x, y, tam, alinha) { c.font = "bold " + tam + "px 'Courier New', ui-monospace, monospace"; c.textAlign = alinha || "center"; c.fillText(t, x, y); }
function riscoPixel(c, a, b, w) { let n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1); for (let i = 0; i <= n; i++) c.fillRect(Math.round(a[0] + (b[0] - a[0]) * i / n - w / 2), Math.round(a[1] + (b[1] - a[1]) * i / n - w / 2), w, w); }      // uma linha sem suavização, para riscar esqueletos numa grade pequena
