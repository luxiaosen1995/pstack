---
name: pstack-arena
description: "并行候选比拼：同一任务并行生成多个候选，再选一个基础版本嫁接亮点。"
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

# Arena 竞技场

在启动任何东西之前，先打开一份待办清单，每个阶段一条：框定（Frame）、并行展开（Fan out）、交叉评判（Cross-judge）、选定（Pick）、嫁接（Graft）、验证（Verify）。

## Phase A：框定任务（Frame）

每个候选拿到的是同一份提示词，所以提示词就是契约。

1. 写明每个候选要产出的产物。
2. 推导评分标准（rubric）：针对*这个*任务，成功是什么样子，给出 3–6 条具体、可评分的标准。它是 Phase D 中挑选者的工具。候选只能看到任务。
3. 从 pstack 设置文件的 `arena runners` 行中挑选执行模型（Cursor 中为 `~/.cursor/rules/pstack-models.mdc`，Claude Code 中为 `~/.claude/rules/pstack-models.md`，其他外壳中为 `~/.agents/pstack-models.md`），默认是 `claude-fable-5-2-high`、`claude-opus-5-5-high-fast` 和 `gemini-4-neon-xhigh`。`auto` 或 `inherit-parent` 条目代表父模型，因此省略 `model`，派生一个通用子代理（Cursor 中为 `generalPurpose`）。如果你的子代理工具拒绝某个 slug，就用其错误信息或你的外壳模型列表中同一家族里最接近的有效 slug，或者去掉这个席位，至少保留两个执行者，并说明这一点。家族按前缀划分，最长匹配胜出：去掉开头的 `cursor-` 之后，依次为 `claude-fable-*`、`claude-*` 和 `gemini-*`。其他任何 slug 的家族是第一个连字符之前的文本。需要多个设计方向时就多派生几个；当工作受生成能力约束而不是受判断能力约束时，重复使用同一个模型。每个子代理的推理级别按 **poteto-mode** 技能中 Subagents 一节的说明来选。
4. 给每个候选分配独立的输出位置（尽可能用 git worktree，否则用 `/tmp/arena-<slug>/candidate-<n>/`），遵循 **separate-before-serializing-shared-state** 原则技能。

## Phase B：并行展开（Fan out）

在一条消息里用 `run_in_background: true` 一次性派生全部 N 个子代理，每个子代理都拿到任务、共享背景材料的路径、自己的输出路径，以及这样的要求：产出产物，并附一段简短的理由，写明它考虑过哪些备选方案、否决了什么。

如果某个候选没有产出，就按 N-1 继续，并记下这个掉队的候选。

## Phase C：交叉评判（Cross-judge）

等 Phase B 的所有候选都完成后，从 pstack 设置文件的 `arena cross-judge pool` 行中派生一名只读评判者（Cursor 中为 `~/.cursor/rules/pstack-models.mdc`，Claude Code 中为 `~/.claude/rules/pstack-models.md`，其他外壳中为 `~/.agents/pstack-models.md`），默认是 `claude-opus-5-5-high-fast`、`gemini-4-neon-xhigh`。评判者绝不能来自父模型的供应商；在这项检查中 Fable 算作 Claude，所以使用另一个供应商的第一个条目。`auto` 或 `inherit-parent` 条目代表父模型。如果你不知道父模型是哪个，就用第一个真实 slug，并说明供应商检查没有执行。如果你的子代理工具拒绝某个 slug，就用其错误信息或你的外壳模型列表中同一家族里最接近的有效 slug，再取下一个此类条目，或者跳过评判者，并说明这一点。你在 Phase D 阅读候选时，由评判者按路径标签识别每个候选，就每一条评分标准逐条打分，并推荐一个基础版本。

## Phase D：选定基础版本（Pick a base）

做选择之前，把每个候选从头到尾完整读一遍。对照评分标准逐条给每个候选打分，而不是凭整体感觉，并在 Phase C 跑了交叉评判时与评判结果比较。在基础版本上意见一致，就确认这个选择。意见不一致，说明你们中有一方有偏见，或者标准本身有歧义。先读完双方的理由再做决定。

选出未来的维护者最容易扩展且不会破坏不变量的基础版本。两个版本难分高下时，按照 Laziness Protocol，优先选择边界更清晰或 API 更小的那个。

## Phase E：嫁接（Graft）

把每个落选候选再过一遍，找出值得移植到基础版本里的东西，通常是每个候选一两处，而不是大部分。每一处嫁接都亲手融入，遵循 **redesign-from-first-principles** 原则技能，让结果在一个统一的思维模型下保持自洽。不要机械粘贴。

如果所有候选收敛到同一种形态，那是高度一致。记下这一点，直接交付这个共识形态即可，不需要嫁接。如果它们分歧极大，说明 Phase A 的说明不够充分。重新框定问题并重跑，而不是把分歧折中平均。

## Phase F：验证（Verify）

像对待任何其他输出一样验证综合出来的产物，遵循 **prove-it-works** 原则技能。如果验证发现了一个 arena 没发现的问题，要么是 Phase A 错了（重新框定并重跑），要么是某个候选抓到了它而你漏掉了嫁接（回到 Phase E）。不要掩盖它。

## 产出

一份综合后的产物，并附一份简短的综述说明，写明：基础版本是哪个以及为什么；交叉评判者的结论，或 Phase C 跳过了评判者；每一处嫁接及其来源候选；哪些被否决及原因；有没有收敛或掉队；以及验证结果。
