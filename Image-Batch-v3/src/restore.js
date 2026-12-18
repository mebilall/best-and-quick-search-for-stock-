// Fuse the public preview pair at the larger raster size. All coordinates
// describe the 1000-pixel proof layout. No changes to attached originals.
function restore(data,w,h){
 const n=w*h*4,large=data.subarray(0,n),guide=data.subarray(n),s=Math.max(w,h)/1000;
 if(!w||!h||guide.length!==n||w*h>2400000)throw Error('Invalid preview pair');
 const field=new Uint8Array(w*h);
 const weight=(x,a,b)=>Math.min(1,Math.max(0,(b-x)/(b-a)));
 // The repeated diagonal lettering sits on two staggered lattices.
 for(const [ax,ay] of [[110,123],[237,165]]){
  for(let i=-2;i<=7;i++)for(let j=-5;j<=5;j++){
   const cx=(ax+171.1*i+161.08*j)*s,cy=(ay+171.1*i-161.08*j)*s;
   if(cx< -90*s||cx>w+90*s||cy< -90*s||cy>h+90*s)continue;
   for(let y=Math.max(0,Math.floor(cy-90*s));y<Math.min(h,cy+90*s);y++){
    const dy=(y-cy)/s;
    for(let x=Math.max(0,Math.floor(cx+(-dy-40)*s));x<Math.min(w,cx+(-dy+35)*s);x++){
     let dx=(x-cx)/s;
     let a=weight(Math.abs(dx+dy+3),19,34)*weight(Math.abs(dx-dy),120,149);
     field[y*w+x]=Math.max(field[y*w+x],Math.round(a*255))
    }
   }
  }
 }
 // Vertical ID and possible edge-clipped stamps.
 let mismatch=0,count=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=y*w+x;
  const edge=weight(Math.abs(x/s-22),14,25)*weight((h-y)/s,259,282);
  const corner=weight((x+y)/s,79,98);
  field[k]=Math.max(field[k],Math.round(255*Math.max(edge,corner)));
  if(!field[k]&&k%9===0){
   mismatch+=Math.abs(large[4*k+1]-guide[4*k+1]);count++
  }
 }
 if(!count||mismatch/count>31)throw Error('The previews differ too much to align.');
 const copy=large.slice();
 for(let k=0;k<field.length;k++){
  if(!field[k])continue;
  const mix=field[k]/255,i=k*4,x=k%w,y=Math.floor(k/w);
  const l=x>1?i-8:i,r=x<w-2?i+8:i,t=y>1?i-8*w:i,b=y<h-2?i+8*w:i;
  const donor=k+(x+35<w?34:-34);
  const texture=donor>0&&donor<w*h&&!field[donor]&&Math.abs(copy[4*donor+1]-copy[4*donor-3])<14&&Math.abs(guide[4*donor+1]-guide[i+1])<26;
  for(let c=0;c<3;c++){
   const v=guide[i+c],blur=(guide[l+c]+guide[r+c]+guide[t+c]+guide[b+c])*.25;
   const grain=texture?Math.max(-6,Math.min(6,copy[donor*4+c]-guide[donor*4+c])):0;
   let repaired=v+Math.min(9,Math.max(-9,(v-blur)*.25))+grain*.65;
   large[i+c]=Math.max(0,Math.min(255,Math.round(copy[i+c]*(1-mix)+mix*repaired)));
  }
 }
 return large
}
