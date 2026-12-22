# WithSorry.main

审计发现：2 条未证明路径。

文件：`WithSorry.lean` · 模块：`WithSorry` · Lean：`v4.34.1`
引理：绘制 2 条，共 2 条 · 证明块：绘制 3 块，共 3 块。

## 疑点路径
1. 未证明的缺口（sorry），位于 WithSorry.main（12:4）：WithSorry.main
2. 未证明的缺口（sorry），位于 WithSorry.bad_helper（5:2）：WithSorry.main -> WithSorry.bad_helper

## 公理
- `sorryAx`（未证明的缺口（sorry））

## 目标
- **root**（clean，assigned，proof）
  `b : Bool`
  `n : Nat`
  `⊢ n + 1 > 0`
  策略：`cases b with`
- **root.0（当为真时）**（restsOn，assigned，proof）
  `n : Nat`
  `⊢ n + 1 > 0`
  策略：`exact bad_helper n`
- **root.1（当为假时）**（sorry，assigned，sorry）
  `n : Nat`
  `⊢ n + 1 > 0`
  策略：`sorry`

## 引理
- `WithSorry.main`（theorem，WithSorry:7）
  `∀ (b : Bool) (n : Nat), n + 1 > 0`
- `WithSorry.bad_helper`（theorem，WithSorry:4） — Unfinished helper lemma.
  `∀ (n : Nat), n + 1 > 0`

## 消息
- warning，位置 7:8：declaration uses `sorry`
