/* Página inicial: "Abertas agora" com as obras reais da Loja (obras.js) e os desenhos. 30/12/2026.
   Se a lista não vier, ficam os quatro atalhos por estado, que já estão no HTML. */
(function () {
  'use strict';
  const C = window.CJ_OBRAS, $ = i => document.getElementById(i), lista = $('abL'), abas = $('abT');
  if (window.CJ_TRACO) { $('prD').innerHTML = window.CJ_TRACO('via', 2, 'parecer'); $('djD').innerHTML = window.CJ_TRACO('quadra', 2, 'loja', { mini: true }); }
  if (!C || !lista) return;
  const POR = () => innerWidth <= 640 ? 6 : 8;
  let itens = [], uf = '';

  const seta = '<b aria-hidden="true">→</b>';
  const cartao = o => C.ficha(o, `<a class="fb" href="/loja/?obra=${encodeURIComponent(o.t)}" aria-label="Pedir o parecer: ${C.esc(o.d)}, ${C.esc(o.m)}, ${o.uf}"><span>Pedir o parecer</span>${seta}</a>`);
  function mostra() {
    let l = C.recomenda(itens.filter(o => !uf || o.uf === uf));
    if (!uf) { // todos os estados: um de cada por vez, para o Brasil do visitante aparecer logo
      const g = C.UFS.map(u => l.filter(o => o.uf === u)); l = [];
      for (let i = 0; i < 10; i++) g.forEach(v => { if (v[i]) l.push(v[i]); });
    }
    lista.innerHTML = l.slice(0, POR()).map(cartao).join(''); lista.scrollLeft = 0;
    const n = itens.filter(o => !uf || o.uf === uf).length;
    $('abV').textContent = 'Ver ' + (n > 1 ? 'as ' + n + ' obras' : 'a obra') + (uf ? ' ' + { RJ: 'do', SP: 'de', MG: 'de', ES: 'do' }[uf] + ' ' + C.NOME[uf] : '') + ' na Loja';
    $('abV').href = '/loja/' + (uf ? '?uf=' + uf : '') + '#obras';
    [...abas.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.uf === uf));
  }
  lista.innerHTML = Array(POR()).fill('<li class="fi esp" aria-hidden="true"></li>').join(''); lista.hidden = false; $('abU').hidden = true;
  C.vitrine().then(v => {
    itens = v.itens; if (!itens.length) throw new Error('lista vazia');
    abas.innerHTML = '<button type="button" data-uf="">Todas<b>' + itens.length + '</b></button>' + C.UFS.filter(u => itens.some(o => o.uf === u)).map(u => `<button type="button" data-uf="${u}" aria-label="${C.NOME[u]}, ${itens.filter(o => o.uf === u).length} obras">${u}<b>${itens.filter(o => o.uf === u).length}</b></button>`).join('');
    abas.hidden = false; if (v.em) $('abF').textContent = 'Conferido no PNCP ' + C.quando(v) + '.';
    mostra();
  }).catch(e => { console.warn('abertas agora: ficam os atalhos por estado', e); lista.hidden = true; $('abU').hidden = false; });
  abas.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { uf = b.dataset.uf; mostra(); } });
})();
