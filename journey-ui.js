import {drawMap,clearMap,graphics} from './stellar-map.js';
import {getAccountUser,getAccountToken,initialAccountReady} from './account.js';
import {request} from './cloud-api.mjs';
import {preferences,needs,styles,rhythm,recommendations,itinerary,progressOf,prepare} from './journey-engine.mjs';

const guestKey='missao-journey-guest-v1';
const clean=value=>preferences(value,C.subjects);
const icon=id=>`<svg class="home-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#nav-icon-${id}"/></svg>`;
const button=(action,label,primary=false,index=null)=>`<button type="button" ${index===null?'':'data-index="'+index+'"'} data-journey="${action}" class="${primary?'primary':'outline'}-button">${label}</button>`;
const available=page=>Boolean(labels[page]&&$('page-'+page));
const studentSpace=()=>!document.body.classList.contains('pedagogy-staff');
const panel=document.createElement('section'),invite=document.createElement('section'),modal=document.createElement('dialog');
panel.id='journey-plan';panel.setAttribute('aria-label','Meu plano de estudo');
invite.id='journey-invite';invite.hidden=true;
modal.id='journey-preferences';modal.setAttribute('aria-labelledby','journey-form-title');
$('home-journey-details').before(panel);
panel.tabIndex=-1;
function showPlan(){
 navigate('jornada');
 panel.focus({preventScroll:true});
 requestAnimationFrame(()=>{if(state.page==='jornada')panel.scrollIntoView({block:'start',behavior:'instant'});});
}
$('home-welcome').after(invite);
$('page-perfil').querySelector('.profile-intro').insertAdjacentHTML('afterend',`<div class="journey-settings">${button('edit',icon('journey')+' Preferências de estudo')}</div>`);
document.body.append(modal);

let owner,epoch=0,revision=0,status='loading',prefs=clean(),saving=false,targets=[];
const current=()=>owner===getAccountUser()&&studentSpace();
// Broadcast only an invalidation signal. Another tab must read with its own JWT.
const changes=typeof BroadcastChannel==='function'?new BroadcastChannel('missao-study-choices'):null;
changes?.addEventListener('message',()=>{
 if(current()&&owner&&!saving&&!modal.open)load();
});
const personalized=()=>prefs.minutes||prefs.sessions||prefs.subjects.length||prefs.needs.length||prefs.styles.length;
function update(){
 graphics(current()&&prefs.needs.includes('internet'));
 invite.hidden=!current()||status!=='ready'||!!revision;
 invite.innerHTML=invite.hidden?'':`<div>${icon('journey')}<div><h2>Vamos conhecer sua jornada</h2><p>Escolha seu ritmo e receba sugestões de estudo e apoio. É opcional.</p></div></div>
  <div>${button('edit','Personalizar',true)}${button('skip','Agora não')}</div>`;
 if(state.page==='jornada')drawPlan();
 else panel.replaceChildren();
}
function clear(){
 clearMap();
 ++epoch;owner=undefined;revision=0;prefs=clean();status='loading';saving=false;targets=[];
 if(modal.open)modal.close();
 modal.replaceChildren();update();
}
async function load(){
 clear();
 if(!studentSpace())return;
 owner=getAccountUser();
 const run=epoch;
 try{
  let row;
  if(owner){
   try{sessionStorage.removeItem(guestKey);}catch{}
   const token=await getAccountToken();
   if(!current()||run!==epoch)return;
   const rows=await request('/rest/v1/student_preferences?select=revision,minutes,sessions,subjects,needs,styles,tutor&limit=1',{token,timeout:6000});
   if(!Array.isArray(rows))throw Error();
   row=rows[0];
  }else{
   try{row=JSON.parse(sessionStorage.getItem(guestKey));}catch{}
  }
  if(!current()||run!==epoch)return;
  prefs=clean(row);revision=row?.revision||0;status='ready';
 }catch{if(run!==epoch)return;status='error';}
 update();
}
async function saveChoices(value,action){
 if(saving||!current()||status!=='ready')return;
 const run=epoch,next=clean(value);
 saving=true;
 const notice=modal.querySelector('[role=status]');
 if(notice)notice.textContent='Salvando…';
 try{
  let version=revision+1;
  if(owner){
   const token=await getAccountToken();
   if(!current()||run!==epoch)return;
   version=await request('/rest/v1/rpc/save_student_preferences',{token,method:'POST',body:{
    p_revision:revision,p_minutes:next.minutes,p_sessions:next.sessions,p_subjects:next.subjects,
    p_needs:next.needs,p_styles:next.styles,p_tutor:next.tutor
   }});
   if(!Number.isInteger(version))throw Error();
  }else sessionStorage.setItem(guestKey,JSON.stringify({...next,revision:version}));
  if(run!==epoch||!current())return;
  prefs=next;revision=version;
  if(owner)changes?.postMessage(true);
  if(modal.open)modal.close();
  modal.replaceChildren();
  update();
  if(action==='save')showPlan();
  if(action!=='save')toast(action==='skip'?'Você pode personalizar depois em Minha jornada.':'Preferências apagadas. Seus estudos foram mantidos.');
 }catch(e){
  if(run!==epoch)return;
  if(e.code==='40001'){
   await load();toast('Suas escolhas mudaram em outra aba. Confira a versão atual antes de editar.');return;
  }
  const message=owner?'Não foi possível salvar. Verifique a conexão e tente novamente.':'Não foi possível salvar nesta aba. Confira o armazenamento do navegador.';
  if(modal.open&&notice)notice.textContent=message;else toast(message);
 }finally{if(run===epoch)saving=false;}
}

function options(key,title,entries,single=false){
 const values=Array.isArray(prefs[key])?prefs[key]:[prefs[key]];
 const option=(id,label)=>`<label><input type="${single?'radio':'checkbox'}" name="${key}" value="${id}" ${values.includes(id)?'checked':''}><span>${esc(label)}</span></label>`;
 return `<fieldset><legend>${title}</legend><div class="jp-options">${entries.map(([id,label])=>option(id,label)).join('')}${option('','Prefiro não responder')}</div></fieldset>`;
}
function edit(){
 if(!studentSpace())return;
 if(status!=='ready'){toast(status==='error'?'Tentando carregar suas preferências. Abra novamente em instantes.':'Carregando suas preferências…');if(status==='error')load();return;}
 const subjects=C.subjects.filter(s=>!A.schoolYear(learner)||s.minGrade<=A.schoolYear(learner)||prefs.subjects.includes(s.id));
 modal.innerHTML=`<form>
  <div class="jp-row"><span class="section-kicker" id="jp-step">1 DE 2 · SEU RITMO</span><button type="button" data-journey="close" aria-label="Fechar" class="jp-close">×</button></div>
  <h2 id="journey-form-title" tabindex="-1">Vamos conhecer sua jornada</h2>
  <p>Suas respostas ajustam as atividades e o apoio sugerido. Tudo é opcional. ${owner?'Só você vê essas escolhas na sua conta.':'Sem login, as escolhas ficam apenas nesta aba.'}</p>
  <div id="jp-first">
   ${options('minutes','Quanto tempo você tem por estudo?',[5,10,15].map(n=>[n,n+' min']),true)}
   <label class="jp-sessions">Quantos estudos cabem na sua semana?
    <select name="sessions"><option value="">Prefiro não responder</option>${Array.from({length:7},(_,i)=>`<option value="${i+1}" ${prefs.sessions===i+1?'selected':''}>${i+1} vez${i?'es':''} por semana</option>`).join('')}</select></label>
   ${options('subjects','Em quais matérias você quer ajuda?',subjects.map(s=>[s.id,subjectName(s.id)]))}
   <div class="jp-actions">${button('next','Continuar →',true)}${button(revision?'close':'skip',revision?'Cancelar':'Agora não')}</div>
   ${personalized()?'<button type="button" class="text-button jp-reset" data-journey="reset">Redefinir e apagar preferências</button>':''}
  </div>
  <div id="jp-second" hidden>
   ${options('needs','O que precisamos considerar?',Object.entries(needs))}
   ${options('styles','Como você prefere aprender?',Object.entries(styles))}
   ${owner?`<label class="jp-consent"><input type="checkbox" name="tutor" ${prefs.tutor?'checked':''}>Permitir que o Tutor IA use os formatos de explicação escolhidos acima.</label>`:''}
   <div class="jp-actions"><button class="primary-button" type="submit">Ver meu plano</button>${button('back','Voltar')}</div>
  </div>
  <small>Você pode mudar tudo em Minha jornada. Nenhuma meta tira pontos.</small><p role="status"></p></form>`;
 modal.showModal();$('journey-form-title').focus();
}
modal.addEventListener('change',e=>{
 const el=e.target;
 if(el.type!=='checkbox'||el.name==='tutor')return;
 for(const other of modal.querySelectorAll('input[name="'+el.name+'"]')){
  if(el!==other&&(!el.value||!other.value))other.checked=false;
 }
 if(el.name==='styles'&&!modal.querySelector('input[name=styles]:checked:not([value=""])')&&el.form.elements.tutor)el.form.elements.tutor.checked=false;
});
modal.addEventListener('submit',e=>{
 e.preventDefault();if(!$('jp-first').hidden)return;
 const data=new FormData(e.target);
 saveChoices({minutes:Number(data.get('minutes')),sessions:Number(data.get('sessions')),subjects:data.getAll('subjects'),needs:data.getAll('needs'),styles:data.getAll('styles'),tutor:data.has('tutor')},'save');
});

function track(target,index){
 const {unit:u,goal,plan,review,reason}=target;
 const preview=plan||prepare(A,learner,prefs,today,target)?.plan;
 if(!preview)return '';
 const budget=rhythm(prefs).minutes??A.minutes(learner);
 const step=progressOf(plan),base=(u.prerequisites||[]).map(A.unit).filter(Boolean);
 const stages=['Exemplo', 'Prática', 'Conclusão'];

 const example=A.question(preview.exampleId);
 const showExample=prefs.styles.includes('example')&&example?.question&&example.explanation&&!example.sourceNumber;
 const next=['Ver exemplo','Continuar prática','Concluir estudo'][step];
 const content=`<div class="jp-topic">
  <span class="section-kicker">${review||prefs.needs.includes('recover')?'TRILHA DE RECUPERAÇÃO':'PRÓXIMO ESTUDO'} · ${esc(subjectName(u.subject))}</span>
  <h2>${esc(u.title)}</h2><p>${esc(u.objective)}</p>
  <small>${plan?preview.estimatedMinutes+' min estimados':budget+' min · '+preview.estimatedMinutes+' min de atividade'+(budget>preview.estimatedMinutes?' + '+(budget-preview.estimatedMinutes)+' min para revisar':'')} · ${preview.questionIds.length} ${preview.questionIds.length===1?'questão':'questões'}</small>
  <ol class="jp-path" aria-label="Etapas do estudo">${stages.map((label,i)=>`<li ${step===i?'aria-current="step"':''} class="${i<step?'jp-done':''}"><b>${i<step?'✓':i+1}</b>${label}</li>`).join('')}</ol>
  <div class="jp-actions">${button('start',next+' →',true,index)}${available('apoio')?button('help','Pedir ajuda'):''}</div>
  <section class="jp-reading">
   <h3>${icon('study')}Resumo</h3>
   <p>${esc(u.summary)}</p>
   ${base.length?'<h4>Antes, vale rever</h4>':'<small>Você pode começar sem revisão anterior.</small>'}
   ${base.map(v=>`<p><strong>${esc(v.title)}</strong> · ${esc(v.summary)}</p>`).join('')}
   ${goal.id!==u.id?`<p>Depois desta base, avance para <strong>${esc(goal.title)}</strong>.</p>`:''}
   ${showExample?`<h4>Exemplo resolvido</h4><p>${esc(example.question)}</p><p>${esc(example.explanation)}</p>`:''}
   ${download(u,base)}
  </section>
  <small>${esc(reason)}</small>
 </div>`;
 if(!index)return content;
 return `<article class="surface-card jp-other">
  <div><span class="section-kicker">${esc(subjectName(u.subject))} · ${budget} min</span>
  <h3>${esc(u.title)}</h3><p>${esc(u.objective)}</p>
  ${base.length?`<small>Base sugerida · ${esc(base.map(v=>v.title).join(', '))}</small>`:''}
  ${download(u,base)}</div>${button('start','Estudar →',false,index)}
 </article>`;
}
function download(u,base){
 if(!u.summary||!('download' in document.createElement('a')))return '';
 const text=[...base,u].map(v=>[v.title,v.objective,v.summary].join('\n')).join('\n\n');
 return `<a class="jp-download" download="resumo-${esc(u.id)}.txt" href="data:text/plain;charset=utf-8,${encodeURIComponent(text)}">Baixar resumo ↓</a>`;
}

function drawPlan(){
 if(!current()){panel.replaceChildren();return;}
 const week=R.weekStart(today),{minutes,sessions}=rhythm(prefs);
 const result=itinerary(A,learner,prefs,today,week);
 targets=result.targets;
 drawMap(panel,targets,start,restore);
 const links=recommendations(prefs,available);
 const time=minutes||A.minutes(learner);
 const cadence=sessions?`${sessions} × ${time} min · ${sessions*time} min por semana`:`Até ${time} min por estudo`;
 const reason=prefs.sessions&&prefs.minutes?'Seu ritmo escolhido':minutes?'Sugestão para estudar em blocos curtos':'Ritmo sugerido';
 const recent=result.recent.filter(plan=>A.unit(plan.unitId));
 const chosen=prefs.subjects.filter(id=>A.subject(id).minGrade>(A.schoolYear(learner)||12));
 const [first,...others]=available('aprendizagem')?targets.map(track).filter(Boolean):[];
 const suggestions=others.length?`<h2 class="jp-upcoming">Outros estudos sugeridos</h2><div class="jp-options-grid">${others.join('')}</div>`:'';
 panel.innerHTML=`
 <div class="jp-grid">
  <div class="jp-main surface-card">
   ${first||`<h2>${A.schoolYear(learner)?'Escolha um conteúdo':'Qual é seu ano escolar?'}</h2><p>Use seu ano para encontrar atividades do acervo.</p>${available('aprendizagem')?button('grade','Escolher em Estudos',true):''}`}
   ${chosen.length?'<p>Algumas matérias escolhidas ainda não têm atividades para este ano.</p>':''}
   <small>Esta trilha é para praticar. A aprovação escolar depende da escola.</small>
  </div>
  <div class="jp-side">
   <section class="surface-card jp-week">
    <div class="jp-row">${icon('missions')}<h2>Minha semana</h2></div>
    <p>${reason}</p><strong>${cadence}</strong>
    <p>${result.weekly} ${result.weekly===1?'estudo concluído':'estudos concluídos'} nesta semana.</p>
    ${sessions?`<progress max="${sessions}" value="${Math.min(sessions,result.weekly)}" aria-label="Meta semanal"></progress>`:''}
    ${recent.length?`<div class="jp-recent"><strong>Últimas conclusões</strong>${recent.map(item=>`<small>✓ ${esc(A.unit(item.unitId).title)} · ${item.questionIds.length} de ${item.questionIds.length} questões</small>`).join('')}</div>`:''}
    <small>Meta flexível, sem perder pontos.</small>
    ${status==='error'?'<p>Preferências indisponíveis. Você ainda pode estudar.</p>'+button('retry','Tentar novamente'):button('edit',personalized()?'Ajustar preferências':'Personalizar jornada')}
   </section>
   <section class="surface-card jp-links"><h2>Para você</h2>
   ${prefs.needs.includes('internet')?'<p>Baixe os resumos para estudar sem internet.</p>':''}
   ${links.map(({page,title,reason})=>`<button type="button" data-go="${page}">${icon(({apoio:'support',rotina:'routine',oportunidades:'opportunities'})[page])}<span><strong>${title}</strong><small>${reason}</small></span></button>`).join('')}
   </section>
  </div>
 </div>
 ${suggestions}`;
}
function restore(plan){
 const index=learner.planHistory.indexOf(plan);
 if(!current()||index<0||plan.grade!==A.schoolYear(learner))return;
 if(learner.plan?.started&&!learner.plan.finished&&!confirm('Guardar a atividade atual e retomar este estudo?'))return;
 learner.planHistory.splice(index,1);
 A.archivePlan(learner);
 learner.plan=plan;
 startPersonalized(plan.subject);
}
function start(target){
 if(!target||!current())return;
 if(target.plan){
  if(learner.plan!==target.plan){drawPlan();return;}
  return startPersonalized(target.unit.subject);
 }
 if(learner.plan?.started&&!learner.plan.finished&&!confirm('Guardar a atividade atual no histórico e começar outra?'))return;
 const next=prepare(A,learner,prefs,today,target);
 if(!next){drawPlan();toast('Este assunto não está disponível para o ano atual.');return;}
 A.archivePlan(learner);
 learner.plan=next.plan;learner.presentations=next.presentations;
 state.subject=learner.selectedSubject=target.unit.subject;
 state.difficulty='auto';state.currentQuestion=null;state.planPractice=false;state.practiceSeen=[];
 saveLearner();renderPersonalization();renderPlan();navigate('aprendizagem');window.resumeStudy();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-journey]');if(!b||saving)return;
 const action=b.dataset.journey;
 if(action==='edit')edit();
 if(action==='retry')load();
 if(action==='skip')saveChoices({},action);
 if(action==='close')modal.close();
 if(action==='reset'&&confirm('Apagar as respostas, a meta semanal e a autorização do Tutor? Suas atividades, pontos e rotina serão mantidos.'))saveChoices({},action);
 if(action==='next'||action==='back'){
  const second=action==='next';$('jp-first').hidden=second;$('jp-second').hidden=!second;
  $('jp-step').textContent=second?'2 DE 2 · SEU APRENDIZADO':'1 DE 2 · SEU RITMO';
  modal.scrollTop=0;$('journey-form-title').focus({preventScroll:true});
 }
 if(action==='grade'){returnToJourney=!A.schoolYear(learner);navigate('aprendizagem');if(returnToJourney)requestGrade();}
 if(action==='help')navigate('apoio');
 if(action==='start')start(targets[Number(b.dataset.index)]);
});
let returnToJourney=false;
$('quick-grade-form').addEventListener('submit',()=>{
 if(returnToJourney&&A.schoolYear(learner))showPlan();
});
window.addEventListener('missao-navigation',()=>{if(state.page!=='aprendizagem')returnToJourney=false;});
// The first home action uses the same plan as Minha jornada.
$('home-study-button').addEventListener('click',event=>{
 if(!current()||!personalized()||learner.plan?.started&&!learner.plan.finished)return;
 if(!A.schoolYear(learner)){returnToJourney=true;return;}
 const target=itinerary(A,learner,prefs,today,R.weekStart(today)).targets[0];
 if(target){event.stopPropagation();start(target);}
});
window.addEventListener('missao-journey-progress',drawPlan);
window.addEventListener('missao-account-change',()=>{
 if(owner!==getAccountUser()){
  if(getAccountUser())clear();else load();
 }
});
window.addEventListener('missao-workspace-change',load);
window.addEventListener('missao-account-ready',load);
window.addEventListener('missao-navigation',()=>{if(state.page!=='jornada'){panel.replaceChildren();clearMap();}});
window.addEventListener('online',()=>{if(status==='error')load();});
initialAccountReady.then(load);
