# 砚InkEmber

**AI驱动Axure画原型图**

把需求交给能在本机执行命令的 AI，让它生成 **Axure RP 11 可编辑的 `.rp` 文件**。不是一张截图，也不是只能在浏览器里看的网页。拿到文件后，可以在 Axure 中继续调整文字、元件、页面和交互，也可以让 AI 接着改下一版。

[交给 AI](#交给-ai) · [快速开始](#快速开始) · [效果展示](#效果展示) · [项目架构](#项目架构)

## 交给 AI

完成下方安装后，用支持**本机文件读写和终端命令**的 AI 打开这个仓库，让它先读本页和 [Windows 使用说明](README-RP11.md)。然后直接用自然语言交代需求：

| 你可以这样说 | AI 怎么做 |
| --- | --- |
| 「帮我做一个会议室预约原型：选日期和时段，提交前校验，做完先不用打开。」 | 把页面、数据和交互写成 `.rp1`，再用 `gen` 生成 `.rp`。 |
| 「保留上一版，把首页改成左右分栏，改完打开预览。」 | 根据上一版源码和 `.rp` 准备改稿请求，用 `revise` 输出新版本，再调用 `preview`。 |
| 「打开刚才那版给我看，不要重新生成。」 | 对已有的 `.rp` 调用 `preview`。 |

**砚是给 AI 调用的本地 CLI，不是聊天应用。** 仓库不内置模型、不要求配置 API Key，也不依赖 MCP 或 Computer Use。如果 AI 只能在云端执行命令，它可以帮你写 `.rp1`，但不能替你操作本机的 Axure；在 Windows 上运行下面的命令即可。

## 快速开始

**准备环境：** Windows、Git、Node.js 18+（推荐 22+）、Python 3.11+ 和 Axure RP 11。以下命令在 PowerShell 中运行，不用 `npm install`。

### 1. 克隆并安装

```powershell
git clone https://github.com/charcoal-fire-007/InkEmber.git
cd InkEmber
python -m venv .venv
$env:AXURE_PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
& $env:AXURE_PYTHON -m pip install -r .\requirements.txt
New-Item -ItemType Directory -Path .\data -Force | Out-Null
```

在 Axure RP 11 里新建项目，只留一个名为 `Page 1` 的空白页，把文件保存为仓库内的 **`data\blank-rp11.rp`**。这是生成原生文件用的模板，只需准备一次。模板放在其他位置、Axure 装在非默认目录，或 AI 使用的是另开的终端时，参考 [环境配置说明](README-RP11.md#1-安装与准备)。

### 2. 跑通生成、改稿和预览

先用仓库附带的源码检查环境是否就绪。下面是可以按顺序执行的三个独立命令；只想生成文件，跑第一条即可。

```powershell
$src = '.\examples\service-desk\workspace.rp1'
$rp = '.\generated\service-desk\v01\workspace.rp'

# 生成第一版，不启动 Axure
.\bin\axure.cmd gen $src $rp --version 11

# 写出第二版，不覆盖 v01
.\bin\axure.cmd revise .\examples\service-desk\revision.json

# 需要展示时，再打开第二版的本机浏览器预览
.\bin\axure.cmd preview .\generated\service-desk\v02\workspace.rp
```

做自己的原型时，把 `$src` 换成 AI 写好的 `.rp1`，输出选一个新的目录。继续改稿时，让 AI 根据上一版的源码、`.rp` 和修改要求生成请求 JSON。只交付给设计师编辑，发 `.rp` 即可；还要用砚改稿，就同时保留 `.rp1`、`.rp.baseline.json` 和源码引用的素材。

重复预览同一份文件会尝试复用工具开启的窗口。切换文件时，工具只正常关闭它自己打开的 Axure 窗口；遇到保存提示会停下来，不会替你丢弃改动。命令参数和排错见 [Windows 使用说明](README-RP11.md)。

## 效果展示

以下是砚生成的原型效果，GitHub 上可以直接看图，无需下载 `.rp`。这些是展示图，不是在线 Demo。

**桌面 Web · FORMA Audio Field 01** — 高保真耳机商品详情页，包含商品图册、规格区和购买面板。下图为编译器渲染的初始画面。[查看示例源码](examples/forma-audio/product.rp1)

![FORMA Audio Field 01：耳机商品详情、商品图册与规格区](docs/images/forma-field-01.jpg)

**桌面 Web · 门店运维台** — 原生中继器、筛选、详情面板和表单。下图截自 Axure RP 11 浏览器预览。

![门店运维台：桌面 Web 工单队列，截自 Axure RP 11 浏览器预览](docs/images/service-desk-queue.png)

**移动端 · 周末轻徒步** — 内嵌地图、动态面板和收藏状态。

<img src="docs/images/trail-mobile-preview.png" width="300" alt="周末轻徒步：包含地图、路线概览与收藏按钮的移动端原型，截自 Axure RP 11 浏览器预览">

想参考写法：[桌面工作台源码](examples/service-desk/workspace.rp1) · [移动端动态面板入门](examples/mobile-panel.rp1) · [更多示例](examples/)

## 项目架构

```text
用户需求 → AI 写 .rp1 → 本地 CLI → 原生 .rp → 在 Axure 中继续编辑
需要展示时：已有 .rp → preview → Axure RP 11 → 本机浏览器
```

| 模块 | 职责 |
| --- | --- |
| [`bin/`](bin/) · CLI | 给 AI 和人提供同一套入口：`gen`、`revise`、`preview`。用 `help` 可查看其他命令。 |
| [`engine/`](engine/) · 原生引擎 | 解析 RP/1 的页面、布局、数据和交互，检查后直接写入 Axure 文件；不通过画布模拟点击或粘贴元件。 |
| [`revise.mjs`](engine/scripts/revise.mjs) · 版本改稿 | 对照生成时的基线、当前源码和 Axure 手改内容，生成新稿。支持的修改会合并；两边对同一属性给出不同结果时，默认报告冲突，不覆盖原稿。 |
| [`tools/preview-windows.py`](tools/preview-windows.py) · 预览 | 仅在收到预览命令时打开本机 Axure RP 11 并触发浏览器预览。生成和改稿不依赖它。 |

**适用范围：** 主流程面向 Windows 和 Axure RP 11，已验证移动端、跨页表单和带中继器的 Web 工作台。可编辑的是原生文字、按钮、面板等元件；照片和导入的插画仍是图片。不是所有 Axure 元件和交互都已验证，也不生成生产系统或后端。[RP/1 语法参考](engine/references/rp-language.md) · [支持范围与交付](README-RP11.md#7-支持范围与交付)

## 来源与许可

`engine/` 保留了 [LilZeeCN/zee-rp](https://github.com/LilZeeCN/zee-rp) 中用于 RP/1 编译和 Axure 文件读写的代码。源码采用 [MIT](LICENSE)，上游代码与素材见[第三方署名](THIRD-PARTY.md)。本项目与 Axure 官方无隶属关系。
