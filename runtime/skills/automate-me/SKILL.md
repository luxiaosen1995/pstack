---
name: pstack-automate-me
description: "定制我的模式：从真实工作记录里提炼你的做事方式，起草专属模式技能。"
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
- [unslop（去掉 AI 腔）](../unslop/SKILL.md)：清理文字里的 AI 套话、填充语和格式破绽。

---

# 自动化我的工作方式

这是一条引导式流程，把用户的工作习惯变成智能体会遵循的技能。产出是一个为用户量身定制的 `-mode` 技能（例如 `jay-mode`、`priya-mode`）。

本技能编排另外三者：一次内联的历史挖掘（见步骤 1）、你的外壳自带的技能编写技能（authoring），以及 **unslop** 技能（文风纪律）。它负责安排先后顺序，不替代它们。

技能编写技能是 Cursor 内置的 `create-skill`，或 Anthropic 的 `skill-creator`。如果两者都没有，就遵循 agentskills.io 上的 Agent Skills 格式。下文的 “`create-skill`” 指你实际采用的上述任一种。

## 流程

### 0. 检查是否已有技能

在你的外壳的技能目录中递归查找与用户 handle 匹配的 `*-mode/SKILL.md`。项目级：`.cursor/skills/`（Cursor）、`.claude/skills/`（Claude Code）、`.pi/skills/`（Pi）或 `.agents/skills/`（Codex、OpenCode 等）。用户级：`~/.cursor/skills/`、`~/.claude/skills/`、`~/.pi/agent/skills/`、`~/.codex/skills/`、`~/.config/opencode/skills/` 或 `~/.agents/skills/`。模式技能可以放在个人分类目录（`<skills>/<handle>/`）里，不一定只在顶层。如果找到了，除非用户已经说了 “update my skill” 或类似的话，否则用结构化提问工具确认意图（Cursor 中为 `AskQuestion`，Claude Code 中为 `AskUserQuestion`，OpenCode 中为 `question`）：

- 更新现有技能（重复运行时的默认选项）
- 从头开始（少见；动手前先问清原因）

更新模式会改变后续流程的做法：
- 步骤 1 只挖掘该技能上次编辑之后的历史（`git log -1 --format=%cI <path>`）。
- 步骤 2 询问有什么变化或缺失，而不是问从零要捕捉什么。
- 步骤 4 就地编辑现有文件。保留用户没有否定的章节；有新的证据时修订对应章节；只为真正的新规则新增章节。

### 1. 挖掘用户的历史

在并行分派之前，先定位当前工作区的对话记录。只使用该工作区对应的目录，不要在所有项目的目录上做 glob 匹配：那会跨越工作区边界，读到无关项目的私密对话。这些记录所在的位置取决于你的外壳：

- **Cursor：** 系统提示词会给出工作区在 `~/.cursor/projects/` 下的 `agent-transcripts/` 目录。
- **Claude Code：** `~/.claude/projects/<slug>/*.jsonl`，其中 `<slug>` 是工作区路径把所有非字母数字字符都替换成 "-" 后的结果。
- **Pi：** `~/.pi/agent/sessions/--<slug>--/*.jsonl`，其中 `<slug>` 是工作区路径去掉开头的斜杠、再把每个 "/" 替换成 "-" 后的结果。
- **Codex：** `~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl`。只保留第一行中 `payload.cwd` 等于工作区路径的文件。
- **其他外壳：** 该外壳为这个工作区使用的会话目录。

在该范围内审视最近的智能体对话，寻找反复出现的模式。按历史的时间切片并行运行多个子代理（例如最近 2–4 周，切成 3 片，让每片都有足够的材料）。每个子代理的推理级别按 **poteto-mode** 技能中 Subagents 一节的说明来选。每个负责切片的挖掘子代理读取父代理提供的工作区限定路径下的对话记录，寻找下列信号，并返回一份简短的结构化清单，列出它看到的模式及证据位置。默认值得寻找的信号：

- 回复偏好（长度、语气、格式、要求“讲得简单点”之类的纠正）
- 委派习惯（子代理、模型、专门化工作流、并行度）
- 验证姿态（什么算“完成”，单元测试还是实际复现，审查者）
- 代码与文风纪律（风格、引用的原则、lint／格式化工具）
- 流程惯例（worktree、提交、PR、审查／合并工具）
- 元偏好（在任务中途修技能、主动提出新技能）

在把某个信号提升为结论之前，先跨切片交叉核对。在 2 个及以上切片中出现的模式可信度高。孤立的信号较弱，通常会被丢弃。

### 2. 直接询问用户

挖掘会漏掉尚未出现的意图。用结构化提问工具（结构化多选：Cursor 中为 `AskQuestion`，Claude Code 中为 `AskUserQuestion`，OpenCode 中为 `question`）来提问，而不是让用户从头打字输入。如果你的外壳没有这类工具，就在对话里给出带编号的选项来问。

形式：一到两个问题，每个问题 4–6 个选项；类别型问题用多选（Cursor 中为 `allow_multiple: true`）。先问宽泛的问题（“哪些方面最重要？”），再针对选中的方面用具体的选项追问。结构化轮次结束后，再用一个自由文本的聊天问题兜住选项没覆盖到的情况。

不要一口气抛出 20 个问题。

### 3. 聚类发现

把汇总后的信号分组到各章节。常见的分组如下（只采用适用的）：

- **回复风格**：长度、语气、格式。
- **自主性**：多少事情可以不问就做，MCP 工具的使用。
- **先理解**：在界定或调查一项改动时该动用哪些技能。
- **子代理**：默认用法、并行度、模型与任务的匹配、专门化工作流。
- **文风／代码纪律**：原则、lint 工具、风格指南。
- **审查与验证**：复现姿态、验证技能、实机测试工具。
- **流程**：git worktree、提交、PR、审查／合并工具。
- **技能**：编写技能的习惯、先修技能、主动提出新技能。

**poteto-mode** 技能展示了这种形态，可以读它来把握颗粒度，但不要照抄它的内容。用户的规则并不等同于 poteto-mode 的规则。

### 4. 起草技能

用你的技能编写技能（`create-skill`）来编写这个技能。放置位置：

- 路径：保留现有模式技能所在的分类。对于新模式，如果仓库已经为该 handle 设立了个人分类目录，就用 `<skills>/<handle>/<handle>-mode/SKILL.md`；否则默认使用项目里的 `<skills>/<handle>-mode/SKILL.md`，或者如果用户更想要个人技能，就放到用户级技能目录。`<skills>` 是步骤 0 中你的外壳的技能目录。
- Handle：用户的名字（first name）或选定的标识符。
- Frontmatter 的 `description`：以用户的名字 + `/<handle>-mode` + “按他的风格工作”为触发条件，而不是“写代码”“审查 PR”这类通用关键词。
- Frontmatter 格式：遵循 `create-skill` 的 YAML 规则。`description` 保持为单个 YAML 标量。当标点或换行需要时，给它加引号，或使用 `description: >-` 加缩进的续行。
- Frontmatter 的 `disable-model-invocation: true` 默认保留。只有用户明确希望自己的模式在每一轮都生效时才取消。

### 5. 反复打磨文案

对每一行都应用 **unslop** 技能和 `create-skill` 的写作指南。

把草稿拿给用户看并收集反馈。预期要反复多轮。该删就狠删。模式技能不是操作手册。

### 6. 落地

在基于 main 的 worktree 里工作。提交并开一个 PR。不要直接推送到 main。

## 护栏

- **不要过拟合到单次对话。** 只出现一次、又在另一次被否定的偏好是噪声。要多次出现之后再把它写成规则。
- **不要耍聪明。** 重述其他技能的内容、生造比喻、为智能体读者写“诗意”的文字，都是有成本无收益的事。保持可操作。
- **引用，而不是内联。** 用户依赖的其他技能应当以路径引用出现，而不是粘贴摘录；用户在其他地方维护的原则文档也是如此。
- **保持章节精简。** 只有当用户在某方面有具体的、非默认的规则时才新增章节。“清晰沟通”不算一个章节；“短段落。比较选项时用表格。只有条目真正并列时才用项目符号。”就算。
- **命名约定保持通用。** 祈使句中用“用户”或“人类”，不要用作者的名字。
- **不要强求对称。** 如果用户没有值得写下来的流程规则，就整个跳过“流程”章节。

## 评估

`-mode` 技能是主观产出。`create-skill` 那种测试／迭代式基准循环在这里没有用。和用户凭感觉核对一下：读起来像他本人吗？有没有漏掉什么？然后交付。

只有当技能的触发准确率在实践中确实成为问题时，才运行描述优化循环。

## 何时不要使用

- 用户想要的是任务型技能（而不是工作习惯）：只用 `create-skill`，不需要挖掘历史。
- 用户想记录一个狭窄的工作流（例如“我如何写提交信息”）。那是普通技能，不是模式技能。
