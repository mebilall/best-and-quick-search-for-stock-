const defaults={types:[],price:'all',ai:'all',orientation:[],people:'all',background:[],ethnicity:[],rights:'all',icons:[],local:false,undiscovered:false,copy:false,blur:0,vivid:0,color:'',unit:'pixels',width:0,height:0,mp:0,limit:6,sort:'relevance'};
const enums={types:['photo','illustration','vector'],price:['all','standard','premium'],ai:['all','only','exclude'],orientation:['horizontal','vertical','square','panoramic'],people:['all','include','exclude'],background:['transparent','isolated'],ethnicity:['black','east_asian','hispanic','indigenous','middle_eastern','multiracial','pacific_islander','south_asian','southeast_asian','white'],rights:['all','commercial','editorial'],icons:['sheet','single'],unit:['pixels','mp'],sort:['relevance','creation','nb_downloads']};
function options(input={}){
 const out={};
 for(let [k,v] of Object.entries(input)){
  k=({subcategory:'types',type:'types',generativeAI:'ai',minWidth:'width',minHeight:'height',copySpace:'copy',results:'limit',order:'sort'})[k]||k;
  if(!Object.hasOwn(defaults,k))continue;
  if(Array.isArray(defaults[k])){
   const arr=(Array.isArray(v)?v:String(v).split(',')).map(x=>String(x).trim().toLowerCase().replaceAll(' ','_').replace(/^(photo|illustration|vector)s$/,'$1')).filter(x=>x&&x!=='all');
   if(arr.some(x=>!enums[k].includes(x)))throw Error('Unsupported '+k+' filter.');
   out[k]=[...new Set(arr)];
  }else if(typeof defaults[k]==='number'){
   const [lo,hi]=({limit:[1,30],blur:[0,4],vivid:[-4,4],mp:[0,100]})[k]||[0,30000];
   if(!Number.isInteger(+v)||+v<lo||+v>hi)throw Error('Choose '+k+' between '+lo+' and '+hi+'.');
   out[k]=+v;
  }else if(typeof defaults[k]==='boolean')out[k]=[true,1,'1','true'].includes(v);
  else if(k==='color'){if(v&&!/^#?[0-9a-f]{6}$/i.test(v))throw Error('Use a six-digit hex color.');out[k]=v?'#'+v.replace('#',''):''}
  else{v=String(v).toLowerCase();if(!enums[k].includes(v))throw Error('Unsupported '+k+' filter.');out[k]=v}
 }
 return out
}
function parseList(str){
 let data;
 try{data=JSON.parse(str)}catch{if(/^[\s]*[\[{]/.test(str))throw Error('Check the JSON quotes and commas.');data=str.split('\n').filter(x=>x.trim())}
 const list=Array.isArray(data)?data:data?.images??data?.queries??data?.icons??[data];
 if(!Array.isArray(list)||!list.length||list.length>50)throw Error('Use 1–50 search terms.');
 return {filters:options(data?.filters||data?.globalFilters),terms:list.map(x=>{
  let term=typeof x==='string'?x:x?.query||x?.term||x?.name||x?.['search result of'];
  if(typeof term!=='string'||!term.trim()||term.length>150)throw Error('Each search needs a name up to 150 characters.');
  return {term:term.trim(),filters:typeof x==='string'?{}:{...options(x),...options(x.filters)}}
 })};
}
function stockURL(term,f,page=1){
 const p=new URLSearchParams({k:term}),add=(k,v)=>p.set('filters['+k+']',v);
 for(const t of f.types.length?f.types:enums.types)add('content_type:'+(t==='vector'?'zip_vector':t),1);
 add('content_type:image',1);
 if(f.price==='standard')p.set('price[$]',1);if(f.price==='premium'){p.set('price[$$]',1);p.set('price[$$$]',1)}
 if(f.sort!=='relevance')p.set('order',f.sort);
 if(f.ai!=='all')add('gentech',f.ai);
 if(f.orientation.length)add('orientation',f.orientation.join(','));
 if(f.people!=='all')add('releases:is_'+f.people,1);
 if(f.ethnicity.length)add('ethnicity',f.ethnicity.join(','));
 if(f.copy)p.set('copy_space[all]',1);
 if(f.local)add('local_artists','only');
 if(f.undiscovered)add('undiscovered','only');
 for(const b of f.background)add(b,'only');
 for(const i of f.icons)add('icon_'+i,'only');
 if(f.rights!=='all'){add('illustrative',f.rights==='editorial'?'include':'exclude')}
 if(f.color)p.set('color',f.color.slice(1));
 if(f.blur)p.set('scoring[ae_depth_of_field]',f.blur);
 if(f.vivid)p.set('scoring[ae_vivid_color]',f.vivid);
 if(f.unit==='mp'&&f.mp){add('size','mega_pixels');add('mega_pixels_min',f.mp)}
 if(f.unit==='pixels'&&(f.width||f.height)){add('size','pixels');if(f.width)add('pixels_width_min',f.width);if(f.height)add('pixels_height_min',f.height)}
 if(page>1)p.set('search_page',page);
 return 'https://stock.adobe.com/search/images?'+p
}
function mediaURL(str){
 try{let u=new URL(str);if(u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&/^(?:as|t)\d+\.ftcdn\.net$/.test(u.hostname)&&/\/(?:\d+)_F_\d+_[a-zA-Z0-9_-]+\.(?:jpg|jpeg|webp|png)$/i.test(u.pathname))return u.origin+u.pathname}catch{}
 return ''
}
function normalize(r){
 const id=String(r.content_id||r.id),small=mediaURL(r.thumbnail_url||r.thumbnail_500_url||r.thumbnail_url_webp),big=mediaURL(r.content_thumb_extra_large_url||r.thumbnail_1000_url);
 if(!/^\d+$/.test(id)||!small||r.is_video||r.is_audio||r.is_3D||r.is_template)return;
 const type=r.is_vector||/vector/i.test(r.media_type_label)||r.content_type_id==3?'vector':/illustration/i.test(r.media_type_label)||r.content_type_id==2?'illustration':'photo';
 return {id,title:String(r.title||'Adobe Stock '+id).slice(0,220),author:String(r.author||r.creator_name||''),w:+(r.content_original_width||r.width)||0,h:+(r.content_original_height||r.height)||0,type,small,big,ai:!!(r.is_gentech||r.is_firefly_generated),premium:!!r.is_premium,transparent:!!r.is_transparent,panorama:!!r.is_panoramic,editorial:!!(r.is_editorial||r.is_illustrative),rank:r.order_key??9999}
}
function parsePage(html){
 const m=html.match(/<script[^>]+id=["']image-detail-json["'][^>]*>([\s\S]*?)<\/script>/i);
 if(!m){if(/browse 0 stock|no results found/i.test(html))return [];throw Error('Adobe Stock did not return a results page.')}
 return Object.values(JSON.parse(m[1])).map(normalize).filter(Boolean).sort((a,b)=>a.rank-b.rank)
}
function matches(t,f){
 const ratio=t.w/t.h;
 return (!f.types.length||f.types.includes(t.type))&&(f.price==='all'||t.premium===(f.price==='premium'))&&(f.ai==='all'||t.ai===(f.ai==='only'))&&
 (f.unit==='mp'?t.w*t.h>=f.mp*1e6:t.w>=f.width&&t.h>=f.height)&&
 (!f.background.includes('transparent')||t.transparent)&&
 (f.rights==='all'||t.editorial===(f.rights==='editorial'))&&
 (!f.orientation.length||f.orientation.some(s=>s==='horizontal'?ratio>1.02:s==='vertical'?ratio<.98:s==='square'?Math.abs(ratio-1)<=.02:t.panorama||ratio>2.2||ratio<.455))
}
