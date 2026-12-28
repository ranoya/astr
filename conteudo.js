// Textos e exemplos da referência. Cada item vira um bloco da página: nome, ficha (tipo e valor inicial), texto e código.
window.ASTR_ABERTURA = `let sol = newAstrObj();
sol.draw = function (ctx) {
  ctx.fillStyle = "#e8a317";
  ctx.arc(0, 0, 24, 0, 7); ctx.fill();
};

let terra = newAstrObj();
terra.x = 95;
terra.draw = function (ctx) {
  ctx.fillStyle = "#1f7ac8";
  ctx.arc(0, 0, 11, 0, 7); ctx.fill();
};
terra.gravity = sol;              // o sol atrai a terra
terra.gravityMode = "accelerate";
terra.gravityForce = 0.03;
terra.gravitySpeedY = 1.69;       // o empurrão que a põe em órbita
sol.addChild(terra);

let lua = newAstrObj();
lua.draw = function (ctx) { ctx.arc(24, 0, 4, 0, 7); ctx.fill(); };
lua.onEnterFrame = function () { this.rotate += 4; };
terra.addChild(lua);              // a lua vai junto com a terra

createAstrStage(sol, "center center");`;

window.ASTR_REFERENCIA = [
{ id: 'funcoes', titulo: 'Funções', texto: '<p>Três funções bastam: uma cria objetos, outra os copia e a terceira os põe na tela. Para usar imagens há mais duas, na seção <a href="#imagens">Imagens e animações</a>.</p>', itens: [
{ nome: 'newAstrObj()', id: 'newAstrObj', ficha: 'Devolve um AstrObj novo. Não recebe parâmetros.',
  texto: '<p>Cria um objeto com todas as propriedades descritas abaixo, nos valores iniciais. Você pode acrescentar as suas, como <code>vida</code> ou <code>velocidade</code>. Se der a ele um <code>name</code>, as mensagens de erro usarão esse nome.</p>',
  codigo: `let caixa = newAstrObj();
caixa.name = "caixa";
caixa.velocidade = 2;            // uma propriedade sua

caixa.draw = function (ctx) {
  ctx.strokeRect(-20, -20, 40, 40);
};
caixa.onEnterFrame = function () {
  this.rotate += this.velocidade;
};

createAstrStage(caixa, "center center");` },
{ nome: 'cloneAstrObj(obj)', id: 'cloneAstrObj', ficha: 'Devolve uma cópia independente de obj.',
  texto: '<p>A cópia começa com os valores que o original tem naquele momento, inclusive os filhos, as teclas e as suas propriedades. Depois disso, mudar um não altera o outro.</p><p>Arrays e objetos simples são copiados por inteiro. Funções e imagens são compartilhadas. A cópia nasce fora do palco: use <code>addChild</code>.</p>',
  codigo: `let mundo = newAstrObj();

let flor = newAstrObj();
flor.draw = function (ctx) {
  for (let i = 0; i < 5; i++) {
    ctx.rotate(Math.PI * 2 / 5);
    ctx.moveTo(22, 0);
    ctx.arc(14, 0, 8, 0, 7);
  }
  ctx.stroke();
};
flor.onEnterFrame = function () { this.rotate += this.giro; };

for (let i = -2; i <= 2; i++) {
  let copia = cloneAstrObj(flor);
  copia.x = i * 62;
  copia.giro = i;                // cada cópia tem o seu
  mundo.addChild(copia);
}

createAstrStage(mundo, "center center");` },
{ nome: 'createAstrStage(obj, coordsystem, place)', id: 'createAstrStage', ficha: 'Cria o Stage, começa a rodar e devolve o Stage.',
  texto: '<ul><li><code>obj</code>: o AstrObj que será a raiz.</li><li><code>coordsystem</code>: onde fica o ponto (0, 0). Combine <code>top</code>, <code>center</code> ou <code>bottom</code> com <code>left</code>, <code>center</code> ou <code>right</code>. Sem ele, <code>"top left"</code>.</li><li><code>place</code>: o elemento que recebe o Stage, como <code>"#meudiv"</code> ou <code>"#meudiv .jogo"</code>. Sem ele, a página toda.</li></ul><p>Só há um Stage por lugar: criar outro no mesmo elemento encerra o anterior. O elemento precisa ter altura; se não tiver, o engine usa 400 pixels e avisa no console.</p>',
  codigo: `let marca = newAstrObj();
marca.draw = function (ctx) {
  ctx.moveTo(-60, 0); ctx.lineTo(60, 0);
  ctx.moveTo(0, -60); ctx.lineTo(0, 60);
  ctx.stroke();
  ctx.font = "14px sans-serif";
  ctx.fillText("(0, 0)", -52, -10);
};

// Troque por "top left", "center center"...
createAstrStage(marca, "bottom right");

// Numa página sua, para usar um div:
// createAstrStage(marca, "center center", "#meudiv");` }
] },

{ id: 'forma', titulo: 'AstrObj: posição e forma', texto: '<p>Basta atribuir um valor: na próxima atualização da tela, o objeto já aparece assim. Tudo é relativo ao pai, então mover, girar ou ampliar um objeto leva junto o que está dentro dele.</p>', itens: [
{ nome: 'x, y', id: 'x', ficha: 'Número. Começam em 0.',
  texto: '<p>A posição, a partir do (0, 0) do pai. Na raiz, a partir do (0, 0) do Stage.</p>',
  codigo: `let barco = newAstrObj();
barco.draw = function (ctx) {
  ctx.moveTo(-40, 0); ctx.lineTo(40, 0);
  ctx.lineTo(25, 20); ctx.lineTo(-25, 20);
  ctx.closePath(); ctx.stroke();
};
barco.onEnterFrame = function () {
  this.x = Math.sin(this.currentFrame / 40) * 90;
};

let bandeira = newAstrObj();
bandeira.x = 0;                  // relativo ao barco
bandeira.y = -40;
bandeira.draw = function (ctx) {
  ctx.fillStyle = "#c8161d";
  ctx.fillRect(0, 0, 26, 16);
  ctx.moveTo(0, 0); ctx.lineTo(0, 40); ctx.stroke();
};
barco.addChild(bandeira);        // vai junto

createAstrStage(barco, "center center");` },
{ nome: 'rotate', id: 'rotate', ficha: 'Graus, no sentido horário. Começa em 0.',
  texto: '<p>Gira o objeto em torno do próprio (0, 0). Para girar em torno de um canto, desenhe com o canto no (0, 0). As funções <code>Math.cos</code> e <code>Math.sin</code> usam radianos: multiplique por <code>Math.PI / 180</code>.</p>',
  codigo: `let relogio = newAstrObj();
relogio.draw = function (ctx) {
  ctx.arc(0, 0, 80, 0, 7); ctx.stroke();
};

function ponteiro(tamanho, passo) {
  let p = newAstrObj();
  p.draw = function (ctx) {      // a ponta de baixo fica no (0, 0)
    ctx.moveTo(0, 0); ctx.lineTo(0, -tamanho); ctx.stroke();
  };
  p.onEnterFrame = function () { this.rotate += passo; };
  relogio.addChild(p);
}
ponteiro(70, 3);
ponteiro(45, 0.25);

createAstrStage(relogio, "center center");` },
{ nome: 'scale', id: 'scale', ficha: 'Número. Começa em 1.',
  texto: '<p>Amplia (acima de 1) ou reduz (abaixo de 1) por igual, na largura e na altura. As linhas engrossam junto.</p>',
  codigo: `let coracao = newAstrObj();
coracao.draw = function (ctx) {
  ctx.fillStyle = "#c8161d";
  ctx.moveTo(0, 40);
  ctx.bezierCurveTo(-60, 0, -40, -45, 0, -18);
  ctx.bezierCurveTo(40, -45, 60, 0, 0, 40);
  ctx.fill();
};
coracao.onEnterFrame = function () {
  this.scale = 1.2 + Math.sin(this.currentFrame / 8) * 0.2;
};

createAstrStage(coracao, "center center");` },
{ nome: 'scaleX, scaleY', id: 'scaleX', ficha: 'Número. Começam em 1.',
  texto: '<p>Deformam só a largura ou só a altura, e multiplicam o <code>scale</code>. Um valor negativo espelha: <code>scaleX = -1</code> faz um personagem olhar para o outro lado sem precisar de outro desenho.</p>',
  codigo: `let bola = newAstrObj();
bola.y = -60;
bola.velocidade = 0;
bola.draw = function (ctx) {     // o (0, 0) é a base da bola
  ctx.arc(0, -25, 25, 0, 7); ctx.fill();
};
bola.onEnterFrame = function () {
  this.velocidade += 0.4;
  this.y += this.velocidade;
  if (this.y > 80) { this.y = 80; this.velocidade = -10.5; }

  let amasso = Math.max(0, this.y - 50) / 30;
  this.scaleX = 1 + amasso * 0.4;
  this.scaleY = 1 - amasso * 0.4;
};

createAstrStage(bola, "center center");` },
{ nome: 'alpha', id: 'alpha', ficha: 'De 0 (transparente) a 1 (opaco). Começa em 1.',
  texto: '<p>A opacidade do objeto. Multiplica a dos filhos: com 0.5 no pai e 0.5 no filho, o filho aparece com 0.25.</p>',
  codigo: `let mundo = newAstrObj();
for (let i = 1; i <= 5; i++) {
  let q = newAstrObj();
  q.x = -150 + i * 50;
  q.alpha = i / 5;
  q.draw = function (ctx) { ctx.fillRect(-20, -20, 40, 40); };
  mundo.addChild(q);
}
createAstrStage(mundo, "center center");` },
{ nome: 'visible', id: 'visible', ficha: 'true ou false. Começa em true.',
  texto: '<p>Com <code>false</code>, o objeto e o que está dentro dele somem da tela, mas continuam funcionando: <code>onEnterFrame</code>, teclas, gravidade e contato. Uma parede invisível ainda barra. Para que não barre, use também <code>materialState = "gaseous"</code>.</p>',
  codigo: `let farol = newAstrObj();
farol.framerate = 2;             // 2 quadros por segundo
farol.draw = function (ctx) {
  ctx.fillStyle = "#c8161d";
  ctx.arc(0, 0, 40, 0, 7); ctx.fill();
};
farol.onEnterFrame = function () {   // continua rodando invisível
  this.visible = !this.visible;
};
createAstrStage(farol, "center center");` }
] },

{ id: 'tamanho', titulo: 'AstrObj: tamanho', texto: '<p>O engine mede o que você desenha. Esses valores informam o tamanho; mudá-los não deforma o objeto.</p>', itens: [
{ nome: 'width, height', id: 'width', ficha: 'Número. Calculados pelo engine enquanto autosize for true.',
  texto: '<p>O tamanho do box do objeto: o que o <code>draw</code> desenha mais os filhos visíveis. Já inclui a escala e a espessura das linhas. É medido nos eixos do objeto, então girar não o altera. Fica disponível mesmo antes de o objeto entrar no palco.</p><p>Para medir, o engine às vezes chama o <code>draw</code> fora da tela. Por isso, o <code>draw</code> deve só desenhar; a lógica fica no <code>onEnterFrame</code>.</p>',
  codigo: `let bola = newAstrObj();
bola.vx = 2.5; bola.vy = 2;
bola.draw = function (ctx) { ctx.arc(0, 0, 18, 0, 7); ctx.fill(); };

bola.onEnterFrame = function () {
  this.x += this.vx;
  this.y += this.vy;
  let s = this.stage;            // quica exatamente na borda
  if (this.x + this.width / 2 > s.right || this.x - this.width / 2 < s.left) this.vx *= -1;
  if (this.y + this.height / 2 > s.bottom || this.y - this.height / 2 < s.top) this.vy *= -1;
};

createAstrStage(bola, "center center");` },
{ nome: 'autosize', id: 'autosize', ficha: 'true ou false. Começa em true.',
  texto: '<p>Com <code>false</code>, <code>width</code> e <code>height</code> passam a ser seus: começam nos últimos valores medidos e só mudam quando você atribuir outros. O box manual fica centrado no desenho e é ele que vale no contato entre sólidos. Serve para dar a um personagem uma área de contato menor que o desenho.</p><p>Atribuir <code>width</code> com <code>autosize</code> ligado não tem efeito, e um aviso aparece no console.</p>',
  codigo: `let mundo = newAstrObj();

let chao = newAstrObj();
chao.y = 80;
chao.draw = function (ctx) { ctx.strokeRect(-140, -8, 280, 16); };
mundo.addChild(chao);

function arvore(x) {
  let a = newAstrObj();
  a.x = x; a.y = -60;
  a.gravity = "bottom"; a.gravityForce = 2;
  a.draw = function (ctx) { ctx.arc(0, 0, 30, 0, 7); ctx.stroke(); };
  mundo.addChild(a);
  return a;
}
arvore(-60);                     // box medido: 62 x 62

let menor = arvore(60);
menor.autosize = false;
menor.height = 20;               // afunda: só 20 de altura contam

createAstrStage(mundo, "center center");` },
{ nome: 'box', id: 'box', ficha: 'Objeto com left, top, right e bottom. Só para leitura.',
  texto: '<p>Onde o box fica em relação ao (0, 0) do objeto. <code>width</code> diz o tamanho; <code>box</code> diz a posição. Faz diferença quando o desenho não está centrado: <code>box.right - box.left</code> é igual a <code>width</code>.</p>',
  codigo: `let peixe = newAstrObj();
peixe.draw = function (ctx) {    // desenhado todo à direita do (0, 0)
  ctx.ellipse(60, 0, 40, 20, 0, 0, 7);
  ctx.moveTo(22, 0); ctx.lineTo(0, -18); ctx.lineTo(0, 18);
  ctx.closePath(); ctx.stroke();
};

let moldura = newAstrObj();
moldura.materialState = "gaseous";
moldura.draw = function (ctx) {
  let b = peixe.box;
  ctx.strokeStyle = "#c8161d";
  ctx.setLineDash([4, 5]);
  ctx.strokeRect(b.left, b.top, b.right - b.left, b.bottom - b.top);
  ctx.fillStyle = "#c8161d";
  ctx.fillRect(-3, -3, 6, 6);    // o (0, 0) do peixe
};

let mundo = newAstrObj();
mundo.addChild(peixe);
mundo.addChild(moldura);
createAstrStage(mundo, "center center");` }
] },

{ id: 'tempo', titulo: 'AstrObj: tempo e desenho', texto: '<p>Cada objeto tem o próprio ritmo. O <code>onEnterFrame</code> decide o que acontece; o <code>draw</code> mostra.</p>', itens: [
{ nome: 'onEnterFrame()', id: 'onEnterFrame', ficha: 'Função. Começa em null.',
  texto: '<p>Roda uma vez a cada quadro do objeto. Dentro dela, <code>this</code> é o próprio objeto. Use <code>function () { }</code>: numa função de seta (<code>() =&gt; { }</code>), <code>this</code> não aponta para o objeto.</p>',
  codigo: `let bola = newAstrObj();
bola.draw = function (ctx) { ctx.arc(0, 0, 14, 0, 7); ctx.fill(); };

bola.onEnterFrame = function () {
  let t = this.currentFrame / 30;
  this.x = Math.cos(t) * 100;
  this.y = Math.sin(t * 2) * 50;
};

createAstrStage(bola, "center center");` },
{ nome: 'draw(ctx, layer)', id: 'draw', ficha: 'Função. Começa em null.',
  texto: '<p>Desenha o objeto. O (0, 0) do desenho é a posição do objeto. <code>ctx</code> é o contexto 2D do <code>&lt;canvas&gt;</code>, com os comandos de sempre: <code>moveTo</code>, <code>lineTo</code>, <code>arc</code>, <code>fillRect</code>, <code>fillText</code>, <code>drawImage</code>.</p><p>A cada chamada, o caminho começa vazio (não precisa de <code>beginPath</code>), a linha tem 2 de espessura e a cor é a do texto da página. O que você mudar no <code>ctx</code> não afeta os outros objetos.</p><p>Um objeto sem <code>draw</code> é só um grupo.</p><p>O segundo parâmetro é opcional: é a camada em que o objeto está sendo desenhado. Escrito com um valor, <code>function (ctx, layer = 3)</code>, ele também escolhe a camada. Veja <a href="#layer">layer</a>.</p>',
  codigo: `let casa = newAstrObj();
casa.draw = function (ctx) {
  ctx.fillStyle = "#1f7ac8";
  ctx.fillRect(-40, 0, 80, 60);  // parede

  ctx.moveTo(-55, 0);            // telhado
  ctx.lineTo(0, -50);
  ctx.lineTo(55, 0);
  ctx.closePath();
  ctx.fillStyle = "#c8161d";
  ctx.fill();

  ctx.font = "16px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.fillText("casa", 0, 36);
};
createAstrStage(casa, "center center");` },
{ nome: 'framerate', id: 'framerate', ficha: 'Quadros por segundo, ou null. Começa em null.',
  texto: '<p>Com <code>null</code>, o objeto usa o framerate da raiz; na raiz, <code>null</code> vale 60. Cada objeto pode ter o seu.</p>',
  codigo: `let mundo = newAstrObj();
[60, 12, 4].forEach(function (fps, i) {
  let q = newAstrObj();
  q.x = (i - 1) * 100;
  q.framerate = fps;
  q.draw = function (ctx) { ctx.strokeRect(-25, -25, 50, 50); };
  q.onEnterFrame = function () { this.rotate += 90 / fps; };
  mundo.addChild(q);             // giram na mesma velocidade,
});                              // com suavidade diferente
createAstrStage(mundo, "center center");` },
{ nome: 'currentFrame', id: 'currentFrame', ficha: 'Número. Começa em 0.',
  texto: '<p>Quantos quadros o objeto já rodou. Serve de relógio para animações e para marcar tempo: a 60 quadros por segundo, <code>currentFrame === 180</code> são 3 segundos.</p>',
  codigo: `let contador = newAstrObj();
contador.draw = function (ctx) {
  ctx.font = "bold 48px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(Math.floor(this.currentFrame / 60) + " s", 0, 16);
};
createAstrStage(contador, "center center");` },
{ nome: 'play(), pause()', id: 'play', ficha: 'Funções. A propriedade playing diz se está rodando.',
  texto: '<p><code>pause()</code> para o objeto <strong>e tudo o que está dentro dele</strong>; <code>play()</code> continua de onde parou. Pausar a raiz pausa o jogo. Um objeto pausado continua na tela e ainda barra os sólidos que encostam nele.</p>',
  codigo: `let helice = newAstrObj();
helice.draw = function (ctx) {
  ctx.moveTo(-70, 0); ctx.lineTo(70, 0); ctx.stroke();
};
helice.onEnterFrame = function () { this.rotate += 6; };

let mundo = newAstrObj();
mundo.addChild(helice);
mundo.keyAction("space", function () {
  if (helice.playing) helice.pause();
  else helice.play();
}, "pausa");

createAstrStage(mundo, "center center");` }
] },

{ id: 'arvore', titulo: 'AstrObj: objetos dentro de objetos', texto: '<p>Os atores do jogo entram no palco quando são colocados dentro da raiz, ou dentro de algo que já está nela.</p>', itens: [
{ nome: 'addChild(obj, layer), removeChild(obj)', id: 'addChild', ficha: 'Funções. Devolvem o objeto, ou null se não der certo.',
  texto: '<p><code>addChild</code> põe um objeto dentro deste, por cima dos que já estão. Se ele estava em outro pai, muda de lugar. <code>removeChild</code> tira; o objeto continua existindo e pode voltar.</p><p>Com o segundo parâmetro, um número, o objeto entra numa camada: <code>addChild(nuvem, 5)</code>. Veja <a href="#layer">layer</a>.</p>',
  codigo: `let mundo = newAstrObj();

mundo.onEnterFrame = function () {
  if (this.currentFrame % 10 !== 0) return;
  let bolha = newAstrObj();
  bolha.materialState = "gaseous";
  bolha.x = Math.random() * 240 - 120;
  bolha.y = 110;
  bolha.draw = function (ctx) { ctx.arc(0, 0, 10, 0, 7); ctx.stroke(); };
  bolha.onEnterFrame = function () {
    this.y -= 2;
    this.alpha = 1 - this.currentFrame / 110;
    if (this.currentFrame > 100) this.parent.removeChild(this);
  };
  this.addChild(bolha);
};

createAstrStage(mundo, "center center");` },
{ nome: 'layer, currentLayer', id: 'layer', ficha: 'layer: número ou null, inicial null. currentLayer: número, só para leitura.',
  texto: '<p>A ordem de desenho entre os filhos de um mesmo pai: camadas maiores aparecem por cima. Sem camada nenhuma, vale a ordem de entrada. Há três jeitos de escolher, e qualquer um basta:</p><ul><li><code>obj.layer = 5</code>, que pode mudar a qualquer momento;</li><li><code>pai.addChild(obj, 5)</code>;</li><li><code>obj.draw = function (ctx, layer = 5) { ... }</code>. Se <code>layer</code> também estiver definido, ele vence.</li></ul><p>Quando só alguns têm camada, os outros recebem 0.1, 0.2, 0.3..., na ordem de entrada. Assim, ficam acima da camada 0 e abaixo da menor camada positiva. <code>currentLayer</code> diz o valor em uso. Uma <strong>camada negativa</strong> põe o filho atrás do desenho do próprio pai. Valores que não são números são ignorados. O mouse segue a mesma ordem; as camadas não mudam a ordem em que os <code>onEnterFrame</code> rodam.</p>',
  codigo: `let mundo = newAstrObj();

function disco(cor, x, y, raio) {
  let o = newAstrObj();
  o.materialState = "gaseous";
  o.x = x; o.y = y;
  o.draw = function (ctx) {
    ctx.fillStyle = cor;
    ctx.arc(0, 0, raio, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "bold 15px sans-serif";
    ctx.fillText(this.currentLayer, 0, 5);
  };
  return o;
}

let planeta = disco("#1f7ac8", 0, 0, 48);
mundo.addChild(planeta, 1);

mundo.addChild(disco("#6b7280", -45, -30, 30));    // sem camada: 0.1
mundo.addChild(disco("#6b7280", -70, 0, 30));      // sem camada: 0.2

let lua = disco("#e8a317", 0, 0, 18);
lua.onEnterFrame = function () {
  let t = this.currentFrame / 30;
  this.x = Math.cos(t) * 90;
  this.y = Math.sin(t) * 24;
  this.layer = this.y > 0 ? 2 : 0;                 // passa na frente e atrás do planeta
};
mundo.addChild(lua);

createAstrStage(mundo, "center center");` },
{ nome: 'children, parent, stage', id: 'children', ficha: 'children é um array; parent e stage são null fora do palco.',
  texto: '<p><code>children</code> lista os filhos, na ordem em que entraram. É também a ordem de desenho, se nenhum usar <a href="#layer">layer</a>. <code>parent</code> é o objeto que contém este. <code>stage</code> é o Stage em que ele está. Leia essas propriedades; para mudar a árvore, use <code>addChild</code> e <code>removeChild</code>.</p>',
  codigo: `let fila = newAstrObj();
for (let i = 0; i < 6; i++) {
  let p = newAstrObj();
  p.x = i * 45 - 112;
  p.draw = function (ctx) { ctx.arc(0, 0, 14, 0, 7); ctx.fill(); };
  fila.addChild(p);
}
fila.onEnterFrame = function () {
  let t = this.currentFrame;
  this.children.forEach(function (p, i) {
    p.y = Math.sin(t / 15 + i * 0.7) * 40;
  });
};
createAstrStage(fila, "center center");` }
] },

{ id: 'imagens', titulo: 'Imagens e animações', texto: '<p>Para usar desenhos feitos em outro programa: um arquivo, vários em sequência ou uma folha com todos os quadros. As imagens desta página estão na pasta <code>imagens</code>; numa página sua, use o endereço das suas.</p>', itens: [
{ nome: 'newAstrSprite(imagem, opções)', id: 'newAstrSprite', ficha: 'Devolve um AstrObj que mostra uma imagem. Tem tudo o que os outros têm.',
  texto: '<p>Um sprite <strong>é um AstrObj</strong>: tem <code>x</code>, <code>rotate</code>, <code>gravity</code>, <code>onEnterFrame</code>, <code>hitTest</code> e filhos. Pode ser o próprio personagem ou entrar com <code>addChild</code> dentro de outro objeto. O <code>draw</code> continua livre: o que ele desenha aparece por cima da imagem.</p><p>A <code>imagem</code> pode ser:</p><ul><li>o endereço de um arquivo, <code>"heroi.png"</code>;</li><li>vários arquivos em sequência, <code>"chama-{1-6}.png"</code> (ou <code>{01-06}</code>, com zeros) ou <code>["a.png", "b.png"]</code>;</li><li>uma imagem ou um <code>&lt;canvas&gt;</code> que você já tenha.</li></ul><p>Se o arquivo é uma <strong>folha</strong>, com os quadros em grade, diga o tamanho de cada um: <code>frameWidth</code> e <code>frameHeight</code>, ou <code>columns</code> e <code>rows</code>. Se houver, diga também <code>margin</code> (a borda) e <code>spacing</code> (o vão entre os quadros). Os quadros são contados a partir de 0, da esquerda para a direita e de cima para baixo.</p><p>Outras opções, que também são propriedades: <code>smooth</code> (<code>false</code> mantém os pixels nítidos ao ampliar), <code>originX</code> e <code>originY</code> (o ponto da imagem que fica no (0, 0) do objeto, de 0 a 1; o padrão, 0.5, é o centro).</p>',
  codigo: `let mundo = newAstrObj();

// uma folha: uma imagem só, com quadros de 24 x 24
let heroi = newAstrSprite("imagens/corredor.png", {
  frameWidth: 24, frameHeight: 24, frames: "6-11", fps: 12, smooth: false
});
heroi.scale = 4;
heroi.x = -60;
mundo.addChild(heroi);

// uma sequência: seis arquivos
let chama = newAstrSprite("imagens/chama-{1-6}.png", { fps: 10, smooth: false });
chama.scale = 4;
chama.x = 70;
chama.originY = 1;                // o (0, 0) fica na base da chama
chama.y = 40;
mundo.addChild(chama);

createAstrStage(mundo, "center center");` },
{ nome: 'animations, animate(nome), addAnimation(nome, animação)', id: 'animate', ficha: 'Animações com nome, tiradas da mesma folha ou de outros arquivos.',
  texto: '<p>Dê um nome a cada trecho e troque com <code>animate</code>. Pode chamá-lo a cada quadro: se a animação já é a atual, ela segue sem recomeçar. O sprite nasce tocando a primeira da lista.</p><p>Cada animação é uma lista de quadros (<code>"6-11"</code>, <code>[0, 1, 2, 1]</code>) ou um objeto com:</p><ul><li><code>frames</code>, os quadros, ou <code>row</code>, uma linha inteira da folha (a partir de 0; com os dois, os quadros são contados dentro da linha);</li><li><code>fps</code>, a velocidade, em quadros da animação por segundo (o padrão é o do sprite: 12);</li><li><code>loop: false</code>, para tocar uma vez só e parar no último quadro; <code>next</code>, a animação que vem depois;</li><li><code>source</code>, se ela está em outro arquivo ou sequência.</li></ul><p><code>onAnimationEnd(nome)</code> avisa quando uma animação sem repetição termina. <code>animationSpeed</code> multiplica a velocidade (negativo toca de trás para a frente). Para virar o personagem para o outro lado, use <code>scaleX = -1</code>.</p>',
  codigo: `let mundo = newAstrObj();

let chao = newAstrObj();
chao.y = 70;
chao.draw = function (ctx) { ctx.fillRect(-170, 0, 340, 8); };
mundo.addChild(chao);

let heroi = newAstrSprite("imagens/corredor.png", {
  frameWidth: 24, frameHeight: 24, smooth: false,
  animations: {
    parado: { frames: [0, 1, 2, 1, 0, 3], fps: 5 },
    corre:  { row: 1, fps: 14 },
    pula:   { row: 2, frames: "0-1", loop: false, fps: 6 }
  }
});
heroi.scale = 3;
heroi.gravity = "bottom";
heroi.gravityMode = "accelerate";
heroi.gravityForce = 0.5;
heroi.keyAction("a", null, "esquerda").keyAction("d", null, "direita");
heroi.keyAction("w", function () {
  if (this.touching.bottom) this.gravitySpeedY = -9;
}, "pula");
heroi.onEnterFrame = function () {
  let vai = (this.keyMatrix.d ? 1 : 0) - (this.keyMatrix.a ? 1 : 0);
  this.x = Math.max(-150, Math.min(150, this.x + vai * 3));
  if (vai) this.scaleX = vai;                       // espelha
  this.animate(!this.touching.bottom ? "pula" : vai ? "corre" : "parado");
};
mundo.addChild(heroi);

createAstrStage(mundo, "center center");` },
{ nome: 'gotoAndPlay(...), gotoAndStop(...), nextFrame(), prevFrame()', id: 'gotoAndStop', ficha: 'Funções. Devolvem o próprio sprite.',
  texto: '<p>Como no Flash. Aceitam o número do quadro, o nome da animação ou os dois: <code>gotoAndStop(2)</code>, <code>gotoAndPlay("corre")</code>, <code>gotoAndStop("corre", 3)</code>. Ao contrário de <code>animate</code>, <code>gotoAndPlay</code> sempre recomeça.</p><p>Para consultar: <code>frame</code> (o quadro atual da animação, a partir de 0; pode ser alterado), <code>totalFrames</code>, <code>animation</code> (o nome) e <code>animating</code> (se está tocando). Não confunda com <a href="#currentFrame">currentFrame</a>, que conta os quadros do objeto. <code>pause()</code> para o objeto inteiro, com a animação.</p>',
  codigo: `let heroi = newAstrSprite("imagens/corredor.png", {
  frameWidth: 24, frameHeight: 24, smooth: false
});
heroi.scale = 5;
heroi.gotoAndStop(6);
heroi.cursor = "pointer";
heroi.onClick = function () {          // clique para avançar um quadro
  if (this.frame >= 11) this.gotoAndStop(6); else this.nextFrame();
};
heroi.draw = function (ctx) {          // desenha por cima da imagem
  ctx.font = "4px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("quadro " + this.frame + " de " + this.totalFrames, 0, 19);
};
createAstrStage(heroi, "center center");` },
{ nome: 'loadAstrImages(lista, pronto), loaded, onLoad', id: 'loadAstrImages', ficha: 'loadAstrImages é uma função global. Devolve também uma Promise.',
  texto: '<p>Uma imagem leva um tempo para chegar. Um sprite pode ser criado e usado antes disso: ele aparece quando a imagem chega. Para que nada surja aos poucos, carregue tudo antes de começar com <code>loadAstrImages</code>. A função <code>pronto</code> recebe a lista das que falharam (vazia, se deu tudo certo). Cada arquivo é carregado uma vez só, mesmo que muitos sprites o usem.</p><p>Em cada sprite, <code>loaded</code> diz se as imagens dele chegaram, e <code>onLoad()</code> roda nesse momento. O tamanho de uma imagem só é conhecido depois que ela carrega; o de uma folha com <code>frameWidth</code> e <code>frameHeight</code> vale desde o início. Se um arquivo não for encontrado, aparece um retângulo vermelho no lugar e um aviso no console.</p>',
  codigo: `let mundo = newAstrObj();
createAstrStage(mundo, "center center");

loadAstrImages(["imagens/corredor.png", "imagens/chama-{1-6}.png"], function (falhas) {
  if (falhas.length) console.error("Faltou: " + falhas.join(", "));

  for (let i = 0; i < 5; i++) {
    let c = newAstrSprite("imagens/chama-{1-6}.png", { fps: 8 + i, smooth: false });
    c.scale = 2 + i * 0.4;
    c.x = i * 60 - 120;
    mundo.addChild(c);
  }
});` }
] },

{ id: 'esqueleto', titulo: 'Esqueletos', texto: '<p>Para personagens feitos de partes: braços, pernas, caudas, garras. Tudo aqui vale para qualquer AstrObj, desenhado em código ou com imagens. Há três formas de animar, que podem ser combinadas: <strong>alcançar</strong> um ponto (<code>reach</code>), <strong>passar por poses</strong> (<code>addMotion</code>) e <strong>andar</strong> com pés que pisam no chão (<code>addLeg</code>).</p>', itens: [
{ nome: 'boneLength, addBone(osso, layer)', id: 'addBone', ficha: 'boneLength: número, inicial 0. addBone devolve o osso acrescentado.',
  texto: '<p>Um osso é um AstrObj comum, desenhado do (0, 0) dele para a direita. <code>boneLength</code> é o comprimento: diz onde fica a ponta. <code>addBone</code> funciona como <code>addChild</code>, mas prende o novo objeto nessa ponta. Como os filhos acompanham o pai, girar a coxa leva junto a canela e o pé.</p><p>As partes presas passam a ser <code>"gaseous"</code>, para não esbarrarem umas nas outras. O osso pode ter qualquer desenho, e pode ser um sprite: com <code>originX = 0</code>, a imagem começa na articulação.</p>',
  codigo: `let pendulo = newAstrObj();
pendulo.y = -90;

function osso(comprimento, cor) {
  let o = newAstrObj();
  o.boneLength = comprimento;
  o.draw = function (ctx) {
    ctx.strokeStyle = cor; ctx.lineWidth = 12;
    ctx.moveTo(0, 0); ctx.lineTo(comprimento, 0); ctx.stroke();
  };
  return o;
}
let a = osso(70, "#1f7ac8"), b = osso(55, "#e8a317"), c = osso(35, "#c8452f");
pendulo.addChild(a);
a.addBone(b);          // b na ponta de a
b.addBone(c, -1);      // c na ponta de b, desenhado atrás dele

pendulo.onEnterFrame = function () {
  let t = this.currentFrame / 25;
  a.rotate = 90 + Math.sin(t) * 40;
  b.rotate = Math.sin(t - 0.8) * 45;
  c.rotate = Math.sin(t - 1.6) * 50;
};
createAstrStage(pendulo, "center center");` },
{ nome: 'reach(x, y), bend, minRotate, maxRotate, stretch', id: 'reach', ficha: 'reach devolve true se a ponta chega ao alvo.',
  texto: '<p>Em vez de calcular ângulos, diga onde a ponta deve chegar: <code>reach</code> gira o osso e todos os que vêm depois dele. O ponto é contado como o <code>x</code> e o <code>y</code> do primeiro osso, a partir do pai dele. Também aceita outro AstrObj: <code>braco.reach(moeda)</code>. (É o que se chama de cinemática inversa.)</p><ul><li><code>bend</code>, no primeiro osso: 1 ou -1, o lado para o qual a articulação dobra.</li><li><code>minRotate</code> e <code>maxRotate</code>, em cada osso: limites para o giro, em graus. Com eles, a ponta pode não chegar ao alvo.</li><li><code>stretch</code>, no primeiro osso: <code>true</code> deixa os ossos esticarem até um alvo distante; um número limita o quanto (1.5 = uma vez e meia). O desenho deve usar <code>this.boneLength * this.boneStretch</code>.</li></ul>',
  codigo: `let ombro = newAstrObj();
ombro.x = -60;

let ossos = [80, 60, 30].map(function (tamanho, i) {
  let o = newAstrObj();
  o.boneLength = tamanho;
  o.draw = function (ctx) {
    ctx.strokeStyle = "#1f7ac8"; ctx.lineWidth = 16 - i * 4;
    ctx.moveTo(0, 0); ctx.lineTo(tamanho, 0); ctx.stroke();
    ctx.beginPath(); ctx.fillStyle = "#e8a317"; ctx.arc(0, 0, 6, 0, 7); ctx.fill();
  };
  return o;
});
ombro.addChild(ossos[0]);
ossos[0].addBone(ossos[1]);
ossos[1].addBone(ossos[2]);

ombro.onEnterFrame = function () {
  if (this.stage.mouseInside) ossos[0].reach(this.mouseX, this.mouseY);
  else ossos[0].reach(100 + Math.cos(this.currentFrame / 20) * 50, Math.sin(this.currentFrame / 20) * 70);
};
createAstrStage(ombro, "center center");` },
{ nome: 'setPose(pose), getPose(), poseTo(pose, quadros, ritmo)', id: 'setPose', ficha: 'Funções. setPose e poseTo devolvem o objeto.',
  texto: '<p>Uma pose guarda o ângulo de cada parte, pelo <code>name</code> dela: <code>{ coxa: 30, canela: 45 }</code>. Vale para tudo o que está dentro do objeto, em qualquer nível, seja osso ou não. <code>getPose()</code> lê a pose atual: ajuste a figura no olho, leia e copie os números.</p><p><code>poseTo</code> vai da posição atual até a pose em tantos quadros (o padrão é 10). O ritmo é <code>"ease"</code> (padrão, começa e termina devagar) ou <code>"linear"</code>. Os giros seguem pelo caminho mais curto. Além do ângulo, uma pose pode mudar outros números: <code>{ cabeca: { rotate: 10, y: -40, scale: 1.2 } }</code>. Ao terminar, roda <code>onMotionEnd("(pose)")</code>.</p>',
  codigo: `let robo = newAstrObj();
robo.y = 20;
robo.draw = function (ctx) { ctx.fillStyle = "#33415c"; ctx.fillRect(-25, -30, 50, 60); };

function braco(nome, x) {
  let o = newAstrObj();
  o.name = nome; o.x = x; o.y = -20; o.materialState = "gaseous";
  o.draw = function (ctx) {
    ctx.strokeStyle = "#e8a317"; ctx.lineWidth = 12;
    ctx.moveTo(0, 0); ctx.lineTo(50, 0); ctx.stroke();
  };
  robo.addChild(o, -1);
}
braco("esquerdo", -22);
braco("direito", 22);

let poses = [
  { esquerdo: 110, direito: 70 },
  { esquerdo: 180, direito: 0 },
  { esquerdo: 235, direito: -55 },
  { esquerdo: 110, direito: -90 }
];
robo.setPose(poses[0]);
robo.onEnterFrame = function () {
  if (this.currentFrame % 50 === 0) this.poseTo(poses[(this.currentFrame / 50) % 4], 15);
};
createAstrStage(robo, "center center");` },
{ nome: 'addMotion(nome, poses, opções), playMotion(nome, mistura), stopMotion()', id: 'addMotion', ficha: 'Movimentos feitos de poses. motion diz o nome do que está tocando, ou null.',
  texto: '<p>Um movimento é uma lista de poses. O engine faz a passagem entre elas. O terceiro parâmetro é o número de quadros entre uma pose e a seguinte (o padrão é 10) ou um objeto com <code>frames</code>, <code>loop</code> (<code>false</code> para tocar uma vez), <code>next</code> (o movimento seguinte) e <code>ease</code>: <code>"smooth"</code> (padrão, uma curva contínua), <code>"ease"</code>, <code>"linear"</code> ou <code>"none"</code> (sem passagem).</p><p><code>playMotion</code> pode ser chamado a cada quadro, como <code>animate</code>. Ao trocar de movimento, a figura passa de um ao outro em 6 quadros; o segundo parâmetro muda esse número. <code>onMotionEnd(nome)</code> avisa quando um movimento sem repetição termina. Uma parte que não aparece em nenhuma pose fica livre para o seu código: as pernas correm enquanto o braço mira.</p>',
  codigo: `let boneco = newAstrObj();
boneco.y = -10;
boneco.draw = function (ctx) {
  ctx.strokeStyle = "#33415c"; ctx.lineWidth = 14;
  ctx.moveTo(0, 0); ctx.lineTo(4, -45); ctx.stroke();
  ctx.beginPath(); ctx.fillStyle = "#e8a317"; ctx.arc(8, -70, 15, 0, 7); ctx.fill();
};
function membro(nome, y, camada, cor) {          // duas partes: "coxaA" e "canelaA"
  let partes = nome.map(function (n) {
    let o = newAstrObj();
    o.name = n; o.boneLength = 36;
    o.draw = function (ctx) {
      ctx.strokeStyle = cor; ctx.lineWidth = 9;
      ctx.moveTo(0, 0); ctx.lineTo(36, 0); ctx.stroke();
    };
    return o;
  });
  partes[0].y = y; partes[0].materialState = "gaseous";
  partes[0].addBone(partes[1]);
  boneco.addChild(partes[0], camada);
}
membro(["coxaA", "canelaA"], 0, 1, "#1f7ac8");
membro(["coxaB", "canelaB"], 0, -1, "#175a94");
membro(["bracoA", "maoA"], -42, 2, "#1f7ac8");
membro(["bracoB", "maoB"], -42, -1, "#175a94");

boneco.addMotion("corre", [
  { coxaA: 40,  canelaA: 15, coxaB: 125, canelaB: 40, bracoA: 135, maoA: -70, bracoB: 40,  maoB: -80 },
  { coxaA: 85,  canelaA: 15, coxaB: 80,  canelaB: 95, bracoA: 95,  maoA: -80, bracoB: 95,  maoB: -75 },
  { coxaA: 125, canelaA: 40, coxaB: 40,  canelaB: 15, bracoA: 40,  maoA: -80, bracoB: 135, maoB: -70 },
  { coxaA: 80,  canelaA: 95, coxaB: 85,  canelaB: 15, bracoA: 95,  maoA: -75, bracoB: 95,  maoB: -80 }
], 7);
boneco.playMotion("corre");

createAstrStage(boneco, "center center");` },
{ nome: 'addLeg(osso, x, y, grupo)', id: 'addLeg', ficha: 'Devolve a perna: { x, y, lifted, group, restX, restY }.',
  texto: '<p>Para bichos e máquinas que andam. Cada pé fica plantado no chão enquanto o corpo se move; quando fica para trás, a perna dá um passo. Você só move e gira o corpo: as pernas se resolvem sozinhas, para qualquer lado.</p><p><code>osso</code> é o primeiro da perna, preso ao corpo. <code>x, y</code> é onde o pé descansa, a partir do (0, 0) do corpo. As pernas do mesmo <code>grupo</code> (um número) dão o passo juntas, um grupo por vez; sem ele, alternam-se entre 0 e 1. No corpo, ajuste:</p><ul><li><code>stepDistance</code> (14): o quanto um pé pode se afastar do lugar de descanso. Maior, passos mais largos.</li><li><code>stepTime</code> (10): quadros por passo.</li><li><code>stepLift</code> (0): o quanto o pé sobe durante o passo, em jogos vistos de lado.</li><li><code>stepGround(x, y)</code>: uma função que devolve a altura do chão naquele ponto, para terrenos irregulares.</li><li><code>onStep(perna)</code>: roda quando um pé pousa. Bom para sons e poeira.</li></ul><p>Os pés e o chão são contados nas coordenadas do pai do corpo. No catálogo, a <a href="#exemplo-aranha">Aranha</a> usa oito dessas pernas.</p>',
  codigo: `let mundo = newAstrObj();
let altura = function (x) { return 70 + Math.sin(x / 38) * 16; };     // o terreno
mundo.draw = function (ctx) {
  for (let x = -260; x <= 260; x += 5) ctx.lineTo(x, altura(x));
  ctx.stroke();
};

let bicho = newAstrObj();
bicho.y = 5;
bicho.draw = function (ctx) { ctx.fillStyle = "#1f7ac8"; ctx.ellipse(0, 0, 44, 16, 0, 0, 7); ctx.fill(); };
bicho.stepDistance = 26;
bicho.stepTime = 9;
bicho.stepLift = 16;
bicho.stepGround = function (x) { return altura(x); };

[-30, -10, 10, 30].forEach(function (x, i) {
  let coxa = newAstrObj(), canela = newAstrObj();
  [coxa, canela].forEach(function (o) {
    o.boneLength = 45;
    o.draw = function (ctx) { ctx.lineWidth = 6; ctx.moveTo(0, 0); ctx.lineTo(45, 0); ctx.stroke(); };
  });
  coxa.x = x;
  coxa.bend = -1;
  coxa.addBone(canela);
  bicho.addChild(coxa, -1);
  bicho.addLeg(coxa, x * 1.3, 65, i % 2);
});

bicho.onEnterFrame = function () {
  this.x = Math.sin(this.currentFrame / 110) * 130;
  this.y = altura(this.x) - 66;
};
mundo.addChild(bicho);
createAstrStage(mundo, "center center");` }
] },

{ id: 'teclado', titulo: 'AstrObj: teclado', texto: '<p>Há dois jeitos de usar uma tecla. Para <strong>enquanto estiver apertada</strong> (andar, acelerar), consulte <code>keyMatrix</code>. Para <strong>uma vez a cada aperto</strong> (pular, atirar), use <code>keyAction</code>.</p><p>Os nomes são em minúsculas: letras e números como estão no teclado, mais <code>space</code>, <code>up</code>, <code>down</code>, <code>left</code>, <code>right</code>, <code>enter</code>, <code>escape</code> e <code>shift</code>.</p>', itens: [
{ nome: 'keyMatrix', id: 'keyMatrix', ficha: 'Objeto. Uma propriedade true para cada tecla apertada agora.',
  texto: '<p>Várias teclas podem estar apertadas ao mesmo tempo. Declare com <code>keyAction</code> as teclas que usar aqui: no Canvas Infinito, só as declaradas são capturadas.</p>',
  codigo: `let nave = newAstrObj();
nave.draw = function (ctx) {
  ctx.moveTo(17, 0); ctx.lineTo(-12, -10);
  ctx.lineTo(-7, 0); ctx.lineTo(-12, 10);
  ctx.closePath(); ctx.stroke();
};
nave.keyAction("a", null, "gira");      // null: só declara
nave.keyAction("d", null, "gira");
nave.keyAction("w", null, "avança");

nave.onEnterFrame = function () {
  if (this.keyMatrix.a) this.rotate -= 4;
  if (this.keyMatrix.d) this.rotate += 4;
  if (this.keyMatrix.w) {               // pode ser junto com a e d
    this.x += Math.cos(this.rotate * Math.PI / 180) * 3;
    this.y += Math.sin(this.rotate * Math.PI / 180) * 3;
  }
};
createAstrStage(nave, "center center");` },
{ nome: 'keyAction(tecla, função, rótulo)', id: 'keyAction', ficha: 'Função. Devolve o próprio objeto.',
  texto: '<ul><li><code>tecla</code>: o nome da tecla, ou uma combinação como <code>"w+space"</code>.</li><li><code>função</code>: roda uma vez a cada aperto, com <code>this</code> = o objeto. Com <code>null</code>, a tecla é só declarada.</li><li><code>rótulo</code>: o texto que aparece na janela de controles do Canvas Infinito e nos botões de toque.</li></ul><p>Uma <strong>ação conjunta</strong> roda no lugar da ação da tecla que completou a combinação. Teclas sem combinação registrada agem cada uma por si.</p>',
  codigo: `let placar = newAstrObj();
placar.texto = "aperte uma tecla";
placar.draw = function (ctx) {
  ctx.font = "20px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(this.texto, 0, 6);
};
placar.keyAction("a", function () { this.texto = "soco"; }, "soco");
placar.keyAction("s", function () { this.texto = "chute"; }, "chute");
placar.keyAction("a+s", function () {
  this.texto = "golpe especial!";       // as duas juntas
}, "especial");

createAstrStage(placar, "center center");` }
] },

{ id: 'mouse', titulo: 'AstrObj: mouse', texto: '<p>Os <strong>valores</strong> dizem onde o mouse está, em posição, ângulo e distância; consulte-os no <code>onEnterFrame</code>. Os <strong>eventos</strong> são funções que você escreve no objeto, como <code>onMousePress</code>, e rodam no instante em que algo acontece.</p><p>Num aparelho de toque, tudo isso vale para o dedo.</p>', itens: [
{ nome: 'mouseX, mouseY', id: 'mouseX', ficha: 'Número. Só para leitura.',
  texto: '<p>Onde o mouse está, contado a partir do (0, 0) do objeto e nas medidas dele: já consideram a posição, o giro e a escala. É o ponto que você usaria no <code>draw</code> para desenhar exatamente sob o mouse.</p><p>Para a posição no Stage, use <code>this.stage.mouseX</code> e <code>this.stage.mouseY</code>.</p>',
  codigo: `let folha = newAstrObj();
folha.rotate = -12;
folha.draw = function (ctx) {
  ctx.strokeRect(-90, -60, 180, 120);
  ctx.beginPath();                      // sob o mouse, mesmo com o giro
  ctx.arc(this.mouseX, this.mouseY, 6, 0, 7); ctx.fill();
  ctx.font = "14px sans-serif";
  ctx.fillText(Math.round(this.mouseX) + ", " + Math.round(this.mouseY), -84, 80);
};
createAstrStage(folha, "center center");` },
{ nome: 'mouseAngle, mouseDistance', id: 'mouseAngle', ficha: 'Número. Só para leitura.',
  texto: '<p>O ângulo e a distância do (0, 0) do objeto até o mouse. O ângulo é o mesmo do <code>rotate</code>: em graus, no sentido horário, com 0 para a direita, de -180 a 180. Por isso, <code>this.rotate = this.mouseAngle</code> basta para apontar para o mouse.</p>',
  codigo: `let torre = newAstrObj();
torre.draw = function (ctx) {
  ctx.arc(0, 0, 20, 0, 7); ctx.fill();
  ctx.fillRect(0, -5, 42, 10);
};
torre.onEnterFrame = function () {
  this.rotate = this.mouseAngle;            // mira
  this.alpha = this.mouseDistance < 60 ? 0.4 : 1;
};
createAstrStage(torre, "center center");` },
{ nome: 'mouseFrom(x, y)', id: 'mouseFrom', ficha: 'Função. Devolve { x, y, angle, distance }.',
  texto: '<p>O mesmo, a partir de outro ponto do objeto, como a ponta de um cano, ou de outro AstrObj: <code>this.mouseFrom(inimigo)</code>. Em <code>x</code> e <code>y</code> vem o quanto falta até o mouse.</p><p>O Stage também tem <code>mouseFrom</code>, que conta o ponto a partir do (0, 0) dele.</p>',
  codigo: `let rosto = newAstrObj();
rosto.draw = function (ctx) {
  ctx.arc(0, 0, 70, 0, 7); ctx.stroke();
  for (let lado of [-28, 28]) {             // cada olho mira por si
    let m = this.mouseFrom(lado, -10), a = m.angle * Math.PI / 180;
    let d = Math.min(9, m.distance);
    ctx.beginPath(); ctx.arc(lado, -10, 18, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.arc(lado + Math.cos(a) * d, -10 + Math.sin(a) * d, 8, 0, 7); ctx.fill();
  }
};
createAstrStage(rosto, "center center");` },
{ nome: 'angleTo(alvo), distanceTo(alvo)', id: 'angleTo', ficha: 'Funções. Devolvem um número.',
  texto: '<p>O ângulo e a distância até outro AstrObj, ou até um ponto <code>(x, y)</code> do mesmo pai. Servem para um inimigo perseguir o herói ou uma torre mirar nele.</p>',
  codigo: `let mundo = newAstrObj();
let isca = newAstrObj();
isca.draw = function (ctx) { ctx.arc(0, 0, 8, 0, 7); ctx.fill(); };
isca.onEnterFrame = function () {
  this.x = this.stage.mouseX; this.y = this.stage.mouseY;
};
let peixe = newAstrObj();
peixe.x = -100;
peixe.materialState = "gaseous";
peixe.draw = function (ctx) {
  ctx.moveTo(18, 0); ctx.lineTo(-14, 9); ctx.lineTo(-14, -9); ctx.fill();
};
peixe.onEnterFrame = function () {
  this.rotate = this.angleTo(isca);
  if (this.distanceTo(isca) < 30) return;   // chegou
  this.x += Math.cos(this.rotate * Math.PI / 180) * 2;
  this.y += Math.sin(this.rotate * Math.PI / 180) * 2;
};
mundo.addChild(isca); mundo.addChild(peixe);
createAstrStage(mundo, "center center");` },
{ nome: 'localToStage(x, y), stageToLocal(x, y)', id: 'localToStage', ficha: 'Funções. Devolvem { x, y }.',
  texto: '<p>Convertem um ponto do objeto para as coordenadas do Stage, e o contrário. O uso mais comum é fazer um tiro nascer na ponta do cano, qualquer que seja o giro.</p>',
  codigo: `let mundo = newAstrObj();
mundo.materialState = "gaseous";
let canhao = newAstrObj();
canhao.draw = function (ctx) { ctx.fillRect(-14, -14, 28, 28); ctx.fillRect(0, -4, 36, 8); };
canhao.onEnterFrame = function () { this.rotate = this.mouseAngle; };
mundo.addChild(canhao);

let palco = createAstrStage(mundo, "center center");
palco.onMousePress = function () {
  let tiro = newAstrObj(), ponta = canhao.localToStage(40, 0);
  tiro.x = ponta.x; tiro.y = ponta.y; tiro.rotate = canhao.rotate;
  tiro.draw = function (ctx) { ctx.fillRect(-7, -2, 14, 4); };
  tiro.onEnterFrame = function () {
    this.x += Math.cos(this.rotate * Math.PI / 180) * 7;
    this.y += Math.sin(this.rotate * Math.PI / 180) * 7;
    if (this.currentFrame > 60) mundo.removeChild(this);
  };
  mundo.addChild(tiro);
};` },
{ nome: 'onMousePress(e), onMouseRelease(e)', id: 'onMousePress', ficha: 'Funções. Começam em null.',
  texto: '<p><code>onMousePress</code> roda quando o botão é apertado sobre o objeto. <code>onMouseRelease</code> roda quando ele é solto, mesmo que o mouse já tenha saído do objeto; nesse caso, <code>e.inside</code> é <code>false</code>.</p><p>Todo evento recebe <code>e</code>, com:</p><ul><li><code>x</code>, <code>y</code>: o ponto, no objeto; <code>stageX</code>, <code>stageY</code>: no Stage;</li><li><code>dx</code>, <code>dy</code>: quanto o mouse andou, no Stage;</li><li><code>button</code>: <code>"left"</code>, <code>"right"</code> ou <code>"middle"</code>;</li><li><code>pointer</code>: <code>"mouse"</code>, <code>"touch"</code>, <code>"pen"</code> ou <code>"stick"</code>; <code>target</code>: o objeto atingido.</li></ul><p>O evento vai para o objeto mais à frente que tenha, nele ou num pai, alguma função de mouse. Depois sobe para os pais e, por fim, para o Stage. <code>return false</code> impede que suba.</p>',
  codigo: `let botao = newAstrObj();
botao.vezes = 0;
botao.draw = function (ctx) {
  ctx.globalAlpha *= this.mouseDown ? 0.5 : 1;
  ctx.fillRect(-60, -24, 120, 48);
  ctx.fillStyle = "#888"; ctx.textAlign = "center";
  ctx.font = "16px sans-serif";
  ctx.fillText(this.vezes, 0, 6);
};
botao.onMousePress = function () { this.scale = 0.92; };
botao.onMouseRelease = function (e) {
  this.scale = 1;
  if (e.inside) this.vezes++;           // soltou dentro
};
createAstrStage(botao, "center center");` },
{ nome: 'onClick(e), onDoubleClick(e)', id: 'onClick', ficha: 'Funções. Começam em null.',
  texto: '<p><code>onClick</code> roda quando o botão é apertado e solto no mesmo objeto, sem arrastar. No segundo clique seguido, <code>onDoubleClick</code> roda depois dele.</p><p>Um objeto com <code>onClick</code> mostra a mãozinha. Para trocar, use <code>cursor</code>.</p>',
  codigo: `let mundo = newAstrObj();
for (let i = -2; i <= 2; i++) {
  let luz = newAstrObj();
  luz.x = i * 52;
  luz.acesa = false;
  luz.hitArea = "circle";
  luz.draw = function (ctx) {
    ctx.arc(0, 0, 20, 0, 7); ctx.stroke();
    if (this.acesa) { ctx.fillStyle = "#e8a317"; ctx.fill(); }
  };
  luz.onClick = function () { this.acesa = !this.acesa; };
  mundo.addChild(luz);
}
createAstrStage(mundo, "center center");` },
{ nome: 'onMouseOver(e), onMouseOut(e), mouseOver', id: 'onMouseOver', ficha: 'Funções, e um valor true ou false.',
  texto: '<p>O mouse entrou no objeto; o mouse saiu. Rodam também quando é o objeto que passa sob um mouse parado. A propriedade <code>mouseOver</code> diz, a qualquer momento, se o mouse está sobre o objeto ou sobre algo dentro dele.</p>',
  codigo: `let nuvem = newAstrObj();
nuvem.draw = function (ctx) {
  ctx.arc(-26, 4, 20, 0, 7); ctx.arc(0, -8, 26, 0, 7);
  ctx.arc(28, 4, 20, 0, 7); ctx.fill();
};
nuvem.onEnterFrame = function () {
  this.x = Math.sin(this.currentFrame / 50) * 90;
};
nuvem.onMouseOver = function () { this.scale = 1.3; };
nuvem.onMouseOut = function () { this.scale = 1; };
createAstrStage(nuvem, "center center");` },
{ nome: 'onMouseMove(e), onMouseDrag(e)', id: 'onMouseDrag', ficha: 'Funções. Começam em null.',
  texto: '<p><code>onMouseMove</code> roda a cada movimento sobre o objeto. <code>onMouseDrag</code> roda a cada movimento com o botão apertado, se o aperto começou no objeto, e continua valendo fora dele. Use <code>e.dx</code> e <code>e.dy</code> para saber quanto o mouse andou.</p>',
  codigo: `let botao = newAstrObj();                // um botão giratório
botao.draw = function (ctx) {
  ctx.arc(0, 0, 50, 0, 7); ctx.stroke();
  ctx.fillRect(18, -4, 30, 8);
};
botao.cursor = "ew-resize";
botao.onMouseDrag = function (e) {
  this.rotate += e.dx;                  // arraste para os lados
};
createAstrStage(botao, "center center");` },
{ nome: 'onMouseWheel(e)', id: 'onMouseWheel', ficha: 'Função. Começa em null.',
  texto: '<p>A roda girou sobre o objeto. <code>e.wheel</code> é positivo para baixo. Enquanto houver esta função, a roda não rola a página sobre o jogo.</p>',
  codigo: `let caixa = newAstrObj();
caixa.draw = function (ctx) { ctx.strokeRect(-40, -40, 80, 80); };
caixa.onMouseWheel = function (e) {
  this.scale = Math.max(0.3, Math.min(2, this.scale - e.wheel / 1000));
};
createAstrStage(caixa, "center center");` },
{ nome: 'draggable, dragArea', id: 'draggable', ficha: 'draggable: false, true, "x" ou "y". dragArea: null ou limites.',
  texto: '<p>Com <code>draggable = true</code>, o objeto pode ser arrastado; com <code>"x"</code> ou <code>"y"</code>, num eixo só. <code>dragArea</code> limita <code>x</code> e <code>y</code>: <code>{ left, top, right, bottom }</code>, com os lados que você quiser.</p><p>Objetos sólidos esbarram uns nos outros também ao ser arrastados, e a gravidade não age enquanto isso. A propriedade <code>dragging</code> diz se o objeto está sendo arrastado.</p>',
  codigo: `let mundo = newAstrObj();
let muro = newAstrObj();
muro.draw = function (ctx) { ctx.fillRect(-5, -45, 10, 90); };

let caixa = newAstrObj();
caixa.x = -80;
caixa.draggable = true;                 // esbarra no muro
caixa.draw = function (ctx) { ctx.strokeRect(-20, -20, 40, 40); };

let volume = newAstrObj();              // um controle deslizante
volume.y = 90;
volume.draggable = "x";
volume.dragArea = { left: -80, right: 80 };
volume.draw = function (ctx) { ctx.arc(0, 0, 11, 0, 7); ctx.fill(); };

[muro, caixa, volume].forEach(function (o) { mundo.addChild(o); });
createAstrStage(mundo, "center center");` },
{ nome: 'startDrag(centro), stopDrag()', id: 'startDrag', ficha: 'Funções. Devolvem o próprio objeto.',
  texto: '<p><code>startDrag()</code> gruda o objeto no mouse, sem precisar apertar o botão, até <code>stopDrag()</code>. Com <code>startDrag(true)</code>, ele fica com o (0, 0) exatamente sob o mouse. É o jeito de fazer uma mira.</p>',
  codigo: `let mira = newAstrObj();
mira.materialState = "gaseous";
mira.draw = function (ctx) {
  ctx.arc(0, 0, 14, 0, 7);
  ctx.moveTo(-22, 0); ctx.lineTo(22, 0);
  ctx.moveTo(0, -22); ctx.lineTo(0, 22); ctx.stroke();
};
let palco = createAstrStage(mira, "center center");
palco.cursor = "none";                  // a mira é o cursor
mira.startDrag(true);` },
{ nome: 'hitArea', id: 'hitArea', ficha: 'null, "circle" ou uma função. Começa em null.',
  texto: '<p>Onde o objeto sente o mouse. Com <code>null</code>, no box inteiro. Com <code>"circle"</code>, só na elipse que cabe no box. Com uma função, onde ela devolver <code>true</code>: ela recebe o ponto <code>(x, y)</code> nas medidas do objeto.</p><p>Vale só para o mouse. O contato entre objetos continua a usar o box.</p>',
  codigo: `let triangulo = newAstrObj();
triangulo.draw = function (ctx) {
  ctx.moveTo(0, -60); ctx.lineTo(60, 60); ctx.lineTo(-60, 60);
  ctx.closePath(); ctx.stroke();
  if (this.mouseOver) ctx.fill();
};
triangulo.hitArea = function (x, y) {   // só dentro do desenho
  return y < 60 && Math.abs(x) < (y + 60) / 2;
};
createAstrStage(triangulo, "center center");` },
{ nome: 'cursor', id: 'cursor', ficha: 'Texto, ou null. Começa em null.',
  texto: '<p>O cursor sobre o objeto, com os nomes do CSS: <code>"pointer"</code>, <code>"crosshair"</code>, <code>"none"</code>... Com <code>null</code>, o engine mostra a mãozinha nos objetos clicáveis e a mão aberta nos arrastáveis. <code>stage.cursor</code> vale para o resto do Stage.</p>' }
] },

{ id: 'gravidade', titulo: 'AstrObj: gravidade', texto: '<p>A gravidade desloca o objeto sozinha, a cada quadro, dentro do pai. Se o pai também se move, os dois movimentos se somam.</p>', itens: [
{ nome: 'gravity', id: 'gravity', ficha: 'null, "none", "top", "bottom", "left", "right" ou um AstrObj. Começa em null.',
  texto: '<p>Para onde o objeto é puxado. Com outro AstrObj, ele é atraído para a posição desse objeto, mesmo que os dois estejam em pais diferentes. Só faz efeito com <code>gravityForce</code> diferente de 0.</p>',
  codigo: `let mundo = newAstrObj();

let isca = newAstrObj();
isca.materialState = "gaseous";
isca.draw = function (ctx) {
  ctx.fillStyle = "#c8161d";
  ctx.arc(0, 0, 7, 0, 7); ctx.fill();
};
isca.onEnterFrame = function () {
  this.x = Math.cos(this.currentFrame / 50) * 110;
  this.y = Math.sin(this.currentFrame / 35) * 70;
};
mundo.addChild(isca);

let peixe = newAstrObj();
peixe.gravity = isca;            // persegue a isca
peixe.gravityForce = 1.5;
peixe.draw = function (ctx) { ctx.ellipse(0, 0, 16, 9, 0, 0, 7); ctx.stroke(); };
mundo.addChild(peixe);

createAstrStage(mundo, "center center");` },
{ nome: 'gravityForce', id: 'gravityForce', ficha: 'Número. Começa em 0.',
  texto: '<p>A intensidade. No modo constante, é quanto o objeto anda por quadro; com aceleração, é quanto a velocidade aumenta por quadro. Um valor negativo inverte o sentido: afasta em vez de atrair.</p>',
  codigo: `let elevador = newAstrObj();     // o pai sobe
elevador.y = 90;
elevador.gravity = "top";
elevador.gravityForce = 1;
elevador.draw = function (ctx) { ctx.strokeRect(-60, -40, 120, 80); };
elevador.onEnterFrame = function () { if (this.y < -90) this.y = 90; };

let bola = newAstrObj();         // o filho desce dentro dele
bola.y = -28;
bola.gravity = "bottom";
bola.gravityForce = 0.4;
bola.draw = function (ctx) { ctx.arc(0, 0, 10, 0, 7); ctx.fill(); };
bola.onEnterFrame = function () { if (this.y > 28) this.y = -28; };
elevador.addChild(bola);

let mundo = newAstrObj();
mundo.addChild(elevador);
createAstrStage(mundo, "center center");` },
{ nome: 'gravityMode', id: 'gravityMode', ficha: 'null ou "fixed" para constante; qualquer outro valor para aceleração. Começa em null.',
  texto: '<p>No modo constante, o objeto anda sempre na mesma velocidade e, atraído por outro, para ao chegar. Com aceleração, ganha velocidade e, atraído por outro, passa do ponto e volta, ou entra em órbita.</p>',
  codigo: `let mundo = newAstrObj();
function pedra(x, modo, forca) {
  let p = newAstrObj();
  p.x = x; p.y = -100;
  p.gravity = "bottom";
  p.gravityMode = modo;
  p.gravityForce = forca;
  p.draw = function (ctx) {
    ctx.arc(0, 0, 14, 0, 7); ctx.fill();
    ctx.font = "14px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(modo, 0, -22);
  };
  p.onEnterFrame = function () {
    if (this.y > 140) { this.y = -100; this.gravitySpeedY = 0; }
  };
  mundo.addChild(p);
}
pedra(-70, "fixed", 3);
pedra(70, "accelerate", 0.15);
createAstrStage(mundo, "center center");` },
{ nome: 'gravitySpeedX, gravitySpeedY', id: 'gravitySpeedX', ficha: 'Número, em unidades por quadro. Começam em 0.',
  texto: '<p>A velocidade acumulada no modo com aceleração. Você pode ler e alterar: <code>gravitySpeedY = -8</code> é um pulo. O engine zera a parte que bate numa superfície. Com <code>gravityForce = 0</code>, o objeto segue na velocidade em que estava. Sem <code>gravity</code>, ou no modo constante, elas voltam a 0.</p>',
  codigo: `let mundo = newAstrObj();
let chao = newAstrObj();
chao.y = 90;
chao.draw = function (ctx) { ctx.strokeRect(-140, -8, 280, 16); };
mundo.addChild(chao);

let heroi = newAstrObj();
heroi.gravity = "bottom";
heroi.gravityMode = "accelerate";
heroi.gravityForce = 0.5;
heroi.draw = function (ctx) { ctx.fillRect(-10, -16, 20, 32); };
heroi.keyAction("space", function () {
  if (this.touching.bottom) this.gravitySpeedY = -10;
}, "pula");
mundo.addChild(heroi);

createAstrStage(mundo, "center center");` }
] },

{ id: 'materia', titulo: 'AstrObj: matéria e contato', texto: '<p>Define o que acontece quando dois objetos se encontram. <strong>Todo objeto nasce sólido</strong>: tiros, moedas e enfeites precisam ser marcados como <code>"gaseous"</code>.</p>', itens: [
{ nome: 'materialState', id: 'materialState', ficha: '"solid", "gaseous" ou "liquid". Começa em "solid".',
  texto: '<ul><li><strong>Sólido com sólido:</strong> o movimento é barrado. O objeto desliza pela superfície, e a gravidade é anulada. Em rampas de até 45 graus ele fica parado; nas mais íngremes, escorrega.</li><li><strong>Gasoso:</strong> atravessa e é atravessado, sem efeito.</li><li><strong>Sólido no líquido:</strong> atravessa, mas a gravidade oscila: afunda um pouco, boia um pouco.</li></ul><p>O contato usa o box, girado com o objeto. Um pai e o que está dentro dele não colidem entre si. Num grupo sem <code>draw</code>, quem colide são os filhos. <code>"gaseous"</code> e <code>"liquid"</code> valem também para o que estiver dentro do objeto.</p><p>Quem nasce sobreposto a outro só passa a colidir com ele depois de sair. Um salto de mais de 100 unidades num quadro (e do dobro do tamanho do objeto) conta como mudança de lugar, e não é barrado no caminho.</p>',
  codigo: `let mundo = newAstrObj();
function coluna(x, estado, cor) {
  let piso = newAstrObj();
  piso.x = x; piso.y = 50;
  piso.materialState = estado;
  piso.draw = function (ctx) {
    ctx.fillStyle = cor;
    ctx.fillRect(-35, -40, 70, 100);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center";
    ctx.font = "13px sans-serif";
    ctx.fillText(estado, 0, 45);
  };
  mundo.addChild(piso);

  let bola = newAstrObj();
  bola.x = x; bola.y = -90;
  bola.gravity = "bottom"; bola.gravityForce = 1.5;
  bola.draw = function (ctx) { ctx.arc(0, 0, 11, 0, 7); ctx.fill(); };
  bola.onEnterFrame = function () { if (this.y > 140) this.y = -90; };
  mundo.addChild(bola);
}
coluna(-90, "solid", "#6b6860");
coluna(0, "gaseous", "#d9a441");
coluna(90, "liquid", "#3b8eea");
createAstrStage(mundo, "center center");` },
{ nome: 'touching', id: 'touching', ficha: 'Objeto com top, bottom, left, right e liquid. Cada um é um AstrObj ou null.',
  texto: '<p>Em que o objeto encostou no último quadro, e de que lado. Um lado só é preenchido quando houve movimento contra ele: um objeto parado ao lado de uma parede não a está tocando. <code>touching.liquid</code> é o líquido em que ele está.</p>',
  codigo: `let mundo = newAstrObj();
function bloco(x, y, l, a) {
  let b = newAstrObj();
  b.x = x; b.y = y;
  b.draw = function (ctx) { ctx.strokeRect(-l / 2, -a / 2, l, a); };
  mundo.addChild(b);
}
bloco(0, 90, 280, 16);
bloco(-132, 0, 16, 160);
bloco(132, 0, 16, 160);

let robo = newAstrObj();
robo.vx = 2;
robo.gravity = "bottom"; robo.gravityForce = 3;
robo.draw = function (ctx) { ctx.fillRect(-14, -14, 28, 28); };
robo.onEnterFrame = function () {
  this.x += this.vx;
  if (this.touching.right) this.vx = -2;    // bateu: volta
  if (this.touching.left) this.vx = 2;
};
mundo.addChild(robo);
createAstrStage(mundo, "center center");` },
{ nome: 'hitTest(obj)', id: 'hitTest', ficha: 'Função. Devolve true ou false.',
  texto: '<p>Diz se os boxes dos dois objetos se sobrepõem agora, contando o que há dentro de cada um. Só informa: não barra ninguém. Serve para moedas, tiros e inimigos.</p><p>Funciona com qualquer <code>materialState</code> e também com objetos invisíveis. Dois sólidos que se barram ficam encostados, sem se sobrepor: para eles, use <code>touching</code>.</p>',
  codigo: `let mundo = newAstrObj();
mundo.materialState = "gaseous";     // vale para tudo dentro dele

let porta = newAstrObj();
porta.draw = function (ctx) {
  if (this.aceso) ctx.fillStyle = "#d99a00";
  else ctx.globalAlpha = 0.15;
  ctx.fillRect(-30, -50, 60, 100);
};
porta.onEnterFrame = function () { this.aceso = this.hitTest(bola); };
mundo.addChild(porta);

let bola = newAstrObj();
bola.draw = function (ctx) { ctx.arc(0, 0, 14, 0, 7); ctx.stroke(); };
bola.onEnterFrame = function () {
  this.x = Math.sin(this.currentFrame / 40) * 120;
};
mundo.addChild(bola);

createAstrStage(mundo, "center center");` }
] },

{ id: 'stage', titulo: 'Stage', texto: '<p>O Stage é devolvido por <code>createAstrStage</code>, e todo objeto que está nele o alcança por <code>this.stage</code>.</p>', itens: [
{ nome: 'left, right, top, bottom, width, height', id: 'stage-medidas', ficha: 'Número. Só para leitura.',
  texto: '<p>A parte visível agora, nas coordenadas do Stage. Mudam quando a janela é redimensionada e, no Canvas Infinito, com o pan e o zoom. Use-as em vez de números fixos para o jogo caber em qualquer tela.</p>',
  codigo: `let mundo = newAstrObj();
let cometa = newAstrObj();
cometa.draw = function (ctx) {
  ctx.arc(0, 0, 10, 0, 7); ctx.fill();
  ctx.moveTo(-14, 0); ctx.lineTo(-60, 0); ctx.stroke();
};
cometa.onEnterFrame = function () {
  this.x += 4;
  if (this.x > this.stage.right + 60) {    // saiu: volta do outro lado
    this.x = this.stage.left - 60;
    this.y = (Math.random() - 0.5) * this.stage.height * 0.8;
  }
};
mundo.addChild(cometa);
createAstrStage(mundo, "center center");` },
{ nome: 'follow(obj)', id: 'follow', ficha: 'Função. Com null, para de seguir.',
  texto: '<p>A tela acompanha o objeto, para mundos maiores que ela. Numa página, o objeto fica sempre no centro. No fundo do Canvas Infinito, o mundo fica parado no canvas e é o pan que acompanha o objeto, enquanto alguém está jogando.</p><p>As medidas do Stage (<code>left</code>, <code>right</code>...) mudam junto: continuam dizendo o que está visível.</p>',
  codigo: `let mundo = newAstrObj();
mundo.draw = function (ctx) {        // um chão grande, para ver o movimento
  ctx.globalAlpha = 0.3;
  for (let i = -20; i <= 20; i++) {
    ctx.moveTo(i * 50, -1000); ctx.lineTo(i * 50, 1000);
    ctx.moveTo(-1000, i * 50); ctx.lineTo(1000, i * 50);
  }
  ctx.stroke();
};
let carro = newAstrObj();
carro.materialState = "gaseous";
carro.draw = function (ctx) { ctx.fillRect(-20, -10, 40, 20); };
carro.onEnterFrame = function () {
  this.rotate += 1;
  this.x += Math.cos(this.rotate * Math.PI / 180) * 4;
  this.y += Math.sin(this.rotate * Math.PI / 180) * 4;
};
mundo.addChild(carro);

let palco = createAstrStage(mundo, "center center");
palco.follow(carro);` },
{ nome: 'addPanel(obj, position, width, height, title)', id: 'addPanel', ficha: 'Função. Devolve o painel, com root e remove().',
  texto: '<p>Mostra outro AstrObj num quadro fixo, que não se move com a tela: placar, radar, vidas. <code>position</code> usa as mesmas palavras do <code>coordsystem</code>, como <code>"top right"</code>. O (0, 0) fica no centro do painel.</p><p>No fundo do Canvas Infinito, o painel vira uma janela widget com o título dado, porque as outras janelas cobririam o canto do Stage. O objeto do painel é independente: não fica dentro da raiz do jogo.</p>',
  codigo: `let mundo = newAstrObj();
let bola = newAstrObj();
bola.voltas = 0;
bola.draw = function (ctx) { ctx.arc(0, 0, 16, 0, 7); ctx.fill(); };
bola.onEnterFrame = function () {
  this.x += 5;
  if (this.x > this.stage.right) { this.x = this.stage.left; this.voltas++; }
};
mundo.addChild(bola);

let placar = newAstrObj();
placar.draw = function (ctx) {
  ctx.textAlign = "center";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(bola.voltas, 0, 4);
  ctx.font = "13px sans-serif";
  ctx.fillText("voltas", 0, 22);
};

let palco = createAstrStage(mundo, "center center");
palco.addPanel(placar, "top right", 90, 60, "Placar");` },
{ nome: 'playSound(som, opções)', id: 'playSound', ficha: 'Função. Devolve o som, com stop() e set().',
  texto: '<p><code>som</code> pode ser:</p><ul><li>um som pronto: <code>"explosion"</code>, <code>"hit"</code>, <code>"shot"</code>, <code>"jump"</code>, <code>"coin"</code>, <code>"powerup"</code>, <code>"smoke"</code> ou <code>"engine"</code> (contínuo);</li><li>um som seu: <code>{ wave, from, to, time, volume }</code>. <code>wave</code> é <code>"square"</code>, <code>"sine"</code>, <code>"triangle"</code>, <code>"sawtooth"</code>, <code>"noise"</code> ou <code>"bits"</code>, o ruído áspero dos fliperamas; a altura vai de <code>from</code> a <code>to</code>, em hertz, em <code>time</code> segundos;</li><li>uma sequência de notas: com <code>steps</code>, no lugar de <code>from</code> e <code>to</code>, como <code>[880, 0, [660, 0.5]]</code>. As notas dividem <code>time</code> por igual, sem escorregar de uma para a outra; <code>0</code> é silêncio, e o segundo número é o volume da nota;</li><li>um arquivo de áudio: <code>"sons/porta.mp3"</code>.</li></ul><p><code>opções</code> ajusta os mesmos campos. <code>highpass</code> corta os graves abaixo de uma frequência, o que deixa o som mais seco. Com <code>loop: true</code>, o som continua até o <code>stop()</code>.</p><p>O navegador só permite som depois de um clique, toque ou tecla.</p><p>Um som contínuo pode mudar enquanto toca: <code>motor.set({ from: 120, volume: 0.05 })</code> ajusta a altura e o volume sem interromper, como um motor que acelera.</p>',
  codigo: `let mesa = newAstrObj();
mesa.texto = "aperte as teclas";
mesa.draw = function (ctx) {
  ctx.textAlign = "center"; ctx.font = "22px sans-serif";
  ctx.fillText(this.texto, 0, 0);
};
function som(tecla, nome) {
  mesa.keyAction(tecla, function () {
    this.texto = nome;
    this.stage.playSound(nome);
  }, nome);
}
som("a", "coin");
som("s", "jump");
som("d", "explosion");

mesa.keyAction("f", function () {    // um som inventado
  this.texto = "o seu";
  this.stage.playSound({ wave: "triangle", from: 200, to: 900, time: 0.4, volume: 0.3 });
}, "o seu");

mesa.keyAction("g", function () {    // em degraus
  this.texto = "degraus";
  this.stage.playSound({ wave: "square", time: 0.4, volume: 0.1, steps: [523, 659, 784, 0, 784, [1047, 0.5]] });
}, "degraus");

createAstrStage(mesa, "center center");` },
{ nome: 'playMusic(música), stopMusic()', id: 'playMusic', ficha: 'Funções. Uma música por Stage.',
  texto: '<p>Toca uma música escrita em texto. <code>speed</code> são os passos por segundo; <code>loop</code> começa em <code>true</code>; <code>voices</code> são as vozes, que tocam juntas, cada uma com <code>wave</code>, <code>volume</code> e <code>notes</code>.</p><p>Em <code>notes</code>, separe por espaços: <code>C4</code> é um dó, <code>F#4</code> um fá sustenido, <code>Bb3</code> um si bemol, <code>-</code> uma pausa e <code>x</code> uma batida, para vozes <code>"noise"</code>. Cada nota dura um passo; <code>C4*2</code> dura dois. A barra <code>|</code> só organiza a leitura. Cada voz se repete no próprio tamanho.</p><p>A música espera o primeiro clique, toque ou tecla, e se cala quando a raiz é pausada.</p>',
  codigo: `let radio = newAstrObj();
radio.draw = function (ctx) {
  ctx.textAlign = "center"; ctx.font = "22px sans-serif";
  ctx.fillText(this.ligado ? "tocando" : "desligado", 0, 0);
};
radio.keyAction("space", function () {
  this.ligado = !this.ligado;
  if (!this.ligado) { this.stage.stopMusic(); return; }
  this.stage.playMusic({
    speed: 6,
    voices: [
      { wave: "square", volume: 0.06, notes: "C5 E5 G5 E5 | A4 C5 E5 C5 | F4 A4 C5 A4 | G4 B4 D5*2" },
      { wave: "triangle", volume: 0.2, notes: "C3*4 | A2*4 | F2*4 | G2*4" },
      { wave: "noise", volume: 0.05, notes: "x - x x" }
    ]
  });
}, "liga");
createAstrStage(radio, "center center");` },
{ nome: 'mouseX, mouseY, mouseAngle, mouseDistance', id: 'stage-mouse', ficha: 'Número. Só para leitura.',
  texto: '<p>Como nos objetos, mas a partir do (0, 0) do Stage. Há também:</p><ul><li><code>mouseDown</code>: <code>true</code> com o botão esquerdo, ou o dedo, apertado no jogo; <code>mouseButtons</code> tem <code>left</code>, <code>right</code> e <code>middle</code>;</li><li><code>mouseInside</code>: <code>true</code> com o mouse sobre o jogo;</li><li><code>touches</code>: os dedos na tela, cada um com <code>id</code>, <code>x</code> e <code>y</code>;</li><li><code>contextMenu</code>: com <code>false</code>, o menu do navegador não abre, e o botão direito também gera eventos;</li><li><code>onMousePress</code>, <code>onClick</code> e os outros eventos, que no Stage valem para qualquer lugar.</li></ul>',
  codigo: `let mundo = newAstrObj();               // desenhar com o mouse
mundo.materialState = "gaseous";
let riscos = [];
mundo.draw = function (ctx) {
  riscos.forEach(function (r) {
    ctx.beginPath();
    r.forEach(function (p) { ctx.lineTo(p.x, p.y); });
    ctx.stroke();
  });
};
let palco = createAstrStage(mundo, "center center");
palco.cursor = "crosshair";
palco.onMousePress = function (e) { riscos.push([{ x: e.x, y: e.y }]); };
palco.onMouseDrag = function (e) { riscos[riscos.length - 1].push({ x: e.x, y: e.y }); };
palco.onDoubleClick = function () { riscos = []; };` },
{ nome: 'touchControls, stick', id: 'touchControls', ficha: 'true, false, "buttons" ou "always". Começa em true.',
  texto: '<p>Num celular ou tablet, as teclas declaradas com <code>keyAction</code> viram controles na tela, sem mudar nada no jogo: <code>W A S D</code>, ou as setas, formam um <strong>direcional</strong> à esquerda, e as outras teclas são <strong>botões</strong> à direita, com o rótulo de cada uma.</p><ul><li><code>true</code>: só em aparelhos de toque; <code>"always"</code>: também com mouse, para testar;</li><li><code>"buttons"</code>: todas as teclas são botões, sem direcional;</li><li><code>false</code>: nenhum controle.</li></ul><p>O direcional aperta as teclas, uma ou duas de cada vez. Para um movimento gradual, use <code>stage.stick</code>: <code>x</code> e <code>y</code> (de -1 a 1), <code>angle</code> e <code>distance</code> (de 0 a 1).</p>',
  codigo: `let carro = newAstrObj();
carro.draw = function (ctx) { ctx.fillRect(-14, -9, 28, 18); };
["w", "a", "s", "d"].forEach(function (t) { carro.keyAction(t, null, ""); });
carro.keyAction("space", function () { this.scale = this.scale === 1 ? 1.6 : 1; }, "turbo");
carro.onEnterFrame = function () {
  let k = this.keyMatrix;
  this.x += (k.d ? 3 : 0) - (k.a ? 3 : 0);
  this.y += (k.s ? 3 : 0) - (k.w ? 3 : 0);
};
let palco = createAstrStage(carro, "center center");
palco.touchControls = "always";         // aparece aqui também com o mouse` },
{ nome: 'aimStick(obj, distância)', id: 'aimStick', ficha: 'Função. Com null, retira o direcional.',
  texto: '<p>Põe um segundo direcional à direita, que faz o papel do mouse: aponta a partir de <code>obj</code>, a essa distância (160, se não for dita), e mantém <code>mouseDown</code> em <code>true</code> enquanto é usado. Assim, um jogo feito para teclado e mouse funciona no celular com os dois polegares.</p>',
  codigo: `let mundo = newAstrObj();
mundo.materialState = "gaseous";
let nave = newAstrObj();
nave.draw = function (ctx) {
  ctx.moveTo(18, 0); ctx.lineTo(-12, 11); ctx.lineTo(-12, -11); ctx.fill();
};
["w", "a", "s", "d"].forEach(function (t) { nave.keyAction(t, null, ""); });
nave.onEnterFrame = function () {
  let k = this.keyMatrix;
  this.x += (k.d ? 3 : 0) - (k.a ? 3 : 0);
  this.y += (k.s ? 3 : 0) - (k.w ? 3 : 0);
  this.rotate = this.mouseAngle;
  if (this.stage.mouseDown && this.currentFrame % 6 === 0) atirar();
};
function atirar() {
  let t = newAstrObj(), p = nave.localToStage(22, 0);
  t.x = p.x; t.y = p.y; t.rotate = nave.rotate;
  t.draw = function (ctx) { ctx.fillRect(-5, -2, 10, 4); };
  t.onEnterFrame = function () {
    this.x += Math.cos(this.rotate * Math.PI / 180) * 8;
    this.y += Math.sin(this.rotate * Math.PI / 180) * 8;
    if (this.currentFrame > 60) mundo.removeChild(this);
  };
  mundo.addChild(t);
}
mundo.addChild(nave);
let palco = createAstrStage(mundo, "center center");
palco.touchControls = "always";
palco.aimStick(nave);                   // o segundo polegar` },
{ nome: 'volume', id: 'stage-volume', ficha: 'De 0 a 1. Começa em 1.',
  texto: '<p>O volume de todos os sons do Stage. Pode mudar a qualquer momento: <code>this.stage.volume = 0</code> silencia o jogo sem parar a música.</p>' },
{ nome: 'root', id: 'stage-root', ficha: 'O AstrObj raiz. Só para leitura.',
  texto: '<p>O objeto que foi colocado como raiz. É um atalho para acrescentar algo ao jogo a partir de qualquer objeto: <code>this.stage.root.addChild(tiro)</code>.</p>' },
{ nome: 'remove()', id: 'stage-remove', ficha: 'Função.',
  texto: '<p>Encerra o Stage: para os quadros, solta o teclado e tira o <code>&lt;canvas&gt;</code>, os painéis e os sons. Os objetos continuam existindo e podem ir para outro Stage.</p>',
  codigo: `let bola = newAstrObj();
bola.draw = function (ctx) {
  ctx.arc(0, 0, 30, 0, 7); ctx.fill();
};
bola.onEnterFrame = function () {
  this.scale -= 0.005;
  if (this.scale <= 0.1) palco.remove();   // acabou
};
let palco = createAstrStage(bola, "center center");` }
] }
];
