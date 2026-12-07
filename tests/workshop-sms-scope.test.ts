import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';
import {beforeWorkshopSms,verifySmsAdded} from './workshop-sms-preservation.ts';
test('SMS scope preserves every other runtime byte on active production source',()=>{
 const base='c83ac015dc372880814020a87c2fa14c2d5abbc9';
 const paths=execFileSync('git',['ls-tree','-r','--name-only',base],{encoding:'utf8'}).trim().split('\n');
 for(const path of paths.filter(p=>!p.startsWith('tests/')))assert.deepEqual(beforeWorkshopSms(path,readFileSync(path)),execFileSync('git',['show',base+':'+path],{maxBuffer:64*1024*1024}),path);
 verifySmsAdded();
});
