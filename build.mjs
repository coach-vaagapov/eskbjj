import fs from 'fs';import {build} from 'esbuild';
const i18n=fs.readFileSync('src/i18n-base.js','utf8').trim()+'\n'+fs.readFileSync('src/i18n-extra.js','utf8');
const core=fs.readFileSync('src/core.js','utf8').replace('__I18N__',()=>i18n);
fs.writeFileSync('src/app-core.js','/* сгенерировано build.mjs, не редактировать вручную */\n'+core+'\n'+fs.readFileSync('src/extra.js','utf8'));
const common={bundle:true,format:'iife',target:['es2020'],legalComments:'none',logLevel:'warning'};
await build({...common,entryPoints:['src/entry-fb.js'],outfile:'docs/app.js',minify:true});
await build({...common,entryPoints:['src/entry-mock.js'],outfile:'test/app.js',minify:false});
for(const f of ['index.html','icon.png','icon-192.png','apple-touch-icon.png','manifest.webmanifest'])if(fs.existsSync('docs/'+f))fs.copyFileSync('docs/'+f,'test/'+f);
console.log('built',fs.statSync('docs/app.js').size,'bytes');
