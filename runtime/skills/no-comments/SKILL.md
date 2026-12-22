---
name: pstack-no-comments
description: "清理多余注释：评审前清掉注释，派发评审代理并落实经证实的问题。"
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

- [poteto-mode（Poteto 模式）](../poteto-mode/SKILL.md)：非琐碎任务的默认工作方式：规划、委派、验证一把抓。
- [architect（先把设计画清）](../architect/SKILL.md)：写跨函数边界的代码前，先定调用方式、类型和模块形状。
- [principle-fix-root-causes（修根因）](../principle-fix-root-causes/SKILL.md)：把症状追到系统第一次出错的地方，在那里修复。
- [principle-redesign-from-first-principles（从第一性原理重设）](../principle-redesign-from-first-principles/SKILL.md)：把新需求当成第一天就存在的基础前提，重新设计而非硬加。

---

# 注释审查

启动 Comment Sicko。对被采纳的发现采取行动。

以 Comment Sicko 的新鲜视角为准。

## 范围

使用调用方给出的文件或 diff。否则使用当前相对基础分支的 diff，默认基础分支是 `main`，并包含工作树中的改动。

## 步骤

1. 使用 `Task` 启动子代理，并带上 `subagent_type: "comment-sicko"`。传入范围。按照 **poteto-mode** 技能中“子代理”一节的说明，根据任务为每个子代理选择推理强度。不要重述它的规则。如果你的外壳没有把 comment-sicko 注册为子代理（除装有 pstack 插件的 Cursor 之外的任何外壳），就改为启动一个通用子代理：Claude Code 中用 `Agent`（`subagent_type: general-purpose`），OpenCode 中用 `task`（`subagent_type: general`），Codex 中用 `spawn_agent`。它的提示词就是 [`references/comment-sicko.md`](references/comment-sicko.md) 的原文，然后再加上范围。如果你的外壳没有子代理工具，比如没有装扩展的 Pi，那就在全新的一轮中自己按这份提示词对范围运行一遍。
2. 检查它的报告和 diff。拒绝以下情况：修改应用代码、越出范围、删除受例外保护的注释、错误陈述 `MUST KILL` 的理由，以及把被有意保留的代码当作有问题的标记。针对“我们自己代码中的意外行为”的改形标记（reshape flag）仍然有效。不要恢复那些注释。一条保留（keep）只有在有证据表明它涉及我们无法改变的东西时才能成立。涉及正确性或安全性的抑制仍应作为可采取行动的 `MUST KILL` 处理。只有符合确切例外并有范围内证据时才恢复被删除的注释。在接受依据单薄的 `IMPORTANT` 或 `do not remove` 所做的删除或保留之前，追踪它们所指的符号，或对其运行 `/why`。如果一次删除含义不明，不要恢复。如果一条保留被驳倒或仍然含义不明，就删掉它；但涉及外部规则的 `REVIEW` 保留除外，它要留到有人核查那条规则为止。把这个保留作为未决事项报告。回退改动并重跑一份被拒绝的报告，同时点明失败原因。如果你也拒绝了重跑结果，只回退其中被拒绝的发现，把它们作为未决事项报告，然后继续处理已采纳的部分。
3. 通过删除死路径、去掉参数或改用真实 API，直接修复被采纳的简单标记。如果任何修复需要先确定形态，就对已采纳的标记集合及周边代码运行一次 `/architect`。停在草图这一步。由架构技能负责定形，第 4 步负责实现。
4. 在范围内实施最小的根因修复。移除每一个被点名的变通做法。如果根因在范围之外，就落地范围内最小的修复，并把其余部分作为未决事项报告。**principle-fix-root-causes** 和 **principle-redesign-from-first-principles** 技能只用于指导意图。两者都没有授权扩大边界，也没有授权修复边界之外的实例。绝不要额外加装症状防护措施。
5. 约束类注释会写 `do not remove`、`do not change wording` 或 `talk to X before changing`。对于涉及我们无法改变之事的保留，照旧保留。提出范围内开销最小的类型、运行时、测试或 CI lint 方案。等待交互式批准。无人值守和评估场景需要调用方事先批准。如果获批，先落实编码，再删除注释。否则删除注释，把该约束作为未决事项报告，并勾画范围之外的工作。
6. 报告删除数量、恢复的注释、`REVIEW` 保留、重跑情况、架构草图、修复内容、编码提议、已完成的编码、未得到强制执行的约束，以及其他未决工作。
