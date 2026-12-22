/* Origem da visita (?de=instagram, ?de=email...). Fica só neste aparelho, por 30 dias, e vai junto
   quando a pessoa envia o questionário, pede um aviso ou faz um pedido na Loja. */
(function () {
  var d = '';
  try { d = (new URLSearchParams(location.search).get('de') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20); } catch (_) {}
  try {
    if (d) localStorage.setItem('cj_de', JSON.stringify({ d: d, t: Date.now() }));
    else { var s = JSON.parse(localStorage.getItem('cj_de') || 'null'); if (s && Date.now() - s.t < 30 * 864e5) d = s.d; }
  } catch (_) {}
  window.CJ_DE = d;
})();
