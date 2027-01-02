/* Para iniciantes: "em que andar a sua empresa está?" e os portais por estado. 02/01/2027.
   A conta roda no aparelho de quem visita: nada é enviado nem guardado. O WhatsApp só abre se a pessoa tocar no botão. */
(function () {
  'use strict';
  const $ = i => document.getElementById(i), est = $('est'), ZAP = 'https://wa.me/5524988176659'; if (!est) return;
  const todos = (s, r) => [...(r || document).querySelectorAll(s)], C = window.CJ_OBRAS, pl = (n, um, mais) => n + ' ' + (n === 1 ? um : mais);

  /* capital ou patrimônio, em R$ mil. O edital pode pedir até 10% do valor da obra (Lei 14.133, art. 69, § 4º) */
  const PASSO = [0, 10, 20, 30, 50, 80, 100, 150, 200, 300, 500, 800, 1000, 1500, 2000];
  const reais = v => v >= 1000 ? 'R$ ' + (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + (v < 2000 ? ' milhão' : ' milhões') : v ? 'R$ ' + v + ' mil' : 'R$ 0';
  const IT = { // nome curto e onde a página explica o caminho
    cnpj: ['atividade de obra no CNPJ', ''], cert: ['certidões em dia', '#certidao'], bal: ['balanço assinado', '#empresa-nova'], portal: ['cadastro em um portal', '#portais'],
    crea: ['registro no CREA ou no CAU', '#sem-engenheiro'], cat: ['responsável técnico com CAT', '#sem-engenheiro'], atest: ['atestado no nome da empresa', '#sem-atestado'],
    caixa: ['caixa até a primeira medição', ''], quant: ['atestado com a quantidade pedida', '#sem-atestado'], gar: ['seguradora ou banco para a garantia', '#garantia']
  };
  /* quem entra em cada andar vem da leitura de 119 editais em 02/01/2027: atestado da empresa aparece em 8 de cada 10, mesmo em obra pequena; garantia para entrar na disputa, em 5 de cada 10 das grandes */
  const AND = [ // cap: o patrimônio tem de passar deste valor, em R$ mil (10% do piso da faixa)
    { nome: 'a fundação', pede: ['cnpj', 'cert', 'bal', 'portal'], cap: -1 },
    { nome: 'obra pequena', pede: ['crea', 'cat', 'atest'], cap: 0, de: 0, ate: 1000, um: 'obra pequena aberta', mais: 'obras pequenas abertas' },
    { nome: 'obra média', pede: ['quant', 'caixa'], cap: 100, de: 1000, ate: 5000, um: 'obra média aberta', mais: 'obras médias abertas' },
    { nome: 'obra grande', pede: ['gar'], cap: 500, de: 5000, ate: 1e9, um: 'obra grande aberta', mais: 'obras grandes abertas' }];
  const faixas = (de, ate) => C ? C.FX.map((x, i) => x[0] / 1e3 >= de && x[0] / 1e3 < ate ? i : -1).filter(i => i >= 0) : [];
  const cx = todos('input[type=checkbox]', est), cap = $('cap'), zap2 = $('estZ2'); let porFx = null;

  function estado() {
    const tem = new Set(cx.filter(c => c.checked).map(c => c.name)), v = PASSO[+cap.value]; let n = -1;
    for (const a of AND) { if (a.pede.every(k => tem.has(k)) && v > a.cap) n++; else break; }
    const px = AND[n + 1], falta = px ? px.pede.filter(k => !tem.has(k)).map(k => IT[k]) : [];
    if (px && v <= px.cap) falta.push([px.cap ? 'patrimônio acima de ' + reais(px.cap) : 'algum capital ou patrimônio', '#patrimonio']);
    return { tem, v, n, px, falta, vazio: !tem.size && !v };
  }
  function recado(e) { // só nomes dos itens: o valor do patrimônio não vai no endereço
    const ja = [...e.tem].map(k => IT[k][0]);
    return 'Olá! Fiz o teste da página Para iniciantes. Resultado: ' + (e.n < 0 ? 'ainda na fundação' : e.n === 0 ? 'fundação pronta' : AND[e.n].nome + ' ao alcance') + '.' +
      (ja.length ? ' Já tenho: ' + ja.join(', ') + '.' : '') + (e.falta.length ? ' Falta: ' + e.falta.map(f => f[0]).join(', ') + '.' : '') + ' Quero saber por onde começar.';
  }
  function pinta() {
    const e = estado(), teto = e.v * 10, a = AND[e.n];
    todos('[data-p]', est).forEach(x => x.classList.toggle('on', e.tem.has(x.dataset.p)));
    todos('[data-cap]', est).forEach(x => x.classList.toggle('on', e.v > +x.dataset.cap));
    todos('[data-an]', est).forEach(x => x.classList.toggle('on', e.n >= +x.dataset.an));
    cap.style.setProperty('--p', +cap.value / (PASSO.length - 1) * 100 + '%'); cap.setAttribute('aria-valuetext', reais(e.v)); $('capO').textContent = reais(e.v);
    $('capP').innerHTML = e.v ? 'O edital pode pedir até 10% do valor da obra: com isso a empresa passa em obra de até <b>' + reais(teto) + '</b>.' : 'O edital pode pedir até 10% do valor da obra. Arraste para ver até onde a empresa chega.';
    /* cota do patrimônio: cada andar do desenho tem 58 de altura e vale a sua faixa de valor */
    const h = 58 * (teto <= 1000 ? teto / 1000 : teto <= 5000 ? 1 + (teto - 1000) / 4000 : Math.min(3, 2 + (teto - 5000) / 10000));
    $('ctV').style.transform = 'scaleY(' + h / 174 + ')'; $('ctP').style.transform = 'translateY(' + -h + 'px)'; $('ctT').textContent = e.v ? 'alcance: ' + reais(teto) : ''; $('ctG').style.opacity = e.v ? 1 : 0;

    const q = e.falta.length, T = $('estT'), P = $('estP');
    if (e.vazio) { T.textContent = 'Marque o que a empresa já tem'; P.textContent = 'Cada item acende uma parte do prédio. O tracejado é o que ainda falta construir.'; }
    else if (e.n < 0) { T.textContent = 'A fundação ainda está aberta'; P.textContent = 'Quase todo edital começa por estes quatro documentos. Feche a fundação antes de gastar com proposta.'; }
    else if (e.n === 0) { T.textContent = 'Fundação pronta'; P.textContent = 'A empresa já consegue se apresentar. Agora é a parte técnica que abre a porta da obra pequena.'; }
    else { T.textContent = a.nome[0].toUpperCase() + a.nome.slice(1) + ' ao alcance'; P.textContent = (teto > a.ate ? 'O patrimônio já cobre obra de até ' + reais(teto) + '; o que segura é a lista abaixo. ' : 'Pelo patrimônio, obras de até ' + reais(teto) + '. ') + (e.tem.has('quant') ? 'Cada edital tem as suas exigências: confira antes de montar a proposta.' : 'Confira a quantidade mínima: 6 em cada 10 editais pedem que o atestado mostre um volume já feito.'); }
    $('estF').hidden = e.vazio || !q; $('estFt').textContent = e.n < 0 ? 'Falta para fechar a fundação:' : 'Falta para chegar em ' + (e.px || {}).nome + ':';
    $('estL').innerHTML = e.falta.map(f => '<li>' + (f[1] ? '<a href="' + f[1] + '">' + f[0] + '</a>' : f[0]) + '</li>').join('');
    $('estM').textContent = e.vazio ? 'Marque o que a empresa já tem' : q ? pl(q, 'item falta', 'itens faltam') + ' para ' + e.px.nome : 'Obra grande ao alcance';

    const z = ZAP + '?text=' + encodeURIComponent(recado(e)), loja = $('estV'), zb = $('estZ');
    if (!e.vazio) { zb.href = z; if (zap2) zap2.href = z; }
    zb.hidden = e.vazio; zb.className = e.n > 0 ? 'b2' : 'b'; loja.hidden = e.n < 1; $('estE').hidden = e.n > 0;
    if (e.n > 0) { const f = faixas(a.de, Math.min(teto, a.ate)), n = porFx ? f.reduce((s, i) => s + (porFx[i] || 0), 0) : 0; loja.href = '/loja/' + (f.length ? '?fx=' + f.join(',') : '') + '#obras'; loja.textContent = n ? 'Ver ' + pl(n, a.um, a.mais) : 'Ver obras desse tamanho'; }
  }
  est.addEventListener('input', pinta);
  $('estR0').addEventListener('click', () => { cx.forEach(c => { c.checked = false; }); cap.value = 0; pinta(); cx[0].focus(); });
  document.addEventListener('DOMContentLoaded', pinta); addEventListener('pageshow', pinta); pinta();

  /* no celular, o botão flutuante sai da frente enquanto um botão de WhatsApp da própria página está à vista: ele cobria o texto e manda outra mensagem */
  addEventListener('DOMContentLoaded', () => {
    const w = $('wpp'), vis = new Set(); if (!w || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(l => { l.forEach(e => vis[e.isIntersecting ? 'add' : 'delete'](e.target)); w.classList.toggle('sai', vis.size > 0); });
    [$('estZ'), zap2].forEach(b => b && io.observe(b));
  });

  /* quantas obras de cada tamanho há agora; se a lista não vier, fica a contagem com data que já está na página */
  if (C) C.vitrine().then(v => {
    if (!v.itens.length) return; porFx = {}; v.itens.forEach(o => { porFx[o.f] = (porFx[o.f] || 0) + 1; });
    [['nPeq', 1], ['nMed', 2], ['nGra', 3]].forEach(([i, k]) => { $(i).textContent = faixas(AND[k].de, AND[k].ate).reduce((s, f) => s + (porFx[f] || 0), 0); });
    $('nEm').textContent = 'conferido no PNCP ' + C.quando(v); pinta();
  }).catch(e => console.warn('iniciantes: fica a contagem com data', e));

  /* portais por estado: em dourado, os cadastros que juntos alcançam 60% das obras */
  const D = JSON.parse($('ptD').textContent), ops = $('ptO'), NOME = { BR: 'dos quatro estados', RJ: 'do Rio de Janeiro', SP: 'de São Paulo', MG: 'de Minas Gerais', ES: 'do Espírito Santo' };
  const EXT = ['', 'Um cadastro já alcança', 'Dois cadastros alcançam', 'Três cadastros alcançam', 'Quatro cadastros alcançam', 'Cinco cadastros alcançam'];
  function portais(u) {
    const d = D[u], mx = d.l[0][1]; let s = 0, k = 0; while (s / d.t < .6) s += d.l[k++][1];
    const resto = d.t - d.l.reduce((a, x) => a + x[1], 0), pc = n => Math.round(n / d.t * 100);
    $('ptL').innerHTML = d.l.map((x, i) => '<li' + (i < k ? ' class="on"' : '') + '><span>' + x[0] + '</span><i style="--v:' + x[1] / mx * 100 + '"></i><b>' + pc(x[1]) + '%<small>' + pl(x[1], 'obra', 'obras') + '</small></b></li>').join('') +
      (resto ? '<li class="ou"><span>Outros portais</span><i style="--v:' + resto / mx * 100 + '"></i><b>' + pc(resto) + '%<small>' + pl(resto, 'obra', 'obras') + '</small></b></li>' : '');
    $('ptM').textContent = EXT[k] + ' ' + pc(s) + '% das obras ' + NOME[u] + '.';
    todos('button', ops).forEach(b => b.setAttribute('aria-pressed', b.dataset.u === u));
  }
  ops.addEventListener('click', e => { const b = e.target.closest('button'); if (b) portais(b.dataset.u); }); portais('BR');
})();
