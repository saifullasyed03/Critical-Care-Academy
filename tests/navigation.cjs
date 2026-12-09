/* Real DOM integration regression: reproduces navigation and event-binding failures. */
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {JSDOM,VirtualConsole}=require('jsdom');
const uncaught=[],vc=new VirtualConsole();
vc.on('jsdomError',e=>uncaught.push(String(e.message||e)));
const dom=new JSDOM('<!doctype html><html><body><div id="root"></div><div id="toast" class="hidden"></div></body></html>',{
 url:'https://saifullasyed03.github.io/Critical-Care-Academy/',
 runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc
});
const w=dom.window,d=w.document;
w.scrollTo=()=>{};
w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});
w.confirm=()=>true;w.alert=()=>{};
w.crypto.randomUUID=()=>String(Date.now());
w.CONFIG={url:'https://placeholder.supabase.co',publishableKey:'test-only'};
const fakeClient={
 auth:{
  getSession:async()=>({data:{session:{user:{id:'test-user',email:'test@example.invalid'}}},error:null}),
  onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),
  signOut:async()=>({error:null})
 },
 from:()=>({
  select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:null})})}),
  upsert:async()=>({error:null})
 }),
 functions:{invoke:async(name,payload)=>{
  if(name==='evaluate-flashcard')return {data:{verdict:'incorrect',feedback:'The response missed the critical pressure-versus-flow relationship.',explanation:'Pressure depends on cardiac output and vascular resistance. A higher pressure does not guarantee stronger perfusion.',alternativeQuestion:'What can raise arterial pressure without improving cardiac output?',misconception:'Pressure does not by itself prove adequate cardiac output.',hint:'Think about the contribution of systemic vascular resistance.'},error:null};
  if(name==='generate-lesson'&&payload?.body?.mode==='lesson')return {data:{lesson:{title:'Generated Study Lesson',summary:'Test lesson overview',body:'This example explains blood flow and vascular resistance.',diagram:null,questions:[{question:'What contributes to MAP?',options:['Only heart rate','CO and SVR','Only hemoglobin','Only sodium'],correctIndex:1,rationale:'Both flow and resistance contribute to arterial pressure.'}]}},error:null};
  if(name==='generate-lesson'&&payload?.body?.mode==='answer')return {data:{answer:'Cardiac output and vascular resistance both influence mean arterial pressure.'},error:null};
  return {data:{answer:'Educational demo'},error:null};
 }}
};
w.supabase={createClient:()=>fakeClient};
w.Audio=class{play(){return Promise.resolve()} pause(){} load(){} removeAttribute(){}};
const errorMessages=[];w.addEventListener('error',e=>errorMessages.push(String(e.error?.message||e.message)));
for(const file of ['content.js','lesson-companions.js','pharmacology.js','pharmacology-extra.js','audio-reader.js','app.js']){
 const script=d.createElement('script');script.textContent=fs.readFileSync(file,'utf8')+'\n//# sourceURL='+file;d.head.appendChild(script);
}
const tick=()=>new Promise(resolve=>setTimeout(resolve,2));
function healthy(label){
 assert.ok(!d.querySelector('.authwrap h1'),label+' should not show a fatal startup error');
 assert.ok(!d.body.textContent.includes('Academy could not display this screen'),label+' triggered render failure');
 assert.ok(!d.body.textContent.includes('Unable to start the Academy'),label+' triggered startup failure');
 assert.equal(errorMessages.length,0,label+' event exception: '+errorMessages.join('; '));
 assert.equal(uncaught.length,0,label+' uncaught DOM exceptions: '+uncaught.join('; '));
}
function click(selector,label){
 const el=d.querySelector(selector);
 assert.ok(el,label+': missing '+selector);
 el.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));
 healthy(label);
 return el;
}
function change(selector,value,label){
 const el=d.querySelector(selector);assert.ok(el,label+': missing '+selector);
 el.value=value;el.dispatchEvent(new w.Event('change',{bubbles:true}));healthy(label);
}
(async()=>{
 await tick();await tick();
 assert.ok(d.querySelector('#resume'),'Homepage Resume Learning button visible');
 healthy('initial signed-in dashboard');
 click('#resume','Resume Learning');
 assert.ok(d.querySelector('.audio-lesson'),'Resume Learning opens lesson with audio reader');
 assert.ok(d.querySelector('#audio-play'),'Audio reader has play control');
 assert.ok(d.querySelector('.analogy-highlight'),'Lesson includes a memorable analogy');
 assert.ok(d.querySelector('.beginner-example'),'Lesson includes a worked example');
 assert.ok(d.querySelector('.lesson-glossary'),'Lesson includes measurement and acronym definitions');
 assert.ok(d.querySelectorAll('.glossary-item').length>=4,'Lesson has multiple glossary terms');
 // Switching into Ask Academy and back should restore lesson, scroll position and draft notes.
 Object.defineProperty(w,'scrollY',{value:620,writable:true,configurable:true});
 w.scrollTo=(x,y)=>{w.scrollY=typeof x==='object'?(x.top||0):y};
 d.querySelector('#lessonnotes').value='My unsaved thinking about pressure and flow';
 d.querySelector('#lessonnotes').dispatchEvent(new w.Event('input',{bubbles:true}));
 click('#lessonask','Ask Academy from inside a lesson');
 assert.ok(d.querySelector('#returnreading'),'Notebook has Return to lesson action');
 assert.ok(d.querySelector('#headerreading'),'Header has Return to lesson action');
 click('#returnreading','Return to exact lesson position');
 assert.ok(d.querySelector('.audio-lesson'),'Lesson still has audio controls');
 assert.ok(d.querySelector('#lessonnotes')?.value.includes('unsaved thinking'),'Draft note preserved across tabs');
 await tick();await tick();
 assert.equal(w.scrollY,620,'Lesson returns to the same reading position');
 // Run a second round trip through regular bottom navigation.
 click('[data-view="notes"]','Switch back to Notebook');
 click('#headerreading','Return via header shortcut');
 await tick();await tick();
 assert.ok(d.querySelector('.lesson-glossary'),'Lesson still has glossary after return');

 click('#audio-pause','Unstarted audio pause button');
 click('#audio-stop','Unstarted audio stop button');
 change('#audio-rate','1.15','Adjust narration speed');
 change('#audio-mode','device','Switch audio voice modes');
 click('#nextlesson','Next lesson');
 click('#prevlesson','Previous lesson');
 click('#moduleback','Back to module overview');
 click('[data-lesson="0"]','Open lesson from module overview');
 click('#completelesson','Mark lesson complete');
 assert.ok(JSON.parse(w.localStorage.getItem('cca-test-user')).completed.length>=1,'Completing a lesson saves locally');
 click('#savenotes','Save personal notes');
 click('[data-view="modules"]','Modules from sidebar');
 click('[data-module]','Enter a study module');
 click('[data-view="practice"]','Open practice');
 click('[data-choice="0"]','Select practice answer');
 click('#nextquestion','Next practice question');
 click('[data-view="studytools"]','Open study tools');
 click('[data-studytab="cards"]','Open flashcard review');
 const answer=d.querySelector('#flashanswer');assert.ok(answer,'Flashcard answer form visible');
 answer.value='This seems related to pressure and flow';
 d.querySelector('#flashanswerform').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 await tick();await tick();
 healthy('Flashcard AI evaluation');
 assert.ok(d.querySelector('.flash-result')||d.querySelector('.error'),'Flashcard AI response rendered');
 if(d.querySelector('#flashretry'))click('#flashretry','Adaptive rephrased retry');
 click('[data-studytab="roadmap"]','Open weekly roadmap');
 const week=d.querySelector('[data-week="0"]');assert.ok(week);week.checked=true;week.dispatchEvent(new w.Event('change',{bubbles:true}));
 healthy('Save study-roadmap progress');
 assert.ok(JSON.parse(w.localStorage.getItem('cca-test-user')).roadmapDone.includes(0));
 for(const id of ['sim','visuals','cards','roadmap','analytics']){
  click('[data-studytab="'+id+'"]','Study tab '+id);
 }
 click('[data-studytab="sim"]','Return to simulators');
 for(const id of ['hemo','vent','pressor','acidbase','oxygen','fluid','renal','shock','drugs']){
  click('[data-simtype="'+id+'"]','Simulator '+id);
  const slider=d.querySelector('[data-simslider]');
  if(slider){
   const next=Math.min(Number(slider.max),Number(slider.value)+Number(slider.step||1));
   slider.value=String(next);slider.dispatchEvent(new w.Event('input',{bubbles:true}));
   healthy('Slider input in '+id);
  }
 }
 click('[data-view="pharmacology"]','Open Pharmacology');
 click('[data-pharmmode="quiz"]','Pharm recall mode');
 click('#pharmreveal','Reveal pharm rationale');
 click('#pharmnext','Next pharm question');
 click('[data-pharmmode="library"]','Back to pharm library');
 click('[data-pharmgroup]','Filter pharm category');
 click('[data-view="notes"]','Notebook');
 click('[data-nbmode="chat"]','Notebook chat');
 const chatInput=d.querySelector('#chatinput');chatInput.value='Explain the relationship between cardiac output and SVR.';
 d.querySelector('#chatform').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 await tick();await tick();
 healthy('Ask Academy mock AI response');
 assert.ok(d.querySelector('#chatthread')?.textContent.includes('Cardiac output'),'Ask Academy answer rendered');
 // Failed requests retain the question and provide a retry control.
 const lastQuestion='Explain low SVR and how it affects MAP';
 const field2=d.querySelector('#chatinput');field2.value=lastQuestion;
 const oldInvoke=fakeClient.functions.invoke;
 let failOnce=true;
 fakeClient.functions.invoke=async(name,payload)=>{
  if(name==='generate-lesson'&&payload?.body?.mode==='answer'&&failOnce){failOnce=false;return {data:null,error:{message:'Gemini is temporarily overloaded',context:{json:async()=>({error:'Gemini is temporarily overloaded'})}}}}
  return oldInvoke(name,payload);
 };
 d.querySelector('#chatform').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 await tick();await tick();
 healthy('Transient AI error handling');
 assert.ok(d.querySelector('#chatretry'),'Retry question control visible after Gemini error');
 click('#chatretry','Retry failed ICU question');
 await tick();await tick();
 healthy('Successful AI retry');
 assert.ok(d.querySelector('#chatthread')?.textContent.includes('Cardiac output'),'Retry answered original question');
 fakeClient.functions.invoke=oldInvoke;


 click('[data-nbmode="lesson"]','Notebook lesson builder');
 const lessonPrompt=d.querySelector('#aiprompt');
 assert.ok(lessonPrompt,'Lesson builder prompt is available');
 lessonPrompt.value='Teach cardiac output and afterload';
 d.querySelector('#aiform').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 await tick();await tick();
 healthy('Generate AI lesson mock');
 assert.ok(d.querySelector('#aibody'),'Editable generated lesson body visible');
 click('#aisave','Save generated lesson and quiz');
 healthy('Save generated lesson');
 const saved=JSON.parse(w.localStorage.getItem('cca-test-user'));
 assert.ok(saved.custom.some(l=>l.title==='Generated Study Lesson'),'Generated lesson persisted locally');
 assert.ok(saved.customQuestions.length>=1,'Generated questions persisted locally');

 click('[data-view="settings"]','Profile and settings');
 click('[data-view="home"]','Dashboard navigation');
 click('#resume','Resume Learning after other navigation');
 assert.ok(d.querySelector('.audio-lesson'),'Resume remains functional after navigation');

 // Exhaustively open the built-in curriculum through real navigation controls.
 click('[data-view="modules"]','Open full curriculum');
 const moduleIds=[...d.querySelectorAll('[data-module]')].map(el=>el.dataset.module);
 assert.ok(moduleIds.length>=10,'All clinical modules are available');
 let lessonsChecked=0,curatedChecked=0;
 for(const moduleId of moduleIds){
  click('[data-module="'+moduleId+'"]','Module '+moduleId);
  const lessonCount=d.querySelectorAll('[data-lesson]').length;
  for(let i=0;i<lessonCount;i++){
   click('[data-lesson="'+i+'"]','Module '+moduleId+' lesson '+i);
   assert.ok(d.querySelector('.audio-lesson'),'Each lesson has a functional audio reader UI');
   assert.ok(d.querySelector('.beginner-companion'),'Every lesson has plain-language help');
   const currentTitle=d.querySelector('.lesson h2')?.textContent||'';
   const curated=Boolean(w.eval('LESSON_COMPANIONS['+JSON.stringify(currentTitle)+']'));
   if(curated){
    assert.ok(d.querySelector('.analogy-highlight'),'Curated lesson '+currentTitle+' includes an analogy');
    assert.ok(d.querySelector('.beginner-example'),'Curated lesson '+currentTitle+' includes a worked example');
    assert.ok(d.querySelectorAll('.glossary-item').length>=1,'Curated lesson '+currentTitle+' includes definitions');
    curatedChecked++;
   }

   lessonsChecked++;
   click('#moduleback','Return from module '+moduleId+' lesson '+i);
  }
  click('[data-view="modules"]','Return to catalog after '+moduleId);
 }
 assert.ok(lessonsChecked>=17,'All lessons were visited');
 assert.equal(curatedChecked,17,'All 17 original lessons have complete teaching guides');
 // Searchable drug cards: navigate every entry and verify a visible teaching monograph.
 click('[data-view="pharmacology"]','Pharmacology full catalog');
 const drugIds=[...d.querySelectorAll('[data-pharmselect]')].map(el=>el.dataset.pharmselect);
 assert.equal(drugIds.length,65,'All 65 drugs are present');
 for(const id of drugIds){
  click('[data-pharmselect="'+id+'"]','Medication profile '+id);
  assert.ok(d.querySelector('.pharm-sections'),'Drug '+id+' includes structured mechanism and monitoring content');
 }
 console.log('DOM integration: PASS. Reading position restoration, plain-language companions, all '+lessonsChecked+' built-in lessons, all 65 drug profiles, audio event binding, nine simulators, flashcards, AI lesson builder, chat, local persistence, navigation and profile.');
 dom.window.close();
})().catch(e=>{console.error(e.stack||e);dom.window.close();process.exitCode=1});
