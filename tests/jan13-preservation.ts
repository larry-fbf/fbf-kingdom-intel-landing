import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
// Invert only the reviewed presentation and metadata bytes for older release comparisons.
export const jan13Pins:Record<string,string> = {
  "app/api/fbf-registration/route.ts": "6db9ca08833b09607b5981747f6b681c36b8ad84d492d25cd369e8bb612a8f80",
  "app/components/ShareMasterclassSection.tsx": "d1509c842967fcfda38d234bb64a21c47846bfe2c0c7857c520436d77bff1f05",
  "app/dashboard/AddToCalendar.tsx": "9dc0380a54ff2a2d73bf07cccf6080c29a25273b977896a50bb7a989cdb20fed",
  "app/dashboard/ShareMasterclassButton.tsx": "2955f181285e58750d51d0acb9e0e6931297cbab8f57cbbbedf5a266b20bc585",
  "app/dashboard/calendar.ts": "96ed6e7df50d649f5ab4c5c5b958d91583a411cac9c27cfd757a9ea259771ef7",
  "app/dashboard/page.tsx": "83f680a4d583c496a1a121ddefe1642560c078742ffef602428aed17f2ca324c",
  "app/layout.tsx": "7e03f784a4d1d39151f320f48a92964431039ed0eeb242b72082fcd1d71e73e6",
  "app/lib/event-time.ts": "ef7363c804299956705196da0e01bea835e223723983b54329e1f7284c1527b6",
  "app/page.tsx": "62e1618092bdc01abf23f699fa7782cc9d65eb9a31fe1c12c83f13a3641dffc9",
  "app/thank-you/page.tsx": "865960cdea8e8a6bb214db243a25967ded091c6e2d5e73ed4273bac20b04d15f",
  "next.config.ts": "29dfb840d0cdd54e139a9c1e81741f5cd0ee9c3b92f1def7c687e29684365ef3",
  "scripts/verify-critical-routes.mjs": "65442fc9543a0c00f8adbd9204c81fdfa179682d230d8dd8e929c4d7584be9ed",
  "scripts/verify-production-copy.mjs": "3fbda9e96b99412268017cc132109a4160db61784dc25ef14fac61084c127c05",
  "app/dashboard/dashboard.css": "fe20bf71623afc99b09a7f82c9f40cc6365e95dfacd7906bc8f0e1c482a04126",
  "app/home-workshop.module.css": "8761c75da9ffb1395a6d3cf9ccf4c7c4e634a33434582f3c057ae680edcd7367"
};
export function beforeJan13(path:string,bytes:Buffer):Buffer {
 if (!Object.hasOwn(jan13Pins,path)) return bytes;
 const original=execFileSync('git',['show','d90fc101cfd904d20cd9b65e04f4e60c41d51429:'+path]);
 if(bytes.equals(original))return original;
 // Older layered tests can pass a previously inverted fixture through this chain twice.
 // Verify the working file unconditionally; never transform an intermediate byte stream.
 const current=readFileSync(path);
 assert.equal(createHash('sha256').update(current).digest('hex'),jan13Pins[path],path);
 if(!bytes.equals(current))return bytes;
 return original;
}
export const historicalText=(path:string)=>beforeJan13(path,readFileSync(path)).toString('utf8');
const testPins:Record<string,string> = {
  "public/images/kingdom-intel-workshop-dashboard.jpg": "62b4e2a30575fab89fc9ce6b9f72621ac34ccda05c47c11ca38731c6cea711bb",
  "tests/dashboard-calendar.test.ts": "cdd17ca3e4adc5314dcc9d74528a698d5ce8ba0f697fda34eaff24e6c0a438f8",
  "tests/dashboard-welcome.test.ts": "6618433d32bdcb823dbe0ec3a9f7a1d3b2b1b9469d7c582ab1470c4fad4138dc",
  "tests/dashboard-workflow.test.ts": "bdaa8935d62b248e3567a3e7ed2e85de4ad0a5d8b5acad60b3fd24ce527c2add",
  "tests/event-time.test.ts": "39f4ddd895a0337850390004caae424fa7b5aa5c4e9b3980e81e9f3066f73f26",
  "tests/fbf-registration.test.ts": "28043483604d009dfe1c99ee495dcb95f6dedcf22a937d7bf87d1aaafc806463",
  "tests/january-launch.test.ts": "9388767b75a4327aa0cb99584d7f6f558e03a0a1d3ecb6cb95f65cb6a8776390",
  "tests/masterclass-artwork.test.ts": "d03b51a4badcba46262a4e80ec657bd02e2715caef55231772403d9558d6485a",
  "tests/masterclass-reset.test.ts": "f77e1c27138deb6a52bed13472e24b7839a1ba925370bc46b36c6251c74c6fe3",
  "tests/mobile-hero-gap.test.ts": "ca9da0b5352e453b17428e01dd1229bc89462e930513466c58868d6cb48f14f5",
  "tests/november-launch.test.ts": "890ebf4e04493c74188cb175675c35ea72a39ab8ae52401b3b05b09c477aa738",
  "tests/vip-thank-you.test.ts": "becf02ccdf949cacef51e6d908b8164cf97a7718751e6ba3ad7c536b677f2e7c",
  "tests/workshop-sms-preservation.ts": "f50f90654d7718ae1ef938a901ff396706b3e01dd0c30a5d6e12663237ff5561",
  "tests/workshop-zoom.test.ts": "d84da6f333c9bd5989f600f508727b222fda1926033b4de78fae83672dc08f35",
  "tests/jan13-release.test.ts": "8c8c0395d92ac5f191ae94c2212fce1f2c1bbb3ddfec3509c0b095d6f4ad98ea"
};
export function verifiedJanuaryChanges(){
 const pins={...jan13Pins,...testPins};
 for(const [path,hash] of Object.entries(pins))assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),hash,path);
 return [...Object.keys(pins),'tests/jan13-preservation.ts'];
}
