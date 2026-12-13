# 三套勾选表

按顺序用。每张表都要**逐条落笔**（在 `/app/work/checklist.md` 里打勾），不许心里过一遍就完。

---

## 表 1：开工前（读完输入立刻做）

- [ ] `/input/case.json` 已读，`case_id` 已抄下（原样字符串）
- [ ] `task.md` 已读（存在则必读）
- [ ] `output_contract` 的每个字段名已逐字抄进交付清单
- [ ] 图稿数量已数清：`N = ____`
- [ ] 每张图是"新增 / 替换 / 保留"已标清
- [ ] 素材清单已列（id + 用途 + 可用数量）
- [ ] 样式要求已提取（配色 / 字体 / 图标 / 版式）
- [ ] 任务类型已判定：T1 / T2 / T3 / T4 = ____
- [ ] 缺失项已标 `MISSING` 并选定默认值（不许猜内容）

---

## 表 2：每张图（画完立刻做）

- [ ] `viewBox` 与 `style_profile.canvas` 完全一致
- [ ] 所有颜色都在 `palette` 里（差集为空）
- [ ] 所有字号都在 `typography.scale` 里
- [ ] 所有线宽都在 `strokes` 里
- [ ] 每个对象都通过 `<use href="#obj-…">` 实例化，没有临时手绘的重复图形
- [ ] `node_count_out == node_count_in`
- [ ] 标签逐字照抄（含单位、上下标、缩写），无翻译无改写
- [ ] `<text` 存在（文字可编辑），`<image` 为 0（无位图）
- [ ] 面板编号位置 / 标题位置 / 图例位置符合模板
- [ ] 方向与层级关系与输入一致（没有翻转、没有串联改并联）
- [ ] 文件能独立打开（`<defs>` 自包含，无外部 href）

---

## 表 3：收工前（写 result.json 之前）

- [ ] `figures/*.svg` 全部存在，数量 = N
- [ ] `output_contract` 要求的 PNG 已生成；若无法生成，已如实标注 `skipped` 并写进 limitations
- [ ] `style_profile.json` 存在，`version` / `palette` / `typography` / `strokes` 齐全
- [ ] `asset_map.json` 存在，`figures[]` 覆盖全部图稿，`node_count_in == node_count_out`
- [ ] `result.json` 存在，含 `case_id`
- [ ] `result.json` 覆盖 `output_contract` 的**每一个**字段，值真实（路径能打开）
- [ ] `result.json` 不含账号 / 密码 / 令牌 / API Key
- [ ] `result.json` 不含编造的分数或未做过的检查
- [ ] 包内无二进制文件（提交包只收文本；运行产物 SVG 是文本，PNG 只在 `/app/output`）
- [ ] 已跑 `node scripts/check_outputs.mjs`（若无 node 则跳过并记录）
- [ ] limitations 里写清了所有假设与未完成项

---

## 失败处理

任一 FAIL → 修**一次** → 重跑表 3。
仍 FAIL → 写进 `result.json.limitations`，**不许改写成 pass**。
