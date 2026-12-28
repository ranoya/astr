// Monta a página: a referência (conteudo.js), o catálogo (catalogo.js) e os exemplos que rodam.
(function () {
  'use strict';
  var $ = function (s, e) { return (e || document).querySelector(s); };
  var esc = function (s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

  // ---- cores do código ----
  var RE = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(let|const|var|function|return|if|else|for|of|in|new|this|true|false|null|while)\b|\b(newAstrObj|newAstrSprite|cloneAstrObj|createAstrStage|loadAstrImages)\b|\b(\d+(?:\.\d+)?)\b/g;
  function colorir(js) {
    var out = '', i = 0, m; RE.lastIndex = 0;
    while ((m = RE.exec(js))) { out += esc(js.slice(i, m.index)) + '<span class="' + (m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : m[4] ? 'g' : 'n') + '">' + esc(m[0]) + '</span>'; i = RE.lastIndex; }
    return out + esc(js.slice(i));
  }

  // ---- um exemplo: código editável e palco ----
  var demos = [], ativo = null, edicoes = {}; // ativo: o único exemplo com teclas em jogo; edicoes: código alterado, por id
  var criar = window.createAstrStage;
  function comTeclas(js) { return /\.keyAction\s*\(/.test(js); }

  function Demo(id, original, larga) {
    var d = { id: id, stage: null, original: original, visivel: false };
    d.el = el('div', 'demo' + (larga ? ' larga' : ''));
    var ed = el('div', 'ed', '<div><pre aria-hidden="true"></pre><textarea id="codigo-' + id + '" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Código do exemplo ' + esc(id) + '"></textarea></div>');
    var lado = el('div', 'lado', '<div class="palco"></div><div class="teclas" hidden></div><p class="erro" role="alert"></p>' +
      '<div class="barra"><button type="button" class="rodar">Rodar</button><button type="button" class="pausa">Pausar</button><button type="button" class="copiar">Copiar</button><button type="button" class="volta" hidden>Desfazer edição</button><output></output></div>');
    d.el.append(ed, lado);
    var pre = $('pre', ed), ta = $('textarea', ed), palco = d.palco = $('.palco', lado), teclas = $('.teclas', lado), erro = $('.erro', lado), quadro = $('output', lado), pausa = $('.pausa', lado), volta = $('.volta', lado);

    function mostrar() { pre.innerHTML = colorir(ta.value) + '\n '; volta.hidden = ta.value === original; if (ta.value === original) delete edicoes[id]; else edicoes[id] = ta.value; }
    d.definir = function (js) { ta.value = js; mostrar(); };
    d.falha = function (t) { erro.textContent = t; };
    d.parar = function (foto) {
      if (!d.stage) return;
      var c = $('canvas', palco);
      if (foto && c) try { palco.style.backgroundImage = 'url(' + c.toDataURL() + ')'; } catch (e) {} // com imagens de outro site, o navegador não deixa copiar o quadro
      d.stage.remove(); d.stage = null; teclas.hidden = true;
      if (ativo === d) ativo = null;
    };
    d.rodar = function () {
      d.parar(); erro.textContent = ''; palco.style.backgroundImage = '';
      var b = $('.jogar', palco); if (b) b.remove();
      try { // o Stage do código vai para o quadro do exemplo; o resto é exatamente o que está escrito
        new Function('createAstrStage', ta.value)(function (o, sistema) { return (d.stage = criar(o, sistema, palco)); });
      } catch (e) { erro.textContent = e.name + ': ' + e.message; }
      pausa.textContent = 'Pausar';
    };
    d.jogar = function () {
      if (ativo && ativo !== d) ativo.convite(true);
      d.rodar(); ativo = d; if (d.stage) montarTeclas();
    };
    d.convite = function (foto) { // parado, com uma imagem do jogo e o botão Jogar
      d.parar(foto);
      if ($('.jogar', palco)) return;
      var b = el('button', 'jogar', 'Jogar'); b.type = 'button';
      b.addEventListener('click', d.jogar);
      palco.append(b);
    };
    d.entrou = function () {
      d.visivel = true;
      if (d.stage || !ta.value) return;
      if (!comTeclas(ta.value)) { d.rodar(); return; }
      if ($('.jogar', palco)) return;
      d.rodar(); var s = d.stage;
      setTimeout(function () { if (d.stage === s && ativo !== d) d.convite(true); }, 350);
    };
    d.saiu = function () { d.visivel = false; if (ativo === d) d.convite(true); else if (!comTeclas(ta.value)) d.parar(true); };

    function montarTeclas() { // botões para toque: enviam a mesma tecla que o teclado enviaria
      var t = {}, nomes = { space: 'espaço', up: '↑', down: '↓', left: '←', right: '→' }, real = { space: ' ', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
      (function ver(o) {
        Object.keys(o.keyActions).forEach(function (k) { if (k.length > 1 && k.indexOf('+') > 0) k.split('+').forEach(function (p) { t[p] = t[p] || ''; }); else t[k] = o.keyActions[k].label; });
        o.children.forEach(ver);
      })(d.stage.root);
      teclas.innerHTML = '';
      Object.keys(t).forEach(function (k) {
        var b = el('button', '', esc((nomes[k] || k).toUpperCase()) + (t[k] ? '<small>' + esc(t[k]) + '</small>' : ''));
        b.type = 'button'; b.dataset.k = k;
        var manda = function (tipo) { window.dispatchEvent(new KeyboardEvent(tipo, { key: real[k] || k, code: 'toque-' + k })); };
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} manda('keydown'); });
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function () { manda('keyup'); }); });
        b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        teclas.append(b);
      });
      teclas.hidden = false;
      if (document.activeElement) document.activeElement.blur();
    }
    d.quadro = function () {
      var r = d.stage && d.stage.root;
      quadro.textContent = r && r.stage ? 'quadro ' + r.currentFrame : '';
      if (ativo === d) teclas.hidden = !!$('.astr-toque', palco); // o engine já mostra os controles
      if (ativo === d && r) [].forEach.call(teclas.children, function (b) { b.classList.toggle('on', !!r.keyMatrix[b.dataset.k]); });
    };

    ta.addEventListener('input', mostrar);
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('.rodar', lado).click(); }
      if (e.key === 'Escape') ta.blur();
    });
    $('.rodar', lado).addEventListener('click', function () { if (comTeclas(ta.value)) d.jogar(); else { d.rodar(); } });
    pausa.addEventListener('click', function () {
      var r = d.stage && d.stage.root; if (!r) return;
      if (r.playing) r.pause(); else r.play();
      pausa.textContent = r.playing ? 'Pausar' : 'Continuar'; pausa.blur();
    });
    $('.copiar', lado).addEventListener('click', function (e) {
      var b = e.currentTarget, ok = function (t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copiar'; }, 1500); };
      var manual = function () { ta.focus(); ta.select(); ok('Selecionado'); };
      if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(function () { ok('Copiado'); }, manual); else manual();
    });
    volta.addEventListener('click', function () { d.definir(original); $('.rodar', lado).click(); });
    d.definir(original);
    demos.push(d); d.el._demo = d; olho.observe(d.el);
    return d;
  }
  var olho = new IntersectionObserver(function (es) { es.forEach(function (e) { var d = e.target._demo; if (e.isIntersecting) d.entrou(); else d.saiu(); }); }, { rootMargin: '60px' });
  document.addEventListener('pointerdown', function (e) { if (ativo && !ativo.el.contains(e.target)) ativo.convite(true); });

  // erros que o engine manda para o console aparecem também sob o exemplo em uso
  var erroConsole = console.error;
  console.error = function () {
    erroConsole.apply(console, arguments);
    var t = [].map.call(arguments, function (a) { return a && a.message ? a.message : String(a); }).join(' ');
    var d = ativo || demos.filter(function (x) { return x.visivel && edicoes[x.id]; })[0];
    if (d && /Asteroids Engine|AstrStage|AstrObj|addChild/.test(t)) d.falha(t);
  };

  // ---- baixar a skill: num site, é um link comum; dentro do claude.ai, o arquivo é oferecido por ele ----
  (function () {
    var link = $('#baixar-skill'), aviso = $('#skill-aviso'), salvar = null, arquivo = null;
    if (!link || !window.claude || !window.claude.use) return;
    window.claude.use('downloads').then(function (d) { salvar = d; });
    fetch(link.getAttribute('href')).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) { arquivo = b; }).catch(function () {});
    link.addEventListener('click', function (e) {
      e.preventDefault();
      if (!salvar || !arquivo) { aviso.textContent = 'Ainda não está pronto, ou não é possível baixar por aqui. Tente de novo em alguns segundos.'; return; }
      aviso.textContent = '';
      salvar.save({ filename: 'asteroids-engine-skill.zip', data: arquivo }).then(function () { aviso.textContent = 'Arquivo salvo.'; }, function (x) { if (x && x.code !== 'declined') aviso.textContent = 'Não foi possível baixar aqui.'; });
    });
  })();

  // ---- montar ----
  function montar(guardado) {
    [].forEach.call(document.querySelectorAll('pre.cod'), function (p) {
      p.innerHTML = p.textContent.split('\n').map(function (l) { return /^\s*<|^<!/.test(l) ? esc(l) : colorir(l); }).join('\n');
      p.tabIndex = 0;
    });
    var indice = [['Guia', [['comecar', 'Começar'], ['mecanismo', 'Como funciona']]]];

    var abertura = Demo('abertura', window.ASTR_ABERTURA);
    $('#abertura').append(abertura.el); abertura.el.style.marginTop = 0;

    window.ASTR_REFERENCIA.forEach(function (s) {
      var sec = el('section', '', '<h2>' + s.titulo + '</h2><div class="txt">' + s.texto + '</div>');
      sec.id = s.id;
      s.itens.forEach(function (it) {
        var a = el('article', 'item', '<h3 class="mono"><a href="#' + it.id + '">' + esc(it.nome) + '</a></h3><p class="ficha">' + esc(it.ficha) + '</p><div class="txt">' + it.texto + '</div>');
        a.id = it.id;
        if (it.codigo) a.append(Demo(it.id, it.codigo).el);
        sec.append(a);
      });
      $('#referencia').append(sec);
      indice.push([s.titulo.replace(/^AstrObj: (.)/, function (t, c) { return c.toUpperCase(); }), s.itens.map(function (it) { return [it.id, it.nome.replace(/\(.*\)$/, '()'), 1, (it.nome + ' ' + it.ficha + ' ' + it.texto.replace(/<[^>]+>/g, ' ')).toLowerCase()]; })]);
    });

    window.ASTR_EXEMPLOS.forEach(function (x) {
      var a = el('article', '', '<h3>' + esc(x.titulo) + '</h3><div class="txt"><p>' + esc(x.texto) + '</p></div><p class="usa">Usa: ' + x.usa.map(function (u) { return '<a class="mono" href="#' + u + '">' + u + '</a>'; }).join(' ') + '</p>');
      a.id = 'exemplo-' + x.id;
      $('#catalogo').append(a);
      fetch(x.arquivo).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (js) {
        var d = Demo('exemplo-' + x.id, js.replace(/\r/g, '').trimEnd(), true);
        if (guardado[d.id]) d.definir(guardado[d.id]);
        a.append(d.el, el('p', 'usa', 'Arquivo: <a class="mono" href="' + encodeURI(x.arquivo) + '">' + esc(x.arquivo) + '</a>'));
      }).catch(function () { a.append(el('p', 'erro', 'Não foi possível carregar ' + esc(x.arquivo) + '. A página precisa estar num servidor, com o arquivo na mesma pasta.')); });
    });
    indice.push(['Mais', [['canvas-infinito', 'No Canvas Infinito'], ['ia', 'Crie jogos com uma IA']].concat([['exemplos', 'Exemplos completos']], window.ASTR_EXEMPLOS.map(function (x) { return ['exemplo-' + x.id, x.titulo]; }), [['limites', 'Limites da versão']])]);
    demos.forEach(function (d) { if (guardado[d.id]) d.definir(guardado[d.id]); });

    // índice e busca
    var lista = $('#lista');
    function listar(q) {
      q = q.trim().toLowerCase();
      lista.innerHTML = indice.map(function (g) {
        var its = g[1].filter(function (i) { return !q || (i[3] || i[1].toLowerCase()).indexOf(q) >= 0; });
        return its.length ? '<b>' + g[0] + '</b>' + its.map(function (i) { return '<a href="#' + i[0] + '"' + (i[2] ? ' class="mono"' : '') + '>' + esc(i[1]) + '</a>'; }).join('') : '';
      }).join('') || '<p>Nada encontrado.</p>';
    }
    listar('');
    $('#busca').addEventListener('input', function (e) { listar(e.target.value); });
    var alvo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) [].forEach.call(lista.querySelectorAll('a'), function (a) { a.classList.toggle('aqui', a.getAttribute('href') === '#' + e.target.id); }); });
    }, { rootMargin: '-10% 0px -80% 0px' });
    [].forEach.call(document.querySelectorAll('main section:not(:has(.item)),.item'), function (s) { alvo.observe(s); });
    if (location.hash) { var h = document.getElementById(location.hash.slice(1)); if (h) h.scrollIntoView(); }

    var agulha = $('#agulha');
    (function volta() {
      demos.forEach(function (d) { if (d.visivel) d.quadro(); });
      var r = abertura.stage && abertura.stage.root;
      if (r) agulha.style.left = (r.currentFrame % 60) / 60 * 100 + '%';
      requestAnimationFrame(volta);
    })();
  }
  var hot = window.claude && window.claude.hot; // no claude.ai, as edições sobrevivem a uma atualização da página
  if (hot && hot.snapshot) hot.snapshot(function () { return { edicoes: edicoes }; });
  if (hot && hot.ready) hot.ready(function (d) { montar((d && d.edicoes) || {}); }); else montar({});
})();
