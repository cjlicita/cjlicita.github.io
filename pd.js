/* "Por dentro": mostra o Radar trabalhando com dados públicos reais do PNCP (ponte Supabase, chave só de leitura).
   Sem rede ou sem dados: usa a foto embutida (SNAP) e avisa a data. Nunca mostra cliente. */
(function () {
  'use strict';
  var URL_P = 'https://ushpqjrbxicnmsvobpnl.supabase.co/rest/v1/';
  var KEY = 'sb_publishable_eC3eg6R9GswbMee6IQpe6g_CtTvUfIq';
  var DUR = 7000;
  var SNAP = { // levantamento do Radar em 10/12/2026 (usado só se a consulta falhar)
    uf: [{ uf: 'SP', licitacoes: 33, valor_total: 48932109, cidades: 23 }, { uf: 'RJ', licitacoes: 36, valor_total: 44382025, cidades: 20 },
         { uf: 'MG', licitacoes: 24, valor_total: 21459023, cidades: 19 }, { uf: 'ES', licitacoes: 6, valor_total: 8362747, cidades: 5 }],
    ed: [
      { municipio: 'Teresópolis', uf: 'RJ', orgao: 'MUNICIPIO DE TERESOPOLIS', modalidade: 'Concorrência - Eletrônica', objeto: 'Construção da creche Tipo 2 (FNDE/Proinfância), com projeto executivo', valor_estimado: 4889116, propostas_ate: '2027-01-25T14:00:00+00:00', alertas: [] },
      { municipio: 'Boracéia', uf: 'SP', orgao: 'MUNICIPIO DE BORACEIA', modalidade: 'Concorrência', objeto: 'Obra de infraestrutura urbana: implantação de avenida projetada', valor_estimado: 4307280.92, propostas_ate: '2026-12-22T12:00:00+00:00', alertas: ['prevê visita técnica (facultativa)'] },
      { municipio: 'Ecoporanga', uf: 'ES', orgao: 'MUNICIPIO DE ECOPORANGA', modalidade: 'Concorrência', objeto: 'Urbanização da avenida beira-rio', valor_estimado: 3183492.29, propostas_ate: '2026-12-15T10:00:00+00:00', alertas: ['atestados exigem 40% do quantitativo (conferir acervo)', 'exige patrimônio líquido mínimo de 5% do valor estimado (≈ R$ 159.175)'] },
      { municipio: 'Juiz de Fora', uf: 'MG', orgao: 'EMPRESA BRASILEIRA DE SERVICOS HOSPITALARES - EBSERH', modalidade: 'Pregão - Eletrônico', objeto: 'Recuperação de fachadas', valor_estimado: 2298710.14, propostas_ate: '2026-12-16T12:00:00+00:00', alertas: [] }
    ],
    em: '2026-12-10T15:21:20+00:00'
  };
  var TIPOS = [[/creche/i, 'Construção de creche'], [/\bUBS\b|unidade b[aá]sica de sa[uú]de/i, 'Construção de UBS'],
    [/escola|unidade escolar|sala de aula/i, 'Obra em escola'], [/fachada/i, 'Recuperação de fachadas'],
    [/avenida/i, 'Abertura de avenida'], [/beira.?rio|orla/i, 'Urbanização de orla'], [/quadra/i, 'Quadra coberta'],
    [/pavimenta|asfalt|recapeamento/i, 'Pavimentação'], [/drenagem|galeria pluvial/i, 'Drenagem'],
    [/conten[cç][aã]o|encosta|muro de arrimo/i, 'Contenção de encosta'], [/ponte|viaduto/i, 'Ponte / viaduto'],
    [/habitacion|unidades habitacionais|casas/i, 'Habitação popular'], [/acesso vi[aá]rio|estrada|rodovia/i, 'Acesso viário'],
    [/reforma|amplia[cç][aã]o/i, 'Reforma e ampliação'], [/saneamento|esgoto|abastecimento de [aá]gua/i, 'Saneamento']];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function fisica(o) { for (var i = 0; i < TIPOS.length; i++) if (TIPOS[i][0].test(o)) return true; return false; }
  function tipo(o, org) { if (org && /DESENVOLVIMENTO DA EDUCACAO/i.test(org)) return 'Obras em escolas estaduais'; for (var i = 0; i < TIPOS.length; i++) if (TIPOS[i][0].test(o)) return TIPOS[i][1]; o = String(o || ''); return o.length > 46 ? o.slice(0, 44).replace(/\s\S*$/, '') + '…' : o; }
  function cap(s) { return String(s || '').toLowerCase().replace(/(^|[\s(/-])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }).replace(/\b(De|Da|Do|Das|Dos|E)\b/g, function (m) { return m.toLowerCase(); }); }
  function orgao(e) {
    var o = String(e.orgao || '');
    if (/^MUNIC[IÍ]PIO DE|^PREFEITURA/i.test(o)) return 'Prefeitura de ' + e.municipio;
    if (/DESENVOLVIMENTO DA EDUCACAO/i.test(o)) return 'FDE (Governo de SP)';
    if (/EBSERH|SERVICOS HOSPITALARES/i.test(o)) return 'Ebserh (federal) · ' + e.municipio;
    if (/^ESTADO D|SECRETARIA DE ESTADO|GOVERNO DO ESTADO/i.test(o)) return 'Governo do Estado · ' + e.uf;
    return cap(o).slice(0, 60) + ' · ' + e.municipio;
  }
  function mi(v) { v = +v || 0; return v >= 1e6 ? 'R$ ' + (v / 1e6).toFixed(1).replace('.', ',') + ' mi' : 'R$ ' + Math.round(v / 1e3) + ' mil'; }
  function reais(v) { return 'R$ ' + Math.round(+v || 0).toLocaleString('pt-BR'); }
  function dia(iso) { var d = new Date(iso); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function dias(iso) { return Math.max(0, Math.ceil((new Date(iso) - Date.now()) / 864e5)); }

  function get(path) {
    var c = new AbortController(); var t = setTimeout(function () { c.abort(); }, 12000);
    return fetch(URL_P + path, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY }, signal: c.signal })
      .then(function (r) { clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  function escolher(ed) {
    var bons = ed.filter(function (e) { return dias(e.propostas_ate) >= 3; });
    var fis = bons.filter(function (e) { return fisica(e.objeto); });
    var dest = fis.filter(function (e) { return (e.alertas || []).length && dias(e.propostas_ate) >= 5; })[0] || fis[0] || bons[0] || ed[0];
    var lista = [dest], ufs = {}; ufs[dest.uf] = 1;
    bons.forEach(function (e) { if (lista.length < 4 && !ufs[e.uf]) { ufs[e.uf] = 1; lista.push(e); } });
    bons.forEach(function (e) { if (lista.length < 4 && lista.indexOf(e) < 0) lista.push(e); });
    return { dest: dest, lista: lista };
  }

  function montar(uf, ed, em, aoVivo) {
    var tot = uf.reduce(function (a, u) { return a + u.licitacoes; }, 0);
    var val = uf.reduce(function (a, u) { return a + (+u.valor_total || 0); }, 0);
    var cid = uf.reduce(function (a, u) { return a + u.cidades; }, 0);
    var max = Math.max.apply(null, uf.map(function (u) { return u.licitacoes; }));
    uf.sort(function (a, b) { return b.licitacoes - a.licitacoes; });
    $('#pdTot').innerHTML = tot + '<small>obras abertas</small>';
    $('#pdTotV').textContent = mi(val).replace(' mi', ' milhões') + ' somados em ' + cid + ' cidades de RJ, SP, MG e ES.';
    $('#pdUf').innerHTML = uf.map(function (u) {
      return '<div class="pdu"><b>' + esc(u.uf) + '</b><div class="t"><i data-w="' + Math.round(100 * u.licitacoes / max) + '"></i></div><span>' + u.licitacoes + ' · ' + mi(u.valor_total) + '</span></div>';
    }).join('');

    var esc_ = escolher(ed), d = esc_.dest;
    $('#pdLista').innerHTML = esc_.lista.map(function (e) {
      var n = dias(e.propostas_ate);
      return '<div class="item' + (e === d ? ' dest' : '') + '"><div class="o">' + esc(tipo(e.objeto, e.orgao)) + ' · ' + esc(e.municipio) + '-' + esc(e.uf) + '</div>' +
        '<div class="v">' + mi(e.valor_estimado) + '</div><div class="s">' + esc(orgao(e)) + ' · ' + esc(e.modalidade) + '</div>' +
        '<div class="d' + (n <= 5 ? ' q' : '') + '">até ' + dia(e.propostas_ate) + ' · ' + n + ' dias</div></div>';
    }).join('');

    var n = dias(d.propostas_ate), al = (d.alertas || []);
    $('#pdTit').textContent = tipo(d.objeto, d.orgao) + ' · ' + d.municipio + '-' + d.uf;
    $('#pdOrg').textContent = orgao(d) + ' · ' + d.modalidade;
    $('#pdCampos').innerHTML =
      '<div class="campo"><small>Valor estimado</small><b>' + reais(d.valor_estimado) + '</b></div>' +
      '<div class="campo"><small>Propostas até</small><b>' + dia(d.propostas_ate) + '</b></div>' +
      '<div class="campo"><small>Tempo</small><b>' + n + ' dias</b></div>';
    $('#pdAl').innerHTML = (al.length ? al : ['nenhuma exigência fora do comum encontrada no resumo do edital']).map(function (a) {
      return '<div class="alerta"><i>!</i><span>' + esc(a.charAt(0).toUpperCase() + a.slice(1)) + '</span></div>';
    }).join('');
    var visita = al.some(function (a) { return /visita/i.test(a); });
    var pl = al.filter(function (a) { return /patrim/i.test(a); })[0];
    $('#pdPar').innerHTML = '<b>Leitura rápida:</b> ' +
      (n <= 7 ? 'prazo curto, ' + n + ' dias: só vale se você já tem os atestados à mão. ' : n + ' dias até a proposta: dá tempo de orçar com calma. ') +
      (visita ? 'Tem visita técnica: marque logo, porque a agenda do órgão enche. ' : '') +
      (pl ? 'Confira o seu patrimônio líquido antes de gastar com orçamento.' : 'Próximo passo: conferir se os seus atestados cobrem as parcelas de maior valor.');

    $('#pdV1').textContent = dia(em) + ' · ' + 'Situação no PNCP: aberta (conferido)';
    $('#pdV2').textContent = 'Prazo de proposta: ' + dia(d.propostas_ate) + '. Se o órgão mudar a data, a planilha atualiza e você recebe o aviso.';
    $('#pdFonte').innerHTML = (aoVivo ? 'Dados <b>reais</b>, ao vivo' : 'Dados <b>reais</b>') + ' do PNCP · levantamento do Radar em <b>' + dia(em) + '</b> · valores estimados pelos órgãos';
  }

  // número do topo do site: só o de agora; se a consulta falhar, o da foto com a data dela
  function topo(uf, data) {
    var n = $('#heroTot'), t = $('#heroTotL'); if (!n) return;
    n.textContent = uf.reduce(function (a, u) { return a + u.licitacoes; }, 0);
    if (t && data) t.innerHTML = 'obras com proposta aberta em ' + data + '<br>no PNCP (RJ, SP, MG e ES)';
  }

  function iniciarPalco(raiz) {
    var passos = [].slice.call(raiz.querySelectorAll('.pdpi')), cenas = [].slice.call(raiz.querySelectorAll('.cena'));
    var i = 0, tm = null, auto = true, visivel = false;
    function ir(k) {
      i = (k + passos.length) % passos.length;
      passos.forEach(function (p, j) { p.setAttribute('aria-selected', j === i ? 'true' : 'false'); var b = p.querySelector('.bar'); if (b) { b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; } });
      cenas.forEach(function (c, j) { c.classList.toggle('on', j === i); });
      if (i === 0) setTimeout(function () { [].forEach.call(raiz.querySelectorAll('.pdu .t i'), function (x) { x.style.width = x.getAttribute('data-w') + '%'; }); }, 60);
      clearTimeout(tm); if (auto && visivel) tm = setTimeout(function () { ir(i + 1); }, DUR);
    }
    passos.forEach(function (p, j) {
      p.addEventListener('click', function () { auto = false; raiz.classList.add('pausado'); ir(j); });
      p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.click(); } });
    });
    raiz.style.setProperty('--dur', DUR / 1000 + 's');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visivel = es[0].isIntersecting; if (visivel && auto) ir(i); else clearTimeout(tm); }, { threshold: .35 }).observe(raiz.querySelector('.palco'));
    } else { visivel = true; ir(0); }
    ir(0);
  }

  function zap() {
    var de = (new URLSearchParams(location.search).get('de') || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 20);
    var t = 'Olá! Vi no site como o Radar funciona por dentro e quero ver as obras abertas do meu estado.' + (de ? ' (' + de + ')' : '') + ' [DENTRO]';
    $('#pdZap').href = 'https://wa.me/5524988176659?text=' + encodeURIComponent(t);
  }

  function go() {
    var raiz = document.getElementById('por-dentro'); if (!raiz) return;
    zap();
    montar(SNAP.uf.slice(), SNAP.ed.slice(), SNAP.em, false);
    iniciarPalco(raiz);
    var hoje = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
    Promise.all([
      get('resumo_por_uf?select=uf,licitacoes,valor_total,cidades,levantado_em'),
      get('editais_abertos?select=municipio,uf,orgao,modalidade,objeto,valor_estimado,propostas_ate,alertas,levantado_em&propostas_ate=gte.' + hoje + '&order=valor_estimado.desc&limit=40')
    ]).then(function (r) {
      var uf = r[0], ed = r[1];
      if (!uf.length || !ed.length) throw new Error('sem dados');
      montar(uf, ed, ed[0].levantado_em || uf[0].levantado_em, true); topo(uf, '');
      if (raiz.querySelector('.cena.on') === raiz.querySelector('.cena')) [].forEach.call(raiz.querySelectorAll('.pdu .t i'), function (x) { x.style.width = x.getAttribute('data-w') + '%'; });
    }).catch(function (e) { topo(SNAP.uf, dia(SNAP.em)); if (window.console) console.warn('por dentro: usando a foto de 10/12 (' + e.message + ')'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
