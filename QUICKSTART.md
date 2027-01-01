# LoRA Lab · 安装与使用（3 步）

## 1. 安装到 DeepSeek Harness

下载 `dsh-lora-lab-0.3.1.tgz`；**不需要解压**

在 DeepSeek Harness 左边点击「插件」→「已安装」→「添加插件」，在安装来源填入下载的 .tgz 文件的完整本地路径，例如：

```text
D:\Downloads\dsh-lora-lab-0.3.1.tgz
```

确认安装并启用。左侧会出现 **LoRA Lab**（若未显示，查看「更多」或重启 Harness）。当前验证版本：DeepSeek Harness 0.4.0-rc.2；其他版本暂未确认

## 2. 连接模型

打开左侧「LoRA Lab」，填写正在运行的本地 llama.cpp 地址（默认 `http://127.0.0.1:8080`），点击「连接模型」。界面会显示实际已加载的 LoRA 适配器

> 插件界面完全在 Harness 内，不会弹出另一个程序或网页；但 **必须有支持 LoRA 的本地推理后端**。DeepSeek 官方云模型 API 不开放权重修改

## 3. 开始实验

- **对照推理**：拖动左侧滑块 → 输入问题 →「开始对照」，比较全零基线和当前权重
- **自动寻优**：切换「自动寻优」→ 选两个或更多适配器 → 填写训练测试和独立验证问题 →「开始自动寻优」。可点击「载入示例」体验高级工具调用测试
- **结果**：查看模型输出、评分排名、速度、交互分析；下载 JSON 或 HTML 报告。推荐权重仅复制到滑块，不改变全局设置

0 = 关闭，1 = 原始强度，2 = 放大影响；并非越大越好。也可以直接输入精确数字，或保存 / 导入权重预设

## 没有本地模型？（可选，第一次准备）

下载官方 [llama.cpp b13880](https://github.com/ggml-org/llama.cpp/releases/tag/b13880) Windows x64 CPU 版并完整解压，再下载轻量演示组合：

- [Qwen2.5-0.5B-Instruct Q4_K_M](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf)，改名 qwen.gguf；
- [Git LoRA](https://huggingface.co/wexare/command-loras/resolve/ebb9de2280560ced8bf51097bd1561147e90c5e1/git.gguf) 与 [ImageMagick LoRA](https://huggingface.co/wexare/command-loras/resolve/ebb9de2280560ced8bf51097bd1561147e90c5e1/imagemagick.gguf)

将三个 GGUF 与 llama-server.exe 放在同一目录，在该目录打开 PowerShell，执行：

```powershell
.\llama-server.exe -m .\qwen.gguf --lora .\git.gguf --lora .\imagemagick.gguf --lora-init-without-apply --host 127.0.0.1 --port 8080 -c 2048 -ngl 0 -np 2 --jinja
```

保持本地推理服务运行，在 Harness 内连接即可。已有模型的开发者使用自己的匹配 GGUF LoRA，不需下载示例。不要对外网开放未认证的模型服务
