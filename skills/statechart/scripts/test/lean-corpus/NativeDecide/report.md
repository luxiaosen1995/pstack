# NativeDecide.main

审计发现：1 条未证明路径。

文件：`NativeDecide.lean` · 模块：`NativeDecide` · Lean：`v4.34.1`
引理：绘制 2 条，共 2 条 · 证明块：绘制 1 块，共 1 块。

## 疑点路径
1. 未校验的原生代码（NativeDecide.main._native.native_decide.ax_1）：NativeDecide.main -> NativeDecide.main._native.native_decide.ax_1

## 公理
- `NativeDecide.main._native.native_decide.ax_1`（未校验的原生代码）

## 目标
- **root**（restsOn，assigned，proof）
  `⊢ 2 + 2 = 4`
  策略：`native_decide`

## 引理
- `NativeDecide.main`（theorem，NativeDecide:3）
  `2 + 2 = 4`
  库：of_decide_eq_true
- `NativeDecide.main._native.native_decide.ax_1`（axiom，NativeDecide:4）
  `decide (2 + 2 = 4) = true`
