/* Página do pedido (/loja/obrigado/): confere o pagamento e mostra em que etapa o pedido está. 30/12/2026.
   O endereço chega do pagamento com ?order_nsu=&transaction_nsu=&slug= ; do e-mail, com ?codigo=. */
(function () {
  'use strict';
  const C = window.CJ_OBRAS, $ = i => document.getElementById(i), q = new URLSearchParams(location.search), ZAP = 'https://wa.me/5524988176659';
  const NOME = { avulso: 'Por obra', p4: 'Pacote 4', sob: 'Sob encomenda' }, SITU = { pago: 'pago', em_leitura: 'em leitura', entregue: 'entregue', cancelado: 'cancelado' };
  const le = k => { try { return localStorage.getItem(k); } catch (_) { return null; } }, grava = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (_) { } };
  const cod = (q.get('order_nsu') || q.get('codigo') || le('cj_loja_pedido') || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 24);
  let tent = 0, link = '';

  /* etapas: feito | agora | depois */
  function etapas(n, quando) {
    [...$('tl').children].forEach((li, i) => { li.className = i < n ? 'ok' : i === n ? 'ag' : ''; li.setAttribute('aria-current', i === n ? 'step' : 'false'); });
    if (quando) { $('tData').textContent = 'até ' + quando; $('cData').textContent = quando; }
  }
  function diz(t, p) { $('tit').textContent = t; $('txt').textContent = p; }
  function dataEntrega(j) { // data do pagamento: a do servidor; sem ela, a primeira vez que este aparelho viu "pago"
    let t = j.pago_em ? Date.parse(j.pago_em) : 0;
    if (!t) { const k = 'cj_pago_' + j.codigo; t = +le(k) || Date.now(); grava(k, String(t)); }
    return C.sdm(C.entrega(t));
  }
  function indica(j) {
    if (!j.cod_indicacao) return;
    link = location.origin + '/loja/?ind=' + encodeURIComponent(j.cod_indicacao);
    $('indCod').textContent = j.cod_indicacao; $('indPct').textContent = j.indicacao_desconto_pct + '%';
    $('indZap').href = 'https://wa.me/?text=' + encodeURIComponent('Uso a Cj Licita para achar obra pública com o edital já lido e o parecer. Com meu código ' + j.cod_indicacao + ' você ganha ' + j.indicacao_desconto_pct + '% na primeira compra: ' + link);
    $('indica').hidden = false;
  }
  function mostra(j) {
    $('cod').textContent = j.codigo; $('pc').textContent = NOME[j.pacote] || j.pacote; $('ne').textContent = j.editais || 'a gente procura';
    $('vl').textContent = 'R$ ' + (j.valor_centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
    $('zap').href = ZAP + '?text=' + encodeURIComponent('Olá! É sobre o pedido ' + j.codigo + ' da Loja de Licitações.');
    const pago = ['pago', 'em_leitura', 'entregue'].includes(j.status);
    $('st').textContent = SITU[j.status] || 'aguardando o pagamento'; $('st').className = pago ? 'v' : 'a';
    if (j.status === 'cancelado') { etapas(-1); diz('Este pedido foi cancelado.', 'Se foi engano, fale com a gente no WhatsApp ou escolha as obras de novo na Loja.'); return true; }
    if (!pago) return false;
    const d = dataEntrega(j); grava('cj_loja_sel', null); // o carrinho já virou pedido
    if (j.status === 'entregue') { etapas(4); $('tData').textContent = 'enviado'; $('cData').textContent = 'enviado'; $('cData').previousElementSibling.textContent = 'Parecer'; diz('Parecer entregue.', 'Ele está no e-mail informado no pedido. Seguimos conferindo o edital todos os dias, até a sessão.'); }
    else { etapas(2, d); diz('Pagamento confirmado.', (j.editais > 1 ? 'Os editais entraram' : 'O edital entrou') + ' na fila de leitura. O parecer chega no seu e-mail até ' + d + '.'); }
    indica(j); return true;
  }
  function ver() {
    if (!cod) { etapas(-1); diz('Não achei o número do pedido.', 'Mande o comprovante no WhatsApp e a gente localiza.'); $('st').textContent = 'sem número'; return; }
    const p = 'codigo=' + encodeURIComponent(cod) + (q.get('transaction_nsu') ? '&transaction_nsu=' + encodeURIComponent(q.get('transaction_nsu')) + '&slug=' + encodeURIComponent(q.get('slug') || '') : '');
    C.api('/status?' + p).then(j => {
      if (mostra(j)) return;
      etapas(1);
      if (++tent < 6) return void setTimeout(ver, 5000);
      diz('Ainda não vimos o pagamento.', 'Pix pode levar alguns minutos. Guarde o comprovante; se o e-mail não chegar em 1 hora, fale com a gente.'); $('denovo').hidden = false;
    }).catch(e => {
      console.warn('pedido', e); etapas(1);
      if (e.cod === 'nao_encontrado') diz('Não achei o pedido ' + cod + '.', 'Confira o número no e-mail ou fale com a gente no WhatsApp.');
      else { diz('Não consegui conferir agora.', 'O seu pagamento não se perde. Tente de novo em instantes ou fale com a gente informando o pedido ' + cod + '.'); $('denovo').hidden = false; }
    });
  }
  $('denovo').addEventListener('click', () => { $('denovo').hidden = true; tent = 0; diz('Conferindo o pagamento…', 'Isso leva poucos segundos.'); ver(); });
  $('bCop').addEventListener('click', () => (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => { $('bCop').textContent = 'Link copiado'; setTimeout(() => { $('bCop').textContent = 'Copiar o link'; }, 2500); }, () => prompt('Copie o link:', link)));
  ver();
})();
