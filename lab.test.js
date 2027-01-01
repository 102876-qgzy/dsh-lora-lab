import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LlamaLocal,localEndpoint,validateExperiment,score,runExperiment,digest} from '../src/lab.js';
import {renderReport} from '../src/report.js';
const adapters=[{id:0,name:'one.gguf',scale:0},{id:1,name:'two.gguf',scale:0}];
const spec=()=>({seed:123,maxTokens:8,repeats:1,cases:[{id:'sample',prompt:'Test',expect:{type:'exact',value:'ok'}}],variants:[{name:'base',lora:[]},{name:'mix',lora:[{id:0,scale:0.5},{id:1,scale:1.25}]}]});
test('loopback normalization',()=>assert.equal(localEndpoint('http://localhost:8080'),'http://127.0.0.1:8080'));
test('blocks non-local URLs, credentials, redirect targets and paths',()=>{
 for(const u of ['https://example.com','http://127.0.0.1.evil.com','http://user:key@127.0.0.1','http://127.0.0.1/x','ftp://localhost','http://localhost/?token=x'])assert.throws(()=>localEndpoint(u));
});
test('materializes every adapter scale including zeros',()=>assert.deepEqual(validateExperiment(spec(),adapters).variants[0].lora,[{id:0,scale:0},{id:1,scale:0}]));
test('rejects unknown adapter',()=>{const s=spec();s.variants[1].lora[0].id=9;assert.throws(()=>validateExperiment(s,adapters),/Unknown adapter/);});
test('rejects out-of-range and nonnumeric weights',()=>{for(const x of [-1,3,'1',Infinity,NaN]){const s=spec();s.variants[1].lora[0].scale=x;assert.throws(()=>validateExperiment(s,adapters));}});
test('rejects missing baseline, duplicate IDs, duplicate variants',()=>{let s=spec();s.variants[0].lora=[{id:1,scale:1}];assert.throws(()=>validateExperiment(s,adapters),/baseline/);s=spec();s.variants[1].lora.push({id:1,scale:1});assert.throws(()=>validateExperiment(s,adapters),/Duplicate/);s=spec();s.variants[1].lora=[];assert.throws(()=>validateExperiment(s,adapters),/Duplicate/);});
test('rejects too-large experiments',()=>{const s=spec();s.maxTokens=999;assert.throws(()=>validateExperiment(s,adapters));});
test('no loaded adapters error',()=>assert.throws(()=>validateExperiment(spec(),[]),/No loaded/));
test('exact score trims whitespace; observe is unscored',()=>{assert.equal(score({type:'exact',value:'ok'},' ok '),true);assert.equal(score({type:'observe'},'anything'),null);});
test('tool arguments are structurally compared without execution',()=>{const e={type:'tool',name:'lookup',arguments:{a:1,b:2}};assert.equal(score(e,'',[{function:{name:'lookup',arguments:'{"b":2,"a":1}'}}]),true);assert.equal(score(e,'',[{function:{name:'lookup',arguments:'broken'}}]),false);assert.equal(score(e,'',[{function:{name:'lookup',arguments:'{"b":2,"a":1}'}},{function:{name:'other'}}]),false);});
test('stable config hash ignores object key order',()=>assert.equal(digest({a:1,b:2}),digest({b:2,a:1})));
function fake({change=false,error=false}={}){
 let inspections=0;const requests=[];
 return {requests,inspect:async()=>({model:'m',adapters:change&&inspections++>0?[{...adapters[0],scale:9},adapters[1]]:adapters}),request:async(path,body)=>{requests.push({path,body});if(error&&requests.length===2)throw Error('test error');return {data:{content:'ok',tokens_predicted:1,timings:{predicted_per_second:10},completion_probabilities:[{token:'ok',logprob:-1}]},latencyMs:20};}};
}
test('comparison sends explicit weights without any global mutation',async()=>{const c=fake();const r=await runExperiment(c,spec());assert.equal(r.valid,true);assert.equal(r.summary[0].accuracy,1);assert.equal(c.requests.length,2);assert.ok(c.requests.every(x=>x.path==='/completion'&&x.body.seed===123&&x.body.cache_prompt===false));assert.equal(c.requests[1].body.lora[1].scale,1.25);});
test('error is not counted as successful or scored',async()=>{const r=await runExperiment(fake({error:true}),spec());assert.equal(r.valid,false);assert.equal(r.summary[1].errors,1);assert.equal(r.summary[1].accuracy,null);});
test('detects global state drift',async()=>assert.equal((await runExperiment(fake({change:true}),spec())).globalStateUnchanged,false));
test('cancellation stops experiment',async()=>{const controller=new AbortController();controller.abort();await assert.rejects(runExperiment(fake(),spec(),{signal:controller.signal}));});
test('rejects global writes even before networking',async()=>await assert.rejects(new LlamaLocal().request('/lora-adapters',[]),/No global/));
test('report escapes model content',()=>{const r={valid:true,serverBefore:{model:'<script>'},summary:[],runs:[{case:'<b>',variant:'x',text:'<script>alert(1)</script>',pass:null}],config:{},configHash:'test'};assert.ok(!renderReport(r).includes('<script>'));});
