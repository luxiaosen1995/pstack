---
name: typescript-best-practices
description: TypeScript 最佳实践。在阅读或编辑任何 .ts 或 .tsx 文件时使用。
paths: ["**/*.ts", "**/*.tsx"]
disable-model-invocation: true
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
