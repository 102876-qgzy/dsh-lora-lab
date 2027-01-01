import {digest,validateExperiment,runExperiment} from './lab.js';

const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const finite=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const check=(ok,msg)=>{if(!ok)throw new Error(msg);};
const key=weights=>JSON.stringify(weights);
const zeros=n=>Array(n).fill(0);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const nz=xs=>xs.filter(x=>x!==0).length;
const mean=xs=>xs.length?sum(xs)/xs.length:null;
const pairCount=n=>n*(n-1)/2;
const vector=(n,entries)=>Object.assign(zeros(n),Object.fromEntries(entries));

export function validateSearch(input,adapters){
  check(object(input),'Search config must be an object');
  const axes=input.axes;
  check(Array.isArray(axes)&&axes.length>=2&&axes.length<=5,'Use 2..5 search axes');
  const allIds=new Set(adapters.map(a=>a.id));
  const axisIds=new Set();
  const cleanAxes=axes.map(a=>{
    check(object(a)&&allIds.has(a.id)&&!axisIds.has(a.id),'Unknown or duplicate adapter ID');
    axisIds.add(a.id);
    check(Array.isArray(a.scales)&&a.scales.length>=2&&a.scales.length<=7&&a.scales.every(x=>finite(x,0,2)),'Each axis needs 2..7 scales in [0,2]');
    check(new Set(a.scales).size===a.scales.length&&a.scales.includes(0),'Scales must be unique and include 0');
    return {id:a.id,scales:[...a.scales].sort((a,b)=>a-b)};
  }).sort((a,b)=>a.id-b.id);
  const method=input.method??'beam',beamWidth=input.beamWidth??3;
  check(['grid','beam'].includes(method)&&int(beamWidth,1,8),'Invalid method or beamWidth (1..8)');
  const budget=input.maxGenerations??120;
  check(int(budget,8,240),'maxGenerations must be 8..240');
  const repeats=input.repeats??1,seed=input.seed??42,maxTokens=input.maxTokens??64;
  const normalize=(cases,seedValue)=>validateExperiment({cases,seed:seedValue,maxTokens,repeats,variants:[{name:'baseline',lora:[]}]},adapters,{searchBatch:true}).cases;
  const trainCases=normalize(input.trainCases,seed);
  // Use a distinct fixed seed sequence for the validation phase.
  check(int(seed,0,2147483500),'Seed out of range');
  const validationSeed=seed+97;
  const validationCases=normalize(input.validationCases,validationSeed);
  check(trainCases.every(c=>c.expect.type!=='observe')&&validationCases.every(c=>c.expect.type!=='observe'),'Search datasets require scorable cases, not observe');
  const caseKey=c=>digest(c.mode==='completion'?{mode:c.mode,prompt:c.prompt}:{mode:c.mode,messages:c.messages,tools:c.tools});
  const trainKeys=new Set(trainCases.map(caseKey)),validationKeys=new Set(validationCases.map(caseKey));
  check(trainKeys.size===trainCases.length&&validationKeys.size===validationCases.length,'Duplicate prompts within a dataset');
  check(!validationCases.some(c=>trainKeys.has(caseKey(c))||trainCases.some(t=>t.id===c.id)),'Training and validation cases must be separate prompts and IDs');
  const n=cleanAxes.length;
  const gridSize=cleanAxes.reduce((p,a)=>p*a.scales.length,1);
  const mandatory=1+sum(cleanAxes.map(a=>a.scales.length-1));
  // Holdout covers baseline, winner, and independently selected singleton and pair combinations.
  const reserve=(2+n+pairCount(n))*validationCases.length*repeats;
  const trainCost=trainCases.length*repeats;
  const trainLimit=Math.floor((budget-reserve)/trainCost);
  check(trainLimit>=mandatory,'Budget too small for baseline, all single adapters and reserved validation');
  if(method==='grid')check(gridSize<=trainLimit,'Grid exceeds budget; use beam or increase budget');
  return {axes:cleanAxes,method,beamWidth,maxGenerations:budget,seed,validationSeed,maxTokens,repeats,trainCases,validationCases,gridSize,trainLimit,reservedValidationGenerations:reserve};
}

function cmp(a,b){
  // Quality dominates; ties prefer fewer adapters and lower total intervention.
  return (b.score??-1)-(a.score??-1)||nz(a.weights)-nz(b.weights)||sum(a.weights)-sum(b.weights)||key(a.weights).localeCompare(key(b.weights));
}
function cartesian(axes,i=0,prefix=[],out=[]){
  if(i===axes.length)out.push(prefix);
  else for(const x of axes[i].scales)cartesian(axes,i+1,[...prefix,x],out);
  return out;
}
function describe(rows,weights,phase,candidateId){
  const errors=rows.filter(r=>r.error).length;
  const complete=rows.length>0&&errors===0&&rows.every(r=>typeof r.pass==='boolean');
  const result={candidateId,weights,phase,valid:complete,runs:rows.length,errors,passed:rows.filter(r=>r.pass===true).length,score:complete?rows.filter(r=>r.pass===true).length/rows.length:null,latencyMs:mean(rows.filter(r=>!r.error).map(r=>r.latencyMs)),tokensPerSecond:mean(rows.filter(r=>!r.error&&Number.isFinite(r.tokensPerSecond)).map(r=>r.tokensPerSecond)),observations:rows};
  return result;
}

function keyedObservations(c){
  return new Map(c.observations.map(r=>[JSON.stringify([r.case,r.repeat,r.seed]),r.pass]));
}

export function interactionEffects(axes,anchors,validation){
  const n=axes.length,m=new Map(validation.map(x=>[key(x.weights),x]));
  const base=m.get(key(zeros(n)));
  const out=[];
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    const a=m.get(key(vector(n,[[i,anchors[i]]]))),
          b=m.get(key(vector(n,[[j,anchors[j]]]))),
          ab=m.get(key(vector(n,[[i,anchors[i]],[j,anchors[j]]])));
    const entries=[base,a,b,ab];
    const id={adapterA:axes[i].id,adapterB:axes[j].id,scaleA:anchors[i],scaleB:anchors[j]};
    if(!entries.every(x=>x?.valid)){out.push({...id,classification:'inconclusive',reason:'Missing or failed evaluation'});continue;}
    // Four-way paired difference. Singletons and pair share exactly the same holdout cases/seeds.
    const maps=entries.map(keyedObservations),delta=[];
    for(const k of maps[0].keys()){
      const p=maps.map(x=>x.get(k));
      if(!p.every(x=>typeof x==='boolean'))continue;
      delta.push(Number(p[3])-Number(p[1])-Number(p[2])+Number(p[0]));
    }
    if(delta.length!==base.runs||!delta.length){out.push({...id,classification:'inconclusive',reason:'Unpaired evaluation samples'});continue;}
    const effect=mean(delta),pairVsBest=ab.score-Math.max(a.score,b.score);
    // 'Conflict' requires both negative non-additive interaction and degradation below best singleton.
    const classification=effect< -1e-9&&pairVsBest< -1e-9?'conflict':effect>1e-9&&pairVsBest>1e-9?'synergy':Math.abs(effect)<1e-9?'neutral':'mixed';
    out.push({...id,samples:delta.length,baseline:base.score,singleA:a.score,singleB:b.score,pair:ab.score,interaction:effect,pairVsBestSingleton:pairVsBest,positiveCases:delta.filter(x=>x>0).length,negativeCases:delta.filter(x=>x<0).length,classification});
  }
  return out;
}

export async function searchWeights(client,input,{onProgress=()=>{},signal}={}){
  signal?.throwIfAborted();
  const before=await client.inspect();
  const cfg=validateSearch(input,before.adapters),n=cfg.axes.length;
  const train=new Map(),validation=new Map();
  let generations=0,serial=0,stopReason=null;
  const checkState=()=>signal?.throwIfAborted();
  // Each candidate is evaluated once per split, always with explicit scales on every loaded adapter.
  const evaluate=async(weightsList,phase)=>{
    checkState();
    const map=phase==='train'?train:validation,cases=phase==='train'?cfg.trainCases:cfg.validationCases,seed=phase==='train'?cfg.seed:cfg.validationSeed;
    let queue=[...new Map(weightsList.map(v=>[key(v),v])).values()].filter(w=>!map.has(key(w)));
    if(phase==='train')queue=queue.slice(0,Math.max(0,cfg.trainLimit-map.size));
    const batchSize=Math.max(1,Math.min(12,Math.floor(120/(cases.length*cfg.repeats))));
    for(let i=0;i<queue.length;i+=batchSize){
      checkState();
      const batch=queue.slice(i,i+batchSize),cost=batch.length*cases.length*cfg.repeats;
      check(generations+cost<=cfg.maxGenerations,'Generation budget exhausted');
      const variants=batch.map(weights=>({name:'candidate-'+(++serial),lora:cfg.axes.map((a,j)=>({id:a.id,scale:weights[j]}))}));
      const r=await runExperiment(client,{cases,variants,seed,maxTokens:cfg.maxTokens,repeats:cfg.repeats},{searchBatch:true,signal,onRun:()=>{generations++;onProgress({phase,generations,maxGenerations:cfg.maxGenerations});}});
      if(!r.globalStateUnchanged||digest(r.serverBefore)!==digest(before)||digest(r.serverAfter)!==digest(before))throw Error('Server model or global adapter state drifted during search');
      for(let j=0;j<batch.length;j++){
        const candidate=describe(r.runs.filter(x=>x.variant===variants[j].name),batch[j],phase,variants[j].name);
        map.set(key(batch[j]),candidate);
      }
    }
  };
  const baseWeights=zeros(n);
  const singletons=cfg.axes.flatMap((a,i)=>a.scales.filter(x=>x>0).map(s=>vector(n,[[i,s]])));
  await evaluate([baseWeights,...singletons],'train');
  const baseline=train.get(key(baseWeights));
  check(baseline?.valid,'Baseline evaluation failed; cannot compare quality');
  if(cfg.method==='grid'){
    await evaluate(cartesian(cfg.axes),'train');
    stopReason='grid-exhausted';
  }else{
    // Layered coordinate beam. Parents ranked on train only; no holdout leakage.
    let parents=[...train.values()].filter(c=>c.valid&&nz(c.weights)===1).sort(cmp).slice(0,cfg.beamWidth);
    for(let active=2;active<=n;active++){
      if(train.size>=cfg.trainLimit){stopReason='budget-limit';break;}
      const next=[];
      for(const p of parents)for(let j=0;j<n;j++)if(p.weights[j]===0)for(const s of cfg.axes[j].scales.filter(x=>x>0)){
        const v=p.weights.slice();v[j]=s;next.push(v);
      }
      if(!next.length){stopReason='beam-exhausted';break;}
      await evaluate(next,'train');
      parents=[...train.values()].filter(c=>c.valid&&nz(c.weights)===active).sort(cmp).slice(0,cfg.beamWidth);
    }
    stopReason??=train.size>=cfg.trainLimit?'budget-limit':'beam-exhausted';
  }
  const ranked=[...train.values()].filter(x=>x.valid).sort(cmp),winner=ranked[0];
  // Select each interaction anchor using training singletons only, not validation results.
  const anchors=cfg.axes.map((axis,i)=>{
    const candidates=[...train.values()].filter(c=>c.valid&&nz(c.weights)===1&&c.weights[i]>0).sort(cmp);
    return candidates[0]?.weights[i]??axis.scales.find(x=>x>0);
  });
  const validationVectors=[baseWeights,winner.weights,...anchors.map((s,i)=>vector(n,[[i,s]]))];
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)validationVectors.push(vector(n,[[i,anchors[i]],[j,anchors[j]]]));
  await evaluate(validationVectors,'validation');
  const after=await client.inspect();
  const unchanged=digest(before)===digest(after);
  const bestHoldout=validation.get(key(winner.weights)),baseHoldout=validation.get(key(baseWeights));
  const allValid=[...train.values(),...validation.values()].every(x=>x.valid);
  const valid=unchanged&&allValid;
  const improved=valid&&bestHoldout.score>baseHoldout.score;
  const recommendation=valid?{status:improved?'validated-improvement':'retain-baseline',weights:improved?winner.weights:baseWeights,validationDelta:bestHoldout.score-baseHoldout.score}: {status:'inconclusive',weights:null,validationDelta:null};
  return {schemaVersion:2,kind:'lora-weight-search',createdAt:new Date().toISOString(),configHash:digest(cfg),config:cfg,serverBefore:before,serverAfter:after,globalStateUnchanged:unchanged,valid,method:cfg.method,searchSpace:cfg.gridSize,trainCandidates:train.size,validationCandidates:validation.size,generations,budget:cfg.maxGenerations,stopReason,trainingWinner:winner,trainingBaseline:baseline,validationWinner:bestHoldout,validationBaseline:baseHoldout,recommendation,interactionAnchors:anchors,interactions:interactionEffects(cfg.axes,anchors,[...validation.values()]),training:[...train.values()].sort(cmp),validation:[...validation.values()]};
}
