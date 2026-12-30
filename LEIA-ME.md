# Site de Fabrizio Almeida

Os artigos ficam em `conteudo/artigos` e são editados no painel do Pages CMS (https://app.pagescms.org).
A cada artigo salvo, a Netlify monta o site de novo com `npm run build`.

## Publicar um artigo
1. Entre em app.pagescms.org, abra o projeto e escolha **Artigos**.
2. Crie uma nova entrada e preencha título, área, data, frase de abertura e texto.
3. Ligue **Publicar no site** e salve. Desligado, o texto não aparece no site.
4. Aguarde cerca de um minuto e confira o site.

Se o artigo não aparecer, abra o projeto na Netlify, menu **Deploys**: a mensagem diz qual campo falta. O site anterior continua no ar.

Este repositório é público. Os rascunhos não aparecem no site, mas podem ser lidos no GitHub: não guarde aqui texto sigiloso.

## Onde fica cada coisa
- `conteudo/artigos`: artigos
- `estatico/img`: fotos e logos
- `modelo/pagina.html`: início, atuação, sobre e contato
- `.pages.yml`: campos do painel
- `gerar.mjs`: monta o site
