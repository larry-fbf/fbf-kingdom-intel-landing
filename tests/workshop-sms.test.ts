import test from 'node:test';
import {createHmac} from 'node:crypto';
import assert from 'node:assert/strict';
import {enrollWorkshopSms,SMS_LIST} from '../app/lib/workshop-sms.ts';
import {SMS_VERSION,SMS_DISCLOSURE} from '../app/lib/workshop-sms-copy.ts';
const phone='+12025550123';
const who={personId:'person',email:'test@example.invalid',firstName:'Test',lastName:'Only',currentPhones:[phone]};
const consent={phone,smsConsent:true,smsConsentVersion:SMS_VERSION};
const env={WORKSHOP_SMS_ENABLED:'true',SIMPLETEXTING_API_KEY:'fixture',ATTIO_API_KEY:'fixture',REGISTRATION_CONFIRMATION_SECRET:'fixture-only'};
function fixture(opts:{existing?:boolean,status?:string,failNote?:boolean,lostWrite?:boolean,readMismatch?:boolean,validity?:string,invalidDate?:string|null,unsubscribedDate?:string|null,legacyCode?:number,coverage?:boolean,countMismatch?:boolean,wrongId?:boolean,legacyError?:boolean,invalidOnRecheck?:boolean,missingDates?:boolean,createReject?:boolean,createLost?:boolean,race?:boolean,lookupError?:boolean,wrongCreatedId?:boolean,phone?:string}={}){
 const notes:any[]=[];const calls:{url:string,method:string,body:any}[]=[];let contactReads=0;let validityReads=0;let member=false;let exists=opts.existing??true;
 const destination=opts.phone??phone;
 const metadata={comment:'keep',customFields:{client:'keep'},lists:opts.existing===false?[]:[{id:'unrelated'}]};
 const fetcher:typeof fetch=async(input,init={})=>{
  const url=String(input),method=init.method||'GET',body=init.body?JSON.parse(String(init.body)):null;calls.push({url,method,body});
  if(url.startsWith('https://api.attio.com/v2/notes?'))return Response.json({data:notes});
  if(url==='https://api.attio.com/v2/notes'&&method==='POST'){
   if(opts.failNote)return Response.json({}, {status:503});
   const note={...body.data,id:{note_id:String(notes.length)},content_plaintext:body.data.content};notes.push(note);return Response.json({data:note});
  }
  if(url.startsWith('https://api.attio.com/v2/notes/'))return Response.json({data:notes[Number(url.split('/').at(-1))]});
  if(url.includes('/api/contact-lists?'))return Response.json({content:[{listId:opts.existing===false?SMS_LIST:'unrelated',name:opts.existing===false?'K.I.W. - Dec 2026':'Existing List - Real Name',totalContactsCount:opts.countMismatch?2:1}],totalElements:1,totalPages:1});
  if(url.startsWith('https://app2.simpletexting.com/v1/group/contact/list?')){assert.equal(method,'GET');assert.equal(new Headers(init.headers).get('Accept'),'application/json');assert.equal(init.redirect,'error');assert.equal(new URL(url).searchParams.get('group'),opts.existing===false?'K.I.W. - Dec 2026':'Existing List - Real Name');assert.equal(new URL(url).searchParams.get('token'),'fixture');if(opts.legacyError)throw Error('secret URL must not escape');return Response.json({code:opts.legacyCode??1,contacts:opts.coverage===false?[]:[{contactId:opts.wrongId?'other':'contact',number:destination,status:opts.invalidOnRecheck&&++validityReads>1?'invalid':opts.validity??'active',...(opts.missingDates?{}:{invalidDate:opts.invalidDate??null,unsubscribedDate:opts.unsubscribedDate??null})}]});}
  if(url.includes('/api/contacts/')&&method==='GET'){contactReads++;if(opts.lookupError)return Response.json({},{status:503});if(opts.race&&contactReads===2)exists=true;return exists?Response.json({contactId:'contact',contactPhone:destination,subscriptionStatus:opts.status||'OPT_IN',...metadata,lists:member&&!opts.readMismatch?[...metadata.lists,{id:SMS_LIST}]:metadata.lists}):Response.json({}, {status:404});}
  if(url.endsWith(`/contact-lists/${SMS_LIST}/contacts`)&&method==='POST'){member=true;if(opts.lostWrite)throw Error('lost');return Response.json({});}
  if(url.includes('/api/contacts?')&&method==='POST'){assert.match(url,/upsert=false&listsReplacement=false/);assert.deepEqual(body,{contactPhone:destination.slice(1),listIds:[SMS_LIST]});if(opts.createReject)return Response.json({},{status:400});exists=true;member=true;if(opts.createLost)throw Error('lost create reply');return Response.json({id:opts.wrongCreatedId?'wrong':'contact'},{status:201});}
  throw Error('unexpected transport '+url);
 };
 return {calls,notes,fetcher,metadata};
}
test('explicit consent persists before additive enrollment, readback and repeat is idempotent',async()=>{
 const h=fixture();const first=await enrollWorkshopSms(consent,who,h.fetcher,env);assert.equal(first.status,'enrolled');
 const write=h.calls.findIndex(c=>c.url.endsWith(`/contact-lists/${SMS_LIST}/contacts`));
 assert.ok(write>h.calls.findIndex(c=>c.url.includes('/notes/')&&c.method==='GET'));
 assert.deepEqual(h.calls[write].body,{contactPhoneOrId:'contact'});
 assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,env)).status,'enrolled');
 assert.equal(h.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST').length,1);
 assert.deepEqual(h.metadata,{comment:'keep',customFields:{client:'keep'},lists:[{id:'unrelated'}]});
});
for(const input of [{smsConsent:false,phone}, {phone}, {smsConsent:'true',phone}])test('missing/declined permission skips without enrollment '+JSON.stringify(input),async()=>{
 const h=fixture();assert.equal((await enrollWorkshopSms(input,who,h.fetcher,env)).status,'skipped');assert.equal(h.calls.filter(c=>c.method==='POST').length,0);
});
for(const invalid of ['+442025550123','not-a-phone',123])test('invalid or unsupported phone is held '+invalid,async()=>{const h=fixture();assert.equal((await enrollWorkshopSms({...consent,phone:invalid},who,h.fetcher,env)).status,'held');assert.equal(h.calls.length,0);});
for(const status of ['OPT_OUT','WAIT_SMS_CONFIRMATION','REJECT_CONFIRMATION','INVALID','UNKNOWN'])test('suppression hold '+status,async()=>{const h=fixture({status});assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,env)).status,'held');assert.equal(h.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST').length,0);});
test('absent phone uses create-only then exact active validity readback; repeat never recreates',async()=>{const h=fixture({existing:false});assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,env)).status,'enrolled');assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,env)).status,'enrolled');const writes=h.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST');assert.equal(writes.length,1);assert.match(writes[0].url,/contacts\?upsert=false&listsReplacement=false/);assert.equal(h.notes.length,2);});
for(const opts of [{createReject:true},{validity:'invalid'},{validity:'unknown'},{coverage:false},{readMismatch:true},{wrongCreatedId:true}])test('first-time creation does not claim success on rejection or unsafe readback '+JSON.stringify(opts),async()=>{const h=fixture({existing:false,...opts});assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,env)).status,'held');if(!opts.wrongCreatedId)assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,env)).status,'held');assert.equal(h.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST').length,1);});
for(const opts of [{race:true,status:'OPT_OUT'},{lookupError:true},{failNote:true}])test('absence must be confirmed and durable intent safe before create '+JSON.stringify(opts),async()=>{const h=fixture({existing:false,...opts});assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,env)).status,'held');assert.equal(h.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST').length,0);});
test('lost create acknowledgement reconciles through GET-only active membership',async()=>{const h=fixture({existing:false,createLost:true});assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,env)).status,'held');assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,env)).status,'enrolled');assert.equal(h.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST').length,1);});
for(const opts of [{validity:'invalid'},{invalidDate:'12/01/2026'},{validity:'unsubscribed'},{unsubscribedDate:'12/01/2026'},{validity:'unknown'},{legacyCode:-600},{coverage:false},{countMismatch:true},{wrongId:true},{legacyError:true},{invalidOnRecheck:true},{missingDates:true}])test('OPT_IN with unsafe or uncovered v1 validity never enrolls '+JSON.stringify(opts),async()=>{const h=fixture(opts);const r=await enrollWorkshopSms(consent,who,h.fetcher,env);assert.equal(r.status,'held');assert.equal(h.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST').length,0);assert.doesNotMatch(JSON.stringify(r),/fixture|https:|token=/);});
test('failed durable evidence blocks only SMS',async()=>{const h=fixture({failNote:true});assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,env)).status,'held');assert.equal(h.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST').length,0);});
test('uncertain membership does not replay; a later read can reconcile',async()=>{const h=fixture({lostWrite:true});assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,env)).status,'held');assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,env)).status,'enrolled');assert.equal(h.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST').length,1);});
test('missing readback membership remains held on repeated request',async()=>{const h=fixture({readMismatch:true});assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,env)).status,'held');assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,env)).status,'held');assert.equal(h.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST').length,1);});
test('signed matching prior evidence can be reused, OPT_IN alone cannot',async()=>{const h=fixture();await enrollWorkshopSms(consent,who,h.fetcher,env);assert.equal((await enrollWorkshopSms({},who,h.fetcher,env)).status,'enrolled');const other=fixture();assert.equal((await enrollWorkshopSms({},who,other.fetcher,env)).status,'skipped');});
test('stale phone evidence cannot transfer to another phone',async()=>{const h=fixture();await enrollWorkshopSms(consent,who,h.fetcher,env);assert.equal((await enrollWorkshopSms({}, {...who,currentPhones:['+13125550123']},h.fetcher,env)).status,'skipped');});
test('blank phone skips without blocking core',async()=>{const h=fixture();assert.equal((await enrollWorkshopSms({...consent,phone:''},who,h.fetcher,env)).status,'skipped');assert.equal(h.calls.length,0);});
test('concurrent normalized registrations add once',async()=>{const h=fixture();const results=await Promise.all([enrollWorkshopSms(consent,who,h.fetcher,env),enrollWorkshopSms({...consent,phone:'(202) 555-0123'},who,h.fetcher,env)]);assert.ok(results.every(r=>r.status==='enrolled'));assert.equal(h.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST').length,1);});
test('forged evidence is never reused',async()=>{const h=fixture();await enrollWorkshopSms(consent,who,h.fetcher,env);h.notes[0].content_plaintext=h.notes[0].content_plaintext.replace('reminders','marketing');assert.equal((await enrollWorkshopSms({},who,h.fetcher,env)).status,'skipped');});

for(const reverse of [false,true])test('mixed explicit/stored requests cannot replay uncertainty, reversed='+reverse,async()=>{
 const h=fixture({lostWrite:true,readMismatch:true});
 const body=JSON.stringify({kind:'consent',personId:who.personId,phone,version:SMS_VERSION,disclosure:SMS_DISCLOSURE,at:'2026-01-01T00:00:00Z'});
 h.notes.push({parent_object:'people',parent_record_id:who.personId,title:'Website SMS evidence: '+SMS_VERSION,content_plaintext:JSON.stringify({body,signature:createHmac('sha256',env.REGISTRATION_CONFIRMATION_SECRET).update(body).digest('hex')}),id:{note_id:'0'}});
 let release!:()=>void;const gate=new Promise<void>(r=>release=r);let snapshots=0;
 const fetcher:typeof fetch=async(url,init)=>{const response=await h.fetcher(url,init);if(String(url).includes('/notes?')&&++snapshots<=2)await gate;return response;};
 const a=enrollWorkshopSms(reverse?{}:consent,who,fetcher,env),b=enrollWorkshopSms(reverse?consent:{},who,fetcher,env);
 // Let both initial evidence snapshots occur on the broken implementation;
 // the fixed queue does not require two readers to release the barrier.
 await new Promise<void>(r=>setImmediate(r));release();
 const result=await Promise.all([a,b]);
 const posts=h.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST');
 assert.equal(posts.length,1,'second POST after uncertainty must never occur');
 assert.deepEqual(result.map(r=>r.status),['held','held']);
 assert.equal((await enrollWorkshopSms({},who,h.fetcher,env)).status,'held');
 assert.equal(h.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST').length,1);
});
test('explicit decline is never coalesced into concurrent enrollment',async()=>{const h=fixture();const result=await Promise.all([enrollWorkshopSms(consent,who,h.fetcher,env),enrollWorkshopSms({phone,smsConsent:false},who,h.fetcher,env)]);assert.equal(result[0].status,'enrolled');assert.deepEqual(result[1],{status:'skipped',reason:'declined'});});
test('different people do not inherit another persons result or evidence',async()=>{const a=fixture(),b=fixture({failNote:true});const result=await Promise.all([enrollWorkshopSms(consent,who,a.fetcher,env),enrollWorkshopSms(consent,{...who,personId:'other-person'},b.fetcher,env)]);assert.deepEqual(result.map(r=>r.status),['enrolled','held']);assert.equal(b.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST').length,0);});

test('same person distinct phones retain independent outcomes',async()=>{const otherPhone='+12025550147';const a=fixture(),b=fixture({phone:otherPhone,failNote:true});const result=await Promise.all([enrollWorkshopSms(consent,who,a.fetcher,env),enrollWorkshopSms({...consent,phone:otherPhone},who,b.fetcher,env)]);assert.deepEqual(result.map(r=>r.status),['enrolled','held']);assert.equal(b.calls.filter(c=>c.url.includes('simpletexting')&&c.method==='POST').length,0);});
test('rollout disabled holds explicit SMS but never throws',async()=>{const h=fixture();assert.equal((await enrollWorkshopSms(consent,who,h.fetcher,{...env,WORKSHOP_SMS_ENABLED:''})).status,'held');assert.equal(h.calls.length,0);});
