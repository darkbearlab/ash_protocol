// The floor transition (3.243.0, user 2026-12-22: 「先一個訊號切斷的樣子 然後訊號恢復 恢復時已經在新的樓層」). The picture
// of the floor being left breaks up, collapses and goes dark; it comes back through static already on the new floor.
// Presentation only: the turn is resolved and saved before it starts. The controller (src/controller.js startFloorCut)
// owns it and shows the new floor's HUD and messages when the signal returns; Renderer.draw paints it. It runs on real time.
// No strobing: one soft line of light, and static that never fills the screen at full contrast. With reduced motion or the
// signal interference switched off it is a plain fade through dark (`calm`).
export const FLOOR_CUT=Object.freeze({breakMs:340,collapseMs:170,darkMs:560,recoverMs:560,calmOutMs:180,calmDarkMs:420,calmInMs:240,guardMs:250,bands:18});
export function cutPhase(ms,calm=false){
  const T=FLOOR_CUT,steps=calm?[['fade-out',T.calmOutMs],['dark',T.calmDarkMs],['fade-in',T.calmInMs]]:[['break',T.breakMs],['collapse',T.collapseMs],['dark',T.darkMs],['recover',T.recoverMs]];
  let at=0;for(const [name,length] of steps){if(ms<at+length)return {name,p:Math.max(0,(ms-at)/length)};at+=length;}
  return {name:'done',p:1};
}
// From here on the new floor may show (the HUD too): the dark is over.
export const cutArrived=(ms,calm=false)=>['recover','fade-in','done'].includes(cutPhase(ms,calm).name);

const hash=(a,b)=>{let h=Math.imul(a+1|0,374761393)^Math.imul(b+7|0,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
const smooth=p=>p*p*(3-2*p),shared=new Map();
function sheet(name,w,h){let c=shared.get(name);if(!c){c=document.createElement('canvas');shared.set(name,c);}if(c.width!==w||c.height!==h){c.width=w;c.height=h;c.fresh=true;}return c;}
export function copyOf(canvas,name='floor-cut-old'){const c=sheet(name,canvas.width,canvas.height),x=c.getContext('2d');x.globalCompositeOperation='copy';x.drawImage(canvas,0,0);return c;}
// One tile of static, moved about rather than redrawn.
function noise(){const c=sheet('floor-cut-noise',160,160);if(!c.fresh)return c;c.fresh=false;const x=c.getContext('2d'),img=x.createImageData(160,160),d=img.data;for(let i=0;i<d.length;i+=4){const v=hash(i,3);d[i]=150+v*70;d[i+1]=175+v*70;d[i+2]=165+v*70;d[i+3]=hash(i,9)**2*255;}x.putImageData(img,0,0);return c;}
function grain(c,W,H,alpha,step,y=0,h=H,dpr=2){
  if(alpha<=0)return;const n=noise(),s=160*dpr,ox=-hash(step,1)*s,oy=-hash(step,2)*s;
  c.save();c.beginPath();c.rect(0,y,W,h);c.clip();c.globalAlpha=alpha;c.imageSmoothingEnabled=false;for(let a=oy;a<H;a+=s)if(a+s>y&&a<y+h)for(let b=ox;b<W;b+=s)c.drawImage(n,b,a,s,s);c.restore();
}
function scanlines(c,W,H,alpha,dpr){c.save();c.globalAlpha=alpha;c.fillStyle='#000';for(let y=0;y<H;y+=3*dpr)c.fillRect(0,y,W,dpr);c.restore();}
// The frame in torn bands, rolled by `roll` (a fraction of the height) and pushed apart by `tear` (pixels), with red and
// blue-green ghosts `split` pixels to the sides.
function torn(c,src,W,H,{roll=0,tear=0,split=0,alpha=1,step=0,shown=()=>true}){
  const n=FLOOR_CUT.bands,off=((roll*H)%H+H)%H;
  const band=(y,h,dx)=>{const from=(y-off+H)%H,first=Math.min(h,H-from);c.drawImage(src,0,from,W,first,dx,y,W,first);if(first<h)c.drawImage(src,0,0,W,h-first,dx,y+first,W,h-first);};
  c.save();c.globalAlpha=alpha;
  for(let i=0;i<n;i++){
    if(!shown(i))continue;
    const y=Math.round(i*H/n),h=Math.round((i+1)*H/n)-y,k=hash(i,step),dx=Math.round((k-.5)*2*tear*(k>.72||k<.2?1:.25));
    band(y,h,dx);
    if(split>.5){c.save();c.globalCompositeOperation='screen';c.globalAlpha=alpha*.32;band(y,h,dx+Math.round(split));band(y,h,dx-Math.round(split));c.restore();}
  }
  c.restore();
}
// Paints one frame onto the battlefield canvas. `cut` is {old,dir,calm,lines}: the floor being left, 1 going down and -1 going
// up, and the words shown in the dark. In the last phase the canvas already holds the new floor. dpr: canvas pixels per CSS pixel.
export function paintCut(canvas,cut,ms,dpr=2){
  const {name,p}=cutPhase(ms,cut.calm),c=canvas.getContext('2d'),W=canvas.width,H=canvas.height,step=Math.floor(ms/60);
  if(name==='done'||!W||!H)return;
  const ground=()=>{c.globalAlpha=1;c.fillStyle='#05090a';c.fillRect(0,0,W,H);};
  c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.imageSmoothingEnabled=false;
  if(name==='fade-out'){ground();c.globalAlpha=1-p;c.drawImage(cut.old,0,0,W,H);}
  else if(name==='fade-in'){c.globalAlpha=1-p;c.fillStyle='#05090a';c.fillRect(0,0,W,H);}
  else if(name==='break'){
    const k=p*p;ground();torn(c,cut.old,W,H,{roll:-cut.dir*k*.3,tear:(3+k*46)*dpr,split:(1+k*9)*dpr,alpha:1-k*.35,step});
    grain(c,W,H,.08+k*.5,step,0,H,dpr);scanlines(c,W,H,.12+p*.2,dpr);
  }else if(name==='collapse'){
    // What is left of the picture flattens into a line, and the line runs in to a point.
    ground();const squash=Math.max(0,1-p/.55),flat=Math.max(2*dpr,H*squash**3),line=p<.55?1:1-smooth((p-.55)/.45),w=Math.max(3*dpr,W*line);
    if(squash>0){c.globalAlpha=.75;c.drawImage(cut.old,0,0,W,H,0,(H-flat)/2,W,flat);}
    const g=c.createLinearGradient(0,H/2-26*dpr,0,H/2+26*dpr);g.addColorStop(0,'#9fe8d000');g.addColorStop(.5,'#c9ffeb88');g.addColorStop(1,'#9fe8d000');
    c.globalAlpha=Math.min(1,p*2.2)*(p>.85?(1-p)/.15:1);c.fillStyle=g;c.fillRect((W-w)/2,H/2-26*dpr,w,52*dpr);c.fillStyle='#eafff6';c.fillRect((W-w)/2,H/2-dpr,w,2*dpr);
  }else if(name==='dark'){
    ground();if(!cut.calm){grain(c,W,H,.1,step,0,H,dpr);const y=((ms*.22*-cut.dir*dpr)%H+H)%H;c.globalAlpha=.05;c.fillStyle='#bfe9d8';c.fillRect(0,y,W,34*dpr);scanlines(c,W,H,.35,dpr);}
    words(c,cut,p,W,H,dpr);
  }else if(name==='recover'){
    // Bands lock in one after another, from the side the new floor lies on; the rest is still static.
    const fresh=copyOf(canvas,'floor-cut-new'),q=1-p,n=FLOOR_CUT.bands,late=i=>(cut.dir>0?i/n:1-i/n)*.45+hash(i,77)*.3;
    ground();torn(c,fresh,W,H,{roll:cut.dir*q**4*.22,tear:q*q*40*dpr,split:q*q*9*dpr,step,shown:i=>p>late(i)});
    for(let i=0;i<n;i++){const y=Math.round(i*H/n),h=Math.round((i+1)*H/n)-y,on=p>late(i);grain(c,W,H,on?q*q*.4:.42,step+i,y,h,dpr);if(on&&p-late(i)<.09){c.globalAlpha=.3;c.fillStyle='#c9ffeb';c.fillRect(0,y,W,h);c.globalAlpha=1;}}
    scanlines(c,W,H,q*.3,dpr);
  }
  c.restore();
}
function words(c,cut,p,W,H,dpr){
  const [lost,again,place]=cut.lines,back=p>.42,u=dpr,cx=W/2,cy=H/2;
  c.textAlign='center';c.textBaseline='middle';
  const say=(text,y,size,color,weight=600)=>{c.font=`${weight} ${size*u}px 'IBM Plex Mono','Noto Sans TC',monospace`;c.fillStyle=color;c.fillText(text,cx,y,W-40*u);};
  c.globalAlpha=Math.min(1,p*7)*(p>.94?(1-p)/.06:1);
  if(!back){say(lost,cy,17,'#ff9a86');c.fillStyle='#ff9a8655';c.fillRect(cx-70*u,cy+18*u,140*u,u);c.fillRect(cx-70*u,cy-19*u,140*u,u);return;}
  say(again,cy-20*u,11,'#8fc9b4',500);say(place,cy+3*u,17,'#dffcf0');
  // The link bar fills in blocks.
  const n=14,on=Math.floor((p-.42)/.5*n)+1,w=9*u,gap=2*u,left=cx-(n*(w+gap)-gap)/2;for(let i=0;i<n;i++){c.fillStyle=i<on?'#8ff0cd':'#8ff0cd2a';c.fillRect(left+i*(w+gap),cy+24*u,w,4*u);}
}
