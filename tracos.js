/* Desenho de prancha para cada obra: o tipo escolhe o desenho e a faixa de valor escolhe o tamanho.
   CJ_TRACO(tipo, faixa 0 a 6, semente) devolve um SVG 300x80 em linha, sem imagem externa. Usado na Loja e na página inicial. */
(function (g) {
  'use strict';
  var CH = 62, LARG = [104, 124, 146, 170, 194, 220, 246];
  function n(v) { return Math.round(v * 10) / 10; }
  function P(d, c) { return '<path d="' + d + '"' + (c ? ' class="' + c + '"' : '') + '/>'; }
  function L(x1, y1, x2, y2, c) { return P('M' + n(x1) + ' ' + n(y1) + 'L' + n(x2) + ' ' + n(y2), c); }
  function R(x, y, w, h, c) { return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '"' + (c ? ' class="' + c + '"' : '') + '/>'; }
  function C(x, y, r, c) { return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '"' + (c ? ' class="' + c + '"' : '') + '/>'; }
  function rep(q, f) { var s = '', i; for (i = 0; i < q; i++) s += f(i); return s; }
  function sorteio(t) { var h = 2166136261, i; t = String(t || 'x'); for (i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; }; }
  function hachura(x, y, w, h, passo, c) { var s = '', i; for (i = passo; i < w + h; i += passo) { var x1 = x + Math.min(i, w), y1 = y + Math.max(0, i - w), x2 = x + Math.max(0, i - h), y2 = y + Math.min(i, h); s += 'M' + n(x1) + ' ' + n(y1) + 'L' + n(x2) + ' ' + n(y2); } return P(s, c || 'f'); }
  function arvore(x, h) { return L(x, CH, x, CH - h * .5) + C(x, CH - h * .68, h * .32) + P('M' + n(x - h * .14) + ' ' + n(CH - h * .62) + 'q' + n(h * .14) + ' ' + n(h * .16) + ' ' + n(h * .28) + ' 0', 'f'); }
  function poste(x, h, lado) { return P('M' + n(x) + ' ' + CH + 'V' + n(CH - h) + 'q0 -4 ' + (4 * lado) + ' -4h' + (9 * lado)) + P('M' + n(x + 9 * lado) + ' ' + n(CH - h - 4) + 'h' + (7 * lado), 'g') + P('M' + n(x + 9 * lado) + ' ' + n(CH - h - 2) + 'l' + (-6 * lado) + ' 14M' + n(x + 16 * lado) + ' ' + n(CH - h - 2) + 'l' + (6 * lado) + ' 14', 't'); }

  var D = {
    quadra: function (x, w) {
      var m = x + w / 2, s = P('M' + n(x) + ' ' + CH + 'V34Q' + n(m) + ' 4 ' + n(x + w) + ' 34V' + CH) + P('M' + n(x) + ' 39Q' + n(m) + ' 9 ' + n(x + w) + ' 39', 'f');
      s += rep(Math.round(w / 15), function (i) { var t = (i + .5) / Math.round(w / 15), px = x + t * w, y = (1 - t) * (1 - t) * 34 + 2 * t * (1 - t) * 4 + t * t * 34; return L(px - 3, y, px + 3, y + 5, 'f'); });
      return s + P('M' + n(x + 14) + ' ' + CH + 'v-13h20v13M' + n(x + 14) + ' ' + (CH - 13) + 'l5 5h20l-5 -5M' + n(x + 39) + ' ' + (CH - 8) + 'V' + CH, 'g') + P('M' + n(x + w - 12) + ' ' + CH + 'v-20h-8m0 -5v9M' + n(x + w - 20) + ' ' + (CH - 18) + 'h-7l1.500 5h4', 'g') + L(m, CH, m, 24, 'x');
    },
    praca: function (x, w, f, z) {
      var q = 2 + Math.floor(f / 2), s = rep(q, function (i) { return arvore(x + 12 + i * (w - 24) / Math.max(1, q - 1), 32 + z() * 14); });
      var m = x + w / 2; if (q % 2) m += (w - 24) / Math.max(1, q - 1) / 2;
      return s + P('M' + n(m - 12) + ' ' + CH + 'v-7h24v7M' + n(m - 13) + ' ' + (CH - 7) + 'h26M' + n(m - 12) + ' ' + (CH - 7) + 'v-7h24v7M' + n(m - 12) + ' ' + (CH - 11) + 'h24', 'g') + poste(x + w + 13, 36, 1);
    },
    escola: function (x, w, f) {
      var a = f > 3 ? 38 : 24, y = CH - a, q = Math.max(3, Math.round(w / 24)), s = R(x, y, w, a) + R(x - 4, y - 4, w + 8, 4) + (a > 30 ? L(x, y + 19, x + w, y + 19, 'f') : '');
      var meio = Math.floor(q / 2), p = w / q;
      s += rep(q, function (i) { var px = x + i * p; return (i === meio ? P('M' + n(px + p / 2 - 6) + ' ' + CH + 'v-14h12v14M' + n(px + p / 2) + ' ' + CH + 'v-14', 'g') : R(px + p * .2, CH - 15, p * .6, 8) + L(px + p / 2, CH - 15, px + p / 2, CH - 7, 'f')) + (a > 30 ? R(px + p * .2, y + 6, p * .6, 8) + L(px + p / 2, y + 6, px + p / 2, y + 14, 'f') : ''); });
      return s + P('M' + n(x + w + 14) + ' ' + CH + 'V14h13l-3 4 3 4h-13', 'g');
    },
    saude: function (x, w, f) {
      var a = f > 3 ? 38 : 26, y = CH - a, m = x + w * .3, s = R(x, y, w, a) + R(x - 3, y - 4, w + 6, 4), i, px;
      s += P('M' + n(m - 13) + ' ' + CH + 'v-15h26v15M' + n(m) + ' ' + CH + 'v-15M' + n(m - 19) + ' ' + (CH - 15) + 'h38') + P('M' + n(m - 3) + ' ' + n(y - 16) + 'h6v-0M' + n(m - 2.5) + ' ' + n(y - 19) + 'h5v4.500h4.500v5h-4.500v4.500h-5v-4.500h-4.500v-5h4.500z', 'g');
      for (px = m + 28; px < x + w - 10; px += 20) for (i = 0; i < (a > 30 ? 2 : 1); i++) s += R(px, CH - 16 - i * 17, 12, 8) + L(px + 6, CH - 16 - i * 17, px + 6, CH - 8 - i * 17, 'f');
      return s;
    },
    casas: function (x, w) {
      var q = Math.max(2, Math.round(w / 38)), p = w / q;
      return rep(q, function (i) { var a = x + i * p + 2, b = p - 6, t = CH - 20; return R(a, t, b, 20) + P('M' + n(a - 3) + ' ' + t + 'L' + n(a + b / 2) + ' ' + (t - 13) + 'L' + n(a + b + 3) + ' ' + t) + P('M' + n(a + 5) + ' ' + CH + 'v-12h7v12', 'g') + R(a + b - 12, t + 6, 7, 7) + (i % 2 ? '' : P('M' + n(a + b - 8) + ' ' + (t - 5) + 'v-7h4v10', 'f')); });
    },
    predio: function (x, w, f) {
      var and = 2 + Math.min(3, Math.floor(f / 1.6)), a = and * 11 + 4, y = CH - a, c = Math.max(3, Math.round(w * .62 / 18)), lp = w * .62, s = R(x, y, lp, a) + R(x - 3, y - 3, lp + 6, 3) + R(x + lp, CH - 18, w - lp, 18) + R(x + lp, CH - 21, w - lp + 3, 3);
      s += rep(and, function (j) { return rep(c, function (i) { return j === and - 1 && i === 0 ? P('M' + n(x + 5) + ' ' + CH + 'v-10h9v10', 'g') : R(x + 5 + i * (lp - 4) / c, y + 5 + j * 11, (lp - 4) / c - 7, 5); }); });
      return s + rep(Math.max(1, Math.floor((w - lp) / 18)), function (i) { return R(x + lp + 6 + i * 18, CH - 13, 11, 7) + L(x + lp + 11.5 + i * 18, CH - 13, x + lp + 11.5 + i * 18, CH - 6, 'f'); });
    },
    galpao: function (x, w) {
      var q = Math.max(2, Math.round(w / 52)), p = w / q, s = rep(q, function (i) { var a = x + i * p; return P('M' + n(a) + ' 36L' + n(a + p / 2) + ' 22L' + n(a + p) + ' 36') + P('M' + n(a + p / 4) + ' 29V36M' + n(a + p / 2) + ' 22V36M' + n(a + p * .75) + ' 29V36M' + n(a + p / 4) + ' 36L' + n(a + p / 2) + ' 29L' + n(a + p * .75) + ' 36', 'f') + L(a, 36, a, CH) + (i % 2 ? R(a + 10, 45, p - 20, 7) : P('M' + n(a + 8) + ' ' + CH + 'V43h' + n(p - 16) + 'V' + CH + 'M' + n(a + 8) + ' 48h' + n(p - 16) + 'M' + n(a + 8) + ' 53h' + n(p - 16) + 'M' + n(a + 8) + ' 58h' + n(p - 16), 'g')); });
      return s + L(x + w, 36, x + w, CH) + L(x, 36, x + w, 36);
    },
    ponte: function (x, w, f) {
      var q = 2 + Math.floor(f / 2), y = 32, p = w / q, s = R(x - 12, y, w + 24, 6) + P('M' + n(x - 12) + ' ' + (y - 8) + 'h' + n(w + 24), 'f') + rep(Math.round((w + 24) / 10), function (i) { return L(x - 8 + i * 10, y - 8, x - 8 + i * 10, y, 'f'); });
      s += rep(q - 1, function (i) { var a = x + (i + 1) * p; return P('M' + n(a - 4) + ' ' + (y + 6) + 'v22M' + n(a + 4) + ' ' + (y + 6) + 'v22M' + n(a - 8) + ' ' + (y + 28) + 'h16v5h-16z'); });
      s += P('M' + n(x - 40) + ' ' + y + 'h28v6l-2 0L' + n(x + 6) + ' 65M' + n(x + w + 40) + ' ' + y + 'h-28v6l2 0L' + n(x + w - 6) + ' 65') + hachura(x - 40, y + 1, 24, 14, 6) + hachura(x + w + 16, y + 1, 24, 14, 6);
      return s + P(rep(Math.floor((w - 20) / 22), function (i) { return 'M' + n(x + 14 + i * 22) + ' 56q4 -3 8 0t8 0'; }), 'g');
    },
    muro: function (x, w) {
      var m = x + w * .56, s = P('M' + n(m) + ' ' + CH + 'L' + n(m - 5) + ' 16h-9V' + CH + 'z') + P('M' + n(m - 26) + ' ' + CH + 'h40v6h-40z') + P('M' + n(m - 14) + ' 18H' + n(x + 6) + 'L' + n(x - 20) + ' 12');
      s += hachura(x + 4, 19, m - 14 - x - 4, 40, 9) + rep(3, function (i) { var y = 25 + i * 12; return L(m - 4 + i * 1.4, y, m - 52 + i * 5, y + 9, 'g') + P('M' + n(m - 60 + i * 5) + ' ' + n(y + 7) + 'l10 -1.800 1 5.500 -10 1.800z', 'g'); });
      return s + P('M' + n(m + 26) + ' 16v46M' + n(m + 23) + ' 19l6 -6M' + n(m + 23) + ' 65l6 -6', 'o') + arvore(m + 52, 28);
    },
    via: function (x, w, f, z) {
      var e = x + w, y = 44, s = P('M' + n(x) + ' ' + y + 'H' + n(e) + 'M' + n(x) + ' ' + (y + 5) + 'H' + n(e)) + P('M' + n(x) + ' ' + (y + 11) + 'H' + n(e) + 'M' + n(x) + ' ' + (y + 19) + 'H' + n(e), 'f') + R(x, y, w, 5, 'a');
      s += hachura(x, y + 5, w, 6, 5) + rep(Math.round(w / 9), function (i) { return C(x + 4 + i * 9 + z() * 3, y + 15 + z() * 2 - 1, 1.1 + z(), 'f'); });
      s += P('M' + n(x) + ' ' + (y + 19) + 'V' + (y - 4) + 'h-7v23M' + n(x - 7) + ' ' + (y - 4) + 'h-22v5h22M' + n(e) + ' ' + (y + 19) + 'V' + (y - 4) + 'h7v23M' + n(e + 7) + ' ' + (y - 4) + 'h22v5h-22');
      var c = x + w * (.3 + z() * .3); /* rolo compactador */
      return s + C(c, y - 9, 9, 'g') + C(c, y - 9, 2, 'g') + C(c + 32, y - 7, 7, 'g') + P('M' + n(c) + ' ' + (y - 9) + 'h8l3 -7h22v9M' + n(c + 14) + ' ' + (y - 16) + 'v-12h15v12M' + n(c + 12) + ' ' + (y - 28) + 'h20', 'g');
    },
    bloco: function (x, w) {
      var s = '', i, j, h = 9, l = w / Math.max(5, Math.round(w / 20)); for (j = 0; j < 4; j++) for (i = 0; i * l < w - 1; i++) { var a = x + i * l + (j % 2 ? l / 2 : 0), b = Math.min(l, x + w - a); if (b > 3) s += R(a, 20 + j * h, b, h, (i * 3 + j * 5) % 7 === 0 ? 'a' : ''); if (!i && j % 2) s += R(x, 20 + j * h, l / 2, h); }
      return s + R(x - 5, 14, w + 10, 6) + R(x - 5, 56, w + 10, 6) + P(rep(Math.floor((w + 10) / 24), function (i) { return 'M' + n(x + 14 + i * 24) + ' 14v6M' + n(x + 14 + i * 24) + ' 56v6'; }), 'f');
    },
    tubo: function (x, w) {
      var m = x + w * .3, s = P('M' + n(x - 24) + ' 22H' + n(m - 26) + 'L' + n(m - 17) + ' ' + CH + 'h34L' + n(m + 26) + ' 22H' + n(x + w + 24)) + C(m, 47, 13) + C(m, 47, 10, 'g') + hachura(x - 24, 23, m - 26 - x + 24, 12, 7) + P('M' + n(m - 15) + ' ' + CH + 'q15 -5 30 0', 'f');
      s += P('M' + n(m + 34) + ' 37H' + n(x + w - 14) + 'M' + n(m + 34) + ' 57H' + n(x + w - 14), 'x') + L(m + 34, 47, x + w - 14, 47, 'o') + P('M' + n(x + w - 14) + ' 22v40h20v-40M' + n(x + w - 9) + ' 22v-3h10v3M' + n(x + w - 9) + ' 30h5M' + n(x + w - 9) + ' 38h5M' + n(x + w - 9) + ' 46h5');
      return s + P('M' + n(m) + ' 4v24M' + n(m - 4) + ' 23l4 6 4 -6', 'g');
    },
    agua: function (x, w, f) {
      var m = x + w * .32, r = 15 + f, s = P('M' + n(m - r) + ' 12h' + n(2 * r) + 'v18h-' + n(2 * r) + 'zM' + n(m - r) + ' 12q' + n(r) + ' -9 ' + n(2 * r) + ' 0') + P('M' + n(m - r + 4) + ' 30L' + n(m - r - 1) + ' ' + CH + 'M' + n(m + r - 4) + ' 30L' + n(m + r + 1) + ' ' + CH) + P('M' + n(m - r + 3) + ' 40H' + n(m + r - 3) + 'M' + n(m - r + 1) + ' 51H' + n(m + r - 1) + 'M' + n(m - r + 3) + ' 40L' + n(m + r - 1) + ' 51M' + n(m + r - 3) + ' 40L' + n(m - r + 1) + ' 51', 'f');
      s += P('M' + n(m - r + 3) + ' 21q' + n(r / 3) + ' -3 ' + n(r * .62) + ' 0t' + n(r * .62) + ' 0t' + n(r * .62) + ' 0', 'g') + P('M' + n(m) + ' 30V54H' + n(x + w - 40), 'g') + P('M' + n(m + 3) + ' 30V51H' + n(x + w - 40), 'g');
      return s + R(x + w - 40, 38, 40, 24) + P('M' + n(x + w - 44) + ' 38h48L' + n(x + w - 20) + ' 27z') + C(x + w - 27, 51, 5, 'g') + P('M' + n(x + w - 14) + ' ' + CH + 'v-14h8v14');
    },
    luz: function (x, w) {
      var q = Math.max(3, Math.round(w / 42)), p = w / (q - 1);
      return rep(q, function (i) { return poste(x + i * p, 40, i < q / 2 ? 1 : -1); }) + P(rep(q - 1, function (i) { return 'M' + n(x + i * p) + ' 24q' + n(p / 2) + ' 9 ' + n(p) + ' 0'; }), 'f');
    },
    grua: function (x, w) {
      var t = x + w * .28, s = P('M' + n(t - 4) + ' ' + CH + 'V12M' + n(t + 4) + ' ' + CH + 'V12M' + n(t - 8) + ' ' + CH + 'h16') + P(rep(6, function (i) { return 'M' + n(t - 4) + ' ' + (12 + i * 8.4).toFixed(1) + 'l8 8.400'; }), 'f') + P('M' + n(t - 28) + ' 12H' + n(x + w) + 'M' + n(t) + ' 3L' + n(t - 28) + ' 12M' + n(t) + ' 3L' + n(x + w) + ' 12M' + n(t) + ' 3v9') + R(t - 28, 12, 11, 8, 'a');
      var a = x + w * .5, l = w * .5; return s + P('M' + n(x + w * .74) + ' 12v13m-5 0h10v5h-10z', 'g') + R(a, 50, l, 12) + R(a, 38, l * .72, 12) + P(rep(Math.max(2, Math.floor(l / 16)), function (i) { return 'M' + n(a + 8 + i * 16) + ' 50v12' + (8 + i * 16 < l * .72 ? 'M' + n(a + 8 + i * 16) + ' 38v12m0 -12v-6' : ''); }), 'f');
    },
    projeto: function (x, w) {
      var a = x + w * .1, l = w * .62, s = R(a, 12, l, 50) + R(a + 4, 16, l - 8, 42, 'f') + P('M' + n(a + 14) + ' 24h' + n(l * .5) + 'v24h-' + n(l * .5) + 'zM' + n(a + 14 + l * .28) + ' 24v10m0 6v8M' + n(a + 14) + ' 38h' + n(l * .28)) + P('M' + n(a + 14 + l * .28) + ' 40a6 6 0 0 1 6 -6', 'g') + R(a + l - 26, 46, 22, 12, 'a') + P('M' + n(a + l - 26) + ' 50h22M' + n(a + l - 26) + ' 54h22', 'f');
      return s + P('M' + n(a + l + 14) + ' 60l34 0L' + n(a + l + 14) + ' 22zM' + n(a + l + 20) + ' 54h12l-12 -14z') + P('M' + n(a + l + 58) + ' 58l-22 -40l4 -2 22 40v5z', 'g');
    }
  };

  var CSS = '<style>.tcj{display:block;width:100%;height:auto;overflow:visible}.tcj path,.tcj rect,.tcj circle{fill:none;stroke:#14213D;stroke-width:1.35;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}' +
    '.tcj .f{stroke:rgba(20,33,61,.32);stroke-width:.9}.tcj .g{stroke:#96690F;stroke-width:1.35}.tcj .o{stroke:#B98A2B;stroke-width:.9}.tcj .t{stroke:rgba(185,138,43,.45);stroke-width:.9;stroke-dasharray:2 3}.tcj .x{stroke:rgba(20,33,61,.4);stroke-width:.9;stroke-dasharray:5 3 1 3}.tcj .a{fill:rgba(224,179,84,.42)}' +
    '.tcj.claro path,.tcj.claro rect,.tcj.claro circle{stroke:#F4F1EA}.tcj.claro .f,.tcj.claro .x{stroke:rgba(244,241,234,.35)}.tcj.claro .g{stroke:#E0B354}.tcj.claro .o{stroke:#E0B354}</style>';
  var posto = false;
  g.CJ_TRACO = function (tipo, faixa, semente, op) {
    op = op || {};
    if (!posto && g.document) { g.document.head.insertAdjacentHTML('beforeend', CSS); posto = true; }
    var k = D[tipo] ? tipo : 'grua', f = Math.max(0, Math.min(6, +faixa || 0)), z = sorteio(semente), w = LARG[f], x = 150 - w / 2;
    var chao = k === 'tubo' || k === 'bloco' || k === 'via' || k === 'projeto' ? '' : L(op.mini ? x - 14 : 8, CH, op.mini ? x + w + 14 : 292, CH, k === 'ponte' ? 'f' : '');
    /* cota da largura: linha fina com os traços inclinados de projeto */
    var cota = op.mini ? '' : P('M' + n(x) + ' 74H' + n(x + w) + 'M' + n(x - 3) + ' 77l6 -6M' + n(x + w - 3) + ' 77l6 -6', 'o');
    return '<svg class="tcj' + (op.claro ? ' claro' : '') + '" viewBox="' + (op.mini ? n(x - 18) + ' 0 ' + n(w + 36) + ' 68' : '0 0 300 80') + '" aria-hidden="true" focusable="false">' + chao + D[k](x, w, f, z) + cota + '</svg>';
  };
  g.CJ_TRACO.tipos = Object.keys(D);
})(typeof window !== 'undefined' ? window : globalThis);
