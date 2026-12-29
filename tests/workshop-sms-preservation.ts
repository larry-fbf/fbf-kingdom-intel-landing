import {beforeJan13} from './jan13-preservation.ts';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const pins:Record<string,string>=JSON.parse(readFileSync('tests/fixtures/workshop-sms-pins.json','utf8'));
export const smsAdded=['app/lib/workshop-sms.ts','app/lib/workshop-sms-copy.ts'];
export const smsChanged=Object.keys(pins);
export const smsTests=['tests/workshop-disclaimer.test.ts','tests/workshop-registration.test.ts','tests/workshop-confirmation.test.ts','tests/workshop-sms.test.ts','tests/workshop-sms-route.test.ts','tests/workshop-sms-preservation.ts','tests/workshop-sms-scope.test.ts','tests/fixtures/workshop-sms-pins.json'];
export function beforeWorkshopSms(path:string,bytes:Buffer):Buffer {
 bytes=beforeJan13(path,bytes);
 if(!pins[path])return bytes;
 assert.ok(!smsAdded.includes(path),'new module has no historical bytes');
 const original=execFileSync('git',['show',`c83ac015dc372880814020a87c2fa14c2d5abbc9:${path}`]);
 if(bytes.equals(original))return bytes;
 assert.equal(createHash('sha256').update(bytes).digest('hex'),pins[path],path);
 return original;
}
export function verifySmsAdded(){for(const path of smsAdded)assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),pins[path],path);}
