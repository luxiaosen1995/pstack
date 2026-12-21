---
name: pstack-principle-type-system-discipline
description: "类型系统纪律：让非法状态无法表达，给语义值打品牌类型，在边界解析数据。"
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

- [typescript-best-practices（TypeScript 实践）](../typescript-best-practices/SKILL.md)：读或改 TypeScript 时，把类型系统纪律落到具体写法。

---

# 类型系统纪律

让编译器拒绝不可能的状态、不匹配的原语和未处理的变体。

- **为语义原语打上品牌标记。** 如果两个参数共用同一个原语类型但含义不同，就给各自一个独立的类型。在创建时校验一次。
- **外部数据在解析之前都是无类型的。** JSON、RPC 负载、CLI 参数、配置、环境变量和数据库行，都要在边界处经过一个返回有类型模型的解析函数。
- **从权威 schema 派生类型。** 当某个 schema 文件定义了一种形态，就从它派生类型，而不是手写一个平行的类型。

TypeScript 语法方面，参见 **typescript-best-practices** 技能。
