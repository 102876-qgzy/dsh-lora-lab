#!/usr/bin/env node
import {readFile,writeFile} from 'node:fs/promises';
import {LlamaLocal,runExperiment} from '../src/lab.js';
import {renderReport,renderSearchReport} from '../src/report.js';
import {searchWeights} from '../src/search.js';
const [action,...args]=process.argv.slice(2);
const signal=AbortSignal.any([AbortSignal.timeout(15*60*1000)]);
try {
  const get=(name,fallback)=>{const i=args.indexOf(name);if(i<0)return fallback;if(!args[i+1]||args[i+1].startsWith('--'))throw Error('Missing argument for '+name);return args[i+1];};
  if(action==='inspect')console.log(JSON.stringify(await new LlamaLocal({endpoint:get('--endpoint'),signal}).inspect(),null,2));
  else if(action==='run'){
    const file=get('--config');if(!file)throw Error('Specify --config');
    const data=await readFile(file,'utf8');if(data.length>240000)throw Error('Config too large');
    const result=await runExperiment(new LlamaLocal({endpoint:get('--endpoint'),signal}),JSON.parse(data),{signal,onRun:(r,i,n)=>console.error(i+'/'+n,r.case,r.variant,r.error??'OK')});
    const out=get('--out');if(out)await writeFile(out,JSON.stringify(result,null,2),{flag:'wx'});else console.log(JSON.stringify(result,null,2));
    const html=get('--html');if(html)await writeFile(html,renderReport(result),{flag:'wx'});
    if(!result.valid)process.exitCode=2;
    console.error(JSON.stringify(result.summary,null,2));
  }else if(action==='search'){
    const file=get('--config');if(!file)throw Error('Specify --config');
    const data=await readFile(file,'utf8');if(data.length>240000)throw Error('Config too large');
    const result=await searchWeights(new LlamaLocal({endpoint:get('--endpoint'),signal}),JSON.parse(data),{signal,onProgress:p=>console.error(p.phase,p.generations+'/'+p.maxGenerations)});
    const out=get('--out');if(out)await writeFile(out,JSON.stringify(result,null,2),{flag:'wx'});else console.log(JSON.stringify(result,null,2));
    const html=get('--html');if(html)await writeFile(html,renderSearchReport(result),{flag:'wx'});
    if(!result.valid)process.exitCode=2;
    console.error(JSON.stringify({recommendation:result.recommendation,interactions:result.interactions},null,2));
  }else if(action==='report'){
    const result=JSON.parse(await readFile(get('--input'),'utf8'));
    await writeFile(get('--html'),result.kind==='lora-weight-search'?renderSearchReport(result):renderReport(result),{flag:'wx'});
  }else console.log('dsh-lora-lab inspect [--endpoint http://127.0.0.1:8080]\ndsh-lora-lab run --config experiment.json [--endpoint URL] [--out result.json] [--html report.html]\ndsh-lora-lab search --config search.json [--endpoint URL] [--out result.json] [--html report.html]\ndsh-lora-lab report --input result.json --html report.html');
}catch(e){console.error(e.message);process.exitCode=1;}
