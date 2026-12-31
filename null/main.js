(function(){
const $=id=>document.getElementById(id),tracks=window.NULL_TRACKS,audio=$('audio'),universe=new Universe($('universe'));window.nullUniverse=universe;
let index=0,started=false,finished=false,ctx=null,analyser=null,wave=null,energy=0,loadToken=0;
const pad=n=>String(n).padStart(2,'0');
const clock=s=>Number.isFinite(s)?Math.floor(s/60)+':'+pad(Math.floor(s%60)):'0:00';
const announce=s=>$('announcement').textContent=s;
const buttons=[];
let sourceLanguage="en",sourceTrack=-1;
function refreshSource(){
 const t=tracks[index],definition=window.NULL_SOURCE_DEFINITIONS[index][sourceLanguage];
 $('source-number').textContent=String(index+1).padStart(3,'0');
 $('source-title').textContent=t.title;$('consoleCodeName').textContent=t.metaphor.toUpperCase();$('code').textContent=t.code;
 $('source-meaning').textContent=definition;
 $('source-meaning').lang=sourceLanguage;
 $('meaning-label').textContent=sourceLanguage==='ko'?'정의':'Definition';
 for(const lang of ['en','ko'])$('source-'+lang).setAttribute('aria-pressed',String(lang===sourceLanguage));
 if(sourceTrack!==index){$('source-body').scrollTop=0;sourceTrack=index;}
}
for(const lang of ['en','ko'])$('source-'+lang).addEventListener('click',()=>{sourceLanguage=lang;refreshSource();});
function refreshLyrics(){
 $('lyrics-number').textContent=String(index+1).padStart(3,'0');
 $('lyrics-title').textContent=tracks[index].title;
 const container=$('lyrics-text');container.textContent='';
 let verse=null;
 for(const line of window.NULL_LYRICS[index].split('\n')){
  if(/^\[.*\]$/.test(line.trim())){
   verse=null;const heading=document.createElement('h3');heading.className='lyrics-section';heading.textContent=line;container.append(heading);
  }else{
   if(!verse){verse=document.createElement('p');verse.className='lyric-verse';container.append(verse);}
   verse.textContent+= (verse.textContent?'\n':'')+line;
  }
 }
 $('lyrics-body').scrollTop=0;
}
function setPlaying(){const playing=!audio.paused&&!audio.ended;$('play').setAttribute('aria-label',playing?'Pause':finished?'Replay album':'Play');$('playGlyph').setAttribute('d',playing?'M8 5h3v14H8zM15 5h3v14h-3z':'M9 5l11 7-11 7z');}
function setProgress(){const t=tracks[index];const time=audio.currentTime||0,d=Number.isFinite(audio.duration)?audio.duration:t.duration;$('seek').max=d;$('seek').value=time;$('seek').style.setProperty('--fill',(time/d*100)+'%');$('elapsed').textContent=clock(time);$('duration').textContent=clock(d);}
function renderTrack(){
 const t=tracks[index];$('specimen').textContent='SPECIMEN 00'+(index+1);$('state-label').textContent='SYSTEM / RUNNING';
 const title=$('trackTitle');title.textContent=t.title;title.classList.toggle('long',t.title.length>17);if(t.title==='null'||t.title==='offset'){const dot=document.createElement('span');dot.textContent='.';title.append(dot);}
 $('metaphor').textContent=t.metaphor.toUpperCase();$('trackQuote').textContent=t.code;$('trackQuote').style.whiteSpace='pre-wrap';$('trackQuote').classList.add('source-poem');$('figure').textContent='FIG. '+pad(index+1)+' / '+t.figure.toUpperCase();
 $('hint').textContent=t.hint;$('nowNumber').textContent=pad(index+1)+' / 07';$('nowTrack').textContent=t.title;
 $('duration').textContent=clock(t.duration);$('seek').max=t.duration;$('seek').value=0;$('elapsed').textContent='0:00';$('seek').style.setProperty('--fill','0%');
 buttons.forEach((b,i)=>{b.classList.toggle('active',i===index);if(i===index)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});
 $('prev').disabled=index===0;$('next').disabled=index===tracks.length-1;refreshSource();refreshLyrics();setPlaying();
}
function select(i,play=false){
 if(i<0||i>=tracks.length)return;
 loadToken++;audio.pause();finished=false;setResidual(false);index=i;audio.src='./'+tracks[i].file+'.mp3';audio.load();energy=0;universe.setTrack(i,{preview:!play});renderTrack();announce('Selected '+tracks[i].title);if(play)playAudio();
}
async function setupAudio(){
 // File:// previews use the exact audio-derived offline energy profile.
 // HTTP(S) adds a live Web Audio analyser.
 if(location.protocol==='file:')return;
 if(!ctx){
  try{const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;
  ctx=new AudioContext();const source=ctx.createMediaElementSource(audio);analyser=ctx.createAnalyser();analyser.fftSize=1024;wave=new Float32Array(analyser.fftSize);source.connect(analyser);analyser.connect(ctx.destination);}catch(e){console.warn('Realtime analyser unavailable; using source audio profile.',e);analyser=null;}
 }if(ctx&&ctx.state==='suspended')await ctx.resume().catch(()=>{});
}
async function playAudio(){
 if(finished){select(0,false);}
 const token=loadToken;try{
  // Start both operations within the original user gesture; don't await
  // AudioContext.resume before invoking play() on stricter mobile browsers.
  const audioSetup=setupAudio();const playback=audio.play();
  await Promise.all([audioSetup,playback]);
  if(token!==loadToken)return;
  started=true;setPlaying();announce('Playing '+tracks[index].title);
 }catch(e){if(token===loadToken){$('hint').textContent="Couldn't start playback. Press Play to try again.";announce('Playback unavailable.');console.warn(e);}}
}
tracks.forEach((t,i)=>{
 const b=document.createElement('button');b.className='track';b.innerHTML='<span class="num mono">'+pad(i+1)+'</span><span><span class="track-name"></span><span class="track-code mono"></span></span><span class="track-length mono">'+clock(Math.round(t.duration))+'</span>';b.querySelector('.track-name').textContent=t.title;b.querySelector('.track-code').textContent=t.metaphor;
 b.addEventListener('click',()=>{const play=started&&!audio.paused;select(i,play);if(matchMedia('(max-width:800px)').matches)toggleArchive(false);});$('tracks').append(b);buttons.push(b);
});
$('play').addEventListener('click',()=>{if(audio.paused||finished)playAudio();else audio.pause();});$('prev').addEventListener('click',()=>select(index-1,!audio.paused));$('next').addEventListener('click',()=>select(index+1,!audio.paused));
$('seek').addEventListener('input',e=>{if(Number.isFinite(audio.duration)){audio.currentTime=Number(e.target.value);finished=false;setResidual(false);universe.ending=false;}setProgress();setPlaying();});
audio.addEventListener('timeupdate',setProgress);audio.addEventListener('loadedmetadata',setProgress);
audio.addEventListener('play',setPlaying);audio.addEventListener('pause',setPlaying);
audio.addEventListener('ended',()=>{
 if(index<tracks.length-1){select(index+1,true);}else{finished=true;universe.setEnded();setResidual(true);$('hint').textContent='The music stops. The matter remains.';$('state-label').textContent='PLAYBACK / COMPLETE';refreshSource();setPlaying();announce('Album complete. The universe continues moving.');}
});
audio.addEventListener('error',()=>{$('hint').textContent="This track couldn't load. Try refreshing the page.";setPlaying();});
// Residual State withdraws the player without resetting or resizing its particle field.
const residualChrome=()=>document.querySelectorAll('.masthead,.archive,.transport,.stage-meta,.hero,.annotation,.stage-bottom');
function setResidual(open){
 $('exhibition').classList.toggle('residual',open);
 $('ending').hidden=!open;
 for(const node of residualChrome())node.inert=open;
 if(open){
  for(const name of ['about','console','lyrics']){$(name).hidden=true;$(name+'Toggle').setAttribute('aria-expanded','false');}
  toggleArchive(false);
  $('residual-return').focus({preventScroll:true});
 }
}
$('residual-replay').addEventListener('click',()=>{playAudio();$('play').focus({preventScroll:true});});
$('residual-return').addEventListener('click',()=>{
 setResidual(false);
 if(matchMedia('(max-width:800px)').matches){toggleArchive(true);$('archiveToggle').focus({preventScroll:true});}
 else buttons[index]?.focus({preventScroll:true});
});
function toggleArchive(open){$('archive').classList.toggle('open',open);$('archiveToggle').setAttribute('aria-expanded',open);}
$('archiveToggle').addEventListener('click',()=>toggleArchive(!$('archive').classList.contains('open')));
function toggleOverlay(name,open){$(name).hidden=!open;$(name+'Toggle').setAttribute('aria-expanded',open);if(open)$(name+'Close').focus();else $(name+'Toggle').focus();}
const panels=['about','console','lyrics'];
for(const name of panels){
 $(name+'Toggle').addEventListener('click',()=>{
  const open=$(name).hidden;
  for(const other of panels)if(other!==name){$(other).hidden=true;$(other+'Toggle').setAttribute('aria-expanded','false');}
  toggleOverlay(name,open);
 });
 $(name+'Close').addEventListener('click',()=>toggleOverlay(name,false));
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){for(const n of panels)if(!$(n).hidden)toggleOverlay(n,false);toggleArchive(false);}});
function motionUI(){$('motion').textContent='MOTION / '+(universe.reduced?'LOW':'ON');$('motion').setAttribute('aria-pressed',universe.reduced);}
$('motion').addEventListener('click',()=>{universe.reduced=!universe.reduced;motionUI();});motionUI();
$('save').addEventListener('click',()=>{
 const out=document.createElement('canvas');out.width=1500;out.height=1500;const c=out.getContext('2d');c.fillStyle='#09090a';c.fillRect(0,0,1500,1500);
 // Capture the current rendered state, not a separate stock cover.
 const stage=$('universe');const ratio=Math.min(1370/stage.width,920/stage.height);const w=stage.width*ratio,h=stage.height*ratio;c.drawImage(stage,(1500-w)/2,140+(940-h)/2,w,h);
 c.fillStyle='#a69e91';c.font='24px monospace';c.fillText('NULL / 00'+(index+1),76,86);c.textAlign='right';c.fillText('A COLLECTION OF UNHANDLED EMOTIONS',1424,86);c.textAlign='left';
 c.fillStyle='#e4e1da';c.font=(tracks[index].title.length>24?'56':'88')+'px Georgia';c.fillText(tracks[index].title,76,1130,1348);
 c.font='24px monospace';c.fillStyle='#b4ad9f';c.fillText(tracks[index].metaphor.toUpperCase(),78,1190);
 c.strokeStyle='#494641';c.beginPath();c.moveTo(76,1225);c.lineTo(1424,1225);c.stroke();
 c.font='23px monospace';const lines=tracks[index].code.split('\n').filter(Boolean).slice(0,6);lines.forEach((l,j)=>c.fillText(l,78,1270+j*30,900));c.textAlign='right';c.fillText('nulliye / soominj.',1424,1450);
 out.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='NULL-'+pad(index+1)+'-captured-state.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);announce('Artwork captured.');},'image/png');
});
function update(){
 const t=tracks[index];let e=0;
 if(!audio.paused&&!audio.ended){
  const profile=window.NULL_AUDIO_PROFILE[index],v=profile[Math.min(profile.length-1,Math.floor(audio.currentTime*10))]||0;e=v/255;
  if(analyser&&ctx?.state==='running'){analyser.getFloatTimeDomainData(wave);let sum=0;for(const sample of wave)sum+=sample*sample;const live=Math.sqrt(sum/wave.length);e=Math.max(e*.5,Math.min(1,live*4));}
 }energy+=(e-energy)*.15;
 universe.setAudio(energy,finished?1:Math.min(1,(audio.currentTime||0)/(Number.isFinite(audio.duration)?audio.duration:t.duration)),audio.currentTime||0,!audio.paused&&!audio.ended);
 requestAnimationFrame(update);
}
select(0,false);requestAnimationFrame(update);
// Explicit entry is the user gesture that unlocks audio. No autoplay.
let bootEntered=false;
function enterBoot(withSound){
 if(bootEntered)return;
 bootEntered=true;
 if(withSound)playAudio();
 const boot=$('boot');
 $('exhibition').inert=false;
 document.body.classList.remove('booting');
 boot.classList.add('leaving');boot.inert=true;
 $('play').focus({preventScroll:true});
 const delay=universe.reduced?0:680;
 setTimeout(()=>{boot.hidden=true;},delay);
}
$('boot-enter').addEventListener('click',()=>enterBoot(true));
$('boot-silent').addEventListener('click',()=>enterBoot(false));
})();
