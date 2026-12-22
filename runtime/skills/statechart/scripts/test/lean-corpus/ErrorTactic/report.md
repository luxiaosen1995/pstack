# ErrorTactic.main

审计发现：2 条未证明路径、失败的步骤。

文件：`ErrorTactic.lean` · 模块：`ErrorTactic` · Lean：`v4.34.1`
引理：绘制 1 条，共 1 条 · 证明块：绘制 3 块，共 3 块。

## 疑点路径
1. 失败的步骤，位于 ErrorTactic.main（5:9）：ErrorTactic.main
2. 失败的步骤，位于 ErrorTactic.main（6:10）：ErrorTactic.main

## 公理
- `sorryAx`（未证明的缺口（sorry））

## 目标
- **root**（restsOn，assigned，proof）
  `b : Bool`
  `n : Nat`
  `⊢ n + 1 = 0`
  策略：`cases b with`
- **root.0（当为真时）**（error，assigned，error）
  `n : Nat`
  `⊢ n + 1 = 0`
  失败的步骤：`rfl`
- **root.1（当为假时）**（error，assigned，error）
  `n : Nat`
  `⊢ n + 1 = 0`
  策略：`omega`
  失败的步骤：`omega`

## 引理
- `ErrorTactic.main`（theorem，ErrorTactic:3）
  `∀ (b : Bool) (n : Nat), n + 1 = 0`

## 消息
- error，位置 5:12：Tactic `rfl` failed: The left-hand side
  n + 1
is not definitionally equal to the right-hand side
  0

case true
n : Nat
⊢ n + 1 = 0
- error，位置 6:13：omega could not prove the goal:
a possible counterexample may satisfy the constraints
  a ≥ 0
where
 a := ↑n
