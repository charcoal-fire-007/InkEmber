# Windows 使用说明 · Axure RP 11

## 1. 安装与准备

```powershell
git clone https://github.com/charcoal-fire-007/axure-toolkit-rp11.git
cd axure-toolkit-rp11
```

- 安装 **Node.js 18 或以上**（推荐 22 LTS 或更新版本）、**Python 3.11 或以上**（已验证 3.12）和 **Axure RP 11**。生成动态面板、表单等元件会使用本机 Axure 的安装资源。
- 在 Axure RP 11 里新建项目，留下唯一的空白页 `Page 1`，将文件保存到仓库下的 `data\blank-rp11.rp`（先创建 `data` 目录）。也可以用 `$env:AXURE_BLANK_TEMPLATE_RP11 = 'D:\Axure\blank-rp11.rp'` 指定已经准备好的模板。源码不附带模板和 Axure 安装资源。
- 如果自动找不到 Axure，设置 `$env:AXURE_APP_RP11 = 'D:\Axure\Axure RP 11'`，指向含 `AxureRP11.exe` 的目录。

在仓库根目录打开 PowerShell，安装 Python 依赖。下例用虚拟环境，不需要更改 PowerShell 执行策略：

```powershell
python -m venv .venv
$env:AXURE_PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
& $env:AXURE_PYTHON -m pip install -r .\zee-rp\requirements.txt
```

在新 PowerShell 会话里重新设置 `AXURE_PYTHON`。如果已经把依赖装在 PATH 上的 `python.exe` 环境里，也可以不设置它。若 `python` 打开 Microsoft Store，请先安装 Python 并把它加到 PATH，或指定真实的 `python.exe` 完整路径。CLI 不需要 `npm install`。

## 2. 生成可编辑的 .rp

```powershell
.\bin\axure.cmd gen .\zee-rp\examples\authoring\rp11-panel.rp1 .\generated\v01\panel-demo.rp --version 11
```

这个示例本身声明了 `target=11`，不需要安装 RP 9。复用旧的 `target=9` 规格时，可以用 `--version 11` 显式指定新格式。没有声明版本的旧规格仍可以按 RP 9 工作，但需要相应版本的模板和安装资源。Windows 版主流程不依赖旧的 GUI 粘贴后端。

## 3. 仅在需要时打开预览

```powershell
.\bin\axure.cmd preview .\generated\v01\panel-demo.rp
.\bin\axure.cmd preview .\generated\v01\panel-demo.rp --refresh
.\bin\axure.cmd preview --status
.\bin\axure.cmd preview --close
```

- `gen` 和 `revise` 默认不打开 Axure；如果要一次生成并展示，使用 `gen ... --preview`（输出 RP 11）。预览需要已登录且解锁的 Windows 桌面会话。
- 重复预览同一文件时复用工具打开的窗口；切换文件时先正常关闭上一次由工具打开的 Axure 窗口。若弹出保存提示，脚本停止并提示，不强杀进程、不替你选「不保存」，也不关闭你手动打开的 Axure 窗口或任何浏览器标签页。
- `preview` 退出码为 `0` 且 `ok: true` 表示已找到可响应的本机预览。若 `gen --preview` 返回 `generated: true` 但 `preview.ok` 为 `false`，`.rp` 已生成：按提示处理后单独重试 `preview`，不用重新生成。

## 4. 继续改稿而不覆盖上一版

将下面的请求另存为仓库根目录下的 `revision.json`：

```json
{
  "source": "./zee-rp/examples/authoring/rp11-panel.rp1",
  "rp": "./generated/v01/panel-demo.rp",
  "output": "./generated/v02/panel-demo.rp",
  "operations": [{"target": "home/show_details", "property": "text", "value": "查看详情"}]
}
```

```powershell
.\bin\axure.cmd revise .\revision.json
# 只有需要看效果时才运行：
.\bin\axure.cmd preview .\generated\v02\panel-demo.rp
```

以新的目录和文件名保存每一版。运行后把结果返回的 `source` 和 `output` 作为下一次改稿的输入。若源码与 Axure 手改内容在同一项上冲突，默认拒绝覆盖。生成时引用的相对路径图片会和新源码一起保留；移动新源码时，带上返回的同名 `.images` 文件夹（如果有）。独立打开 `.rp` 不需要该文件夹；源码仍引用的绝对路径图片要留在原位置。

## 5. 接给其他 AI

把本仓库和这份使用说明交给一个**能执行本机 Windows 命令**的 AI 即可。写原型源码时，可参考 [RP/1 语法](zee-rp/references/rp-language.md)与[示例](zee-rp/examples/authoring/)。比如说「生成一版，不用打开」，AI 调用 `gen`；说「标题改成‘预约挂号’，改完打开看看」，AI 调用 `revise` 后再调用 `preview`。不需要 Computer Use，也没有每次都打开预览的钩子。只能在云端执行命令的 AI 可以写源码，但无法直接操作你电脑上的 Axure。

示例可在 Axure RP 11 预览中点击 `Show details` 切换到详情，再点 `Show overview` 返回。动态面板示例在 Axure RP 11.0.0.4127 上验证过打开、保存、重开和预览切换；这不代表所有元件和交互组合都已通过界面验收。
