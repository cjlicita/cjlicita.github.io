/* Consulta do topo: CNPJ -> quantas obras abertas agora cabem na empresa.
   Empresa: BrasilAPI (dados públicos da Receita). Obras: catálogo público da Loja (PNCP). Nada é gravado aqui. */
(function () {
  'use strict';
  var API = 'https://kgpbbvfvwhvlzahkxmqm.supabase.co/functions/v1/loja/catalogo', COBRE = { RJ: 'no Rio de Janeiro', SP: 'em São Paulo', MG: 'em Minas Gerais', ES: 'no Espírito Santo' };
  var $ = function (i) { return document.getElementById(i); }, f = $('cq'), inp = $('cqCnpj'), res = $('cqRes'), bt = $('cqBt');
  if (!f) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function reais(n) { return 'R$ ' + Math.round(n).toLocaleString('pt-BR'); }
  function curto(n) { return n >= 1e6 ? 'R$ ' + (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + (n >= 2e6 ? ' milhões' : ' milhão') : n >= 1e3 ? 'R$ ' + Math.round(n / 1e3) + ' mil' : reais(n); }
  function valido(d) {
    if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
    function dv(n) { var s = 0, p = n - 7; for (var i = 0; i < n; i++) { s += +d[i] * p--; if (p < 2) p = 9; } s = s % 11; return s < 2 ? 0 : 11 - s; }
    return dv(12) === +d[12] && dv(13) === +d[13];
  }
  function pega(url) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 15000);
    return fetch(url, { signal: c.signal }).then(function (r) { clearTimeout(t); if (!r.ok) { var e = new Error('HTTP ' + r.status); e.st = r.status; throw e; } return r.json(); });
  }
  function mostra(h, erro) { res.hidden = false; res.className = 'res' + (erro ? ' er' : ''); res.innerHTML = h; }
  inp.addEventListener('input', function () {
    var m = this.value.replace(/\D/g, '').slice(0, 14).match(/^(\d{0,2})(\d{0,3})(\d{0,3})(\d{0,4})(\d{0,2})$/);
    this.value = m[1] + (m[2] ? '.' + m[2] : '') + (m[3] ? '.' + m[3] : '') + (m[4] ? '/' + m[4] : '') + (m[5] ? '-' + m[5] : '');
  });
  function botoes(uf) {
    return '<div class="ac"><a class="b" href="#f" id="cqIr">Receber o teste do Radar</a>' + (uf ? '<a class="b2" href="/loja/?uf=' + uf + '">Ver na Loja</a>' : '') + '</div>';
  }
  function ligaIr(d, j) { var a = $('cqIr'); if (a) a.addEventListener('click', function () { if (window.CJ_PREENCHE) window.CJ_PREENCHE(d, j); }); }
  f.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var d = inp.value.replace(/\D/g, '');
    if (!valido(d)) { mostra('Confira o CNPJ: são 14 números.', true); inp.focus(); return; }
    bt.disabled = true; bt.textContent = 'Buscando…';
    pega('https://brasilapi.com.br/api/cnpj/v1/' + d).then(function (j) {
      var uf = j.uf, cap = +j.capital_social || 0, teto = cap * 10;
      var cn = [j.cnae_fiscal].concat((j.cnaes_secundarios || []).map(function (c) { return c.codigo; })).filter(Boolean).map(function (c) { return String(c).padStart(7, '0').slice(0, 2); });
      var obra = cn.some(function (c) { return ['41', '42', '43', '71'].indexOf(c) >= 0; }), ativa = /ATIVA/i.test(j.descricao_situacao_cadastral || 'ATIVA') && !/INATIVA/i.test(j.descricao_situacao_cadastral || '');
      var e = '<div class="e"><b>' + esc(j.razao_social || 'Empresa') + '</b><br>' + esc([j.municipio, uf].filter(Boolean).join('/')) + (cap ? ' · capital social ' + reais(cap) : '') + '</div>';
      var obs = (obra ? '' : ' Nenhuma atividade de obra ou engenharia aparece neste CNPJ; o edital pode exigir.') + (ativa ? '' : ' Situação cadastral na Receita: ' + esc(j.descricao_situacao_cadastral) + '.');
      if (!COBRE[uf]) {
        mostra(e + '<p style="margin-top:10px">Hoje o Radar cobre RJ, SP, MG e ES. A sua sede fica fora desses estados: se você disputa obra em algum deles, ou quer que a gente abra o seu, conte no questionário.' + obs + '</p>' + botoes('')); ligaIr(d, j); return;
      }
      return Promise.all([pega(API + '?uf=' + uf), cap ? pega(API + '?uf=' + uf + '&vmax=' + teto) : null]).then(function (r) {
        var todas = r[0].total, cabe = r[1] && teto >= 1e5 ? r[1].total : 0,  // capital simbólico (R$ 1 mil) não serve de régua
          n = cabe || todas, tudo = cabe === todas;
        var frase = cabe && !tudo ? 'obra' + (cabe > 1 ? 's abertas' : ' aberta') + ' ' + COBRE[uf] + ' com valor até ' + curto(teto) + ', das ' + todas + ' do estado' : 'obras com proposta aberta ' + COBRE[uf] + ' agora';
        var por = tudo ? 'Pelo capital social, todas ficam dentro dos 10% do valor que muitos editais pedem (Lei 14.133, art. 69, § 4º).'
          : cabe ? 'Muitos editais pedem capital ou patrimônio líquido de até 10% do valor da obra (Lei 14.133, art. 69, § 4º). Com o seu capital, isso dá cerca de ' + curto(teto) + '. O patrimônio do balanço também vale e pode subir esse teto.'
          : cap ? 'O capital social sozinho fica abaixo dos 10% que muitos editais pedem (Lei 14.133, art. 69, § 4º). O patrimônio líquido do balanço também vale: informe no questionário.' : 'Muitos editais pedem capital ou patrimônio líquido de até 10% do valor da obra. Informe o seu no questionário para filtrar.';
        mostra(e + '<div class="n"><b>' + n + '</b><span>' + frase + '</span></div><p>' + por + obs + ' Atestados e região a gente confere no teste.</p>' + botoes(uf)); ligaIr(d, j);
      });
    }).catch(function (er) {
      console.warn('consulta', er);
      mostra(er.st === 404 ? 'Não achamos esse CNPJ na Receita. Confira os números.' : 'Não conseguimos consultar agora. Tente de novo em instantes ou responda o questionário.', true);
    }).finally(function () { bt.disabled = false; bt.textContent = 'Ver agora'; });
  });
})();
