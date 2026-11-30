const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../dist'),out=process.env.BETA_EVIDENCE_DIR||'/workspace/reports/beta-local-evidencias';fs.mkdirSync(out,{recursive:true});
(async()=>{const server=http.createServer((req,res)=>{try{const f=path.join(root,req.url.split('?')[0]==='/'?'index.html':req.url.split('?')[0]);res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'})[path.extname(f)]||'text/html');res.end(fs.readFileSync(f));}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});const passed=[],errors=[];const pass=x=>{passed.push(x);console.log('PASS',x);};
try{const context=await browser.newContext({viewport:{width:390,height:844},locale:'pt-BR',reducedMotion:'reduce'});await context.route('**/*.supabase.co/**',r=>r.abort());const p=await context.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));const open=async()=>{await p.goto(origin);await p.locator('#app-splash').waitFor({state:'detached'});};await open();assert.ok(await p.locator('#grade-onboarding').isHidden());assert.equal(await p.evaluate(()=>A.schoolYear(learner)),null);assert.equal(await p.evaluate(()=>J.xp(progress)),0);await p.screenshot({path:out+'/01-primeiro-acesso.png'});await p.locator('#home-study-button').click();await p.locator('#quick-grade').selectOption('7');await p.locator('#grade-save').click();await p.reload();await p.locator('#app-splash').waitFor({state:'detached'});assert.equal(await p.evaluate(()=>A.schoolYear(learner)),7);pass('Primeiro acesso sem ano presumido; escolha persiste sem perfil completo.');
await p.evaluate(()=>navigate('inicio'));const homeSubject=await p.locator('.home-study [data-study-subject]').getAttribute('data-study-subject');await p.locator('.mobile-menu-toggle').click();await p.locator('.mobile-nav [data-page="aprendizagem"]').click();assert.equal(await p.evaluate(()=>state.subject),homeSubject);assert.equal(await p.evaluate(()=>J.xp(progress)),0);await p.evaluate(()=>startPersonalized('matematica'));assert.equal(await p.evaluate(()=>J.xp(progress)),0);await p.locator('#complete-summary').click();assert.equal(await p.locator('#practice-progress').innerText(),'Questão 1 de 3');assert.ok(await p.locator('#practice-info').isVisible());assert.equal(await p.locator('#practice-info').getAttribute('open'),null);assert.ok(await p.locator('#study-confidence').isHidden());await p.screenshot({path:out+'/02-questao.png'});pass('Início e Estudo usam a mesma matéria; abrir sequência não dá XP; questão e alternativas têm prioridade.');
const q=await p.evaluate(()=>({id:state.currentQuestion.id,right:state.currentQuestion.correct})),wrong=(q.right+1)%4;await p.locator(`[data-answer-index="${wrong}"]`).click();await p.reload();await p.locator('#app-splash').waitFor({state:'detached'});assert.equal(await p.evaluate(()=>state.currentQuestion.id),q.id);assert.ok(await p.locator(`[data-answer-index="${wrong}"]`).isDisabled());assert.equal(await p.evaluate(()=>state.helped),true);await p.locator(`[data-answer-index="${q.right}"]`).click();const xp=await p.evaluate(()=>J.xp(progress));await p.evaluate(()=>navigate('inicio'));await p.locator('.home-study .primary-button').click();assert.equal(await p.evaluate(()=>state.tool),'exercicios');assert.equal(await p.locator('#practice-progress').innerText(),'Questão 2 de 3');assert.equal(await p.evaluate(()=>J.xp(progress)),xp);pass('Tentativa incorreta e apoio sobrevivem ao reload; Continuar abre a próxima questão diretamente, sem XP extra.');
const ids=await p.evaluate(()=>{learner.plan.date=J.shiftDay(today,-1);saveLearner();return [...learner.plan.questionIds];});await p.reload();await p.locator('#app-splash').waitFor({state:'detached'});assert.equal(await p.evaluate(()=>state.currentQuestion.id),ids[1]);while(await p.evaluate(()=>!learner.plan.finished)){const right=await p.evaluate(()=>state.currentQuestion.correct);await p.locator(`[data-answer-index="${right}"]`).click();if(await p.evaluate(()=>!learner.plan.finished))await p.locator('#new-exercise').click();}assert.equal(await p.evaluate(()=>state.tool),'concluido');assert.ok(await p.locator('#study-result-title').isVisible());const finishedXp=await p.evaluate(()=>J.xp(progress));await p.screenshot({path:out+'/03-conclusao.png'});await p.reload();await p.locator('#app-splash').waitFor({state:'detached'});assert.equal(await p.evaluate(()=>learner.plan.finished),true);assert.equal(await p.evaluate(()=>J.xp(progress)),finishedXp);assert.equal(await p.evaluate(()=>state.tool),'concluido');pass('Última questão conclui automaticamente; resultado e XP persistem sem duplicação.');
await p.locator('#review-study').click();await p.locator(`[data-plan-question="${ids[0]}"]`).click();assert.ok(await p.locator(`[data-answer-index="${q.right}"]`).isDisabled());assert.equal(await p.evaluate(()=>J.xp(progress)),finishedXp);await p.evaluate(()=>navigate('inicio'));await p.locator('.mobile-menu-toggle').click();await p.locator('.mobile-nav [data-page="aprendizagem"]').click();await p.locator('#tutor-launcher').click();await p.locator('#tutor-access').waitFor({state:'visible'});assert.ok(await p.locator('#tutor-access').isVisible());assert.ok(await p.locator('#tutor-message').isHidden());assert.match(await p.locator('#tutor-login').innerText(),/Entrar ou criar conta/);await p.screenshot({path:out+'/04-tutor-sem-login.png'});await p.locator('#tutor-minimize').click();pass('Rever não duplica XP; Tutor sem login explica o requisito antes de oferecer o campo.');
await p.evaluate(()=>navigate('rotina'));assert.equal(await p.locator('.routine-wizard').count(),0);assert.equal(await p.locator('#routine-title').innerText(),'Sua semana. Seu tempo. Seu jeito.');assert.ok(await p.locator('.routine-mode-grid').isVisible());assert.ok(await p.locator('.routine-layout').isVisible());assert.ok(await p.locator('#routine-settings-form').isVisible());assert.ok(await p.locator('.routine-calendar').isVisible());await p.locator('#routine-generate').click();assert.equal(await p.evaluate(()=>routine.savedAt),null);assert.ok(await p.evaluate(()=>routineWorking.sessions.length>0));await p.screenshot({path:out+'/05-rotina-horarios.png'});await p.locator('#routine-save').click();assert.ok(await p.evaluate(()=>routine.savedAt));const sessionCount=await p.evaluate(()=>routine.sessions.length);await p.reload();await p.locator('#app-splash').waitFor({state:'detached'});assert.equal(await p.evaluate(()=>routine.sessions.length),sessionCount);pass('Rotina completa anterior restaurada; sugestão e calendário visíveis; prévia e salvamento preservados após reload.');
await p.evaluate(()=>navigate('apoio'));assert.equal(await p.locator('#help-form').count(),0);assert.match(await p.locator('.support-form').innerText(),/disponibilidade/);await p.screenshot({path:out+'/06-apoio.png'});pass('Apoio desconectado preserva orientações e explica a disponibilidade institucional.');
for(const width of [320,360,390,768,1366]){await p.setViewportSize({width,height:900});for(const theme of ['light','dark']){if(await p.getAttribute('html','data-theme')!==theme)await p.locator('#theme-toggle').click();for(const section of ['inicio','aprendizagem','rotina','missoes','apoio','social']){await p.evaluate(section=>navigate(section),section);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`overflow ${width} ${theme} ${section}`);if(width<=390){const brand=await p.locator('.mobile-brand>.brand-name').boundingBox(),toggle=await p.locator('#theme-toggle').boundingBox();assert.ok(brand.height<45,`brand wrapping ${width}`);assert.ok(brand.x+brand.width<=toggle.x+1||brand.y+brand.height<=toggle.y,`header overlap ${width}`);assert.equal(await p.locator('.mobile-nav [aria-current="page"]').count(),1);}}}if([390,1366].includes(width)){await p.evaluate(()=>navigate('aprendizagem'));await p.screenshot({path:out+`/07-responsivo-${width}.png`});}}pass('320, 360, 390, 768 px e desktop; ambos os temas; sem rolagem horizontal ou quebra do nome; uma aba ativa.');
await p.setViewportSize({width:320,height:900});await p.evaluate(()=>document.documentElement.style.fontSize='200%');await p.evaluate(()=>navigate('aprendizagem'));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'200% text overflow');await p.evaluate(()=>document.documentElement.style.fontSize='');await p.evaluate(()=>navigate('inicio'));await p.locator('.mobile-menu-toggle').focus();await p.keyboard.press('Enter');await p.locator('.mobile-nav [data-page="aprendizagem"]').focus();await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>state.page),'aprendizagem');pass('Texto ampliado a 200% sem overflow e navegação por teclado.');
 await p.evaluate(()=>navigate('rotina'));
 const dayWithSession=await p.evaluate(()=>routine.sessions[0].day);
 const routineDay=p.locator(`[data-routine-view-day="${dayWithSession}"]`);
 await routineDay.focus();await p.keyboard.press('Enter');
 assert.equal(await routineDay.getAttribute('aria-pressed'),'true');
 assert.ok(await routineDay.evaluate(button=>button===document.activeElement));
 assert.ok(await p.locator('#routine-week-strip').evaluate(week=>week.scrollWidth<=week.clientWidth+1));
 await p.locator('[data-routine-edit-session]').first().click();assert.equal(await p.locator('.routine-wizard').count(),0);assert.ok(await p.locator('#routine-session-form').isVisible());const editedId=await p.locator('#routine-edit-id').inputValue();await p.locator('#routine-block-title').fill('Meu horário de teste');await p.locator('#routine-add-block').click();await p.locator('#routine-save').click();assert.equal(await p.evaluate(id=>routine.sessions.filter(s=>s.id===id).length,editedId),1);pass('Edição manual da rotina altera o mesmo bloco e mantém validação de horários.');
await p.evaluate(()=>navigate('aprendizagem'));const observations=await p.evaluate(()=>learner.observations.length);await p.locator('[data-edit-grade]').first().click();await p.locator('#quick-grade').selectOption('3');await p.locator('#grade-save').click();assert.equal(await p.evaluate(()=>learner.observations.length),observations);assert.ok(await p.evaluate(()=>learner.planHistory.length));assert.ok(await p.locator('#study-begin').isVisible());await p.evaluate(()=>startPersonalized('matematica'));assert.equal(await p.evaluate(()=>A.question(learner.plan.exampleId).band),'f1');await p.evaluate(()=>document.documentElement.style.fontSize='200%');await p.locator('#complete-summary').click();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'question at 200%');await p.screenshot({path:out+'/08-texto-200.png'});await p.evaluate(()=>document.documentElement.style.fontSize='');pass('Troca de ano ajusta conteúdos futuros sem apagar observações e histórico de sequências.');
// Control the local clock so today's order and filtering are independent of test time.
await p.setViewportSize({width:390,height:844});
const afternoon=await p.evaluate(()=>new Date(today+'T14:00:00').getTime());
await p.clock.setFixedTime(afternoon);
await p.evaluate(()=>{
 const day=(new Date(today+'T12:00:00').getDay()+6)%7;
 const block=(id,title,start,weekday=day)=>({id,title,start,end:start+20,day:weekday,subject:'matematica',level:'auto',source:'manual'});
 routine=R.load({...routine,sessions:[
  block('s-later','Revisar frações',1000),
  block('s-earlier','Bloco que já passou',790),
  block('s-done','Bloco concluído',870),
  block('s-next','Praticar matemática',900),
  block('s-tomorrow','Outro dia',900,(day+1)%7)
 ]});
 R.setCompleted(routine,'s-done',today);
 routineWorking=structuredClone(routine);
 routineDirty=false;
 navigate('rotina');
});
const todayBlocks=p.locator('.routine-today');
assert.deepEqual(await todayBlocks.locator('li strong').allTextContents(),['Praticar matemática','Revisar frações']);
await todayBlocks.getByRole('button',{name:'Ver semana'}).click();
assert.ok(await p.locator('#routine-week-heading').evaluate(el=>document.activeElement===el));
await todayBlocks.getByRole('button',{name:'Ajustes da rotina'}).click();
assert.ok(await p.locator('#routine-mode-options').evaluate(el=>document.activeElement===el));
for(const [width,scale] of [[320,100],[360,100],[390,100],[430,100],[320,200]]){
 await p.setViewportSize({width,height:844});
 await p.evaluate(scale=>document.documentElement.style.fontSize=scale+'%',scale);
 const form=p.locator('#routine-settings-form');
 const layout=await form.evaluate(form=>{
  const bounds=form.getBoundingClientRect();
  const rect=id=>form.querySelector('#'+id).getBoundingClientRect();
  const [wake,bed,daily,duration,interval]=['routine-wake','routine-bed','routine-daily-limit',
   'routine-session-length','routine-break'].map(rect);
  const near=(a,b)=>Math.abs(a-b)<=1;
  const contained=[...form.querySelectorAll('input:not([type="checkbox"]),select')].every(el=>{
   const r=el.getBoundingClientRect();
   return !el.getClientRects().length||(r.left>=bounds.left-1&&r.right<=bounds.right+1&&r.height>=44);
  });
  return {
   contained,
   aligned:near(wake.left,daily.left)&&near(bed.right,daily.right)
    &&near(duration.left,daily.left)&&near(interval.right,daily.right)
    &&(near(duration.top,interval.top)||near(duration.right,interval.right))
  };
 });
 assert.deepEqual(layout,{contained:true,aligned:true},`rotina ${width}px / ${scale}%`);
 for(const theme of ['light','dark']){
  if(await p.getAttribute('html','data-theme')!==theme)await p.locator('#theme-toggle').click();
  assert.ok(await p.locator('#theme-toggle').evaluate(button=>{
   const b=button.getBoundingClientRect(),icon=button.querySelector('svg').getBoundingClientRect();
   return b.width>=44&&b.height>=44
    &&Math.abs((b.left+b.right)-(icon.left+icon.right))<=1
    &&Math.abs((b.top+b.bottom)-(icon.top+icon.bottom))<=1;
  }),`tema ${width}px / ${scale}% / ${theme}`);
 }
}
await p.evaluate(()=>document.documentElement.style.fontSize='');
await p.setViewportSize({width:390,height:844});
await p.locator('#routine-new-commitment').click();
const commitment=p.locator('#routine-commitment-dialog');
assert.ok(await commitment.evaluate(dialog=>{
 const bounds=dialog.getBoundingClientRect();
 return [...dialog.querySelectorAll('input[type="time"]')].every(input=>{
  const rect=input.getBoundingClientRect();
  return rect.left>=bounds.left&&rect.right<=bounds.right;
 });
}));
await p.locator('.routine-close-commitment').click();
pass('Campos da Rotina e ícone de tema alinhados de 320 a 430 px e com texto a 200%.');
await p.setViewportSize({width:1366,height:900});
assert.ok(await todayBlocks.isHidden());
pass('Rotina móvel mostra blocos futuros e pendentes em ordem, com acesso direto à semana e aos ajustes.');
// Deliberate API fixtures below test errors and login behavior, not real external availability.
const auth=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});let remote=null,failTutor=true;await auth.route('**/*.supabase.co/**',async route=>{const url=route.request().url(),body=route.request().postDataJSON();if(url.includes('/auth/v1/token'))return route.fulfill({json:{access_token:'fixture-only',refresh_token:'fixture-only',expires_in:3600,user:{id:'beta-test',email:'teste@example.test'}}});if(url.includes('/auth/v1/user'))return route.fulfill({json:{id:'beta-test',email:'teste@example.test'}});if(url.includes('/learner_backups'))return route.fulfill({json:remote?[remote]:[]});if(url.includes('/save_learner_backup')){remote={revision:(remote?.revision||0)+1,snapshot:body.p_snapshot,updated_at:new Date().toISOString()};return route.fulfill({json:[remote]});}if(url.includes('/quick-endpoint'))return route.fulfill(failTutor?{status:503,json:{error:'Tutor temporariamente indisponível.'}}:{json:{available:true,protocol:2,messages:[],conversations:[]}});return route.fulfill({status:503,json:{error:'Serviço não configurado no teste.'}});});const a=await auth.newPage();a.on('pageerror',e=>errors.push(e.message));await a.goto(origin);await a.locator('#app-splash').waitFor({state:'detached'});await a.locator('#home-study-button').click();await a.locator('#quick-grade').selectOption('7');await a.locator('#grade-save').click();await a.evaluate(()=>startPersonalized('matematica'));await a.locator('#complete-summary').click();const pending=await a.evaluate(()=>state.currentQuestion.id);await a.locator('#tutor-launcher').click();await a.locator('#tutor-login').click();await a.locator('#account-form [name=email]').fill('teste@example.test');await a.locator('#account-form [name=password]').fill('fixture-password');await a.locator('#account-form button[value=login]').click();await a.waitForFunction(()=>state.page==='aprendizagem');assert.equal(await a.evaluate(()=>state.currentQuestion.id),pending);await a.waitForFunction(()=>document.querySelector('#tutor-status').textContent.includes('indisponível'));assert.ok(await a.locator('#tutor-message').isHidden());assert.ok(await a.locator('#tutor-load-retry').isVisible());failTutor=false;await a.locator('#tutor-load-retry').click();await a.locator('#tutor-message').waitFor({state:'visible'});pass('Fixtures: login volta à questão pendente; API indisponível oculta campo e permite recarregar sem travar o estudo.');
assert.deepEqual(errors,[]);pass('Sem exceções JavaScript nos percursos executados.');
}finally{await browser.close();server.close();fs.writeFileSync(out+'/validacao-browser.json',JSON.stringify({passed,errors,externalServices:'Fixtures only. No production account, API generation or database mutation used.'},null,2));}})().catch(e=>{console.error(e);process.exitCode=1});
