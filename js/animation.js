'use strict';
// Procedural 3D ASCII bouquet. Its characters fall and transform into uppercase D
// letters at the exact original portrait positions.
const $=id=>document.getElementById(id), canvas=$('scene'),ctx=canvas.getContext('2d');
const PI=Math.PI, TAU=PI*2, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t, ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const rand=n=>{const v=Math.sin(n*91.713+31.19)*43758.5453;return v-Math.floor(v)};
const raw=Uint8Array.from(atob(portraitColors),v=>v.charCodeAt(0));
const mobile=matchMedia('(pointer: coarse), (max-width: 760px)').matches,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const C=132,R=144,N=C*R;
const FORM=2.2,ORBIT=5.2,BREAK=4.8,ASSEMBLE=6.2,END=FORM+ORBIT+BREAK+ASSEMBLE;
let stage='intro',start=0,frameId=0,last=0,doneAt=0,viewportW=0,viewportH=0,fit=1,confettiTimer;
const particles=[];
const finalCanvas=document.createElement('canvas');finalCanvas.width=1248;finalCanvas.height=1776;const finalCtx=finalCanvas.getContext('2d');
// Pre-render a compact atlas of actual ASCII glyphs, not geometric petal shapes.
const CHARACTERS=['@','#','%','*','+',':','.', 'D','/','|'];
const sprite=document.createElement('canvas'),TILE=20,Q=11,COL=80;
sprite.width=COL*TILE;sprite.height=Math.ceil(Q**3*CHARACTERS.length/COL)*TILE;
const sc=sprite.getContext('2d');sc.textAlign='center';sc.textBaseline='middle';sc.font='bold 17px monospace';
const rgb=(r,g,b)=>[clamp(Math.round(r),0,255),clamp(Math.round(g),0,255),clamp(Math.round(b),0,255)];
function paletteIndex(r,g,b){return Math.round(r/255*(Q-1))*Q*Q+Math.round(g/255*(Q-1))*Q+Math.round(b/255*(Q-1))}
function colorText(c){return 'rgb('+c.join(',')+')'}
function glyphIndex(color,char){return color*CHARACTERS.length+char}
for(let r=0;r<Q;r++)for(let g=0;g<Q;g++)for(let b=0;b<Q;b++){
  let color=r*Q*Q+g*Q+b;sc.fillStyle=colorText(rgb(r*255/(Q-1),g*255/(Q-1),b*255/(Q-1)));
  for(let k=0;k<CHARACTERS.length;k++){
    let i=glyphIndex(color,k),x=(i%COL)*TILE,y=Math.floor(i/COL)*TILE;
    sc.fillText(CHARACTERS[k],x+TILE/2,y+TILE/2+.4);
  }
}
function glyph(c,index,x,y,size,alpha=1){
 if(alpha<=.012||size<.35)return;
 c.globalAlpha=clamp(alpha);c.drawImage(sprite,index%COL*TILE,Math.floor(index/COL)*TILE,TILE,TILE,x-size/2,y-size/2,size,size);
}
// Six recognizably different botanical forms, with real 3-D petal surfaces.
// Each flower's local x/y plane opens along its normal (+z).
const flowers=[
 {kind:'sunflower',x:-.62,y:.72,z:-.12,r:.42,tilt:-.25,pitch:.12,c:[255,192,32]},
 {kind:'lily',x:.55,y:.72,z:-.13,r:.43,tilt:.30,pitch:.18,c:[255,211,224]},
 {kind:'rose',x:-.08,y:.38,z:.36,r:.40,tilt:-.08,pitch:.02,c:[241,67,112]},
 {kind:'tulip',x:-.68,y:.01,z:.23,r:.34,tilt:-.35,pitch:-.10,c:[255,121,127]},
 {kind:'daisy',x:.65,y:.01,z:.30,r:.36,tilt:.27,pitch:.04,c:[255,247,224]},
 {kind:'orchid',x:.10,y:-.08,z:.66,r:.34,tilt:.14,pitch:-.07,c:[216,120,239]},
 {kind:'rose',x:.05,y:.64,z:-.49,r:.38,tilt:.18,pitch:.22,c:[247,145,184]},
 {kind:'orchid',x:-.54,y:.29,z:-.52,r:.32,tilt:-.25,pitch:.08,c:[182,130,246]},
 {kind:'daisy',x:.58,y:.30,z:-.52,r:.31,tilt:.35,pitch:.12,c:[255,231,187]}
];
// Deterministic, low-discrepancy samples reduce patchy random gaps on petals.
function radical(n,base){let x=0,f=1/base;while(n>0){x+=(n%base)*f;n=Math.floor(n/base);f/=base;}return x;}
function floralPoint(i){
 const flowerIndex=Math.floor(rand(i*17+1)*flowers.length);
 const f=flowers[flowerIndex],sample=i+1;
 const u=radical(sample,11),v=2*radical(sample,13)-1,p=radical(sample,5),q=radical(sample,7);
 let x=0,y=0,z=0,col=f.c,shade=1,petals=6,rad=0,a=0,w=0,detail=3;
 const polar=(angle,radius,width,depth)=>{x=Math.cos(angle)*radius-Math.sin(angle)*width;y=Math.sin(angle)*radius+Math.cos(angle)*width;z=depth;};
 const edge=Math.abs(v),vein=Math.exp(-Math.pow(v*10,2));
 if(f.kind==='rose'){
  // A sculptural rose: seven overlapping spiral whorls. Each individual
  // petal has a recessed base, raised central cup and outward rolled rim.
  if(p<.085){
   const theta=q*TAU,rr=.13*Math.sqrt(u);polar(theta,rr,0,.71-.13*u);
   col=f.c.map((k,j)=>mix(k,[255,155,179][j],.20));shade=.71+.26*u;detail=1;
  }else{
  const layer=Math.floor((p-.085)/.915*7),L=layer/6;
  petals=3+layer*2;a=Math.floor(q*petals)*TAU/petals+layer*.85;
  const reach=.18+.81*L,base=reach*(.35+L*.16);
  rad=mix(base,reach,u);
  w=v*reach*Math.sin(PI*(.13+.75*u))*(PI/petals)*1.33;
  const lip=Math.pow(u,7),pleat=Math.sin(v*PI*2+layer*.37)*.022*u*u;
  polar(a,rad,w,.63*(1-L)+.12*Math.sin(PI*u)+.17*lip-.15*edge*edge*u+pleat);
  const shadow=.41+.36*ease(u/.76)+.08*(1-L),rim=.33*lip+.10*Math.pow(edge,5);
  shade=shadow+rim;col=f.c.map((c,k)=>mix(c,[255,200,213][k],.35*lip));detail=lip>.48?4:edge>.88?5:1;
  }
 }else if(f.kind==='sunflower'||f.kind==='daisy'){
  const sun=f.kind==='sunflower',disk=sun?.37:.22;
  if(p<(sun?.29:.20)){
   // Golden-angle seed spiral / tiny packed disc florets.
   const count=sun?410:160,seed=Math.floor(q*count);
   const rho=disk*Math.sqrt((seed+.5)/count),theta=seed*2.399963229728653;
   const j=.011*(sun?1:.75)*Math.sqrt(u),ang=v*PI;
   polar(theta,rho+j*Math.cos(ang),j*Math.sin(ang),.12+.15*(1-rho/disk));
   if(sun){col=seed%6===0?[215,154,81]:seed%5===0?[100,53,31]:[142,83,37];shade=.76+.25*u+.22*Math.pow(rho/disk,5);detail=seed%4===0?0:3;}
   else{col=[255,194+40*(1-rho/disk),46+45*u];shade=.65+.35*u;detail=3;}
  }else{
   const layer=p>.75?1:0;petals=sun?22:14;
   a=Math.floor(q*petals)*TAU/petals+layer*PI/petals;
   rad=disk*.92+u*(1-disk*.92)*(layer?.88:1);
   // Each broad ray has a tapered tip, fine centre rib and curled sides.
   w=v*(sun?.119:.147)*Math.pow(Math.sin(PI*(.05+.95*u)),.68)*(layer?.90:1);
   const ridges=.045*vein+.028*Math.cos(v*PI*3);
   polar(a,rad,w,.03+.14*Math.sin(u*PI)-.16*u*u-.095*layer+.08*v*v+ridges);
   const tip=Math.pow(u,4);
   col=sun?[255,153+83*u+14*vein,19+58*tip]:[255,235+20*u,205+43*u];
   shade=(layer?.79:.93)*(.71+.26*u+.12*vein-.13*edge*edge);
   detail=vein>.7?4:edge>.87?5:2;
  }
 }else if(f.kind==='lily'){
  if(p<.12){
   // A central pistil and six raised stamens with distinct pollen heads.
   a=Math.floor(q*6)*TAU/6;
   const top=u>.66;
   polar(a,.08+.32*u,v*(top?.057:.015),.11+.51*u);
   col=top?[255,171+45*v,57]:[243,230,164];shade=.81+.22*u;detail=top?0:8;
  }else{
   const petal=Math.floor(q*6);a=petal*TAU/6+PI/6;
   rad=.035+1.04*u;
   w=v*(petal%2?.235:.27)*Math.pow(Math.sin(u*PI),.76);
   polar(a,rad,w,.17+.49*u-.71*u*u+.14*v*v+.045*vein+.02*Math.sin(v*PI*3)*u);
   const throat=Math.pow(1-u,2),freckle=u>.18&&u<.64&&rand(Math.round(u*26)*311+Math.round((v+1)*13)*17+petal*71)>.88;
   col=freckle?[171,36,95]:[255,222+30*u-70*vein*throat,230+20*u-41*vein*throat];
   shade=.71+.31*u+.08*vein-.10*edge*edge;detail=freckle?3:vein>.65?4:2;
  }
 }else if(f.kind==='tulip'){
  // Three outer and three inner upright petals: ruffled rim, a narrow
  // basal cup, overlapping seams and a lighter central stripe.
  const petal=Math.floor(q*6),inner=petal%2;
  const theta=petal*TAU/6+v*.64*Math.pow(Math.sin(PI*(.11+.80*u)),.4);
  const r=(.14+.73*Math.sin(u*PI*.70))*(1-.11*edge)*(inner?.84:1);
  x=Math.cos(theta)*r*.70;y=-.73+u*(inner?1.58:1.71)+.12*Math.cos(v*PI/2)+.025*Math.sin(v*PI*5)*u*u;
  z=Math.sin(theta)*r*.74+.04+.05*vein;
  col=[255,83+96*u+14*vein,115+88*u+12*vein];shade=(inner?.79:1)*(.52+.48*u+.095*vein-.14*Math.pow(edge,3));detail=vein>.55?4:2;
 }else{
  // Orchid: three sepals, two rounded broad petals, and a fluted,
  // contrasting pink lip with a luminous yellow throat.
  if(p<.23){
   a=-PI/2+v*.65;rad=.035+.46*u;
   polar(a,rad,.15*Math.sin(u*PI)*v,.21+.24*Math.sin(u*PI)+.07*edge*edge);
   col=u<.30?[255,227,142]:[247,54+87*u,155+72*u];
   shade=.76+.24*u+.10*vein;detail=vein>.65?4:0;
  }else{
   const petal=Math.floor(q*5),ang=[PI*.5,PI*.96,PI*.04,PI*1.25,PI*1.75];a=ang[petal];
   rad=.06+(petal===1||petal===2?.91:.78)*u;
   const broad=petal===1||petal===2;
   w=v*(broad?.36:.22)*Math.pow(Math.sin(u*PI),.70);
   polar(a,rad,w,.105+.20*Math.sin(u*PI)+.13*v*v+.045*vein);
   const stripe=.5+.5*Math.cos(v*PI*6+u*PI*.4);
   col=[f.c[0]+35*u,f.c[1]+75*u-22*stripe*(1-u),f.c[2]+10*u];
   shade=.54+.40*u+.12*vein+.07*stripe;detail=vein>.65?4:2;
  }
 }
 const cr=Math.cos(f.tilt),sr=Math.sin(f.tilt),cp=Math.cos(f.pitch),sp=Math.sin(f.pitch);
 const xx=x*cr-y*sr,yy=x*sr+y*cr,py=yy*cp-z*sp,pz=yy*sp+z*cp;
 const yaw=f.z<-.30?PI+(f.x*.6):f.x*.44,cy=Math.cos(yaw),sy=Math.sin(yaw);
 // Fixed soft studio light on the sculpted surface, preserved in 3D.
 const light=.91+.12*clamp((y+1)/2)+.07*clamp((1-x)/2);
 const color=rgb(...col.map(k=>k*shade*light));
 return {x:f.x+f.r*(xx*cy+pz*sy),y:f.y+f.r*py,z:f.z+f.r*(-xx*sy+pz*cy),index:glyphIndex(paletteIndex(...color),detail),size:.020+rand(i+8)*.008};
}
// Coherent curved stems and individually arranged veined leaves, rather
// than randomly scattered green glyphs.
const leaves=Array.from({length:18},(_,k)=>{
 const f=flowers[k%flowers.length],t=.35+.27*rand(k+910),side=k%2?1:-1;
 return {f,t,angle:side*(.66+.55*rand(k+950)),yaw:(k%3-1)*.76,len:.32+.17*rand(k+932),width:.115+.04*rand(k+943)};
});
function stemAt(f,t){
 const bend=Math.sin(t*PI)*.078;
 return {x:mix(-.035,f.x,t)+bend*(f.x>0?1:-1),y:mix(-.97,f.y-.09,t),z:mix(.03,f.z,t)+bend*.6};
}
function greenPoint(i){
 const u=radical(i+1,11),v=2*radical(i+1,13)-1,kind=rand(i+24);
 let x,y,z,c,detail=4;
 if(kind<.38){
  const f=flowers[Math.floor(rand(i+21)*flowers.length)],a=radical(i+1,7)*TAU,s=stemAt(f,u),r=.016*(1-u*.52);
  x=s.x+r*Math.cos(a);y=s.y;z=s.z+r*Math.sin(a);
  c=[57+22*Math.cos(a),130+35*Math.cos(a),68+18*Math.cos(a)];detail=8;
 }else{
  const l=leaves[Math.floor(rand(i+21)*leaves.length)],s=stemAt(l.f,l.t),mid=Math.sin(u*PI),width=l.width*mid*v;
  const vein=Math.exp(-Math.pow(v*12,2)),branch=Math.exp(-Math.pow(Math.sin((u-Math.abs(v)*.16)*PI*5)*6,2));
  const length=l.len*u,ca=Math.cos(l.angle),sa=Math.sin(l.angle);
  x=s.x+length*sa+width*ca;y=s.y+length*ca-width*sa;z=s.z+width*Math.sin(l.yaw)+.055*mid-.042*v*v;
  const bright=.70+.25*vein+.13*branch+.15*(1-u)-.13*Math.abs(v);
  c=[68*bright,171*bright,92*bright];detail=vein>.5?4:3;
 }
 return {x,y,z,index:glyphIndex(paletteIndex(...rgb(...c)),detail),size:.019+rand(i+34)*.009};
}
// Restore the precise frameless D-letter image from the previous website.
const W=1248,H=1776,pad=96,cw=(W-2*pad)/C,ch=(H-2*pad)/R;
const originalRand=x=>{let n=Math.sin(x*83.17+5.7)*43758.5453;return n-Math.floor(n)};
finalCtx.textAlign='center';finalCtx.textBaseline='middle';finalCtx.font='bold 11px monospace';
for(let y=0;y<R;y++)for(let x=0;x<C;x++){
 let i=y*C+x,k=i*3;let [r,g,b]=[raw[k],raw[k+1],raw[k+2]];let l=(r*.2126+g*.7152+b*.0722)/255;
 const boost=v=>Math.min(255,Math.round(9+v*1.17));let color=[boost(r),boost(g),boost(b)];
 let gx=pad+(x+.5)*cw,gy=pad+(y+.53)*ch;
 let ex=Math.min(x+.5,C-x-.5)/16,ey=Math.min(y+.5,R-y-.5)/15;
 let uneven=.25*Math.sin(y*.19)+.15*Math.cos(x*.21)+.14*Math.sin((x+y)*.39);
 let ed=clamp(Math.min(ex,ey)+uneven*(1-Math.min(1,Math.min(ex,ey))));
 let blend=ed*ed*(3-2*ed),scatter=1-blend,keep=originalRand(i+71)>.58*scatter;
 let alpha=(.58+.42*l)*(.13+.87*blend)*(keep?1:0);
 let outwardX=x<C/2?-1:1,outwardY=y<R/2?-1:1,side=ex<ey;
 gx+=scatter*((originalRand(i+23)-.5)*34+(side?outwardX*(12+originalRand(i+53)*57):0));
 gy+=scatter*((originalRand(i+29)-.5)*34+(!side?outwardY*(10+originalRand(i+67)*47):0));
 finalCtx.globalAlpha=alpha;finalCtx.fillStyle=colorText(color);finalCtx.fillText('D',gx,gy);
 let fx=(gx-W/2)*1.67/W,fy=(H/2-gy)*1.67/W;
 let target=glyphIndex(paletteIndex(...color),7);
 let p=rand(i+41)<.17?greenPoint(i):floralPoint(i);
 particles.push({...p,fx,fy,target,alpha,delay:rand(i+501)*.25,angle:rand(i+600)*TAU,drift:(rand(i+700)-.5)*1.3,fall:rand(i+800),spark:rand(i+901)});
}
finalCtx.globalAlpha=1;
const DETAIL=15000;
for(let j=0;j<DETAIL;j++){
 const i=N+j,p=rand(i+41)<.16?greenPoint(i):floralPoint(i),target=particles[(j*197)%N];
 particles.push({...p,fx:target.fx,fy:target.fy,target:target.target,alpha:0,delay:rand(i+501)*.25,angle:rand(i+600)*TAU,drift:(rand(i+700)-.5)*1.3,fall:rand(i+800),spark:rand(i+901),detail:true});
}
let adaptiveStride=1,drawCost=0;
function resize(){
 const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,mobile?1.65:2);
 let w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
 if(w!==viewportW||h!==viewportH){canvas.width=viewportW=w;canvas.height=viewportH=h;fit=Math.min(w/(mobile?2.60:2.82),h/2.85);}
}
function project(x,y,z,angle,zoom=1){
 const co=Math.cos(angle),si=Math.sin(angle),rx=x*co+z*si,rz=-x*si+z*co;
 const pitch=.13,ry=y*Math.cos(pitch)-rz*Math.sin(pitch),dz=y*Math.sin(pitch)+rz*Math.cos(pitch);
 const perspective=3.5/Math.max(1.7,3.5-dz);
 return {x:viewportW/2+rx*fit*zoom*perspective,y:viewportH/2-ry*fit*zoom*perspective,z:dz,s:fit*zoom*perspective};
}
function portraitFit(){return Math.min(viewportW/1.67,viewportH/(1.67*H/W))}
// Three luminous ASCII butterflies. Wings are cached character art, with a
// separate flapping transform for each half, so flight remains inexpensive.
const butterflyPalettes=[
 [[255,180,70],[255,235,155],[143,58,65]], // amber
 [[255,125,173],[255,224,232],[149,62,141]], // pink
 [[138,199,255],[220,238,255],[96,87,179]] // blue
];
const butterflies=butterflyPalettes.map((colors,k)=>{
 const wing=document.createElement('canvas');wing.width=128;wing.height=160;
 const b=wing.getContext('2d');b.textAlign='center';b.textBaseline='middle';b.font='bold 8px monospace';
 // Upper and lower wings, scalloped outer edges and branching veins.
 for(let j=0;j<30;j++)for(let i=0;i<23;i++){
  const X=(i+.5)/23,Y=(j+.5)/30*2-1;
  const upper=((X-.48)/.50)**2+((Y+.40+.20*X)/.51)**2;
  const lower=((X-.34)/.36)**2+((Y-.30+.12*X)/.43)**2;
  const edge=Math.min(upper,lower);
  if(edge>1||X<.025)continue;
  const vein=Math.abs(Math.sin(11*Math.atan2(Y+.06,X)))<.17;
  const dotted=edge>.77&&rand(k*1000+j*23+i)>.47;
  const color=edge>.85||vein?colors[2]:dotted||edge<.17?colors[1]:colors[0];
  b.fillStyle=colorText(color);b.globalAlpha=.83+.17*rand(j*23+i+k*100);
  b.fillText(edge>.82?'#':vein?'+':dotted?'*':'@',X*120+4,(Y+1)*76+5);
 }
 b.globalAlpha=1;return {wing,k,phase:k*TAU/3};
});
function drawButterflies(t,turn,morph=0,alpha=1){
 // Blend from freely orbiting the flowers into a portrait-edge flight path.
 // Final flight paths stay mostly beside the face so the D artwork is intact.
 const w=portraitFit()*1.67,h=w*H/W;
 for(const b of butterflies){
  const q=t*.44+b.phase;
  const a=q*1.23,rr=1.09+.10*Math.sin(q*2.2);
  const p=project(Math.cos(a)*rr,.34+.62*Math.sin(q*1.7+b.phase),Math.sin(a)*rr,turn);
  const px=viewportW/2+w*.43*Math.cos(q)+w*.035*Math.sin(q*2.4);
  const py=viewportH/2+h*.37*Math.sin(q*.83+b.phase);
  const scale=clamp(mix(p.s*.15,w*.105,morph),viewportW*.055,viewportW*.135);
  const margin=scale*.53;
  const x=clamp(mix(p.x,px,morph),margin,viewportW-margin);
  const y=clamp(mix(p.y,py,morph),margin,viewportH-margin);
  const flap=reduced?.90:.20+.80*Math.abs(Math.cos(t*8.4+b.phase));
  const tilt=.48*Math.sin(q*1.3+b.phase);
  ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.globalAlpha=alpha*(.87+.13*Math.cos(q));
  const ww=scale*.56*flap,hh=scale*.83;
  ctx.drawImage(b.wing,0,-hh*.54,ww,hh);
  ctx.scale(-1,1);ctx.drawImage(b.wing,0,-hh*.54,ww,hh);ctx.scale(-1,1);
  ctx.fillStyle='#ffe2c0';ctx.font='bold '+Math.max(5,scale*.17)+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('|',0,0);ctx.fillText('v',0,-hh*.31);
  ctx.restore();
 }
 ctx.globalAlpha=1;
}

function drawFinal(t=END){resize();ctx.clearRect(0,0,viewportW,viewportH);let w=portraitFit()*1.67,h=w*H/W;ctx.globalAlpha=1;ctx.drawImage(finalCanvas,viewportW/2-w/2,viewportH/2-h/2,w,h);drawButterflies(t,TAU,1)}
function draw(t,intro=false){
 resize();ctx.clearRect(0,0,viewportW,viewportH);
 const turn=intro?t*.25:TAU*ease(clamp(t/(FORM+ORBIT)));
 const collapse=clamp((t-FORM-ORBIT)/BREAK),assemble=clamp((t-FORM-ORBIT-BREAK)/ASSEMBLE);
 const form=intro?1:ease(clamp(t/FORM));
 const buckets=Array.from({length:64},()=>[]);
 const stride=intro?(mobile?3:2):mobile?2:1;
 for(let i=0;i<particles.length;i++){
 const p=particles[i],detailOnly=i>=N;
 // Dynamic detail budget: retain the old portrait grid even on slow phones.
 const supplemental=i%stride!==0;
 if(detailOnly&&(assemble>.82||i%adaptiveStride!==0||supplemental))continue;
 if(!detailOnly&&supplemental&&(intro||collapse===0))continue;
 let birth=intro?form:ease(clamp((form-p.delay)/(1-p.delay)));
 let spin=p.angle+(1-birth)*3.6+t*.07;
 let rad=.85+1.1*p.spark;
 let x=mix(Math.cos(spin)*rad,p.x,birth),y=mix(Math.sin(spin)*rad*.92,p.y,birth),z=mix((p.fall-.5)*1.8,p.z,birth);
 let c=p.index,a=(.25+.75*birth)*(supplemental?ease(collapse/.23):1),size=p.size*(1.14+(1-birth)*.65)*(mobile?1.16:1);
 if(collapse>0){
  // Each character detaches at its own time; gravity and flutter build gradually.
  let release=p.delay*1.85;let phase=clamp((collapse-release)/(1-release));let fall=ease(phase);
  x+=p.drift*fall*.82+Math.sin(p.angle+fall*7)*fall*.18;
  y-=fall*fall*(.75+p.fall*.86);z+=(p.fall-.5)*fall*1.7;
  size*=1+fall*.5;
 }
 let pos;
 if(assemble>0){
  // Stagger assembly from the upper portrait down, revealing detail gradually.
  let order=clamp((1.20-p.fy)/2.4)*.36+p.delay*.45;
  let q=ease(clamp((assemble-order)/(1-order)));
  let origin=project(x,y,z,TAU);
  let destFit=portraitFit(),destX=viewportW/2+p.fx*destFit,destY=viewportH/2-p.fy*destFit;
  pos={x:mix(origin.x,destX,q)+Math.sin(p.angle+q*TAU)*Math.sin(q*PI)*fit*.10,y:mix(origin.y,destY,q)-Math.sin(q*PI)*fit*.22,z:mix(origin.z,0,q),s:mix(origin.s,destFit,q)};
  size=mix(size,11*(TILE/17)*1.67/W,q);
  a=mix(a,p.alpha,q);if(detailOnly)a*=1-ease(assemble/.82);if(q>.24+p.delay*.90)c=p.target;
 }else{pos=project(x,y,z,turn,1+.10*Math.sin(clamp(t/(FORM+ORBIT))*PI));}
 if(intro)a*=.82;
 if(pos.y<-50||pos.y>viewportH+50||pos.x<-50||pos.x>viewportW+50)continue;
 let bi=clamp(Math.floor((pos.z+2)/4*63),0,63);
 buckets[bi].push([c,pos.x,pos.y,size*pos.s,a]);
 }
 for(const bucket of buckets)for(const s of bucket)glyph(ctx,...s);
 ctx.globalAlpha=1;
 // A small original comet-like ring of warm sparks illuminates the bouquet,
 // then fades before the falling petals transform into the portrait.
 if(t<FORM+ORBIT&&!intro){
   const visibility=ease(t/.8)*(1-ease((t-FORM-ORBIT+.8)/.8));
   ctx.save();ctx.globalCompositeOperation='lighter';
   for(let i=0;i<85;i++){const q=i/85,theta=t*1.65-q*TAU*.72,r=.92+.06*Math.sin(q*7);let p=project(Math.cos(theta)*r,.35+.12*Math.sin(theta*2),Math.sin(theta)*r,turn);ctx.globalAlpha=visibility*(1-q)*.8;ctx.fillStyle=i<12?'#ffe6a8':'#f88874';ctx.font='bold '+Math.max(2,p.s*.023*(1-q))+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('*',p.x,p.y);}
   ctx.restore();
 }
 drawButterflies(t,turn,ease(assemble),intro?1:ease(t/.8));
}
function confetti(){if(reduced)return;const box=$('confetti');box.replaceChildren();clearTimeout(confettiTimer);for(let i=0;i<35;i++){const el=document.createElement('i');el.textContent='❀';el.style.cssText='--x:'+rand(i+1100)*100+'%;--size:'+(10+rand(i+1200)*15)+'px;--color:'+['#e991aa','#f8cbca','#cf698c','#f7d2aa'][i%4]+';--time:'+(2.9+rand(i+1300)*2.7)+'s;--delay:'+rand(i+1400)*.8+'s;--drift:'+(rand(i+1500)*170-85)+'px';box.append(el)}confettiTimer=setTimeout(()=>box.replaceChildren(),6900)}
// Short vibration patterns, synchronized to the falling and reforming letters.
// Feature detection makes unsupported browsers (including many iPhones) harmless.
const cues=[
 [FORM+ORBIT+.12,[42,55,24]],
 [FORM+ORBIT+BREAK*.29,[32,50,28]],
 [FORM+ORBIT+BREAK*.63,40],
 [FORM+ORBIT+BREAK*.90,24],
 [FORM+ORBIT+BREAK+.24,[18,46,18]],
 [FORM+ORBIT+BREAK+ASSEMBLE*.30,22],
 [FORM+ORBIT+BREAK+ASSEMBLE*.60,[18,46,18]],
 [FORM+ORBIT+BREAK+ASSEMBLE*.83,18],
 [END-.22,[24,55,30]]
];
let cueIndex=0,glowPulse=null;
function vibrate(pattern){try{if(typeof navigator!=='undefined'&&typeof navigator.vibrate==='function')navigator.vibrate(pattern)}catch(e){/* Haptics are optional. */}}
function stopCues(){vibrate(0);if(glowPulse){glowPulse.cancel();glowPulse=null}}
function syncCues(t){
 let cue=null;while(cueIndex<cues.length&&t>=cues[cueIndex][0])cue=cues[cueIndex++];
 if(!cue||t-cue[0]>.45||document.hidden||reduced)return;
 vibrate(cue[1]);
 // A restrained illumination pulse gives non-vibrating devices visual feedback.
 const art=$('art');if(typeof art.animate==='function'){if(glowPulse)glowPulse.cancel();glowPulse=art.animate([{filter:'brightness(1)'},{filter:'brightness(1.12)'},{filter:'brightness(1)'}],{duration:330,easing:'ease-out'});}
}
function finish(){cancelAnimationFrame(frameId);stopCues();stage='done';doneAt=performance.now();$('intro').classList.add('hidden');$('loading').classList.add('hidden');$('wish').classList.remove('hidden');drawFinal();confetti();if(!reduced)frameId=requestAnimationFrame(loop)}
// Start in the tap/click handler so mobile browsers can grant audio playback.
const music=$('birthdayMusic'),sound=$('sound');
let soundWanted=true;
function syncSound(){
 const silent=music.paused||music.ended||music.muted;
 const label=music.ended?'Replay music':silent?'Play music':'Pause music';
 sound.textContent=silent?'♪':'♫';sound.setAttribute('aria-label',label);sound.title=label;
 sound.setAttribute('aria-pressed',String(silent));
}
function playMusic(reset=false){
 if(reset){try{music.currentTime=0}catch(e){}}
 if(!soundWanted){syncSound();return;}
 try{const promise=music.play();if(promise&&typeof promise.catch==='function')promise.catch(syncSound)}catch(e){syncSound()}
 syncSound();
}
for(const event of ['play','pause','ended','error'])music.addEventListener(event,syncSound);
sound.onclick=()=>{if(music.paused||music.ended){soundWanted=true;playMusic(music.ended)}else{soundWanted=false;music.pause();syncSound()}};
function begin(){sound.classList.remove('hidden');playMusic(true);cancelAnimationFrame(frameId);stopCues();cueIndex=0;stage='play';start=performance.now();last=0;document.body.classList.add('live');$('intro').classList.add('hidden');$('wish').classList.add('hidden');$('loading').classList.remove('hidden');if(mobile)window.scrollTo({top:0,behavior:'auto'});if(reduced)finish();else frameId=requestAnimationFrame(loop)}
function loop(now){frameId=0;if(now-last<(mobile?40:30)){frameId=requestAnimationFrame(loop);return;}last=now;let t=stage==='intro'?now/1000:(now-start)/1000;if(stage==='done'){drawFinal(END+Math.max(0,now-doneAt)/1000);if(!reduced)frameId=requestAnimationFrame(loop);return;}if(stage==='play'){syncCues(t);let pct=Math.round(clamp(t/END)*100);$('bar').style.width=pct+'%';$('bar').parentElement.setAttribute('aria-valuenow',pct);if(t>=END){finish();return;}}const before=performance.now();draw(t,stage==='intro');drawCost=drawCost*.88+(performance.now()-before)*.12;if(drawCost>46)adaptiveStride=3;else if(drawCost>32)adaptiveStride=2;else if(drawCost<20)adaptiveStride=1;frameId=requestAnimationFrame(loop)}
$('start').onclick=begin;$('replay').onclick=begin;$('skip').onclick=()=>{cancelAnimationFrame(frameId);finish()};
canvas.addEventListener('pointerdown',()=>{if(stage==='intro')begin()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCues()});
window.addEventListener('resize',()=>{if(stage==='done')drawFinal(END+Math.max(0,performance.now()-doneAt)/1000);else if(reduced&&stage==='intro')draw(0,true)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&stage==='play'){cancelAnimationFrame(frameId);finish()}if(e.key.toLowerCase()==='r'&&stage==='done')begin()});
if(reduced)draw(0,true);else frameId=requestAnimationFrame(loop);
