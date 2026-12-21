// A small PNG reader for the art tests (2026-12-21, user: 「超嚴謹的檢測可以變寬鬆一點」). The tests check what the game
// depends on (size, cells, a clear background, hard edges, the classes' neutral grey), not how a file is encoded: any
// non-interlaced PNG of 8 bits or less decodes, and no colour count, colour depth or hash is pinned.
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';

const CHANNELS={0:1,2:3,3:1,4:2,6:4};
export function readPng(source){
 const png=Buffer.isBuffer(source)?source:readFileSync(source);
 let pos=8,ihdr=null,plte=null,trns=null;const idat=[];
 while(pos<png.length){
  const len=png.readUInt32BE(pos),type=png.toString('ascii',pos+4,pos+8),data=png.subarray(pos+8,pos+8+len);
  if(type==='IHDR')ihdr=data;else if(type==='PLTE')plte=data;else if(type==='tRNS')trns=data;else if(type==='IDAT')idat.push(data);
  pos+=12+len;
 }
 const width=ihdr.readUInt32BE(0),height=ihdr.readUInt32BE(4),depth=ihdr[8],kind=ihdr[9];
 if(ihdr[12])throw new Error('interlaced PNGs are not read here');
 if(depth===16)throw new Error('16-bit PNGs are not read here');
 const channels=CHANNELS[kind],bpp=Math.max(1,channels*depth/8),stride=Math.ceil(width*channels*depth/8);
 const raw=inflateSync(Buffer.concat(idat)),rows=Buffer.alloc(stride*height);
 for(let y=0;y<height;y++){
  const filter=raw[y*(stride+1)],line=raw.subarray(y*(stride+1)+1,(y+1)*(stride+1)),out=rows.subarray(y*stride,(y+1)*stride),prev=y?rows.subarray((y-1)*stride,y*stride):null;
  for(let i=0;i<stride;i++){
   const a=i>=bpp?out[i-bpp]:0,b=prev?prev[i]:0,c=prev&&i>=bpp?prev[i-bpp]:0;
   let v=line[i];
   if(filter===1)v+=a;else if(filter===2)v+=b;else if(filter===3)v+=(a+b)>>1;
   else if(filter===4){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);v+=pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
   out[i]=v&255;
  }
 }
 // Sample n of row y (n counts samples, not pixels), for any bit depth.
 const sample=(y,n)=>{if(depth===8)return rows[y*stride+n];const bit=n*depth,byte=rows[y*stride+(bit>>3)];return (byte>>(8-depth-(bit&7)))&((1<<depth)-1);};
 const pixels=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const o=(y*width+x)*4;let r,g,b,a=255;
  if(kind===3){const i=sample(y,x);r=plte[i*3];g=plte[i*3+1];b=plte[i*3+2];a=trns&&i<trns.length?trns[i]:255;}
  else if(kind===0||kind===4){const s=sample(y,x*channels),v=depth===8?s:Math.round(s*255/((1<<depth)-1));r=g=b=v;if(kind===4)a=sample(y,x*channels+1);else if(trns&&s===trns.readUInt16BE(0))a=0;}
  else{r=sample(y,x*channels);g=sample(y,x*channels+1);b=sample(y,x*channels+2);if(kind===6)a=sample(y,x*channels+3);else if(trns&&r===trns.readUInt16BE(0)&&g===trns.readUInt16BE(2)&&b===trns.readUInt16BE(4))a=0;}
  pixels[o]=r;pixels[o+1]=g;pixels[o+2]=b;pixels[o+3]=a;
 }
 return {width,height,pixels};
}
// One cell of an image (an atlas cell, or the whole image), as [r,g,b,a] per pixel.
export function cell(img,x=0,y=0,w=img.width,h=img.height){
 const out=[];for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){const o=(j*img.width+i)*4;out.push([img.pixels[o],img.pixels[o+1],img.pixels[o+2],img.pixels[o+3]]);}return out;
}
// What the game needs of a sprite cell: something drawn, hard edges (a half-clear pixel smears under pixelated
// scaling) and its background: 'clear' round a unit or prop, 'opaque' for a texture that fills its tile, 'any' for
// parts that may be either. `grey`: the classes' tint maps brightness, so their art stays neutral grey.
export function spriteProblems(px,{grey=false,background='clear'}={}){
 const problems=[],drawn=px.filter(p=>p[3]>0);
 if(!drawn.length)problems.push('nothing drawn');
 if(background==='opaque'&&drawn.length!==px.length)problems.push('a tile with clear pixels');
 if(background==='clear'&&drawn.length===px.length)problems.push('no clear background');
 if(px.some(p=>p[3]>0&&p[3]<255))problems.push('half-clear pixels');
 if(grey&&drawn.some(([r,g,b])=>Math.max(r,g,b)-Math.min(r,g,b)>6))problems.push('not neutral grey');
 return problems;
}
export const cellKey=px=>px.map(p=>p.join(',')).join(';');
