---
name: pstack-swarm
description: "并行切分工作：把不同切片交给多个工作者，最后汇总成一份报告。"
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

- 本技能没有声明直接联动技能。不要主动加载其它 pstack 技能。

---

# 并行集群

## 开始

在启动任何东西之前，先打开待办清单，每个阶段一个条目。

1. 界定
2. 扇出
3. 汇总
4. 报告

## 阶段 A：界定

1. 写明完成谓词，以及集群必须交回的产物或报告。
2. 选择形态。按切片分区、让 N 个工作者在相同简报上竞速，或两者混合。对于竞速或混合形态，在派生之前先声明 `first pass`、`rank all` 或 `best-of`。
3. 从 pstack 设置文件的 `swarm workers` 行中选择工作者模型（Cursor 中是 `~/.cursor/rules/pstack-models.mdc`，Claude Code 中是 `~/.claude/rules/pstack-models.md`，其他外壳中是 `~/.agents/pstack-models.md`）。如果文件或该行缺失，就使用 `claude-opus-5-5-high-fast`。值为 `auto` 或 `inherit-parent` 时，省略 `model`，让工作者在父模型上运行。如果你的子代理工具拒绝某个 slug，就改用默认值并说明。如果它连默认值也拒绝，就从错误消息或你所在外壳的模型列表中，选择同一家族里最接近的有效 slug。对于模型竞速，事先写明每个参竞分支的模型。按 **poteto-mode** 技能的「子代理」部分，为每个子代理选择适合该任务的推理等级。
4. 当工作者需要写入时，给每个工作者各自可写的输出。当工作者要验证或度量某些提交时，每份简报都要写明确切的 SHA。度量简报还要写明方法（样本数量、单个样本是什么、顺序）。工作者要把这两者都记录在结果里。

## 阶段 B：扇出

在一条消息中派生全部 N 个工作者，使用 `subagent_type: generalPurpose`、`environment: "cloud"`、`run_in_background: true` 以及第 3 步选出的模型；`auto` 或 `inherit-parent` 时不设模型。只有当工作者需要访问用户电脑上的某些东西时，才使用 `environment: "local"`。

当工作者必须从已推送的非默认分支开始时，传入 `cloud_base_branch`。

**其他外壳。** 这些参数属于 Cursor 的 `Task` 工具，`environment: "cloud"` 会运行 Cursor 云代理。在其他外壳中，使用它的子代理工具：Claude Code 中是 `Agent`（`subagent_type: general-purpose`），OpenCode 中是 `task`（`subagent_type: general`），Codex 中是 `spawn_agent`。那里工作者在本地运行，所以给每个工作者自己的工作树或输出路径。保留简报和模型选择。丢掉你的工具没有的参数。如果你的外壳没有子代理工具（例如未装扩展的 Pi），就自己逐个运行工作者，一次一个。

每份简报都要自成一体。包含目标、范围、确切的切片或竞速分支、如何验证，以及要报告什么。报告使用 `PASS`、`ISSUES` 或 `BLOCKED`，并附证据。能证明缺陷的工作者报告 `ISSUES`，并列出它能证明的每一个问题，而不只是第一个。

如果有工作者掉线，就按 N-1 继续，并记下这一点。

## 阶段 C：汇总

阅读最终结果。丢弃没有记录其简报所要求的 SHA 和方法的结果，并重新派生该工作者一次。第二次仍未提供，就记录一个缺口。缺口不算通过。对于覆盖型任务，每个必需的切片都需要有结果。对于竞速型任务，套用事先声明的选择规则：first pass、rank all 或 best-of。不要粘贴工作者的原始输出转储。

## 阶段 D：报告

返回一份汇总后的对话内报告，包含结果表格、每个问题的一行说明、缺口或掉线情况，以及竞速时所用的规则。
