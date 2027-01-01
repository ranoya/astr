// Catálogo de exemplos da documentação do Asteroids Engine.
// Para incluir um exemplo: ponha o arquivo .js nesta pasta e acrescente um item aqui. A página faz o resto.
window.ASTR_EXEMPLOS = [
  {
    id: 'robo', titulo: 'Robô articulado', arquivo: 'robo-exemplo.js',
    texto: 'Um robô de quatro pernas anda, dá ré e atravessa ladeiras. São duas peças com duas pernas cada, uma à frente e outra ao fundo, e uma terceira, no meio, que se move como se estivesse numa mola para compensar as outras. Não há animação gravada: o código move o corpo, as pernas procuram o chão e cada peça sobe, desce e se inclina conforme o alcance delas. Nas opções, sete visuais: aço, argila e madeira, com volume e luz própria; papel recortado, chapado e nanquim; e o wireframe, que mostra os pivôs e as direções das peças e também pode aparecer por cima dos outros. O esqueleto é a primeira parte do código; os materiais vêm depois.',
    usa: ['addBone', 'addLeg', 'layer', 'follow', 'keyMatrix', 'localToStage']
  },
  {
    id: 'aranha', titulo: 'Aranha', arquivo: 'aranha-exemplo.js',
    texto: 'Uma aranha de oito pernas segue o mouse e apaga chamas. Cada pé fica plantado até a perna precisar dar um passo, e o código só move o corpo. Mostra ossos e pernas, imagens em sequência e camadas: as pernas atrás do corpo, o placar sempre na frente.',
    usa: ['addLeg', 'addBone', 'newAstrSprite', 'layer', 'mouseAngle', 'angleTo']
  },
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
  },
  {
    id: 'robotank', titulo: 'Robotank', arquivo: 'robotank.js',
    texto: 'Tiro visto de cima, com dois controles: o teclado anda e o mouse mira e atira (no celular, dois direcionais). O tanque-aranha gira para andar de lado, e as patas pisam de verdade no chão. Tem duas torres, cada uma com a sua arma. Começa com a rajada, curta e rápida, e o sniper, longo e lento; pelo caminho há metralhadora quádrupla, tiro para a frente e para trás, canhão, mísseis e choque. A munição acaba, e os inimigos deixam caixas de munição, de reparo e armas melhores. No caminho há bases, desenhadas em texto, com torres fixas: é preciso invadi-las e destruir o centro. Uma seta mostra a mais próxima. Os drones flutuam e deslizam de lado; os tanques inimigos só viram andando, manobram de ré e giram o canhão por conta própria. Rochas e muros barram tiros e servem de abrigo aos dois lados; os fossos barram só quem anda. O mundo não tem fim e é sorteado a cada partida, com cores inspiradas no Pastfinder. Dois visuais, Esquemático e Metal, com terreno colorido ou transparente. Mostra a mira pelo mouse, um cenário gerado aos poucos e peças em relevo iluminadas em código.',
    usa: ['mouseX', 'aimStick', 'touchControls', 'draw', 'follow', 'addPanel', 'keyAction', 'playSound']
  },
  {
    id: 'goat', titulo: 'Goat Engineer', arquivo: 'goat-engineer.js',
    texto: 'Uma cabra de capacete recolhe as peças perdidas de um prédio em obras, andar por andar. Ela anda, escala, pula e se agarra à tábua de cima; as cordas a levam sozinhas, para cima ou para baixo, e do teto caem tambores de tinta que rolam pelas tábuas e descem pelas escadas. Com todas as peças, uma escada desce do andar seguinte. São doze andares: seis desenhados em listas de blocos e seis sorteados a cada partida, ou todos sorteados. A cabra é um esqueleto calculado no próprio código, com mãos e cascos que se apoiam nos degraus e nas bordas. Dois visuais: LCD, em vetores de uma tinta só, e pixel art de 8 bits (tecla V). As medidas do movimento e dos tambores estão no começo do código, para experimentar.',
    usa: ['draw', 'follow', 'keyAction', 'keyMatrix', 'playSound', 'onMousePress']
  },
  {
    id: 'asteroides2', titulo: 'Asteroides 2', arquivo: 'asteroides2.js',
    texto: 'O clássico das rochas num monitor vetorial antigo. O feixe riscava cada linha direto no vidro, e o fósforo demorava a apagar: tudo o que se move deixa um rastro. As rochas arrastam um véu, os tiros deixam uma fila de pontos e o texto que muda some aos poucos. Nenhum objeto usa draw: cada um diz quais são as suas linhas, e um objeto só, o tubo, guarda os últimos quadros e os risca de novo, cada vez mais fracos. Nas opções, o tamanho do rastro, o halo, a cor do fósforo e o fundo transparente. As letras também são vetores, escritas em pares de algarismos.',
    usa: ['draw', 'children', 'keyMatrix', 'keyAction', 'playSound', 'autosize']
  },
  {
    id: 'infinito', titulo: 'Asteroides Infinito', arquivo: 'asteroides-infinito.js',
    texto: 'O mesmo tubo de fósforo do Asteroides 2, agora sem bordas: a tela acompanha a nave, e as rochas surgem em volta dela, aonde quer que vá. É um jogo para mexer: em Opções há mais de trinta ajustes, da inércia da nave ao tamanho das rochas, da pontaria do disco à passagem do tempo. Experimente a atração pela nave, os nove tiros por disparo ou o rastro preso ao vidro, que faz o espaço inteiro virar linhas ao voar. Os pontos, as vidas e o radar também são riscados pelo feixe. Para começar com outros valores, escreva-os em ajustes, no alto do código.',
    usa: ['follow', 'draw', 'children', 'keyMatrix', 'keyAction', 'playSound']
  },
  {
    id: 'arriscado', titulo: 'Serviço Arriscado', arquivo: 'servico-arriscado.js',
    texto: 'Um espião engravatado pousa de paraquedas num prédio, rouba os documentos e desce até a rua, onde uma moto o espera. O prédio é visto em corte, com escadas, elevadores, vãos na laje, piso molhado e portas para se esconder. A cada fase ele é sorteado de novo: muda de cor e de largura, cresce, e os guardas aprendem um truque. A cada três fases, um espião vermelho disputa os documentos. Ele joga pelas mesmas regras: o código só escolhe que teclas ele aperta. É o jogo do estilo Pseudo 3D: os objetos são listas de faces planas, e a direção de cada uma escolhe um de quatro tons. As pessoas são chapadas, e a vida delas está no movimento: têm inércia, peso e gestos próprios quando paradas. N pula e M atira; W e S entram nas portas e usam as escadas. As constantes do alto do código mudam o tamanho dos prédios, a inércia e o que os guardas sabem.',
    usa: ['draw', 'keyAction', 'keyMatrix', 'playSound', 'onMousePress', 'scale']
  },
  {
    id: 'colheita', titulo: 'Dia da Colheita', arquivo: 'dia-da-colheita.js',
    texto: 'Um disco voador sai da nave-mãe, desce a uma cidadezinha do deserto e leva pessoas e vacas. Destrua casas e celeiros para que elas saiam, pare perto do chão e deixe o feixe trabalhar: a vaca é pesada e demora, mas vale cinco vezes mais. A cidade reage com helicópteros, flechas explosivas e lança-mísseis. O disco tem inércia e se inclina numa mola; a arma do helicóptero gira separada do corpo; e, na explosão, tudo voa no sentido em que ia o último tiro. Também está no estilo Pseudo 3D, com o cenário ao ar livre e quatro horas do dia. W A S D voam, N atira para a esquerda e M, para a direita. As constantes do alto do código mudam a inércia, a inclinação, o peso das vacas e a hora em que cada inimigo chega.',
    usa: ['draw', 'keyAction', 'keyMatrix', 'playSound', 'onMousePress', 'scale']
  },
  {
    id: 'ryu', titulo: 'Ryū no kage', arquivo: 'ryu-no-kage.js',
    texto: 'Um ninja que só sabe chutar atravessa cinco cenários japoneses: dojo, jardim de cerejeiras, castelo, bambuzal e portais vermelhos. É uma releitura do Shao-Lin’s Road, em pixel art com luz. Cada cenário tem uma fase de capangas e outra com um chefe; na volta ao começo, todos aguentam um golpe a mais. Com outro inimigo por perto, o chute se emenda num giro; com dois em fila, o ninja agarra o primeiro e o lança no segundo. Vasos, lanternas, shurikens e bombas também voltam para quem está na frente. Os personagens não são imagens: são esqueletos que trocam a guarda para virar, sem se espelhar. O chute rápido vira uma mancha de desenho animado, os smear frames. O cenário é pintado uma vez, em pontilhado, e a luz se soma por cima, com halo, sombra e linhas de varredura. A música é tocada por regras, com instrumentos feitos de números. W A S D andam e trocam de faixa, N pula e M chuta. As constantes do alto do código mudam a inércia, o pulo e a quantidade de inimigos.',
    usa: ['draw', 'keyAction', 'keyMatrix', 'playSound', 'onMousePress', 'scale']
  }
];
