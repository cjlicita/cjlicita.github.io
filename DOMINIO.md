# Checklist do domínio próprio

O site já está em páginas separadas (/como-funciona/, /o-que-fazemos/, /planos/, /perguntas/, /privacidade/),
com links a partir da raiz ("/..."), sitemap, robots e 404. Para trocar `cjlicita.github.io` pelo domínio novo:

1. Registrar o domínio (ex.: registro.br) e, no GitHub (Settings > Pages > Custom domain), informar o domínio.
   O GitHub cria o arquivo `CNAME` na raiz. Marcar "Enforce HTTPS".
2. No registro do domínio, apontar o DNS conforme a página do GitHub Pages (registros A/AAAA para o domínio raiz
   e CNAME `www` para `cjlicita.github.io`).
3. Em `montar_paginas.py`, trocar `DOMINIO` e rodar `python montar_paginas.py` (refaz páginas, sitemap e robots).
4. Em `index.html`, trocar `https://cjlicita.github.io` nas tags og:image, og:url e twitter:image.
5. Atualizar o link da bio do Instagram, a assinatura de e-mail e o rodapé dos pareceres.
6. Cadastrar o domínio no Google Search Console e enviar o `sitemap.xml`.
7. O link curto `/obras` e a página `/amostra` continuam funcionando sem mudança.

Editar texto das páginas internas: mexer em `_paginas/<pagina>.html` e rodar `python montar_paginas.py`.
