import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {preferences,recommendations,rhythm,itinerary,prepare,progressOf} from '../journey-engine.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const ctx=vm.createContext({});
vm.runInContext([...read('index.html').matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('root.Curriculum=data'))[1],ctx);
for(const file of ['study-content.js','imported-questions.js','adaptive.js'])vm.runInContext(read(file),ctx);
const {Adaptive:A,Curriculum:C}=ctx;
const date='2026-12-16',week='2026-12-14';
const clean=p=>preferences(p,C.subjects);
const p=clean({subjects:['portugues','matematica','not-in-bank'],needs:['work','recover','attendance','opportunities','internet'],styles:['simple']});
test('changing goals, multiple barriers, absent resources and no stale choices',()=>{
 assert.deepEqual(p.subjects,['portugues','matematica']);
 assert.deepEqual(rhythm(p),{minutes:5,sessions:2});
 assert.deepEqual(rhythm(clean({...p,minutes:15,sessions:4})),{minutes:15,sessions:4});
 assert.deepEqual(rhythm(clean()),{minutes:null,sessions:null});
 assert.equal(clean({tutor:true,styles:['other']}).tutor,false);
 assert.deepEqual(recommendations(p,page=>page!=='apoio').map(a=>a.page),['oportunidades','rotina']);
 assert.deepEqual(recommendations(p,()=>false),[]);
 assert.deepEqual(itinerary(A,A.blank(),p,date,week).targets,[]);
});
test('real activities for every grade and subject, only valid questions, no preview writes',()=>{
 for(let grade=1;grade<=12;grade++){
  const s=A.load({version:1,profile:{name:'Ana',age:13,grade,difficulties:['matematica']}});
  const snapshot=JSON.stringify(s);
  for(const subject of A.subjects(s)){
   const choices=clean({...p,subjects:[subject.id],minutes:15});
   const target=itinerary(A,s,choices,date,week).targets[0];
   assert.equal(target.unit.subject,subject.id);
   const {plan}=prepare(A,s,choices,date,target);
   assert.equal(plan.unitId,target.unit.id);
   const ids=[plan.exampleId,...plan.questionIds],levels=ids.map(id=>A.levels.indexOf(A.question(id).level));
   assert.deepEqual(levels,[...levels].sort());
   assert.ok(ids.every(id=>A.question(id).minGrade<=grade));
   assert.ok(A.load({...s,plan}).plan);
  }
  assert.equal(JSON.stringify(s),snapshot);
 }
});
test('resume, week of completion and rotation between selected subjects',()=>{
 const s=A.load({version:2,selectedGrade:7});
 const path=()=>itinerary(A,s,p,date,week);
 const target=path().targets[0];assert.equal(target.unit.subject,'portugues');
 s.plan=prepare(A,s,p,date,target).plan;
 assert.equal(s.plan.questionIds.length,1);
 s.plan.started=true;s.plan.date='2026-12-03';s.plan.reviewed=true;
 assert.equal(progressOf(path().targets[0].plan),1);
 s.plan.answeredIds=[...s.plan.questionIds];s.plan.finished=true;s.plan.finishedOn=date;
 assert.equal(progressOf(s.plan),3);assert.equal(path().weekly,1);
 assert.equal(path().targets[0].unit.subject,'matematica');
 assert.equal(A.load(s).plan.finishedOn,date);
});

test('time budgets size the sequence and more practice respects the study limit',()=>{
 const s=A.load({version:2,selectedGrade:7});
 const target=itinerary(A,s,p,date,week).targets[0];
 const planned=(minutes,styles=[])=>prepare(A,s,{...p,minutes,styles},date,target).plan;
 for(const minutes of [5,10,15]){
  const plan=planned(minutes);
  assert.equal(plan.questionIds.length,minutes/5);
  assert.ok(plan.estimatedMinutes<=minutes);
 }
 assert.equal(planned(5,['practice']).questionIds.length,2);
 assert.equal(planned(15,['practice']).questionIds.length,3);
});
