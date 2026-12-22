---
name: pstack-unslop
description: "去掉 AI 腔：清理文字里的 AI 套话、填充语和格式破绽。"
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
