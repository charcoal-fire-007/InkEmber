# 砚InkEmber

## 35 秒实录：从 Codex 一句话到可编辑的 Axure 原型

[![Codex 提出需求，砚生成 RP 11，浏览器验证预约，在 Axure 改标题并查看按钮交互](docs/images/inkember-demo.gif)](https://github.com/charcoal-fire-007/InkEmber/releases/download/workflow-demo/inkember-codex-demo.mp4)

[查看完整视频（MP4）](https://github.com/charcoal-fire-007/InkEmber/releases/download/workflow-demo/inkember-codex-demo.mp4) · AI 调用砚生成 `.rp`、按需打开预览，文字、按钮和交互都能在 Axure 里继续改。

<details>
<summary><strong>一句话让 AI 生成可编辑的 Axure 原型</strong> · 展开看示例</summary>

| 你可以这样说 | AI 怎么做 |
| --- | --- |
| 「做个会议室预约原型：选日期和时段，提交前校验。」 | 写 `.rp1`，用 `gen` 生成 `.rp`，默认不开预览。 |
| 「保留上一版，首页改成左右分栏，改完打开预览。」 | 用 `revise` 生成新版，再调用 `preview`。 |
| 「打开刚才那版，不要重新生成。」 | 对现有 `.rp` 调用 `preview`。 |

</details>

## 效果展示

### 桌面 Web · Skills 社区 — 高保真原型

[![Skills 社区首页：导航、横幅、搜索和技能卡片](docs/images/skills-community-preview.png)](docs/images/skills-community-preview.png)

**编辑结构 · Axure RP 11 实拍**

[![Skills 社区可编辑版：蓝框标出独立元件，黄色闪电标出已有交互](docs/images/skills-community-editor.png)](docs/images/skills-community-editor.png)

文字、卡片和搜索框可单独编辑，Logo 和装饰图可替换。重建版字体与还原图略有差异。

[下载可编辑 `.rp`（ZIP）](https://github.com/charcoal-fire-007/InkEmber/raw/refs/heads/main/docs/showcase/skills-community-editable.zip) · 解压后用 Axure RP 11 打开 · 参考 [ModelScope Skills 中心](https://modelscope.cn/)

<details open>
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

主图和购物袋是动态面板，价格与规格可编辑，配色联动主图和库存。[示例源码](examples/forma-audio/product.rp1)

### 桌面 Web · 门店运维台

<table>
  <tr><th width="50%">原型效果 · 工单队列</th><th width="50%">编辑结构 · 中继器与原生输入框</th></tr>
  <tr>
    <td><a href="docs/images/service-desk-queue.png"><img src="docs/images/service-desk-queue.png" width="680" alt="门店运维台工单队列，Axure RP 11 浏览器预览"></a></td>
    <td><a href="docs/images/service-desk-widgets.png"><img src="docs/images/service-desk-widgets.png" width="680" alt="工单队列元件边界：侧栏筛选、搜索输入框、原生中继器与首行模板"></a></td>
  </tr>
</table>

原生中继器复用工单行模板，支持筛选和详情交互。[示例源码](examples/service-desk/workspace.rp1) · [分派面板截图](docs/images/service-desk-assign.png)

### 移动端 · 周末轻徒步

<table>
  <tr><th width="50%">原型效果 · 路线概览</th><th width="50%">编辑结构 · 地图、页签与收藏</th></tr>
  <tr>
    <td align="center"><a href="docs/images/trail-mobile-preview.png"><img src="docs/images/trail-mobile-preview.png" width="260" alt="移动端徒步原型默认态，Axure RP 11 浏览器预览"></a></td>
    <td align="center"><a href="docs/images/trail-mobile-widgets.png"><img src="docs/images/trail-mobile-widgets.png" width="260" alt="徒步页元件边界：独立地图、标题、数据、动态面板及带闪电的页签和收藏按钮"></a></td>
  </tr>
</table>

地图可替换，页签切换动态面板，收藏按钮可切换状态。[收藏后截图](docs/images/trail-mobile-saved.png) · [动态面板入门](examples/mobile-panel.rp1)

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

按顺序运行生成、改稿和预览；只想生成文件，跑第一条即可。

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

## 项目架构

```text
用户需求 → AI 写 .rp1 → 本地 CLI → 原生 .rp → 在 Axure 中继续编辑
需要展示时：已有 .rp → preview → Axure RP 11 → 本机浏览器
```

| 模块 | 职责 |
| --- | --- |
| [CLI](bin/) | 统一入口：`gen`、`revise`、`preview`；其他命令见 `help`。 |
| [原生引擎](engine/) | 校验 RP/1 后直接写入 Axure 文件，不靠画布点击或粘贴。 |
| [版本改稿](engine/scripts/revise.mjs) | 按基线合并源码和 Axure 手改；有冲突则报告，不覆盖原稿。 |
| [本机预览](tools/preview-windows.py) | 仅按需打开 Axure 和浏览器预览，不影响生成或改稿。 |

## 来源与许可

感谢 [LilZeeCN/zee-rp](https://github.com/LilZeeCN/zee-rp) 及其贡献者开源对 Axure `.rp` 文件格式的研究和工具。`engine/` 保留了其中用于 RP/1 编译和 Axure 文件读写的代码。

源码采用 [MIT](LICENSE)，上游代码与素材见[第三方署名](THIRD-PARTY.md)。本项目与 Axure 官方无隶属关系。
