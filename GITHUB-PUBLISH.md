# GitHub 发布与搜索可发现性设置

## 仓库名

`dsh-lora-lab`

## GitHub About → Description（直接复制）

DeepSeek Harness 原生 LoRA 权重调节器 | Local LLM LoRA weight scaling, multi-adapter mixing, GGUF weight optimization, A/B evaluation and interaction analysis with llama.cpp

## GitHub About → Topics

```text
deepseek-harness dsh-plugin lora lora-adapter llama-cpp gguf local-llm llm-evaluation model-evaluation adapter-mixing ab-testing grid-search beam-search tool-calling inference reproducibility
```

打开公开仓库右侧 About 的齿轮，填入 Description，逐个添加 Topics。Topics 不能仅靠提交文件自动设置

## Release

Tag: v0.3.1

Title: LoRA Lab v0.3.1 · Native LoRA Weight Optimizer for DeepSeek Harness

简介：原生可视化本地 LoRA 权重实验工具，包括多适配器混合、A/B 评测、自动网格/束搜索、独立验证、交互分析、权重预设、真实实验报告

Release 附件：`dsh-lora-lab-0.3.1.tgz`（直接安装包）和可选源码压缩包；源代码应以文件形式上传到仓库

## 搜索曝光策略

README 前几段同时包含中文与英文的准确功能名称、适配器类型、框架名、训练与推理的边界；FAQ 直接回答开发者真实会问的问题，配合技术说明和实际实验结果

可选 llms.txt 是简短文档索引，不是提高 AI 排名的特殊指令。GitHub 可按名称、Description、Topics 和 README 搜项目；公开后才有被索引的机会，不能保证被任何 AI 搜到或排名

官方参考：[GitHub 仓库搜索](https://docs.github.com/en/search-github/searching-on-github/searching-for-repositories)、[GitHub Topics](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics)、[Google AI 搜索优化指南](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)

正式发布后可申请 Harness 插件市场收录，需遵循市场提交规定。不要把未发布的版本描述为已在市场上线
