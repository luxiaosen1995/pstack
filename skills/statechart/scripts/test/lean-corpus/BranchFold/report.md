# BranchFold.main

检查通过。封闭证明最多依赖标准公理（propext）。

文件：`BranchFold.lean` · 模块：`BranchFold` · Lean：`v4.34.1`
引理：绘制 1 条，共 1 条 · 证明块：绘制 2 块，共 2 块。

## 公理
- `propext`（标准）

## 目标
- **root**（clean，assigned，proof）
  `c : Color`
  `⊢ score c = 1`
  策略：`cases c`
- **root.0[1]（red）**（clean，assigned，proof）
  `⊢ score Color.red = 1`
  策略：`simp [score]`
- **root.0[2]（green）**（clean，assigned，proof）
  `⊢ score Color.green = 1`
  策略：`simp [score]`
- **root.0[3]（blue）**（clean，assigned，proof）
  `⊢ score Color.blue = 1`
  策略：`simp [score]`

## 引理
- `BranchFold.main`（theorem，BranchFold:13）
  `∀ (c : BranchFold.Color), BranchFold.score c = 1`
  库：Eq.symm, eq_self, of_eq_true
