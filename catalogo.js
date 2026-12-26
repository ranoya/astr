// Catálogo de exemplos da documentação do Asteroids Engine.
// Para incluir um exemplo: ponha o arquivo .js nesta pasta e acrescente um item aqui. A página faz o resto.
window.ASTR_EXEMPLOS = [
  {
    id: 'asteroids', titulo: 'Asteroids', arquivo: 'jogo-exemplo.js',
    texto: 'Uma nave com inércia entre rochas à deriva. Mostra teclas independentes e conjuntas (acelerando, o tiro sai triplo), um objeto dentro de outro com framerate próprio (a lua), clones e o tamanho automático usado para dar a volta na tela.',
    usa: ['keyAction', 'keyMatrix', 'cloneAstrObj', 'framerate', 'width', 'materialState']
  },
  {
    id: 'plataforma', titulo: 'Plataforma', arquivo: 'plataforma-exemplo.js',
    texto: 'Um herói que anda, pula, sobe uma rampa e cai na água. Mostra gravidade com aceleração, os três estados da matéria e o pulo que só funciona com o pé no chão.',
    usa: ['gravity', 'gravityMode', 'gravitySpeedX', 'materialState', 'touching']
  }
];
