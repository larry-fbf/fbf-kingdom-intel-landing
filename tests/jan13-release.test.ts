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
 assert.equal(vsl(home),vsl(original('app/page.tsx')));assert.match(home,/LegacySection/);assert.match(home,/<Hero [^]*vsl-order[^]*<VSLSection[^]*event-order[^]*<EventDetails[^]*<Testimonials3/);
 for(const block of ['const handleSubmit','function CTAButton']){const pick=(s:string)=>s.slice(s.indexOf(block),s.indexOf('\n  return (',s.indexOf(block)));assert.equal(pick(home),pick(original('app/page.tsx')))}
 for(const f of ['app/lib/registration-confirmation.ts','app/dashboard/RegistrationWelcome.tsx','app/components/TrackedVimeoVideo.tsx','app/lib/launch-config.ts'])assert.equal(read(f).replaceAll('\r\n','\n'),original(f));
 assert.match(read('app/layout.tsx'),/Kingdom Intelligence Workshop/);
});
test('public dashboard with signed welcome, single replay and pending workbook',()=>{
 const page=read('app/dashboard/page.tsx');assert.equal(page.match(/data-replay/g)?.length,1);
 for(const marker of ['verifyRegistrationConfirmation','<RegistrationWelcome','<BonusContent />','support@fbfmastery.com','in preparation','kim_dashboard_visit'])assert.ok(page.includes(marker),marker);
 for(const file of ['app/page.tsx','app/dashboard/page.tsx','app/thank-you/page.tsx','app/layout.tsx','app/dashboard/ShareMasterclassButton.tsx'])assert.doesNotMatch(read(file),/LocalReview|local preview|JAN13_LOCAL_REVIEW|Ultimate Life|three-day|zoom\.us|\bVIP\b|noindex|index: ?false/i);
});
test('only retired offer entry pages move to the dashboard, never receipts or APIs',async()=>{
 const config=(await import('../next.config.ts')).default;
 const redirects=await config.redirects!();
 assert.deepEqual(redirects,['/vip','/workbook','/workbook-thank-you'].map(source=>({source,destination:'/dashboard',permanent:false})));
});
import {jan13Pins} from './jan13-preservation.ts';
import {createHash} from 'node:crypto';
test('pin exact January presentation, route metadata, styles and build guards',()=>{
 for(const [path,pin] of Object.entries(jan13Pins))assert.equal(createHash('sha256').update(read(path)).digest('hex'),pin,path);
});
