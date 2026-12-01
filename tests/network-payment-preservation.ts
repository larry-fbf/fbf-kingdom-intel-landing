import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

export const networkBase = '923e831273172bada15bd01db7672cf41ad0cdba';
const approved: Record<string, string> = {
  'app/network/page.tsx': 'af02e73780887787a19e85efbbe30a266369fc60c1dda38f5d48d3c0c1910a73',
  'app/network/page.module.css': 'ae8346d6742edc01dba3e654ff345bf682d7001174d74bee9d763ae117077421',
};

export function beforeNetworkPayment(path: string, bytes: Buffer): Buffer {
  if (!approved[path]) return bytes;
  const original = execFileSync('git', ['show', `${networkBase}:${path}`]);
  if (bytes.equals(original)) return bytes;
  assert.equal(createHash('sha256').update(bytes).digest('hex'), approved[path], path);
  return original;
}