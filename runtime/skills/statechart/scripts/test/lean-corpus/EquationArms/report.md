# EquationArms.main

检查通过。封闭证明最多依赖标准公理（Quot.sound, propext）。

文件：`EquationArms.lean` · 模块：`EquationArms` · Lean：`v4.34.1`
引理：绘制 1 条，共 1 条 · 证明块：绘制 2 块，共 2 块。

## 公理
- `Quot.sound`（标准）
- `propext`（标准）

## 目标
- **root0**（clean，assigned，proof）
  `⊢ 0 + 0 = 0`
  策略：`rfl`
- **root1**（clean，assigned，proof）
  `k : Nat`
  `⊢ k + 1 + 0 = k + 1`
  策略：`have ih := main k`; `omega`

## 引理
- `EquationArms.main`（theorem，EquationArms:3）
  `∀ (n : Nat), n + 0 = n`
  库：Decidable.byContradiction, Eq.symm, Eq.trans, Int.add_one_le_of_lt, Int.natCast_add, Int.sub_nonneg_of_le, Lean.Omega.Constraint.addInequality_sat, Lean.Omega.Constraint.not_sat'_of_isImpossible, Lean.Omega.Int.add_congr, Lean.Omega.Int.ofNat_lt_of_lt, Lean.Omega.Int.sub_congr, Lean.Omega.LinearCombo.add_eval, Lean.Omega.LinearCombo.coordinate_eval_0, Lean.Omega.LinearCombo.sub_eval, Lean.Omega.tidy_sat, Nat.lt_or_gt_of_ne, Or.elim, le_of_le_of_eq, of_decide_eq_true
