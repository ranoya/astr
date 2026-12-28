// Aranha: camadas, imagens e pernas articuladas. Ela segue o mouse (ou o dedo); as teclas também servem.
let mundo = newAstrObj();
let pontos = 0;

// ---- o corpo ----
let aranha = newAstrObj();
aranha.name = "aranha";
aranha.stepDistance = 34;      // o quanto um pé pode ficar para trás antes de dar o passo
aranha.stepTime = 7;           // quadros por passo
aranha.velocidade = 0;
aranha.draw = function (ctx) {
  ctx.fillStyle = "#33415c";
  ctx.beginPath(); ctx.ellipse(-24, 0, 25, 19, 0, 0, 7); ctx.fill();     // abdome
  ctx.beginPath(); ctx.ellipse(6, 0, 15, 12, 0, 0, 7); ctx.fill();       // cabeça
  ctx.fillStyle = "#f08a24";
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-36 + i * 11, 0, 3, 9 - i, 0, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.arc(14, -5, 2.5, 0, 7); ctx.arc(14, 5, 2.5, 0, 7); ctx.fill();
};
mundo.addChild(aranha, 1);     // camada 1: acima das chamas (que ficam em 0.1, 0.2...)

// ---- as pernas: dois ossos cada uma ----
function osso(comprimento, grossura) {
  let o = newAstrObj();
  o.boneLength = comprimento;
  o.draw = function (ctx) {
    ctx.strokeStyle = "#4d5f85"; ctx.lineWidth = grossura;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(this.boneLength, 0); ctx.stroke();
  };
  return o;
}
for (let lado of [-1, 1]) {
  for (let i = 0; i < 4; i++) {
    let coxa = osso(42, 6), canela = osso(54, 3);
    coxa.x = 10 - i * 7; coxa.y = lado * 9;
    coxa.bend = (i < 2 ? 1 : -1) * lado;            // para que lado o joelho dobra
    coxa.addBone(canela);                           // a canela fica presa na ponta da coxa
    aranha.addChild(coxa, -1);                      // camada negativa: atrás do corpo
    let angulo = (42 + i * 32) * Math.PI / 180;     // onde o pé descansa, em leque
    aranha.addLeg(coxa, Math.cos(angulo) * 88, Math.sin(angulo) * 86 * lado, (i + (lado > 0 ? 1 : 0)) % 2);
  }
}

// ---- andar: vira aos poucos para o alvo e acelera na direção em que está virada ----
aranha.keyAction("a", null, "virar").keyAction("d", null, "virar").keyAction("w", null, "andar");
aranha.onEnterFrame = function () {
  let k = this.keyMatrix, giro = (k.d ? 3 : 0) - (k.a ? 3 : 0), quer = k.w ? 4 : 0;
  if (!giro && !quer && this.stage.mouseInside) {
    let falta = ((this.mouseAngle - this.rotate + 540) % 360) - 180;
    giro = Math.max(-4, Math.min(4, falta * 0.12));
    if (this.mouseDistance > 45) quer = Math.min(4.5, this.mouseDistance / 30) * (Math.abs(falta) < 70 ? 1 : 0.2);
    else giro = 0;
  }
  this.velocidade += (quer - this.velocidade) * 0.15;
  this.rotate += giro;
  this.x += Math.cos(this.rotate * Math.PI / 180) * this.velocidade;
  this.y += Math.sin(this.rotate * Math.PI / 180) * this.velocidade;
  let s = this.stage;
  this.x = Math.max(s.left + 30, Math.min(s.right - 30, this.x));
  this.y = Math.max(s.top + 30, Math.min(s.bottom - 30, this.y));
};

// ---- as chamas: seis arquivos em sequência ----
function acender() {
  let chama = newAstrSprite("imagens/chama-{1-6}.png", { fps: 10, smooth: false });
  let s = mundo.stage;
  chama.scale = 2;
  chama.materialState = "gaseous";
  chama.gotoAndPlay(Math.floor(Math.random() * 6));   // cada uma começa num quadro diferente
  chama.x = s.left + 40 + Math.random() * (s.width - 80);
  chama.y = s.top + 40 + Math.random() * (s.height - 80);
  chama.onEnterFrame = function () {
    if (this.distanceTo(aranha) > 34) return;
    pontos++;
    this.stage.playSound("coin");
    acender();
    this.parent.removeChild(this);
  };
  mundo.addChild(chama);
}

let placar = newAstrObj();
placar.materialState = "gaseous";
placar.draw = function (ctx) {
  ctx.font = "bold 22px sans-serif"; ctx.textAlign = "left";
  ctx.fillText(pontos, this.stage.left + 18, this.stage.top + 34);
};
mundo.addChild(placar, 10);    // sempre por cima de tudo

createAstrStage(mundo, "center center");
for (let i = 0; i < 6; i++) acender();
