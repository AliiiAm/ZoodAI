const size=64,bytes=size*size*4,buffer=Buffer.alloc(22+40+bytes+size*size/8);
buffer.writeUInt16LE(1,2);buffer.writeUInt16LE(1,4);buffer[6]=buffer[7]=size;buffer.writeUInt16LE(1,10);buffer.writeUInt16LE(32,12);
buffer.writeUInt32LE(buffer.length-22,14);buffer.writeUInt32LE(22,18);buffer.writeUInt32LE(40,22);buffer.writeUInt32LE(size,26);buffer.writeUInt32LE(size*2,30);buffer.writeUInt16LE(1,34);buffer.writeUInt16LE(32,36);
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const idx=62+((size-1-y)*size+x)*4;
 const radius=Math.hypot(Math.max(0,Math.abs(x-31.5)-17),Math.max(0,Math.abs(y-31.5)-17));
 let rgb=[29,30,34];for(const [u,v,w,h,color] of [[16,15,48,15,[172,210,255]],[48,15,16,49,[119,162,255]],[16,49,48,49,[120,240,226]],[29,32,39,32,[187,212,255]]]){
 const dx=w-u,dy=h-v,k=Math.min(1,Math.max(0,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy)));
 const a=Math.min(1,Math.max(0,4-Math.hypot(x-u-k*dx,y-v-k*dy)));rgb=rgb.map((n,i)=>n*(1-a)+color[i]*a)}
 buffer.set([...rgb.reverse(),Math.max(0,Math.min(1,15-radius))*255],idx)
}
require('fs').writeFileSync('zoodai.ico',buffer);
