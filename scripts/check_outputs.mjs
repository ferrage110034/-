#!/usr/bin/env node
// 可选自检脚本：只依赖 Node 内置模块，用来在收工前机械核对一致性不变量。
// 用法： node scripts/check_outputs.mjs [输出目录，默认 /app/output]
// 退出码：0 = 没有 FAIL；1 = 有 FAIL（请修一次后再跑）。

import fs from "node:fs";
import path from "node:path";

const outDir = path.resolve(process.argv[2] || "/app/output");
const rows = [];
const fail = (msg) => rows.push(["FAIL", msg]);
const warn = (msg) => rows.push(["WARN", msg]);
const pass = (msg) => rows.push(["PASS", msg]);

function readJson(file) {
  const full = path.join(outDir, file);
  if (!fs.existsSync(full)) {
    fail(`${file} 不存在`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(full, "utf8"));
  } catch (error) {
    fail(`${file} 不是合法 JSON：${error.message}`);
    return null;
  }
}

// ---------- result.json ----------
const result = readJson("result.json");
if (result) {
  if (typeof result.case_id === "string" && result.case_id.trim()) pass("result.json 含 case_id");
  else fail("result.json 缺少 case_id");
  const leaked = JSON.stringify(result).match(/asp_[A-Za-z0-9]{8,}|hht_[A-Za-z0-9]{8,}|sk-[A-Za-z0-9]{16,}/);
  if (leaked) fail(`result.json 疑似含凭证：${leaked[0].slice(0, 6)}…`);
  else pass("result.json 未发现凭证字符串");
  for (const key of Object.keys(result)) {
    if (key.startsWith("_READ_ME")) fail(`result.json 还留着模板键 ${key}`);
  }
}

// ---------- style_profile.json ----------
const profile = readJson("style_profile.json");
let palette = new Set();
let scale = new Set();
let viewBox = null;
if (profile) {
  palette = new Set(Object.values(profile.palette || {}).map((v) => String(v).toUpperCase()));
  if (!palette.size) fail("style_profile.palette 为空");
  else pass(`style_profile.palette 有 ${palette.size} 个颜色`);
  scale = new Set((profile.typography?.scale || []).map(Number));
  if (!scale.size) fail("style_profile.typography.scale 为空");
  else pass(`style_profile.typography.scale = [${[...scale].join(", ")}]`);
  viewBox = profile.canvas?.viewBox || null;
  if (!viewBox) fail("style_profile.canvas.viewBox 缺失，无法核对画布一致性");
  else pass(`style_profile.canvas.viewBox = ${viewBox}`);
  if (!profile.version) warn("style_profile.version 缺失");
}

// ---------- asset_map.json ----------
const assetMap = readJson("asset_map.json");
if (assetMap) {
  const figures = Array.isArray(assetMap.figures) ? assetMap.figures : [];
  if (!figures.length) fail("asset_map.figures 为空");
  for (const figure of figures) {
    const name = figure.figure || figure.id || "(未命名)";
    if (Number(figure.node_count_in) !== Number(figure.node_count_out)) {
      fail(`${name}: 节点数不守恒 in=${figure.node_count_in} out=${figure.node_count_out}`);
    } else if (Number(figure.node_count_in) > 0) {
      pass(`${name}: 节点数守恒 (${figure.node_count_in})`);
    }
  }
  if (!Array.isArray(assetMap.symbols) || !assetMap.symbols.length) warn("asset_map.symbols 为空，复用关系没有记录");
}

// ---------- figures/*.svg ----------
const figuresDir = path.join(outDir, "figures");
if (!fs.existsSync(figuresDir)) {
  fail("figures/ 目录不存在");
} else {
  const svgs = fs.readdirSync(figuresDir).filter((f) => f.toLowerCase().endsWith(".svg"));
  if (!svgs.length) fail("figures/ 里没有 .svg");
  for (const name of svgs) {
    const svg = fs.readFileSync(path.join(figuresDir, name), "utf8");
    const local = [];
    const vbm = svg.match(/viewBox="([^"]+)"/);
    if (viewBox && vbm && vbm[1].trim() !== viewBox.trim()) local.push(`viewBox=${vbm[1]} 与 profile 不一致`);
    if (!vbm) local.push("缺少 viewBox");

    const colors = new Set(
      (svg.match(/#[0-9A-Fa-f]{6}\b/g) || []).map((c) => c.toUpperCase())
    );
    const stray = [...colors].filter((c) => palette.size && !palette.has(c));
    if (stray.length) local.push(`palette 之外的颜色 ${stray.join(", ")}`);

    const sizes = new Set(
      [...svg.matchAll(/font-size="([0-9.]+)(?:px)?"/g)].map((m) => Number(m[1]))
    );
    const straySizes = [...sizes].filter((s) => scale.size && !scale.has(s));
    if (straySizes.length) local.push(`字号不在 scale 里 ${straySizes.join(", ")}`);

    if (/<image\b/.test(svg)) local.push("含 <image>（禁止位图/外链）");
    if (!/<text\b/.test(svg)) local.push("没有 <text>（文字可能被转成路径）");
    if (!/<defs\b/.test(svg)) local.push("没有 <defs>（不是自包含符号库）");

    const used = new Set([...svg.matchAll(/<use[^>]*href="#([^"]+)"/g)].map((m) => m[1]));
    const defined = new Set(
      [...svg.matchAll(/<(?:symbol|marker)[^>]*id="([^"]+)"/g)].map((m) => m[1])
    );
    const dangling = [...used].filter((u) => !defined.has(u));
    if (dangling.length) local.push(`引用了未定义的符号 ${dangling.join(", ")}`);

    if (local.length) fail(`${name}: ${local.join("；")}`);
    else pass(`${name}: 画布/配色/字号/文本/符号引用 全部合规`);
  }
}

// ---------- 报告 ----------
const width = Math.max(...rows.map((r) => r[0].length));
for (const [level, msg] of rows) console.log(`${level.padEnd(width)}  ${msg}`);
const failures = rows.filter((r) => r[0] === "FAIL").length;
const warnings = rows.filter((r) => r[0] === "WARN").length;
console.log(`\n${rows.length} 项：${rows.length - failures - warnings} PASS / ${warnings} WARN / ${failures} FAIL`);
console.log(`输出目录：${outDir}`);
process.exit(failures ? 1 : 0);
