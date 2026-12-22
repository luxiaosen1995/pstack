---
name: pstack-principle-explain-the-number
description: "解释这个数字：测量或引用数字前，先找限制因素、误差和测错对象的可能。"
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

- [benchmark-checklist（审视性能数字）](../benchmark-checklist/SKILL.md)：报告或依据测量数字前，先检查限制因素、误差与重复性。

---

# 解释这个数字

- **在运行之前先写下决策。** 点名哪些结果会让你改变决策，以及噪声下限。当逐次运行之间的波动大于效应本身时，就停下来。
- **问一句“为什么不能翻倍？”** 根据运行期间采集的性能剖析或计数器，指出是哪个资源或代码路径在约束结果。仅凭阅读代码作出的猜测不算找到限制因素。
- **列出这个数字还可能测到哪些别的东西**（错误、被跳过或被缓存的工作、从未运行过的代码、未经调优的一方、噪声、小到无关紧要的部分），并用证据逐一排除。
- **把运行次数、波动幅度和限制因素与数字一起保留。**

对于性能数字，运行 [benchmark-checklist](../benchmark-checklist/SKILL.md) 技能。对于评测结果，要问：每一次运行是否都执行了任务，差距在不同试验和不同模型之间是否依然成立，以及这个场景是否重要。
