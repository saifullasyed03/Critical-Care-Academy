/* Critical Care Academy — learning app. No privileged credentials in this client. */
const {createClient}=window.supabase||{};
const client=createClient?createClient(CONFIG.url,CONFIG.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
const DEFAULT=()=>({completed:[],attempts:[],custom:[],customQuestions:[],flashcardReviews:{},roadmapDone:[],notes:{},favorites:[],reviewDates:{},current:null,updated:Date.now()});
let aiSourceText='';let aiSourceName='';let aiSourceStatus='';let aiSourceBusy=false;let aiDraft=null;let aiBusy=false;let userPrompt='';let lessonInclude='';let aiError='';let notebookMode='lesson';let chatResearch=false;let conversation=[];let chatBusy=false;let chatError='';let dailyMode='fact';let dailyOffsets={fact:0,joke:0};let appearance='auto';try{appearance=localStorage.getItem('cca-appearance')||'auto'}catch(e){}let recovering=false;let user=null,workspace=DEFAULT(),view='home',selectedModule='hemo',selectedLesson=0,quiz=null,quizChoice=null,caseIndex=0,caseChoice=null,filter='all',authMode='login',saveTimer=null,dirty=false;
let readingSpot=null,readingScrollTimer=null;
function readingStoreKey(){return 'cca-reading-'+String(user?.id||'guest')}
function restoreReadingSpot(){
 try{const s=JSON.parse(sessionStorage.getItem(readingStoreKey())||'null');
 if(s&&typeof s.module==='string'&&Number.isInteger(s.index)&&s.index>=0&&Number.isFinite(s.y)){
 const module=MODULES.find(m=>m.id===s.module);
 if(module&&getAllLessons(module)[s.index])readingSpot={module:s.module,index:s.index,y:Math.max(0,s.y),draft:String(s.draft||'')};
 }}catch(e){console.warn('Reading position unavailable',e)}
}
function rememberReading(){
 if(view!=='lesson'||selectedLesson<0)return;
 readingSpot={module:selectedModule,index:selectedLesson,y:Math.max(0,window.scrollY||0),
 draft:document.getElementById('lessonnotes')?.value??readingSpot?.draft??''};
 try{sessionStorage.setItem(readingStoreKey(),JSON.stringify(readingSpot))}catch(e){}
}
function resetReadingPosition(){
 if(view==='lesson'&&selectedLesson>=0){
 readingSpot={module:selectedModule,index:selectedLesson,y:0,draft:workspace.notes?.[selectedModule+':'+selectedLesson]||''};
 try{sessionStorage.setItem(readingStoreKey(),JSON.stringify(readingSpot))}catch(e){}
 }
}
function returnToReading(){
 if(!readingSpot)return false;
 const m=MODULES.find(m=>m.id===readingSpot.module);
 if(!m||!getAllLessons(m)[readingSpot.index])return false;
 selectedModule=readingSpot.module;selectedLesson=readingSpot.index;
 goto('lesson',true);return true;
}
window.addEventListener('scroll',()=>{
 if(view!=='lesson'||selectedLesson<0)return;
 clearTimeout(readingScrollTimer);readingScrollTimer=setTimeout(rememberReading,120);
},{passive:true});
const $=id=>document.getElementById(id);
/* Shared click binding: also used by audio controls outside bindPage(). */
function on(id,fn){const el=$(id);if(el)el.addEventListener('click',fn)}const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const L=(id)=>MODULES.find(m=>m.id===id);const key=(mid,i)=>`${mid}:${i}`;
const getAllLessons=m=>[...m.lessons,...workspace.custom.filter(x=>x.module===m.id).map(x=>({title:x.title,summary:x.summary||'',body:[['Study material',x.body]],diagram:x.diagram||null,pearl:x.generated?'AI-generated lesson: verify medical statements against current references.':'Personal study notes.',customId:x.id}))];
const bank=()=>[...QUESTIONS.map((q,i)=>({id:i,q})),...(workspace.customQuestions||[]).map(x=>({id:x.id,q:[x.module,x.question,x.options,x.correctIndex,x.rationale]}))];
const getQuestion=id=>bank().find(x=>String(x.id)===String(id))?.q||QUESTIONS[0];
const normalizeQuestionId=id=>/^[0-9]+$/.test(String(id))?Number(id):String(id);
const renderLearningDiagram=d=>{
 if(!d||!Array.isArray(d.labels))return '';
 const kinds=['flow','hemo','shock','vent','pharm'];
 const type=kinds.includes(d.type)?d.type:'flow';
 const existing=type==='hemo'||type==='vent'||type==='shock'?diagram(type):'';
 const icons=['◉','➜','◎','✓'];
 return `<div class="learning-figure" role="group" aria-label="${esc(d.title||'Concept illustration')}">
 <div class="qlabel">ILLUSTRATED CONCEPT</div><h3>${esc(d.title||'How the mechanism works')}</h3>
 ${existing}<div class="concept-flow">${d.labels.slice(0,4).map((label,i)=>`<div class="concept-step"><div class="concept-symbol">${icons[i]}</div><div><small>STEP ${i+1}</small><strong>${esc(label)}</strong></div></div>`).join('')}</div>
 <p class="tiny muted">${esc(d.caption||'Simplified teaching diagram; not a patient tracing or anatomical image.')}</p></div>`;
};
function formatLessonBody(text){
 const headings=new Set(['Core concept','Mechanism and physiology','Physiology and mechanism','Interpretation and assessment','Bedside application','Worked scenario','Pitfalls and misconceptions','Key takeaways','References to verify','Clinical reasoning and interventions','Bedside assessment','When to escalate','Common misconceptions']);
 const lines=String(text||'').split(/\r?\n/);
 let output='',paragraph=[];
 const flush=()=>{if(paragraph.length){output+='<p class="lesson-text-block">'+esc(paragraph.join(' '))+'</p>';paragraph=[]}};
 for(const raw of lines){
  const line=raw.trim();
  if(!line){flush();continue}
  if(headings.has(line.replace(/:$/,''))){flush();output+='<h3 class="subhead">'+esc(line.replace(/:$/,''))+'</h3>';continue}
  paragraph.push(line);
 }
 flush();return output;
}
const icon=ic=>`<span aria-hidden="true">${esc(ic)}</span>`;
const progress=m=>{const l=getAllLessons(m),n=l.filter((_,i)=>workspace.completed.includes(key(m.id,i))).length;return Math.round(100*n/Math.max(1,l.length))};
const stats=m=>{const qs=bank().filter(x=>x.q[0]===m.id),att=workspace.attempts.filter(x=>qs.some(y=>String(y.id)===String(x.q)));return {total:att.length,correct:att.filter(a=>a.correct).length,unique:new Set(att.map(x=>x.q)).size}};
const due=q=>{let h=workspace.attempts.filter(x=>String(x.q)===String(q));if(!h.length)return 6;const last=h[h.length-1];const days=(Date.now()-last.ts)/86400000;let recent=h.slice(-3).filter(x=>x.correct).length;return (!last.correct?8:recent===3?0:2)+Math.min(7,days/2)-Math.min(2,h.length*.15)};
const weak=()=>MODULES.map(m=>({m,...stats(m)})).filter(x=>x.total>0).sort((a,b)=>(a.correct/a.total)-(b.correct/b.total));
const recommended=()=>{const weaklist=weak();if(weaklist.length && weaklist[0].correct/weaklist[0].total<.75)return weaklist[0].m;return MODULES.find(m=>progress(m)<100)||MODULES[0]};

const DAILY_FACTS=[
 'A normal MAP alone does not prove adequate oxygen delivery to tissues: cardiac output and hemoglobin matter too.',
 'Cardiac output equals heart rate multiplied by stroke volume. Consider both components when assessing low perfusion.',
 'A low mixed venous oxygen saturation can reflect increased extraction, reduced delivery, or a combination.',
 'Plateau pressure during passive inspiration helps estimate the nonresistive pressure of the respiratory system.',
 'A passive leg raise can be a reversible fluid-responsiveness test when paired with a real-time flow measurement.',
 'Vasopressin primarily acts at vascular V1 receptors; it does not depend on alpha-adrenergic stimulation.',
 'Lactate elevation can reflect adrenergic stimulation or reduced clearance, not only tissue hypoxia.',
 'PEEP can recruit alveoli but may also affect right ventricular loading conditions and venous return.',
 'An arterial pressure waveform can be distorted by underdamping or overdamping; inspect the tracing, not just the number.',
 'Fluid responsiveness and fluid tolerance are different clinical questions.',
 'Pulse oximetry estimates oxygen saturation; it does not directly measure cardiac output or oxygen delivery.',
 'Shock can involve impaired pump function, loss of vascular tone, loss of circulating volume, or obstruction.',
 'A high SvO₂ can occur with impaired tissue extraction; it does not invariably indicate adequate perfusion.',
 'When evaluating cardiogenic shock, perfusion trends matter as much as achieving a pressure target.'
];
const DAILY_JOKES=[
 'Why was the ECG popular? It always had a good rhythm.',
 'The arterial line made a strong argument. It was under a lot of pressure.',
 'Why was the ventilator a thoughtful friend? It gave everyone room to breathe.',
 'The heart joined a band. It brought the beat.',
 'Why did the nurse check the arterial waveform? To make sure the story had a good line.',
 'The blood pressure cuff asked for a promotion. It felt ready for higher pressure.',
 'What do a good joke and good perfusion have in common? Timing and delivery.',
 'The pulse oximeter had a bright idea. It was feeling well saturated.',
 'Why was the heart so reliable? It always showed up with a pulse.',
 'The vasopressor walked into the ICU. Everyone felt a little more supported.',
 'Why did the lung like stand-up comedy? It needed a good exhale.',
 'The cardiac monitor said it was feeling upbeat today.',
 'Why did the pharmacist measure every punchline? Humor can be dose-dependent.',
 'The IV pump wanted a break. It had been going with the flow.'
];
function getDailyIndex(){const d=new Date();const localMidnight=new Date(d.getFullYear(),d.getMonth(),d.getDate());const yearStart=new Date(d.getFullYear(),0,1);return Math.floor((localMidnight-yearStart)/86400000)}
function dailyCard(){
 const items=dailyMode==='fact'?DAILY_FACTS:DAILY_JOKES;
 const n=(getDailyIndex()+(dailyOffsets[dailyMode]||0))%items.length;
 return `<section class="daily-card panel" aria-label="Daily ICU fact or joke">
 <div class="daily-heading"><div><div class="eyebrow">YOUR DAILY ICU BREAK</div><h2>${dailyMode==='fact'?'🧠 Fact of the day':'☺ ICU joke of the day'}</h2></div>
 <div class="daily-controls"><div class="daily-toggle" role="group" aria-label="Daily card type"><button data-daily="fact" class="${dailyMode==='fact'?'active':''}">Fact</button><button data-daily="joke" class="${dailyMode==='joke'?'active':''}">Joke</button></div><button type="button" class="daily-refresh" id="dailyrefresh" aria-label="Show another ${dailyMode}" title="Show another ${dailyMode}">↻ <span>Another</span></button></div></div>
 <p aria-live="polite">${esc(items[n])}</p><small class="muted">A new pick each day, or tap Another for a different one. Facts are for education, not clinical orders.</small></section>`;
}
function setAppearance(mode){appearance=['auto','light','dark'].includes(mode)?mode:'auto';document.documentElement.dataset.theme=appearance;try{localStorage.setItem('cca-appearance',appearance)}catch(e){}}
function resolvedIsDark(){return appearance==='dark'||(appearance==='auto'&&window.matchMedia?.('(prefers-color-scheme: dark)').matches)}
function localId(){return 'cca-'+user?.id}function notify(message){let el=$('toast');el.textContent=message;el.classList.remove('hidden');clearTimeout(notify.timer);notify.timer=setTimeout(()=>el.classList.add('hidden'),3300)}
function mutate(){workspace.updated=Date.now();dirty=true;try{localStorage.setItem(localId(),JSON.stringify(workspace))}catch(e){}clearTimeout(saveTimer);saveTimer=setTimeout(()=>save(),750)}
async function save(){if(!client||!user||!dirty)return;dirty=false;const payload=JSON.parse(JSON.stringify(workspace));try{const {error}=await client.from('learning_workspaces').upsert({user_id:user.id,data:payload,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(error)throw error;$('sync').textContent='☁ Synced'}catch(e){dirty=true;$('sync').textContent='⚠ Offline changes saved on this device';console.error(e)}}
async function load(){let local=null;try{local=JSON.parse(localStorage.getItem(localId())||'null')}catch(e){}const {data,error}=await client.from('learning_workspaces').select('data').eq('user_id',user.id).maybeSingle();if(error){workspace={...DEFAULT(),...(local||{})};notify('Cloud sync unavailable. Local progress is available.');console.error(error)}else{const remote=data?.data||null;workspace={...DEFAULT(),...((local&&(!remote||local.updated>remote.updated))?local:(remote||local||{}))};if(local&&(!remote||local.updated>remote.updated)){dirty=true;await save()}}restoreReadingSpot();render()}
function goto(v,restorePosition=false){
 if(view==='lesson'&&selectedLesson>=0&&v!=='lesson'){
  rememberReading();
  window.AudioLessonReader?.pause();
 }
 const restore=v==='lesson'&&restorePosition&&readingSpot?.module===selectedModule&&readingSpot.index===selectedLesson;
 const y=restore?readingSpot.y:0;
 view=v;quizChoice=null;caseChoice=null;render();
 if(v==='lesson'&&selectedLesson>=0&&!restore)resetReadingPosition();
 window.scrollTo({top:y,behavior:'instant'});
 if(restore)requestAnimationFrame(()=>window.scrollTo(0,y));
}
function titleFor(v){return ({home:'Your dashboard',modules:'Learning modules',lesson:'Lesson',practice:'Adaptive practice',review:'Review center',cases:'Clinical simulations',notes:'My learning notebook',studytools:'Study tools',pharmacology:'Drug library',settings:'My profile'})[v]||'Critical Care Academy'}
function shell(){
 const nav=[['home','⌂','Dashboard'],['modules','▤','Modules'],['practice','◎','Practice'],['cases','◈','Cases'],['review','↻','Review'],['notes','✎','Notebook'],['studytools','▣','Tools'],['pharmacology','✚','Drugs'],['settings','◯','Profile']];
 $('root').innerHTML=`<div class="app"><aside class="side"><div class="brand"><span class="brandmark brandmark-logo"><img src="./icon.svg?v=9" alt="" width="48" height="48" loading="eager"/></span><div><b>Critical Care</b><small>ACADEMY · CCIP 2027</small></div></div><nav>${nav.map(([id,ic,t])=>`<button class="navbtn ${view===id||view==='lesson'&&id==='modules'?'active':''}" data-view="${id}"><span>${ic}</span>${t}</button>`).join('')}</nav><div class="sidefoot"><div>${esc(user?.email||'')}</div><div class="tiny" id="sync">☁ Connected</div><button id="logout">Sign out</button></div></aside><main class="content"><header class="top"><div><div class="eyebrow">SICU / CVICU · CCIP 2027</div><h1>${esc(titleFor(view))}</h1></div><div class="topright">${readingSpot&&view!=='lesson'?'<button class="btn secondary sm return-reading-header" id="headerreading">↩ My lesson</button>':''}<button class="themequick" id="refreshquick" aria-label="Check for Academy updates" title="Check for updates">↻</button><span class="academy-version" title="Current installed app version">v${esc(String(window.CCA_VERSION||"unknown"))}</span><button class="themequick" id="themequick" aria-label="Toggle light and dark appearance" title="Switch appearance">${resolvedIsDark()?'☀':'☾'}</button><button class="btn secondary sm" data-view="practice">Quick quiz ↗</button></div></header><div id="page"></div></main><nav class="mobilebar">${nav.filter(([id])=>['home','modules','practice','studytools','pharmacology','settings'].includes(id)).map(([id,ic,t])=>`<button class="${view===id||view==='lesson'&&id==='modules'?'active':''}" data-view="${id}"><b>${ic}</b>${id==='home'?'Home':id==='studytools'?'Tools':id==='pharmacology'?'Drugs':t}</button>`).join('')}</nav></div>`;
 document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>goto(b.dataset.view)));
 $('refreshquick').addEventListener('click',()=>window.CCAUpdateChecker?.check?window.CCAUpdateChecker.check():location.reload());
 $('themequick').addEventListener('click',()=>{setAppearance(resolvedIsDark()?'light':'dark');render()});
 $('logout').addEventListener('click',async()=>{await save();await client.auth.signOut();user=null;workspace=DEFAULT();render()});
}
function render(){
 try{
  if(!user){renderAuth();return}
  shell();const page=$('page');
  const screen=({home:home,modules:modulesView,lesson:lessonView,practice:practiceView,review:reviewView,cases:casesView,notes:notesView,studytools:studyToolsView,pharmacology:pharmacologyView,settings:settingsView})[view]||home;
  page.innerHTML=screen();bindPage();
 }catch(err){
  console.error('Academy display error',err);
  const root=$('root');
  if(root)root.innerHTML='<main class="authwrap"><div class="authcard"><h1>Academy could not display this screen</h1><p>Nothing has been deleted. Refresh to reload the latest files.</p><p class="tiny muted">Error: '+esc(err?.message||'Unknown display error')+'</p><button class="btn" id="force-refresh">Reload Academy</button><p class="tiny muted">If the issue persists, send this error message for troubleshooting.</p></div></main>';
  if($('force-refresh'))$('force-refresh').onclick=()=>location.reload();
 }
}
function home(){
 const total=MODULES.reduce((sum,m)=>sum+getAllLessons(m).length,0);
 const completed=workspace.completed.length,attempted=workspace.attempts.length,correct=workspace.attempts.filter(x=>x.correct).length;
 const accuracy=attempted?Math.round(correct/attempted*100):null;
 const r=recommended(),scores=weak(),started=MODULES.filter(m=>progress(m)>0).length;
 const recent=workspace.custom.slice(-3).reverse();
 return `<div class="midnight-home">
 <section class="midnight-welcome">
  <div class="welcome-copy"><span class="welcome-overline">✦ YOUR PERSONAL CRITICAL CARE LEARNING SPACE</span>
   <h2>Master the science.<br><em>Trust your clinical reasoning.</em></h2>
   <p>Build from fundamental physiology to advanced bedside decisions across SICU and CVICU.</p>
   <div class="welcome-links"><button class="btn" id="resume">Resume learning <span>→</span></button><button class="btn ghost" data-view="modules">Explore modules</button></div>
  </div>
  <div class="welcome-monitor" aria-hidden="true">
   <div class="monitor-top"><span class="monitor-lights"><i></i><i></i><i></i></span><span>ICU LEARNING / LIVE</span></div>
   <svg class="monitor-wave" viewBox="0 0 390 155" preserveAspectRatio="none"><defs><pattern id="monitor-grid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M 26 0 L 0 0 0 26" fill="none" stroke="#1d6c79" stroke-width=".5" opacity=".5"/></pattern></defs><rect width="390" height="155" fill="url(#monitor-grid)"/><path d="M0 92 H45 l9 -10 10 20 12 -58 13 99 10 -56 10 5 H156 l8 -8 11 15 10 -54 14 90 10 -45 h47 l10 -8 9 15 11 -50 14 88 9 -40 H390" fill="none" stroke="#4af3dc" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
   <div class="monitor-bottom"><div><small>FOCUS</small><b>Hemodynamics</b></div><span class="monitor-chip">SICU / CVICU</span></div>
  </div>
 </section>
 ${dailyCard()}
 <section class="midnight-actions" aria-label="Quick actions">
  <button class="midnight-action action-ask" data-notebook-mode="chat"><span class="action-symbol">☏</span><span><b>Ask Academy</b><small>Questions, clarifications and clinical reasoning</small></span><span class="action-arrow">↗</span></button>
  <button class="midnight-action action-build" data-notebook-mode="lesson"><span class="action-symbol">✧</span><span><b>Build a Lesson</b><small>Illustrated lessons, deeper dives and quizzes</small></span><span class="action-arrow">↗</span></button>
 </section>
 <section class="midnight-metrics" aria-label="Your study progress">
  <div class="metric-card"><span class="metric-icon">▤</span><span class="metric-copy"><small>Lessons completed</small><strong>${completed}<span> / ${total}</span></strong></span></div>
  <div class="metric-card"><span class="metric-icon">◎</span><span class="metric-copy"><small>Practice accuracy</small><strong>${accuracy===null?'—':accuracy+'%'}</strong></span></div>
  <div class="metric-card"><span class="metric-icon">◈</span><span class="metric-copy"><small>Modules started</small><strong>${started}<span> / ${MODULES.length}</span></strong></span></div>
  <div class="metric-card"><span class="metric-icon">✎</span><span class="metric-copy"><small>Custom lessons</small><strong>${workspace.custom.length}</strong></span></div>
 </section>
 <div class="midnight-main-grid">
  <section class="midnight-card-panel pathway-panel">
    <div class="midnight-panel-title"><div><span class="eyebrow">YOUR LEARNING JOURNEY</span><h2>Learning pathway</h2></div><button class="iconlink" data-view="modules">View all →</button></div>
    <div class="pathway-list">${MODULES.slice(0,5).map(m=>`<button class="pathway-item" data-module="${m.id}"><span class="pathway-icon">${esc(m.icon)}</span><span class="pathway-text"><strong>${esc(m.title)}</strong><small>${getAllLessons(m).length} lessons · ${progress(m)}% complete</small><span class="meter"><span class="fill" style="width:${progress(m)}%"></span></span></span><span class="pathway-chevron">›</span></button>`).join('')}</div>
  </section>
  <div class="midnight-right">
   <section class="midnight-card-panel next-panel"><div class="midnight-panel-title"><div><span class="eyebrow">PERSONALIZED STUDY</span><h2>What to work on next</h2></div><span class="tag">Adaptive</span></div>
    <div class="recommended-feature"><div class="recommended-icon">${esc(r.icon)}</div><div><h3>${esc(r.title)}</h3><p>${esc(r.focus)}</p><small>${scores.length&&scores[0].correct/scores[0].total<.75?'Prioritized from missed questions':'Based on your curriculum progress'}</small></div></div>
    <button class="btn" id="recs">Continue studying →</button>
   </section>
   <section class="midnight-card-panel quick-practice"><div class="midnight-panel-title"><div><span class="eyebrow">BEDSIDE THINKING</span><h2>Practice & simulations</h2></div></div><p>Test your understanding with adaptive questions and clinical scenarios.</p><div class="quick-practice-actions"><button class="btn" data-view="practice">Start practice →</button><button class="btn secondary" id="casego">Clinical case →</button><button class="btn secondary" data-view="studytools">ICU simulators →</button></div></section>
  </div>
 </div>
 ${recent.length?`<section class="midnight-card-panel recent-panel"><div class="midnight-panel-title"><h2>Recently created lessons</h2><button class="iconlink" data-view="notes">Open notebook →</button></div><div class="recent-links">${recent.map(x=>`<div class="recent-item"><span>✧</span><div><b>${esc(x.title)}</b><small>${esc(L(x.module)?.title||'Personal learning')}</small></div></div>`).join('')}</div></section>`:''}
 <p class="quiet" style="margin:22px 0">Educational preparation only. Verify clinical decisions against up-to-date references, your preceptor and hospital protocols.</p>
 </div>`;
}
function modulesView(){return `<p class="muted">Choose a subject to study. Each module includes detailed core lessons, explanations, bedside pearls, and quizzes. Add your CCIP notes in the Notebook.</p><div class="filters">${['all','Core','SICU','CVICU'].map(f=>`<button class="filter ${filter===f?'active':''}" data-filter="${f}">${f==='all'?'All modules':f}</button>`).join('')}</div><div class="modulegrid">${MODULES.filter(m=>filter==='all'||m.level===filter).map((m,i)=>`<article class="modulecard"><div class="meta"><span class="modicon">${m.icon}</span><span class="tag ${progress(m)===0?'warn':''}">${progress(m)===100?'Complete':progress(m)+'% done'}</span></div><h3>${esc(m.title)}</h3><p>${esc(m.focus)}</p><div class="meta"><small class="muted">${getAllLessons(m).length} lessons · ${bank().filter(x=>x.q[0]===m.id).length} questions</small><button class="btn sm secondary" data-module="${m.id}">Open →</button></div><div class="meter"><div class="fill" style="width:${progress(m)}%"></div></div></article>`).join('')}</div>`}
function moduleOverview(m){const lessons=getAllLessons(m);return `<button class="iconlink" data-view="modules">← All modules</button><div class="section"><h2>${m.icon} ${esc(m.title)}</h2><span class="tag">${progress(m)}% complete</span></div><p class="muted">${esc(m.focus)}</p><div class="panel"><div class="qlabel">LESSON PATH</div><div class="lessonlist" style="margin-top:12px">${lessons.map((l,i)=>`<button class="lessonitem" data-lesson="${i}"><span class="modicon">${workspace.completed.includes(key(m.id,i))?'✓':i+1}</span><div style="flex:1"><b>${esc(l.title)}</b><div class="muted tiny">${esc(l.summary)}</div></div><span>→</span></button>`).join('')}</div></div><div style="margin-top:15px"><button class="btn secondary" data-practice="${m.id}">Practice this module →</button></div>`}
function diagram(type){if(type==='hemo')return `<div class="diagram"><div class="tiny muted" style="text-align:center">Simplified circulation · direction of blood flow</div><svg viewBox="0 0 600 225" role="img" aria-label="Blood flows from body to right ventricle, through lungs to left ventricle and back to body"><rect x="8" y="70" width="115" height="76" rx="17" fill="#e5f4f1" stroke="#168b82"/><text x="65" y="104" text-anchor="middle" font-weight="bold" fill="#17635d">BODY</text><text x="65" y="120" text-anchor="middle" font-size="12" fill="#17635d">venous return</text><rect x="166" y="70" width="108" height="76" rx="17" fill="#e0efff" stroke="#4a87c8"/><text x="220" y="101" text-anchor="middle" font-weight="bold" fill="#1a578e">RIGHT</text><text x="220" y="118" text-anchor="middle" font-size="12" fill="#1a578e">ventricle</text><rect x="319" y="70" width="108" height="76" rx="17" fill="#eff7ff" stroke="#4a87c8"/><text x="373" y="108" text-anchor="middle" font-weight="bold" fill="#1a578e">LUNGS</text><rect x="470" y="70" width="122" height="76" rx="17" fill="#ffe9e5" stroke="#c96758"/><text x="531" y="101" text-anchor="middle" font-weight="bold" fill="#a33f35">LEFT</text><text x="531" y="118" text-anchor="middle" font-size="12" fill="#a33f35">ventricle</text><g stroke="#6f8b8e" stroke-width="3" fill="none"><path d="M123 108 H166 M274 108 H319 M427 108 H470"/><path d="M158 103 L166 108 L158 113 M311 103 L319 108 L311 113 M462 103 L470 108 L462 113"/></g><path d="M531 70 V28 H65 V70" fill="none" stroke="#b96a61" stroke-width="3" stroke-dasharray="5 4"/><text x="300" y="20" font-size="12" text-anchor="middle" fill="#97534b">Systemic circulation → SVR / afterload</text><text x="298" y="178" font-size="12" text-anchor="middle" fill="#5b7378">Right ventricle works against pulmonary vascular resistance</text><text x="298" y="203" font-size="12" text-anchor="middle" fill="#5b7378">CO = heart rate × stroke volume</text></svg></div>`;if(type==='vent')return `<div class="diagram"><div class="tiny muted" style="text-align:center">Schematic ventilator pressure–time waveform during inspiratory hold</div><svg viewBox="0 0 600 220" role="img" aria-label="Peak inspiratory pressure exceeds plateau; plateau is measured with a passive inspiratory hold"><path d="M50 15 V180 H570" fill="none" stroke="#72898f" stroke-width="2"/><path d="M50 150 H110 L158 40 H236 V94 H360 V150 H560" fill="none" stroke="#148f86" stroke-width="4" stroke-linejoin="round"/><path d="M50 150 H570" stroke="#bbbbbb" stroke-dasharray="4 5"/><path d="M158 40 V15 M275 94 V75" stroke="#6a8d91" stroke-dasharray="3 3"/><text x="162" y="14" fill="#216a65" font-size="15">Peak</text><text x="276" y="70" fill="#216a65" font-size="15">Plateau</text><text x="420" y="144" fill="#647b83" font-size="13">PEEP</text><text x="295" y="203" fill="#647b83" font-size="13">Time →</text></svg></div>`;if(type==='shock')return `<div class="diagram"><svg viewBox="0 0 600 150" role="img" aria-label="Four shock mechanisms"><g font-family="sans-serif" text-anchor="middle"><rect x="5" y="16" width="136" height="112" rx="15" fill="#edf6ff" stroke="#7ea4c7"/><rect x="156" y="16" width="136" height="112" rx="15" fill="#f5ecff" stroke="#a38ebf"/><rect x="307" y="16" width="136" height="112" rx="15" fill="#fff5e7" stroke="#c99b62"/><rect x="458" y="16" width="136" height="112" rx="15" fill="#ebf8f3" stroke="#82b7a8"/><text x="73" y="47" font-size="15" fill="#35536d">HYPOVOLEMIC</text><text x="224" y="47" font-size="15" fill="#5e4676">CARDIOGENIC</text><text x="375" y="47" font-size="15" fill="#825f36">OBSTRUCTIVE</text><text x="526" y="47" font-size="15" fill="#336a5a">DISTRIBUTIVE</text><text x="73" y="77" font-size="12" fill="#35536d">Volume ↓</text><text x="224" y="77" font-size="12" fill="#5e4676">Pump ↓</text><text x="375" y="77" font-size="12" fill="#825f36">Flow blocked</text><text x="526" y="77" font-size="12" fill="#336a5a">Vascular tone ↓</text><text x="73" y="97" font-size="11" fill="#35536d">Loss / bleeding</text><text x="224" y="97" font-size="11" fill="#5e4676">Low forward flow</text><text x="375" y="97" font-size="11" fill="#825f36">Tamponade / PE</text><text x="526" y="97" font-size="11" fill="#336a5a">Sepsis / vasoplegia</text></g></svg></div>`;return ''}
function lessonNarrationParts(lesson){
 if(!lesson)return[];
 const guide=typeof LESSON_COMPANIONS!=='undefined'?LESSON_COMPANIONS[lesson.title]:null;
 const parts=[lesson.title,lesson.summary||''];
 if(guide)parts.push('In plain English.',guide.plain,'An analogy.',guide.analogy,'A worked example.',guide.example,'What this means in the ICU.',guide.bedside);
 for(const section of lesson.body||[]){
  if(!Array.isArray(section))continue;
  parts.push(section[0]+'.',String(section[1]||''));
 }
 if(lesson.pearl)parts.push('Clinical pearl.',lesson.pearl);
 if(lesson.trap)parts.push('Common misconception.',lesson.trap);
 return parts.filter(x=>String(x).trim().length);
}
function lessonAudioPanel(module,lesson){
 const reader=window.AudioLessonReader;
 if(!reader)return `<section class="panel audio-lesson"><h3>Audio reader unavailable</h3><p class="tiny muted">Refresh to load the lesson narration feature.</p></section>`;
 const id=module.id+':'+selectedLesson,state=reader.getState(),current=state.id===id;
 const natural=state.mode==='natural';
 const voiceOptions=(natural?reader.aiVoices().map(([name,label])=>({value:name,label})):reader.voices().map(v=>({value:v.voiceURI,label:v.name+' ('+v.lang+')'})));
 const selectedVoice=natural?state.voice:state.deviceVoice;
 const choices=voiceOptions.map(v=>`<option value="${esc(v.value)}" ${selectedVoice===v.value?'selected':''}>${esc(v.label)}</option>`).join('');
 const status=!current?'Ready for narration':state.loading?'Generating natural audio…':state.paused?'Paused':state.playing?'Reading aloud':state.ready?'Ready to play audio':state.current>=state.total&&state.total?'Finished':'Ready to read';
 return `<section class="panel audio-lesson" aria-label="Lesson narration"><div class="meta"><div><div class="eyebrow">LISTEN & LEARN</div><h3>🎧 Natural audio lessons</h3></div><span class="tag">${natural?'AI narrator':'Device voice'}</span></div>
 <p class="muted tiny">Listen to this lesson as an audiobook. Natural AI voices use expressive narration and are generated in short segments; device voice is available for offline use.</p>
 <div class="audio-settings">
 <label for="audio-mode">Narration quality<select id="audio-mode" class="field"><option value="natural" ${natural?'selected':''}>Natural AI narrator · recommended</option><option value="device" ${!natural?'selected':''}>Device voice · offline fallback</option></select></label>
 <label for="audio-voice">Voice<select id="audio-voice" class="field">${!natural?'<option value="">Default device voice</option>':''}${choices}</select></label>
 <label for="audio-rate">Playback speed<select id="audio-rate" class="field">${[0.75,0.9,1,1.15,1.3,1.5].map(rate=>`<option value="${rate}" ${state.rate===rate?'selected':''}>${rate}×</option>`).join('')}</select></label></div>
 <div class="audio-actions"><button class="btn" type="button" id="audio-play" ${current&&state.playing&&!state.paused?'disabled':''}>${state.loading?'Preparing…':current&&(state.paused||state.ready&&!state.playing)?'▶ Continue':'▶ Listen to lesson'}</button>
 <button class="btn secondary" id="audio-pause" ${!current||!state.playing||state.paused?'disabled':''}>Ⅱ Pause</button>
 <button class="btn secondary" id="audio-restart" ${!current?'disabled':''}>↺ Restart</button>
 <button class="btn secondary" id="audio-stop" ${!current?'disabled':''}>■ Stop</button></div>
 <div class="audio-progress"><div class="meta"><span class="tiny muted" id="audio-status" aria-live="polite">${esc(status)}</span><span class="tiny muted" id="audio-percent">${current?state.percent:0}%</span></div>
 <div class="meter" role="progressbar" aria-label="Narration progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${current?state.percent:0}" id="audio-meter"><div class="fill" id="audio-meter-fill" style="width:${current?state.percent:0}%"></div></div></div>
 <div id="audio-error" class="tiny muted" role="status">${esc(state.error||'')}</div>
 <p class="tiny muted">Natural AI narration uses your Academy's Gemini integration and may incur usage charges or hit quota limits. Audio is generated from lesson text, not patient records. iOS playback and background behavior depend on Safari.</p></section>`;
}

function lessonCompanion(lesson){
 const guide=typeof LESSON_COMPANIONS!=='undefined'?LESSON_COMPANIONS[lesson.title]:null;
 if(!guide)return '<div class="beginner-companion"><div class="eyebrow">START HERE</div><h3>Start with the big picture</h3><p>'+esc(lesson.summary||'Review the topic and identify its clinical relevance.')+'</p><p class="tiny muted">For additional examples, ask Academy to explain this lesson using a real-world analogy and a numerical example.</p></div>';
 const terms=guide.terms.map(term=>({term,info:MEDICAL_GLOSSARY[term]})).filter(x=>x.info);
 const blocks=terms.map(x=>'<details class="glossary-item"><summary><b>'+esc(x.term)+'</b><span>'+esc(x.info[0])+'</span></summary><p>'+esc(x.info[1])+(x.info[2]?'<small>Units: '+esc(x.info[2])+'</small>':'')+'</p></details>').join('');
 return '<section class="beginner-companion" aria-label="Beginner explanation for '+esc(lesson.title)+'">'+
 '<div class="eyebrow">START HERE · FIRST PRINCIPLES</div><h3>The idea in plain English</h3><p>'+esc(guide.plain)+'</p>'+
 '<div class="analogy-highlight"><div class="eyebrow">🧠 MAKE IT STICK</div><h4>A way to picture it</h4><p>'+esc(guide.analogy)+'</p></div>'+
 '<div class="beginner-example"><h4>🧮 Work through an example</h4><p>'+esc(guide.example)+'</p></div>'+
 '<div class="beginner-bedside"><h4>🩺 Connect it to the ICU</h4><p>'+esc(guide.bedside)+'</p></div>'+
 '<details class="lesson-glossary" open><summary>📖 Abbreviations and measurements ('+terms.length+')</summary><p class="tiny muted">Tap any term to learn what it means, what it measures, and its units.</p><div class="glossary-grid">'+blocks+'</div></details>'+
 '<p class="tiny muted">Analogies are learning aids, not complete physiology models or bedside instructions. Continue into the advanced discussion below.</p></section>';
}
function lessonView(){const m=L(selectedModule),list=getAllLessons(m);if(selectedLesson<0)return moduleOverview(m);const l=list[selectedLesson]||list[0];return `<div class="lesson"><div class="lesson-actions"><button class="btn secondary sm" id="lessonask">💬 Ask Academy about this lesson</button></div><button class="iconlink" id="moduleback">← ${esc(m.title)}</button><div class="section"><div><div class="eyebrow">MODULE ${MODULES.indexOf(m)+1} · LESSON ${selectedLesson+1} OF ${list.length}</div><h2 style="font-size:29px;margin:5px 0">${esc(l.title)}</h2></div><span class="tag">${workspace.completed.includes(key(m.id,selectedLesson))?'✓ Completed':'In progress'}</span></div><p class="muted">${esc(l.summary)}</p>${lessonCompanion(l)}${lessonAudioPanel(m,l)}${l.diagram?renderLearningDiagram(l.diagram):selectedLesson===0?diagram(m.id):''}${l.body.map(([h,p])=>l.customId&&h==='Study material'?formatLessonBody(p):`<h3 class="subhead">${esc(h)}</h3><p>${esc(p)}</p>`).join('')}${l.pearl?`<div class="callout"><b>💡 Clinical pearl</b><div>${esc(l.pearl)}</div></div>`:''}${l.trap?`<div class="callout warn"><b>⚠ Common misconception</b><div>${esc(l.trap)}</div></div>`:''}<div class="panel"><div class="meta"><b>Personal study notes</b><small class="muted">Saved to your workspace</small></div><textarea class="field fieldarea" id="lessonnotes" placeholder="What did your instructor emphasize? What do you want to revisit?" style="margin-top:10px">${esc(readingSpot?.module===m.id&&readingSpot.index===selectedLesson?readingSpot.draft:workspace.notes[key(m.id,selectedLesson)]||'')}</textarea><button id="savenotes" class="btn secondary sm" style="margin-top:9px">Save notes</button></div><div class="lessonnav"><button class="btn secondary" id="prevlesson" ${selectedLesson===0?'disabled':''}>← Previous</button><button class="btn" id="completelesson">${workspace.completed.includes(key(m.id,selectedLesson))?'Completed ✓':'Mark complete ✓'}</button><button class="btn secondary" id="nextlesson" ${selectedLesson===list.length-1?'disabled':''}>Next →</button></div><p class="quiet">Education only, not a substitute for current guidelines, preceptor instruction, or institutional policy.</p></div>`}
function pickQuestion(moduleId){const pool=bank().filter(x=>!moduleId||x.q[0]===moduleId).sort((a,b)=>due(b.id)-due(a.id));return pool[0]?.id??0}
function startQuiz(mid=null){quiz={mid,index:pickQuestion(mid)};quizChoice=null;goto('practice')}
function practiceView(){
 if(!quiz)quiz={mid:null,index:pickQuestion(null)};
 const q=getQuestion(quiz.index),history=workspace.attempts;
 return `<div class="layout-full"><div class="panel"><div class="meta"><div class="qlabel">${esc(L(q[0])?.title||'Critical Care')} · ${quiz.mid?'Focused review':'Adaptive question'}</div><span class="tag">${history.filter(a=>a.correct).length}/${history.length} correct</span></div><h2 style="font-size:24px;line-height:1.35;margin:18px 0">${esc(q[1])}</h2><div>${q[2].map((choice,i)=>`<button class="qchoice ${quizChoice!==null?(i===q[3]?'correct':i===quizChoice?'wrong':''):''}" data-choice="${i}" ${quizChoice!==null?'disabled':''}><span class="qbadge">${'ABCD'[i]}</span>${esc(choice)}</button>`).join('')}</div>${quizChoice!==null?`<div class="callout ${quizChoice===q[3]?'':'warn'}"><b>${quizChoice===q[3]?'✓ Correct!':'✕ Not quite — learn from this'}</b><p>${esc(q[4])}</p><p class="tiny muted">Correct answer: ${esc(q[2][q[3]])}</p></div><div class="row"><button class="btn" id="nextquestion">Next question →</button><button class="btn secondary" id="studythis">Study ${esc(L(q[0])?.title||'this module')}</button></div>`:''}</div><div class="panel" style="margin-top:17px"><b>Adaptive practice</b><p class="muted tiny">Generated questions join your regular practice bank. Missed questions are prioritized; completed answers sync with your progress. Check AI-created rationales before relying on them.</p><div class="filters"><button class="filter ${!quiz.mid?'active':''}" data-scope="">All topics</button>${MODULES.map(m=>`<button class="filter ${quiz.mid===m.id?'active':''}" data-scope="${m.id}">${esc(m.title)}</button>`).join('')}</div></div></div>`;
}
function reviewView(){
 const attempted=workspace.attempts, dueQ=bank().map(({q,id})=>({q,id,score:due(id)})).filter(x=>attempted.some(a=>String(a.q)===String(x.id)&&!a.correct)).sort((a,b)=>b.score-a.score).slice(0,8),ws=weak();
 return `<div class="cards"><div class="panel stat"><small>Questions attempted</small><strong>${attempted.length}</strong></div><div class="panel stat"><small>Correct answers</small><strong>${attempted.filter(x=>x.correct).length}</strong></div><div class="panel stat"><small>Review priorities</small><strong>${dueQ.length}</strong></div></div>
 <div class="grid2"><div><div class="section"><h2>Your weak spots</h2></div><div class="stack">${ws.length?ws.map(x=>`<div class="panel"><div class="meta"><b>${esc(x.m.title)}</b><span class="tag ${x.correct/x.total<.7?'warn':''}">${Math.round(x.correct/x.total*100)}% accuracy</span></div><p class="muted tiny">${x.correct} correct / ${x.total} attempts</p><button class="btn secondary sm" data-practice="${x.m.id}">Practice →</button></div>`).join(''):'<div class="panel empty">Your knowledge map starts after your first quiz.</div>'}</div></div><div><div class="section"><h2>Missed concepts</h2></div><div class="stack">${dueQ.length?dueQ.map(x=>`<div class="panel"><div class="qlabel">${esc(L(x.q[0])?.title||'Critical Care')}</div><b>${esc(x.q[1])}</b><p class="muted tiny">${esc(x.q[4])}</p><button class="btn secondary sm" data-retry="${esc(x.id)}">Retry →</button></div>`).join(''):'<div class="panel empty">No missed questions yet. Start practicing to personalize your review.</div>'}</div></div></div>`;
}
function casesView(){const c=CASES[caseIndex];return `<div class="layout-full"><p class="muted">Work through simulated ICU clinical reasoning. These are educational simplifications, not standing treatment orders.</p><div class="filters">${CASES.map((x,i)=>`<button class="filter ${caseIndex===i?'active':''}" data-case="${i}">Case ${i+1}: ${esc(x.title)}</button>`).join('')}</div><div class="panel"><div class="qlabel">CLINICAL SIMULATION · ${esc(L(c.module).title)}</div><h2>${esc(c.title)}</h2><div class="callout">${esc(c.intro)}</div><h3>What is the most appropriate next approach?</h3>${c.choices.map((a,i)=>`<button class="qchoice ${caseChoice!==null?(c.answer===i?'correct':caseChoice===i?'wrong':''):''}" data-casechoice="${i}" ${caseChoice!==null?'disabled':''}><span class="qbadge">${'ABC'[i]}</span>${esc(a)}</button>`).join('')}${caseChoice!==null?`<div class="callout ${caseChoice===c.answer?'':'warn'}"><b>${caseChoice===c.answer?'Good clinical reasoning':'Review the mechanism'}</b><p>${esc(c.rationale)}</p></div><button class="btn secondary" id="nextcase">Next case →</button>`:''}</div></div>`}
function notesView(){
const questionCount=Array.isArray(aiDraft?.questions)?aiDraft.questions.length:0;
return `<div class="layout-full academy-notebook">
${readingSpot?'<div class="reading-return"><div><b>📖 Lesson bookmarked</b><span>'+esc(getAllLessons(L(readingSpot.module)||MODULES[0])[readingSpot.index]?.title||'Your previous lesson')+'</span></div><button type="button" class="btn sm" id="returnreading">Return to my lesson →</button></div>':''}
<p class="muted">Ask a question without saving, or build an illustrated lesson with practice questions that become part of your academy. No patient-identifying details or restricted hospital materials.</p>
<div class="notebook-tabs" role="group" aria-label="Notebook mode">
<button class="${notebookMode==='chat'?'active':''}" data-nbmode="chat" aria-pressed="${notebookMode==='chat'}">💬 Ask a question</button>
<button class="${notebookMode==='lesson'?'active':''}" data-nbmode="lesson" aria-pressed="${notebookMode==='lesson'}">✦ Build a lesson</button>
</div>
${notebookMode==='chat'?`
<div class="panel chat-panel">
 <div class="meta"><h2 style="margin:0">Ask Academy</h2><span class="tag">Conversation mode</span></div>
 <p class="tiny muted">Ask follow-up questions normally. Chat is temporary and does not create a lesson or add practice questions.</p>
 <div class="chat-thread" id="chatthread" aria-live="polite">
 ${conversation.length?conversation.map(t=>`<div class="chat-line ${t.role==='user'?'mine':'theirs'}"><span class="chat-speaker">${t.role==='user'?'YOU':'ACADEMY'}</span><div class="chat-text">${esc(t.text)}</div>${Array.isArray(t.sources)&&t.sources.length?'<div class="source-links"><b>Sources to verify</b>'+t.sources.filter(x=>/^https:\/\//.test(x.url)).map(x=>'<a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title||'Read source')+' ↗</a>').join('')+'</div>':''}</div>`).join(''):'<div class="empty">Try: “Why does dobutamine sometimes decrease MAP?” or “Explain this in simpler terms.”</div>'}
 ${chatBusy?'<div class="chat-line theirs"><span class="chat-speaker">ACADEMY</span><div class="chat-text">Thinking through your question…</div></div>':''}
 </div>
 <form id="chatform" class="chat-form">
 <label for="chatinput">Ask your ICU question</label>
 <textarea id="chatinput" class="field fieldarea" rows="3" maxlength="1200" minlength="5" required placeholder="Ask a question or a follow-up…"></textarea>
 <label class="evidence-option"><input type="checkbox" id="evidencecheck" ${chatResearch?"checked":""}/> Search current evidence and include source links (may use extra API quota)</label><div class="row"><button class="btn" id="chatask" ${chatBusy?'disabled':''} type="submit">Send question →</button><button class="btn secondary" id="chatclear" type="button" ${chatBusy?'disabled':''}>Clear conversation</button></div>
 </form>
 ${chatError?`<div class="error" role="alert">${esc(chatError)}<div style="margin-top:9px"><button class="btn secondary sm" type="button" id="chatretry">Retry last question ↻</button></div></div>`:''}
 <p class="tiny muted">Answers are AI-generated educational explanations. Conversation history stays only in this app session, not in your saved Notebook.</p>
</div>
`: `
<div class="panel ai-panel">
 <div class="meta"><h2 style="margin:0">Create an illustrated lesson</h2><span class="tag">AI lesson builder</span></div>
 <p class="muted tiny">Example: “Teach me Swan-Ganz waveforms, their physiology, common artifacts and interpretation in shock.”</p>
 <form id="aiform">
  <div class="formrow"><label for="aiprompt">What do you want to learn?</label><textarea class="field fieldarea" id="aiprompt" maxlength="1200" minlength="5" required placeholder="Describe the concept you want to master…">${esc(userPrompt)}</textarea></div>
  <div class="formrow"><label for="aimodule">Module</label><select class="field" id="aimodule">${MODULES.map(m=>`<option value="${m.id}" ${aiDraft?.module===m.id?'selected':''}>${esc(m.title)}</option>`).join('')}</select></div>
  <div class="material-upload panel" style="margin:12px 0">
    <b>📷 Turn a photo or document into a lesson</b><p class="tiny muted">Snap a photo of handwritten notes, or choose a PDF, Word file, or PowerPoint. Review transcription before building a lesson.</p>
    <div class="row"><label class="capture-label btn secondary sm" for="studycamera">📸 Take photo</label><input type="file" id="studycamera" accept="image/*" capture="environment" style="display:none"/><span class="muted tiny">Or select a file below</span></div><input type="file" id="studyfile" class="field" accept="image/*,application/pdf,.docx,.pptx,.txt" />
    <p class="tiny muted" id="sourcestatus" aria-live="polite">${esc(aiSourceStatus||'Remove patient-identifying information before uploading.')}</p>
    ${aiSourceText?'<div class="source-preview"><label for="sourcetext"><b>Extracted notes from '+esc(aiSourceName)+'</b> — edit anything misread</label><textarea id="sourcetext" class="field fieldarea" rows="9" maxlength="14000">'+esc(aiSourceText)+'</textarea><button class="btn secondary sm" type="button" id="clearsource">Remove source</button></div>':''}
   </div><div class="formrow"><label for="aiinclude">Specific topics to include (optional)</label><textarea class="field fieldarea" id="aiinclude" maxlength="1400" rows="3" placeholder="E.g., CVP waves, effects of PEEP, and cardiogenic shock examples…">${esc(lessonInclude)}</textarea></div><div class="notice">Every lesson builds from beginner foundations to advanced ICU reasoning.</div>
  <button class="btn" id="aigenerate" type="submit" ${aiBusy?'disabled':''}>${aiBusy?'Generating…':'✦ Generate lesson + quiz + illustration'}</button>
  <div class="tiny muted" id="aistatus" aria-live="polite" style="margin-top:12px">${aiBusy?'Generating study materials…':'Generated content is a draft for you to review before saving.'}</div>
 </form>
 ${aiDraft?`
 <div class="hr"></div><div class="meta"><div class="qlabel">UNSAVED DRAFT</div><button class="btn sm ghost" id="aidiscard" type="button" ${aiBusy?"disabled":""}>Discard draft</button></div>
 <div class="formrow"><label for="aititle">Title</label><input class="field" id="aititle" maxlength="130" value="${esc(aiDraft.title)}"/></div>
 <div class="formrow"><label for="aisummary">Summary</label><input class="field" id="aisummary" maxlength="250" value="${esc(aiDraft.summary)}"/></div>
 ${renderLearningDiagram(aiDraft.diagram)}
 <div class="formrow"><label for="aibody">Full lesson — editable</label><textarea class="field fieldarea generated-lesson" id="aibody" maxlength="30000">${esc(aiDraft.body)}</textarea></div>
 <div class="panel revision-panel"><h3>Refine this lesson</h3><p class="muted tiny">Tell Academy what to change. It will update your unsaved draft.</p><form id="aireviseform"><label for="airevision">What should I add or change?</label><textarea class="field fieldarea" id="airevision" maxlength="1400" minlength="5" required rows="3" placeholder="Add more pressure waveform examples, explain from first principles, include a worked scenario…"></textarea><button class="btn secondary" id="airevise" type="submit" ${aiBusy?"disabled":""}>✦ Revise draft</button></form></div><div class="section"><h2>Practice questions (${questionCount})</h2><span class="tag">Adaptive review after saving</span></div>
 ${questionCount?aiDraft.questions.map((q,i)=>`<div class="generated-question"><b>${i+1}. ${esc(q.question)}</b><div class="tiny">${q.options.map((opt,j)=>`<div class="${j===q.correctIndex?'right-choice':''}">${'ABCD'[j]}. ${esc(opt)} ${j===q.correctIndex?'✓':''}</div>`).join('')}</div><p class="tiny muted">${esc(q.rationale)}</p></div>`).join(''):'<p class="muted">No valid quiz questions were returned this time. Try regenerating the lesson.</p>'}
 <p class="tiny muted">These are AI-created schematic illustrations and questions, not verified anatomical imagery or medical examination items. Verify before clinical use.</p>
 <div class="row"><button class="btn secondary" type="button" id="aimore" ${aiBusy?"disabled":""}>+ Generate 10 more questions</button></div><div class="row"><button class="btn" type="button" id="aisave" ${!questionCount||aiBusy?"disabled":""}>Save lesson + ${questionCount} questions →</button><button class="btn ghost" type="button" id="aidiscardbottom" ${aiBusy?"disabled":""}>Do not save · Discard</button></div>
 `:''}
</div>
`}
<div class="section"><h2>Your personal lesson library</h2></div>
<div class="grid2">
<div class="panel"><h3 style="margin-top:0">Add your own notes</h3><form id="addlesson"><div class="formrow"><label>Module</label><select class="field" name="module">${MODULES.map(m=>`<option value="${m.id}">${esc(m.title)}</option>`).join('')}</select></div><div class="formrow"><label>Lesson title</label><input class="field" name="title" placeholder="E.g. CVP waveform interpretation" required maxlength="130"/></div><div class="formrow"><label>Brief summary</label><input class="field" name="summary" maxlength="250" placeholder="What this covers"/></div><div class="formrow"><label>Your teaching notes</label><textarea class="field fieldarea" name="body" required maxlength="30000"></textarea></div><button type="submit" class="btn secondary">Save personal notes →</button></form></div>
<div><div class="section" style="margin-top:0"><h3>Saved lessons</h3><span class="tag">${workspace.custom.length}</span></div><div class="stack">${workspace.custom.length?workspace.custom.map(x=>`<div class="panel"><b>${esc(x.title)}</b><div class="tiny muted">${esc(L(x.module)?.title||'Other')} · ${(workspace.customQuestions||[]).filter(q=>q.sourceLessonId===x.id).length} quiz questions</div><div class="row" style="margin-top:12px"><button class="btn sm secondary" data-customopen="${esc(x.id)}">Read →</button><button class="btn sm ghost" data-deletecustom="${esc(x.id)}">Delete</button></div></div>`).join(''):'<div class="panel empty">Your saved lessons appear here and in their modules.</div>'}</div></div>
</div></div>`;
}

let drugChoice='norepinephrine';let studyTab='sim',simType='hemo',cardRevealed=false,cardPosition=0,flashModule='',flashCardId='',flashPrompt='',flashAnswer='',flashFeedback=null,flashBusy=false,flashError='';
const simValues={drugIntensity:45,hr:80,sv:70,svr:950,cvp:6,peep:8,vt:420,compliance:45,resistance:8,alpha:50,beta:50,preload:50,hco3:24,paco2:40,hb:12,sao2:97,pao2:90,oxygenCO:5,vo2:250,filling:55,stiffness:45,weight:75,urine:50,effluent:25,pump:75,vascular:70,volume:70};
const ROADMAP=[
 ['Orientation & safety','ICU environment, assessments, escalation and handoff','sicu'],
 ['Hemodynamic foundations','MAP, cardiac output, preload and afterload','hemo'],
 ['Shock phenotypes','Distributive, cardiogenic, obstructive and hypovolemic shock','shock'],
 ['Vasoactive medications','Adrenergic receptors and pressor/inotrope physiology','pharm'],
 ['Mechanical ventilation basics','Volumes, pressures, modes and alarm safety','vent'],
 ['Ventilator interpretation','Compliance, resistance, ABGs and waveforms','vent'],
 ['Cardiac rhythm recognition','Telemetry interpretation and unstable rhythms','cardiac'],
 ['Acute coronary and cardiac surgery','Perfusion challenges and perioperative care','cardiac'],
 ['Neurologic critical care','Neuro checks, perfusion and deterioration','neuro'],
 ['Renal, electrolytes and acid-base','AKI, fluid balance and ABG integration','renal'],
 ['Sepsis and multisystem care','Bundles, organ dysfunction and reassessment','shock'],
 ['Complex patient synthesis','Mixed shock, cardiopulmonary interactions and priorities','hemo'],
 ['Consolidation & readiness','Review weaknesses, scenarios and practice questions','hemo']
];
function flashDeck(){
 const qa=bank().map(x=>({id:'q-'+x.id,front:x.q[1],back:x.q[2][x.q[3]]+'\n\n'+x.q[4],module:x.q[0],origin:'Practice question'}));
 const cards=[],seen=new Set(qa.map(x=>x.front.toLowerCase()));
 const cleanText=x=>String(x||'').replace(/\s+/g,' ').trim();
 const add=(id,module,front,back,origin)=>{
   const answer=cleanText(back),prompt=cleanText(front),signature=prompt.toLowerCase();
   if(answer.length<20||prompt.length<12||seen.has(signature))return;
   seen.add(signature);cards.push({id,module,front:prompt,back:answer.slice(0,650),origin});
 };
 const stable=x=>{let h=2166136261;for(const char of x){h^=char.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0).toString(36)};
 for(const m of MODULES){
   for(const lesson of getAllLessons(m)){
     const base=m.id+'|'+lesson.title;
     if(lesson.pearl)add('pearl-'+stable(base+'|pearl'),m.id,'What is the key clinical pearl from '+lesson.title+'?',lesson.pearl,'Lesson pearl');
     if(lesson.trap)add('trap-'+stable(base+'|trap'),m.id,'What common clinical error should you avoid in '+lesson.title+'?',lesson.trap,'Common pitfall');
     const sections=Array.isArray(lesson.body)?lesson.body:[];
     sections.slice(0,4).forEach(([heading,body],i)=>{
       if(cleanText(body).length<35)return;
       const front='Explain '+heading.toLowerCase()+' in the context of '+lesson.title+'.';
       add('lesson-'+stable(base+'|'+heading+'|'+i),m.id,front,body,'Lesson explanation');
     });
   }
 }
 return [...qa,...cards];
}
function dueFlashcards(){
 const reviews=workspace.flashcardReviews||{},now=Date.now();
 return flashDeck().filter(c=>!reviews[c.id]||reviews[c.id].due<=now);
}
function plotWave(labels,values,max=100){
 const n=Math.max(1,values.length-1),points=values.map((v,i)=>''+(15+i*470/n)+','+(135-Math.min(max,Math.max(0,v))/max*115)).join(' ');
 return '<svg class="sim-wave" viewBox="0 0 500 158" role="img" aria-label="'+esc(labels)+' trend"><path d="M15 20 V136 H484" fill="none" stroke="currentColor" opacity=".2"/><polyline points="'+points+'" stroke="#2be4dc" stroke-width="4" stroke-linejoin="round" fill="none"/><text x="17" y="153" font-size="10" fill="currentColor">'+esc(labels)+'</text></svg>';
}
function simSlider(id,title,minimum,maximum,step,unit){
 return '<label class="sim-control"><span><b>'+esc(title)+'</b><strong>'+simValues[id]+' '+unit+'</strong></span><input data-simslider="'+id+'" type="range" min="'+minimum+'" max="'+maximum+'" step="'+step+'" value="'+simValues[id]+'"/></label>';
}
const DRUG_PROFILES={
 norepinephrine:{name:'Norepinephrine',className:'Predominantly alpha-1 agonist; some beta-1 action',hr:2,sv:12,svr:52,mechanism:'Alpha-1 stimulation constricts vascular smooth muscle, increasing resistance and arterial pressure. Beta-1 activity can support contractility, while baroreceptor-mediated slowing may offset direct chronotropic effects.',limits:'Heart rate may increase, remain stable or fall from reflex bradycardia. Increased afterload can reduce stroke volume in impaired ventricles.'},
 epinephrine:{name:'Epinephrine',className:'Alpha-1, beta-1 and beta-2 agonist',hr:24,sv:31,svr:26,mechanism:'Beta-1 stimulation increases contractility and chronotropy. Alpha-1 stimulation raises vascular tone, while beta-2 vasodilation can oppose alpha effects at some exposure levels.',limits:'Blood pressure and SVR effects can be nonlinear and exposure dependent. Tachyarrhythmias and elevated lactate can complicate interpretation.'},
 vasopressin:{name:'Vasopressin',className:'V1-mediated vasoconstrictor; non-catecholamine',hr:-5,sv:-3,svr:42,mechanism:'V1 receptors on vascular smooth muscle activate a signaling pathway that raises intracellular calcium and vascular tone without direct alpha-1 or beta-1 adrenergic stimulation.',limits:'Heart rate is often unchanged or may fall. Hemodynamic response depends on baseline vasodilation and vasopressin sensitivity; the display is not a titration guide.'},
 phenylephrine:{name:'Phenylephrine',className:'Selective alpha-1 agonist',hr:-13,sv:-12,svr:57,mechanism:'Predominant alpha-1 vasoconstriction increases afterload, tending to raise MAP. A baroreceptor reflex may slow HR, and cardiac output can decline if afterload rises or HR falls.',limits:'A higher blood pressure does not necessarily mean higher forward flow; reflex bradycardia varies among patients.'},
 dobutamine:{name:'Dobutamine',className:'Predominantly beta-1 inotrope with beta-2 vasodilation',hr:16,sv:38,svr:-22,mechanism:'Beta-1 stimulation can increase myocardial contractility and cardiac output. Beta-2 effects can lower systemic vascular resistance, so MAP may decline despite increased flow.',limits:'Response depends on beta-receptor sensitivity, rhythm, preload and ventricular function. It is not a pressor substitute in profound vasodilation.'},
 milrinone:{name:'Milrinone',className:'PDE-3 inhibitor and inodilator',hr:5,sv:37,svr:-29,mechanism:'Inhibiting phosphodiesterase-3 increases intracellular cAMP, supporting contractility and promoting vascular relaxation independent of direct beta-receptor binding.',limits:'Vasodilation may worsen hypotension. Renal clearance and arrhythmia risk matter clinically; these are not modeled here.'},
 dopamine:{name:'Dopamine',className:'Dose-dependent dopaminergic, beta-1 and alpha-1 effects',hr:26,sv:25,svr:24,mechanism:'Dopamine has changing effects across exposure: dopaminergic activity, increased beta-1 stimulation, then greater alpha-1 vasoconstriction at higher exposure. Tachycardia can be prominent.',limits:'The conceptual intensity slider does NOT correspond to actual dopamine doses or receptor crossover thresholds; tachyarrhythmia risk is important.'}
};
function medicationSimulator(){
 const d=DRUG_PROFILES[drugChoice]||DRUG_PROFILES.norepinephrine,scale=simValues.drugIntensity/100;
 const change=scale*(0.4+0.6*scale),hr=Math.max(35,simValues.hr*(1+d.hr*change/100));
 const sv=Math.max(15,simValues.sv*(1+d.sv*change/100)),svr=Math.max(100,simValues.svr*(1+d.svr*change/100));
 const co=hr*sv/1000,map=simValues.cvp+co*svr/80,baselineCO=simValues.hr*simValues.sv/1000,baselineMAP=simValues.cvp+baselineCO*simValues.svr/80;
 const monograph=PHARM_LIBRARY.find(p=>p.id===drugChoice);
 const compare=(title,base,next,units,limit,dec=0)=>{
  const delta=next-base,percent=Math.min(100,Math.max(1,Math.abs(next)/limit*100)),baselinePct=Math.min(100,Math.max(1,Math.abs(base)/limit*100));
  const direction=Math.abs(delta)<.1?'≈':delta>0?'↑':'↓';
  return '<div class="drug-comparison"><div class="drug-monitor-head"><b>'+esc(title)+'</b><span>'+direction+' '+(delta>=0?'+':'')+delta.toFixed(dec)+' '+esc(units)+'</span></div>'+
   '<div class="drug-monitor-track"><label>BEFORE</label><div class="drug-meter"><i style="width:'+baselinePct+'%"></i></div><strong>'+base.toFixed(dec)+'</strong></div>'+
   '<div class="drug-monitor-track after"><label>MODEL</label><div class="drug-meter"><i style="width:'+percent+'%"></i></div><strong>'+next.toFixed(dec)+'</strong></div></div>';
 };
 return `<div class="drug-sim"><div class="sim-layout"><div class="panel"><h3>Choose a vasoactive medication</h3>
 <label class="formrow" for="drugselect">Medication<select class="field" id="drugselect">${Object.entries(DRUG_PROFILES).map(([id,p])=>`<option value="${id}" ${drugChoice===id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label>
 ${simSlider('drugIntensity','Illustrative drug-effect intensity',0,100,5,'%')}
 <p class="tiny muted"><b>No clinical dosing:</b> the intensity scale is arbitrary and has no conversion to mcg/kg/min, units/min or predicted patient response.</p>
 <h3>Patient starting physiology</h3>
 ${simSlider('hr','Baseline heart rate',45,150,5,'bpm')}
 ${simSlider('sv','Baseline stroke volume',25,130,5,'mL')}
 ${simSlider('svr','Baseline SVR',400,1800,50,'dyn·s/cm⁵')}
 ${simSlider('cvp','Baseline CVP',0,20,1,'mmHg')}
 <button class="btn secondary sm" id="resetmed">Reset medication model</button></div>
 <div class="panel"><div class="eyebrow">${esc(d.className)}</div><h3>Illustrative change in vital signs</h3>
 <p class="tiny muted">Paired baseline versus modeled values. The bars visualize an arbitrary mathematical response, not real-time patient monitoring.</p>
 <div class="drug-monitor">${compare('Heart rate',simValues.hr,hr,'bpm',180)}${compare('Cardiac output',baselineCO,co,'L/min',12,2)}${compare('Systemic vascular resistance',simValues.svr,svr,'dyn·s/cm⁵',2100)}${compare('Estimated MAP',baselineMAP,map,'mmHg',160)}</div>
 ${plotWave('Relative modeled MAP as effect intensity rises',Array.from({length:11},(_,i)=>{const x=i/10,eff=x*(.4+.6*x);const h=simValues.hr*(1+d.hr*eff/100),st=simValues.sv*(1+d.sv*eff/100),v=simValues.svr*(1+d.svr*eff/100);return simValues.cvp+(h*st/1000)*v/80}),180)}
 <section class="drug-use-explainer"><h3>When this drug might be considered</h3><p>${esc(monograph?.practice||'Use depends on shock physiology, clinical indication and the current treatment plan.')}</p>
 <h4>Labeled use (representative formulation)</h4><p>${esc(monograph?.approved||'Check the exact product label.')}</p>
 <h4>Adverse effects to watch for</h4><p>${esc(monograph?.adverse||'Review current drug references.')}</p>
 <p class="tiny muted">Potentially off-label uses are covered in the separate Drug Library tab. This tool is not a prescribing algorithm.</p><button class="btn secondary sm" data-drugreference="${esc(drugChoice)}">Study ${esc(d.name)} in Drug Library →</button></section>
 <div class="callout"><b>Mechanism of action</b><p>${esc(d.mechanism)}</p></div><div class="callout warn"><b>Why real patients may behave differently</b><p>${esc(d.limits)}</p></div>
 <p class="tiny muted">The computed outputs are hypothetical directional illustrations, NOT drug dose-response curves, clinical vital-sign predictions or recommendations. Positive HR/SV model effects can overstate CO when reflexes, tachycardia or impaired filling limit forward flow.</p>
 <p class="tiny muted">Background reading: <a href="https://www.jacc.org/doi/full/10.1016/j.jacc.2025.02.018" target="_blank" rel="noopener noreferrer">2025 ACC Cardiogenic Shock Expert Consensus</a>. Confirm medication-specific details with current references and local protocols.</p></div></div></div>`;
}
function simDeepDive(){
 const info={
 hemo:['Why MAP can mislead','This model uses cardiac output = heart rate × stroke volume and MAP ≈ CVP + (CO × SVR)/80. Raising SVR increases calculated pressure at fixed flow; lowering stroke volume can reduce output even with a normal cuff reading.','In true shock, contractility, vasomotor tone, venous return, rhythm, afterload and organ oxygen delivery interact. HR × SV is not independent of preload or resistance.','Compare cold extremities, capillary refill, mentation, urine output, lactate trend and invasive pressures rather than interpreting MAP in isolation.'],
 vent:['Why airway pressures separate','Driving pressure approximates tidal volume divided by respiratory-system compliance during a passive breath. Plateau reflects the elastic load after inspiratory flow stops. Peak includes elastic plus resistive pressure during flow.','Higher PEEP shifts baseline pressure. Lower compliance raises plateau and driving pressure; higher airway resistance mainly raises the peak-to-plateau gap at fixed inspiratory flow.','Check actual waveforms, patient effort, inspiratory flow and measurement technique. A ventilator pressure alone cannot distinguish lung from chest-wall mechanics.'],
 pressor:['How receptors affect circulation','Vascular alpha-like activity acts mainly on resistance and MAP; beta-like cardiac activity can increase contractility and HR. Added filling may increase SV only while the ventricle remains responsive.','The modeled receptor strengths are fictional indices, not medication doses. Physiologic feedback, reflex bradycardia, beta-blockers, arrhythmia and pump reserve can change observed direction.','Distinguish pressure response from perfusion response. A rising MAP with worsening CO may not represent better systemic oxygen delivery.'],
 acidbase:['Connecting lungs and kidneys','The Henderson–Hasselbalch relationship links pH to bicarbonate divided by dissolved CO₂. Holding HCO₃⁻ constant, raising PaCO₂ reduces the ratio and causes a lower calculated pH.','The lungs alter carbon dioxide over minutes, whereas kidneys change net acid excretion and bicarbonate over a longer period. Compensation and mixed disorders cannot be diagnosed from pH alone.','Interpret the complete ABG with electrolytes, clinical history, expected compensation and trends.'],
 oxygen:['Oxygen content versus saturation','Arterial oxygen content depends mostly on hemoglobin-bound oxygen; dissolved oxygen contributes a much smaller part. Oxygen delivery depends on that content multiplied by cardiac output.','A normal SpO₂ does not guarantee sufficient DO₂ when hemoglobin or flow is low. Tissue extraction and regional delivery can fail despite acceptable global values.','Consider Hb, cardiac output, perfusion, clinical trends and oxygen consumption. This model excludes regional heterogeneity and transport limitations.'],
 fluid:['Why fluid response becomes smaller','The Frank–Starling relationship describes ventricular filling and subsequent stroke-volume response. The steep portion permits meaningful flow gains; the flat portion gives little additional flow despite more filling.','The curve is a conceptual model. Fluid responsiveness does not imply fluid tolerance or benefit from fluid administration. Congestion, RV dysfunction and ventricular compliance matter.','Use appropriate dynamic assessment interpreted in context, such as passive leg raising paired with a real-time stroke-volume measure; do not equate CVP with responsiveness.'],
 renal:['From absolute urine to indexed urine','Urine output per kilogram divides measured hourly volume by patient mass. This permits interpretation across different body sizes but should be assessed over the appropriate clinical time window.','CRRT prescription based on effluent rate differs from delivered solute clearance. Filter downtime, predilution, anticoagulation and solute characteristics influence actual therapy.','Interpret urine output trends with creatinine, fluid status, perfusion and a clinician-directed plan; this is not an AKI diagnosis or dialysis order.'],
 shock:['Different mechanisms, similar MAP','Mean pressure reflects both blood flow and vascular resistance. Lower pump performance decreases modeled CO; low tone decreases pressure; lower volume reduces forward filling in this simplified system.','Mixed shock can combine vasodilation, pump failure, obstructive physiology or hypovolemia. A pressure target alone cannot distinguish these mechanisms.','Link the examination and perfusion trajectory with bedside echocardiography and appropriate hemodynamic monitoring, rather than treating all hypotension alike.'],
 drugs:['Compare medications through their primary pathways','Vasoconstrictors primarily affect vascular tone, inotropes alter cardiac performance, and inodilators can increase flow while decreasing systemic resistance. Several agents affect more than one pathway.','The effects depend on baseline shock type, dose, reflexes and receptor sensitivity. The displayed curves intentionally have no conversion to real dosing or actual post-treatment vital signs.','Focus on what receptor or enzyme the drug affects, which vital signs may change and what compensatory effects may oppose the primary action.']
 };
 const x=info[simType]||info.hemo;
 return `<section class="sim-explain"><div class="eyebrow">DEEPER PHYSIOLOGY</div><h3>${esc(x[0])}</h3><div class="sim-explain-grid"><div><h4>What changes and why</h4><p>${esc(x[1])}</p></div><div><h4>What the model leaves out</h4><p>${esc(x[2])}</p></div><div><h4>Bedside interpretation</h4><p>${esc(x[3])}</p></div></div></section>`;
}
function simulatorContent(){
 if(simType==='drugs')return medicationSimulator();
 if(simType==='hemo'){
 const co=simValues.hr*simValues.sv/1000,ci=co/1.8,map=simValues.cvp+co*simValues.svr/80;
 return `<div class="sim-layout"><div class="panel"><h3>Change your inputs</h3><p class="muted tiny">Explore mathematical relationships, not a patient-specific prediction.</p>${simSlider('hr','Heart rate',40,150,5,'bpm')}${simSlider('sv','Stroke volume',25,130,5,'mL')}${simSlider('svr','Systemic vascular resistance',400,1800,50,'dyn·s/cm⁵')}${simSlider('cvp','Central venous pressure',0,20,1,'mmHg')}</div>
 <div class="panel"><h3>Model outputs</h3><div class="sim-metrics"><div><small>Cardiac output</small><strong>${co.toFixed(2)} L/min</strong></div><div><small>Cardiac index*</small><strong>${ci.toFixed(2)} L/min/m²</strong></div><div><small>Estimated MAP</small><strong>${map.toFixed(0)} mmHg</strong></div></div>${plotWave('Stroke volume → cardiac output, fixed HR',Array.from({length:9},(_,i)=>simValues.hr*(30+i*12.5)/1000),15)}<p class="tiny muted">*Illustrative assumed BSA 1.8 m². MAP ≈ CVP + (CO × SVR) ÷ 80 in conventional units.</p><div class="callout"><b>Think critically</b><p>Holding other factors constant, increasing SVR raises modeled MAP without increasing cardiac output. An acceptable pressure alone cannot establish adequate tissue perfusion.</p></div></div></div>`;
 }
 if(simType==='vent'){
 const drive=simValues.vt/simValues.compliance,plateau=simValues.peep+drive,peak=plateau+simValues.resistance*.4;
 return `<div class="sim-layout"><div class="panel"><h3>Change your inputs</h3>${simSlider('vt','Tidal volume',250,650,10,'mL')}${simSlider('peep','PEEP',0,20,1,'cmH₂O')}${simSlider('compliance','Respiratory system compliance',20,90,5,'mL/cmH₂O')}${simSlider('resistance','Simplified resistive load',0,30,2,'units')}</div>
 <div class="panel"><h3>Simplified passive breath</h3><div class="sim-metrics"><div><small>Driving pressure</small><strong>${drive.toFixed(1)} cmH₂O</strong></div><div><small>Estimated plateau</small><strong>${plateau.toFixed(1)} cmH₂O</strong></div><div><small>Illustrative peak</small><strong>${peak.toFixed(1)} cmH₂O</strong></div></div>
 ${plotWave('Airway pressure — schematic inspiration/expiration',[simValues.peep,simValues.peep,peak,peak,plateau,plateau,simValues.peep,simValues.peep],50)}
 <p class="tiny muted">Passive respiratory mechanics: driving pressure ≈ tidal volume ÷ compliance. The peak-pressure approximation uses an arbitrary resistive scaling for illustration; actual waveforms depend on inspiratory flow, resistance, patient effort, and ventilator mode.</p>
 <div class="callout"><b>Ask why</b><p>Lower compliance increases driving and plateau pressure at fixed tidal volume. Increased resistance tends to widen the gap between peak and plateau, rather than directly raising static plateau.</p></div></div></div>`;
 }

 if(simType==='acidbase'){
 const pH=6.1+Math.log10(simValues.hco3/(0.03*simValues.paco2));
 const ratio=simValues.hco3/(0.03*simValues.paco2);
 return `<div class="sim-layout"><div class="panel"><h3>Henderson–Hasselbalch</h3><p class="tiny muted">Change bicarbonate and arterial CO₂ to explore pH in the bicarbonate buffer system.</p>
 ${simSlider('hco3','Bicarbonate',5,45,1,'mEq/L')}
 ${simSlider('paco2','PaCO₂',15,90,1,'mmHg')}</div>
 <div class="panel"><h3>Calculated acid–base state</h3><div class="sim-metrics"><div><small>Calculated pH</small><strong>${pH.toFixed(2)}</strong></div><div><small>HCO₃⁻ / dissolved CO₂</small><strong>${ratio.toFixed(1)}:1</strong></div><div><small>Direction</small><strong>${pH<7.35?'Acidemia':pH>7.45?'Alkalemia':'Reference band'}</strong></div></div>
 ${plotWave('PaCO₂ → calculated pH (higher point = higher pH)',[20,30,40,50,60,70,80].map(p=>Math.max(0,(6.1+Math.log10(simValues.hco3/(.03*p))-6.5)*100)),120)}
 <div class="callout"><b>Clinical interpretation</b><p>At constant bicarbonate, more PaCO₂ lowers calculated pH. A single pH does not identify the complete disorder: assess respiratory and metabolic components, compensation, timing and the clinical presentation.</p></div><p class="tiny muted">Idealized bicarbonate-buffer equation; does not model whole-body compensation or mixed disorders.</p></div></div>`;
 }
 if(simType==='oxygen'){
 const cao2=1.34*simValues.hb*simValues.sao2/100+0.003*simValues.pao2;
 const delivery=cao2*simValues.oxygenCO*10,extraction=100*simValues.vo2/delivery;
 return `<div class="sim-layout"><div class="panel"><h3>Oxygen transport inputs</h3>
 ${simSlider('hb','Hemoglobin',5,18,0.5,'g/dL')}
 ${simSlider('sao2','Arterial saturation',75,100,1,'%')}
 ${simSlider('pao2','PaO₂',40,180,5,'mmHg')}
 ${simSlider('oxygenCO','Cardiac output',2,10,0.5,'L/min')}
 ${simSlider('vo2','Assumed oxygen consumption',150,400,10,'mL/min')}</div>
 <div class="panel"><h3>Oxygen content & delivery</h3><div class="sim-metrics"><div><small>Arterial O₂ content</small><strong>${cao2.toFixed(1)} mL/dL</strong></div><div><small>O₂ delivery</small><strong>${delivery.toFixed(0)} mL/min</strong></div><div><small>Modeled extraction</small><strong>${extraction.toFixed(0)}%</strong></div></div>
 ${plotWave('Hemoglobin → modeled oxygen delivery',[6,8,10,12,14,16,18].map(h=>(1.34*h*simValues.sao2/100+.003*simValues.pao2)*simValues.oxygenCO*10),2500)}
 <div class="callout"><b>What this teaches</b><p>Hemoglobin and cardiac output substantially influence oxygen delivery, even if SpO₂ appears reassuring. Modeled extraction exceeding 100% is physiologically impossible and indicates the selected assumptions cannot meet assumed oxygen consumption.</p></div><p class="tiny muted">CaO₂ ≈ 1.34 × Hb × SaO₂ + 0.003 × PaO₂; DO₂ = CaO₂ × CO × 10. Simplified fixed values, no tissue diffusion or regional extraction model.</p></div></div>`;
 }
 if(simType==='fluid'){
 const slope=Math.max(0.35,1.8-simValues.stiffness/100),sv=35+80*(1-Math.exp(-simValues.filling/(30*slope)));
 const smallDelta=80*(Math.exp(-simValues.filling/(30*slope))-Math.exp(-(simValues.filling+12)/(30*slope)));
 return `<div class="sim-layout"><div class="panel"><h3>Frank–Starling exploration</h3>
 ${simSlider('filling','Relative filling',0,100,5,'%')}
 ${simSlider('stiffness','Curve steepness / limited reserve',0,100,5,'%')}</div>
 <div class="panel"><h3>Conceptual response</h3><div class="sim-metrics"><div><small>Modeled stroke volume</small><strong>${sv.toFixed(0)} mL</strong></div><div><small>Next +12 filling units</small><strong>+${smallDelta.toFixed(1)} mL</strong></div><div><small>Curve position</small><strong>${smallDelta<3?'Flatter':'Ascending'}</strong></div></div>
 ${plotWave('Filling → stroke-volume response',[0,15,30,45,60,75,90,100].map(x=>35+80*(1-Math.exp(-x/(30*slope)))),130)}
 <div class="callout"><b>Responsiveness ≠ tolerance</b><p>As the curve flattens, additional filling produces less modeled stroke-volume gain. Real patients may develop venous or pulmonary congestion before or after this point. Static CVP cannot establish fluid responsiveness by itself.</p></div><p class="tiny muted">Illustrative saturating curve; the sliders do not represent measured preload, volume to infuse or a clinical fluid challenge.</p></div></div>`;
 }
 if(simType==='renal'){
 const uop=simValues.urine/simValues.weight,volume=simValues.urine*24/1000,clearance=simValues.effluent*.8;
 return `<div class="sim-layout"><div class="panel"><h3>Renal monitoring inputs</h3>
 ${simSlider('weight','Body weight',45,130,5,'kg')}
 ${simSlider('urine','Observed urine output',0,200,5,'mL/h')}
 ${simSlider('effluent','CRRT effluent prescription',10,45,1,'mL/kg/h')}</div>
 <div class="panel"><h3>Unit conversions & assumptions</h3><div class="sim-metrics"><div><small>Urine output per kg</small><strong>${uop.toFixed(2)} mL/kg/h</strong></div><div><small>24-hour urine equivalent</small><strong>${volume.toFixed(2)} L</strong></div><div><small>Illustrative clearance*</small><strong>${clearance.toFixed(0)} mL/kg/h</strong></div></div>
 ${plotWave('Weight → urine output normalized per kg',[45,55,65,75,85,100,120,130].map(w=>simValues.urine/w*40),100)}
 <div class="callout"><b>Interpretation</b><p>Normalized urine output falls with increasing body weight at the same measured mL/h. CRRT effluent is not equal to delivered clearance; interruptions, predilution, filter performance and solute properties matter.</p></div>
 <p class="tiny muted">*Illustrative 80% of prescribed effluent, not a validated delivered clearance. No dialysis order, fluid prescription, or AKI diagnosis is calculated.</p></div></div>`;
 }
 if(simType==='shock'){
 const co=5*(simValues.pump/100)*(.45+.55*simValues.volume/100);
 const svr=400+9*simValues.vascular;
 const map=6+co*svr/80;
 return `<div class="sim-layout"><div class="panel"><h3>Mixed shock mechanisms</h3>
 ${simSlider('pump','Pump effectiveness',20,120,5,'%')}
 ${simSlider('vascular','Vascular tone',0,100,5,'%')}
 ${simSlider('volume','Relative circulating volume',0,100,5,'%')}</div>
 <div class="panel"><h3>Pressure and flow may diverge</h3><div class="sim-metrics"><div><small>Modeled cardiac output</small><strong>${co.toFixed(2)} L/min</strong></div><div><small>Modeled vascular resistance</small><strong>${svr.toFixed(0)}</strong></div><div><small>Estimated MAP</small><strong>${map.toFixed(0)} mmHg</strong></div></div>
 ${plotWave('Vascular tone → MAP at current pump and volume',[0,15,30,45,60,75,90,100].map(v=>6+co*(400+9*v)/80),140)}
 <div class="callout"><b>Why this matters</b><p>Different combinations of low pump performance, vascular dilation, and lower circulating volume can produce similar pressures. The simulation illustrates why perfusion assessment and the underlying shock mechanism matter more than treating MAP as a complete diagnosis.</p></div><p class="tiny muted">A conceptual mixed-shock model, not validated for clinical prediction, patient treatment or shock diagnosis.</p></div></div>`;
 }

 const tone=550+simValues.alpha*11,hr=60+simValues.beta*.35;
 const sv=(45+simValues.beta*.5)*(0.75+0.5*(simValues.preload/(simValues.preload+35)));
 const co=hr*sv/1000,map=5+co*tone/80;
 return `<div class="sim-layout"><div class="panel"><h3>Explore receptor-level effects</h3><p class="muted tiny">Hypothetical model controls—not actual drug doses or measured receptor activity.</p>
 ${simSlider('alpha','Vascular alpha-like tone',0,100,5,'%')}
 ${simSlider('beta','Cardiac beta-like stimulation',0,100,5,'%')}
 ${simSlider('preload','Relative filling / preload',0,100,5,'%')}</div>
 <div class="panel"><h3>Modeled downstream response</h3><div class="sim-metrics"><div><small>Modeled SVR</small><strong>${tone.toFixed(0)}</strong></div><div><small>Modeled CO</small><strong>${co.toFixed(2)} L/min</strong></div><div><small>Modeled MAP</small><strong>${map.toFixed(0)} mmHg</strong></div></div>
 ${plotWave('Alpha-like vascular tone → estimated MAP',[0,15,25,40,55,70,85,100].map(x=>5+co*(550+x*11)/80),180)}
 <div class="callout"><b>Why this changes</b><p>In this educational model, increasing vascular tone increases resistance and MAP, whereas beta-like cardiac stimulation increases modeled forward flow. Increasing filling raises stroke volume with diminishing returns. Actual vasoactive medicines have different receptor profiles, nonlinear effects, and patient-specific interactions.</p></div>
 <p class="tiny muted">This is a qualitative response model, not a pharmacokinetic simulation, dosing recommendation or real prediction of clinical physiology.</p></div></div>`;
}
function activeFlashcard(){
 const all=flashDeck(),reviews=workspace.flashcardReviews||{},visible=all.filter(x=>!flashModule||x.module===flashModule);
 const due=visible.filter(c=>!reviews[c.id]||reviews[c.id].due<=Date.now());
 const selected=flashCardId?visible.find(x=>x.id===flashCardId):null;
 return {all,due,current:selected||due[cardPosition%Math.max(1,due.length)]||null};
}
function recordFlashReview(card,grade,feedback=null){
 const reviews=workspace.flashcardReviews=workspace.flashcardReviews||{},old=reviews[card.id]||{interval:1,count:0};
 const interval=grade==='again'?0:grade==='hard'?1:Math.min(90,Math.max(2,Math.round((old.interval||1)*2.2)));
 reviews[card.id]={
  ...old,interval:Math.max(1,interval),count:(old.count||0)+1,
  due:Date.now()+(grade==='again'?10/1440:interval)*86400000,lastGrade:grade,
  missCount:(old.missCount||0)+(grade==='again'?1:0),
  reframe:grade==='good'?'':(feedback?.alternativeQuestion||old.reframe||'').slice(0,450),
  misconception:grade==='good'?'':(feedback?.misconception||old.misconception||'').slice(0,300)
 };
 mutate();
}
function flashcardsView(){
 const {all,due,current}=activeFlashcard(),reviews=workspace.flashcardReviews||{},reviewCount=Object.keys(reviews).length;
 const base=current?(flashPrompt||reviews[current.id]?.reframe||current.front):'';
 const done=flashFeedback?.verdict==='correct',weak=flashFeedback&&flashFeedback.verdict!=='correct';
 return `<div class="panel"><div class="meta"><div><h2>Adaptive flashcards</h2><p class="muted tiny">Answer in your own words. The AI identifies gaps, explains why, and asks a new question when you miss a concept.</p></div><span class="tag">${due.length} due · ${all.length} total</span></div>
 <div class="flash-filters"><label for="flashmodule">Review topic</label><select class="field" id="flashmodule"><option value="">All modules (${all.length})</option>${MODULES.map(m=>`<option value="${m.id}" ${flashModule===m.id?'selected':''}>${esc(m.title)} (${all.filter(x=>x.module===m.id).length})</option>`).join('')}</select><span class="tiny muted">${reviewCount} cards reviewed · Missed concepts return sooner</span></div>
 ${current?`<div class="flashcard flash-active" role="group"><div class="eyebrow">${esc(L(current.module)?.title||'Critical Care')} · ${esc(current.origin||'')} · ACTIVE RECALL</div><p>${esc(base)}</p></div>
 ${!flashFeedback?`<form id="flashanswerform" class="flash-answer-form"><label for="flashanswer">Explain your reasoning</label><textarea id="flashanswer" class="field fieldarea" rows="4" minlength="2" maxlength="1600" placeholder="Type your explanation or reasoning here…" required ${flashBusy?'disabled':''}>${esc(flashAnswer)}</textarea><div class="row"><button class="btn" type="submit" ${flashBusy?'disabled':''}>${flashBusy?'Evaluating your reasoning…':'Check my answer ✦'}</button><button class="btn secondary" type="button" id="revealcard" ${flashBusy?'disabled':''}>Show answer / manual review</button></div></form>`:`
 <div class="flash-result ${done?'is-correct':weak?'needs-work':'manual'}" aria-live="polite"><div class="meta"><strong>${flashFeedback.verdict==='correct'?'✓ Correct reasoning':flashFeedback.verdict==='partial'?'◐ Partly correct':flashFeedback.verdict==='incorrect'?'↻ Review this concept':'Reference explanation'}</strong><span class="tag">${flashFeedback.verdict==='manual'?'Self-assessment':'Personalized feedback'}</span></div>
 <p>${esc(flashFeedback.feedback||'')}</p><h3>${flashFeedback.verdict==='manual'?'Study the explanation':'Why the reasoning works'}</h3><p>${esc(flashFeedback.explanation||current.back)}</p>
 ${flashFeedback.misconception?`<p><b>Specific misconception:</b> ${esc(flashFeedback.misconception)}</p>`:''}
 ${weak&&flashFeedback.hint?`<p class="tiny muted"><b>Hint for another attempt:</b> ${esc(flashFeedback.hint)}</p>`:''}
 </div>
 <div class="row">${flashFeedback.verdict==='manual'? `<button class="btn secondary" data-cardgrade="again">Didn't know it</button><button class="btn secondary" data-cardgrade="hard">Partly knew it</button><button class="btn" data-cardgrade="good">Knew it</button>`:
 weak?`<button class="btn" id="flashretry">Try a different question ↻</button><button class="btn secondary" id="flashnext">Next concept →</button>`:
 `<button class="btn" id="flashnext">Next concept →</button>`}</div>`}
 ${flashError?`<div class="error" role="alert">${esc(flashError)} You can use manual review if the AI is unavailable.</div>`:''}
 `:'<div class="empty">No cards due in this topic. Try another module or return when your next review is scheduled.</div>'}
 <p class="tiny muted">AI feedback may be mistaken. Verify important medical explanations against trusted references and hospital protocols. The cards track your performance; they are not a clinical competency assessment.</p></div>`;
}
function roadmapView(){
 const done=workspace.roadmapDone||[];
 return `<div class="panel"><div class="meta"><div><h2>13-week CCIP preparation roadmap</h2><p class="muted tiny">A suggested study sequence, NOT the official DMC orientation syllabus. You can check off weeks as you study.</p></div><span class="tag">${done.length}/13 complete</span></div>
 <div class="meter" style="margin:13px 0 18px"><div class="fill" style="width:${done.length/13*100}%"></div></div>
 <div class="roadmap-grid">${ROADMAP.map((week,i)=>`<div class="roadmap-week"><label><input type="checkbox" data-week="${i}" ${done.includes(i)?'checked':''}/><span><small>WEEK ${i+1}</small><b>${esc(week[0])}</b><em>${esc(week[1])}</em></span></label><button class="btn sm secondary" data-roadmodule="${week[2]}">Study →</button></div>`).join('')}</div></div>`;
}
function visualAtlasView(){
 const items=[
 ['Circulation & cardiac output','Body → right heart → lungs → left heart; flow and resistance relationships.','hemo'],
 ['Ventilator pressures','Peak, plateau and PEEP in a schematic passive breath tracing.','vent'],
 ['Four shock mechanisms','Hypovolemic, cardiogenic, obstructive and distributive shock in parallel.','shock']
 ];
 return `<div class="panel"><div class="meta"><div><h2>ICU visual atlas</h2><p class="muted tiny">Clear, labelled study schematics to support your generated lessons. These are original educational diagrams, not clinical images or calibrated waveforms.</p></div></div>
 <div class="visual-atlas">${items.map(([title,description,id])=>`<section class="atlas-item"><h3>${esc(title)}</h3><p class="tiny muted">${esc(description)}</p>${diagram(id)}<button class="btn secondary sm" data-atlaslesson="${id}">Open related module →</button></section>`).join('')}</div></div>`;
}
const CONCEPT_TAGS=[
 ['Invasive hemodynamics',/arterial line|waveform|swan|pulmonary artery|central venous|cvp|paop|wedge|cardiac index/i],
 ['Shock classification',/shock|distributive|cardiogenic|hypovolemic|obstructive|perfusion/i],
 ['Vasoactive pharmacology',/norepinephrine|vasopressin|dobutamine|dopamine|vasopressor|inotrope|adrenergic/i],
 ['Ventilation & oxygenation',/ventilator|peep|tidal volume|plateau|ards|oxygenation|hypoxemia|spo2/i],
 ['ABG & acid-base',/acid.base|respiratory acidosis|metabolic acidosis|bicarbonate|abg|ph|paco2/i],
 ['Renal & fluids',/creatinine|crrt|renal|urine output|fluid balance|fluid responsive/i],
 ['Cardiac emergencies',/atrial fibrillation|stemi|arrhythmia|myocardial|cardiac surgery/i],
 ['Neurologic ICU',/stroke|intracranial|cerebral|seizure|neuro/i],
 ['Sepsis & lactate',/sepsis|septic|lactate|infection/i]
];
function renderConceptBreakdown(){
 const questions=bank(),groups=new Map();
 for(const item of workspace.attempts){
  const found=questions.find(x=>String(x.id)===String(item.q));if(!found)continue;
  const txt=String(found.q[1]+' '+found.q[4]).slice(0,2000);
  const labels=CONCEPT_TAGS.filter(x=>x[1].test(txt)).map(x=>x[0]);
  if(!labels.length)labels.push(L(found.q[0])?.title||'Other ICU concepts');
  for(const label of labels){const x=groups.get(label)||{label,correct:0,total:0};x.total++;if(item.correct)x.correct++;groups.set(label,x)}
 }
 const sorted=[...groups.values()].sort((a,b)=>a.correct/a.total-b.correct/b.total).slice(0,12);
 return '<h3 style="margin:19px 0 9px">Concept-level strengths and weak spots</h3><div class="analytics-list">'+
 (sorted.length?sorted.map(x=>'<div class="analytics-row"><div class="meta"><b>'+esc(x.label)+'</b><small>'+Math.round(x.correct/x.total*100)+'% · '+x.total+' answers</small></div><div class="meter"><div class="fill" style="width:'+Math.round(x.correct/x.total*100)+'%"></div></div></div>').join(''):'<p class="muted tiny">Complete practice questions to reveal your weakest concepts.</p>')+'</div>';
}
function analyticsView(){
 const attempted=workspace.attempts.length,correct=workspace.attempts.filter(x=>x.correct).length;
 return `<div class="panel"><h2>Concept-level learning overview</h2><p class="muted tiny">Uses your real quiz attempts and completed modules. No artificial success scores.</p>
 <div class="sim-metrics"><div><small>Questions attempted</small><strong>${attempted}</strong></div><div><small>Accuracy</small><strong>${attempted?Math.round(correct/attempted*100)+'%':'—'}</strong></div><div><small>Flashcards reviewed</small><strong>${Object.keys(workspace.flashcardReviews||{}).length}</strong></div></div>
 ${renderConceptBreakdown()}<h3 style="margin:19px 0 9px">By module</h3><div class="analytics-list">${MODULES.map(m=>{const x=stats(m),rate=x.total?Math.round(x.correct/x.total*100):0;return `<div class="analytics-row"><div class="meta"><b>${esc(m.title)}</b><small>${x.total?rate+'% quiz accuracy · '+x.total+' answers':'Not yet practiced'}</small></div><div class="meter"><div class="fill" style="width:${rate}%"></div></div></div>`}).join('')}</div>
 <p class="tiny muted">Topic-specific analytics become more detailed as you complete questions in different modules.</p></div>`;
}

let pharmSelected='norepinephrine',pharmGroup='All',pharmSearch='',pharmMode='library',pharmQuizIndex=0,pharmQuizRevealed=false;
const PHARM_CATEGORIES=[
 ['All',()=>true],
 ['Pressors & Inotropes',p=>/vasopressor|inotrope|inopressor|vasopressor adjunct/i.test(p.group)],
 ['Cardiac & BP',p=>/vasodilator|antiarr|beta blocker|antihypertensive/i.test(p.group)],
 ['Sedation & Pain',p=>/sedat|opioid|analgesic|anesthetic/i.test(p.group)],
 ['Paralytics',p=>/neuromuscular/i.test(p.group)],
 ['Neuro & Seizures',p=>/anticonvulsant|benzodiazepine/i.test(p.group)],
 ['Renal & Electrolytes',p=>/diuretic|electrolyte|osmotic/i.test(p.group)],
 ['Endocrine & Metabolic',p=>/endocrine|metabolic|corticosteroid|buffer/i.test(p.group)],
 ['Anticoagulation & Bleeding',p=>/anticoagulant|hemostatic|thrombolytic/i.test(p.group)],
 ['Antibiotics',p=>/antimicrobial/i.test(p.group)],
 ['Respiratory',p=>/bronchodilator|respiratory/i.test(p.group)],
 ['GI & Other',p=>/gastrointestinal|antiemetic|antidote|sedative reversal|opioid reversal|colloid/i.test(p.group)]
];
function pharmFilter(){
 const test=PHARM_CATEGORIES.find(x=>x[0]===pharmGroup)?.[1]||PHARM_CATEGORIES[0][1];
 return PHARM_LIBRARY.filter(p=>test(p)&&(!pharmSearch||(p.name+' '+p.group+' '+p.mechanism+' '+p.approved+' '+p.practice+' '+p.offlabel+' '+p.adverse).toLowerCase().includes(pharmSearch.toLowerCase())));
}
function pharmacologyView(){
 const matches=pharmFilter(),selected=PHARM_LIBRARY.find(p=>p.id===pharmSelected)||matches[0]||PHARM_LIBRARY[0];
 const categories=PHARM_CATEGORIES.map(x=>x[0]);
 const prompts=[
 ['Primary mechanism','What receptor or enzyme action explains the main effects of '+selected.name+'?',selected.mechanism],
 ['Clinical indications','When is '+selected.name+' considered, and how do labeled uses differ from common critical-care uses?',selected.approved+'\n\nClinical context: '+selected.practice+'\n\nPotentially off-label: '+selected.offlabel],
 ['Adverse reactions','What important adverse effects should you anticipate with '+selected.name+'?',selected.adverse],
 ['Monitoring','What assessments and monitoring are most important during '+selected.name+' treatment?',selected.monitor+'\n\nClinical caution: '+selected.caution],
 ['Vital signs','How might '+selected.name+' affect MAP, HR and cardiac output?',selected.effects]
 ];
 const chosen=prompts[pharmQuizIndex%prompts.length];
 return `<div class="layout-full pharm-library">
 <section class="panel pharm-head"><div class="eyebrow">CLINICAL PHARMACOLOGY</div><h2>ICU Drug Library</h2><p>Study mechanisms, FDA-labeled indications, common ICU use, potentially off-label uses, adverse effects and monitoring. Drug labeling and approvals vary by formulation and jurisdiction.</p>
 <div class="pharm-library-count"><b>${PHARM_LIBRARY.length} medications</b> · Cardiovascular, neurologic, respiratory, metabolic, antimicrobial, and more</div>
 <div class="tool-tabs"><button class="${pharmMode==='library'?'active':''}" data-pharmmode="library">Drug reference</button><button class="${pharmMode==='quiz'?'active':''}" data-pharmmode="quiz">Active recall practice</button><button class="btn secondary" data-view="studytools" data-goto-sim="1">Open drug simulator ↗</button></div></section>
 <div class="pharm-workspace"><aside class="panel pharm-sidebar">
 <label for="pharmsearch">Search medications</label><input id="pharmsearch" class="field" type="search" value="${esc(pharmSearch)}" placeholder="Drug, receptor, class…" autocomplete="off"/>
 <div class="pharm-categories">${categories.map(c=>`<button class="filter ${pharmGroup===c?'active':''}" data-pharmgroup="${esc(c)}">${esc(c)}</button>`).join('')}</div>
 <div class="pharm-druglist">${matches.map(d=>`<button data-pharmselect="${esc(d.id)}" class="${pharmSelected===d.id?'active':''}"><b>${esc(d.name)}</b><small>${esc(d.group)}</small></button>`).join('')||'<p class="tiny muted">No matching drugs. Try another search.</p>'}</div>
 </aside><section class="panel pharm-detail"><div class="meta"><div><div class="eyebrow">${esc(selected.group)}</div><h2>${esc(selected.name)}</h2></div><span class="tag">${pharmMode==='quiz'?'Recall practice':'Reference card'}</span></div>
 ${pharmMode==='quiz'?`<div class="pharm-quiz"><div class="eyebrow">QUESTION ${pharmQuizIndex%prompts.length+1} / ${prompts.length}</div><h3>${esc(chosen[0])}</h3><p class="pharm-prompt">${esc(chosen[1])}</p>${pharmQuizRevealed?`<div class="pharm-answer"><h4>Key teaching points</h4><p>${esc(chosen[2])}</p></div>`:''}<div class="row"><button class="btn" id="pharmreveal">${pharmQuizRevealed?'Hide answer':'Reveal explanation'}</button><button class="btn secondary" id="pharmnext">Next question →</button></div></div>`:
 `<div class="pharm-sections">
 <section><h3>Mechanism of action</h3><p>${esc(selected.mechanism)}</p></section>
 <section><h3>${selected.referenceType==='general'?'Common labeled or established indication (verify exact product)':'FDA-labeled indication (representative formulation)'}</h3><p>${esc(selected.approved)}</p></section>
 <section><h3>When it might be used in critical care</h3><p>${esc(selected.practice)}</p></section>
 <section><h3>Other uses / potentially off-label</h3><p>${esc(selected.offlabel)}</p><small>Not an authorization to prescribe; indication and status must be checked for the exact product.</small></section>
 <section><h3>Expected physiological effects</h3><p>${esc(selected.effects)}</p></section>
 <section><h3>Adverse effects and precautions</h3><p>${esc(selected.adverse)}</p></section>
 <section><h3>Bedside monitoring</h3><p>${esc(selected.monitor)}</p></section>
 <section><h3>Clinical reasoning pearl</h3><p>${esc(selected.caution)}</p></section></div>`}
 <div class="pharm-sources"><b>Verify with current primary references</b><a href="${esc(selected.url)}" target="_blank" rel="noopener noreferrer">${selected.referenceType==='general'?'Open DailyMed and search this medication ↗':'DailyMed product prescribing information ↗'}</a><a href="${PHARM_GUIDELINES.sepsis}" target="_blank" rel="noopener noreferrer">2026 Surviving Sepsis Campaign ↗</a><a href="${PHARM_GUIDELINES.cardiogenic}" target="_blank" rel="noopener noreferrer">2025 ACC Cardiogenic Shock Guidance ↗</a><p class="tiny muted">Sources support clinical study, but specific off-label practices and cautions should be reviewed against up-to-date institutional guidelines. No dosing recommendations are provided.</p></div>
 </section></div></div>`;
}
function studyToolsView(){
 const tabs=[['sim','Interactive simulators'],['visuals','Visual atlas'],['cards','Flashcards'],['roadmap','13-week roadmap'],['analytics','My analytics']];
 return `<div class="layout-full study-tools"><p class="muted">Practice physiology with adjustable inputs, revisit missed concepts, and prepare across your 13-week transition.</p>
 <div class="tool-tabs" role="tablist">${tabs.map(([id,label])=>`<button role="tab" aria-selected="${studyTab===id}" data-studytab="${id}" class="${studyTab===id?'active':''}">${label}</button>`).join('')}</div>
 ${studyTab==='sim'?`<div class="panel"><div class="meta"><div><h2>Interactive ICU physiology lab</h2><p class="tiny muted">Adjust controls to learn relationships, not to calculate real patient treatments.</p></div></div>
 <div class="filters"><button class="filter ${simType==='hemo'?'active':''}" data-simtype="hemo">Hemodynamics</button><button class="filter ${simType==='vent'?'active':''}" data-simtype="vent">Ventilator mechanics</button><button class="filter ${simType==='pressor'?'active':''}" data-simtype="pressor">Pressor reasoning</button><button class="filter ${simType==='acidbase'?'active':''}" data-simtype="acidbase">ABG & acid–base</button><button class="filter ${simType==='oxygen'?'active':''}" data-simtype="oxygen">Oxygen delivery</button><button class="filter ${simType==='fluid'?'active':''}" data-simtype="fluid">Fluid responsiveness</button><button class="filter ${simType==='renal'?'active':''}" data-simtype="renal">Renal & CRRT</button><button class="filter ${simType==='shock'?'active':''}" data-simtype="shock">Mixed shock</button><button class="filter ${simType==='drugs'?'active':''}" data-simtype="drugs">Drug & Pressor Lab</button></div>${simulatorContent()}${simDeepDive()}
 <div class="notice" style="margin-top:15px">EDUCATIONAL SIMULATOR — simplified equations and assumptions; not for clinical decision-making, patient monitoring or ventilator adjustments.</div></div>`:studyTab==='visuals'?visualAtlasView():studyTab==='cards'?flashcardsView():studyTab==='roadmap'?roadmapView():analyticsView()}
 </div>`;
}
function settingsView(){
 const attempted=workspace.attempts.length,correct=workspace.attempts.filter(x=>x.correct).length;
 const lessonCount=workspace.completed.length,total=MODULES.reduce((n,m)=>n+getAllLessons(m).length,0);
 return `<div class="profile-view">
 <section class="profile-hero panel"><div class="profile-avatar">${esc((user.email||'S').slice(0,1).toUpperCase())}</div><div><div class="eyebrow">MY CRITICAL CARE ACADEMY</div><h2>My profile</h2><p>${esc(user.email||'')}</p><span class="tag">SICU / CVICU · CCIP learning</span></div></section>
 <div class="profile-stats">
 <div class="panel"><small>Lessons completed</small><strong>${lessonCount}<span class="muted tiny"> / ${total}</span></strong></div>
 <div class="panel"><small>Practice questions</small><strong>${attempted}</strong></div>
 <div class="panel"><small>Practice accuracy</small><strong>${attempted?Math.round(correct/attempted*100)+'%':'—'}</strong></div>
 <div class="panel"><small>Lessons created</small><strong>${workspace.custom.length}</strong></div>
 </div>
 <section class="panel profile-section"><div class="section"><h2>Appearance</h2><span class="tag">Light & dark</span></div><p class="muted tiny">Auto follows your phone or computer theme. You can also override it here.</p><div class="theme-options" role="group" aria-label="Choose appearance">${[['auto','◐','Auto'],['light','☀','Light'],['dark','☾','Dark']].map(([id,ic,label])=>`<button class="${appearance===id?'active':''}" data-appearance="${id}" aria-pressed="${appearance===id}"><span>${ic}</span>${label}</button>`).join('')}</div></section>
 <section class="panel profile-section"><h2>Learning & activity</h2><div class="profile-actions"><button class="profile-action" data-view="review"><span>◎</span><span><b>Review my weak spots</b><small>Adaptive review and missed questions</small></span><span>›</span></button><button class="profile-action" data-view="cases"><span>◈</span><span><b>Clinical simulations</b><small>Practice decision-making scenarios</small></span><span>›</span></button><button class="profile-action" data-view="studytools"><span>⚙</span><span><b>Interactive study tools</b><small>Simulators, flashcards, 13-week roadmap and analytics</small></span><span>›</span></button><button class="profile-action" data-view="notes"><span>✎</span><span><b>My notebook</b><small>Saved lessons and Ask Academy</small></span><span>›</span></button></div></section>
 <section class="panel profile-section"><h2>Account & backup</h2><p class="muted tiny">Your account is invitation-only. Export your progress regularly for an independent backup.</p><div class="row"><button class="btn secondary" id="export">Export study backup (JSON)</button><button class="btn secondary" id="importbtn">Import backup</button><input type="file" id="importfile" accept=".json,application/json" style="display:none"/></div><h3>Change password</h3><div class="row"><input type="password" class="field" id="newpassword" minlength="8" placeholder="New password (8+ characters)" style="max-width:280px"/><button class="btn secondary" id="changepassword">Update password</button></div><button class="btn ghost" id="profilelogout">Sign out</button></section>
 <section class="panel profile-section"><h2>About & privacy</h2><p class="muted tiny">Personal study progress syncs to your Supabase account. Public educational content and website source live on GitHub Pages. Don't enter patient-identifying details in lessons or AI chats. Generated clinical explanations must be checked against current evidence and local policies.</p><p class="muted tiny">Install on iPhone via Safari → Share → Add to Home Screen.</p></section>
 </div>`;
}
function bindAudioReader(){
 const reader=window.AudioLessonReader;
 if(!reader||view!=='lesson'||selectedLesson<0||!L(selectedModule))return;
 const module=L(selectedModule),lesson=getAllLessons(module)[selectedLesson],id=module.id+':'+selectedLesson;
 const sync=state=>{
  const current=state.id===id,playing=current&&state.playing&&!state.paused;
  const play=$('audio-play'),pause=$('audio-pause'),restart=$('audio-restart'),stop=$('audio-stop');
  if(!play)return;
  play.textContent=state.loading?'Preparing…':playing?'Playing…':current&&(state.paused||state.ready)?'▶ Continue':'▶ Listen to lesson';
  play.disabled=playing||!!state.loading;
  pause.disabled=!playing;restart.disabled=!current;stop.disabled=!current;
  const pct=current?state.percent:0;
  if($('audio-percent'))$('audio-percent').textContent=pct+'%';
  if($('audio-status'))$('audio-status').textContent=!current?'Ready for narration':state.loading?'Generating natural audio…':state.paused?'Paused':state.playing?'Reading aloud':state.ready?'Ready to play audio':state.total&&state.current===state.total?'Finished reading':'Ready to read';
  if($('audio-meter'))$('audio-meter').setAttribute('aria-valuenow',String(pct));
  if($('audio-meter-fill'))$('audio-meter-fill').style.width=pct+'%';
  if($('audio-error'))$('audio-error').textContent=state.error||'';
 };
 reader.subscribe(sync);
 on('audio-play',()=>{
  const st=reader.getState();
  if(st.id===id&&(st.paused||st.ready&&!st.playing))reader.resume();
  else if(st.id===id&&st.current===st.total&&st.total)reader.restart();
  else reader.start(id,lessonNarrationParts(lesson),async ({text,voice})=>{
   const {data,error}=await client.functions.invoke('narrate-lesson',{body:{text,voice}});
   if(error){
    let msg=error.message;
    try{const detail=await error.context?.json?.();if(detail?.error)msg=detail.error}catch{}
    throw new Error(msg||'Natural narration could not be generated');
   }
   return data;
  });
 });
 on('audio-pause',()=>reader.pause());
 on('audio-restart',()=>reader.restart());
 on('audio-stop',()=>reader.stop());
 if($('audio-rate'))$('audio-rate').addEventListener('change',e=>reader.configure({rate:Number(e.target.value)}));
 if($('audio-voice'))$('audio-voice').addEventListener('change',e=>{
  const mode=reader.getState().mode;reader.configure(mode==='natural'?{voice:e.target.value}:{deviceVoice:e.target.value});
 });
 if($('audio-mode'))$('audio-mode').addEventListener('change',e=>{reader.configure({mode:e.target.value});render()});
}
function bindPage(){
 bindAudioReader();
 on('headerreading',returnToReading);
 on('returnreading',returnToReading);
 on('lessonask',()=>{notebookMode='chat';goto('notes')});
 if(view==='lesson'&&selectedLesson>=0&&$('lessonnotes'))$('lessonnotes').addEventListener('input',rememberReading);

 document.querySelectorAll('[data-pharmmode]').forEach(b=>b.addEventListener('click',()=>{pharmMode=b.dataset.pharmmode;pharmQuizIndex=0;pharmQuizRevealed=false;render()}));
 document.querySelectorAll('[data-pharmgroup]').forEach(b=>b.addEventListener('click',()=>{pharmGroup=b.dataset.pharmgroup;pharmQuizRevealed=false;render()}));
 document.querySelectorAll('[data-pharmselect]').forEach(b=>b.addEventListener('click',()=>{pharmSelected=b.dataset.pharmselect;pharmQuizIndex=0;pharmQuizRevealed=false;render()}));
 if($('pharmsearch'))$('pharmsearch').addEventListener('input',e=>{
  pharmSearch=e.target.value;
  const matches=pharmFilter(),list=document.querySelector('.pharm-druglist');
  if(list)list.innerHTML=matches.map(d=>'<button data-pharmselect="'+esc(d.id)+'" class="'+(pharmSelected===d.id?'active':'')+'"><b>'+esc(d.name)+'</b><small>'+esc(d.group)+'</small></button>').join('')||'<p class="tiny muted">No matching drugs.</p>';
  list?.querySelectorAll('[data-pharmselect]').forEach(b=>b.addEventListener('click',()=>{pharmSelected=b.dataset.pharmselect;pharmQuizIndex=0;pharmQuizRevealed=false;render()}));
 });
 on('pharmreveal',()=>{pharmQuizRevealed=!pharmQuizRevealed;render()});
 on('pharmnext',()=>{pharmQuizIndex++;pharmQuizRevealed=false;render()});
 document.querySelectorAll('[data-goto-sim]').forEach(b=>b.addEventListener('click',()=>{simType='drugs';studyTab='sim';goto('studytools')}));

 document.querySelectorAll('[data-studytab]').forEach(b=>b.addEventListener('click',()=>{studyTab=b.dataset.studytab;cardRevealed=false;cardPosition=0;render()}));
 document.querySelectorAll('[data-simtype]').forEach(b=>b.addEventListener('click',()=>{simType=b.dataset.simtype;render()}));
 if($('drugselect'))$('drugselect').addEventListener('change',e=>{drugChoice=e.target.value;render()});
 const pageRoot=$('page');
 if(pageRoot)pageRoot.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-drugreference]');
  if(!b)return;
  pharmSelected=b.dataset.drugreference;pharmMode='library';goto('pharmacology');
 });

 on('resetmed',()=>{drugChoice='norepinephrine';Object.assign(simValues,{drugIntensity:45,hr:80,sv:70,svr:950,cvp:6});render()});
 document.querySelectorAll('[data-simslider]').forEach(b=>{
 b.addEventListener('input',()=>{
  simValues[b.dataset.simslider]=Number(b.value);
  const label=b.closest('.sim-control')?.querySelector('strong');
  if(label){const unit=(b.closest('.sim-control')?.dataset.unit||label.textContent.split(' ').slice(1).join(' '));label.textContent=b.value+(unit?' '+unit:'')}
  const currentLayout=b.closest('.sim-layout');
  const newMarkup=simulatorContent(),template=document.createElement('template');template.innerHTML=newMarkup;
  const currentResult=currentLayout?.children?.[1],updatedResult=template.content.querySelector('.sim-layout')?.children?.[1];
  if(currentResult&&updatedResult)currentResult.replaceWith(updatedResult);
 });
});
 if($('flashmodule'))$('flashmodule').addEventListener('change',e=>{flashModule=e.target.value;cardPosition=0;cardRevealed=false;flashCardId='';flashPrompt='';flashAnswer='';flashFeedback=null;flashError='';render()});
if($('flashanswer'))$('flashanswer').addEventListener('input',e=>{flashAnswer=e.target.value});
function nextFlash(){
 flashCardId='';flashPrompt='';flashAnswer='';flashFeedback=null;flashError='';cardRevealed=false;cardPosition=0;render();
}
if($('flashanswerform'))$('flashanswerform').addEventListener('submit',async e=>{
 e.preventDefault();if(flashBusy||flashFeedback)return;
 const {current}=activeFlashcard();if(!current)return;
 const answer=$('flashanswer').value.trim();if(answer.length<2)return;
 const question=flashPrompt||(workspace.flashcardReviews||{})[current.id]?.reframe||current.front;
 flashCardId=current.id;flashAnswer=answer;flashBusy=true;flashError='';render();
 try{
  const prior=(workspace.flashcardReviews||{})[current.id]?.misconception||'';
  const {data,error}=await client.functions.invoke('evaluate-flashcard',{body:{question,reference:current.back,response:answer,topic:L(current.module)?.title||'',priorMistake:prior}});
  if(error){
   let msg=error.message||'AI evaluation unavailable';
   try{const d=await error.context?.json?.();if(d?.error)msg=d.error}catch{}
   throw new Error(msg);
  }
  if(!data||!['correct','partial','incorrect'].includes(data.verdict))throw new Error('No valid evaluation returned');
  flashFeedback=data;
  const grade=data.verdict==='correct'?'good':data.verdict==='partial'?'hard':'again';
  recordFlashReview(current,grade,data);
 }catch(err){flashError=err.message||'AI evaluation could not finish'}
 finally{flashBusy=false;render()}
});
on('revealcard',()=>{
 const {current}=activeFlashcard();if(!current)return;
 flashCardId=current.id;flashFeedback={verdict:'manual',feedback:'Compare your answer to the explanation, then choose how well you understood it.',explanation:current.back};flashError='';render();
});
on('flashretry',()=>{
 const {current}=activeFlashcard();if(!current)return;
 flashCardId=current.id;flashPrompt=flashFeedback?.alternativeQuestion||'Apply this concept to a different ICU scenario: '+current.front;
 flashFeedback=null;flashAnswer='';flashError='';render();
});
on('flashnext',nextFlash);
document.querySelectorAll('[data-cardgrade]').forEach(b=>b.addEventListener('click',()=>{
 const {current}=activeFlashcard();if(!current)return;
 recordFlashReview(current,b.dataset.cardgrade);nextFlash();
}));
 document.querySelectorAll('[data-week]').forEach(b=>b.addEventListener('change',()=>{const i=Number(b.dataset.week);workspace.roadmapDone=workspace.roadmapDone||[];workspace.roadmapDone=b.checked?[...new Set([...workspace.roadmapDone,i])]:workspace.roadmapDone.filter(x=>x!==i);mutate();render()}));
 document.querySelectorAll('[data-roadmodule]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.roadmodule;selectedModule=L(id)?id:'hemo';selectedLesson=-1;goto('lesson')}));
 document.querySelectorAll('[data-atlaslesson]').forEach(b=>b.addEventListener('click',()=>{selectedModule=b.dataset.atlaslesson;selectedLesson=-1;goto('lesson')}));

 document.querySelectorAll('[data-notebook-mode]').forEach(b=>b.addEventListener('click',()=>{notebookMode=b.dataset.notebookMode;goto('notes')}));
 document.querySelectorAll('[data-daily]').forEach(b=>b.addEventListener('click',()=>{dailyMode=b.dataset.daily;render()}));
 if($('dailyrefresh'))$('dailyrefresh').addEventListener('click',()=>{dailyOffsets[dailyMode]=(dailyOffsets[dailyMode]+1)%(dailyMode==='fact'?DAILY_FACTS.length:DAILY_JOKES.length);render()});
 document.querySelectorAll('[data-appearance]').forEach(b=>b.addEventListener('click',()=>{setAppearance(b.dataset.appearance);render()}));
 if($('profilelogout'))$('profilelogout').addEventListener('click',()=> $('logout')?.click());
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>goto(b.dataset.view)));document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.filter;render()}));document.querySelectorAll('[data-module]').forEach(b=>b.addEventListener('click',()=>{selectedModule=b.dataset.module;selectedLesson=-1;goto('lesson')}));document.querySelectorAll('[data-lesson]').forEach(b=>b.addEventListener('click',()=>{selectedLesson=+b.dataset.lesson;goto('lesson')}));document.querySelectorAll('[data-practice]').forEach(b=>b.addEventListener('click',()=>startQuiz(b.dataset.practice)));document.querySelectorAll('[data-scope]').forEach(b=>b.addEventListener('click',()=>startQuiz(b.dataset.scope||null)));document.querySelectorAll('[data-retry]').forEach(b=>b.addEventListener('click',()=>{quiz={mid:null,index:normalizeQuestionId(b.dataset.retry)};goto('practice')}));document.querySelectorAll('[data-case]').forEach(b=>b.addEventListener('click',()=>{caseIndex=+b.dataset.case;caseChoice=null;render()}));document.querySelectorAll('[data-casechoice]').forEach(b=>b.addEventListener('click',()=>{if(caseChoice!==null)return;caseChoice=+b.dataset.casechoice;render()}));document.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{if(quizChoice!==null)return;quizChoice=+b.dataset.choice;workspace.attempts.push({q:quiz.index,correct:quizChoice===getQuestion(quiz.index)[3],ts:Date.now()});mutate();render()}));document.querySelectorAll('[data-customopen]').forEach(b=>b.addEventListener('click',()=>{const x=workspace.custom.find(x=>x.id===b.dataset.customopen);if(x){selectedModule=x.module;selectedLesson=L(x.module).lessons.length+workspace.custom.filter(y=>y.module===x.module).findIndex(y=>y.id===x.id);goto('lesson')}}));document.querySelectorAll('[data-deletecustom]').forEach(b=>b.addEventListener('click',()=>{if(!confirm('Delete this lesson and its linked practice questions?'))return;const id=b.dataset.deletecustom;workspace.custom=workspace.custom.filter(x=>x.id!==id);workspace.customQuestions=(workspace.customQuestions||[]).filter(q=>q.sourceLessonId!==id);mutate();render();notify('Lesson and associated questions removed')}));
document.querySelectorAll('[data-nbmode]').forEach(b=>b.addEventListener('click',()=>{notebookMode=b.dataset.nbmode;chatError='';render()}));
if($('aiprompt'))$('aiprompt').addEventListener('input',e=>{userPrompt=e.target.value});
if($('aiinclude'))$('aiinclude').addEventListener('input',e=>{lessonInclude=e.target.value});
if($('evidencecheck'))$('evidencecheck').addEventListener('change',e=>{chatResearch=e.target.checked});
if($('chatform'))$('chatform').addEventListener('submit',async e=>{
 e.preventDefault();if(chatBusy)return;
 const input=$('chatinput'),prompt=input.value.trim();
 if(prompt.length<5)return;
 const previous=conversation.slice(-6).map(t=>({role:t.role,text:t.text}));
 conversation.push({role:'user',text:prompt});chatBusy=true;chatError='';render();
 try{
  const {data,error}=await client.functions.invoke(chatResearch?'research-critical-care':'generate-lesson',{body:chatResearch?{question:prompt,history:previous}:{mode:'answer',topic:prompt,history:previous}});
  if(error){let message=error.message||'Could not answer.';try{const detail=await error.context?.json?.();if(detail?.error)message=detail.error}catch{}throw Error(message)}
  if(!data?.answer)throw Error(data?.error||'No answer was returned.');
  conversation.push({role:'assistant',text:data.answer,sources:Array.isArray(data.sources)?data.sources:[],grounded:!!data.grounded});
 }catch(err){chatError=err.message||'The question could not be answered.'}
 finally{chatBusy=false;render();$('chatthread')?.scrollIntoView?.({block:'end',behavior:'smooth'})}
});
on('chatretry',()=>{
 const last=conversation.at(-1);
 if(chatBusy||last?.role!=='user')return;
 const question=last.text;
 conversation.pop();
 chatError='';render();
 const field=$('chatinput'),form=$('chatform');
 if(field&&form){field.value=question;form.requestSubmit?form.requestSubmit():form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))}
});
on('chatclear',()=>{conversation=[];chatError='';render()});

function readFileBase64(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onerror=()=>reject(new Error('Could not read this file'));
  reader.onload=()=>resolve(String(reader.result||'').split(',')[1]||'');
  reader.readAsDataURL(file);
 });
}
async function compressNoteImage(file){
 try{
  let bitmap=null;
  if(typeof createImageBitmap==='function')bitmap=await createImageBitmap(file);
  else{
   bitmap=await new Promise((resolve,reject)=>{
    const src=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{URL.revokeObjectURL(src);resolve(img)};
    img.onerror=()=>{URL.revokeObjectURL(src);reject(new Error('Image decode failed'))};
    img.src=src;
   });
  }
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  if(bitmap.close)bitmap.close();
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(x=>x?resolve(x):reject(new Error('Could not compress image')),'image/jpeg',.82));
  return readFileBase64(blob);
 }catch(err){
  if(['image/jpeg','image/png','image/webp'].includes(file.type)&&file.size<5*1024*1024)return readFileBase64(file);
  throw new Error('This photo could not be converted. Export as JPG, PNG, or take a screenshot. '+err.message);
 }
}
function decodeXMLText(xml){
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 const paragraphs=[...doc.getElementsByTagName('*')].filter(x=>['p','a:p','w:p'].includes(x.nodeName));
 return paragraphs.map(p=>[...p.getElementsByTagName('*')].filter(x=>['t','a:t','w:t'].includes(x.nodeName)).map(x=>x.textContent).join(' ')).filter(Boolean).join('\n');
}
async function analyzeStudyFile(file){
 if(aiSourceBusy||!file)return;
 if(file.size>(file.type.startsWith('image/')?20:7)*1024*1024){aiSourceStatus='Image limit is 20 MB; document limit is 7 MB. Split larger documents into sections.';render();return}
 aiSourceBusy=true;aiSourceStatus='Reading '+file.name+'…';render();
 try{
  let mime=file.type,name=file.name,data='',sourceText='';
  const suffix=name.split('.').pop().toLowerCase();
  if(suffix==='txt'){mime='text/plain';sourceText=await file.text()}
  else if(['pptx','docx'].includes(suffix)){
   if(!window.JSZip)throw Error('Document parser unavailable. Convert the file to PDF or take a screenshot.');
   const zip=await window.JSZip.loadAsync(file),parts=[];
   const names=Object.keys(zip.files).filter(p=>!zip.files[p].dir&&(suffix==='docx'?p==='word/document.xml':(p.startsWith('ppt/slides/slide')&&p.endsWith('.xml')))).sort((a,b)=>parseInt(a.split('slide').pop())-parseInt(b.split('slide').pop()));
   for(const path of names.slice(0,80)){const text=decodeXMLText(await zip.files[path].async('string'));if(text)parts.push(text)}
   sourceText=parts.join('\n\n').slice(0,22000);mime='text/plain';
   if(!sourceText.trim())throw Error('No selectable text found. Export to PDF to include slide images or annotations.');
  }else if(suffix==='pdf'||mime==='application/pdf'){
   mime='application/pdf';data=await readFileBase64(file);
  }else if(file.type.startsWith('image/')||['jpg','jpeg','png','webp','heic','heif'].includes(suffix)){
   mime='image/jpeg';data=await compressNoteImage(file);
  }else throw Error('Choose a photo, PDF, DOCX, PPTX, or TXT file.');
  aiSourceStatus='Transcribing study notes…';render();
  const {data:result,error}=await client.functions.invoke('analyze-study-material',{body:{name,mimeType:mime,data,text:sourceText}});
  if(error){let msg=error.message;try{const detail=await error.context?.json?.();if(detail?.error)msg=detail.error}catch{}throw Error(msg)}
  if(!result?.transcription)throw Error('No readable study notes were found.');
  aiSourceName=name;aiSourceText=result.transcription;aiSourceStatus='✓ Notes extracted. Review the text before creating your lesson.'+(result.cautions?.length?' Check: '+result.cautions.join('; '):'');
  if(!userPrompt)userPrompt='Teach the key concepts from '+name.split('.').slice(0,-1).join('.')+' from basics to advanced ICU practice';
  render();
 }catch(err){aiSourceStatus='Could not read document: '+(err?.message||'Unknown error');render()}
 finally{aiSourceBusy=false}
}
if($('studyfile'))$('studyfile').addEventListener('change',e=>{const file=e.target.files?.[0];if(file)analyzeStudyFile(file)});
if($('studycamera'))$('studycamera').addEventListener('change',e=>{const file=e.target.files?.[0];if(file)analyzeStudyFile(file)});
if($('sourcetext'))$('sourcetext').addEventListener('input',e=>{aiSourceText=e.target.value});
on('clearsource',()=>{aiSourceText='';aiSourceName='';aiSourceStatus='';render()});
if($('aiform'))$('aiform').addEventListener('submit',async e=>{
 e.preventDefault();if(aiBusy)return;
 const prompt=$('aiprompt').value.trim()||('Explain the concepts from '+aiSourceName),module=$('aimodule').value,include=$('aiinclude').value.trim();
 if(prompt.length<5)return;
 if($('sourcetext'))aiSourceText=$('sourcetext').value.trim();
 userPrompt=prompt;lessonInclude=include;aiBusy=true;aiDraft=null;aiError='';
 const btn=$('aigenerate'),status=$('aistatus');
 btn.disabled=true;btn.textContent='Generating lesson and quiz…';
 status.textContent='Building explanations, concept illustration and practice questions…';
 try{
  const {data,error}=await client.functions.invoke('generate-lesson',{body:{mode:'lesson',topic:prompt,module:L(module)?.title||'',include,sourceText:aiSourceText,sourceName:aiSourceName}});
  if(error){let message=error.message||'Generation failed.';try{const detail=await error.context?.json?.();if(detail?.error)message=detail.error}catch{}throw Error(message)}
  if(!data?.lesson?.body)throw Error(data?.error||'AI returned no complete lesson.');
  aiDraft={...data.lesson,module,sourceName:aiSourceName};aiBusy=false;render();document.querySelector('.revision-panel')?.scrollIntoView?.({behavior:'smooth',block:'nearest'});
 }catch(err){aiBusy=false;btn.disabled=false;btn.textContent='✦ Generate lesson + quiz + illustration';status.textContent='Could not generate: '+err.message}
});
function readDraftEdits(){
 if(!aiDraft)return;
 aiDraft.title=$('aititle')?.value?.trim()||aiDraft.title;
 aiDraft.summary=$('aisummary')?.value?.trim()||aiDraft.summary;
 aiDraft.body=$('aibody')?.value?.trim()||aiDraft.body;
 aiDraft.module=$('aimodule')?.value||aiDraft.module;
}
function discardDraft(){
 if(aiBusy)return;
 if(!confirm('Discard the unsaved lesson? This will not change your saved modules.'))return;
 aiDraft=null;userPrompt='';lessonInclude='';aiError='';render();notify('Draft discarded; nothing was saved');
}
on('aidiscard',discardDraft);
on('aidiscardbottom',discardDraft);
async function updateDraft(mode,revision=''){
 if(!aiDraft||aiBusy)return;
 readDraftEdits();
 const previous=JSON.parse(JSON.stringify(aiDraft));
 aiBusy=true;aiError='';render();
 if($('aistatus'))$('aistatus').textContent=mode==='revise'?'Rewriting your lesson and quiz…':'Generating 10 additional questions…';
 try{
  const {data,error}=await client.functions.invoke('generate-lesson',{body:{mode,topic:userPrompt||previous.title,module:L(previous.module)?.title||'',include:lessonInclude,revision,draft:previous}});
  if(error){
   let message=error.message||'Could not update the draft';
   try{const detail=await error.context?.json?.();if(detail?.error)message=detail.error}catch{}
   throw new Error(message);
  }
  if(mode==='revise'){
   if(!data?.lesson?.body)throw new Error(data?.error||'No revised lesson returned');
   aiDraft={...data.lesson,module:previous.module};
  }else{
   if(!Array.isArray(data?.questions)||!data.questions.length)throw new Error(data?.error||'No questions returned');
   aiDraft={...previous,questions:[...(previous.questions||[]),...data.questions].slice(0,40)};
  }
  aiBusy=false;render();
  document.querySelector('.revision-panel')?.scrollIntoView?.({behavior:'smooth',block:'nearest'});
 }catch(err){
  aiDraft=previous;aiBusy=false;aiError=err.message||'The draft could not be updated';
  render();if($('aistatus'))$('aistatus').textContent='Draft unchanged: '+aiError;
  notify('Draft unchanged. '+aiError);
 }
}
if($('aireviseform'))$('aireviseform').addEventListener('submit',async e=>{
 e.preventDefault();
 const instruction=$('airevision').value.trim();
 if(instruction.length>=5)await updateDraft('revise',instruction);
});
on('aimore',()=>updateDraft('more_questions'));
on('aisave',()=>{
 if(!aiDraft||!Array.isArray(aiDraft.questions)||aiDraft.questions.length===0)return;
 const title=$('aititle').value.trim(),summary=$('aisummary').value.trim(),body=$('aibody').value.trim(),module=$('aimodule').value;
 if(!title||!body||!L(module)){notify('Please complete the lesson and choose a module');return}
 readDraftEdits();
 const id=crypto.randomUUID?.()||String(Date.now());
 const valid=aiDraft.questions.filter(q=>q&&typeof q.question==='string'&&Array.isArray(q.options)&&q.options.length===4&&Number.isInteger(q.correctIndex)&&q.correctIndex>=0&&q.correctIndex<4&&typeof q.rationale==='string');
 if(!valid.length){notify('No usable quiz questions to save. Generate again.');return}
 workspace.custom.push({id,module,title,summary,body,diagram:aiDraft.diagram||null,generated:true,sourceName:aiDraft.sourceName||''});
 workspace.customQuestions=workspace.customQuestions||[];
 valid.forEach((q,i)=>workspace.customQuestions.push({id:'ai-'+id+'-'+i,sourceLessonId:id,module,question:q.question,options:q.options,correctIndex:q.correctIndex,rationale:q.rationale}));
 mutate();aiDraft=null;userPrompt='';lessonInclude='';aiError='';render();notify('Lesson and '+valid.length+' questions saved ✓');
});

on('resume',()=>{if(returnToReading())return;selectedModule=recommended().id;selectedLesson=0;goto('lesson')});on('recs',()=>{selectedModule=recommended().id;selectedLesson=0;goto('lesson')});on('casego',()=>goto('cases'));on('moduleback',()=>{rememberReading();window.AudioLessonReader?.stop();selectedLesson=-1;render()});on('prevlesson',()=>{window.AudioLessonReader?.stop();selectedLesson--;render();resetReadingPosition();scrollTo(0,0)});on('nextlesson',()=>{window.AudioLessonReader?.stop();selectedLesson++;render();resetReadingPosition();scrollTo(0,0)});on('completelesson',()=>{const k=key(selectedModule,selectedLesson);if(!workspace.completed.includes(k)){workspace.completed.push(k);mutate();notify('Lesson completed ✓')}render()});on('savenotes',()=>{workspace.notes[key(selectedModule,selectedLesson)]=$('lessonnotes').value;rememberReading();mutate();notify('Notes saved')});on('nextquestion',()=>{quiz.index=pickQuestion(quiz.mid);quizChoice=null;render()});on('studythis',()=>{selectedModule=getQuestion(quiz.index)[0];selectedLesson=0;goto('lesson')});on('nextcase',()=>{caseIndex=(caseIndex+1)%CASES.length;caseChoice=null;render()});on('changepassword',async()=>{const p=$('newpassword').value;if(p.length<8){notify('Choose at least 8 characters');return}const {error}=await client.auth.updateUser({password:p});if(error)notify(error.message);else{recovering=false;notify('Password updated successfully')}});on('export',()=>{const blob=new Blob([JSON.stringify({version:1,data:workspace},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='critical-care-academy-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});on('importbtn',()=>$('importfile').click());if($('importfile'))$('importfile').addEventListener('change',async e=>{try{const obj=JSON.parse(await e.target.files[0].text());if(!obj?.data||!Array.isArray(obj.data.completed)||!Array.isArray(obj.data.attempts)||!Array.isArray(obj.data.custom))throw Error('Invalid backup file');if(!confirm('Replace your current workspace with the imported backup?'))return;workspace={...DEFAULT(),...obj.data,updated:Date.now()};mutate();goto('home');notify('Backup imported')}catch(err){notify('Import failed: '+err.message)}});
if($('addlesson'))$('addlesson').addEventListener('submit',e=>{e.preventDefault();const fd=new FormData(e.target);let t=String(fd.get('title')||'').trim(),body=String(fd.get('body')||'').trim();if(!t||!body)return;workspace.custom.push({id:crypto.randomUUID?.()||String(Date.now()),module:fd.get('module'),title:t,summary:String(fd.get('summary')||''),body});mutate();render();notify('Personal lesson added')});}
function renderAuth(){
  const isReset=authMode==='reset';
  const title=isReset?'Reset your password':'Welcome back';
  $('root').innerHTML=`<div class="authwrap"><div class="authcard"><div class="brandmark brandmark-logo"><img src="./icon.svg?v=9" alt="Critical Care Academy" width="56" height="56"/></div><h1>${title}</h1><p>Critical Care Academy · SICU / CVICU learning</p><form id="authform"><div class="formrow"><label>Email address</label><input class="field" id="email" type="email" required autocomplete="email"/></div>${!isReset?`<div class="formrow"><label>Password</label><input class="field" id="password" type="password" required minlength="6" autocomplete="current-password"/></div>`:''}<div id="authmessage" aria-live="polite"></div><button type="submit" class="btn" style="width:100%;margin-top:16px" id="authsubmit">${isReset?'Email password-reset link':'Log in'}</button></form><div class="row" style="margin-top:18px">${isReset?'<button class="iconlink" id="backlogin">Back to login</button>':'<button class="iconlink" id="forgot">Forgot password?</button>'}</div><div class="notice">Invitation-only learning platform. Accounts are created by invitation, not public sign-up.</div><div class="tiny muted" style="margin-top:14px">Hosted on GitHub Pages and Supabase.</div></div></div>`;
  if($('forgot'))$('forgot').onclick=()=>{authMode='reset';renderAuth()};
  if($('backlogin'))$('backlogin').onclick=()=>{authMode='login';renderAuth()};
  $('authform').onsubmit=async e=>{
    e.preventDefault();
    const email=$('email').value.trim(),pass=$('password')?.value||'',msg=$('authmessage'),btn=$('authsubmit');
    btn.disabled=true;
    msg.innerHTML='<div class="notice">Connecting securely…</div>';
    try{
      const r=isReset
        ?await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname})
        :await client.auth.signInWithPassword({email,password:pass});
      if(r.error)throw r.error;
      msg.innerHTML='<div class="success">'+(isReset?'Check your email for a password-reset link.':'Signed in successfully')+'</div>';
    }catch(err){msg.innerHTML=`<div class="error">${esc(err.message)}</div>`}
    finally{btn.disabled=false}
  };
}
async function init(){if(!client){$('root').innerHTML='<div class="authwrap"><div class="authcard"><h2>Could not load the authentication library.</h2><p>Check your internet connection and refresh. The academy needs Supabase to sign in.</p></div></div>';return}const {data:{session},error}=await client.auth.getSession();if(error)console.error(error);user=session?.user||null;if(user){render();await load()}else renderAuth();client.auth.onAuthStateChange((_event,session)=>{if(_event==='PASSWORD_RECOVERY'){recovering=true;view='settings';render();notify('Open Settings to set a new password');return}const id=session?.user?.id;if(id&&id!==user?.id){user=session.user;workspace=DEFAULT();render();setTimeout(()=>load(),0)}else if(!id&&user){user=null;workspace=DEFAULT();render()}})}
init().catch(err=>{
 console.error('Academy startup failed',err);
 const root=$('root');
 if(root)root.innerHTML='<main class="authwrap"><div class="authcard"><h1>Unable to start the Academy</h1><p>Your progress has not been deleted. Try refreshing this page.</p><p class="tiny muted">'+esc(err?.message||'Unexpected startup error')+'</p><button class="btn" id="force-refresh">Try again</button></div></main>';
 if($('force-refresh'))$('force-refresh').onclick=()=>location.reload();
});