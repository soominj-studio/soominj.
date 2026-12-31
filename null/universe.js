/* A continuous universe of persistent particle identities.
   This is an artistic field simulation, not a scientific model. */
(function(){
const TAU=Math.PI*2, GOLD=2.399963229728653;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q);};
const snWave=(a,u)=>Math.sin(a*2+u*9);
const bandAngle=n=>n*.41;
function random(seed){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
class Universe {
 constructor(canvas){
  this.canvas=canvas;this.count=11000;this.track=0;this.energy=0;this.progress=0;this.mass=.24;this.drift=0;this.time=0;this.ending=false;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.pointer={x:0,y:0,active:false,lastX:0,lastY:0,delayX:0,delayY:0};this.interaction=0;this.trace=[];this.previous=performance.now();
  this.rng=random(200702); this.data=new Float32Array(this.count*6);this.particles=[];
  for(let i=0;i<this.count;i++){
   const r=this.rng, a=r()*TAU, u=r(), v=r(), z=r()*2-1, n=r()*2-1, group=i%6, strand=Math.floor(r()*24), sparkle=r(), dust=i>=this.count-1250;
   const p={a,u,v,z,n,group,strand,sparkle,dust,phase:r()*TAU,x:0,y:0,zz:0,alpha:0};
   this.particles.push(p);
   const t=this.target(p,i,0,0);
   p.x=t[0];p.y=t[1];p.zz=t[2];p.alpha=t[3];
  }
  this.gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:true});
  if(this.gl)this.initGL();else this.ctx=canvas.getContext('2d');
  this.resize();if(typeof ResizeObserver==='function')new ResizeObserver(()=>this.resize()).observe(canvas);else window.addEventListener('resize',()=>this.resize());
  canvas.addEventListener('pointermove',e=>this.movePointer(e));
  canvas.addEventListener('pointerdown',e=>{this.movePointer(e);this.interaction=clamp(this.interaction+.11);this.mass=clamp(this.mass+.08);this.drift=clamp(this.drift+.08);});
  canvas.addEventListener('pointerleave',()=>{this.pointer.active=false;});
  canvas.addEventListener('pointerup',e=>{if(e.pointerType==='touch')this.pointer.active=false;});
  requestAnimationFrame(t=>this.frame(t));
 }
 initGL(){
  const gl=this.gl;
  const vs=`
   attribute vec3 aPos; attribute float aAlpha; attribute float aSize; attribute float aTone;
   uniform vec2 uScale; uniform vec2 uOffset; uniform float uDpr;
   varying float vAlpha; varying float vTone;
   void main(){
    float p=1.0/(1.0+aPos.z*.26);
    gl_Position=vec4(aPos.xy*p*uScale+uOffset,0.,1.);
    gl_PointSize=max(1.0,aSize*uDpr*p);
    vAlpha=aAlpha;vTone=aTone;
   }`;
  const fs=`
   precision mediump float;
   varying float vAlpha; varying float vTone;
   void main(){
    float d=length(gl_PointCoord-vec2(.5))*2.;
    float core=exp(-d*d*4.6);float halo=exp(-d*d*1.7)*.2;
    float fall=(1.-smoothstep(.65,1.,d));
    vec3 silver=mix(vec3(.74,.77,.81),vec3(.97,.91,.79),vTone);
    gl_FragColor=vec4(silver,(core+halo)*fall*vAlpha);
   }`;
  function shader(type,s){const sh=gl.createShader(type);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  this.program=program;gl.useProgram(program);this.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,this.data.byteLength,gl.DYNAMIC_DRAW);
  for(const [name,n,offset] of [['aPos',3,0],['aAlpha',1,3],['aSize',1,4],['aTone',1,5]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,24,offset*4);}
  this.scaleLoc=gl.getUniformLocation(program,'uScale');this.offsetLoc=gl.getUniformLocation(program,'uOffset');this.dprLoc=gl.getUniformLocation(program,'uDpr');
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
 }
 resize(){
  const rect=this.canvas.getBoundingClientRect();this.w=Math.max(1,rect.width);this.h=Math.max(1,rect.height);this.dpr=Math.min(devicePixelRatio||1,1.75);this.canvas.width=Math.round(this.w*this.dpr);this.canvas.height=Math.round(this.h*this.dpr);
  const mobile=this.w<600;const s=Math.min(this.w,this.h)*(.79+(mobile?.02:.07));
  this.sx=s/this.w;this.sy=s/this.h;this.ox=mobile?.02:.21;this.oy=mobile?.21:.11;
  if(this.gl){this.gl.viewport(0,0,this.canvas.width,this.canvas.height);this.gl.uniform2f(this.scaleLoc,this.sx,this.sy);this.gl.uniform2f(this.offsetLoc,this.ox,this.oy);this.gl.uniform1f(this.dprLoc,this.dpr);}
 }
 movePointer(e){
  const r=this.canvas.getBoundingClientRect();const p=this.pointer;const x=((e.clientX-r.left)/r.width*2-1-this.ox)/this.sx,y=((1-(e.clientY-r.top)/r.height*2)-this.oy)/this.sy;
  if(p.active){const delta=Math.min(.04,Math.hypot(x-p.lastX,y-p.lastY)*.021);this.interaction=clamp(this.interaction+delta);if(this.track===0)this.mass=clamp(this.mass+delta*.4);if(this.track===3)this.drift=clamp(this.drift+delta*.65);}
  p.x=x;p.y=y;p.lastX=x;p.lastY=y;p.active=true;
  if(this.track===6&&(!this.trace.length||performance.now()-this.trace[this.trace.length-1].at>100)){this.trace.push({x,y,at:performance.now()});if(this.trace.length>50)this.trace.shift();}
 }
 setTrack(i,{preview=false}={}){
  // No new particle field is initialized on a track change.
  // Snapshot exactly what was rendered (position, velocity, luminosity, size).
  // Even a skipped track inherits the actual state on screen, not a canned intro.
  if(i!==this.track){
   const carry=new Float32Array(this.count*10);
   for(let j=0;j<this.count;j++){
    const p=this.particles[j],m=j*10,b=j*6;
    carry[m]=p.x;carry[m+1]=p.y;carry[m+2]=p.zz;carry[m+3]=p.alpha;
    carry[m+4]=clamp(p.vx||0,-.55,.55);carry[m+5]=clamp(p.vy||0,-.55,.55);carry[m+6]=clamp(p.vz||0,-.55,.55);
    carry[m+7]=this.data[b+4]||1.3;carry[m+8]=this.data[b+5]||.55;
    carry[m+9]=p.u;
   }
   this.handoff={carry,age:0,preview,from:this.track,to:i,weight:0};
  }else{this.handoff=null;}
  this.track=i;this.progress=0;this.audioSeconds=0;this.exceptionCue=null;this.ending=false;this.trace=[];
  this.stillLifeFlow=0;this.stillLifeRush=0;
  if(i===0){this.mass=.24;this.interaction=0;}
  this.transition=0;this.trackPulse=0;this.lastEnergy=0;this.trackChoreo=null;
 }
 setAudio(energy,progress,seconds,playing=false){this.energy=energy;this.progress=progress;this.audioSeconds=Number.isFinite(seconds)?seconds:progress*180;this.audioPlaying=playing;}
 setEnded(){this.ending=true;this.energy=0;this.progress=1;}
 target(p,i,t,e){
  const {a,u,v,z,n,group,strand,sparkle,dust,phase}=p;let x=0,y=0,zz=0,alpha=0.22;
  if(dust){const ang=a+t*.009;const radius=1.0+u*2.2;return [Math.cos(ang)*radius,Math.sin(ang)*radius,z*.8,.025+sparkle*.09];}
  const f=this.progress;
  // Retained particle identities are reshaped by the current emotional state.
  switch(this.track){
  case 0:{
   // Track 001: the same particles pass through four spatial behaviours.
   // Along the timeline, matter accumulates while the excluded volume expands.
   // No rigid rotation: nonuniform filaments, folded shell, radial ejection, then scale reveal.
   const state=this.nullChoreography || {gather:0,fold:0,rupture:0,reveal:0,breath:0,pulse:0};
   const {gather,fold,rupture,reveal,breath,pulse}=state;
   const mass=clamp(this.mass+f*.56), band=strand/23;
   const theta=a+.12*Math.sin(t*.18+u*9)+.06*Math.sin(strand*.8+t*.29);
   const cs=Math.cos(theta),sn=Math.sin(theta);
   const ridge=.5+.5*Math.sin(theta*3.1+band*8.6);
   const radius=.28+mass*.32+Math.pow(u,1.7)*(.39+mass*.18);
   const corrugation=.08*Math.cos(theta*4+band*9)+.055*Math.sin(theta*9+band*16);
   // 1. A porous, asymmetric cellular boundary; streams run along its edges.
   const r=radius+corrugation+(.022+e*.026)*Math.sin(phase+t*.7);
   let px=cs*r*1.08+.09*Math.sin(theta*2.2+band*3);
   let py=sn*r*.81+.085*Math.cos(theta*3+band*4);
   let pz=z*.32+.23*Math.sin(theta*2+band*9);
   // 2. Converging filaments are bent around the hole; accumulation densifies the shell.
   const streamR=.20+mass*.38+Math.pow(u,2.7)*.44;
   const filament=(band-.5)*.24+.09*Math.sin(theta*4+strand*.7)+n*.026;
   const swept=theta+.25*Math.sin(u*11+band*10)+.14*Math.sin(t*.25+group);
   const sx=Math.cos(swept)*(streamR+filament)*(1.06+.17*ridge);
   const sy=Math.sin(swept)*(streamR+filament)*(.70+.19*Math.cos(theta*2))+.11*Math.sin(swept*3);
   const sz=z*.27+.28*Math.sin(swept*2+strand*.32);
   px+=(sx-px)*gather;py+=(sy-py)*gather;pz+=(sz-pz)*gather;
   // 3. A lopsided folded membrane: competing density lobes pinch the hollow, never fill it.
   const squeeze=.68+.23*Math.sin(theta*3+band*4);
   const fr=(.40+mass*.37+Math.pow(u,2.1)*.32)*squeeze;
   const fx=cs*fr*1.23+.13*Math.sin(theta*2+strand*.2);
   const fy=sn*fr*1.04+.16*Math.cos(theta*3+band*6);
   const fz=z*.48+.34*Math.sin(theta*2+band*8);
   px+=(fx-px)*fold;py+=(fy-py)*fold;pz+=(fz-pz)*fold;
   // 4. Radial shear / outward jets: the volume expands at the musical climax.
   const jet=Math.pow(.5+.5*Math.cos(theta*5+band*2),3);
   const jetR=.54+mass*.34+u*.39+jet*(.16+.45*u);
   const jx=Math.cos(theta+.12*Math.sin(u*13))*jetR;
   const jy=Math.sin(theta+.12*Math.sin(u*13))*jetR*.84+.09*Math.sin(theta*4);
   px+=(jx-px)*rupture;py+=(jy-py)*rupture;pz+=(z*.52-pz)*rupture;
   const localPulse=(.05+.16*jet)*pulse;
   const scale=(1+breath*.075+localPulse)*(1-reveal*.82);
   x=px*scale;y=py*scale;zz=pz*(1-reveal*.65);
   const visible=.40+.60*smooth(.06,.63,u+gather*.25+fold*.12);
   alpha=(.11+sparkle*.72)*visible*(.53+.47*ridge)*(1-.42*reveal);
   alpha*=1+e*.26+pulse*.25;
   break;
  }
  case 1:{
   // INTENTIONAL EXCEPTION: mutual attraction -> a self-generated boundary -> asymmetric separation.
   const C=this.trackChoreo||{a:0,b:0,c:0,d:0,pulse:0,breath:0};
   const side=group%2?1:-1, r=Math.pow(u,.7)*.57;
   const a0=a+.16*Math.sin(u*7+strand*.3);
   const seam=C.a*.70+C.b*.25; // phase front travels through matter, not an external collision
   const front=smooth(0,.20,seam-(.50+.50*Math.cos(a0))*.7);
   const separation=.18+.34*C.b+.32*C.c;
   x=side*separation+Math.cos(a0)*r*(1+.13*C.b);
   y=Math.sin(a0)*r*1.22+.07*Math.sin(a0*4+strand*.6);
   zz=z*.35+.16*Math.sin(a0*2+u*4);
   // Unequal density lobes; the first lobe changes its law before the second one responds.
   const distort=side<0?front*(.21+.13*C.pulse):front*.035;
   x+=side*distort*(.5+u)+C.b*snWave(a0,u)*.18;
   y+=distort*Math.sin(a0*3+u*5)*1.5;
   const foldX=side*(.43+C.c*.20)+Math.cos(a0)*(.37+u*.26)+side*.16*Math.sin(u*8+strand*.1);
   const foldY=Math.sin(a0)*(.88-u*.25)+side*.19*Math.sin(a0*2+u*4);
   x+=(foldX-x)*C.c*.9;y+=(foldY-y)*C.c*.9;
   // A residual shared filament carries the earlier attraction beyond the split.
   if(strand<3){const q=u*2-1;x+=(q*.80-x)*C.d*.78;y+=(Math.sin(q*3.8+side*.2)*.18-y)*C.d*.78;}
   alpha=(.11+sparkle*.63)*(side<0?.75+.25*front:1)*(1-.20*C.d);
   // Hand-cued opening exception: the actual MP3 changes spectral character around 2.05 s.
   // A wave of particles forms a sharp, directional trace, then leaves an asymmetric separation.
   const cue=this.exceptionCue||{shock:0,residual:0,age:0};
   if(cue.residual>0){
     x+=side*cue.residual*(side<0?.25:.13);
     y+=side*cue.residual*.09*Math.sin(a0*3+u*7);
   }
   if(cue.shock>0){
     const q=u*2-1;
     const traveling=q-cue.age*1.8;
     const packet=Math.exp(-Math.pow(traveling*.87,2));
     const traceX=q*(1.30+.14*cue.shock)+n*.055;
     const traceY=.38*Math.sin(q*10.5-cue.age*14.5)*packet+.13*Math.sin(q*23-cue.age*18)*packet+(bandAngle(strand)-4.6)*.025+z*.055;
     const w=cue.shock*(side<0?.94:.86);
     x+=(traceX-x)*w;y+=(traceY-y)*w;
     zz+=(z*.16-zz)*w;
     alpha*=1+.38*cue.shock; // a single sustained accent, no flashing
   }
   break;
  }
  case 2:{
   // PREMATURE ABORT: pull two halves taut, interrupt their future, retain an elastic trace.
   const C=this.trackChoreo||{a:0,b:0,c:0,d:0,pulse:0,breath:0};
   const q=u*2-1, side=q<0?-1:1, edge=Math.abs(q);
   const width=.77+.39*C.a;const pinch=1-.72*C.b;
   x=q*width+n*.14;
   y=Math.sin(q*2.9)*.46+Math.sin(a)*(.17+.18*edge);
   zz=z*.28+.18*Math.sin(q*4);
   // tension draws material into opposing, pointed streams.
   const tx=q*(1.12+.22*C.b)+n*.055;
   const ty=Math.sin(q*2.4)*(.19+.28*C.a)+Math.sin(a)*(.08+edge*.19)*pinch;
   x+=(tx-x)*C.a;y+=(ty-y)*C.a;
   // The abort opens a wide empty interval, then shears rather than explodes.
   const gap=.25*C.b+.23*C.c;
   const px=q*(1.05-.11*C.c)+side*gap + n*.09;
   const py=side*(.18+.18*C.c)+Math.sin(q*3.4)*.36 + Math.sin(a)*(.07+edge*.32);
   const tear=C.b*(.83+.17*C.pulse);
   x+=(px-x)*tear;y+=(py-y)*tear;
   // Trailing grains remain connected to the missing future, visibly stretched.
   const trail=(strand<5?.74:0)*C.d;
   const rx=q*.97+side*.10,ry=Math.sin(q*3.1)*.27+n*.045;
   x+=(rx-x)*trail;y+=(ry-y)*trail;
   alpha=(.12+sparkle*.68)*(edge<.14?1-.85*C.b:1)*(1-.22*C.d);
   break;
  }
  case 3:{
   // CUMULATIVE DRIFT: successive orbital traces displace their origin; no rigid rotation.
   const C=this.trackChoreo||{a:0,b:0,c:0,d:0,pulse:0,breath:0};
   const k=strand/23, ang=a+.035*Math.sin(t*.4+u*7);
   const drift=.10+f*.61+this.drift*.55;
   const off=k*k*drift;
   const r=.12+k*.77+v*.034;
   const turn=(k-.5)*(.16+C.b*.68);
   const dx=Math.cos(ang)*r,dy=Math.sin(ang)*r*(.62+.11*Math.sin(k*6));
   x=dx*Math.cos(turn)-dy*Math.sin(turn)+off*.72;
   y=dx*Math.sin(turn)+dy*Math.cos(turn)+off*.52;
   zz=z*.09+.17*Math.sin(ang)*k;
   // Iterations split into a stacked progression; every band has its own reference point.
   const shear=(.22*C.a+.32*C.b)*k*Math.sin(ang*2+strand*.43);
   x+=shear; y+=shear*.35;
   // Later the ordered bands buckle into a cascade. The original origin survives on faint inner bands.
   const cx=(k-.5)*(1.40+.23*C.c)+Math.cos(ang)*r*.56;
   const cy=(k-.5)*(.76+.39*C.c)+Math.sin(ang)*r*.61+.12*Math.sin(k*10+ang);
   const wave=C.c*.83;
   x+=(cx-x)*wave;y+=(cy-y)*wave;
   if(strand<3){x*=1-.42*C.d;y*=1-.42*C.d;}
   else{x+=C.d*k*.32;y+=C.d*k*.14;}
   const scale=1-.25*C.d;x*=scale;y*=scale;
   alpha=(.13+sparkle*.61)*(strand<3?.65+.35*C.d:1);
   break;
  }
  case 4:{
   // VALUE INVALIDATION: the geometry persists while light is subtracted in irregular sectors.
   const C=this.trackChoreo||{a:0,b:0,c:0,d:0,pulse:0,breath:0};
   const ang=a+.08*Math.sin(u*11+t*.25);
   const r=Math.sqrt(u)*1.04;
   x=Math.cos(ang)*r+.13*Math.sin(ang*3)*r;
   y=Math.sin(ang)*r*.81+.10*Math.cos(ang*4)*r;
   zz=z*.32+.09*Math.sin(ang*2);
   // Matter shifts internally as if the illumination field had been detached from it.
   const compression=C.a*.10*Math.cos(ang*3+u*9);
   x+=Math.cos(ang)*compression;y+=Math.sin(ang)*compression;
   const loss=clamp(.10+.26*C.a+.28*C.b+.27*C.c);
   const lightMask=u*.78+(.5+.5*Math.sin(ang*3+bandAngle(strand)))*.22;
   const lit=smooth(loss-.035,loss+.115,lightMask);
   // Brief, narrow illumination pulses reveal surviving matter, never restore the original state.
   const scan=Math.exp(-Math.pow((u-(.18+.72*C.b+.08*Math.sin(t*.32)))*16,2))*.16*C.pulse;
   const edge=Math.pow(u,8)*(.12+.21*C.c);
   alpha=(.10+sparkle*.66)*(lit*(1-.65*C.c)+edge+scan+.025);
   // As light vanishes, residual lens-like edges remain; matter count is unchanged.
   const ghost=.13*C.c*Math.sin(ang*5+u*5);x+=Math.cos(ang)*ghost;y+=Math.sin(ang)*ghost;
   alpha*=1-.24*C.d;
   break;
  }
  case 5:{
   // UNRESOLVED CONCURRENCY: intersecting emotional currents alternately knot and separate.
   const C=this.trackChoreo||{a:0,b:0,c:0,d:0,pulse:0,breath:0};
   const theta=u*TAU*2.2+.11*Math.sin(t*.40+group);
   const rot=group*Math.PI/3+.15;
   const px=Math.sin(theta*1.03+group)*Math.cos(theta*.37)*.87+n*.07;
   const py=Math.sin(theta*1.61)*.53+z*.12;
   x=px*Math.cos(rot)-py*Math.sin(rot);y=px*Math.sin(rot)+py*Math.cos(rot);
   zz=Math.sin(theta*.77+rot)*.42;
   // Some processes form braided streams while others double back.
   const q=u*2-1;
   const sx=q*(.91+.16*C.a)+n*.09;
   const sy=Math.sin(q*4.7+group*.91)*(.32+.18*Math.cos(q*2))+Math.cos(a)*.06;
   const bend=rot*.44-.9;
   const bx=sx*Math.cos(bend)-sy*Math.sin(bend),by=sx*Math.sin(bend)+sy*Math.cos(bend);
   x+=(bx-x)*C.a*.90;y+=(by-y)*C.a*.90;
   // The center briefly becomes a knot; each force contributes its own lobe.
   const knotR=.22+.64*Math.pow(u,1.4);
   const kx=Math.cos(a+Math.sin(u*11+group)*.95)*knotR+.16*Math.cos(rot);
   const ky=Math.sin(a+Math.sin(u*11+group)*.95)*knotR*.83+.13*Math.sin(rot);
   x+=(kx-x)*C.b*.85;y+=(ky-y)*C.b*.85;
   // The field opens into six dissimilar directions, then leaves a new configuration.
   const reach=.35+.64*u, ray=rot+.36*Math.sin(q*4+group);
   const ex=Math.cos(ray)*reach+n*.13,ey=Math.sin(ray)*reach+z*.1;
   x+=(ex-x)*C.c*.83;y+=(ey-y)*C.c*.83;
   x+=C.d*.16*Math.cos(rot);y+=C.d*.15*Math.sin(rot);
   alpha=(.10+sparkle*.60)*(1+.14*C.pulse);
   break;
  }
  case 6:{
   // STALE STATE: two time-displaced renderings of one distorted heart.
   const C=this.trackChoreo||{a:0,b:0,c:0,d:0,pulse:0,breath:0};
   const layer=group%3===0?1:0;
   // During the 13–22s rhythmic lift, particles flow through the heart's
   // contour in opposing currents, without spinning the heart itself.
   const rush=this.stillLifeRush||0,flow=this.stillLifeFlow||0;
   const ang=a+.025*Math.sin(t*.22)+flow*(layer?.085:-.12)
     +rush*.022*Math.sin(flow*.8+phase);
   const r=.67+Math.pow(u,.8)*.34;
   const hX=Math.pow(Math.sin(ang),3);
   const hY=(13*Math.cos(ang)-5*Math.cos(2*ang)-2*Math.cos(3*ang)-Math.cos(4*ang))/16;
   // Initial dispersed traces slowly cohere into the old image.
   const coherence=.27+.73*C.a,formScale=1+.08*C.b-.055*C.d;
   const deform=(1-layer)*(.12+.18*C.b);
   const hx=hX*r*(.95+layer*.10)+.11*layer+.07*Math.sin(ang*2)+n*.060+(hX>0?deform*.50:0);
   const hy=hY*r*(.93+layer*.08)+Math.sin(ang)*deform+layer*(.07+.12*C.b)+z*.055;
   x=hx*formScale+(1-coherence)*n*.65;
   y=hy*formScale+(1-coherence)*z*.55;
   zz=z*.30+.16*Math.cos(ang*2)+layer*.19;
   // The newer signal appears off-register and breaks into a delicate stream.
   const dx=layer*(.14+.19*C.c),dy=layer*(.025+.12*C.c);
   x+=dx;y+=dy;
   const delayedGlow=Math.exp(-Math.pow((u-(.12+.75*C.c))*13,2));
   // Fade the late signal, not the heart, so the final state lives beyond playback.
   const drift=layer*C.c*(.13+.08*n);
   x+=Math.cos(ang)*drift;y+=Math.sin(ang)*drift*.8;
   alpha=(.11+sparkle*.70)*(layer?(.26+.20*delayedGlow*(1-C.d)+C.pulse*.09):hX>0?.62:1);
   alpha*=1-.20*C.d;
   break;
  }
  }
  // Audio changes the field's micro-movement and light, not the particle count.
  const wave=this.reduced?0:(.014+e*.029);x+=Math.sin(phase+t*.73)*wave;y+=Math.cos(phase+t*.61)*wave;zz+=Math.sin(t*.31+phase)*.06;
  // Slight, slow camera yaw creates genuine perspective parallax.
  const yaw=this.reduced?0:Math.sin(t*.075)*.18;
  return [x*Math.cos(yaw)+zz*Math.sin(yaw),y,-x*Math.sin(yaw)+zz*Math.cos(yaw),alpha*(.73+e*.55)];
 }
 frame(now){
  const elapsed=Math.max(0,(now-this.previous)/1000);const dt=Math.min(.05,elapsed);this.previous=now;
  // Anchor the last track's acceleration to the actual playback position.
  const sec=this.audioSeconds||0;
  this.stillLifeRush=this.track===6&&!this.reduced&&!this.ending
    ?smooth(13,13.55,sec)*(1-smooth(22,23.25,sec)):0;
  const timeScale=this.ending?.035:this.reduced?.13:1+.65*this.stillLifeRush;
  this.time+=dt*timeScale;
  if(this.track===6)this.stillLifeFlow=(this.stillLifeFlow||0)+dt*timeScale*this.stillLifeRush;
  this.smoothEnergy=(this.smoothEnergy||0)+(this.energy-(this.smoothEnergy||0))*.12;
  const e=this.reduced?this.smoothEnergy*.35:this.smoothEnergy;
  if(this.track===0){
   const f=this.progress, old=this.lastNullEnergy||0;
   this.lastNullEnergy=e;
   this.nullPulse=Math.max((this.nullPulse||0)*Math.exp(-dt*3.5),clamp((e-old)*8));
   const rhythm=this.reduced?0:this.nullPulse;
   const gather=smooth(.035,.19,f);
   const fold=smooth(.29,.44,f)*(1-smooth(.70,.81,f));
   const rupture=smooth(.65,.82,f)*(1-smooth(.90,.963,f));
   const reveal=smooth(.91,.993,f);
   this.nullChoreography={gather,fold,rupture,reveal,breath:this.reduced?0:Math.sin(this.time*.65)+e*.7,pulse:rhythm};
  }
  if(this.track!==0){
   const f=this.progress, old=this.lastEnergy||0;this.lastEnergy=e;
   this.trackPulse=Math.max((this.trackPulse||0)*Math.exp(-dt*3.3),clamp((e-old)*9));
   // Staged shape changes anchored in actual track time, with small audio-reactive transients.
   const cues=[
    null,
    [.06,.25,.34,.55,.58,.84,.85,.99], // exception front spreads unevenly
    [.02,.20,.30,.54,.53,.87,.86,.99], // abrupt cut, extended tension
    [.08,.34,.36,.63,.63,.85,.89,.99], // slow accumulation of deviation
    [.12,.39,.40,.67,.70,.93,.94,.995], // light decays in successive waves
    [.04,.23,.28,.46,.54,.78,.79,.99], // competing concurrent trajectories
    [.08,.35,.40,.63,.66,.86,.90,.995] // time-lagged affection
   ][this.track];
   this.trackChoreo={
    a:smooth(cues[0],cues[1],f),
    b:smooth(cues[2],cues[3],f),
    c:smooth(cues[4],cues[5],f),
    d:smooth(cues[6],cues[7],f),
    pulse:this.reduced?0:this.trackPulse,
    breath:this.reduced?0:Math.sin(this.time*.5)
   };
  }
  if(this.track===1){
   const sec=this.audioSeconds||0;
   const onset=2.02;
   this.exceptionCue={
     shock:smooth(onset,onset+(this.reduced?.55:.115),sec)*(1-smooth(2.38,3.10,sec)),
     residual:smooth(onset,2.28,sec)*(1-smooth(9.5,16,sec)),
     age:Math.max(0,sec-onset)
   };
  }
  // Handoff timeline follows the incoming song. A paused manual selection
  // can still preview the transition instead of staying on the previous track.
  const H=this.handoff;
  if(H){
   if(H.preview&&!this.audioPlaying&&this.audioSeconds<.05)H.age+=Math.min(elapsed,.2);
   else H.age=Math.max(H.age,this.audioSeconds||0);
   const duration=[9,3.2,8.8,10,9.5,10.8,10.5][this.track];
   H.duration=duration;
   // FIRST STRIKE and other states unfold rather than appear instantly.
   // The intentional exception's opening waveform retains its exact ~2s cue.
   H.weight=this.track===1?smooth(1.92,2.15,H.age):smooth(.0,duration,H.age);
   if(H.age>=duration+1.2)this.handoff=null;
  }
  const p=this.pointer;let delay;for(let j=this.trace.length-1;j>=0;j--){const q=this.trace[j];if(now-q.at>900&&now-q.at<2200){delay=q;break;}}let mx=p.x,my=p.y,field=p.active;
  if(this.track===6){field=!!delay;if(delay){mx=delay.x;my=delay.y;}}
  const speed=this.ending?.008:this.reduced?.027:this.track===1&&this.exceptionCue?.shock>.025?Math.max(.13,1-Math.exp(-dt*32)):.065+.025*this.stillLifeRush;
  const target=this.target.bind(this);
  for(let i=0;i<this.count;i++){
   const k=this.particles[i];const q=target(k,i,this.time,e);
   if(field&&!k.dust&&!this.reduced){
    const dx=q[0]-mx,dy=q[1]-my,d2=dx*dx+dy*dy;const strength=Math.exp(-d2*6)*(.07+e*.045);
    if(this.track===0){const grip=Math.exp(-d2*4)*(.22+e*.12);q[0]+=dx*grip-dy*grip*.6;q[1]+=dy*grip+dx*grip*.6;q[3]*=1+grip*.65;}
    else if(this.track===6){q[3]*=1+strength*3.5;}
    else if(this.track===1||this.track===2){q[0]+=dx*strength*2.4;q[1]+=dy*strength*.6;}
    else if(this.track===3){q[0]+=strength*.34;q[1]+=strength*.19;}
    else if(this.track===4){q[3]*=1+strength*4;}
    else{q[0]-=dy*strength*2;q[1]+=dx*strength*1.4;}
   }
   let inherited=0, oldSize=0, oldTone=0;
   if(H&&this.handoff===H){
    const m=i*10,c=H.carry;
    // Stagger the transition across the existing field: filaments peel off
    // at different times, rather than the entire field collapsing centrally.
    const delay=(c[m+9]*.8+.2*k.v)*1.25;
    const w=this.track===1?H.weight:smooth(delay,H.duration+delay*.65,H.age);
    inherited=1-w;
    const carryMotion=(1-Math.exp(-H.age*2.0))*.38;
    q[0]=q[0]*w+(c[m]+c[m+4]*carryMotion)*inherited;
    q[1]=q[1]*w+(c[m+1]+c[m+5]*carryMotion)*inherited;
    q[2]=q[2]*w+(c[m+2]+c[m+6]*carryMotion)*inherited;
    q[3]=q[3]*w+c[m+3]*inherited;
    oldSize=c[m+7];oldTone=c[m+8];
   }
   const px=k.x,py=k.y,pz=k.zz;
   k.x+=(q[0]-k.x)*speed;k.y+=(q[1]-k.y)*speed;k.zz+=(q[2]-k.zz)*speed;k.alpha+=(q[3]-k.alpha)*speed;
   if(dt>0){k.vx=(k.x-px)/dt;k.vy=(k.y-py)/dt;k.vz=(k.zz-pz)/dt;}
   let j=i*6;this.data[j]=k.x;this.data[j+1]=k.y;this.data[j+2]=k.zz;this.data[j+3]=k.alpha;
   this.data[j+4]=k.dust?(.9+k.sparkle*1.1):(1.35+Math.pow(k.sparkle,3)*2.8)*(1+e*.22);if(this.track===0&&!k.dust){this.data[j+4]*=.84+.22*k.sparkle+.30*(this.nullChoreography?.rupture||0);}
   this.data[j+5]=.25+k.v*.58;
   if(inherited>0){this.data[j+4]=this.data[j+4]*(1-inherited)+oldSize*inherited;this.data[j+5]=this.data[j+5]*(1-inherited)+oldTone*inherited;}
  }
  this.draw();requestAnimationFrame(t=>this.frame(t));
 }
 draw(){
  if(this.gl){const gl=this.gl;gl.clear(gl.COLOR_BUFFER_BIT);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.data);gl.drawArrays(gl.POINTS,0,this.count);}
  else if(this.ctx){
   const c=this.ctx,W=this.canvas.width,H=this.canvas.height;c.clearRect(0,0,W,H);c.fillStyle='#d9d6ce';c.globalCompositeOperation='lighter';
   for(let i=0;i<this.count;i+=2){const j=i*6;const perspective=1/(1+this.data[j+2]*.26);const x=(this.data[j]*perspective*this.sx+this.ox+1)*W/2,y=(1-this.data[j+1]*perspective*this.sy-this.oy)*H/2;
   c.globalAlpha=clamp(this.data[j+3]);const size=this.data[j+4]*this.dpr*.55;c.fillRect(x,y,size,size);}c.globalAlpha=1;
  }
 }
}
window.Universe=Universe;
})();
