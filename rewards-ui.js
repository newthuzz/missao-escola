import {getAccountUser} from './account.js';
import {redeemStudioReward,rewardsBalance,studioReady,openProgramMissions} from './mission-rewards.js';
import {startRewardMotion,reactAvatar} from './reward-motion.js';
import {rewardArt,renderLook,resolveRewardLook} from './reward-look.js';
import {emblem} from './social-art.js';
const page=document.querySelector('#reward-studio-content');
const studioItems=J.rewards.filter(item=>item.type!=='consumable');
let redeeming=false;
const shortfall=item=>!studioReady||rewardsBalance===null?'Saldo indisponível':rewardsBalance<item.cost?'Faltam '+(item.cost-rewardsBalance)+' MP':'Disponível para resgate';
const canRedeem=item=>Boolean(getAccountUser()&&studioReady&&rewardsBalance!==null&&rewardsBalance>=item.cost);
const tabs = [...document.querySelectorAll('.reward-tabs [role="tab"]')];
function showRewardTab(selected) {
 for (const tab of tabs) {
  const active = tab===selected;
  tab.setAttribute('aria-selected',String(active));
  tab.tabIndex=active?0:-1;
  document.getElementById(tab.getAttribute('aria-controls')).hidden=!active;
 }
 window.dispatchEvent(new CustomEvent('missao-rewards-tab',{detail:selected.id}));
}
const tabList=tabs[0].parentElement;
tabList.addEventListener('click',event=>{
 const tab=event.target.closest('[role="tab"]');
 if(tab)showRewardTab(tab);
});
tabList.addEventListener('keydown',event=>{
 const index=tabs.indexOf(event.target);
 if(index<0)return;
 const destinations={ArrowLeft:(index+tabs.length-1)%tabs.length,ArrowRight:(index+1)%tabs.length,Home:0,End:tabs.length-1};
 if(!Object.hasOwn(destinations,event.key))return;
 event.preventDefault();
 const tab=tabs[destinations[event.key]];
 showRewardTab(tab);
 tab.focus();
});

const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const types={avatar:'Personagens',accessory:'Acessórios',aura:'Efeitos',consumable:'Proteção'};
const displayOrder=['raposa-aurora','guardiao-bosque','dragao-eclipse','lanterna','mochila','luneta','robo-orbital','pinguim-polar','fenix-solar','baleia-celeste','cometa','astronauta','livro','asas','violeta','folhas','solar','freeze'];
const groups={aurora:'Aurora',forest:'Bosque',crystal:'Cristais',lunar:'Lunar',peaks:'Picos',stellar:'Estelar'};
let filter='all',announcement='',opened=null;
const grid=page.querySelector('#reward-grid'),oldCollection=page.querySelector('.collection');
page.classList.add('reward-studio');
const hero=document.createElement('section');hero.className='reward-hero';hero.setAttribute('aria-label','Seu viajante e próxima conquista');page.prepend(hero);
const status=document.createElement('p');status.className='reward-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');hero.after(status);
const toolbar=document.createElement('div');toolbar.className='reward-toolbar';toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Filtrar recompensas');grid.before(toolbar);
const intro=document.createElement('div');intro.className='reward-shop-heading';toolbar.before(intro);
const journal=document.createElement('section');journal.className='reward-journal';journal.setAttribute('aria-label','Marcas da sua jornada');grid.after(journal);
oldCollection.remove();const previousChoices=document.createElement('div');previousChoices.id='avatar-choices';previousChoices.hidden=true;page.append(previousChoices);
page.querySelector('.tip-banner').innerHTML='<span aria-hidden="true">✦</span><div><strong>Uma conquista no seu ritmo</strong><p>Use seus Mission Points nos benefícios ou em itens do Ateliê. Os itens são visuais e não alteram o desempenho nas ligas. Sua coleção permanece com você, mesmo quando faz uma pausa.</p></div>';
const owned=item=>J.ownsReward(progress,item.id);
const currentLook=()=>resolveRewardLook(progress,window.JourneyAvatar?.profile?.());
const selected=item=>{const look=currentLook();return item.type==='avatar'?look.special===item.id:item.type==='accessory'?look.accessory===item.id:item.type==='aura'?look.effect===item.id:false;};
function card(item){const have=owned(item),art=rewardArt(item,currentLook().base);
 return `<article class="reward-card reward-item group-${item.group} ${have?'is-owned':''}"><div class="reward-item-art">${art}<span class="reward-category">${types[item.type]} · ${groups[item.group]}</span>${selected(item)?'<span class="reward-equipped">Em uso</span>':''}</div><div class="reward-item-body"><h3>${h(item.name)}</h3><p>${h(item.desc)}</p><div class="reward-item-meta"><strong>✦ ${item.cost} MP</strong><small>${have?'Na sua coleção':shortfall(item)}</small></div><div class="reward-card-actions"><button type="button" class="outline-button" data-reward-detail="${item.id}">Experimentar</button>${have&&item.type!=='consumable'?`<button type="button" class="primary-button" data-reward-equip="${item.id}" ${selected(item)?'disabled':''}>${selected(item)?'Em uso':'Usar na ilha'}</button>`:`<button type="button" class="gold-button" data-reward-buy="${item.id}" ${canRedeem(item)?'':'disabled'}>Resgatar</button>`}</div>${!have?`<button type="button" class="text-button reward-goal-toggle" data-reward-goal="${item.id}" aria-pressed="${progress.rewardGoal===item.id}">${progress.rewardGoal===item.id?'✓ Minha próxima conquista':'Quero conquistar'}</button>`:''}</div></article>`;
}
function paint(){
 const balance=(rewardsBalance??0),look=currentLook(),ownedItems=studioItems.filter(owned),goal=studioItems.find(i=>i.id===progress.rewardGoal&&!owned(i))||studioItems.filter(i=>!owned(i)).sort((a,b)=>a.cost-b.cost)[0];
 hero.innerHTML=`<article class="reward-traveler"><div class="reward-hero-art"><button type="button" class="reward-avatar-interaction" data-avatar-interact aria-label="Cumprimentar meu viajante">${renderLook(look,{figure:true,animated:true,stage:true})}</button><span>SEU COMPANHEIRO DE DESCOBERTAS</span><small class="reward-avatar-hint">Clique ou toque para dar um olá</small><button type="button" class="text-button reward-motion-toggle" data-avatar-motion aria-pressed="false" aria-describedby="avatar-motion-note">Pausar animações</button><p class="reward-motion-note" id="avatar-motion-note" data-avatar-motion-note role="status"></p></div><div><span class="section-kicker">UM VIAJANTE DO SEU JEITO</span><h2>${h(look.special?J.rewards.find(i=>i.id===look.special).name:'Pronto para novas descobertas')}</h2><p>${ownedItems.length} ${ownedItems.length===1?'item permanente conquistado':'itens permanentes conquistados'}. Experimente personagens e acessórios para combinar na sua ilha.</p><div class="reward-look-controls">${window.JourneyAvatar?.profile?.()?'<button type="button" class="text-button" data-reward-equip="profile">Usar meu avatar do perfil</button>':'<button type="button" class="text-button" data-reward-equip="padrao">Usar viajante inicial</button>'}${look.accessory?'<button type="button" class="text-button" data-reward-equip="none-accessory">Retirar acessório</button>':''}${look.effect?'<button type="button" class="text-button" data-reward-equip="none-effect">Retirar efeito</button>':''}</div><button type="button" class="outline-button" data-go="jornada">Ver meu viajante na ilha →</button><small class="reward-scope">Estes itens personalizam a jornada. O perfil social mantém o avatar escolhido em Minha conta.</small></div></article><aside class="reward-goal">${goal?`<span class="section-kicker">SUA PRÓXIMA CONQUISTA</span><div class="reward-goal-art">${rewardArt(goal,look.base)}</div><h2>${h(goal.name)}</h2><label>${Math.min(balance,goal.cost)} de ${goal.cost} MP<progress value="${Math.min(balance,goal.cost)}" max="${goal.cost}"></progress></label><p>${balance>=goal.cost?'Você já tem os MP para este item.':`Faltam ${goal.cost-balance} MP. Veja como ganhar MP nas atividades elegíveis.`}</p><button type="button" class="primary-button" ${balance>=goal.cost?`data-reward-detail="${goal.id}"`:'data-reward-earn'}>${balance>=goal.cost?'Ver minha conquista':'Como ganhar MP →'}</button>`:'<h2>Uma coleção cheia de histórias</h2><p>Você já conquistou todos os itens permanentes desta coleção.</p><button type="button" class="primary-button" data-go="jornada">Explorar minha jornada →</button>'}</aside>`;
 status.innerHTML=!getAccountUser()
  ? '<button type="button" data-go="social" class="outline-button">Entre para resgatar com MP</button>'
  : '';
 if(announcement)status.append(document.createTextNode(announcement));
 toolbar.innerHTML=[['all','Tudo'],['avatar','Personagens'],['accessory','Acessórios'],['aura','Efeitos'],['owned','Minha coleção']].map(([id,label])=>`<button type="button" data-reward-filter="${id}" aria-pressed="${filter===id}">${label}${id==='owned'?` · ${ownedItems.length}`:''}</button>`).join('');
 const items=studioItems.filter(item=>filter==='all'||filter===item.type||filter==='owned'&&item.type!=='consumable'&&owned(item)).sort((a,b)=>displayOrder.indexOf(a.id)-displayOrder.indexOf(b.id));
 intro.innerHTML=`<div><span class="section-kicker">UM ACERVO DE PEQUENAS MARAVILHAS</span><h2>${filter==='owned'?'Sua coleção':'Escolha sua próxima descoberta'}</h2></div><p>Experimente antes de resgatar. Você sempre sabe o que vai receber.</p>`;
 grid.innerHTML=items.length?items.map(card).join(''):'<div class="reward-empty"><h3>Sua coleção começa com uma descoberta</h3><p>Estude e escolha seu primeiro item. O acessório mais próximo custa 25 MP.</p><button type="button" class="primary-button" data-reward-filter="all">Conhecer as recompensas</button></div>';
 const finished=progress.events.filter(e=>e.kind==='fim'),days=new Set(finished.map(e=>e.date)).size,marks=[{name:'Primeira descoberta',desc:'Concluir seu primeiro estudo.',value:finished.length,max:1},{name:'Três novos caminhos',desc:'Concluir três estudos.',value:finished.length,max:3},{name:'Além do horizonte',desc:'Chegar à segunda ilha.',value:J.xp(progress),max:300}];
 journal.innerHTML=`<span class="section-kicker">MARCAS DA SUA JORNADA</span><h2>Seu esforço conta uma história</h2><p>${days?`${days} ${days===1?'dia com estudo concluído':'dias com estudos concluídos'}. `:''}Cada marca acompanha seu progresso, sem gastar MP.</p><div class="reward-milestones">${marks.map((m,i)=>`<article class="${m.value>=m.max?'achieved':''}">${emblem(i)}<div><h3>${m.name}</h3><p>${m.desc}</p><small>${m.value>=m.max?'✓ Conquistado':`${Math.min(m.value,m.max)} de ${m.max}${i===2?' XP':' estudos'}`}</small><progress value="${Math.min(m.value,m.max)}" max="${m.max}"></progress></div></article>`).join('')}</div>`;
}
function closeDialog(){opened?.close();}
function details(item,celebrate=false){
 closeDialog();const dialog=document.createElement('dialog');opened=dialog;dialog.className='reward-dialog'+(celebrate?' is-celebrating':'');dialog.setAttribute('aria-labelledby','reward-detail-title');
 const have=owned(item);
 dialog.innerHTML=`<div class="reward-dialog-heading"><span class="section-kicker">${celebrate?'UMA NOVA HISTÓRIA NA SUA COLEÇÃO':types[item.type]+' · '+groups[item.group]}</span><button type="button" class="outline-button" data-reward-close>Fechar</button></div><div class="reward-dialog-layout"><div class="reward-detail-art group-${item.group}">${item.type==='consumable'?rewardArt(item):`<button type="button" class="reward-avatar-interaction" data-avatar-interact aria-label="Cumprimentar o viajante da prévia">${rewardArt(item,currentLook().base,{figure:true,animated:true,stage:true})}</button><span class="reward-avatar-hint">Clique ou toque para dar um olá</span><button type="button" class="text-button reward-motion-toggle" data-avatar-motion aria-pressed="false" aria-describedby="avatar-preview-motion-note">Pausar animações</button><p class="reward-motion-note" id="avatar-preview-motion-note" data-avatar-motion-note role="status"></p>`}</div><div><h2 id="reward-detail-title">${celebrate?'Agora é seu! ':''}${h(item.name)}</h2><p>${h(item.desc)}</p><p class="reward-detail-price">✦ ${item.cost} MP</p><p>${celebrate?(storageOK?'Item adicionado à sua coleção.':'Item disponível nesta sessão. Não foi possível salvar neste navegador; mantenha a sessão aberta e confira a sincronização da conta.'):have?'Você já conquistou este item.':shortfall(item)}</p><p data-studio-feedback role="status"></p><div class="reward-dialog-actions">${have&&item.type!=='consumable'?`<button type="button" class="primary-button" data-reward-equip="${item.id}">Usar na ilha</button>`:`<button type="button" class="gold-button" data-reward-buy="${item.id}" ${canRedeem(item)?'':'disabled'}>Resgatar por ${item.cost} MP</button>`}${!have?`<button type="button" class="outline-button" data-reward-goal="${item.id}">Escolher como minha meta</button>`:''}<button type="button" class="text-button" data-reward-visit>Ver minha ilha →</button></div><small>Cada item é resgatado uma vez e fica na sua coleção.</small></div></div>`;
 dialog.addEventListener('close',()=>{if(opened===dialog)opened=null;dialog.remove();page.querySelector(`[data-reward-detail="${item.id}"]`)?.focus();});
 dialog.addEventListener('click',handle);document.body.append(dialog);dialog.showModal();if(celebrate)reactAvatar(dialog,'CELEBRATION');
}
function update(message){announcement=message;save();render();}
async function handle(event){const b=event.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-reward-earn')){
  showRewardTab(tabs[0]);
  await openProgramMissions();
  return;
 }
 if(b.hasAttribute('data-reward-close'))return closeDialog();
 if(b.hasAttribute('data-reward-visit')){closeDialog();navigate('jornada');return;}
 if(b.dataset.rewardFilter){filter=b.dataset.rewardFilter;paint();page.querySelector(`[data-reward-filter="${filter}"]`)?.focus();return;}
 if(b.dataset.rewardDetail){const item=J.rewards.find(i=>i.id===b.dataset.rewardDetail);if(item)details(item);return;}
 if(b.dataset.rewardBuy){
  const item=studioItems.find(i=>i.id===b.dataset.rewardBuy);
  if(!item||owned(item)||!canRedeem(item)||redeeming)return;
  if(!opened){details(item);return;}
  redeeming=true;b.disabled=true;
  try{
   if(!await redeemStudioReward(item))return;
   J.equipReward(progress,item.id);
   if(progress.rewardGoal===item.id)progress.rewardGoal=null;
   update(item.name+' entrou na sua coleção.');
   details(item,true);
  }catch(error){
   announcement=error.message;
   const feedback=opened?.querySelector('[data-studio-feedback]');
   if(feedback)feedback.textContent=announcement;
   else paint();
  }finally{redeeming=false;if(b.isConnected)b.disabled=false;}
  return;
 }
 if(b.dataset.rewardEquip){const error=J.equipReward(progress,b.dataset.rewardEquip);if(error){announcement=error;paint();return;}closeDialog();update(b.dataset.rewardEquip==='profile'?'Seu avatar do perfil voltou à jornada.':'Visual da jornada atualizado.');reactAvatar(hero,'ARM_GESTURE');return;}
 if(b.dataset.rewardGoal){const item=J.rewards.find(i=>i.id===b.dataset.rewardGoal);if(!item)return;progress.rewardGoal=progress.rewardGoal===item.id?null:item.id;closeDialog();update(progress.rewardGoal?`${item.name} é sua próxima conquista. Seus MP continuam disponíveis.`:'Meta retirada. Você pode escolher outra quando quiser.');}
}
page.addEventListener('click',handle);
window.addEventListener('missao-rewards-balance',paint);
window.addEventListener('missao-account-change',closeDialog);
startRewardMotion();
const previous=renderRewards;renderRewards=function(){previous();paint();};renderRewards();
