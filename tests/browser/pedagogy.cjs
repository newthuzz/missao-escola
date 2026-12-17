const {chromium}=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {createPedagogyDB,seedPedagogyDB,seedPedagogy,action,uuid}=await import('../pedagogy-db.test.mjs');const db=await createPedagogyDB(),ids=await seedPedagogy(db),out=path.resolve('work/pedagogy-captures');fs.mkdirSync(out,{recursive:true});
 let queue=Promise.resolve(),signupEmail=null,recoveryRedirects=[],recoveryLimited=false,recoveryVerifications=0,passwordUpdated=false,dropMessageOnce=false,apiCalls=0,studentRequests=0;
 const serial=fn=>{const next=queue.then(fn);queue=next.catch(()=>{});return next;};
 const root=path.resolve('dist'),server=http.createServer((req,res)=>{try{const pathname=req.url.split('?')[0];const file=path.join(root,pathname.endsWith('/')?pathname+'index.html':pathname);res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp'})[path.extname(file)]||'text/html');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});const origin='http://127.0.0.1:'+server.address().port,errors=[];
  async function context(user=null){const c=await browser.newContext({viewport:{width:1440,height:1100},reducedMotion:'reduce',locale:'pt-BR'});await c.addInitScript(user=>{if(user)localStorage.setItem('missao-escola-supabase-session',JSON.stringify({access_token:'fixture-'+user,refresh_token:'refresh-'+user,expires_at:Date.now()/1000+3600,user:{id:user,email:'fixture@example.test'}}));window.WebSocket=class{constructor(){this.readyState=0;setTimeout(()=>this.onclose?.(),20);}close(){this.readyState=3;}send(){}};},user);
   await c.route('**/*.supabase.co/**',async route=>{const req=route.request(),url=new URL(req.url()),body=req.postData()?req.postDataJSON():{},authorization=req.headers().authorization||'',user=authorization.replace('Bearer fixture-','');apiCalls++;
    try{
     if(url.pathname==='/auth/v1/signup'){signupEmail=body.email;await serial(()=>db.query('insert into auth.users(id,email,raw_user_meta_data)values($1,$2,$3)',[uuid(40),body.email,JSON.stringify(body.data||{})]));return route.fulfill({json:{user:{id:uuid(40),email:body.email}}});}
     if(url.pathname==='/auth/v1/recover'){
      recoveryRedirects.push(url.searchParams.get('redirect_to'));
      if(recoveryLimited)return route.fulfill({status:429,json:{error_code:'over_email_send_rate_limit',msg:'email rate limit exceeded'}});
      return route.fulfill({json:{}});
     }
     if(url.pathname==='/auth/v1/verify'&&body.type==='recovery'){
      recoveryVerifications++;
      if(body.token_hash!=='fixture-hash'||recoveryVerifications>1)return route.fulfill({status:403,json:{error_code:'otp_expired'}});
      return route.fulfill({json:{access_token:'fixture-'+uuid(40),user:{id:uuid(40),email:'new-teacher@example.test'}}});
     }
     if(url.pathname==='/auth/v1/token'){const rows=await serial(()=>db.query('select id,email,email_confirmed_at from auth.users where email=$1',[body.email]));if(!rows.rows[0]?.email_confirmed_at)return route.fulfill({status:400,json:{message:'Confirme seu e-mail antes de entrar.'}});const u=rows.rows[0];return route.fulfill({json:{access_token:'fixture-'+u.id,refresh_token:'refresh-'+u.id,expires_in:3600,user:u}});}
     if(url.pathname==='/auth/v1/user'){if(req.method()==='PUT')passwordUpdated=body.password==='nova-senha-fixture';const row=await serial(()=>db.query('select id,email from auth.users where id=$1',[user]));return route.fulfill({status:row.rows[0]?200:401,json:row.rows[0]||{message:'Sessão inválida'}});}
     if(url.pathname==='/auth/v1/logout')return route.fulfill({status:204});
     if(url.pathname==='/rest/v1/rpc/pedagogy_catalog')return route.fulfill({json:(await serial(()=>db.query('select public.pedagogy_catalog() value'))).rows[0].value});
     if(url.pathname==='/rest/v1/rpc/pedagogy_action'){if(user===ids.student&&body.p_op==='requests')studentRequests++;const result=await serial(()=>action(db,user,body.p_op,body.p_body));if(dropMessageOnce&&body.p_op==='message'){dropMessageOnce=false;return route.abort('failed');}return route.fulfill({json:result});}
     if(url.pathname.includes('learner_backups'))return route.fulfill({json:[]});if(url.pathname.includes('save_learner_backup'))return route.fulfill({json:[{revision:1,snapshot:body.p_snapshot,updated_at:new Date().toISOString()}]});
     return route.fulfill({status:503,json:{error:'Serviço fora do escopo deste teste local.'}});
    }catch(e){return route.fulfill({status:e.code==='42501'?403:400,json:{code:e.code||'P0001',message:e.message}});}
   });return c;
  }
  const a=await (await context(ids.admin)).newPage(),s=await (await context(ids.student)).newPage(),t=await (await context()).newPage();for(const p of [a,s,t])p.on('pageerror',e=>errors.push(e.message));const ready=async p=>p.locator('#app-splash').waitFor({state:'detached'});
  await a.goto(origin);await ready(a);await a.waitForFunction(()=>state.page==='administracao');await a.locator('[data-peda-view="applications"]').click();
  await t.goto(origin+'/#social');await ready(t);await t.getByRole('button',{name:'Entrar como professor',exact:true}).first().click();await t.locator('[data-teacher-form]').click();await t.locator('[data-teacher-fields]').waitFor();await t.locator('#account-form [name=email]').fill('new-teacher@example.test');await t.locator('#account-form [name=password]').fill('senha-fixture-10');await t.locator('#account-form [name=password_confirm]').fill('senha-fixture-10');await t.locator('#account-form [name=full_name]').fill('Professora da fixture');await t.locator('#account-form [name=school_id]').selectOption(ids.school);await t.locator('#account-form [name=class_ids]').check();await t.locator('#account-form [name=subject_ids]').check();await t.locator('#account-form [value=teacher-signup]').click();await t.getByText(/Confira seu e-mail para confirmar a conta/).waitFor();assert.equal(signupEmail,'new-teacher@example.test');assert.equal((await serial(()=>db.query('select status from public.edu_teacher_applications where user_id=$1',[uuid(40)]))).rows[0].status,'pending');
  await a.locator('[data-peda-view="overview"]').click();await a.locator('[data-peda-view="applications"]').click();await a.locator('[data-peda-form="approve"] [name=confirmed]').check();await a.getByRole('button',{name:'Aprovar acesso',exact:true}).click();await a.getByText(/Confirme o vínculo institucional e o e-mail/).waitFor();
  await serial(()=>db.query('update auth.users set email_confirmed_at=now() where id=$1',[uuid(40)]));await t.goto(origin+'/#access_token=fixture-'+uuid(40)+'&refresh_token=refresh-fixture&expires_in=3600&type=signup');await ready(t);await t.waitForFunction(()=>state.page==='professor-pendente');assert.ok(!t.url().includes('access_token'));await t.getByText('Aguardando análise',{exact:true}).waitFor();await t.screenshot({path:out+'/pending.png'});
  await a.getByRole('button',{name:'Aprovar acesso',exact:true}).click();await a.getByText(/Acesso aprovado com os vínculos/).waitFor();await t.getByRole('button',{name:'Atualizar status',exact:true}).click();await t.waitForFunction(()=>state.page==='professor');await t.getByRole('heading',{name:'Painel do professor',exact:true}).waitFor();assert.ok(await t.locator('.mobile-nav').isHidden());
  await s.goto(origin+'/#apoio');await ready(s);await s.locator('[data-peda-form="request"]').waitFor();await s.locator('[data-peda-form="request"] [name=display_name]').fill('Aluno da fixture');await s.locator('[data-peda-form="request"] [name=title]').fill('Como começar esta atividade?');await s.locator('[data-peda-form="request"] [name=description]').fill('Tentei separar os números, mas preciso de orientação sobre o próximo passo.');await s.getByRole('button',{name:'Enviar pedido de ajuda',exact:true}).click();await s.getByRole('heading',{name:'Como começar esta atividade?',exact:true}).waitFor();
  await s.evaluate(()=>navigate('jornada'));
  await s.locator('[data-star="4"]').click();
  await s.locator('#home-journey-details .home-metrics').waitFor();
  await s.locator('#home-help-progress').getByText(/1 pedido registrado/).waitFor();
  assert.doesNotMatch(await s.locator('#home-help-progress').innerText(),/Como começar esta atividade/);
  const fetched=studentRequests;
  await s.evaluate(()=>navigate('apoio',true,{supportView:'requests'}));
  await s.getByRole('heading',{name:'Meus pedidos',exact:true}).waitFor();
  assert.equal(studentRequests,fetched);
  await s.getByRole('button',{name:'Abrir atendimento',exact:true}).click();
  await s.getByRole('heading',{name:'Como começar esta atividade?',exact:true}).waitFor();
  await t.locator('[data-peda-view="requests"]').click();await t.getByRole('button',{name:'Abrir atendimento',exact:true}).click();await t.getByRole('button',{name:'Assumir atendimento',exact:true}).click();await t.locator('[data-peda-form="message"] [name=body]').waitFor();await t.locator('[data-peda-form="message"] [name=body]').fill('Vamos começar identificando os dados e escrevendo a primeira operação.');await t.getByRole('button',{name:'Enviar mensagem',exact:true}).click();await t.getByText('Vamos começar identificando os dados e escrevendo a primeira operação.',{exact:true}).waitFor();
  await s.getByText('Vamos começar identificando os dados e escrevendo a primeira operação.',{exact:true}).waitFor({timeout:35000});dropMessageOnce=true;await s.locator('[data-peda-form="message"] [name=body]').fill('Agora entendi o começo. Posso tentar resolver os próximos termos?');await s.getByRole('button',{name:'Enviar mensagem',exact:true}).click();await s.getByText(/Não foi possível confirmar esta atualização/).waitFor();assert.equal(await s.locator('[data-peda-form="message"] [name=body]').inputValue(),'Agora entendi o começo. Posso tentar resolver os próximos termos?');await s.getByRole('button',{name:'Enviar mensagem',exact:true}).click();await s.getByText('Agora entendi o começo. Posso tentar resolver os próximos termos?',{exact:true}).waitFor();assert.equal((await serial(()=>db.query("select count(*)::int n from public.edu_support_messages where body like 'Agora entendi%'"))).rows[0].n,1);
  await t.getByRole('button',{name:'Atualizar conversa',exact:true}).click();await t.getByText('Agora entendi o começo. Posso tentar resolver os próximos termos?',{exact:true}).waitFor();await t.getByRole('button',{name:'Concluir atendimento',exact:true}).click();await t.getByText('Atendimento concluído. O histórico permanece disponível.',{exact:true}).waitFor();await s.getByRole('button',{name:'Atualizar conversa',exact:true}).click();await s.getByText('Atendimento concluído. O histórico permanece disponível.',{exact:true}).waitFor();await s.reload();await ready(s);await s.getByRole('button',{name:'Meus pedidos',exact:true}).click();await s.getByRole('button',{name:'Abrir atendimento',exact:true}).click();await s.locator('.peda-message').nth(2).waitFor();assert.equal(await s.locator('.peda-message').count(),3);
  for(const p of [a,t,s])for(const width of [360,768,1440])for(const theme of ['light','dark']){await p.setViewportSize({width,height:1000});await p.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'portal overflow '+width);await p.screenshot({path:out+`/${p===a?'admin':p===t?'teacher':'student'}-${width}-${theme}.png`});}
  await s.setViewportSize({width:360,height:900});await s.evaluate(()=>document.documentElement.style.fontSize='200%');assert.ok(await s.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await s.evaluate(()=>document.documentElement.style.fontSize='');await s.locator('[data-peda-action="notifications"]').first().click();await s.getByRole('heading',{name:'Notificações',exact:true}).waitFor();assert.ok(await s.getByText('Nova mensagem no atendimento',{exact:true}).count()>0);

  // Real admin UI backed by the local database; these names never reach production.
  await a.locator('[data-peda-view="settings"]').click();await a.locator('[data-peda-form="configure"]').filter({has:a.locator('[value="class"]')}).locator('[name="name"]').fill('Turma de validação local');await a.getByRole('button',{name:'Adicionar turma',exact:true}).click();await a.getByText('Configuração salva.',{exact:true}).waitFor();
  await a.locator('[data-peda-form="configure"]').filter({has:a.locator('[value="subject"]')}).locator('[name="name"]').fill('Disciplina de validação local');await a.getByRole('button',{name:'Adicionar disciplina',exact:true}).click();await a.getByText('Configuração salva.',{exact:true}).waitFor();
  const enrollment=a.locator('[data-peda-form="enroll"]');await enrollment.locator('[name="email"]').fill('other@example.test');await enrollment.locator('[name="class_id"]').selectOption(ids.class);await a.getByRole('button',{name:'Vincular aluno',exact:true}).click();await a.getByText('Vínculo institucional confirmado.',{exact:true}).waitFor();assert.equal((await serial(()=>db.query('select active from public.edu_memberships where student_id=$1 and class_id=$2',[ids.other,ids.class]))).rows[0].active,true);
  a.on('dialog',d=>d.accept());await a.locator('[data-peda-action="unenroll"][data-email="other@example.test"]').click();await a.getByText('Inativo',{exact:false}).waitFor();
  await a.locator('[data-peda-view="teachers"]').click();await a.getByRole('button',{name:'Editar atribuições',exact:true}).click();const dialog=a.locator('.peda-dialog');await dialog.getByRole('heading',{name:/Atribuições de/}).waitFor();await a.keyboard.press('Tab');assert.ok(await dialog.evaluate(d=>d.contains(document.activeElement)));await dialog.getByRole('button',{name:'Salvar atribuições',exact:true}).click();await a.getByText('Atribuições atualizadas.',{exact:true}).waitFor();await a.getByRole('button',{name:'Suspender acesso',exact:true}).click();await a.getByRole('button',{name:'Reativar acesso',exact:true}).waitFor();assert.equal((await serial(()=>action(db,uuid(40),'context'))).role,'student');await a.getByRole('button',{name:'Reativar acesso',exact:true}).click();await a.getByRole('button',{name:'Suspender acesso',exact:true}).waitFor();assert.equal((await serial(()=>action(db,uuid(40),'context'))).role,'teacher');
  // Recovery flow is an Auth fixture; no email is sent by this test.
  const recovery=await (await context()).newPage();
  recovery.on('pageerror',e=>errors.push(e.message));
  await recovery.goto(origin+'/#social');await ready(recovery);
  await recovery.locator('#account-form [name=email]').fill('new-teacher@example.test');
  recoveryLimited=true;
  await recovery.getByRole('button',{name:'Esqueci minha senha',exact:true}).click();
  await recovery.getByText(/Nenhum novo link foi enviado/).waitFor();
  assert.equal(await recovery.locator('#account-form [name=email]').inputValue(),'new-teacher@example.test');
  recoveryLimited=false;
  await recovery.getByRole('button',{name:'Esqueci minha senha',exact:true}).click();
  await recovery.getByText(/você receberá um link de recuperação/).waitFor();
  const recoveryPage=origin+'/redefinir-senha/';
  assert.deepEqual(recoveryRedirects,[recoveryPage,recoveryPage]);
  await recovery.setViewportSize({width:320,height:700});
  await recovery.goto(origin+'/#access_token=fixture-'+uuid(40)+'&refresh_token=refresh-fixture&expires_in=3600&type=recovery');
  await recovery.getByRole('heading',{name:'Redefinir senha',exact:true}).waitFor();
  await recovery.getByText('Escolha uma nova senha para new-teacher@example.test.').waitFor();
  assert.equal(recovery.url(),recoveryPage);
  assert.equal(await recovery.evaluate(()=>localStorage.getItem('missao-escola-supabase-session')),null);
  await recovery.evaluate(()=>{document.documentElement.style.fontSize='200%';});
  assert.ok(await recovery.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await recovery.evaluate(()=>{document.documentElement.style.fontSize='';});
  await recovery.locator('#new-password').fill('nova-senha-fixture');
  await recovery.locator('#confirm-password').fill('senha-diferente');
  await recovery.getByRole('button',{name:'Salvar nova senha',exact:true}).click();
  await recovery.getByText('As senhas precisam ser iguais.').waitFor();
  assert.equal(passwordUpdated,false);
  await recovery.locator('#confirm-password').fill('nova-senha-fixture');
  await recovery.getByRole('button',{name:'Salvar nova senha',exact:true}).click();
  await recovery.getByText('Senha atualizada. Use sua nova senha para entrar.').waitFor();
  assert.equal(passwordUpdated,true);
  await recovery.getByRole('link',{name:'Ir para Minha conta',exact:true}).click();
  await ready(recovery);
  await recovery.locator('#account-form').waitFor();
  await recovery.goto(origin+'/#error_code=otp_expired');
  await recovery.getByText(/Este link expirou ou já foi usado/).waitFor();
  await recovery.getByRole('button',{name:'Esqueci minha senha',exact:true}).click();
  await recovery.getByLabel('E-mail da conta').waitFor();
  await recovery.goto(recoveryPage+'#error_code=otp_expired');
  await recovery.getByText(/Este link expirou/).waitFor();
  assert.equal(recovery.url(),recoveryPage);
  await recovery.getByLabel('E-mail da conta').fill('new-teacher@example.test');
  recoveryLimited=true;
  await recovery.getByRole('button',{name:'Enviar novo link',exact:true}).click();
  await recovery.getByText(/Nenhum novo link foi enviado/).waitFor();
  assert.equal(await recovery.getByLabel('E-mail da conta').inputValue(),'new-teacher@example.test');
  recoveryLimited=false;
  await recovery.getByRole('button',{name:'Enviar novo link',exact:true}).click();
  await recovery.getByText(/você receberá um novo link de recuperação/).waitFor();
  assert.deepEqual(recoveryRedirects,Array(4).fill(recoveryPage));
  const emailedLink=recoveryPage+'#type=recovery&token_hash=fixture-hash';
  const scanner=await recovery.context().newPage();
  await scanner.goto(emailedLink);
  await scanner.getByLabel('Nova senha',{exact:true}).waitFor();
  assert.equal(recoveryVerifications,0);
  await scanner.close();
  await recovery.goto(emailedLink);
  await recovery.getByLabel('Nova senha',{exact:true}).waitFor();
  assert.equal(recoveryVerifications,0);
  assert.equal(recovery.url(),recoveryPage);
  await recovery.locator('#new-password').fill('nova-senha-fixture');
  await recovery.locator('#confirm-password').fill('nova-senha-fixture');
  await recovery.getByRole('button',{name:'Salvar nova senha',exact:true}).click();
  await recovery.getByText('Senha atualizada. Use sua nova senha para entrar.').waitFor();
  assert.equal(recoveryVerifications,1);
  await recovery.goto(emailedLink);
  await recovery.locator('#new-password').fill('nova-senha-fixture');
  await recovery.locator('#confirm-password').fill('nova-senha-fixture');
  await recovery.getByRole('button',{name:'Salvar nova senha',exact:true}).click();
  await recovery.getByText(/Este link expirou/).waitFor();
  await recovery.getByRole('button',{name:'Enviar novo link',exact:true}).waitFor();

  await t.evaluate(()=>navigate('professor'));
  await t.locator('#page-professor [data-peda-action="logout"]').click();
  const login=t.locator('#account-form [value="login"]');
  await login.waitFor({timeout:5000});
  assert.equal(await t.locator('[data-teacher-fields], [data-teacher-activation-fields]').count(),0);
  await t.locator('#account-form [name=email]').fill('new-teacher@example.test');
  await t.locator('#account-form [name=password]').fill('nova-senha-fixture');
  await login.click();
  await t.waitForFunction(()=>state.page==='professor');

  const unavailable=await context();await unavailable.route('**/rest/v1/rpc/pedagogy_catalog',r=>r.fulfill({status:404,json:{code:'PGRST202'}}));const missing=await unavailable.newPage();missing.on('pageerror',e=>errors.push(e.message));await missing.goto(origin+'/#social');await ready(missing);await missing.getByRole('button',{name:'Entrar como professor',exact:true}).first().click();await missing.locator('[data-teacher-form]').click();await missing.locator('#page-social .peda-notice').getByText(/apoio pedagógico ainda não foi ativado/).waitFor();assert.ok(await missing.locator('#account-form').isVisible());
  // The continuity feature uses the same authenticated RPC and scoped requests.
  await s.evaluate(()=>navigate('apoio'));
  await s.getByRole('button',{name:'Novo pedido',exact:true}).click();
  const supportForm=s.locator('[data-peda-form="request"]');
  await supportForm.locator('[name=display_name]').fill('Estudante da fixture');
  await supportForm.locator('[name=title]').fill('Organizar o estudo na semana');
  await supportForm.locator('[name=description]').fill('Quero combinar dois momentos curtos para recuperar conteúdos.');
  await supportForm.locator('[name=subject_id]').selectOption(ids.subject);
  await supportForm.locator('[name=signal]').selectOption('work');
  await s.getByRole('button',{name:'Enviar pedido de ajuda',exact:true}).click();
  await s.getByRole('heading',{name:'Organizar o estudo na semana',exact:true}).waitFor();
  await t.locator('[data-peda-view="continuity"]').click();
  await t.getByRole('heading',{name:'Central de Permanência Escolar',exact:true}).waitFor();
  await t.locator('[data-continuity-filter] [name=signal]').selectOption('work');
  await t.getByRole('button',{name:'Aplicar filtros',exact:true}).click();
  const row=t.locator('[data-continuity-results] .peda-row').filter({hasText:'Organizar o estudo na semana'});
  await row.getByRole('button',{name:'Abrir acompanhamento',exact:true}).click();
  await t.getByRole('button',{name:'Assumir atendimento',exact:true}).click();
  await t.locator('[data-peda-form="message"]').waitFor();
  const plan=t.locator('[data-continuity-plan]');
  const planPanel=t.locator('.peda-view > .continuity-panel');
  if(!(await planPanel.evaluate(e=>e.open)))await planPanel.locator(':scope > summary').click();
  await plan.locator('[name=reason]').fill('Solicitação voluntária de apoio');
  await plan.locator('[name=objective]').fill('Recuperar exercícios de frações');
  await plan.locator('[name=actions]').fill('Resolver duas atividades com a professora.');
  await plan.locator('[name=resources]').fill('https://example.test/fracao');
  await plan.locator('[name=review_on]').fill('2027-01-12');
  await plan.getByRole('button',{name:'Criar plano de apoio'}).click();
  await t.getByText(/Plano salvo/).waitFor();
  await s.evaluate(()=>navigate('apoio'));
  const studentSupport=s.locator('#page-apoio .peda-student-tabs').locator('..');
  await studentSupport.getByRole('button',{name:/Notificações/}).click();
  const notice=studentSupport.locator('.peda-row').filter({hasText:'Recurso de recuperação disponível'});
  await notice.getByRole('button',{name:'Abrir',exact:true}).click();
  await studentSupport.getByText('Recuperar exercícios de frações',{exact:true}).first().waitFor();
  assert.equal(await studentSupport.getByText('Solicitação voluntária de apoio',{exact:true}).count(),0);
  await t.getByText('Revisar o plano',{exact:true}).click();
  await plan.locator('[name=status]').selectOption('completed');
  await plan.locator('[name=outcome]').fill('Objetivo alcançado com as atividades combinadas.');
  await plan.getByRole('button',{name:'Salvar revisão'}).click();
  await t.getByText('Objetivo alcançado com as atividades combinadas.',{exact:true}).first().waitFor();
  await a.locator('[data-peda-view="continuity"]').click();
  await a.getByText('Estudantes vinculados',{exact:true}).waitFor();
  await a.getByText('Auditoria institucional',{exact:true}).click();
  await a.locator('[data-continuity-audit-list]').getByText('Plano de apoio revisado',{exact:true}).first().waitFor();
  assert.equal(await a.locator('[data-continuity-audit-list]').getByText('Solicitação voluntária de apoio',{exact:true}).count(),0);
  const demo=await (await context()).newPage();
  demo.on('pageerror',e=>errors.push(e.message));
  await demo.setViewportSize({width:320,height:800});
  await demo.goto(origin+'/#apoio');await ready(demo);
  let demoRequests=0;
  demo.on('request',request=>{if(request.url().includes('.supabase.co'))demoRequests++;});
  await (await demo.context().newCDPSession(demo)).send('Emulation.setCPUThrottlingRate',{rate:4});
  await demo.getByRole('button',{name:'Demonstração',exact:true}).click();
  await demo.getByRole('button',{name:'Enviar pedido de ajuda',exact:true}).click();
  await demo.getByRole('button',{name:'Assumir como professora',exact:true}).click();
  await demo.getByRole('button',{name:'Criar plano de apoio'}).click();
  await demo.getByText('Plano salvo na demonstração.').waitFor();
  await demo.getByRole('button',{name:'Ver como estudante',exact:true}).click();
  await demo.getByText('Retomar a revisão de frações',{exact:true}).first().waitFor();
  assert.equal(demoRequests,0);
  assert.equal(await demo.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await demo.close();
  console.log('PASS Central: aluno, professor, filtros, criação e conclusão do plano, notificação privada e demonstração em 320px.');
  assert.deepEqual(errors,[]);console.log('PASS pedagogy browser: signup/pending email, confirmation callback, admin gate/approval, teacher activation, student request, assigned conversation, failed-ack retry without duplicate, conclusion/history/notifications, polling fallback, class/subject/enrollment/assignment/suspension administration, recovery/logout, 3 widths × 2 themes and 200% text; local SQL and Auth fixtures only. Calls:',apiCalls);
 }finally{await browser?.close();await new Promise(r=>server.close(r));await db.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
