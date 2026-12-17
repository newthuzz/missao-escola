const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../dist');
(async()=>{
 const server=http.createServer((req,res)=>{const file=path.join(root,req.url.split('?')[0]==='/'?'index.html':req.url.split('?')[0]);try{res.setHeader('Content-Type',/\.(js|mjs)$/.test(file)?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.woff')?'font/woff':file.endsWith('.webp')?'image/webp':file.endsWith('.svg')?'image/svg+xml':'text/html');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  const {preferencesDB}=await import('../preferences-db.test.mjs');
  const {action}=await import('../pedagogy-db.test.mjs');
  const {db,ids,save,read}=await preferencesDB();
  const origin='http://127.0.0.1:'+server.address().port;
  const out='work/journey-captures';
  fs.mkdirSync(out,{recursive:true});
  const page=await browser.newPage({viewport:{width:1440,height:1050},locale:'pt-BR'}),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
  page.setDefaultTimeout(7000);
  await page.addInitScript(()=>{window.WebSocket=class{close(){} send(){}};});
  const backups=new Map();
  await page.route('**/*.supabase.co/**',async route=>{
   const req=route.request(),url=new URL(req.url()),body=req.postDataJSON()||{},id=req.headers().authorization?.replace('Bearer fixture-','');
   const send=json=>route.fulfill({json});
   if(url.pathname==='/auth/v1/user')return send({id,email:'fixture@example.test'});
   if(url.pathname==='/rest/v1/student_preferences')return send(await read(id));
   if(url.pathname.endsWith('/save_student_preferences'))return send(await save(id,body));
   if(url.pathname.endsWith('/pedagogy_action'))return send(await action(db,id,body.p_op,body.p_body));
   if(url.pathname.endsWith('/pedagogy_catalog'))return send((await db.query('select public.pedagogy_catalog() value')).rows[0].value);
   if(url.pathname.includes('learner_backups'))return send(backups.has(id)?[backups.get(id)]:[]);
   if(url.pathname.includes('save_learner_backup')){
    const row={snapshot:body.p_snapshot,revision:body.p_revision+1,updated_at:new Date().toISOString()};
    backups.set(id,row);return send([row]);
   }
   return route.fulfill({status:503,json:{}});
  });
  const open=async(id=null,hash='')=>{
   if(id)await page.evaluate(id=>localStorage.setItem('missao-escola-supabase-session',JSON.stringify({access_token:'fixture-'+id,user:{id},refresh_token:'fixture',expires_at:Date.now()/1000+3600})),id);
   await page.goto(origin+'/#'+hash);await page.reload();
   await page.locator('#app-splash').waitFor({state:'detached'});
  };
  const pref=page.locator('#journey-preferences'),invite=page.locator('#journey-invite'),plan=page.locator('#journey-plan');
  const go=pageName=>page.evaluate(name=>navigate(name),pageName);
  const click=selector=>page.locator(selector).first().click();
  const choose=val=>pref.locator('input[value="'+val+'"]').check();
  const shot=async file=>page.screenshot({path:out+'/'+file+'.png'});
  async function checkIsland(){
   const island=page.locator('#map-art svg').first();
   await island.waitFor();
   const box=await island.boundingBox();
   assert.ok(box.height>0&&box.y>=0&&box.y<page.viewportSize().height);
   assert.ok(box.y+box.height<=(await plan.boundingBox()).y);
  }
  const fits=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  try{
   await open();
   await invite.waitFor();await click('#journey-invite [data-journey=skip]');
   await open();await invite.waitFor({state:'hidden'});
   await go('jornada');await checkIsland();
   await click('#journey-plan [data-journey=grade]');
   await page.selectOption('#quick-grade','7');await page.click('#grade-save');await plan.locator('.jp-topic').first().waitFor();
   await open(ids.student);
   await click('#journey-invite [data-journey=edit]');
   await choose('5');await choose('portugues');await choose('matematica');
   await pref.locator('select').selectOption('3');await shot('ritmo');
   await click('[data-journey=next]');
   await choose('work');await choose('internet');await choose('recover');await choose('opportunities');await choose('simple');
   await pref.locator('[name=tutor]').check();await shot('escolhas');
   await pref.locator('[type=submit]').click();
   await plan.locator('.jp-topic').first().waitFor();
   await fits();await plan.screenshot({path:out+'/plano.png'});
   await page.locator('[data-star="2"]').click();
   await page.locator('#home-journey-details').screenshot({path:out+'/detalhes.png'});
   await page.locator('[data-star="0"]').click();
   assert.match(await plan.innerText(),/15 min por semana/);
   assert.equal((await read(ids.student))[0].tutor,true);
   assert.equal(await page.locator('body.journey-light').count(),1);
   const download=page.waitForEvent('download');await click('.jp-download');
   assert.match(fs.readFileSync(await (await download).path(),'utf8'),/\n/);
   await click('[data-journey=help]');
   await page.locator('#page-apoio.active').waitFor();
   await go('jornada');await click('#journey-plan [data-go=oportunidades]');
   await page.locator('#page-oportunidades.active').waitFor();
   await go('inicio');await click('#home-study-button');
   await page.waitForFunction(()=>learner.plan?.started);
   assert.equal(await page.evaluate(()=>learner.plan.subject),'matematica');
   await click('#complete-summary');
   await go('jornada');await plan.getByText('Continuar prática →').waitFor();
   await click('[data-journey=start]');
   await click('[data-answer-index="'+await page.evaluate(()=>state.currentQuestion.correct)+'"]');
   await page.waitForFunction(()=>learner.plan.finished);
   await go('jornada');await plan.getByText(/1 estudo concluído nesta semana/).waitFor();
   if(!backups.get(ids.student)?.snapshot.learner.plan?.finished)await page.waitForResponse(r=>r.url().includes('save_learner_backup')&&r.request().postDataJSON().p_snapshot.learner.plan?.finished);
   await page.setViewportSize({width:320,height:740});await fits();
   await page.evaluate(()=>document.documentElement.dataset.theme='dark');
   await go('inicio');await click('#page-inicio [data-go=jornada]');await checkIsland();await shot('celular');
   await page.setViewportSize({width:1440,height:1050});await checkIsland();await shot('ilha');
   await page.setViewportSize({width:320,height:740});
   await click('#journey-plan [data-journey=edit]');await choose('10');await fits();await click('[data-journey=next]');
   await pref.locator('[name=needs][value=""]').check();await fits();await pref.locator('[type=submit]').click();
   await plan.getByText(/30 min por semana/).waitFor();
   assert.equal(await page.locator('body.journey-light').count(),0);
   await page.waitForFunction(()=>document.querySelector('#account-sync-status')?.dataset.state==='synced');
   assert.ok(backups.get(ids.student).snapshot.learner.plan.finished);
   await open(ids.other);await invite.waitFor();
   await click('#journey-invite [data-journey=edit]');
   assert.equal(await pref.locator('input:checked').count(),0);
   await open(ids.student,'jornada');await page.waitForFunction(()=>learner.plan?.finished);await plan.getByText(/30 min por semana/).waitFor();
   await click('#journey-plan [data-journey=edit]');
   page.once('dialog',d=>d.accept());await click('[data-journey=reset]');
   await pref.waitFor({state:'hidden'});
   assert.deepEqual((await read(ids.student))[0].subjects,[]);
   assert.equal(await page.evaluate(()=>learner.plan.finished),true);
   assert.deepEqual(errors,[]);
   console.log('Jornada, isolamento, edição, recursos, retomada e conclusão OK');
  }catch(e){await shot('error');throw e;}finally{await page.close();await db.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
