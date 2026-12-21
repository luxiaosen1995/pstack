---
name: pstack-typescript-best-practices
description: "TypeScript 实践：读或改 TypeScript 时，把类型系统纪律落到具体写法。"
user-invocable: true
disable-model-invocation: true
---
## DSH 运行约定

你正在 DeepSeek Harness 中执行 pstack 运行时副本。原文的任务与规则不变，只把外壳差异按下面处理：

- `Task`、`subagent_type`、`run_in_background` 对应 DSH 的 `subagent` / `subagent_fork`；模型选择只使用 DSH 当前可用的模型，不传 Cursor 的模型 slug。没有对应能力时沿用父模型并说明。
- `AskQuestion` 对应 `ask_user_question`；待办清单对应 Timeline 工具（若可用），否则用普通计划记录。
- Cursor 专属的配置路径、云代理、`cursor-team-kit`、Custom Mode 不在 DSH 中假定存在。Grok/Tailscale、TLC/Lean 等外部工具也只能在实际可用时使用；缺失时按正文的退化说明并如实告诉用户。
- **技能联动是正常调用**：正文点名另一个 pstack 技能或写 `/技能名` 时，必须用读取工具完整打开对应的运行时 `SKILL.md`（包括下面列出的直接联动技能，以及原文相对链接指向的运行时副本），再按它的指示执行；不要调用 `skill` 工具尝试加载 pstack 技能，它们只对用户的显式调用开放。只读取正文明确要求或任务确实需要的联动技能，不要主动加载未点名的技能，也不要一次读完整个技能图。
- 读取联动技能时继续使用它文件里的运行时副本；副本中的相对资源和下一层依赖链接同样有效。

### 直接联动技能

- 本技能没有声明直接联动技能。不要主动加载其它 pstack 技能。

---

# TypeScript 最佳实践

先应用 **type-system-discipline** 原则技能。

| 规则 | 摘要 |
|------|---------|
| 可辨识联合 | 用一个 `kind` 字面量判别字段来建模各变体，使不可能的状态无法被表示。不要用可选字段拼成的袋子。 |
| 品牌类型 | 用 `& { readonly __brand: "X" }` 给原始类型打上品牌，使它们不会被混用。只在边界处校验一次。品牌必须来自会做验证的类型守卫（`input is AgentId`），绝不能来自 `as`。 |
| 构造式建模 | 把类型设计成非法值根本无法构造。非空用 `[T, ...T[]]`，偶数长度用 `[T, T][]`，范围用 `start` 加 `duration`。这不是运行时守卫，也不是对细化类型的奢望。 |
| 最简单的全类型 | 只要对 `T[]` 的每个操作都保持全函数，就保留 `T[]`。只有当宽松类型迫使你使用 `!`、类型断言或“不应发生”的抛出时，才加强为 `NonEmpty<T>`。 |
| `unknown` 优于 `any` | 外部数据是 `unknown`。 |
| schema 先于守卫 | 在手工编写逐属性的类型守卫之前，先使用仓库的运行时 schema 库，并从 schema 推断类型，例如 `z.infer`。 |
| 不用 `as` 断言 | 每个 `as` 都是等待发生的运行时崩溃。只在验证之后才断言。 |
| 收窄层级 | 判别字段 `switch` > `in` 运算符 > `typeof`/`instanceof` > 用户定义类型守卫 > `as`。 |
| 类型守卫 | 必须真正验证其声明。说谎的守卫比 `as` 更糟，因为 bug 藏在一个声称安全的名称后面。命名为 `isX` 或 `hasX`。 |
| 穷尽性 | 在 default 分支内联 `const _exhaustive: never = x;`，这样新增变体时编译器会报错。 |
| `satisfies` 优于 `as` | 验证值而不拓宽字面量类型。 |
| 边界校验 | 在数据进入的边界处解析成具名领域类型。`Record<string, unknown>`（无论怎么写）都止步于那次解析。内部信任类型。见 **boundary-discipline** 原则技能。 |
| 从 schema 推导类型 | 在声明新 interface 之前，先用 `Pick`/`Omit`/`Parameters`/`ReturnType`/`Awaited`/`typeof`。 |
| 对象参数 | 传对象而不是位置参数，让参数顺序自说明。热路径上跳过（逐帧渲染、分词器、解析器）。 |
| 真实测试 | 能运行的就不要 mock。优先使用框架的真实测试原语并配合泄漏／可释放检查，并在运行中的构建里验证 UI。只 mock 你在本地无法运行的东西。 |
| 结构化遥测 | 优先使用结构化日志诊断，带上足够的上下文，能从一个 id 开始排查。交付代码里不用 `console.log`。 |

示例：`references/patterns.md`。
