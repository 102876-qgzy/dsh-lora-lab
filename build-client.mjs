import {readFileSync,writeFileSync} from 'node:fs';
const html=readFileSync(new URL('../ui/index.html',import.meta.url),'utf8').split('<body>')[1].split('</body>')[0];
let css=readFileSync(new URL('../ui/app.css',import.meta.url),'utf8').replace(':root{',':host{').replace(/\bbody\{/g,'.app-shell{').replace('min-height:100vh','min-height:100%').replace('max-width:1280px;margin:auto','max-width:1240px;margin:auto');
css+='\n:host{display:block;height:100%;width:100%;overflow:auto;container-type:inline-size}.app-shell{min-height:100%;} .top{padding-inline:24px;height:58px}.intro h1{font-size:clamp(26px,3cqw,38px)} @container(max-width:850px){.workspace{grid-template-columns:1fr}.steps{display:none}.connection{flex-wrap:wrap}.connection input{max-width:none;flex:1;min-width:180px}.weights .adapters{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}} @container(max-width:520px){.result-grid,.form-grid.two{grid-template-columns:1fr}.stat-grid{grid-template-columns:1fr 1fr}.actionbar{flex-direction:column;align-items:stretch}.axis{grid-template-columns:auto 1fr}.axis input[type=text]{grid-column:1/3}.connection input{flex-basis:100%}.connection .primary{width:100%}.downloads{justify-content:flex-end}.top{padding-inline:12px}}';
const app=readFileSync(new URL('../ui/app.js',import.meta.url),'utf8');
const code=`globalThis.__ModuleLoader__.load({id:'dsh-lora-lab',factory:require=>{
 const React=require('react');
 const z=require('zod').z;
 const pkg='dsh-lora-lab';
 const arg={mode:'strict',typeSymbol:pkg+'#loraLab/request:payload',create:()=>z.string().max(262144),jsonSchema:{type:'string',maxLength:262144}};
 const contribution={package:pkg,descriptors:[{id:pkg+'#loraLab/request',service:'loraLabRemote',namespace:'loraLab',method:'request',invocation:{kind:'direct'},parameters:[{name:'payload',wire:'payload',source:'json',codec:arg,strictCodec:arg}],result:{mode:'strict',typeSymbol:pkg+'#loraLab/request:result',create:()=>z.string().max(16000000),jsonSchema:{type:'string',maxLength:16000000}}}]};
 const HTML=${JSON.stringify(html)};
 const CSS=${JSON.stringify(css)};
 function mount(root,request){
 let disposed=false;
 root.innerHTML='';
 const style=document.createElement('style');style.textContent=CSS;root.append(style);
 const shell=document.createElement('div');shell.className='app-shell';shell.innerHTML=HTML;root.append(shell);
 ${app}
 return ()=>{disposed=true;clearTimeout(state.pollTimer);root.replaceChildren();};
 }
 function makePanel(ctx){return function LoRaLabPanel(){
 const ref=React.useRef(null);
 React.useEffect(()=>{const el=ref.current;if(!el)return;const root=el.shadowRoot??el.attachShadow({mode:'open'});return mount(root,async(action,data)=>{
 const result=await ctx.remote.loraLab.request(JSON.stringify({action,data}));
 if(!result.ok)throw Error(result.error?.message??'Harness remote error');
 const decoded=JSON.parse(result.value);if(!decoded.ok)throw Error(decoded.error);return decoded.value;
 });},[]);
 return React.createElement('div',{ref,style:{width:'100%',height:'100%',minHeight:0,overflow:'hidden',paddingTop:'var(--dsh-frame-top-clearance, 0px)'},'data-lora-lab-panel':'true'});
 };}
 function Icon(){return React.createElement('svg',{width:16,height:16,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round','aria-hidden':true},React.createElement('path',{d:'M5 4v16M12 4v16M19 4v16M2 9h6M9 15h6M16 7h6'}));}
 async function apply(ctx){
 const disposeRemote=await ctx.remote.$mount(contribution);
 try{
 await ctx.inject(['remote','remote:loraLab','slots','layout'],sub=>{
 sub.slots.inject('main',()=>sub.slots.register({name:'main',key:'dsh-lora-lab'},makePanel(sub)));
 sub.slots.inject('sidebar.panellist',()=>sub.slots.register({name:'sidebar.panellist',id:'dsh-lora-lab',order:65,label:'LoRA Lab'},Icon));
 });
 }catch(error){await disposeRemote();throw error;}
 return disposeRemote;
 }
 return {apply,inject:['remote','slots','layout']};
 }});\n`;
writeFileSync(new URL('../src/client.js',import.meta.url),code);
