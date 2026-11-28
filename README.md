# 砚火 InkEmber

**用对话起稿，在 Axure 里定稿。** 砚火让能运行本机命令的 AI 生成可编辑的 Axure RP 11 原型。你可以让 AI 写第一版，自己在 Axure 里调文字、挪按钮，再让 AI 接着改。想看效果时说一句「打开预览」；只要交付文件时，Axure 不必弹出来。

[安装到 Windows](README-RP11.md) · [看示例源码](examples/night-pass.rp1) · [查看改稿请求](examples/night-pass-revision.json)

## 看一个真实产物：书店夜读入场券

> 给折页书店做一张手机入场券。票面写 A 排 07 座和开场时间；点「查看入场须知」能看到从哪个门进，再点「返回票面」能切回来。

<img src="docs/images/night-pass.png" width="268" alt="夜读入场券的编译预览：折页书店、A 排 07 座、查看入场须知和返回票面两个按钮。">

这是用[这份 RP/1 源码](examples/night-pass.rp1)实际编译出的静态预览，不是用图片代替的整张原型。生成的 `.rp` 里，「夜读入场券」是文字，两个按钮各有点击动作，绿色票面是一个有「票面」「入场须知」两种状态的动态面板。你可以只改座位号，不必重画票，也不必改按钮的动作。

## 在自己电脑上跑一遍

先按 [Windows 安装说明](README-RP11.md) 准备 Node.js、Python、Axure RP 11 和一个本机保存的单页空白模板。然后在仓库根目录打开 PowerShell：

```powershell
# 第一版：生成可在 Axure 打开的文件，不启动预览
.\bin\axure.cmd gen .\examples\night-pass.rp1 .\generated\night-pass\v01\pass.rp --version 11

# 第二版：只把按钮从「查看入场须知」改成「到店前读一读」
.\bin\axure.cmd revise .\examples\night-pass-revision.json

# 要演示时再打开第二版
.\bin\axure.cmd preview .\generated\night-pass\v02\pass.rp
```

预览时点「到店前读一读」，票面会切为「从书店侧门入场」；点「返回票面」，座位号会重新出现。想对比两版，可以在 Axure 里分别打开 `v01` 和 `v02` 的文件。命令不会覆盖已有的 `.rp`，重跑同一示例请换新的输出位置，并同步改稿请求里的路径。

## 把命令交给 AI

砚火不是另一个聊天客户端，也不要求绑定某个模型。你继续用熟悉的 AI；它负责理解需求、读写 RP/1（描述页面和交互的文本），砚火负责把这些描述变成 Axure 文件。

| 你怎么说 | AI 该做什么 |
| --- | --- |
| 「做一版，只要文件，不用打开。」 | 写好 `.rp1`，运行 `gen`，返回 `.rp` 的位置。 |
| 「把票面按钮改成‘入场指引’，旧版留着。」 | 从上一版的源码和 `.rp` 出发，运行 `revise`，把结果写进新目录。 |
| 「打开刚改好的那一版。」 | 对已有 `.rp` 运行 `preview`，不用重新生成。 |

第一次接入时，把 [Windows 使用说明](README-RP11.md) 和[示例](examples/night-pass.rp1)交给 AI 即可。AI 需要能在你的 Windows 电脑上执行命令；不需要 Computer Use 来模拟鼠标。纯云端对话可以帮你写源码，但无法直接打开你桌面上的 Axure。

## 哪些东西还能改？

- **在 Axure 里：** 示例中的文字、按钮和面板是独立元件，不是一张背景图。照片或作为图片导入的复杂插画则是图片元件：可以移动、缩放或替换，不能把图里的字当成文本框改。
- **交回 AI 时：** 除了 `.rp`，请保留 `.rp1` 源码和生成在 `.rp` 旁的 `.baseline.json`。后者记录上次生成时的状态；如果你和 AI 都改了同一项而结果不同，改稿命令会报冲突，不会替你选一个覆盖掉。只交付给别人用 Axure 打开时，给 `.rp` 即可。
- **换目录时：** 改稿用到的相对路径图片会随新源码保留。如果改稿结果里有 `sourceImages`，移动源码时把它指向的 `.images` 文件夹一起带走。绝对路径引用仍依赖原文件的位置。
- **开预览时：** 同一文件默认复用工具打开的 Axure 窗口；换稿前先正常关闭上一个受管窗口。有保存提示就停下，让你决定。脚本不关闭你手动打开的 Axure 窗口，也不清理浏览器标签页。

## 适用范围

主流程面向 **Windows + Axure RP 11**。动态面板示例在 RP **11.0.0.4127** 上验证过打开、保存、重开和浏览器预览；表单和中继器做过生成及结构读回检查，不等于所有元件库、属性或交互都已逐项验收。RP 9 旧项目需要对应版本的模板和资源；Windows 自动预览只针对 RP 11。

仓库只分发源码与公开示例，不附带 Axure、商业元件库或空白 `.rp`。想看工作原理，可以从 [Windows 命令入口](bin/axure-cli.mjs) 和[桌面预览脚本](tools/preview-windows.py)读起。

## 来源与许可

砚火的 Windows 命令入口、RP 11 适配、按需预览和跨目录改稿建立在 [LilZeeCN/zee-rp](https://github.com/LilZeeCN/zee-rp) 的工作之上。项目直接沿用其 RP/1 编译器和 Axure 原生文件读写代码，源码保留在 [`zee-rp/`](zee-rp/) 下。代码采用 [MIT 许可证](LICENSE)，保留上游版权声明；示例素材另见[素材出处](zee-rp/ATTRIBUTION.md)及所在目录的说明。本项目与 Axure 官方无隶属关系。
