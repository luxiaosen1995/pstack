# 用原则名称引导智能体

pstack 以独立技能的形式提供 24 条原则。`/poteto-mode` 在每个多步骤任务开始时阅读它们的索引，应用任务触发的原则，并在回复中点名每条被应用的原则，以及它改变了哪个决定。

你不调用原则。你用它们的名字来引导。每个名字都指向智能体已经读过的一条完整规则，所以一个短语比一整段说明能更精确地改变工作方向。

## 实践中的引导

假设智能体正要在一组已有适配器上再钉一个新适配器：

```text
用 subtract before you add 原则：先删掉过时的适配器，再设计剩下的部分。
```

假设它因为构建通过就宣称成功：

```text
应用 prove it works 原则：运行真实的导入流程，给我看写入的记录。
```

假设两次并行尝试即将写入同一个分支：

```text
用 separate before serializing shared state：给每次尝试各自的工作树，不要用锁。
```

每个短语都能生效，是因为它背后的规则很具体。智能体仍然必须在回复中说明这条规则改变了哪个决定。只引用原则而不对应任何决定，说明智能体只是说出了规则的名字而没有应用它。

## 24 条原则简述

核心原则决定要构建多少，以及何时重新思考设计：

- [Laziness Protocol](../../skills/principle-laziness-protocol/SKILL.md) 偏向删除，以及解决问题的最小改动。
- [Foundational Thinking](../../skills/principle-foundational-thinking/SKILL.md) 在编写逻辑之前先选择核心数据结构。
- [Redesign from First Principles](../../skills/principle-redesign-from-first-principles/SKILL.md) 把新需求整合进来，就像它从第一天起就存在一样。
- [Attack the Premise](../../skills/principle-attack-the-premise/SKILL.md) 写下两个或更多失败修复共享的前提，并在下一次修复之前直接检验它。
- [Subtract Before You Add](../../skills/principle-subtract-before-you-add/SKILL.md) 在加东西之前先移除累赘。
- [Minimize Reader Load](../../skills/principle-minimize-reader-load/SKILL.md) 压缩读者必须在脑中记住的层次和隐藏状态。
- [Outcome-Oriented Execution](../../skills/principle-outcome-oriented-execution/SKILL.md) 让重写收敛到目标设计，而不是保留一次性的兼容状态。
- [Experience First](../../skills/principle-experience-first/SKILL.md) 选择用户的最终结果，而不是实现上的便利。
- [Exhaust the Design Space](../../skills/principle-exhaust-the-design-space/SKILL.md) 在没有先例时构建两到三个相互竞争的原型。
- [Build the Lever](../../skills/principle-build-the-lever/SKILL.md) 构建能完成或证明这项工作的脚本，让评审者可以重跑它。当智能体反复手工做同一件事时，让它写出自己希望拥有的工具或技能。如果某个步骤可以由脚本每次都同样地完成，就用脚本，把智能体留给需要判断的地方。

架构原则决定状态、校验和兼容性放在哪里：

- [Model the Domain](../../skills/principle-model-the-domain/SKILL.md) 把重复的规则编码进一个结构，而不是散落的条件判断。
- [Boundary Discipline](../../skills/principle-boundary-discipline/SKILL.md) 在边界处校验，信任内部类型。
- [Type System Discipline](../../skills/principle-type-system-discipline/SKILL.md) 让非法状态无法表示。
- [Make Operations Idempotent](../../skills/principle-make-operations-idempotent/SKILL.md) 让重试收敛到同一个终态。
- [Migrate Callers Then Delete Legacy APIs](../../skills/principle-migrate-callers-then-delete-legacy-apis/SKILL.md) 在同一波里完成迁移和删除。
- [Separate Before Serializing Shared State](../../skills/principle-separate-before-serializing-shared-state/SKILL.md) 在添加协调机制之前先消除共享。

验证原则定义什么算作证明：

- [Prove It Works](../../skills/principle-prove-it-works/SKILL.md) 验证真实产物，而不是代理指标。
- [Fix Root Causes](../../skills/principle-fix-root-causes/SKILL.md) 在改代码之前先复现并追踪到根因。
- [Sequence Work into Verifiable Units](../../skills/principle-sequence-verifiable-units/SKILL.md) 让每个小单元都以一次检查收尾，再开始下一个。
- [Test Behavior, Not Implementation](../../skills/principle-test-behavior-not-implementation/SKILL.md) 断言代码使用者能观察到的行为，让测试在该行为被破坏时失败，并在内部实现变化时依然通过。
- [Explain the Number](../../skills/principle-explain-the-number/SKILL.md) 在任何人信任或报告一个实测数字之前，先说明是什么限制了它，并排除它测量了别的东西的可能。[`/benchmark-checklist`](../../skills/benchmark-checklist/SKILL.md) 把它变成七个用真实运行来回答的问题。

委派原则让并行工作保持理智：

- [Guard the Context Window](../../skills/principle-guard-the-context-window/SKILL.md) 把大批量阅读路由给子代理，并把发现留在主对话中。
- [Never Block on the Human](../../skills/principle-never-block-on-the-human/SKILL.md) 对可逆的工作继续推进，并呈现结果。

还有一条元原则：

- [Encode Lessons in Structure](../../skills/principle-encode-lessons-in-structure/SKILL.md) 把你重复说过两遍的建议变成 lint、检查或脚本。[`/correct`](../../skills/correct/SKILL.md) 把它应用到整个仓库，示例见[把它变成你自己的](./09-make-it-yours.md#用-correct-修复环境)。

不要死记这份清单。现在先略读一遍，等以后你抓到智能体做了这里某个名字本可阻止的事情时，再回来看。词汇就是这样固定下来的。

下一页：[把它变成你自己的](./09-make-it-yours.md)。
