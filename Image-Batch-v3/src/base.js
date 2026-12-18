const paths={
 grid:'M3 3h4v4H3zM10 3h4v4h-4zM17 3h4v4h-4zM3 10h4v4H3zM10 10h4v4h-4zM17 10h4v4h-4zM3 17h4v4H3zM10 17h4v4h-4zM17 17h4v4h-4z',
 big:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 zoom:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
 horizontal:'M2 6h20v12H2Z',vertical:'M6 2h12v20H6Z',square:'M4 4h16v16H4Z',panoramic:'M2 8h20v8H2Z',
 spark:'m10 4 2.5 7L19 13l-6.5 2L10 22l-2.5-7L1 13l6.5-2zM19 2v6m-3-3h6',
 file:'M14 2H5v20h14V7z M14 2v6h5 M12 12v6 M9 15h6',
 plug:'M8 3v5m8-5v5M5 8h14v3a7 7 0 0 1-14 0zM12 18v4',
 braces:'M9 3H7q-2 0-2 3v3q0 3-3 3 3 0 3 3v3q0 3 2 3h2M15 3h2q2 0 2 3v3q0 3 3 3-3 0-3 3v3q0 3-2 3h-2',
 indent:'M4 4h16M11 9h9m-9 6h9M4 20h16M4 9l3 3-3 3',
 copy:'M8 8h13v13H8zM4 15H3V3h12v1',
 search:'M17 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 wave:'M3 10v5M8 5v13M13 2v20M18 6v10M22 10v4',
 checkShield:'M12 2 4 5v6c0 5 3 8 8 11 5-3 8-6 8-11V5zM9 12l2 2 4-4',
 up:'M6 14l6-6 6 6',check:'M4 12l5 5L20 6',plus:'M12 5v14M5 12h14',
 external:'M14 4h6v6M20 4l-10 10M10 5H4v15h15v-6',
 sliders:'M4 7h6M14 7h6M4 17h3M11 17h9M14 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 panel:'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2ZM9 3v18',

 shield:'M12 2 4 5v6c0 5 3 8 8 11 5-3 8-6 8-11V5z M8.7 11.7l2.3 2.2 4.5-5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.2c-1 .8-2 1-2 2.5M12 17h.01',
 tune:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 upload:'M12 16V3m-5.5 5.5L12 3l5.5 5.5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
 folder:'M2.5 19V5q0-2 2-2h5l2.8 3H19q2 0 2 2v2M3 20l2.4-10H22l-2.3 10Z',
 download:'M12 3v12m-5-5 5 5 5-5M3.5 15.5v3q0 2 2 2h13q2 0 2-2v-3',
 x:'M6 6l12 12M18 6 6 18',play:'M7 4.8Q7 3.7 8 4.4L19 11.4Q20 12 19 12.6L8 19.6Q7 20.3 7 19.2Z',
 pause:'M6 5h3v14H6ZM15 5h3v14h-3Z',lock:'M7 10V7a5 5 0 0 1 10 0v3M5 10h14q1 0 1 1v9q0 1-1 1H5q-1 0-1-1v-9q0-1 1-1M12 14v3',
 music:'M9 17V5l12-3v14M9 17c0 5-8 6-8 2s8-5 8-2M21 16c0 5-8 6-8 2s8-5 8-2'
};
function icon(id){return '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="'+(['play','pause'].includes(id)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>'}
const safe=name=>name.replace(/[^\p{L}\p{N} ._()-]/gu,'_').replace(/^\.+/,'').slice(0,100)||'Image';
function save(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let j=0;j<8;j++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n});
function zipPart(id,len){
 const out=new Uint8Array(len),d=new DataView(out.buffer);
 d.setUint32(0,id,true);
 return {out,s:(i,a)=>d.setUint16(i,a,true),l:(i,a)=>d.setUint32(i,a,true)};
}

const $=s=>document.querySelector(s),el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
function button(label,cls,fn,ico){let b=el('button',cls);if(ico)b.innerHTML=icon(ico);if(label)b.append(label);b.onclick=fn;return b}
document.querySelectorAll('[data-i]').forEach(x=>x.outerHTML=icon(x.dataset.i));
function pack(entries){
 const locals=[],dirs=[];let offset=0,dirSize=0;
 for(const [filename,bytes] of entries){
  const name=new TextEncoder().encode(filename);
  let crc=-1;for(let k=0;k<bytes.length;k++)crc=(crc>>>8)^crcTable[(crc^bytes[k])&255];crc^=-1;
  const h=zipPart(0x04034b50,30+name.length),d=zipPart(0x02014b50,46+name.length);
  h.s(4,20);h.s(6,2048);h.s(12,33);h.l(14,crc);h.l(18,bytes.length);h.l(22,bytes.length);h.s(26,name.length);h.out.set(name,30);
  d.s(4,20);d.out.set(h.out.subarray(4,30),6);d.l(42,offset);d.out.set(name,46);dirs.push(d.out);
  locals.push(h.out,new Blob([bytes]));offset+=h.out.length+bytes.length;dirSize+=d.out.length;
 }
 const end=zipPart(0x06054b50,22);end.s(8,entries.length);end.s(10,entries.length);end.l(12,dirSize);end.l(16,offset);
 return new Blob([...locals,...dirs,end.out],{type:'application/zip'})
}
