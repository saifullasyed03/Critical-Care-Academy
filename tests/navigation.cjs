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
 functions:{invoke:async()=>({data:{answer:'Educational demo'},error:null})}
};
w.supabase={createClient:()=>fakeClient};
w.Audio=class{play(){return Promise.resolve()} pause(){} load(){} removeAttribute(){}};
const errorMessages=[];w.addEventListener('error',e=>errorMessages.push(String(e.error?.message||e.message)));
for(const file of ['content.js','pharmacology.js','pharmacology-extra.js','audio-reader.js','app.js']){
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
 click('#audio-pause','Unstarted audio pause button');
 click('#audio-stop','Unstarted audio stop button');
 change('#audio-rate','1.15','Adjust narration speed');
 change('#audio-mode','device','Switch audio voice modes');
 click('#nextlesson','Next lesson');
 click('#prevlesson','Previous lesson');
 click('#moduleback','Back to module overview');
 click('[data-lesson="0"]','Open lesson from module overview');
 click('#completelesson','Mark lesson complete');
 click('#savenotes','Save personal notes');
 click('[data-view="modules"]','Modules from sidebar');
 click('[data-module]','Enter a study module');
 click('[data-view="practice"]','Open practice');
 click('[data-choice="0"]','Select practice answer');
 click('#nextquestion','Next practice question');
 click('[data-view="studytools"]','Open study tools');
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
 click('[data-nbmode="lesson"]','Notebook lesson builder');
 click('[data-view="settings"]','Profile and settings');
 click('[data-view="home"]','Dashboard navigation');
 click('#resume','Resume Learning after other navigation');
 assert.ok(d.querySelector('.audio-lesson'),'Resume remains functional after navigation');
 console.log('DOM integration: PASS. Resume Learning, lesson/audio bindings, navigation, practice, all 9 simulators, sliders, pharma, notebook and profile.');
 dom.window.close();
})().catch(e=>{console.error(e.stack||e);dom.window.close();process.exitCode=1});
