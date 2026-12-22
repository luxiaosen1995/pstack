---
name: pstack-principle-type-system-discipline
description: "类型系统纪律：让非法状态无法表达，给语义值打品牌类型，在边界解析数据。"
user-invocable: true
disable-model-invocation: true
---


## DSH 运行约定

你正在 DeepSeek Harness 中执行 pstack 运行时副本。原文的任务目标与规则保留，外壳差异按下面处理；只能调用当前会话真实暴露的工具。

- pstack 委派：原文的 `Task` 与 `subagent_type` 用原生工具 `pstack_subagent`。把完整任务写进 `prompt`，角色用 `role`（general、poteto-agent、comment-sicko），需要名字时用 `name`。没有 `subagent_type`、`run_in_background`、`readonly`、`isolation` 或 `resume` 字段；角色是职责，不自动加载技能，只读审阅不能靠字段假装沙箱隔离。原生 `subagent`/`subagent_fork` 仍可用，但 pstack 角色走前者。
- 子代理异步启动，完成会通知。用原生 `list_agents`、`send_message` 管理与续派；停止用 `pstack_interrupt`，它只发出停止请求，不证明已完成。不要把代理当作 shell job 去轮询。
- 模型路由：用 `pstack_models` 读取实时 provider、模型 id、可调 `reasoning_effort`；不要把 Cursor 的模型 slug 传给 DSH，也不要猜。需要给 pstack 角色持久路由时用 `pstack_roles` 的 list/set/reset，它写的是当前 DSH_HOME 的角色配置；调用方显式路由优先，否则用角色配置，再没有就继承父会话。
- `AskQuestion`/`AskUserQuestion` 对应 `ask_user_question`；只有能对话的父代理能问真人，子代理把问题写进结果。待办用当前会话真正提供的 todo/Timeline 工具，否则用普通计划；不要假设存在未暴露的工具。
- 文件与网络用当前会话实际提供的 `read/write/edit/glob/grep`、shell、`web_fetch` 等，不假设 Cursor 专属工具存在。

### 技能联动

- 原文点名另一个 pstack 技能或写 `/技能名` 时，用读取工具完整打开对应的运行时 `SKILL.md`，包括下面列出的直接联动技能和原文相对链接指向的副本，再按它的指示执行。不要调用原生 `skill` 工具加载 pstack；它们只对用户显式调用开放。只读取任务确实需要或被点名的联动技能，不主动加载未点名技能，也不一次读完整个技能图。
- 读取联动技能后继续使用其文件中的运行时副本与相对资源；下一层联动同样按需读取。

### 能力边界

- Cursor 的配置路径、云代理、Bugbot、Automations、`cursor-team-kit`、Custom Mode、`update_state`、`SendToUser` 等没有通用等价物：使用技能写的本地退化；真实调用成功才算完成，跳过项明确告诉用户，绝不假报。
- 目录中红色的外部工具提醒（TLC/Lean、Grok、Tailscale、图像/视频生成等）仍是真实前提；插件不安装或伪造它们。缺失时按正文退化并如实说明。

### 直接联动技能

- [typescript-best-practices（TypeScript 实践）](../typescript-best-practices/SKILL.md)：读或改 TypeScript 时，把类型系统纪律落到具体写法。

---

# 类型系统纪律

让编译器拒绝不可能的状态、不匹配的原语和未处理的变体。

- **为语义原语打上品牌标记。** 如果两个参数共用同一个原语类型但含义不同，就给各自一个独立的类型。在创建时校验一次。
- **外部数据在解析之前都是无类型的。** JSON、RPC 负载、CLI 参数、配置、环境变量和数据库行，都要在边界处经过一个返回有类型模型的解析函数。
- **从权威 schema 派生类型。** 当某个 schema 文件定义了一种形态，就从它派生类型，而不是手写一个平行的类型。

TypeScript 语法方面，参见 **typescript-best-practices** 技能。
