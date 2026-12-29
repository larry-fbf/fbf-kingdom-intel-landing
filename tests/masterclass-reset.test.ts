import {historicalText} from './jan13-preservation.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {beforeArtwork} from './masterclass-artwork-preservation.ts';
import {beforeReset} from './masterclass-reset-preservation.ts';
const base='5e4cd026626cbc2e54c8a6e5476323922c1d7ec0';
test('reset only changes the reviewed source blocks against immediate main',()=>{
 for(const path of execFileSync('git',['ls-tree','-r','--name-only',base]).toString().trim().split('\n').filter(p=>!p.startsWith('tests/'))) {
  assert.ok(beforeReset(path,readFileSync(path)).equals(execFileSync('git',['show',`${base}:${path}`],{maxBuffer:64*1024*1024})),path);
 }
});
test('reset hero carries approved title, tagline and invitation',()=>{
 const s=historicalText('app/page.tsx');
 assert.ok(s.includes('The Ultimate Life &amp; Business Reset'));
 assert.ok(s.includes('Change your habits and you’ll change your world!'));
 assert.ok(s.includes('A free three-day live masterclass with Larry &amp; Staci Wallace for faith-driven entrepreneurs ready to build a profitable business without sacrificing their peace, family, or purpose.'));
});
test('quotes, ECHO definitions, media, registration and December are preserved',()=>{
 const before=execFileSync('git',['show',`${base}:app/page.tsx`]).toString();const after=historicalText('app/page.tsx');
 for(const pattern of [/const testimonials3 = \[[\s\S]*?\];/,/const testimonials4 = \[[\s\S]*?\];/,/const echoItems = \[[\s\S]*?\];/,/const handleSubmit = async[\s\S]*?const inputStyle/,/Warriors don&rsquo;t retreat.<br \/>They reload\./]) assert.equal(after.match(pattern)?.[0],before.match(pattern)?.[0]);
 for(const f of execFileSync('git',['ls-tree','-r','--name-only',base]).toString().trim().split('\n').filter(f=>f.startsWith('app/workshop/')||f.startsWith('app/lib/')||f.startsWith('app/api/')||f.startsWith('public/'))) {
 if(f==='app/api/fbf-registration/route.ts')continue;
 assert.ok(beforeArtwork(f,readFileSync(f)).equals(execFileSync('git',['show',`${base}:${f}`],{maxBuffer:30*1024*1024})),f);
 }
});
