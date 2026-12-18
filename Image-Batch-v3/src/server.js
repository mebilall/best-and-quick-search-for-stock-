const json=(o,status=200)=>Response.json(o,{status,headers:{'Cache-Control':'private, no-store'}});
const fail=(s,code=400)=>json({error:s},code);
async function search(q,key){
 const term=String(q.term||'').trim(),f={...defaults,...options(q.filters)},page=Math.min(100,Math.max(1,parseInt(q.page)||1));
 if(!term||term.length>150)return fail('Check search term.');
 if(key)return apiSearch(term,f,page,key);
 const url=stockURL(term,f,page);
 const resp=await fetch(url,{headers:{'User-Agent':imageAgent,'Accept':'text/html','Accept-Language':'en-US,en;q=0.8'},signal:AbortSignal.timeout(q.backup?9500:26000),redirect:'follow'});
 if(resp.status===403)return json({error:'Adobe denied this server’s catalog request.',blocked:true},502);
 if(!resp.ok)return fail('Adobe Stock returned '+resp.status+'. Open the search on Adobe or import a saved search page.',502);
 const html=await resp.text();
 let items;
 try{items=parsePage(html)}catch{return fail('Catalog unavailable. Open Adobe Stock and import the saved results page.',502)}
 return json({items,more:items.length>=70})
}
async function handle(req){
 const url=new URL(req.url),path=url.pathname;
 if(req.method==='GET'&&Object.hasOwn(assets,path)){
  const [type,v,encoded]=assets[path];
  return new Response(encoded?Uint8Array.from(atob(v),x=>x.charCodeAt(0)):v,{headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':encoded?'private, max-age=86400':'no-store'}});
 }
 if(req.method==='GET'&&path==='/api/image'){
  const src=mediaURL(url.searchParams.get('src'))||openMedia(url.searchParams.get('src'));
  if(!src)return fail('Invalid preview address');
  const r=await fetch(src,{redirect:'error',signal:AbortSignal.timeout(28000)});
  const type=r.headers.get('content-type')||'';
  if(!r.ok||!/^image\/(jpeg|png|webp)/i.test(type))return fail('Preview unavailable',502);
  return new Response(r.body,{headers:{'Content-Type':type,'Cache-Control':'private, max-age=86400','X-Content-Type-Options':'nosniff'}})
 }
 if(req.method!=='POST')return fail('Not found',404);
 if(req.headers.get('Origin')&&req.headers.get('Origin')!==url.origin&&req.headers.get('Sec-Fetch-Site')!=='same-origin')return fail('Origin mismatch',403);
 if(path==='/api/search'){
  const raw=await req.text();if(raw.length>6000)return fail('Too many filters.');
  let q;try{q=JSON.parse(raw);options(q.filters)}catch{return fail('Invalid search or filters.')}
  const key=req.headers.get('X-Stock-Client');
  if(!q||typeof q.term!=='string'||!q.term.trim()||q.term.length>150)return fail('Check search term.');
  const f={...defaults,...options(q.filters)};
  if(!q.backup||key||!openFilters(f))return search(q,key);
  let adobe;
  try{adobe=await search(q,key);if(adobe.ok||adobe.status<500)return adobe}catch{}
  try{
   const d=await openImages(q.term.trim(),f,Math.max(1,Math.min(100,parseInt(q.page)||1)));
   return json({...d,adobeUnavailable:true})
  }catch{return json({error:'Live catalogs unavailable from this server.',blocked:true,tryBrowser:true},502)}
 }
 if(path==='/api/restore'){
  const w=Number(url.searchParams.get('w')),h=Number(url.searchParams.get('h'));
  if(![w,h].every(z=>Number.isInteger(z)&&z>0&&z<=2500)||w*h>2400000||+req.headers.get('content-length')>19200000)return fail('Invalid size');
  const raw=await req.arrayBuffer();
  if(raw.byteLength!==w*h*8)return fail('Invalid pair size.');
  let pixels;try{pixels=restore(new Uint8Array(raw),w,h)}catch{return fail('Mismatched preview pair.',422)}
  return new Response(pixels,{headers:{'Content-Type':'application/octet-stream','Cache-Control':'no-store'}})
 }
 return fail('Not found',404)
}
export default {async fetch(req){try{return await handle(req)}catch(e){return fail(e.name==='TimeoutError'?'Adobe Stock timed out. Retry this group.':'Request failed. Retry or use a saved page.',502)}}}
