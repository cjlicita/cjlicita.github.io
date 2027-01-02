/* Loja de Licitações, versão de 30/12/2026.
   A lista inteira vem de uma vez (obras.js, rota /vitrine) e os filtros rodam aqui, sem espera. */
(function () {
  'use strict';
  const C = window.CJ_OBRAS, { api, esc, norm, pl, grande, sp, dm, sdm, hora, UFS, NOME, FX, AGORA, ENT, DIA } = C;
  const ZAP = 'https://wa.me/5524988176659', DE = window.CJ_DE || '', LIM = 10;
  const $ = i => document.getElementById(i), todos = (s, e) => Array.from((e || document).querySelectorAll(s));
  // palavras que o cliente usa e não estão no nome da obra
  const SINON = { asfalto: 'paviment', recapeamento: 'paviment', recape: 'paviment', calcamento: 'paviment', rua: 'paviment', ubs: 'saude', posto: 'saude', hospital: 'saude', upa: 'saude', creche: 'escola', colegio: 'escola', cmei: 'escola', emei: 'escola', ginasio: 'quadra', esgoto: 'saneamento', iluminacao: 'eletrica', solar: 'eletrica', viaduto: 'ponte', arrimo: 'muro', encosta: 'contencao', casa: 'casas', habitacao: 'casas' };

  const rs = c => 'R$ ' + (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
  const rs2 = c => 'R$ ' + (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
  /* ---------- estado ---------- */
  let itens = [], tipos = [], estados = {}, P = {}, vis = [], nv = 0, tela = 'loja', modo = 'obras', ind = null, aviso = '';
  const F = { uf: new Set(), fx: new Set(), tp: new Set(), pz: 0, q: '', cid: '' }, sel = new Map();
  const QS = new URLSearchParams(location.search), colunas = () => getComputedStyle($('gra')).gridTemplateColumns.split(' ').length, passo = () => innerWidth <= 640 ? 6 : { 2: 8, 4: 8 }[colunas()] || 9; // linhas sempre cheias
  const palavras = () => norm(F.q).split(/[^a-z0-9]+/).filter(Boolean).map(p => { const s = p.length > 3 ? p.replace(/(oes|ao|s)$/, '') : p; return [s, SINON[p] || SINON[p.replace(/s$/, '')]].filter(Boolean); });
  let PAL = [];
  function passa(o, menos) {
    return (menos === 'uf' || !F.uf.size || F.uf.has(o.uf)) && (menos === 'fx' || !F.fx.size || F.fx.has(o.f)) && (menos === 'tp' || !F.tp.size || F.tp.has(o.tipo)) &&
      (menos === 'cid' || !F.cid || o.m + '/' + o.uf === F.cid) && o.dias >= F.pz && PAL.every(v => v.some(p => o.h.includes(p)));
  }

  /* ---------- filtros ---------- */
  function pintaFiltros() {
    const n = (c, f) => { let q = 0; for (const o of itens) if (passa(o, c) && f(o)) q++; return q; };
    $('fUf').innerHTML = UFS.map(u => `<button type="button" data-u="${u}" aria-pressed="${F.uf.has(u)}" aria-label="${NOME[u]}, ${n('uf', o => o.uf === u)} obras">${u}<small>${n('uf', o => o.uf === u)}</small></button>`).join('');
    const h = FX.map((_, i) => n('fx', o => o.f === i)), mx = Math.max(1, ...h);
    $('fFx').innerHTML = FX.map((x, i) => `<button type="button" data-f="${i}" aria-pressed="${F.fx.has(i)}" aria-label="${x[2]}: ${pl(h[i], 'obra', 'obras')}"><em>${h[i]}</em><i style="height:${Math.round(h[i] / mx * 58)}%"></i><span>${x[3]}</span></button>`).join('');
    $('fTp').innerHTML = tipos.map(t => { const q = n('tp', o => o.tipo === t); return `<button type="button" data-t="${esc(t)}" data-n="${q}" aria-pressed="${F.tp.has(t)}"><span>${esc(t)}</span><b>${q}</b></button>`; }).join('');
    todos('button', $('fPz')).forEach(b => b.setAttribute('aria-pressed', +b.dataset.p === F.pz));
    todos('[data-uf]').forEach(b => b.setAttribute('aria-pressed', F.uf.has(b.dataset.uf)));
    const m = {}; itens.forEach(o => { if (passa(o, 'cid')) { const c = o.m + '/' + o.uf; m[c] = (m[c] || 0) + 1; } });
    const top = Object.keys(m).filter(c => m[c] > 1).sort((a, b) => m[b] - m[a] || a.localeCompare(b, 'pt-BR')).slice(0, 8);
    if (F.cid && !top.includes(F.cid)) top.unshift(F.cid);
    $('cids').innerHTML = top.map(c => `<button type="button" data-c="${esc(c)}" aria-pressed="${F.cid === c}">${esc(c.split('/')[0])}<b>${m[c] || 0}</b></button>`).join('');
    const at = [...F.uf].map(u => ['uf', u, NOME[u]]).concat([...F.fx].sort().map(f => ['fx', f, FX[f][2]]), [...F.tp].map(t => ['tp', t, t]), F.pz ? [['pz', 0, F.pz + ' dias ou mais']] : [], F.cid ? [['cid', '', F.cid.split('/')[0]]] : [], F.q.trim() ? [['q', '', '“' + F.q.trim() + '”']] : []);
    $('ativ').hidden = !at.length;
    $('ativ').innerHTML = at.map(a => `<button type="button" data-x="${a[0]}" data-v="${esc(a[1])}" aria-label="Tirar o filtro ${esc(a[2])}">${esc(a[2])}</button>`).join('') + (at.length > 1 ? '<button type="button" class="lp" data-x="tudo">Limpar tudo</button>' : '');
    ['nFil', 'nFil2'].forEach(i => { $(i).hidden = !at.length; $(i).textContent = at.length; });
    $('avF').textContent = descreve();
  }
  function descreve() {
    const t = F.tp.size ? [...F.tp].join(', ') : 'qualquer tipo de obra', f = [...F.fx].sort();
    return t + (f.length ? ', ' + f.map(i => FX[i][2]).join(' ou ') : ', de qualquer valor') + (F.pz ? ', com ' + F.pz + ' dias ou mais' : '');
  }
  function limpa() { F.uf.clear(); F.fx.clear(); F.tp.clear(); F.pz = 0; F.q = F.cid = ''; $('fQ').value = ''; aplica(); }

  /* ---------- lista ---------- */
  const ORD = {
    fecha: (a, b) => a.fim - b.fim, folga: (a, b) => b.fim - a.fim, valor: (a, b) => b.f - a.f || a.fim - b.fim, cidade: (a, b) => a.m.localeCompare(b.m, 'pt-BR') || a.fim - b.fim
  };
  function ordena(l) {
    const o = $('fOrd').value; if (o !== 'bom') return l.sort(ORD[o]);
    return C.recomenda(l);
  }
  const precoUm = () => P.avulso && P.avulso.valor_centavos ? rs(P.avulso.valor_centavos) : '';
  function ficha(o) {
    const on = sel.has(o.t);
    return C.ficha(o, `<button type="button" class="fb" aria-pressed="${on}" aria-label="${on ? 'Tirar do pedido' : 'Quero esta'}: ${esc(o.d)}, ${esc(o.m)}, ${o.uf}">${on ? '<span>✓ No seu pedido</span><b>tirar</b>' : '<span>+ Quero esta</span><b>' + precoUm() + '</b>'}</button>`, on ? ' on' : '');
  }
  function pintaLista() {
    const g = $('gra'); g.removeAttribute('aria-busy');
    if (!vis.length) {
      g.innerHTML = `<li class="vaz"><h3>Nenhuma obra aberta com esses filtros</h3><p>A lista muda todo dia. Você pode abrir um pouco o filtro, pedir a obra por encomenda ou deixar um aviso.</p><div><button type="button" class="b" data-a="limpa">Limpar os filtros</button><button type="button" class="b2" data-a="sob">Pedir por encomenda</button><button type="button" class="b2" data-a="avise">Me avise quando abrir</button></div></li>`;
      $('mais').hidden = true; return;
    }
    g.innerHTML = vis.slice(0, nv).map(ficha).join('');
    $('mais').hidden = vis.length <= nv; $('maisT').textContent = `Mostrando ${Math.min(nv, vis.length)} de ${vis.length}`;
  }
  function aplica(manterQtd) {
    PAL = palavras(); vis = ordena(itens.filter(o => passa(o))); if (!manterQtd) nv = passo();
    const cid = new Set(vis.map(o => o.m + o.uf)).size, on = [...F.uf];
    $('lisT').textContent = on.length === 1 ? 'Obras abertas ' + (/^(RJ|ES)$/.test(on[0]) ? 'no ' : 'em ') + NOME[on[0]] : on.length ? 'Obras abertas em ' + on.join(', ') : 'Obras abertas agora';
    $('lisR').innerHTML = `<b>${pl(vis.length, 'obra', 'obras')}</b> em ${pl(cid, 'cidade', 'cidades')}` + ($('fOrd').value === 'bom' && vis.length > 1 ? ', com as de prazo mais folgado na frente' : '');
    $('bVer').textContent = vis.length ? 'Ver ' + pl(vis.length, 'obra', 'obras') : 'Nenhuma obra';
    pintaFiltros(); pintaLista();
    const u = new URL(location.href); if (on.length) u.searchParams.set('uf', on.join(',')); else u.searchParams.delete('uf'); u.searchParams.delete('obra'); history.replaceState(history.state, '', u);
  }
  const vai = (alvo, suave) => { const r = matchMedia('(prefers-reduced-motion:reduce)').matches; alvo.scrollIntoView({ behavior: suave === false || r ? 'auto' : 'smooth', block: 'start' }); };
  function trocaUf(u, rola) { if (F.uf.has(u) && F.uf.size === 1) F.uf.clear(); else { F.uf.clear(); F.uf.add(u); } F.cid = ''; aplica(); if (rola) vai($('obras')); }

  $('filc').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, gira = (s, v) => s.has(v) ? s.delete(v) : s.add(v);
    if (d.u) gira(F.uf, d.u); else if (d.f) gira(F.fx, +d.f); else if (d.t) gira(F.tp, d.t); else if (d.p) F.pz = +d.p; else return;
    const s = Object.entries(d).filter(x => 'uftp'.includes(x[0])).map(x => `[data-${x[0]}="${CSS.escape(x[1])}"]`)[0]; aplica(); const de = s && $('filc').querySelector(s); if (de) de.focus({ preventScroll: true });
  });
  $('ativ').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const { x, v } = b.dataset;
    if (x === 'tudo') return limpa(); if (x === 'uf') F.uf.delete(v); if (x === 'fx') F.fx.delete(+v); if (x === 'tp') F.tp.delete(v); if (x === 'pz') F.pz = 0; if (x === 'cid') F.cid = ''; if (x === 'q') F.q = $('fQ').value = ''; aplica();
  });
  $('cids').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; F.cid = F.cid === b.dataset.c ? '' : b.dataset.c; aplica(); });
  $('fOrd').addEventListener('change', () => aplica());
  let tq; $('fQ').addEventListener('input', function () { clearTimeout(tq); tq = setTimeout(() => { F.q = this.value; F.cid = ''; aplica(); }, 140); });
  $('fOutro').addEventListener('change', function () { const v = this.value; this.value = ''; if (v) { fecha($('dFil')); lupa('Obras em ' + v + ', ' + descreve() + ': '); } });
  $('bMais').addEventListener('click', () => { const de = nv; nv += innerWidth <= 640 ? 6 : 12; pintaLista(); const f = $('gra').children[de]; if (f) f.querySelector('button').focus({ preventScroll: true }); });
  $('gra').addEventListener('click', e => {
    const a = e.target.closest('[data-a]'); if (a) { if (a.dataset.a === 'limpa') limpa(); else if (a.dataset.a === 'sob') lupa([...F.uf].join(', ') + (F.uf.size ? ', ' : '') + descreve() + (F.q ? ', ' + F.q : '')); else { vai($('fAv')); $('avE').focus({ preventScroll: true }); } return; }
    const b = e.target.closest('.fb'); if (!b) return; const li = b.closest('.fi'), o = itens.find(x => x.t === li.dataset.t); if (!o) return;
    if (sel.has(o.t)) sel.delete(o.t); else if (sel.size >= LIM) { aviso = 'O pedido vai até ' + LIM + ' obras. Para mais, chame no WhatsApp.'; return barra(); } else sel.set(o.t, o);
    li.outerHTML = ficha(o); const n = $('gra').querySelector(`[data-t="${CSS.escape(o.t)}"] .fb`); if (n) n.focus({ preventScroll: true }); mudou();
  });

  /* ---------- preço: a loja sempre usa a combinação mais barata ---------- */
  function menor(n) {
    if (!n || !P.avulso || !P.p4) return 0; const a = P.avulso.valor_centavos, p = P.p4.valor_centavos, m = P.p4.max_editais || 4; let v = a * n;
    for (let k = 1; k <= Math.ceil(n / m); k++) v = Math.min(v, k * p + Math.max(0, n - k * m) * a); return v;
  }
  function dica(n) {
    const v = menor(n); if (!v) return ''; if (n >= LIM) return 'Limite de ' + LIM + ' obras por pedido';
    const solto = P.avulso.valor_centavos * n; if (n % 4 === 0) return 'Pacote de 4: você paga ' + rs(solto - v) + ' a menos';
    const alvo = Math.ceil(n / 4) * 4, q = alvo - n, x = menor(alvo) - v; if (alvo > LIM) return solto > v ? 'Você paga ' + rs(solto - v) + ' a menos no pacote' : '';
    return q === 1 ? `A ${alvo}ª obra sai por ${rs(x)}` : `Leve mais ${q} por ${rs(x)}`;
  }
  function conta() {
    if (modo === 'sob') return { pacote: 'sob', bruto: P.sob ? P.sob.valor_centavos : 0, linhas: [['Busca sob encomenda', P.sob ? P.sob.valor_centavos : 0]] };
    const n = sel.size, comp = n < 4 && $('comp').checked, p = P.p4 ? P.p4.valor_centavos : 0, a = P.avulso ? P.avulso.valor_centavos : 0;
    if (comp || n === 4) return { pacote: 'p4', bruto: p, linhas: [['Pacote de 4 obras', p]] };
    const v = menor(n), l = []; let k = 0;
    for (let i = Math.ceil(n / 4); i > 0 && !k; i--) if (p && i * p + Math.max(0, n - i * 4) * a === v) k = i;
    const s = Math.max(0, n - k * 4);
    if (k) l.push([k > 1 ? k + ' pacotes de 4 obras' : 'Pacote de 4 obras', k * p]); if (s) l.push([pl(s, 'obra avulsa', 'obras avulsas'), s * a]);
    return { pacote: 'avulso', bruto: v, linhas: l };
  }
  function total(c) { return c.bruto && ind ? Math.max(100, c.bruto - Math.round(c.bruto * ind.pct / 100)) : c.bruto; }

  /* ---------- pedido ---------- */
  function guarda() { try { localStorage.setItem('cj_loja_sel', JSON.stringify({ t: [...sel.keys()], em: Date.now() })); } catch (_) { } }
  function mudou() { aviso = ''; guarda(); barra(); if (tela === 'ped') pintaPedido(); }
  function barra() {
    const n = sel.size, l = [...sel.values()], ped = tela === 'ped', c = ped ? conta() : null, on = ped ? innerWidth <= 1060 && !!total(c) : n > 0;
    $('nPed').textContent = n; $('bPed').classList.toggle('tem', n > 0); $('bPed').setAttribute('aria-label', 'Meu pedido, ' + (n ? pl(n, 'obra escolhida', 'obras escolhidas') : 'nenhuma obra escolhida'));
    $('bar').hidden = !on; document.body.classList.toggle('cb', on); if (!on) return;
    if (ped) { $('slo').innerHTML = ''; $('bN').textContent = rs2(total(c)); $('bS').textContent = modo === 'sob' ? 'Sob encomenda' : pl(Math.max(n, c.pacote === 'p4' ? 4 : n), 'obra com parecer', 'obras com parecer'); $('bIr').textContent = 'Pagar'; return; }
    $('slo').innerHTML = [0, 1, 2, 3].map(i => l[i] ? `<span class="c">${window.CJ_TRACO(l[i].k, l[i].f, l[i].t, { mini: 1, claro: 1 })}</span>` : `<span>${i + 1}</span>`).join('') + (n > 4 ? `<span class="c">+${n - 4}</span>` : '');
    $('bN').textContent = pl(n, 'obra', 'obras') + (menor(n) ? ' · ' + rs(menor(n)) : ''); $('bS').textContent = aviso || dica(n); $('bIr').textContent = 'Fechar o pedido';
  }
  function pintaPedido() {
    const n = sel.size, l = [...sel.values()], sob = modo === 'sob';
    todos('button', $('modo')).forEach(b => b.setAttribute('aria-pressed', b.dataset.m === modo));
    $('mObras').hidden = sob; $('mSob').hidden = !sob; $('pas1').textContent = sob ? 'A obra que você procura' : n ? pl(n, 'obra escolhida', 'obras escolhidas') : 'As obras';
    $('selL').innerHTML = l.length ? l.map(o => `<li><div class="mi">${window.CJ_TRACO(o.k, o.f, o.t, { mini: 1 })}</div><div><b>${esc(o.d)}</b><p>${esc(o.m)}, ${o.uf} · ${FX[o.f][2].replace(/^de /, '')} · fecha ${sdm(sp(o.fim))}, ${hora(sp(o.fim))}</p></div><button type="button" data-t="${esc(o.t)}" aria-label="Tirar ${esc(o.d)}, ${esc(o.m)}">Tirar</button></li>`).join('')
      : '<li class="nada">Você ainda não escolheu nenhuma obra. Volte à lista e marque as que interessam, ou deixe a gente escolher 4 por você.</li>';
    $('compL').hidden = n >= 4; if (n >= 4) $('comp').checked = false;
    $('compT').textContent = n ? 'Completar até 4 obras' : 'Quero 4 obras escolhidas pela Cj'; $('compS').textContent = (n ? 'A gente escolhe ' + (n === 3 ? 'a que falta' : 'as ' + (4 - n) + ' que faltam') : 'A gente escolhe') + ' pelo seu filtro e pelo perfil da sua empresa. Pacote de 4 por ' + (P.p4 ? rs(P.p4.valor_centavos) : '—') + '.';
    const c = conta(), t = total(c), q = sob ? 0 : c.pacote === 'p4' ? 4 : n;
    $('rN').textContent = sob ? 'Sob encomenda' : q ? pl(q, 'obra', 'obras') : 'vazio';
    $('rLin').innerHTML = c.linhas.map(x => `<div><span>${x[0]}</span><b>${rs2(x[1])}</b></div>`).join('') + (ind && c.bruto ? `<div class="d"><span>Indicação ${esc(ind.c)}, ${ind.pct}% na 1ª compra</span><b>− ${rs2(c.bruto - t)}</b></div>` : '');
    $('rT').textContent = t ? rs2(t) : '—';
    const d = !sob && n && !$('comp').checked && n < 4 ? dica(n) : ''; $('rNud').hidden = !d; $('rNud').innerHTML = d ? `${d}. <button type="button">Voltar e escolher</button>` : '';
    $('rE').textContent = sdm(ENT); $('rM').textContent = /@.+\./.test($('mail').value) ? $('mail').value.trim() : 'seu e-mail';
    barra();
  }
  function abre(qual, volta) {
    if (qual === tela) return; if (!volta) history.pushState({ v: qual }, '', location.pathname + location.search); tela = qual;
    $('vLoja').hidden = qual === 'ped'; $('vPed').hidden = qual !== 'ped'; if (qual === 'ped') { if (!sel.size && modo === 'obras' && !$('livre').value) $('comp').checked = false; pintaPedido(); } barra(); olho();
    scrollTo(0, 0); if (qual === 'ped') $('pedT').focus({ preventScroll: true }); else if (volta !== true) vai($('obras'), false);
  }
  let py = 0; addEventListener('popstate', e => { const v = (e.state && e.state.v) || 'loja'; if (v === tela) return; abre(v, true); if (v === 'loja') scrollTo(0, py); });
  const irPed = () => { if (tela !== 'ped') py = scrollY; abre('ped'); };
  $('bPed').addEventListener('click', irPed); $('bIr').addEventListener('click', () => tela === 'ped' ? $('fPed').requestSubmit() : irPed());
  $('bVolta').addEventListener('click', () => history.state && history.state.v === 'ped' ? history.back() : abre('loja'));
  $('modo').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { modo = b.dataset.m; pintaPedido(); } });
  $('selL').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; sel.delete(b.dataset.t); mudou(); pintaLista(); });
  $('comp').addEventListener('change', pintaPedido); $('rNud').addEventListener('click', e => { if (e.target.closest('button')) $('bVolta').click(); });

  /* CNPJ: máscara, dígitos e nome da empresa na Receita */
  const limpo = () => C.cnpjLimpo($('cnpj').value), cnpjOk = C.cnpjOk;
  let ultimo = '';
  function erro(campo, onde, m) { $(onde).innerHTML = m || ''; if (campo) { if (m) $(campo).setAttribute('aria-invalid', 'true'); else $(campo).removeAttribute('aria-invalid'); } return !m; }
  $('cnpj').addEventListener('input', function () {
    const c = limpo(); this.value = C.cnpjMascara(c); erro('cnpj', 'eCnpj');
    if (c.length < 14) { $('okCnpj').textContent = ''; ultimo = ''; return; } if (!cnpjOk(c)) return erro('cnpj', 'eCnpj', 'Confira o CNPJ: os números não batem.'); if (c === ultimo) return; ultimo = c;
    const o = $('okCnpj'); o.className = 'okp'; o.textContent = 'Buscando na Receita…';
    window.CJ_RECEITA(c).then(j => {
      if (limpo() !== c) return; const nome = j.razao_social || j.nome_fantasia || '', st = String(j.descricao_situacao_cadastral || '').toUpperCase(); if (!$('emp').value) $('emp').value = j.nome_fantasia || nome;
      if (st && st !== 'ATIVA') { o.className = 'okp at'; o.textContent = nome + ': na Receita consta como ' + st.toLowerCase() + '. Confira antes de pedir.'; return; }
      o.textContent = '✓ ' + nome + (+j.capital_social ? '. Capital de R$ ' + (+j.capital_social).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' na Receita' : '');
    }).catch(e => { console.warn('receita', e); if (limpo() === c) { o.textContent = ''; } });
  });
  /* o parecer vai por e-mail: um erro de digitação aqui faz o cliente ficar sem receber */
  const DOM = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.com.br': 'gmail.com', 'hotmal.com': 'hotmail.com', 'hotmial.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'outlok.com': 'outlook.com', 'outloo.com': 'outlook.com', 'outlook.con': 'outlook.com', 'yaho.com.br': 'yahoo.com.br', 'yahoo.com.b': 'yahoo.com.br' };
  function mailOk() {
    const v = $('mail').value.trim(), d = v.split('@')[1] || ''; if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v)) return erro('mail', 'eMail', 'Confira o e-mail. É nele que o parecer chega.');
    const c = DOM[d.toLowerCase()]; if (c) return erro('mail', 'eMail', `Quis dizer ${esc(v.split('@')[0])}@${c}? <button type="button" data-m="${esc(v.split('@')[0] + '@' + c)}">Corrigir</button>`); return erro('mail', 'eMail');
  }
  $('mail').addEventListener('change', () => { if ($('mail').value) mailOk(); pintaPedido(); }); $('mail').addEventListener('input', () => { erro('mail', 'eMail'); });
  $('eMail').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $('mail').value = b.dataset.m; mailOk(); pintaPedido(); } });
  $('livre').addEventListener('input', () => erro('livre', 'eLivre')); $('aceite').addEventListener('change', () => erro('aceite', 'eOk'));

  /* código de indicação: pelo link (?ind=) ou digitado */
  let ti; function checaInd() {
    const c = $('cod').value.toUpperCase().replace(/[^A-Z0-9]/g, ''), o = $('okCod'); if (c.length < 6) { ind = null; o.textContent = ''; return pintaPedido(); }
    api('/indicacao?c=' + encodeURIComponent(c)).then(j => {
      if ($('cod').value.toUpperCase().replace(/[^A-Z0-9]/g, '') !== c) return; ind = j.valido ? { c, pct: j.desconto_pct } : null; o.className = 'okp' + (j.valido ? '' : ' at');
      o.textContent = j.valido ? `✓ Indicação aceita: ${j.desconto_pct}% de desconto na primeira compra.` : 'Código não encontrado.'; try { if (j.valido) localStorage.setItem('cj_loja_ind', c); } catch (_) { } pintaPedido();
    }).catch(e => console.warn('indicacao', e));
  }
  $('cod').addEventListener('input', () => { clearTimeout(ti); ti = setTimeout(checaInd, 500); });

  const MSG = { cnpj_invalido: 'Confira o CNPJ.', email_invalido: 'Confira o e-mail.', escolha_editais: 'Escolha pelo menos 1 obra.', editais_demais: 'O pedido passou do limite de obras.', precos_nao_definidos: 'A loja ainda não está vendendo. Fale com a gente no WhatsApp.',
    edital_fechou: 'Uma das obras fechou agora há pouco. Volte à lista e confira o pedido.', pagamento_nao_configurado: 'Pagamento em configuração. Fale com a gente no WhatsApp.', indicacao_invalida: 'Código de indicação não encontrado.', indicacao_propria: 'Não dá para usar o próprio código de indicação.', indicacao_so_primeira: 'O desconto de indicação vale só na primeira compra do CNPJ.' };
  function solta() { $('bPag').disabled = $('bIr').disabled = false; $('bPag').textContent = 'Ir para o pagamento'; }
  $('fPed').addEventListener('submit', e => {
    e.preventDefault(); erro('', 'eGeral'); const c = conta(), sob = modo === 'sob';
    const ok = [sob ? erro('livre', 'eLivre', $('livre').value.trim().length < 8 ? 'Conte em poucas palavras que obra você procura.' : '') : true,
      erro('cnpj', 'eCnpj', cnpjOk(limpo()) ? '' : 'Confira o CNPJ: são 14 dígitos.'), mailOk(), erro('aceite', 'eOk', $('aceite').checked ? '' : 'Falta aceitar as condições para continuar.')];
    if (!sob && !sel.size && !$('comp').checked) { erro('', 'eGeral', 'Escolha pelo menos 1 obra, ou marque a opção de a gente escolher 4 por você.'); if (ok.every(Boolean)) $('eGeral').scrollIntoView({ block: 'center' }); }
    const ruim = document.querySelector('#fPed [aria-invalid]'); if (ruim) { ruim.focus({ preventScroll: true }); ruim.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    if ($('eGeral').textContent) return;
    const l = sob ? [] : [...sel.values()], fx = [...F.fx].sort(), corpo = { pacote: c.pacote, uf: (l[0] || {}).uf || [...F.uf][0] || 'RJ', ufs: [...new Set(l.map(o => o.uf))], tokens: l.map(o => o.t), cnpj: $('cnpj').value, empresa: $('emp').value, nome: $('nome').value, email: $('mail').value.trim(), whatsapp: $('zap').value,
      indicacao: ind ? ind.c : null, pedido_livre: sob ? $('livre').value.trim() : null, filtro: { uf: [...F.uf][0] || (l[0] || {}).uf || 'RJ', vmin: fx.length ? FX[fx[0]][0] : 0, vmax: fx.length ? FX[fx[fx.length - 1]][1] : 1e13, prazo: F.pz || 7, tipos: tiposRadar(), de: DE || undefined } };
    $('bPag').disabled = $('bIr').disabled = true; $('bPag').textContent = 'Gerando o pagamento…';
    api('/pedido', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
      .then(j => { try { localStorage.setItem('cj_loja_pedido', j.codigo); } catch (_) { } location.href = j.url; }) // as obras marcadas só saem do aparelho quando o pagamento é confirmado (pedido.js)
      .catch(x => { console.warn('pedido', x); solta(); erro('', 'eGeral', MSG[x.cod] || 'Não deu certo agora. Tente de novo ou chame a gente no WhatsApp.'); $('eGeral').scrollIntoView({ block: 'center' }); if (x.cod === 'edital_fechou') carrega(true); });
  });
  addEventListener('pageshow', e => { if (e.persisted) solta(); });
  // o Radar não separa "Projetos e serviços técnicos": lá eles entram em "Obra de engenharia"
  const tiposRadar = () => [...new Set([...F.tp].map(t => t === 'Projetos e serviços técnicos' ? 'Obra de engenharia' : t))];

  /* ---------- me avise ---------- */
  $('fAv').addEventListener('submit', e => {
    e.preventDefault(); const m = $('avM'), b = $('avB'), fx = [...F.fx].sort(); b.disabled = true; m.className = 'msg'; m.textContent = 'Guardando…';
    api('/avise', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: $('avE').value.trim(), whatsapp: $('avW').value, aceite: $('avO').checked, origem: 'loja' + (DE ? '/' + DE : ''),
      filtro: { uf: $('avU').value, vmin: fx.length ? FX[fx[0]][0] : 0, vmax: fx.length ? FX[fx[fx.length - 1]][1] : 1e13, prazo: F.pz || 7, tipos: tiposRadar() } }) })
      .then(() => { m.className = 'msg s'; m.textContent = '✓ Pronto. Quando abrir uma obra assim, você recebe um e-mail.'; $('avE').value = $('avW').value = ''; $('avO').checked = false; })
      .catch(x => { m.className = 'msg n'; m.textContent = x.cod === 'limite' ? 'Este e-mail já tem 5 avisos ligados.' : x.cod === 'email_invalido' ? 'Confira o e-mail.' : 'Não deu certo agora. Tente de novo.'; }).finally(() => { b.disabled = false; });
  });

  /* ---------- lupa / encomenda ---------- */
  const abreD = d => { if (!d.open) d.showModal(); }, fecha = d => { if (d.open) d.close(); };
  function lupa(t) { if (t) $('luX').value = t; erro('luX', 'luE'); abreD($('dLupa')); const x = $('luX'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }
  function sobEnc(t) { modo = 'sob'; $('livre').value = t; fecha($('dLupa')); if (tela === 'ped') pintaPedido(); else irPed(); }
  document.addEventListener('click', e => {
    const l = e.target.closest('[data-lupa]'); if (l) { fecha($('dFil')); return lupa(l.dataset.lupa); } const x = e.target.closest('[data-fecha]'); if (x) return fecha(x.closest('dialog'));
    if (e.target.tagName === 'DIALOG') fecha(e.target); const s = e.target.closest('.exs button'); if (s) { const t = s.closest('form').querySelector('textarea'); t.value = (t.value.trim() ? t.value.trim() + '; ' : '') + s.textContent; t.focus(); erro('luX', 'luE'); $('encE').textContent = ''; }
  });
  $('fLupa').addEventListener('submit', e => { e.preventDefault(); const t = $('luX').value.trim(); if (!erro('luX', 'luE', t.length < 8 ? 'Conte em poucas palavras que obra você procura.' : '')) return $('luX').focus(); sobEnc(t); });
  $('fEnc').addEventListener('submit', e => { e.preventDefault(); const t = $('encT').value.trim(); if (!erro('encT', 'encE', t.length < 8 ? 'Conte em poucas palavras que obra você procura.' : '')) return $('encT').focus(); sobEnc(t); });
  const marcas = () => JSON.stringify([[...F.uf], [...F.fx], [...F.tp], F.pz, F.q, F.cid]); let antesF = '';
  ['bFil', 'bFil2'].forEach(i => $(i).addEventListener('click', () => { antesF = marcas(); $('dFilC').appendChild($('filc')); abreD($('dFil')); }));
  $('dFil').addEventListener('close', () => { $('fil').appendChild($('filc')); if (innerWidth <= 1060 && marcas() !== antesF) vai($('obras'), false); }); $('dLimpa').addEventListener('click', limpa);
  let veLista = false; function olho() { $('flu').hidden = tela !== 'loja' || !veLista; }
  new IntersectionObserver(l => { veLista = l[0].isIntersecting; olho(); }, { rootMargin: '-45% 0px -30% 0px' }).observe($('obras'));

  /* ---------- radar: o feixe acende cada estado quando passa por ele ---------- */
  const POS = { MG: { a: 330, r: 30 }, ES: { a: 60, r: 33 }, RJ: { a: 135, r: 30 }, SP: { a: 235, r: 31 } };
  function radar() {
    const xy = (a, r) => { const t = (a - 90) * Math.PI / 180; return [50 + r * Math.cos(t), 50 + r * Math.sin(t)]; }, atraso = a => (a / 360 * 6 - 6).toFixed(2) + 's'; let pts = '', ufs = '', bts = '', soma = 0, n = 0;
    ['RJ', 'SP', 'MG', 'ES'].forEach(u => {
      const e = estados[u]; if (!e) return; const p = POS[u], c = xy(p.a, p.r); soma += +e.soma; n += e.total;
      ufs += `<button type="button" class="uf" data-uf="${u}" aria-pressed="false" style="left:${c[0]}%;top:${c[1]}%"><i class="alvo" style="animation-delay:${atraso(p.a)}"></i><span class="et"><b>${u}</b><span class="v">${grande(e.soma)}</span><small>${pl(e.total, 'obra', 'obras')}</small></span></button>`;
      bts += `<button type="button" data-uf="${u}" aria-pressed="false" style="--d:${atraso(p.a)}"><b>${u}</b><em>${grande(e.soma)}</em><span>${pl(e.total, 'obra', 'obras')}</span></button>`;
      let s = u.charCodeAt(0) * 7 + u.charCodeAt(1); const q = Math.min(26, Math.round(e.total / 10) + 4), z = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 - .5; };
      for (let i = 0; i < q; i++) { const a = (p.a + z() * 70 + 360) % 360, d = xy(a, Math.max(8, Math.min(46, p.r + z() * 22))); pts += `<i class="pt" style="left:${d[0]}%;top:${d[1]}%;animation-delay:${atraso(a)}"></i>`; }
    });
    $('pts').innerHTML = pts; $('rdUf').innerHTML = ufs; $('rdb').innerHTML = bts; $('rdL').innerHTML = `<b>${n}</b> obras abertas, <b>${grande(soma)}</b> somados`;
  }
  [$('rdUf'), $('rdb')].forEach(x => x.addEventListener('click', e => { const b = e.target.closest('[data-uf]'); if (b) trocaUf(b.dataset.uf, true); }));

  /* ---------- fecha em breve ---------- */
  function esteira() {
    const l = itens.slice().sort(ORD.fecha).filter(o => o.sobra >= 1).slice(0, 14); if (l.length < 4) return;
    const h = l.map(o => `<button type="button" data-t="${esc(o.t)}"><b>${o.uf}</b>${esc(o.m)} · ${esc(o.d)}<em>${sdm(sp(o.fim))}</em></button>`).join('');
    $('estF').innerHTML = h + h.replace(/<button /g, '<button tabindex="-1" aria-hidden="true" '); $('est').hidden = false;
  }
  $('estF').addEventListener('click', e => { const b = e.target.closest('button'), o = b && itens.find(x => x.t === b.dataset.t); if (!o) return; F.uf.clear(); F.uf.add(o.uf); F.fx.clear(); F.tp.clear(); F.pz = 0; F.q = $('fQ').value = ''; F.cid = o.m + '/' + o.uf; $('fOrd').value = 'fecha'; aplica(); vai($('obras')); });
  $('estP').addEventListener('click', function () { const p = $('est').classList.toggle('pausa'); this.setAttribute('aria-pressed', p); this.textContent = p ? 'Continuar' : 'Pausar'; });

  /* ---------- carga ---------- */
  function carrega(denovo) {
    return C.vitrine(denovo).then(v => {
      estados = v.estados; itens = v.itens;
      const c = {}; itens.forEach(o => { c[o.tipo] = (c[o.tipo] || 0) + 1; }); tipos = Object.keys(c).sort((a, b) => c[b] - c[a]);
      if (v.em) $('pF').textContent = 'conferido ' + C.quando(v);
      let antes = [...sel.keys()]; if (!antes.length) try { const g = JSON.parse(localStorage.getItem('cj_loja_sel') || 'null'); if (g && Date.now() - g.em < 7 * DIA) antes = g.t; } catch (_) { }
      const ob = QS.get('obra'); if (ob && !antes.includes(ob) && antes.length < LIM) antes.push(ob);
      sel.clear(); let foi = 0; antes.forEach(t => { const o = itens.find(x => x.t === t); if (o) sel.set(t, o); else foi++; });
      $('saiu').hidden = !foi; $('saiu').textContent = foi ? (foi === 1 ? 'Uma obra que você tinha escolhido saiu da lista' : foi + ' obras que você tinha escolhido saíram da lista') + ': fechou, parou ou mudou de prazo.' : '';
      guarda(); radar(); esteira(); aplica(); barra(); if (tela === 'ped') pintaPedido();
      if (ob && sel.has(ob)) { vis.sort((a, b) => (b.t === ob) - (a.t === ob)); pintaLista(); vai($('obras'), false); }
      else if (location.hash.length > 1) { const x = document.getElementById(location.hash.slice(1)); if (x) { if (x.tagName === 'DETAILS') x.open = true; vai(x, false); } }
    }).catch(e => {
      console.warn('vitrine', e); $('rdL').textContent = 'Radar de obras públicas: RJ, SP, MG e ES'; $('lisR').textContent = 'A lista não carregou.'; $('gra').removeAttribute('aria-busy');
      $('gra').innerHTML = '<li class="vaz"><h3>Não consegui carregar as obras agora</h3><p>Pode ser a conexão. Tente de novo ou peça a lista pelo WhatsApp.</p><div><button type="button" class="b" id="denovo">Tentar de novo</button><a class="b2" href="' + ZAP + '" target="_blank" rel="noopener">Chamar no WhatsApp</a></div></li>';
      $('denovo').addEventListener('click', () => { esqueleto(); carrega(); });
    });
  }
  function esqueleto() { $('gra').innerHTML = '<li class="fi esp" aria-hidden="true"></li>'.repeat(passo()); }
  function precos() {
    return api('/precos').then(l => {
      l.forEach(p => { P[p.pacote] = p; }); const a = P.avulso, p = P.p4, s = P.sob, pct = (a || p || {}).indicacao_desconto_pct;
      if (a) $('p1').textContent = rs(a.valor_centavos); if (p) { $('p4').textContent = rs(p.valor_centavos); $('p4n').textContent = rs(p.valor_centavos / (p.max_editais || 4)) + ' cada uma'; }
      if (s) { $('pS').textContent = rs(s.valor_centavos); $('encP').textContent = 'por ' + rs(s.valor_centavos); $('luP').textContent = ', por ' + rs(s.valor_centavos); } if (pct) $('indP').textContent = pct + '%';
      if (itens.length) pintaLista(); barra(); if (tela === 'ped') pintaPedido();
    }).catch(e => console.warn('precos', e));
  }

  (QS.get('uf') || '').toUpperCase().split(',').forEach(u => { if (UFS.includes(u)) F.uf.add(u); }); if (F.uf.size) $('avU').value = [...F.uf][0];
  (QS.get('fx') || '').split(',').forEach(f => { if (/^[0-6]$/.test(f)) F.fx.add(+f); }); // faixas de valor pelo endereço (página Para iniciantes)
  if (QS.get('q')) F.q = $('fQ').value = QS.get('q').slice(0, 60);
  $('fUf').addEventListener('click', () => { if (F.uf.size === 1) $('avU').value = [...F.uf][0]; });
  $('pE').textContent = 'até ' + sdm(ENT); $('d0').textContent = 'hoje, ' + sdm(sp(AGORA)); $('d1').textContent = 'até ' + sdm(ENT);
  const men = document.querySelector('.top .menu'); men.addEventListener('click', () => { men.setAttribute('aria-expanded', $('abas').classList.toggle('aberto')); });
  todos('a[href^="' + ZAP + '"]').forEach(a => { a.href = ZAP + '?text=' + encodeURIComponent('Olá! ' + (a.dataset.zap || 'Vim pela Loja de Licitações e quero saber mais.') + (DE ? ' (' + DE + ')' : '')); });
  (function () { let c = QS.get('ind'); try { c = c || localStorage.getItem('cj_loja_ind'); } catch (_) { } if (c) { $('cod').value = c.toUpperCase().slice(0, 20); $('opc').open = true; checaInd(); } })();
  if (history.state && history.state.v === 'ped') history.replaceState({ v: 'loja' }, '');
  addEventListener('resize', () => { if (innerWidth > 1060) fecha($('dFil')); barra(); });
  esqueleto(); precos(); carrega();
})();
