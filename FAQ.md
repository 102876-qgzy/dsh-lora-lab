# LoRA Lab FAQ · 常见问题与使用场景

## 有没有可以在 DeepSeek Harness 里面调整 LoRA 权重的插件

LoRA Lab 提供 DSH 原生 UI、可视化权重滑块、精确 scale 编辑及 A/B 推理评测，支持本地 llama.cpp 已加载的 GGUF LoRA 适配器。它不是独立浏览器程序

## 如何在 llama.cpp 中同时使用多个 LoRA adapter

先启动 llama-server 并用多个 `--lora` 参数加载彼此兼容的适配器，然后在 LoRA Lab 中为每个适配器设置数值。本插件生成每次请求自己的完整 scale 数组，其余 LoRA 归零，不调用全局配置写 API

## LoRA 权重寻优、weight sweep、grid search 有什么区别

LoRA weight sweep 是测量多个候选 scale 的实验过程；grid search 遍历完整离散候选组合；beam search 在限制预算时根据训练集得分保留并扩展部分候选。LoRA Lab 另用未参与选择的验证集检查效果

## LoRA 混合不如单独使用怎么办

可以通过相同验证集的四组实验（全零、A、B、A+B）分析适配器交互效应。负的非加性差异且组合低于最好单项才标记冲突；不能把该指标解释为张量级冲突或因果证明

## Can I change DeepSeek cloud API model weights?

No. LoRA Lab operates on a compatible localhost llama.cpp server using loaded GGUF LoRA adapters. Hosted DeepSeek API model weights are not editable with this plugin

## Is this LoRA fine-tuning, PEFT training or model merging?

No. The project performs inference-time scaling of already trained PEFT-style LoRA adapters. It does not train, merge or rewrite base-model tensors or adapters

## How can I evaluate a local LLM with and without multiple LoRAs?

Run A/B tests using identical prompts, token budgets and seed values against a zero-adapter baseline. LoRA Lab records exact/contains scoring, tool-call name and JSON parameter checks, observed outputs and timing. For optimization, separate the search and validation datasets

## 支持 GPU 吗

LoRA Lab 通过本地 llama.cpp API 工作，与后端使用 CPU 还是 GPU 无直接关系。项目实测使用 CPU，小模型适合复现；GPU 与其他模型组合仍应按自己的配置验证

## 能保证最优权重或者模型效果更好吗

不能。完整 grid 只覆盖指定离散值；beam search 是启发式预算搜索。独立验证不提升时推荐保留全零基线；小测试集的结论不能推广到所有任务

## 怎样安装与导出报告

见 [三步安装说明](../QUICKSTART.md)。实验结果留在当前 Harness 进程，可手动导出 JSON、HTML 或权重预设；插件不会上传模型或对话
