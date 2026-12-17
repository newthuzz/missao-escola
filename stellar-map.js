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
 if(!manualView)list=low;
 if(document.body.dataset.quality!==quality||document.body.classList.contains('journey-light')!==low){
  document.body.dataset.quality=quality;
  document.body.classList.toggle('journey-light',low);
  window.dispatchEvent(new CustomEvent('missao-light-mode',{detail:low}));
 }
}
const action=(label,run)=>({label,run});
const page=(name,label)=>action(label,()=>navigate(name));
const topic=unit=>subjectName(unit.subject)+' · '+unit.title;
// One illustration per destination. All six share the same light direction.
const worlds=[
 ['#91ffe3','#15b9a4','#106178',`<path fill="#d0f38d" d="M19 25Q27 13 43 16L46 24 40 27 43 34 32 38 30 45 24 41 20 43ZM51 18L60 14 74 21 74 31 65 34 62 28 54 27ZM43 46L49 39 56 40 58 46 68 49 61 61 54 63 48 78 41 72 44 61 36 53Z"/><path d="M13 52q7-5 17-2m23-15q11-4 27 2M25 69h11" stroke="#ecfff2" stroke-width="3" stroke-linecap="round" fill="none"/>`],
 ['#ffdaa0','#ff965d','#b53953',`<path fill="#ffd087" d="M8 23Q24 41 50 32T88 24V33Q70 26 49 40T8 31ZM8 53Q21 48 39 54T86 43V58Q65 70 39 61T8 65Z"/><path d="M13 45q18 6 37-1t35-6M19 63q16 0 31 6t36-6" stroke="#c45345" stroke-width="3" fill="none"/>`],
 ['#bdeaff','#5b9fff','#3541ac',`<path d="M9 46L33 20 32 29 43 19 55 30 67 25 84 40V86H10" fill="#d8f7ff"/><path fill="#82c4ff" d="M6 62L25 42 31 49 48 30 65 48 73 41 91 58V90H10"/><path fill="#377ee2" d="M10 49L25 59 48 50 58 55 82 46V80H10"/>`],
 ['#f5d8ff','#aa81ed','#533298',`<g fill="#6842bc" stroke="#e4caff" stroke-width="1.4" stroke-opacity=".6"><circle cx="34" cy="34" r="9"/><circle cx="64" cy="32" r="4"/><circle cx="54" cy="61" r="13"/><circle cx="25" cy="56" r="4"/><circle cx="46" cy="19" r="3"/></g>`],
 ['#ffd1d7','#ff708c','#b43676',`<path d="M15 19Q46 53 80 31M10 40Q51 72 85 50M13 55Q41 84 75 68" stroke="#ffc0b7" stroke-width="6" fill="none"/>`],
 ['#fff6bf','#ffcb47','#ed7626',`<path fill="#ffe885" d="M10 34Q29 20 48 35T85 30V45Q65 59 42 44T10 49ZM10 53Q32 42 46 55T85 53V67Q60 70 43 63T10 65Z"/><path fill="#fff8cd" d="M45 22Q49 44 66 46Q49 49 45 68Q42 49 26 46Q42 44 45 22Z"/>`]
];
function planet(i){
 const [light,mid,shadow,terrain]=worlds[i],id='orbit-'+i,ring=i===1||i===4;
 return `<svg aria-hidden="true" class="star-orb" viewBox="0 0 96 96">
 <defs><clipPath id="${id}"><circle cx="48" cy="48" r="33"/></clipPath>
 <radialGradient id="${id}-sky" cx="30%" cy="20%" r="85%"><stop stop-color="${light}"/><stop offset=".64" stop-color="${mid}"/><stop offset="1" stop-color="${shadow}"/></radialGradient></defs>
 <g transform="rotate(${i===4?24:-24} 48 48)">
 ${ring?'<ellipse cx="48" cy="48" rx="45" ry="10" fill="none" stroke="'+light+'" stroke-width="5"/>':''}
 <g clip-path="url(#${id})"><circle cx="48" cy="48" r="33" fill="url(#${id}-sky)"/>
 ${terrain}<path fill="#131844" opacity=".22" d="M75 20Q86 78 15 63V88H86V20Z"/>
 <path d="M29 28Q33 24 41 22" fill="none" stroke="white" stroke-opacity=".64" stroke-width="4" stroke-linecap="round"/></g>
 ${ring?'<path d="M3 48a45 10 0 0 0 90 0" fill="none" stroke="'+light+'" stroke-width="5"/>':''}
 </g></svg>`;
}
const illustrations=worlds.map((_,i)=>planet(i));
const symbol=(d)=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
const rocket=symbol('M6 13Q11 2 22 2Q22 13 11 18ZM8 10H3L1 15L6 13M14 16V21L9 23L11 18M7 17L3 21M17 9a2 2 0 1 0-4 0 2 2 0 1 0 4 0');
const icons=[rocket,symbol('M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20'),symbol('M5 22V3Q8 1 12 3T20 3V14Q17 16 12 14T5 14'),symbol('M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l3 2'),symbol('M12 21L3 12C-2 5 8 0 12 7C16 0 26 5 21 12Z'),symbol('M6 3H18V9a6 6 0 0 1-12 0ZM6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 15V21M7 21H17')];
function details(route){
 const meter=route.total?`<div class="star-fuel"><progress value="${route.fuel}" max="${route.total}" aria-label="Etapas concluídas"></progress> ${route.fuel} de ${route.total} etapas</div>`:'';
 return `<div class="star-info"><span>${icons[selected]}${esc(route.title)}</span><h3>${esc(route.name)}</h3>${meter}<p>${esc(route.description)}</p></div>
 <div class="star-actions">${route.actions.map((a,i)=>`<button type="button" data-fly="${i}" class="${i?'outline':'primary'}-button">${esc(a.label)}${!i?symbol('M4 12h16M14 6l6 6-6 6'):''}</button>`).join('')}</div>`;
}
function paint(){
 const route=routes[selected];
 if(!route)return;
 map.innerHTML=`<div class="star-sky"><header><div><span class="star-level">${rocket} Minha nave · Nível ${J.progress(progress).level}</span>
 <h2 tabindex="-1">Mapa estelar</h2></div>
 <button type="button" data-layout>${list?symbol('M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16M15 5v16'):symbol('M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5')}${list?'Ver mapa':'Ver lista'}</button></header>
 <div class="star-routes ${list?'star-list':''}">
 ${routes.map((r,i)=>`<button type="button" data-star="${i}" aria-pressed="${i===selected}" aria-controls="star-detail" style="--planet:${worlds[i][1]}">${list?icons[i]:illustrations[i]}<span>${esc(r.title)}</span></button>`).join('')}</div></div>
 <section id="star-detail" aria-live="polite">${details(route)}</section>
 <footer><span>Nenhum aluno deve ficar para trás.</span>
 <label>Qualidade visual<select id="star-quality">${Object.entries(qualities).map(([key,text])=>`<option value="${key}" ${quality===key?'selected':''}>${text}</option>`).join('')}</select></label></footer>`;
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
   fuel,total:active?active.questionIds.length+1:0,
   description:active?'Seu progresso continua aqui. '+(active.reviewed?'Continue a prática.':'Comece pelo exemplo.'):'Você pode começar com um estudo curto ou ajustar sua semana.',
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
