// MOVIMENTO: o que dá corpo aos personagens, em qualquer estilo. Precisa de base.js (mistura, suave).
// A ideia: a cada quadro calcula-se onde as mãos e os pés TÊM de estar (no chão, no degrau, na borda) e a dobra() acha joelhos e cotovelos.
function dobra(ax, ay, bx, by, osso, lado) {      // a articulação do meio, e a ponta (que não passa do comprimento do membro)
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 0.01, m = Math.min(d, osso * 2 - 0.05), k = Math.sqrt(osso * osso - m * m / 4) * lado; dx /= d; dy /= d;
  return { mx: ax + dx * m / 2 - dy * k, my: ay + dy * m / 2 + dx * k, x: ax + dx * m, y: ay + dy * m };
}
function pose(q, p, c, m1, m2, p1, p2) { return [].concat(q, p, c, m1, m2, p1, p2); }      // sete pontos [x, y]; x para a frente dela, y para baixo, cascos em 0
function misturaPose(a, b, u) { return a.map(function (v, i) { return mistura(v, b[i], u); }); }
function passada(u) {                     // o caminho de um casco: apoiado, vai para trás na velocidade do chão; no ar, dobra e avança
  u -= Math.floor(u); if (u < 0.34) return [7 - 14 * u / 0.34, 0]; let v = (u - 0.34) / 0.66; return [-7 + 14 * suave(v) + Math.sin(v * Math.PI) * 1.5, -Math.sin(Math.pow(v, 0.8) * Math.PI) * 6.5];
}
function apoio(y, y0, passo, defasa, base) {      // subindo: cada mão ou casco fica num degrau, espera o corpo passar e salta para o próximo
  let q = -(y - y0) / (2 * passo) + defasa, n = Math.floor(q), f = q - n; return y0 - (n + suave((f - 0.45) / 0.55) - defasa) * 2 * passo + base - y;
}
// troca de movimento sem salto: guarda a diferença entre a pose que havia e a nova, e a desfaz em poucos quadros. h guarda o estado; alvo é a pose deste quadro
function transicao(h, nome, alvo, dura) {
  if (h.nome !== nome) { h.resto = h.pose ? h.pose.map(function (v, i) { return v - alvo[i]; }) : null; h.passou = 0; h.dura = dura || 9; h.nome = nome; }
  h.passou++; let k = Math.max(0, 1 - h.passou / h.dura); k *= k; h.pose = h.resto && k ? alvo.map(function (v, i) { return v + h.resto[i] * k; }) : alvo;
}
function olhar(h, para) { let d = para - (h.vira === undefined ? para : h.vira); h.vira = para - d + Math.sign(d) * Math.min(Math.abs(d), 0.16); }      // vira a cabeça aos poucos, de -1 a 1. Perto de 0, desenhe o rosto de frente: nunca achate o perfil
function quicar(b, quica, vezes) { if (b.vy > 1.3 && (b.batidas || 0) < vezes) { b.batidas = (b.batidas || 0) + 1; b.vy *= -quica; return true; } b.vy = 0; b.batidas = 0; return false; }      // ao bater no chão: true se ainda quica. O som deve acompanhar a força (vy) da batida
