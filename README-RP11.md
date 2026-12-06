# 砚 · Windows 使用说明

[返回项目首页](README.md)。以下用[栈务门店运维台](examples/service-desk/README.md)走完生成、改稿、预览。命令入口仍是 `bin\axure.cmd`，已有脚本不用改名。

## 1. 安装与准备

```powershell
git clone https://github.com/charcoal-fire-007/InkEmber.git
cd InkEmber
```

- 安装 **Node.js 18 或以上**（推荐 22 LTS 或更新版本）、**Python 3.11 或以上**（已验证 3.12）和 **Axure RP 11**。生成动态面板、表单等元件会使用本机 Axure 的安装资源。
- 在 Axure RP 11 里新建项目，留下唯一的空白页 `Page 1`，将文件保存到仓库下的 `data\blank-rp11.rp`（先创建 `data` 目录）。也可以用 `$env:AXURE_BLANK_TEMPLATE_RP11 = 'D:\Axure\blank-rp11.rp'` 指定已经准备好的模板。源码不附带模板和 Axure 安装资源。
- 如果自动找不到 Axure，设置 `$env:AXURE_APP_RP11 = 'D:\Axure\Axure RP 11'`，指向含 `AxureRP11.exe` 的目录。

在仓库根目录打开 PowerShell，安装 Python 依赖。下例用虚拟环境，不需要更改 PowerShell 执行策略：

```powershell
python -m venv .venv
$env:AXURE_PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
& $env:AXURE_PYTHON -m pip install -r .\requirements.txt
```

在新 PowerShell 会话里重新设置 `AXURE_PYTHON`。如果已经把依赖装在 PATH 上的 `python.exe` 环境里，也可以不设置它。若 `python` 打开 Microsoft Store，请先安装 Python 并把它加到 PATH，或指定真实的 `python.exe` 完整路径。CLI 不需要 `npm install`。

## 2. 生成可编辑的 .rp

```powershell
.\bin\axure.cmd gen .\examples\service-desk\workspace.rp1 .\generated\service-desk\v01\workspace.rp --version 11
```

这个示例本身声明了 `target=11`，不需要安装 RP 9。复用旧的 `target=9` 规格时，可以用 `--version 11` 显式指定新格式。没有声明版本的旧规格仍可以按 RP 9 工作，但需要相应版本的模板和安装资源。Windows 版主流程不依赖旧的 GUI 粘贴后端。

## 3. 仅在需要时打开预览

```powershell
.\bin\axure.cmd preview .\generated\service-desk\v01\workspace.rp
.\bin\axure.cmd preview .\generated\service-desk\v01\workspace.rp --refresh
.\bin\axure.cmd preview --status
.\bin\axure.cmd preview --close
```

- `gen` 和 `revise` 默认不打开 Axure；如果要一次生成并展示，使用 `gen ... --preview`（输出 RP 11）。预览需要已登录且解锁的 Windows 桌面会话。
- 重复预览同一文件时复用工具打开的窗口；切换文件时先正常关闭上一次由工具打开的 Axure 窗口。若弹出保存提示，脚本停止并提示，不强杀进程、不替你选「不保存」，也不关闭你手动打开的 Axure 窗口或任何浏览器标签页。
- `preview` 退出码为 `0` 且 `ok: true` 表示已找到可响应的本机预览。若 `gen --preview` 返回 `generated: true` 但 `preview.ok` 为 `false`，`.rp` 已生成：按提示处理后单独重试 `preview`，不用重新生成。

## 4. 继续改稿而不覆盖上一版

仓库已经带有[可直接运行的改稿请求](examples/service-desk/revision.json)。它指定第一版源码、第一版原型、第二版的输出位置，以及只改哪一个元件：

```json
{
  "source": "./examples/service-desk/workspace.rp1",
  "rp": "./generated/service-desk/v01/workspace.rp",
  "output": "./generated/service-desk/v02/workspace.rp",
  "operations": [{"target": "desk/heading", "property": "text", "value": "门店服务队列"}]
}
```

```powershell
.\bin\axure.cmd revise .\examples\service-desk\revision.json
# 只有需要看效果时才运行：
.\bin\axure.cmd preview .\generated\service-desk\v02\workspace.rp
```

以新的目录和文件名保存每一版。运行后把结果返回的 `source` 和 `output` 作为下一次改稿的输入。若源码与 Axure 手改内容在同一项上冲突，默认拒绝覆盖。生成时引用的相对路径图片会和新源码一起保留；移动新源码时，带上返回的同名 `.images` 文件夹（如果有）。独立打开 `.rp` 不需要该文件夹；源码仍引用的绝对路径图片要留在原位置。

## 5. 接给其他 AI

把本仓库和这份使用说明交给一个**能执行本机 Windows 命令**的 AI 即可。写原型源码时，可参考 [RP/1 语法](engine/references/rp-language.md)和[示例](examples/)。比如说「生成一版，不用打开」，AI 调用 `gen`；说「标题改成‘预约挂号’，改完打开看看」，AI 调用 `revise` 后再调用 `preview`。不需要 Computer Use，也没有每次都打开预览的钩子。只能在云端执行命令的 AI 可以写源码，但无法直接操作你电脑上的 Axure。

接给其他 AI 时，让它先读 [AGENTS.md](AGENTS.md)：文字起稿默认不预览，截图还原任务默认校对一次。说「不要打开预览」或「跳过校对」即可跳过。校对由 AI 在当前聊天中提示，不是每次生成都会运行的钩子。

如果 AI 不确定支持哪些写法，先让它查能力清单；写好后再一次检查多处问题：

```powershell
.\bin\axure.cmd rp1 capabilities --topic functions
.\bin\axure.cmd rp1 diagnose .\examples\service-desk\workspace.rp1
```

这两个命令输出 JSON，不打开 Axure。诊断通过不等于交互已经在 Axure 预览中验证。

### 截图还原时校对一次

收到**要还原的参考截图**后，AI 在开始校对时说一句「正在对照原图校对。」使用本版 `.rp` 的本机预览地址，与原图比较；不截整个桌面。需要 Node.js 22+ 和已安装的 Chrome 或 Edge（可用 `CHROME_BIN` 指定路径）。无需安装浏览器插件。普通生成不使用这些依赖。

```powershell
$preview = .\bin\axure.cmd preview .\generated\v01\home.rp | ConvertFrom-Json
if (-not $preview.ok) { throw $preview.message }
.\bin\axure.cmd proof .\reference.png $preview.url .\generated\v01\proof
```

`start.html` 会跟到播放器当前页，排除播放器边栏；其他页面请传该页的本机 `.html` URL。原图须是相同页面、相同初始状态的内容视口，先裁掉状态栏、浏览器边框等无关区域。默认按 1× 截图；手机截图若是 3× 像素，用 `--dpr 3`（也支持 2），不拉伸原图。需登录或点击后才能到达的状态不应直接和初始页面比较。

一次运行输出 `actual.png`、`overlay.png` 和 `proof.json` 到**新目录**。AI 对照叠图只修明显问题，字体边缘和两三个像素的偏差不追；最多微调一版，不反复校对。`review` 只代表有候选区域，不代表必须重做；`no-material-difference` 不是像素完全一致或交互验收证明。没有实际预览就不报告校对成功。

## 6. 遇到问题时

| 现象 | 下一步 |
| --- | --- |
| 找不到空白模板，或者模板版本不对 | 用 RP 11 新建空白单页并保存，确认 `AXURE_BLANK_TEMPLATE_RP11` 指向这个文件，而不是安装目录。 |
| 报错说输出文件已经存在 | 不要删除旧稿。选择新的版本目录；使用 `revise` 时同步更新请求中的 `output`。 |
| 改稿报告手工修改与源码修改冲突 | 在上一版 `.rp` 和源码中对照提示的元件，先决定保留哪个改动，再提交新请求。 |
| 文件已生成，但浏览器没有预览 | 确认正在使用已解锁的本机桌面；运行 `preview --status`，先处理 Axure 内的保存提示，再对已有 `.rp` 调用 `preview`。 |
| 启动预览时 Axure 弹出恢复备份提示 | 在 Axure 里先处理恢复提示，再对同一文件重试 `preview --refresh`。脚本不会替你决定如何处理备份。 |

## 7. 支持范围与交付

- 桌面 Web 示例在 Axure RP 11 上实测了关键词筛选、重复行、详情面板、下拉必填、分派和结单；这不代表所有库元件、属性和交互都通过验收。移动端入门可从[动态面板示例](examples/mobile-panel.rp1)开始。
- 文字、按钮、面板等以独立元件导出；照片或导入的插画仍是图片元件，可替换，但里面的字不会自动成为独立文本。
- `.rp` 可单独在 Axure 打开。后续还要运行 `revise` 时，保留 `.rp1` 和对应的 `.rp.baseline.json`；源码依赖相对路径图片时一同保留素材目录。
- 源码仓库不附带 Axure、安装资源或他人的项目文件。RP 9 需要对应版本的模板及资源；Windows 自动预览只支持 RP 11。
