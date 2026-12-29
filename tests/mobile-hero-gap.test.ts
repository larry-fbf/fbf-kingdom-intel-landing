import {historicalText} from './jan13-preservation.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {mobileGapCss} from './masterclass-reset-preservation.ts';
test('mobile gap correction is exactly the approved CSS insertion, with desktop and copy untouched',()=>{
 const base=execFileSync('git',['show','049a53f3189680df791dc91af3903148dd07c541:app/layout.tsx']).toString();
 const anchor='  section > div { padding-left: 20px !important; padding-right: 20px !important; }\r\n';
 assert.equal(historicalText('app/layout.tsx'),base.replace(anchor,anchor+mobileGapCss));
 assert.ok(base.indexOf(anchor)>base.indexOf('@media (max-width: 768px)'));
 assert.equal(historicalText('app/page.tsx'),execFileSync('git',['show','049a53f3189680df791dc91af3903148dd07c541:app/page.tsx']).toString());
});
