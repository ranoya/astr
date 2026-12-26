// Exemplo do Asteroids Engine: um jogo de plataforma, com .materialState e .gravity

let mundo = newAstrObj();

// ---- cria um bloco: largura, altura, posição ----
function bloco(largura, altura, x, y) {
  let b = newAstrObj();
  b.x = x; b.y = y;
  b.draw = function (ctx) { ctx.strokeRect(-largura / 2, -altura / 2, largura, altura); };
  mundo.addChild(b);
  return b;
}

// ---- o cenário: tudo começa como "solid" ----
bloco(280, 20, -190, 90);                 // chão da esquerda
bloco(170, 20, 245, 90);                  // chão da direita
bloco(90, 14, -110, 10);                  // plataforma
let rampa = bloco(150, 14, 235, 50);
rampa.rotate = -20;

// ---- a água, num tanque entre os dois chãos ----
bloco(10, 130, -45, 165);
bloco(10, 130, 155, 165);
bloco(210, 10, 55, 235);
let agua = bloco(190, 130, 55, 165);
agua.materialState = "liquid";
agua.alpha = 0.35;
agua.draw = function (ctx) { ctx.fillStyle = "#3b8eea"; ctx.fillRect(-95, -65, 190, 130); };

// ---- moedas: "gaseous", o herói passa por elas; o hitTest percebe o toque ----
for (let i = 0; i < 3; i++) {
  let moeda = newAstrObj();
  moeda.x = -140 + i * 30; moeda.y = -20;
  moeda.materialState = "gaseous";
  moeda.draw = function (ctx) { ctx.arc(0, 0, 8, 0, 7); ctx.stroke(); };
  moeda.onEnterFrame = function () {
    this.scaleX = Math.cos(this.currentFrame / 15);
    if (this.hitTest(heroi)) {
      this.stage.playSound("coin");
      mundo.removeChild(this);
    }
  };
  mundo.addChild(moeda);
}

// ---- o herói ----
let heroi = newAstrObj();
heroi.x = -260; heroi.y = 0;
heroi.gravity = "bottom";
heroi.gravityMode = "accelerate";
heroi.gravityForce = 0.5;
heroi.draw = function (ctx) {
  ctx.fillRect(-10, -16, 20, 32);
};
heroi.keyAction("a", null, "esquerda");
heroi.keyAction("d", null, "direita");
heroi.keyAction("space", function () {
  if (this.touching.bottom) this.gravitySpeedY = -10;      // pula só se estiver pisando em algo
  else if (this.touching.liquid) this.gravitySpeedY = -9;  // na água, dá braçadas
  else return;
  this.stage.playSound("jump");
}, "pula");
heroi.onEnterFrame = function () {
  if (this.keyMatrix.a) this.x -= 3;
  if (this.keyMatrix.d) this.x += 3;
  if (this.y > 500) { this.x = -260; this.y = -100; this.gravitySpeedY = 0; } // caiu: volta
};
mundo.addChild(heroi);

createAstrStage(mundo, "center center");
mundo.y = -70;
mundo.scale = Math.min(1, mundo.stage.width / 700); // a fase tem 700 de largura: encolhe para caber
