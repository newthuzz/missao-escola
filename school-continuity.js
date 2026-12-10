export const signals = {
 learning:'Dificuldade de aprendizagem', attendance:'Faltas registradas pela escola',
 recovery:'Recuperação de conteúdos', work:'Conciliar trabalho e estudos',
 materials:'Acesso a materiais', transport:'Transporte', connection:'Conectividade',
 waiting:'Pedido ainda sem atendimento', routine:'Organização da rotina',
 digital:'Engajamento digital a verificar'
};
const stages = {regular:'Acompanhamento regular',attention:'Necessidade de atenção',priority:'Atendimento prioritário',active:'Acompanhamento em andamento',completed:'Acompanhamento concluído'};
const origins = {student:'Relato do estudante',teacher:'Registro do professor',institution:'Registro oficial da instituição',platform:'Atividade observada na plataforma'};
const phaseLabels = {waiting:'Aguardando plano',active:'Em acompanhamento',completed:'Concluído'};
const auditLabels = {
 continuity_register:'Necessidade de apoio registrada',continuity_revision:'Plano de apoio revisado',
 approve:'Acesso de professor aprovado',reject:'Solicitação de professor analisada',teacher_assignments:'Atribuições atualizadas',
 teacher_access:'Acesso de professor atualizado',student_membership:'Vínculo de estudante atualizado',claim:'Atendimento assumido',
 assign:'Atendimento atribuído',status:'Situação do atendimento alterada',
 configure_class:'Turma atualizada',configure_subject:'Disciplina atualizada',configure_school:'Instituição atualizada'
};
const metrics = {students:'Estudantes vinculados',pending:'Pedidos pendentes',inProgress:'Atendimentos em andamento',due:'Revisões pendentes',plans:'Planos ativos',closed:'Concluídos'};
const fields = [
 ['reason','Motivo da triagem (equipe autorizada)',500,true],
 ['objective','Objetivo pedagógico acordado',500,true],
 ['actions','Ações propostas e próxima ação',2000,true],
 ['resources','Recursos educacionais ou links HTTPS',800,false],
 ['progress','Evolução observada',1200,false],
 ['outcome','Resultado da intervenção',1200,false]
];
const escape = value => String(value??'').replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const option = (value,label,active='') => `<option value="${escape(value)}" ${value===active?'selected':''}>${escape(label)}</option>`;
const options = (values,active) => Object.entries(values).map(([key,label])=>option(key,label,active)).join('');
const date = value => value?value.slice(0,10).split('-').reverse().join('/'):'';
const nextPage = (attribute,offset,more) => `<div class="peda-pagination"><button type="button" class="outline-button" ${attribute}="${offset-25}" ${offset?'':'disabled'}>Anterior</button><span>Página ${offset/25+1}</span><button type="button" class="outline-button" ${attribute}="${offset+25}" ${more?'':'disabled'}>Próxima</button></div>`;
export const studentSignalOptions = ()=>options(Object.fromEntries(Object.entries(signals).filter(([key])=>!['attendance','waiting','digital'].includes(key))));
const openCase = id => `<button type="button" class="outline-button" data-peda-action="open-thread" data-open-continuity data-id="${escape(id)}">Abrir acompanhamento</button>`;
const listing = (items,withNames=false)=>items.map(item=>`<article class="peda-row"><div><strong>${escape(item.title)}</strong><p>${escape([withNames&&item.student_name,item.class_name,item.subject_name,signals[item.continuity_signal],stages[item.plan_status]||(item.status==='closed'?'Concluído':'Sem plano'),item.review_on&&'Revisão '+date(item.review_on)].filter(Boolean).join(' · '))}</p></div>${openCase(item.id)}</article>`).join('')||'<p>Nenhum atendimento encontrado.</p>';

export async function showContinuityDashboard(area,{api,school,admin,classes,subjects}){
 let filters={},offset=0,rosterOffset=0,studentOffset=0,student=null,rosterClass='';
 let pendingRegistration,selectedSubject='',auditOffset=0;
 area.innerHTML=`
  <h2>Central de Permanência Escolar</h2>
  <p>Acompanhe pedidos e planeje ações de apoio com a equipe autorizada.</p>
  <form class="peda-filters" data-continuity-filter>
   <label>Turma<select name="class_id">${option('','Todas as turmas')}${classes.map(x=>option(x.id,x.name)).join('')}</select></label>
   <label>De<input type="date" name="since"></label><label>Até<input type="date" name="until"></label>
   <label>Tipo<select name="signal">${option('','Todos')}${options(signals)}</select></label>
   <label>Situação<select name="status">${option('','Todas')}${option('waiting','Aguardando atendimento')}${options(stages)}</select></label>
   <button class="outline-button">Aplicar filtros</button>
  </form>
  <p role="status" data-continuity-status></p><div data-continuity-results></div>
  <details class="surface-card continuity-panel" data-continuity-roster>
   <summary>${admin?'Registrar informação institucional':'Estudantes vinculados'}</summary>
   <label>Turma<select data-continuity-class>${option('','Escolha uma turma')}${classes.map(x=>option(x.id,x.name)).join('')}</select></label>
   <div data-continuity-roster-list></div><div data-continuity-student></div>
  </details>
  ${admin?`<details class="surface-card continuity-panel" data-continuity-audit><summary>Auditoria institucional</summary>
    <div data-continuity-audit-list></div></details>`:''}`;
 const status=area.querySelector('[data-continuity-status]');
 const results=area.querySelector('[data-continuity-results]');
 const roster=area.querySelector('[data-continuity-roster-list]');
 const individual=area.querySelector('[data-continuity-student]');
 let working=false;
 async function run(task){
  if(working)return;
  working=true;
  status.textContent='Consultando acompanhamento…';
  try{await task();status.textContent='';}
  catch(error){status.textContent=error.message;}
  finally{working=false;}
 }
 async function dashboard(){
  const data=await api('continuity_dashboard',{...filters,offset,school_id:school});
  results.innerHTML=`<div class="peda-metrics">${Object.entries(metrics).map(([key,label])=>`<article class="surface-card"><strong>${data.metrics?.[key]??0}</strong><span>${label}</span></article>`).join('')}</div>
   <details class="continuity-panel surface-card"><summary>Evolução dos pedidos por mês</summary>
    <ol class="continuity-months">${(data.trend||[]).map(point=>`<li><span>${escape(formatMonth(point.month))}</span><strong>${point.count}</strong></li>`).join('')}</ol>
   </details>${admin?'':`<h3>Atendimentos autorizados</h3>${listing(data.items||[],true)}${nextPage('data-continuity-page',offset,data.hasMore)}`}`;
 }
 async function showAudit(){
  const areaAudit=area.querySelector('[data-continuity-audit-list]');
  const data=await api('continuity_audit',{school_id:school,offset:auditOffset});
  areaAudit.innerHTML=data.items.map(item=>`<article class="peda-row"><div><strong>${escape(auditLabels[item.action]||item.action)}</strong>
   <p>${escape(item.professional)} · ${escape(new Date(item.created_at).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}))}</p></div></article>`).join('')||'<p>Nenhuma operação registrada.</p>';
  areaAudit.insertAdjacentHTML('beforeend',nextPage('data-continuity-audit-page',auditOffset,data.hasMore));
 }
 const audit=area.querySelector('[data-continuity-audit]');
 if(audit)audit.addEventListener('toggle',()=>{
  if(audit.open)void run(showAudit);
 });
 async function showRoster(){
  individual.replaceChildren();
  roster.replaceChildren();
  if(!rosterClass)return;
  const data=await api('continuity_roster',{class_id:rosterClass,offset:rosterOffset});
  roster.innerHTML=data.items.map(item=>`<article class="peda-row"><strong>${escape(item.display_name)}</strong><button type="button" class="outline-button" data-continuity-person="${escape(item.id)}">${admin?'Registrar para este estudante':'Ver acompanhamento'}</button></article>`).join('')||'<p>Nenhum estudante vinculado.</p>';
  roster.insertAdjacentHTML('beforeend',nextPage('data-continuity-roster-page',rosterOffset,data.hasMore));
 }
 async function showStudent(){
  const data=admin?null:await api('continuity_student',{class_id:rosterClass,student_id:student.id,offset:studentOffset});
  const selectedClass=classes.find(x=>x.id===rosterClass);
  const available=subjects.filter(x=>x.school_id===selectedClass.school_id&&(!x.class_id||x.class_id===rosterClass));
  const allowed=Object.fromEntries(Object.entries(signals).filter(([key])=>admin?key==='attendance':key!=='attendance'));
  individual.innerHTML=`<h3>${escape(student.name)}</h3><p>${escape(selectedClass.name)}</p>
   ${data?`<h4>Pedidos e intervenções</h4>${listing(data.items)}${nextPage('data-continuity-person-page',studentOffset,data.hasMore)}`:''}
   ${available.length?`<details class="surface-card continuity-panel"><summary>Registrar necessidade de apoio</summary>
    <form data-continuity-register>
     <label>Disciplina<select name="subject_id" required>${option('','Escolha')}${available.map(x=>option(x.id,x.name,selectedSubject)).join('')}</select></label>
     <label>Sinal observado<select name="signal" required>${option('','Escolha')}${options(allowed)}</select></label>
     ${admin?`<label>Faltas no período<input name="official_absences" type="number" min="1" max="400" required></label>
      <label>Início do período<input name="attendance_from" type="date" required></label>
      <label>Fim do período<input name="attendance_until" type="date" required></label>`:''}
     <label>Assunto<input name="title" required minlength="5" maxlength="140"></label>
     <label>Orientação inicial para o estudante<textarea name="description" required minlength="20" maxlength="4000" rows="3"></textarea></label>
     <p>${admin?'Use os registros oficiais de frequência da instituição.':'Registre apenas informações pedagógicas necessárias. O estudante verá a orientação inicial.'}</p>
     <button class="primary-button">Registrar acompanhamento</button>
    </form></details>`:'<p>Selecione uma turma com disciplina autorizada.</p>'}`;
 }
 area.addEventListener('submit',event=>{
  const form=event.target;
  if(!form.matches('[data-continuity-filter],[data-continuity-register]'))return;
  event.preventDefault();
  const body=Object.fromEntries(new FormData(form));
  if(form.hasAttribute('data-continuity-filter')){
   filters=body;offset=0;
   void run(dashboard);
   return;
  }
  void run(async()=>{
   const payload={...body,class_id:rosterClass,student_id:student.id};
   const draft=JSON.stringify(payload);
   if(pendingRegistration?.draft!==draft)pendingRegistration={draft,id:crypto.randomUUID()};
   selectedSubject=body.subject_id;
   const result=await api('continuity_register',{...payload,operation_id:pendingRegistration.id});
   pendingRegistration=null;
   if(admin){
    form.reset();
    await dashboard();
    individual.insertAdjacentHTML('afterbegin','<p role="status">Registro encaminhado à fila de professores autorizados.</p>');
   }else{
    const target=document.createElement('div');
    target.innerHTML=openCase(result.id);
    individual.append(target);
    target.firstElementChild.click();
   }
  });
 });
 area.addEventListener('change',event=>{
  if(!event.target.matches('[data-continuity-class]')||working)return;
  rosterClass=event.target.value;rosterOffset=0;
  void run(showRoster);
 });
 area.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button||working)return;
  const {continuityPage,continuityRosterPage,continuityPerson,continuityPersonPage}=button.dataset;
  if(button.hasAttribute('data-continuity-audit-page')){
   auditOffset=Number(button.dataset.continuityAuditPage);
   void run(showAudit);
  }
  if(continuityPage!==undefined){offset=Number(continuityPage);void run(dashboard);}
  if(continuityRosterPage!==undefined){rosterOffset=Number(continuityRosterPage);void run(showRoster);}
  if(continuityPerson){student={id:continuityPerson,name:button.closest('article').querySelector('strong').textContent};studentOffset=0;void run(showStudent);}
  if(continuityPersonPage!==undefined){studentOffset=Number(continuityPersonPage);void run(showStudent);}
 });
 await run(dashboard);
}
function formatMonth(value){
 const [year,month]=value.split('-');
 return month+'/'+year;
}
function showText(value,links=false){
 return String(value).split(/(https:\/\/[^\s<>"']+)/g).map(part=>links&&part.startsWith('https://')
  ?`<a href="${escape(part)}" target="_blank" rel="noopener noreferrer">${escape(part)}</a>`:escape(part)).join('');
}
function revisionDetails(row){
 return `<dl class="continuity-plan">${fields.filter(([key])=>row[key]).map(([key,label])=>`<div><dt>${label}</dt><dd>${showText(row[key],key==='resources')}</dd></div>`).join('')}
  <div><dt>Profissional responsável</dt><dd>${escape(row.author)}</dd></div>
  ${row.target_on?`<div><dt>Prazo combinado</dt><dd>${date(row.target_on)}</dd></div>`:''}
  ${row.review_on?`<div><dt>Próxima revisão</dt><dd>${date(row.review_on)}</dd></div>`:''}</dl>`;
}
function planForm(row={}){
 return `<form data-continuity-plan>
  <label>Situação do atendimento<select name="status">${options(stages,row.status||'active')}</select></label>
  ${fields.map(([key,label,max,required])=>`<label>${label}<textarea name="${key}" maxlength="${max}" rows="${key==='actions'?3:2}" ${required?'required minlength="3"':''}>${escape(row[key])}</textarea></label>`).join('')}
  <label>Prazo combinado (opcional)<input type="date" name="target_on" value="${escape(row.target_on)}"></label>
  <label>Próxima revisão<input type="date" name="review_on" value="${escape(row.review_on)}"></label>
  <button class="primary-button">${row.revision?'Salvar revisão':'Criar plano de apoio'}</button>
 </form>`;
}
export function showContinuityPlan(container,{api,id,canNotify=true}){
 let offset=0,refreshing=false,operation;
 const status=document.createElement('p');
 status.setAttribute('role','status');
 const content=document.createElement('div');
 container.append(status,content);
 async function render(){
  refreshing=true;
  try{
   const data=await api('continuity_case',{id,offset});
   if(!container.isConnected)return;
   const current=data.items[0];
   content.innerHTML=`<p>${escape(phaseLabels[data.phase]||'Aguardando plano')}${data.student?' · '+escape(data.student):''}</p>
    <p>${escape([origins[data.origin],signals[data.signal]].filter(Boolean).join(' · '))}</p>
    ${data.attendance?`<p>${data.attendance.count} faltas registradas entre ${date(data.attendance.from)} e ${date(data.attendance.until)}.</p>`:''}
    ${offset===0&&current?`<h4>Plano atual${current.status?' · '+stages[current.status]:''}</h4>${revisionDetails(current)}`:''}
    ${!offset&&!current?'<p>As ações combinadas aparecerão aqui quando o plano for definido.</p>':''}
    ${!offset&&data.editable?`<details class="continuity-panel" ${current?'':'open'}><summary>${current?'Revisar o plano':'Definir plano de apoio'}</summary>${planForm(current||data.draft)}</details>`:''}
    ${data.items.length?`<details class="continuity-panel" ${offset?'open':''}><summary>Histórico de revisões</summary>
     ${data.items.map(row=>`<details><summary>${date(row.created_at)} · Revisão ${row.revision}${row.status?' · '+stages[row.status]:''}</summary>${revisionDetails(row)}</details>`).join('')}
     ${nextPage('data-continuity-history',offset,data.hasMore)}</details>`:''}`;
   const form=content.querySelector('[data-continuity-plan]');
   if(form)form.dataset.revision=current?.revision||0;
  }finally{refreshing=false;}
 }
 function displayError(error){status.textContent=error.message;}
 container.addEventListener('click',event=>{
  const history=event.target.closest('[data-continuity-history]');
  if(history&&!refreshing){offset=Number(history.dataset.continuityHistory);void render().catch(displayError);}
 });
 container.addEventListener('submit',async event=>{
  const form=event.target;
  if(!form.matches('[data-continuity-plan]'))return;
  event.preventDefault();
  if(refreshing)return;
  const body={...Object.fromEntries(new FormData(form)),id,revision:Number(form.dataset.revision)};
  if(body.status==='completed'&&body.outcome.trim().length<3){status.textContent='Registre o resultado antes de concluir.';return;}
  if(body.status!=='completed'&&!body.review_on){status.textContent='Informe a data da próxima revisão.';return;}
  const draft=JSON.stringify(body);
  if(operation?.draft!==draft)operation={draft,id:crypto.randomUUID()};
  const save=form.querySelector('button');
  save.disabled=true;refreshing=true;
  status.textContent='Salvando plano…';
  try{
   await api('continuity_save',{...body,operation_id:operation.id});
   operation=null;
   await render();
   status.textContent=canNotify?'Plano salvo. O estudante recebeu uma notificação interna.':'Plano salvo na demonstração.';
  }catch(error){displayError(error);}
  finally{save.disabled=false;refreshing=false;}
 });
 return render().catch(displayError);
}

export function showContinuityDemo(area){
 let phase='available';
 let revisions=[];
 area.innerHTML=`<section class="surface-card continuity-panel"><h2>Demonstração da Central</h2>
  <p>Dados fictícios. Júlia, estudante da Turma Horizonte, precisa conciliar trabalho e estudos.</p>
  <p role="status" data-demo-status></p><div data-demo-flow></div>
  <button type="button" class="outline-button" data-demo-reset>Reiniciar demonstração</button>
 </section>`;
 const flow=area.querySelector('[data-demo-flow]');
 const status=area.querySelector('[data-demo-status]');
 const sample={objective:'Retomar a revisão de frações',actions:'Fazer duas revisões de 15 minutos na semana e anotar as dúvidas.',reason:'A estudante pediu ajuda para conciliar os horários.',resources:'Trilha de Matemática na Central de Estudos',review_on:new Date(Date.now()+7*86400000).toISOString().slice(0,10)};
 function paint(){
  flow.replaceChildren();
  if(phase==='available'){
   status.textContent='Visão da estudante.';
   flow.innerHTML='<button type="button" class="primary-button" data-demo-step>Enviar pedido de ajuda</button>';
  }else if(phase==='queued'){
   status.textContent='Pedido recebido pela professora da turma. A estudante pode acompanhar o andamento.';
   flow.innerHTML='<button type="button" class="primary-button" data-demo-step>Assumir como professora</button>';
  }else{
   const overview=document.createElement('div');
   flow.append(overview);
   showContinuityPlan(overview,{id:'demo',canNotify:false,api:async(op,body)=>{
    if(op==='continuity_save'){
     const {operation_id,id,...revision}=body;
     revisions=[{...revision,revision:revisions.length+1,author:'Professora Marina',created_at:new Date().toISOString()},...revisions];
     return {ok:true};
    }
    const student=phase==='student';
    const items=revisions.map(row=>{if(!student)return row;const {status,reason,...visible}=row;return visible;});
    return {items,draft:sample,editable:!student,student:'Júlia',origin:'student',signal:'work',phase:revisions[0]?.status==='completed'?'completed':revisions.length?'active':'waiting'};
   }});
   flow.insertAdjacentHTML('beforeend',`<button type="button" class="outline-button" data-demo-step>${phase==='student'?'Voltar à visão da professora':'Ver como estudante'}</button>`);
  }
 }
 area.addEventListener('click',event=>{
  if(event.target.closest('[data-demo-reset]')){phase='available';revisions=[];paint();return;}
  if(!event.target.closest('[data-demo-step]'))return;
  phase={available:'queued',queued:'teacher',teacher:'student',student:'teacher'}[phase];
  if(phase==='teacher'&&!revisions.length)status.textContent='A professora assumiu o atendimento e pode combinar a primeira ação com Júlia.';
  if(phase==='student')status.textContent=revisions.length?'Notificação interna. Seu plano de apoio foi atualizado.':'A professora está preparando o plano.';
  paint();
 });
 paint();
}
