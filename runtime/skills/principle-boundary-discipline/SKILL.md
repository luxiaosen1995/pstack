---
name: pstack-principle-boundary-discipline
description: "边界纪律：校验集中在系统边界，内部信任类型，业务逻辑保持纯净。"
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

# 边界纪律

在数据跨越系统边界的地方（CLI 参数、配置文件、外部 API、网络）进行校验、收窄类型并处理错误。到了内部，就信任类型：不再重复校验，也不做多余的 nil 检查。在边界处把原始数据解析为领域类型，并让传输类型和框架类型远离对外接口。业务逻辑放在不依赖任何框架的纯函数里。调用它们的外层保持轻薄。

两道检验。这份数据此刻正在跨越边界吗？如果不是，这个校验就是多余的。这能不能成为一个由外层直接调用的纯函数？如果能，就把它提取出来。
