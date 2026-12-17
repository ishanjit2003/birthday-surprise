'use strict';

// Setup: canvas, sampled image dimensions, and glyph spacing.
const $=id=>document.getElementById(id), canvas=$('portrait'), ctx=canvas.getContext('2d'), W=canvas.width,H=canvas.height,C=132,R=144,pad=96,cw=(W-2*pad)/C,ch=(H-2*pad)/R;
const base=document.createElement('canvas');base.width=W;base.height=H;const b=base.getContext('2d');const settled=document.createElement('canvas');settled.width=W;settled.height=H;const sc=settled.getContext('2d');sc.textAlign='center';sc.textBaseline='middle';sc.font='bold 11px monospace';let settledFlags=new Uint8Array(C*R);const bytes=Uint8Array.from(atob(portraitColors),c=>c.charCodeAt(0));

// Accessibility, shared animation state, and deterministic scatter.
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;const glyphs=[];let stage=0,start=0,raf=0,last=0,ripples=[],pointer=null;const compact=matchMedia('(max-width: 740px), (pointer: coarse)').matches;const minFrame=compact?40:28;const rand=(x)=>{let n=Math.sin(x*83.17+5.7)*43758.5453;return n-Math.floor(n)};

// Create the final portrait and its softly scattered perimeter.
b.clearRect(0,0,W,H);b.textAlign='center';b.textBaseline='middle';b.font='bold 11px monospace';
for(let y=0;y<R;y++)for(let x=0;x<C;x++){let i=y*C+x,k=i*3;let [r,g,bl]=[bytes[k],bytes[k+1],bytes[k+2]];let l=(r*.2126+g*.7152+bl*.0722)/255;let gain=1.17;const boost=v=>Math.min(255,Math.round(9+v*gain));let color='rgb('+boost(r)+','+boost(g)+','+boost(bl)+')';let gx=pad+(x+.5)*cw,gy=pad+(y+.53)*ch;
let ex=(Math.min(x+.5,C-x-.5))/16,ey=(Math.min(y+.5,R-y-.5))/15;
let uneven=.25*Math.sin(y*.19)+.15*Math.cos(x*.21)+.14*Math.sin((x+y)*.39);
let ed=Math.max(0,Math.min(1,Math.min(ex,ey)+uneven*(1-Math.min(1,Math.min(ex,ey)))));
let blend=ed*ed*(3-2*ed),scatter=1-blend;
let keep=rand(i+71)>.58*scatter;
let alpha=(.58+.42*l)*(.13+.87*blend)*(keep?1:0);
let outwardX=x<C/2?-1:1,outwardY=y<R/2?-1:1;
let side=ex<ey;gx+=scatter*((rand(i+23)-.5)*34+(side?outwardX*(12+rand(i+53)*57):0));
gy+=scatter*((rand(i+29)-.5)*34+(!side?outwardY*(10+rand(i+67)*47):0));
b.globalAlpha=alpha;b.fillStyle=color;b.fillText('D',gx,gy);
glyphs.push({x:gx,y:gy,color,alpha,scatter,delay:Math.min(.80,Math.hypot((x-65)/95,(y-38)/150)*.65+rand(i)*.25)});}
b.globalAlpha=1;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 11px monospace';

// Before the reveal: display a sparse cloud of D letters.
function idle(){ctx.clearRect(0,0,W,H);ctx.font='bold 12px monospace';for(let i=0;i<glyphs.length;i+=3){let g=glyphs[i];if(rand(i+2)<.67){ctx.globalAlpha=(.12+rand(i)*.35)*(1-.83*g.scatter);ctx.fillStyle=['#d79bb5','#805374','#eac4d1','#b47292'][i%4];ctx.fillText('D',g.x,g.y)}}ctx.globalAlpha=1;}
idle();

// Automatic birthday confetti.
function confetti(){if(reduced)return;const box=$('confetti');box.replaceChildren();for(let i=0;i<46;i++){let el=document.createElement('i');el.textContent=i%4===0?'♥':i%3===0?'✿':'•';el.style.cssText='--x:'+Math.random()*100+'%;--s:'+(10+Math.random()*15)+'px;--c:'+['#ffb0cc','#f6e9b8','#dc9fde','#fff0f4'][i%4]+';--t:'+(2.5+Math.random()*2.7)+'s;--d:'+Math.random()*1.1+'s;--drift:'+(Math.random()*180-90)+'px';box.append(el);}setTimeout(()=>box.replaceChildren(),6900);}

// Reveal completion and birthday message.
function showWish(){stage=2;$('loading').classList.add('hidden');$('intro').classList.add('hidden');$('wish').classList.remove('hidden');$('framebar').classList.add('hidden');confetti();}

// Schedule frames only when animation is needed.
function enqueue(){if(!raf)raf=requestAnimationFrame(draw)}

// Start or replay the cinematic reveal.
function reveal(){if(raf)cancelAnimationFrame(raf);raf=0;settledFlags.fill(0);sc.clearRect(0,0,W,H);document.body.classList.add('active');$('visual').classList.add('revealed');$('intro').classList.add('hidden');$('wish').classList.add('hidden');$('loading').classList.remove('hidden');$('framebar').classList.remove('hidden');$('status').textContent='Coming to life…';$('detail').textContent='One D at a time';stage=1;start=performance.now();last=0;ripples=[];pointer=null;if(compact)window.scrollTo({top:0,left:0,behavior:'auto'});if(reduced){ctx.clearRect(0,0,W,H);ctx.drawImage(base,0,0);showWish();}else enqueue();}
const ease=x=>x*x*(3-2*x);

// Animate forming letters and touch/mouse ripples.
function draw(now){raf=0;if(now-last<minFrame){enqueue();return;}last=now;let t=(now-start)/1000;ctx.globalAlpha=1;ctx.clearRect(0,0,W,H);
if(stage===1){let p=Math.min(1,t/6.5);let zoom=1+.34*(1-ease(p));ctx.save();ctx.translate(W*.52,H*.30);ctx.scale(zoom,zoom);ctx.translate(-W*.52,-H*.30);ctx.font='bold 11px monospace';
for(let i=0;i<glyphs.length;i++){const g=glyphs[i];if(settledFlags[i]||g.alpha===0)continue;if(p>=g.delay+.2){settledFlags[i]=1;sc.globalAlpha=g.alpha;sc.fillStyle=g.color;sc.fillText('D',g.x,g.y);}}
ctx.globalAlpha=1;ctx.drawImage(settled,0,0);
for(let i=0;i<glyphs.length;i++){const g=glyphs[i];if(settledFlags[i]||g.alpha===0)continue;let v=Math.max(0,Math.min(1,(p-g.delay)/.20));if(v<=0)continue;let e=ease(v);ctx.globalAlpha=g.alpha*e;ctx.fillStyle=g.color;let dx=(rand(i+3)-.5)*90*(1-e),dy=(rand(i+9)-.5)*100*(1-e);ctx.fillText('D',g.x+dx,g.y+dy);}
ctx.restore();ctx.globalAlpha=1;if(p>=1){ctx.clearRect(0,0,W,H);ctx.drawImage(base,0,0);showWish();}}
else if(stage===2){ctx.drawImage(base,0,0);ripples=ripples.filter(q=>now-q.t<1150);let effects=[...ripples];if(pointer&&now-pointer.t<150)effects.push({...pointer,hover:true});for(const q of effects){let age=(now-q.t)/1000;let radius=q.hover?58:age*300;let extent=radius+44;let x0=Math.max(0,Math.floor((q.x-extent-pad)/cw)),x1=Math.min(C-1,Math.ceil((q.x+extent-pad)/cw));let y0=Math.max(0,Math.floor((q.y-extent-pad)/ch)),y1=Math.min(R-1,Math.ceil((q.y+extent-pad)/ch));ctx.font='bold 11px monospace';for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let g=glyphs[y*C+x];if(g.scatter>.04||g.alpha===0)continue;let dx=g.x-q.x,dy=g.y-q.y,d=Math.hypot(dx,dy)||1;let mag=q.hover?Math.max(0,1-d/85)*16:Math.max(0,1-Math.abs(d-radius)/42)*Math.sin(age*Math.PI)*15;if(mag<.3)continue;ctx.globalAlpha=1;ctx.clearRect(pad+x*cw,pad+y*ch,cw,ch);ctx.fillStyle=g.color;ctx.globalAlpha=g.alpha;ctx.fillText('D',g.x+dx/d*mag,g.y+dy/d*mag);}}ctx.globalAlpha=1;}
if(stage===1||ripples.length||(pointer&&now-pointer.t<150))enqueue();}

// Bind the page controls.
$('start').addEventListener('click',reveal);$('replay').addEventListener('click',reveal);$('skip').addEventListener('click',()=>{ctx.clearRect(0,0,W,H);ctx.drawImage(base,0,0);showWish();});

// Map CSS touch coordinates to canvas coordinates.
function coords(e){let r=canvas.getBoundingClientRect();let scale=Math.min(r.width/W,r.height/H);return{x:(e.clientX-r.left-(r.width-W*scale)/2)/scale,y:(e.clientY-r.top-(r.height-H*scale)/2)/scale,t:performance.now()};}
canvas.addEventListener('pointermove',e=>{if(!reduced&&stage===2&&e.pointerType!=='touch'){pointer=coords(e);enqueue()}});canvas.addEventListener('pointerleave',()=>{pointer=null;if(stage===2)enqueue()});canvas.addEventListener('pointercancel',()=>{pointer=null;if(stage===2)enqueue()});canvas.addEventListener('pointerdown',e=>{if(stage===0){reveal();return;}if(stage===2&&!reduced){ripples.push(coords(e));if(ripples.length>4)ripples.shift();enqueue();}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&stage===1){ctx.clearRect(0,0,W,H);ctx.drawImage(base,0,0);showWish();}if(e.key.toLowerCase()==='r'&&stage===2)reveal();});
