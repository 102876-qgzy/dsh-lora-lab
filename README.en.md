# DSH LoRA Lab – Visual LoRA Weight Optimization for DeepSeek Harness

[简体中文](README.md) · [Quick start (Chinese)](QUICKSTART.md) · [FAQ](docs/FAQ.md) · [Architecture](docs/ARCHITECTURE.md) · [Changelog](CHANGELOG.md)

LoRA Lab is an independent native DeepSeek Harness plugin for **local LLM LoRA weight scaling, multi-LoRA adapter mixing, automatic adapter weight search and reproducible LLM evaluation**

Its integrated workbench uses the localhost llama.cpp inference server and compatible GGUF LoRA adapters. No standalone graphical application is required

![LoRA Lab native DeepSeek Harness sidebar and weight controls](assets/native-panel.png)

## What it does

- Visual sliders and precise numeric LoRA scale controls, with saved and imported weight presets
- Request-level dynamic LoRA scaling and A/B testing against a zero-adapter baseline
- Budgeted grid search / layered beam search for LoRA weight optimization
- Separate selection and validation datasets to reject unvalidated gains
- Pairwise LoRA adapter interaction analysis on the same held-out tasks
- Text and tool-call evaluation, latency, tokens per second, first-token log probabilities, and downloadable JSON/HTML results
- Optional CLI and native Harness tools, in addition to the integrated client panel

## Install and use

1. Install the prebuilt `dsh-lora-lab-0.3.1.tgz` using Harness's Plugins → Installed → Add plugin; enable it
2. Open **LoRA Lab** from the sidebar and connect your existing localhost llama.cpp server with compatible adapters loaded
3. Set scales, enter a prompt and compare results; or run automatic search with distinct training and validation cases

The plugin does not modify weights of the hosted DeepSeek API. It does not train adapters, permanently merge model files or execute generated commands

**Verified environment:** DeepSeek Harness 0.4.0-rc.2, llama.cpp b13880, Qwen2.5-0.5B-Instruct GGUF, two compatible LoRA adapters

The previous version completed 39 real model search generations and retained the baseline when tuning failed to improve held-out accuracy. The native v0.3.0 UI was tested with real model requests and report exports. Version 0.3.1 passed 55 automated tests and a real native Harness browser run covering exact numeric scale 0.333, weight preset import/export, confirmed request scales, two A/B generations and eight search generations. See the [architecture and evidence](docs/ARCHITECTURE.md)

## Developer quick start

```sh
npm install --ignore-scripts
npm run build:client
npm test
npm pack
```

Relevant technologies: DeepSeek Harness plugin SDK, llama.cpp HTTP API, GGUF, PEFT adapter inference, LoRA scale sweeps, LLM evaluation, tool-call testing, reproducibility, request isolation

MIT-licensed independent project. Not affiliated with DeepSeek. Third-party model weights are distributed separately
