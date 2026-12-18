/* Study first: reuse the existing plan actions, rewards and persistence. */
(()=>{
 const page=document.querySelector('#page-aprendizagem'),header=page.querySelector('.learning-header');
 function studyIcon(subject){
  const paths={
   matematica:'<path d="M5 7h8M9 3v8m7 4 5 5m0-5-5 5M4 17h7m-7 4h7"/>',
   portugues:'<path d="M3 5c4-2 7-1 9 1 2-2 5-3 9-1v14c-4-2-7-1-9 1-2-2-5-3-9-1Z M12 6v14"/>',
   ciencias:'<path d="M19 4C8 3 2 9 6 16s14 1 13-12Z M5 20 15 9m-5 6h6m-6 0v-4"/>',
   historia:'<path d="M5 3h14M5 21h14M7 3v4l10 10v4M17 3v4 0L7 17v4"/>',
   geografia:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
   ingles:'<path d="M4 4h16v12H9l-5 4Z M8 8h8M8 12h5"/>',
   artes:'<path d="M12 3a9 9 0 1 0 0 18h2c2 0 3-3 1-4s-1-3 1-3h2c5 0 4-11-6-11Z"/><circle cx="7" cy="11" r=".8"/><circle cx="10" cy="7" r=".8"/><circle cx="15" cy="7" r=".8"/>',
   'educacao-fisica':'<path d="M2 12h5l3-8 4 16 3-8h5"/>',
   fisica:'<ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
   quimica:'<path d="M9 3h6m-5 0v7L4 20h16l-6-10V3M7 15h10"/>',
   filosofia:'<path d="m12 3 9 9-9 9-9-9Z M9 12h6"/>',
   sociologia:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 4v2"/>'
  };
  return '<svg class="study-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+(paths[subject]||paths.filosofia)+'</svg>';
 }
 const icons={
  arrow:'M4 12h16m-7-7 7 7-7 7',
  back:'M20 12H4l7-7m-7 7 7 7',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  pen:'m15 5 4 4M4 20l4-1L21 6l-3-3L5 16Z',
  exercicios:'M9 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3m-6-2h6v4H9zM8 14l3 3 5-6',
  resumo:'M12 6Q7 3 3 5v14q4-2 9 1 5-3 9-1V5q-4-2-9 1v14',
  recuperacao:'M3 5v5h5M4 9a9 9 0 1 1 0 7m8-9v6l3 2',
  check:'m5 12 4 4L19 6',
  down:'m6 9 6 6 6-6',
  sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z'
 };
 function icon(id){return `<svg class="study-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[id]}"/></svg>`;}
 const artwork=`<div class="study-art" aria-hidden="true">
  <svg viewBox="0 0 320 210" fill="none">
   <circle cx="164" cy="104" r="92" fill="#5cdba9" opacity=".17"/>
   <circle cx="164" cy="104" r="77" fill="#5cdba9" opacity=".17"/>
   <path d="M17 163C35 192 94 170 56 149S19 198 121 165M221 65Q260 25 294 57" stroke="currentColor" stroke-width="2" stroke-dasharray="4 7" stroke-linecap="round"/>
   <g transform="translate(40 18) rotate(18 21 29)" stroke="#134c48" stroke-width="2.3" stroke-linejoin="round"><rect x="0" y="0" width="43" height="56" rx="5" fill="#64c6fa"/><path d="M7 0v56M-3 10h7m-7 12h7m-7 12h7m-7 12h7"/><rect x="15" y="10" width="21" height="13" rx="2" fill="#fff"/><path d="M20 16h11"/></g>
   <g transform="translate(268 106) rotate(33 9 36)" stroke="#604224" stroke-width="2.3" stroke-linejoin="round"><path d="M0 13h18v51L9 81 0 64Z" fill="#ffd56e"/><path d="M0 64h18L9 81Z" fill="#fff0cd"/><path d="m6 75 3 6 3-6Z" fill="#604224"/><path d="M0 14V5q0-5 5-5h8q5 0 5 5v9" fill="#ff9091"/><path d="M0 12h18v7H0z" fill="white"/><path d="M9 19v45"/></g>
   <path d="M264 16q0 15 14 16-14 0-14 16 0-16-14-16 14-1 14-16M43 90q0 11 12 12-12 1-12 13-1-12-12-13 11-1 12-12" fill="#ffbc41"/>
   <circle cx="229" cy="186" r="4" fill="#42c299"/><circle cx="101" cy="23" r="4" fill="#42c299"/>
  </svg>
  <img width="384" height="408" src="./assets/mascot/mascot-studying.webp" alt="" loading="lazy" decoding="async">
 </div>`;
 const heading=document.createElement('div');heading.className='study-heading';header.before(heading);
 const year=document.createElement('div');year.className='study-year-context';
 const returnButton=document.createElement('button');returnButton.type='button';returnButton.className='study-nav-button study-return';returnButton.dataset.studyHome='';returnButton.innerHTML=icon('back')+' Escolher outro estudo';returnButton.hidden=true;
 heading.append(header,returnButton,year);
 const entry=document.createElement('section');entry.className='study-entry';entry.setAttribute('aria-label','Seu estudo de hoje');
 const subjects=document.createElement('section');subjects.className='study-subject-picker';subjects.setAttribute('aria-label','Escolha uma matéria');
 const time=document.createElement('section');time.className='study-time';time.setAttribute('aria-label','Tempo para estudar');
 const secondary=document.createElement('section');secondary.className='study-secondary';secondary.setAttribute('aria-label','Outras opções de estudo');
 const result=document.createElement('section');result.id='tool-concluido';result.className='tool-panel';page.append(result);
 const notice=document.createElement('p');notice.id='study-notice';notice.setAttribute('role','status');notice.className='study-notice';
 heading.after(entry,subjects,time,...page.querySelectorAll('.tool-panel'),notice,secondary);
 const strip=page.querySelector('.subject-strip');strip.hidden=true;secondary.append(strip);
 const insight=page.querySelector('#adaptive-insight');insight.hidden=true;secondary.append(insight);
 const settings=page.querySelector('#study-settings');
 if(settings){
  const details=settings.querySelector('details');details.querySelector('summary').remove();details.replaceWith(...details.childNodes);
  const heading=document.createElement('h3');heading.textContent='Sua prova ou seu tema';settings.prepend(heading);settings.hidden=true;
  settings.elements.minutes.closest('label').hidden=true;secondary.append(settings);
 }
 const topics=document.createElement('section');topics.className='study-topics';topics.setAttribute('aria-label','Escolher outro assunto');secondary.append(topics);
 const library=page.querySelector('#learning-library');library.hidden=true;secondary.append(library);
 const modes=document.createElement('section');modes.className='study-modes';modes.innerHTML='<h2>Outras formas de estudar</h2>';
 const tabs=page.querySelector('.tool-tabs');
 for(const [id,title,description]of [['exercicios','Praticar questões','Responda no seu ritmo'],['resumo','Ver exemplos','Entenda com uma explicação'],['recuperacao','Revisar o que aprendi','Veja as etapas do seu estudo']]){
  const b=tabs.querySelector(`[data-tool="${id}"]`);b.querySelector('span').innerHTML=icon(id);b.querySelector('strong').textContent=title;b.querySelector('small').textContent=description;tabs.append(b);
 }
 modes.append(tabs);const difficulty=strip.querySelector('#difficulty-level').closest('label');difficulty.firstChild.textContent='Nível da prática livre';modes.append(difficulty);secondary.append(modes);
 const help=document.createElement('details');help.className='study-help';help.innerHTML='<summary>Como este estudo foi escolhido?</summary>';
 const explanation=header.querySelector('.adaptive-label');explanation.className='text-button';explanation.textContent='Entender minhas sugestões';help.append(explanation,page.querySelector('.ai-note'));secondary.append(help);
 let showPlan=false;
 const oldTool=selectTool;selectTool=function(tool){const value=oldTool(tool);const activity=tool!=='recuperacao'||showPlan;page.classList.toggle('study-in-activity',activity);returnButton.hidden=!activity;if(!activity)tabs.querySelectorAll('[data-tool]').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-pressed','false');});return value;};
 const backup=page.querySelector('.study-backup-tools');
 if(backup){const details=document.createElement('details');details.className='study-option study-backup-settings';details.innerHTML='<summary><strong>Cópias dos meus estudos</strong><span>Baixe seus dados quando precisar.</span></summary>';details.append(backup);document.querySelector('#page-perfil').append(details);}
 function currentPlan(){const p=learner.plan;return p?.subject===state.subject?p:null;}
 time.innerHTML=`<h2>${icon('clock')} Tempo de estudo</h2>
  <div class="study-time-buttons" role="group" aria-label="Tempo disponível">${[5,10,15].map(value=>`<button type="button" data-study-minutes="${value}">${value} min</button>`).join('')}</div>
  <button type="button" class="study-disclosure-button study-preferences-button" data-study-preferences aria-expanded="false" aria-controls="study-settings" aria-label="Definir uma prova ou um tema (opcional)">${icon('sliders')}<span>Definir prova ou tema</span>${icon('down')}</button>
  <p class="study-time-feedback" role="status"></p>`;
 let renderedGrade,renderedTopic,renderedEntry;
 function updateEntry(){
  const grade=A.schoolYear(learner);
  page.classList.toggle('study-needs-grade',!grade);
  entry.hidden=!grade;subjects.hidden=!grade;
  if(renderedGrade!==grade){
   renderedGrade=grade;renderedTopic=null;
   year.innerHTML=grade?`<button type="button" class="study-nav-button" data-edit-grade aria-label="Trocar ano, ${esc(gradeLabel(grade))}"><span class="study-full-year">${esc(gradeLabel(grade))}</span><span class="study-short-year">${grade<=9?grade+'º ano':grade-9+'º EM'}</span> ${icon('pen')}</button>`:'';
   const items=grade?A.subjects(learner):[];
   const essayOption=grade>=7?`<button type="button" class="study-essay-option" data-go="redacao">${icon('pen')} Redação ${icon('arrow')}</button>`:'';
   subjects.innerHTML=`<div class="study-section-intro"><h2>Matérias</h2>${essayOption}</div>
    <div class="study-subject-buttons" role="group" aria-label="Matérias" data-count="${items.length}">${items.map(item=>`<button type="button" data-study-select="${item.id}">${studyIcon(item.id)}<span>${esc(subjectName(item.id).replace('Ciências / Biologia',grade<=9?'Ciências':'Biologia'))}</span></button>`).join('')}</div>`;
  }
  if(!grade)return;
  const p=currentPlan(),q=p?A.question(p.exampleId):null,u=q?A.unit(q.unitId):A.learningPath(learner,state.subject,today)[0]?.unit;
  const started=p?.started&&!p.finished,finished=p?.finished,readyToFinish=started&&p.reviewed&&p.questionIds.every(id=>p.answeredIds.includes(id));
  const selectedTime=A.minutes(learner);
  for(const button of subjects.querySelectorAll('[data-study-select]'))button.setAttribute('aria-pressed',String(button.dataset.studySelect===state.subject));
  for(const button of time.querySelectorAll('[data-study-minutes]'))button.setAttribute('aria-pressed',String(Number(button.dataset.studyMinutes)===selectedTime));
  time.querySelector('[data-study-preferences]').setAttribute('aria-expanded',String(!settings.hidden));
  const subject=subjectName(state.subject).replace('Ciências / Biologia',grade<=9?'Ciências':'Biologia');
  const topicKey=state.subject+':'+u?.id;
  if(renderedTopic!==topicKey){
   renderedTopic=topicKey;
   const units=A.unitsFor(learner,state.subject);
   const previewUnits=[...units.filter(item=>item.id!==u?.id),...units.filter(item=>item.id===u?.id)].slice(0,3);
   topics.innerHTML=`<div class="study-topics-header"><h2>Assuntos de ${esc(subject)}</h2>
    <button type="button" class="study-disclosure-button" data-study-all-topics aria-expanded="${!library.hidden}" aria-controls="learning-library">
     <span>${library.hidden?'Ver todos os assuntos':'Mostrar menos assuntos'}</span>${icon('down')}
    </button></div>
    <div class="study-topic-grid">${previewUnits.map(unit=>`<article class="study-topic-card">
      <span>${esc(unit.area)}</span><h3>${esc(unit.title)}</h3><p>${esc(unit.objective)}</p>
      <div><button type="button" class="outline-button" data-learning-unit="${unit.id}" aria-label="Estudar este assunto, ${esc(unit.title)}">Estudar ${icon('arrow')}</button>
       <button type="button" class="text-button" data-learning-content="${unit.id}">Ver explicação</button></div>
    </article>`).join('')||'<p>Escolha uma matéria para ver seus assuntos.</p>'}</div>`;
  }
  const step=finished?3:readyToFinish?2:p?.reviewed?1:0;
  const label=finished?'Começar novo estudo':readyToFinish?'Concluir estudo':started?'Continuar estudo':'Começar estudo';
  const duration=p?.estimatedMinutes||selectedTime;
  const entryKey=JSON.stringify([topicKey,subject,duration,step,label,p?.answeredIds.length,p?.questionIds.length]);
  if(renderedEntry!==entryKey){
   renderedEntry=entryKey;
   time.querySelector('.study-time-feedback').textContent='';
   entry.innerHTML=`<div class="study-entry-meta"><span>${studyIcon(state.subject)} ${esc(subject)}</span><span>${icon('clock')} ${duration} min</span></div>
    <h2>${esc(u?.title||subject)}</h2>
    <p>${esc(u?.objective||'Veja um exemplo e pratique com uma sequência curta de questões.')}</p>
    <button type="button" class="primary-button" id="study-begin">${label} ${icon('arrow')}</button>
    ${artwork}
    <ol class="study-entry-route" aria-label="Etapas do estudo">${['Exemplo','Prática','Conclusão'].map((name,i)=>`<li ${i<step?'class="done"':i===step?'aria-current="step"':''}><span>${i<step?icon('check'):i+1}</span>${name}${i===1&&started&&p.reviewed?' · '+p.answeredIds.length+'/'+p.questionIds.length:''}</li>`).join('')}</ol>`;
  }

  const reviewButton=tabs.querySelector('[data-tool="recuperacao"]');reviewButton.disabled=!p;reviewButton.querySelector('small').textContent=p?'Veja as etapas do seu estudo':'Disponível depois de começar';
  if(p?.finished){
   const summary=A.sessionSummary(learner,p,today);
   const last=A.question(p.answeredIds.at(-1));
   result.innerHTML=`<article class="surface-card study-result" aria-labelledby="study-result-title">
    <div class="study-finish">
     <img src="./assets/mascot/mascot-celebrating.webp" alt="" width="88" height="96" loading="lazy">
     <div><span class="section-kicker">${esc(subject)}</span>
     <h2 id="study-result-title" tabindex="-1">Estudo concluído!</h2>
     <p>${esc(u?.title||q?.skill||'')}<br>${p.answeredIds.length} de ${p.questionIds.length} questões</p></div>
    </div>
    <dl class="study-stats">
     <div><dt>Acertos sem pistas</dt><dd>${summary.independent}</dd></div>
     <div><dt>Para revisar</dt><dd>${summary.support}</dd></div>
     <div><dt>${p.legacyXP?'XP total':'XP neste estudo'}</dt><dd>${p.legacyXP?J.xp(progress):p.earnedXP||0}</dd></div>
    </dl>
    <p>Repetir uma atividade já pontuada hoje não duplica pontos.</p>
    <div class="study-result-actions"><button class="primary-button" data-go="jornada">Ver minha jornada</button><button class="outline-button" id="review-study">Rever questões</button><button class="outline-button" data-go="inicio">Voltar ao início</button></div>
    <details><summary>Explicação da última questão</summary><p>${esc(last?.explanation||'Você pode rever cada questão no plano do estudo.')}</p>${studySolutionImage(last)}</details>
   </article>`;
  }

 }
 const previousPlan=renderPlan;renderPlan=function(...args){const result=previousPlan.apply(this,args);updateEntry();return result;};
 const previousPersonalization=renderPersonalization;renderPersonalization=function(...args){const result=previousPersonalization.apply(this,args);updateEntry();return result;};
 function revealActivity(){
  const active=page.querySelector('.tool-panel.active');if(!active)return;
  heading.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  const title=active.querySelector('h2,h3');if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
 }
 function resumeStudy(scroll=true){
  showPlan=false;
  if(!A.schoolYear(learner)){requestGrade();return;}
  let p=currentPlan();
  if(!p||p.finished){document.querySelector(p?'#rebuild-plan':'#build-plan')?.click();p=currentPlan();}
  if(!p)return;
  if(!p.started)document.querySelector('#start-plan')?.click();
  if(!p.reviewed)document.querySelector('[data-plan-review]')?.click();
  else{const next=A.studyState(learner,today).nextQuestionId;if(next)document.querySelector(`[data-plan-question="${next}"]`)?.click();else finishStudy();}
  updateEntry();if(scroll)revealActivity();
 }
 function showTopics(expanded) {
  library.hidden=!expanded;
  const button=topics.querySelector('[data-study-all-topics]');
  button.setAttribute('aria-expanded',String(expanded));
  button.querySelector('span').textContent=expanded?'Mostrar menos assuntos':'Ver todos os assuntos';
  if(expanded)library.querySelector('input')?.focus();
 }
 window.showStudyEntry=destination=>{
  showPlan=false;
  selectTool('recuperacao');
  if(destination==='topics')showTopics(true);
  else time.querySelector('[data-study-minutes][aria-pressed="true"]')?.focus();
 };
 window.resumeStudy=resumeStudy;
 window.showStudyResult=()=>{
  if(storageOK&&notice.textContent.startsWith('Estudo concluído.'))notice.textContent='';
  updateEntry();selectTool('concluido');revealActivity();
 };
 entry.addEventListener('click',event=>{if(event.target.closest('#study-begin'))resumeStudy();});
 page.addEventListener('click',event=>{if(event.target.closest('#review-study')){showPlan=true;selectTool('recuperacao');revealActivity();}});
 tabs.addEventListener('click',event=>{const b=event.target.closest('[data-tool]');if(!b)return;showPlan=b.dataset.tool==='recuperacao';if(b.dataset.tool==='exercicios'){state.planPractice=false;state.currentQuestion=null;renderQuestion();}queueMicrotask(revealActivity);});
 page.addEventListener('click',event=>{
  const zoom=event.target.closest('[data-study-zoom]');
  if(zoom){
   const image=zoom.previousElementSibling,expanded=image.classList.toggle('study-zoomed');
   zoom.setAttribute('aria-expanded',String(expanded));
   zoom.querySelector('span').textContent=expanded?'Reduzir imagem':'Ampliar imagem';
   image.tabIndex=expanded?0:-1;
   if(expanded){
    image.focus({preventScroll:true});
    image.scrollIntoView({block:'nearest'});
   }else image.scrollLeft=0;
   return;
  }
  const b=event.target.closest('[data-study-select],[data-study-minutes],[data-study-preferences],[data-study-all-topics],[data-study-home]');if(!b)return;
  if(b.hasAttribute('data-study-home')){showPlan=false;selectTool('recuperacao');updateEntry();heading.scrollIntoView({block:'start'});entry.querySelector('button')?.focus({preventScroll:true});return;}
  if(b.dataset.studySelect){if(b.dataset.studySelect===state.subject)return;if(learner.plan?.started&&!learner.plan.finished&&!confirm('Trocar de matéria? Seu histórico será guardado antes de preparar outro estudo.'))return;showPlan=false;state.difficulty='auto';const select=page.querySelector('#subject-select');select.value=b.dataset.studySelect;select.dispatchEvent(new Event('change',{bubbles:true}));b.focus({preventScroll:true});if(entry.getBoundingClientRect().bottom<110)heading.scrollIntoView({block:'start'});return;}
  if(b.dataset.studyMinutes){const value=Number(b.dataset.studyMinutes),plan=currentPlan();A.setPreferences(learner,{...learner.preferences,minutes:value});if(plan&&!plan.started&&!plan.finished)learner.plan=A.makePlan(learner,state.subject,today,state.difficulty,plan.unitId);saveLearner();renderPersonalization();renderPlan();const text=plan?.started&&!plan.finished?'Tempo salvo para o próximo estudo. Sua sequência atual foi mantida.':'Tempo salvo. Seu próximo estudo usará essa preferência.';time.querySelector('.study-time-feedback').textContent=text;time.querySelector(`[data-study-minutes="${value}"]`)?.focus();return;}
  if(b.hasAttribute('data-study-preferences')){settings.hidden=!settings.hidden;b.setAttribute('aria-expanded',String(!settings.hidden));if(!settings.hidden)settings.querySelector('[name="topic"]')?.focus();return;}
  if(b.hasAttribute('data-study-all-topics'))showTopics(library.hidden);
 });
 document.addEventListener('click',event=>{
  if(!event.target.closest('#complete-summary'))return;
  const p=currentPlan();
  if(!p){
   state.planPractice=false;
   if(!state.currentQuestion)renderQuestion();
   selectTool('exercicios');revealActivity();return;
  }
  if(!p.reviewed||!p.started)return;
  const next=p.questionIds.find(id=>!p.answeredIds.includes(id));
  if(next){document.querySelector(`[data-plan-question="${next}"]`)?.click();revealActivity();}else finishStudy();
 });
 if(learner.plan&&!learner.plan.finished&&state.subject!==learner.plan.subject){state.subject=learner.plan.subject;state.currentQuestion=null;renderPersonalization();renderSummary();}
 selectTool(state.tool);renderPlan();if(state.page==='aprendizagem'){if(learner.plan?.finished)window.showStudyResult();else if(learner.plan?.started)resumeStudy(false);}
})();
