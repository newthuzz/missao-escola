import {createPedagogyDB,seedPedagogy} from './pedagogy-db.test.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';

export async function preferencesDB(){
 const db=await createPedagogyDB();
 const ids=await seedPedagogy(db);
 await db.exec(fs.readFileSync(new URL('../supabase/migrations/20261216145358_student_preferences.sql', import.meta.url),'utf8'));
 const as=async(id,sql,params=[])=>db.transaction(async tx=>{
   await tx.exec('set local role '+(id?'authenticated':'anon'));
   if(id)await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[id]);
   return (await tx.query(sql,params)).rows;
 });
 const read=id=>as(id,'select * from public.student_preferences');
 const save=async(id,p)=> (await as(id,'select public.save_student_preferences($1,$2,$3,$4,$5,$6,$7) revision',
  [p.p_revision,p.p_minutes,p.p_sessions,p.p_subjects,p.p_needs,p.p_styles,p.p_tutor]))[0].revision;
 return {db,ids,as,read,save};
}
if(process.argv[1]===new URL(import.meta.url).pathname){
 const {db,ids:{student,other,admin},as,read,save}=await preferencesDB();
 try{
  const empty={p_revision:0,p_minutes:null,p_sessions:null,p_subjects:[],p_needs:[],p_styles:[],p_tutor:false};
  await assert.rejects(read(null),{code:'42501'});
  await assert.rejects(save(null,empty),{code:'42501'});
  assert.deepEqual(await read(student),[]);
  assert.equal(await save(student,{...empty,p_minutes:5,p_sessions:2,p_subjects:['matematica'],p_needs:['work','attendance'],p_styles:['simple'],p_tutor:true}),1);
  assert.deepEqual(await read(other),[]);
  assert.deepEqual(await read(admin),[]);
  assert.deepEqual(await as(other,'update public.student_preferences set minutes=15 returning *'),[]);
  await assert.rejects(as(student,'update public.student_preferences set user_id=$1',[other]),{code:'42501'});
  await assert.rejects(save(student,empty),{code:'40001'});
  await assert.rejects(save(other,{...empty,p_needs:['free text']}),{code:'23514'});
  assert.equal(await save(student,{...empty,p_revision:1}),2);
  assert.deepEqual(await read(student),[{user_id:student,revision:2,minutes:null,sessions:null,subjects:[],needs:[],styles:[],tutor:false}]);
  await assert.rejects(save(student,{...empty,p_revision:1,p_minutes:10}),{code:'40001'});
  console.log('Preferências privadas, validação, isolamento e exclusão OK');
 }finally{await db.close();}
}
