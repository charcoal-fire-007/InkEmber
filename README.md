# 砚InkEmber

## 一句话让 AI 生成可编辑的 Axure 原型

> 「用砚帮我做一个会议室预约的 Axure 原型：能选时间、提交预约并看到确认，做好后打开预览。」

[![在 Codex 聊天框输入需求并发送 → 生成会议室预约原型 → 点预览并提交预约 → 回到 Axure 看元件蓝框、改标题 → 再点预览看结果](docs/images/inkember-demo.gif)](https://raw.githubusercontent.com/charcoal-fire-007/InkEmber/main/docs/media/meeting-room-workflow.mp4)

[看完整演示 · 36 秒（MP4）](docs/media/meeting-room-workflow.mp4) · [下载片中原型（RP 11 文件和源码）](https://github.com/charcoal-fire-007/InkEmber/raw/refs/heads/main/docs/showcase/meeting-room-rp11.zip) · [跳到快速开始](#快速开始)

AI 把需求写成 `.rp1`，砚生成可编辑的 `.rp`。文字起稿默认不打开预览；要求照截图还原时，AI 会用实际预览[校对一次](README-RP11.md#截图还原时校对一次)，也可以说「跳过校对」。

<details>
<summary>展开看提示词示例</summary>

| 你可以这样说 | AI 怎么做 |
| --- | --- |
| 「做个会议室预约原型：选日期和时段，提交前校验。」 | 写 `.rp1`，用 `gen` 生成 `.rp`，默认不开预览。 |
| 「保留上一版，首页改成左右分栏，改完打开预览。」 | 用 `revise` 生成新版，再调用 `preview`。 |
| 「打开刚才那版，不要重新生成。」 | 对现有 `.rp` 调用 `preview`。 |

</details>

## 效果展示

### 魔搭 Skills · 从截图到可编辑页面

**原型效果 · 浏览器预览**

[![魔搭 Skills 整页原型：导航、横幅、搜索框和九张技能卡片](docs/images/skills-community-preview.png)](docs/images/skills-community-preview.png)

**编辑结构 · Axure RP 11 实拍**

[![同一页面在 Axure 中的元件边界：蓝框标出独立元件，黄色闪电标出交互](docs/images/skills-community-editor.png)](docs/images/skills-community-editor.png)

参考 [ModelScope Skills 中心](https://www.modelscope.cn/skills) 的首页截图重建，左上角换成了砚的标识。演示用已有示例源码重新生成 `.rp`；[下载这个原型（含源码和素材）](https://github.com/charcoal-fire-007/InkEmber/raw/refs/heads/main/docs/showcase/skills-community-editable.zip)，或看[魔搭示例演示](docs/media/skills-workflow.mp4)。九张卡片的标题都是独立元件，搜索框可以输入，但没有连接魔搭的搜索服务；装饰图和品牌图仍是图片。

<details open>
  <summary>放大看黄色闪电：搜索提示、点击关闭</summary>
  <p><img src="docs/images/skills-community-interactions.png" alt="Axure 编辑器截图局部：搜索框聚焦和失焦时切换提示，点击知道了隐藏提示"></p>
</details>

### LibTV · AI 创作首页

**官网截图 · 参考画面**

[![LibTV 官网首屏：侧栏、画布创作入口、九个工具入口和五张上新卡片](docs/images/libtv-reference.webp)](docs/images/libtv-reference.webp)

**Axure RP 11 编辑画布 · 蓝框是元件边界，黄色闪电表示交互**

[![LibTV 整页编辑画布实拍：导航图标、输入框、海报和标题各有独立蓝框，加号和提示框旁可见黄色交互闪电](docs/images/libtv-editor.webp)](docs/images/libtv-editor.webp)

两张图均为 1440 × 900。以「手机出大片挑战赛」为例：封面可以换图，下面的标题和「进行中」标签可以分别编辑。点击画布区的「+」会聚焦创作提示框；它和右下的搜索框都能输入文字，但不调用 LibTV 的生成或搜索服务。[参考网站](https://www.liblib.tv/) · [下载可编辑原型、源码和素材（ZIP）](https://github.com/charcoal-fire-007/InkEmber/raw/refs/heads/main/docs/showcase/libtv-home-rp11.zip)

<details>
<summary>看元件拆分：创作提示栏与上新卡片</summary>

![根据原生 RP 元件坐标标注的局部图：输入框、图标、卡片封面、标题和标签各自独立](docs/images/libtv-widgets.png)

</details>

### 移动端 · 周末轻徒步

同一张路线页：第一张是原型效果，第二张用蓝框标出可编辑元件，用黄色闪电标出交互。

<p>
  <a href="docs/images/trail-mobile-preview.png"><img src="docs/images/trail-mobile-preview.png" width="402" alt="原型效果：从九溪走到龙井的路线概览"></a>
  <a href="docs/images/trail-mobile-widgets.png"><img src="docs/images/trail-mobile-widgets.png" width="402" alt="同页元件框线：地图、路线数据、页签和收藏按钮"></a>
</p>

[动态面板入门](examples/mobile-panel.rp1)

## 快速开始

**准备环境：** Windows、Git、Node.js 18+（推荐 22+）、Python 3.11+ 和 Axure RP 11。以下命令在 PowerShell 中运行，不用 `npm install`。

**Axure RP 11：** [官方下载（含 30 天试用）](https://www.axure.com/downloads) · [简体中文汉化包（东日，可选）](https://www.axure.com.cn/88390)。不装汉化包也能用砚。

**学习用途：** 可以先用官方试用版；符合条件的师生可[申请免费教育订阅](https://www.axure.com/edu)，教育订阅仅限学习和教学等非商业用途。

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
