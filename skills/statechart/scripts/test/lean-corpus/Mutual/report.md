# Mutual.main

检查通过。封闭证明最多依赖标准公理（Quot.sound, propext）。

文件：`Mutual.lean` · 模块：`Mutual` · Lean：`v4.34.1`
引理：绘制 3 条，共 3 条 · 证明块：绘制 1 块，共 1 块。

## 公理
- `Quot.sound`（标准）
- `propext`（标准）

## 目标
- **root**（clean，assigned，proof）
  `n : Nat`
  `⊢ n ≥ 0 ∧ n ≥ 0`
  策略：`exact ⟨even_ge n, odd_ge n⟩`

## 引理
- `Mutual.main`（theorem，Mutual:20） — Combines both mutual theorems.
  `∀ (n : Nat), n ≥ 0 ∧ n ≥ 0`
- `Mutual.even_ge`（theorem，Mutual:5） — Every even step is reflexive.
  `∀ (n : Nat), n ≥ 0`
  库：Decidable.byContradiction, Eq.symm, Eq.trans, Int.add_one_le_of_lt, Int.natCast_add, Int.sub_nonneg_of_le, Lean.Omega.Constraint.addInequality_sat, Lean.Omega.Constraint.combine_sat', Lean.Omega.Constraint.not_sat'_of_isImpossible, Lean.Omega.Int.add_congr, Lean.Omega.Int.ofNat_le_of_le, Lean.Omega.Int.ofNat_lt_of_lt, Lean.Omega.Int.sub_congr, Lean.Omega.LinearCombo.add_eval, Lean.Omega.LinearCombo.coordinate_eval_0, Lean.Omega.LinearCombo.sub_eval, Lean.Omega.tidy_sat, Nat.lt_of_not_le, le_of_le_of_eq, of_decide_eq_true
- `Mutual.odd_ge`（theorem，Mutual:12） — Every odd step is reflexive.
  `∀ (n : Nat), n ≥ 0`
  库：Decidable.byContradiction, Eq.symm, Eq.trans, Int.add_one_le_of_lt, Int.natCast_add, Int.sub_nonneg_of_le, Lean.Omega.Constraint.addInequality_sat, Lean.Omega.Constraint.combine_sat', Lean.Omega.Constraint.not_sat'_of_isImpossible, Lean.Omega.Int.add_congr, Lean.Omega.Int.ofNat_le_of_le, Lean.Omega.Int.ofNat_lt_of_lt, Lean.Omega.Int.sub_congr, Lean.Omega.LinearCombo.add_eval, Lean.Omega.LinearCombo.coordinate_eval_0, Lean.Omega.LinearCombo.sub_eval, Lean.Omega.tidy_sat, Nat.lt_of_not_le, le_of_le_of_eq, of_decide_eq_true
