# FORMA Audio · Field 01

一页 1360 × 920 的桌面商品详情。目标不是模拟整座商城，而是让用户一次看清商品、知道当前配色能不能买，并确认自己加了什么。虚构商品，不发送订单、不支付、不收集个人信息。

![编译器渲染：Field 01 商品详情默认态](../../docs/images/forma-field-01.jpg)

## 一条可点的流程

1. 查看整机和材质细节。配色切换后回到该颜色的整机图，细节图注明以夜莓红为例。
2. 选「雾砂白」：图、配色名称、补货说明和 CTA 一起变化，不能加入购物袋。
3. 切回「夜莓红」并加入购物袋：不离开商品页；加减、移除、角标和小计联动。最多三件，从一件减为零或移除均进入空袋；关闭购物袋不丢数量。
4. 通过技术规格与配送页签核对购买所需信息。示例范围止于购物袋，不做假结账按钮。

## 可以复用什么

- **画面**：大图给足空间，价格和购买控件在右侧独立成列。暖白托底，酒红只用于当前决策和强调，不给全部区块套卡片。
- **状态**：`finish`、`qty`、`info` 三个变量；主图与购物袋各是一个 Axure 动态面板。购买条件同时决定可见操作与库存说明。
- **资产**：[商品源码](product.rp1) 和 [图片目录](assets/) 分开维护；图片是四个独立元件，只需替换图像即可换成自己的商品。图片内不含 UI 文案。

## 本机生成和验证

先按 [Windows 环境说明](../../README-RP11.md) 配置，从仓库根目录运行：

```powershell
.\bin\axure.cmd gen .\examples\forma-audio\product.rp1 .\generated\forma-audio\v01\Field-01.rp --version 11
.\bin\axure.cmd preview .\generated\forma-audio\v01\Field-01.rp
```

- `python .\examples\forma-audio\check-flow.py` 检查规格、缺货、加减、限购、空袋，以及中继器过滤和数据变更。它使用 RP/1 参考模型，不替代 Axure 浏览器验证。
- 设置 `AXURE_BLANK_TEMPLATE_RP11` 后运行 `node --test .\tests\rp11-native.test.mjs`，用本机模板检查 `.rp` 原生记录。中继器生成测试同时断言普通页面按钮仍保留淡入淡出。
- 用 Axure 预览成功后，把 CLI 返回的本机 URL 传给 `node .\examples\forma-audio\check-preview.mjs product <URL>`。中继器浏览器测试使用 `repeater` 模式，预览 [最小复现源码](../../tests/fixtures/rp11-row-visibility.rp1) 生成的文件。可在最后追加一个截图目录。Windows 下用 `CHROME_BIN` 指定 Chrome 可执行文件。

老的 `.rp` 不会被直接改写；从 RP/1 重新生成后才会得到中继器显隐修复。它只取消生成器为行状态自动加的动画，不改变页面按钮本来就在用的过渡。

## 参考和图片许可

- [Bang & Olufsen · Beoplay H100](https://www.bang-olufsen.com/en/us/headphones/beoplay-h100)：同一商品的颜色、价格及购买保障聚在一个购买区。
- [Bowers & Wilkins · Px8](https://www.bowerswilkins.com/product/over-ear-headphones/px8/300494.html)：先给整机和材质，再提供规格与缺货决策信息。
- [Axure 官方购物车案例](https://www.axure.com/blog/prototype-realistic-cart)、[Humble UX 的可交互电商原型](https://humbleux.com/downloads/ecommerce-store-prototype/)和[墨刀电商原型实践](https://modao.cc/ad/blog/rapid-prototype-generation.html)：参考可验证的购买反馈、数量和小计联动；未使用这些案例的 `.rp`、界面或品牌资产。
- 商品图由 [C D-X 的耳机静物照片](https://unsplash.com/photos/flatlay-photography-of-wireless-headphones-PDX_a_82obo)裁切与调色而成，适用 [Unsplash License](https://unsplash.com/license)，**不属于仓库源码的 MIT 许可范围**。变体颜色为原型示意，不代表真实在售商品。
