import {verifiedJanuaryChanges} from './jan13-preservation.ts';
import test from 'node:test';
import {smsAdded,verifySmsAdded} from './workshop-sms-preservation.ts';
import {beforeNetworkPayment} from './network-payment-preservation.ts';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const base='6d6c04ca590310e4ec8100b9b336188b7574c508';
const path='app/workshop/WorkshopLanding.tsx';
const removed='<p>These stories describe their broader Fueled By Fire experience, not this workshop or a promised result.</p>';
const verse='<h2>“Commit your work to the LORD, and your plans will be established.”</h2><div className={styles.divider} /><p>Proverbs 16:3</p>';
const replacement="<h2>King's don't borrow, they distribute!</h2><div className={styles.divider} />";
test('only the requested disclaimer removal and exact conviction replacement change immediate main',()=>{
 const original=execFileSync('git',['show',`${base}:${path}`]);
 assert.equal(original.toString().split(removed).length,2);
 assert.equal(original.toString().split(verse).length,2);
 assert.deepEqual(readFileSync(path),Buffer.from(original.toString().replace(removed,'').replace(verse,replacement)));
});
test('all other runtime files and assets are byte-identical to immediate main',()=>{
 const files=execFileSync('git',['ls-tree','-r','--name-only',base],{encoding:'utf8'}).trim().split('\n');
 for(const file of files.filter(f=>f!==path&&!f.startsWith('tests/'))){
  assert.deepEqual(beforeNetworkPayment(file,readFileSync(file)),execFileSync('git',['show',`${base}:${file}`],{maxBuffer:64*1024*1024}),file);
 }
 const added=execFileSync('git',['ls-files','--others','--exclude-standard'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
 verifySmsAdded();
 const january=verifiedJanuaryChanges();
 assert.ok(added.every(f=>f.startsWith('tests/')||smsAdded.includes(f)||january.includes(f)),`Unexpected additions: ${added}`);
});
