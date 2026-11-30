import {beforeArtwork} from './masterclass-artwork-preservation.ts';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const raw=readFileSync('tests/fixtures/masterclass-reset-edits.json','utf8');
assert.equal(createHash('sha256').update(raw).digest('hex'),'dc396018c568cd667d35080c6c97a98f389005b3462092e507f5e314e3289cf1');
const edits=JSON.parse(raw);
export function beforeReset(path:string,bytes:Buffer):Buffer {
 bytes=beforeArtwork(path,bytes);
 if(path==='app/layout.tsx')bytes=Buffer.from(bytes.toString().replace(mobileGapCss,''));
 const e=edits[path];if(!e)return bytes;
 if(bytes.equals(Buffer.from(e.before)))return bytes;
 assert.equal(createHash('sha256').update(bytes).digest('hex'),e.sha256,`exact reviewed reset edit: ${path}`);
 return Buffer.from(e.before);
}
export const mobileGapCss=[
 '',
 '  /* Homepage: remove stacked bottom space and the already-empty event-bar gap. */',
 '  .hero-section { padding-bottom: 0 !important; }',
 '  .hero-text-col { padding-bottom: 32px; }',
 '  .hero-event-bar { margin-top: 0; padding-top: 0; border-top: 0; }',
 '  .vsl-mobile-override { padding-top: 32px !important; }',
 '',
].join('\r\n');
