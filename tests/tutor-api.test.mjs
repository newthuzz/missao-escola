import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handleEdgeRequest as onRequest} from '../server/tutor-edge.mjs';
import {questions} from '../server/tutor-core.mjs';
const USER='00000000-0000-4000-8000-000000000001',OTHER='00000000-0000-4000-8000-000000000002',CID='00000000-0000-4000-8000-000000000010',RID='00000000-0000-4000-8000-000000000020';
const q=questions.get('study-v2-m-fracoes-7');
const request=body=>new Request('https://school.example/api/tutor',{method:'POST',headers:{Authorization:'Bearer test-token',Origin:'https://school.example','Content-Type':'application/json'},body:JSON.stringify(body)});
async function harness(run,options={}) {
 const original=globalThis.fetch,calls=[],inputs=[],tasks=[];
 globalThis.fetch=async(url,init)=>{
  if(url.includes('/auth/v1/user'))return Response.json(options.badAuth?{}:{id:USER,email:'private@example.test'},{status:options.badAuth?401:200});
  if(url.includes('/student_preferences')){
   assert.match(url,/select=styles&tutor=eq.true/);assert.equal(init.headers.Authorization,'Bearer test-token');
   return Response.json(options.formats?[{styles:options.formats}]:[]);
  }
  if(url.includes('/learner_backups'))return Response.json([{snapshot:{learner:{profile:{grade:options.grade||7,name:'PRIVATE NAME'},...(options.diagnostic?{diagnostic:{questionIds:[q.id],finished:false}}:{})},progress:{events:[]}}}]);
  if(url==='https://api.groq.com/openai/v1/chat/completions'){
   const body=JSON.parse(init.body);inputs.push({model:body.model,input:{stream:body.stream,messages:body.messages},body});
   assert.equal(init.headers.Authorization,'Bearer private-groq-test-key');
   if(Array.isArray(body.messages.at(-1).content)){
    assert.match(body.model,/llama-4-scout/);
    if(options.rejectImage)return Response.json({error:'unsupported image'},{status:400});
   }else{
    assert.equal(body.model,'openai/gpt-oss-20b');assert.equal(body.include_reasoning,false);assert.equal(body.reasoning_effort,'low');
   }
   assert.equal(body.max_completion_tokens,body.stream?3000:1400);
   if(options.providerError)return Response.json({error:{message:'secret provider body'}},{status:429});
   if(!body.stream)return Response.json({choices:[{message:{content:'Resumo contextual'},finish_reason:'stop'}]});
   const events=[{choices:[{delta:{reasoning:'PRIVATE REASONING',content:'Explicação com frações: '},finish_reason:null}]},{choices:[{delta:{content:'ação e razão.'},finish_reason:options.groqFinish||'stop'}]}];
   const raw=events.map(e=>'data: '+JSON.stringify(e)+'\r\n\r\n').join('')+(options.groqNoDone?'':'data: [DONE]\r\n\r\n');
   return new Response(new ReadableStream({start(c){const bytes=new TextEncoder().encode(raw);for(let i=0;i<bytes.length;i+=3)c.enqueue(bytes.slice(i,i+3));c.close();}}));
  }
  if(url==='https://api.openai.com/v1/responses'){
   const body=JSON.parse(init.body);inputs.push({model:body.model,input:{stream:body.stream,messages:[{role:'system',content:body.instructions},...body.input]},body});
   assert.equal(body.model,'gpt-5-mini');assert.equal(body.store,false);assert.equal(body.reasoning.effort,'low');assert.equal(body.temperature,undefined);
   if(options.providerError)return Response.json({error:{message:'provider internal secret'}},{status:500});
   if(!body.stream)return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'Resumo contextual'}]}]});
   const events=[{type:'response.output_text.delta',delta:'Explicação com frações: '},{type:'response.output_text.delta',delta:'ação e razão.'},options.incomplete?{type:'response.incomplete',response:{status:'incomplete'}}:{type:'response.completed',response:{status:'completed'}}];
   return new Response(new ReadableStream({start(c){const bytes=new TextEncoder().encode(events.map(e=>'data: '+JSON.stringify(e)+'\n\n').join(''));c.enqueue(bytes.slice(0,60));c.enqueue(bytes.slice(60,68));c.enqueue(bytes.slice(68));c.close();}}),{headers:{'Content-Type':'text/event-stream'}});
  }
  const data=JSON.parse(init.body);calls.push(data);
  assert.equal(data.p_user,USER);
  if(options.rpcError)return Response.json({code:'P0001',message:options.rpcError},{status:400});
  if(data.p_op==='reserve')return Response.json(options.cached?{cached:true,response:'Previously stored model response',conversation_id:CID}:{conversation:{id:CID,summary:'',summary_seq:0},messages:options.history||[],user_seq:99,cached:false});
  if(data.p_op==='state')return Response.json({conversation:null,messages:[],conversations:[]});
  return Response.json({saved:true});
 };
 const env={SUPABASE_SERVICE_ROLE_KEY:'server-secret',TUTOR_ENABLED:'true',OPENAI_API_KEY:'private-test-key',TUTOR_ALLOWED_ORIGINS:'https://school.example',...(options.groq?{TUTOR_PROVIDER:'groq',GROQ_API_KEY:options.noGroqKey?'':'private-groq-test-key'}:{})};
 try{return await run({env,calls,inputs,tasks,handle:body=>onRequest({request:request(body),env,waitUntil:p=>tasks.push(p)})});}
 finally{await Promise.all(tasks);globalThis.fetch=original;}
}
const payload={op:'send',requestId:RID,message:'Pq essa conta deu isso?',answer:'Minha tentativa',context:{exerciseId:q.id,version:q.revision,mode:'study'},userId:OTHER,correct:'forged'};
test('requires auth and same origin before any provider use',async()=>{
 assert.equal((await onRequest({request:new Request('https://school.example/api/tutor',{method:'POST'}),env:{}})).status,401);
 assert.equal((await onRequest({request:new Request('https://school.example/api/tutor',{method:'POST',headers:{Origin:'https://evil.example'}}),env:{}})).status,403);
 await harness(async({handle,inputs})=>{assert.equal((await handle(payload)).status,401);assert.equal(inputs.length,0);},{badAuth:true});
});
test('streams a real provider interface, preserves UTF-8 and stores only completed answers',()=>harness(async({handle,calls,inputs})=>{
 const response=await handle(payload),text=await response.text();
 assert.match(response.headers.get('Content-Type'),/event-stream/);assert.match(text,/event: done/);assert.match(text,/ação e razão/);
 assert.equal(calls[0].p_body.context.exercise.statement,q.question);assert.notEqual(calls[0].p_body.context.exercise.answer,'forged');
 assert.ok(inputs[0].input.messages.some(m=>m.role==='user'&&m.content.includes(payload.message)));
 assert.ok(!JSON.stringify(inputs).includes('PRIVATE NAME'));assert.ok(!JSON.stringify(inputs).includes('private@example.test'));assert.ok(!JSON.stringify(inputs).includes('server-secret'));
 assert.equal(calls.find(c=>c.p_op==='finish').p_body.response,'Explicação com frações: ação e razão.');
}));
test('cached retries do not call the model again',()=>harness(async({handle,inputs})=>{
 const response=await handle(payload);assert.equal((await response.json()).text,'Previously stored model response');assert.equal(inputs.length,0);
},{cached:true}));
test('quota conflicts and stale exercise versions stop before AI generation',async()=>{
 await harness(async({handle,inputs})=>{assert.equal((await handle(payload)).status,429);assert.equal(inputs.length,0);},{rpcError:'LIMIT:Aguarde.'});
 await harness(async({handle,inputs})=>{assert.equal((await handle({...payload,context:{...payload.context,version:'old'}})).status,409);assert.equal(inputs.length,0);});
});
test('provider failures produce an explicit error and never a simulated answer',()=>harness(async({handle,calls})=>{
 const text=await (await handle(payload)).text();assert.match(text,/event: error/);assert.ok(!text.includes('provider internal secret'));assert.ok(!text.includes('event: done'));
 assert.ok(calls.some(c=>c.p_op==='fail'));assert.ok(!calls.some(c=>c.p_op==='finish'));
},{providerError:true}));
test('old memory is summarized by the provider before the final response',()=>harness(async({handle,inputs,calls})=>{
 await (await handle(payload)).text();assert.equal(inputs.length,2);assert.equal(inputs[0].input.stream,false);assert.equal(inputs[1].input.stream,true);
 assert.equal(calls.find(c=>c.p_op==='finish').p_body.summary,'Resumo contextual');
},{history:Array.from({length:24},(_,i)=>({seq:i+1,role:i%2?'assistant':'user',content:'Previous turn '+i}))}));
test('server diagnostic prevents study answer keys in model context',()=>harness(async({handle,inputs})=>{
 await (await handle(payload)).text();const raw=JSON.stringify(inputs[0].input.messages);assert.ok(raw.includes('diagnostic'));assert.ok(!raw.includes('"answer":'));
},{diagnostic:true}));
test('oversized requests are rejected without provider usage',()=>harness(async({handle,inputs})=>{
 assert.equal((await handle({...payload,message:'x'.repeat(15000)})).status,413);assert.equal(inputs.length,0);
}));
test('disconnect cancels reading and cannot persist a partial assistant answer',()=>harness(async({handle,calls,tasks})=>{
 const response=await handle(payload);await response.body.cancel();await Promise.all(tasks);
 assert.ok(!calls.some(c=>c.p_op==='finish'));assert.ok(calls.some(c=>c.p_op==='fail'));
}));

test('incomplete Responses API output is an error, never a completed saved answer',()=>harness(async({handle,calls})=>{
 const text=await(await handle(payload)).text();assert.match(text,/event: error/);assert.ok(!text.includes('event: done'));assert.ok(!calls.some(c=>c.p_op==='finish'));
},{incomplete:true}));
test('CORS accepts configured site and preflight, rejects unknown sites',()=>harness(async({env})=>{
 const response=await onRequest({request:new Request('https://project.supabase.co/functions/v1/quick-endpoint',{method:'OPTIONS',headers:{Origin:'https://school.example'}}),env});
 assert.equal(response.status,204);assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://school.example');
 const denied=await onRequest({request:new Request('https://project.supabase.co/functions/v1/quick-endpoint',{method:'OPTIONS',headers:{Origin:'https://evil.example'}}),env});assert.equal(denied.status,403);
}));

test('Groq streams UTF-8 content, hides reasoning and reports its actual model',()=>harness(async({handle,calls,inputs})=>{
 const text=await(await handle(payload)).text();assert.match(text,/event: done/);assert.match(text,/ação e razão/);
 assert.match(text,/openai\/gpt-oss-20b/);assert.ok(!text.includes('PRIVATE REASONING'));assert.ok(!text.includes('private-groq-test-key'));
 assert.equal(inputs.length,1);assert.equal(calls.find(c=>c.p_op==='finish').p_body.response,'Explicação com frações: ação e razão.');
},{groq:true}));
test('Groq also generates the bounded conversation summary',()=>harness(async({handle,calls,inputs})=>{
 const text=await(await handle(payload)).text();assert.match(text,/event: done/);assert.equal(inputs.length,2);
 assert.equal(calls.find(c=>c.p_op==='finish').p_body.summary,'Resumo contextual');
},{groq:true,history:Array.from({length:24},(_,i)=>({seq:i+1,role:i%2?'assistant':'user',content:'Previous turn '+i}))}));
test('Groq missing key never falls back to a configured OpenAI key',()=>harness(async({handle,inputs})=>{
 const state=await(await handle({op:'state',context:{}})).json();assert.equal(state.available,false);assert.equal(state.provider,'groq');
 assert.equal((await handle(payload)).status,503);assert.equal(inputs.length,0);
},{groq:true,noGroqKey:true}));
test('Groq quota errors are actionable and do not save a completed answer',()=>harness(async({handle,calls})=>{
 const text=await(await handle(payload)).text();assert.match(text,/Groq atingiu o limite/);assert.ok(!text.includes('secret provider body'));assert.ok(!calls.some(c=>c.p_op==='finish'));
},{groq:true,providerError:true}));
for(const options of [{groqFinish:'length'},{groqNoDone:true}])test('Groq incomplete output is never saved: '+JSON.stringify(options),()=>harness(async({handle,calls})=>{
 const text=await(await handle(payload)).text();assert.match(text,/event: error/);assert.ok(!text.includes('event: done'));assert.ok(calls.some(c=>c.p_op==='fail'));assert.ok(!calls.some(c=>c.p_op==='finish'));
},{groq:true,...options}));

test('unknown provider fails closed without using either key',()=>harness(async({env,handle,inputs})=>{
 env.TUTOR_PROVIDER='unknown';assert.equal((await handle(payload)).status,503);assert.equal(inputs.length,0);
}));

for(const authorized of [false,true])test('Only authorized style choices reach tutor, consent '+authorized,()=>harness(async({handle,inputs,calls})=>{
 const response=await handle({...payload,styles:['simple'],needs:['attendance']});
 assert.match(await response.text(),/event: done/);
 const sent=JSON.stringify(inputs[0].input);
 assert.equal(sent.includes('uma ideia por passo'),authorized);
 assert.doesNotMatch(sent,/attendance|injected-format/);
 assert.doesNotMatch(JSON.stringify(calls),/injected-format|uma ideia por passo/);
},{formats:authorized?['simple','injected-format']:null}));

for(const groq of [true,false]){
 test('PDF exercise includes the question crop and text on '+(groq?'Groq':'OpenAI'),()=>harness(async({handle,inputs})=>{
  const item=questions.get('pdf-mat500-019');
  const request={...payload,context:{exerciseId:item.id,version:item.revision,mode:'study',media:['https://forged.example']}};
  const result=await(await handle(request)).text();
  assert.match(result,/event: done/);
  const messages=inputs[0].input.messages;
  assert.match(JSON.stringify(messages),/parábola/);
  assert.doesNotMatch(JSON.stringify(messages),/forged.example|-r.webp/);
  const [text,image]=messages.at(-1).content;
  assert.match(text.text,/Pq essa conta/);
  assert.equal(groq?image.image_url.url:image.image_url,'https://missao-escola.arthur-m2602.workers.dev/assets/questoes/mat500-019.webp');
 },{groq,grade:12}));
}
test('unsupported image falls back to the same provider with the transcript and no image attachment',()=>harness(async({handle,inputs,calls})=>{
 const item=questions.get('pdf-mat500-019');
 const result=await(await handle({...payload,context:{exerciseId:item.id,version:item.revision,mode:'study'}})).text();
 assert.match(result,/event: done/);
 assert.equal(inputs.length,2);
 assert.equal(typeof inputs[1].body.messages.at(-1).content,'string');
 assert.match(JSON.stringify(inputs[1].body.messages),/parábola/);
 assert.equal(calls.filter(c=>c.p_op==='reserve').length,1);
},{groq:true,grade:12,rejectImage:true}));
