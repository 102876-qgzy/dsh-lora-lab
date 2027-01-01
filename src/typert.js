import {z} from 'zod';
import {createTypertRemoteInfo} from '@deepseek-ai/dsh-typert-protocol/remote-info';
const pkg='dsh-lora-lab';
const codec=(name,max)=>({mode:'strict',typeSymbol:pkg+'#loraLab/request:'+name,create:()=>z.string().max(max),jsonSchema:{type:'string',maxLength:max}});
const arg=codec('payload',262144);
const remote=createTypertRemoteInfo({package:pkg,methods:{'loraLab/request':{service:'loraLabRemote',description:'Owner-only dispatch for native local LoRA experiments.',invocation:{kind:'direct'},parameters:[{name:'payload',source:'json',codec:arg,strictCodec:arg}],result:codec('result',16000000)}}},z);
export const TYPERT={package:pkg,face:'host',schemas:[],get invocations(){return remote.descriptors;},model:{services:[{tags:[],key:'loraLabRemote',exportName:'LoraLabRemote',members:[{kind:'method',name:'request',signature:'request(payload: string): Promise<string>'}],types:[]}],events:[],objects:[]}};
