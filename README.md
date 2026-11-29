# 砚

**用对话起稿，在 Axure 里定稿。**

把 AI 写的界面和交互编译成可编辑的 Axure `.rp`。面向 Windows 与 Axure RP 11，支持桌面 Web 和移动端原型。

[快速开始](#快速开始) · [Windows 安装](README-RP11.md) · [工单台案例](examples/service-desk/README.md) · [MIT](LICENSE)

![栈务门店运维台：待分派、处理中和已完成工单计数，以及可筛选的工单列表](docs/images/service-desk-queue.png)

## 示例：栈务 · 门店运维台

> 静安寺店的收银机无法结算。调度员需要找到异常工单、指派负责人，并在恢复后结单。

| 试一遍 | 观察结果 |
| --- | --- |
| 切到「待分派」，搜索 `WO-1048` | 状态与关键词组合筛选；没有匹配项时显示空状态。 |
| 打开详情，选「陈伊」并确认分派 | 未选负责人时不能提交；分派后工单移入「处理中」。 |
| 打开同一工单，确认完成 | 工单进入「已完成」，列表和顶部计数同步变化。 |

[查看详情与分派截图](examples/service-desk/README.md) · [查看 RP/1 源码](examples/service-desk/workspace.rp1)

截图来自真实 Axure RP 11 浏览器预览。列表是原生中继器，详情是动态面板，负责人是原生下拉框。可以在 Axure 里检查数据、改控件或接着加交互。示例使用虚构数据，不连接后台。

## 快速开始

先按 [Windows 安装说明](README-RP11.md) 配好 Python、Node.js、Axure RP 11 和本机空白模板。在仓库根目录运行：

```powershell
# 生成 .rp，不打开 Axure
.\bin\axure.cmd gen .\examples\service-desk\workspace.rp1 .\generated\service-desk\v01\workspace.rp --version 11

# 需要展示时才打开浏览器预览
.\bin\axure.cmd preview .\generated\service-desk\v01\workspace.rp
```

[跑一次改稿](examples/service-desk/README.md#继续改稿) · [把砚交给其他 AI](README-RP11.md#5-接给其他-ai)

## 三个命令

| 命令 | 什么时候用 |
| --- | --- |
| `gen` | 将 RP/1 源码生成为原生 `.rp`。生成默认不弹窗。 |
| `revise` | 在上一版基础上生成新稿，保留旧稿与相对路径引用的图片；遇到同项修改冲突时提示。 |
| `preview` | 预览已有 `.rp`。脚本只管理自己启动的 Axure 窗口，不接管你手动打开的工程。 |

任何能在本机执行命令的 AI 都可调用，不绑定模型，也不需要 Computer Use。支持范围与交付文件见[使用手册](README-RP11.md)。

## 来源与许可

砚沿用 [LilZeeCN/zee-rp](https://github.com/LilZeeCN/zee-rp) 的 RP/1 编译器和 Axure 文件读写代码；在此基础上提供 Windows 命令入口、RP 11 适配、按需预览和跨目录改稿。源码采用 [MIT](LICENSE)，保留[上游版权和素材署名](zee-rp/ATTRIBUTION.md)。本项目与 Axure 官方无隶属关系。
