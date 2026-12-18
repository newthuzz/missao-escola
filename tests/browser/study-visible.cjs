const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const root=path.resolve(__dirname,'../../dist'),out=path.resolve(__dirname,'../../work/study-visible');fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{try{const file=path.join(root,req.url.split('?')[0]==='/'?'index.html':req.url.split('?')[0]);res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'})[path.extname(file)]||'text/html');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});const context=await browser.newContext({viewport:{width:1440,height:1100},reducedMotion:'reduce',locale:'pt-BR'});await context.route('**/*.supabase.co/**',r=>r.abort());const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port);await p.locator('#app-splash').waitFor({state:'detached'});await p.locator('#home-study-button').click();await p.locator('#quick-grade').selectOption('7');await p.locator('#grade-save').click();await p.evaluate(()=>navigate('aprendizagem'));await p.locator('[data-study-select="matematica"]').click();
 assert.ok(await p.locator('[data-study-select="matematica"]').isVisible());assert.ok(await p.locator('[data-study-minutes="5"]').isVisible());assert.equal(await p.locator('.study-topic-card').count(),await p.evaluate(()=>Math.min(3,A.unitsFor(learner,state.subject).length)));assert.ok(await p.getByRole('button',{name:'Praticar questões Responda no seu ritmo'}).isVisible());assert.ok(await p.locator('#study-begin').isVisible());assert.equal(await p.locator('.study-secondary>.study-option').count(),0);
 const xp=await p.evaluate(()=>J.xp(progress));await p.locator('[data-study-minutes="5"]').click();assert.equal(await p.evaluate(()=>learner.preferences.minutes),5);assert.equal(await p.evaluate(()=>J.xp(progress)),xp);await p.reload();await p.locator('#app-splash').waitFor({state:'detached'});await p.evaluate(()=>navigate('aprendizagem'));assert.equal(await p.locator('[data-study-minutes="5"]').getAttribute('aria-pressed'),'true');
 await p.locator('[data-study-select="portugues"]').click();assert.equal(await p.evaluate(()=>state.subject),'portugues');await p.locator('[data-study-select="matematica"]').click();assert.equal(await p.evaluate(()=>state.subject),'matematica');
 const allTopics=p.getByRole('button',{name:'Ver todos os assuntos'});
 const preferences=p.getByRole('button',{name:'Definir uma prova ou um tema (opcional)',exact:true});
 for(const width of [360,768,1440])for(const theme of ['light','dark']){
  await p.setViewportSize({width,height:1100});
  await p.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overview overflow');
  const start=await p.locator('#study-begin').boundingBox(),picker=await p.locator('.study-subject-picker').boundingBox();
  assert.ok(start.y+start.height<=picker.y,'Start studying before subject choices');
  assert.equal(await p.locator('[data-study-select][aria-pressed="true"]').count(),1);
  assert.equal(await p.locator('[data-study-select] svg').count(),await p.locator('[data-study-select]').count());
  const button=await allTopics.boundingBox(),heading=await p.locator('.study-topics-header').boundingBox();
  const cards=await p.locator('.study-topic-grid').boundingBox();
  assert.ok(button.height>=48&&button.y+button.height<=cards.y+1);
  const preferenceBounds=await preferences.boundingBox();
  assert.ok(preferenceBounds.height>=48);
  const fill=locator=>locator.evaluate(button=>getComputedStyle(button).backgroundColor);
  assert.equal(await fill(preferences),await fill(allTopics));
  if(width===360){
   assert.ok(Math.abs(button.width-heading.width)<=1);
   const timeContentWidth=await p.locator('.study-time').evaluate(card=>{
    const style=getComputedStyle(card);
    return card.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
   });
   assert.ok(Math.abs(preferenceBounds.width-timeContentWidth)<=1);
  }
  await p.locator('#page-aprendizagem').screenshot({path:out+`/overview-${width}-${theme}.png`});
 }
 await p.setViewportSize({width:360,height:844});await p.locator('#study-begin').click();assert.ok(await p.locator('#tool-resumo').isVisible());assert.ok(await p.locator('[data-study-home]').isVisible());await p.locator('#complete-summary').click();assert.ok(await p.locator('#tool-exercicios').isVisible());const plan=await p.evaluate(()=>({ids:learner.plan.questionIds,started:learner.plan.started}));assert.ok(plan.started);
 assert.equal(await p.locator('#practice-meter').getAttribute('value'),'1');
 assert.equal(await p.locator('#choice-list button').first().getAttribute('data-letter'),'A');
 await p.locator('[data-study-home]').click();assert.ok(await p.locator('[data-study-select="matematica"]').isVisible());await p.locator('[data-study-minutes="15"]').click();assert.deepEqual(await p.evaluate(()=>learner.plan.questionIds),plan.ids);assert.match(await p.locator('.study-time-feedback').innerText(),/sequência atual foi mantida/);
 p.once('dialog',d=>d.dismiss());await p.locator('[data-study-select="portugues"]').click();assert.equal(await p.evaluate(()=>state.subject),'matematica');assert.deepEqual(await p.evaluate(()=>learner.plan.questionIds),plan.ids);
 await preferences.focus();await p.keyboard.press('Enter');
 assert.equal(await preferences.getAttribute('aria-expanded'),'true');
 assert.ok(await p.locator('#study-settings').isVisible());
 assert.match(await p.locator('.study-entry-route [aria-current="step"]').innerText(),/Prática/);
 const topic=p.locator('#study-settings [name="topic"]');
 assert.ok(await topic.evaluate(el=>el===document.activeElement));
 await topic.fill('frações');
 await p.locator('#study-settings button[type="submit"],#study-settings button:not([type])').first().click();
 assert.equal(await p.evaluate(()=>learner.preferences.topic),'frações');
 await preferences.click();
 assert.equal(await preferences.getAttribute('aria-expanded'),'false');
 await allTopics.click();
 const collapseTopics=p.getByRole('button',{name:'Mostrar menos assuntos'});
 assert.equal(await collapseTopics.getAttribute('aria-expanded'),'true');
 assert.ok(await p.locator('.study-topic-grid').isHidden());
 const search=p.locator('#library-search');
 assert.ok(await search.evaluate(el=>el===document.activeElement));
 await search.fill('zzzzzzzzzz');assert.ok(await p.locator('.library-empty').isVisible());
 await search.fill('');await collapseTopics.click();
 assert.equal(await allTopics.getAttribute('aria-expanded'),'false');
 assert.ok(await p.locator('#learning-library').isHidden());
 assert.ok(await p.locator('.study-topic-grid').isVisible());
 await p.locator('#study-begin').click();assert.equal(await p.evaluate(()=>state.tool),'exercicios');while(await p.evaluate(()=>!learner.plan.finished)){const answer=await p.evaluate(()=>state.currentQuestion.correct);await p.locator(`[data-answer-index="${answer}"]`).click();if(await p.evaluate(()=>!learner.plan.finished))await p.locator('#new-exercise').click();}assert.ok(await p.locator('#study-result-title').isVisible());assert.equal(await p.locator('.study-stats dd').count(),3);await p.locator('#review-study').click();assert.ok(await p.locator('#plan-result').isVisible());await p.locator('[data-study-home]').click();
 p.once('dialog',d=>d.accept());await p.locator('.study-topic-card [data-learning-unit]').last().click();assert.equal(await p.evaluate(()=>state.tool),'resumo');assert.ok(await p.locator('#tool-resumo').isVisible());await p.locator('[data-study-home]').click();
 await p.locator('[data-tool="exercicios"]').click();assert.equal(await p.evaluate(()=>state.planPractice),false);assert.ok(await p.locator('#practice-meter').isHidden());assert.ok(await p.locator('#tool-exercicios').isVisible());await p.locator('[data-study-home]').click();await p.locator('[data-tool="resumo"]').click();assert.ok(await p.locator('#tool-resumo').isVisible());await p.locator('[data-study-home]').click();
 await p.evaluate(()=>document.documentElement.style.fontSize='200%');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'200% text overflow');await p.evaluate(()=>document.documentElement.style.fontSize='');await p.locator('[data-study-minutes="10"]').focus();await p.keyboard.press('Enter');assert.equal(await p.locator('[data-study-minutes="10"]').getAttribute('aria-pressed'),'true');assert.deepEqual(errors,[]);
 console.log('PASS visible subjects/time/topics/modes, preference persistence, active plan preservation, cancel subject switch, library search, direct topic start, guided completion, 3 widths × 2 themes, 200% text and keyboard.');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
