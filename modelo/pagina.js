{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const itens=$$('#lista>li'),vistas=$$('[data-view]');
let tema='Todos';
const desenha=()=>{
  const casa=!vistas.some(s=>s.dataset.view==='inicio'&&s.hidden);
  $('#filtros').innerHTML=['Todos',...new Set(itens.map(i=>i.dataset.tema))].map(t=>`<button type="button" aria-pressed="${t===tema}">${t}</button>`).join('');
  $('#filtros').hidden=casa;$('#mais').hidden=!casa;
  itens.forEach((li,n)=>li.hidden=casa?n>4:tema!=='Todos'&&li.dataset.tema!==tema);
};
$('#filtros').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;tema=b.textContent;desenha();[...$('#filtros').children].find(x=>x.textContent===tema)?.focus()});
const rota=()=>{
  let v=location.hash.slice(1);
  if(!vistas.some(s=>s.dataset.view.split(' ').includes(v)))v='inicio';
  for(const s of vistas)s.hidden=!s.dataset.view.split(' ').includes(v);
  for(const n of $$('.top nav a'))n.hash==='#'+v?n.setAttribute('aria-current','page'):n.removeAttribute('aria-current');
  desenha();scrollTo(0,0);
};
rota();addEventListener('hashchange',rota);
$('#copiar').addEventListener('click',async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText('fabrizioalmeida@gmail.com');b.textContent='Copiado'}catch{b.textContent='Selecione o endereço acima'}setTimeout(()=>b.textContent='Copiar e-mail',2500)});
}
