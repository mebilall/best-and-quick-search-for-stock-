// Adobe Stock REST Search. Keys are supplied per request, never kept by the worker.
function apiURL(term,f,page){
 const url=new URL('https://stock.adobe.io/Rest/Media/1/Search/Files');
 const p=url.searchParams;
 const field=(k,v)=>p.set('search_parameters['+k+']',String(v));
 const filter=(k,v)=>field('filters]['+k,v);
 field('words',term);field('limit',100);field('offset',100*(page-1));
 field('order',f.undiscovered?'undiscovered':f.sort);field('thumbnail_size',240);
 for(const type of f.types.length?f.types:enums.types)filter('content_type:'+type,1);
 filter('premium',f.price==='all'?'all':f.price==='premium');
 if(f.ai!=='all')filter('gentech',f.ai==='only');
 if(f.orientation.length===1){
  if(f.orientation[0]==='panoramic')filter('panoramic:on',1);
  else filter('orientation',f.orientation[0]);
 }
 if(f.unit==='mp'&&f.mp)filter('area_m_pixels',f.mp+'-');
 if(f.unit==='pixels'){
  if(f.width)filter('image_width',f.width+'-');
  if(f.height)filter('image_height',f.height+'-')
 }
 if(f.color)filter('colors',f.color.slice(1));
 if(f.copy)filter('copy_space',1);
 if(f.background.includes('transparent'))filter('transparent',1);
 if(f.background.includes('isolated'))filter('isolated:on',1);
 for(const icon of f.icons)p.append('search_parameters[filters][icon_option][]',icon==='sheet'?'icon_sheet':'single_icon');
 for(const c of ['nb_results','id','title','creator_name','width','height','media_type_id','premium_level_id','is_gentech','is_transparent','thumbnail_240_url','thumbnail_1000_url'])p.append('result_columns[]',c);
 return url.href
}
async function apiSearch(term,f,page,key){
 if(!/^[a-zA-Z0-9_-]{8,128}$/.test(key))return fail('Check the Adobe Stock client ID.');
 if(f.people!=='all'||f.ethnicity.length||f.local||f.rights!=='all'||f.blur||f.vivid)return fail('For people, usage rights, local artists or focus filters use the Windows app or open the filtered Adobe search.',422);
 const response=await fetch(apiURL(term,f,page),{headers:{'x-api-key':key,'X-Product':'ImageBatch/2.0','Accept':'application/json'},redirect:'error',signal:AbortSignal.timeout(25000)});
 if(!response.ok)return fail('Adobe Stock API returned '+response.status+'. Check your Stock API access and filter choices.',response.status===429?429:502);
 const result=await response.json();
 if(!Array.isArray(result.files))return fail('Adobe returned an unreadable search response.',502);
 const items=result.files.map(r=>normalize({...r,thumbnail_url:r.thumbnail_240_url,content_type_id:r.media_type_id,is_premium:r.premium_level_id>1})).filter(Boolean);
 if(!items.length&&result.files.length)return fail('Adobe returned no usable preview URLs.',502);
 return json({items,more:(result.nb_results??0)>page*100,source:'Adobe API'})
}
