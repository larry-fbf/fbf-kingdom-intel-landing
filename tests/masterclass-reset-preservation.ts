import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const raw=readFileSync('tests/fixtures/masterclass-reset-edits.json','utf8');
assert.equal(createHash('sha256').update(raw).digest('hex'),'dc396018c568cd667d35080c6c97a98f389005b3462092e507f5e314e3289cf1');
const edits=JSON.parse(raw);
export function beforeReset(path:string,bytes:Buffer):Buffer {
 const e=edits[path];if(!e)return bytes;
 if(bytes.equals(Buffer.from(e.before)))return bytes;
 assert.equal(createHash('sha256').update(bytes).digest('hex'),e.sha256,`exact reviewed reset edit: ${path}`);
 return Buffer.from(e.before);
}
