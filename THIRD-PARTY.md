# 第三方代码与素材

以下内容来自 [LilZeeCN/zee-rp](https://github.com/LilZeeCN/zee-rp)，保留上游贡献者的版权声明和 [MIT 许可](LICENSE)。砚不附带上游的 Studio 画布、服务端、MCP 服务或旧的剪贴板粘贴后端。

| 位置 | 保留内容 |
| --- | --- |
| `engine/` | RP/1 编译、布局渲染、原生 `.rp` 文件读写和三方合并代码，以及对应的语法文档。部分实现已为 Windows CLI、RP 11 和改稿流程调整。 |
| `engine/assets/mobile-primitives/` | 上游用几何绘图命令生成的手机外框与图标。无厂商图片或字体；设备名只是兼容别名。 |
| `examples/mobile-panel.rp1`、`tests/`、`tools/chrome-cdp.mjs` | 动态面板例子、少量测试素材和浏览器 CDP 客户端；客户端用于验收和可选截图校对，不参与生成与改稿。 |

表达式判定、函数表与诊断改进参考 [zee-rp v0.4.8](https://github.com/LilZeeCN/zee-rp/releases/tag/v0.4.8)，原生函数降级按砚的 Axure RP 后端验证，不引入上游画布或服务。

FORMA Audio 商品照片不适用源码的 MIT 许可，详情见[示例素材署名](examples/forma-audio/README.md#参考和图片许可)。

LibTV 对照案例以 [LibTV 官网](https://www.liblib.tv/) 公开访客首页为参考。官网截图、品牌标识、海报、图标及装饰画面归相应权利人，不适用源码的 MIT 许可；原型是独立界面演示，不是 LibTV 官方产品，也未接入其服务。

Skills 社区展示图、演示视频中的参考截图与可编辑示例来自对 [ModelScope Skills 中心](https://www.modelscope.cn/skills) 的独立界面重建。原网站截图、示例保留的界面图形以及第三方品牌标识不适用仓库源码的 MIT 许可；权利归各自权利人，示例与 ModelScope 官方无隶属关系。
