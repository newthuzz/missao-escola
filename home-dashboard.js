/* Study indicators and private guidance for the support page. */
(() => {
 const carousel=document.getElementById('home-welcome');
 const track=carousel.querySelector('#home-slides');
 const slides=[...track.children];
 const controls=carousel.querySelector('.home-carousel-controls');
 const pages=[...controls.querySelectorAll('[data-carousel-slide]')];
 const play=controls.querySelector('[data-carousel-play]');
 const playIcon=play.querySelector('[data-carousel-play-icon]');
 const pauseIcon=play.querySelector('[data-carousel-pause-icon]');
 const announcement=carousel.querySelector('.home-carousel-status');
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const interval=7000;
 let slideIndex=0, timer, playing=!reducedMotion.matches, hovering=false, gesture=null, swiped=false;
 let finishTransition;
 let motionEnabled=!reducedMotion.matches, economy=false;

 function scheduleSlide(){
  clearTimeout(timer);
  const focused=document.activeElement;
  if(!economy&&playing&&!hovering&&!document.hidden&&document.body.dataset.screen==='inicio'&&(focused===play||!carousel.contains(focused))){
   timer=setTimeout(()=>showSlide(slideIndex+1),interval);
  }
 }

 function showSlide(index,announce=false){
  const next=(index+slides.length)%slides.length;
  if(next!==slideIndex){
   finishTransition?.();
   const previous=slides[slideIndex];
   const incoming=slides[next];
   const direction=index<slideIndex?-1:1;
   if(previous.contains(document.activeElement))pages[next].focus({preventScroll:true});
   pages[slideIndex].removeAttribute('aria-current');
   slideIndex=next;
   incoming.hidden=false;
   if(economy||!motionEnabled){
    previous.hidden=true;
   }else{
    previous.inert=true;
    previous.setAttribute('data-outgoing','');
    const opposite=direction<0;
    track.dataset.slideMotion=opposite?'backward':'forward';
    incoming.setAttribute('data-incoming','');
    // Commit both starting positions before moving the panels together.
    incoming.getBoundingClientRect();
    track.setAttribute('data-sliding','');
    const cleanupTimer=setTimeout(()=>finishTransition?.(),650);
    finishTransition=()=>{
     clearTimeout(cleanupTimer);
     incoming.removeEventListener('transitionend',endTransition);
     previous.hidden=true;
     previous.inert=false;
     previous.removeAttribute('data-outgoing');
     incoming.removeAttribute('data-incoming');
     track.removeAttribute('data-sliding');
     delete track.dataset.slideMotion;
     finishTransition=undefined;
    };
    function endTransition(event){
     if(event.target===incoming&&event.propertyName==='transform')finishTransition?.();
    }
    incoming.addEventListener('transitionend',endTransition);
   }
   pages[next].setAttribute('aria-current','true');
   if(announce)announcement.textContent=incoming.getAttribute('aria-label');
  }
  scheduleSlide();
 }

 function setPlaying(value){
  playing=value;
  const label=playing?'Pausar rotação automática':'Reproduzir rotação automática';
  play.setAttribute('aria-label',label);
  play.title=label;
  playIcon.toggleAttribute('hidden',playing);
  pauseIcon.toggleAttribute('hidden',!playing);
  scheduleSlide();
 }

 window.addEventListener('missao-light-mode',event=>{
  economy=event.detail;play.hidden=economy;
  if(economy)finishTransition?.();
  scheduleSlide();
 });
 controls.hidden=false;
 setPlaying(playing);
 play.addEventListener('click',()=>{
  if(!playing)motionEnabled=true;
  setPlaying(!playing);
 });
 controls.querySelectorAll('[data-carousel-step]').forEach(button=>{
  button.addEventListener('click',()=>showSlide(slideIndex+Number(button.dataset.carouselStep),true));
 });
 pages.forEach((button,index)=>button.addEventListener('click',()=>showSlide(index,true)));
 carousel.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key)||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  event.preventDefault();
  showSlide(slideIndex+(event.key==='ArrowLeft'?-1:1),true);
  if(pages.includes(event.target))pages[slideIndex].focus();
 });
 track.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){hovering=true;scheduleSlide();}});
 track.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'){hovering=false;scheduleSlide();}});
 carousel.addEventListener('focusin',scheduleSlide);
 carousel.addEventListener('focusout',()=>queueMicrotask(scheduleSlide));
 document.addEventListener('visibilitychange',scheduleSlide);
 window.addEventListener('missao-navigation',()=>{hovering=track.matches(':hover');scheduleSlide();});
 reducedMotion.addEventListener('change',event=>{
  motionEnabled=!event.matches;
  if(event.matches)finishTransition?.();
  setPlaying(!event.matches);
 });

 track.addEventListener('pointerdown',event=>{
  swiped=false;
  if(event.pointerType!=='mouse'&&event.isPrimary)gesture={id:event.pointerId,x:event.clientX,y:event.clientY};
 });
 track.addEventListener('pointercancel',()=>{gesture=null;});
 track.addEventListener('pointerup',event=>{
  if(gesture?.id!==event.pointerId)return;
  const dx=event.clientX-gesture.x, dy=event.clientY-gesture.y;
  gesture=null;
  if(Math.abs(dx)<45||Math.abs(dx)<=Math.abs(dy))return;
  swiped=true;
  showSlide(slideIndex+(dx<0?1:-1),true);
 });
 track.addEventListener('click',event=>{
  if(swiped&&event.detail>0){swiped=false;event.stopPropagation();event.preventDefault();return;}
  if(!event.target.closest('button'))slides[slideIndex].querySelector('.primary-button').click();
 });

 const guides = {
  acompanho: ['Que bom que você encontrou um ritmo. Veja o que está previsto para a semana ou retome seu plano.',
   [['Abrir meu plano', {go:'aprendizagem'}], ['Ver rotina da semana', {go:'rotina'}], ['Ajustar meu perfil', {go:'perfil'}]]],
  materias: ['Escolha um tema para revisar ou peça ajuda para entender o que ficou difícil.',
   [['Ver conteúdos de recuperação', {homeStudy:'topics'}], ['Retomar meu estudo', {startPersonalized:''}], ['Pedir ajuda pedagógica', {homeSupport:'overview'}]]],
  tempo: ['Planeje um bloco curto na rotina ou escolha um tempo disponível para estudar hoje.',
   [['Organizar minha rotina', {go:'rotina'}], ['Escolher tempo de estudo', {homeStudy:'time'}]]],
  frequencia: ['Se está difícil ir à escola, converse com a coordenação ou com um adulto de confiança. Eles podem ajudar a encontrar um próximo passo.',
   [['Pedir ajuda pedagógica', {homeSupport:'overview'}], ['Buscar apoio para permanecer na escola', {go:'oportunidades'}]]],
  professor: ['Se sua escola participa, você pode pedir ajuda aos professores autorizados da sua turma.',
   [['Pedir ajuda', {homeSupport:'overview'}], ['Encontrar um professor', {homeSupport:'directory'}]]],
  oportunidades: ['Confira materiais gratuitos, programas educacionais e caminhos para retomar os estudos.',
   [['Abrir Central de Oportunidades', {go:'oportunidades'}]]]
 };
 const options = [...document.querySelectorAll('[data-home-checkin]')];
 const result = document.querySelector('#home-checkin-result');
 const guidance = document.querySelector('#home-checkin-guidance');
 const links = document.querySelector('#home-checkin-links');
 const format = new Intl.NumberFormat('pt-BR');
 const percent = new Intl.NumberFormat('pt-BR',{style:'percent'});
 const countLabel = (value,singular,plural) => format.format(value)+' '+(value===1?singular:plural);

 function resetCheckin() {
  if(result.hidden)return;
  options.forEach(option=>option.setAttribute('aria-pressed','false'));
  guidance.textContent='';
  links.replaceChildren();
  result.hidden=true;
 }

 function showGuide(option) {
  if(option.getAttribute('aria-pressed')==='true'){resetCheckin();return;}
  const [message,actions]=guides[option.dataset.homeCheckin];
  options.forEach(button=>button.setAttribute('aria-pressed',String(button===option)));
  links.replaceChildren(...actions.map(([label,destination],index)=>{
   const button=document.createElement('button');
   button.type='button';
   button.className=index===0?'primary-button':'outline-button';
   button.textContent=label;
   Object.assign(button.dataset,destination);
   return button;
  }));
  result.hidden=false;
  guidance.textContent=message;
  result.scrollIntoView({block:'nearest'});
 }

 function render() {
  const plan=learner.plan;
  const answers=progress.events.filter(event=>event.kind==='questao').length;
  $('home-study-progress').textContent=plan?.started
   ? format.format(plan.answeredIds.length)+' de '+format.format(plan.questionIds.length)+' no plano atual.'
   : answers?countLabel(answers,'questão resolvida registrada','questões resolvidas registradas')+'.':'Nenhuma atividade registrada ainda.';

  const total=routine.sessions.length;
  const done=routine.sessions.filter(session=>R.completed(routine,session.id,today)).length;
  const hasWeeklyGoal=Boolean(routine.savedAt&&total);
  $('home-weekly-value').textContent=hasWeeklyGoal?percent.format(Math.floor(100*done/total)/100):'Sem meta';
  $('home-weekly-progress').textContent=hasWeeklyGoal
   ? format.format(done)+' de '+format.format(total)+(total===1?' bloco concluído':' blocos concluídos')
   : 'Monte sua rotina de estudos.';

  const units=new Set([...learner.planHistory,plan].filter(item=>item?.finished&&item.unitId).map(item=>item.unitId));
  $('home-completed-value').textContent=format.format(units.size);

  const grade=A.schoolYear(learner);
  const observed=new Set(learner.observations.map(item=>A.canonical(item.questionId)));
  const pending=[...observed].map(A.question).filter(q=>q&&grade&&q.minGrade<=grade&&A.reviewInfo(learner,q,today).overdue).length;
  $('home-recovery-progress').textContent=pending
   ? countLabel(pending,'questão com revisão sugerida','questões com revisão sugerida')+'.'
   : observed.size?'Nenhuma revisão pendente para hoje.':'Suas revisões aparecem após as primeiras tentativas.';
 }

 document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button||button.disabled)return;
  const {homeCheckin,homeSupport,homeStudy,homeRewardTab}=button.dataset;
  if(homeRewardTab){
   navigate('recompensas');
   const tab=document.getElementById(homeRewardTab);
   tab.click();
   tab.focus({preventScroll:true});
   return;
  }
  if(homeCheckin){showGuide(button);return;}
  if(homeSupport){
   const support=document.querySelector('#pedagogy-support');
   const target=homeSupport==='directory' && support?.querySelector('[data-student-teacher]:enabled')
    || support?.querySelector('[data-peda-form="request"] [name="title"],[data-peda-action="login"]');
   if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'center'});}
   else navigate('apoio',true,{supportView:homeSupport});
   return;
  }
  if(homeStudy){
   navigate('aprendizagem');
   if(state.page==='aprendizagem'&&A.schoolYear(learner))window.showStudyEntry?.(homeStudy);
  }
 });
 window.MissaoHome=Object.freeze({render,reset:resetCheckin});
})();
