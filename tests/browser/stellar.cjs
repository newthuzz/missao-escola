const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../dist');
(async()=>{
 const server=http.createServer((req,res)=>{const file=path.join(root,req.url.split('?')[0]==='/'?'index.html':req.url.split('?')[0]);try{res.setHeader('Content-Type',/\.(js|mjs)$/.test(file)?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.woff')?'font/woff':file.endsWith('.webp')?'image/webp':file.endsWith('.svg')?'image/svg+xml':'text/html');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
  await page.route('**/*.supabase.co/**',route=>route.abort());
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.locator('#app-splash').waitFor({state:'detached'});
  const ready=page.locator('#stellar-map');
  const journey=()=>page.evaluate(()=>navigate('jornada'));
  const original=await page.evaluate(()=>{
   A.setGrade(learner,7);
   const day=J.shiftDay(today,-12);
   learner.plan=A.makePlan(learner,'matematica',day);
   Object.assign(learner.plan,{started:true,reviewed:true,recovery:true});
   learner.plan.answeredIds=learner.plan.questionIds.slice(0,-1);
   J.award(progress,{id:'test',kind:'legacy',label:'Teste',xp:730,date:day});
   progress.purchases.push({item:'astronauta',cost:180,date:day});
   progress.equipped='astronauta';saveLearner();save();
   return learner.plan.questionIds.at(-1);
  });
  await page.reload();await page.locator('#app-splash').waitFor({state:'detached'});
  await journey();await ready.waitFor();
  const open=i=>page.locator('[data-star="'+i+'"]').press('Enter');
  const fly=()=>page.locator('[data-fly="0"]').press('Enter');
  assert.equal(await page.locator('.jp-topic:visible').count(),1);
  assert.ok(await page.locator('#home-journey-details').isHidden());
  assert.ok(await page.locator('.jp-other').first().isHidden());
  await open(2);
  assert.ok(await page.locator('.jp-other').first().isVisible());
  assert.ok(await page.locator('.jp-topic').isHidden());
  await open(0);
  assert.deepEqual(await page.evaluate(()=>[J.xp(progress),J.progress(progress).level,progress.equipped]),[730,8,'astronauta']);
  await ready.screenshot({path:'work/stellar.png'});
  await open(4);await fly();assert.equal(await page.evaluate(()=>state.page),'apoio');
  await journey();await open(5);await fly();assert.equal(await page.evaluate(()=>state.page),'conquistas');
  assert.ok(await page.locator('#all-badges').isVisible());
  await journey();await open(0);
  await page.locator('[data-voyage-resume]').press('Enter');
  assert.equal(await page.evaluate(()=>state.currentQuestion.id),original);
  await page.locator('[data-answer-index="'+await page.evaluate(()=>state.currentQuestion.correct)+'"]').click();
  await page.waitForFunction(()=>learner.plan.finished);
  await journey();await open(1);await fly();await page.locator('#info-dialog[open]').waitFor();await page.keyboard.press('Escape');
  for(const id of ['review','goal','return','recovery'])assert.ok(await page.evaluate(id=>A.milestones(learner).includes(id),id));
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(const width of [1440,1051,768,390,320]){
   await page.setViewportSize({width,height:900});
   for(const q of ['high','standard','low']){
    await page.selectOption('#star-quality',q);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' '+q);
    assert.ok(await page.evaluate(()=>{
     const box=selector=>document.querySelector(selector).getBoundingClientRect();
     const week=box('#week-row');
     return (innerWidth<=760 || box('#tutor-launcher').left>=box('#stellar-map').right) &&
       box('#previous-island').top===box('#next-island').top &&
       [...document.querySelectorAll('#week-row b')].every(el=>el.getBoundingClientRect().right<=week.right+1) &&
       [...document.querySelectorAll('[data-star]')].every(el=>el.scrollWidth<=el.clientWidth+1);
    }), 'Island controls, week and destinations at '+width+' '+q);
    if(q==='low'){
     assert.ok(await page.locator('.star-list').isVisible());
     assert.equal(await page.locator('.journey-map').getAttribute('data-life-state'),'reduced');
     await page.locator('[data-layout]').press('Enter');
     assert.ok(await page.locator('.star-orb').first().isVisible());
    }
    for(let i=0;i<6;i++){
     await open(i);
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' '+q+' route '+i);
    }
    const result=await page.evaluate(()=>{
     const samples=[];
     for(let i=0;i<12;i++){
      const t=performance.now();document.querySelector('[data-star="'+i%6+'"]').click();
      document.querySelector('#star-detail').getBoundingClientRect();samples.push(performance.now()-t);
     }
     samples.sort((a,b)=>a-b);return (samples[5]+samples[6])/2;
    });
    console.log(width,q,result.toFixed(2),'ms');
   }
  }
  await page.selectOption('#star-quality','standard');
  await ready.screenshot({path:'work/stellar-mobile.png'});
  await open(3);await fly();
  assert.equal(await page.evaluate(()=>learner.plan.recovery),true);
  assert.deepEqual(errors,[]);
  console.log('PASS stellar navigation, prior progress, performance and keyboard');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
