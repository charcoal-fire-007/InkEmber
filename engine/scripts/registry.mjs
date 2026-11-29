// Native structural commands exposed through bin/axure.cmd.
const COMMANDS = [
  {
    "command": "list-custom-styles", "script": "custom-styles.mjs",
    "summary": "列出文件已有原生自定义样式及 GUID（不创建样式）",
    "usage": "node custom-styles.mjs <source.rp|source.rplib>", "output": "none", "evidence": "structure"
  },
  {
    "command": "rename-custom-style", "script": "rename-custom-style.mjs",
    "summary": "按样式身份级联改名，更新所有记录的 MatchInfo 与 StyleCache 名称",
    "usage": "node rename-custom-style.mjs <source.rp|rplib> <output.rp|rplib> <oldName> <newName>", "output": "index:3", "evidence": "gui-roundtrip"
  },
  {
    "command": "rebind-widgets", "script": "rebind-widgets.mjs",
    "summary": "筛选元件并批量绑定文件中已有原生样式；可显式清除局部样式覆盖",
    "usage": "node rebind-widgets.mjs <source.rp|rplib> <output.rp|rplib> <styleGuid> <selector.json> [--reset-overrides]", "output": "index:3", "evidence": "gui-roundtrip"
  },
  {
    "command": "create-blank-project",
    "script": "create-blank-project.mjs",
    "summary": "复制用户本机的 RP 9 / RP 11 原生空白模板生成单页空白 .rp 工程（模板按目标版本绑定）",
    "usage": "node create-blank-project.mjs <output.rp> [--version 9|11]",
    "output": "index:2",
    "evidence": "loaded"
  },
  {
    "command": "create-global-variable",
    "script": "create-global-variable.mjs",
    "summary": "创建具名全局变量及字符串默认值（离线结构级）",
    "usage": "node create-global-variable.mjs <source.rp> <output.rp> <VariableName> [--default-value \"Value\"]",
    "output": "index:3",
    "evidence": "structure"
  },
  {
    "command": "create-blank-page",
    "script": "create-blank-page.mjs",
    "summary": "把与输入文件同版本的空白模板 Page 记录追加到已有 .rp 生成新空白页（跨版本模板会拒绝）",
    "usage": "node create-blank-page.mjs <input.rp> <output.rp> <newPageName>",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "duplicate-page",
    "script": "duplicate-page.mjs",
    "summary": "按页名（或 --index 记录号）复制已有页面生成新页",
    "usage": "node duplicate-page.mjs source.rp output.rp sourceName newName",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "create-master",
    "script": "create-master.mjs",
    "summary": "复制已有 Axure:Master 记录并注册为新命名的母版",
    "usage": "node create-master.mjs <source.rp> <output.rp> <SourceMasterName> <NewMasterName>",
    "output": "index:3",
    "evidence": "preview"
  },
  {
    "command": "place-master",
    "script": "place-master.mjs",
    "summary": "在指定页面上放置母版实例（ReferenceDiagramObject）",
    "usage": "node place-master.mjs <src.rp> <out.rp> <masterName> <pageIndex> [--x N --y N]",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "create-panel-clone",
    "script": "create-panel-clone.mjs",
    "summary": "克隆真实模板离线创建动态面板并插入状态包",
    "usage": "node create-panel-clone.mjs <src.rp> <out.rp> <pageName> <panelName> [state...] [--x N --y N --w N --h N] [--page-index N]",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "fill-panel-state",
    "script": "fill-panel-state.mjs",
    "summary": "把一个 Page 的控件闭包导入 Page 或 Master 所属 PanelState（支持 --master、--append/--replace、嵌套面板/中继器/母版/连接线自定义锚点及闭合内部交互）",
    "usage": "node fill-panel-state.mjs <source.rp> <target.rp> <new.rp> <sourcePage> <pageOrMaster> <panel> <state> [--master] [--append | --replace]",
    "output": "index:4",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "remove-panel-state-content",
    "script": "remove-panel-state-content.mjs",
    "summary": "按顶层元件名删除、--ids 按 ID 删除或 --all 清空一个 PanelState",
    "usage": "node remove-panel-state-content.mjs source.rp new.rp <pageOrMaster> <panel> <state> [--master] (--all | --ids <id>... | <widgetName>...)",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "set-panel-fit-to-content",
    "script": "set-panel-fit-to-content.mjs",
    "summary": "按记录/元件 ID 写 native boolean fit-to-content 开关",
    "usage": "node set-panel-fit-to-content.mjs source.rp new.rp spec.json",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "add-adaptive-view",
    "script": "add-adaptive-view.mjs",
    "summary": "为页面写入自适应视图集（Base+子视图）并按视图覆盖元件尺寸位置",
    "usage": "node add-adaptive-view.mjs <src.rp> <out.rp> [断点宽度...] [--override \"<视图名>:<元件名>:w=<宽>[,h=<高>][,x=<x>,y=<y>]\"]",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "add-interaction",
    "script": "add-interaction.mjs",
    "summary": "向元件或页面追加事件+动作交互（支持 --replace-event、--on-page、--json 条件/多 Case；FCall 函数名按 18 项注册表白名单校验）",
    "usage": "node add-interaction.mjs source.rp output.rp <widgetName|pageName> [--page] [--on-page <pageName>] [--replace-event] --event <EventName> --action <type> [key=value ...]",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "remove-interaction",
    "script": "remove-interaction.mjs",
    "summary": "按事件类型移除活动事件，或按 Case/Action 序号移除单个活动动作",
    "usage": "node remove-interaction.mjs source.rp output.rp <widgetName|pageName> [--page] [--on-page <pageName>] --event <EventName> (--remove-event | --remove-action --case-index <n> --action-index <n>)",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "add-click-link",
    "script": "add-click-link.mjs",
    "summary": "给无交互的具名元件添加点击打开链接交互（capabilities.md 未列此工具，仅结构级）",
    "usage": "node add-click-link.mjs source.rp output.rp widgetName url [current|new]",
    "output": "index:3",
    "evidence": "structure"
  },
  {
    "command": "clone-library-widget",
    "script": "clone-library-widget.mjs",
    "summary": "从 .rplib 克隆单个原生控件到目标 .rp 页面",
    "usage": "node clone-library-widget.mjs <source.rplib> <target.rp> <output.rp> <sourcePage> <targetPage> <newName> [--x N --y N --w N --h N]",
    "output": "index:4",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "clone-library-page-content",
    "script": "clone-library-page-content.mjs",
    "summary": "把 .rplib 库页的全部内容闭包导入目标 .rp 页面",
    "usage": "node clone-library-page-content.mjs <source.rplib> <target.rp> <output.rp> <sourcePage> <targetPage> [--x N --y N]",
    "output": "index:4",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "set-combobox-options",
    "script": "set-combobox-options.mjs",
    "summary": "设置唯一原生 ComboBox 的选项与选中项",
    "usage": "node set-combobox-options.mjs <source.rp> <output.rp> <pageName> <widgetName> <options-json> [--selected <zeroBasedIndex>]",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "set-listbox-options",
    "script": "set-listbox-options.mjs",
    "summary": "设置唯一原生 ListBox 的选项、多选与选中索引",
    "usage": "node set-listbox-options.mjs <source.rp> <output.rp> <pageName> <widgetName> <options-json> [--selected <indices-json>] [--single]",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "set-native-table",
    "script": "set-native-table.mjs",
    "summary": "改写原生 Table 矩阵/行高/列宽，扩容时克隆单元格，格支持 {runs} 多 run；可选用同页 VectorShape 模板生成视觉合并覆盖块",
    "usage": "node set-native-table.mjs input.rp output.rp table.json",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "clone-native-connector",
    "script": "clone-native-connector.mjs",
    "summary": "克隆原生 Connector 与端点闭包到目标页面（支持自定义锚点 GUID/坐标/方向保留及 PanelState 源图，跨 diagram 端点拒绝）",
    "usage": "node clone-native-connector.mjs <source.rp> <target.rp> <output.rp> <sourceRecord> <connectorId> <targetPage> [options-json]",
    "output": "index:4",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "set-connector-anchors",
    "script": "set-connector-anchors.mjs",
    "summary": "在同一 Page 或 PanelState 记录内把连接线端点挂接到元件或脱开为自由端",
    "usage": "node set-connector-anchors.mjs <source.rp> <output.rp> <pageName> <connector-name-or-selector-json> <endpoints-json>",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "set-widget-text",
    "script": "set-widget-text.mjs",
    "summary": "按页内名称、记录索引+对象 ID 或容器路径精确定位改写一个既有文本片段",
    "usage": "node set-widget-text.mjs <source.rp> <output.rp> <pageName> <widgetName> <text>",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "set-widget-richtext",
    "script": "set-widget-richtext.mjs",
    "summary": "整段重写原生 RichTextBlock 的段落与 runs（字体/字号/行距/对齐/原生列表级别/wrapping/trimming 及 run 全量键）",
    "usage": "node set-widget-richtext.mjs source.rp new.rp richtext.json",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "set-master-overrides",
    "script": "set-master-overrides.mjs",
    "summary": "按实例 ID 创建/更新/清除母版实例的文字覆盖或写入内嵌 PNG，不改共享定义",
    "usage": "node set-master-overrides.mjs source.rp new.rp overrides.json",
    "output": "index:3",
    "evidence": "gui-roundtrip"
  },
  {
    "command": "name-widget",
    "script": "name-widget.mjs",
    "summary": "按旧名称快捷改名（可加页名），或按记录/对象 ID 精确改名；保留身份与交互",
    "usage": "node name-widget.mjs <source.rp> <new.rp> --name <oldName> --to <newName> [--page <pageName>]；或 --record <record> --widget <id> --to <newName>；兼容 <pageRecordsIndex|页名> <widgetId> <newName> [...]",
    "output": "index:3",
    "evidence": "preview"
  },
  {
    "command": "patch-link-window",
    "script": "patch-link-window.mjs",
    "summary": "字节级改写唯一 Page 记录里链接打开方式 current/new（capabilities.md 未列，仅结构级研究工具）",
    "usage": "node patch-link-window.mjs <source.rp> <new.rp> <current|new>",
    "output": "index:3",
    "evidence": "structure"
  },
  {
    "command": "patch-string",
    "script": "patch-string.mjs",
    "summary": "替换唯一 Page 记录中的一个已有字符串（研究用，capabilities.md 未列）",
    "usage": "node patch-string.mjs <source.rp> <new.rp> <old string> <new string>",
    "output": "index:3",
    "evidence": "structure"
  },
  {
    "command": "rp-read",
    "script": "rp-read.mjs",
    "summary": "只读解析 .rp 输出页面/元件/交互摘要或 JSON（含 dangling refs 检查）",
    "usage": "node rp-read.mjs <file.rp> [--json] [--full]",
    "output": "none",
    "evidence": "structure"
  },
];

export const listCommands = () => structuredClone(COMMANDS);
export const getCommand = name => listCommands().find(entry => entry.command === name) ?? null;
