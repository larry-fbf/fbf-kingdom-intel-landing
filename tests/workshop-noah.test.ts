import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('approved Noah invitation conceals the answer and preserves the event',()=>{
 const landing=readFileSync('app/workshop/WorkshopLanding.tsx','utf8');
 const metadata=readFileSync('app/workshop/page.tsx','utf8');
 for(const text of ['A God-sized vision shouldn’t feel out of reach because of debt.','Do you have a business to build but feel like debt is the only way?','What other people say.','Consider your growth decisions through faith and stewardship.','See a different way forward.','Explore possibilities for your business before making debt the plan.']) assert.ok(landing.includes(text),text);
 assert.ok(metadata.includes('A God-sized vision shouldn’t feel out of reach because of debt.'));
 assert.doesNotMatch(landing+metadata,/wise counsel|trusted relationships|building relationships|Build with counsel|Not in isolation|OPW|Other People’s Wisdom|—/i);
 assert.match(landing,/Your business is a mission field. How you build it matters./);
 assert.ok(landing.includes("<h2>King's don't borrow, they distribute!</h2>"));
 assert.doesNotMatch(landing,/Commit your work to the LORD|Proverbs 16:3/);
 const css=readFileSync('app/workshop/build-without-borrowing.module.css','utf8');
 assert.ok(css.includes('.conviction { padding:64px 20px; background:linear-gradient(115deg,#350606 0%,#6b0808 100%);'));
 assert.ok(!css.includes('.dark .button,'));
});
