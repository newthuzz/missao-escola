const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),ctx=vm.createContext({});
const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
vm.runInContext(scripts.find(s=>s.includes('root.Curriculum=data')),ctx);for(const name of ['study-content.js','adaptive.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),ctx);
vm.runInContext(scripts.find(s=>s.includes('const ISLAND_XP =')),ctx);
const A=ctx.Adaptive,J=ctx.Journey,day='2026-11-05',copy=x=>JSON.parse(JSON.stringify(x));
test('new visitors never receive presumed content or an automatic year',()=>{const s=A.blank();assert.equal(A.schoolYear(s),null);assert.equal(A.subjects(s).length,0);assert.equal(A.eligible(s,'matematica').length,0);assert.equal(A.select(s,'matematica',day),null);assert.equal(A.makePlan(s,'matematica',day),null);assert.equal(A.studyState(s,day).status,'needs-grade');for(const value of [null,'',0,13,2.5,'bad'])assert.equal(A.setGrade(s,value),false);});
test('lightweight year persists without invented age or name; existing profile stays compatible',()=>{const s=A.blank();A.setGrade(s,'5');assert.equal(s.profile,null);assert.equal(A.schoolYear(A.load(copy(s))),5);s.profile=A.profileInput({name:'Teste',age:13,grade:7,difficulties:[]});assert.equal(A.schoolYear(A.load(copy(s))),7);A.setGrade(s,10);assert.equal(s.profile.grade,10);assert.equal(A.schoolYear(A.load(copy(s))),10);});
test('changing year archives the old sequence and preserves learning observations',()=>{const s=A.blank();A.setGrade(s,7);s.plan=A.makePlan(s,'matematica',day);const old=copy(s.plan);A.observe(s,A.question(s.plan.questionIds[0]),false,day);A.setGrade(s,3);assert.equal(s.plan,null);assert.equal(s.planHistory.length,1);assert.equal(s.observations.length,1);const restored=A.load(copy(s));assert.equal(restored.planHistory[0].grade,7);assert.equal(restored.planHistory[0].questionIds.join(','),old.questionIds.join(','));assert.equal(restored.observations[0].grade,7);assert.ok(A.makePlan(restored,'matematica',day).questionIds.every(id=>A.question(id).band==='f1'));});
test('resume state retains pending questions across reload and day boundaries',()=>{const s=A.blank();A.setGrade(s,7);s.plan=A.makePlan(s,'matematica',day);s.plan.started=s.plan.reviewed=true;s.plan.answeredIds=[s.plan.questionIds[0]];s.plan.attempts={[s.plan.questionIds[1]]:{firstAnswer:1,helped:true,wrongChoices:[1],confidence:'unsure'}};const restored=A.load(copy(s)),state=A.studyState(restored,'2026-11-06');assert.equal(state.subject,'matematica');assert.equal(state.nextQuestionId,s.plan.questionIds[1]);assert.equal(state.status,'in-progress');assert.equal(restored.plan.attempts[s.plan.questionIds[1]].helped,true);restored.plan.finished=true;assert.equal(A.studyState(A.load(copy(restored)),day).status,'completed');});
test('completion rewards remain centralized and idempotent; a repeated question never pays twice',()=>{const s=J.blank();assert.equal(J.xp(s),0);assert.equal(J.activity(s,'questao','matematica',day,'test-question'),true);const first=J.xp(s);assert.equal(J.activity(s,'questao','matematica',day,'test-question'),false);assert.equal(J.xp(s),first);assert.equal(J.activity(s,'fim','matematica',day),true);const finished=J.xp(s);assert.equal(J.missionDone(s,'central',day),true);assert.equal(J.activity(s,'fim','matematica',day),false);assert.equal(J.xp(s),finished);});

test('confirming the year migrates a compatible legacy guest plan without restarting it',()=>{const s=A.blank();A.setGrade(s,7);const p=A.makePlan(s,'matematica',day);p.started=p.reviewed=true;delete p.grade;delete p.earnedXP;const legacy=A.load({version:2,plan:p});assert.equal(A.schoolYear(legacy),null);assert.equal(legacy.plan.legacyXP,true);A.setGrade(legacy,7);assert.equal(legacy.plan.exampleId,p.exampleId);assert.equal(legacy.plan.started,true);assert.equal(legacy.planHistory.length,0);});

test('daily missions keep fixed activities and rotate three different choices every eight local hours',()=>{
 const start=new Date(2026,10,5);
 const morning=new Date(2026,10,5,8);
 const afternoon=new Date(2026,10,5,16);
 const rounds=[start,morning,afternoon].map(date=>J.missionSchedule(date));
 assert.equal(J.fixedMissions.length,5);
 assert.deepEqual(rounds.map(round=>round.rotating.length),[3,3,3]);
 assert.equal(new Set(rounds.flatMap(round=>Array.from(round.rotating,mission=>mission.id))).size,9);
 assert.equal(+rounds[0].next,+morning);
 assert.equal(+rounds[1].next,+afternoon);
 assert.equal(+rounds[2].next,+new Date(2026,10,6));
 assert.deepEqual(J.missionSchedule(new Date(+morning-1)).rotating,rounds[0].rotating);
 assert.deepEqual(J.missionSchedule(new Date(+morning+3000)).rotating,rounds[1].rotating);
});

test('rotating mission XP survives rotation and cannot be claimed twice or outside its round',()=>{
 const start=new Date(2026,10,5,7,59,59);
 const board=J.missionSchedule(start);
 const mission=board.rotating[0];
 const progress=J.blank();
 assert.equal(J.completeMission(progress,mission.id,board.day,start),true);
 assert.equal(J.completeMission(progress,mission.id,board.day,start),false);
 assert.equal(J.completeMission(progress,board.rotating[1].id,board.day,board.next),false);
 const restored=J.load(copy(progress),null,board.day);
 assert.equal(J.missionDone(restored,mission.id,board.day),true);
 assert.equal(J.dayXP(restored,board.day),mission.xp);
 assert.equal(J.completeMission(restored,'organizar',board.day,board.next),true);
});
