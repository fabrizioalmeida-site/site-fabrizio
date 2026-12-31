// Gera o site em dist/ a partir de conteudo/artigos/*.md e de modelo/pagina.html
import {readFileSync,writeFileSync,readdirSync,mkdirSync,cpSync,rmSync} from 'node:fs';
import yaml from 'js-yaml';
import {marked} from 'marked';

const SITE=(process.env.SITE_URL||process.env.URL||'').replace(/\/$/,'');
const esc=t=>String(t??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const slug=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const MES=['jan.','fev.','mar.','abr.','maio','jun.','jul.','ago.','set.','out.','nov.','dez.'];
const pasta='conteudo/artigos';

const artigos=[],erros=[];
for(const f of readdirSync(pasta).filter(f=>f.endsWith('.md'))){
  const m=readFileSync(`${pasta}/${f}`,'utf8').replace(/^\uFEFF/,'').match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n([\s\S]*))?$/);
  if(!m){erros.push(`${f}: cabeçalho não encontrado`);continue}
  const d=yaml.load(m[1],{schema:yaml.CORE_SCHEMA})||{};
  if(d.publicado!==true)continue; // rascunho
  const falta=['titulo','area','data','resumo'].filter(k=>!d[k]);
  const dt=String(d.data??'').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(!falta.includes('data')&&!dt)falta.push('data válida');
  if(!(m[2]||'').trim())falta.push('texto');
  if(falta.length){erros.push(`${f}: falta preencher ${falta.join(', ')}`);continue}
  const corpo=marked.parse(m[2]).replace(/<(\/?)h1>/g,'<$1h2>');
  const palavras=(corpo.replace(/<[^>]+>/g,' ')+' '+(d.destaques||[]).join(' ')).trim().split(/\s+/).length;
  artigos.push({...d,id:slug(f.slice(0,-3)),corpo,iso:dt[0],quando:`${+dt[3]} ${MES[dt[2]-1]} ${dt[1]}`,min:Math.ceil(palavras/200)+' min',ordem:d.ordem??0});
}
const ids=artigos.map(a=>a.id);
ids.filter((x,i)=>ids.indexOf(x)!==i).forEach(x=>erros.push(`${x}: dois artigos com o mesmo endereço`));
if(erros.length){console.error('O site não foi atualizado:\n- '+erros.join('\n- '));process.exit(1)}
artigos.sort((a,b)=>b.iso.localeCompare(a.iso)||a.ordem-b.ordem||a.titulo.localeCompare(b.titulo,'pt'));

// Páginas das áreas de atuação: texto em modelo/areas, tópicos vindos da seção Atuação do modelo
const areas=readdirSync('modelo/areas').filter(f=>f.endsWith('.md')).map(f=>{
  const m=readFileSync(`modelo/areas/${f}`,'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  return {...yaml.load(m[1],{schema:yaml.CORE_SCHEMA}),id:f.slice(0,-3),corpo:marked.parse(m[2])};
});
const modelo=readFileSync('modelo/pagina.html','utf8'),css=readFileSync('modelo/artigo.css','utf8');
const cabeca=({titulo,desc,caminho,img='/img/escritorio.jpg',tipo='website',dados})=>`<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="icon" href="/img/simbolo.png">
<meta property="og:type" content="${tipo}"><meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(desc)}">
${SITE?`<link rel="canonical" href="${SITE}${caminho}">\n<meta property="og:url" content="${SITE}${caminho}">\n<meta property="og:image" content="${SITE}${esc(encodeURI(img))}">`:''}${SITE&&dados?`\n<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':dados}).replace(/</g,'\\u003c')}</script>`:''}`;

// Dados estruturados para os buscadores
const PESSOA={'@type':'Person','@id':`${SITE}/#fabrizio`,name:'Fabrizio Almeida',alternateName:['Fabrizio Araújo Almeida','Fabrízio Almeida'],jobTitle:'Advogado',identifier:'OAB/AL 7.677',url:`${SITE}/`,image:`${SITE}/img/retrato.jpg`,email:'fabrizioalmeida@gmail.com',telephone:'+55 82 99658-7035',worksFor:{'@id':`${SITE}/#escritorio`},knowsAbout:areas.map(a=>a.area),sameAs:['https://www.instagram.com/fabrizioaalmeida','https://br.linkedin.com/in/fabrizio-almeida-b687a990','https://busca-cv-lattes.cnpq.br/curriculo/7310977199831308']};
const ESCRITORIO={'@type':'LegalService','@id':`${SITE}/#escritorio`,name:'Virtuoso, Almeida & Acioly Advocacia',url:`${SITE}/`,image:`${SITE}/img/logo-vaa.png`,telephone:'+55 82 99658-7035',address:{'@type':'PostalAddress',streetAddress:'Av. Deputada Ceci Cunha, 972, 1º andar, salas 3 e 4, Itapuã',addressLocality:'Arapiraca',addressRegion:'AL',postalCode:'57314-105',addressCountry:'BR'},founder:{'@id':`${SITE}/#fabrizio`}};
const trilha=(...n)=>({'@type':'BreadcrumbList',itemListElement:n.map(([name,c],i)=>({'@type':'ListItem',position:i+1,name,item:SITE+c}))});
const troca=(t,marca,v)=>{if(!t.includes(marca))throw Error('Marca ausente no modelo: '+marca);return t.split(marca).join(v)};
const grava=(p,t)=>{mkdirSync(p.replace(/\/[^/]*$/,''),{recursive:true});writeFileSync(p,t)};

rmSync('dist',{recursive:true,force:true});cpSync('estatico','dist',{recursive:true});

// Página principal
const lista=artigos.map(a=>`<li data-tema="${esc(a.area)}"><a href="/artigos/${a.id}/"><span>${esc(a.area)}</span><div><h3>${esc(a.titulo)}</h3><p>${esc(a.resumo)}</p></div><span>${a.min}</span></a></li>`).join('\n');
let casa=troca(modelo,'<!--CABECA-->',cabeca({titulo:'Fabrizio Almeida, advogado em Arapiraca',desc:'Advocacia em Direito Administrativo, Médico e do Consumidor. Áreas de atuação, artigos e contato de Fabrizio Almeida, OAB/AL 7.677.',caminho:'/',dados:[{'@type':'WebSite','@id':`${SITE}/#site`,url:`${SITE}/`,name:'Fabrizio Almeida',inLanguage:'pt-BR',publisher:{'@id':`${SITE}/#fabrizio`}},PESSOA,ESCRITORIO]}));
casa=troca(troca(casa,'<!--LISTA-->',lista),'<!--SCRIPT-->','<script>\n'+readFileSync('modelo/pagina.js','utf8')+'</script>');
for(const a of areas)casa=troca(casa,`<h3>${a.area}</h3>`,`<h3><a href="/areas/${a.id}/">${a.area}</a></h3>`);
grava('dist/index.html',casa);

// Uma página por artigo
const antes=modelo.slice(0,modelo.indexOf('<main>')+6),depois=modelo.slice(modelo.indexOf('</main>'));
const moldura=(cab,miolo,aba='Artigos')=>troca(antes,'<!--CABECA-->',cab).replace(`">${aba}</a>`,`" aria-current="page">${aba}</a>`)+`\n<style>\n${css}</style>\n${miolo}\n`+troca(depois,'<!--SCRIPT-->','');
for(const a of artigos){
  const res=(a.destaques||[]).filter(Boolean);
  grava(`dist/artigos/${a.id}/index.html`,moldura(cabeca({titulo:`${a.titulo} | Fabrizio Almeida`,desc:a.resumo,caminho:`/artigos/${a.id}/`,img:a.imagem||undefined,tipo:'article',dados:[{'@type':'Article',headline:a.titulo,description:a.resumo,datePublished:a.iso,inLanguage:'pt-BR',articleSection:a.area,image:SITE+encodeURI(a.imagem||'/img/escritorio.jpg'),mainEntityOfPage:`${SITE}/artigos/${a.id}/`,author:{'@id':PESSOA['@id']},publisher:{'@id':PESSOA['@id']}},PESSOA,trilha(['Início','/'],[a.titulo,`/artigos/${a.id}/`])]}),`<article class="art">
<a class="volta" href="/#artigos">← Todos os artigos</a>
<h1>${esc(a.titulo)}</h1>
<p class="abre">${esc(a.resumo)}</p>
<div class="por"><img src="/img/retrato.jpg" alt="" width="54" height="54"><div>Fabrizio Almeida<br>${esc(a.area)}, <time datetime="${a.iso}">${a.quando}</time>, ${a.min} de leitura</div></div>
${a.imagem?`<img class="capa" src="${esc(a.imagem)}" alt="${esc(a.imagem_descricao)}">`:''}
<div class="txt">
${res.length?`<div class="res"><b>Em resumo</b><ul>${res.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
${a.corpo}</div>
${a.fontes?`<p class="fonte">${marked.parseInline(a.fontes)}</p>`:''}
</article>`));
}
// Uma página por área de atuação
for(const a of areas){
  const topicos=modelo.split(`<h3>${a.area}</h3>`).pop().match(/<ul>([\s\S]*?)<\/ul>/)[1];
  const lidos=artigos.filter(x=>x.area===a.area),fala=encodeURIComponent(`Olá! Vi o seu site e gostaria de falar sobre ${a.area}.`);
  grava(`dist/areas/${a.id}/index.html`,moldura(cabeca({titulo:`${a.titulo} | Fabrizio Almeida`,desc:a.resumo,caminho:`/areas/${a.id}/`,dados:[{'@type':'Service',name:a.area,description:a.resumo,url:`${SITE}/areas/${a.id}/`,serviceType:a.area,provider:{'@id':ESCRITORIO['@id']}},PESSOA,ESCRITORIO,trilha(['Início','/'],[a.area,`/areas/${a.id}/`])]}),`<article class="art">
<a class="volta" href="/#atuacao">← Todas as áreas</a>
<h1>${esc(a.titulo)}</h1>
<p class="abre">${esc(a.abre)}</p>
<div class="acoes fala"><a class="btn" href="https://wa.me/5582996587035?text=${fala}" target="_blank" rel="noopener">Conversar no WhatsApp</a></div>
<div class="txt">
${a.corpo.replace('<h2>',`<h2>Assuntos que atendo</h2>\n<ul class="temas">${topicos}</ul>\n<h2>`)}
${lidos.length?`<h2>Artigos sobre o tema</h2>\n<ul class="leia">${lidos.map(x=>`<li><a href="/artigos/${x.id}/">${esc(x.titulo)}</a></li>`).join('')}</ul>`:''}</div>
<div class="fim"><p>Cada caso depende dos seus documentos e prazos. Se quiser uma avaliação, escreva contando em poucas linhas o que aconteceu.</p><div class="acoes"><a class="btn" href="https://wa.me/5582996587035?text=${fala}" target="_blank" rel="noopener">Conversar no WhatsApp</a></div></div>
</article>`,'Atuação'));
}
grava('dist/404.html',moldura(cabeca({titulo:'Página não encontrada | Fabrizio Almeida',desc:'',caminho:'/404'}),'<div class="art"><h1>Página não encontrada</h1><p class="abre">O endereço pode ter mudado.</p><p><a class="btn" href="/#artigos">Ver os artigos</a></p></div>'));
if(SITE)grava('dist/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${SITE}/</loc></url>\n${areas.map(a=>`<url><loc>${SITE}/areas/${a.id}/</loc></url>`).join('\n')}\n${artigos.map(a=>`<url><loc>${SITE}/artigos/${a.id}/</loc><lastmod>${a.iso}</lastmod></url>`).join('\n')}\n</urlset>\n`);
grava('dist/robots.txt',`User-agent: *\nAllow: /\n${SITE?`Sitemap: ${SITE}/sitemap.xml\n`:''}`);
console.log(`Site gerado com ${artigos.length} artigos e ${areas.length} áreas.`);
