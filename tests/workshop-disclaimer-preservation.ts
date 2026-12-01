import assert from 'node:assert/strict';
import {beforeNetworkPayment} from './network-payment-preservation.ts';
import {execFileSync} from 'node:child_process';
const landing='app/workshop/WorkshopLanding.tsx';
const paragraph='<p>These stories describe their broader Fueled By Fire experience, not this workshop or a promised result.</p>';
const verse='<h2>“Commit your work to the LORD, and your plans will be established.”</h2><div className={styles.divider} /><p>Proverbs 16:3</p>';
const replacement="<h2>King's don't borrow, they distribute!</h2><div className={styles.divider} />";
// Exact inverse for historical guards; never normalize unrelated text or line endings.
export function beforeDisclaimerRemoval(path:string,bytes:Buffer):Buffer {
 bytes=beforeNetworkPayment(path,bytes);
 if(path!==landing)return bytes;
 const original=execFileSync('git',['show',`6d6c04ca590310e4ec8100b9b336188b7574c508:${landing}`]);
 if(bytes.equals(original))return bytes; // Historical chains can visit this inverse twice.
 assert.equal(original.toString().split(paragraph).length,2);
 assert.equal(original.toString().split(verse).length,2);
 assert.deepEqual(bytes,Buffer.from(original.toString().replace(paragraph,'').replace(verse,replacement)),path);
 return original;
}
