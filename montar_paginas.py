"""Monta as páginas internas do site a partir de _paginas/*.html (topo e rodapé iguais em todas).

Uso: python montar_paginas.py   (gera <pagina>/index.html e sitemap.xml; log no terminal)
Domínio: troque DOMINIO abaixo quando o domínio próprio estiver no ar (ver DOMINIO.md).
"""
from __future__ import annotations

import datetime as dt
import html
import json
import logging
import pathlib
import re
import sys
import unicodedata

DOMINIO = "https://cjlicita.github.io"
RAIZ = pathlib.Path(__file__).resolve().parent
ZAP = "https://wa.me/5524988176659"
# Mesma ordem do menu em index.html e loja/index.html (páginas próprias: mudou aqui, mude lá).
ABAS = [("/loja/", "Loja"), ("/como-funciona/", "Como funciona"), ("/planos/", "Planos"), ("/iniciantes/", "Para iniciantes"),
        ("/o-que-fazemos/", "Fazemos e não fazemos"), ("/perguntas/", "Perguntas")]
VCSS = 8  # versão do site.css no endereço (muda quando o estilo muda, para o navegador baixar de novo)

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
log = logging.getLogger("paginas")

TOPO = """<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titulo} · Cj Licita</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#FAF7F0">
<link rel="canonical" href="{dominio}{rota}">
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Cj Licita">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="{titulo} · Cj Licita">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{dominio}/capa-v3.png">
<meta property="og:url" content="{dominio}{rota}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=JetBrains+Mono:wght@500;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/site.css?v={vcss}">
{css}<script>document.documentElement.className="js"</script>
{ld}</head>
<body>
<a class="pula" href="#conteudo">Pular para o conteúdo</a>
<header class="top"><div class="in">
  <a class="mk" href="/"><img src="/logo-cj.png" alt="" width="38" height="38">Cj Licita</a>
  <button class="menu" type="button" aria-expanded="false" aria-controls="abas">Menu</button>
  <nav id="abas">{abas}<a class="nb" href="/#f">Testar o Radar</a></nav>
</div></header>
<main id="conteudo">
"""

RODAPE = """</main>
<footer class="rodape">
  <div class="in">
    <div>
      <div class="mk"><img src="/logo-cj.png" alt="" width="34" height="34">Cj Licita</div>
      <p>Radar de licitações de obra e engenharia, com o edital lido e parecer de quem é da área. CJ Soluções Administrativas.</p>
    </div>
    <div><b>O serviço</b>{abas_rod}<a href="/#f">Testar o Radar</a></div>
    <div><b>Contato</b><a href="{zap}" target="_blank" rel="noopener">WhatsApp (24) 98817-6659</a>
      <a href="mailto:cjlicitacoes@gmail.com">cjlicitacoes@gmail.com</a><a href="https://instagram.com/cjlicita" target="_blank" rel="noopener">Instagram @cjlicita</a>
      <a href="/privacidade/">Privacidade e dados</a><a href="/condicoes/">Condições da Loja</a></div>
  </div>
  <div class="fim"><span>© {ano} Cj Licita · Dados de licitação: PNCP (Portal Nacional de Contratações Públicas)</span><span>Nenhum resultado é garantido: o Radar ajuda a decidir, quem disputa é a sua empresa.</span></div>
</footer>
<a class="wpp" id="wpp" href="{zap}" target="_blank" rel="noopener" aria-label="Falar com a Cj Licita no WhatsApp">
  <i><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2a13.2 13.2 0 0 0 6.6 1.7c7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.9-1.6l-.4-.3-3.8 1.2 1.2-3.7-.3-.4a10.5 10.5 0 0 1-1.7-5.8C5.1 10 10 5.2 16 5.2S26.9 10 26.9 15.8 22 26.4 16 26.4zm6-7.9c-.3-.2-1.9-1-2.2-1.1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5 1-1.8.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 2.2.9 3 1 4.1.8.7-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg></i>
  <span>Falar no WhatsApp</span>
</a>
<script src="/de.js?v=1"></script>
<script>
(function(){{
  var b=document.querySelector('.top .menu'),n=document.getElementById('abas');
  b.addEventListener('click',function(){{var a=n.classList.toggle('aberto');b.setAttribute('aria-expanded',a);}});
  var t='Olá! Vim pelo site ({rota}'+(window.CJ_DE?', '+window.CJ_DE:'')+') e quero saber mais sobre o Radar de Licitações.';
  document.querySelectorAll('a[href^="{zap}"]').forEach(function(a){{a.href='{zap}?text='+encodeURIComponent(a.dataset.zap?'Olá! '+a.dataset.zap+(window.CJ_DE?' ('+window.CJ_DE+')':''):t);}});
}})();
</script>
</body>
</html>
"""


def ler(arq: pathlib.Path) -> tuple[dict, str]:
    """Cabeçalho 'chave: valor' até a primeira linha '---', depois o corpo."""
    cab, corpo = arq.read_text(encoding="utf-8").split("\n---\n", 1)
    meta = dict(l.split(":", 1) for l in cab.strip().splitlines())
    return {k.strip(): v.strip() for k, v in meta.items()}, corpo


def dados_faq(corpo: str) -> str:
    """Perguntas e respostas em formato que buscadores e assistentes de IA leem (schema.org FAQPage)."""
    pares = re.findall(r"<details><summary>(.*?)</summary><div>(.*?)</div></details>", corpo, re.S)
    if len(pares) < 3:
        return ""
    limpo = lambda t: html.unescape(re.sub(r"<[^>]+>", "", t)).strip()
    faq = [{"@type": "Question", "name": limpo(p), "acceptedAnswer": {"@type": "Answer", "text": limpo(r)}} for p, r in pares]
    dados = json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": faq}, ensure_ascii=False)
    return f'<script type="application/ld+json">{dados.replace("</", "<\\/")}</script>\n'


def tabelas(corpo: str) -> str:
    """No celular cada linha da tabela vira um cartão: a célula leva o nome da coluna em data-l e os papéis de tabela
    (role), porque mudar o display faz o leitor de tela perder a tabela."""
    def uma(m: re.Match) -> str:
        t = m[0]
        cab = [html.unescape(re.sub(r"<[^>]+>", "", c)).strip() for c in re.findall(r"<th[^>]*>(.*?)</th>", re.search(r"<thead>.*?</thead>", t, re.S)[0], re.S)]
        def linha(l: re.Match) -> str:
            n = [0]
            def cel(c: re.Match) -> str:
                n[0] += 1
                if len(cab) < 3:  # com uma coluna só de resposta, repetir o nome dela em cada cartão não ajuda
                    return f'<td role="cell"{c[1]}>'
                return f'<td role="cell" data-l="{html.escape(cab[n[0]], quote=True)}"{c[1]}>'
            return re.sub(r"<td([^>]*)>", cel, l[0])
        t = re.sub(r"<tbody>.*?</tbody>", lambda b: re.sub(r"<tr>.*?</tr>", linha, b[0], flags=re.S), t, flags=re.S)
        for a, b in (("<table", '<table role="table"'), ("<thead>", '<thead role="rowgroup">'), ("<tbody>", '<tbody role="rowgroup">'), ("<tr>", '<tr role="row">'),
                     ('<th scope="row">', '<th scope="row" role="rowheader">'), ("<th>", '<th role="columnheader">')):
            t = t.replace(a, b)
        return t
    return re.sub(r"<table.*?</table>", uma, corpo, flags=re.S)


def slug(t: str) -> str:
    t = unicodedata.normalize("NFD", html.unescape(re.sub(r"<[^>]+>", "", t))).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")[:60].rstrip("-")


def ids_faq(corpo: str) -> str:
    """Cada pergunta ganha um endereço próprio (/perguntas/#quanto-custa), para mandar o link da resposta."""
    return re.sub(r"<details><summary>(.*?)</summary>", lambda m: f'<details id="{slug(m[1])}"><summary>{m[1]}</summary>', corpo, flags=re.S)


def folha(meta: dict, n: int, total: int) -> str:
    """Carimbo com o índice da página, a partir de 'nesta: #id=Texto | #id=Texto' no cabeçalho do arquivo."""
    itens = [x.strip().split("=", 1) for x in meta.get("nesta", "").split("|") if "=" in x]
    if not itens:
        return ""
    lis = "".join(f'<a href="{html.escape(h)}"><i>{i}</i>{html.escape(t)}</a>' for i, (h, t) in enumerate(itens, 1))
    return f'<nav class="folha" aria-label="Nesta página"><p><b>Nesta página</b><span>folha {n} de {total}</span></p>{lis}</nav>'


def vendedor() -> dict:
    """Quem vende na Loja (Decreto 7.962/2013, art. 2º). Preencher vendedor.json antes de publicar."""
    v = json.loads((RAIZ / "vendedor.json").read_text(encoding="utf-8-sig"))
    for k, rotulo in (("nome", "nome completo"), ("documento", "CPF ou CNPJ"), ("endereco", "endereço")):
        if not v.get(k):
            log.warning("vendedor.json sem %s: a Loja sai sem esse dado", rotulo)
    return {k: html.escape(str(x).strip()) for k, x in v.items()}


def trocar_bloco(texto: str, novo: str) -> str:
    """Troca o que está entre <!--vendedor--> e <!--/vendedor-->."""
    return re.sub(r"(<!--vendedor-->).*?(<!--/vendedor-->)", lambda m: m[1] + novo + m[2], texto, flags=re.S)


def montar() -> int:
    v = vendedor()
    marca = "Cj Licita (CJ Soluções Administrativas)"
    dados = [x for x in (v["nome"], v["documento"]) if x]
    quem = f'{", ".join(dados)}, que atende pela marca {marca}.' if dados else f"{marca}."
    completo = (f"<p>{quem}<br>" + (f'{v["endereco"]}<br>' if v["endereco"] else "")
                + 'E-mail: <a href="mailto:cjlicitacoes@gmail.com">cjlicitacoes@gmail.com</a> · WhatsApp (24) 98817-6659</p>')
    curto = '<span class="vend">Vendido por ' + " · ".join([x for x in (*dados, v["endereco"]) if x] or [marca]) + "</span>"
    for nome in ("loja/index.html", "loja/obrigado/index.html"):
        arq = RAIZ / nome
        t = arq.read_bytes().decode("utf-8")
        arq.write_bytes(trocar_bloco(t, curto).encode("utf-8"))
    ano = dt.date.today().year
    rotas = ["/"]
    paginas = sorted((RAIZ / "_paginas").glob("*.html"))
    ordem = [r.strip("/") for r, _ in ABAS]
    folhas = sorted((p.stem for p in paginas), key=lambda x: ordem.index(x) if x in ordem else 99)
    for arq in paginas:
        try:
            meta, corpo = ler(arq)
            corpo = trocar_bloco(corpo, completo)
            rota = f"/{arq.stem}/"
            abas = "".join(f'<a href="{r}"{" aria-current=\"page\"" if r == rota else ""}>{t}</a>' for r, t in ABAS)
            abas_rod = "".join(f'<a href="{r}">{t}</a>' for r, t in ABAS)
            esc = {k: html.escape(v, quote=True) for k, v in meta.items()}
            ld = dados_faq(corpo)
            css = f'<link rel="stylesheet" href="/{esc["css"]}">\n' if meta.get("css") else ""  # estilo só desta página
            corpo = ids_faq(tabelas(corpo)).replace("<!--folha-->", folha(meta, folhas.index(arq.stem) + 1, len(folhas)))
            pag = (TOPO.format(titulo=esc["titulo"], desc=esc["descricao"], dominio=DOMINIO, rota=rota, abas=abas, ld=ld, css=css, vcss=VCSS)
                   + corpo.strip() + "\n"
                   + RODAPE.format(abas_rod=abas_rod, zap=ZAP, ano=ano, rota=arq.stem))
            saida = RAIZ / arq.stem / "index.html"
            saida.parent.mkdir(exist_ok=True)
            saida.write_text(pag, encoding="utf-8")
            rotas.append(rota)
            log.info("ok %s (%d bytes)", rota, len(pag))
        except Exception as e:  # uma página com erro não derruba as outras
            log.error("falhou %s: %s", arq.name, e)
            return 1
    hoje = dt.date.today().isoformat()
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sm += [f"  <url><loc>{DOMINIO}{r}</loc><lastmod>{hoje}</lastmod></url>" for r in rotas]
    sm += [f"  <url><loc>{DOMINIO}/loja/</loc><lastmod>{hoje}</lastmod></url>"]  # loja é página própria (não vem de _paginas)
    sm.append("</urlset>")
    (RAIZ / "sitemap.xml").write_text("\n".join(sm) + "\n", encoding="utf-8")
    (RAIZ / "robots.txt").write_text(f"User-agent: *\nDisallow: /amostra/\nDisallow: /loja/obrigado/\nDisallow: /loja/cancelar/\nSitemap: {DOMINIO}/sitemap.xml\n", encoding="utf-8")
    log.info("sitemap com %d páginas", len(rotas))
    return 0


if __name__ == "__main__":
    sys.exit(montar())
