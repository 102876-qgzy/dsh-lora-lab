globalThis.__ModuleLoader__.load({id:'dsh-lora-lab',factory:require=>{
 const React=require('react');
 const z=require('zod').z;
 const pkg='dsh-lora-lab';
 const arg={mode:'strict',typeSymbol:pkg+'#loraLab/request:payload',create:()=>z.string().max(262144),jsonSchema:{type:'string',maxLength:262144}};
 const contribution={package:pkg,descriptors:[{id:pkg+'#loraLab/request',service:'loraLabRemote',namespace:'loraLab',method:'request',invocation:{kind:'direct'},parameters:[{name:'payload',wire:'payload',source:'json',codec:arg,strictCodec:arg}],result:{mode:'strict',typeSymbol:pkg+'#loraLab/request:result',create:()=>z.string().max(16000000),jsonSchema:{type:'string',maxLength:16000000}}}]};
 const HTML="\n<header class=\"top\"><div class=\"brand\"><span class=\"mark\" aria-hidden=\"true\"><b></b><b></b><b></b></span><div><strong>LoRA<span>Lab</span></strong><small>模型权重实验工作台</small></div></div><div class=\"top-right\"><span class=\"version\">v0.3.1</span><span id=\"connection-tag\" class=\"badge\"><i></i> 未连接</span></div></header>\n<main>\n <section class=\"intro\">\n  <div><p class=\"eyebrow\">LOCAL MODEL WORKBENCH</p><h1>LoRA 权重调节<br class=\"mobile-only\">与模型评测<span class=\"accent\"></span></h1><p class=\"subtitle\">从单次推理到自动权重寻优，所有实验在本机完成</p></div>\n  <div class=\"steps\"><span><b>01</b> 连接模型</span><span><b>02</b> 设置权重</span><span><b>03</b> 运行实验</span></div>\n </section>\n <section class=\"panel connection\">\n  <div class=\"section-icon\">↗</div><div class=\"conn-title\"><h2>模型连接</h2><p id=\"model-name\">连接正在运行的 llama.cpp 服务</p></div>\n  <label class=\"sr-only\" for=\"endpoint\">本地服务地址</label><input id=\"endpoint\" value=\"http://127.0.0.1:8080\" spellcheck=\"false\"><button id=\"connect\" class=\"primary\">连接模型</button>\n </section>\n <div id=\"notice\" role=\"status\" class=\"notice\" hidden></div>\n <div class=\"workspace\">\n  <aside class=\"panel weights\">\n   <div class=\"panel-head\"><div><div class=\"eyebrow\">ADAPTERS</div><h2>LoRA 权重</h2></div><span id=\"adapter-count\" class=\"count\">0</span></div>\n   <p class=\"muted\">0 为关闭，1 为原始强度，最大 2。仅对当前实验生效</p>\n   <div id=\"adapters\" class=\"adapters\"><div class=\"empty\"><span>＋</span><p>连接模型后显示已加载的适配器</p></div></div>\n   <div class=\"weights-foot\"><button id=\"reset\" class=\"secondary\" disabled>全部归零</button><button id=\"all-one\" class=\"secondary\" disabled>全部设为 1</button></div>\n   <div class=\"weights-foot presets\"><button id=\"save-weights\" class=\"secondary\" disabled>↓ 保存权重</button><button id=\"load-weights\" class=\"secondary\" disabled>↑ 导入权重</button><input type=\"file\" id=\"weight-file\" accept=\".json,application/json\" hidden></div>\n   <div class=\"tip\"><span>ⓘ</span><p><b>原始模型文件不会被修改</b><br>先将适配器加载到 llama.cpp，再调整这里的滑块。云端 API 不支持这种控制</p></div>\n  </aside>\n  <section class=\"panel experiments\">\n   <div class=\"tabbar\" role=\"tablist\" aria-label=\"实验模式\"><button role=\"tab\" aria-selected=\"true\" id=\"tab-compare\" class=\"active\"> <span>◈</span> 权重对照</button><button role=\"tab\" aria-selected=\"false\" id=\"tab-search\"><span>✳</span> 自动寻优</button></div>\n   <div id=\"compare\" class=\"tab-content\" role=\"tabpanel\" aria-labelledby=\"tab-compare\">\n    <div class=\"mode-heading\"><div><h2>同一提示，两种权重</h2><p>同时对照全零基线与左侧滑块组合</p></div><span class=\"pill\">A/B</span></div>\n    <label for=\"prompt\">输入测试问题</label><textarea id=\"prompt\" rows=\"4\" placeholder=\"例如：请用一句话解释什么是递归\"></textarea>\n    <div class=\"form-grid two\"><div><label for=\"compare-mode\">推理模式</label><select id=\"compare-mode\"><option value=\"chat\">聊天模式 Chat</option><option value=\"completion\">文本续写 Completion</option></select></div><div><label for=\"compare-tokens\">最大生成 token</label><input id=\"compare-tokens\" type=\"number\" value=\"96\" min=\"1\" max=\"512\"></div></div>\n    <details class=\"advanced\"><summary>更多设置（可选）</summary><div class=\"form-grid two\"><div><label for=\"compare-seed\">随机种子</label><input id=\"compare-seed\" type=\"number\" value=\"42\" min=\"0\" max=\"2147483500\"></div><div><label for=\"compare-rule\">评分方法</label><select id=\"compare-rule\"><option value=\"observe\">只观察输出</option><option value=\"exact\">精确匹配</option><option value=\"contains\">包含指定文本</option></select></div></div><div id=\"compare-expect-wrap\" hidden><label for=\"compare-expect\">期望输出</label><input id=\"compare-expect\"></div></details>\n    <div class=\"actionbar\"><span class=\"muted\">预计 2 次本地推理</span><button id=\"run-compare\" class=\"primary\" disabled>▶ 开始对照</button></div>\n   </div>\n   <div id=\"search\" class=\"tab-content\" role=\"tabpanel\" aria-labelledby=\"tab-search\" hidden>\n    <div class=\"mode-heading\"><div><h2>自动寻找权重组合</h2><p>训练集选候选，独立验证集检验效果</p></div><span class=\"pill\">SEARCH</span></div>\n    <div class=\"toolrow\"><button id=\"basic-mode\" class=\"small active-sub\">表单模式</button><button id=\"json-mode\" class=\"small\">高级 JSON</button><button id=\"load-example\" class=\"ghost\">载入示例</button></div>\n    <div id=\"search-basic\">\n     <label>参与搜索的适配器与候选权重</label><div id=\"axes\" class=\"axes\"><p class=\"muted\">至少加载两个 LoRA 后可选择</p></div>\n     <div class=\"form-grid three\"><div><label for=\"search-method\">搜索算法</label><select id=\"search-method\"><option value=\"grid\">网格（完整）</option><option value=\"beam\">束搜索（省预算）</option></select></div><div><label for=\"search-budget\">推理预算（次）</label><input id=\"search-budget\" type=\"number\" min=\"8\" max=\"240\" value=\"54\"></div><div><label for=\"search-tokens\">最大 token</label><input id=\"search-tokens\" type=\"number\" min=\"1\" max=\"512\" value=\"32\"></div></div>\n     <div class=\"dataset\"><div class=\"dataset-head\"><div><h3>训练测试集</h3><p>用于评价并选择候选权重</p></div><button id=\"add-train\" class=\"ghost\">＋ 添加</button></div><div id=\"train-cases\"></div></div>\n     <div class=\"dataset\"><div class=\"dataset-head\"><div><h3>独立验证集</h3><p>请填写不同的问题，不参与候选选择</p></div><button id=\"add-validation\" class=\"ghost\">＋ 添加</button></div><div id=\"validation-cases\"></div></div>\n     <p id=\"budget-note\" class=\"hint\"></p>\n    </div>\n    <div id=\"search-json-wrap\" hidden><label for=\"search-json\">高级配置 JSON（支持工具调用测试、多条消息）</label><textarea id=\"search-json\" rows=\"12\" spellcheck=\"false\" placeholder=\"可载入示例或粘贴既有实验配置\"></textarea><label for=\"import-config\" class=\"file-label\">导入 JSON 文件</label><input id=\"import-config\" type=\"file\" accept=\".json,application/json\"></div>\n    <div class=\"actionbar\"><span class=\"muted\">结果不会自动修改全局设置</span><button id=\"run-search\" class=\"primary\" disabled>▶ 开始自动寻优</button></div>\n   </div>\n  </section>\n </div>\n <section id=\"results\" class=\"panel results\">\n  <div class=\"panel-head\"><div><div class=\"eyebrow\">EXPERIMENT RESULTS</div><h2>实验结果</h2></div><div class=\"downloads\"><button id=\"cancel\" class=\"danger\" hidden>停止实验</button><button id=\"download-json\" class=\"secondary\" disabled>↓ JSON</button><button id=\"download-report\" class=\"secondary\" disabled>↓ HTML 报告</button></div></div>\n  <div id=\"progress\" hidden><div class=\"progress-label\"><span id=\"progress-phase\" role=\"status\">准备中</span><span id=\"progress-number\"></span></div><progress id=\"progress-bar\" value=\"0\" max=\"1\"></progress></div>\n  <div id=\"result-body\"><div class=\"empty result-empty\"><span>◈</span><h3>等待实验</h3><p>连接模型、设置权重，然后开始对照或寻优</p></div></div>\n </section>\n <footer><span>LoRA Lab · 独立开源项目 · 本地运行</span><span>不上传提示词 · 不执行模型生成的工具命令</span></footer>\n</main>\n";
 const CSS=":host{--bg:#10111a;--panel:#191b29;--panel2:#202334;--line:#2b2f45;--txt:#f3f3fb;--muted:#969bb6;--violet:#a18aff;--violet2:#8062e8;--mint:#72dab3;--warn:#f8c377;--red:#ff8998;--radius:17px}\n*{box-sizing:border-box}.app-shell{margin:0;background:radial-gradient(ellipse at 20% -10%,#26213e 0%,transparent 45%),var(--bg);color:var(--txt);font:14px/1.6 -apple-system,BlinkMacSystemFont,\"Segoe UI\",\"Microsoft YaHei\",system-ui,sans-serif;min-height:100%}button,input,textarea,select{font:inherit}button{border:0;cursor:pointer;transition:background .18s,transform .18s,opacity .18s}button:disabled{opacity:.4;cursor:not-allowed}button:not(:disabled):active{transform:translateY(1px)}button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid var(--violet);outline-offset:3px}\n.top{height:76px;padding:0 max(24px,calc((100% - 1280px)/2));border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;background:#141622e6;backdrop-filter:blur(10px)}.brand{display:flex;align-items:center;gap:12px}.brand strong{display:block;font-size:24px;line-height:1.05;letter-spacing:-1.2px}.brand strong span{color:var(--violet)}.brand small{font-size:11px;color:var(--muted);letter-spacing:1px}.mark{width:40px;height:40px;border-radius:12px;background:linear-gradient(145deg,#b6a2ff,#7654dc);display:flex;align-items:center;justify-content:center;gap:4px;box-shadow:0 6px 22px #8058ed35}.mark b{width:4px;border-radius:5px;background:white;height:18px;transform:rotate(20deg)}.mark b:nth-child(2){height:30px}.mark b:nth-child(3){height:12px}.top-right{display:flex;gap:14px;align-items:center}.version{color:var(--muted);font:12px ui-monospace,monospace}.badge{border:1px solid #3a3c52;padding:6px 12px;border-radius:24px;color:#b4b7cc;white-space:nowrap}.badge i{display:inline-block;background:#8a8fa8;border-radius:50%;width:7px;height:7px;margin-right:4px}.badge.connected{color:var(--mint);border-color:#2e574b;background:#163329}.badge.connected i{background:var(--mint)}\nmain{max-width:1240px;margin:auto;padding:28px 24px 18px}.intro{display:flex;align-items:end;justify-content:space-between;gap:24px;margin-bottom:22px}.eyebrow{font-size:10px;color:var(--violet);font-weight:700;letter-spacing:2px;margin:0 0 5px}.intro h1{font-size:clamp(28px,3.6vw,46px);font-weight:750;line-height:1.2;letter-spacing:-1.8px;margin:7px 0 10px}.accent{color:var(--violet)}.subtitle{color:var(--muted);margin:0;font-size:14px}.mobile-only{display:none}.steps{display:flex;gap:12px;flex-wrap:wrap}.steps span{color:var(--muted);white-space:nowrap;font-size:12px}.steps b{display:inline-block;border:1px solid #4c426c;border-radius:6px;color:var(--violet);font:12px ui-monospace,monospace;padding:4px;margin-right:3px}\n.panel{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);box-shadow:0 12px 36px #07081226}.connection{display:flex;align-items:center;padding:15px 19px;gap:14px;margin-bottom:18px}.section-icon{display:grid;place-items:center;background:#282640;color:var(--violet);font-size:23px;width:41px;height:41px;border-radius:11px}.conn-title{flex:1;min-width:150px}.conn-title h2,.panel h2{font-size:18px;margin:0;letter-spacing:-.3px}.conn-title p{font-size:12px;color:var(--muted);margin:2px 0 0;overflow-wrap:anywhere}.connection input{max-width:370px;margin:0}.primary{color:#fff;background:linear-gradient(135deg,#9b83f4,#7958dc);border:1px solid #b09aff55;padding:10px 20px;font-weight:650;border-radius:10px;box-shadow:0 5px 16px #432f9b40;white-space:nowrap}.primary:hover:not(:disabled){background:#9e83ff}.secondary,.small,.ghost{background:#232638;color:#c6cbdf;padding:8px 12px;border-radius:9px;border:1px solid #34384e}.secondary:hover:not(:disabled),.ghost:hover:not(:disabled),.small:hover:not(:disabled){background:#35364d}.ghost{color:var(--violet);background:transparent;border-color:transparent;font-weight:600}.danger{background:#492635;color:#ffabb5;padding:9px 13px;border-radius:9px;border:1px solid #704251}\n.notice{margin:-4px 0 16px;padding:10px 14px;background:#29334b;color:#d3dcf6;border:1px solid #3f507a;border-radius:10px;overflow-wrap:anywhere}.notice.error{background:#342431;border-color:#6a384c;color:#ffc0cc}.notice.ok{background:#15342c;border-color:#345b50;color:#a3eccc}\n.workspace{display:grid;grid-template-columns:minmax(270px,350px) minmax(0,1fr);gap:18px;align-items:start}.weights{padding:21px}.panel-head{display:flex;justify-content:space-between;align-items:center;gap:10px}.count{display:grid;place-items:center;min-width:32px;height:32px;border:1px solid #494260;border-radius:9px;color:var(--violet);background:#2a263e;font:15px ui-monospace,monospace}.muted{color:var(--muted);font-size:12px}.weights>p{margin:9px 0 18px}.adapters{display:flex;flex-direction:column;gap:14px}.adapter{border:1px solid #34364b;background:var(--panel2);border-radius:12px;padding:14px 13px 12px}.adapter-top{display:flex;justify-content:space-between;gap:10px;align-items:center}.adapter-name{font-weight:650;overflow-wrap:anywhere;word-break:break-word}.adapter-name small{display:block;color:var(--muted);font:11px ui-monospace,monospace;margin-top:2px}.scale{width:82px;max-width:82px;min-width:0;font:15px ui-monospace,monospace;font-weight:700;color:var(--violet);min-width:51px;text-align:center;background:#2c2646;padding:5px 6px;border-radius:7px}.adapter input[type=range]{padding:0;margin:17px 0 3px;width:100%;accent-color:var(--violet);height:18px;cursor:pointer;border:0;background:transparent}.ticks{display:flex;justify-content:space-between;color:#9095ad;font:10px ui-monospace,monospace}.weights-foot{display:flex;gap:8px;flex-wrap:wrap;margin-top:15px}.weights-foot button{flex:1;font-size:12px}.tip{margin-top:20px;padding:12px;border-top:1px solid var(--line);display:flex;gap:10px;color:var(--muted);font-size:12px}.tip span{color:var(--violet)}.tip p{margin:0}.tip b{color:#c9cbe0;font-size:12px}\n.empty{color:var(--muted);min-height:150px;display:flex;align-items:center;justify-content:center;flex-direction:column;text-align:center;padding:20px;border:1px dashed #40445c;border-radius:12px}.empty span{display:grid;place-items:center;width:46px;height:46px;font-size:28px;color:var(--violet);background:#2b2644;border-radius:13px}.empty p{font-size:13px;margin:8px 0}.empty h3{margin:10px 0 0;color:#d7d8e7;font-size:15px}\n.tabbar{padding:7px;background:#151723;border-bottom:1px solid var(--line);border-radius:17px 17px 0 0;display:flex;gap:8px}.tabbar button{padding:12px 18px;flex:1;color:var(--muted);background:transparent;border-radius:10px;font-weight:650}.tabbar button span{color:var(--violet);margin-right:5px}.tabbar button.active{background:#27273b;color:#f2eaff;border:1px solid #434063}.tab-content{padding:22px}.mode-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px}.mode-heading h2{font-size:21px}.mode-heading p{font-size:13px;color:var(--muted);margin:3px 0}.pill{padding:5px 8px;border-radius:6px;color:var(--violet);background:#2b2546;font:11px ui-monospace,monospace;letter-spacing:1px}.form-grid{display:grid;gap:12px;margin-top:13px}.two{grid-template-columns:1fr 1fr}.three{grid-template-columns:repeat(3,1fr)}label{display:block;font-size:12px;font-weight:650;color:#c7ccde;margin:0 0 6px}input,textarea,select{background:#121521;border:1px solid #363b52;border-radius:9px;color:var(--txt);padding:10px 12px;width:100%;min-width:0;outline:none}input:disabled,select:disabled,textarea:disabled{opacity:.5}textarea{resize:vertical;min-height:84px}input::placeholder,textarea::placeholder{color:#727994}input[type=checkbox]{accent-color:var(--violet);width:auto}select{appearance:auto}input[type=file]{font-size:12px}.advanced{margin-top:13px;border:1px solid #33364a;border-radius:10px;padding:10px 12px}.advanced summary{color:var(--muted);cursor:pointer}.advanced .form-grid{margin-bottom:8px}.actionbar{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:19px;padding-top:15px;border-top:1px solid var(--line)}.toolrow{display:flex;gap:8px;flex-wrap:wrap;margin:-8px 0 16px;align-items:center}.small{font-size:12px;padding:6px 10px}.active-sub{background:#3a2e5a;color:#e6dfff}.toolrow .ghost{margin-left:auto}.axes{display:grid;gap:8px;margin-bottom:12px}.axis{display:grid;grid-template-columns:auto minmax(80px,1fr) minmax(100px,145px);align-items:center;gap:9px;background:#212334;border-radius:9px;padding:9px}.axis label{margin:0;overflow-wrap:anywhere}.axis input[type=text]{padding:7px 9px;font:12px ui-monospace,monospace}.dataset{margin-top:18px;border:1px solid var(--line);border-radius:12px;padding:13px}.dataset-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:9px}.dataset-head h3{font-size:15px;margin:0}.dataset-head p{font-size:12px;color:var(--muted);margin:2px 0}.case{margin-top:9px;padding:9px;background:#141725;border:1px solid #2e344a;border-radius:9px;display:grid;grid-template-columns:1fr auto;gap:7px}.case textarea{grid-column:1/3;min-height:52px;resize:vertical}.case select,.case input{padding:7px 9px;font-size:12px}.case .expect{grid-column:1/3}.case button{padding:6px 9px;color:var(--red);background:transparent}.hint{color:var(--muted);font-size:12px;white-space:pre-wrap;margin-bottom:0}.file-label{margin-top:10px}\n.results{padding:20px;margin-top:18px}.downloads{display:flex;gap:8px;flex-wrap:wrap}.result-empty{margin-top:15px;min-height:170px}.progress-label{display:flex;justify-content:space-between;color:#c8cbe0;margin:15px 0 6px;font-size:12px}progress{width:100%;height:11px;accent-color:var(--violet);border:0}.result-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:15px}.output-card{padding:15px;border:1px solid var(--line);background:#141723;border-radius:12px;min-width:0}.output-card h3{font-size:15px;margin:0;color:var(--violet);display:flex;justify-content:space-between;gap:10px}.output-card pre,details.raw pre{font:13px/1.6 ui-monospace,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;color:#edf0f8;max-height:380px;overflow:auto;margin:12px 0}.metric-row{display:flex;gap:10px;color:var(--muted);font-size:12px;flex-wrap:wrap}.metric{color:#e0dfff}.status-pass{color:var(--mint)}.status-fail{color:var(--red)}.stat-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:16px}.stat{background:#212435;border-radius:10px;border:1px solid var(--line);padding:11px}.stat small{color:var(--muted);display:block}.stat b{font-size:20px;color:var(--mint);overflow-wrap:anywhere}.table-wrap{overflow:auto;margin-top:12px}table{width:100%;border-collapse:collapse;text-align:left;white-space:nowrap}th,td{padding:8px 10px;border-bottom:1px solid var(--line)}th{color:var(--muted);font-size:12px}td{font-size:13px}.bar{display:inline-block;vertical-align:middle;background:#34364d;width:93px;height:8px;margin-right:6px;border-radius:99px;overflow:hidden}.bar progress{height:8px;display:block;accent-color:#a18aff}.recommend{margin:14px 0;background:#18382e;border:1px solid #3e6658;color:#b3f1d5;padding:12px 14px;border-radius:10px}.recommend button{margin-left:8px}.raw{margin-top:10px;color:var(--muted);border-bottom:1px solid var(--line);padding:8px 2px}.raw summary{cursor:pointer}.result-subtitle{font-size:15px;margin:19px 0 5px}footer{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;color:#757b95;font-size:11px;margin:22px 0 6px}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}[hidden]{display:none!important}\n@media(max-width:870px){.steps{display:none}.workspace{grid-template-columns:1fr}.connection{flex-wrap:wrap}.conn-title{flex:1}.connection input{max-width:none;flex:1;min-width:180px}.weights .adapters{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}.weights .tip{margin-top:10px}.intro h1{letter-spacing:-.8px}}\n@media(max-width:530px){main{padding:18px 12px}.top{padding:0 13px;height:65px}.top-right{gap:6px}.brand strong{font-size:22px}.brand small{font-size:9px}.version{display:none}.intro{margin-bottom:14px}.intro h1{font-size:30px}.mobile-only{display:block}.connection{padding:12px;gap:9px}.connection input{width:100%;flex-basis:100%}.connection .primary{width:100%}.weights,.results,.tab-content{padding:14px}.panel-head{align-items:flex-start}.form-grid.three{grid-template-columns:1fr 1fr}.form-grid.two{grid-template-columns:1fr}.result-grid{grid-template-columns:1fr}.stat-grid{grid-template-columns:1fr 1fr}.tabbar button{padding:11px 8px}.actionbar{align-items:stretch;flex-direction:column}.actionbar button{width:100%}.downloads{justify-content:flex-end}.section-icon{width:36px;height:36px}.axes .axis{grid-template-columns:auto 1fr}.axis input[type=text]{grid-column:1/3}.toolrow .ghost{margin-left:0}.case{grid-template-columns:1fr 40px}.section-icon{display:none}}\n\n.adapter .scale{width:82px;max-width:82px;padding:5px 6px;border:1px solid #4b4268;font-size:14px}.presets{margin-top:8px}.presets button{font-size:11px}\n\n:host{display:block;height:100%;width:100%;overflow:auto;container-type:inline-size}.app-shell{min-height:100%;} .top{padding-inline:24px;height:58px}.intro h1{font-size:clamp(26px,3cqw,38px)} @container(max-width:850px){.workspace{grid-template-columns:1fr}.steps{display:none}.connection{flex-wrap:wrap}.connection input{max-width:none;flex:1;min-width:180px}.weights .adapters{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}} @container(max-width:520px){.result-grid,.form-grid.two{grid-template-columns:1fr}.stat-grid{grid-template-columns:1fr 1fr}.actionbar{flex-direction:column;align-items:stretch}.axis{grid-template-columns:auto 1fr}.axis input[type=text]{grid-column:1/3}.connection input{flex-basis:100%}.connection .primary{width:100%}.downloads{justify-content:flex-end}.top{padding-inline:12px}}";
 function mount(root,request){
 let disposed=false;
 root.innerHTML='';
 const style=document.createElement('style');style.textContent=CSS;root.append(style);
 const shell=document.createElement('div');shell.className='app-shell';shell.innerHTML=HTML;root.append(shell);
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
 }});
