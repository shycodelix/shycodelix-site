// Presentation only. Keep the warm practical bounded to the near-left bar;
// the cyan vending light and the room/collision state are elsewhere.
export const shopSpill=Object.freeze([0xffa862,22,-2.43,1.94,2.28,4.5]);

// One shared RG8 mask for the existing local -1..1 puddle shape. Three's
// alphaMap reads green. The feather lies *inside* the original contour, so
// the silhouette stays put and cannot create a fringe on the dry road.
export function puddleEdgeMask(points){
  const size=64,data=new Uint8Array(size*size*2),feather=.14;
  const sides=points.map(([ax,ay],i)=>{
    const [bx,by]=points[(i+1)%points.length];
    const dx=bx-ax,dy=by-ay;
    return {ax,ay,bx,by,dx,dy,len:dx*dx+dy*dy};
  });
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(i+.5)*2/size-1,y=(j+.5)*2/size-1;
    let inside=false,nearest=Infinity;
    for(const {ax,ay,bx,by,dx,dy,len} of sides){
      if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
      if(!len)continue;
      const u=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/len));
      const px=x-ax-u*dx,py=y-ay-u*dy;
      nearest=Math.min(nearest,px*px+py*py);
    }
    if(!inside)continue;
    const t=Math.min(1,Math.sqrt(nearest)/feather);
    data[(j*size+i)*2+1]=Math.round(255*t*t*(3-2*t));
  }
  return {data,size};
}
