---
name: pstack-setup-pstack
description: "配置技能模型：为 pstack 的不同角色挑选可用模型并记录偏好。"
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

# 设置 pstack

写入 pstack 的模型设置，每个角色一个模型：

- **Cursor：** `~/.cursor/rules/pstack-models.mdc`，一条始终生效的规则。
- **Claude Code：** `~/.claude/rules/pstack-models.md`。Claude Code 会把 `~/.claude/rules/` 下的每个文件加载进每个新会话。
- **其他所有外壳**（Codex、Pi、OpenCode 等）：`~/.agents/pstack-models.md`。这些外壳不会自行加载它，所以 pstack 技能在选择模型时会读取这个文件。

下文说的“设置文件”指你所处外壳对应的文件。在 Claude Code 中，如果该文件不存在，改读 `~/.agents/pstack-models.md`，旧版本的技能把设置写在那里。

## Cursor 之外的模型值

pstack 的默认值是 Cursor slug，例如 `claude-opus-5-5-high-fast`。一个 slug 把模型家族、版本、推理档位和速度打包进一个名字。其他外壳用自己的方式命名模型。所以在 Cursor 之外，要把每个真实值写成你的子代理工具接受的形式。用以下规则映射本技能点名的每个 slug，包括第 5 步的默认值：

- 保留家族和档位。把 slug 变成你的工具能运行的、同家族最接近的模型。它的 effort 记号放进工具的 effort 设置。工具设定不了的部分就去掉，例如 `-fast`。
- 如果你的工具把模型和档位分成两个字段，就写成 `<model> <effort>`。在 Claude Code 中，`Agent` 工具的 `model` 接受家族别名（`opus`、`sonnet`、`haiku`、`fable`），`effort` 接受档位，并且拒绝 Cursor slug。因此 `claude-opus-5-5-xhigh-fast` 是 `opus xhigh`，`claude-opus-5-5-high-fast` 是 `opus high`，`claude-fable-5-2-high` 是 `fable high`。
- 如果你的工具没有 effort 设置，就只写模型。第 3 步的预算会保持原样。
- 家族是你的工具跑不了的 slug，例如 Claude Code 里的 `gemini-*` slug，变成 `inherit-parent`。

档位是最后一个记号，所以第 3 步的预算会按写出的形式移动它。下面某一步说“slug”时，把它读作你的工具形式的值。只有把两个值都映射之后，才把某个值与默认值作比较。关于 `-fast` slug 和 Gemini 档位的规则只适用于 Cursor slug。

## 步骤

### 1. 检测可用模型

枚举本次会话中可以传给子代理的模型 slug（Cursor 的 `Task`、Claude Code 的 `Agent`、OpenCode 的 `task`、Codex 的 `spawn_agent`）。这是可靠的来源。如果你的外壳还有列出用户模型的命令，为了完整起见优先用它（例如 `opencode models` 或 `pi --list-models`）。如果一个都检测不到，请用户粘贴他们有权使用的 slug。绝不要写入你没有确认可用的真实 slug。别名 `inherit-parent` 和 `auto` 始终有效，即使它们不是检测出来的 slug。在 Cursor 之外，检测到的值是你的子代理工具接受的模型，各自配上它在 `xhigh` 及以下接受的每个档位。在 Claude Code 中，这些就是 `Agent` 工具 schema 的 `model` 和 `effort` 值。

### 2. 加载当前状态

默认的角色到模型映射就是下面第 5 步展示的规则形状。如果设置文件已存在，读取它，把其中的 `# budget` 行和各角色值视为当前选择；否则从这些默认值开始。角色不在第 5 步里的行，例如 `hardest tasks`、`architect runners`、`reflect tooling` 或 `why investigators`，来自已退役的角色。删掉它。

较旧的默认值在小组席位里先放了另一个 Gemini 模型，后来是 `gemini-4-neon-high`。所以在任何设置文件中，小组角色（`arena runners`、`arena cross-judge pool`、`interrogate reviewers`）里的 `gemini-4-neon-high` 条目，或 `gemini-4-neon-*` 之外的 `gemini-4-*` 条目，都是旧默认值。每一个都改成 `gemini-4-neon-xhigh`。其他档位的 Gemini 4 Neon 条目是用户的选择，保留不动。告诉用户你替换了哪些条目。

没有 `# defaults: 3` 行的设置文件来自较旧的设置流程。那套流程为每个角色都写了一行，所以其中一些值是旧默认值，不是用户的选择。在第 3 步之前，替换这些值：

- `arena cross-judge pool` 列表恰好包含一个 `claude-fable-*` 条目、一个 `claude-opus-*` 条目和一个 `gemini-*` 条目（顺序不限）时，改为该角色在第 5 步的列表。Fable 和 Opus 是同一家厂商，所以 Fable 条目只能在 Opus 条目也能评审的场合评审。
- `# budget: unlimited` 行改成 `large`，因为没有角色运行在 `xhigh` 之上。
- 如果设置文件也没有 `# defaults: 2` 行，那么旧 slug 是指匹配 `grok-*` 的条目。`feature, refactoring`、`bug-fix`、`perf-issue`、`hillclimb` 或 `swarm workers` 中的旧 slug 改为该角色在第 5 步的默认值。在小组角色（`arena runners`、`arena cross-judge pool`、`interrogate reviewers`）中，恰好包含一个 `claude-opus-*` 条目和一个旧 slug 的列表（顺序不限）改为该角色在第 5 步的列表。任何其他列表里，每个旧 slug 都改成 `claude-opus-5-5-high-fast`。

其他所有值都是用户的选择，保留不动，包括任何其他角色里的旧 slug，以及每个 `inherit-parent` 或 `auto` 值。告诉用户你替换了哪些值。

在 Cursor 之外，设置文件里可能仍有你的工具跑不了的 Cursor slug。完成上面的替换后，按“Cursor 之外的模型值”一节映射每一个。告诉用户你映射了哪些值。

### 3. 预算、映射与确认

**（a）询问预算。** 优先使用结构化提问工具（Cursor 的 `AskQuestion`、Claude Code 的 `AskUserQuestion`、OpenCode 的 `question`），而不是自由文本。给出以下三个选项，使用这些确切的标签文字；规则里记录了当前预算时，同时说出当前预算。没有规则时，说明 `large` 与技能默认值一致。

- `large — xhigh 推理`
- `medium — high 推理`
- `small — medium 推理`

**（b）应用预算。** 从技能默认值构建工作表；重新运行时，保留用户按家族、列表或别名（`inherit-parent`、`auto`）改动过的任何角色。家族由 **arena** 技能的 Phase A 定义，所以 Fable 自成一家族。每个角色有一个目标档位，即它的默认档位按预算移动后的结果。`large` 保持不变，`medium` 下调一档，`small` 下调两档，阶梯为 `xhigh` > `high` > `medium` > `low`。任何角色都不高于 `xhigh`，已在阶梯底部的目标保持不动。大多数默认值在 `xhigh`，每个预算标签都写明了它们会落在哪里。把角色里每个真实 slug（包括小组条目）的 effort 记号设成该角色的目标档位。effort 记号是最后一个记号，或者在末尾 `fast` 之前的那个记号。如果结果不是检测到的 slug，就用同家族中档位不高于目标、尽可能高的检测到的 slug，否则把该角色标记为需要选择。`inherit-parent` 和 `auto` 不变。因此 `medium` 把 `claude-opus-5-5-xhigh-fast` 变成 `claude-opus-5-5-high-fast`，把 `claude-opus-5-5-high-fast` 变成 `claude-opus-5-5-medium-fast`；`small` 把它们变成 `claude-opus-5-5-medium-fast` 和 `claude-opus-5-5-low-fast`。Opus 5.5 始终使用它的 `-fast` slug，所以每个 Opus 5.5 值都以 `-fast` 结尾。Fable 5.2 和 Gemini 没有 fast slug，绝不要写。Gemini 4 Neon 的 slug 从 `low` 到 `xhigh`，没有 `max` 或 `fast` slug，所以它的席位运行在它最高的 slug `gemini-4-neon-xhigh`。小组角色里的 Gemini 4 Neon 条目采用自己的目标档位，即 `xhigh` 按预算移动后的结果：`large` 保持 `gemini-4-neon-xhigh`，`medium` 写出 `gemini-4-neon-high`，`small` 写出 `gemini-4-neon-medium`。

**（c）展示角色并确认。** 展示每个角色及其模型，把不在检测集合里的真实 slug 标记为需要选择。同时列出第 2 步删掉的每一行。询问是原样接受还是修改特定角色，选项提供 `xhigh` 及以下的检测到的模型，外加 `inherit-parent` 和 `auto`（两者含义相同：该角色在父对话的模型上运行，Auto 用户因此能保持 Auto）。优先使用结构化提问工具，而不是自由文本。对于小组角色（`arena runners`、`interrogate reviewers`），值是一个列表，每个条目运行一个子代理，别名条目也算，所以列表长度决定数量。`arena cross-judge pool` 也是列表，但 Arena 只运行一名裁判。它只尝试与父模型不同厂商的值，按列表顺序进行，所以请按偏好排序。Fable 和其他 Claude 模型属于同一家厂商。`inherit-parent` 或 `auto` 值永远不会担任裁判。`swarm workers` 是每个 worker 的默认模型，除非竞速或对比按分支指定了另一个模型。

### 4. 校验

写入的每个真实 slug 都必须在检测集合里，且档位不高于 `xhigh`。`inherit-parent` 和 `auto` 总是通过。如果选中的真实 slug 不可用，停下来重新询问。在 Cursor 之外，当你的子代理工具接受其模型和档位，且档位不高于 `xhigh` 时，真实值就通过。Cursor slug 只有你的工具接受它才通过。

### 5. 写入规则

写入设置文件：包含 `# defaults: 3` 行、写明所选标签及该标签对应档位的 `# budget` 行，以及每个角色一行，角色标签与 poteto-mode 使用的相同。在 Cursor 中，附上下面带 `alwaysApply: true` 的 frontmatter。在其他外壳中，写设置文件时不带 frontmatter（从第一行 `#` 开始）。覆盖整个文件，让重跑保持幂等。形状如下：

```
---
description: pstack 按角色的模型选择（覆盖技能默认值）
alwaysApply: true
---
# pstack 模型配置。每个角色一行。删除某一行即回退到技能默认值。
# 把值设为 `inherit-parent` 或 `auto`：该角色在父对话的模型上运行（省略子代理的 `model`，改为派生通用子代理）。小组列表中的别名条目仍计入扇出数量。
# defaults: 3
# budget: large (xhigh)
feature, refactoring: claude-opus-5-5-xhigh-fast
bug-fix: claude-opus-5-5-xhigh-fast
perf-issue: claude-opus-5-5-xhigh-fast
hillclimb: claude-opus-5-5-xhigh-fast
judgment and prose: claude-opus-5-5-xhigh-fast
arena runners: claude-fable-5-2-high, claude-opus-5-5-high-fast, gemini-4-neon-xhigh
arena cross-judge pool: claude-opus-5-5-high-fast, gemini-4-neon-xhigh
swarm workers: claude-opus-5-5-high-fast
interrogate reviewers: claude-fable-5-2-high, claude-opus-5-5-high-fast, gemini-4-neon-xhigh
```

在 Cursor 之外，写入按“Cursor 之外的模型值”映射后的值。在第二条注释行之后加一行注释，让派生子代理的对话知道如何传值。在 Claude Code 中，使用 `large` 预算时，文件如下：

```
# pstack 模型配置。每个角色一行。删除某一行即回退到技能默认值。
# 把值设为 `inherit-parent` 或 `auto`：该角色在父对话的模型上运行（省略子代理的 `model`，改为派生通用子代理）。小组列表中的别名条目仍计入扇出数量。
# 值 `<model> <effort>`（例如 `opus high`）就是子代理工具的模型与档位。每次派生都传这两个值。
# defaults: 3
# budget: large (xhigh)
feature, refactoring: opus xhigh
bug-fix: opus xhigh
perf-issue: opus xhigh
hillclimb: opus xhigh
judgment and prose: opus xhigh
arena runners: fable high, opus high, inherit-parent
arena cross-judge pool: opus high, inherit-parent
swarm workers: opus high
interrogate reviewers: fable high, opus high, inherit-parent
```

### 6. 确认

告诉用户写入了哪个文件。在 Cursor 和 Claude Code 中，它对新会话生效。在其他外壳中，pstack 技能在选择模型时会读取 `~/.agents/pstack-models.md`。重新运行本技能会更新它。

### 7. 提供验证技能（可选）

检查项目是否有办法驱动真实应用来取证（`verify-*` 技能，或已有的驱动外壳）。如果没有，提供一次：“想要一个项目本地的验证技能吗？这样代理可以像用户那样驱动应用，并证明改动有效。我可以用 /create-verification-skill 生成一个。”用户同意时，调用 `/create-verification-skill`（在 pstack 安装的任何位置解析：工作区、用户或插件）。不同意就继续，不要推销。

### 8. 提供形式化验证技能（可选）

检查项目是否已有形式化验证技能（一种针对代码运行模型检查器、证明或其他验证器的项目技能）。如果没有，提供一次：“想要一个形式化验证技能吗？这样代理可以证明代码的关键属性在范围内每种情况下都成立，而不只是测试覆盖到的那些情况。我可以用 /create-formal-verification-skill 生成一个。”用户同意时，调用 `/create-formal-verification-skill`（在 pstack 安装的任何位置解析：工作区、用户或插件）。不同意就继续，不要推销。
