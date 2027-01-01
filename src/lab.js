import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const LIMIT = 2_000_000;
const object = x => x && typeof x === 'object' && !Array.isArray(x);
function requireThat(ok, msg) { if (!ok) throw new Error(msg); }
function number(x,min,max,integer=false) { return typeof x==='number' && Number.isFinite(x) && x>=min && x<=max && (!integer || Number.isInteger(x)); }
function string(x,max) { return typeof x==='string' && x.length>0 && x.length<=max; }
function unique(items, key, label) { requireThat(new Set(items.map(key)).size===items.length, 'Duplicate '+label); }
const basename = x => typeof x==='string' ? x.split(/[\\/]/).at(-1) : null;
const stable = x => Array.isArray(x) ? '['+x.map(stable).join(',')+']' : object(x) ? '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}' : JSON.stringify(x);
export const digest = x => createHash('sha256').update(stable(x)).digest('hex');

export function localEndpoint(raw='http://127.0.0.1:8080') {
  let u;
  try { u=new URL(raw); } catch { throw new Error('Invalid localhost URL'); }
  requireThat(['http:','https:'].includes(u.protocol) && ['127.0.0.1','[::1]','localhost'].includes(u.hostname) && !u.username && !u.password && !u.search && !u.hash && u.pathname==='/', 'Only a loopback llama.cpp URL is allowed, without path or credentials');
  // Avoid DNS lookup or host-file overrides for localhost.
  if(u.hostname==='localhost') u.hostname='127.0.0.1';
  return u.origin;
}

export class LlamaLocal {
  constructor({ endpoint, timeoutMs=45000, signal }={}) {
    this.endpoint=localEndpoint(endpoint);
    requireThat(number(timeoutMs,1000,120000,true),'timeoutMs must be 1000..120000');
    this.timeoutMs=timeoutMs; this.signal=signal;
  }
  async request(path, body) {
    const allowed=['/lora-adapters','/props','/v1/models','/completion','/v1/chat/completions'];
    requireThat(allowed.includes(path),'Unsupported API path');
    requireThat(body===undefined || ['/completion','/v1/chat/completions'].includes(path),'No global adapter writes allowed');
    const signal=AbortSignal.any([AbortSignal.timeout(this.timeoutMs),...(this.signal?[this.signal]:[])]);
    const start=performance.now();
    const res=await fetch(this.endpoint+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),redirect:'error',signal});
    if(!res.ok){await res.body?.cancel();throw new Error(path+' HTTP '+res.status);}
    let bytes=0; const chunks=[]; const reader=res.body.getReader();
    try { while(true){ const {done,value}=await reader.read(); if(done)break; bytes+=value.byteLength; if(bytes>LIMIT){await reader.cancel();throw new Error('Response exceeded size limit');}chunks.push(Buffer.from(value));} } finally {reader.releaseLock();}
    let data; try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new Error('Invalid JSON response from '+path);}
    requireThat(!data?.error,'llama.cpp returned an error');
    return {data,latencyMs:Math.round(performance.now()-start)};
  }
  async inspect() {
    const [{data:raw},{data:models},{data:props}]=await Promise.all([this.request('/lora-adapters'),this.request('/v1/models'),this.request('/props')]);
    requireThat(Array.isArray(raw),'Expected array from GET /lora-adapters');
    const adapters=raw.map(a=>{
      requireThat(object(a)&&number(a.id,0,10000,true)&&number(a.scale,-100,100),'Invalid adapter metadata');
      return {id:a.id,name:basename(a.path??a.name),scale:a.scale};
    }).sort((a,b)=>a.id-b.id);
    unique(adapters,a=>a.id,'adapter id');
    const model=models?.data?.[0];
    requireThat(string(model?.id,4096),'No loaded model identified');
    return {model:basename(model.id),modelFile:basename(props?.model_path),build:props?.build_info??null,adapters};
  }
}

function validateRule(rule,mode) {
  requireThat(object(rule),'Each case needs an expectation');
  if(['exact','contains'].includes(rule.type)) requireThat(string(rule.value,2000),'Expected text is required');
  else if(rule.type==='tool') {
    requireThat(mode==='chat'&&string(rule.name,128),'Tool expectation needs chat mode and tool name');
    requireThat(rule.arguments===undefined||object(rule.arguments),'Expected tool arguments must be object');
  } else if(rule.type==='no_tool') requireThat(mode==='chat','no_tool needs chat mode');
  else if(rule.type==='observe') {}
  else throw new Error('Unknown expectation type');
}
export function validateExperiment(input,adapters,{searchBatch=false}={}) {
  requireThat(object(input),'Experiment must be an object');
  const {cases,variants}=input;
  requireThat(Array.isArray(cases)&&cases.length>=1&&cases.length<=20,'Use 1..20 cases');
  requireThat(Array.isArray(variants)&&variants.length>=(searchBatch?1:2)&&variants.length<=12,'Use 2..12 variants (search batches may contain one)');
  const seed=input.seed??42, maxTokens=input.maxTokens??96, repeats=input.repeats??1;
  requireThat(number(seed,0,2147483600,true)&&number(maxTokens,1,512,true)&&number(repeats,1,3,true),'Invalid seed, maxTokens (1..512) or repeats (1..3)');
  requireThat(cases.length*variants.length*repeats<=120,'Maximum 120 generations per experiment');
  const ids=adapters.map(a=>a.id);
  requireThat(ids.length>0,'No loaded LoRA adapters');
  requireThat(ids.length<=64,'Too many loaded adapters');
  const v=variants.map(variant=>{
    requireThat(object(variant)&&string(variant.name,80)&&Array.isArray(variant.lora),'Variant requires name and LoRA scale array');
    unique(variant.lora,a=>a?.id,'LoRA id');
    for(const a of variant.lora)requireThat(object(a)&&ids.includes(a.id)&&number(a.scale,0,2),'Unknown adapter or scale outside 0..2');
    return {name:variant.name,lora:ids.map(id=>({id,scale:variant.lora.find(a=>a.id===id)?.scale??0}))};
  });
  unique(v,x=>x.name,'variant name');
  if(!searchBatch)requireThat(v.some(x=>x.lora.every(a=>a.scale===0)),'Include an all-zero baseline');
  requireThat(new Set(v.map(x=>digest(x.lora))).size===v.length,'Duplicate weight combinations');
  const c=cases.map(item=>{
    requireThat(object(item)&&string(item.id,80),'Case needs id');
    const mode=item.mode??'completion';
    requireThat(['completion','chat'].includes(mode),'Invalid case mode');
    validateRule(item.expect,mode);
    if(mode==='completion'){
      requireThat(string(item.prompt,12000),'Completion needs prompt');
      return {id:item.id,mode,prompt:item.prompt,expect:item.expect};
    }
    requireThat(Array.isArray(item.messages)&&item.messages.length>=1&&item.messages.length<=12,'Chat needs messages');
    for(const m of item.messages)requireThat(object(m)&&['system','user','assistant'].includes(m.role)&&string(m.content,12000),'Unsupported chat message');
    requireThat(JSON.stringify(item.messages).length<=24000,'Chat is too long');
    const tools=item.tools??[];
    requireThat(Array.isArray(tools)&&tools.length<=8&&JSON.stringify(tools).length<=12000,'Too many/large tools');
    for(const t of tools)requireThat(t?.type==='function'&&string(t.function?.name,128)&&object(t.function?.parameters),'Invalid function schema');
    return {id:item.id,mode,messages:item.messages.map(({role,content})=>({role,content})),tools,expect:item.expect};
  });
  unique(c,x=>x.id,'case id');
  return {seed,maxTokens,repeats,cases:c,variants:v};
}
function tokenEvidence(value) {
  if(!object(value))return null;
  const token=p=>({token:typeof p?.token==='string'?p.token.slice(0,300):null,logprob:Number.isFinite(p?.logprob)?p.logprob:null});
  return {...token(value),top_logprobs:Array.isArray(value.top_logprobs)?value.top_logprobs.slice(0,3).map(token):[]};
}
export function verifyAppliedScales(requested, echoed) {
  if (echoed===undefined || echoed===null) return 'not-reported';
  requireThat(Array.isArray(echoed),'Invalid reported LoRA settings');
  const resolved=new Map();
  for(const a of echoed){
    requireThat(object(a)&&number(a.id,0,10000,true)&&number(a.scale,-100,100)&&!resolved.has(a.id),'Invalid reported LoRA adapter');
    resolved.set(a.id,a.scale);
  }
  // llama.cpp may omit inactive adapters; omitted IDs correspond to 0.
  const wanted=new Map(requested.map(a=>[a.id,a.scale]));
  for(const [id,scale] of resolved)requireThat(wanted.has(id)||Math.abs(scale)<1e-7,'Unexpected active LoRA adapter was reported');
  for(const [id,scale] of wanted)requireThat(Math.abs((resolved.get(id)??0)-scale)<=1e-6,'Applied LoRA scales differ from request');
  return 'confirmed';
}
export function score(expect,text,calls=[],finishReason=null) {
  if(expect.type==='observe')return null;
  if(expect.type==='exact')return text.trim()===expect.value.trim();
  if(expect.type==='contains')return text.includes(expect.value);
  if(expect.type==='no_tool')return calls.length===0&&text.trim().length>0&&!['length','limit'].includes(finishReason);
  if(expect.type==='tool'){
    if(calls.length!==1||calls[0]?.function?.name!==expect.name||['length','limit'].includes(finishReason))return false;
    if(expect.arguments===undefined)return true;
    try{return digest(JSON.parse(calls[0].function.arguments))===digest(expect.arguments);}catch{return false;}
  }
  throw new Error('Unsupported expectation');
}
function mean(xs){return xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;}
function summarize(rows,variants) {
  return variants.map(v=>{
    const runs=rows.filter(r=>r.variant===v.name),ok=runs.filter(r=>!r.error),scored=ok.filter(r=>r.pass!==null);
    return {variant:v.name,runs:runs.length,errors:runs.length-ok.length,scored:scored.length,passed:scored.filter(r=>r.pass).length,accuracy:mean(scored.map(r=>Number(r.pass))),meanLatencyMs:mean(ok.map(r=>r.latencyMs)),meanTokensPerSecond:mean(ok.map(r=>r.tokensPerSecond).filter(Number.isFinite))};
  });
}
export async function runExperiment(client,input,{onRun=()=>{},signal,searchBatch=false}={}) {
  signal?.throwIfAborted();
  const before=await client.inspect();
  const spec=validateExperiment(input,before.adapters,{searchBatch});
  const rows=[];
  for(let repeat=0;repeat<spec.repeats;repeat++) for(const item of spec.cases){
    // Rotate variant order per repetition/case to reduce warm-up bias.
    const offset=(repeat+spec.cases.indexOf(item))%spec.variants.length;
    const variants=[...spec.variants.slice(offset),...spec.variants.slice(0,offset)];
    for(const v of variants){
      signal?.throwIfAborted();
      const seed=spec.seed+repeat;
      const run={case:item.id,variant:v.name,repeat,seed};
      const common={lora:v.lora,seed,temperature:0,stream:false,cache_prompt:false};
      try {
        const chat=item.mode==='chat';
        const body=chat?{...common,messages:item.messages,tools:item.tools,max_tokens:spec.maxTokens,logprobs:true,top_logprobs:3}:{...common,prompt:item.prompt,n_predict:spec.maxTokens,n_probs:3};
        const {data,latencyMs}=await client.request(chat?'/v1/chat/completions':'/completion',body);
        requireThat(object(data),'Malformed generation response');
        if(typeof data.model==='string')requireThat([before.model,before.modelFile].includes(basename(data.model)),'Generation response model changed');
        const choice=data?.choices?.[0];
        const text=chat?(choice?.message?.content??''):data.content;
        const calls=chat?(choice?.message?.tool_calls??[]):[];
        requireThat(typeof text==='string'&&Array.isArray(calls)&&(!chat||object(choice?.message)),'Malformed generation response');
        const tokens=chat?data.usage?.completion_tokens:data.tokens_predicted;
        const timings=data.timings;
        const finishReason=chat?choice.finish_reason:(data.stop_type??null);
        const weightEvidence=verifyAppliedScales(v.lora, data.generation_settings?.lora);
        const probs=chat?choice?.logprobs?.content:data.completion_probabilities;
        Object.assign(run,{text,toolCalls:calls,pass:score(item.expect,text,calls,finishReason),weightEvidence,latencyMs,tokens:tokens??null,tokensPerSecond:Number.isFinite(timings?.predicted_per_second)&&timings.predicted_per_second>0?timings.predicted_per_second:null,firstTokenEvidence:Array.isArray(probs)?tokenEvidence(probs[0]):null,finishReason});
      }catch(e){signal?.throwIfAborted();run.error=e.message??String(e);}
      rows.push(run);
      onRun(run,rows.length,spec.cases.length*spec.variants.length*spec.repeats);
    }
  }
  const after=await client.inspect();
  const stableServer=digest(before)===digest(after);
  return {schemaVersion:1,createdAt:new Date().toISOString(),configHash:digest(spec),config:spec,serverBefore:before,serverAfter:after,globalStateUnchanged:stableServer,valid:stableServer&&rows.every(r=>!r.error),summary:summarize(rows,spec.variants),runs:rows};
}
