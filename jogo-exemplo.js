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
  if (this.keyMatrix.a) this.rotate -= 4;
  if (this.keyMatrix.d) this.rotate += 4;
  if (this.keyMatrix.w) {
    this.vx += Math.cos(this.rotate * Math.PI / 180) * 0.15;
    this.vy += Math.sin(this.rotate * Math.PI / 180) * 0.15;
  }
  this.x += this.vx;
  this.y += this.vy;
  darAVolta(this);
};
mundo.addChild(nave);

// ---- uma lua dentro da nave: gira com ela, no seu próprio ritmo ----
let lua = newAstrObj();
lua.framerate = 8;                        // 8 quadros por segundo; o resto roda a 60
lua.draw = function (ctx) { ctx.arc(34, 0, 4, 0, 7); ctx.fill(); };
lua.onEnterFrame = function () { this.rotate += 15; };
nave.addChild(lua);

// ---- rochas: uma é desenhada, as outras são clones ----
let rocha = newAstrObj();
rocha.materialState = "gaseous";          // sem isto, nave e rochas barrariam umas às outras
let rochas = [];
rocha.pontos = [[40, 0], [26, 30], [-6, 38], [-34, 22], [-40, -10], [-14, -24], [-8, -40], [28, -30]];
rocha.draw = function (ctx) {
  for (let p of this.pontos) ctx.lineTo(p[0], p[1]);
  ctx.closePath(); ctx.stroke();
};
rocha.onEnterFrame = function () {
  this.x += this.vx; this.y += this.vy; this.rotate += this.giro;
  darAVolta(this);
};
for (let i = 0; i < 6; i++) {
  let angulo = i * 60 + 20;
  novaRocha(Math.cos(angulo * Math.PI / 180) * 230, Math.sin(angulo * Math.PI / 180) * 170, 0.7 + Math.random() * 0.5);
}

// ---- funções do jogo ----
function novaRocha(x, y, tamanho) {
  let r = cloneAstrObj(rocha);
  r.x = x; r.y = y; r.scale = tamanho;
  r.vx = Math.random() * 2 - 1;
  r.vy = Math.random() * 2 - 1;
  r.giro = Math.random() * 2 - 1;
  mundo.addChild(r);
  rochas.push(r);
}
function quebrar(r) {                     // vira duas menores, até sumir
  rochas.splice(rochas.indexOf(r), 1);
  mundo.removeChild(r);
  mundo.stage.playSound("explosion", { time: 0.5 });
  if (r.scale > 0.5) for (let i = 0; i < 2; i++) novaRocha(r.x, r.y, r.scale * 0.6);
}
function atirar(quem, desvio) {
  mundo.stage.playSound("shot");
  let t = newAstrObj();
  t.materialState = "gaseous";
  t.x = quem.x; t.y = quem.y; t.rotate = quem.rotate + desvio;
  t.draw = function (ctx) { ctx.moveTo(18, 0); ctx.lineTo(27, 0); ctx.stroke(); };
  t.onEnterFrame = function () {
    this.x += Math.cos(this.rotate * Math.PI / 180) * 10;
    this.y += Math.sin(this.rotate * Math.PI / 180) * 10;
    let atingida = rochas.find((r) => r.hitTest(this));
    if (atingida) quebrar(atingida);
    if (atingida || this.currentFrame > 50) mundo.removeChild(this);
  };
  mundo.addChild(t);
}
function darAVolta(o) {                   // sai por um lado do Stage, volta pelo outro
  let s = o.stage;
  let m = Math.max(o.width, o.height) / 2; // calculados pelo engine (autosize)
  if (o.x > s.right + m) o.x = s.left - m;
  if (o.x < s.left - m) o.x = s.right + m;
  if (o.y > s.bottom + m) o.y = s.top - m;
  if (o.y < s.top - m) o.y = s.bottom + m;
}

setZoom(1);                               // só tem efeito no Canvas; na página avulsa é ignorado
createAstrStage(mundo, "center center");
