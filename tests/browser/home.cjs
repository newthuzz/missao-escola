const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../dist');
(async()=>{
 const server=http.createServer((req,res)=>{const file=path.join(root,req.url.split('?')[0]==='/'?'index.html':req.url.split('?')[0]);try{res.setHeader('Content-Type',/\.(js|mjs)$/.test(file)?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.woff')?'font/woff':file.endsWith('.webp')?'image/webp':file.endsWith('.svg')?'image/svg+xml':'text/html');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
  await page.clock.setFixedTime(new Date('2026-11-30T12:00:00'));
  await page.addInitScript(()=>localStorage.setItem('missao-escola-personal-v1',JSON.stringify({version:2,selectedGrade:7})));
  await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>document.querySelector('.mobile-nav [data-page="social"]'));
  await page.locator('#app-splash').waitFor({state:'detached'});
  const home=page.locator('#page-inicio');
  const checkin=page.locator('#page-apoio #home-checkin');
  const journey=page.locator('#page-jornada #home-journey-details');
  const openHome=()=>page.locator('.side-nav [data-page="inicio"]').click();
  const openSupport=()=>home.getByRole('button',{name:'Rede de Apoio'}).click();
  assert.equal(await home.locator('h1').innerText(),'Nenhum aluno deve ficar para trás.');
  assert.equal(await home.locator('.home-study .primary-button:visible').count(),1);
  assert.deepEqual(await home.locator('.home-overview-card strong').allTextContents(),['Minha jornada','Rotina','Oportunidades']);
  assert.deepEqual(await home.locator('.home-shortcuts button').allTextContents(),['Rede de Apoio']);
  assert.equal(await home.locator('#home-progress-summary').innerText(),'Seu progresso aparece aqui');
  assert.equal(await home.locator('#home-routine-summary').innerText(),'Planeje seus horários');
  assert.equal(await home.locator('details,dl,#home-checkin').count(),0);
  assert.ok(await page.locator('#grade-onboarding').isHidden());

  await home.getByRole('button',{name:'Minha jornada'}).focus();
  await page.keyboard.press('Enter');
  await page.locator('[data-star="2"]').click();
  await journey.locator('.home-metrics').waitFor();
  assert.equal(await journey.locator('#home-weekly-value').innerText(),'Sem meta');
  await page.locator('[data-star="4"]').click();
  await journey.locator('#home-help-progress').waitFor();
  assert.match(await journey.locator('#home-help-progress').innerText(),/Entre na sua conta/);
  assert.ok(await page.locator('#map-art').isVisible());
  await openHome();
  await openSupport();
  assert.equal(await checkin.locator('[data-home-checkin]:visible').count(),6);
  assert.equal(await checkin.locator('summary').count(),0);
  assert.equal(await page.locator('#pedagogy-support [data-peda-action="new-request"]').count(),0);
  const before=await page.evaluate(()=>JSON.stringify({local:{...localStorage},session:{...sessionStorage}}));
  for(const choice of await checkin.locator('[data-home-checkin]').all()){
   await choice.click();
   assert.equal(await choice.getAttribute('aria-pressed'),'true');
   assert.ok(await checkin.locator('#home-checkin-links button').count()>0);
  }
  assert.equal(await page.evaluate(()=>JSON.stringify({local:{...localStorage},session:{...sessionStorage}})),before);
  await checkin.getByRole('button',{name:'Abrir Central de Oportunidades'}).click();
  assert.equal(await page.locator('#page-oportunidades a[href^="https://"]').count(),3);
  const cards=page.locator('#page-oportunidades article');
  assert.equal(await cards.count(),4);
  for(const width of [1440,1051,320,390]){
   await page.setViewportSize({width,height:844});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   for(const card of await cards.all()){
    const clickable=await card.evaluate(el=>{
     el.scrollIntoView({block:'center',behavior:'instant'});
     const rect=el.querySelector('img').getBoundingClientRect();
     return document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)?.closest('a,button')===el.querySelector('a,button');
    });
    assert.ok(clickable,'Illustration should activate the card at '+width+'px');
   }
  }
  await cards.last().click({position:{x:32,y:32}});
  await checkin.waitFor();
  await page.setViewportSize({width:1440,height:1000});
  await openHome();
  assert.equal(await checkin.locator('[aria-pressed="true"]').count(),0);
  await openSupport();
  await checkin.locator('[data-home-checkin="materias"]').click();
  await checkin.getByRole('button',{name:'Ver conteúdos de recuperação'}).click();
  assert.ok(await page.locator('#library-search').isVisible());
  await page.locator('.side-nav [data-page="impacto"]').click();
  assert.equal(await page.locator('#page-impacto .home-resource').count(),4);
  console.log('PASS welcome navigation, private check-in in Rede de Apoio and study recovery');

  const plan=await page.evaluate(()=>{
   learner.profile=A.profileInput({name:'Ana Teste',age:13,grade:7,difficulties:[]});
   learner.plan=A.makePlan(learner,'matematica',today);learner.plan.started=true;learner.plan.reviewed=true;learner.plan.answeredIds=[learner.plan.questionIds[0]];
   saveLearner();navigate('inicio');return structuredClone(learner.plan);
  });
  await page.setViewportSize({width:390,height:844});
  await home.getByRole('button',{name:'Continuar estudo'}).click();
  assert.equal(await page.evaluate(()=>state.page),'aprendizagem');
  assert.deepEqual(await page.evaluate(()=>learner.plan.questionIds),plan.questionIds);
  assert.deepEqual(await page.evaluate(()=>learner.plan.answeredIds),plan.answeredIds);
  assert.equal(await page.evaluate(()=>state.currentQuestion.id),plan.questionIds[1]);
  await page.setViewportSize({width:1440,height:950});
  await page.evaluate(()=>{
   J.award(progress,{id:'home-ui-test',date:today,xp:20,coins:0,label:'Teste',kind:'questao'});
   A.observe(learner,A.question(learner.plan.exampleId),false,J.shiftDay(today,-1));
   learner.planHistory=[{...learner.plan,finished:true}];
   const day=(new Date(today+'T12:00:00').getDay()+6)%7;
   const block={id:'test-block',day,start:960,end:980,subject:'matematica',level:'auto',source:'manual'};
   routine=R.load({...routine,savedAt:new Date().toISOString(),sessions:[block,{...block,id:'test-block-two',day:(day+1)%7}]});
   R.setCompleted(routine,'test-block',today);
   render();
   navigate('jornada');
  });
  await page.locator('[data-star="2"]').click();
  await journey.locator('.home-metrics').waitFor();
  assert.equal(await page.locator('#daily-xp').innerText(),'20 / 20 XP');
  assert.equal(await page.locator('#total-xp').innerText(),'20 XP');
  assert.equal(await journey.locator('#home-weekly-progress').innerText(),'1 de 2 blocos concluídos');
  assert.equal(await journey.locator('#home-weekly-value').innerText(),'50%');
  assert.match(await journey.locator('#home-study-progress').innerText(),/1 de .* no plano atual/);
  await page.locator('[data-star="1"]').click();
  await journey.locator('#home-completed-value').waitFor();
  assert.equal(await journey.locator('#home-completed-value').innerText(),'1');
  await page.locator('[data-star="3"]').click();
  await journey.locator('#home-recovery-progress').waitFor();
  assert.match(await journey.locator('#home-recovery-progress').innerText(),/1 questão com revisão sugerida/);
  await openHome();
  assert.equal(await home.locator('#home-progress-summary').innerText(),'20 XP · 1 dia de sequência');
  assert.equal(await home.locator('#home-routine-summary').innerText(),'Nenhum bloco restante hoje');
  await page.evaluate(()=>{
   const next={...routine.sessions[0],id:'test-next-home',day:(new Date().getDay()+6)%7,start:900,end:920,title:'Revisão de frações'};
   routine.sessions.push(next);
   routineWorking=structuredClone(routine);
   render();
  });
  assert.equal(await home.locator('#home-routine-summary').innerText(),'Hoje, 15:00 · Revisão de frações');
  await home.locator('.home-overview').getByRole('button',{name:'Rotina',exact:true}).click();
  assert.match(await page.locator('#routine-today-blocks').textContent(),/Revisão de frações/);
  await openHome();
  await home.getByRole('button',{name:'Oportunidades',exact:true}).click();
  assert.ok(await page.locator('#page-oportunidades').isVisible());
  await openHome();
  console.log('PASS exact study resumption and progress in Minha Jornada');

  for(const width of [1440,1024,768,390,320]){
   await page.setViewportSize({width,height:950});
   for(const theme of ['light','dark']){
    if(await page.getAttribute('html','data-theme')!==theme)await page.locator('#theme-toggle').click();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' '+theme+' overflow');
    for(const card of await home.locator('.home-overview-card,.home-shortcuts,.home-study:visible,.home-welcome:visible').all()){
     const box=await card.boundingBox();
     assert.ok(box.x>=0&&box.x+box.width<=width+1);
    }
    if([1440,390].includes(width))await page.screenshot({path:'/tmp/missao-welcome-'+width+'-'+theme+'.png'});
   }
  }
  await page.evaluate(()=>document.documentElement.style.fontSize='200%');
  for(const route of ['inicio','apoio']){
   await page.evaluate(route=>navigate(route),route);
   if(route==='apoio')await checkin.locator('[data-home-checkin=frequencia]').click();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' overflow at 200%');
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{document.documentElement.style.fontSize='';navigate('inicio');});
  const carousel=home.locator('#home-welcome');
  const selected=()=>carousel.locator('[aria-current="true"]').getAttribute('aria-label');
  assert.equal(await selected(),'Estudos');
  assert.ok(await carousel.getByRole('button',{name:'Reproduzir rotação automática'}).isVisible());
  await carousel.getByRole('button',{name:'Próximo banner'}).click();
  assert.equal(await selected(),'Apoio');
  const supportArt=carousel.locator('[data-scene="support"] .home-welcome-art');
  assert.ok(await supportArt.locator('img').evaluate(img=>img.complete&&img.naturalWidth>0));
  const artBox=await supportArt.boundingBox();
  await page.mouse.click(artBox.x+artBox.width/2,artBox.y+artBox.height/2);
  assert.ok(await page.locator('#page-apoio').isVisible());
  await page.evaluate(()=>navigate('inicio'));
  await carousel.getByRole('button',{name:'Personalização'}).click();
  await carousel.getByRole('button',{name:'Abrir Estúdio'}).click();
  assert.equal(await page.locator('#reward-tab-studio').getAttribute('aria-selected'),'true');
  await page.evaluate(()=>navigate('inicio'));
  await carousel.getByRole('button',{name:'Próximo banner'}).click();
  assert.equal(await selected(),'Rotina');
  await carousel.getByRole('button',{name:'Ver minha rotina'}).click();
  assert.ok(await page.locator('#page-rotina').isVisible());
  await page.evaluate(()=>navigate('inicio'));
  await carousel.getByRole('button',{name:'Rotina',exact:true}).click();
  await page.keyboard.press('ArrowRight');
  assert.equal(await selected(),'Recompensas');
  await carousel.getByRole('button',{name:'Abrir Missão Rewards'}).click();
  assert.equal(await page.locator('#reward-tab-benefits').getAttribute('aria-selected'),'true');
  await page.evaluate(()=>navigate('inicio'));
  await carousel.getByRole('button',{name:'Próximo banner'}).click();
  assert.equal(await selected(),'Estudos');
  await carousel.getByRole('button',{name:'Banner anterior'}).click();
  assert.equal(await selected(),'Recompensas');
  await carousel.getByRole('button',{name:'Estudos'}).click();
  await carousel.locator('#home-slides').evaluate(track=>{
   for(const [type,x] of [['pointerdown',250],['pointerup',100]]){
    track.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',isPrimary:true,pointerId:2,clientX:x,clientY:100}));
   }
  });
  assert.equal(await selected(),'Apoio');
  if(await page.getAttribute('html','data-theme')!=='dark')await page.locator('#theme-toggle').click();
  await page.screenshot({path:'/tmp/missao-carrossel-celular.png'});
  await page.setViewportSize({width:1440,height:950});
  await page.screenshot({path:'/tmp/missao-carrossel-computador.png'});
  const guest=await browser.newPage({viewport:{width:390,height:844}});
  guest.on('pageerror',error=>errors.push(error.message));
  await guest.clock.install();
  await guest.goto('http://127.0.0.1:'+server.address().port);
  await guest.locator('#app-splash').waitFor({state:'detached'});
  assert.ok(await guest.locator('#home-welcome').isVisible());
  assert.ok(await guest.locator('#grade-onboarding').isHidden());
  const transitionFrames=()=>guest.locator('#home-slides').evaluate(track=>
   track.querySelector('[data-incoming]')?.getAnimations()[0]?.effect.getKeyframes().map(frame=>frame.transform));
  await guest.clock.fastForward(7000);
  assert.equal(await guest.locator('#home-welcome [aria-current="true"]').getAttribute('aria-label'),'Apoio');
  assert.match((await transitionFrames())?.[0]??'',/translateX\(100%\)/);
  await guest.getByRole('button',{name:'Pausar rotação automática'}).click();
  await guest.mouse.move(0,0);
  await guest.locator('[data-carousel-play]').blur();
  await guest.clock.fastForward(14000);
  assert.equal(await guest.locator('#home-welcome [aria-current="true"]').getAttribute('aria-label'),'Apoio');
  await guest.getByRole('button',{name:'Próximo banner'}).click();
  assert.match((await transitionFrames())?.[0]??'',/translateX\(100%\)/);
  await guest.locator('[data-carousel-slide="0"]').click();
  assert.match((await transitionFrames())?.[0]??'',/translateX\(-100%\)/);
  await guest.getByRole('button',{name:'Começar a estudar',exact:true}).click();
  assert.ok(await guest.locator('#page-aprendizagem').isVisible());
  assert.ok(await guest.locator('#grade-onboarding').isVisible());
  assert.equal(await guest.locator('#quick-grade').evaluate(el=>el===document.activeElement),true);
  assert.deepEqual(errors,[]);
  console.log('PASS carousel rotation, pause, swipe, keyboard and destinations; both themes, 320–1440px, 200% text and first-visit onboarding');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
