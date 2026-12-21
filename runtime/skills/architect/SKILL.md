---
name: pstack-architect
description: "先把设计画清：写跨函数边界的代码前，先定调用方式、类型和模块形状。"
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

- [arena（并行候选比拼）](../arena/SKILL.md)：同一任务并行生成多个候选，再选一个基础版本嫁接亮点。

---

# 架构设计

在写代码之前，先梳理这次改动触及的每一个系统，然后为它勾画两种不同的形态（类型、签名、模块边界），并选出满足以下条件的那一种：每一份状态只有一个归属者，每项任务只有一种做法，调用方需要了解的东西最少。如果变通做法反复出现，就重新设计，而不是继续打补丁。

对于大型或有争议的设计，不要独自勾画，改用 **arena** 技能。
