import {mountPedagogy} from './pedagogy-ui.js';
import {passwordRecoveryPage, passwordRecoveryRedirect, readAuthCallback} from './auth-callback.mjs';
import {setIslandAvatarAccount,islandAvatarReceiver} from './island-avatar.js';
import {mountCommunityNavigation} from './community-navigation.js';
import {request, requestPasswordRecovery, passwordRecoverySendError, saveBackup, isInvalidAuthSession} from './cloud-api.mjs';
import {createProgressSync} from './progress-sync.mjs';
const SESSION_KEY='missao-escola-supabase-session', META_KEY='missao-escola-cloud-sync-v1';
const initialSyncStatus={kind:'checking',message:'Conferindo seus estudos…'};
const expiredSessionMessage='Sua sessão expirou. Entre novamente; seus estudos locais foram mantidos.';
const offlineSyncStatus={kind:'error',message:'A sincronização está pausada. Seus estudos continuam neste aparelho. Tente conectar novamente.'};
let session=null,backup=null,busy=false,sync=null,syncTimer=null,refreshingToken=null,pedagogy=null,callbackMessage='';
let syncStatus=initialSyncStatus, formDirty=false, sessionExpired=false;
let connectionPending=false,reconnecting=null;
try {session=JSON.parse(localStorage.getItem(SESSION_KEY));} catch {}
// Recovery sessions saved by older versions should not sign the app in.
if(session?.recoveryPending){session=null;try{localStorage.removeItem(SESSION_KEY);}catch{}}
function redirectToPasswordRecovery(){
 const target=passwordRecoveryRedirect(location.href);
 if(!target)return false;
 location.replace(target.href);
 return true;
}
const redirectingToRecovery=redirectToPasswordRecovery();
const authCallback=location.protocol==='file:'?null:readAuthCallback(location.href);
if(authCallback){history.replaceState(null,'',location.pathname+location.search+'#social');if(authCallback.session)session=authCallback.session;else callbackMessage=authCallback.error;}
const snapshot=()=>({progress,learner,routine});
const page=document.createElement('section');page.id='page-social';page.className='page';page.setAttribute('aria-label','Minha conta');
document.querySelector('.app-footer').before(page);labels.social='Minha conta';

function stopSync(){clearTimeout(syncTimer);sync?.stop();sync=null;}
function store(value){
 if(session?.user?.id!==value?.user?.id)stopSync();session=value;setIslandAvatarAccount(session?.user?.id);
 try{if(value)localStorage.setItem(SESSION_KEY,JSON.stringify(value));else localStorage.removeItem(SESSION_KEY);}catch{}
 window.dispatchEvent(new CustomEvent('missao-account-change'));
}
function clearLocalSession(){
 stopSync();
 connectionPending=false;
 backup=null;
 syncStatus=initialSyncStatus;
 store(null);
}
function invalidateSession(access){
 if(!access||session?.access_token!==access)return;
 clearLocalSession();
 sessionExpired=true;
 if(state.page!=='social')navigate('social');
 renderAccount();
}
export {token as getAccountToken};
export const getAccountUser=()=>session?.user?.id||null;
setIslandAvatarAccount(getAccountUser());
const communityNavigation=mountCommunityNavigation({getToken:token,getUser:getAccountUser,isStaff:()=>Boolean(pedagogy?.context&&['teacher','admin'].includes(pedagogy.workspace)),makeProfileReceiver:islandAvatarReceiver,onInvalidSession:invalidateSession});
async function token(){
 if(!session?.access_token)throw Error('Entre na sua conta primeiro.');
 if(!session.expires_at||session.expires_at<Date.now()/1000+60){
  if(!refreshingToken){const original=session;refreshingToken=(async()=>{
   try{const next=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:original.refresh_token}});if(session?.refresh_token!==original.refresh_token||session?.user?.id!==original.user?.id)throw Error('A conta foi alterada durante a renovação da sessão.');store({...next,expires_at:Date.now()/1000+next.expires_in});}
   catch(e){if((e.status===400||isInvalidAuthSession(e.status,e.code))&&session?.refresh_token===original.refresh_token&&session?.user?.id===original.user?.id)invalidateSession(original.access_token);throw e;}
  })().finally(()=>{refreshingToken=null;});}
  await refreshingToken;
 }
 if(!session?.access_token)throw Error('Entre na sua conta primeiro.');
 return session.access_token;
}
function showSync(value){
 syncStatus=value;
 const status=page.querySelector('#account-sync-status');if(status){if(status.textContent!==value.message)status.textContent=value.message;status.dataset.state=value.kind;}
 const syncAction=page.querySelector('.account-sync-action');
 if(syncAction)syncAction.hidden=value.kind!=='conflict';
 const copy=page.querySelector('#account-copy-date');if(copy)copy.textContent=backup?'Última cópia consultada: '+new Date(backup.updated_at).toLocaleString('pt-BR'):'';
}
const mobileAccount=matchMedia('(max-width:760px)');
function layoutAccount(settingsOpen=false){
 const settings=page.querySelector('.account-settings');
 if(!settings)return;
 const tools=page.querySelector('.account-tools');
 if(mobileAccount.matches)tools.after(settings);
 else tools.querySelector('.social-actions').append(settings);
 settings.open=!mobileAccount.matches||settingsOpen;
}
mobileAccount.addEventListener('change',()=>layoutAccount());

function renderAccount(message=''){
 if(sessionExpired&&!session&&!busy)message=expiredSessionMessage;
 const signedIn=Boolean(session?.access_token);
 const staffAccount=pedagogy?.context&&['teacher','admin'].includes(pedagogy.workspace);
 const priorTools=page.querySelector('.account-tools');
 const keepMobileSyncOpen=mobileAccount.matches&&priorTools?.open&&priorTools.classList.contains('account-connected');
 const keepSettingsOpen=mobileAccount.matches&&page.querySelector('.account-settings')?.open;
 setIslandAvatarAccount(session?.user?.id);
 page.innerHTML=`
  <div class="section-heading orbit-heading"><h1>${staffAccount?'Minha conta institucional':'Minha conta'}</h1><p class="account-intro">${staffAccount?"Gerencie seu acesso à escola.":signedIn?"Acompanhe seus estudos e encontre seus amigos.":"Entre para salvar seu progresso e estudar com amigos."}</p><img src="./assets/mascot/mascot.webp" loading="lazy" alt="" width="96" height="105"></div>
  <details class="social-box account-tools ${signedIn?'account-connected':'account-access'}" ${!signedIn||keepMobileSyncOpen?'open':''}>
   <summary><span class="account-label-desktop">Minha conta e sincronização</span><span class="account-label-mobile">${signedIn?'Sincronização':'Acesso à conta'}</span>${signedIn?'<span class="account-label-mobile account-sync-action" hidden> · Escolher cópia</span>':''}</summary>
   <p role="status">${esc(message)}</p>
   ${signedIn?`
    <p>Conta: ${esc(session.user?.email||'')}</p>
    ${staffAccount?'':`<p role="status" id="account-sync-status">${esc(syncStatus.message)}</p>`}
    <small id="account-copy-date"></small>
    <div class="social-actions">
     ${connectionPending?`<button data-account="refresh" class="primary-button">Tentar conectar novamente</button>`:staffAccount?'':`<button data-account="refresh" class="primary-button">Sincronizar agora</button><button data-account="save" class="outline-button">Usar progresso deste aparelho</button><button data-account="restore" class="outline-button">Carregar progresso da conta</button>`}
     <details class="account-settings" open>
      <summary>Configurações da conta</summary>
      <div class="account-settings-actions">
       ${staffAccount?'':'<button type="button" class="outline-button account-label-mobile" data-go="perfil">Editar meu perfil</button><button type="button" class="outline-button" data-journey="edit">Preferências de estudo</button>'}
       <button data-account="logout" class="outline-button">Sair</button>
      </div>
     </details>
    </div>
    ${staffAccount?'':`<p>O progresso mais recente é carregado ao entrar. As alterações são salvas automaticamente enquanto você usa o site. Se dois aparelhos alterarem os estudos ao mesmo tempo, a sincronização pede que você escolha uma cópia.</p><small>Antes de carregar outra cópia, os estudos deste aparelho são guardados como segurança local.</small>`}
   `:`
    <form id="account-form" class="social-form">
     <label>E-mail<input name="email" type="email" autocomplete="email" required></label>
     <label>Senha<input name="password" type="password" autocomplete="current-password" minlength="8" required></label>
     <div class="social-actions"><button name="action" value="login" class="primary-button">Entrar</button><button name="action" value="signup" class="outline-button">Criar conta</button></div>
    </form>
    <p>Ao criar uma conta, confirme o e-mail antes de entrar, se solicitado.</p>
   `}
  </details>
  <div id="account-community-slot"></div>`;
 layoutAccount(keepSettingsOpen);
 communityNavigation.renderAccount(page.querySelector('#account-community-slot'));
 pedagogy?.decorateAccount(page);
 if(sessionExpired&&!signedIn){
  const login=page.querySelector('#account-form [value="login"]');
  if(login&&!login.hidden){
   const desktopLabel=login.textContent;
   login.innerHTML='<span class="account-label-desktop"></span><span class="account-label-mobile">Entrar novamente</span>';
   login.querySelector('.account-label-desktop').textContent=desktopLabel;
  }
 }
 if(busy)page.querySelectorAll('button,input,select,textarea').forEach(el=>el.disabled=true);
 showSync(syncStatus);
}
function archiveLocal(value){localStorage.setItem('missao-escola-before-restore',JSON.stringify(value));}
function persistSnapshot(next){
 const pairs=[[KEY,next.progress],[PERSONAL_KEY,next.learner],[ROUTINE_KEY,next.routine]],previous=pairs.map(([key])=>[key,localStorage.getItem(key)]);
 try{for(const [key,data]of pairs){const encoded=JSON.stringify(data);if(localStorage.getItem(key)!==encoded)localStorage.setItem(key,encoded);}}
 catch(e){for(const [key,data]of previous){try{if(data===null)localStorage.removeItem(key);else localStorage.setItem(key,data);}catch{}}throw Error('Não foi possível atualizar o armazenamento local. Seus estudos continuam nesta sessão.');}
}
function applySnapshot(value){
 const next={progress:J.load(value?.progress,null,today),learner:A.load(value?.learner),routine:R.load(value?.routine)};
 J.reconcileStreak(next.progress,today);
 persistSnapshot(next);
 progress=next.progress;learner=next.learner;routine=next.routine;routineWorking=structuredClone(routine);routineDirty=false;formDirty=false;
 state.subject=A.studyState(learner,today).subject;state.currentQuestion=null;state.practiceSeen=[];state.planPractice=false;
 if(!learner.profile){document.querySelector('#profile-form').reset();}
 fillProfile();render();renderPlan();renderQuestion();renderSummary();renderDiagnostic();if(routineInitialized)fillRoutineFields();if(state.page==='aprendizagem'){if(learner.plan?.finished)window.showStudyResult?.();else if(learner.plan?.started)window.resumeStudy?.(false);}
}
function canApply(){return !routineDirty&&!formDirty&&!document.activeElement?.matches('input,textarea,select');}
function startSync(){
 stopSync();if(!session?.user?.id)return;
 const id=session.user.id;
 sync=createProgressSync({userId:id,getLocal:snapshot,applyRemote:applySnapshot,archiveLocal,
  readMeta:()=>{try{return JSON.parse(localStorage.getItem(META_KEY));}catch{return null;}},
  writeMeta:value=>localStorage.setItem(META_KEY,JSON.stringify(value)),canApply,onStatus:showSync,
  fetchRemote:async()=>{const access=await token();if(session?.user?.id!==id)throw Error('A conta foi alterada.');const rows=await request('/rest/v1/learner_backups?select=snapshot,revision,updated_at',{token:access});if(session?.user?.id!==id)throw Error('A conta foi alterada.');backup=rows[0]||null;return backup;},
  saveRemote:async(value,revision)=>{const access=await token();if(session?.user?.id!==id)throw Error('A conta foi alterada.');const rows=await saveBackup(access,value,revision);if(session?.user?.id!==id)throw Error('A conta foi alterada.');backup=rows[0]||null;
   if(value.progress?.events?.some(event=>event.date===J.dateKey()&&event.kind==='mission'&&
    J.fixedMissions.some(mission=>mission.auto&&event.id===event.date+':mission:'+mission.id))){
    window.dispatchEvent(new Event('missao-study-missions-synced'));
   }
   return rows;}
 });return sync.tick();
}
let mirrorQueued=false;
function scheduleSync(){
 clearTimeout(syncTimer);if(!sync)return;
 // A single study action can mutate the learner plan after saving its XP.
 // Mirror all three domains after the action finishes so reload never turns
 // that partially persisted plan into a false offline change.
 if(!mirrorQueued){mirrorQueued=true;queueMicrotask(()=>{mirrorQueued=false;try{persistSnapshot(snapshot());}catch(e){showSync({kind:'error',message:e.message});}});}
 syncTimer=setTimeout(()=>sync?.tick(),1200);
}
// Reuse the application's persistence hooks; all three saved data domains sync.
for(const name of ['save','saveLearner','persistRoutine']){
 if(name==='save'){const previous=save;save=function(...args){const result=previous(...args);scheduleSync();return result;};}
 if(name==='saveLearner'){const previous=saveLearner;saveLearner=function(...args){const result=previous(...args);scheduleSync();return result;};}
 if(name==='persistRoutine'){const previous=persistRoutine;persistRoutine=function(...args){const result=previous(...args);scheduleSync();return result;};}
}
async function run(work){if(busy)return;sessionExpired=false;busy=true;renderAccount('Conectando…');try{const message=await work();busy=false;renderAccount(message||'Pronto.');}catch(e){busy=false;renderAccount(e.message);}}
function signOut(){
 const access=session?.access_token;
 if(!access||busy)return;
 sessionExpired=false;
 clearLocalSession();
 if(state.page!=='social')navigate('social');
 renderAccount('Conta desconectada. Os estudos locais foram mantidos.');
 const status=page.querySelector('.account-tools > [role="status"]');
 request('/auth/v1/logout?scope=local',{token:access,method:'POST',allowNoContent:true}).catch(error=>{
  if(status.isConnected&&![401,403,404].includes(error.status)){
   status.textContent='Conta desconectada neste aparelho. Não foi possível confirmar o encerramento com o servidor.';
  }
 });
}
page.addEventListener('submit',event=>{
 if(event.target.id!=='account-form')return;event.preventDefault();const fields=new FormData(event.target),action=event.submitter?.value||'login',intent=pedagogy?.intent||'student';
 let body;try{body=action==='teacher-signup'?pedagogy.signupBody(fields):action==='teacher-activate'?pedagogy.activationBody(fields):{email:fields.get('email').trim(),password:fields.get('password')};}catch(error){renderAccount(error.message);return;}
 run(async()=>{
  const signup=['signup','teacher-signup','teacher-activate'].includes(action),redirect=encodeURIComponent(location.origin+location.pathname+(action==='teacher-activate'?'?professor=ativar':'')+'#social');
  const result=await request(signup?'/auth/v1/signup?redirect_to='+redirect:'/auth/v1/token?grant_type=password',{method:'POST',body});
  if(!result.access_token&&action==='teacher-activate')return 'Confira seu e-mail para confirmar a conta. Depois, entre como professor usando o e-mail cadastrado pela escola. Se já tem conta, use Entrar.';
  if(!result.access_token)return action==='teacher-signup'?'Confira seu e-mail para confirmar a conta. Depois, entre como professor para consultar a análise institucional. Se já possui conta, entre nela para solicitar acesso.':'Confira seu e-mail para confirmar a conta. Depois, entre aqui.';
  store({...result,expires_at:Date.now()/1000+result.expires_in});backup=null;
  const context=await pedagogy?.afterAuthentication({intent});
  if(!session?.access_token)return expiredSessionMessage;
  if(context)store({...session,pedagogy_staff:['teacher','admin'].includes(context.role)});
  if(context?.canSwitchWorkspace&&pedagogy.workspace==='student'){await startSync();}else if(intent==='teacher'||context&&['teacher','admin'].includes(context.role)){stopSync();}else await startSync();
  if(!session?.access_token)return expiredSessionMessage;
  window.dispatchEvent(new CustomEvent('missao-account-ready',{detail:{role:context?.role||'student'}}));return context?'Conta conectada. Suas permissões foram verificadas no servidor.':'Conta conectada. O apoio institucional está indisponível; seus estudos continuam disponíveis.';
 });
});
async function recoverAccount(button){
 const email=button.form.elements.email;
 const target=passwordRecoveryPage(location.href).href;
 if(!email.value.trim()){
  location.assign(target);
  return;
 }
 if(!email.reportValidity())return;
 const status=page.querySelector('.account-tools > [role="status"]');
 button.disabled=true;
 status.textContent='Enviando o link de recuperação…';
 try{
  await requestPasswordRecovery(email.value.trim(),target);
  status.textContent='Se existir uma conta para este e-mail, você receberá um link de recuperação.';
 }catch(error){
  status.textContent=passwordRecoverySendError(error);
 }finally{
  button.disabled=false;
 }
}
page.addEventListener('click',event=>{
 const button=event.target.closest('[data-account]'),action=button?.dataset.account;if(!action||busy)return;
 if(action==='logout')return signOut();
 if(action==='recover')return void recoverAccount(button);
 if(connectionPending){
  if(action==='refresh')return void reconnectAccount();
  return;
 }
 run(async()=>{
  if(!sync)startSync();
  if(action==='refresh'){await sync?.tick();return syncStatus.message;}
  if(action==='save'){if(!confirm('Usar o progresso deste aparelho? Isso substituirá a cópia mais recente da conta.'))return 'Envio cancelado.';await sync?.keepLocal();return syncStatus.message;}
  if(action==='restore'){if(!confirm('Carregar o progresso da conta e substituir os estudos deste aparelho? Uma cópia de segurança local será mantida.'))return 'Carregamento cancelado.';await sync?.useRemote();return syncStatus.message;}
 });
});
document.addEventListener('input',event=>{if(event.target.closest('#profile-form,#study-settings'))formDirty=true;});
document.addEventListener('change',event=>{if(event.target.closest('#profile-form,#study-settings'))formDirty=true;});
document.addEventListener('submit',event=>{if(['profile-form','study-settings'].includes(event.target.id)){formDirty=false;scheduleSync();}});
window.addEventListener('storage',event=>{
 if(event.key===SESSION_KEY){
  let next=null;try{next=JSON.parse(event.newValue);}catch{}
  const changed=session?.user?.id!==next?.user?.id;
  session=next;
  if(changed){
   setIslandAvatarAccount(getAccountUser());
   sessionExpired=false;
   stopSync();backup=null;syncStatus=initialSyncStatus;connectionPending=false;
   window.dispatchEvent(new CustomEvent('missao-account-change'));
   prepareInitialAccount();
  }
 }
 if([KEY,PERSONAL_KEY,ROUTINE_KEY].includes(event.key))scheduleSync();
});
window.addEventListener('online',()=>connectionPending?reconnectAccount():sync?.tick());window.addEventListener('focus',()=>sync?.tick());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync?.tick();});
setInterval(()=>{if(!document.hidden)sync?.tick();},20000);
function reconnectAccount(){
 if(!connectionPending||!session?.access_token)return Promise.resolve({connectionError:false});
 if(!reconnecting){
  showSync({kind:'checking',message:'Tentando conectar à sua conta…'});
  reconnecting=prepareInitialAccount(false).finally(()=>{reconnecting=null;});
 }
 return reconnecting;
}
window.addEventListener('missao-retry-connection',event=>{
 if(connectionPending)event.detail.result=reconnectAccount();
});
async function prepareInitialAccount(redirect=true){
 let message=callbackMessage,access=null;
 if(session?.access_token){
  const initialAccess=session.access_token,userId=session.user?.id;let timer,timedOut=false;
  try{
   // Use the existing refresh path; never trust only a saved access token.
   await Promise.race([
    (async()=>{
     access=await token();
     if(timedOut)return;
     if(session?.user?.id!==userId)throw Error('A conta foi alterada.');
     const user=await request('/auth/v1/user',{token:access,timeout:4500});
     if(!user?.id)throw Error('Não foi possível verificar a sessão.');
     if(!timedOut&&session?.access_token===access&&session?.user?.id===userId)store({...session,user});
    })(),
    new Promise((_,reject)=>{timer=setTimeout(()=>{timedOut=true;reject(Error('A verificação da conta demorou.'));},4500);})
   ]);
  }catch(error){
   const checkedAccess=access||initialAccess;
   if(session?.access_token===checkedAccess){
    if(error.status===400||isInvalidAuthSession(error.status,error.code)){
     invalidateSession(checkedAccess);
     return {connectionError:false};
    }
    connectionPending=true;
    stopSync();
    syncStatus=offlineSyncStatus;
    renderAccount();
    if(location.hash==='#social')navigate('social',false);
    return {connectionError:true};
   }
  }finally{clearTimeout(timer);}
  if(session?.access_token!==(access||initialAccess)&&(!session?.access_token||session.user?.id!==userId))return {connectionError:false};
 }
 const wasPending=connectionPending;
 if(!wasPending)renderAccount(message);
 const checkedUser=getAccountUser();
 const context=await pedagogy?.afterAuthentication({redirect});
 if(checkedUser!==getAccountUser())return {connectionError:false};
 if(!context&&session?.pedagogy_staff){
  connectionPending=true;
  stopSync();
  syncStatus=offlineSyncStatus;
  renderAccount();
  return {connectionError:true};
 }
 connectionPending=false;
 if(wasPending)renderAccount(message);
 if(context)store({...session,pedagogy_staff:['teacher','admin'].includes(context.role)});
 if(session?.user?.id&&(context?.canSwitchWorkspace&&pedagogy.workspace==='student'||!context||context.role==='student'&&(!context.applications.some(a=>a.status==='pending')||context.memberships.length))){startSync();}
 else{stopSync();showSync({kind:'idle',message:'A sincronização do progresso está disponível no espaço de estudante.'});}
 if(location.hash==='#social')navigate('social',false);
 if(!redirect)window.dispatchEvent(new Event('missao-account-ready'));
 return {connectionError:false};
}
pedagogy=mountPedagogy({getToken:token,getUser:getAccountUser,refreshAccount:()=>renderAccount(),signOut});
window.addEventListener('missao-workspace-change',()=>{if(!pedagogy?.context)return;if(pedagogy.workspace==='student'){if(!sync)startSync()?.catch(error=>showSync({kind:'error',message:error.message}));}else stopSync();});
window.addEventListener('hashchange',()=>{
 if(redirectToPasswordRecovery())return;
 const incoming=readAuthCallback(location.href);if(!incoming)return;
 history.replaceState(null,'',location.pathname+location.search+'#social');
 if(incoming.session){stopSync();session=incoming.session;callbackMessage='';prepareInitialAccount();}
 else{callbackMessage=incoming.error;renderAccount(callbackMessage);navigate('social',false);}
});
renderAccount();
export const initialAccountReady=redirectingToRecovery?Promise.resolve({connectionError:false}):prepareInitialAccount();
window.MissaoStartup?.waitForAuthentication(initialAccountReady);
