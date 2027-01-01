export const name='lora-v02-check';
export const inject=['tools'];
export function apply(ctx){
 const deadline=Date.now()+15000;
 const timer=setInterval(async()=>{
  const inspect=ctx.tools.getRegistration('lora_lab_inspect'),compare=ctx.tools.getRegistration('lora_lab_compare'),search=ctx.tools.getRegistration('lora_lab_search');
  if(!inspect||!compare||!search){if(Date.now()>deadline){clearInterval(timer);console.error('DSH_LORA_V02_REGISTRATION_TIMEOUT');process.exit(2)}return;}
  clearInterval(timer);
  try{
   const endpoint=process.env.LORA_LAB_TEST_ENDPOINT??'http://127.0.0.1:8080';
   const exec={signal:new AbortController().signal};
   const found=await inspect.execute({endpoint},exec);
   if(found.adapters.length!==2)throw Error('Adapter count mismatch');
   const comparison=await compare.execute({endpoint,experiment_json:JSON.stringify({maxTokens:1,cases:[{id:'proof',prompt:'The capital of France is',expect:{type:'observe'}}],variants:[{name:'zero',lora:[]},{name:'one',lora:[{id:0,scale:1}]}]})},exec);
   if(!comparison.valid||comparison.runs[0].firstTokenEvidence.logprob===comparison.runs[1].firstTokenEvidence.logprob)throw Error('Weight evidence missing');
   const cfg={method:'beam',beamWidth:1,maxGenerations:9,maxTokens:1,axes:[{id:0,scales:[0,1]},{id:1,scales:[0,1]}],trainCases:[{id:'train',prompt:'The capital of France is',expect:{type:'contains',value:'Paris'}}],validationCases:[{id:'validation',prompt:'The capital of Italy is',expect:{type:'contains',value:'Rome'}}]};
   const r=await search.execute({endpoint,search_json:JSON.stringify(cfg)},exec);
   if(!r.valid||!r.globalStateUnchanged||r.trainCandidates!==4||r.validationCandidates!==4||r.generations!==8||r.interactions.length!==1)throw Error('Search invariants failed');
   console.log('DSH_REAL_V02_SEARCH_OK',JSON.stringify({train:r.trainCandidates,validation:r.validationCandidates,generations:r.generations,method:r.method,recommendation:r.recommendation,interactions:r.interactions,globalStateUnchanged:r.globalStateUnchanged,comparisonLogprobs:comparison.runs.map(x=>x.firstTokenEvidence.logprob)}));process.exit(0);
  }catch(e){console.error('DSH_LORA_V02_FAILED',e.message);process.exit(3)}
 },100)
}
