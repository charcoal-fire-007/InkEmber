# 栈务 · 门店运维台

这是一个给门店调度员使用的桌面 Web 原型。默认打开工单队列，不含登录、后端或生产数据；队列的修改只在当前预览会话中生效。

[回到砚](../../README.md) · [原型源码](workspace.rp1) · [Windows 安装](../../README-RP11.md)

## 评审剧本

1. 打开原型，初始有 8 条工单：待分派 3 条、处理中 3 条、已完成 2 条。
2. 点「待分派」，再按编号 `WO-1048` 搜索。打开详情，应看到「静安寺店」和门店上报信息。
3. 点「分派工单」。不选择负责人直接提交，应留在分派界面并提示必选。选「陈伊」提交，工单应变为「处理中」，上方待分派变为 2、处理中变为 4。
4. 返回队列，切到「处理中」并重新打开同一工单。点「标记完成」可以先取消，再确认。确认后它进入「已完成」，全队列完成数变为 3。
5. 搜索不存在的编号，应显示空状态；「清除搜索」后恢复当前状态队列，而不是强制返回全部工单。

![队列中的工单详情：门店、优先级、负责人、响应期限和上报内容](../../docs/images/service-desk-detail.png)

![选择负责人后待确认的分派表单](../../docs/images/service-desk-assign.png)

## 可以从哪里继续做

| 在源码中 | 在 Axure 中 |
| --- | --- |
| `model Ticket` / `dataset tickets`：定义工单字段与样例数据 | 中继器的数据列和记录可继续编辑 |
| `repeater #queue`：共用一份行模板 | 改一处行样式，不必逐行复制 |
| `dynamic-panel #drawer`：详情、分派、完成确认三个状态 | 可切换面板状态，调整布局和动作 |
| `computed`：队列统计和匹配数 | 检查原生交互和变量；工单数据更新后会重算 |
| `palette`：共用的背景、边界、正文和动作色 | 可以调整源码重新生成，也可在 Axure 里继续精修 |

当前示例按桌面 1360 × 812 设计，不包含自适应断点。业务范围是现有工单的查找、分派和完成；未实现新增工单、权限控制或服务端持久化。

## 继续改稿

完成[首页的第一版生成](../../README.md#快速开始)后，在仓库根目录运行：

```powershell
.\bin\axure.cmd revise .\examples\service-desk\revision.json
.\bin\axure.cmd preview .\generated\service-desk\v02\workspace.rp
```

这次只把标题改为「门店服务队列」。`v01` 不变；`v02` 仍可走同一条分派和完成流程。要交给别人继续设计，可以给 `.rp`；团队要继续用 AI 改稿，则需一起保留 `.rp1` 和 `.rp.baseline.json`。

## 复跑验收

先通过 `preview` 获取本机 Axure 预览 URL。使用 Node.js 22+ 和本机 Chrome，运行可重复的浏览器验收。脚本会点击真实页面、输入关键字、操作原生下拉，并检查行变化和计数；不会写入 `.rp`。截图目录为可选参数。

```powershell
$env:CHROME_BIN = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$preview = .\bin\axure.cmd preview .\generated\service-desk\v01\workspace.rp | ConvertFrom-Json
node .\examples\service-desk\check-preview.mjs $preview.url .\generated\service-desk\captures
```
