---
name: pstack-interrogate
description: "对抗式挑错：让不同模型审 diff，只保留经运行证实的问题。"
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

- [in-your-own-words（用你的话说目标）](../in-your-own-words/SKILL.md)：动手前让智能体先复述它理解的目标和问题。
- [arena（并行候选比拼）](../arena/SKILL.md)：同一任务并行生成多个候选，再选一个基础版本嫁接亮点。

---

# 质询

对抗者试图攻破一项改动或一个设计。只有被一次运行证实的问题才算数。报告发现的问题。不要动手修复。

## 界定

范围由用户指定；否则取当前分支相对其与基线分支的合并基的 diff，并包含工作树中的改动。根据用户的消息、提交记录和 PR 描述，用 **in-your-own-words** 技能陈述意图。意图不明确时询问用户。

## 扇出

运行 **arena** 技能的阶段 A 第 3、4 步和阶段 B，并做四处改动。读取 `interrogate reviewers` 这一行，代替 `arena runners`。把范围内未提交的改动复制到每个工作树。将每位对抗者作为通用子代理派生（Cursor 中用 `generalPurpose`）。用范围、意图和下面这段简报代替 arena 的任务与理由，交给每位对抗者：

> 攻破这项改动。每个发现都要用针对真实代码的一次运行来证实，例如失败的测试、复现脚本，或显示错误行为的命令输出。对于设计或方案，运行原型或探测当前代码树。把复现材料留在自己的工作树里。报告每个发现时，给出标题、确切命令、命令实际打印的输出，以及意图所要求的输出。没有实际运行过的内容一律不写，包括风格、命名、结构问题，以及需要等未来改动才会显现的风险。没有发现也是有效结果。

## 验证

按 arena 的阶段 F，逐一重新运行命令来验证每个发现。当输出显示了该故障，且该故障违背意图时，保留这个发现。其余的丢弃。合并同一根因的发现。

跳过 arena 的阶段 C、D 和 E。各位对抗者发现的是不同的故障，因此结论保留所有经验证的发现，而不是只取某一位对抗者的清单。

## 输出

- **意图**：重述后的意图。
- **发现**：对每个经验证的发现，给出命令、其输出、它如何违背意图，以及发现它的对抗者。如果没有任何发现留下，就写「没有经证实的发现」。
- **已丢弃**：对每位对抗者，写出被丢弃的发现数量及原因。
