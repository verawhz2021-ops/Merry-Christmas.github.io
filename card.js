import { makeTown } from './town.js?v=papercraft-24';
import { makeGiftPreview } from './gift-box-3d.js?v=7';
import {makeScreenSnow} from './screen-snow.js?v=17';

const stage = document.querySelector('#stage');
const world = document.querySelector('#world');
const previous = document.querySelector('#previous');
const cover = document.querySelector('#cover');
const windowButton = document.querySelector('#window');

const letter = document.querySelector('#letter');
const status = document.querySelector('#status');
const sound = document.querySelector('#sound');
const santaHotspot=document.querySelector('#santa-hotspot');
const giftDialog=document.querySelector('#gift-dialog');
const giftScene=document.querySelector('#gift-scene');
const giftLid=document.querySelector('#gift-lid');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const screenSnow=makeScreenSnow(document.querySelector('#screen-snow'),reduced);
const canvas = document.querySelector('#paper-model');
const fallback = document.querySelector('#paper-3d-unavailable');
const preferenceKey = 'public-papercraft-sound';

let state = 'sealed';
let progress = 0;
let glow = 0;
let dragging;
let motion;
let glowFrame;
let timeline = [];
let model;
let muted = window.self !== window.top;

try { muted ||= localStorage.getItem(preferenceKey) === 'off'; } catch {}
sound.setAttribute('aria-pressed', String(!muted));

const audio = new Audio(window.embeddedTracks?.music ?? 'assets/we-wish-you-a-merry-christmas.mp3');
audio.loop = true;
audio.preload = 'none';
const soundEffects = {wax: 'wax', flap:'flap', slide:'slide', turn:'turn', fold:'fold', sleigh:'sleigh', touch:'touch', lamp:'lamp', close:'close', settle:'settle'};
let audioContext;
let volume;
let music;
let master;
const samples = new Map();
const playing = new Map();

function loadSample(name) {
  if (!samples.has(name)) {
    const download = fetch(window.embeddedTracks?.[name] ?? 'assets/sound-' + name + '.mp3')
      .then(response => response.arrayBuffer())
      .then(data => audioContext.decodeAudioData(data))
      .catch(() => null);
    samples.set(name, download);
  }
  return samples.get(name);
}

function fade(parameter,value,seconds=.22) {
  const now=audioContext.currentTime;
  if(parameter.cancelAndHoldAtTime)parameter.cancelAndHoldAtTime(now);
  else {const current=parameter.value;parameter.cancelScheduledValues(now);parameter.setValueAtTime(current,now);}
  parameter.linearRampToValueAtTime(value,now+seconds);
}

function activateAudio() {
  if (muted) return;
  try {
    if (!audioContext){
      const AudioEngine=window.AudioContext||window.webkitAudioContext;
      if(!AudioEngine)return;
      audioContext=new AudioEngine();
      master=audioContext.createGain();master.gain.value=0;master.connect(audioContext.destination);
      volume=audioContext.createGain();volume.gain.value=.40;volume.connect(master);
      music=audioContext.createMediaElementSource(audio);music.connect(volume);
      for(const name of Object.keys(soundEffects))void loadSample(name);
    }
    void audioContext.resume().catch(()=>{});
    if(audio.paused)void audio.play().catch(()=>{});
    fade(master.gain,1,.6);
  }catch{}
}

activateAudio();

function cue(name,{duck=false,pan=false}={}) {
  if (muted||!audioContext||playing.has(name)) return;
  const request={cancelled:false};
  playing.set(name,request);
  void loadSample(name).then(buffer=>{
    if(!buffer||muted||request.cancelled){
      if(playing.get(name)===request)playing.delete(name);
      return;
    }
    const source=audioContext.createBufferSource();
    source.buffer=buffer;
    if(pan&&audioContext.createStereoPanner){
      const stereo=audioContext.createStereoPanner();
      stereo.pan.setValueAtTime(.56,audioContext.currentTime);
      stereo.pan.linearRampToValueAtTime(-.56,audioContext.currentTime+buffer.duration);
      source.connect(stereo).connect(master);
    }else source.connect(master);
    request.source=source;
    if(duck){
      const now=audioContext.currentTime;
      fade(volume.gain,.295,.15);
      volume.gain.setValueAtTime(.295,now+Math.max(.18,buffer.duration));
      volume.gain.linearRampToValueAtTime(.40,now+buffer.duration+.54);
    }
    source.onended=()=>{if(playing.get(name)===request)playing.delete(name);};
    source.start();
  });
}

function stopSleigh() {
  const current=playing.get('sleigh');
  if(!current)return;
  current.cancelled=true;
  current.source?.stop();
  playing.delete('sleigh');
}

sound.addEventListener('click',()=>{
  muted=!muted;
  sound.setAttribute('aria-pressed',String(!muted));
  try {localStorage.setItem(preferenceKey,muted?'off':'on');}catch{}
  if(muted){if(master)fade(master.gain,0,.24);}
  else activateAudio();
});

const giftArt=document.querySelector('#gift-art');
let currentGift='santa';
let revealTimer;
let giftPreview;
let backgroundLightFrame=0;
let backgroundLightPosition;
let backgroundLightTarget;
function animateBackgroundLight(){
  const position=backgroundLightPosition;
  const target=backgroundLightTarget;
  position.x+=(target.x-position.x)*.12;
  position.y+=(target.y-position.y)*.12;
  stage.style.setProperty('--ambient-x',position.x+'px');
  stage.style.setProperty('--ambient-y',position.y+'px');
  stage.dataset.ambientLight='true';
  const distance=Math.hypot(target.x-position.x,target.y-position.y);
  backgroundLightFrame=distance>.6?requestAnimationFrame(animateBackgroundLight):0;
}
window.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||reduced.matches)return;
  const bounds=stage.getBoundingClientRect();
  backgroundLightTarget={x:event.clientX-bounds.left,y:event.clientY-bounds.top};
  backgroundLightPosition??={...backgroundLightTarget};
  if(!backgroundLightFrame)backgroundLightFrame=requestAnimationFrame(animateBackgroundLight);
},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{
  stage.dataset.ambientLight='false';
  cancelAnimationFrame(backgroundLightFrame);
  backgroundLightFrame=0;
  backgroundLightPosition=undefined;
});
function openGift(kind='santa'){
  if(state!=='open'||giftDialog.open)return;
  clearTimeout(revealTimer);
  currentGift=kind;
  giftArt.hidden=false;
  for(const child of giftArt.children)child.hidden=child.id!=='gift-'+kind;
  giftScene.dataset.phase='closed';
  giftLid.disabled=false;
  giftDialog.showModal();
  try{
    giftPreview??=makeGiftPreview(document.querySelector('#gift-box-model'));
    giftPreview.reset(kind);
  }catch{
    giftScene.classList.add('gift-model-fallback');
  }
  giftLid.focus({preventScroll:true});
}

function revealGift(){
  if(giftScene.dataset.phase!=='closed')return;
  giftScene.dataset.phase='opening';
  giftLid.disabled=true;
  giftPreview?.open(reduced.matches);
  cue('flap');
  revealTimer=setTimeout(()=>{
    giftScene.dataset.phase='revealed';
    document.querySelector('#dismiss-gift').focus({preventScroll:true});
  },reduced.matches?60:790);
}
giftLid.addEventListener('click',revealGift);
santaHotspot.addEventListener('click',()=>openGift());
santaHotspot.addEventListener('pointerenter',()=>model?.highlightSanta(true));
santaHotspot.addEventListener('pointerleave',()=>model?.highlightSanta(false));
santaHotspot.addEventListener('focus',()=>model?.highlightSanta(true));
santaHotspot.addEventListener('blur',()=>model?.highlightSanta(false));
document.querySelector('#dismiss-gift').addEventListener('click',()=>giftDialog.close());
giftDialog.addEventListener('click',event=>{
  if(event.target===giftDialog||event.target===giftScene)giftDialog.close();
});
giftDialog.addEventListener('close',()=>{
  if(giftDialog.open)return;
  clearTimeout(revealTimer);
  giftPreview?.stop();
  if(currentGift==='santa'&&!santaHotspot.hidden)santaHotspot.focus({preventScroll:true});
});
function next(name){
  state=name;stage.dataset.state=name;
  previous.hidden = name === 'sealed';
  previous.disabled = ['extract','pulling','return','opening'].includes(name);
}
function later(delay,action){
  timeline.push(setTimeout(action,delay));
}
function clearTimeline(){
  timeline.forEach(clearTimeout);timeline=[];
}
function focus(button){
  button.focus({preventScroll:true});
}
function smooth(a,b,p){
  const t=Math.max(0,Math.min(1,(p-a)/(b-a)));
  return t*t*(3-2*t);
}
function sync(){
  world.style.setProperty('--p',progress);
  world.style.setProperty('--angle',(progress*101)+'deg');
  world.style.setProperty('--model-opacity',smooth(.065,.24,progress));
  world.style.setProperty('--finish',smooth(.76,.98,progress));
  if(model){
    const marker=model.set(progress,glow);
    if(marker){
      world.style.setProperty('--window-x',marker[0]+'%');
      world.style.setProperty('--window-y',marker[1]+'%');
      world.style.setProperty('--message-y',marker[2]+'%');
    }
  }
}
function tween(target,duration,finish){
  cancelAnimationFrame(motion);
  const from=progress;
  if(reduced.matches)duration=100;
  let initial;
  function update(time){
    initial??=time;
    const t=Math.min(1,(time-initial)/duration);
    const ease=1-Math.pow(1-t,3);
    progress=from+(target-from)*ease;
    sync();
    if(t<1)motion=requestAnimationFrame(update);
    else finish();
  }
  motion=requestAnimationFrame(update);
}
function changeGlow(target,duration){
  cancelAnimationFrame(glowFrame);
  const start=performance.now(),from=glow;
  function update(time){
    const p=Math.min(1,(time-start)/duration);
    glow=from+(target-from)*smooth(0,1,p);
    sync();
    if(p<1)glowFrame=requestAnimationFrame(update);
  }
  glowFrame=requestAnimationFrame(update);
}

function releasePaper(){
  const board=document.querySelector('.mail-arrangement');
  const r=board.getBoundingClientRect();
  const mouth=document.querySelector('.wax-button').getBoundingClientRect();
  const pieces=[
    ['.photo-a',-.20,-.38,-16,200],['.photo-b',.21,-.26,14,285],
    ['.star-a',.17,-.34,24,340],['.star-b',-.10,-.24,-29,395]
  ];
  for(const [selector,arcX,arcY,turn,delay] of pieces){
    const piece=board.querySelector(selector),end=piece.getBoundingClientRect();
    const x=mouth.left+mouth.width*.5-end.left-end.width*.5;
    const y=mouth.top-end.top-end.height*.5;
    const pose=(dx,dy,angle,scale)=>'translate('+dx+'px,'+dy+'px) rotate('+angle+'deg) scale('+scale+')';
    piece.animate([
      {transform:pose(x,y,0,.56),opacity:0,zIndex:1,offset:0},
      {transform:pose(x+arcX*r.width*.24,y+arcY*r.height*.45,turn*.35,.75),opacity:1,zIndex:1,offset:.25},
      {transform:pose(x+arcX*r.width,y+arcY*r.height,turn,.94),opacity:1,zIndex:3,offset:.56},
      {transform:pose(0,-r.height*.012,-turn*.11,1),opacity:1,zIndex:3,offset:.91},
      {transform:'none',opacity:1,zIndex:3}
    ],{duration:1150,delay,fill:'backwards',easing:'cubic-bezier(.3,.05,.24,1)'});
  }
}
function unseal(){
  if(state!=='sealed')return;
  activateAudio();
  resumeMotion();next('extract');
  if(!reduced.matches)queueMicrotask(releasePaper);
  goldSeal.disabled=true;
  cue('wax');
  later(125,()=>cue('flap'));
  later(312,()=>cue('slide'));
  later(reduced.matches?165:1580,()=>{
    next('unsealed');
    keepsake.disabled=false;focus(keepsake);status.textContent='Take the card out of the envelope.';
  });
}

function clearFlight(){
  model?.fly(false);
  stage.dataset.flight='false';
  stage.dataset.cue='false';
  santaHotspot.hidden=true;
  stopSleigh();
}
function positionSantaHotspot(bounds){
  if(!bounds||state!=='open'||stage.dataset.flight!=='true'){
    santaHotspot.hidden=true;return;
  }
  const canvasRect=canvas.getBoundingClientRect(),worldRect=world.getBoundingClientRect();
  santaHotspot.style.left=canvasRect.left-worldRect.left+bounds.x+'px';
  santaHotspot.style.top=canvasRect.top-worldRect.top+bounds.y+'px';
  santaHotspot.style.width=bounds.width+'px';
  santaHotspot.style.height=bounds.height+'px';
  santaHotspot.hidden=false;
}
function opened(){
  const lamp=model?.hasLamp()??false;
  next('open');cover.hidden=true;windowButton.hidden=!lamp;letter.hidden=false;
  focus(lamp?windowButton:previous);status.textContent=lamp?'The town is open. Light the town windows.':'The town is open.';
  stage.dataset.flight='true';
  model?.fly(true,reduced.matches,positionSantaHotspot);
  cue('fold');
  if(lamp)later(650,()=>{
    stage.dataset.cue='true';
    later(750,()=>{stage.dataset.cue='false';});
  });

}

function finishOpening(){
  if(state!=='closed'&&state!=='opening')return;
  resumeMotion();next('opening');cue('turn');
  tween(1,445,opened);
}
function tapCover(){
  if(state==='closed')finishOpening();
}
function onPointerDown(event){
  if(!event.isPrimary||event.button!==0||state!=='closed')return;
  cancelAnimationFrame(motion);
  dragging={id:event.pointerId,y:event.clientY,moved:false};
  event.currentTarget.setPointerCapture(event.pointerId);
}
function onPointerMove(event){
  if(event.pointerId!==dragging?.id)return;
  const movement=dragging.y-event.clientY;
  if(Math.abs(movement)<7&&!dragging.moved)return;
  dragging.moved=true;
  stage.dataset.drag='true';
  resumeMotion();next('opening');
  progress=Math.min(.98,Math.max(0,movement/(world.clientWidth*.47)));
  if(progress>.13&&!dragging.foldSound){cue('turn');dragging.foldSound=true;}
  sync();
}
function endDrag(event){
  if(event.pointerId!==dragging?.id)return;
  stage.dataset.drag='false';
  const {moved}=dragging;
  dragging=undefined;
  if(!moved)return;
  const suppress=(click)=>click.stopImmediatePropagation();
  event.currentTarget.addEventListener('click',suppress,{capture:true,once:true});
  const source=event.currentTarget;
  setTimeout(()=>source.removeEventListener('click',suppress,true),0);
  if(event.type==='pointerup'&&progress>=.32){finishOpening();return;}
  tween(0,300,()=>next('closed'));
}

function lightWindow(){
  if(state!=='open'||stage.dataset.lit==='true')return;
  stage.dataset.lit='true';
  screenSnow.start();
  stage.dataset.cue='false';
  windowButton.setAttribute('aria-pressed','true');
  cue('touch');
  later(90,()=>cue('lamp',{duck:true}));
  changeGlow(1,reduced.matches?130:950);
  later(reduced.matches?140:980,()=>{
    cue('sleigh',{duck:true,pan:true});
  });
  status.textContent='The light is on. I left a light on for you.';
}

function showMail(name) {
  screenSnow.stop();
  clearTimeline();cancelAnimationFrame(motion);progress=0;sync();
  next(name);
  cover.hidden=true;
  const sealed=name==='sealed';
  goldSeal.disabled=!sealed;
  keepsake.disabled=sealed;
  focus(sealed ? goldSeal : keepsake);
  status.textContent=sealed ? 'The envelope is sealed.' : 'Take the card out of the envelope.';
}
function showCover() {
  screenSnow.stop();
  next('closed');
  keepsake.disabled=true;
  cover.hidden=false;
  sync();focus(cover);
  status.textContent='Merry Christmas. Tap or swipe up to open your card.';
}
previous.addEventListener('click',()=>{
  stage.dataset.still='true';
  clearTimeline();clearFlight();
  cancelAnimationFrame(motion);cancelAnimationFrame(glowFrame);
  if(state==='open'){
    model?.resetOrbit();progress=0;glow=0;
    stage.dataset.lit='false';windowButton.setAttribute('aria-pressed','false');
    windowButton.hidden=true;letter.hidden=true;showCover();
  }else if(state==='closed')showMail('unsealed');
  else if(state==='unsealed')showMail('sealed');
});
function resumeMotion(){
  if(!stage.hasAttribute('data-still'))return;
  stage.removeAttribute('data-still');stage.getBoundingClientRect();
}
function peek(amount){
  if(!stage.hasAttribute('data-still')&&state==='closed'&&!dragging&&!reduced.matches)tween(amount,200,()=>{});
}
cover.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')peek(.065);});
cover.addEventListener('pointerleave',()=>peek(0));
cover.addEventListener('focus',()=>{if(cover.matches(':focus-visible'))peek(.065);});
cover.addEventListener('blur',()=>peek(0));
cover.addEventListener('pointerdown',onPointerDown);
cover.addEventListener('pointermove',onPointerMove);
cover.addEventListener('pointerup',endDrag);
cover.addEventListener('pointercancel',endDrag);
cover.addEventListener('lostpointercapture',endDrag);
cover.addEventListener('click',tapCover);

windowButton.addEventListener('click',lightWindow);

window.addEventListener('resize',()=>{
  if(dragging){dragging=undefined;tween(0,240,()=>next('closed'));}
  else sync();
});
function retryBackgroundMusic(){
  if(!muted&&(!audioContext||audioContext.state==='suspended'||audio.paused))activateAudio();
}
for(const event of ['pointerdown','pointerup','keydown']){
  document.addEventListener(event,retryBackgroundMusic,{capture:true,passive:true});
}
try{
  model=makeTown(canvas);
  sync();
}catch{
  canvas.hidden=true;
  stage.dataset.flat='true';
  fallback.hidden=false;
}





let inspecting;
world.addEventListener('pointerdown',event=>{
  if(state!=='open'||!event.isPrimary||event.button!==0||event.target.closest('button'))return;
  inspecting={id:event.pointerId,x:event.clientX,y:event.clientY,startY:event.clientY,mode:null};
  world.setPointerCapture(event.pointerId);
});
world.addEventListener('pointermove',event=>{
  if(state==='open'&&stage.dataset.flight==='true'&&!inspecting?.mode)
    world.style.cursor=(model?.hitSanta(event.clientX,event.clientY)||model?.hitGift(event.clientX,event.clientY))?'pointer':'';
  if(event.pointerId!==inspecting?.id)return;
  const dx=event.clientX-inspecting.x,dy=event.clientY-inspecting.y;
  if(!inspecting.mode){
    if(Math.hypot(dx,dy)<8)return;
    inspecting.mode=dy>Math.abs(dx)*1.2?'close':'orbit';
    if(inspecting.mode==='close'){
      next('return');windowButton.hidden=true;
      clearTimeline();clearFlight();cancelAnimationFrame(glowFrame);
      glow=stage.dataset.lit==='true'?1:0;
      cue('turn');
    }
  }
  if(inspecting.mode==='close'){
    progress=Math.max(0,Math.min(1,1-(event.clientY-inspecting.startY)/(world.clientWidth*.47)));
  }else{
    model?.orbit(-dx/world.clientWidth,dy/world.clientHeight*.55);
  }
  inspecting.x=event.clientX;inspecting.y=event.clientY;sync();
});
function finishInspection(commit){
  const closing=inspecting?.mode==='close';
  inspecting=undefined;
  if(!closing)return;
  if(commit&&progress<=.68){
    cue('close');tween(0,360,()=>{
      model?.resetOrbit();glow=0;stage.dataset.lit='false';
      windowButton.setAttribute('aria-pressed','false');letter.hidden=true;
      showCover();
    });
  }else{
    tween(1,290,()=>{
      next('open');windowButton.hidden=!(model?.hasLamp()??false);
      stage.dataset.flight='true';
      model?.fly(true,reduced.matches,positionSantaHotspot);
    });
  }
}
world.addEventListener('pointerup',e=>{
  if(e.pointerId!==inspecting?.id)return;
  if(!inspecting.mode){
    const kind=model?.hitGift(e.clientX,e.clientY);
    if(kind)openGift(kind);
    else if(model?.hitSanta(e.clientX,e.clientY))openGift();
    else if(model?.hitWindow(e.clientX,e.clientY))lightWindow();
  }
  finishInspection(true);
});
world.addEventListener('lostpointercapture',e=>{if(e.pointerId===inspecting?.id)finishInspection(false);});
window.addEventListener('resize',()=>{if(inspecting)finishInspection(false);});
const goldSeal=document.querySelector('#mail-wax'), keepsake=document.querySelector('#pull-card');
goldSeal.addEventListener('click',unseal);
keepsake.addEventListener('click',()=>{
  if(state!=='unsealed')return;
  cue('slide');
  keepsake.disabled=true;
  const frame=world.getBoundingClientRect();
  const artboard=keepsake.parentElement.getBoundingClientRect();
  const width=Math.min(frame.width*.94,artboard.width*.562);
  keepsake.style.setProperty('--land-width',width+'px');
  keepsake.style.setProperty('--land-top',(frame.top+frame.height*.555-artboard.top)+'px');
  resumeMotion();next('pulling');
  later(reduced.matches?90:580,showCover);
});

