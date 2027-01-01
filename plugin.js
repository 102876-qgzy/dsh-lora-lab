import { defineTool } from '@deepseek-ai/dsh-tools';
import { LlamaLocal,runExperiment } from './lab.js';
import { searchWeights } from './search.js';
import {LoraLabRemote} from './native-remote.js';
export const name='dsh-lora-lab';
export const inject=['tools'];
const output={schema:{type:'json'},render:(_args,value)=>[{type:'text',text:JSON.stringify(value,null,2)}]};
export function apply(ctx){
  new LoraLabRemote(ctx);
  ctx.tools.register(defineTool({
    name:'lora_lab_inspect',
    description:'Read a local llama.cpp model and its loaded LoRA adapter IDs/scales. Loopback only; does not modify any model or configuration.',
    parameters:{endpoint:{type:'string',description:'Loopback HTTP URL, default http://127.0.0.1:8080'}},
    output,
    async execute(args,exec){return new LlamaLocal({endpoint:args.endpoint,signal:exec.signal}).inspect();}
  }));
  ctx.tools.register(defineTool({
    name:'lora_lab_compare',
    description:'Compare explicit request-local LoRA weight combinations with an all-zero baseline. Run only when the user asks for local evaluation. Does not execute generated tool calls, modify global weights, train models or call paid APIs. Results include per-case observations and scoring; use small experiments.',
    parameters:{
      endpoint:{type:'string',description:'Loopback llama.cpp HTTP URL'},
      experiment_json:{type:'string',required:true,description:'JSON: {seed,maxTokens,repeats,cases:[{id,mode:"completion",prompt,expect:{type:"exact"|"contains"|"observe",value}}],variants:[{name,lora:[{id,scale}]}]}. Include zero baseline and unique variants; use inspect first.'}
    },
    output,
    async execute(args,exec){
      if(typeof args.experiment_json!=='string'||args.experiment_json.length>240000)throw new Error('Experiment JSON too large or missing');
      const client=new LlamaLocal({endpoint:args.endpoint,signal:exec.signal});
      return runExperiment(client,JSON.parse(args.experiment_json),{signal:exec.signal});
    }
  }));
  ctx.tools.register(defineTool({
    name:'lora_lab_search',
    description:'Budgeted automatic local LoRA weight search and independent validation of pair interactions. Only run after explicit user authorization. Requires separate scorable trainCases and validationCases, and axes of loaded adapter IDs/scales including 0. No tool execution or global adapter mutation. Max 240 generations; prefer a small experiment.',
    parameters:{
      endpoint:{type:'string',description:'Loopback llama.cpp HTTP URL'},
      search_json:{type:'string',required:true,description:'JSON {method:"grid"|"beam", axes:[{id,scales:[0,0.5,1]}], trainCases:[{id,prompt,expect:{type:"exact",value}}], validationCases:[distinct cases], maxGenerations, maxTokens, seed, repeats, beamWidth}'}
    },
    output,
    async execute(args,exec){
      if(typeof args.search_json!=='string'||args.search_json.length>240000)throw new Error('Search JSON too large or missing');
      const signal=AbortSignal.any([exec.signal,AbortSignal.timeout(10*60*1000)]);
      const client=new LlamaLocal({endpoint:args.endpoint,signal});
      return searchWeights(client,JSON.parse(args.search_json),{signal});
    }
  }));

}
