---
name: pstack-how
description: "代码如何工作：逐步讲清一个子系统、调用流程或代码归属。"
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

# 如何运作

探索代码库，回答「X 是怎么工作的」这类问题。

如果范围有歧义，先说明你的理解再开始探索。用户可以随时纠正方向。

## 1. 解释

派生一个只读的通用子代理，让它在一次探索中同时完成探索和解释：在 Cursor 中用 `Task`，带 `subagent_type: generalPurpose` 和 `readonly: true`；在 Claude Code 中用 `Agent`（`subagent_type: general-purpose`）；在 OpenCode 中用 `task`（`subagent_type: general`）；在 Codex 中用 `spawn_agent`。如果你的外壳没有子代理工具（例如未装扩展的 Pi），就自己完成探索和写作。把用户的问题和下面这段简报交给它：

> 你正在为一位资深工程师撰写架构说明。探索代码库并写出解释，让一位不熟悉该领域的资深工程师读完后能带走扎实的心智模型。他们应当足够理解这套架构，从而有信心开始在其上工作。你对代码库只有只读权限。

## 2. 呈现

呈现子代理的输出。为提高清晰度或补充对话中的背景，可以做轻微编辑。不要大幅改写。
