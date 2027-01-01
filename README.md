# LoRA Lab – DeepSeek Harness LoRA 权重调节与模型评测插件

[English README](README.en.md) · [三步安装教程](QUICKSTART.md) · [常见问题 FAQ](docs/FAQ.md) · [技术架构](docs/ARCHITECTURE.md) · [更新记录](CHANGELOG.md)

**DSH LoRA Lab** 是 DeepSeek Harness 原生本地 LLM 实验插件，使用 llama.cpp 与 GGUF LoRA adapter 支持动态权重缩放（LoRA weight scaling）、多适配器混合（multi-LoRA mixing）、自动权重寻优（LoRA weight optimization）、A/B 对照评测以及适配器交互效应分析

无需单独安装外部 GUI，在 Harness 左侧导航进入 LoRA Lab，即可调节可视化滑块、输入测试问题、比较模型输出、自动搜索权重组合及导出可复现实验报告

![DeepSeek Harness 原生 LoRA Lab 权重滑块与本地模型 A/B 对照界面](assets/native-panel.png)

> Independent community plugin · 非 DeepSeek 官方产品 · 支持本地 llama.cpp 模型，不支持修改 DeepSeek 云 API 的模型权重

## 适用于哪些需求

| 需求 | LoRA Lab 可以做什么 |
|---|---|
| DeepSeek Harness LoRA 插件 / DSH plugin | 安装后从原生侧栏打开可视化权重工作台 |
| 本地语言模型 LoRA 权重调节器 | 0–2 scale、可视化滑块、精确数字输入、保存和导入权重预设 |
| llama.cpp 多 LoRA 动态混合 | 每次请求独立传入完整 adapter scale 向量，不写入全局配置 |
| LoRA 自动寻优 / LoRA weight sweep | 网格搜索与预算约束束搜索，训练集选候选，独立验证集评估 |
| 大语言模型评测 / LLM evaluation | 文本准确率、工具调用正确性、推理速度、首 token logprob、原始输出 |
| LoRA 权重冲突检测 | 通过成对对照测试衡量适配器的行为交互效应，不声称直接检测张量冲突 |
| 本地 AI 实验报告 | JSON 与离线 HTML、配置 SHA-256、请求前后全局状态检查 |

## 三步使用

1. 从发布包下载 `dsh-lora-lab-0.3.1.tgz` 后，在 DeepSeek Harness 的「插件 → 已安装 → 添加插件」填写安装包完整路径，安装并启用
2. 点击侧栏 **LoRA Lab**，连接已在本机运行、加载兼容 GGUF LoRA 的 llama.cpp 服务，例如 `http://127.0.0.1:8080`
3. 拖动滑块或输入精确权重，输入问题并开始对照；也可切换自动寻优，选择候选权重与训练/独立验证问题

[查看完整安装方法与免费 CPU 演示模型](QUICKSTART.md)

无需另开网页工作台，Windows 版 Harness 自带运行时；本地模型与 llama.cpp 推理后端需要单独准备

## 技术特点

- **Request-level LoRA scaling**：每次推理隔离权重，未选择的适配器归零，不调用全局权重写接口，不修改底模与适配器文件
- **LoRA merging vs mixing**：这里在推理时应用 W + Σ(sᵢ ΔWᵢ)，不是永久模型合并，也不是 LoRA / QLoRA 微调训练
- **权重生效证据**：在后端回传实际权重数组时校验每项 scale；若不一致，该推理记录为错误；没有回传则明确标注未确认，另保留 logprob 差异证据
- **可复现 LLM 实验**：固定 seed、temperature=0、token 预算、禁止 prompt cache、轮换测试顺序，记录模型与适配器信息
- **自动搜索与独立验证**：Grid Search 或分层 Beam Search，生成预算最多 240 次；没有验证提升就推荐全零基线，失败结果不输出确定推荐
- **Adapter interaction**：S(A+B) − S(A) − S(B) + S(0) 分析组合相对单项的表现，结果仅适用于当前任务集
- **Tool calling evaluation**：支持文本匹配、工具名及 JSON 参数精确比对、无工具预期；不会执行生成的命令或函数
- **本地与原生**：Harness client slots + Host Typert RPC，拒绝非 owner、非回环地址和重定向，单活动任务，可取消并手动导出数据

## 真实验证

历史验证使用公开的 Qwen2.5-0.5B-Instruct Q4_K_M GGUF、Git 与 ImageMagick 两个兼容 LoRA、llama.cpp b13880、DeepSeek Harness 0.4.0-rc.2

同一 prompt 和 seed 的 A/B 实验，全零首 token logprob 为 -0.7966，Git scale 1 时为 -2.2646；真实变化表明适配器对本次推理产生影响

v0.2.0 完成 39 次真实权重搜索推理，独立验证发现底模反而更优，程序正确建议保留全零权重；v0.3.0 在实际 Harness 内完成 2 次对照、8 次自动寻优及报告导出，43 项回归测试通过

v0.3.1 真实原生界面通过精确权重 0.333、预设保存/导入、两次实际权重回传校验、8 次自动寻优、HTML/JSON 下载与窄屏检查；55 项自动化测试全部通过，原始证据见 evidence/release-browser-test.txt 

小样本仅用于验证实现和实验流程，不能作为模型总体能力提升的证明

## 兼容性与开发

| 组件 | 兼容范围 |
|---|---|
| DeepSeek Harness | 针对 0.4.0-rc.2；其他版本未确认 |
| llama.cpp | 实测 b13880；需支持请求级 LoRA scale |
| 模型 | 本地语言模型 + 兼容 GGUF LoRA |
| 平台 | 实际云 Linux Web Client 验证；Windows 桌面待实机确认 |
| 依赖 | Node.js ≥22.19（CLI/开发）；桌面 Harness 自带运行时 |

```sh
npm install --ignore-scripts
npm run build:client
npm test
npm pack
```

技术实现见 [ARCHITECTURE.md](docs/ARCHITECTURE.md)；真实原始数据、哈希及回归结果位于源码包 evidence 目录

## 相关技术文档

- [DeepSeek Harness 插件开发与打包](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.md)
- [DeepSeek Harness Client Modules](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/client-modules.md)
- [llama.cpp Server API](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md)
- [Qwen2.5-0.5B-Instruct GGUF](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF)
- [Command LoRAs](https://huggingface.co/wexare/command-loras)

MIT License · Independent community project · 模型和 LoRA 采用各自的许可，不随插件包分发
