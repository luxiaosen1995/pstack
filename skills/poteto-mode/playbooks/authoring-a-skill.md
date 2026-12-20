### 编写或修改技能

**你负责这个技能的声音。**

1. 使用你手头的技能编写工具：Cursor 里是内置的 **create-skill**，其他地方用 Anthropic 的 `skill-creator`。两者都没有时，遵循 agentskills.io 上的 Agent Skills 格式。
2. 验证技能：frontmatter 有 `name` 和 `description`，引用的文件存在，跨技能链接能解析。
3. 结构性的内容写测试用例。主观的跳过。
4. 运行**创建 PR（Opening a PR）**。

拿不准时，删。只保留会改变决策的文字。直接告诉它去做，省掉理由。只有当没有理由规则就令人困惑时才解释。语气与范围相称。按 **encode-lessons-in-structure** 原则技能，指向结构化的来源（类型、README、配置）。按路径委派给其他技能。不要重复复述。你反复碰到却没被写下来的工作流 → 提议一个新技能。

**回复：** 技能摘要、关键设计决策、验证说明。
