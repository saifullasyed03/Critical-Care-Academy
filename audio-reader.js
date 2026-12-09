/* Critical Care Academy audio lessons: expressive Gemini narrator, device voice fallback. */
(function(){
 const speech=window.speechSynthesis,deviceSupported=!!(speech&&window.SpeechSynthesisUtterance);
 const VOICES=[['Kore','Kore · calm educator'],['Puck','Puck · conversational'],['Charon','Charon · steady narrator'],['Aoede','Aoede · warm voice'],['Fenrir','Fenrir · energetic'],['Zephyr','Zephyr · bright']];
 const state={id:'',mode:'natural',segments:[],index:0,playing:false,paused:false,loading:false,rate:1,voice:'Kore',deviceVoice:'',token:0,error:'',invoke:null,ready:false};
 let current=null,audio=null,objectUrl='',listener=null;
 const getState=()=>({supported:true,deviceSupported,...state,invoke:undefined,segments:undefined,token:undefined,percent:state.segments.length?Math.round(100*state.index/state.segments.length):0,total:state.segments.length,current:state.index});
 const emit=()=>{try{listener?.(getState())}catch(e){console.warn(e)}};
 const voices=()=>deviceSupported?speech.getVoices().filter(x=>x.lang?.toLowerCase().startsWith('en')):[];
 const aiVoices=()=>VOICES;
 function segmentsFrom(parts,limit=1120){
  const input=(Array.isArray(parts)?parts:[]).map(x=>String(x||'').trim()).filter(Boolean).join('. ').replace(/\s+/g,' ');
  const sentences=input.match(/[^.!?]+[.!?]*|[^.!?]+$/g)||[input],segments=[];let buffer='';
  for(let part of sentences){
   part=part.trim();if(!part)continue;
   if(part.length>limit){
    if(buffer){segments.push(buffer);buffer=''}
    const words=part.split(' ');let section='';
    for(const word of words){if(section.length+word.length+1>limit&&section){segments.push(section);section=word}else section+=(section?' ':'')+word}
    if(section)segments.push(section);
   }else if((buffer.length+part.length+1)>limit){if(buffer)segments.push(buffer);buffer=part}
   else buffer+=(buffer?' ':'')+part;
  }
  if(buffer)segments.push(buffer);
  return segments;
 }
 function destroyAudio(){
  if(audio){audio.onended=null;audio.onerror=null;audio.pause();audio.removeAttribute('src');audio.load();audio=null}
  if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=''}
  if(deviceSupported)speech.cancel();
  current=null;
 }
 function stop(){
  state.token++;destroyAudio();state.id='';state.segments=[];state.index=0;state.playing=false;state.paused=false;state.loading=false;state.ready=false;state.error='';emit();
 }
 function decodeBase64(data){
  const raw=atob(data),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return bytes;
 }
 async function playAI(token){
  if(token!==state.token||!state.playing||state.paused)return;
  if(state.index>=state.segments.length){state.playing=false;state.loading=false;emit();return}
  state.loading=true;state.ready=false;emit();
  try{
   const result=await state.invoke({text:state.segments[state.index],voice:state.voice});
   if(token!==state.token)return;
   if(!result?.audio)throw Error('AI voice did not return audio');
   const blob=new Blob([decodeBase64(result.audio)],{type:result.mimeType||'audio/wav'});
   destroyAudio();objectUrl=URL.createObjectURL(blob);
   audio=new Audio();audio.preload='auto';audio.src=objectUrl;audio.playbackRate=state.rate;
   audio.onended=()=>{if(token!==state.token)return;destroyAudio();state.index++;state.ready=false;emit();playAI(token)};
   audio.onerror=()=>{if(token!==state.token)return;state.error='Audio playback failed. Try the device voice.';state.playing=false;state.loading=false;emit()};
   state.loading=false;state.ready=true;emit();
   if(state.paused)return;
   await audio.play();
  }catch(e){
   if(token!==state.token)return;
   state.error=/NotAllowedError|user gesture|not allowed/i.test(String(e?.name||'')+String(e?.message||''))?
    'Tap Play again to start the generated audio on this device.':(e?.message||'Natural voice is unavailable. Try device voice.');
   state.playing=false;state.loading=false;state.ready=!!audio;emit();
  }
 }
 function playNative(token){
  if(!deviceSupported||token!==state.token||!state.playing||state.paused)return;
  if(state.index>=state.segments.length){state.playing=false;emit();return}
  const u=new SpeechSynthesisUtterance(state.segments[state.index]);current=u;u.lang='en-US';u.rate=state.rate;
  const voice=voices().find(v=>v.voiceURI===state.deviceVoice);
  if(voice){u.voice=voice;u.lang=voice.lang}
  u.onend=()=>{if(token!==state.token||current!==u)return;state.index++;emit();playNative(token)};
  u.onerror=e=>{if(token!==state.token||e.error==='canceled'||e.error==='interrupted')return;state.error='Device narration interrupted';state.playing=false;emit()};
  speech.speak(u);emit();
 }
 function start(id,parts,invoke){
  const segments=segmentsFrom(parts,state.mode==='natural'?1120:190);
  if(!segments.length)return false;
  state.token++;destroyAudio();state.id=String(id);state.segments=segments;state.index=0;state.invoke=invoke||null;
  state.playing=true;state.paused=false;state.error='';state.ready=false;state.loading=false;
  if(state.mode==='natural'&&typeof state.invoke==='function')playAI(state.token);
  else if(deviceSupported)playNative(state.token);
  else{state.playing=false;state.error='Device voice is not available; select natural AI voice.';emit();return false}
  return true;
 }
 function pause(){
  if(!state.playing||state.paused)return;
  state.paused=true;
  if(state.mode==='natural'){audio?.pause()}else if(deviceSupported)speech.pause();
  emit();
 }
 function resume(){
  if(!state.paused&&!state.ready)return;
  state.paused=false;state.playing=true;state.error='';
  if(state.mode==='natural'){
   if(audio){audio.play().catch(e=>{state.playing=false;state.error='Tap Play again to allow audio.';emit()})}
   else if(!state.loading)playAI(state.token);
  }else if(deviceSupported)speech.resume();
  emit();
 }
 function restart(){if(!state.segments.length)return;const {id,segments,invoke}=state;start(id,segments,invoke)}
 function configure({rate,voice,mode,deviceVoice}={}){
  if(typeof rate==='number'&&Number.isFinite(rate))state.rate=Math.max(.75,Math.min(1.5,rate));
  if(typeof voice==='string')state.voice=voice;
  if(typeof deviceVoice==='string')state.deviceVoice=deviceVoice;
  if(mode==='natural'||mode==='device'){
   if(mode!==state.mode){stop();state.mode=mode;}
  }
  if(audio)audio.playbackRate=state.rate;
  emit();
 }
 function subscribe(fn){listener=fn;fn(getState());return ()=>{if(listener===fn)listener=null}}
 if(deviceSupported)speech.addEventListener?.('voiceschanged',emit);
 window.AudioLessonReader={supported:true,voices,aiVoices,getState,subscribe,start,pause,resume,restart,stop,configure};
})();
