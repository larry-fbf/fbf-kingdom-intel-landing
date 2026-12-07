import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
const require=createRequire(import.meta.url);
class FixtureDate extends Date {constructor(value:string|number='2026-11-27T00:00:00Z'){super(value)} static now(){return Date.parse('2026-11-27T00:00:00Z')}}
for(const scenario of ['sms-enrolled','sms-declined','sms-optout','sms-evidence-failure','sms-provider-failure','sms-invalid','sms-new','sms-new-invalid','sms-new-rejected'])test(`actual workshop route/provider synthetic: ${scenario}`,async()=>{
 const env:Record<string,string|undefined>={WORKSHOP_SMS_ENABLED:'true',SIMPLETEXTING_API_KEY:'fixture',ATTIO_API_KEY:'fixture',BREVO_API_KEY:'fixture',REGISTRATION_CONFIRMATION_SECRET:'synthetic-local-only',ZOOM_ACCOUNT_ID:'fixture',ZOOM_CLIENT_ID:'fixture',ZOOM_CLIENT_SECRET:scenario==='missing-credentials'?undefined:'fixture',ZOOM_SIGNUP_TARGET:'JANUARY_MUST_NOT_BE_READ'};
 const notes:any[]=[];let smsMember=false;const newContact=scenario.startsWith('sms-new');const calls:{url:string,method:string}[]=[];let registered=scenario==='existing'||scenario==='pending';
 const row={id:'rid',email:'test@example.invalid',first_name:'Test',last_name:'Only',status:'approved',join_url:'PRIVATE_JOIN_SENTINEL'};
 const fetch=async(url:string,init:RequestInit={})=>{
 const method=init.method||'GET';calls.push({url,method});
 if(url.includes('/v2/notes?'))return Response.json({data:notes});
 if(url.endsWith('/v2/notes')&&method==='POST'){if(scenario==='sms-evidence-failure')return Response.json({},{status:403});const data=JSON.parse(String(init.body)).data;const note={...data,id:{note_id:String(notes.length)},content_plaintext:data.content};notes.push(note);return Response.json({data:note});}
 if(url.includes('/v2/notes/'))return Response.json({data:notes[Number(url.split('/').at(-1))]});
 if(url.includes('/api/contact-lists?'))return Response.json({content:[{listId:newContact?'6b073d849a5e81ffa6a12b62':'prior-list',name:newContact?'K.I.W. - Dec 2026':'Prior Real List',totalContactsCount:1}],totalPages:1,totalElements:1});
 if(url.includes('/v1/group/contact/list?')){assert.equal(new URL(url).searchParams.get('group'),newContact?'K.I.W. - Dec 2026':'Prior Real List');assert.equal(new Headers(init.headers).get('Accept'),'application/json');return Response.json({code:1,contacts:[{contactId:'contact',number:'+12025550123',status:scenario.endsWith('invalid')?'invalid':'active',invalidDate:null,unsubscribedDate:null}]});}
 if(newContact&&url.includes('/api/contacts')){
  if(method==='POST'){assert.ok(url.endsWith('/contacts?upsert=false&listsReplacement=false'));assert.deepEqual(JSON.parse(String(init.body)),{contactPhone:'12025550123',listIds:['6b073d849a5e81ffa6a12b62']});if(scenario==='sms-new-rejected')return Response.json({},{status:400});smsMember=true;return Response.json({id:'contact'},{status:201});}
  return smsMember?Response.json({contactId:'contact',contactPhone:'+12025550123',subscriptionStatus:'OPT_IN',lists:[{id:'6b073d849a5e81ffa6a12b62'}]}):Response.json({},{status:404});
 }
 if(url.includes('simpletexting')){if(scenario==='sms-provider-failure')return Response.json({},{status:503});if(method==='GET')return Response.json({contactId:'contact',contactPhone:'+12025550123',subscriptionStatus:scenario==='sms-optout'?'OPT_OUT':'OPT_IN',lists:smsMember?[{id:'prior-list'},{id:'6b073d849a5e81ffa6a12b62'}]:[{id:'prior-list'}]});assert.equal(method,'POST');assert.ok(url.endsWith('/contact-lists/6b073d849a5e81ffa6a12b62/contacts'));smsMember=true;return Response.json({});}
 if(url.includes('api.attio.com')){if(scenario==='list-failure')throw Error('provider');return Response.json({data:{id:{record_id:'person',entry_id:'entry'},parent_record_id:'person'}})}
 if(url.includes('api.brevo.com'))return Response.json({listIds:[34]});
 if(url==='https://zoom.us/oauth/token')return Response.json({access_token:'fixture',scope:'webinar:write:registrant:admin webinar:read:webinar:admin webinar:read:list_registrants:admin webinar:read:registrant:admin webinar:read:list_registration_questions:admin user:read:user:admin'});
 if(url.includes('/users/'))return Response.json({account_id:'fixture'});
 if(url.endsWith('/questions'))return Response.json({questions:[{field_name:'last_name',required:true}],custom_questions:[]});
 if(url.endsWith('/registrants')&&method==='POST'){if(scenario==='uncertain')throw Error('timeout');registered=true;return Response.json({registrant_id:'rid',join_url:row.join_url});}
 if(url.endsWith('/registrants/rid'))return Response.json({...row,email:scenario==='readback-mismatch'?'wrong@example.invalid':row.email});
 if(url.includes('/registrants?')){if(scenario==='unavailable')return Response.json({}, {status:429});const status=scenario==='pending'?'pending':'approved';const rows=registered&&url.includes(`status=${status}`)?[{...row,status}]:[];return Response.json({total_records:rows.length,registrants:rows,next_page_token:''});}
 if(url==='https://api.zoom.us/v2/webinars/81398970006')return Response.json({id:81398970006,topic:'Kingdom Intelligence Workshop',type:5,host_id:scenario==='wrong-host'?'wrong':'BvkkU0IDT7mg8KrjcCbIyQ',start_time:scenario==='wrong-time'?'2026-12-10T18:00:00Z':'2026-12-09T18:00:00Z',timezone:'America/Chicago',registration_url:scenario==='wrong-url'?'https://example.invalid':'https://us02web.zoom.us/webinar/register/WN_komAAW4PRZKv8rUSSej2Ug',settings:{approval_type:0,registrants_confirmation_email:scenario!=='email-disabled',meeting_authentication:false,close_registration:false}});
 throw Error('unexpected network blocked');
 };
 function load(file:string):any{const module={exports:{}};const code=ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;vm.runInNewContext(code,{module,exports:module.exports,require:(id:string)=>id.startsWith('.')?load(resolve(dirname(file),id.endsWith('.ts')?id:id+'.ts')):require(id),process:{env},Date:FixtureDate,Error,fetch,URL,Request,Response,Headers,URLSearchParams,AbortSignal,AbortController,Buffer,setTimeout,clearTimeout,console},{filename:file});return module.exports;}
 const route=load(resolve('app/api/workshop/register/route.ts'));
 const response=await route.POST(new Request('https://fixture.invalid/api/workshop/register',{method:'POST',body:JSON.stringify({email:row.email,firstName:'Test',lastName:'Only',phone:'+12025550123',smsConsent:scenario!=='sms-declined',smsConsentVersion:'kiw-dec-2026-reminders-v2'})}));
 const result=await response.json();const success=true;
 assert.equal(response.status,success?200:503);assert.equal(result.ok,success);
 assert.equal(!!response.headers.get('set-cookie'),success);
 if(success)assert.ok(response.headers.get('set-cookie')?.includes('workshop_dec_2026_zoom='));
 else assert.equal(result.retryable,['unavailable','list-failure','missing-credentials'].includes(scenario));
 assert.equal(calls.filter(c=>c.method==='POST'&&c.url.endsWith('/registrants')).length,1);
 if(scenario==='missing-credentials')assert.equal(calls.length,0);
 assert.ok(calls.every(c=>!c.url.includes('87364502476')&&!c.url.includes('/smtp/')));
 assert.equal(JSON.stringify(result).includes('PRIVATE_JOIN_SENTINEL'),false);
 assert.equal(result.sms.status,(scenario==='sms-enrolled'||scenario==='sms-new')?'enrolled':scenario==='sms-declined'?'skipped':'held');
 assert.equal(calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST').length,(scenario==='sms-enrolled'||newContact)?1:0);
});
