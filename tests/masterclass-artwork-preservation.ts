import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
export const artworkBase='be36ed861ef388c6f4f5729b5685edcae3f6acde';
// Only these two owner-authorized raster replacements may bypass historical media equality.
export const artworkHashes:Record<string,string>={
 'public/images/kingdom-intel-dashboard-header.jpg':'f028003b7314fe45ebb8a3b90bbf0f7e078f27db66f0737c1496711eb3bf1176',
 'public/images/og-share.jpg':'11b313de2b9af103545a546b0d7fd1dd3c421eda4e1889f00c1fa1ef977653f9',
};
export function beforeArtwork(path:string,bytes:Buffer):Buffer {
 if(!artworkHashes[path])return bytes;
 assert.equal(createHash('sha256').update(bytes).digest('hex'),artworkHashes[path],`reviewed artwork bytes: ${path}`);
 return execFileSync('git',['show',`${artworkBase}:${path}`],{maxBuffer:32*1024*1024});
}
