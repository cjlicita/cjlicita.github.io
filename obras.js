/* Obras abertas: uma base só para a loja, a página inicial e o "obrigado" (dados, datas e ficha). 30/12/2026.
   A lista vem de /vitrine. O navegador não recebe órgão, objeto nem link do edital das obras à venda: isso só chega no parecer. */
window.CJ_OBRAS = (function () {
  'use strict';
  const API = 'https://kgpbbvfvwhvlzahkxmqm.supabase.co/functions/v1/loja', DIA = 864e5, H3 = 3 * 36e5, UFS = ['RJ', 'SP', 'MG', 'ES'];
  const NOME = { RJ: 'Rio de Janeiro', SP: 'São Paulo', MG: 'Minas Gerais', ES: 'Espírito Santo' };
  // faixas de valor: de, até, nome por extenso, nome curto (em milhões)
  const FX = [[0, 3e5, 'até R$ 300 mil', '<0,3'], [3e5, 1e6, 'de R$ 300 mil a 1 milhão', '0,3–1'], [1e6, 3e6, 'de R$ 1 a 3 milhões', '1–3'], [3e6, 5e6, 'de R$ 3 a 5 milhões', '3–5'],
    [5e6, 7e6, 'de R$ 5 a 7 milhões', '5–7'], [7e6, 15e6, 'de R$ 7 a 15 milhões', '7–15'], [15e6, 1e13, 'acima de R$ 15 milhões', '15+']];
  const CURTO = { 'Edificações e reformas': 'Edificação', 'Pavimentação e drenagem': 'Pavimentação', 'Urbanização e lazer': 'Urbanização', 'Contenção e pontes': 'Contenção', 'Projetos e serviços técnicos': 'Projeto', 'Elétrica e iluminação': 'Elétrica', 'Obra de engenharia': 'Engenharia' };

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const pl = (n, um, mais) => n + ' ' + (n === 1 ? um : mais);
  const grande = v => v >= 1e9 ? 'R$ ' + (v / 1e9).toFixed(1).replace('.', ',') + ' bi' : v >= 1e6 ? 'R$ ' + Math.round(v / 1e6) + ' mi' : 'R$ ' + Math.round(v / 1e3) + ' mil';
  function api(rota, op) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 25000);
    return fetch(API + rota, Object.assign({ signal: c.signal }, op)).then(r => r.json().then(j => { if (!r.ok) { const e = new Error(j.msg || j.erro || 'HTTP ' + r.status); e.cod = j.erro; throw e; } return j; })).finally(() => clearTimeout(t));
  }

  /* datas no horário de Brasília */
  const sp = t => new Date(+t - H3), p2 = n => String(n).padStart(2, '0'), SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const dm = d => p2(d.getUTCDate()) + '/' + p2(d.getUTCMonth() + 1), sdm = d => SEM[d.getUTCDay()] + ' ' + dm(d);
  const hora = d => d.getUTCHours() + 'h' + (d.getUTCMinutes() ? p2(d.getUTCMinutes()) : '');
  function feriados(a) { // nacionais, iguais aos do Radar: fixos + Carnaval, Sexta-feira Santa e Corpus Christi
    const g = a % 19, b = Math.floor(a / 100), c = a % 100, h = (19 * g + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30,
      l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((g + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114,
      pas = Date.UTC(a, Math.floor(n / 31) - 1, n % 31 + 1);
    return ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'].concat([-48, -47, -2, 60].map(x => new Date(pas + x * DIA).toISOString().slice(5, 10)));
  }
  function entrega(pago) { // 2 dias úteis depois do pagamento
    let d = sp(pago), falta = 2; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    while (falta) { d = new Date(+d + DIA); const s = d.getUTCDay(); if (s && s < 6 && !feriados(d.getUTCFullYear()).includes(d.toISOString().slice(5, 10))) falta--; }
    return d;
  }
  /* CNPJ: aceita também o formato com letras */
  const cnpjLimpo = s => String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14);
  const cnpjMascara = s => cnpjLimpo(s).replace(/^(.{2})(.)/, '$1.$2').replace(/^(.{6})(.)/, '$1.$2').replace(/^(.{10})(.)/, '$1/$2').replace(/^(.{15})(.)/, '$1-$2');
  function cnpjOk(c) {
    if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(.)\1+$/.test(c)) return false;
    const dv = n => { let s = 0, p = n - 7; for (let i = 0; i < n; i++) { s += (c.charCodeAt(i) - 48) * p--; if (p < 2) p = 9; } s %= 11; return s < 2 ? 0 : 11 - s; };
    return dv(12) === +c[12] && dv(13) === +c[13];
  }
  const AGORA = Date.now(), ENT = entrega(AGORA), FIMENT = +ENT + DIA + H3;

  /* lista: cada obra ganha os dias até fechar e a folga que sobra depois do parecer */
  let pego = null;
  function vitrine(denovo) {
    if (denovo) pego = null;
    return pego = pego || api('/vitrine', denovo ? { cache: 'reload' } : undefined).then(v => ({
      estados: v.estados || {}, amostra: v.amostra || [], em: v.atualizado_em ? sp(Date.parse(v.atualizado_em)) : null,
      itens: v.itens.map(i => { const fim = Date.parse(i.fecha); return { t: i.t, m: i.m, uf: i.uf, tipo: i.tipo, d: i.d, k: i.k, f: i.f, x: i.x, fim, dias: Math.ceil((fim - AGORA) / DIA), sobra: Math.floor((fim - FIMENT) / DIA), h: norm([i.m, i.uf, NOME[i.uf], i.d, i.tipo].join(' ')) }; }).filter(o => o.fim > AGORA)
    })).catch(e => { pego = null; throw e; });
  }
  /* recomendadas: primeiro as que deixam 5 dias ou mais depois do parecer, alternando os tipos de obra */
  function recomenda(l) {
    l.sort((a, b) => a.fim - b.fim); const boas = l.filter(x => x.sobra >= 5), g = {}, r = [];
    boas.forEach(x => (g[x.k] = g[x.k] || []).push(x)); const f = Object.values(g).sort((a, b) => b.length - a.length);
    for (let i = 0; r.length < boas.length; i++) f.forEach(v => { if (v[i]) r.push(v[i]); });
    return r.concat(l.filter(x => x.sobra < 5));
  }
  const quando = v => v.em ? (dm(v.em) === dm(sp(AGORA)) ? 'hoje' : 'em ' + dm(v.em)) + ', às ' + hora(v.em) : '';

  /* ficha: prancha com desenho, cidade, nome, faixa e a cota do prazo. "pe" é o botão de baixo */
  function cota(o) {
    const c = o.sobra >= 5 ? 'v' : o.sobra >= 2 ? 'a' : 'r', d = sp(o.fim), t = o.sobra < 1 ? 'prazo curto' : 'sobra' + (o.sobra === 1 ? ' 1 dia' : 'm ' + o.sobra + ' dias');
    return `<div class="cota ${c}" role="img" aria-label="Parecer até ${dm(ENT)}. Proposta até ${dm(d)}, às ${hora(d)}. Depois do parecer, ${t}."><span><small>parecer até</small><b>${dm(ENT)}</b></span><i><em>${t}</em></i><span><small>fecha às ${hora(d)}</small><b>${dm(d)}</b></span></div>`;
  }
  function ficha(o, pe, classe) {
    return `<li class="fi${classe || ''}" data-t="${esc(o.t)}"><div class="fd"><span class="fu">${o.uf}</span><span class="ft">${esc(CURTO[o.tipo] || o.tipo)}</span>${window.CJ_TRACO(o.k, o.f, o.t)}</div>` +
      `<div class="fc"><p class="fl">${esc(o.m)}</p><h3>${esc(o.d)}</h3><p class="fv">${FX[o.f][2].replace(/^de /, '')}</p>${cota(o)}` +
      (o.x ? `<p class="fo x">${pl(o.x, 'exigência que elimina', 'exigências que eliminam')}: veja no parecer</p>` : '<p class="fo">Órgão, edital e exigências: no parecer</p>') + `</div>${pe}</li>`;
  }
  return { api, cnpjLimpo, cnpjMascara, cnpjOk, vitrine, recomenda, quando, ficha, entrega, esc, norm, pl, grande, sp, dm, sdm, hora, UFS, NOME, FX, AGORA, ENT, DIA };
})();
