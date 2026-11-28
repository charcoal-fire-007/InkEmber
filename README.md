# Axure Toolkit for Windows · RP 11

让能在本机运行命令的 AI 创建、修改和预览 Axure 原型。生成的是可在 Axure 里继续编辑的 `.rp` 文件；不用让 AI 模拟鼠标拖控件，也不用接入 Computer Use。

## 这个版本做了什么

- **Windows 命令行入口**：用 `gen` 生成原型，用 `revise` 改出新版本，不覆盖上一版。
- **图片随稿走**：改稿时，用相对路径引用的图片会随新版源码保留。换目录后也能继续生成和改稿，不用手工搬图。
- **预览按需打开**：默认不启动 Axure；需要看效果时再调用 `preview`。脚本只管理自己打开的 Axure 窗口，不碰你手动打开的窗口。

比如，你可以对 AI 说「做一个医院小程序首页」，生成 `.rp` 但不打开 Axure；也可以说「把预约按钮改成‘门诊线上预约’，改完打开看看」，由 AI 先改稿，再单独打开 Axure 预览。

## 使用范围

在 Windows 的 Axure RP 11 上验证了原生生成、连续改稿和按需预览。浏览器预览需要已登录的 Windows 桌面会话和本机安装的 Axure RP 11。支持范围不等于 Axure 的全部元件属性和交互都已验收。

[查看 Windows 安装与命令示例](README-RP11.md)。这是源码发行版，不包含 Axure、空白 `.rp` 模板或便携运行环境。

## 来源与许可

本项目沿用 [LilZeeCN/zee-rp](https://github.com/LilZeeCN/zee-rp) 的 RP/1 编译器和 Axure 原生文件读写代码，相关源码保留在 [`zee-rp/`](zee-rp/) 下。代码采用 [MIT 许可证](LICENSE)，保留上游版权声明；示例素材的许可见[素材出处](zee-rp/ATTRIBUTION.md)及对应目录的素材说明。本项目为独立工具，与 Axure 官方无隶属关系。
