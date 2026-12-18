const stockLink=t=>t.provider?link(t.source,t.provider):link('https://stock.adobe.com/images/'+t.id,'Adobe #'+t.id);
const ordered=()=>Array.from(selection.values()).sort((a,b)=>a.i-b.i);
function tray(){
 const box=el('div');
 for(const {t,term} of ordered()){
  const row=el('div','item'),info=el('div'),label=el('b',null,t.title);label.title=t.title;
  info.append(label,el('small',null,term+' · #'+t.id+' · '+(t.provider?t.provider+' · '+t.license:originals.has(t.id)?'Original':'Preview')));
  const x=button('','square',()=>{selection.delete(t.id);refresh();if(selection.size)tray();else dialog.close()},'x');x.setAttribute('aria-label','Remove '+t.title);
  row.append(image(t),info,x);box.append(row)
 }
 modal('Selected images · '+selection.size,box,[['Attach files',()=>$('#folderInput').click(),'outline'],['Download ZIP',download]])
}
$('#tray').onclick=tray;
function info(){
 modal('Export quality','<p><strong>Original files</strong> preserve the full resolution and format. Attach your licensed files with the Adobe ID in each filename, such as AdobeStock_1861986462.jpeg. These stay on your device.</p><p><strong>Automatic cleanup</strong> uses the largest available public proof and a matching thumbnail to reconstruct the diagonal text and edge label. It can soften details or leave traces. The catalog dimensions describe the source. Check the export preview for actual output size.</p><p>Only export images you have permission to use. Reconstructing a preview does not license the original. The ZIP includes a source list and marks any thumbnail fallbacks.</p>',[['Attach originals',()=>$('#folderInput').click(),'outline'],['Done']])
}
$('#exportInfo').onclick=info;
$('#help').onclick=()=>modal('Using Image Batch','<p>Paste a JSON array or one phrase per line. Press Ctrl+Enter to search. Select a tile to add it to your ZIP, or open the magnifier to inspect the export.</p><pre>["Mountains",\n {"query":"Cats", "filters":{\n   "types":["illustration"],\n   "orientation":["horizontal"],\n   "ai":"exclude","limit":12\n }}]</pre><p>Global filters apply to every search. Each group can override them. Selections stay in the tray until you clear them. The same Adobe ID is included once.</p><p>Adobe controls catalog availability, regional results and aesthetic ranking. If the catalog is unavailable, open the Adobe link, save the results as HTML, then use Import Adobe results page. Saved pages have limited metadata.</p><p>Use Attach originals to match licensed files. You can also drop a 1000_F_ Adobe proof with its original filename for local cleanup.</p>',[['Export quality',info,'outline'],['Done']]);
function attachFiles(files){
 const found=[],proofs=[];let rejected=0;
 for(const file of files){
  const m=file.name.match(/^1000_F_(\d+)_([A-Za-z0-9_-]+)\.(?:jpe?g|webp|png)$/i);
  if(m){
   const id=m[1],prefix=id.padStart(10,'0').slice(0,8).match(/../g).join('/');
   proofs.push({id,title:'Adobe Stock '+id,small:'https://t3.ftcdn.net/jpg/'+prefix+'/360_F_'+id+'_'+m[2]+'.jpg',file,w:0,h:0,type:'photo',author:''});continue
  }
  const id=file.name.match(/(?:^|\D)(\d{5,12})(?!\d)/)?.[1];
  if(!id||/^\d+_F_/i.test(file.name)||!/\.(jpe?g|png|webp|avif|psd|svg|eps|pdf|ai|tiff?|zip|heic)$/i.test(file.name)){rejected++;continue}
  originals.set(id,file);found.push(id)
 }
 if(proofs.length){
  let g=group('Imported previews',groups.length,{},defaults);g.imported=true;g.items=proofs;g.state='done';g.saved=proofs;g.source='Imported';g.count=proofs.length;groups.push(g);results.append(g.node);
  for(const t of proofs){imageCache.delete(t.id);selection.set(t.id,{t,term:g.term,i:g.i})}
  showPanel(false)
 }
 groups.forEach(render);refresh();if(proofs.length)groups.at(-1).node.scrollIntoView({block:'nearest'});
 const available=new Set([...groups.flatMap(g=>g.items.map(t=>t.id)),...selection.keys()]);
 let message=[found.length?found.filter(id=>available.has(id)).length+' of '+found.length+' originals matched.':'',proofs.length?proofs.length+' proofs added.':'',rejected?rejected+' skipped. Include the Adobe ID in each filename.':''].filter(Boolean).join(' ');
 if(dialog.open)dialog.close();audible(message||'Choose an image with its Adobe ID.')
}
$('#attach').onclick=()=>$('#folderInput').click();$('#folderInput').onchange=e=>{attachFiles([...e.target.files]);e.target.value=''};
window.ondragover=e=>e.preventDefault();window.ondrop=e=>{e.preventDefault();if(busy||dialog.open)return;const fs=[...e.dataTransfer.files];if(!fs.length)return;if(/\.(json|txt)$/i.test(fs[0].name))loadList(fs[0]);else if(/\.html?$/i.test(fs[0].name))importPages(fs);else attachFiles(fs)};
async function getImage(url,signal){
 if(!url)throw Error('No preview available.');
 for(const path of url.startsWith('/')?[url]:[url,service==='windows'?companion+proxy(url):proxy(url)]){
  try{
   const r=await fetch(path,{signal:AbortSignal.any([signal,AbortSignal.timeout(22500)]),referrerPolicy:'no-referrer'});
   if(!r.ok)continue;
   const blob=await r.blob();if(!blob.type.startsWith('image/')||blob.size>15000000)continue;
   const bitmap=await createImageBitmap(blob);return {bitmap,blob,w:bitmap.width,h:bitmap.height}
  }catch(e){if(signal.aborted)throw e}
 }
 throw Error('Preview unavailable. Retry or attach a licensed file.')
}
async function renderProof(t,signal){
 const [sm,lg]=await Promise.allSettled([getImage(thumb(t),signal),t.file?createImageBitmap(t.file).then(bitmap=>({bitmap,w:bitmap.width,h:bitmap.height})):getImage(t.big,signal)]);
 signal.throwIfAborted();
 if(!sm.value){lg.value?.bitmap.close();throw Error('Could not get the matching thumbnail for #'+t.id+'.')}
 const low=sm.value,high=lg.value;
 try{
  const direct=reason=>({blob:low.blob,kind:reason,w:low.w,h:low.h,ext:low.blob.type.includes('webp')?'webp':low.blob.type.includes('png')?'png':'jpg'});
  if(!high)return direct('Thumbnail fallback');
  const {w,h}=high;
  if(low.w*low.h>=w*h)return direct('Largest public thumbnail');
  if(Math.abs(w/h/(low.w/low.h)-1)>.018||w*h>2400000)return direct('Thumbnail fallback');
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingQuality='high';
  function decode(pic){ctx.drawImage(pic.bitmap,0,0,w,h);return ctx.getImageData(0,0,w,h)}
  const dst=decode(high),guide=decode(low),both=new Uint8Array(8*w*h);
  both.set(dst.data);both.set(guide.data,dst.data.length);
  let pixels;
  if(!t.file){
   try{
    const r=await fetch('/api/restore?w='+w+'&h='+h,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:both,signal:AbortSignal.any([signal,AbortSignal.timeout(20000)])});
    if(r.ok&&r.headers.get('Content-Type')?.includes('octet-stream')){const data=new Uint8Array(await r.arrayBuffer());if(data.length===4*w*h)pixels=data}
   }catch(e){signal.throwIfAborted()}
  }
  if(!pixels){try{pixels=restore(both,w,h)}catch{return direct('Thumbnail fallback')}}
  dst.data.set(pixels);ctx.putImageData(dst,0,0);
  const blob=await new Promise(ok=>canvas.toBlob(ok,'image/png'));if(!blob)throw Error('PNG encoding failed.');
  return {blob,kind:'Reconstructed preview',w,h,ext:'png'}
 }finally{low.bitmap.close();high?.bitmap.close()}
}
async function openFile(t,signal){
 for(const src of [t.big,t.small]){
  if(!src||!openMedia(src))continue;
  try{
   const im=await getImage(src,signal);im.bitmap.close();
   const ext=({'image/jpeg':'jpg','image/webp':'webp','image/png':'png','image/avif':'avif'})[im.blob.type.split(';')[0]];
   if(!ext)continue;
   return {w:im.w,h:im.h,blob:im.blob,ext,kind:src===t.big?t.provider+' file':'Thumbnail fallback'}
  }catch{signal.throwIfAborted()}
 }
 throw Error('Could not retrieve image from '+t.provider)
}
async function output(t,signal){
 const original=originals.get(t.id);
 if(original){
  let w=0,h=0;try{const bm=await createImageBitmap(original);w=bm.width;h=bm.height;bm.close()}catch{}
  return {blob:original,kind:'Attached original',w,h,ext:original.name.split('.').pop().toLowerCase()}
 }
 if(imageCache.has(t.id))return imageCache.get(t.id);
 const result=t.provider?await openFile(t,signal):await renderProof(t,signal);signal.throwIfAborted();
 if(imageCache.size>12)imageCache.delete(imageCache.keys().next().value);
 if(result.kind!=='Thumbnail fallback')imageCache.set(t.id,result);
 return result
}
function preview(g,t){
 const box=el('div'),img=image(t),row=el('div','previewBar'),details=el('span',null,[t.author,t.w?t.w+' × '+t.h+' source':'',nameOf(t.type)].filter(Boolean).join(' · ')),status=el('p');
 img.className='proof';row.append(details,stockLink(t));box.append(img,row,status);
 if(t.provider){const rights=el('p',null,t.attribution||[t.author,t.license].filter(Boolean).join(' · '));if(t.licenseURL)rights.append(' ',link(t.licenseURL,'License'));box.append(rights)}
 const controller=new AbortController();let url;
 dialog.addEventListener('close',()=>{controller.abort();if(url)URL.revokeObjectURL(url)},{once:true});
 const process=async()=>{
  const b=$('#actions button');b.disabled=true;status.textContent='Preparing export preview…';
  try{
   const o=await output(t,controller.signal);controller.signal.throwIfAborted();
   status.textContent=o.kind+(o.w?' · '+o.w+' × '+o.h:'')+' · '+o.ext.toUpperCase();
   if(o.w){img.onerror=null;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(o.blob);img.src=url}
   b.textContent='View thumbnail';b.onclick=()=>{img.src=thumb(t);status.textContent='';b.textContent='Inspect export';b.onclick=process};
  }catch(e){status.textContent=e.message}finally{b.disabled=false}
 };
 modal(t.title,box,[['Inspect export',process,'outline'],[selection.has(t.id)?'Deselect':'Select image',()=>{select(g,t,!selection.has(t.id));dialog.close()}]],'preview')
}
async function download(){
 if(busy||!selection.size)return;
 const controller=new AbortController(),signal=controller.signal;
 const list=ordered(),entries=[],manifest=[],failed=[];
 busy=true;refresh();
 const box=el('div'),p=el('p'),bar=el('progress'),sub=el('p',null,'Attached originals and open images stay unchanged. The ZIP includes credits for open images.');
 bar.max=list.length;bar.value=0;box.append(p,bar,sub);
 const cancel=()=>controller.abort();dialog.addEventListener('close',cancel,{once:true});
 modal('Preparing images',box,[['Cancel',()=>{cancel();dialog.close()},'outline']]);
 let total=0;
 const finish=()=>{
  const credits=manifest.filter(m=>m.license).map(m=>[m.filename,m.attribution||[m.title,m.author,m.license].join(' · '),m.source,m.licenseURL].filter(Boolean).join('\n'));
  if(credits.length)entries.push(['Credits.txt',new TextEncoder().encode(credits.join('\n\n'))]);
  entries.push(['images.json',new TextEncoder().encode(JSON.stringify({images:manifest,failed},null,2))]);
  save(pack(entries),'Image-Batch.zip');dialog.close();audible(manifest.length+' images packaged.')
 };
 try{
  for(const [i,{t,term}] of list.entries()){
   signal.throwIfAborted();p.textContent=(i+1)+' of '+list.length+' · '+t.title;
   try{
    const result=await output(t,signal);signal.throwIfAborted();
    const name=String(i+1).padStart(3,'0')+' - '+safe(term).slice(0,55)+' - '+t.id+'.'+result.ext;
    total+=result.blob.size;
    if(total>450000000)throw Error('ZIP exceeds 450 MB. Split into smaller batches.');
    entries.push([name,new Uint8Array(await result.blob.arrayBuffer())]);
    manifest.push({filename:name,id:t.id,title:t.title,term,author:t.author,source:t.source||'https://stock.adobe.com/images/'+t.id,provider:t.provider||'Adobe Stock',license:t.license,licenseURL:t.licenseURL,attribution:t.attribution,method:result.kind,width:result.w||null,height:result.h||null});
   }catch(e){if(total>450000000)throw e;failed.push({id:t.id,message:e.message})}
   bar.value=i+1;
  }
  signal.throwIfAborted();
  const fallbacks=manifest.filter(i=>i.method==='Thumbnail fallback');
  if(failed.length||fallbacks.length){
   const review=el('div');review.append(el('p',null,failed.length+' unavailable · '+fallbacks.length+' limited to a small thumbnail. Retry or attach original files for these IDs.'));
   for(const row of [...failed,...fallbacks])review.append(el('p',null,'#'+row.id+' · '+(row.message||row.width+' × '+row.height)));
   modal('Review export',review,[['Back',null,'outline'],['Retry',download,'outline'],...(manifest.length?[['Download '+manifest.length+' images',finish]]:[])])
  }else finish()
 }catch(e){if(!signal.aborted)modal('Export paused',el('p',null,e.message),[['Back']])}
 finally{dialog.removeEventListener('close',cancel);busy=false;refresh()}
}
$('#download').onclick=download;startBatch()
