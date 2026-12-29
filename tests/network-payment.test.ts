import {verifiedJanuaryChanges} from './jan13-preservation.ts';
import test from 'node:test';
import {beforeWorkshopSms,smsChanged,smsTests,verifySmsAdded} from './workshop-sms-preservation.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { beforeNetworkPayment, networkBase } from './network-payment-preservation.ts';

const page = readFileSync(new URL('../app/network/page.tsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../app/network/page.module.css', import.meta.url), 'utf8');

test('only the approved Network markup and additive pricing CSS change runtime bytes', () => {
  const source = (path: string) => execFileSync('git', ['show', `${networkBase}:${path}`], {maxBuffer:64*1024*1024});
  const original = source('app/network/page.tsx').toString();
  const badges = original.match(/            <div className={styles.tagRow}>[\s\S]*?            <\/div>\r\n/)![0];
  const price = original.match(/            <div className={styles.priceRow}>[\s\S]*?            <\/div>\r\n/)![0];
  assert.equal(page.replace(/            <fieldset[\s\S]*?            <\/fieldset>\r\n/, price), original.replace(badges, '\r\n'));
  const addedCss = css.slice(css.indexOf('.billingSelector {'), css.indexOf('.priceRow {'));
  assert.equal(css.replace(addedCss, '').replace('.priceRow {\n  display: flex;\n  align-items: flex-end;\n', '.priceRow {\r\n  display: flex;\r\n  align-items: flex-end;\r\n'), source('app/network/page.module.css').toString());
  const files = execFileSync('git', ['ls-tree', '-r', '--name-only', networkBase], {encoding:'utf8'}).trim().split('\n');
  for (const file of files.filter(f => !f.startsWith('tests/'))) {
    assert.deepEqual(beforeNetworkPayment(file, readFileSync(file)), source(file), file);
  }
  const changed = execFileSync('git', ['diff', '--name-only', networkBase], {encoding:'utf8'}).trim().split('\n').filter(Boolean);
  const added = execFileSync('git', ['ls-files', '--others', '--exclude-standard'], {encoding:'utf8'}).trim().split('\n').filter(Boolean);
  const allowed = [...verifiedJanuaryChanges(), 'app/network/page.tsx', 'app/network/page.module.css', 'tests/network-payment.test.ts', 'tests/network-payment-preservation.ts', 'tests/workshop-disclaimer-preservation.ts', 'tests/workshop-disclaimer.test.ts'];
  assert.ok([...changed, ...added].every(f => allowed.includes(f)||smsChanged.includes(f)||smsTests.includes(f)), JSON.stringify({changed, added}));
});

test('removes only the intro badges, not the introduction or membership benefits', () => {
  assert.doesNotMatch(page, /<div className={styles.tagRow}>/);
  assert.match(page, /eyebrow="What Is The Kingdom Intel Network"/);
  assert.match(page, /<li>Weekly mentorship with Christian business leaders<\/li>/);
});

test('Network offers native keyboard-accessible monthly and six-month billing choices', () => {
  assert.match(page, /<fieldset className={styles.billingSelector}>/);
  assert.match(page, /<legend[^>]*>Billing options<\/legend>/);
  assert.match(page, /type="radio" name="network-billing" id="network-monthly" defaultChecked/);
  assert.match(page, /type="radio" name="network-billing" id="network-six-month"/);
  assert.match(page, /<strong>\$197<\/strong>[\s\S]*?<span>per month<\/span>/);
  assert.match(page, /<strong>\$997<\/strong>[\s\S]*?<span>every 6 months<\/span>/);
  assert.match(page, /Billed monthly\.<\/p>/);
  assert.match(page, /Billed \$997 every 6 months\.<\/p>/);
  assert.doesNotMatch(page, /Select this option at checkout/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /:checked ~ \.sixMonthPrice/);
  assert.match(page, /const paymentUrl = "https:\/\/vault\.fbfmastery\.com\/checkout\/network";/);
  assert.doesNotMatch(page, /one month free|6 months paid in full/i);
});

test('billing selection uses one sliding indicator in a rectangular track with reduced motion', () => {
  assert.match(page, /className={styles.billingTrack} aria-hidden="true"/);
  assert.match(page, /className={styles.billingIndicator}/);
  const billingCss = css.slice(css.indexOf('.billingSelector {'), css.indexOf('.priceRow {'));
  assert.match(billingCss, /transition: transform 220ms ease/);
  assert.match(billingCss, /transform: translateX\(100%\)/);
  assert.match(billingCss, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(billingCss, /999px/);
  assert.doesNotMatch(page, /type="range"/);
});

test('slider follow-up preserves immediate main outside approved copy and billing styles', () => {
  const base = 'abe7afc765ee1897e2bdef2300b7b0c2199ae0cb';
  const source = (path: string) => execFileSync('git', ['show', `${base}:${path}`]).toString();
  const indicator = '              <span className={styles.billingTrack} aria-hidden="true">\r\n                <span className={styles.billingIndicator} />\r\n              </span>\r\n';
  assert.equal(page.replace(indicator, '')
    .replace('Billed monthly.</p>', 'Billed monthly. Select this option at checkout.</p>')
    .replace('Billed $997 every 6 months.</p>', 'Billed $997 every 6 months. Select this option at checkout.</p>'), source('app/network/page.tsx'));
  const outsideBilling = (text: string) => text.replace(/\.billingSelector \{[\s\S]*?(?=\.priceRow \{)/, '');
  assert.equal(outsideBilling(css), outsideBilling(source('app/network/page.module.css')));
  const files = execFileSync('git', ['ls-tree', '-r', '--name-only', base], {encoding:'utf8'}).trim().split('\n');
  const allowed = [...verifiedJanuaryChanges(), 'app/network/page.tsx', 'app/network/page.module.css', 'tests/network-payment.test.ts', 'tests/network-payment-preservation.ts'];
  verifySmsAdded();
  for (const file of files.filter(f => !allowed.includes(f)&&!smsTests.includes(f))) {
    assert.equal(beforeWorkshopSms(file,readFileSync(file)).toString('base64'), execFileSync('git', ['show', `${base}:${file}`], {maxBuffer:64*1024*1024}).toString('base64'), file);
  }
});
