// A tab can use an approved Adobe client ID or a loopback-only local web app.
// Stored searches are tab-local and are always distinguished from live results.
const localApp=['127.0.0.1','localhost'].includes(location.hostname)&&location.port==='49447';
const companion='http://127.0.0.1:49447';
let service='default',clientID='',previous;
const cleanTerm=s=>s.toLowerCase().trim().replace(/\s+/g,' ');
const tabCache=new Map();
const cacheKey=(term,f,page)=>JSON.stringify([cleanTerm(term),{...f,limit:0},page]);
function remember(term,f,page,d){
 const k=cacheKey(term,f,page);
 if(tabCache.size>=50)tabCache.delete(tabCache.keys().next().value);
 tabCache.set(k,{items:d.items,date:new Date().toLocaleTimeString(),source:'Saved this session'})
}
async function savedSearch(term,f,page){
 const entry=tabCache.get(cacheKey(term,f,page));
 if(entry)return entry;
 if(page!==1||Object.keys(delta(f)).some(k=>!['limit','types','price','ai','orientation','unit','width','height','mp','background'].includes(k))||f.background.includes('isolated'))return;
 const recent=tabCache.get(cacheKey(term,defaults,page));
 if(recent)return recent;
 previous??=fetch('/saved.json').then(r=>r.json()).catch(()=>[]);
 const hit=(await previous).find(q=>cleanTerm(q.term)===cleanTerm(term));
 if(hit)return {...hit,source:'Saved '+hit.date}
}
const backupToggle=$('#backup');
try{backupToggle.checked=localStorage.getItem('openFallback')!=='off'}catch{}
backupToggle.onchange=()=>{
 try{localStorage.setItem('openFallback',backupToggle.checked?'on':'off')}catch{}
 staging()
};
async function catalog(term,f,page){
 const headers={'Content-Type':'application/json'},channel=service;
 if(channel==='api')headers['X-Stock-Client']=clientID;
 const endpoint=channel==='windows'?companion+'/api/search':'/api/search';
 const allowOpen=backupToggle.checked&&channel==='default'&&openFilters(f);
 // Preserve known Adobe matches on a failed refresh, but never skip the live request.
 const known=channel==='default'?await savedSearch(term,f,page):null;
 const backup=allowOpen&&!known;
 try{
  const r=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({term,filters:f,page,backup}),signal:AbortSignal.timeout(backup?25000:32000),redirect:'error',referrerPolicy:'no-referrer'});
  const d=await r.json();
  if(!r.ok||!Array.isArray(d.items))throw Error(d.error||'Search unavailable.');
  if(d.alternative&&backup)return d;
  remember(term,f,page,d);
  return {...d,source:channel==='windows'?'Adobe · Windows':channel==='api'?'Adobe API':'Adobe Stock'}
 }catch(e){
  if(known)return {...known,more:false,cached:true};
  if(backup)return openImages(term,f,page,true);
  if(e.name==='TimeoutError')throw Error('Adobe took too long to respond. Retry or open this search on Adobe.');
  if(e instanceof TypeError)throw Error(channel==='windows'?'Start the Windows app again or switch search mode.':'Could not reach the search service.');
  if(channel==='default'&&backupToggle.checked&&!openFilters(f))throw Error('Adobe is unavailable. These filters require Adobe. Reset filters to include open images.');
  throw e
 }
}
function updateStatus(){
 const buttonLabel=service==='windows'?'Windows linked':service==='api'?'Adobe API':localApp?'Local search':'Live search';
 $('#connect').textContent=buttonLabel;
 $('#connect').classList.toggle('connected',service!=='default');
 $('#backupLine').hidden=service!=='default';
 const bar=$('#notice'),cached=groups.filter(g=>g.cached&&g.state==='done').length,failed=groups.filter(g=>g.state==='error').length;
 const other=[...new Set(groups.filter(g=>g.alternative&&g.state==='done').map(g=>g.source))];
 bar.hidden=!cached&&!failed&&!other.length;
 if(bar.hidden)return;
 let message=cached?'Saved Adobe results in '+cached+' '+(cached===1?'group':'groups')+'. ':'';
 if(other.length)message+='Adobe was unavailable. '+other.join(' and ')+' supplied the labeled results. Check each image’s license. ';
 if(failed)message+=failed+' '+(failed===1?'search needs':'searches need')+' a connection or page import.';
 bar.replaceChildren(el('span',null,message.trim()),button('Live search options','outline',connect),button('Import page','text',()=>$('#htmlInput').click()))
}
function switchTo(mode,key=''){
 clientID=key;service=mode;dialog.close();updateStatus();
 runSearch(false)
}
function connect(){
 const box=el('div'),message=el('p','bad'),line=el('div','method');
 const add=(title,text)=>box.append(el('strong',null,title),el('p',null,text));
 if(!localApp){
  add('Windows · no key','Extract Image Batch v2 and open START.cmd. Use the local tab directly, or link it here while the command window is open. Allow local network access if your browser asks.');
  const join=button('Link Windows app','primary',async()=>{
   join.disabled=true;message.textContent='Checking the local app…';
   try{
    const r=await fetch(companion+'/status',{signal:AbortSignal.timeout(5000),redirect:'error',referrerPolicy:'no-referrer'});
    if(!r.ok||(await r.json()).app!=='Image Batch 2')throw Error();
    switchTo('windows')
   }catch{message.textContent='Could not reach Image Batch v2. Use the browser tab opened by START.cmd, or check this site’s local network permission.'}
   finally{join.disabled=false}
  });
  line.append(join);box.append(line)
 }
 add('Adobe Stock API','Enter an approved Adobe Stock API client ID. It stays in this tab and goes through this app to Adobe for searches. Never enter a client secret or an Envato token.');
 const input=el('input'),api=el('div','method');input.type='password';input.id='clientKey';input.autocomplete='off';input.placeholder='Adobe Stock client ID';input.setAttribute('aria-label',input.placeholder);
 api.append(button('Use Adobe API','outline',()=>{
  const k=input.value.trim();if(!/^[A-Za-z0-9_-]{8,128}$/.test(k)){message.textContent='Enter your Adobe Stock client ID.';return}
  input.value='';switchTo('api',k)
 }));
 box.append(input,api,message);
 add('Import Adobe results','Open a group on Adobe, save the search page as HTML and drag it here. Matching results stay in their group. Import multiple pages at once if needed.');
 modal('Live search options',box,[['Import page',()=>{dialog.close();$('#htmlInput').click()},'outline'],[service==='default'?'Retry direct search':'Disconnect',()=>switchTo('default'),'outline'],['Done']])
}
$('#connect').onclick=connect;
async function startBatch(){
 if(localApp){demo();return}
 try{
  previous=fetch('/saved.json').then(r=>r.json()).catch(()=>[]);
  const last=await previous;
  if(!last.length)return demo();
  if(groups.length||query.value.trim())return;
  query.value=JSON.stringify(last.map(g=>g.term),null,2);countTerms();init(last.map(g=>({term:g.term,filters:{}})));
  for(const g of groups){
   const snapshot=last[g.i];g.items=snapshot.items;g.source='Saved '+snapshot.date;g.cached=true;g.state='done';render(g)
  }
  sidebar();refresh()
 }catch{demo()}
}
