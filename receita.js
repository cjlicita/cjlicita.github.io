/* Dados públicos da Receita por CNPJ: tenta a BrasilAPI e, se ela recusar (limite de consultas) ou cair, usa a Minha Receita.
   As duas devolvem os mesmos campos. Só repassa 404 quando a segunda fonte também não acha o CNPJ. Nada é gravado. */
window.CJ_RECEITA = function (d) {
  function pega(url) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 9000);
    return fetch(url, { signal: c.signal }).then(function (r) {
      if (!r.ok) { var e = new Error('HTTP ' + r.status); e.st = r.status; throw e; }
      return r.json();
    }).finally(function () { clearTimeout(t); });
  }
  return pega('https://brasilapi.com.br/api/cnpj/v1/' + d).catch(function (e) {
    console.warn('receita: usando a segunda fonte', e.message);
    return pega('https://minhareceita.org/' + d);
  });
};
