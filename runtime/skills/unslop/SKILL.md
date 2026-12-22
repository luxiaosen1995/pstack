---
name: pstack-unslop
description: "去掉 AI 腔：清理文字里的 AI 套话、填充语和格式破绽。"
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

# 去除 AI 腔

编辑文本，去掉 AI 模式。对照下面的模式逐项扫描，然后改写。保留原意，并匹配预期的语气。

规则编号是稳定的 id，其他技能会引用它们。删除一条规则会留下空缺。

3. 不要用不增加任何事实信息的句尾“-ing”短语（如“highlighting...”“ensuring...”）。
5. 不要用含糊的归因（如“experts believe”）。点明来源，或者删掉。
7. 不要使用 AI 腔词汇：additionally、crucial、delve、enhance、foster、landscape、pivotal、showcase、testament、underscore、vibrant。
8. 说“is”或“has”，不要说“serves as”“stands as”“boasts”“features”。
9. 不要用“not just X, but Y”句式。直接说出要点。
10. 不要硬把想法凑成三样。
11. 一样东西只用一个名称。重复使用这个名称。
12. 除非 X 和 Y 确实处在同一个真实刻度上，否则不要用“from X to Y”。
13. 不要用长破折号、短破折号或充当破折号的连字符，也不要用括号代替它们。改用句号或逗号。
14. 冒号只用在列表或示例之前，绝不要在句子中间当作连接词使用。
15. 不要每个专有名词或缩写都加粗。
16. 不要用“加粗标签 + 冒号”的形式复述该行内容（如“**Performance:** Performance improved...”）。以句号结尾、且补充了新细节的加粗引导语是可以的。
17. 标题使用句首大写。
18. 不要使用装饰性 emoji。
19. 使用直引号。
20. 不要用聊天机器人式的话（如“I hope this helps!”“Let me know if...”）。
22. 不要用称赞或附和开场。直接回应。
23. 删掉填充语。把“In order to”改成“to”。删掉“it is important to note that”。
24. 最多用一个模糊限定词：“may”。
25. 不要写空泛的结论。写明具体的计划或事实。
26. 不要用抽象隐喻名词：substrate、wedge、vector、nexus、primitive、harness、surface、scaffolding、paradigm、ratchet、north star、flywheel。用具体的词。
27. 说它做了什么，而不是它给人什么感觉。点明机制或数字。删掉那种放进别的项目文档里也原样成立的句子。
28. 一句话只写一个想法。把读者需要重读的句子拆开。
29. 使用主动语态。除非行为者未知或不重要，否则点明行为者。
30. 删掉副词，或者换一个更有力的动词。给出数字。
31. 用平实的词：用“use”，不用“utilize”或“leverage”。
32. 不要用隐喻、格言、拟人化的代码，也不要在有字面说法时使用比喻性的动词。
33. 写完整的句子，保留冠词和动词。把箭头和缩写完整写出。
