// SONS: receitas discretas de onda quadrada, triangular e ruído. Precisa de um tocador: function tocarSom({ wave, from, to, time, volume }).
// No Asteroids Engine: function tocarSom(s) { palco.playSound(s); }. Chame andarSons() uma vez por quadro.
// VOLUME 3 é o que ficou audível nos testes de Guilherme; com 1, os sons quase somem.
let VOLUME = 3, relogioSons = 0, agenda = [];
function nota(q, som) { som.volume = Math.min(som.wave === "square" ? 0.3 : 0.6, som.volume * VOLUME); agenda.push({ em: relogioSons + q, som: som }); }      // q: daqui a quantos quadros
function bip(q, f, d, v) { nota(q, { wave: "square", from: f, to: f, time: d, volume: v }); }
function andarSons() { relogioSons++; agenda = agenda.filter(function (n) { if (relogioSons < n.em) return true; tocarSom(n.som); return false; }); }
const ESCALA = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175];
const SONS = {
  comeca: function () { bip(0, 330, 0.07, 0.03); bip(7, 494, 0.07, 0.03); bip(14, 659, 0.12, 0.03); },
  casco: function () { nota(0, { wave: "noise", from: 1900, to: 900, time: 0.02, volume: 0.035 }); },
  pulo: function () { nota(0, { wave: "square", from: 210, to: 620, time: 0.16, volume: 0.05 }); nota(0, { wave: "triangle", from: 210, to: 620, time: 0.18, volume: 0.12 }); },
  agarra: function () { bip(0, 247, 0.03, 0.025); bip(4, 330, 0.04, 0.025); },
  corda: function () { nota(0, { wave: "noise", from: 700, to: 1500, time: 0.1, volume: 0.05 }); },
  peca: function (n) { let f = ESCALA[Math.min(n, 12) - 1]; bip(0, f, 0.05, 0.034); bip(4, f * 1.5, 0.08, 0.03); },
  completo: function () { [392, 494, 440, 587, 523, 784].forEach(function (f, i) { bip(8 + i * 8, f, 0.09, 0.032); }); },
  boca: function () { bip(0, 147, 0.04, 0.03); bip(12, 147, 0.04, 0.03); },
  freia: function () { nota(0, { wave: "noise", from: 2400, to: 1200, time: 0.09, volume: 0.05 }); },
  abismo: function () { nota(0, { wave: "triangle", from: 900, to: 110, time: 0.85, volume: 0.09 }); },
  degrauLata: function () { nota(0, { wave: "noise", from: 600, to: 150, time: 0.04, volume: 0.05 }); },
  degrau: function () { bip(0, 165, 0.015, 0.014); },
  lata: function (f) { let k = Math.min(1, f / 6); nota(0, { wave: "noise", from: 500 + k * 500, to: 80, time: 0.05 + k * 0.08, volume: 0.05 + k * 0.13 }); nota(0, { wave: "triangle", from: 150 + k * 60, to: 70, time: 0.09 + k * 0.1, volume: 0.06 + k * 0.12 }); if (k > 0.35) nota(1, { wave: "square", from: 620, to: 540, time: 0.07, volume: 0.012 * k }); },      // f: a força da batida
  baque: function (f) { let k = Math.min(1, f / 5); nota(0, { wave: "noise", from: 380, to: 60, time: 0.12, volume: 0.08 + k * 0.1 }); nota(0, { wave: "square", from: 230 - k * 60, to: 90, time: 0.1, volume: 0.03 }); },
  quebra: function () { nota(0, { wave: "noise", from: 1500, to: 200, time: 0.12, volume: 0.06 }); },
  morre: function () { bip(0, 740, 0.04, 0.034); bip(3, 494, 0.05, 0.034); bip(8, 330, 0.08, 0.03); },
  fim: function () { [294, 247, 220, 147].forEach(function (f, i) { bip(i * 14, f, 0.16, 0.034); }); },
  vitoria: function () { [523, 659, 784, 698, 880, 784, 1047].forEach(function (f, i) { bip(i * 10, f, 0.11, 0.032); }); }
};
