# Clean.main

检查通过。封闭证明最多依赖标准公理（Quot.sound, propext）。

文件：`Clean.lean` · 模块：`Clean` · Lean：`v4.34.1`
引理：绘制 3 条，共 3 条 · 证明块：绘制 3 块，共 3 块。

## 公理
- `Quot.sound`（标准）
- `propext`（标准）

## 目标
- **root**（clean，assigned，proof）
  `n : Nat`
  `⊢ ∃ k, double n = 2 * k`
  策略：`induction n with`
- **root.0（基础情形）**（clean，assigned，proof）
  `⊢ ∃ k, double 0 = 2 * k`
  策略：`refine ⟨0, ?_⟩`; `exact double_zero`
- **root.1（归纳步骤）**（clean，assigned，proof）
  `m : Nat`
  `ih : ∃ k, double m = 2 * k`
  `⊢ ∃ k, double (m + 1) = 2 * k`
  策略：`obtain ⟨k, hk⟩ := ih`; `refine ⟨k + 1, ?_⟩`; `rw [double_succ, hk]`; `omega`

## 引理
- `Clean.main`（theorem，Clean:14） — Every natural number has an even double.
  `∀ (n : Nat), ∃ k, Clean.double n = 2 * k`
  库：Decidable.byContradiction, Eq.symm, Eq.trans, Int.add_one_le_of_lt, Int.natCast_add, Int.natCast_mul, Int.sub_nonneg_of_le, Lean.Omega.Constraint.addInequality_sat, Lean.Omega.Constraint.not_sat'_of_isImpossible, Lean.Omega.Int.add_congr, Lean.Omega.Int.mul_congr, Lean.Omega.Int.ofNat_lt_of_lt, Lean.Omega.Int.sub_congr, Lean.Omega.LinearCombo.add_eval, Lean.Omega.LinearCombo.coordinate_eval_1, Lean.Omega.LinearCombo.mul_eval, Lean.Omega.LinearCombo.sub_eval, Lean.Omega.tidy_sat, Nat.lt_or_gt_of_ne, Or.elim, congrArg, le_of_le_of_eq, of_decide_eq_true
- `Clean.double_succ`（theorem，Clean:9） — Helper for successor doubling.
  `∀ (n : Nat), Clean.double (n + 1) = Clean.double n + 2`
  库：Decidable.byContradiction, Eq.symm, Eq.trans, Int.add_one_le_of_lt, Int.natCast_add, Int.sub_nonneg_of_le, Lean.Omega.Constraint.addInequality_sat, Lean.Omega.Constraint.not_sat'_of_isImpossible, Lean.Omega.Int.add_congr, Lean.Omega.Int.ofNat_lt_of_lt, Lean.Omega.Int.sub_congr, Lean.Omega.LinearCombo.add_eval, Lean.Omega.LinearCombo.coordinate_eval_0, Lean.Omega.LinearCombo.sub_eval, Lean.Omega.tidy_sat, Nat.lt_or_gt_of_ne, Or.elim, le_of_le_of_eq, of_decide_eq_true
- `Clean.double_zero`（theorem，Clean:4） — Doubling a natural number preserves zero.
  `0 + 0 = 0`
