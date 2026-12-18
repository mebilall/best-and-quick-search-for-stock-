const dialog=$('dialog'),results=$('#results'),selection=new Map(),originals=new Map(),imageCache=new Map();
let groups=[],globalFilters={...defaults},run=0,timer,busy=false,inFlight=0;
const titles={types:'Subcategory',price:'Price',ai:'Generative AI',orientation:'Orientation',background:'Background',people:'People',icons:'Icons',ethnicity:'Race & ethnicity',rights:'Usage rights',copy:'Copy space',local:'Local artists',undiscovered:'Undiscovered',blur:'Depth of field',vivid:'Vivid color',color:'Color',width:'Minimum width',height:'Minimum height',mp:'Megapixels',limit:'Results per term',sort:'Sort by',unit:'Size'};
const names={all:'All',photo:'Photos',illustration:'Illustrations',vector:'Vectors',standard:'Standard',premium:'Premium',only:'AI only',exclude:'Exclude',include:'Include',horizontal:'Horizontal',vertical:'Vertical',square:'Square',panoramic:'Panoramic',transparent:'Transparent',isolated:'Isolated assets',commercial:'Commercial',editorial:'Editorial',sheet:'Icon sheet',single:'Individual icon',pixels:'Pixels',mp:'Megapixels',relevance:'Relevance',creation:'Newest',nb_downloads:'Popular',hispanic:'Hispanic or Latinx'};
const nameOf=v=>names[v]||String(v).replaceAll('_',' ').replace(/\b\w/g,s=>s.toUpperCase());
const differ=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
const delta=(f,base=defaults)=>Object.fromEntries(Object.entries(f).filter(([k,v])=>differ(v,base[k])));
function audible(s){$('#toast').textContent=s;$('#toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,4800)}
function link(url,label,ico){const a=el('a','',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';if(ico)a.insertAdjacentHTML('beforeend',icon(ico));return a}
function modal(title,content,actions=[],cls=''){
 dialog.className=cls;$('#dialogTitle').textContent=title;$('#content').replaceChildren();
 if(typeof content==='string')$('#content').innerHTML=content;else $('#content').append(content);
 $('#actions').replaceChildren(...actions.map(([label,fn,style])=>button(label,style||'primary',()=>{if(fn)fn();else dialog.close()})));
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0
}
$('#x').onclick=()=>dialog.close();
function badge(f,k){const v=f[k];if(Array.isArray(v))return v.map(nameOf).join(', ');if(typeof v==='boolean')return v?titles[k]:'';return typeof v==='number'?titles[k]+' '+v:nameOf(v)}
function filters(root,f,changed,modalMode=false){
 root.replaceChildren();
 function block(title,keys,expand=false){
  const box=el('details'),head=el('summary',null,title),flag=el('small');
  head.append(flag);box.append(head);root.append(box);box.open=expand;
  box.update=()=>{const count=keys.filter(k=>differ(f[k],defaults[k])).length;flag.textContent=count?'•':''};
  box.update();return box
 }
 function update(box){box.update();changed()}
 function choices(box,k,values=enums[k]){
  const multi=Array.isArray(f[k]),bar=el('div','pills');
  const opts=multi?['all',...values]:values;
  const buttons=opts.map(v=>{
   let text=k==='ai'&&v==='exclude'?'Exclude AI':nameOf(v);
   const b=button(text,'',()=>{
    f[k]=multi?(v==='all'?[]:f[k].includes(v)?f[k].filter(x=>x!==v):[...f[k],v]):v;
    paint();update(box)
   },k==='orientation'&&v!=='all'?v:null);
   bar.append(b);return b
  });
  function paint(){buttons.forEach((b,i)=>b.setAttribute('aria-pressed',multi?(opts[i]==='all'?!f[k].length:f[k].includes(opts[i])):opts[i]===f[k]))}
  paint();box.append(bar);return bar
 }
 function range(box,k,min,max,step,unit='',zero='Any'){
  const row=el('div','rangeBox'),head=el('div','line'),title=el('label',null,titles[k]),output=el('output'),input=el('input');
  input.type='range';input.min=min;input.max=max;input.step=step;input.value=f[k];input.setAttribute('aria-label',titles[k]);
  function paint(){output.textContent=f[k]?f[k]+unit:zero;input.setAttribute('aria-valuetext',output.textContent)}
  input.oninput=()=>{f[k]=+input.value;paint();update(box)};paint();head.append(title,output);row.append(head,input);box.append(row);return row
 }
 for(const k of ['types','price','ai','orientation'])choices(block(titles[k],[k],k!=='orientation'||modalMode),k);
 const size=block('Size',['width','height','mp','unit']);const units=choices(size,'unit');
 const w=range(size,'width',0,12000,100,' px'),h=range(size,'height',0,12000,100,' px'),mp=range(size,'mp',0,100,1,' MP');
 (units.onclick=()=>{w.hidden=h.hidden=f.unit==='mp';mp.hidden=!w.hidden})();
 const opts=block('Search settings',['limit','sort'],modalMode);choices(opts,'sort');range(opts,'limit',1,30,1);
 const color=block('Color & focus',['color','blur','vivid']),sw=el('div','swatches'),picker=el('input');picker.type='color';picker.setAttribute('aria-label','Custom color');picker.value=f.color||'#8b68ff';
 function swatch(v){f.color=v;if(v)picker.value=v;for(const child of sw.children)child.classList.toggle('on',!!v&&child.dataset.value===v);clear.textContent=v?v+' ×':'Any color';update(color)}
 for(const v of ['#ef4848','#ff982f','#ffda47','#53bd86','#3797f0','#9259e9','#ed76b7','#ffffff','#171717']){
  const b=button('','',()=>swatch(v));b.dataset.value=v;b.style.background=v;b.setAttribute('aria-label','Color '+v);b.classList.toggle('on',f.color===v);sw.append(b)
 }
 const clear=button(f.color?f.color+' ×':'Any color','text',()=>swatch(''));picker.oninput=()=>swatch(picker.value);const c=el('div','line');c.append(picker,clear);color.append(sw,c);
 range(color,'blur',0,4,1,'','Default');range(color,'vivid',-4,4,2,'','Default');
 for(const k of ['background','people','ethnicity','icons','rights'])choices(block(titles[k],[k]),k);
 const more=block('More options',['local','undiscovered','copy']),bar=el('div','pills');more.append(bar);
 for(const k of ['copy','local','undiscovered']){
  const b=button(titles[k],'',()=>{f[k]=!f[k];b.setAttribute('aria-pressed',f[k]);update(more)});b.setAttribute('aria-pressed',f[k]);bar.append(b)
 }
}
function showPanel(open){
 $('body').classList.toggle('closed',!open);$('#sidebar').hidden=!open;$('#panel').setAttribute('aria-expanded',open);$('#panel span').textContent=open?'Hide search':'Edit search';if(open&&innerWidth<=760)window.scrollTo(0,0)
}
$('#panel').onclick=()=>showPanel($('#sidebar').hidden);
function staging(){const pending=groups.some(g=>differ(g.global,globalFilters));$('#search').lastChild.textContent=pending?'Apply filters & search':service==='default'&&backupToggle.checked?'Search images':'Search Adobe Stock'}
function sidebar(){filters($('#filters'),globalFilters,staging);staging()}
function setGlobal(f){globalFilters={...f};sidebar();if(groups.length)runSearch(true)}
function editFilters(g){
 const base=g?g.global:defaults,active={...(g?effective(g):globalFilters)},box=el('div');
 filters(box,active,()=>{},true);
 const apply=v=>{dialog.close();if(g){g.filters=delta(v,g.global);g.page=1;lookup(g)}else setGlobal(v)};
 modal(g?'Filters · '+g.term:'Global filters',box,[[g?'Use global':'Reset all',()=>apply({...base}),'outline'],['Apply filters',()=>apply(active)]]);
}
$('#quick').onclick=()=>editFilters(null);
$('#reset').onclick=()=>{globalFilters={...defaults};sidebar();if($('#sidebar').hidden)setGlobal(globalFilters)};
for(const mode of ['compact','large'])$('#'+mode).onclick=()=>{
 results.classList.toggle('big',mode==='large');
 for(const m of ['compact','large'])$('#'+m).setAttribute('aria-pressed',mode===m)
};
const query=$('#query');
function countTerms(){
 $('#numbers').textContent=query.value.split('\n').map((_,i)=>i+1).join('\n');
 try{const n=parseList(query.value).terms.length;$('#terms').textContent=n+' search term'+(n===1?'':'s');$('#terms').classList.remove('bad')}
 catch(e){$('#terms').textContent=e.message;$('#terms').classList.add('bad')}
}
query.oninput=countTerms;query.onscroll=()=>$('#numbers').scrollTop=query.scrollTop;
query.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))runSearch(false)};
$('#format').onclick=()=>{try{const list=parseList(query.value);let obj;try{obj=JSON.parse(query.value)}catch{obj=list.terms.map(x=>x.term)}query.value=JSON.stringify(obj,null,2);countTerms()}catch(e){audible(e.message)}};
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(query.value);audible('List copied')}catch{query.select();audible('Press Ctrl+C to copy')}};
async function loadList(f){if(!f)return;if(f.size>1e6)return audible('Choose a JSON file under 1 MB.');query.value=await f.text();countTerms();showPanel(true)}
$('#import').onclick=()=>$('#jsonInput').click();
$('#jsonInput').onchange=e=>{loadList(e.target.files[0]);e.target.value=''};
$('#importPage').onclick=()=>$('#htmlInput').click();
$('#htmlInput').onchange=e=>{importPages([...e.target.files]);e.target.value=''};
const effective=g=>({...g.global,...g.filters});
function group(term,i,filters,global=globalFilters){return {term,i,uid:run+'-'+i,global:{...global},filters,items:[],node:el('section'),state:'queued',page:1,seq:0}}
function init(terms){
 run++;groups=terms.map((t,i)=>group(t.term,i,t.filters));results.replaceChildren(...groups.map(g=>g.node));groups.forEach(render);refresh();
}
function demo(){
 const terms=Object.keys(samples).map(term=>({term,filters:{}}));
 query.value=JSON.stringify(terms.map(t=>t.term),null,2);countTerms();globalFilters={...defaults};init(terms);
 for(const g of groups){g.items=samples[g.term];g.state='done';g.source='Example';render(g)}
 sidebar();refresh()
}
$('#sample').onclick=demo;
$('#search').onclick=()=>runSearch(false);
async function runSearch(reapply){
 let parsed;
 if(!reapply){

  try{parsed=parseList(query.value)}catch(e){audible(e.message);return}
  globalFilters={...globalFilters,...parsed.filters};init(parsed.terms)
 }else{
  run++;
  for(const g of groups){if(g.imported)continue;g.seq++;g.global={...globalFilters};g.state='queued';g.page=1;g.items=[];render(g)}
 }
 showPanel(false);window.scrollTo(0,0);sidebar();refresh();
 const id=run;let i=0;
 async function next(){while(id===run&&i<groups.length){const group=groups[i++];if(group.imported)continue;await lookup(group);await new Promise(resolve=>setTimeout(resolve,180))}}
 await Promise.all([next(),next()])
}
async function lookup(g,more=false){
 const f=effective(g),seq=++g.seq;
 let page=more?g.page+1:1;
 g.state='loading';if(!more){g.items=[];g.more=false;g.cached=false;g.alternative=false;g.source=''}render(g);refresh();
 try{
  const data=g.saved?{items:g.saved,source:'Imported page'}:await catalog(g.term,f,page);
  const {items,source,more:hasMore}=data;
  if(seq!==g.seq||!groups.includes(g))return;
  g.items=[...new Map([...g.items,...items.filter(t=>matches(t,f))].map(t=>[t.id,t])).values()];
  g.alternative=!!data.alternative;g.cached=!!data.cached;g.page=page;g.more=hasMore&&page<100;g.count=more?(g.count||0)+f.limit:f.limit;g.source=source;g.state='done'
 }catch(e){if(seq!==g.seq||!groups.includes(g))return;g.state='error';g.error=e.message}
 render(g);refresh()
}
let importTarget=null;$('#htmlInput').oncancel=()=>{importTarget=null};
async function importPages(files){
 const target=importTarget;importTarget=null;
 const pages=[];
 for(const file of files){
  try{if(file.size>2e7)throw Error('Page too large');const html=await file.text(),items=parsePage(html);pages.push({term:(html.match(/<title>(.{1,130}?) (?:Images|Photos|–)/i)||[])[1]||file.name.replace(/\.html?$/i,''),filters:{},items})}
  catch{audible('Save the Adobe search results as HTML, then import that page.')}
 }
 if(!pages.length)return;
 if(groups.every(g=>g.source==='Example'))init([]);
 for(const page of pages){
  let g=pages.length===1&&groups.includes(target)?target:groups.find(g=>cleanTerm(g.term)===cleanTerm(page.term));
  if(!g){g=group(page.term,groups.length,{},defaults);groups.push(g);results.append(g.node)}
  g.saved=page.items;await lookup(g)
 }
 query.value=JSON.stringify(groups.filter(g=>!g.imported).map(g=>Object.keys(g.filters).length?{query:g.term,filters:g.filters}:g.term),null,2);countTerms();showPanel(false);sidebar();
 audible('Saved page mode uses the available image metadata. Search again for live filters.')
}
const proxy=src=>'/api/image?src='+encodeURIComponent(src);
function thumb(t){return t.sample||t.small}
function image(t){
 const img=el('img');img.alt=t.title;img.loading='lazy';img.decoding='async';
 const alternatives=t.provider?[t.big,proxy(t.small),t.big&&proxy(t.big)].filter(Boolean):t.sample?[]:[proxy(t.small)];
 img.referrerPolicy='no-referrer';
 img.onerror=()=>{if(alternatives.length)img.src=alternatives.shift();else{img.onerror=null;img.alt='Preview unavailable · '+t.title}};img.src=thumb(t);return img
}
function visible(g){return g.items.slice(0,g.count||effective(g).limit)}
function select(g,t,on){
 if(busy)return;
 if(on)selection.set(t.id,{t,term:g.term,i:g.i});else selection.delete(t.id);
 refresh()
}
function tile(g,t){
 const wrap=el('div','tile'),pick=button('','pick',()=>select(g,t,!selection.has(t.id))),tick=el('span','tick');
 tick.innerHTML=icon('check');pick.append(image(t),tick);pick.dataset.id=t.id;
 pick.title=t.title+' · '+(t.provider?t.provider+' · '+t.license+' · ':'')+t.author+' · '+t.w+' × '+t.h;pick.setAttribute('aria-label',t.title);pick.setAttribute('aria-pressed',selection.has(t.id));
 const z=button('','zoom',()=>preview(g,t),'zoom');z.title='Preview '+t.title;z.setAttribute('aria-label',z.title);
 const tag=el('span','tag',nameOf(t.type).replace(/s$/,''));if(originals.has(t.id)){tag.textContent='Original';tag.classList.add('match')}
 pick.append(tag);wrap.append(pick,z);return wrap
}
function render(g){
 const section=g.node,head=el('div','groupBar'),title=el('h3'),actions=el('div','groupActions'),grid=el('div','grid'),f=effective(g),items=visible(g);
 title.append(el('b','num',String(g.i+1).padStart(2,'0')),el('span',null,g.term),el('small',null,items.length?'('+items.length+')':''));title.title=g.term;
 if(g.cached||g.alternative||g.source==='Imported page')title.append(el('small','origin',g.source));
 const n=Object.keys(g.filters).length,linkOut=link(stockURL(g.term,f),'','external');
 linkOut.title='Open search on Adobe Stock';linkOut.setAttribute('aria-label',linkOut.title);
 if(g.alternative)actions.append(button('Import Adobe','text',()=>{importTarget=g;$('#htmlInput').click()}));
 if(!g.imported)actions.append(button('Filters'+(n?' · '+n:''),'text'+(n?' custom':''),()=>editFilters(g),'sliders'),linkOut);
 if((g.items.length>items.length||g.more)&&g.state==='done')actions.append(button('More','text',()=>{if(g.items.length>items.length){g.count=items.length+f.limit;render(g);refresh()}else lookup(g,true)},'plus'));
 if(items.length){const b=button('Select all','text',()=>{if(busy)return;const all=items.every(t=>selection.has(t.id));for(const t of items)if(all)selection.delete(t.id);else if(!selection.has(t.id))selection.set(t.id,{t,term:g.term,i:g.i});refresh()});b.dataset.all=g.i;actions.append(b)}
 head.append(title,actions);section.replaceChildren(head,grid);
 grid.style.setProperty('--columns',Math.min(9,Math.max(6,items.length||f.limit)));
 for(const t of items)grid.append(tile(g,t));
 if(['loading','queued'].includes(g.state)){for(let i=0;i<Math.min(f.limit,6);i++)grid.append(el('div','tile loading'))}
 else if(g.state==='error'||!items.length){
  const err=g.state==='error',msg=el('div','gridMsg',err?g.error:'No matching images on this page.');
  if(err)msg.append(button('Retry','text',()=>{lookup(g,!!g.items.length)}),button('Import here','text',()=>{importTarget=g;$('#htmlInput').click()}));
  else msg.append(button('Edit filters','text',()=>editFilters(g)));
  msg.append(link(stockURL(g.term,f),'Open Adobe'));grid.append(msg)
 }
}
function refresh(){
 const n=selection.size,items=groups.reduce((a,g)=>a+visible(g).length,0),pending=groups.filter(g=>['loading','queued'].includes(g.state)).length;
 const source=groups.some(g=>g.alternative)?'Image results':groups.some(g=>g.cached)?'Adobe Stock · saved':groups.every(g=>g.source==='Example')?'Example batch':groups.every(g=>g.imported)?'Imported previews':groups.every(g=>g.saved)?'Saved pages':'Adobe Stock';
 $('#summary').textContent=source+' · '+groups.length+' group'+(groups.length!==1?'s':'')+' · '+items+' image'+(items!==1?'s':'')+(pending?' · Searching…':'');
 updateStatus();
 $('#count').textContent=n+' selected';
 for(const id of ['tray','clear','download'])$('#'+id).disabled=busy||!n;
 $('#stack').replaceChildren(...[...selection.values()].slice(-4).map(x=>image(x.t)));
 for(const b of results.querySelectorAll('.pick'))b.setAttribute('aria-pressed',selection.has(b.dataset.id));
 for(const b of results.querySelectorAll('[data-all]'))b.textContent=visible(groups[b.dataset.all]).every(t=>selection.has(t.id))?'Deselect all':'Select all';
 const live=groups[0]?.global||globalFilters,changed=Object.entries(delta(live));
 $('#quick span').textContent='Filters'+(changed.length?' · '+changed.length:'');
 $('#active').replaceChildren(...changed.map(([k,v])=>button(badge(live,k),'',()=>setGlobal({...live,[k]:defaults[k]}),'x')));
}
$('#clear').onclick=()=>{selection.clear();refresh()};
