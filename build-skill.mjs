import {copyFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const root=dirname(fileURLToPath(import.meta.url));
const target=join(root,'skills','travel-perks');
mkdirSync(target,{recursive:true});
for(const name of ['catalog.json','matcher.mjs','ledger.mjs','onboarding.mjs','travel-scope.mjs'])copyFileSync(join(root,name),join(target,name));
console.log('Bundled travel-perks rules and runtime modules.');
