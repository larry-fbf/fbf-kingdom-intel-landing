import test from 'node:test';
import assert from 'node:assert/strict';
import {registerZoomSignup,type ZoomProvider,type ZoomTarget} from '../app/lib/zoom-signup.ts';
const target={webinarId:'81398970006',topic:'Kingdom Intelligence Workshop',timezone:'America/Chicago',occurrenceId:'',startTime:'2026-12-09T18:00:00Z',webinarType:5,hostId:'BvkkU0IDT7mg8KrjcCbIyQ',registrationUrl:'https://us02web.zoom.us/webinar/register/WN_komAAW4PRZKv8rUSSej2Ug'} as ZoomTarget;
const contact={email:'test@example.invalid',firstName:'Test',lastName:'Only',agreed:true};
// Exercise this December fixture before opening; production must still reject a past webinar.
test.beforeEach(t => {
  if (!('mock' in t)) throw new Error('Expected a test clock');
  t.mock.method(Date, 'now', () => Date.parse('2026-12-08T18:00:00Z'));
});
test('a finished workshop never creates a registration', async t => {
  t.mock.method(Date, 'now', () => Date.parse('2026-12-10T18:00:00Z'));
  const h = fixture();
  assert.deepEqual(await registerZoomSignup(contact, target, h.provider), { status: 'held' });
  assert.equal(h.posts(), 0);
});
function fixture(change:any={}){let posts=0;const w={id:81398970006,topic:target.topic,type:5,timezone:target.timezone,start_time:target.startTime,host_id:'BvkkU0IDT7mg8KrjcCbIyQ',registration_url:'https://us02web.zoom.us/webinar/register/WN_komAAW4PRZKv8rUSSej2Ug',settings:{approval_type:0,registrants_confirmation_email:true,meeting_authentication:false,close_registration:false},...change};const row={id:'synthetic-id',email:contact.email,first_name:contact.firstName,last_name:contact.lastName,status:'approved'};const provider:ZoomProvider={metadata:async()=>({webinar:w,questions:{questions:[],custom_questions:[]},accountMatches:true}),page:async()=>({total_records:0,next_page_token:'',registrants:[]}),post:async()=>{posts++;return {registrantId:row.id}},get:async()=>row};return {provider,posts:()=>posts};}
test('single scheduled workshop uses verified metadata and confirms readback',async()=>{const h=fixture();assert.deepEqual(await registerZoomSignup(contact,target,h.provider),{status:'registered'});assert.equal(h.posts(),1);});
for(const change of [{id:87364502476},{type:9},{start_time:'2026-12-10T18:00:00Z'},{host_id:'different'},{registration_url:'https://example.invalid'},{settings:{approval_type:1}}])test(`workshop drift fails closed ${JSON.stringify(change)}`,async()=>{const h=fixture(change);assert.deepEqual(await registerZoomSignup(contact,target,h.provider),{status:'held'});assert.equal(h.posts(),0);});
test('approved workshop retry reads inventory without another POST',async()=>{const h=fixture();h.provider.page=async status=>({total_records:status==='approved'?1:0,next_page_token:'',registrants:status==='approved'?[{id:'existing',email:contact.email,status}]:[]});assert.deepEqual(await registerZoomSignup(contact,target,h.provider),{status:'registered'});assert.equal(h.posts(),0);});
test('uncertain workshop POST is pending and never replayed',async()=>{const h=fixture();let calls=0;h.provider.post=async()=>{calls++;throw Error('timeout')};assert.deepEqual(await registerZoomSignup(contact,target,h.provider),{status:'pending'});assert.equal(calls,1);});
