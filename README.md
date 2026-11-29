# 砚

**用对话起稿，在 Axure 里定稿。**

把 AI 写的界面和交互编译成可编辑的 Axure `.rp`。面向 Windows 与 Axure RP 11，支持桌面 Web 和移动端原型。

[快速开始](#快速开始) · [Windows 安装](README-RP11.md) · [高保真案例](examples/forma-audio/README.md) · [MIT](LICENSE)

![FORMA Audio Field 01：耳机商品详情、配色选择、购买区与技术规格](docs/images/forma-field-01.jpg)

## 示例：FORMA Audio · Field 01

一页桌面商品详情，覆盖从看图、选规格到加入购物袋的流程。图为编译器渲染的初始画面；商品照之外，文字、按钮、状态面板和交互都可在 Axure 中编辑。

| 试一遍 | 观察结果 |
| --- | --- |
| 切到「雾砂白」 | 商品主图同步更新，加入购物袋变为不可操作的缺货状态。 |
| 切回「夜莓红」，加入购物袋 | 数量、顶部角标和小计联动；限购 3 件，移除后回到空袋。 |
| 点击「材质细节」「配送与退货」 | 在同一页查看细节图和配送规则，不需要另建页面。 |

[设计参考、素材署名与验证方式](examples/forma-audio/README.md) · [RP/1 源码](examples/forma-audio/product.rp1)

**其他示例：**[栈务 · 门店运维台](examples/service-desk/README.md) 展示原生中继器如何搜索、分派和结单，附 Axure 浏览器预览截图和跨目录改稿步骤。两个示例均使用虚构业务数据，不连接后台。

## 快速开始

先按 [Windows 安装说明](README-RP11.md) 配好 Python、Node.js、Axure RP 11 和本机空白模板。在仓库根目录运行：

```powershell
# 生成 .rp，不打开 Axure
.\bin\axure.cmd gen .\examples\forma-audio\product.rp1 .\generated\forma-audio\v01\Field-01.rp --version 11

# 需要展示时才打开浏览器预览
.\bin\axure.cmd preview .\generated\forma-audio\v01\Field-01.rp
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
