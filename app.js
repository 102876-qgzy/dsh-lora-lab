'use strict';
const $=id=>root.getElementById(id);
const E=(tag,cls,content)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(content!==undefined)el.textContent=String(content);return el;};
const state={modelInfo:null,token:null,connected:false,adapters:[],weights:new Map(),busy:false,jobId:null,jobKind:null,result:null,searchMode:'basic',caseId:0,endpoint:null,pollTimer:null};
const labels={train:'训练候选',validation:'独立验证',compare:'权重对照','准备':'准备中','完成':'已完成'};
function notice(msg,type=''){if(disposed)return;msg=String(msg).replace(/[。]+$/u,'');const d=$('notice');d.textContent=msg;d.className='notice '+type;d.hidden=!msg;}
function setTag(connected){state.connected=connected;$('connection-tag').className='badge'+(connected?' connected':'');$('connection-tag').replaceChildren(E('i'),document.createTextNode(connected?' 已连接':' 未连接'));refreshControls();}
async function api(path,{data}={}){
 let action,params=data??{};
 if(path==='/api/session')action='session';
 else if(path==='/api/inspect')action='inspect';
 else if(path==='/api/jobs')action='start';
 else {const m=path.match(/^\/api\/jobs\/([a-f0-9-]{36})(?:\/(cancel|report))?$/);if(!m)throw Error('Invalid action');action=m[2]??'poll';params={id:m[1]};}
 const response=await request(action,params);
 if(disposed)throw Error('Panel closed');
 return action==='session'?{...response,token:'native'}:response;
}
function value(id,min,max){const x=Number($(id).value);if($(id).value.trim()===''||!Number.isInteger(x)||x<min||x>max)throw Error('请输入 '+min+' 到 '+max+' 之间的整数');return x;}
function refreshControls(){
 if(disposed)return;
 const enabled=state.connected&&!state.busy;
 $('connect').disabled=state.busy||!state.token;$('endpoint').disabled=state.busy;
 for(const id of ['reset','all-one','save-weights','load-weights','run-compare'])$(id).disabled=!enabled;
 $('run-search').disabled=!enabled||state.adapters.length<2;
 $('cancel').hidden=!state.jobId||!state.busy;$('cancel').disabled=false;
 for(const el of root.querySelectorAll('.tab-content input,.tab-content textarea,.tab-content select,.tab-content button,.adapters input'))if(!['run-compare','run-search'].includes(el.id))el.disabled=state.busy;
 $('download-json').disabled=!state.result||state.busy;$('download-report').disabled=!state.result||state.busy;
}
function setBusy(b){state.busy=b;refreshControls();}
function renderAdapters(){
 const box=$('adapters');box.replaceChildren();$('adapter-count').textContent=state.adapters.length;
 if(!state.adapters.length){const empty=E('div','empty');empty.append(E('span','','＋'),E('p','','未加载 LoRA。请先在 llama.cpp 启动参数中添加适配器'));box.append(empty);}
 for(const a of state.adapters){
  const card=E('div','adapter'),top=E('div','adapter-top'),name=E('div','adapter-name',a.name??'Adapter '+a.id);name.append(E('small','','ID '+a.id+' · 服务默认 '+a.scale));
  const out=E('input','scale');out.type='number';out.min='0';out.max='2';out.step='any';out.value=String(state.weights.get(a.id)??0);out.id='weight-value-'+a.id;out.setAttribute('aria-label',(a.name??'Adapter '+a.id)+' 精确权重');
  const slider=E('input');slider.type='range';slider.min='0';slider.max='2';slider.step='any';slider.value=state.weights.get(a.id)??0;slider.id='slider-'+a.id;slider.setAttribute('aria-label',(a.name??'Adapter '+a.id)+' 权重');
  slider.addEventListener('input',()=>{const v=Number(slider.value);setWeight(a.id,Math.round(v*100)/100);});
  out.addEventListener('change',()=>{const v=Number(out.value);if(out.value.trim()===''||!Number.isFinite(v)||v<0||v>2){out.value=String(state.weights.get(a.id));notice('权重必须在 0–2 之间','error');return;}setWeight(a.id,v);});
  const ticks=E('div','ticks');for(const s of ['0','0.5','1','1.5','2'])ticks.append(E('span','',s));
  top.append(name,out);card.append(top,slider,ticks);box.append(card);
 }
 renderAxes();refreshControls();
}
function setWeights(fn){for(const a of state.adapters){setWeight(a.id,fn(a));}}
function setWeight(id,v){if(!Number.isFinite(v)||v<0||v>2)throw Error('权重必须在 0–2 之间');state.weights.set(id,v);$('slider-'+id).value=String(v);$('weight-value-'+id).value=String(v);}
function sameModel(a,b){return !!a&&!!b&&a.model===b.model&&a.modelFile===b.modelFile&&a.build===b.build&&a.adapters.length===b.adapters.length&&a.adapters.every((x,i)=>x.id===b.adapters[i].id&&x.name===b.adapters[i].name);}
function renderAxes(){
 const wrap=$('axes');wrap.replaceChildren();
 if(state.adapters.length<2){wrap.append(E('p','muted','至少加载两个 LoRA 后可使用自动寻优'));return;}
 for(const [index,a] of state.adapters.entries()){
  const row=E('div','axis'),check=E('input'),title=E('label','',a.name??'Adapter '+a.id),levels=E('input');
  check.type='checkbox';check.id='axis-'+a.id;check.checked=index<2;title.htmlFor=check.id;levels.type='text';levels.value='0, 0.5, 1';levels.id='levels-'+a.id;levels.setAttribute('aria-label','适配器 '+a.id+' 候选权重');
  check.addEventListener('change',updateBudget);levels.addEventListener('input',updateBudget);row.append(check,title,levels);wrap.append(row);
 }
 updateBudget();
}
async function connect(){
 if(state.busy)return;
 notice('正在检测本地服务……');setBusy(true);
 try{
  const endpoint=$('endpoint').value.trim(),info=await api('/api/inspect',{method:'POST',data:{endpoint}});
  state.endpoint=endpoint;state.modelInfo=info;state.adapters=info.adapters;state.weights=new Map(info.adapters.map(a=>[a.id,0]));$('model-name').textContent=info.model+' · '+(info.build??'llama.cpp');
  setTag(info.adapters.length>0);renderAdapters();
  notice(info.adapters.length?'已加载 '+info.adapters.length+' 个适配器。请拖动左侧滑块设置实验权重':'模型已连接，但尚未加载 LoRA 适配器','ok');
 }catch(e){if(disposed)return;state.modelInfo=null;state.adapters=[];state.weights.clear();state.endpoint=null;$('model-name').textContent='未连接到模型';renderAdapters();setTag(false);notice('连接失败：'+e.message+'。请确认 llama-server 已启动，端口一致','error');}
 finally{setBusy(false);}
}
function showTab(tab){for(const name of ['compare','search']){$(name).hidden=name!==tab;$('tab-'+name).classList.toggle('active',name===tab);$('tab-'+name).setAttribute('aria-selected',String(name===tab));}}
function setSearchMode(mode){state.searchMode=mode;$('search-basic').hidden=mode!=='basic';$('search-json-wrap').hidden=mode!=='json';$('basic-mode').classList.toggle('active-sub',mode==='basic');$('json-mode').classList.toggle('active-sub',mode==='json');}
function addCase(phase,prompt='',expect='',rule='contains'){
 const wrap=$(phase+'-cases');if(wrap.children.length>=20){notice('每个测试集最多 20 条','error');return;}
 const card=E('div','case');card.dataset.id=phase+'-'+(++state.caseId);
 const text=E('textarea','case-prompt');text.rows=2;text.placeholder='测试问题 / 提示词';text.value=prompt;text.setAttribute('aria-label','测试问题');
 const select=E('select','case-rule');select.setAttribute('aria-label','评分方法');
 for(const [v,l] of [['contains','包含关键词'],['exact','完全一致']]){const opt=E('option','',l);opt.value=v;select.append(opt);}
 select.value=rule;
 const remove=E('button','','删除');remove.type='button';remove.addEventListener('click',()=>{card.remove();updateBudget();});
 const exp=E('input','expect');exp.placeholder='期望文本（例如：git status）';exp.value=expect;exp.setAttribute('aria-label','期望文本');
 card.append(text,select,remove,exp);wrap.append(card);updateBudget();
}
function axes(){
 return state.adapters.filter(a=>$('axis-'+a.id)?.checked).map(a=>{
  const raw=$('levels-'+a.id).value.split(',').map(s=>s.trim());if(raw.some(x=>!x))throw Error('候选权重用逗号隔开，例如 0, 0.5, 1');
  return {id:a.id,scales:raw.map(Number)};
 });
}
function updateBudget(){
 try{
  const ax=axes(),n=ax.length;if(n<2){$('budget-note').textContent='请选择至少两个适配器';return;}
  if(n>5||ax.some(a=>a.scales.length<2||a.scales.length>7||!a.scales.includes(0)||new Set(a.scales).size!==a.scales.length||a.scales.some(x=>!Number.isFinite(x)||x<0||x>2)))throw Error('每轴 2–7 个不重复的 0–2 权重（必须含 0），最多 5 个轴');
  const grid=ax.reduce((p,a)=>p*a.scales.length,1),train=$('train-cases').children.length,valid=$('validation-cases').children.length,cap=Number($('search-budget').value),mandatory=1+ax.reduce((p,a)=>p+a.scales.length-1,0);
  const reserve=(2+n+n*(n-1)/2)*valid;
  const needed=($('search-method').value==='grid'?grid:mandatory)*train+reserve;
  $('budget-note').textContent='候选网格 '+grid+' 组 · 预算预估（含验证预留）'+needed+' 次'+(needed>cap?' 当前预算不足，增加预算或采用束搜索 / 减少候选':' 当前预算可覆盖');
 }catch(e){$('budget-note').textContent=e.message;}
}
function caseList(phase){
 const cards=[...$(phase+'-cases').children];if(!cards.length)throw Error('训练集和验证集都需要至少一个问题');
 return cards.map(card=>{
  const prompt=card.querySelector('.case-prompt').value.trim(),expected=card.querySelector('.expect').value.trim();
  if(!prompt||!expected)throw Error('请填写所有问题和期望文本');
  return {id:card.dataset.id,mode:'chat',messages:[{role:'user',content:prompt}],expect:{type:card.querySelector('.case-rule').value,value:expected}};
 });
}
function compareConfig(){
 const prompt=$('prompt').value.trim();if(!prompt)throw Error('请输入测试问题');
 const lora=state.adapters.map(a=>({id:a.id,scale:state.weights.get(a.id)??0}));if(lora.every(a=>a.scale===0))throw Error('至少将一个 LoRA 滑块调至非零');
 const mode=$('compare-mode').value,type=$('compare-rule').value,expect={type};
 if(type!=='observe'){expect.value=$('compare-expect').value.trim();if(!expect.value)throw Error('请输入期望文本');}
 const item={id:'manual',mode,expect,...(mode==='chat'?{messages:[{role:'user',content:prompt}]}:{prompt})};
 return {seed:value('compare-seed',0,2147483500),maxTokens:value('compare-tokens',1,512),repeats:1,cases:[item],variants:[{name:'全零基线',lora:[]},{name:'当前权重',lora}]};
}
function searchConfig(){
 if(state.searchMode==='json'){const raw=$('search-json').value;if(!raw.trim())throw Error('请填写或导入 JSON');try{return JSON.parse(raw);}catch{throw Error('JSON 格式错误');}}
 const ax=axes();if(ax.length<2||ax.length>5)throw Error('选择 2–5 个适配器');
 return {method:$('search-method').value,axes:ax,maxGenerations:value('search-budget',8,240),maxTokens:value('search-tokens',1,512),seed:42,trainCases:caseList('train'),validationCases:caseList('validation')};
}
async function loadExample(){try{const cfg=await request('example',{});if(disposed)return;
 const ids=state.adapters.map(x=>x.id);
 if(ids.length>=2){cfg.axes[0].id=ids[0];cfg.axes[1].id=ids[1];}
 $('search-json').value=JSON.stringify(cfg,null,2);setSearchMode('json');notice('已载入示例（包含工具调用测试）。请按适配器实际用途调整测试集','ok');}catch(e){notice(e.message,'error');}}
async function start(kind){
 if(!state.connected||state.busy)return;
 let cfg;try{cfg=kind==='compare'?compareConfig():searchConfig();}catch(e){notice(e.message,'error');return;}
 state.result=null;state.jobId=null;state.jobKind=kind;setBusy(true);notice('');
 $('result-body').replaceChildren(E('div','empty','正在准备实验……'));$('progress').hidden=false;$('progress-phase').textContent='正在提交';$('progress-number').textContent='';$('progress-bar').removeAttribute('value');
 try{
  const data=await api('/api/jobs',{method:'POST',data:{kind,endpoint:state.endpoint,config:cfg}});
  state.jobId=data.id;refreshControls();$('results').scrollIntoView({behavior:'smooth',block:'start'});await poll();
 }catch(e){if(disposed)return;state.jobId=null;setBusy(false);$('progress').hidden=true;notice('无法开始实验：'+e.message,'error');$('result-body').replaceChildren(E('p','muted','未启动实验'));}
}
async function poll(){
 if(disposed||!state.jobId)return;
 try{
  const j=await api('/api/jobs/'+state.jobId);state.jobKind=j.kind;
  $('progress').hidden=false;$('progress-phase').textContent=labels[j.progress.phase]??j.progress.phase;
  $('progress-number').textContent=j.progress.total?j.progress.done+' / '+j.progress.total:j.progress.done+' 次';
  if(j.progress.total){$('progress-bar').max=j.progress.total;$('progress-bar').value=j.progress.done;}else $('progress-bar').removeAttribute('value');
  if(j.state==='running'){state.pollTimer=setTimeout(poll,600);return;}
  setBusy(false);
  if(j.state==='done'){state.result=j.result;refreshControls();$('progress-bar').max=1;$('progress-bar').value=1;$('progress-phase').textContent='实验已完成';$('progress-number').textContent=j.kind==='search'?j.result.generations+' 次生成':'对照完成';renderResult(j.result);notice('实验完成。结果可下载为 JSON 或 HTML 报告','ok');}
  else{notice(j.state==='cancelled'?'已取消实验':'实验失败：'+j.error,j.state==='cancelled'?'':'error');$('result-body').replaceChildren(E('p','muted',j.error??'实验已结束'));}
 }catch(e){if(disposed)return;setBusy(false);notice('无法读取实验状态：'+e.message+'，刷新页面可尝试恢复','error');}
}
const fmt=x=>Number.isFinite(x)?x.toFixed(1):'—';
const pct=x=>Number.isFinite(x)?(x*100).toFixed(1)+'%':'—';
const pp=x=>Number.isFinite(x)?(x>=0?'+':'')+(x*100).toFixed(1)+' pp':'—';
function table(head,rows){
 const wrap=E('div','table-wrap'),t=E('table'),thead=E('thead'),tr=E('tr');for(const h of head)tr.append(E('th','',h));thead.append(tr);t.append(thead);const tb=E('tbody');
 for(const row of rows){const line=E('tr');for(const cell of row){const td=E('td');td.append(cell instanceof Node?cell:document.createTextNode(String(cell??'—')));line.append(td);}tb.append(line);}t.append(tb);wrap.append(t);return wrap;
}
function rawDetails(parent,title,text){const d=E('details','raw');d.append(E('summary','',title),E('pre','',text));parent.append(d);}
function renderCompare(r,box){
 const grid=E('div','result-grid');
 for(const x of r.runs){const card=E('article','output-card'),head=E('h3','',x.variant),s=E('span',x.pass===true?'status-pass':x.pass===false||x.error?'status-fail':'muted',x.error?'错误':x.pass===null?'观察':x.pass?'通过':'未通过');
 head.append(s);card.append(head,E('pre','',x.error??(x.text||'（无文本输出）')));
 const m=E('div','metric-row');m.append(E('span','','耗时 '+fmt(x.latencyMs)+' ms'),E('span','','生成 '+fmt(x.tokensPerSecond)+' tok/s'),E('span','','首 token logprob '+(Number.isFinite(x.firstTokenEvidence?.logprob)?x.firstTokenEvidence.logprob.toFixed(4):'—')));card.append(m);
 if(x.weightEvidence)card.append(E('p','hint',x.weightEvidence==='confirmed'?'服务已确认实际 LoRA 权重':'服务未回传权重确认，请以推理差异为观察证据'));
 if(x.toolCalls?.length)rawDetails(card,'工具调用（仅记录，不执行）',JSON.stringify(x.toolCalls,null,2));grid.append(card);}
 box.append(grid,E('p','hint','全局状态一致：'+(r.globalStateUnchanged?'是':'否')+' · '+(r.valid?'结果有效':'存在错误，不能据此下结论')));
}
function renderSearch(r,box){
 const weight=w=>w?.map((v,i)=>'#'+r.config.axes[i].id+'='+v).join(' / ')??'—';
 const stats=E('div','stat-grid');for(const [name,v] of [['生成预算',r.generations+' / '+r.budget],['训练候选',r.trainCandidates+' / '+r.searchSpace],['验证候选',r.validationCandidates],['验证得分变化',pp(r.recommendation.validationDelta)]]){const s=E('div','stat');s.append(E('small','',name),E('b','',v));stats.append(s);}box.append(stats);
 const rec=E('div','recommend');const msg={'validated-improvement':'验证集有提升','retain-baseline':'保留全零基线','inconclusive':'证据不足，暂不推荐'}[r.recommendation.status];rec.append(E('b','',msg+' · '+weight(r.recommendation.weights)));
 if(r.recommendation.weights&&r.globalStateUnchanged){const b=E('button','secondary','复制到滑块');b.addEventListener('click',()=>{if(!state.connected||state.busy||!sameModel(state.modelInfo,r.serverBefore)){notice('请重新连接与本次实验相同的模型后再复制','error');return;}setWeights(a=>{const i=r.config.axes.findIndex(x=>x.id===a.id);return i<0?0:r.recommendation.weights[i];});notice('仅复制到当前滑块，未改变模型全局设置','ok');});rec.append(b);}box.append(rec);
 box.append(E('h3','result-subtitle','训练集排名'),table(['权重组合','得分','通过 / 次数','错误'],r.training.map(x=>{const d=E('div');if(Number.isFinite(x.score)){const bar=E('span','bar'),p=E('progress');p.max=1;p.value=x.score;bar.append(p);d.append(bar);}d.append(document.createTextNode(pct(x.score)));return [weight(x.weights),d,x.passed+' / '+x.runs,x.errors];})));
 box.append(E('h3','result-subtitle','独立验证'),table(['权重组合','得分','通过 / 次数'],r.validation.map(x=>[weight(x.weights),pct(x.score),x.passed+' / '+x.runs])));
 const classification={conflict:'冲突',synergy:'增强',neutral:'零交互',mixed:'混合效应',inconclusive:'无法判断'};
 box.append(E('h3','result-subtitle','两两 LoRA 交互'),table(['组合','基线','仅 A','仅 B','混合','交互项','分类'],r.interactions.map(x=>['#'+x.adapterA+' @ '+x.scaleA+' + #'+x.adapterB+' @ '+x.scaleB,pct(x.baseline),pct(x.singleA),pct(x.singleB),pct(x.pair),pp(x.interaction),classification[x.classification]??'未知'])));
 box.append(E('p','hint','交互项 = 混合得分 − 单项 A − 单项 B + 基线。只反映本次验证集，不代表总体模型能力'));
 rawDetails(box,'查看完整可复现实验配置',JSON.stringify(r.config,null,2));
}
function renderResult(r){const box=$('result-body');box.replaceChildren();if(r.kind==='lora-weight-search')renderSearch(r,box);else renderCompare(r,box);}
function downloadBlob(blob,name){if(disposed)return;const url=URL.createObjectURL(blob),a=E('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('connect').addEventListener('click',connect);
$('endpoint').addEventListener('input',()=>{if(state.endpoint&&$('endpoint').value.trim()!==state.endpoint){setTag(false);state.modelInfo=null;state.adapters=[];state.weights.clear();renderAdapters();$('model-name').textContent='地址已修改，请重新连接';}});
$('tab-compare').addEventListener('click',()=>showTab('compare'));$('tab-search').addEventListener('click',()=>showTab('search'));
$('reset').addEventListener('click',()=>setWeights(()=>0));$('all-one').addEventListener('click',()=>setWeights(()=>1));
$('save-weights').addEventListener('click',()=>{if(!state.connected||!state.modelInfo)return;downloadBlob(new Blob([JSON.stringify({schema:'dsh-lora-lab-weights-v1',model:state.modelInfo,lora:state.adapters.map(a=>({id:a.id,scale:state.weights.get(a.id)??0}))},null,2)],{type:'application/json'}),'lora-weights.json');});
$('load-weights').addEventListener('click',()=>$('weight-file').click());
$('weight-file').addEventListener('change',async()=>{const f=$('weight-file').files[0];if(!f)return;try{
 if(f.size>64000)throw Error('权重文件太大');
 const cfg=JSON.parse(await f.text());if(disposed)return;
 if(cfg.schema!=='dsh-lora-lab-weights-v1'||!sameModel(state.modelInfo,cfg.model)||!Array.isArray(cfg.lora)||cfg.lora.length!==state.adapters.length)throw Error('权重预设与当前模型或适配器不匹配');
 const m=new Map();for(const v of cfg.lora){if(!state.adapters.some(a=>a.id===v.id)||m.has(v.id)||!Number.isFinite(v.scale)||v.scale<0||v.scale>2)throw Error('权重预设包含无效数值');m.set(v.id,v.scale);}
 setWeights(a=>m.get(a.id));notice('已导入权重预设，仅应用到滑块','ok');
 }catch(e){notice(e.message,'error');}finally{if(!disposed)$('weight-file').value='';}});
$('compare-rule').addEventListener('change',()=>$('compare-expect-wrap').hidden=$('compare-rule').value==='observe');
$('basic-mode').addEventListener('click',()=>setSearchMode('basic'));$('json-mode').addEventListener('click',()=>setSearchMode('json'));$('load-example').addEventListener('click',loadExample);
$('add-train').addEventListener('click',()=>addCase('train'));$('add-validation').addEventListener('click',()=>addCase('validation'));
for(const id of ['search-method','search-budget'])$(id).addEventListener('input',updateBudget);
$('import-config').addEventListener('change',async()=>{const f=$('import-config').files[0];if(!f)return;if(f.size>240000){notice('JSON 文件太大','error');return;}try{const raw=await f.text();if(disposed)return;$('search-json').value=JSON.stringify(JSON.parse(raw),null,2);notice('配置已导入，检查后点击运行','ok');}catch{notice('文件不是有效 JSON','error');}});
$('run-compare').addEventListener('click',()=>start('compare'));$('run-search').addEventListener('click',()=>start('search'));
$('cancel').addEventListener('click',async()=>{try{$('cancel').disabled=true;await api('/api/jobs/'+state.jobId+'/cancel',{method:'POST'});$('progress-phase').textContent='正在取消';}catch(e){if(disposed)return;notice(e.message,'error');$('cancel').disabled=false;}});
$('download-json').addEventListener('click',()=>state.result&&downloadBlob(new Blob([JSON.stringify(state.result,null,2)],{type:'application/json'}),'lora-lab-result.json'));
$('download-report').addEventListener('click',async()=>{try{const res=await request('report',{id:state.jobId});if(disposed)return;downloadBlob(new Blob([res.html],{type:'text/html'}),'lora-lab-report.html');}catch(e){notice(e.message,'error');}});
addCase('train');addCase('validation');
(async()=>{try{const r=await api('/api/session');state.token=r.token;refreshControls();if(r.activeJob&&!disposed){state.jobId=r.activeJob;setBusy(true);await poll();}}catch(e){notice('工作台初始化失败：'+e.message,'error');}})();
