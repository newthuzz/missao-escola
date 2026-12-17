// A view of the existing learner, never a second record of progress.
const map=document.createElement('section');
map.id='stellar-map';
map.className='surface-card';
map.setAttribute('aria-label','Mapa estelar');
let selected=0, routes=[], list=false, manualView=false;
const read=key=>{try{return localStorage.getItem(key);}catch{return null;}};
const store=(key,value)=>{try{localStorage.setItem(key,value);}catch{}};
const qualities={auto:'Automático',low:'Econômico',standard:'Padrão',high:'Elevado'};
const saved=read('missao-quality');
let quality=Object.hasOwn(qualities,saved)?saved:'auto',limited=false;
export function graphics(internet){
 limited=internet;
 const low=quality==='low'||quality==='auto'&&(internet||!!navigator.connection?.saveData);
 if(!manualView)list=low||matchMedia('(max-width:540px)').matches;
 if(document.body.dataset.quality!==quality||document.body.classList.contains('journey-light')!==low){
  document.body.dataset.quality=quality;
  document.body.classList.toggle('journey-light',low);
  window.dispatchEvent(new CustomEvent('missao-light-mode',{detail:low}));
 }
}
const action=(label,run)=>({label,run});
const page=(name,label)=>action(label,()=>navigate(name));
const topic=unit=>subjectName(unit.subject)+' · '+unit.title;
function details(route){
 return `<h3>${esc(route.name)}</h3><p>${esc(route.description)}</p>
 <div class="star-actions">${route.actions.map((a,i)=>`<button type="button" data-fly="${i}" class="${i?'outline':'primary'}-button">${esc(a.label)}</button>`).join('')}</div>`;
}
function paint(){
 const route=routes[selected];
 if(!route)return;
 map.innerHTML=`<header><div><span class="section-kicker"><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" style="vertical-align:middle;margin-right:.5rem"><path d="M6 13Q11 2 22 2Q22 13 11 18ZM8 10H3L1 15L6 13M14 16V21L9 23L11 18M7 17L3 21"/><circle cx="15" cy="9" r="2"/></svg>MINHA NAVE · NÍVEL ${J.progress(progress).level}</span>
 <h2 tabindex="-1">Mapa estelar</h2></div>
 <div class="star-tools"><button type="button" class="outline-button" data-layout>${list?'Ver mapa':'Ver lista'}</button>
 <label>Qualidade visual<select id="star-quality">${Object.entries(qualities).map(([key,text])=>`<option value="${key}" ${quality===key?'selected':''}>${text}</option>`).join('')}</select></label></div></header>
 <p>Seu progresso continua aqui. Vamos reorganizar sua jornada?</p>
 <div class="star-routes ${list?'star-list':''}">${routes.map((r,i)=>`<button type="button" data-star="${i}" aria-pressed="${i===selected}" aria-controls="star-detail"><span aria-hidden="true" class="star-orb"></span>${esc(r.title)}</button>`).join('')}</div>
 <section id="star-detail" aria-live="polite">${details(route)}</section>
 <footer>Nenhum aluno deve ficar para trás. <span>O combustível mostra o que você já fez. Você pode explorar qualquer rota.</span></footer>`;
}
map.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 if(b.hasAttribute('data-fly'))return routes[selected].actions[Number(b.dataset.fly)].run();
 if(b.hasAttribute('data-layout')){
  manualView=true;list=!list;paint();map.querySelector('[data-layout]').focus();return;
 }
 if(!b.hasAttribute('data-star')||selected===Number(b.dataset.star))return;
 map.querySelector('[aria-pressed=true]').setAttribute('aria-pressed','false');
 selected=Number(b.dataset.star);
 b.setAttribute('aria-pressed','true');
 map.querySelector('#star-detail').innerHTML=details(routes[selected]);
});
map.addEventListener('change',e=>{
 if(e.target.id!=='star-quality')return;
 quality=e.target.value;store('missao-quality',quality);manualView=false;
 graphics(limited);paint();$('star-quality').focus({preventScroll:true});
});
document.querySelector('[data-voyage-resume]').addEventListener('click',()=>{
 selected=0;paint();
 map.scrollIntoView({block:'start',behavior:'instant'});map.querySelector('h2')?.focus({preventScroll:true});
});
export function clearMap(){routes=[];selected=0;map.replaceChildren();map.remove();}
export function drawMap(panel,targets,start,restore){
 if(!map.isConnected)panel.before(map);
 const plans=[learner.plan,...learner.planHistory.slice().reverse()].filter(p=>p&&A.unit(p.unitId));
 const pending=plans.filter(p=>p.started&&!p.finished&&p.grade===A.schoolYear(learner));
 const done=plans.filter(p=>p.finished);
 const active=pending[0],next=targets.find(t=>!t.plan),unit=active&&A.unit(active.unitId);
 const learned=[...new Set(done.map(p=>p.unitId))].map(A.unit);
 const review=next?.review?next.unit:learned.find(u=>A.unitsFor(learner,u.subject).includes(u))||next?.unit||unit;
 const study=page('aprendizagem','Escolher estudo');
 const support=page('apoio','Pedir ajuda');
 const routine=page('rotina','Rever planejamento');
 const again=u=>action('Revisar '+u.title,()=>start({unit:u,review:true}));
 const open=p=>p===learner.plan?start({plan:p,unit:A.unit(p.unitId)}):restore(p);
 const resume=active?action('Continuar estudo',()=>open(active)):next?action('Começar estudo',()=>start(next)):study;
 const fuel=active?active.answeredIds.length+Number(active.reviewed):0;
 routes=[
  {title:'Retomada',name:unit?topic(unit):'Escolha seu próximo passo',
   description:active?'Combustível · '+fuel+' de '+(active.questionIds.length+1)+' etapas de estudo. '+(active.reviewed?'Continue a prática.':'Comece pelo exemplo.'):'Você pode começar com um estudo curto ou ajustar sua semana.',
   actions:[resume,routine,support,...pending.slice(1).map(p=>action('Retomar '+topic(A.unit(p.unitId)),()=>open(p)))]},
  {title:'Descobertas',name:'Conteúdos estudados',description:learned.length?'Relembre o que você concluiu.':'Suas unidades concluídas vão aparecer aqui.',
   actions:[...learned.map(u=>action(topic(u),()=>window.showUnitReading(u))),study]},
  {title:'Objetivos',name:next?topic(next.unit):'Sua próxima missão',description:next?.unit.objective||'Escolha um conteúdo ou um objetivo do dia.',actions:[next?action('Estudar agora',()=>start(next)):study,page('missoes','Missões do dia')]},
  {title:'Recuperação',name:review?topic(review):'Missão de recuperação',description:'Reveja a base e pratique por etapas. O estudo atual pode ser guardado para depois.',actions:[review?again(review):study,support]},
  {title:'Estação de apoio',name:'Sua tripulação',description:'Busque orientação com educadores da sua escola ou conheça outras formas de apoio.',actions:[support,action('Encontrar professor',()=>navigate('apoio',true,{supportView:'directory'})),page('oportunidades','Oportunidades')]},
  {title:'Conquistas',name:$('badge-wall-count').textContent,description:'Veja os objetivos que você alcançou e os benefícios disponíveis com Mission Points.',actions:[action('Ver conquistas',()=>{navigate('conquistas');$('rank-personal-tab')?.click();}),page('recompensas','Missão Rewards')]}
 ];
 paint();
}
