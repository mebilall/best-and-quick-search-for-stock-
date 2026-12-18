// This provider is separate from the Adobe catalog. Do not send API keys,
// original files, identifiers or the rest of a user's batch with the query.
const imageAgent='ImageBatch/3.0 (https://image-batch-studio-mb.bilal-0631.chatgpt.site)';
function openMedia(s){
 try{
  const u=new URL(s);
  if(u.protocol!=='https:'||u.port||u.username||u.password)return '';
  if(u.hostname==='api.openverse.org'&&/^\/v1\/images\/[0-9a-f-]+\/thumb\/?$/.test(u.pathname))return u.href;
  if(/^(?:live|farm\d+)\.staticflickr\.com$/.test(u.hostname)&&/^\/\d+\/[\w-]+\.(jpg|png|jpeg)$/i.test(u.pathname))return u.href;
  if(['upload.wikimedia.org','thumb.wikimedia.org'].includes(u.hostname)&&u.pathname.startsWith('/wikipedia/')&&/\.(jpe?g|webp|png)$/i.test(u.pathname))return u.href
 }catch{}
 return ''
}
function webAddress(s){
 try{const u=new URL(s);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href}catch{}
 return ''
}
function openFilters(f){
 return f.price==='all'&&f.ai==='all'&&!f.icons.length&&!f.ethnicity.length&&!f.background.length&&f.people==='all'&&f.rights==='all'&&!f.local&&!f.undiscovered&&!f.copy&&!f.blur&&!f.vivid&&!f.color&&f.sort==='relevance'
}
function openItem(r){
 const id=String(r.id),small=openMedia(r.thumbnail),big=openMedia(r.url),source=webAddress(r.foreign_landing_url);
 if(!/^[a-f0-9-]{36}$/.test(id)||!small||r.mature||!source)return;
 const type=r.category==='illustration'?'illustration':r.filetype==='svg'?'vector':'photo';
 return {id:'ov-'+id,provider:'Openverse',title:String(r.title||'Image').slice(0,220),author:String(r.creator||''),source,license:[r.license,r.license_version].filter(Boolean).join(' ').toUpperCase(),licenseURL:webAddress(r.license_url),attribution:r.attribution||'',w:+r.width||0,h:+r.height||0,type,small,big}
}
function commonsItem(r){
 const i=r.imageinfo?.[0],m=i?.extmetadata||{};
 if(!i||!/^image\/(jpeg|png|webp)$/.test(i.mime)||!openMedia(i.url)||!Number.isSafeInteger(r.pageid))return;
 const title=r.title.replace(/^File:/,'').replace(/\.[a-z]+$/i,'');
 return {id:'wm-'+r.pageid,provider:'Wikimedia Commons',title,author:String(m.Artist?.value||'').replace(/<[^>]*>/g,'').slice(0,250),source:'https://commons.wikimedia.org/?curid='+r.pageid,license:m.LicenseShortName?.value||'Check source',licenseURL:webAddress(m.LicenseUrl?.value),w:i.width,h:i.height,type:/illustration|drawing|painting|diagram/i.test(title)?'illustration':'photo',small:openMedia(i.thumburl)||i.url,big:i.url}
}
async function openImages(term,f,page,browser=false){
 if(!openFilters(f))throw Error('These filters require the Adobe catalog.');
 const headers=browser?{}:{'User-Agent':imageAgent,Accept:'application/json'};
 const count=20;
 const o=new URLSearchParams({q:term,page_size:String(count),page:String(page)});
 if(f.types.length===1&&f.types[0]!=='vector')o.set('category',f.types[0]==='photo'?'photograph':'illustration');
 const w=new URLSearchParams({action:'query',format:'json',origin:'*',generator:'search',gsrnamespace:6,gsrlimit:count,gsroffset:count*(page-1),gsrsearch:term,prop:'imageinfo',iiprop:'url|size|mime|extmetadata',iiextmetadatafilter:'Artist|LicenseShortName|LicenseUrl',iiurlwidth:330});
 const providers=[['Openverse','https://api.openverse.org/v1/images/?'+o],['Wikimedia Commons','https://commons.wikimedia.org/w/api.php?'+w]];
 let empty=false;
 for(const [source,url] of providers){
  try{
   const res=await fetch(url,{headers,signal:AbortSignal.timeout(browser?11500:6500),credentials:'omit',referrerPolicy:'no-referrer'});
   if(!res.ok)continue;
   const d=await res.json();
   if(d.error||d.detail)continue;
   const ov=source==='Openverse';
   const items=(ov?(d.results||[]).map(openItem):Object.values(d.query?.pages||{}).sort((a,b)=>a.index-b.index).map(commonsItem)).filter(x=>x&&matches(x,f));
   if(items.length)return {source,items,more:ov?d.page_count>page:!!d.continue,alternative:true};
   empty=true
  }catch{}
 }
 if(empty)return {source:'Open images',items:[],more:false,alternative:true};
 throw Error('Open image sources are temporarily unavailable.')
}
