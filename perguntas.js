/* Perguntas: busca por palavra (sem acento), assuntos e link direto de cada resposta (/perguntas/#quanto-custa). */
(function () {
  'use strict';
  var faq = document.getElementById('faq'), q = document.getElementById('pgq'), c = document.getElementById('pgc'), n = document.getElementById('pgn');
  if (!faq || !q) return;
  var det = [].slice.call(faq.querySelectorAll('details')), h = [].slice.call(faq.querySelectorAll('h3')), sel = '';
  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function plano(s) { return norm(s).split(/[^a-z0-9]+/).filter(function (p) { return p.length > 1; }).map(function (p) { return p.length > 4 ? p.replace(/(oes|ao|es|s)$/, '') : p; }); }
  det.forEach(function (d) {
    var x = d.previousElementSibling; while (x && x.tagName !== 'H3') x = x.previousElementSibling;
    d.as = x ? x.textContent : ''; d.t = norm(d.textContent); d.p = d.querySelector('summary'); d.pt = d.p.textContent;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'lk'; b.textContent = 'Copiar o link desta resposta';
    b.addEventListener('click', function () {
      var u = location.origin + location.pathname + '#' + d.id;
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { b.textContent = 'Link copiado'; setTimeout(function () { b.textContent = 'Copiar o link desta resposta'; }, 2500); }, function () { window.prompt('Copie o link:', u); });
    });
    d.lastElementChild.appendChild(b);
  });
  c.innerHTML = '<button type="button" data-a="" aria-pressed="true">Todas<b>' + det.length + '</b></button>' + h.map(function (x) {
    return '<button type="button" data-a="' + x.textContent + '" aria-pressed="false">' + x.textContent + '<b>' + det.filter(function (d) { return d.as === x.textContent; }).length + '</b></button>';
  }).join('');
  var vazio = document.createElement('div'); vazio.className = 'pgv'; vazio.hidden = true;
  vazio.innerHTML = '<p>Nenhuma resposta com essa palavra. Pergunte no WhatsApp: a resposta vem por escrito.</p><a class="b" href="https://wa.me/5524988176659" target="_blank" rel="noopener">Perguntar no WhatsApp</a>';
  faq.insertBefore(vazio, faq.firstChild);
  function marca(d, ps) { // destaca na pergunta o trecho achado
    d.p.textContent = d.pt; if (!ps.length) return; var t = norm(d.pt), html = '', i = 0;
    if (t.length !== d.pt.length) return;
    while (i < t.length) { var p = ps.filter(function (x) { return t.indexOf(x, i) === i; })[0], e = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }; if (p) { html += '<mark>' + e(d.pt.slice(i, i + p.length)) + '</mark>'; i += p.length; } else html += e(d.pt[i++]); }
    d.p.innerHTML = html;
  }
  function aplica() {
    var ps = plano(q.value), k = 0;
    det.forEach(function (d) { var ok = (!sel || d.as === sel) && ps.every(function (p) { return d.t.indexOf(p) >= 0; }); d.hidden = !ok; if (ok) k++; marca(d, ps); });
    h.forEach(function (x) { x.hidden = !det.some(function (d) { return !d.hidden && d.as === x.textContent; }); });
    [].forEach.call(c.children, function (b) { b.setAttribute('aria-pressed', b.dataset.a === sel); });
    vazio.hidden = k > 0; n.textContent = ps.length || sel ? k + (k === 1 ? ' resposta' : ' respostas') : '';
    if (ps.length && k === 1) det.filter(function (d) { return !d.hidden; })[0].open = true;
  }
  q.addEventListener('input', aplica);
  c.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { sel = b.dataset.a; aplica(); } });
  function abre() { var d = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView({ block: 'start' }); } }
  addEventListener('hashchange', abre); abre();
})();
