---
name: figure-series-style-unifier
description: 生成、增补或替换「系列科研插图」中的图稿时使用，把一组图锁定到同一套视觉语言（对象画法、图标、配色、字体、版式），复用已确认的素材与样式规则，输出可编辑 SVG 图稿、可复用的样式配置 style_profile.json 与素材映射 asset_map.json，并生成符合 output_contract 的 result.json。
---

# 系列图的素材与风格统一（G01）

## 0. 适用与产出

**适用**：同一套图里有多张图稿，需要它们看起来是同一个人画的；或者已有几张图，要新增/替换其中一张而保持统一。典型输入是「已有图稿或图稿说明 + 可用素材 + 参考样式要求」。

**不处理**：不创造科学内容，不推断缺失数据，不改变拓扑/节点数/方向/坐标含义，不做"重绘美化"。输入没给的，不编。

**运行时契约**（以实际环境为准，逐个确认）：
| 项 | 位置 |
|---|---|
| 输入 | `/input/case.json`、`task.md` |
| 工作目录 | `/app/work` |
| 输出目录 | `/app/output` |
| Skill 本体 | `/skills/weekly-skill` |

**必须产出**（缺一项即交付不合格）：
- `figures/*.svg` — 可编辑矢量图稿，每张图一个文件
- `figures/*.png` — **仅当** `output_contract` 要求时
- `style_profile.json` — 锁定的样式配置（可复用）
- `asset_map.json` — 素材/符号 ↔ 图稿的对应关系 + 每张图的节点账本
- `result.json` — 含 `case_id`，并逐字满足 `output_contract` 的全部字段

---

## 1. 读输入（照做，不要跳）

1. 读 `/input/case.json` 与 `task.md`（存在则读，两个都读）。
2. 抽出下面 5 张清单，**照抄 key 名**：

| 清单 | 从哪里取 | 记什么 |
|---|---|---|
| case 标识 | `case_id` / `id` | 原样字符串 |
| 交付契约 | `output_contract` 或同义键 | 每个字段名 + 类型 + 是否必填 |
| 图稿清单 | `figures` / `figure_list` | 数量、标题、要新增还是替换 |
| 素材 | `assets` / `materials` / `resources` | 素材 id、用途、可用数量 |
| 样式要求 | `style` / `style_refs` / `requirements` | 配色、字体、图标、版式 |

3. 判定任务类型：**T1** 全系列统一重绘 / **T2** 新增一张 / **T3** 替换一张 / **T4** 只补样式配置。
4. 写出「交付清单」：文件名、扩展名、必填字段。**契约里的字段名逐字复制，不翻译、不改命名、不合并。**

任何清单项缺失：标 `MISSING` 并采用第 8 节的默认值，**不要猜**，最后把假设写进 `result.json.limitations`。

---

## 2. 先锁样式，再画图

第一步产物永远是 `style_profile.json`（结构见 `reference/style_profile.schema.json`，可直接抄 `reference/style_profile.example.json`）。**一次定稿，后面所有图只读不改。**

必须定死的 token：
- `canvas`：`width` / `height` / `viewBox` / `margin` —— 全系列同一尺寸，禁止每图换画布
- `palette`：角色 → hex，≤ 8 色，色盲友好优先（推荐 Okabe–Ito）。角色固定为 `ink` / `primary` / `secondary` / `accent` / `neutral_1..3` / `background`
- `typography`：`family` 字体栈（**不联网、不引外部字体**）+ 字号阶（≤5 级）+ 字重
- `strokes`：主线宽 / 细线宽 / 圆角 / 端点与连接样式
- `icons`：24×24 网格、线宽、`stroke=currentColor`
- `labels`：面板编号格式 `(a)`、位置、标题层级
- `export`：SVG 小数位、是否要 PNG

**规则**
- 颜色只能取自 `palette`，禁止任何临时新色（含 `#000`、`#fff` 之外的即兴值）。中性色也走 token。
- 字号只能取自 `typography.scale`。
- 若 case 给了参考图/参考样式：以它为最高优先；与本 Skill 默认冲突时按 `palette > typography > strokes > icons` 的顺序吸收，并把取舍写进 `style_profile.decisions[]`。

---

## 3. 建符号库（画法统一的机械保证）

同一个科学对象，在整个系列里必须是**同一个画法**。但要先分清两类对象，用错会把图做坏：

**A 类·近方形对象 → 用 `<symbol>` + `<use>`**
- `obj-particle`（颗粒）、`obj-charge`（载流子）、`ico-*`（图标）、`mk-arrow`（箭头）
- 每个 SVG 文件内**自带同一份 `<defs>`**（复制，不用外部 href 或 `<image>`），保证单文件自包含、离线可开

**B 类·宽条形对象 → 用「图层配方」直接写 `<rect>`，不要用 `<use>` 拉伸**
- 电极 / 膜 / 电解液层 / 腔体 / 流程框 / 分层条带
- 配方固定（值全部取 token）：
  ```xml
  <rect x=".." y=".." width=".." height=".." rx="4"
        fill="{palette.<role>}" stroke="{palette.ink}" stroke-width="{strokes.detail}"/>
  ```
- **为什么**：`<use>` 把 24×24 的 symbol 放进 680×34 的框时，`preserveAspectRatio` 默认 `xMidYMid meet`，会**等比缩放成 34×34 居中**，条形直接缩成一个小方块——这是本 Skill 实测踩到的坑，不是理论风险。
- 确实要拉伸时，必须同时写 `preserveAspectRatio="none"` **和** `vector-effect="non-scaling-stroke"`，并接受圆角被非等比压扁；一般不值得，改用配方。

`asset_map.json` 记录三件事：
1. `symbols[]`：`id` → 语义 / 对应输入素材 / viewBox / `kind`（`symbol` 或 `recipe`）
2. `figures[]`：每张图的 `node_count_in` 与 `node_count_out`（必须相等）、`symbols_used`、`labels`（逐字原文）
3. `reuse`：哪些素材/符号被哪些图共用（这是"可复用"的证据）

---

## 4. 画图：SVG 直出，内容只搬不改

绘制顺序固定：**画布 → 背景/网格 → 分组 `<g>` → `<use>` 实例化对象 → 连线/箭头 → 文字 → 图例**。

硬规则：
1. **节点数守恒**：先从输入数出对象个数与相对位置，输出必须相等；差额写进 `asset_map.figures[].node_count_in/out`，不相等就回去补。
2. **文字逐字照抄**：包括单位、上下标、英文缩写。上下标用 `<tspan baseline-shift="sub|super">` 或 Unicode，**不翻译、不改写、不简写**。
3. **文字保持可编辑**：不转路径、不栅格化。
4. **不嵌位图**：不用 `data:image/png;base64`，不用外链图片/字体/CSS。
5. **几何一致**：同一元素的尺寸、间距、线宽、圆角在全系列取同一 token；面板编号位置一致。
6. **id 稳定可读**：`f1-node-03` 这种命名，便于核对与后续替换。
7. **方向与布局守恒**：输入是横向堆叠就横向堆叠，层数、箭头方向、左右/上下关系都不变。

---

## 5. PNG 预览（仅当交付清单要求）

按顺序探测可用栅格化器，用第一个存在的：

```bash
command -v rsvg-convert && rsvg-convert -o fig1.png fig1.svg
command -v resvg        && resvg fig1.svg fig1.png
command -v inkscape     && inkscape fig1.svg -o fig1.png
command -v convert      && convert -density 192 fig1.svg fig1.png
npx -y sharp-cli -i fig1.svg -o fig1.png
```

全部不可用 → **不伪造**：`result.json` 里该字段写 `"skipped: no rasterizer available"`，并加入 `limitations`。

---

## 6. 写 result.json

- 以 `reference/result_template.json` 为骨架，**删掉用不上的占位键，补齐契约键**。
- 契约里出现的每个 key 必须存在且值真实（路径必须真实存在）；契约里没有的 key 可以少写，不要发明评分字段。
- 必含：`case_id`、`figures`（数组，可给路径）、`style_profile`、`asset_map`。
- 不得出现任何账号、密码、令牌、API Key；不得编造分数或没做过的检查。

---

## 7. 自检门（不过不许收工）

逐条对照 `reference/checklists.md`。任一 FAIL：
- 修**一次**（只一次，防止在预算里无限循环）；
- 仍 FAIL → 如实写进 `result.json.limitations`，不要把 fail 写成 pass。

---

## 8. 缺省与决策规则

| 情况 | 处理 |
|---|---|
| 没给画布尺寸 | `1200×800`，`margin=64` |
| 没给配色 | Okabe–Ito 8 色（见 example） |
| 没给字体 | `"Inter, Helvetica Neue, Arial, sans-serif"`（栈内降级，不联网） |
| 没给图稿文件名 | `figures/fig1.svg`, `fig2.svg` … 按输入顺序 |
| 契约未列 `result.json` 字段 | 只写第 6 节的必含字段 |
| 素材数量少于对象数 | 复用同一 symbol，不新造素材；把"素材不足"写进 limitations |
| 参考样式与输入图冲突 | 保留输入图的内容，样式按参考 |
| 新增图 vs 已有图风格不一致 | 一律以 `style_profile.json` 为准，改新图，不改旧图的语义 |

---

## 9. 预算纪律（64 次请求 / 900 秒）

读输入 ≤3 次 → 定样式 1 次 → 建符号库 1 次 → 每图 1–2 次 → 自检 1 次。
不要反复重画同一张图；不要"再加点细节"；不要为审美再迭代。**一次写对，一次修错，然后收工。**

---

## 10. 文件导航

| 文件 | 用途 |
|---|---|
| `reference/figure_rules.md` | 对象画法词典、转录协议、一致性不变量、扩展协议 |
| `reference/checklists.md` | 开工前 / 每图 / 收工前 三套勾选表 |
| `reference/style_profile.schema.json` | 样式配置的 JSON Schema |
| `reference/style_profile.example.json` | 可直接抄的完整样式配置 |
| `reference/result_template.json` | result.json 骨架 |
| `assets/symbols.example.svg` | 符号库范式（含 marker、图标、对象） |
| `scripts/check_outputs.mjs` | 可选自检脚本（有 node 就跑，没有跳过） |
