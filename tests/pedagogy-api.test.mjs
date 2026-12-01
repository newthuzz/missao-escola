import {test} from 'node:test';import assert from 'node:assert/strict';import {passwordRecoveryRedirect,readAuthCallback,readPasswordRecovery} from '../auth-callback.mjs';import {teacherSignupBody,teacherActivationBody,pedagogyCall,subscribePedagogy} from '../pedagogy-api.mjs';
test('Auth callback validates shape and never uses URL or metadata roles',()=>{
 assert.equal(readAuthCallback('https://example.test/#inicio'),null);const result=readAuthCallback('https://example.test/#access_token=fixture&refresh_token=refresh&expires_in=3600&type=signup&role=admin');assert.equal(result.session.user,null);assert.equal(result.session.role,undefined);assert.ok(result.session.expires_at>Date.now()/1000);assert.ok(readAuthCallback('https://example.test/#access_token=fixture').error);assert.ok(!readAuthCallback('https://example.test/#error_description=%3Cscript%3E').error.includes('<script>'));
});
test('Recovery callbacks use the dedicated page without creating an account session',()=>{
 const legacy='https://example.test/#social?access_token=fixture&refresh_token=refresh&type=recovery';
 const redirect=passwordRecoveryRedirect(legacy);
 assert.equal(redirect.href,'https://example.test/redefinir-senha/#type=recovery&access_token=fixture');
 assert.deepEqual(readPasswordRecovery(redirect.href),{accessToken:'fixture'});
 assert.equal(readAuthCallback(legacy),null);
 assert.equal(passwordRecoveryRedirect('https://example.test/#access_token=fixture&type=signup'),null);
 assert.equal(readPasswordRecovery('https://example.test/redefinir-senha/#access_token=fixture&type=signup'),null);
 assert.equal(readPasswordRecovery('https://example.test/redefinir-senha/#error_code=otp_expired&type=recovery'),null);
 const queryCallback=passwordRecoveryRedirect('https://example.test/?type=recovery&token_hash=fixture');
 assert.equal(queryCallback.search,'');
 assert.deepEqual(readPasswordRecovery(queryCallback.href),{tokenHash:'fixture'});
});
test('teacher signup sends passwords only to Auth and requests only pending application data',()=>{
 const f=new FormData();for(const [key,value]of Object.entries({email:'prof@example.test',password:'fixture-password',password_confirm:'fixture-password',full_name:'Professora',school_id:'school',role:'admin',status:'approved'}))f.set(key,value);f.append('class_ids','class');f.append('subject_ids','subject');const body=teacherSignupBody(f);assert.equal(body.password,'fixture-password');assert.equal(body.data.pedagogical_application.role,undefined);assert.equal(body.data.pedagogical_application.status,undefined);assert.equal(body.data.pedagogical_application.password,undefined);f.set('password_confirm','other');assert.throws(()=>teacherSignupBody(f),/iguais/);
});
test('RPC uses user bearer and no caller identity or privileged key; errors stay actionable',async()=>{
 const previous=globalThis.fetch;try{let sent;globalThis.fetch=async(url,options)=>{sent={url,options};return Response.json({role:'student'});};assert.equal((await pedagogyCall(async()=>'fixture-token','context')).role,'student');assert.equal(sent.options.headers.Authorization,'Bearer fixture-token');assert.deepEqual(JSON.parse(sent.options.body),{p_op:'context',p_body:{}});globalThis.fetch=async()=>Response.json({code:'PGRST202',message:'missing schema'},{status:404});await assert.rejects(()=>pedagogyCall(async()=>'fixture','context'),/ainda não foi ativado/);globalThis.fetch=async()=>{throw new TypeError('Failed to fetch')};await assert.rejects(()=>pedagogyCall(async()=>'fixture','message'),/tente novamente/);}finally{globalThis.fetch=previous;}
});
test('Realtime filters only own notifications, refreshes through server and cleans up fallback timers',async()=>{
 const sockets=[];let owner='owner',changes=0,statuses=[];
 class FakeSocket{constructor(url){this.url=url;this.readyState=1;this.sent=[];sockets.push(this);}send(s){this.sent.push(JSON.parse(s));}close(){this.readyState=3;this.onclose?.();}}
 const stop=subscribePedagogy({getToken:async()=>'fixture-token',getUser:()=>owner,onChange:()=>changes++,onStatus:s=>statuses.push(s),WebSocketClass:FakeSocket});await new Promise(r=>setTimeout(r,0));const ws=sockets[0];ws.onopen();assert.equal(ws.sent[0].payload.config.postgres_changes[0].filter,'user_id=eq.owner');assert.equal(ws.sent[0].payload.access_token,'fixture-token');ws.onmessage({data:JSON.stringify({event:'postgres_changes'})});assert.equal(changes,1);owner='another';ws.onmessage({data:JSON.stringify({event:'postgres_changes'})});assert.equal(changes,1);ws.onclose();assert.ok(statuses.includes('polling'));stop();assert.equal(ws.readyState,3);
});

test('activation uses only personal Auth credentials and no client role or invitation authority',()=>{const f=new FormData();for(const [k,v]of Object.entries({email:'prof@example.test',password:'fixture-password',password_confirm:'fixture-password',role:'admin',status:'approved',school_id:'forged'}))f.set(k,v);assert.deepEqual(teacherActivationBody(f),{email:'prof@example.test',password:'fixture-password'});f.set('password_confirm','different');assert.throws(()=>teacherActivationBody(f),/iguais/);});
