import {getAccountToken, getAccountUser} from './account.js';
import {request} from './cloud-api.mjs';
import {renderRewardsAdmin, readAdminForm, populateAdminForm} from './mission-rewards-admin.js';

const page = document.querySelector('#mission-rewards');
const view = document.querySelector('#mp-view');
const notice = document.querySelector('#mp-mode-notice');
const status = document.querySelector('#mp-status');
const programBalance = document.querySelector('#mp-program-balance');
export let rewardsBalance=null;
export let studioReady=false;
let studioChanged=false;
function showProgramBalance(value) {
 rewardsBalance=value;
 programBalance.textContent=value===null?'— MP':points(value);
 document.querySelector('#top-coins').textContent=value===null?'—':number.format(value);
 window.dispatchEvent(new Event('missao-rewards-balance'));
}
const number = new Intl.NumberFormat('pt-BR');
const date = new Intl.DateTimeFormat('pt-BR', {dateStyle:'short', timeStyle:'short'});
export const rewardStatus = {requested:'Solicitado',pending:'Aguardando aprovação',approved:'Aprovado',preparing:'Em preparação',delivered:'Entregue',refused:'Recusado',cancelled:'Cancelado'};
export const categories = {retention:'Permanência escolar',education:'Desenvolvimento educacional',digital:'Recompensas digitais'};
export const ruleNames = {activity:'Atividade educacional',recovery:'Recuperação',goal:'Meta personalizada',project:'Projeto escolar validado',special:'Missão especial'};
export const escape = value => String(value ?? '').replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export const points = value => number.format(value)+' MP';
export const time = value => date.format(new Date(value));
let mode = 'real';
let activeSection = 'catalog';
let loading = false;
let loadFailed = false;
let stateData, adminData, historyOffset = 0, adminOffset = 0;
let adminVisible = false;
let owner = getAccountUser();
let version = 0;
let busy = false;
let modal;
const pendingRequests = new Map();

function call(operation, body={}, targetMode=mode) {
 const user=getAccountUser();
 return getAccountToken().then(token=>{
  if(!user||getAccountUser()!==user)throw Error('A sessão mudou. Entre novamente.');
  return request('/rest/v1/rpc/mission_rewards_action',{
   token, method:'POST', body:{p_mode:targetMode,p_op:operation,p_body:body}
  });
 }).catch(error=>{
  if(error instanceof TypeError)throw Error('Não foi possível confirmar a operação. Confira a conexão e tente novamente.');
  throw error;
 });
}

const empty = message=>'<p class="mp-empty">'+escape(message)+'</p>';
const action = (op, label, id='')=>'<button type="button" class="outline-button" data-mp-action="'+op+'" value="'+escape(id)+'">'+escape(label)+'</button>';
const badge = (text)=>'<span class="mp-badge">'+escape(text)+'</span>';

const catalogPhotos = {
 school:'./assets/rewards/kit-escolar.webp',
 study:'./assets/rewards/oficina.webp',
 rewards:'./assets/rewards/emblema.webp',
 routine:'./assets/rewards/oficina.webp',
 opportunities:'./assets/rewards/livros.webp'
};

function benefitPhoto(image,label) {
 const source=Object.hasOwn(catalogPhotos,image)?catalogPhotos[image]:catalogPhotos.school;
 return `<div class="mp-benefit-photo">
  <img src="${source}" width="506" height="506" loading="lazy" decoding="async" alt="">
  <span>${escape(label)}</span>
 </div>`;
}

function catalogPreview() {
 const examples=[
  {image:'school',title:'Kit de materiais',description:'Cadernos e itens de escrita para as aulas.'},
  {image:'study',title:'Oficina de estudos',description:'Uma atividade para organizar sua rotina de estudos.'},
  {image:'opportunities',title:'Livros e apostilas',description:'Materiais para consultar, praticar e revisar.'}
 ];
 return `<section class="mp-panel" aria-labelledby="mp-preview-title"><h2 id="mp-preview-title">Exemplos de benefícios</h2>
 <p class="mp-catalog-intro">Veja o que o programa pode oferecer quando houver parcerias e estoque confirmados.</p>
 <div class="mp-benefit-grid">${examples.map(item=>`<article class="mp-card mp-benefit-card">
  ${benefitPhoto(item.image,'Exemplo ilustrativo')}
  <div class="mp-benefit-copy"><h3>${item.title}</h3><p>${item.description}</p></div>
 </article>`).join('')}</div></section>`;
}

function catalog(data) {
 if(!data.catalog.length)return mode==='demo'?empty('Nenhum item de demonstração disponível.'):
  `<div class="mp-catalog-empty"><p>Nenhum benefício confirmado está disponível neste ambiente.</p>
  ${action('open_demo','Explorar demonstração')}</div>`;
 return `<div class="mp-benefit-grid">${Object.entries(categories).flatMap(([code,label])=>
  data.catalog.filter(item=>item.category===code).map(item=>{
   const type=mode==='demo'?'Demonstração':code==='digital'?'Item digital':'Benefício real';
   const note=item.redeemed?'Resgate registrado':!item.eligible?'Verifique o vínculo exigido':item.available<=0?'Sem estoque':
    data.balance<item.cost?'Faltam '+points(item.cost-data.balance):'';
   const remaining=number.format(item.available)+(item.available===1?' disponível':' disponíveis');
   return `<article class="mp-card mp-benefit-card">
    ${benefitPhoto(item.image,mode==='demo'?type:'Imagem ilustrativa')}
    <div class="mp-benefit-copy">
     <p class="mp-benefit-category">${label}${mode==='real'?' · '+type:''}</p>
     <h3>${escape(item.title)}</h3><p>${escape(item.description)}</p>
     <div class="mp-benefit-value"><strong>${points(item.cost)}</strong><span>${mode==='demo'?'Estoque simulado':remaining}</span></div>
     <details class="mp-benefit-details"><summary>Condições do benefício</summary>
      <p>Elegibilidade: ${escape(item.eligibility)}${item.partner?' · '+escape(item.partner):''}</p><p>${escape(item.conditions)}</p>
     </details>
     <div class="mp-benefit-action">${note?'<p>'+escape(note)+'</p>':action('confirm',mode==='demo'?'Simular resgate':'Solicitar resgate',item.code)}</div>
    </div>
   </article>`;
  })
 ).join('')}</div>`;
}

function missions(data) {
 const rule=data.rules.find(item=>item.kind==='goal'&&item.active);
 const goal=data.goal;
 const verified=data.verifiedStudies?.length?'<article class="mp-card"><h3>Práticas verificadas nas ligas</h3><p>Uma prática concluída por dia pode valer pontos, independentemente do placar.</p><div class="mp-controls">'+
  data.verifiedStudies.map(item=>action('claim_verified','Registrar prática de '+item.day.split('-').reverse().slice(0,2).join('/'),item.id)).join('')+'</div></article>':'';
 let goalHtml='';
 if(rule){
  const title='<h3>Meta personalizada · '+points(rule.points)+'</h3>';
  if(!goal)goalHtml=title+`<form data-mp-form="set_goal"><label>Atividades verificadas nesta semana
   <select name="target">${[rule.goal_min,rule.goal_min+1,rule.goal_min+2].map(n=>'<option value="'+n+'">'+n+' atividades</option>').join('')}</select></label>
   <button class="outline-button">Definir minha meta</button></form>`;
  else goalHtml=title+`<p>${goal.done} de ${goal.target} atividades após definir a meta.</p>`+
   (goal.claimed?badge('Meta reconhecida'):goal.done>=goal.target?action('claim_goal','Receber pontos da meta'):'');
 }
 return '<div class="mp-grid">'+(data.campaigns.length?data.campaigns.map(item=>`<article class="mp-card">
  ${badge(ruleNames[item.kind])}<h3>${escape(item.title)}</h3><p>${escape(item.instructions)}</p>
  ${item.completed_at?badge(item.earned?'Concluída · '+points(item.earned):'Concluída'):`<p><strong>${points(item.points)}</strong></p>${item.kind==='project'?'<p>A escola confirma a participação.</p>':action('challenge','Começar atividade',item.code)}`}</article>`).join(''):empty('Nenhuma atividade elegível agora.'))+
  (goalHtml?'<article class="mp-card">'+goalHtml+'</article>':'')+verified+'</div>';
}

function history(data) {
 const names={earn:'Crédito',reserve:'Reserva',refund:'Estorno',adjust:'Ajuste',deliver:'Entrega'};
 const values=data.history.slice(0,20);
 return (values.length?'<ul class="mp-history">'+values.map(item=>`<li><div><strong>${escape(item.description)}</strong><small>${names[item.kind]} · ${time(item.created_at)}</small></div><strong>${item.delta>0?'+':''}${points(item.delta)}</strong></li>`).join('')+'</ul>':empty('Nenhuma movimentação nesta página.'))+
  '<div class="mp-controls">'+(historyOffset?action('history_previous','Histórico anterior'):'')+(data.history.length>20?action('history_next','Mais movimentações'):'')+'</div>';
}

function redemptions(data) {
 return data.redemptions.length?'<div class="mp-grid">'+data.redemptions.map(item=>{
  const canCancel=['requested','pending'].includes(item.status);
  const canSimulate=mode==='demo'&&['requested','pending','approved','preparing'].includes(item.status);
  return `<article class="mp-card"><h3>${escape(item.item_title)}</h3>${badge(rewardStatus[item.status])}
  <p>${points(item.cost)} · ${time(item.created_at)}</p><div class="mp-controls">
  ${canCancel?action('cancel','Cancelar pedido',item.id):''}${canSimulate?action('demo_advance','Simular próxima etapa',item.id):''}</div></article>`;
 }).join('')+'</div>':empty('Você ainda não tem pedidos.');
}

const sectionTitles = {
 catalog:'Catálogo de benefícios',
 missions:'Como ganhar MP',
 redemptions:'Meus resgates',
 history:'Histórico da carteira',
 guide:'Como funciona'
};

function guide(data) {
 const partners=data?.partners||[];
 return `<div class="mp-guide-grid">
  <article class="mp-card"><h3>Ganhe pontos</h3><p>Conclua atividades elegíveis para ganhar Mission Points. O XP acompanha sua evolução na jornada.</p></article>
  <article class="mp-card"><h3>Use seu saldo</h3><p>Use MP para benefícios e itens do Ateliê. Ao solicitar um benefício, os pontos são reservados. Pedidos cancelados ou recusados devolvem a reserva.</p></article>
 </div>
 <p class="mp-guide-note">Os pontos são individuais. Na demonstração, saldo, estoque e pedidos são fictícios. O apoio escolar está disponível independentemente do saldo.</p>
 <div class="mp-partners"><h3>Instituições parceiras</h3>${partners.length?'<div class="mp-grid">'+partners.map(item=>`<article class="mp-card"><h4>${escape(item.name)}</h4><p>${escape(item.summary)}</p></article>`).join('')+'</div>':empty(mode==='demo'?'A demonstração usa exemplos ilustrativos.':!data?'Entre na conta para consultar as instituições participantes.':'Nenhuma parceria confirmada publicada.')}</div>`;
}

function sectionContent() {
 if(activeSection==='guide')return guide(stateData);
 if(loading)return '<p role="status">Carregando a carteira…</p>';
 if(loadFailed)return action('reload','Tentar novamente');
 if(!stateData){
  return empty('Entre na conta para consultar seu saldo, as atividades e os resgates.')+
   '<button type="button" class="primary-button" data-go="social">Entrar na minha conta</button>'+
   (activeSection==='catalog'?catalogPreview():'');
 }
 switch(activeSection){
  case 'missions': return missions(stateData);
  case 'redemptions': return redemptions(stateData);
  case 'history': return '<p class="mp-earned-total">Pontos acumulados em atividades <strong>'+points(stateData.total)+'</strong></p>'+history(stateData);
  default: return catalog(stateData)+(mode==='real'&&!stateData.catalog.length?catalogPreview():'');
 }
}

function paintSection() {
 view.querySelector('#mp-content').innerHTML='<h2 id="mp-content-title" tabindex="-1">'+sectionTitles[activeSection]+'</h2>'+sectionContent();
}

function selectSection(section,focus=false) {
 if(!Object.hasOwn(sectionTitles,section))return;
 activeSection=section;
 page.querySelectorAll('[data-mp-section]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mpSection===section)));
 paintSection();
 if(focus)view.querySelector('#mp-content-title').focus();
}

function paint() {
 view.innerHTML=(stateData?`<div class="mp-controls mp-wallet-controls">
 ${action('reload','Atualizar')}${stateData.canAdmin?action('admin_toggle',adminVisible?'Fechar administração':'Administrar programa'):''}</div>`:'')+
 (adminVisible&&adminData?renderRewardsAdmin(adminData,stateData.rules,mode,adminOffset):'')+
 (mode==='demo'&&stateData?'<p class="mp-demo-balance"><strong>Saldo de teste: '+points(stateData.balance)+'</strong></p>':'')+
 '<section id="mp-content" class="mp-panel" aria-labelledby="mp-content-title"></section>';
 paintSection();
}

async function refresh(ticket=version) {
 const currentMode=mode;
 const studioTicket=studioRequest;
 const [data,admin]=await Promise.all([call('state',{offset:historyOffset}),adminVisible?call('admin_state',{offset:adminOffset}):null]);
 if(ticket!==version)return;
 loading=false;
 loadFailed=false;
 stateData=data;
 adminData=admin;
 if(currentMode==='real'&&studioTicket===studioRequest)showProgramBalance(data.balance);
 paint();
}

function report(error) {
 status.textContent=['PGRST202','42883'].includes(error.code)||error.status===404
  ?'A carteira ainda não está disponível neste servidor.'
  :error.message;
 status.classList.add('is-error');
}

function resetStatus(message='') {
 status.textContent=message;
 status.classList.remove('is-error');
}

async function load() {
 updateChest();
 const ticket=++version;
 stateData=null;
 adminData=null;
 loading=Boolean(getAccountUser());
 loadFailed=false;
 resetStatus();
 page.querySelectorAll('[data-mp-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mpMode===mode)));
 notice.textContent=mode==='demo'?'Modo demonstrativo · Pontos fictícios e resgates simulados':'';
 notice.classList.toggle('is-demo',mode==='demo');
 paint();
 if(!loading)return;
 try{await refresh(ticket);}
 catch(error){
  if(ticket!==version)return;
  loading=false;
  loadFailed=true;
  report(error);
  paint();
 }
}

function showDialog(title, contents) {
 modal?.close();
 const opener=document.activeElement;
 const dialog=document.createElement('dialog');
 dialog.className='mp-dialog';
 dialog.setAttribute('aria-labelledby','mp-dialog-title');
 dialog.innerHTML=`<h2 id="mp-dialog-title">${escape(title)}</h2><p data-mp-feedback role="status"></p>${contents}
 <button type="button" class="outline-button" data-mp-action="close">Fechar</button>`;
 modal=dialog;
 page.append(dialog);
 dialog.addEventListener('close',()=>{
  if(modal===dialog)modal=null;
  dialog.remove();
  opener?.focus();
 });
 dialog.showModal();
}

async function challenge(code, ticket) {
 const data=await call('challenge',{code});
 if(ticket!==version)return;
 showDialog(data.title,`<p>${escape(data.instructions)}</p><form data-mp-form="complete" data-code="${escape(code)}">
 ${data.questions.map((question,i)=>`<fieldset><legend>${escape(question.prompt)}</legend>
 ${question.options.map((label,n)=>`<label><input type="radio" name="q${i}" required value="${n}"> ${escape(label)}</label>`).join('')}</fieldset>`).join('')}
 <button class="primary-button">Conferir respostas</button></form>`);
}

function confirmItem(code) {
 const item=stateData.catalog.find(entry=>entry.code===code);
 if(!item)return;
 const key=mode+':'+code;
 if(!pendingRequests.has(key))pendingRequests.set(key,crypto.randomUUID());
 showDialog(item.title,`${benefitPhoto(item.image,mode==='demo'?'Simulação':'Imagem ilustrativa')}<p>Serão reservados <strong>${points(item.cost)}</strong>. ${escape(item.conditions)}</p>
 <form data-mp-form="redeem" data-code="${escape(code)}"><button class="primary-button">Confirmar resgate</button></form>`);
}

async function perform(control, work) {
 if(busy)return;
 const ticket=version;
 busy=true;
 if(control)control.disabled=true;
 resetStatus();
 try{await work(ticket);}
 catch(error){
  if(ticket===version){
   const feedback=modal?.querySelector('[data-mp-feedback]');
   if(feedback)feedback.textContent=error.message;
   else report(error);
  }
 }finally{busy=false;if(control)control.disabled=false;}
}

page.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(!button)return;
 if(button.dataset.mpSection){selectSection(button.dataset.mpSection);return;}
 const chosen=button.dataset.mpMode;
 if(chosen||button.dataset.mpAction==='open_demo'){
  const nextMode=chosen||'demo';
  if(nextMode!==mode){
   modal?.close();
   mode=nextMode;
   selectSection('catalog');
   historyOffset=0;adminOffset=0;adminVisible=false;
   void load();
   if(!chosen)page.querySelector('[data-mp-mode="demo"]').focus();
  }
  return;
 }
 const op=button.dataset.mpAction;
 if(!op)return;
 const id=button.value;
 if(op==='confirm')return confirmItem(id);
 if(op==='close')return modal?.close();
 if(op==='reload'&&!stateData)return void load();
 void perform(button,async ticket=>{
  if(op==='challenge'){await challenge(id,ticket);return;}
  if(op==='history_previous')historyOffset=Math.max(0,historyOffset-20);
  if(op==='history_next')historyOffset+=20;
  if(op==='admin_previous')adminOffset=Math.max(0,adminOffset-50);
  if(op==='admin_next')adminOffset+=50;
  if(op==='admin_toggle'){adminVisible=!adminVisible;adminOffset=0;}
  if(['cancel','demo_advance','claim_goal','claim_verified'].includes(op)){
   const body=id?{id}:{};
   if(op==='demo_advance')body.expected_status=stateData.redemptions.find(item=>item.id===id)?.status;
   const result=await call(op,body);
   if(ticket!==version)return;
   resetStatus(op==='claim_goal'||op==='claim_verified'
    ?result.earned?'Progresso reconhecido · '+points(result.earned):'Registro já existente ou limite de pontos atingido.'
    :rewardStatus[result.status]);
  }
  await refresh(ticket);
  if(ticket===version){
   const control=view.querySelector('[data-mp-action="'+op+'"]');
   (control||view.querySelector('#mp-content-title'))?.focus();
  }
 });
});

page.addEventListener('change',event=>{
 const {target}=event;
 if(adminData&&(target.name==='editor'||(target.name==='code'&&target.form?.dataset.mpForm==='admin_rule')))
  populateAdminForm(target.form,target.value,adminData,stateData.rules);
});

page.addEventListener('submit',event=>{
 const form=event.target.closest('[data-mp-form]');
 if(!form)return;
 event.preventDefault();
 const op=form.dataset.mpForm;
 const code=form.dataset.code;
 void perform(event.submitter,async ticket=>{
  const fields=new FormData(form);
  const key=mode+':'+code;
  let body;
  if(op==='complete')body={code,answers:[...fields.values()].map(Number)};
  else if(op==='set_goal')body={target:Number(fields.get('target'))};
  else if(op==='redeem')body={code,cost:stateData.catalog.find(item=>item.code===code)?.cost,request_key:pendingRequests.get(key)};
  else body=readAdminForm(form,fields);
  const result=await call(op,body);
  if(ticket!==version)return;
  if(result.review){
   const review=result.review.map(index=>index+1).join(', ');
   modal.querySelector('[data-mp-feedback]').textContent='Revise a leitura e tente novamente. Etapas para conferir: '+review+'.';
   return;
  }
  if(op==='redeem')pendingRequests.delete(key);
  modal?.close();
  await refresh(ticket);
  if(ticket!==version)return;
  if(op==='redeem')selectSection('redemptions');
  const messages={complete:result.duplicate?'Esta atividade já foi registrada.':result.earned?'Atividade concluída · '+points(result.earned):'Atividade concluída. O limite de pontos foi atingido.',redeem:'Solicitação registrada. Acompanhe em Meus resgates.',set_goal:'Meta semanal definida.'};
  resetStatus(messages[op]||'Alteração registrada.');
  status.tabIndex=-1;
  status.focus({preventScroll:true});
 });
});

let studioRequest=0;
async function syncStudio(operation,body={}) {
 const user=getAccountUser();
 if(!user)throw Error('Entre na sua conta para resgatar itens com MP.');
 const ticket=operation==='studio_redeem'?++studioRequest:studioRequest;
 const data=await call(operation,body,'real');
 if(user!==getAccountUser()||ticket!==studioRequest)return false;
 studioReady=true;
 if(operation==='studio_redeem'){
  studioRequest++;
  studioChanged=true;
 }
 for(const id of data.items){
  const item=J.rewards.find(reward=>reward.id===id&&reward.type!=='consumable');
  if(item&&!J.ownsReward(progress,id))progress.purchases.push({item:id,cost:item.cost,date:today,mpOwner:user});
 }
 showProgramBalance(data.balance);
 renderMap();
 return true;
}
export function redeemStudioReward(item) {
 return syncStudio('studio_redeem',{code:item.id,cost:item.cost});
}
export async function openProgramMissions(){
 if(mode!=='real'){
  mode='real';historyOffset=0;adminOffset=0;adminVisible=false;
  await load();
 }
 selectSection('missions',true);
}
window.addEventListener('missao-study-missions-synced',()=>{
 refreshStudio();
 if(state.page==='recompensas'&&mode==='real'&&stateData)void refresh().catch(()=>{});
});
function refreshStudio(){
 if(getAccountUser())void syncStudio('studio_state').catch(()=>{});
}
window.addEventListener('missao-rewards-tab',event=>{
 if(event.detail==='reward-tab-benefits'&&studioChanged&&mode==='real'&&stateData){
  studioChanged=false;
  void refresh().catch(report);
 }
});
let projectVersion=0;
async function showSchoolProject(){
 const ticket=++projectVersion,user=getAccountUser();
 const note=document.getElementById('stellar-project');
 note.textContent='';
 if(state.page!=='conquistas')return;
 const criteria='Conclua um projeto do Missão Rewards com confirmação da escola.';
 if(!user){note.textContent=criteria+' Entre para consultar seus projetos.';return;}
 note.textContent='Consultando projetos…';
 const current=()=>ticket===projectVersion&&user===getAccountUser();
 try{
  const data=await call('state',{},'real');
  if(!current())return;
  const projects=data.campaigns.filter(item=>item.kind==='project'&&item.completed_at);
  note.textContent=projects.length?'✓ Conclusão confirmada pela escola · '+projects.map(item=>item.title).join(', '):criteria;
 }catch{
  if(current())note.textContent=criteria+' A consulta está indisponível no momento.';
 }
}
void showSchoolProject();
window.addEventListener('missao-navigation',event=>{
 void showSchoolProject();
 const next=event.detail;
 if(next==='recompensas'){
  void load();
  refreshStudio();
 }
 else{
  version++;
  modal?.close();
 }
});
window.addEventListener('missao-account-change',()=>{
 const next=getAccountUser();
 if(next===owner)return;
 owner=next;
 void showSchoolProject();
 studioRequest++;
 studioReady=false;
 studioChanged=false;
 J.setStudioOwner(next);
 pendingRequests.clear();
 showProgramBalance(null);
 adminVisible=false;
 historyOffset=0;
 adminOffset=0;
 modal?.close();
 renderMap();
 if(state.page==='recompensas')void load();
 refreshStudio();
});
const chestButton=document.querySelector('#mp-open-chest');
const chestNote=document.querySelector('#mp-chest-note');
let chestVersion=0,chestTimer;
async function updateChest(claim=false){
 const id=++chestVersion,user=getAccountUser();
 clearTimeout(chestTimer);
 chestButton.closest('article').hidden=mode!=='real';
 if(mode!=='real')return;
 chestButton.disabled=Boolean(user);
 chestButton.textContent=user?(claim?'Abrindo…':'Conferindo…'):'Entrar';
 chestNote.textContent=user?'Renova à meia-noite de Brasília.':'Entre para receber o bônus na sua conta.';
 if(!user)return;
 try{
  const result=await call(claim?'chest_claim':'chest_state',{},'real');
  if(id!==chestVersion||user!==getAccountUser())return;
  chestButton.disabled=result.opened;
  chestButton.textContent=result.opened?'Aberto hoje':'Abrir baú';
  if(result.opened){
   chestNote.textContent=(result.earned?'5 MP creditados! ':'')+'Volte após a meia-noite de Brasília.';
   const delay=Date.parse(result.reset)-Date.now();
   chestTimer=setTimeout(()=>{if(state.page==='recompensas')updateChest();},Math.max(60000,Math.min(delay+1000,86401000)));
  }
  if(claim){
   studioRequest++;
   showProgramBalance(result.balance);
   void refresh().catch(report);
  }
 }catch{
  if(id!==chestVersion)return;
  chestNote.textContent='Não foi possível verificar o baú.';
  chestButton.textContent='Tentar novamente';
  chestButton.disabled=false;
 }
}
chestButton.addEventListener('click',()=>getAccountUser()?updateChest(true):navigate('social'));
J.setStudioOwner(getAccountUser());
refreshStudio();
if(state.page==='recompensas')void load();
