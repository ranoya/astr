// Catálogo de exemplos da documentação do Asteroids Engine.
// Para incluir um exemplo: ponha o arquivo .js nesta pasta e acrescente um item aqui. A página faz o resto.
window.ASTR_EXEMPLOS = [
  {
    id: 'asteroids', titulo: 'Asteroids', arquivo: 'jogo-exemplo.js',
    texto: 'Uma nave com inércia entre rochas que se partem ao meio. Mostra teclas independentes e conjuntas (acelerando, o tiro sai triplo), um objeto dentro de outro com framerate próprio (a lua), clones e o tamanho automático usado para dar a volta na tela.',
    usa: ['keyAction', 'keyMatrix', 'cloneAstrObj', 'framerate', 'width', 'hitTest', 'playSound']
  },
  {
    id: 'plataforma', titulo: 'Plataforma', arquivo: 'plataforma-exemplo.js',
    texto: 'Um herói que anda, pula, sobe uma rampa e cai na água. Mostra gravidade com aceleração, os três estados da matéria, o pulo que só funciona com o pé no chão e as moedas coletadas com hitTest.',
    usa: ['gravity', 'gravityMode', 'gravitySpeedX', 'materialState', 'touching', 'hitTest']
  },
  {
    id: 'rali', titulo: 'Rali Vetorial', arquivo: 'rali-exemplo.js',
    texto: 'Um labirinto muito maior que a tela. Junte as dez bandeiras antes que o combustível acabe, fuja dos carros vermelhos e solte fumaça para deixá-los tontos. Cada bandeira vale mais que a anterior, e a marcada com ×2 dobra os pontos dali em diante. O labirinto é sorteado a cada fase. Mostra a tela que acompanha o carrinho, o radar num painel fixo, música escrita em notas e efeitos sonoros.',
    usa: ['follow', 'addPanel', 'playMusic', 'playSound', 'hitTest', 'keyAction']
  },
  {
    id: 'blackfox', titulo: 'BlackFox (em construção)', arquivo: 'blackfox.js',
    texto: 'Um jogo de nave visto de cima, com superfícies sólidas e sombras. Capture os losangos laranja para juntar até cinco drones: a formação e o tiro mudam a cada um. O terreno e as nuvens são gerados ao acaso, e o mundo dá a volta: o lado direito se liga ao esquerdo. O som de fundo é uma máquina que se monta sozinha a cada partida. De tempos em tempos surge a nave master, que se parte em seis, ou o behemoth, cujos três raios varrem a tela. No cenário, há vulcões em erupção e tempestades elétricas, que destroem os dois lados. Sete temas de cor, nas opções. Mostra camadas de desenho, um cenário sem fim e a tela que acompanha a nave com um pequeno atraso.',
    usa: ['draw', 'follow', 'addPanel', 'keyMatrix', 'playMusic', 'playSound']
  },
  {
    id: 'justa', titulo: 'Battle Ostrichs', arquivo: 'justa.js',
    texto: 'Cavaleiros montados em aves duelam sobre um lago de lava: a versão vetorial de um clássico, o Joust. Cada toque no espaço é uma batida de asas, e no choque vence a lança mais alta. O vencido vira um ovo, que é preciso recolher antes que choque. Há fases de bônus, um pterodáctilo a cada sete fases concluídas e uma serpente que ataca quem voa baixo. As plataformas são sorteadas a cada fase. Quatro temas: Medieval, inspirado nas margens dos manuscritos, Pixel Art, Doodle e PixelJunk. Mostra uma física própria, personagens articulados desenhados em código e um mundo que dá a volta.',
    usa: ['draw', 'follow', 'addPanel', 'keyAction', 'keyMatrix', 'playSound']
  },
  {
    id: 'grandprix', titulo: 'Grand Prix', arquivo: 'grandprix.js',
    texto: 'Corrida vista de cima contra quatro adversários, inspirada no Rally Speedway. Cada pista é um desenho em texto, uma letra por peça: retas, curvas, cruzamento, viaduto, ponte e salto. São cinco pistas e uma aleatória, sorteada na hora. Óleo tira o controle; barreiras, casas e árvores fazem o carro pegar fogo e o piloto sair dando cambalhotas. Nas curvas, gira o carro ou gira o cenário. Dois temas: 8 Bits e Transparente. Mostra um cenário inteiro pintado pixel a pixel em código e um motor que muda de tom enquanto toca.',
    usa: ['draw', 'follow', 'addPanel', 'keyAction', 'keyMatrix', 'playSound']
  }
];
