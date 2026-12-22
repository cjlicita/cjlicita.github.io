// Questionário do Radar: monta as escolhas, busca o CNPJ (BrasilAPI, dados públicos da Receita),
// mostra a prévia ao vivo e envia para o receptor (Apps Script), que grava na planilha Respostas.
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbwRPw1ueIs7tqE2ohBrAYz5EsTZPkE-phHAl1niXFksoEffb0HBREEV8TqEsuekksC12A/exec';
  var ZAP = '5524988176659';
  var UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
  var NOMES = {AC:'Acre',AL:'Alagoas',AP:'Amapá',AM:'Amazonas',BA:'Bahia',CE:'Ceará',DF:'Distrito Fed.',ES:'Espírito Santo',GO:'Goiás',MA:'Maranhão',MT:'Mato Grosso',MS:'M. G. do Sul',MG:'Minas Gerais',PA:'Pará',PB:'Paraíba',PR:'Paraná',PE:'Pernambuco',PI:'Piauí',RJ:'Rio de Janeiro',RN:'R. G. do Norte',RS:'R. G. do Sul',RO:'Rondônia',RR:'Roraima',SC:'Santa Catarina',SP:'São Paulo',SE:'Sergipe',TO:'Tocantins'};
  var REGIOES = [['Sudeste',['ES','MG','RJ','SP']],['Sul',['PR','RS','SC']],['Centro-Oeste',['DF','GO','MT','MS']],['Nordeste',['AL','BA','CE','MA','PB','PE','PI','RN','SE']],['Norte',['AC','AP','AM','PA','RO','RR','TO']]];
  var ESP = {
    'Obras e engenharia': ['Pavimentação e recapeamento','Terraplenagem','Drenagem e saneamento','Edificações','Reformas e manutenção predial','Pontes e obras de arte','Contenção de encostas','Calçadas e urbanização','Demolição','Sinalização viária','Projetos de engenharia'],
    'Instalações elétricas e iluminação pública': ['Iluminação pública','Instalações elétricas prediais','Subestações','Energia solar','SPDA (para-raios)','Manutenção elétrica','Redes de distribuição'],
    'Limpeza e conservação': ['Limpeza predial','Conservação','Portaria e recepção','Jardinagem','Copeiragem','Mão de obra terceirizada','Limpeza hospitalar'],
    'outro': []
  };
  var FAIXAS = [['Até R$ 150 mil',0,150000],['R$ 150 mil a 1,5 mi',150000,1500000],['R$ 1,5 a 5 mi',1500000,5000000],['Acima de R$ 5 mi',5000000,0]];
  var PORTAIS = ['Compras.gov.br','BLL Compras','BNC','Licitações-e (BB)','Portal de Compras Públicas','Nenhum ainda'];
  var MODAIS = ['Pregão eletrônico','Concorrência','Dispensa de licitação'];
  var AJUDAS = [['hab','Documentos e habilitação'],['jur','Apoio jurídico (impugnação, recurso)'],['lan','Disputa de lances por profissional'],['exi','Participação no êxito']];
  var LIMITE = {essencial: 3, profissional: 6, assessoria: 10};
  var tags = {faz: [], nao_faz: [], cidades: [], atestados_tipos: []};
  var cnpjInfo = {}, redesenha = {};

  function el(i) { return document.getElementById(i); }
  function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function vals(s) { return qa(s).map(function (i) { return i.value; }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function brl(n) { return 'R$ ' + Math.round(n).toLocaleString('pt-BR'); }
  function curto(n) { return n >= 1e9 ? 'R$ ' + (n / 1e9).toLocaleString('pt-BR', {maximumFractionDigits: 1}) + ' bi' : n >= 1e6 ? 'R$ ' + (n / 1e6).toLocaleString('pt-BR', {maximumFractionDigits: 1}) + ' mi' : n >= 1e3 ? 'R$ ' + Math.round(n / 1e3) + ' mil' : brl(n); }
  function num(id) { var d = el(id).value.replace(/\D/g, ''); return d ? parseInt(d, 10) : 0; }
  function pill(nome, val, txt, cls) { return '<label class="pill"><input type="checkbox" name="' + nome + '" value="' + esc(val) + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(txt) + '</label>'; }

  // ---- montar as escolhas ----
  el('ufs').innerHTML = UFS.map(function (u) { return '<label class="uf" title="' + NOMES[u] + '"><input type="checkbox" value="' + u + '"><b>' + u + '</b><small>' + NOMES[u] + '</small></label>'; }).join('');
  el('regioes').innerHTML = REGIOES.map(function (r, i) { return '<button type="button" class="rg" data-r="' + i + '">' + r[0] + '</button>'; }).join('')
    + '<button type="button" class="rg x" data-r="todos">Brasil todo</button><button type="button" class="rg x" data-r="limpar">Limpar</button>';
  el('faixas').innerHTML = FAIXAS.map(function (f, i) { return '<button type="button" class="rg" data-f="' + i + '">' + f[0] + '</button>'; }).join('');
  el('portais').innerHTML = PORTAIS.map(function (p) { return pill('portal', p, p); }).join('');
  el('modais').innerHTML = MODAIS.map(function (p) { return pill('modal', p, p); }).join('');
  el('ajudas').innerHTML = AJUDAS.map(function (a) { return '<label class="pill"><input type="checkbox" id="' + a[0] + '">' + esc(a[1]) + '</label>'; }).join('');

  function ramoEscolhido() { return (document.querySelector('input[name=ramo]:checked') || {value: 'Obras e engenharia'}).value; }
  function montaEsp() {
    var r = ramoEscolhido(), marcadas = vals('#esp input:checked');
    el('outroRamoBox').hidden = r !== 'outro';
    el('esp').parentNode.hidden = !ESP[r].length;
    el('esp').innerHTML = ESP[r].map(function (s) { return pill('esp', s, s); }).join('');
    qa('#esp input').forEach(function (i) { i.checked = marcadas.indexOf(i.value) >= 0; });
  }
  qa('input[name=ramo]').forEach(function (i) { i.addEventListener('change', function () { montaEsp(); calc(); }); });
  montaEsp();

  // ---- estados e faixas ----
  el('regioes').addEventListener('click', function (e) {
    var r = e.target.getAttribute && e.target.getAttribute('data-r'); if (r == null) return;
    var bx = qa('#ufs input');
    if (r === 'todos' || r === 'limpar') bx.forEach(function (b) { b.checked = r === 'todos'; });
    else { var lst = REGIOES[+r][1], alvo = bx.filter(function (b) { return lst.indexOf(b.value) >= 0; }), tudo = alvo.every(function (b) { return b.checked; }); alvo.forEach(function (b) { b.checked = !tudo; }); }
    calc();
  });
  el('faixas').addEventListener('click', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-f'); if (f == null) return;
    f = FAIXAS[+f]; el('vmin').value = f[1] ? brl(f[1]) : ''; el('vmax').value = f[2] ? brl(f[2]) : ''; calc();
  });

  // ---- campos em reais ----
  qa('.rs').forEach(function (i) {
    i.addEventListener('input', function () { var d = i.value.replace(/\D/g, ''); i.value = d ? brl(parseInt(d, 10)) : ''; });
  });
  el('whatsapp').addEventListener('input', function () {
    var d = this.value.replace(/\D/g, '').slice(0, 11);
    this.value = d.length > 6 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4) : d.length > 2 ? '(' + d.slice(0, 2) + ') ' + d.slice(2) : d;
  });
  el('cnpj').addEventListener('input', function () {
    var d = this.value.replace(/\D/g, '').slice(0, 14), f = d;
    if (d.length > 12) f = d.slice(0, 2) + '.' + d.slice(2, 5) + '.' + d.slice(5, 8) + '/' + d.slice(8, 12) + '-' + d.slice(12);
    else if (d.length > 8) f = d.slice(0, 2) + '.' + d.slice(2, 5) + '.' + d.slice(5, 8) + '/' + d.slice(8);
    else if (d.length > 5) f = d.slice(0, 2) + '.' + d.slice(2, 5) + '.' + d.slice(5);
    else if (d.length > 2) f = d.slice(0, 2) + '.' + d.slice(2);
    this.value = f;
    if (d.length === 14 && cnpjInfo.cnpj !== d) buscaCnpj();
  });

  // ---- etiquetas (palavras, cidades, atestados) ----
  qa('.tags').forEach(function (box) {
    var chave = box.getAttribute('data-t'), inp = box.querySelector('input');
    function desenha() {
      qa('[data-t="' + chave + '"] .tg').forEach(function (t) { t.remove(); });
      tags[chave].forEach(function (v) {
        var s = document.createElement('span'); s.className = 'tg'; s.textContent = v;
        var b = document.createElement('button'); b.type = 'button'; b.textContent = '×'; b.setAttribute('aria-label', 'Remover ' + v);
        b.onclick = function () { tags[chave].splice(tags[chave].indexOf(v), 1); desenha(); calc(); };
        s.appendChild(b); box.insertBefore(s, inp);
      });
    }
    function add() {
      inp.value.split(/[,;]/).forEach(function (p) { p = p.trim().slice(0, 60); if (p && tags[chave].indexOf(p) < 0 && tags[chave].length < 15) tags[chave].push(p); });
      inp.value = ''; desenha(); calc();
    }
    redesenha[chave] = desenha;
    box.addEventListener('click', function () { inp.focus(); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); }
      else if (e.key === 'Backspace' && !inp.value && tags[chave].length) { tags[chave].pop(); desenha(); calc(); }
    });
    inp.addEventListener('blur', add);
  });

  // ---- CNPJ: dados públicos da Receita ----
  function fmtCnae(c) { c = String(c).padStart(7, '0'); return c.slice(0, 4) + '-' + c.slice(4, 5) + '/' + c.slice(5); }
  function aplica(d, j) {
    var f = el('ficha'); f.hidden = false; f.className = 'ficha';
    cnpjInfo = {cnpj: d, razao: j.razao_social || '', municipio: (j.municipio || '') + (j.uf ? '/' + j.uf : ''), situacao: j.descricao_situacao_cadastral || ''};
    if (!el('empresa').value) el('empresa').value = j.nome_fantasia || j.razao_social || '';
    if (j.capital_social) el('capital').value = brl(j.capital_social);
    var porte = String(j.porte || j.descricao_porte || '').toUpperCase();
    if (j.opcao_pelo_mei) el('porte').value = 'MEI';
    else if (/MICRO/.test(porte)) el('porte').value = 'ME';
    else if (/PEQUENO/.test(porte)) el('porte').value = 'EPP';
    else if (porte) el('porte').value = 'Médio ou grande';
    var cn = [];
    if (j.cnae_fiscal) cn.push(fmtCnae(j.cnae_fiscal) + ' ' + (j.cnae_fiscal_descricao || ''));
    (j.cnaes_secundarios || []).forEach(function (c) { if (c.codigo) cn.push(fmtCnae(c.codigo) + ' ' + (c.descricao || '')); });
    if (cn.length) el('cnaes').value = cn.slice(0, 15).join('; ');
    var div = String(j.cnae_fiscal || '').padStart(7, '0').slice(0, 2), cl = String(j.cnae_fiscal || '').padStart(7, '0').slice(0, 4);
    var sug = cl === '4321' || cl === '4329' ? 'Instalações elétricas e iluminação pública' : ['41', '42', '43', '71'].indexOf(div) >= 0 ? 'Obras e engenharia' : ['81', '80'].indexOf(div) >= 0 ? 'Limpeza e conservação' : null;
    if (sug) { qa('input[name=ramo]').forEach(function (i) { i.checked = i.value === sug; }); montaEsp(); }
    if (j.uf && !vals('#ufs input:checked').length) qa('#ufs input').forEach(function (b) { if (b.value === j.uf) b.checked = true; });
    f.innerHTML = '<div class="fk">Receita Federal · ' + esc(cnpjInfo.situacao || 'consultado') + '</div><b>' + esc(j.razao_social || '') + '</b>'
      + '<div class="fl"><div><small>Sede</small>' + esc(cnpjInfo.municipio || '-') + '</div><div><small>Capital social</small>' + (j.capital_social ? esc(brl(j.capital_social)) : '-') + '</div>'
      + '<div><small>Atividade principal</small>' + esc(j.cnae_fiscal_descricao || '-') + '</div><div><small>Atividades</small>' + cn.length + ' CNAEs</div></div>';
    calc();
  }
  function buscaCnpj() {
    var d = el('cnpj').value.replace(/\D/g, ''), f = el('ficha');
    if (d.length !== 14) { f.hidden = false; f.className = 'ficha erro'; f.textContent = 'O CNPJ tem 14 números.'; return; }
    f.hidden = false; f.className = 'ficha'; f.innerHTML = '<div class="fk">Receita Federal</div>Buscando os dados do CNPJ...';
    fetch('https://brasilapi.com.br/api/cnpj/v1/' + d).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (j) {
      aplica(d, j);
    }).catch(function () {
      f.className = 'ficha erro'; f.textContent = 'Não achamos esse CNPJ agora. Sem problema: preencha os campos abaixo.';
    });
  }
  el('cnpjBusca').addEventListener('click', buscaCnpj);

  // ---- prévia e progresso ----
  function plano() { return (document.querySelector('input[name=plano]:checked') || {value: 'profissional'}).value; }
  function calc() {
    var ufs = vals('#ufs input:checked'), lim = LIMITE[plano()], r = ramoEscolhido();
    var ramoTxt = r === 'outro' ? el('outroRamo').value : r;
    qa('#regioes .rg[data-r]').forEach(function (b) { var i = b.getAttribute('data-r'); if (isNaN(+i)) return; b.classList.toggle('on', REGIOES[+i][1].every(function (u) { return ufs.indexOf(u) >= 0; })); });
    var vmin = num('vmin'), vmax = num('vmax');
    qa('#faixas .rg').forEach(function (b) { var f = FAIXAS[+b.getAttribute('data-f')]; b.classList.toggle('on', vmin === f[1] && vmax === f[2]); });
    el('ufNota').className = 'nota' + (ufs.length > lim ? ' alerta' : '');
    el('ufNota').textContent = ufs.length ? ufs.length + (ufs.length > 1 ? ' estados' : ' estado') + (ufs.length > lim ? ' · o plano escolhido inclui ' + lim + '; os demais entram como extra' : '') : '';
    var cap = num('capital'), pl = num('patrimonio'), base = Math.max(cap, pl), teto = base * 10;
    el('teto').hidden = !base;
    if (base) el('teto').innerHTML = 'Com ' + (pl > cap ? 'patrimônio líquido' : 'capital social') + ' de <b>' + brl(base) + '</b>, a empresa atende editais que pedem 10% até cerca de <b>' + curto(teto) + '</b>. Acima disso, o Radar avisa no próprio edital.';
    el('pvEmp').textContent = el('empresa').value.trim() || 'Sua empresa';
    var esp = vals('#esp input:checked');
    el('pvRamo').textContent = (r === 'outro' ? ramoTxt : ({'Obras e engenharia': 'Obras', 'Instalações elétricas e iluminação pública': 'Elétrica', 'Limpeza e conservação': 'Limpeza'})[r]) + (esp.length ? ' · ' + esp.length + ' especialidades' : '');
    el('pvUf').textContent = ufs.length ? (ufs.length > 6 ? ufs.slice(0, 6).join(', ') + ' +' + (ufs.length - 6) : ufs.join(', ')) : 'nenhum ainda';
    el('pvFaixa').textContent = vmin || vmax ? (vmin ? curto(vmin) : 'R$ 0') + ' a ' + (vmax ? curto(vmax) : 'sem teto') : '-';
    el('pvTeto').textContent = base ? curto(teto) : '-';
    el('pvPlano').textContent = {essencial: 'Essencial', profissional: 'Profissional', assessoria: 'Assessoria'}[plano()];
    var g = '', n = Math.min(ufs.length, 10);
    for (var i = 0; i < n; i++) { var a = (i * 137.5) * Math.PI / 180, rr = 14 + (i * 37 % 38); g += '<circle class="bp" cx="' + (60 + rr * Math.cos(a)).toFixed(1) + '" cy="' + (60 + rr * Math.sin(a)).toFixed(1) + '" r="3.2" style="animation-delay:' + (i * .25) + 's"/>'; }
    el('pvBlips').innerHTML = g;
    var req = [!!el('empresa').value.trim(), !!el('responsavel').value.trim(), !!el('email').value.trim(), ufs.length > 0,
      esp.length > 0 || tags.faz.length > 0 || r === 'outro', el('lgpd').checked];  // só o essencial conta
    var p = Math.round(100 * req.filter(Boolean).length / req.length);
    el('prog').style.width = p + '%'; el('pct').textContent = p + '%';
    el('zap').href = 'https://wa.me/' + ZAP + '?text=' + encodeURIComponent('Olá! Quero montar o meu Radar de Licitações.' + (el('empresa').value ? '\nEmpresa: ' + el('empresa').value : '') + (ufs.length ? '\nEstados: ' + ufs.join(', ') : ''));
  }
  document.addEventListener('input', calc); document.addEventListener('change', calc); calc();

  // ---- de onde veio (?de=instagram no link da bio) ----
  var DE = window.CJ_DE || '';
  var DE_CONHECEU = {instagram: 'Instagram', insta: 'Instagram', reel: 'Instagram', story: 'Instagram', linkedin: 'LinkedIn'};
  if (DE_CONHECEU[DE] && !el('conheceu').value) el('conheceu').value = DE_CONHECEU[DE];

  // ---- respostas salvas só neste aparelho (7 dias); some quando envia ou quando a pessoa pede ----
  var CHAVE = 'cj_quest', ABERTOS = '#form input:not([type=checkbox]):not([type=radio]):not(#hp), #form select, #form textarea', sujo = false, tSalva;
  function salva() {
    if (!sujo) return;
    var c = {}; qa(ABERTOS).forEach(function (i) { if (i.id && i.value) c[i.id] = i.value; });
    try { localStorage.setItem(CHAVE, JSON.stringify({t: Date.now(), c: c, tags: tags, info: cnpjInfo, ramo: ramoEscolhido(), plano: plano(), ufs: vals('#ufs input:checked'),
      esp: vals('#esp input:checked'), portal: vals('input[name=portal]:checked'), modal: vals('input[name=modal]:checked'), ajudas: AJUDAS.map(function (a) { return a[0]; }).filter(function (a) { return el(a).checked; })})); } catch (_) {}
  }
  function apaga() { clearTimeout(tSalva); sujo = false; try { localStorage.removeItem(CHAVE); } catch (_) {} }
  function marca(sel, lista) { qa(sel).forEach(function (i) { i.checked = (lista || []).indexOf(i.value) >= 0; }); }
  function recupera() {
    var g; try { g = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (_) {}
    if (!g) return;
    if (!g.t || Date.now() - g.t > 7 * 864e5) return apaga();
    try {
      marca('input[name=ramo]', [g.ramo]); montaEsp(); marca('input[name=plano]', [g.plano]);
      Object.keys(g.c || {}).forEach(function (k) { if (el(k)) el(k).value = g.c[k]; });
      Object.keys(tags).forEach(function (k) { tags[k] = (g.tags || {})[k] || []; if (redesenha[k]) redesenha[k](); });
      marca('#ufs input', g.ufs); marca('#esp input', g.esp); marca('input[name=portal]', g.portal); marca('input[name=modal]', g.modal);
      (g.ajudas || []).forEach(function (a) { if (el(a)) el(a).checked = true; });
      cnpjInfo = g.info || {}; el('salvo').hidden = false; sujo = true; calc();
    } catch (e) { console.warn('respostas salvas', e); apaga(); }
  }
  ['input', 'change'].forEach(function (ev) { el('form').addEventListener(ev, function () { sujo = true; clearTimeout(tSalva); tSalva = setTimeout(salva, 400); }); });
  el('form').addEventListener('click', function (ev) { if (ev.target.closest('.rg,.tg')) { sujo = true; clearTimeout(tSalva); tSalva = setTimeout(salva, 400); } });
  addEventListener('pagehide', salva);
  el('limpar').addEventListener('click', function () { apaga(); el('form').reset(); location.reload(); });
  recupera();
  // a consulta por CNPJ do topo entrega os dados já buscados
  window.CJ_PREENCHE = function (d, j) { el('cnpj').value = el('cqCnpj') ? el('cqCnpj').value : d; aplica(d, j); sujo = true; salva(); };

  // ---- envio ----
  function dados(proto) {
    var r = ramoEscolhido(), faz = vals('#esp input:checked').concat(tags.faz);
    return {v: 2, protocolo: proto, quando: new Date().toISOString(), origem: 'cjlicita.github.io' + (DE ? '/' + DE : ''),
      empresa: el('empresa').value.trim(), cnpj: el('cnpj').value.trim(), responsavel: el('responsavel').value.trim(), whatsapp: el('whatsapp').value.trim(), email: el('email').value.trim(),
      porte: el('porte').value, capital: num('capital') ? String(num('capital')) : '', cnaes: el('cnaes').value.trim(), ramo: r === 'outro' ? el('outroRamo').value : r,
      servicos_adicionais: [], servicos_escritos: [], ufs: vals('#ufs input:checked'), valor_min: num('vmin') ? String(num('vmin')) : '', valor_max: num('vmax') ? String(num('vmax')) : '',
      propostas_mes: parseInt(el('avl').value, 10) || 0, contratos_ativos: parseInt(el('ges').value, 10) || 0,
      habilitacao: el('hab').checked, juridico: el('jur').checked, lances: el('lan').checked, exito: el('exi').checked,
      faturamento: el('fat').value, balanco: el('bal').value, resp_tecnico: el('rt').value, atestados: el('ate').value, sicaf: el('sicaf').value, cert_digital: el('cert').value,
      experiencia: el('exp').value, desconto_max: el('desc').value, portais: vals('input[name=portal]:checked'), modalidades: vals('input[name=modal]:checked'), evitar: el('evitar').value.trim(),
      contato_pref: el('cpref').value, inicio: el('inicio').value, conheceu: el('conheceu').value,
      plano: {essencial: 'Radar Essencial', profissional: 'Radar Profissional', assessoria: 'Radar Assessoria'}[plano()], total_mensal: 0, obs: el('obs').value.trim(),
      consentimento: el('lgpd').checked, hp: el('hp').value,
      patrimonio: num('patrimonio') ? String(num('patrimonio')) : '', cidades: tags.cidades, faz: faz, nao_faz: tags.nao_faz, atestados_tipos: tags.atestados_tipos,
      razao_social: cnpjInfo.razao || '', municipio_sede: cnpjInfo.municipio || '', situacao_cnpj: cnpjInfo.situacao || ''};
  }
  function falha(msg, id) { var er = el('erro'); er.textContent = msg; if (id) { el(id).classList.add('invalido'); el(id).focus(); setTimeout(function () { el(id).classList.remove('invalido'); }, 2500); } }
  var protocolo = null;
  el('form').addEventListener('submit', function (ev) {
    ev.preventDefault(); el('erro').textContent = '';
    protocolo = protocolo || 'R-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    var d = dados(protocolo);
    if (d.hp) return;
    if (!d.empresa) return falha('Preencha o nome da empresa.', 'empresa');
    if (!d.responsavel) return falha('Preencha o seu nome.', 'responsavel');
    if (!d.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return falha('Confira o e-mail: é nele que chega o teste do Radar.', 'email');
    if (d.whatsapp && d.whatsapp.replace(/\D/g, '').length < 10) return falha('Confira o WhatsApp: informe o DDD e o número.', 'whatsapp');
    if (d.cnpj && d.cnpj.replace(/\D/g, '').length !== 14) return falha('Confira o CNPJ: ele tem 14 números. Pode deixar em branco.', 'cnpj');
    if (!d.ufs.length) { el('ufs').scrollIntoView({behavior: 'smooth', block: 'center'}); return falha('Marque pelo menos um estado.'); }
    if (d.valor_min && d.valor_max && +d.valor_min > +d.valor_max) return falha('O valor mínimo está maior que o máximo.', 'vmin');
    if (!d.consentimento) return falha('Marque a autorização para enviarmos as respostas.');
    var b = el('enviar'); b.disabled = true; b.textContent = 'Enviando...';
    var corpo = JSON.stringify(d);
    function pronto() {
      apaga();
      el('okNome').textContent = d.responsavel.split(' ')[0]; el('okMail').textContent = d.email; el('proto').textContent = d.protocolo;
      document.querySelector('.qin').hidden = true; el('okbox').hidden = false; el('prog').style.width = '100%'; el('pct').textContent = '100%';
      el('f').scrollIntoView({behavior: 'smooth'});
    }
    function deuErro() { b.disabled = false; b.textContent = 'Enviar e testar o Radar'; falha('Não foi possível enviar agora. Tente de novo ou fale com a gente no WhatsApp.'); }
    fetch(ENDPOINT, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: corpo})
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok) pronto(); else deuErro(); })
      .catch(function () {  // resposta ilegível (CORS): manda de novo sem ler; o receptor ignora protocolo repetido
        fetch(ENDPOINT, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: corpo}).then(pronto).catch(deuErro);
      });
  });
})();
