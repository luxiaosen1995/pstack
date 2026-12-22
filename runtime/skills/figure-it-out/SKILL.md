---
name: pstack-figure-it-out
description: "为难题设计操作手册：现有手册都不合适时，设计一套可审计的多阶段执行方法。"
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
- [show-me-your-work（留下决策轨迹）](../show-me-your-work/SKILL.md)：把关键决定和证据记进可提交的记录，方便别人复查。

---

# 摸清情况，设计流程

当任务匹配不到任何操作手册时，就自己设计一本。在写任何代码之前，交付物就是工作流程本身：一组按任务规模调整严谨程度的阶段，它运行科学方法，并留下一条人类离开后仍可审计的决策轨迹。

## 开始

打开待办清单，第一项是阅读 **poteto-mode** 技能的「原则」部分。然后把下面各阶段加为待办。

## 阶段 A：界定

先落到事实，再作承诺。在你能说清以下内容之前，不要开始运行：

- 以可证伪的谓词给出完成定义（**prove-it-works** 原则技能）。
- 量化后的范围：大致的单元数量和投入，以及摸底过程中暴露的阻塞项。
- 严谨程度，且宁高勿低。单向门和高影响范围的工作要更高；可逆的低风险步骤可以更低。严谨靠的是关卡和产物，不是「更努力一点」。

在投入长时间运行之前，先呈现界定和取舍。可逆的工作可以直接推进（**never-block-on-the-human** 原则技能），但持续数小时的运行值得设一个检查点。

## 阶段 B：设计工作流程

拆解成原子化、可独立合入的单元。按「风险最大的未知项优先」排序。脚手架和验证先于功能（**foundational-thinking** 原则技能）。

- 在工作开始前搭好验证装置，并从改动前状态采集基线，这样检查结果读起来就是「旧值对新值」的对照。
- 对于单向门式的设计决策，运行 **architect** 技能（它会运行 **arena**）。形态已经明确的机械性工作跳过这一步。对已经定下来的设计再跑一次 arena 属于过度工程（**laziness-protocol** 原则技能）。
- 决定哪些工作可以扇出。只在接缝处并行，并给每个工作者自己的工作树或分支（**separate-before-serializing-shared-state** 原则技能）。不要过度扇出。按 **poteto-mode** 技能的「子代理」部分，为每项工作选择子代理的推理等级。
- 把设计好的阶段列表写下来。人类审阅的正是这份列表。

然后执行设计。把设计中的步骤作为具体条目，加到待办清单里阶段 C 与阶段 D 两个条目之间。每个步骤都按阶段 C 的循环纪律运行，并把阶段 D 的日志贯穿其中：每落定一步就写一行，而不是把整条轨迹留到最后一次性补。

## 阶段 C：运行循环

每个单元都是一次实验。陈述假设，做最小的改动，在真实产物上对照谓词进行度量，有进展就保留，没有就回退。遵循 **sequence-verifiable-units** 原则技能：在开始下一个单元之前先验证当前单元，而不是把检查攒到最后一起做。

- 通过检查产物来验证，绝不依赖自我报告。当某件事通过得太容易时，先怀疑观察方法，再怀疑系统。
- 委派出去的工作要配一位裁决者。如果工作者钻了关卡的空子，就重置并加固约定。如果关卡本身有错，就在单独的改动里修复关卡，而不是绕过它。
- 判定结果是 VERIFIED、NOT VERIFIED 或 INCONCLUSIVE。INCONCLUSIVE 不算通过。不要隐瞒负面结果。

## 阶段 D：保留审计轨迹

通过 **show-me-your-work** 技能记录本次运行。figure-it-out 的工作通常规模够大，值得把轨迹提交上去，让审阅者能在 PR 里读到。轨迹加上 diff，才能让人类回来后信任这项工作。

## 阶段 E：验证并交回

在真实产品上、而不只是在验证装置上，对照阶段 A 的谓词检查整体。把任何反复出现的纠正固化为关卡、lint 规则、检查或脚本（**encode-lessons-in-structure** 原则技能）。

**回复：** 你设计出的操作手册、严谨程度及其理由、决策轨迹的路径、对照谓词已验证的内容，以及仍悬而未决的事项。
