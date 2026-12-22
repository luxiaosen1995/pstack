---
name: pstack-statechart
description: "看懂状态机与证明：检查 TLA+ 模型或 Lean 4 证明，用最短路径标出违规与缺口。"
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

# 状态图

用操作者的语言，画出 TLA+ 系统如何在状态之间流转，或 Lean 4 证明如何成立。

## 运行

`scripts/statechart` 使用 Node 22.18 至 22.x、Node 23.6 或更高版本、Bun 1.1.5 或更高版本，或 Deno 2.0 或更高版本运行 `scripts/statechart.ts`。在原生 Windows 上，使用 Node 22.18 至 22.x 或 Node 23.6 或更高版本运行 `node --disable-warning=ExperimentalWarning <skill dir>/scripts/statechart.ts`。第一个位置参数选择 TLA+ 或 Lean 4 模式。两种模式下 `--out DIR` 都必须是新目录或空目录。

### TLA+ 模型

在仓库之外的临时目录中工作，编写 TLA+ 规约及其配置，然后运行：

```sh
<skill dir>/scripts/statechart SPEC.tla [--config FILE] [--view FILE] [--out DIR]
```

首次运行 TLA+ 时会用 mise 安装 TLC 和 Java，并且需要网络访问。`--tactics` 仅适用于 `.lean` 文件，对 `.tla` 输入会以退出码 2 退出。

### Lean 4 证明

对固定到 Lean `v4.34.1` 的 `.lean` 文件运行，或对没有 `lean-toolchain` 的独立 `.lean` 文件运行：

```sh
<skill dir>/scripts/statechart FILE.lean THEOREM [--view FILE] [--tactics] [--out DIR]
```

- `THEOREM` 接受完整声明名，或 `FILE.lean` 中唯一的以点分隔的后缀。不安全的声明和非定理定义会以退出码 2 退出。
- 把 `--out` 指向仓库之外的临时目录，使图表不进入你的检出目录。未指定 `--out` 时，输出写到 `FILE.lean` 旁边的 `<short-theorem>-proof`。
- `--view FILE` 把平实语言的视图模块应用到 `lemmas.mmd` 和 `proof.mmd`。
- `--tactics` 在 `proof.mmd` 的节点框内显示原始 Lean tactic 行。
- `--config` 仅适用于 TLA+ 规约，对 `.lean` 输入会以退出码 2 退出。
- 工具链查找先检查 `LEAN_SYSROOT`，然后从包根目录检查 `PATH` 上的 `lean` 和 `lake`，再检查 `mise` 中为 `v4.34.1` 锁定的 `http:lean` 安装。每个解析到的二进制文件都必须报告 `v4.34.1`。任何其他版本锁定或版本号都会以退出码 2 退出。
- 该命令在 Lake 包上运行时，会就地调用 `lake setup-file`。`lake setup-file` 会写入被 git 忽略的 `.lake/` 目录，并在包中没有 `lake-manifest.json` 时可能创建它。请先把 Lake 包复制到临时目录，以免 `.lake/` 留在你的检出目录中。

## TLA+ 工作流程

### 编写规约

- 把操作者认可的每条规则写成一个 `INVARIANT`。一条规则可以检查界面、结果、存储值或消息。规则需要什么变量就添加什么变量，绝不要为了让它成立而弱化规则。
- 把 `Next` 写成动作的析取，例如 `YouPressPlay \/ YouPressStop`。否则 TLC 会把每个步骤都命名为 `Next`。
- 没有任何向外步骤的状态会违反 `NoDeadlock`，即使它是合法的终止状态。如果某个 `INVARIANT` 或 `PROPERTY` 已经使用了 `NoDeadlock`，规则名就用 `CHECK_DEADLOCK`。在 `Next` 中添加一个无操作的终止状态动作，例如 `Done == phase \in {"paid", "failed"} /\ UNCHANGED vars`，并在 `step()` 中为它设置标签。

### 选择 TLA+ 图表

把操作者的状态标签、箭头标签、阶段、颜色和标题放进一个 `--view FILE` 模块。它导出的 `state(vars)` 决定图表的形态：

- 字符串绘制扁平图表：`export const state = (v) => (v.paid ? "Paid" : "Paying");`
- 数组绘制父状态：`export const state = (v) => v.main.split(".");`
- 对象为每个键绘制一个并行区域：`export const state = (v) => ({ Playback: v.playback, Volume: v.volume });`

用操作者看得见或关心的内容来标注状态，例如 “Paying” 或 “Lease held, write pending”，不要使用变量名。在 `vars` 中，TLA+ 序列是以 1 为起始键的对象，因此 `v.pc[1]` 就是 `pc[1]`。集合是数组。

导出 `step(action, from, to)`，根据 TLC 动作名以及步骤前后的 `vars` 来标注箭头。写下操作者看到发生了什么，例如 “you press play” 或 “the connect fails”，不要写代码或 TLA+ 动作名。当两个动作产生相同的图表转换时，给它们相同的标签，让它们共用一条箭头。

当某个步骤需要条件时，用操作者的语言把条件追加在方括号中，例如 `you press play [while the file loads]`。在区域图中，不要为其他区域写方括号。命令会自动添加其他区域的条件，例如 `[when Offline]`，而自定义的方括号会覆盖它们。当某个未标注的取值决定目标状态时，在标签中写明结果，例如 “the roster read fails”。

视图还可以导出三个可选属性：

- `group(vars)` 返回阶段名。当一个图表状态对应的模型状态属于不同分组时，该图表状态不显示颜色。
- `colors` 把每个分组名映射到 `blue`、`orange`、`purple`、`yellow`、`teal`、`tan` 或 `pink`。
- `title` 设置图表标题。

让 `state()`、`group()` 和 `step()` 只依赖各自的参数。命令对每个模型状态最多调用一次 `state()` 和 `group()`，对每个步骤最多调用一次 `step()`，并在图表和 `report.md` 中复用这些返回值。

图表会省略始终停留在同一个状态标签内部的步骤。当操作者必须看到这类步骤时，请拆分该状态标签。

目标是不超过 20 条箭头。先粗化 `state()` 的标签。合并行为相近的取值，并舍弃操作者不需要的细节，例如返回值不改变任何东西的进行中调用。保留每个缺陷路径上的状态和每个标记。绝不要把 `breaks` 状态变成 `mayBreak`，也不要合并违反不同规则的状态。如果图表仍然过于繁杂，对不需要的步骤让 `step()` 返回 `null`，例如全局重置或重复箭头。隐藏步骤时，遵循四条规则：

- 保持每个图表状态都能通过箭头从某个起始状态到达。
- 对模型中能够执行步骤的每个图表状态，至少保留一条向外箭头。
- 一条箭头背后的步骤要么全部隐藏，要么一个都不隐藏，以免收窄它的条件。
- 在交付说明中列出隐藏的步骤。

### 阅读 TLA+ 报告

- 当某个状态背后的所有模型状态都违反规则时，该状态得到 `breaks`；只有其中一部分违反时，得到 `mayBreak`。图例按标记列出被违反的规则，并把多条规则合并到同一个标记上，因此要在交付说明中写明哪个状态违反哪条规则。在区域图中，当包含某个状态的每一种区域状态组合都可能违反规则时，该状态得到一个标记。当某个组合可能违反规则、而其中没有任何状态带标记时，该组合中的每个状态都会得到标记。
- TLC 会继续探索已经违反规则的状态之后的部分，因此图表会包含缺陷之后的状态，而无界模型可能永远运行下去。请把常量设小，或添加 `CONSTRAINT`。
- 使用 `VIEW` 或 `SYMMETRY` 时，TLC 会把等价状态合并为一个代表。箭头可能指向该代表，而不是该步骤实际到达的状态；出现这种情况时，`report.md` 会注明。
- TLC 会检查越过 `CONSTRAINT` 或 `ACTION_CONSTRAINT` 的状态上的规则，但不会探索这些状态，也不会检查它们是否死锁。只有当一条最短缺陷路径终止于某个越过约束的状态时，图表才会画出该状态，`report.md` 会给出这条路径。TLC 还会检查被 `ACTION_CONSTRAINT` 排除的步骤之后的规则，即使另一条路径也能到达下一个状态。只有当一条最短缺陷路径以某个被排除的步骤结束时，图表才会画出该步骤。
- 命令按配置文件原样以单个工作进程（worker）运行 TLC。当某条规则被违反时，它会去掉该规则并重新运行 TLC，直到没有规则被违反为止。第一次出现违反规则之后的重新运行会在 100,000 个不同状态处停止。如果某次重新运行达到该上限或因错误而停止，`report.md` 会把跳过的规则列在 `未检查的规则` 下，图表也不会给它们加标记。这些规则可能成立，也可能被违反。要检查这些规则，请从配置中移除已被违反的规则，或缩小模型。由于该上限模块会改变 TLC 的变量顺序，`PROPERTY` 的重新运行可能返回不同的反例。
- `tlc.out` 保存按配置原样运行 TLC 的输出。当图表省略某条被违反规则的缺陷路径时，`tlc-RULE.out` 保存发现该违规的那次运行的输出。当 Java 以 `-XX:+UseParallelGC` 运行且 TLC 重复输出其第一条警告时，由于 TLC 会从 `-tool` 输出中省略重复内容，`tlc.out` 只记录该警告一次。

## Lean 4 工作流程

每次运行会对 `FILE.lean` 精化（elaborate）一次，并向 `--out` 最多写入四个文件：

- `lemmas.mmd` 绘制定理依赖图 `flowchart TD`，最多 60 个节点。每条引理先显示其文档字符串（docstring）摘要（在单词或子句边界处截断），摘要位于短名称上方；图例注明 `箭头表示使用关系`。实线边只跨过编译器辅助项。虚线 `经定义` 边跨过用户定义、不透明定义（opaque）或归纳类型（inductive）。粗边标出最短的未证明路径。
- 当定理含有 tactic 步骤时，`proof.mmd` 绘制证明树 `flowchart TD`，最多 40 个块。节点框省略类型与绑定器（binder）的前置部分，并去掉嵌套分支中重复的父级前缀，例如 `mp.`。它们会把 Lean 的标准 case 标签 `mp`、`mpr`、`inl`、`inr`、`zero`、`succ`、`nil`、`cons`、`true` 和 `false` 译成平实易懂的语言。未指定 `--tactics` 时，节点框省略原始 tactic 脚本，只显示待证命题、新的局部假设、调用的引理以及结果：`已证明`、`未证明的缺口（sorry）`、`失败的步骤`、`未关闭的目标`或`依赖未证明的缺口`。
- `report.md` 列出审计结论、最短未证明路径、完整公理列表、未截断的假设、目标、每个块的 tactic 脚本、引理陈述，以及限定在目标定理范围内的 Lean 诊断信息。
- `facts.json` 保存来自 `scripts/lean/Extract.lean` 的 `format: 1` JSON。

### 编写 Lean 4 视图

把平实语言的标题、命题摘要、分组名和分支描述放进 `--view FILE` 模块：

- `title` 是字符串或 `{ lemmas?: string, proof?: string }`。
- `lemma(info)` 返回平实语言的字符串、`{ label, group?, hide? }`、用于隐藏无问题的辅助引理的 `null`，或 `undefined`。
- `group(info)` 返回用于替换原始模块名的平实语言子图标题、`null` 或 `undefined`。
- `branch(info)` 为证明树节点返回平实语言的字符串或 `{ label, detail? }`。`info` 带有 `"root"` 和 `"root.0"` 这类稳定的 `id` 值，以及 `goal`、`newHyps`、`tactics`、`lemmas`、`status`、`caseTag`、`rawCaseTag`、`depth`、`isRoot`、`isLeaf` 和 `times`。当 `times > 1` 折叠目标不同的分支时，`info.goal` 为 `""`，`info.newHyps` 为空。
- `caseLabel(tag, info)` 为分裂出的分支返回平实语言的边标签，或返回 `undefined`。

编译器强制执行三条健全性规则：

- 视图永远不能隐藏目标定理、任何带 `sorry` 或失败步骤的节点、任何自定义公理、任何原生计算节点，或任何依赖未证明缺口或公理的引理。如果视图试图隐藏其中任何一个，命令会以退出码 2 退出。
- 视图永远不能更改可信类别，也不能把未证明的分支变成绿色。状态类别、红色或琥珀色图形、粗边和可信徽章始终来自 Lean 事实。
- 当视图隐藏一个无问题的辅助引理时，编译器会跨过它桥接传递依赖边，保留所有公理以使 `checkAxioms` 仍与 `Lean.collectAxioms` 一致，并把隐藏的数量记录在图表图例和 `report.md` 中。

### 退出码与可信边界

- 退出码 `0` 表示证明已闭合，且最多只使用 `propext`、`Classical.choice` 和 `Quot.sound`。
- 退出码 `1` 表示存在审计发现：`sorry`、目标定理中的失败步骤、未闭合的目标、未经检查的原生代码（例如 `native_decide` 或 `Lean.ofReduceBool`），或自定义公理。
- 退出码 `2` 表示参数无效、`--view` 导出有误或违反健全性规则、不支持的 Lean 版本锁定、带 `module` 头的文件、定理缺失或有歧义，或 `checkAxioms` 或 `checkTree` 不变式失败。
- 退出码 `130` 或 `143` 表示 `SIGINT` 或 `SIGTERM` 终止了运行，杀死了工作进程组，并且没有写入任何内容。

tactic 提取会精化包代码，因此 Lean 图表用于解释证明，不能替代独立的构建或公理验证关卡。

## 展示图表

以 `mermaid` 代码块展示：对于 TLA+，展示 `chart.mmd`；对于 Lean 4，先展示 `lemmas.mmd`，并把 `proof.mmd` 作为可选的深入查看内容。

对于 TLA+，图表预算为 TLC 按配置原样统计的 500 个状态。超过 500 个状态时，命令只绘制缺陷路径，并且在没有规则被违反时不写出 `chart.mmd`。它仍会检查每条规则，`report.md` 会给出状态计数和每条缺陷路径。要绘制完整图，请缩小模型。

当操作者要求图片，或图表太大难以作为文本阅读时，按 `references/render.md` 用 Pele 渲染图表。除非操作者要求，否则不要使用其他渲染器。

## 交付

向操作者提供每张图表、它的 Mermaid 文本，以及把文件重新生成到新的 `--out` 文件夹的命令。

- 对于 TLA+，为每个缺陷添加一行，写明规则、操作者针对该规则的句子，以及 `report.md` 中编号的路径。说明模型省略了什么，以及 `--view` 隐藏了哪些步骤。
- 对于 Lean 4，先给出用平实语言表述的引理图 `lemmas.mmd`，并把 `proof.mmd` 作为可选的深入查看内容。列出每条未证明路径和 `report.md` 中的退出判定，并注明被 `--view` 隐藏的辅助引理。

当 TLA+ 模型描述代码时，把每条缺陷路径作为测试或实际复现，对真实代码逐步重放，每个动作一步。如果缺陷没有发生，在证明模型无误之前，都把模型当作有误。
