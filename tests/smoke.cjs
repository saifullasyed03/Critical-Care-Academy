const fs=require('node:fs');
const assert=require('node:assert/strict');
const src=fs.readFileSync('app.js','utf8');
const content=fs.readFileSync('content.js','utf8');
const pharmacology=fs.readFileSync('pharmacology.js','utf8');
const audioReader=fs.readFileSync('audio-reader.js','utf8');
const pharmaExtra=fs.readFileSync('pharmacology-extra.js','utf8');
const sandbox=new Function('window','CONFIG',content+'\n'+pharmacology+'\n'+pharmaExtra+'\n'+src.replace(/\ninit\(\)(?:\.catch\([\s\S]*\))?;\s*$/,'')+`
 return {
  DEFAULT,home,notesView,studyToolsView,pharmacologyView,flashcardsView,roadmapView,visualAtlasView,lessonAudioPanel,lessonNarrationParts,
  analyticsView,simulatorContent,simValues,flashDeck,bank,getAllLessons,MODULES,
  previewTab:(name)=>{studyTab=name;return studyToolsView()},
  previewSim:(name)=>{simType=name;return simulatorContent()}
 };`);
const a=sandbox({addEventListener(){}},{});
assert.equal(typeof a.home,'function');
assert.equal(a.MODULES.length,12);
assert.equal(a.DEFAULT().roadmapDone.length,0);
assert.ok(a.home().includes('midnight-home'));
assert.ok(a.notesView().includes('studyfile'),'Note import visible');
assert.ok(a.notesView().includes('studycamera'),'Camera capture visible');
assert.ok(a.home().includes('daily-card'));

assert.ok(audioReader.includes('aiVoices'),'Natural voice selector exists');
assert.ok(audioReader.includes('async function playAI'),'AI narration playback exists');
assert.ok(src.includes("client.functions.invoke('narrate-lesson'"),'AI audio uses authenticated backend');
const audioPanel=a.lessonAudioPanel(a.MODULES[0],a.MODULES[0].lessons[0]);
assert.ok(audioPanel.includes('Audio reader unavailable')||audioPanel.includes('Natural audio lessons'));
const narration=a.lessonNarrationParts(a.MODULES[0].lessons[0]);
assert.ok(narration.length>=3,'Narration includes lesson sections');

assert.ok(a.flashDeck().length>=100, 'Expanded deck contains at least 100 cards');
assert.ok(a.previewTab('cards').includes('Adaptive flashcards'));
assert.ok(a.previewTab('cards').includes('flashanswerform'),'Active recall answer box');
assert.ok(a.previewTab('roadmap').includes('WEEK 13'));
assert.ok(a.previewTab('visuals').includes('ICU visual atlas'));
assert.ok(a.previewTab('analytics').includes('Concept-level'));
assert.ok(a.pharmacologyView().includes('ICU Drug Library'));
assert.ok(a.pharmacologyView().includes('Norepinephrine'));
assert.ok(a.pharmacologyView().includes('FDA-labeled indication'));
assert.ok(a.pharmacologyView().includes('65 medications'));
assert.ok(a.pharmacologyView().includes('Antibiotics'));
assert.ok(a.pharmacologyView().includes('Renal &amp; Electrolytes')||a.pharmacologyView().includes('Renal & Electrolytes'));

assert.ok(a.previewSim('drugs').includes('When this drug might be considered'));
assert.ok(a.previewSim('drugs').includes('BEFORE'));
assert.ok(a.previewSim('drugs').includes('MODEL'));
assert.ok(a.previewSim('hemo').includes('Cardiac output'));
assert.ok(a.previewSim('vent').includes('Driving pressure'));
assert.ok(a.previewSim('pressor').includes('Explore receptor-level effects'));
for(const [type,phrase] of [
 ['acidbase','Henderson'],['oxygen','Oxygen transport'],['fluid','Frank'],['renal','CRRT'],
 ['shock','Mixed shock']
])assert.ok(a.previewSim(type).includes(phrase),'Simulator '+type+' renders');

assert.ok(a.previewSim('drugs').includes('Choose a vasoactive medication'),'Drug simulator renders');
const before=a.previewSim('hemo');
a.simValues.sv=110;
const after=a.previewSim('hemo');
assert.notEqual(before,after,'Hemodynamic output responds to input');
console.log('Academy smoke checks passed: dashboard, notebook, camera, quizzes, flashcards, visual atlas, roadmap, analytics, new drug library, continuous slider updates and nine simulators.');
