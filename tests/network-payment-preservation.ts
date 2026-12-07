import assert from 'node:assert/strict';
import {beforeWorkshopSms} from './workshop-sms-preservation.ts';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

export const networkBase = '923e831273172bada15bd01db7672cf41ad0cdba';
const approved: Record<string, string> = {
  'app/network/page.tsx': '149b1605b5823f17c1af1358c1152f7d5284e1673585877a8530d20068bb3341',
  'app/network/page.module.css': '7887fdb27820b83f0d59964d74fd699de23e3195ddd5c45d46feb0becf39a5cd',
};

export function beforeNetworkPayment(path: string, bytes: Buffer): Buffer {
  bytes=beforeWorkshopSms(path,bytes);
  if (!approved[path]) return bytes;
  const original = execFileSync('git', ['show', `${networkBase}:${path}`]);
  if (bytes.equals(original)) return bytes;
  assert.equal(createHash('sha256').update(bytes).digest('hex'), approved[path], path);
  return original;
}