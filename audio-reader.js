/* Critical Care Academy: browser-native lesson narration.
   Device voices stay on-device when the OS permits. No audio is uploaded or saved.
   Playback is subject to iOS/Safari background audio restrictions. */
(function(){
 const synth=window.speechSynthesis;
 const supported=!!(synth&&window.SpeechSynthesisUtterance);
 let state={id:'',chunks:[],index:0,playing:false,paused:false,rate:1,voice:'',token:0,error:''};
 let listeners=new Set(),current=null;
 const emit=()=>{const snapshot=getState();listeners.forEach(fn=>{try{fn(snapshot)}catch(e){console.warn(e)}})};
 const getState=()=>({
  supported,id:state.id,playing:state.playing,paused:state.paused,
  current:state.index,total:state.chunks.length,rate:state.rate,voice:state.voice,error:state.error,
  percent:state.chunks.length?Math.round(100*Math.min(state.index,state.chunks.length)/state.chunks.length):0
 });
 function voices(){
  if(!supported)return[];
  return synth.getVoices().filter(v=>v.lang?.toLowerCase().startsWith('en')).sort((a,b)=>Number(b.localService)-Number(a.localService)||a.name.localeCompare(b.name));
 }
 function splitText(input){
  const txt=String(input||'').replace(/\s+/g,' ').trim();
  if(!txt)return[];
  const sentences=txt.match(/[^.!?;]+[.!?;]+|[^.!?;]+$/g)||[txt],out=[];
  for(let part of sentences){
   part=part.trim();if(!part)continue;
   if(part.length<=210){out.push(part);continue}
   const words=part.split(/\s+/),sections=[];let section='';
   for(const word of words){
    if(section.length+word.length+1>190&&section){sections.push(section);section=word}
    else section+=(section?' ':'')+word;
   }
   if(section)sections.push(section);
   out.push(...sections);
  }
  return out;
 }
 function tokenize(sections){
  return (Array.isArray(sections)?sections:[]).flatMap(section=>splitText(section)).filter(Boolean);
 }
 function stop(){
  state.token++;if(supported)synth.cancel();
  current=null;state.playing=false;state.paused=false;state.chunks=[];state.index=0;state.id='';state.error='';emit();
 }
 function speakNext(token){
  if(!supported||token!==state.token||!state.playing||state.paused)return;
  if(state.index>=state.chunks.length){state.playing=false;state.paused=false;state.error='';emit();return}
  const u=new SpeechSynthesisUtterance(state.chunks[state.index]);
  u.lang='en-US';u.rate=state.rate;u.pitch=1;
  const voice=voices().find(v=>v.voiceURI===state.voice);
  if(voice){u.voice=voice;u.lang=voice.lang}
  current=u;
  u.onend=()=>{
   if(token!==state.token||current!==u)return;
   current=null;state.index++;emit();speakNext(token);
  };
  u.onerror=e=>{
   if(token!==state.token||current!==u)return;
   current=null;
   if(e.error==='interrupted'||e.error==='canceled')return;
   state.error='Audio playback was interrupted by your browser. Tap Restart to try again.';
   state.playing=false;state.paused=false;emit();
  };
  try{synth.speak(u)}catch(e){state.error=e.message||'Speech playback unavailable';state.playing=false;emit()}
  emit();
 }
 function start(id,sections){
  if(!supported)return false;
  const chunks=tokenize(sections);
  if(!chunks.length)return false;
  state.token++;synth.cancel();state.id=String(id);state.chunks=chunks;state.index=0;
  state.error='';state.paused=false;state.playing=true;
  speakNext(state.token);return true;
 }
 function pause(){
  if(!supported||!state.playing||state.paused)return;
  state.paused=true;
  try{synth.pause()}catch(e){state.error='Pause is unavailable on this browser'}
  emit();
 }
 function resume(){
  if(!supported||!state.paused)return;
  state.paused=false;state.playing=true;
  try{synth.resume()}catch(e){state.error='Resume failed';speakNext(state.token)}
  emit();
 }
 function restart(){
  if(!supported||!state.chunks.length)return;
  const id=state.id,chunks=[...state.chunks];
  state.token++;synth.cancel();state.id=id;state.chunks=chunks;state.index=0;
  state.playing=true;state.paused=false;state.error='';speakNext(state.token);
 }
 function configure({rate,voice}={}){
  if(typeof rate==='number'&&Number.isFinite(rate))state.rate=Math.max(.75,Math.min(1.5,rate));
  if(typeof voice==='string')state.voice=voice;
  // Changed voice/rate take effect on the next chunk; restart to apply immediately.
  emit();
 }
 function subscribe(listener){listeners.clear();listeners.add(listener);listener(getState());return ()=>listeners.delete(listener)}
 if(supported){
  synth.addEventListener?.('voiceschanged',emit);
  document.addEventListener('visibilitychange',()=>{
   if(document.visibilityState==='visible')emit();
  });
 }
 window.AudioLessonReader={supported,voices,getState,subscribe,start,pause,resume,restart,stop,configure};
})();
