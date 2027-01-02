/* "Por dentro": o Radar trabalhando, com dados públicos do PNCP (obras.js, rota /vitrine: totais por estado e uma obra de demonstração por estado).
   Sem rede ou sem dados: usa a foto embutida (SNAP), com a data dela na tela. Nunca mostra cliente. */
(function () {
  'use strict';
  const C = window.CJ_OBRAS, raiz = document.getElementById('por-dentro'); if (!C || !raiz) return;
  const DUR = 8000, $ = i => document.getElementById(i), { esc, pl, grande, sp, dm } = C;
  const SNAP = { // levantamento de 30/12/2026
    em: '2026-12-30T09:30:00Z', estados: { RJ: { total: 43, soma: 698135111, cidades: 17 }, SP: { total: 205, soma: 1511611386, cidades: 111 }, MG: { total: 204, soma: 1932706668, cidades: 127 }, ES: { total: 30, soma: 635229370, cidades: 19 } },
    amostra: [
      { m: 'Resende', uf: 'RJ', d: 'Reforma de praça', org: 'MUNICIPIO DE RESENDE', mod: 'Pregão - Eletrônico', v: 1454699.49, fecha: '2027-01-19T15:00:00Z', al: ['visita técnica obrigatória (confirmar data)', 'exige patrimônio líquido mínimo de 10% do valor estimado (≈ R$ 145.470)', 'garantia de proposta de 1%'] },
      { m: 'São Paulo', uf: 'SP', d: 'Iluminação', org: 'SECRETARIA MUNICIPAL DE ESPORTES E LAZER', mod: 'Concorrência - Eletrônica', v: 1499982.52, fecha: '2027-02-05T13:30:00Z', al: ['prevê visita técnica (facultativa)'] },
      { m: 'Iapu', uf: 'MG', d: 'Construção de centro de assistência social', org: 'MUNICIPIO DE IAPU', mod: 'Concorrência - Eletrônica', v: 1148974.84, fecha: '2027-01-13T15:59:00Z', al: [] },
      { m: 'Santa Leopoldina', uf: 'ES', d: 'Pavimentação de vias', org: 'MUNICIPIO DE SANTA LEOPOLDINA', mod: 'Concorrência - Eletrônica', v: 1282180.2, fecha: '2027-01-14T12:00:00Z', al: [] }]
  };
  const cap = s => String(s || '').toLowerCase().replace(/[_\s]+/g, ' ').replace(/(^|[\s(/-])(\S)/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(De|Da|Do|Das|Dos|E)\b/g, m => m.toLowerCase()).trim();
  function orgao(e) {
    if (/^(FUNDO )?MUNIC[IÍ]P|^PREFEITURA/i.test(e.org)) return 'Prefeitura de ' + e.m;
    if (/^ESTADO D|SECRETARIA DE ESTADO|GOVERNO DO ESTADO/i.test(e.org)) return 'Governo do Estado, ' + e.uf;
    return cap(e.org).replace(/ - \w+$|( Seme)$/, '').slice(0, 60);
  }
  const mil = v => v >= 1e6 ? 'R$ ' + (v / 1e6).toFixed(1).replace('.', ',') + ' mi' : 'R$ ' + Math.round(v / 1e3) + ' mil';
  const modo = m => String(m).split(' - ')[0].toLowerCase() + (/eletr/i.test(m) ? ' eletrônic' + (/^preg/i.test(m) ? 'o' : 'a') : /presenc/i.test(m) ? ' presencial' : '');

  function montar(est, am, em, agora) {
    const u = Object.keys(est).filter(k => est[k].total).sort((a, b) => est[b].total - est[a].total), soma = k => u.reduce((a, x) => a + (+est[x][k] || 0), 0), mx = Math.max(...u.map(x => est[x].total));
    const val = soma('soma'), dias = e => Math.max(0, Math.ceil((Date.parse(e.fecha) - agora) / C.DIA)), ate = e => dm(sp(Date.parse(e.fecha)));
    $('heroTot').textContent = soma('total');
    $('pdTot').innerHTML = soma('total') + '<small>obras abertas</small>';
    $('pdTotV').textContent = (val >= 1e9 ? 'R$ ' + (val / 1e9).toFixed(1).replace('.', ',') + ' bilhões' : 'R$ ' + Math.round(val / 1e6) + ' milhões') + ' somados, em ' + soma('cidades') + ' cidades.';
    $('pdUf').innerHTML = u.map(x => `<div class="pdu"><b>${x}</b><div class="t"><i data-w="${Math.round(100 * est[x].total / mx)}"></i></div><span>${est[x].total} · ${grande(est[x].soma)}</span></div>`).join('');
    const vivos = am.filter(e => dias(e) >= 3), l = vivos.length ? vivos : am, d = l.filter(e => e.al.length && dias(e) >= 5)[0] || l[0], n = dias(d);
    $('pdLista').innerHTML = [d].concat(l.filter(e => e !== d)).map(e => `<div class="item${e === d ? ' dest' : ''}"><div class="o">${esc(e.d)}, ${esc(e.m)}/${e.uf}</div><div class="v">${mil(e.v)}</div><div class="s">${esc(orgao(e))} · ${esc(modo(e.mod))}</div><div class="d">até ${ate(e)} · ${pl(dias(e), 'dia', 'dias')}</div></div>`).join('');
    $('pdTit').textContent = d.d + ', ' + d.m + '/' + d.uf; $('pdOrg').textContent = orgao(d) + ' · ' + modo(d.mod);
    $('pdCampos').innerHTML = `<div class="campo"><small>Valor estimado</small><b>R$ ${Math.round(d.v).toLocaleString('pt-BR')}</b></div><div class="campo"><small>Proposta até</small><b>${ate(d)}</b></div><div class="campo"><small>Tempo</small><b>${pl(n, 'dia', 'dias')}</b></div>`;
    $('pdAl').innerHTML = (d.al.length ? d.al : ['nenhuma exigência fora do comum no resumo do edital']).map(a => `<div class="alerta"><i>!</i><span>${esc(a[0].toUpperCase() + a.slice(1))}</span></div>`).join('');
    const vis = d.al.some(a => /visita/i.test(a)), pat = d.al.some(a => /patrim/i.test(a));
    $('pdPar').innerHTML = '<b>Leitura rápida:</b> ' + (n <= 7 ? 'prazo curto, só vale com os atestados à mão. ' : 'dá tempo de orçar com calma. ') + (vis ? 'Marque logo a visita técnica, porque a agenda do órgão enche. ' : '') + (pat ? 'Confira o patrimônio líquido antes de gastar com orçamento.' : 'Próximo passo: conferir se os atestados cobrem as parcelas de maior valor.');
    $('pdV1').textContent = dm(sp(em)); $('pdV2').textContent = 'Proposta até ' + ate(d) + '. Se o órgão mudar a data, a planilha atualiza e você recebe o aviso.';
    $('pdFonte').innerHTML = `Obras e valores reais do PNCP, no levantamento de <b>${dm(sp(em))}</b>, com 7 dias ou mais de prazo. Valores estimados pelos órgãos.`;
    if (raiz.querySelector('.cena').classList.contains('on')) barras();
  }
  const barras = () => setTimeout(() => raiz.querySelectorAll('.pdu .t i').forEach(x => { x.style.width = x.dataset.w + '%'; }), 60);

  function palco() {
    const ps = [...raiz.querySelectorAll('.pdpi')], cs = [...raiz.querySelectorAll('.cena')], bt = $('pdPausa'); let i = 0, tm = 0, auto = !matchMedia('(prefers-reduced-motion:reduce)').matches, vis = false;
    raiz.style.setProperty('--dur', DUR / 1000 + 's');
    function ir(k, foco) {
      i = (k + ps.length) % ps.length;
      ps.forEach((p, j) => { p.setAttribute('aria-selected', j === i); p.tabIndex = j === i ? 0 : -1; const u = p.querySelector('u'); u.style.animation = 'none'; void u.offsetWidth; u.style.animation = ''; });
      cs.forEach((c, j) => c.classList.toggle('on', j === i)); if (!i) barras(); if (foco) ps[i].focus();
      $('pdDiz').textContent = ps[i].querySelector('span').textContent;
      clearTimeout(tm); if (auto && vis) tm = setTimeout(() => ir(i + 1), DUR);
    }
    function para(sim) { auto = !sim; raiz.classList.toggle('pausado', sim); bt.textContent = sim ? 'Passar sozinho' : 'Pausar'; clearTimeout(tm); if (auto) ir(i); }
    ps.forEach((p, j) => p.addEventListener('click', () => { if (auto) para(true); ir(j); }));
    raiz.querySelector('.pdp').addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); if (auto) para(true); ir(i + d, true); } });
    bt.addEventListener('click', () => para(auto)); if (!auto) para(true);
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && auto) ir(i); else clearTimeout(tm); }, { threshold: .3 }).observe(raiz.querySelector('.palco'));
    ir(0);
  }

  const t0 = Date.parse(SNAP.em); montar(SNAP.estados, SNAP.amostra, t0, t0); palco();
  C.vitrine().then(v => { const e = v.estados, ok = Object.keys(e).some(k => e[k].total); if (!ok) throw new Error('sem dados'); montar(e, v.amostra.length ? v.amostra : SNAP.amostra, v.em ? +v.em + 108e5 : Date.now(), Date.now()); })
    .catch(e => { $('heroTotL').textContent = 'obras com proposta aberta em ' + dm(sp(t0)) + ' (RJ, SP, MG e ES)'; console.warn('por dentro: usando a foto de ' + dm(sp(t0)), e.message); });
  $('cmpT').addEventListener('click', e => { raiz.querySelector('.tabw').classList.add('tudo'); e.target.setAttribute('aria-expanded', 'true'); e.target.hidden = true; });
  const z = $('pdZap'); z.href = z.href.split('?')[0] + '?text=' + encodeURIComponent('Olá! Vi no site como o Radar funciona por dentro e quero ver as obras abertas do meu estado.' + (window.CJ_DE ? ' (' + window.CJ_DE + ')' : '') + ' [DENTRO]');
})();
