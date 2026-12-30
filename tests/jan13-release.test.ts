import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarIcs,googleCalendarUrl} from '../app/dashboard/calendar.ts';
import {formatEventTime,EVENT_STARTS} from '../app/lib/event-time.ts';
const read=(p:string)=>readFileSync(p,'utf8');
test('single event and accessible full local range, fallback, rollover',()=>{
 assert.deepEqual(EVENT_STARTS.regular,['2027-01-13T18:00:00Z']);
 const t=formatEventTime('regular','Invalid');assert.match(t.schedule,/January 13, 2027 · 12:00 PM–3:00 PM CST/);assert.match(t.accessible,/3:00 PM/);
 assert.match(formatEventTime('regular','Asia/Tokyo').schedule,/January 14, 2027 · 3:00 AM–6:00 AM/);
 assert.match(formatEventTime('regular','Asia/Kolkata').schedule,/11:30 PM–2:30 AM.*next day/);
});
test('one fresh RFC event plus matching Google interval',()=>{
 assert.equal(read('app/thank-you/page.tsx').split('Look for a separate email from Zoom with your personal link.').length,3);
 const ics=calendarIcs();assert.equal(ics.match(/BEGIN:VEVENT/g)?.length,1);assert.match(ics,/UID:.*20270113/);
 assert.match(ics,/DTSTART:20270113T180000Z\r\nDTEND:20270113T210000Z/);assert.ok(ics.split('\r\n').every(l=>Buffer.byteLength(l)<=75));
 const u=new URL(googleCalendarUrl());assert.equal(u.searchParams.get('dates'),'20270113T180000Z/20270113T210000Z');assert.equal(u.searchParams.has('recur'),false);
 assert.doesNotMatch(ics+decodeURIComponent(u.href),/RRULE|VIP|workbook|zoom\.us|Reset|day 2/i);
});
import {execFileSync} from 'node:child_process';
const original=(path:string)=>execFileSync('git',['show','d90fc101cfd904d20cd9b65e04f4e60c41d51429:'+path],{encoding:'utf8'}).replaceAll('\r\n','\n');
test('actual registration, analytics, January identity, welcome section intact',()=>{
 const home=read('app/page.tsx').replaceAll('\r\n','\n');
 const vsl=(s:string)=>s.slice(s.indexOf('function VSLSection'),s.indexOf('\n}',s.indexOf('function VSLSection'))+2);
 const invitation=vsl(original('app/page.tsx'))
  .replace('videoId="1177090365"','videoId="1258825396"')
  .replaceAll('Kingdom Intelligence Masterclass','Kingdom Intelligence Workshop')
  .replace('https://i.vimeocdn.com/video/2138769308-ea7c753f24b968d413cda3b9fb06425c5b6d71ee8ccb063eced01d90ea76fe92-d_1280x720?region=us','https://i.vimeocdn.com/video/2243163785-d747ddfde937557b85e6ae83166b4ce00d29098466f347a5b1929db46ab9ec34-d_1280x720?region=us');
 assert.equal(vsl(home),invitation);
 assert.match(home,/LegacySection/);assert.match(home,/<Hero [^]*vsl-order[^]*<VSLSection[^]*event-order[^]*<EventDetails[^]*<Testimonials3/);
 for(const block of ['const handleSubmit','function CTAButton']){const pick=(s:string)=>s.slice(s.indexOf(block),s.indexOf('\n  return (',s.indexOf(block)));assert.equal(pick(home),pick(original('app/page.tsx')))}
 for(const f of ['app/lib/registration-confirmation.ts','app/dashboard/RegistrationWelcome.tsx','app/components/TrackedVimeoVideo.tsx','app/lib/launch-config.ts'])assert.equal(read(f).replaceAll('\r\n','\n'),original(f));
 assert.match(read('app/layout.tsx'),/Kingdom Intelligence Workshop/);
});
test('current dashboard uses the approved event template with three steps and one replay',()=>{
 const page=read('app/dashboard/page.tsx');
 const elements=['className="dashboard-top"','className="dashboard-title">Event Dashboard',
  'className="schedule-row"','<ShareMasterclassButton','<RegistrationWelcome','className="hero-grid"',
  'className="hero-image-card"','className="join-strip"','Join the Room','className="workflow-grid"',
  '<AddToCalendar','className="action-card workbook-card"','className="action-card community-card"',
  'className="replays-section"','data-replay="workshop"','<BonusContent','className="footer"'];
 let position=-1;
 for(const key of elements){const next=page.indexOf(key);assert.ok(next>position,`Missing or out of order: ${key}`);position=next;}
 for(const selector of ['.dashboard-title','.hero-image','.join-strip','.action-card','.replay-card']){
  const rule=(s:string)=>s.replaceAll('\r\n','\n').split(`\n        ${selector} {`)[1]?.split('}')[0];
  assert.ok(rule(page),selector);assert.equal(rule(page),rule(original('app/dashboard/page.tsx')),selector);
 }
 assert.match(page,/textAlign: "center" }}>Kingdom Intelligence Workshop/);
 assert.match(page,/kingdom-intel-workshop-dashboard\.jpg/);
 assert.ok(readFileSync('public/images/kingdom-intel-workshop-dashboard.jpg').length>10000);
 assert.doesNotMatch(page,/day [123]|in preparation|contact support|mailto:|Replay Coming Soon|Enter the Live Room/i);
});
test('dashboard action cards keep the original Zoom registration, workbook and community links',()=>{
 const page=read('app/dashboard/page.tsx').replaceAll('\r\n','\n');
 const before=original('app/dashboard/page.tsx');
 for(const [key,css,event] of [['ZOOM_URL','join-button','zoom'],['WORKBOOK_URL','action-card workbook-card','workbook'],['COMMUNITY_URL','action-card community-card','facebook']]){
  const line=before.split('\n').find(x=>x.startsWith(`const ${key} = `));
  assert.ok(line && page.split('\n').includes(line),key);
  const card=page.split(`className="${css}"`)[1]?.split('</TrackedClarityLink>')[0];
  assert.ok(card?.includes(`href={${key}}`) && card.includes(`eventName="kim_dashboard_${event}_click"`),css);
 }
 assert.ok(page.includes('Register on Zoom') && page.includes('Join the Community'));
 for(const file of ['app/workbook/page.tsx','app/api/workbook/route.ts','app/workbook-thank-you/page.tsx'])assert.equal(read(file).replaceAll('\r\n','\n'),original(file),file);
});
test('public dashboard with signed welcome, single replay and workbook access',()=>{
 const page=read('app/dashboard/page.tsx');assert.equal(page.match(/data-replay/g)?.length,1);
 for(const marker of ['verifyRegistrationConfirmation','<RegistrationWelcome','<BonusContent />','href={WORKBOOK_URL}','href={ZOOM_URL}','kim_dashboard_visit'])assert.ok(page.includes(marker),marker);
 const approved=original('app/dashboard/page.tsx').split('\n').find(l=>l.startsWith('const ZOOM_URL = '))!;
 for(const file of ['app/page.tsx','app/dashboard/page.tsx','app/thank-you/page.tsx','app/layout.tsx','app/dashboard/ShareMasterclassButton.tsx']){
  const source=read(file);
  assert.doesNotMatch(file==='app/dashboard/page.tsx'?source.replace(approved,''):source,/LocalReview|local preview|JAN13_LOCAL_REVIEW|Ultimate Life|three-day|zoom\.us|\bVIP\b|noindex|index: ?false/i);
 }
});
test('only VIP redirects to the dashboard; both workbook pages stay accessible',async()=>{
 const config=(await import('../next.config.ts')).default;
 assert.deepEqual(await config.redirects!(),[{source:'/vip',destination:'/dashboard',permanent:false}]);
});
import {jan13Pins} from './jan13-preservation.ts';
import {createHash} from 'node:crypto';
test('pin exact January presentation, route metadata, styles and build guards',()=>{
 for(const [path,pin] of Object.entries(jan13Pins))assert.equal(createHash('sha256').update(read(path)).digest('hex'),pin,path);
});
