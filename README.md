# 砚InkEmber

**AI驱动Axure画原型图**

把需求交给能在本机执行命令的 AI，让它生成 **Axure RP 11 可编辑的 `.rp` 文件**。在 Axure 里可以单独选中标题改文字、移动卡片、替换图片，也能打开「交互」面板修改事件和动作。想看和贴一张图有什么区别？直接看[成品与元件拆分对照](#效果展示)。

[效果展示](#效果展示) · [交给 AI](#交给-ai) · [快速开始](#快速开始) · [项目架构](#项目架构)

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

**左边看成品，右边看打开 `.rp` 后能改什么。** 蓝框是独立元件的边界，黄色闪电标出已有交互。Skills 社区右图截自 Axure RP 11 编辑器；其余右图按实际 `.rp` 的元件坐标和事件标注。GitHub 上可以直接看图，图片本身不是在线原型。

### 桌面 Web · Skills 社区

<table>
  <tr><th width="50%">原型效果 · 高保真还原</th><th width="50%">编辑结构 · Axure RP 11 实拍</th></tr>
  <tr>
    <td><a href="docs/images/skills-community-preview.png"><img src="docs/images/skills-community-preview.png" width="960" alt="Skills 社区首页：导航、横幅、搜索和技能卡片"></a></td>
    <td><a href="docs/images/skills-community-editor.png"><img src="docs/images/skills-community-editor.png" width="960" alt="同一页面的 Axure 可编辑版：标题、图标、卡片文字和输入框各自有边界，支持交互的元件带黄色闪电"></a></td>
  </tr>
</table>

右图的导航文字、卡片标题、计数和搜索框能分别修改；Logo、品牌小图和部分横幅装饰是可替换的图片元件。左图是像素还原版，右图是独立编辑的重建版，字体细节略有差别。

[下载可编辑 `.rp`（ZIP）](https://github.com/charcoal-fire-007/InkEmber/raw/refs/heads/main/docs/showcase/skills-community-editable.zip) · 解压后用 Axure RP 11 打开。案例参考 [ModelScope Skills 中心](https://modelscope.cn/)，仅用于展示还原与编辑能力。

<details>
  <summary>放大看黄色闪电：搜索提示、点击关闭</summary>
  <p><img src="docs/images/skills-community-interactions.png" alt="Axure 编辑器截图局部：搜索框聚焦和失焦时切换提示，点击知道了隐藏提示"></p>
</details>

### 桌面 Web · FORMA Audio Field 01

<table>
  <tr><th width="50%">原型效果 · 商品详情</th><th width="50%">编辑结构 · 图册、规格与按钮</th></tr>
  <tr>
    <td><a href="docs/images/forma-field-01.jpg"><img src="docs/images/forma-field-01.jpg" width="800" alt="FORMA Audio Field 01 耳机详情成品，编译器渲染"></a></td>
    <td><a href="docs/images/forma-field-01-widgets.png"><img src="docs/images/forma-field-01-widgets.png" width="800" alt="耳机详情元件边界：主图动态面板、独立价格和规格文本，以及带交互的购买按钮"></a></td>
  </tr>
</table>

主图是动态面板，商品照可替换；价格、规格和按钮独立编辑。配色按钮与主图、库存状态联动，购买按钮可唤出购物袋面板。[查看示例源码](examples/forma-audio/product.rp1)

### 桌面 Web · 门店运维台

<table>
  <tr><th width="50%">原型效果 · 工单队列</th><th width="50%">编辑结构 · 中继器与原生输入框</th></tr>
  <tr>
    <td><a href="docs/images/service-desk-queue.png"><img src="docs/images/service-desk-queue.png" width="680" alt="门店运维台工单队列，Axure RP 11 浏览器预览"></a></td>
    <td><a href="docs/images/service-desk-widgets.png"><img src="docs/images/service-desk-widgets.png" width="680" alt="工单队列元件边界：侧栏筛选、搜索输入框、原生中继器与首行模板"></a></td>
  </tr>
</table>

列表使用 Axure 原生中继器，改一份行模板就能影响所有工单行；筛选和查看详情均有原生事件。[查看示例源码](examples/service-desk/workspace.rp1) · [查看分派面板截图](docs/images/service-desk-assign.png)

### 移动端 · 周末轻徒步

<table>
  <tr><th width="50%">原型效果 · 路线概览</th><th width="50%">编辑结构 · 地图、页签与收藏</th></tr>
  <tr>
    <td align="center"><a href="docs/images/trail-mobile-preview.png"><img src="docs/images/trail-mobile-preview.png" width="260" alt="移动端徒步原型默认态，Axure RP 11 浏览器预览"></a></td>
    <td align="center"><a href="docs/images/trail-mobile-widgets.png"><img src="docs/images/trail-mobile-widgets.png" width="260" alt="徒步页元件边界：独立地图、标题、数据、动态面板及带闪电的页签和收藏按钮"></a></td>
  </tr>
</table>

地图是独立图片，标题和路线数据可以改字；页签切换动态面板状态，收藏按钮可切换显示状态。[查看切换并收藏后的实测画面](docs/images/trail-mobile-saved.png) · [参考动态面板入门源码](examples/mobile-panel.rp1)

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
