import {randomUUID} from 'node:crypto';
import {LlamaLocal,localEndpoint,runExperiment} from './lab.js';
import {searchWeights} from './search.js';
import {renderReport,renderSearchReport} from './report.js';
import {readFile} from 'node:fs/promises';

export function createNativeJobs({clientFactory=options=>new LlamaLocal(options),deadlineMs=15*60*1000}={}){
 let job=null,inspecting=false,closed=false;
 const lifetime=new AbortController();
 const busy=()=>job?.state==='running'||inspecting;
 const assertOpen=()=>{if(closed)throw Error('Plugin disposed');};
 async function request(action,data={}){
  assertOpen();
  if(action==='session')return {activeJob:job?.state==='running'||job?.state==='done'?job.id:null};
  if(action==='example')return JSON.parse(await readFile(new URL('../examples/search.json',import.meta.url),'utf8'));
  if(action==='inspect'){
   if(busy())throw Error('Another operation is running');
   const endpoint=localEndpoint(data.endpoint);inspecting=true;
   try{return await clientFactory({endpoint,timeoutMs:10000,signal:lifetime.signal}).inspect();}finally{inspecting=false;}
  }
  if(action==='start'){
   if(busy())throw Error('Another operation is running');
   if(!['compare','search'].includes(data.kind)||!data.config||typeof data.config!=='object')throw Error('Invalid job config');
   const endpoint=localEndpoint(data.endpoint),controller=new AbortController();
   const signal=AbortSignal.any([controller.signal,lifetime.signal,AbortSignal.timeout(deadlineMs)]);
   const j={id:randomUUID(),kind:data.kind,state:'running',progress:{done:0,total:null,phase:'准备'},result:null,error:null,controller};
   job=j;
   void(async()=>{
    try{
     const client=clientFactory({endpoint,signal});
     const result=j.kind==='search'?await searchWeights(client,data.config,{signal,onProgress:p=>{j.progress={done:p.generations,total:p.maxGenerations,phase:p.phase};}}):await runExperiment(client,data.config,{signal,onRun:(_r,done,total)=>{j.progress={done,total,phase:'compare'};}});
     signal.throwIfAborted();j.result=result;j.state='done';j.progress.phase='完成';
    }catch(e){j.state=controller.signal.aborted?'cancelled':'error';j.error=controller.signal.aborted?'已取消':String(e?.message??e).slice(0,300);}
   })();
   return {id:j.id};
  }
  if(!job||job.id!==data.id)throw Error('Job not found');
  if(action==='poll')return {id:job.id,kind:job.kind,state:job.state,progress:job.progress,result:job.result,error:job.error};
  if(action==='cancel'){if(job.state==='running'){job.controller.abort();job.progress.phase='正在取消';}return {state:job.state};}
  if(action==='report'){if(job.state!=='done')throw Error('No completed report');return {html:job.kind==='search'?renderSearchReport(job.result):renderReport(job.result)};}
  throw Error('Unsupported action');
 }
 return {request,close(){closed=true;lifetime.abort();job?.controller.abort();job=null;}};
}
