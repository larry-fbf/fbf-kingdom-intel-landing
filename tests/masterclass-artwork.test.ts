import {historicalText} from './jan13-preservation.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import sharp from 'sharp';
import {artworkBase,artworkHashes,beforeArtwork} from './masterclass-artwork-preservation.ts';
test('centering changes only the event-name eyebrow on the reviewed dashboard',()=>{
 const page=historicalText('app/dashboard/page.tsx');
 const centered='<p className="join-label" style={{ textAlign: "center" }}>The Ultimate Life &amp; Business Reset</p>';
 assert.equal(page.split(centered).length-1,1);
 assert.equal(page.replace(centered,'<p className="join-label">The Ultimate Life &amp; Business Reset</p>'),execFileSync('git',['show','24af638401dffabfca9d3d9308ba32b21f2cb3bd:app/dashboard/page.tsx']).toString());
});
test('artwork preserves every existing non-test file except two approved JPEGs and exact image-fit rule',()=>{
 for(const path of execFileSync('git',['ls-tree','-r','--name-only',artworkBase]).toString().trim().split('\n').filter(p=>!p.startsWith('tests/'))){
 assert.ok(beforeArtwork(path,readFileSync(path)).equals(execFileSync('git',['show',`${artworkBase}:${path}`],{maxBuffer:64*1024*1024})),path);
 }
});
test('artwork decodes fully at original display and social metadata dimensions',async()=>{
 for(const [path,dimensions] of Object.entries({'public/images/kingdom-intel-dashboard-header.jpg':[1640,924],'public/images/og-share.jpg':[1080,1080]})){
 const m=await sharp(path).metadata();assert.equal(m.format,'jpeg');assert.deepEqual([m.width,m.height],dimensions);await sharp(path).raw().toBuffer();
 assert.throws(()=>beforeArtwork(path,Buffer.from('unreviewed image')));
 }
 assert.equal(Object.keys(artworkHashes).length,2);
});
