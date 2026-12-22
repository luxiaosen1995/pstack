---
name: pstack-poteto-help
description: "使用向导：不确定从哪开始？先说清你要做什么，再挑一个能直接用的提示词。"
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

# Poteto 帮助

回答用户关于 pstack 的问题，递给用户一段可以直接发送的提示词，并链接答案来源的文件。对于求助类问题，不要直接开始干活。用户问的是怎么做，而一次 pstack 运行会花掉真实的 token，所以把提示词交给用户自己发送。

“用 pstack 修掉这个 bug”这类要求干活的消息不是求助问题。阅读 [`poteto-mode`](../poteto-mode/SKILL.md)，按它完成工作，并顺带提一次：把它设为自定义模式（Custom Mode）就能一直保持开启。

本文件把问题映射到掌握答案的技能和指南页面。细节以那些文件为准。引用前先读你路由到的文件；当它与本映射冲突时，以它为准。这里的链接指向已安装的插件，用户可能打不开，所以给用户文件的公开副本：`https://github.com/cursor/plugins/blob/main/pstack/` 加上该文件的路径。

## 弄清楚用户需要什么

从消息和对话里推断需求。用户点明了场景（例如“哪个技能能评审 PR？”），就直接跳到对应小节。如果需求仍不明确，问一个多项选择题，给出以下选项，然后只回答用户选中的小节：

- 完成初始设置
- 用 `/poteto-mode` 开始任务
- 为某种情况挑选技能
- 修复跑偏的运行
- 定制我的 pstack

检查会改变答案的状态，并且只在它确实影响答案时提及：

- 没有 pstack 设置文件（Cursor 是 `~/.cursor/rules/pstack-models.mdc`，Claude Code 是 `~/.claude/rules/pstack-models.md`，其他外壳是 `~/.agents/pstack-models.md`），说明该用户还没运行过 `/setup-pstack`，所以每个角色都用默认模型。
- 项目里没有 `verify-*` 技能或其他应用驱动外壳，说明代理没有脚本化的方式驱动应用。当问题涉及证明改动有效时，提一下 `/create-verification-skill`。
- 项目里没有形式化验证技能，说明没有属性被检查到测试覆盖之外的程度。当问题涉及竞态、不变量或其他测试很少碰到的情况时，提一下 `/create-formal-verification-skill`。如果已有这类技能，而它覆盖的代码在该技能记录为最后同步的提交之后又有改动，那么当问题涉及那些代码时，提一下 `/maintain-formal-verification-skill`。

当模型规则缺失且这件事有影响时，询问用户是否现在就要为每个角色挑选模型和推理预算。有影响的情况：用户是新手、问题关于设置或成本，或答案取决于运行哪些模型。每个对话最多问一次。如果需求也不明确，两个问题一起问。给出两个选择：

- 现在：把 `/setup-pstack` 交给用户去输入，同时回答用户的问题。
- 稍后：回答用户的问题，并加一句：在运行 `/setup-pstack` 之前，每个角色都沿用其默认模型。

## 完成初始设置

1. 在对话里用 `/add-plugin pstack` 安装，或从侧边栏的 Customize 安装。在 Cursor 之外，运行 `npx skills add backnotprop/pstack` 并挑选技能。
2. 运行 [`/setup-pstack`](../setup-pstack/SKILL.md)。它会询问推理预算，为每个角色映射模型，并写入一条规则。该规则对新对话生效。然后它会分别为项目提供一次机会：生成验证技能和形式化验证技能，除非项目已经有其中之一。
3. 用 `/poteto-mode`、一个目标和一个能通过或失败的检查，开始一个真实任务。

安装本身什么都不会改变，直到用户调用某个技能。只有 `/setup-pstack` 能从用户的话里自动加载。[README](../../README.md) 和[指南第 1 页](../../docs/guide/01-setup.md) 有详细说明。可以主动提出按 [`references/prompting.md`](references/prompting.md) 帮用户一起措辞第一条提示词。

如果用户担心成本，就说明 token 花在哪里、怎样少花。pstack 会把额外的 token 花在子代理和评审小组上。重新运行 `/setup-pstack`，挑选更小的预算或更便宜的模型。设为 `auto` 或 `inherit-parent` 的角色在对话所用的模型上运行；当对话跑在 Auto 或更便宜的模型上时，这样能省 token。小组列表越短，跑的子代理越少，每个条目一个。把 `/poteto-mode` 留给需要严谨性的工作。

pstack 为 Cursor 打造，也能装进 Claude Code：先 `/plugin marketplace add cursor/plugins`，再 `/plugin install pstack@cursor-plugins`。在那里，每个命令都带 `pstack:` 前缀，例如 `/pstack:poteto-mode`。[Claude Code 适配器](../../docs/harness/claude-code.md) 映射了 Cursor 的名字；需要 Cursor 专属功能的步骤（例如 Bugbot 或 Automations）会被跳过，并附一行说明。

本镜像的技能也能通过 `npx skills add backnotprop/pstack` 在其他外壳（Claude Code、Codex、Pi、OpenCode 等）中使用。[`poteto-mode`](../poteto-mode/SKILL.md) 的外壳（Harness）一节把 Cursor 的子代理、提问、对话记录和设置路径映射到各外壳自己的方式。Custom Modes 和 `/loop` 是 Cursor 的功能。

## 用 `/poteto-mode` 开始任务

`/poteto-mode` 把任务匹配到一份操作手册，把手册的步骤复制进待办列表，并按步骤需要运行其他技能。好的提示词会写明目标以及如何判断已经做完。不要在里面列技能清单，因为手写的顺序容易漏掉或打乱操作手册会保留的步骤。帮用户措辞之前先读 [`references/prompting.md`](references/prompting.md)。[指南第 2 页](../../docs/guide/02-poteto-mode.md) 有示例。

`/poteto-mode` 是否持续生效，取决于用户如何启动它：

- 在 `/poteto-mode` 上按 Enter 会把技能附加到这一条消息。随着对话推进，它会淡出。
- 在 Mac 上按 Option+Enter、Windows 上按 Alt+Enter，或在技能条目里选 Use as Mode，会把它设为自定义模式（Custom Mode）。它每一轮都留在上下文里，直到用户退出该模式，而且不会进入闲聊轮次。
- Cursor 的文档在 Agents Window 和 CLI 里列出了 Custom Modes。其他环境里，每个新任务都用 `/poteto-mode` 开头。

话题涉及这里时，链接 [Cursor 的技能文档](https://cursor.com/docs/skills)。在对话中途说“新任务”，模式就会重新匹配一份新的操作手册。`/poteto-mode` 已经让它操作手册步骤派生的子代理使用 `poteto-agent`。想让你自己的子代理也有同样的风格，就用 `subagent_type: "poteto-agent"` 派生它。

## 挑选技能

默认答案是 `/poteto-mode`，它会在步骤需要时运行大多数其他技能。当用户想要比操作手册给的更多或更少时，直接点名某个技能。推荐之前先读那个技能，并给出一个示例提示词。

| 用户想要 | 技能 |
|---|---|
| 以 poteto 的代理风格完成需要严谨性的任务 | [`/poteto-mode`](../poteto-mode/SKILL.md) |
| 在开始前让代理用自己的话重述它理解的目标和问题 | [`/in-your-own-words`](../in-your-own-words/SKILL.md) |
| 发送前把提示词改得更深入而不是更长：顶尖专业人士会补充什么、他们用的原始材料和方法，以及外部核查。它只返回改写后的提示词，不执行任务 | [`/sharpen`](../sharpen/SKILL.md) |
| 学会所构建事物的专家词汇（包括从邻近领域借来的词），每个引用来源都经过核实，并用这些词改写用户的描述 | [`/reframe`](../reframe/SKILL.md) |
| 了解代码现在如何工作，或新代码应该放在哪里 | [`/how`](../how/SKILL.md) |
| 了解代码为什么长成这样，或某个数字从何而来 | [`/why`](../why/SKILL.md) |
| 把一项改动或子系统讲得平实易懂，让自己真正理解它 | [`/teach`](../teach/SKILL.md) |
| 从自己的聊天历史、实时状态和共享记录重建近期在某个主题上的工作上下文 | [`/recall`](../recall/SKILL.md) |
| 用平实的语言和小的图示回顾本次对话自用户上一条消息以来的变化，列出每一项等待用户处理的事项，且仅凭回复就能做出决定 | [`/ketchup`](../ketchup/SKILL.md) |
| 像 `/ketchup` 那样回顾，但用一段带字幕的幻灯片短视频，把等待决定的事项作为文字排在下方 | [`/ketchup-video`](../ketchup-video/SKILL.md) |
| 在改动发布前找出它可能在别处破坏什么（超出 diff 本身），并证明让改动安全的关键事实 | [`/blast-radius`](../blast-radius/SKILL.md) |
| 在写代码之前勾画类型、签名和模块结构，并在实现过程中持续参与 | [`/architect`](../architect/SKILL.md) |
| 以同一任务并行生成 N 个候选，选出一个基础版本，再把落选者中最强的部分嫁接进去 | [`/arena`](../arena/SKILL.md) |
| 扇出 N 个并行工作者，收齐产出，返回一份报告；适用于并行覆盖、竞速、连续考验和探索 | [`/swarm`](../swarm/SKILL.md) |
| 让对抗者尝试攻破一项改动或设计，只留下经运行证实的问题 | [`/interrogate`](../interrogate/SKILL.md) |
| 用户明确要求 TDD、失败测试或回归测试，或 bug 有显而易见且成本很低的本地测试目标时使用 | [`/tdd`](../tdd/SKILL.md) |
| 对 `.ts` 或 `.tsx` 工作应用 TypeScript 规则 | [`/typescript-best-practices`](../typescript-best-practices/SKILL.md) |
| 启动 Comment Sicko，修复被采纳的发现，并为被声明为约束的注释提供编码方案 | [`/no-comments`](../no-comments/SKILL.md) |
| 去除任何写作中的 AI 腔 | [`/unslop`](../unslop/SKILL.md) |
| 按标准撰写文档、RFC、README、PR 描述或提交信息 | [`/technical-writing`](../technical-writing/SKILL.md) |
| 用大白话重述上一条消息，不用行话 | [`/bro`](../bro/SKILL.md) |
| 生成一个项目本地的验证技能，让它像用户一样驱动应用，证明 UI/CLI/服务行为 | [`/create-verification-skill`](../create-verification-skill/SKILL.md) |
| 定期做一轮检查，让验证技能和功能地图保持如实：每个功能一个并行读源码的子代理，一个实时会话驱动所有功能，最多一个由已证实修正组成的 PR | [`/maintain-verification-skill`](../maintain-verification-skill/SKILL.md) |
| 生成一个项目本地技能，用最合适的验证工具、不限语言，对代码中出错代价最高、测试覆盖最少的部位做形式化验证 | [`/create-formal-verification-skill`](../create-formal-verification-skill/SKILL.md) |
| 在代码变化后把项目的形式化验证重新对齐到代码：找出触及被验证代码的提交，更新模型、验证框架或性质，重新运行，并说明每个失败是验证发生了漂移还是代码有 bug | [`/maintain-formal-verification-skill`](../maintain-formal-verification-skill/SKILL.md) |
| 用 TLC 检查 TLA+ 模型或用 Lean 4 证明并绘制为 Mermaid；对 TLA+ 报告最短缺陷路径，对 Lean 4 报告平实语言的引理图、证明树、缺口、失败步骤、原生代码与自定义公理 | [`/statechart`](../statechart/SKILL.md) |
| 在报告或依据一次性能测量行动前，先审查这次测量（限制因素、调优、极限、报错、可重复性、相关性，以及工作是否真的发生） | [`/benchmark-checklist`](../benchmark-checklist/SKILL.md) |
| 没有更贴切的操作手册时，设计一套可审计的操作手册：大型迁移、有雄心的多部分改动，或人类离开后要回头审阅的工作；按任务规模调整严谨程度，运行假设循环并记录决策 | [`/figure-it-out`](../figure-it-out/SKILL.md) |
| 为长时间运行或无人值守的工作保留一条可供审阅的决策轨迹：一个 TSV 日志，每个决策一行（做了什么、为什么、证据、结果）；默认只留在本地，审阅者需要靠它信任结果时再提交 | [`/show-me-your-work`](../show-me-your-work/SKILL.md) |
| 为每个角色挑选模型和推理预算 | [`/setup-pstack`](../setup-pstack/SKILL.md) |
| 把自己的偏好或工作习惯变成个人 `-mode` 技能：通过 create-skill 与 unslop 起草或修订，可选地从最近的对话记录提取新证据 | [`/automate-me`](../automate-me/SKILL.md) |
| 从当前对话的转录中挖掘可长期保留的经验，并把每一条落到对某个现有技能的具体修改上 | [`/reflect`](../reflect/SKILL.md) |
| 找出代理在这个仓库里反复犯的错误并让每一种都无法再发生：先试架构，再试类型，然后是报错信息会点明正确修法的 lint，再是测试，文档放到最后 | [`/correct`](../correct/SKILL.md) |
| 审计面向代理的文字，把可强制执行的规则换成代码和检查，其余部分用盲法消融裁剪 | [`/no-prose`](../no-prose/SKILL.md) |
| 构建需要通过 webhook 唤醒 Grok Bot 的自定义 UI（页面、仪表盘、按钮），在用户必须提供 webhook sender key 或需要在 Tailscale 上暴露该 UI 时使用 | [`/make-bot-ui`](../make-bot-ui/SKILL.md) |
| 在 pstack 里找路 | `/poteto-help` |

如果本目录旁边的某个技能目录没有出现在表格里，读它的 frontmatter，按它的 description 路由。`principle-*` 目录在下面的“原则”一节里介绍。

容易混淆的边界：

- `/how` 解释代码做什么。`/why` 解释原因。`/teach` 运行其中之一或两者，并把结果讲得平实易懂。
- `/arena` 给每个 worker 同一份简报，合并最好的部分。`/swarm` 把工作拆成切片或竞速，返回一份报告。
- `/interrogate` 评审 diff。`/blast-radius` 寻找 diff 之外的破坏，并证明让改动安全的那一个事实。
- `/recall` 跨最近的多个对话重建上下文。`/ketchup` 只覆盖本次对话自用户上一条消息以来的内容。恢复某一个具体的对话或分支，用的是“会话接手”操作手册。
- `/figure-it-out` 设计一次严谨的运行。“自主运行”操作手册把单个任务驱动到完成条件。
- `/correct` 从反复出现的代理错误出发，把修复编码进去。`/no-prose` 自顶向下审计现有文档、规则和技能，删除经不起盲法消融的文字。

不在 pstack 里的：

- `/deslop`、`control-cli` 和 `control-ui` 随 `cursor-team-kit` 插件提供。
- `/loop` 和 `/create-skill` 是 Cursor 内置功能。
- pstack 没有 `/orchestrate` 技能。如果斜杠菜单里出现 `/orchestrate`，那是别的插件提供的。

## 操作手册与原则

操作手册是 `/poteto-mode` 内部的步骤清单，不是技能，所以没有斜杠命令。在 `/poteto-mode` 里，描述任务就会选中一份；下面这些说法可以直接点名：

- “照看这个 PR”或“检查 PR 123 的状态”运行“照看 PR（Babysit）”。它把 PR 推进到可合并状态就停下。除非用户要求合并、落地或交付，它不会合并。
- “把这一摞 PR 落地”运行“交付上线（Shipping）”。
- “接手这个分支”运行“会话接手（Session pickup）”。
- “安全暂停”运行“安全暂停（Pause safely）”。
- “对这个队列开启全自动驾驶”运行“全自动驾驶（Autopilot-full）”。“自动驾驶，但不要合并”运行“自动驾驶栈（Autopilot-stack）”。
- “运行评估操作手册”运行“评估（Eval）”。

没有 `/poteto-mode` 时，“照看这个 PR”这样的说法可能改为启动 Cursor 自带的同名技能。[`poteto-mode`](../poteto-mode/SKILL.md) 的“操作手册”一节列出了全部手册。[指南第 6 页](../../docs/guide/06-verify-and-ship.md) 讲解创建、照看和落地 PR。

pstack 没有规划技能。Cursor 的 Plan Mode 可以与之配合。对于跨越多个阶段或多个堆叠 PR 的工作，向 `/poteto-mode` 要一份计划，会运行[多阶段计划操作手册](../poteto-mode/playbooks/multi-phase-plan.md)，它只写计划、不实施。遇到设计问题，先用“原型”操作手册或 `/architect` 在代码里定案。

原则是只有一条规则的技能，`/poteto-mode` 会读取它们并在回复里引用。用户很少直接调用某条原则，而是用它们的名字来引导，例如“应用 prove it works。给我看真实输出。”。输入 `/principle-<name>` 仍然可以按需加载某一条。[指南第 8 页](../../docs/guide/08-principles.md) 列出了它们。

## 修复跑偏的运行

| 症状 | 修复 |
|---|---|
| 模式跑了几轮后不再生效 | 它是用 Enter 启动的。改为设为自定义模式启动，或每个任务都用 `/poteto-mode` 开头。 |
| 一个问题被当成了上一个任务的下一步 | 说“新任务”，或说明这一轮不需要该模式。 |
| 新的模型选择没有生效 | `/setup-pstack` 写出的规则只对新对话生效。开一个新对话。 |
| 运行成本超出预期 | 见“完成初始设置”下面的成本段落。 |
| 技能没有自行加载 | 只有 `/setup-pstack` 能从用户的话里自动加载。其他技能在用户输入它们或 `/poteto-mode` 运行它们时加载，而 `/poteto-mode` 并不会运行每个技能。 |
| 并行代理互相覆盖了对方的改动 | 给每个代理独立的工作树，或把它们作为云代理运行，每个云代理都有自己的机器。 |
| 跑了一整夜有动静却什么都没完成 | `/loop` 需要的是能通过或失败的检查，不是时长。见[指南第 7 页](../../docs/guide/07-overnight.md)。 |
| 回复仅凭构建通过就宣称成功 | 要求给出真实的命令、流程、存储值或性能剖析。这就是“证明它有效”原则。 |

运行跑偏时，[`references/prompting.md`](references/prompting.md) 有一行式的引导语。[指南第 10 页](../../docs/guide/10-recipes-and-pitfalls.md) 有更多陷阱，以及值得照抄的配方。

## 定制我的 pstack

- [`/automate-me`](../automate-me/SKILL.md) 根据用户自己的历史起草个人模式技能，与 `/poteto-mode` 配合使用。
- 会话结束后用 [`/reflect`](../reflect/SKILL.md) 把经验变成由用户批准的技能修改。
- `/poteto-mode 为 <workflow> 写一个技能` 运行编写技能的操作手册。评估操作手册用盲法测试技能改动。
- 修行为不端的技能时，用它自己的 PR，不要塞进出问题的功能工作里。

[指南第 9 页](../../docs/guide/09-make-it-yours.md) 逐一介绍了这些。

## 回复

开头先给答案。最多给一个代码块里的示例提示词；合适时从 [`references/recipes.md`](references/recipes.md) 改编，然后给出该文件的链接。除非用户要完整的地图，否则保持简短。
