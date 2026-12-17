// Only educational choices. Never copy these into learner_backups or a support request.
export const needs = {
 recover:'Recuperar conteúdos', internet:'Internet limitada', work:'Conciliar trabalho e estudos',
 attendance:'Dificuldade para ir à escola', opportunities:'Orientação sobre oportunidades',
 resources:'Acesso a materiais ou transporte'
};
export const styles = {simple:'Passos curtos', example:'Exemplos resolvidos', practice:'Mais exercícios'};
export function preferences(raw, subjects){
 const selected=(key,allowed)=>Array.isArray(raw?.[key])?[...new Set(raw[key].filter(x=>allowed.includes(x)))]:[];
 const formats=selected('styles',Object.keys(styles));
 return {
  minutes:[5,10,15].includes(raw?.minutes)?raw.minutes:null,
  sessions:Number.isInteger(raw?.sessions)&&raw.sessions>=1&&raw.sessions<=7?raw.sessions:null,
  subjects:selected('subjects',subjects.map(s=>s.id)),
  needs:selected('needs',Object.keys(needs)),
  styles:formats,tutor:formats.length>0&&raw?.tutor===true
 };
}

export function rhythm(p){
 const short=p.needs.includes('work')||p.needs.includes('recover');
 const minutes=p.minutes??(short?5:null);
 return {minutes,sessions:p.sessions??(short||minutes===5?2:null)};
}

// The first applicable reason for each destination wins. Missing destinations are omitted.
export const rules=[
 ['apoio','Pedir apoio','Converse com a escola sobre formas de manter a frequência.',p=>p.needs.includes('attendance')],
 ['oportunidades','Ver oportunidades','Você pediu orientação. Consulte materiais gratuitos e critérios nos canais oficiais.',p=>p.needs.includes('opportunities')],
 ['oportunidades','Conhecer recursos','Veja materiais gratuitos e onde consultar os programas educacionais.',p=>p.needs.includes('resources')],
 ['apoio','Conversar com a escola','Peça orientação sobre transporte e materiais disponíveis na sua rede.',p=>p.needs.includes('resources')],
 ['apoio','Pedir ajuda com a matéria','Um professor pode orientar a revisão que você escolheu.',p=>p.needs.includes('recover')||p.subjects.length],
 ['rotina','Organizar horários','Encaixe blocos curtos nos intervalos disponíveis entre trabalho e estudo.',p=>p.needs.includes('work')],
 ['rotina','Ajustar rotina','Reserve horários que caibam no tempo que você escolheu.',p=>!!rhythm(p).minutes],
 ['apoio','Rede de Apoio','Converse sobre uma dúvida ou peça orientação.',()=>true],
 ['rotina','Planejar a semana','Organize blocos de estudo e pausas quando quiser.',()=>true]
];
export function recommendations(p,available,config=rules){
 const actions=new Map();
 for(const [page,title,reason,when] of config){
  if(available(page)&&!actions.has(page)&&when(p))actions.set(page,{page,title,reason});
 }
 return [...actions.values()];
}

export function progressOf(plan){
 if(!plan)return 0;
 if(plan.finished)return 3;
 if(!plan.reviewed)return 0;
 return plan.questionIds.every(id=>plan.answeredIds.includes(id))?2:1;
}

export function itinerary(A,s,p,date,week){
 const completed=[...s.planHistory,s.plan].filter(x=>x?.finished);
 const weekly=completed.filter(x=>(x.finishedOn||x.date)>=week&&(x.finishedOn||x.date)<=date);
 const order=A.recommend(s,date);
 const selected=p.subjects.filter(id=>order.some(r=>r.id===id));
 const ids=selected.length?selected:order.map(r=>r.id);
 const active=s.plan?.started&&!s.plan.finished?s.plan:null;
 // Rotate chosen subjects with use, without requiring consecutive days.
 const count=id=>weekly.filter(x=>x.subject===id).length;
 ids.sort((a,b)=>count(a)-count(b));
 const targets=[];
 for(const id of ids){
  const paths=A.learningPath(s,id,date);
  const usable=u=>new Set(u.questionIds.filter(qid=>{
   const q=A.question(qid);
   return q&&q.minGrade<=A.schoolYear(s)&&q.band===A.band(A.schoolYear(s));
  }).map(A.canonical)).size>=2;
  const units=paths.filter(x=>usable(x.unit));
  if(!units.length)continue;
  const finished=u=>completed.some(plan=>plan.unitId===u.id);
  const target=units.find(x=>!x.unit.supplemental&&(!finished(x.unit)||x.stats.status==='Reforçar'))||units[0];
  const base=target.prerequisites.find(x=>usable(x.unit)&&!finished(x.unit)&&!x.stats.mastered);
  const review=p.needs.includes('recover')||selected.includes(id);
  const first=review&&base?base.unit:target.unit;
  const reason=first!==target.unit?'Esta base ajuda a entender “'+target.unit.title+'”.':
   selected.includes(id)?'Você escolheu reforçar esta matéria. '+target.reason:target.reason;
  targets.push({unit:first,reason,review,goal:target.unit});
  if(!selected.length&&targets.length===2)break;
 }
 const current=active&&A.unit(active.unitId);
 if(current){
  const i=targets.findIndex(t=>t.unit.id===current.id);
  if(i>=0)targets.splice(i,1);
  targets.unshift({unit:current,goal:current,plan:active,reason:'Seu estudo ficou salvo. Retome de onde parou.'});
 }
 return {targets,weekly:weekly.length,recent:completed.slice(-5).reverse()};
}

// Prepare on a copy so previewing a recommendation never mutates the student's history.
export function prepare(A,s,p,date,target){
 const working={...s,preferences:{...s.preferences},presentations:[...s.presentations]};
 const time=rhythm(p).minutes??A.minutes(s);
 working.preferences.minutes=time;
 const u=target.unit;
 const capacity=time/5+(p.styles.includes('practice')?1:0);
 const plan=A.makePlan(working,u.subject,date,'auto',u.id,{gradual:target.review||p.styles.includes('simple'),capacity});
 if(!plan)return null;
 if(target.review)plan.recovery=true;
 return {plan,presentations:working.presentations};
}
