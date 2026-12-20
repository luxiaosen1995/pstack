# CustomAxiom.main

审计发现：1 条未证明路径。

文件：`CustomAxiom.lean` · 模块：`CustomAxiom` · Lean：`v4.34.1`
引理：绘制 3 条，共 3 条 · 证明块：绘制 1 块，共 1 块。

## 疑点路径
1. 自定义公理 CustomAxiom.oracle：CustomAxiom.main -> CustomAxiom.helper -> CustomAxiom.oracle

## 公理
- `CustomAxiom.oracle`（自定义公理）

## 目标
- **root**（restsOn，assigned，proof）
  `n : Nat`
  `⊢ n = n`
  策略：`exact helper n`

## 引理
- `CustomAxiom.main`（theorem，CustomAxiom:7）
  `∀ (n : Nat), n = n`
- `CustomAxiom.helper`（theorem，CustomAxiom:5）
  `∀ (n : Nat), n = n`
- `CustomAxiom.oracle`（axiom，CustomAxiom:3）
  `∀ (n : Nat), n = n`
