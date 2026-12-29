import {readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const run=(...args)=>execFileSync(process.execPath,args,{stdio:'inherit'});
for(const dir of ['dist','tools','server','tests'])for(const f of readdirSync(dir))if(/\.[cm]?js$/.test(f))run('--check',dir+'/'+f);
run('tools/build-server.mjs');
for(const file of readdirSync('tests').filter(f=>/\.[cm]?js$/.test(f)).sort())run('tests/'+file);
