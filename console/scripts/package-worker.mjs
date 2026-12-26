// Offline direct-upload packager: no account, credentials, provider calls or deployment.
import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const workerDir=new URL('../worker/',import.meta.url);
const catalogUrl=new URL('../../codevideo/presets/index.json',import.meta.url);
const catalogImport="import styleCatalog from '../../codevideo/presets/index.json' with {type:'json'};";
export function workerModules(){
 const modules=new Map(readdirSync(workerDir,{withFileTypes:true}).filter(x=>x.isFile()&&/^[a-z0-9-]+\.js$/.test(x.name)).map(x=>[x.name,readFileSync(new URL(x.name,workerDir),'utf8')]));
 if(!modules.has('index.js')||modules.has('style-catalog.js'))throw Error('Unexpected worker entry/catalog module');
 const client=modules.get('studio-client.js');
 if(!client||client.split(catalogImport).length!==2)throw Error('Expected exactly one repository catalog import');
 const catalog=readFileSync(catalogUrl,'utf8');JSON.parse(catalog);
 modules.set('studio-client.js',client.replace(catalogImport,"import styleCatalog from './style-catalog.js';"));
 // Preserve JSON parsing semantics, including member names and ordering;
 // the generated upload-only module is never checked into the repository.
 modules.set('style-catalog.js','export default JSON.parse('+JSON.stringify(catalog)+');\n');
 for(const [name,source] of modules)for(const match of source.matchAll(/^import\s+.*?\s+from\s+['"]([^'"]+)['"]/gm)){
  if(name==='discord-setup-entry.js'&&match[1]==='cloudflare:workers')continue;
  if(!match[1].startsWith('./')||!modules.has(match[1].slice(2)))throw Error('Unresolved upload import '+name+': '+match[1]);
 }
 return modules;
}
export function writeWorkerPackage(out){
 const modules=workerModules();
 mkdirSync(out); // Never replace a pre-existing directory or any live source.
 for(const [name,source] of modules)writeFileSync(join(out,name),source,{flag:'wx'});
 return [...modules.keys()];
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 if(process.argv.length!==3)throw Error('Usage: node scripts/package-worker.mjs <new-output-directory>');
 console.log(JSON.stringify({main_module:'index.js',content_type:'application/javascript+module',modules:writeWorkerPackage(resolve(process.argv[2]))}));
}
