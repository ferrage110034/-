# 图稿规则：对象画法词典与转录协议

本文件是 `SKILL.md` 的展开部分。`SKILL.md` 给流程，这里给细节。

---

## A. 对象画法词典（object vocabulary）

同一语义 → 同一 `<symbol>`。遇到表里没有的对象，按"几何最近"选一个，并把选择记进 `asset_map.symbols[].basis`。

| 语义 | symbol id | 画法约定（24×24 或图示坐标） |
|---|---|---|
| 电极 / 极板 | `obj-electrode` | **图层配方**：`rect` + `rx=4`，`fill=primary`，`stroke=ink`，`stroke-width=detail`；宽高比 ≥3:1，不用 `<use>` |
| 膜 / 隔层 | `obj-membrane` | **图层配方**：`rect` + `rx=4`，`fill=neutral_2`，`stroke=neutral_3`，`stroke-dasharray="4 3"` |
| 颗粒 / 催化剂 | `obj-particle` | `<symbol>` 正圆，`fill=secondary`，直径按层级取 3 档（32/44/56），不随机 |
| 反应器 / 腔体 | `obj-reactor` | **图层配方**：`rect` + `rx=8`，`fill=background`，`stroke=ink`，`stroke-width=primary` |
| 流体/气体入口 | `obj-inlet` | 管道形状（`ico-flow`），方向由 `transform` 旋转表达，不重画 |
| 分子 / 团簇 | `obj-molecule` | `<symbol>` 2–3 个同色圆 + 连接短线，颜色用 `accent`，不做立体渲染 |
| 电子/离子 | `obj-charge` | `<symbol>` 小圆 + 箭头，`fill=accent`，只走 3 档尺寸 |
| 仪器/设备 | `obj-device` | **图层配方**：`rect` + `rx=8` + 中心一个 24×24 `ico-*` |
| 数据点 | `obj-marker` | `<symbol>` 统一标记形状（圆/方/三角各对应一组数据），尺寸一致 |

**同物同形**是硬约束；**异物异形**也是：两个语义不同的对象不能用同一 symbol，否则内容被篡改。

> 为什么电极/膜走"配方"而不是 symbol：`<use>` 会把 24×24 的 symbol 等比缩放进目标框（`meet`），
> 680×34 的条形会被缩成 34×34 的小方块居中——本地实测已复现。宽条形只能用 `rect` 画，
> 或者显式 `preserveAspectRatio="none"` + `vector-effect="non-scaling-stroke"` 并接受圆角变形。

---

## B. 转录协议（把输入内容搬进图稿）

对每张输入图，按下面顺序建立"账本"，写进 `asset_map.figures[]`：

1. **数对象**：这张图里有几个可辨识对象（节点）。记 `node_count_in`。
2. **抄文字**：把所有要保留的标签逐字抄进 `labels[]`，包括单位、下标、缩写、括号。
3. **记关系**：对象之间的连接/包含/顺序关系，记成 `edges[]`（`from-to`）。数量与方向必须与输入一致。
4. **记方向**：层叠顺序（自下而上/自上而下）、左右顺序、流向箭头方向，写 `orientation`。
5. **画**：只换画法，不换内容。
6. **复核**：输出后再数一遍，记 `node_count_out`；与 `node_count_in` 不等就补/删到相等，不许"看起来差不多"。

常见篡改（都会被判"内容不完整/被篡改"）：
- 丢标签、把 `CO₂RR` 写成 `CO2RR`、把 `0.5 M` 写成 `0.5M`
- 合并两个对象成一个（节点数减少）
- 把串联流程画成并联（方向/拓扑改变）
- 补一个输入里没有的对象（"我觉得这里应该有"）

---

## C. 一致性不变量（每张图都要满足）

| 维度 | 不变量 | 检查方法 |
|---|---|---|
| 画布 | 同一 `width/height/viewBox` | 逐文件 grep `viewBox` |
| 配色 | 只出现 `palette` 里的 hex | 提取所有 `#rrggbb` 与 `palette` 求差集，必须空 |
| 字体 | 只用 `typography.family` 与 `scale` 中的字号 | grep `font-family` / `font-size` |
| 线宽 | 只用 `strokes` 里的值 | grep `stroke-width` |
| 对象 | 同语义用同 symbol id | 比对 `asset_map.symbols` |
| 版式 | 面板编号位置、标题位置、留白一致 | 看 `labels` 坐标是否同模板 |
| 可编辑 | `<text>` 未被转成 `<path>`，无 `<image>` | grep `<text` 计数 > 0，grep `<image` 为 0 |

---

## D. 扩展协议（新增或替换一张图时）

这是本题的核心能力：规则要能**继续用**，不是一次性调参。

1. 读现有 `style_profile.json` —— 不重新定样式。
2. 新图先查 `asset_map.symbols` 有没有需要的对象：
   - 有 → 直接 `<use>`，不改 symbol。
   - 没有 → 按词典新增一个 symbol，**同时**写回 `style_profile.symbols`（若有该字段）与 `asset_map.symbols[]`，并给 `basis` 说明来源，最后 bump `style_profile.version`（`1.0` → `1.1`）。
3. 新图的画布、边距、字号、线宽全部取 token，不手写新值。
4. 若替换的是系列中已有的一张：其余图**一个字节都不动**，只改目标图。
5. 更新 `asset_map.reuse`：新增的复用关系写清楚（哪个素材被第几张图用了）。

---

## E. 排版细则（避免"看起来不像一套"）

- 图内标题：左上，`font-weight=600`，字号取 `typography.scale[0]`；不居中、不加大。
- 面板编号 `(a)`：左上角内侧，距边 `margin/2`，字号取 `scale[2]`。
- 图例：右上或底部，顺序固定为"对象 → 颜色"；同一系列图例位置一致。
- 箭头：线宽取 `strokes.detail`，箭头大小与线宽成固定比例（marker 里写死）。
- 留白：对象之间最小间距 = `strokes.detail × 6`；不放"贴边"元素。
- 文字对齐：标签默认居中于对象；长标签改用引线（`line` + 端点），不做斜排。

---

## F. 常见失败模式

| 症状 | 原因 | 修法 |
|---|---|---|
| 条形被缩成中间一个小方块 | 用 `<use>` 把方形 symbol 拉进宽框 | 改图层配方直接画 `rect`（见 §A 注） |
| 两张图配色像两套 | 直接手写 hex | 改成引用 palette 变量后统一替换 |
| 字号忽大忽小 | 按"看着舒服"调 | 全部映射到 scale 的 5 档 |
| 同一对象两次画法不同 | 没走 symbol | 抽成 symbol，全系列 `<use>` |
| 文字被压扁/溢出 | 未按 `text-anchor` 与框宽适配 | 先定框，再调字号档，不缩放到变形 |
| 图之间边距不同 | 手算坐标 | 用 `margin` + 网格坐标推导 |
| PNG 缺失 | 无栅格化器 | 如实标注 skipped，不要用截图冒充 |
