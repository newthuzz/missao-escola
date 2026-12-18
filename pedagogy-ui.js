import {showContinuityDashboard,showContinuityDemo,showContinuityPlan,studentSignalOptions} from './school-continuity.js';
import {pedagogyCall,subscribePedagogy,teacherSignupBody,teacherActivationBody} from './pedagogy-api.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statuses={pending:'Aguardando análise',approved:'Aprovado',rejected:'Não aprovado',cancelled:'Cancelado',open:'Aguardando atendimento',in_progress:'Em andamento',answered:'Respondido',closed:'Concluído'};
const difficulties={content:'Entender a matéria',activity:'Resolver uma atividade',pace:'Acompanhar as aulas',organization:'Organizar os estudos',other:'Outro assunto',sensitive:'Coordenação (reservado)'};
const bell='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 16h14l-2-3V9a5 5 0 0 0-10 0v4Z"/><path d="M10 20h4m-2-18v2"/></svg>';
const date=v=>new Date(v).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'});
const button=(action,label,attrs='')=>`<button type="button" class="outline-button" data-peda-action="${action}" ${attrs}>${label}</button>`;
const empty=(title,copy)=>`<div class="peda-empty"><h3>${esc(title)}</h3><p>${esc(copy)}</p></div>`;
const tag=s=>`<span class="peda-tag state-${esc(s)}">${esc(statuses[s]||s)}</span>`;
const options=(rows,selected='')=>rows.map(r=>`<option value="${esc(r.id)}" ${r.id===selected?'selected':''}>${esc(r.name)}</option>`).join('');
export function mountPedagogy({getToken,getUser,refreshAccount,signOut}){
 let connectionState='polling',activeOwner=getUser(),ctx=null,unavailable='',generation=0,busy=false,loginMode='student',teacherForm=false,catalog=null,catalogPromise=null,view='overview',offset=0,school='',threadId=null,thread=null,older=[],poll=null,disposeRealtime=null,refreshTimer=null,lastRequest=null,lastMessage=null,lastSchool=null,lastTeacher=null,directory=null,listedTeachers=[],workspace='student',switchingWorkspace=false,teacherActivation=new URLSearchParams(location.search).get('professor')==='ativar';if(teacherActivation)loginMode='teacher';
 const pages={};for(const [id,title]of [['professor','Painel do professor'],['administracao','Administração institucional'],['professor-pendente','Solicitação de professor']]){const page=document.createElement('section');page.id='page-'+id;page.className='page pedagogy-page';page.setAttribute('aria-label',title);page.innerHTML='<p role="status">Verificando seu acesso…</p>';document.querySelector('.app-footer').before(page);labels[id]=title;pages[id]=page;}
 const support=document.createElement('section');support.id='pedagogy-support';support.className='peda-student-support';support.setAttribute('aria-labelledby','pedagogy-support-title');document.querySelector('#page-apoio .support-layout').append(support);
 const notices=document.createElement('p');notices.className='peda-notice';notices.setAttribute('role','status');notices.setAttribute('aria-live','polite');
 const workspaceBar=document.createElement('nav');workspaceBar.className='workspace-switcher';workspaceBar.hidden=true;workspaceBar.setAttribute('aria-label','Trocar ambiente');workspaceBar.innerHTML='<span>Seu ambiente</span><div role="group" aria-label="Ambientes disponíveis"><button type="button" data-workspace="admin" aria-label="Administrador"><span class="workspace-label-long">Administrador</span><span class="workspace-label-short" aria-hidden="true">Admin</span></button><button type="button" data-workspace="teacher">Professor</button><button type="button" data-workspace="student">Aluno</button></div><p role="status" data-workspace-status></p>';document.querySelector('.content-wrap').prepend(workspaceBar);
 function canSwitchWorkspace(){return ctx?.canSwitchWorkspace===true&&ctx?.role==='admin';}
 function rememberWorkspace(){try{sessionStorage.setItem('missao-escola-workspace:'+getUser(),workspace);}catch{}}
 function initialWorkspace(){if(!canSwitchWorkspace())return ctx?.role||'student';let saved;try{saved=sessionStorage.getItem('missao-escola-workspace:'+getUser());}catch{}return ['admin','teacher','student'].includes(saved)?saved:'admin';}
 function changeWorkspace(next){if(next===workspace)return;workspace=next;rememberWorkspace();threadId=null;thread=null;older=[];lastMessage=null;lastRequest=null;filterValues={};view='overview';offset=0;setEnvironment();refreshAccount?.();window.dispatchEvent(new CustomEvent('missao-workspace-change',{detail:{workspace}}));}
 const originalNavigate=navigate;
 navigate=function(page,...args){
  if(canSwitchWorkspace()){
   if(page==='professor')changeWorkspace('teacher');
   else if(page==='administracao')changeWorkspace('admin');
   else if(!['social','professor-pendente'].includes(page)&&!(page==='recompensas'&&workspace==='admin'))changeWorkspace('student');
  }
  if(ctx&&!canSwitchWorkspace()&&['teacher','admin'].includes(ctx.role)&&!['professor','administracao','social','professor-pendente'].includes(page))page=ctx.role==='admin'?'administracao':'professor';
  const result=originalNavigate(page,...args);
  if(['professor','administracao','professor-pendente','apoio'].includes(page)){
   const entry=page==='apoio'?args[1]?.supportView:null;
   view=['requests','directory'].includes(entry)?entry:'overview';
   offset=0;threadId=null;
   if(entry)filterValues={};
   render().then(()=>{
    if(!entry||state.page!=='apoio')return;
    const target=entry==='directory'&&support.querySelector('[data-student-teacher]:enabled')
     || support.querySelector('.peda-view h2,.peda-view h3')
     || support.querySelector('#pedagogy-support-title');
    if(target){if(target.matches('h2,h3'))target.tabIndex=-1;target.focus();}
   });
   activateLive();
  }else cleanupLive();
  if(page==='jornada')updateJourneyRequests();
  return result;
 };
 function currentRoot(){return state.page==='professor'?pages.professor:state.page==='administracao'?pages.administracao:state.page==='professor-pendente'?pages['professor-pendente']:state.page==='social'?document.querySelector('#page-social'):support;}
 async function api(op,body={}){const owner=getUser(),version=generation;if(!owner&&op!=='catalog')throw Error('Entre na sua conta para continuar.');const result=await pedagogyCall(getToken,op,{...body,workspace:op==='switch_workspace'?body.workspace:workspace});if(op!=='catalog'&&(owner!==getUser()||version!==generation))throw Error('A conta mudou. Abra o atendimento novamente.');return result;}
 // Share the authenticated student's first page between the dashboard and Meus pedidos.
 let recentRequests=null;
 function readRecentRequests(){
  const user=getUser(),version=generation;
  if(recentRequests?.user===user&&recentRequests.version===version&&recentRequests.expires>Date.now())return recentRequests.promise;
  const entry={user,version,expires:Infinity,promise:null};
  recentRequests=entry;
  entry.promise=api('requests',{mine:'true',offset:0}).then(result=>{
   entry.expires=Date.now()+60000;
   return result;
  }).catch(error=>{
   if(recentRequests===entry)recentRequests=null;
   throw error;
  });
  return entry.promise;
 }
 async function updateJourneyRequests(){
  const summary=document.querySelector('#home-help-progress');
  if(state.page!=='jornada'||!summary)return;
  if(!getUser()){summary.textContent='Entre na sua conta para consultar seus pedidos.';return;}
  if(!ctx){summary.textContent=unavailable?'Pedidos indisponíveis agora. Confira a Rede de Apoio.':'Verificando acesso aos seus pedidos…';return;}
  if(workspace!=='student'){summary.textContent='Consulte seus atendimentos no painel institucional.';return;}
  const user=getUser(),version=generation;
  summary.textContent='Consultando seus pedidos…';
  try{
   const {items,hasMore}=await readRecentRequests();
   if(user!==getUser()||version!==generation||workspace!=='student'||state.page!=='jornada')return;
   summary.textContent=items.length
    ? (hasMore?`${items.length} pedidos recentes`:`${items.length} ${items.length===1?'pedido registrado':'pedidos registrados'}`)+'. Último pedido: '+(statuses[items[0].status]||'consulte seus pedidos')+'.'
    : 'Nenhum pedido de ajuda registrado.';
  }catch{
   if(user===getUser()&&version===generation&&workspace==='student'&&state.page==='jornada')summary.textContent='Pedidos indisponíveis agora. Confira a Rede de Apoio para tentar novamente.';
  }
 }
 async function getCatalog(){if(catalog)return catalog;if(!catalogPromise)catalogPromise=api('catalog').then(value=>catalog=value).finally(()=>catalogPromise=null);return catalogPromise;}
 function notice(message,error=false){notices.textContent=message;notices.classList.toggle('is-error',error);currentRoot().prepend(notices);}
 function cleanupLive(){clearInterval(poll);clearTimeout(refreshTimer);disposeRealtime?.();disposeRealtime=null;poll=null;}
 function activePage(){return ['professor','administracao','professor-pendente','apoio'].includes(state.page);}
 function activateLive(){cleanupLive();paintConnection();if(!ctx||document.hidden||!activePage())return;const refresh=()=>{clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>refreshData(true),300);};disposeRealtime=subscribePedagogy({getToken,getUser,onChange:refresh,onStatus:value=>{connectionState=value;paintConnection();}});poll=setInterval(()=>refreshData(true),25000);}
 function paintConnection(){document.querySelectorAll('[data-peda-connection]').forEach(n=>{n.textContent=connectionState==='offline'?'Conexão indisponível. Os envios só são confirmados após resposta do servidor.':connectionState==='realtime'?'Atualizações automáticas ativas.':'Atualizando periodicamente. Você também pode atualizar a conversa.';});}
 function setEnvironment(){if(!canSwitchWorkspace())workspace=ctx?.role||'student';const staff=ctx&&['teacher','admin'].includes(workspace);workspaceBar.hidden=!canSwitchWorkspace();workspaceBar.querySelectorAll('[data-workspace]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.workspace===workspace));b.disabled=switchingWorkspace;});document.body.classList.toggle('pedagogy-staff',Boolean(staff));document.body.dataset.institutionalRole=ctx?.role||'';document.body.dataset.workspace=workspace;document.querySelectorAll('.institutional-link').forEach(n=>n.remove());if(staff){const nav=document.createElement('button');nav.type='button';nav.className='nav-link institutional-link';nav.dataset.page=workspace==='admin'?'administracao':'professor';nav.innerHTML=`<span class="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><use href="#nav-icon-school"/></svg></span><span>${workspace==='admin'?'Painel administrativo':'Painel do professor'}</span>`;document.querySelector('.side-nav').append(nav);}}
 function authGate(root,role){if(!getUser()){root.innerHTML=empty('Entre na sua conta','Seu acesso será conferido antes de abrir este ambiente.')+button('login','Entrar ou criar conta');return false;}if(!ctx){root.innerHTML=empty('Não foi possível verificar seu acesso',unavailable||'Confira sua conexão e tente novamente.')+button('refresh-context','Tentar novamente');return false;}if(ctx.role!==role&&!(role==='teacher'&&canSwitchWorkspace())){root.innerHTML=empty('Acesso não autorizado','Este ambiente exige uma autorização institucional ativa.')+button('login','Abrir minha conta');return false;}return true;}
 function schoolChoice(){return `<label>Instituição<select data-peda-school>${options(ctx.schools,school)}</select></label>`;}
 function navigation(admin){const items=admin?[['overview','Visão geral'],['continuity','Permanência escolar'],['schools','Escolas'],['applications','Solicitações de professores'],['requests','Atendimentos'],['teachers','Professores'],['settings','Turmas e vínculos'],['notifications','Notificações'],['profile','Meu perfil']]:[['overview','Visão geral'],['continuity','Permanência escolar'],['requests','Pedidos de ajuda'],['mine','Meus atendimentos'],['history','Histórico'],['notifications','Notificações'],['profile','Meu perfil']];return `<nav class="peda-navigation" aria-label="${admin?'Administração':'Professor'}">${items.map(([id,label])=>`<button type="button" data-peda-view="${id}" aria-current="${view===id?'page':'false'}">${label}</button>`).join('')}</nav>`;}
 function pager(hasMore){return `<div class="peda-pagination">${button('previous','Anterior',offset?'':'disabled')}<span>Página ${offset/25+1}</span>${button('next','Próxima',hasMore?'':'disabled')}</div>`;}
 function shell(root,admin){root.innerHTML=`<header class="peda-heading"><div><span class="section-kicker">${admin?'ADMINISTRAÇÃO INSTITUCIONAL':'APOIO QUE APROXIMA'}</span><h1>${admin?'Sua instituição, em acompanhamento':'Painel do professor'}</h1><p>Atendimentos autorizados, com continuidade e cuidado.</p></div><div class="peda-toolbar">${admin&&canSwitchWorkspace()?'<button type="button" class="outline-button" data-go="recompensas">Missão Rewards</button>':''}${button('notifications','<span class="support-bell">'+bell+'<b data-peda-unread>'+ctx.unread+'</b></span><span>Notificações</span>','aria-label="Abrir notificações"')}${button('refresh-view','Atualizar')}${button('logout','Sair')}</div></header><div class="peda-layout">${navigation(admin)}<div class="peda-main">${admin&&ctx.schools.length?schoolChoice():''}<p class="peda-connection" data-peda-connection role="status"></p><div class="peda-view" aria-live="polite"><p role="status">Carregando…</p></div></div></div>`;root.prepend(notices);}
 async function render(){try{return await renderContent();}catch(error){notice(error.message,true);}}
 function markStudentTab(){
  const selected=threadId||view==='requests'?'my-requests':view==='notifications'?'notifications':'new-request';
  for(const tab of support.querySelectorAll('.peda-student-tabs button'))tab.setAttribute('aria-pressed',String(tab.dataset.pedaAction===selected));
 }
 async function renderContent(){
  if(!activePage())return;
  const version=generation,root=currentRoot();notices.textContent='';
  if(state.page==='professor-pendente'){if(!ctx){root.innerHTML=empty('Consulte sua solicitação',unavailable||'Entre na conta para acompanhar a análise.')+button('login','Abrir minha conta');return;}root.innerHTML=`<div class="page-intro"><span class="section-kicker">ACESSO INSTITUCIONAL</span><h1>Seu cadastro de professor</h1><p>Confirmar o e-mail não substitui a aprovação da instituição.</p></div>${(ctx.teacherRegistrations||[]).filter(r=>r.state==='pending').map(r=>`<article class="surface-card peda-application"><h2>${esc(r.school_name)}</h2><p>Seu cadastro foi preparado pela escola. A administração precisa conferir o vínculo e as atribuições antes da ativação.</p></article>`).join('')}${ctx.applications.length?ctx.applications.map(a=>`<article class="surface-card peda-application"><h2>${esc(a.school_name)}</h2>${tag(a.status)}<p>${a.status==='pending'?'Seu cadastro foi recebido! Estamos aguardando a análise da administração da sua instituição. Assim que houver uma atualização, você será informado.':esc(a.public_reason||'Consulte a administração para orientações sobre seu acesso.')}</p><small>Solicitado em ${date(a.created_at)}</small>${a.status==='pending'?button('cancel-application','Cancelar solicitação',`data-id="${a.id}"`):''}</article>`).join(''):(ctx.teacherRegistrations||[]).some(r=>r.state==='pending')?'':empty('Nenhuma solicitação enviada','Você pode solicitar acesso a uma instituição cadastrada.')}${button('show-application','Solicitar cadastro de professor')}${button('refresh-context','Atualizar status')}${button('student','Continuar como aluno')}`;return;}
  if(state.page==='professor'||state.page==='administracao'){
   const admin=state.page==='administracao';if(!authGate(root,admin?'admin':'teacher'))return;school=ctx.schools.some(s=>s.id===school)?school:ctx.schools[0]?.id||'';shell(root,admin);
   if(admin&&!school&&view!=='schools'){root.querySelector('.peda-view').innerHTML=empty('Nenhuma escola vinculada','Cadastre sua primeira escola ou solicite ao responsável o vínculo a uma escola existente.')+'<button type="button" class="primary-button" data-peda-view="schools">Cadastrar primeira escola</button>';return;}
   try{await paintView(root,admin);}catch(error){if(version===generation)notice(error.message,true);}return;
  }
  const demo=view==='continuity-demo';
  const signedIn=!!getUser();
  const enabled=signedIn&&ctx&&!demo;
  support.dataset.mode=demo?'demo':enabled?'student':'entry';
  const icon=id=>`<svg class="home-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#nav-icon-${id}"/></svg>`;
  const title=demo?'Demonstração do atendimento':'Fale com a escola';
  const heading=`<h2 id="pedagogy-support-title">${icon('school')}${title}</h2>`;
  const demoButton=button('continuity-demo','Demonstração');
  const teacherButton=ctx&&!canSwitchWorkspace()?button('show-application','Sou professor'):'';
  if(signedIn&&!ctx&&!demo&&!unavailable){
   support.innerHTML=`${heading}<p role="status">Verificando a disponibilidade de apoio na sua escola…</p>`;
   return;
  }
  if(!signedIn&&!demo){
   support.innerHTML=`<div class="support-form">${heading}
    <p>Entre para enviar e acompanhar pedidos de ajuda. A disponibilidade depende da participação da sua escola.</p></div>
    <div class="support-actions"><button type="button" class="primary-button" data-peda-action="login">Entrar ou criar conta</button>${demoButton}</div>`;
   support.prepend(notices);
   return;
  }
  const tabs=enabled?`<div class="peda-student-tabs" role="group" aria-label="Atendimento escolar">
   ${button('new-request','<svg aria-hidden="true" class="home-icon" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><span>Novo pedido</span>')}
   ${button('my-requests',icon('missions')+'<span>Meus pedidos</span>')}
   ${button('notifications','<span class="support-bell">'+bell+'<b data-peda-unread>'+ctx.unread+'</b></span><span>Notificações</span>')}
  </div>`:'';
  support.innerHTML=`${heading}${tabs}
   ${demo?button('new-request','Voltar ao apoio'):''}
   <div class="peda-view"></div>
   ${demo?'':`<div class="support-actions">${enabled?'<p class="peda-connection" data-peda-connection role="status"></p>':''}${demoButton}${teacherButton}</div>`}`;
  support.prepend(notices);
  const area=support.querySelector('.peda-view');
  if(demo){showContinuityDemo(area);return;}
  if(!ctx){area.innerHTML=empty('Apoio temporariamente indisponível',unavailable||'Não foi possível verificar seu acesso.')+button('refresh-context','Tentar novamente');return;}
  markStudentTab();
  updateUnread();
  paintConnection();
  if(threadId){await loadThread(area);return;}if(view==='notifications'){await showNotifications(area);return;}if(view==='requests'){await showRequests(area,false);return;}await requestForm(area);
 }
 async function paintView(root,admin){const area=root.querySelector('.peda-view');
  if(threadId)return loadThread(area);
  if(view==='continuity'){
   const cat=await getCatalog();
   const assignments=ctx.assignments||[];
   const ownerTeacher=!admin&&canSwitchWorkspace();
   const classes=cat.classes.filter(c=>admin?c.school_id===school:ownerTeacher?ctx.schools.some(x=>x.id===c.school_id):assignments.some(a=>a.class_id===c.id));
   const subjects=admin||ownerTeacher?cat.subjects:assignments.map(a=>({id:a.subject_id,name:a.subject_name,class_id:a.class_id,school_id:classes.find(c=>c.id===a.class_id)?.school_id}));
   return showContinuityDashboard(area,{api,school:admin?school:'',admin,classes,subjects});
  }
  if(view==='overview'){const data=await api(admin?'metrics':'teacher_metrics',admin?{school_id:school}:{}),names=admin?{pending:'Cadastros pendentes',approved:'Cadastros aprovados',rejected:'Cadastros rejeitados',activeTeachers:'Professores ativos',openRequests:'Pedidos pendentes',closedRequests:'Atendimentos concluídos'}:{waiting:'Aguardando resposta',inProgress:'Em andamento',answered:'Respondidos',closed:'Concluídos'};area.innerHTML=`<div class="peda-metrics">${Object.entries(names).map(([key,name])=>`<article class="surface-card"><strong>${esc(data[key]??0)}</strong><span>${name}</span></article>`).join('')}</div>`;return;}
  if(['requests','mine','history'].includes(view))return showRequests(area,admin);
  if(view==='notifications')return showNotifications(area);
  if(view==='profile'){area.innerHTML=`<h2>Meu perfil institucional</h2><form data-peda-form="profile"><label>Nome para os atendimentos<input name="display_name" minlength="2" maxlength="120" required value="${esc(ctx.profile?.display_name||'')}"></label><button class="primary-button">Salvar nome</button></form><h3>Vínculos autorizados</h3>${ctx.assignments.map(a=>`<p>${esc(a.class_name)} · ${esc(a.subject_name)}</p>`).join('')||'<p>As permissões institucionais são administradas pela escola.</p>'}${button('login','Conta e senha')}`;return;}
  if(admin&&view==='schools'){area.innerHTML=`<h2>Escolas</h2><section class="surface-card peda-application"><h3>Cadastrar nova escola</h3><p>A nova escola ficará vinculada à sua conta administradora. Depois, você poderá cadastrar as turmas e disciplinas.</p><form data-peda-form="create-school"><label>Nome da escola<input name="name" required minlength="2" maxlength="160" autocomplete="organization" placeholder="Nome completo da escola"></label><label>Contato da coordenação (opcional)<textarea name="support_contact" maxlength="300" rows="3" placeholder="Como encontrar a coordenação desta escola"></textarea></label><button class="primary-button">Cadastrar escola</button></form></section><h3>Escolas que você administra</h3>${ctx.schools.map(s=>`<article class="surface-card peda-row"><div><h3>${esc(s.name)}</h3><p>${esc(s.support_contact||'Contato ainda não informado.')}</p></div>${button('open-school','Gerenciar escola',`data-id="${s.id}"`)}</article>`).join('')||empty('Nenhuma escola vinculada','Use o formulário para cadastrar a primeira escola.')}`;return;}
  const cat=await getCatalog();if(view==='applications'){
   const result=await api('applications',{school_id:school,offset,...filters(root)});area.innerHTML=`<h2>Solicitações de professores</h2><form data-peda-form="application-filter" class="peda-filters"><label>Pesquisar<input name="q" maxlength="100" value="${esc(filters(root).q||'')}" placeholder="Nome ou e-mail"></label><label>Status<select name="status"><option value="">Todos</option>${['pending','approved','rejected','cancelled'].map(k=>`<option value="${k}" ${filters(root).status===k?'selected':''}>${statuses[k]}</option>`).join('')}</select></label><button class="outline-button">Filtrar</button></form><div class="peda-applications">${result.items.map(a=>`<article class="surface-card peda-application"><header><h3>${esc(a.full_name)}</h3>${tag(a.status)}</header><p>${esc(a.email)} · ${esc(a.school_name)}</p><small>${date(a.created_at)}</small><p>${esc(a.notes||'Sem informações complementares.')}</p>${a.status==='pending'?`<form data-peda-form="approve" data-id="${a.id}"><fieldset><legend>Combinações de turma e disciplina autorizadas</legend>${a.class_ids.flatMap(classId=>a.subject_ids.map(subjectId=>`<label class="peda-check"><input type="checkbox" name="assignment_pairs" value="${classId}|${subjectId}" ${a.class_ids.length===1&&a.subject_ids.length===1?'checked':''}>${esc(cat.classes.find(c=>c.id===classId)?.name||'Turma indisponível')} · ${esc(cat.subjects.find(c=>c.id===subjectId)?.name||'Disciplina indisponível')}</label>`)).join('')}</fieldset><label class="peda-check"><input type="checkbox" name="confirmed" required>Conferi o vínculo do solicitante e as atribuições selecionadas.</label><button class="primary-button">Aprovar acesso</button></form><details><summary>Rejeitar solicitação</summary><form data-peda-form="reject" data-id="${a.id}"><label>Justificativa para o solicitante<textarea name="reason" maxlength="500" rows="3"></textarea></label><button class="outline-button">Confirmar rejeição</button></form></details>`:`<p>${esc(a.public_reason)}</p>`}</article>`).join('')||empty('Nenhuma solicitação neste filtro','Novos cadastros aparecem aqui quando enviados à sua instituição.')}</div>${pager(result.hasMore)}`;return;
  }
  if(admin&&view==='teachers'){
   const result=await api('teachers',{school_id:school,offset});listedTeachers=result.items;const classes=cat.classes.filter(c=>c.school_id===school),subjects=cat.subjects.filter(s=>s.school_id===school),ready=classes.length&&subjects.length,activationLink=location.origin+location.pathname+'?professor=ativar#social';
   area.innerHTML=`<h2>Professores</h2><section class="surface-card peda-application"><h3>Cadastrar professor por e-mail</h3><p>Se a pessoa já tiver conta confirmada, o vínculo é ativado agora. Caso contrário, ela deverá criar e confirmar a própria conta com o mesmo e-mail. Você não precisa definir a senha dela.</p>${ready?`<form data-peda-form="register-teacher"><label>Nome do professor<input name="display_name" required minlength="2" maxlength="120" autocomplete="name"></label><label>E-mail do professor<input name="email" type="email" required maxlength="254" autocomplete="email"></label><fieldset><legend>Turmas e disciplinas autorizadas</legend>${classes.map(c=>`<fieldset><legend>${esc(c.name)}</legend>${subjects.map(s=>`<label class="peda-check"><input name="assignment_pairs" type="checkbox" value="${c.id}|${s.id}">${esc(s.name)}</label>`).join('')}</fieldset>`).join('')}</fieldset><label class="peda-check"><input type="checkbox" name="confirmed" required>Confirmei o vínculo docente e as atribuições selecionadas.</label><button class="primary-button">Cadastrar professor</button></form>`:empty('Cadastre as turmas e disciplinas primeiro','A escola precisa ter pelo menos uma turma e uma disciplina para vincular um professor.')+button('open-school','Configurar turmas e disciplinas',`data-id="${school}"`)}<details><summary>Como o professor ativa o cadastro?</summary><p>Compartilhe este link com o professor. Ele deve usar o e-mail que você cadastrou. Se já tiver conta, basta entrar como professor. Nenhum convite por e-mail é enviado por este formulário.</p><label>Link de ativação<input data-teacher-activation-link readonly value="${esc(activationLink)}"></label>${button('copy-teacher-link','Copiar link de ativação')}</details></section><h3>Professores vinculados</h3>${result.items.map(t=>`<article class="surface-card peda-row"><div><h3>${esc(t.display_name||'Professor')}${t.teacher_id===ctx.userId?' · Você':''}</h3><p>${esc(t.email)}</p><p>${t.state==='pending'?'Aguardando ativação da conta':!t.active?'Suspenso':!t.assignments?'Sem turmas e disciplinas definidas':t.assignments+' atribuições · Ativo'}</p></div>${t.state==='pending'?button('cancel-teacher-registration','Cancelar cadastro',`data-id="${t.registration_id}"`):button('edit-teacher','Editar atribuições',`data-id="${t.teacher_id}"`)+button('teacher-access',t.active?'Suspender acesso':'Reativar acesso',`data-id="${t.teacher_id}" data-active="${!t.active}"`)}</article>`).join('')||empty('Nenhum professor vinculado','Cadastre um professor acima ou aprove uma solicitação recebida.')}${pager(result.hasMore)}`;return;
  }
  if(view==='settings'){const members=await api('members',{school_id:school,offset}),sc=ctx.schools.find(s=>s.id===school);area.innerHTML=`<h2>Turmas, disciplinas e vínculos</h2><div class="peda-settings-grid"><form data-peda-form="configure"><label>Nova turma<input name="name" required maxlength="100"></label><input type="hidden" name="kind" value="class"><button class="primary-button">Adicionar turma</button></form><form data-peda-form="configure"><label>Nova disciplina<input name="name" required minlength="2" maxlength="100"></label><input type="hidden" name="kind" value="subject"><button class="primary-button">Adicionar disciplina</button></form></div><form data-peda-form="enroll"><h3>Confirmar vínculo de aluno</h3><p>O aluno deve ter uma conta com e-mail confirmado.</p><label>E-mail do aluno<input name="email" type="email" required></label><label>Turma<select name="class_id" required>${options(cat.classes.filter(c=>c.school_id===school))}</select></label><button class="primary-button">Vincular aluno</button></form><form data-peda-form="school-settings"><h3>Contato institucional</h3><label>Como encontrar a coordenação<input name="support_contact" maxlength="300" value="${esc(sc.support_contact)}"></label><label class="peda-check"><input type="checkbox" name="coordination_enabled" ${sc.coordination_enabled?'checked':''}>Disponibilizar o canal reservado à coordenação autorizada</label><p>O acesso reservado depende de uma autorização específica, configurada pelo responsável pelo banco.</p><button class="primary-button">Salvar configuração</button></form><h3>Alunos vinculados</h3>${members.items.map(m=>`<article class="peda-row"><div><strong>${esc(m.display_name||m.email)}</strong><p>${esc(m.class_name)} · ${m.active?'Vínculo ativo':'Inativo'}</p></div>${m.active?button('unenroll','Encerrar vínculo',`data-class="${m.class_id}" data-email="${esc(m.email)}"`):''}</article>`).join('')||'<p>Nenhum aluno vinculado.</p>'}${pager(members.hasMore)}`;}
 }
 let filterValues={};const filters=()=>filterValues;
 async function showRequests(area,admin){const cat=await getCatalog(),f={...filterValues,...(admin?{school_id:school}:{}),...(view==='mine'?{mine:'true'}:{}),...(view==='history'?{status:'closed'}:{}),offset};const studentView=state.page==='apoio'&&workspace==='student';const result=studentView&&!offset&&!Object.values(filterValues).some(Boolean)?await readRecentRequests():await api('requests',studentView?{...f,mine:'true'}:f);area.innerHTML=`<h2>${view==='history'?'Histórico de atendimentos':studentView?'Meus pedidos':'Pedidos de ajuda'}</h2><form data-peda-form="request-filter" class="peda-filters"><label>Status<select name="status"><option value="">Todos</option>${['open','in_progress','answered','closed'].map(k=>`<option value="${k}" ${filterValues.status===k?'selected':''}>${statuses[k]}</option>`).join('')}</select></label><label>Disciplina<select name="subject_id"><option value="">Todas</option>${options(cat.subjects.filter(c=>ctx.schools.some(s=>s.id===c.school_id)),filterValues.subject_id)}</select></label><label>Turma<select name="class_id"><option value="">Todas</option>${options(cat.classes.filter(c=>ctx.schools.some(s=>s.id===c.school_id)),filterValues.class_id)}</select></label><label>A partir de<input name="since" type="date" value="${esc(filterValues.since||'')}"></label><button class="outline-button">Filtrar</button></form><div class="peda-requests">${result.items.map(r=>`<article class="surface-card peda-row"><div><h3>${esc(r.title)}</h3><p>${esc(r.student_name)} · ${esc(r.class_name)} · ${esc(r.subject_name)}</p><p>${esc(r.teacher_name)}${r.difficulty==='sensitive'?' · Canal reservado':''}</p>${tag(r.status)}<small>Criado: ${date(r.created_at)} · Atualizado: ${date(r.updated_at)}</small>${r.last_reply?`<p>Última mensagem: ${esc(r.last_reply)}</p>`:''}</div>${button('open-thread','Abrir atendimento',`data-id="${r.id}"`)}</article>`).join('')||empty('Nenhum pedido neste filtro','Os atendimentos autorizados aparecerão aqui.')}</div>${pager(result.hasMore)}`;}
 function messagesHTML(rows){return rows.map(m=>`<article data-message-id="${m.id}" class="peda-message ${m.sender_id===ctx.userId?'is-own':''}"><header><strong>${esc(m.sender_name)}</strong><time datetime="${esc(m.created_at)}">${date(m.created_at)}</time></header><p>${esc(m.body)}</p></article>`).join('');}
 async function loadThread(area,silent=false,before=null,openPlan=false){const planWasOpen=area.querySelector(':scope > .continuity-panel')?.open;const priorStatus=thread?.request?.status,draft=silent?area.querySelector('[name=body]')?.value||'':'';const data=await api('thread',{id:threadId,...(before?{before}:{})});const latest=before?(thread?.messages||[]):data.messages;if(before){older=[...data.messages,...older];}else if(!silent)older=[];thread={...data,messages:latest};const rows=[...older,...latest].filter((m,index,all)=>all.findIndex(x=>x.id===m.id)===index),r=data.request;
  if(silent&&priorStatus===r.status&&area.querySelector('.peda-conversation')){const list=area.querySelector('.peda-messages'),known=[...list.querySelectorAll('[data-message-id]')].map(n=>n.dataset.messageId);if(known.every((id,index)=>rows[index]?.id===id)){if(rows.length>known.length)list.insertAdjacentHTML('beforeend',messagesHTML(rows.slice(known.length)));}else list.innerHTML=messagesHTML(rows);area.querySelector('[data-thread-status]').innerHTML=tag(r.status);const composer=area.querySelector('[data-peda-form="message"]');if(composer&&!data.canReply)composer.querySelectorAll('textarea,button').forEach(n=>n.disabled=true);return;}
  if(!area.isConnected||threadId!==r.id)return;
  if(state.page==='apoio')markStudentTab();
  if(area.querySelector('[data-continuity-plan]')?.contains(document.activeElement)&&silent)return;
  const eligible=workspace==='admin'&&r.difficulty!=='sensitive'?await api('eligible_teachers',{id:r.id}):{items:[]};
  area.innerHTML=`<section class="peda-conversation" aria-labelledby="peda-thread-title"><div class="peda-toolbar">${button('back-requests','Voltar aos pedidos')}${button('refresh-thread','Atualizar conversa')}</div><h2 id="peda-thread-title">${esc(r.title)}</h2><div data-thread-status>${tag(r.status)}</div><p>Conte apenas o necessário para receber orientação pedagógica.</p>${data.hasOlder?button('older-messages','Mensagens anteriores',`data-id="${data.messages[0]?.id}"`):''}<div class="peda-messages" aria-live="polite" aria-relevant="additions text">${messagesHTML(rows)}</div>${r.status!=='closed'&&!r.assigned_to&&ctx.role!=='student'?button('claim','Assumir atendimento'):''}${data.canReply?`<form data-peda-form="message"><label>Sua mensagem<textarea name="body" required maxlength="4000" rows="4">${esc(draft)}</textarea></label><button class="primary-button">Enviar mensagem</button></form>`:r.status==='closed'?'<p>Atendimento concluído. O histórico permanece disponível.</p>':'<p>Assuma o atendimento para responder, se você tiver autorização.</p>'}${r.status!=='closed'&&(ctx.userId===r.student_id||ctx.userId===r.assigned_to||ctx.role==='admin')?button('close-thread','Concluir atendimento'):''}${workspace==='admin'&&r.difficulty!=='sensitive'?`<form data-peda-form="assign"><label>Reatribuir ao professor autorizado<select name="teacher_id" required>${eligible.items.map(t=>`<option value="${t.id}" ${r.assigned_to===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label><button class="outline-button">Reatribuir</button></form>`:''}</section>`;
  if(r.difficulty!=='sensitive'){
   const panel=document.createElement('details');
   panel.className='surface-card continuity-panel';
   panel.innerHTML='<summary>Plano de acompanhamento</summary>';
   panel.addEventListener('toggle',()=>{
    if(panel.open&&panel.children.length===1){
     const content=document.createElement('div');
     panel.append(content);
     void showContinuityPlan(content,{api,id:r.id});
    }
   });
   area.append(panel);
   if(openPlan||planWasOpen)panel.open=true;
  }
 }
 async function showNotifications(area){const data=await api('notifications',{offset});ctx.unread=data.unread;area.innerHTML='<h2>Notificações</h2>'+data.items.map(n=>`<article class="surface-card peda-row"><div><strong>${n.kind==='review'?'Sua solicitação foi atualizada':n.kind==='application'?'Nova solicitação de professor':n.kind==='message'?'Nova mensagem no atendimento':n.kind==='plan'?'Plano de apoio atualizado':n.kind==='resource'?'Recurso de recuperação disponível':n.kind==='plan_review'?'Plano de apoio precisa de revisão':n.kind==='status'?'Atendimento atualizado':'Novo pedido de ajuda'}</strong><p>${date(n.created_at)} · ${n.read_at?'Lida':'Não lida'}</p></div>${button('open-notification','Abrir',`data-id="${n.id}" ${n.request_id?`data-request="${n.request_id}" ${['plan','resource','plan_review'].includes(n.kind)?'data-continuity-notification':''}`:'data-application="true"'}`)}</article>`).join('')+(data.items.length?'':empty('Nenhuma notificação','As atualizações da sua instituição aparecem aqui.'))+pager(data.hasMore);updateUnread();}
 function updateUnread(){
  document.querySelectorAll('[data-peda-unread]').forEach(n=>{
   n.textContent=ctx?.unread||0;
   if(n.closest('.support-bell'))n.hidden=!ctx?.unread;
  });
 }
 async function requestForm(area){if(!ctx.memberships.length){area.innerHTML=empty('Sua turma ainda precisa ser confirmada','Peça à administração da sua escola para vincular sua conta. Seus estudos continuam disponíveis.')+button('my-requests','Consultar pedidos anteriores');return;}
  area.innerHTML=`<form data-peda-form="request" class="peda-request-form">
   <label>Como quer ser chamado?<input name="display_name" required minlength="2" maxlength="120" value="${esc(ctx.profile?.display_name||'')}"></label>
   <label>Sua turma<select name="class_id" data-student-class>${ctx.memberships.map(m=>`<option value="${m.class_id}">${esc(m.school_name+' · '+m.class_name)}</option>`).join('')}</select></label>
   <label>Disciplina<select name="subject_id" data-student-subject required></select></label>
   <label>Tipo de dificuldade<select name="difficulty" data-student-difficulty>${Object.entries(difficulties).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></label>
   <label>Professor<select name="teacher_id" data-student-teacher></select></label>
   <label>Situação adicional (opcional)<select name="signal"><option value="">Prefiro não informar</option>${studentSignalOptions()}</select></label>
   <p class="request-wide" data-directory-state role="status"></p>
   <label class="request-wide">Assunto<input name="title" required minlength="5" maxlength="140" placeholder="Exemplo: como comparar frações?"></label>
   <label class="request-wide">Descreva sua dificuldade<textarea name="description" required minlength="20" maxlength="4000" rows="4" aria-describedby="support-description-note" placeholder="O que você já tentou? Em qual parte ficou com dúvida?"></textarea></label>
   <p class="request-wide" id="support-description-note">Escreva pelo menos 20 caracteres. Evite dados pessoais. Para assuntos sensíveis, escolha o atendimento reservado à coordenação, quando disponível.</p>
   <button class="primary-button request-wide" type="submit" disabled>Enviar pedido de ajuda</button>
  </form>`;
  await loadDirectory(area.querySelector('form'));
 }
 async function loadDirectory(form){
  const {class_id,subject_id,teacher_id}=form.elements;
  const selected=class_id.value;
  directory=null;
  form.querySelector('button[type=submit]').disabled=true;
  subject_id.disabled=teacher_id.disabled=true;
  subject_id.replaceChildren();
  teacher_id.replaceChildren();
  const status=form.querySelector('[data-directory-state]');
  status.textContent='Consultando disciplinas e professores…';
  try{
   const data=await api('directory',{class_id:selected});
   if(!form.isConnected||class_id.value!==selected)return;
   directory=data;
   subject_id.innerHTML=options(directory.subjects);
   subject_id.disabled=false;
   updateTeachers(form);
  }catch(error){
   if(!form.isConnected||class_id.value!==selected)return;
   status.textContent='Não foi possível consultar a turma. Tente novamente.';
   throw error;
  }
 }
 function updateTeachers(form){if(!directory)return;const subject=form.elements.subject_id.value,sensitive=form.elements.difficulty.value==='sensitive',teachers=directory?.teachers.filter(t=>t.subject_id===subject)||[];form.elements.teacher_id.innerHTML='<option value="">Fila de professores</option>'+teachers.map(t=>`<option value="${t.teacher_id}">${esc(t.name)}</option>`).join('');if(sensitive)form.elements.teacher_id.innerHTML='<option value="">Somente coordenação</option>';form.elements.teacher_id.disabled=sensitive;const allowed=sensitive?directory?.coordination:teachers.length>0;form.querySelector('button[type="submit"],button.primary-button').disabled=!allowed;form.querySelector('[data-directory-state]').textContent=sensitive?(allowed?'Este pedido será lido somente pela coordenação autorizada.':'Canal reservado indisponível. Procure diretamente a coordenação. '+(directory?.contact||'')):allowed?'Somente professores autorizados para sua turma recebem este pedido.':'Não há professor disponível nesta disciplina. '+(directory?.coordination?'Você pode escolher atendimento reservado à coordenação. ':'')+(directory?.contact||'Converse diretamente com a coordenação.');}
 function applicationFields(cat){return `<label>Nome completo<input name="full_name" required minlength="2" maxlength="120" value="${esc(ctx?.profile?.display_name||'')}"></label><label>Instituição<select name="school_id" data-application-school required><option value="">Escolha a instituição</option>${options(cat.schools)}</select></label><div data-application-options></div><label>Informações complementares (opcional)<textarea name="notes" maxlength="2000" rows="3"></textarea></label><p>O e-mail confirmado e a análise institucional são etapas diferentes. Solicitar acesso não concede permissões.</p>${cat.schools.length?'':empty('Nenhuma instituição cadastrada','Solicite à administração a configuração da sua escola antes de enviar o cadastro.')}`;}
 function updateApplicationOptions(form,cat){const schoolId=form.elements.school_id.value,container=form.querySelector('[data-application-options]');container.innerHTML=`<fieldset><legend>Turmas atendidas</legend>${cat.classes.filter(c=>c.school_id===schoolId).map(c=>`<label class="peda-check"><input name="class_ids" type="checkbox" value="${c.id}">${esc(c.name)}</label>`).join('')||'<p>Selecione uma instituição com turmas cadastradas.</p>'}</fieldset><fieldset><legend>Disciplinas lecionadas</legend>${cat.subjects.filter(c=>c.school_id===schoolId).map(c=>`<label class="peda-check"><input name="subject_ids" type="checkbox" value="${c.id}">${esc(c.name)}</label>`).join('')||'<p>Selecione uma instituição com disciplinas cadastradas.</p>'}</fieldset>`;}
 async function showApplication(){if(!ctx)return navigate('social');const cat=await getCatalog(),dialog=document.createElement('dialog');dialog.className='peda-dialog';dialog.setAttribute('aria-labelledby','application-title');const opener=document.activeElement;dialog.innerHTML=`<div class="peda-toolbar"><h2 id="application-title">Solicitar cadastro de professor</h2><button type="button" data-close-peda>Fechar</button></div><form data-peda-form="apply">${applicationFields(cat)}<button class="primary-button" ${cat.schools.length?'':'disabled'}>Enviar solicitação</button></form><p role="status" data-application-error></p>`;dialog.addEventListener('close',()=>{dialog.remove();opener?.focus();});document.body.append(dialog);dialog.showModal();}
 function decorateAccount(page){const form=page.querySelector('#account-form');if(!form){if(getUser()&&!page.querySelector('[data-peda-account-entry]')){const entry=document.createElement('div');entry.dataset.pedaAccountEntry='';entry.className='peda-account-entry';entry.innerHTML=button('open-support','Ajuda de um professor')+(canSwitchWorkspace()?'':button('show-application','Solicitar acesso como professor'))+(ctx?.role==='teacher'?button('staff','Painel do professor'):ctx?.role==='admin'?button('staff','Painel administrativo'):'');page.querySelector('.account-tools')?.append(entry);}return;}
  const modes=document.createElement('div');modes.className='peda-login-modes';modes.setAttribute('role','group');modes.setAttribute('aria-label','Tipo de acesso');modes.innerHTML=`<button type="button" data-login-mode="student" aria-pressed="${loginMode==='student'}">Entrar como aluno</button><button type="button" data-login-mode="teacher" aria-pressed="${loginMode==='teacher'}">Entrar como professor</button>`;form.before(modes);
  const login=form.querySelector('[value="login"]'),signup=form.querySelector('[value="signup"]');login.textContent=loginMode==='teacher'?'Entrar como professor':'Entrar';if(loginMode==='teacher'){signup.type='button';signup.dataset.teacherForm='true';signup.textContent='Solicitar cadastro de professor';}
  const recover=document.createElement('button');recover.type='button';recover.className='text-button';recover.dataset.account='recover';recover.textContent='Esqueci minha senha';form.append(recover);
  if(loginMode==='teacher'){const activate=document.createElement('button');activate.type='button';activate.className='text-button';activate.dataset.teacherActivation='true';activate.textContent='Minha escola já me cadastrou';form.append(activate);}
  if(teacherActivation&&loginMode==='teacher'){const section=document.createElement('section');section.dataset.teacherActivationFields='';section.innerHTML='<h3>Ativar cadastro da escola</h3><p>Use o mesmo e-mail informado pela escola, crie sua senha pessoal e confirme a conta. O acesso depende do vínculo autorizado pela escola.</p><label>Confirme a senha<input name="password_confirm" type="password" minlength="10" autocomplete="new-password" required></label>';form.querySelector('.social-actions').before(section);form.elements.password.minLength=10;form.elements.password.autocomplete='new-password';const submit=form.querySelector('[data-teacher-form]');delete submit.dataset.teacherForm;submit.type='submit';submit.value='teacher-activate';submit.textContent='Criar conta e ativar cadastro';form.querySelector('[value="login"]').hidden=true;const back=document.createElement('button');back.type='button';back.className='text-button';back.dataset.loginMode='teacher';back.textContent='Já tenho conta: entrar';form.append(back);form.querySelector('[data-teacher-activation]').hidden=true;}
  else if(teacherForm&&loginMode==='teacher')openTeacherFields(form);
 }
 async function openTeacherFields(form){if(form.querySelector('[data-teacher-fields]'))return;const cat=await getCatalog(),extra=document.createElement('section');if(!form.isConnected)return;extra.dataset.teacherFields='true';extra.innerHTML='<h3>Solicitação de cadastro</h3><label>Confirme a senha<input name="password_confirm" type="password" minlength="10" autocomplete="new-password" required></label>'+applicationFields(cat);form.querySelector('.social-actions').before(extra);const signup=form.querySelector('[data-teacher-form]');signup.type='submit';delete signup.dataset.teacherForm;signup.value='teacher-signup';signup.textContent='Enviar solicitação de professor';signup.disabled=!cat.schools.length;form.querySelector('[value="login"]').hidden=true;}
 async function afterAuthentication({intent='student',redirect=true}={}){const owner=getUser(),version=++generation;cleanupLive();ctx=null;unavailable='';recentRequests=null;setEnvironment();updateJourneyRequests();if(!owner){render();return null;}try{const data=await api('context');if(version!==generation||owner!==getUser())return null;if(data.userId!==owner)throw Error('A sessão mudou. Entre novamente na sua conta.');ctx=data;workspace=initialWorkspace();setEnvironment();refreshAccount?.();if(redirect){if(canSwitchWorkspace())navigate(state.page==='recompensas'?'recompensas':workspace==='admin'?'administracao':workspace==='teacher'?'professor':'inicio');else if(ctx.role==='admin')navigate('administracao');else if(ctx.role==='teacher')navigate('professor');else if(intent==='teacher'||ctx.applications.some(a=>a.status==='pending')||(ctx.teacherRegistrations||[]).some(r=>r.state==='pending'))navigate('professor-pendente');}render();activateLive();updateJourneyRequests();return ctx;}catch(error){if(version===generation){unavailable=error.message;ctx=null;setEnvironment();render();updateJourneyRequests();}return null;}}
 async function refreshData(silent=false){if(!ctx||busy||document.hidden||!activePage()||view==='continuity-demo')return;try{const n=await api('notifications');if(connectionState==='offline')connectionState='polling';paintConnection();ctx.unread=n.unread;updateUnread();const latest=await api('context');if(latest.role!==ctx.role||Boolean(latest.canSwitchWorkspace)!==Boolean(ctx.canSwitchWorkspace)){ctx=latest;threadId=null;setEnvironment();refreshAccount?.();if(!canSwitchWorkspace())return navigate(ctx.role==='admin'?'administracao':ctx.role==='teacher'?'professor':'inicio');return render();}ctx=latest;recentRequests=null;if(state.page==='professor-pendente'){const data=await api('context');ctx=data;if(ctx.role==='teacher')return navigate('professor');return render();}if(threadId){const area=currentRoot().querySelector('.peda-view');if(area)await loadThread(area,true);return;}if(currentRoot().contains(document.activeElement)&&document.activeElement.matches('input,textarea,select'))return;if(view==='continuity'&&!silent&&currentRoot().contains(document.activeElement)&&document.activeElement.closest('[data-continuity-roster]'))return;if(silent&&view!=='overview'&&view!=='notifications'&&!['requests','mine','history','applications'].includes(view))return;if(state.page==='apoio'&&['overview','directory'].includes(view))return;await render();}catch(error){if(error.status===403||error.code==='42501'){threadId=null;await afterAuthentication({redirect:false});}else{connectionState='offline';paintConnection();if(!silent)notice(error.message,true);}}}
 async function transact(work){if(busy)return;busy=true;const root=currentRoot(),dialog=document.querySelector('.peda-dialog'),controls=[...root.querySelectorAll('button'),...(dialog?.querySelectorAll('button')||[])].map(b=>[b,b.disabled]);for(const [b]of controls)b.disabled=true;root.setAttribute('aria-busy','true');try{await work();}catch(error){if(error.status===403||error.code==='42501')await afterAuthentication({redirect:false});const dialog=document.querySelector('.peda-dialog');if(dialog)dialog.querySelector('[data-application-error]').textContent=error.message;else notice(error.message,true);}finally{busy=false;for(const [b,disabled]of controls)if(b.isConnected)b.disabled=disabled;root.removeAttribute('aria-busy');}}
 document.addEventListener('change',async event=>{try{if(event.target.matches('[data-application-school]'))updateApplicationOptions(event.target.form,await getCatalog());if(event.target.matches('[data-student-class]'))await loadDirectory(event.target.form);if(event.target.matches('[data-student-subject],[data-student-difficulty]'))updateTeachers(event.target.form);if(event.target.matches('[data-peda-school]')){school=event.target.value;offset=0;threadId=null;render();}}catch(error){notice(error.message,true);}});
 document.addEventListener('click',async event=>{const b=event.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-workspace')){if(switchingWorkspace||busy||!canSwitchWorkspace()||b.dataset.workspace===workspace)return;const draft=currentRoot().querySelector('[data-peda-form="message"] [name=body]');if(draft?.value.trim()&&!confirm('Trocar de ambiente e descartar a mensagem ainda não enviada?'))return;switchingWorkspace=true;setEnvironment();const status=workspaceBar.querySelector('[data-workspace-status]');status.textContent='Abrindo ambiente…';try{const result=await api('switch_workspace',{workspace:b.dataset.workspace});if(!canSwitchWorkspace())return;changeWorkspace(result.workspace);navigate(workspace==='admin'?'administracao':workspace==='teacher'?'professor':'inicio');status.textContent='Ambiente '+({admin:'administrativo',teacher:'do professor',student:'do aluno'}[workspace])+' aberto.';workspaceBar.querySelector('[data-workspace="'+workspace+'"]').focus();}catch(error){status.textContent=error.message;if(error.status===403||error.code==='42501')await afterAuthentication();}finally{switchingWorkspace=false;setEnvironment();}return;}

  if(b.dataset.loginMode){loginMode=b.dataset.loginMode;teacherForm=false;teacherActivation=false;refreshAccount?.();return;}
  if(b.hasAttribute('data-teacher-activation')){teacherActivation=true;teacherForm=false;loginMode='teacher';refreshAccount?.();return;}
  if(b.hasAttribute('data-teacher-form')){teacherActivation=false;teacherForm=true;openTeacherFields(b.form).catch(e=>notice(e.message,true));return;}
  if(b.hasAttribute('data-close-peda'))return b.closest('dialog').close();
  if(b.dataset.pedaView){view=b.dataset.pedaView;offset=0;threadId=null;filterValues={};render();return;}
  const action=b.dataset.pedaAction;if(!action)return;
  if(action==='login')return navigate('social');if(action==='logout')return signOut();if(action==='student')return navigate('inicio');if(action==='staff')return navigate(workspace==='teacher'?'professor':ctx?.role==='admin'?'administracao':'professor');if(action==='open-support')return navigate('apoio');
  if(action==='refresh-view')return refreshData(false);if(action==='refresh-context')return afterAuthentication({intent:loginMode});if(action==='show-application')return showApplication().catch(e=>notice(e.message,true));
  if(action==='continuity-demo'){
   view=action;threadId=null;offset=0;
   await render();
   support.querySelector('[data-peda-action="new-request"]')?.focus();
   return;
  }
  if(action==='new-request'&&support.querySelector('[data-peda-form="request"]'))return;
  if(action==='new-request'||action==='my-requests'||action==='notifications'){
   view=action==='new-request'?'overview':action==='my-requests'?'requests':'notifications';
   offset=0;threadId=null;
   const pending=render();
   if(state.page==='apoio')support.querySelector('.peda-student-tabs [aria-pressed=true],[data-peda-action="login"]')?.focus();
   return pending;
  }
  if(action==='open-thread'){threadId=b.dataset.id;return loadThread(currentRoot().querySelector('.peda-view'),false,null,b.hasAttribute('data-open-continuity')).catch(e=>notice(e.message,true));}
  if(action==='open-school'){if(ctx?.role!=='admin'||!ctx.schools.some(s=>s.id===b.dataset.id))return;school=b.dataset.id;view='settings';offset=0;threadId=null;return render();}
  if(action==='back-requests'){threadId=null;if(view!=='continuity')view='requests';return render();}
  if(action==='refresh-thread')return refreshData();if(action==='older-messages')return loadThread(currentRoot().querySelector('.peda-view'),false,b.dataset.id).catch(e=>notice(e.message,true));
  if(action==='copy-teacher-link'){const field=currentRoot().querySelector('[data-teacher-activation-link]');try{await navigator.clipboard.writeText(field.value);notice('Link de ativação copiado.');}catch{field.focus();field.select();notice('Copie o link selecionado para compartilhar com o professor.');}return;}
  if(action==='edit-teacher'){getCatalog().then(cat=>{const teacher=listedTeachers.find(t=>t.teacher_id===b.dataset.id);if(!teacher)return;const dialog=document.createElement('dialog');dialog.className='peda-dialog';dialog.setAttribute('aria-labelledby','assignments-title');dialog.innerHTML=`<div class="peda-toolbar"><h2 id="assignments-title">Atribuições de ${esc(teacher.display_name||'professor')}</h2><button type="button" data-close-peda>Fechar</button></div><form data-peda-form="assignments" data-id="${teacher.teacher_id}">${cat.classes.filter(c=>c.school_id===school).map(c=>`<fieldset><legend>${esc(c.name)}</legend>${cat.subjects.filter(s=>s.school_id===school).map(s=>`<label class="peda-check"><input name="assignment_pairs" type="checkbox" value="${c.id}|${s.id}" ${teacher.links.some(l=>l.class_id===c.id&&l.subject_id===s.id&&l.authorized)?'checked':''}>${esc(s.name)}</label>`).join('')}</fieldset>`).join('')}<p>Salvar confirma e ativa somente as atribuições selecionadas. Para interromper todo o acesso, use Suspender acesso.</p><button class="primary-button">Salvar atribuições</button></form><p data-application-error role="status"></p>`;dialog.addEventListener('close',()=>{dialog.remove();b.focus();});document.body.append(dialog);dialog.showModal();}).catch(e=>notice(e.message,true));return;}
 if(action==='previous'||action==='next'){offset=Math.max(0,offset+(action==='next'?25:-25));return render();}
  transact(async()=>{
   if(action==='claim'||action==='close-thread'){await api(action==='claim'?'claim':'status',{id:threadId,status:'closed'});await loadThread(currentRoot().querySelector('.peda-view'));}
   if(action==='cancel-application'){await api('cancel_application',{id:b.dataset.id});await afterAuthentication({intent:'teacher'});}
   if(action==='cancel-teacher-registration'){if(!confirm('Cancelar este cadastro pendente? A ativação por este cadastro será bloqueada.'))return;await api('cancel_teacher_registration',{school_id:school,registration_id:b.dataset.id});await render();notice('Cadastro pendente cancelado.');}
   if(action==='teacher-access'){if(!confirm('Alterar o acesso deste professor na instituição?'))return;await api('teacher_access',{school_id:school,teacher_id:b.dataset.id,active:b.dataset.active==='true'});await render();}
   if(action==='unenroll'){if(!confirm('Encerrar o vínculo deste aluno com esta turma?'))return;await api('enroll',{school_id:school,class_id:b.dataset.class,email:b.dataset.email,active:false});await render();}
   if(action==='open-notification'){await api('read_notification',{id:b.dataset.id});if(b.dataset.request){threadId=b.dataset.request;await loadThread(currentRoot().querySelector('.peda-view'),false,null,b.hasAttribute('data-continuity-notification'));}else{view=ctx.role==='admin'?'applications':'overview';if(ctx.role==='student')navigate('professor-pendente');else await render();}}
  });
 });
 document.addEventListener('submit',event=>{const form=event.target.closest('[data-peda-form]');if(!form)return;event.preventDefault();const type=form.dataset.pedaForm,fields=new FormData(form),body=Object.fromEntries(fields),assignments=fields.getAll('assignment_pairs').map(value=>{const [class_id,subject_id]=String(value).split('|');return {class_id,subject_id};});
  if(type==='request-filter'||type==='application-filter'){filterValues=body;offset=0;render();return;}
  transact(async()=>{
   if(type==='apply'){const data={...body,class_ids:fields.getAll('class_ids'),subject_ids:fields.getAll('subject_ids')};await api('apply',data);form.closest('dialog').close();await afterAuthentication({intent:'teacher'});return;}
   if(type==='approve'||type==='reject'){await api(type,{id:form.dataset.id,...body,class_ids:fields.getAll('class_ids'),subject_ids:fields.getAll('subject_ids'),assignments,confirmed:fields.get('confirmed')==='on'});await render();notice(type==='approve'?'Acesso aprovado com os vínculos selecionados.':'Solicitação rejeitada. O solicitante foi notificado.');return;}
   if(type==='register-teacher'){const data={...body,school_id:school,assignments,confirmed:fields.get('confirmed')==='on'},draft=JSON.stringify(data);if(lastTeacher?.draft!==draft)lastTeacher={draft,id:crypto.randomUUID()};const result=await api('register_teacher',{...data,client_id:lastTeacher.id});lastTeacher=null;await render();notice(result.state==='active'?'Professor cadastrado e vinculado à escola.':'Professor cadastrado. Compartilhe o link de ativação para ele criar e confirmar a conta.');return;}
   if(type==='assignments'){await api('update_assignments',{school_id:school,teacher_id:form.dataset.id,assignments});form.closest('dialog').close();await render();notice('Atribuições atualizadas.');return;}
   if(type==='profile'){await api('profile',body);await afterAuthentication({redirect:false});return;}
   if(type==='create-school'){const draft=JSON.stringify(body);if(lastSchool?.draft!==draft)lastSchool={draft,id:crypto.randomUUID()};const result=await api('create_school',{...body,client_id:lastSchool.id});lastSchool=null;school=result.id;view='settings';offset=0;catalog=null;await afterAuthentication({redirect:false});notice('Escola cadastrada. Agora adicione as turmas e disciplinas.');return;}
   if(type==='configure'){await api('configure',{...body,school_id:school});catalog=null;await render();notice('Configuração salva.');return;}
   if(type==='school-settings'){await api('configure',{...body,school_id:school,kind:'settings',coordination_enabled:fields.get('coordination_enabled')==='on'});await afterAuthentication({redirect:false});return;}
   if(type==='enroll'){await api('enroll',{...body,school_id:school});await render();notice('Vínculo institucional confirmado.');return;}
   if(type==='request'){const draft=JSON.stringify(body);if(lastRequest?.draft!==draft)lastRequest={draft,id:crypto.randomUUID()};await api('profile',{display_name:body.display_name});const result=await api(body.signal&&body.difficulty!=='sensitive'?'continuity_request':'create_request',{...body,client_id:lastRequest.id});lastRequest=null;recentRequests=null;threadId=result.id;await loadThread(currentRoot().querySelector('.peda-view'));notice('Pedido enviado à equipe autorizada.');return;}
   if(type==='message'){const draft=JSON.stringify([threadId,body.body]);if(lastMessage?.draft!==draft)lastMessage={draft,id:crypto.randomUUID()};await api('message',{id:threadId,body:body.body,client_id:lastMessage.id});lastMessage=null;recentRequests=null;await loadThread(currentRoot().querySelector('.peda-view'));return;}
   if(type==='assign'){await api('assign',{id:threadId,teacher_id:body.teacher_id});await loadThread(currentRoot().querySelector('.peda-view'));}
  });
 });
 window.addEventListener('missao-account-change',()=>{
  const next=getUser();
  if(next===activeOwner)return;
  activeOwner=next;generation++;ctx=null;recentRequests=null;unavailable='';updateJourneyRequests();lastSchool=null;lastTeacher=null;threadId=null;older=[];
  cleanupLive();setEnvironment();
  document.querySelectorAll('.peda-dialog').forEach(d=>d.close());
  for(const p of Object.values(pages))p.innerHTML='<p role="status">Verificando seu acesso…</p>';
  support.innerHTML='';
  if(!next){
   teacherForm=false;
   teacherActivation=false;
   const url=new URL(location.href);
   if(url.searchParams.get('professor')==='ativar'){
    url.searchParams.delete('professor');
    history.replaceState(null,'',url);
   }
   navigate('social');
  }
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cleanupLive();else{activateLive();refreshData(true);updateJourneyRequests();}});window.addEventListener('online',()=>{activateLive();refreshData(true);updateJourneyRequests();});window.addEventListener('pagehide',cleanupLive);
 if(state.page==='apoio')render();
 const initial=location.hash.slice(1);if(Object.values(pages).some(p=>p.id==='page-'+initial))navigate(initial,false);
 return {decorateAccount,afterAuthentication,signupBody:teacherSignupBody,get intent(){return loginMode;},activationBody:teacherActivationBody,get context(){return ctx;},get workspace(){return workspace;}};
}
