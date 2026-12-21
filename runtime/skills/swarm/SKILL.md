---
name: pstack-swarm
description: "并行切分工作：把不同切片交给多个工作者，最后汇总成一份报告。"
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
