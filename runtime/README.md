<p align="center"><img src="./assets/readme/banner.png" width="100%" alt="pstack 中文版：先深入理解，再可靠交付。60 个技能的简体中文说明，保留上游署名与 MIT 许可。"></p>

<p align="center">
  <img alt="版本 0.15.51" src="https://img.shields.io/badge/pstack-0.15.51-4f46e5">
  <img alt="简体中文" src="https://img.shields.io/badge/语言-简体中文-0f766e">
  <img alt="License MIT" src="https://img.shields.io/badge/License-MIT-b45309">
</p>

---

## 1. 它是什么

pstack 是 [Poteto（Lauren Tan）](https://x.com/poteto) 日常用来交付高质量代码的一套 Agent Skills，最初服务于 Cursor。它把工程判断写成技能、操作手册和工作原则，让智能体先理解问题，再动手写更少但更好的代码。项目介绍见[作者原文](https://x.com/poteto/article/2094457600259842065?lang=en)。

这套方法抓住三件事：

- **先深入，再提速。** 不把代码行数当目标，而是先搞清问题、约束和验证方式。
- **可以放心并行。** 一个技能把问题想透并交付可验证的结果后，再把工作拆给多个子代理；`poteto-mode` 负责让它们遵守同一套工程原则。
- **模型随你选。** 每个前沿模型各有长短，技能里的多模型流程用不同模型交叉审查，不把方法绑死在一家模型上。

本仓库是 [`backnotprop/pstack`](https://github.com/backnotprop/pstack) 的独立简体中文 fork。上游把 [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack) 整理成可在多种 Agent 外壳中使用的镜像；中文版在此基础上汉化文档、技能提示、自动化模板、脚本展示文案与指南插图，保留技能名、命令、协议和原始署名。

## 2. 它是怎么工作的

<p align="center"><img src="./assets/readme/flow.png" width="100%" alt="pstack 工作流：说清目标与验收，按任务选择操作手册，分步执行并在需要时调用专项技能与子代理，最后对真实产物取证并交付。"></p>

`poteto-mode` 是主要入口。调用后它会：

1. 把任务匹配到下面的操作手册之一，并建立一个待办列表，第一步就是手册中的步骤原文。
2. 随着步骤推进，把工作路由给合适的专项技能。
3. 用面向使用者和维护者的方式写清结果，不写空话。

完整规则和操作手册在 [`skills/poteto-mode/SKILL.md`](./skills/poteto-mode/SKILL.md)。在 Cursor 里，从 `/` 菜单选择 `/poteto-mode` 后按 `Option+Enter`（macOS）或 `Alt+Enter`（Windows），可以把它作为自定义模式跨轮保留，直到你退出；直接按 Enter 只附加到当前消息。它也适合搭配 Cursor 的 `/loop` 做长时间任务。

## 3. 快速开始

先把中文版仓库加进你的 Agent 外壳：

```bash
npx skills add luxiaosen1995/pstack
```

命令行会列出可搜索的技能，选你要的技能，再选要安装到的 Agent。pstack 本身是一组纯文本的 [Agent Skills](https://agentskills.io)（`skills/<name>/SKILL.md`），不必先装 Cursor。

第一次使用按两步走：

1. 运行 [`/setup-pstack`](./skills/setup-pstack/SKILL.md)，选推理预算和你希望各角色使用的模型。
2. 做需要严谨性的任务时用 [`/poteto-mode`](./skills/poteto-mode/SKILL.md)。它会读取请求、选手册并按需调用其他技能。

不知道从哪开始，可以先看 [pstack 指南](./docs/guide/README.md)；不确定该用哪个技能，就问 [`/poteto-help`](./skills/poteto-help/SKILL.md)。

### 安装入口对照

| 目标 | 命令或入口 | 说明 |
|---|---|---|
| 独立技能，装到当前 Agent | `npx skills add luxiaosen1995/pstack` | 中文版入口；支持的外壳见 [官方 skills CLI](https://skills.sh) |
| Antigravity 插件 | `agy plugin install https://github.com/luxiaosen1995/pstack` | 安装后以 `/pstack:<name>` 调用技能；映射见 [Antigravity 适配器](./docs/harness/antigravity.md) |
| Hermes Agent 单个技能 | `hermes skills install luxiaosen1995/pstack/<name>` | `<name>` 换成实际技能名；映射见 [Hermes 适配器](./docs/harness/hermes.md) |
| DeepSeek Harness 图形化插件 | `dsh plugin --profile <配置> add 'link:<本仓库路径>'` | 当前仓库本地链接安装；输入栏「技能」按钮或手写 `/pstack-<name>` 才按需加载，支持自定义组合、正文摘录预览与原生工具桥，见 [DSH 适配器](./docs/harness/dsh.md) |
| Cursor 官方插件市场 | `/add-plugin pstack` | 安装的是上游英文版，不是本中文 fork |
| Claude Code 官方市场 | `/plugin marketplace add cursor/plugins`，再 `/plugin install pstack@cursor-plugins` | 安装的是上游英文版；中文版请用 `npx skills add luxiaosen1995/pstack` |

Claude Code 默认不为第三方市场开启自动更新，所以插件会停在已安装版本。要开启，运行 `/plugin`，打开 **marketplaces**，选中 `cursor-plugins`，再选 **enable auto-update**；手动更新一次用 `claude plugin update pstack@cursor-plugins`。

Claude Code 会给插件命令和代理加前缀：`/poteto-mode` 写作 `/pstack:poteto-mode`。[Claude Code 适配器](./docs/harness/claude-code.md)映射其他 Cursor 名称。`/pstack:setup-pstack` 把模型选择写到 `~/.claude/rules/pstack-models.md`；遇到只属于 Cursor 的步骤（例如 bugbot 或 automations）会跳过并用一行说明。

上游仓库还有 Claude Code 用的生成副本，位于其仓库的 [`harness/pstack/`](https://github.com/cursor/plugins/tree/main/harness/pstack)。上游修改 pstack 后，要在上游仓库运行 `node scripts/generate-pstack-harness-trees.mjs` 并提交产物，否则 CI 会因副本过期失败；本中文 fork 不包含这个上游生成脚本。

## 4. 操作手册

`/poteto-mode` 内置 22 套操作手册。直接选它通常就够了；需要看原文时点下表链接。

| 手册 | 适用场景 |
|---|---|
| [调查](./skills/poteto-mode/playbooks/investigation.md) | 只读问题：X 怎么工作、Y 为什么这样实现、我们是否确定。 |
| [缺陷修复](./skills/poteto-mode/playbooks/bug-fix.md) | 复现缺陷、找根因，并用真实运行证据修复。 |
| [性能](./skills/poteto-mode/playbooks/perf-issue.md) | 追踪测得的变慢，并相对基线改进。 |
| [指标爬坡](./skills/poteto-mode/playbooks/hillclimb.md) | 围绕一个目标持续、科学地改进一项指标：提出假设、对比前后测量，每次接受的改进各占一个提交。 |
| [运行时取证](./skills/poteto-mode/playbooks/runtime-forensics.md) | 从观测数据诊断活体症状：泄漏、空闲 CPU 自旋、偶发异常。 |
| [轨迹取证](./skills/poteto-mode/playbooks/trace-forensics.md) | 诊断采集到的性能产物：cpuprofile、trace、spindump、堆快照。 |
| [新功能](./skills/poteto-mode/playbooks/feature.md) | 从一个有名字的数据形状出发，实现新行为或修改行为。 |
| [重构](./skills/poteto-mode/playbooks/refactoring.md) | 改变结构或形状，同时保持行为。 |
| [原型](./skills/poteto-mode/playbooks/prototype.md) | 用一次性草图低成本决定设计或行为；也可通过观察实验来决定可实证的选择。 |
| [视觉一致性](./skills/poteto-mode/playbooks/visual-parity.md) | 两套实现做到像素级一致的界面。 |
| [编写技能](./skills/poteto-mode/playbooks/authoring-a-skill.md) | 写或改 `SKILL.md`。 |
| [评估](./skills/poteto-mode/playbooks/eval.md) | 用盲测评估一个技能或提示词改动怎样影响 Agent 行为。 |
| [看护 PR](./skills/poteto-mode/playbooks/babysit.md) | 把 PR 或 PR 栈推进到可合并：冲突、评审讨论、CI。 |
| [交付合并](./skills/poteto-mode/playbooks/shipping.md) | 独立验证整栈 CI 已绿，再按已验证的连续区间自底向上通过 GitHub 合并；没有 GitHub 时用 `origin`。 |
| [自主执行](./skills/poteto-mode/playbooks/autonomous-run.md) | 持续推进长时间任务直到完成，不中途停下。 |
| [全自动整轮](./skills/poteto-mode/playbooks/autopilot-full.md) | 让独立 PR 推进到已合并，每个 PR 一个负责人。 swarm 验证每个代码就绪的提交；补丁后续每变一次都重新检查。 |
| [自动交付栈](./skills/poteto-mode/playbooks/autopilot-stack.md) | 与全自动整轮相同，但不合并：构建并验证 PR 交给人评审和合并；只在一个 PR 所依赖的 PR 之上叠放。 |
| [接手会话](./skills/poteto-mode/playbooks/session-pickup.md) | 继续或接管前一个 Agent 尚未完成的工作。 |
| [安全暂停](./skills/poteto-mode/playbooks/pause-safely.md) | 干净地挂起进行中的工作，以便以后恢复。 |
| [多阶段计划](./skills/poteto-mode/playbooks/multi-phase-plan.md) | 跨阶段或跨 PR 栈的工作。 |
| [清理工作树](./skills/poteto-mode/playbooks/worktree-cleanup.md) | 在安全检查后清理已合并或废弃的工作树与过期 iOS 模拟器，回收磁盘。 |
| [创建 PR](./skills/poteto-mode/playbooks/opening-a-pr.md) | 从小而有序的提交创建可评审 PR，用 Conventional Commits 标题和简报式正文；其他手册结束时都会调用它。 |

## 5. 全部技能

`/poteto-mode` 会在步骤需要时代为调用 `why`、`architect`、`arena`、`swarm`、`interrogate`、`unslop`、`no-comments`、`technical-writing`、`tdd` 和各项原则。想直接调用具体技能时看下表。

以下技能不调用其他 pstack 技能，可以单独安装：`unslop`、`bro`、`how`、`why`、`tdd`、`typescript-best-practices`、`arena`、`swarm`、`interrogate`、`reflect`、`show-me-your-work`、`figure-it-out`、`automate-me`、`correct`、`benchmark-checklist`、`in-your-own-words`、`sharpen`、`reframe`、`statechart`。

下面这些技能会调用别的技能，要一起安装：

| 技能 | 还要安装 |
|---|---|
| `teach` | `how`、`why` |
| `technical-writing` | `unslop` |
| `architect` | `arena` |
| `blast-radius` | `arena`、`how`、`why`、`unslop` |
| `create-verification-skill` | `maintain-verification-skill` |
| `create-formal-verification-skill` | `maintain-formal-verification-skill`、`statechart` |
| `no-prose` | `poteto-mode`、`principle-encode-lessons-in-structure` |
| `ketchup` | `bro` |
| `ketchup-video` | `ketchup`、`bro` |
| `poteto-mode` | 全部 `principle-*` 技能以及大多数其他技能 |
| `poteto-help` | 你想咨询的技能 |

会派生子代理的技能，按 `poteto-mode` 的「子代理」一节选每个子代理的推理强度；没装 `poteto-mode` 时用默认强度。

| 技能 | 什么时候用 |
|---|---|
| [`/poteto-mode`](./skills/poteto-mode/SKILL.md) | 所有非琐碎任务的默认入口。 |
| [`/poteto-help`](./skills/poteto-help/SKILL.md) | 刚接触 pstack，或不确定该用哪个技能、手册、原则。先问清你要做什么，回答这一部分，再给你一段可输入的提示词；只有你输入 `/poteto-help` 才运行。 |
| [`/in-your-own-words`](./skills/in-your-own-words/SKILL.md) | 开始前先让 Agent 复述你的目标和问题。只有你输入时运行。 |
| [`/sharpen`](./skills/sharpen/SKILL.md) | 发送前把提示词写深而不是写长：一位顶尖从业者会额外做什么、从哪些原始材料入手、用什么方法和工具、怎样从外部检查结果。它会返回改写后的提示词，要求对能靠实验决定的选择先做原型，并把产品与偏好决定留给你；它不执行任务，只有你输入时运行。 |
| [`/reframe`](./skills/reframe/SKILL.md) | 你说不清自己在构建什么，因而无法清楚地向 Agent 提要求时：从你的文件和表述出发，列出两三种可能的问题及各自可区分的信号，选最可能的一种；再从相邻领域借 2–3 个已解决同类问题的术语，说明类比在哪里失效，给出 8–12 个按影响排序的专家术语，每个都对应你描述中的一个部分，并附已核实的真实项目链接；最后用新词重写你的描述。只有你输入时运行。 |
| [`/how`](./skills/how/SKILL.md) | 想逐步理解一个子系统怎么工作。 |
| [`/why`](./skills/why/SKILL.md) | 想知道某个东西为什么这样设计。从记录而不是代码回答：引入它的提交和 PR 讨论、后续每次修改；记录太少时用其他来源。引用作者原话，标明自己的推断，也说明记录回答不了什么。 |
| [`/recall`](./skills/recall/SKILL.md) | 开始或恢复工作，想从自己的聊天历史和共享记录中重建某主题的近期上下文，得到一份紧凑的现状简报。 |
| [`/ketchup`](./skills/ketchup/SKILL.md) | 想看上次发言后聊天里有什么变化：平实的语言配小图，所有等你决定的事项都列出来，单看回复就能决定，即使回复会变长。 |
| [`/ketchup-video`](./skills/ketchup-video/SKILL.md) | 把 `/ketchup` 的进度回顾做成带字幕的短视频幻灯片，下面附文字列出等你拍板的事项。 |
| [`/blast-radius`](./skills/blast-radius/SKILL.md) | 改动看起来很小，但想知道还可能破坏什么；用真正运行的代码证明“它为什么安全”，不是口头断言。 |
| [`/architect`](./skills/architect/SKILL.md) | 即将写跨函数边界的代码，先把调用方用法、类型和模块形状定清楚。 |
| [`/arena`](./skills/arena/SKILL.md) | 针对同一件事并行做 N 个候选，再取各自最强的部分合成一个结果。 |
| [`/swarm`](./skills/swarm/SKILL.md) | 把不同切片或竞争项分给 N 个并行工作者，再汇总成一份报告。 |
| [`/interrogate`](./skills/interrogate/SKILL.md) | 手头有一个 diff，让不同模型尝试挑错，只保留经过运行证明的发现。 |
| [`/automate-me`](./skills/automate-me/SKILL.md) | 根据你真实的做事方式，起草你自己的 `-mode` 技能。 |
| [`/make-bot-ui`](./skills/make-bot-ui/SKILL.md) | 做一个页面或仪表板，按钮通过 webhook 唤醒 Grok Bot，包含发送方密钥交接和 Tailscale。 |
| [`/setup-pstack`](./skills/setup-pstack/SKILL.md) | 选择 pstack 每个角色用哪些模型；检测可用模型并写入配置规则。 |
| [`/reflect`](./skills/reflect/SKILL.md) | 一个长任务完成后，把这套做法沉淀成技能修改。 |
| [`/correct`](./skills/correct/SKILL.md) | Agent 反复犯同类错误：从历史中归纳错误类别，在能生效的最高层修复（架构，其次是类型、lint 和 CI，再到测试，文档最后），并维护规则与执行方式的对照表。 |
| [`/no-prose`](./skills/no-prose/SKILL.md) | 想削减写给 Agent 看的 Markdown 冗余：盘点文档、规则和技能，能执行的陈述改成代码、类型、lint 或测试，删掉死文本，再用盲测消融去掉无效内容。 |
| [`/teach`](./skills/teach/SKILL.md) | 想真正理解一个改动或子系统，而不只是看摘要；先运行 `how` 和 `why`，再用一张张图串成平实的讲解。 |
| [`/tdd`](./skills/tdd/SKILL.md) | 修 bug 且有便宜的本地测试路径：先写失败测试，再修复。 |
| [`/benchmark-checklist`](./skills/benchmark-checklist/SKILL.md) | 跑过基准，或测到加速／回退：在汇报和行动前审核这个数字——限制因素、调参、误差、重复运行、对端到端是否有意义。 |
| [`/no-comments`](./skills/no-comments/SKILL.md) | 评审前清掉注释；派发 Comment Sicko，修复被接受的发现，并为声称的约束给出可执行表达。 |
| [`/typescript-best-practices`](./skills/typescript-best-practices/SKILL.md) | 读或改 TypeScript 时，把 `type-system-discipline` 原则落到具体语法。 |
| [`/figure-it-out`](./skills/figure-it-out/SKILL.md) | 内置手册都不合适时，为这项任务设计一套严谨、可审计的操作手册。 |
| [`/show-me-your-work`](./skills/show-me-your-work/SKILL.md) | 想要可评审的决策轨迹；把决定记进可提交的 TSV。 |
| [`/create-verification-skill`](./skills/create-verification-skill/SKILL.md) | 项目还没有脚本化方式证明应用行为时，生成带功能映射的项目本地验证技能，适用于任何语言或平台。 |
| [`/maintain-verification-skill`](./skills/maintain-verification-skill/SKILL.md) | 验证技能的功能映射与应用现状漂移：读源码并实际运行一轮，最多提交一个只含已证明修正的 PR。 |
| [`/create-formal-verification-skill`](./skills/create-formal-verification-skill/SKILL.md) | 测试触达不到竞态、重试、状态机、解析器或不安全代码的失效场景时，用合适的工具验证一条性质，并生成本地技能在每次修改后复查。 |
| [`/maintain-formal-verification-skill`](./skills/maintain-formal-verification-skill/SKILL.md) | 形式验证覆盖的代码变了：同步更新模型、验证装置或性质，重新运行，并分辨失败是验证漂移还是代码 bug。 |
| [`/statechart`](./skills/statechart/SKILL.md) | 想让负责行为或证明的人直接看懂，而不是读规格：检查 TLA+ 模型或 Lean 4 证明，画出 Mermaid，标出违反规则或无证明的缺口，并给出到每个问题的最短路径。 |
| [`/unslop`](./skills/unslop/SKILL.md) | 清理文字里的 AI 腔。 |
| [`/bro`](./skills/bro/SKILL.md) | 把最后一条消息用平实的人话重说一遍，不带术语。 |
| [`/technical-writing`](./skills/technical-writing/SKILL.md) | 给文档、RFC、README、PR 描述、提交信息用分层写作规范（Diátaxis、Google 开发者文档风格、STE、Global English）。 |

## 6. 二十四条工作原则

这里有 24 个短技能，每个只讲一条原则。`poteto-mode` 在任务开始时读取内联原则索引；独立文件让其他技能可以按名称引用，也让索引能指向完整规则。

| 原则 | 分组 | 核心规则 |
|---|---|---|
| [laziness-protocol](./skills/principle-laziness-protocol/SKILL.md) | 核心 | 偏好删除，偏好能解决问题的最小改动。 |
| [foundational-thinking](./skills/principle-foundational-thinking/SKILL.md) | 核心 | 写逻辑前先做：选核心类型和数据结构，安排脚手架与功能的先后，问清并发参与者共享什么。数据结构选对，后续代码会自然清楚。 |
| [redesign-from-first-principles](./skills/principle-redesign-from-first-principles/SKILL.md) | 核心 | 假设需求从第一天就是基础前提，据此重新设计，而不是事后硬加。 |
| [attack-the-premise](./skills/principle-attack-the-premise/SKILL.md) | 核心 | 两个或更多基于同一前提的修复在同一道关卡失败时使用：写下前提并直接检验，再决定要不要写下一个仍依赖该前提的修复。 |
| [subtract-before-you-add](./skills/principle-subtract-before-you-add/SKILL.md) | 核心 | 先删无用负担、重复校验和占位引用，再在更简单的基础上构建。 |
| [minimize-reader-load](./skills/principle-minimize-reader-load/SKILL.md) | 核心 | 数清问题与答案之间有几层，读者脑子里要记多少隐藏状态；合并单一调用方的包装，缩小可变作用域。 |
| [outcome-oriented-execution](./skills/principle-outcome-oriented-execution/SKILL.md) | 核心 | 用于有明确阶段边界的重写与迁移：朝目标架构收敛，不用一次性兼容代码维持顺滑的中间状态。 |
| [experience-first](./skills/principle-experience-first/SKILL.md) | 核心 | 优先让用户用得舒服，而非实现省事；宁可少交付几个打磨好的功能，也不交付更多粗糙功能。 |
| [exhaust-the-design-space](./skills/principle-exhaust-the-design-space/SKILL.md) | 核心 | 拍板前先做 2–3 个互相竞争的原型并排比较。 |
| [build-the-lever](./skills/principle-build-the-lever/SKILL.md) | 核心 | 任何非琐碎工作都适用，不只是批量任务：编辑、迁移、分析、检查都先造出能完成或证明它的工具——codemod、脚本、生成器或子代理遵守的技能。工具是评审者能重跑的产物。 |
| [model-the-domain](./skills/principle-model-the-domain/SKILL.md) | 架构 | 用结构表达领域，不把规则散落成条件分支。 |
| [boundary-discipline](./skills/principle-boundary-discipline/SKILL.md) | 架构 | 把校验集中在系统边界（CLI、配置、网络、外部 API）；内部类型可以信任，业务逻辑保持为纯函数。 |
| [type-system-discipline](./skills/principle-type-system-discipline/SKILL.md) | 架构 | 让非法状态无法表达；给语义原始值打品牌类型；在边界解析外部数据；穷尽变体；从权威 schema 推导类型。 |
| [make-operations-idempotent](./skills/principle-make-operations-idempotent/SKILL.md) | 架构 | 不管之前跑到哪一步，再次运行都收敛到同一个最终状态。 |
| [migrate-callers-then-delete-legacy-apis](./skills/principle-migrate-callers-then-delete-legacy-apis/SKILL.md) | 架构 | 同一轮里迁移调用方并删掉旧 API，不长期保留兼容层。 |
| [separate-before-serializing-shared-state](./skills/principle-separate-before-serializing-shared-state/SKILL.md) | 架构 | 先消除共享；只有当“单一共享写入者”是真实不变量时，才用结构串行化。 |
| [prove-it-works](./skills/principle-prove-it-works/SKILL.md) | 验证 | 完成任务后、声称完成前使用：验证真实产物（运行功能、读实际值、检查 diff），不用代理指标、自报或“能编译”代替。 |
| [fix-root-causes](./skills/principle-fix-root-causes/SKILL.md) | 验证 | 把每个症状追到系统第一次出错的地方并在那里修。只有它处理的状态本身合法时，防线才算修复。 |
| [sequence-verifiable-units](./skills/principle-sequence-verifiable-units/SKILL.md) | 验证 | 用于多步工作（清扫、迁移、一类批量编辑）和提交/PR 栈：拆成每个都以可验证状态结尾的小单元，逐项验证再继续，并让交付顺序本身向评审者证明它是成立的。 |
| [test-behavior-not-implementation](./skills/principle-test-behavior-not-implementation/SKILL.md) | 验证 | 编写、修改或保留测试时，断言代码使用者能观察到的行为：行为坏了测试失败，只改内部实现时测试仍通过。 |
| [explain-the-number](./skills/principle-explain-the-number/SKILL.md) | 验证 | 相信、汇报或依据任何测得的数字行动前（加速、回退、吞吐、延迟、评测结果），先找限制它的因素，并排除它测到的不是你以为的工作。 |
| [guard-the-context-window](./skills/principle-guard-the-context-window/SKILL.md) | 委派 | 批量工作交给子代理；主线程只留摘要，不留原始大段负载。 |
| [never-block-on-the-human](./skills/principle-never-block-on-the-human/SKILL.md) | 委派 | 先推进并展示结果，让人事后纠偏；只有不可逆操作才预留确认。 |
| [encode-lessons-in-structure](./skills/principle-encode-lessons-in-structure/SKILL.md) | 元规则 | 把规则写成 lint、元数据标志、运行时检查或脚本，而不是继续加文字。 |

## 7. 子代理与自动化

`/poteto-mode` 在收到它的聊天里运行，手册、待办列表和所有子代理的派生都由这个聊天负责。pstack 还提供 [`subagent_type: "poteto-agent"`](./agents/poteto-agent.md) 作为运行期间派生代理的包装器：它会先完整读取 `poteto-mode`（含内联原则索引）再工作。不要用 `generalPurpose` 替代它，否则会跳过这次阅读并产生漂移；也不要派 `poteto-agent` 去运行手册本身。`/poteto-mode` 和 `poteto-agent` 走同一个包装器。

另外提供只读的注释评审代理 [Comment Sicko](./agents/comment-sicko.md)，可作为 `subagent_type: "comment-sicko"` 使用；通常通过 [`/no-comments`](./skills/no-comments/SKILL.md) 调用，不直接用。

### 这里没有打包的东西

`poteto-mode` 会提到一些没有随包提供的技能：

| 名称 | 在哪里 |
|---|---|
| `/deslop` 与 `deslop` 技能 | 在 `cursor-team-kit` 插件中 |
| `control-cli`（CLI 和 TUI）与 `control-ui`（浏览器、Electron、Web） | 也在 `cursor-team-kit` 中 |
| `/create-skill` | Cursor 内置 |
| `/autopilot` | Cursor 内置，用于看护一个 PR；在 `poteto-mode` 中，PR 状态请求应转给[看护 PR 手册](./skills/poteto-mode/playbooks/babysit.md) |

要完整技能集，可把 `cursor-team-kit` 与 pstack 一起安装。

### 自动化包 benny

pstack 还带一个休眠的 [benny 自动化包](./automations/benny/)：它先分流 Slack 问题报告，再复现已确认的 bug，并用真实界面证据修复。其文件不会注册成斜杠技能。

要设置，让 Cursor 阅读 [`FOR_AGENTS.md`](./automations/benny/FOR_AGENTS.md)：设置过程会把包复制到目标仓库的 `.cursor/automations/benny/`，为目标仓库启用 pstack 的共享技能，并把用户配置留在包外。benny 依赖 Cursor Automations，只适用于 Cursor。

### 为什么没有单独的规划技能？

Cursor 已有很好的 Plan mode，与 pstack 配合顺畅。作者个人更相信“最好的规格就是代码”，所以规划不是默认动作；真要规划，`/poteto-mode` 也覆盖，只是不会强制先规划。

## 8. 模型与个性化

`poteto-mode` 只是作者的工作风格，你可以保留 pstack 基础并换成自己的方式：

- 运行 [`/automate-me`](./skills/automate-me/SKILL.md)：它从你最近的对话里归纳你实际的做事方式，起草一个 `<your-name>-mode` 技能，底层仍路由到 pstack。
- 运行 [`/setup-pstack`](./skills/setup-pstack/SKILL.md)：检测你能用的模型，写一条始终生效的小规则，把代码、判断、评审面板等角色映射到模型。所有技能都读取这条规则；没有规则时用合理默认值，因此只覆盖你想改的角色即可。

上游默认让代码委派（新功能、重构、缺陷修复、性能、指标爬坡）、文字和判断使用 `opus 5.5` 的 `xhigh`，没有任何角色高于 `xhigh`。不在评审面板里时，`fable 5.2` 只有你点名，或两次 `opus 5.5` 对同一份任务书都失败后才运行。默认面板是 `fable 5.2`、`opus 5.5`、`gemini 4 neon`；`/setup-pstack` 可以改。

默认值变化时，旧规则仍会固定住旧默认，直到你再次运行 `/setup-pstack`。再次运行会替换它认识的旧默认，同时保留模型与默认不同的其他角色；要移除它不认识的固定项，先删掉该角色那一行或整个规则文件。

## 9. 不同 Agent 外壳

pstack 的技能原文使用 Cursor 的工具名和设置路径，再通过适配器映射：

| 外壳 | 入口与差异 |
|---|---|
| Cursor | 原生插件命令 `/add-plugin pstack` 安装上游版；`/poteto-mode` 等名称原样使用。中文 fork 用 `npx skills add luxiaosen1995/pstack`。 |
| Claude Code | [适配器](./docs/harness/claude-code.md)映射工具、模型和路径；插件名称加 `pstack:` 前缀。设置写入 `~/.claude/rules/pstack-models.md`。 |
| Antigravity | [适配器](./docs/harness/antigravity.md)映射 Cursor 名称；插件安装后用 `/pstack:<name>`；独立安装的技能用 `/<name>`，注意内置 `/swarm` 会与同名独立技能冲突。 |
| Hermes Agent | [适配器](./docs/harness/hermes.md)映射工具名、模型和路径；Hermes 没有逐调用模型，角色在父模型上运行。 |
| DeepSeek Harness（DSH） | [DSH 插件适配器](./docs/harness/dsh.md)：在 DSH 安装 `dsh-pstack` 后，输入栏出现中文「技能」按钮，也可手写原生 `/pstack-<name>`。默认不进入模型技能目录，所选技能按需注入，正文要求的联动由模型读取运行时副本逐层完成；自定义组合批量插入，悬停预览只读摘录，并在宿主提供对应服务时注册原生子代理、中断、模型目录与角色工具。 |

更完整的安装步骤和逐步教程见 [pstack 指南](./docs/guide/README.md)，以及 [Claude Code](./docs/harness/claude-code.md)、[Antigravity](./docs/harness/antigravity.md)、[Hermes Agent](./docs/harness/hermes.md)、[DeepSeek Harness（DSH）](./docs/harness/dsh.md) 四份适配器手册。

## 10. 常见用法示例

多数时候在任务开头输入 `/poteto-mode`，让它在步骤需要时调度技能即可；少数技能也会直接调用。下面把常用请求译成中文，命令保持原样：

```text
缺陷修复：  /poteto-mode 这个 PR 有个隐蔽 bug，空闲时滚动也每 750ms 漂移一次。先复现，再修复并验证。
性能：      /poteto-mode 大列表即使虚拟化了，加载也要一两秒。跑 CPU 轨迹，告诉我为什么。
新功能：    /poteto-mode 在特性开关后实现一个小功能，并验证它真的可用。
原型：      /poteto-mode 给 Markdown 渲染器做两个原型来比较，各派一个代理。
多阶段：    /poteto-mode 把这些技能做成插件开源，不能泄漏内部内容。在临时目录工作，先给我看依赖图。
过夜执行：  /poteto-mode 我去睡了。就算 CI 偶发失败也要把整个 PR 栈落地，早上之前全部合并。
看护：      /poteto-mode 检查 PR 123，还有什么没处理完？
视觉一致：  /poteto-mode 打开这个开关时行距太高。第二张图才对。复现并修到一致。
自己判断：  /poteto-mode 我要离开一会儿。把所有调用方从同步存储迁到新的异步实现，行为必须一致。回来时我要能相信已经做对。
理解代码：  /how 我们怎么取消 run？为了取消而查每个 run 时，会不会有 N+1 查询？
追溯原因：  /why 这个特性开关为什么还没打开？
架构：      把埋点设计成高信号、没有误报。先 /architect。
候选方案：  /arena 把我的提示词原样送进竞技场，我想把它们的提案和你的比较。
并行分工：  /swarm 用 packages/ 下每个包的 check.sh 逐个检查，每包一个工作者，汇总成一份报告。
挑错：      /interrogate 审查这个 PR。
TDD：       /tdd 实现
文字清理：  能帮我把新改动去掉 AI 味、写得更紧凑吗？
复盘：      /reflect 这次耗时太久了，把学到的经验写成技能修改，别让下次再犯。
纠正：      /correct
精简说明：  /no-prose
决策轨迹：  /show-me-your-work 留一份我回来能审的决策轨迹。
个性化：    /automate-me
求助：      /poteto-help 审这个分支应该用哪个技能？
```

## 11. 仓库来源与维护

### 上游、镜像与中文版

本仓库位于 GitHub 网络中的独立 fork 关系下，上游是 [`backnotprop/pstack`](https://github.com/backnotprop/pstack)，再上游是 [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack)。原作者为 Poteto（Lauren Tan）；`/bro` 来自 [backnotprop/bro](https://github.com/backnotprop/bro)，原镜像由 [Plannotator](https://github.com/backnotprop/plannotator) 赞助。中文 fork 保留这些归属。

原镜像为独立使用做了这些改动：

- 许多原本依赖 Cursor 的技能已改写为跨 harness 版本。
- Codex 会忽略 `disable-model-invocation: true`，所以被标记的技能另有 `agents/openai.yaml` 告诉 Codex 同样的事：技能不出现在启动提示中，但仍可用 `$skill` 调用（[上游镜像 #26](https://github.com/backnotprop/pstack/issues/26)）。
- `no-comments` 在无法核对某条外部规则（依赖、平台或协议）时保留相关注释并标为待评审，而不是直接删除；一次评审被拒不再中断整轮（[上游镜像 #14](https://github.com/backnotprop/pstack/issues/14)）。
- `watch-pr` 不把来自 fork 的 PR 加入被看护的栈；打印评审路径、作者和评论文本前会去掉控制字符。补丁来自 [cursor/plugins#1194](https://github.com/cursor/plugins/pull/1194)（[cursor/plugins#1193](https://github.com/cursor/plugins/issues/1193)）。
- 模型名跨 harness 工作：`setup-pstack` 按子代理工具接受的形式写模型，例如 Claude Code 的 `opus high`，而不是它拒绝的 Cursor slug；`poteto-agent` 不再指定 Cursor 模型，未指定模型的派生使用父模型（[上游镜像 #32](https://github.com/backnotprop/pstack/pull/32)、[#33](https://github.com/backnotprop/pstack/pull/33)）。

中文版另外做的是：把自然语言说明和项目自己生成的展示文案换成简体中文；把指向本仓库的安装入口改为 `luxiaosen1995/pstack`；更新中文 README 与图片。技能 ID、目录、命令、数据结构和技术约束不变。

### 分支与文件

| 路径或分支 | 作用 |
|---|---|
| `main` | 中文版交付分支；安装和阅读以它为准 |
| `upstream` | 原镜像基线，仅作对照，不写入译文 |
| [LOCALIZATION.md](./LOCALIZATION.md) | 中文版术语、保护边界、安装入口与后续上游同步方式 |
| [MIRROR.md](./MIRROR.md)、[SYNC-LOG.md](./SYNC-LOG.md) | 原镜像的同步说明与历史记录（已翻译）；中文 main 不能直接套用其中覆盖式同步步骤 |
| [docs/guide](./docs/guide/README.md) | 从第一次真实任务到过夜运行的中文教程 |
| [docs/harness](./docs/harness/claude-code.md) | 各 Agent 外壳的适配规则 |
| `skills/`、`agents/`、`automations/` | 60 个技能、代理提示词和休眠的自动化技能包 |

中文版作为独立分支维护。以后要合入上游，先比较 `source/main`、`upstream` 和 `main`，合并改动并重放译文，再验证；不要把上游英文文件直接覆盖到 `main`。详细口径见 [LOCALIZATION.md](./LOCALIZATION.md)。

## 12. License

MIT。允许使用、复制、修改和分发，须保留版权与许可声明。原始版权归 Lauren Tan（Poteto）及贡献者；详见 [LICENSE](./LICENSE)。本中文 fork 与上游项目没有官方从属或背书关系。
