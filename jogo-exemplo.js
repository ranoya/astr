// Exemplo do Asteroids Engine: este mesmo código roda no Canvas e numa página avulsa.

let mundo = newAstrObj();                 // será a raiz do Stage

// ---- a nave ----
let nave = newAstrObj();
nave.vx = 0;
nave.vy = 0;
nave.draw = function (ctx) {
  ctx.moveTo(17, 0); ctx.lineTo(-12, -10); ctx.lineTo(-7, 0); ctx.lineTo(-12, 10);
  ctx.closePath(); ctx.stroke();
};
nave.keyAction("a", null, "gira");        // só declara: quem usa é o keyMatrix, abaixo
nave.keyAction("d", null, "gira");
nave.keyAction("w", null, "acelera");
nave.keyAction("space", function () { atirar(this, 0); }, "atira");
nave.keyAction("w+space", function () {   // ação conjunta: acelerando, o tiro sai triplo
  atirar(this, -12); atirar(this, 0); atirar(this, 12);
}, "tiro triplo");

nave.onEnterFrame = function () {
  if (this.keyMatrix.a) this.rotation -= 4;
  if (this.keyMatrix.d) this.rotation += 4;
  if (this.keyMatrix.w) {
    this.vx += Math.cos(this.rotation * Math.PI / 180) * 0.15;
    this.vy += Math.sin(this.rotation * Math.PI / 180) * 0.15;
  }
  this.x += this.vx;
  this.y += this.vy;
  darAVolta(this, 20);
};
mundo.addChild(nave);

// ---- uma lua dentro da nave: gira com ela, no seu próprio ritmo ----
let lua = newAstrObj();
lua.framerate = 8;                        // 8 quadros por segundo; o resto roda a 60
lua.draw = function (ctx) { ctx.arc(34, 0, 4, 0, 7); ctx.fill(); };
lua.onEnterFrame = function () { this.rotation += 15; };
nave.addChild(lua);

// ---- rochas: uma é desenhada, as outras são clones ----
let rocha = newAstrObj();
rocha.pontos = [[40, 0], [26, 30], [-6, 38], [-34, 22], [-40, -10], [-14, -24], [-8, -40], [28, -30]];
rocha.draw = function (ctx) {
  for (let p of this.pontos) ctx.lineTo(p[0], p[1]);
  ctx.closePath(); ctx.stroke();
};
rocha.onEnterFrame = function () {
  this.x += this.vx; this.y += this.vy; this.rotation += this.giro;
  darAVolta(this, 45);
};
for (let i = 0; i < 6; i++) {
  let r = cloneAstrObj(rocha);
  let angulo = i * 60 + 20;
  r.x = Math.cos(angulo * Math.PI / 180) * 230;
  r.y = Math.sin(angulo * Math.PI / 180) * 170;
  r.vx = Math.random() * 2 - 1;
  r.vy = Math.random() * 2 - 1;
  r.giro = Math.random() * 2 - 1;
  r.scale = 0.5 + Math.random() * 0.7;
  mundo.addChild(r);
}

// ---- funções do jogo ----
function atirar(quem, desvio) {
  let t = newAstrObj();
  t.x = quem.x; t.y = quem.y; t.rotation = quem.rotation + desvio;
  t.draw = function (ctx) { ctx.moveTo(18, 0); ctx.lineTo(27, 0); ctx.stroke(); };
  t.onEnterFrame = function () {
    this.x += Math.cos(this.rotation * Math.PI / 180) * 10;
    this.y += Math.sin(this.rotation * Math.PI / 180) * 10;
    if (this.currentFrame > 50) this.parent.removeChild(this);
  };
  mundo.addChild(t);
}
function darAVolta(o, m) {                // sai por um lado do Stage, volta pelo outro
  let s = o.stage;
  if (o.x > s.right + m) o.x = s.left - m;
  if (o.x < s.left - m) o.x = s.right + m;
  if (o.y > s.bottom + m) o.y = s.top - m;
  if (o.y < s.top - m) o.y = s.bottom + m;
}

setZoom(1);                               // só tem efeito no Canvas; na página avulsa é ignorado
createAstrStage(mundo, "center center");
