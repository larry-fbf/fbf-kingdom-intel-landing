import test from 'node:test';
import assert from 'node:assert/strict';
import {register as actualRegister,proof,verified,LIST,EVENT} from '../app/lib/workshop-registration.ts';
const register:typeof actualRegister=(input,fetcher,zoom=async()=>({status:'registered'}))=>actualRegister(input,fetcher,zoom);
process.env.ZOOM_ACCOUNT_ID='synthetic';process.env.ZOOM_CLIENT_ID='synthetic';process.env.ZOOM_CLIENT_SECRET='synthetic';
import {createHmac} from 'node:crypto';
test('historical list-only proof cannot establish Zoom confirmation',()=>{const body=`${EVENT}.${Date.now()+60000}`;const sig=createHmac('sha256',process.env.REGISTRATION_CONFIRMATION_SECRET!).update(body).digest('hex');assert.equal(verified(`${body}.${sig}`),false);});
const payload={email:' Test@example.invalid ',firstName:'Test',lastName:'Only'};
process.env.ATTIO_API_KEY='synthetic';process.env.BREVO_API_KEY='synthetic';process.env.REGISTRATION_CONFIRMATION_SECRET='synthetic-local-only';
function mock(fail=-1){const calls:any[]=[];const fetcher=async(url:any,init:any)=>{calls.push({url,init,body:init.body?JSON.parse(init.body):null});if(calls.length===fail)throw Error('provider');const bodies=[{data:{id:{record_id:'person'}}},{data:{id:{entry_id:'entry'}}},{data:{parent_record_id:'person'}},{},{listIds:[34]}];return Response.json(bodies[(calls.length-1)%5]);};return {calls,fetcher:fetcher as typeof fetch};}
test('December registration verifies both memberships without sending, SMS, or history overwrite',async()=>{const h=mock();assert.deepEqual(await register(payload,h.fetcher),{ok:true,event:EVENT,sms:{status:'skipped',reason:'no_evidenced_permission'}});assert.equal(h.calls.length,5);assert.ok(h.calls[1].url.includes(LIST));assert.deepEqual(h.calls[3].body,{email:'test@example.invalid',listIds:[34],updateEnabled:true});assert.equal(h.calls[0].init.method,'PUT');assert.equal(h.calls[1].init.method,'PUT');assert.equal(h.calls[2].init.method,'GET');assert.equal(h.calls[4].init.method,'GET');assert.ok(h.calls.every(c=>!JSON.stringify(c.body).includes('events_registered')));});
for(let fail=1;fail<=5;fail++)test(`provider step ${fail} failure never succeeds; upsert retry succeeds`,async()=>{const h=mock(fail);await assert.rejects(register(payload,h.fetcher));assert.equal(h.calls.length,fail);const retry=mock();assert.equal((await register(payload,retry.fetcher)).ok,true);});
for(const value of [null,{}, {email:4}, {...payload,email:'bad'}, {...payload,firstName:' '}, {...payload,lastName:'a'.repeat(101)}])test(`invalid input ${JSON.stringify(value)} has no provider calls`,async()=>{const h=mock();await assert.rejects(register(value,h.fetcher),/validation/);assert.equal(h.calls.length,0);});
for(const key of ['ATTIO_API_KEY','BREVO_API_KEY','REGISTRATION_CONFIRMATION_SECRET','ZOOM_ACCOUNT_ID','ZOOM_CLIENT_ID','ZOOM_CLIENT_SECRET'])test(`missing ${key} has zero calls`,async()=>{const old=process.env[key];delete process.env[key];try{const h=mock();await assert.rejects(register(payload,h.fetcher),/configuration/);assert.equal(h.calls.length,0);}finally{process.env[key]=old;}});
test('Zoom must confirm before signed full registration can succeed',async()=>{const h=mock();await assert.rejects(register(payload,h.fetcher,async()=>({status:'pending'})),e=>(e as any).retryable===false);});
test('Zoom is called with normalized workshop contact after validation',async()=>{const h=mock();let called=false;await register(payload,h.fetcher,async contact=>{called=true;assert.equal(contact.email,'test@example.invalid');assert.equal(contact.agreed,true);return {status:'registered'};});assert.equal(called,true);});
for (const extra of [
 {phone:'+12025550123'},
 {phone:'+12025550123',smsConsent:true},
 {phone:'+12025550123',smsConsent:false},
 {phone:'invalid',smsConsent:'true'},
]) test(`optional SMS cannot break core registration: ${JSON.stringify(extra)}`,async()=>{
 const h=mock();let zoomCalls=0;
 const result=await register({...payload,...extra},h.fetcher,async contact=>{
  zoomCalls++;assert.equal('phone' in contact,false);assert.equal('smsConsent' in contact,false);
  return {status:'registered'};
 });
 assert.equal(result.ok,true);assert.equal(result.event,EVENT);
 assert.equal(result.sms.status,extra.smsConsent===true?'held':'skipped');assert.equal(zoomCalls,1);assert.equal(h.calls.length,5);
 assert.ok(h.calls.every(c=>!c.url.includes('simpletexting')&&!JSON.stringify(c.body).includes('phone')&&!JSON.stringify(c.body).includes('smsConsent')));
 assert.deepEqual(h.calls[3].body,{email:'test@example.invalid',listIds:[34],updateEnabled:true});
});
test('proof is signed, expiring and event bound',()=>{const now=Date.now(),p=proof(now);assert.equal(verified(p,now),true);for(const bad of [undefined,'true',p.replace(EVENT,'october'),p+'x',p.replace(/.$/,'z')])assert.equal(verified(bad,now),false);assert.equal(verified(p,now+86400001),false);});
