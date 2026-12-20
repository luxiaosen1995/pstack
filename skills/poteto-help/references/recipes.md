# 值得照抄的提示词

把真实的路径、技能和完成检查替换进去。口语化的措辞就可以。

## 理解

- `/poteto-mode 读一下 <thread>。用你自己的话、平实的语言重述底层问题。`
- `/in-your-own-words <很长或很乱的需求>`
- `/sharpen <你正准备发送的提示词>`
- `/reframe <你正在构建的东西，用你自己的话说>`
- `/poteto-mode 调查一下为什么 <symptom>。告诉我已知什么、用了哪些数据，以及你最好的几个假设。先别改任何代码。`
- `用 /how 理解 <subsystem>，然后用 /why 查清它最近为什么坏了。`
- `/recall 我上周在 <topic> 上的工作，然后读 <issue>。`
- `/teach 给我讲讲你为什么这样实现，而不是 <other way>。你做了哪些取舍？`
- `/poteto-mode 接手这个分支。读决策日志，找出已经完成的部分，然后继续。不要重做已完成的工作。`

## 构建

- 缺陷：`/poteto-mode <symptom>。先复现，再修复并验证。`
- 应用里的缺陷：`/poteto-mode 用 /verify-<app> 复现这个。如果在 main 上能复现，就修掉并给我看一段证明用的视频。`
- 有廉价测试的缺陷：`/poteto-mode 先复现 <bug>。如果有便宜的测试路径，就对它用 /tdd。然后修复并重跑。`
- 功能：`/poteto-mode 加上 <behavior>。<current output> 保持逐字节一致。两个都验证。`
- 重构：`/poteto-mode 把 <code> 移进一个模块，行为零变化。先记录当前输出，并证明确实未变。`
- 性能：`/poteto-mode <operation> 在 <fixture> 上要花 <time>。追踪它，修复测得的成因，给我看改动前后的对比。`

## 设计与计划

- `/poteto-mode 为 <feature> 做几个方案的原型。提供截图或视频给我比较。`
- `/poteto-mode 我们需要 <feature>。先用 /architect 定形状，再用原型回答悬而未决的问题。继续之前让我评审。`
- `/poteto-mode 先写一篇教程，讲我会怎么用 <new package>。然后用 /teach 讲清它为什么胜过现在这个。`
- `让 /arena 就本对话和我们的方案给出第二意见。`
- `/poteto-mode 把这个设计变成一份计划。拆成小而可验证的 PR，每个都有自己的验证步骤。`
- `/poteto-mode 规划把 <library> 迁移到 <target>。拆成小而可验证的 PR。结果必须与原来完全一致，连 bug 也要一致。`

## 评审与交付

- `/interrogate 整个分支，但要抱着怀疑的态度。先别改任何东西。除非是真 bug 或回归，否则不要挑刺。` 也读一下 Dropped 列表。
- `/no-prose <dir or repo>` 审计面向代理的 Markdown，把可强制执行的规则编码进代码和 lint，其余部分用盲法消融裁剪。
- `/create-formal-verification-skill 证明 <property> 在 <module> 中成立，即使 <steps> 交错或重试也不破坏。` 这些代码合并或重构之后：`/maintain-formal-verification-skill`。
- `/swarm 按各自的检查脚本检查 <dir> 下的每个包。每个包一个 worker。输出一份报告。`
- `/poteto-mode 开 PR。小而有序的提交，描述里带证据。`
- `/poteto-mode 照看这个 PR，让它全绿。` 只要状态：`/poteto-mode 看看 PR <number> 的状态。还有什么没处理完的？`
- `/poteto-mode 把这一摞 PR 落地。`

## 离开与回来

- `/poteto-mode 我要去睡了。在基于 <base> 的新工作树里完成 <goal>。完成意味着 <checks>。保留决策日志。提交前不用问我。/loop 一直跑到完成。如果几个小时后你确实卡住了，就停下来，把原因写清楚。`
- `/show-me-your-work 帮我回顾一下你昨晚都做了什么。` 先读它的 Attention 一节。
- `/ketchup` 帮你回顾本次对话自你上一条消息以来的变化，并列出每一项等待你处理的事项。
- `/poteto-mode 对这个队列开启全自动驾驶。每一项相互独立。`
- `/poteto-mode 自动驾驶这些改动，但不要合并。我自己来落地。`
- `/reflect 记下我们学到的经验，免得下一次运行重蹈覆辙。` 只批准会改变未来决策的修改。
- `/bro` 用平实的语言重述上一条回复。
