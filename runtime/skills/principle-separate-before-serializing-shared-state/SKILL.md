---
name: pstack-principle-separate-before-serializing-shared-state
description: "先分离共享状态：先消除共享；只有当单一共享写入者是现实不变量时才串行化。"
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

# 先分离，再谈串行化共享状态

当并发参与者可能写入同一个文件、分支、键或对象时，先问：他们是真的需要同一个共享对象，还是在发布彼此独立的事实。默认给每个参与者各自独立的文件、键、分支或状态目录，只在读取状态的地方合并。两个工作进程各自往同一个 `state.json` 里写自己的字段，仍然是共享修改。

只有当同一个共享写入目标是真正的不变量时，才在结构上串行化访问（锁文件、单一写入者、串行阶段、compare-and-swap）。指令不是并发控制，而“我们需要一把锁”本身就是首先该核查的坏味道。
