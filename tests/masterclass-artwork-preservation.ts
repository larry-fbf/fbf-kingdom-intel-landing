import assert from 'node:assert/strict';
import {beforeDisclaimerRemoval} from './workshop-disclaimer-preservation.ts';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
export const artworkBase='be36ed861ef388c6f4f5729b5685edcae3f6acde';
// Only these two owner-authorized raster replacements may bypass historical media equality.
export const artworkHashes:Record<string,string>={
 'public/images/kingdom-intel-dashboard-header.jpg':'f028003b7314fe45ebb8a3b90bbf0f7e078f27db66f0737c1496711eb3bf1176',
 'public/images/og-share.jpg':'11b313de2b9af103545a546b0d7fd1dd3c421eda4e1889f00c1fa1ef977653f9',
};
export function beforeArtwork(path:string,bytes:Buffer):Buffer {
 bytes=beforeDisclaimerRemoval(path,bytes);
 if(path==='app/dashboard/page.tsx'){
  // Reverse only the approved event-name alignment; the original full-page hash remains enforced.
  bytes=Buffer.from(bytes.toString().replace('<p className="join-label" style={{ textAlign: "center" }}>The Ultimate Life &amp; Business Reset</p>','<p className="join-label">The Ultimate Life &amp; Business Reset</p>'));
  // Historical guards can call beforeReset twice; accept only the pinned pre-reset output.
  if(createHash('sha256').update(bytes).digest('hex')==='0e7af6ab861843363daa0f83ab06917878664685d1bd30a145c206d5cb2a9b97')return bytes;
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'8289e66ba066fb52556be3be24401b38822417a25ab5bc27a8bfab037f3c5053','exact image-fit-only dashboard edit');
  return Buffer.from(bytes.toString().replace('.hero-image {\n          display: block;\n          width: 100%;\n          height: 100%;\n          object-fit: contain;', '.hero-image {\n          display: block;\n          width: 100%;\n          height: 100%;\n          object-fit: cover;'));
 }
 if(!artworkHashes[path])return bytes;
 assert.equal(createHash('sha256').update(bytes).digest('hex'),artworkHashes[path],`reviewed artwork bytes: ${path}`);
 return execFileSync('git',['show',`${artworkBase}:${path}`],{maxBuffer:32*1024*1024});
}
