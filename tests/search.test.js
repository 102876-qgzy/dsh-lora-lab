import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateSearch,searchWeights,interactionEffects} from '../src/search.js';
import {renderSearchReport} from '../src/report.js';
const adapters=[{id:0,name:'a.gguf',scale:0},{id:1,name:'b.gguf',scale:0}];
const c=(id,prompt)=>({id,prompt,expect:{type:'exact',value:'ok'}});
const config=()=>({method:'grid',maxGenerations:28,maxTokens:1,axes:[{id:0,scales:[0,0.5,1]},{id:1,scales:[0,0.5,1]}],trainCases:[c('t1','train-one'),c('t2','train-two')],validationCases:[c('h1','holdout-one'),c('h2','holdout-two')]});
function fake(rule,{drift=false,error=false}={}){
 let count=0;const calls=[];
 return {calls,inspect:async()=>({model:drift&&count>1?'changed':'model',adapters}),request:async(path,body)=>{
   count++;calls.push({path,body});
   if(error&&count===4)throw Error('generation failed');
   const w=body.lora.map(x=>x.scale),text=rule(w,body.prompt)?'ok':'no';
   return {data:{content:text,tokens_predicted:1,completion_probabilities:[{token:text,logprob:-1}],timings:{predicted_per_second:10}},latencyMs:10};
 }};
}
test('grid calculates reserve and exact space',()=>{const s=validateSearch(config(),adapters);assert.equal(s.gridSize,9);assert.equal(s.reservedValidationGenerations,10);assert.equal(s.trainLimit,9);});
test('rejects non-disjoint datasets',()=>{const x=config();x.validationCases[0].prompt=x.trainCases[0].prompt;assert.throws(()=>validateSearch(x,adapters),/separate/);});
test('rejects duplicate prompts in same split',()=>{const x=config();x.trainCases[1].prompt=x.trainCases[0].prompt;assert.throws(()=>validateSearch(x,adapters),/Duplicate prompts/);});
test('rejects observe-only scoring',()=>{const x=config();x.trainCases[0].expect={type:'observe'};assert.throws(()=>validateSearch(x,adapters),/scorable/);});
test('rejects unknown adapter, missing 0, duplicate scales',()=>{let x=config();x.axes[1].id=7;assert.throws(()=>validateSearch(x,adapters));x=config();x.axes[1].scales=[0.5,1];assert.throws(()=>validateSearch(x,adapters));x=config();x.axes[1].scales=[0,0,1];assert.throws(()=>validateSearch(x,adapters));});
test('grid cannot exceed budget',()=>{const x=config();x.maxGenerations=24;assert.throws(()=>validateSearch(x,adapters),/Grid exceeds budget/);});
test('grid searches all combinations and retains disjoint validation',async()=>{
 const client=fake((w,p)=>w[0]===0.5&&w[1]===1);
 const r=await searchWeights(client,config());
 assert.equal(r.valid,true);assert.equal(r.trainCandidates,9);assert.deepEqual(r.trainingWinner.weights,[0.5,1]);assert.equal(r.recommendation.status,'validated-improvement');assert.equal(r.recommendation.validationDelta,1);
 assert.ok(r.generations<=r.budget);assert.equal(client.calls.length,r.generations);
 const holdout=client.calls.findIndex(x=>x.body.prompt.startsWith('holdout'));
 assert.ok(holdout>0&&client.calls.slice(holdout).every(x=>x.body.prompt.startsWith('holdout')));
 assert.ok(client.calls.every(x=>x.path==='/completion'&&x.body.lora.length===2));
});
test('holdout does not reselect another candidate; overfit winner rejected',async()=>{
 const r=await searchWeights(fake((w,p)=>p.startsWith('train')?w[0]===1&&w[1]===1:w.every(x=>x===0)),config());
 assert.deepEqual(r.trainingWinner.weights,[1,1]);assert.equal(r.recommendation.status,'retain-baseline');assert.deepEqual(r.recommendation.weights,[0,0]);assert.equal(r.recommendation.validationDelta,-1);
});
test('ties prefer baseline with least intervention',async()=>{const r=await searchWeights(fake(()=>true),config());assert.deepEqual(r.trainingWinner.weights,[0,0]);assert.equal(r.recommendation.status,'retain-baseline');});
test('beam respects tight budget and reserves all validation combinations',async()=>{
 const x=config();x.method='beam';x.maxGenerations=20;x.beamWidth=1;const r=await searchWeights(fake(()=>true),x);
 assert.equal(r.stopReason,'budget-limit');assert.equal(r.trainCandidates,5);assert.ok(r.generations<=20);assert.equal(r.validationCandidates,4);
});
test('beam expands a good parent',async()=>{
 const x=config();x.method='beam';x.beamWidth=1;const r=await searchWeights(fake((w)=>w[0]===1),x);
 assert.equal(r.trainCandidates,7);assert.deepEqual(r.trainingWinner.weights,[1,0]);assert.ok(r.training.some(c=>c.weights[0]===1&&c.weights[1]===1));
});
test('negative interaction and worse pair is conflict',async()=>{
 const r=await searchWeights(fake(w=>(w[0]>0)!==(w[1]>0)),config());
 assert.equal(r.interactions[0].classification,'conflict');assert.equal(r.interactions[0].interaction,-2);assert.equal(r.interactions[0].pairVsBestSingleton,-1);
});
test('positive interaction and better pair is synergy',async()=>{
 const r=await searchWeights(fake(w=>w.every(x=>x>0)),config());
 assert.equal(r.interactions[0].classification,'synergy');assert.equal(r.interactions[0].interaction,1);
});
test('unpaired evidence is inconclusive',()=>{
 const v={weights:[0,0],valid:true,runs:1,score:1,observations:[{case:'a',repeat:0,seed:1,pass:true}]};
 const e=interactionEffects([{id:0},{id:1}],[1,1],[v]);
 assert.equal(e[0].classification,'inconclusive');
});
test('failed candidate makes recommendation inconclusive',async()=>{
 const r=await searchWeights(fake(()=>true,{error:true}),config());assert.equal(r.valid,false);assert.equal(r.recommendation.status,'inconclusive');assert.ok(r.training.some(c=>!c.valid&&c.score===null));
});
test('server drift aborts search',async()=>await assert.rejects(searchWeights(fake(()=>true,{drift:true}),config()),/drifted/));
test('cancellation before model request',async()=>{const controller=new AbortController();controller.abort();const client=fake(()=>true);await assert.rejects(searchWeights(client,config(),{signal:controller.signal}));assert.equal(client.calls.length,0);});
test('search report escapes prompt and output',async()=>{const x=config();x.trainCases[0].prompt='<script>alert(1)</script>';const r=await searchWeights(fake(()=>true),x);assert.ok(!renderSearchReport(r).includes('<script>'));});
