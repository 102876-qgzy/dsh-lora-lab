import { Remote,TypertRemoteService,principalOf } from '@deepseek-ai/dsh-typert-protocol';
import {createNativeJobs} from './native-jobs.js';

export class LoraLabRemote extends TypertRemoteService{
 constructor(ctx){
  super(ctx,'loraLabRemote',{namespace:'loraLab'});
  // The published decorator uses a standard method initializer; JS form of @Remote.
  Remote(this.request,{kind:'method',name:'request',static:false,private:false,addInitializer:fn=>fn.call(this)});
  this.jobs=createNativeJobs();
  ctx.effect(()=>()=>this.jobs.close(),'LoRA Lab job lifetime');
 }
 async request(payload){
  if(principalOf(this.ctx.invocation)!==undefined)throw Error('LoRA Lab is limited to the owner');
  if(typeof payload!=='string'||Buffer.byteLength(payload)>262144)throw Error('LoRA Lab payload too large');
  try{
   const parsed=JSON.parse(payload);
   if(!parsed||typeof parsed.action!=='string'||parsed.data!==undefined&&(typeof parsed.data!=='object'||parsed.data===null||Array.isArray(parsed.data)))throw Error('Invalid request');
   return JSON.stringify({ok:true,value:await this.jobs.request(parsed.action,parsed.data)});
  }catch(error){return JSON.stringify({ok:false,error:String(error?.message??error).slice(0,300)});}
 }
}
