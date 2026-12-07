import {createHmac,timingSafeEqual} from 'node:crypto';
import {hasAffirmativeConsent} from './registration-input.ts';
import {SMS_VERSION,SMS_DISCLOSURE} from './workshop-sms-copy.ts';
export const SMS_LIST='6b073d849a5e81ffa6a12b62';
const ST='https://api-app2.simpletexting.com/v2/api';
const ATTIO='https://api.attio.com/v2';
const TITLE='Website SMS evidence: '+SMS_VERSION;
export type SmsOutcome={status:'enrolled'|'skipped'|'held';reason:string};
export type SmsPerson={personId:string;email:string;firstName:string;lastName:string;currentPhones:string[]};
const held=(reason:string):SmsOutcome=>({status:'held',reason});
const skipped=(reason:string):SmsOutcome=>({status:'skipped',reason});
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
// Conservative NANP-only transport. Never reinterpret an explicit foreign prefix.
export function smsPhone(value:unknown):string|null{
 if(typeof value!=='string'||value.length>40||!/^[+\d\s().-]+$/.test(value))return null;
 const raw=value.trim(),digits=raw.replace(/\D/g,'');
 if(raw.startsWith('+')&&!raw.startsWith('+1'))return null;
 if(raw.startsWith('00'))return null;
 const n=digits.length===11&&digits[0]==='1'?digits.slice(1):digits;
 return /^[2-9]\d{2}[2-9]\d{6}$/.test(n)?'+1'+n:null;
}
// Serialize same-person/resolved-phone requests within this instance.
// Provider additive membership remains the cross-instance boundary.
const active=new Map<string,Promise<SmsOutcome>>();
export async function enrollWorkshopSms(input:unknown,person:SmsPerson,fetcher:typeof fetch=fetch,env:Record<string,string|undefined>=process.env):Promise<SmsOutcome>{
 const p=record(input)?input:{};
 if(p.smsConsent===false)return skipped('declined');
 if(p.smsConsent!==undefined&&!hasAffirmativeConsent(p.smsConsent))return skipped('no_permission');
 if(p.smsConsent===true&&(p.phone===undefined||p.phone===null||p.phone===''))return skipped('no_phone');
 if(p.smsConsent===true&&(!smsPhone(p.phone)||p.smsConsentVersion!==SMS_VERSION))return held('invalid_phone_or_disclosure');
 if(env.WORKSHOP_SMS_ENABLED!=='true'||!env.SIMPLETEXTING_API_KEY||!env.ATTIO_API_KEY||!env.REGISTRATION_CONFIRMATION_SECRET)return p.smsConsent===true?held('configuration'):skipped('no_evidenced_permission');
 const current=[...new Set(person.currentPhones.map(smsPhone).filter((v):v is string=>!!v))];
 const target=p.smsConsent===true?smsPhone(p.phone):current.length===1?current[0]:null;
 const key=JSON.stringify([person.personId,target]);
 const deadline=Date.now()+12000;
 // Queue, do not share authorization/results. The next request reads fresh
 // durable evidence after the prior attempt settles, including uncertainty.
 const prior=active.get(key);
 const pending=(prior??Promise.resolve()).then(()=>run(p,person,fetcher,env,deadline)).catch(()=>held('provider_or_evidence_unavailable'));
 active.set(key,pending);
 try{return await pending;}finally{if(active.get(key)===pending)active.delete(key);}
}
async function run(p:Record<string,unknown>,person:SmsPerson,fetcher:typeof fetch,env:Record<string,string|undefined>,deadline:number):Promise<SmsOutcome>{
 if(Date.now()>=deadline)return held('deadline');
 const headers=(sms:boolean)=>({Authorization:`Bearer ${sms?env.SIMPLETEXTING_API_KEY:env.ATTIO_API_KEY}`,'Content-Type':'application/json'});
 async function call(path:string,method='GET',body?:unknown,sms=false,notFound=false):Promise<unknown>{
  const remaining=deadline-Date.now();if(remaining<=0)throw Error('deadline');
  const r=await fetcher((sms?ST:ATTIO)+path,{method,headers:headers(sms),body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(Math.min(remaining,2500))});
  if(notFound&&r.status===404)return null;
  if(!r.ok)throw Error('provider');
  // Membership-add response can be empty. It is never used as success proof.
  if(method==='POST'&&sms&&path.includes('/contact-lists/'))return null;
  return r.status===204?null:r.json();
 }
 const sign=(body:string)=>createHmac('sha256',env.REGISTRATION_CONFIRMATION_SECRET!).update(body).digest('hex');
 type Evidence={kind:'consent'|'intent';personId:string;phone:string;version:string;disclosure:string;at:string};
 function evidence(note:unknown):Evidence|null{
  if(!record(note)||note.title!==TITLE||note.parent_record_id!==person.personId||typeof note.content_plaintext!=='string')return null;
  try{
   const parsed:unknown=JSON.parse(note.content_plaintext);
   if(!record(parsed)||typeof parsed.body!=='string'||typeof parsed.signature!=='string'||!/^[a-f0-9]{64}$/.test(parsed.signature))return null;
   if(!timingSafeEqual(Buffer.from(sign(parsed.body),'hex'),Buffer.from(parsed.signature,'hex')))return null;
   const b:unknown=JSON.parse(parsed.body);
   if(!record(b)||(b.kind!=='consent'&&b.kind!=='intent')||b.personId!==person.personId||b.version!==SMS_VERSION||b.disclosure!==SMS_DISCLOSURE||typeof b.phone!=='string'||smsPhone(b.phone)!==b.phone||typeof b.at!=='string'||!Number.isFinite(Date.parse(b.at))||Date.parse(b.at)>Date.now())return null;
   return b as Evidence;
  }catch{return null;}
 }
 const prior:Evidence[]=[];
 for(let offset=0;;offset+=50){
  if(offset>=500)return held('evidence_page_limit');
  const page=await call('/notes?parent_object=people&parent_record_id='+encodeURIComponent(person.personId)+'&limit=50&offset='+offset);
  if(!record(page)||!Array.isArray(page.data))return held('evidence_unavailable');
  for(const note of page.data){const e=evidence(note);if(e)prior.push(e);}
  if(page.data.length<50)break;
 }
 let phone=smsPhone(p.phone);
 if(p.smsConsent!==true){
  // No CRM/email matching alone grants consent. Require our signed evidence
  // AND an unambiguous current CRM phone; explicit decline above always wins.
  const current=[...new Set(person.currentPhones.map(smsPhone).filter((v):v is string=>!!v))];
  if(current.length!==1||!prior.some(e=>e.kind==='consent'&&e.phone===current[0]))return skipped('no_evidenced_permission');
  if(p.phone!==undefined&&phone!==current[0])return skipped('phone_mismatch');
  phone=current[0];
 }
 if(!phone)return skipped('no_phone');
 async function save(kind:Evidence['kind']){
  const body=JSON.stringify({kind,personId:person.personId,phone,version:SMS_VERSION,disclosure:SMS_DISCLOSURE,at:new Date().toISOString()});
  const content=JSON.stringify({body,signature:sign(body)});
  const created=await call('/notes','POST',{data:{parent_object:'people',parent_record_id:person.personId,title:TITLE,format:'plaintext',content}});
  if(!record(created)||!record(created.data)||!record(created.data.id)||typeof created.data.id.note_id!=='string')throw Error('evidence');
  const saved=await call('/notes/'+encodeURIComponent(created.data.id.note_id));
  if(!record(saved)||!record(saved.data)||saved.data.content_plaintext!==content||!evidence(saved.data))throw Error('evidence');
 }
 // v2 OPT_IN does not imply a deliverable number. Resolve real membership
 // names from a complete bounded v2 list inventory, then join v1 by exact ID.
 type Coverage={id:string;name:string;count:number};
 let inventory:Coverage[]|undefined;
 let preferred:string|undefined;
 async function deliveryActive(contact:Record<string,unknown>):Promise<boolean>{
  if(!inventory){
   const found:Coverage[]=[];let total=-1,pages=-1;
   for(let page=0;page<5;page++){
    const data=await call('/contact-lists?page='+page+'&size=100','GET',undefined,true);
    if(!record(data)||!Array.isArray(data.content)||typeof data.totalElements!=='number'||!Number.isInteger(data.totalElements)||data.totalElements<0||data.totalElements>500||typeof data.totalPages!=='number'||!Number.isInteger(data.totalPages)||data.totalPages<1||data.totalPages>5)return false;
    if(page===0){total=data.totalElements;pages=data.totalPages;}else if(total!==data.totalElements||pages!==data.totalPages)return false;
    for(const row of data.content){
     if(!record(row)||typeof row.listId!=='string'||typeof row.name!=='string'||!row.name||typeof row.totalContactsCount!=='number'||!Number.isInteger(row.totalContactsCount)||row.totalContactsCount<0)return false;
     found.push({id:row.listId,name:row.name,count:row.totalContactsCount});
    }
    if(page+1===pages)break;
   }
   if(found.length!==total||new Set(found.map(r=>r.id)).size!==total)return false;
   inventory=found;
  }
  const ids=Array.isArray(contact.lists)?contact.lists.flatMap(l=>record(l)&&typeof l.id==='string'?[l.id]:[]):[];
  const choices=inventory.filter(l=>ids.includes(l.id)&&l.count<=10000).sort((a,b)=>a.id===preferred?-1:b.id===preferred?1:a.count-b.count).slice(0,3);
  for(const list of choices){
   const remaining=deadline-Date.now();if(remaining<=0)throw Error('deadline');
   // Token-bearing URL is never logged or included in returned errors.
   const query=new URLSearchParams({token:env.SIMPLETEXTING_API_KEY!,group:list.name});
   const response=await fetcher('https://app2.simpletexting.com/v1/group/contact/list?'+query,{method:'GET',headers:{Accept:'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(Math.min(remaining,2500))});
   if(!response.ok||!response.body)return false;
   const reader=response.body.getReader();const chunks:Uint8Array[]=[];let size=0;
   try{for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>2_000_000||Date.now()>deadline){await reader.cancel();return false;}chunks.push(part.value);}}finally{reader.releaseLock();}
   const data:unknown=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   if(!record(data)||data.code!==1||!Array.isArray(data.contacts)||data.contacts.length!==list.count)return false;
   const seen=new Set<string>();let match:Record<string,unknown>|undefined;
   for(const row of data.contacts){if(!record(row)||typeof row.contactId!=='string'||seen.has(row.contactId))return false;seen.add(row.contactId);if(row.contactId===contact.contactId)match=row;}
   if(!match)continue;
   preferred=list.id;
   return smsPhone(match.number)===phone&&match.status==='active'&&match.invalidDate===null&&match.unsubscribedDate===null;
  }
  return false;
 }
 const path='/contacts/'+encodeURIComponent(phone);
 const read=()=>call(path,'GET',undefined,true,true);
 const valid=(c:unknown):c is Record<string,unknown>=>record(c)&&typeof c.contactId==='string'&&smsPhone(c.contactPhone)===phone&&c.subscriptionStatus==='OPT_IN'&&Array.isArray(c.lists);
 const member=(c:Record<string,unknown>)=>Array.isArray(c.lists)&&c.lists.some(l=>record(l)&&l.id===SMS_LIST);
 let contact=await read();
 if(contact!==null&&!valid(contact))return held('suppressed_or_invalid');
 if(!prior.some(e=>e.kind==='consent'&&e.phone===phone))await save('consent');
 if(contact===null){
  // An absent record is not an existing invalid/unknown record. Use the
  // provider's create-only contract, then verify its native active state.
  if(prior.some(e=>e.kind==='intent'&&e.phone===phone))return held('previous_attempt_unresolved');
  await save('intent');
  if(await read()!==null)return held('contact_appeared_before_create');
  const created=await call('/contacts?upsert=false&listsReplacement=false','POST',{contactPhone:phone.slice(1),listIds:[SMS_LIST]},true);
  if(!record(created)||typeof created.id!=='string')return held('creation_unverified');
  const saved=await read();
  return valid(saved)&&saved.contactId===created.id&&member(saved)&&await deliveryActive(saved)?{status:'enrolled',reason:'membership_verified'}:held('creation_unverified');
 }
 if(!await deliveryActive(contact))return held('invalid_or_uncovered_destination');
 if(valid(contact)&&member(contact))return {status:'enrolled',reason:'membership_verified'};
 // An earlier attempt whose membership is not observed must not be replayed.
 if(prior.some(e=>e.kind==='intent'&&e.phone===phone))return held('previous_attempt_unresolved');
 await save('intent');
 // Recheck suppression and delivery validity immediately before mutation.
 contact=await read();
 if(!valid(contact))return held('suppressed_or_uncovered');
 if(!await deliveryActive(contact))return held('invalid_or_uncovered_destination');
 if(valid(contact)&&member(contact))return {status:'enrolled',reason:'membership_verified'};
 // Existing contacts use only the dedicated additive endpoint, after validity
 // checks. Never overwrite their metadata, memberships or subscription state.
 await call('/contact-lists/'+SMS_LIST+'/contacts','POST',{contactPhoneOrId:contact.contactId},true);
 const saved=await read();
 return valid(saved)&&member(saved)&&await deliveryActive(saved)?{status:'enrolled',reason:'membership_verified'}:held('membership_unverified');
}
