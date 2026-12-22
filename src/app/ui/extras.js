'use strict';
const extensionDrafts=new Map();
function extensionScope(){
 const r=rooms[active];
 return JSON.stringify([active,r.account?.email,r.cwd,r.selected])
}
function selectedExtensions(){
 const scope=extensionScope();
 if(!extensionDrafts.has(scope))extensionDrafts.set(scope,[]);
 return extensionDrafts.get(scope)
}
function renderExtensions(){
 const picks=selectedExtensions(),tags=$('#extensionTags');
 update(tags,picks.map((x,i)=>'<button title="Remove" data-remove="'+i+'">'+icon(x.kind==='skills'?'sparkles':'layers')+esc(x.label||x.name)+icon('x')+'</button>').join(''));
 tags.onclick=e=>{
  const b=e.target.closest('[data-remove]');
  if(b){picks.splice(Number(b.dataset.remove),1);renderExtensions()}
 }
}
async function nativeNew(cwd){
 if(!leaveEditor())return;
 const data=await api('nativeNew',{cwd});
 if(modal.open)modal.close();
 ++serial;rooms[3]=data;navigate(3);drafts[3]='';input.value='';files[3]=null;attachment();resize();
 await page('chat');render();input.focus()
}
async function catalog(kind){
 const scope=extensionScope(),picks=selectedExtensions();
 show('Skills & plugins','<div class="catalogIntro">'+esc(name(active))+' · '+esc(shortPath(rooms[active].cwd||''))+'</div><div id="catalogTabs"><button data-kind="skills">Skills</button><button data-kind="plugins">Plugins</button><button class="end" id="catalogReload" title="Refresh">'+icon('refresh-cw')+'</button></div><input id="catalogSearch" placeholder="Search by name or description" aria-label="Search extensions"><div id="catalogList">Loading…</div>', 'catalog');
 const list=$('#catalogList'),search=$('#catalogSearch'),tabs=$('#catalogTabs');
 let rows=[],errors=[],ready=false;
 function draw(){
  for(const b of tabs.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',String(kind===b.dataset.kind));
  if(!ready)return;
  const q=search.value.trim().toLowerCase();
  const matches=rows.filter(x=>x.kind===kind&&[x.label,x.name,x.description,x.source].join(' ').toLowerCase().includes(q));
  list.innerHTML=errors.map(e=>'<p>'+esc(e)+'</p>').join('')+(matches.map(x=>{
   const selected=picks.some(y=>y.id===x.id);
   return '<button class="catalogRow" data-ref="'+esc(x.id)+'" '+(x.enabled?'':'disabled')+' title="'+esc(x.description||x.name)+'"><span class="catalogIcon">'+icon(kind==='skills'?'sparkles':'layers')+'</span><div><b>'+esc(x.label||x.name)+'</b><small>'+esc(x.description||x.source)+'</small><small>'+esc(x.source)+'</small></div><span class="catalogState">'+(x.unavailable?'Unavailable':!x.enabled?'Disabled':selected?'Remove':'Add')+'</span></button>'
  }).join('')||'<div class="catalogEmpty">No matching '+kind+'</div>')
 }
 tabs.onclick=e=>{
  const b=e.target.closest('[data-kind]');
  if(b){kind=b.dataset.kind;search.value='';draw();list.scrollTop=0;search.focus()}
 };
 $('#catalogReload').onclick=()=>catalog(kind).catch(e=>toast(e.message));
 list.onclick=e=>{
  const x=rows.find(y=>y.id===e.target.closest('[data-ref]')?.dataset.ref);
  if(!x?.enabled)return;
  if(scope!==extensionScope()){modal.close();toast('Chat changed. Open the list again.');return}
  const index=picks.findIndex(y=>y.id===x.id);
  if(index<0)picks.push(x);else picks.splice(index,1);
  renderExtensions();modal.close();input.focus()
 };
 search.oninput=draw;draw();search.focus();
 try{({rows,errors}=await api('catalog'))}catch(e){errors=[e.message]}
 if(list.isConnected){ready=true;draw()}
}
function openImage(src,name){
 if(!src?.startsWith('data:image/'))return;
 const box=document.createElement('dialog');
 box.className='imageLightbox';
 box.setAttribute('aria-label','Image preview');
 box.innerHTML='<button class="imageLightboxClose" aria-label="Close preview">'+icon('x')+'</button><img alt=""><div class="imageLightboxCaption"></div>';
 const image=box.querySelector('img');
 image.alt=name;image.src=src;box.lastElementChild.textContent=name;
 box.onclick=e=>{
  if(e.target===image)box.classList.toggle('zoomed');
  else box.close()
 };
 box.onclose=()=>box.remove();
 document.body.append(box);box.showModal();requestAnimationFrame(()=>box.classList.add('open'))
}
