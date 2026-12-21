# Claude Code 中的 pstack

pstack 的技能使用 Cursor 的工具名。在 Claude Code 中，每个会话读一次本文件，然后用下面的表格映射技能中的每个 Cursor 名称。`<pstack>` 指包含 `skills/` 和 `docs/` 的文件夹。如果某个 Cursor 字段在表中没有对应行，就丢弃它并说明。绝不传递工具 schema 会拒绝的字段或值。

## 工具

| Cursor | Claude Code |
| --- | --- |
| `Task` | `Agent` |
| `AskQuestion` | `AskUserQuestion`。在 `-p` 模式下它不存在，所以用纯文本提问。 |
| 打开待办列表，或把步骤复制到待办列表工具 | 如果会话提供 `TodoWrite` 就用它。否则把列表留在回复中，并在每个阶段更新它。 |
| 运行另一个 pstack 技能（`/name` 或 “the **name** skill”） | `Read` `<pstack>/skills/<name>/SKILL.md` 并遵循它。`Skill` 工具会拒绝大多数 pstack 技能。当你让用户输入某个技能时，写 `/pstack:<name>`。 |
| `Grep`、`Glob` | 会话没有 `Grep` 或 `Glob` 时，用 `Bash` 运行 `rg`。 |

## 子代理字段

| Cursor | Claude Code |
| --- | --- |
| `subagent_type: generalPurpose` | `subagent_type: "general-purpose"` |
| `poteto-agent`、`comment-sicko` | `pstack:poteto-agent`、`pstack:comment-sicko` |
| `poteto-agent` 文件中的 `model:` 行 | 它保存的是 Cursor slug。每次派生 `pstack:poteto-agent` 的 `Agent` 调用都要按“模型”表映射后传入 `model` 和 `effort`，这样那个 slug 永远不会到达 API。 |
| `readonly: true` | `subagent_type: "Explore"`。它保留 `Bash`，所以任务简报里还要写“不要编辑文件”，并且你之后要检查 `git status`。 |
| `readonly: false` | `general-purpose`。它保留会话的 MCP 服务器。 |
| `environment: "cloud"` | `isolation: "worktree"`。指明工作进程要检出的分支或提交。 |
| `environment: "local"` | 省略。 |
| `cloud_base_branch: <b>` | 告诉工作进程先检出 `<b>`。 |
| `run_in_background: true` | 省略。子代理默认在后台运行，并在完成时通知你。 |
| `resume` | 派生一个新智能体，并把先前的结果粘贴到它的简报中。 |
| `file_attachments` | 在简报中列出路径。 |

## 模型

| Cursor | Claude Code |
| --- | --- |
| `claude-<family>-<version>-<effort>[-fast]`，例如 `claude-opus-5-5-xhigh` | `model: "opus"` 和 `effort: "xhigh"`。`model` 只接受 `opus`、`sonnet`、`haiku`、`fable`。去掉 `-fast`。 |
| `gemini-*` 或其他非 Claude slug | 省略 `model`，让智能体运行在会话模型上，并说明这一点。 |
| `auto` 或 `inherit-parent` | 省略 `model`。 |
| `pstack-models.mdc` 规则，即 `~/.cursor/rules/pstack-models.mdc` | `~/.claude/rules/pstack-models.md`。Claude Code 会把它加载到每个新会话中，所以其中的角色行已经在上下文里。如果不在，读取该文件。如果文件或该角色的行缺失，就使用技能的默认 slug。 |
| 角色值 `<model> <effort>`，例如 `opus high` | `model: "opus"` 和 `effort: "high"`。 |

## setup-pstack

Claude Code 会把 `~/.claude/rules/` 中的每个 `.md` 文件加载到每个新会话中，所以 `setup-pstack` 把它的规则写在那里。按以下调整遵循它的步骤：

- 检测。检测到的模型是 `Agent` 工具 schema 列出的 `model` 值，每个都带有其 `effort` 值中的一个 effort。把真实模型写成 `<model> <effort>`，例如 `opus xhigh`。effort 是最后一个 token，所以预算步骤按原样就能工作。
- 默认值。用上面的行映射每个默认 slug：`claude-opus-5-5-xhigh-fast` 是 `opus xhigh`，`claude-opus-5-5-high-fast` 是 `opus high`，`claude-fable-5-2-high` 是 `fable high`，`gemini-4-neon-xhigh` 是 `inherit-parent`。
- 写入。写入 `~/.claude/rules/pstack-models.md`，不要 frontmatter，然后写注释行、`# budget` 行，以及第 5 步中每个角色一行。覆盖整个文件。绝不把角色行放进 `CLAUDE.md` 或 `AGENTS.md`。

## 路径

| Cursor | Claude Code |
| --- | --- |
| `.cursor/skills/`、`~/.cursor/skills/` | `.claude/skills/`、`~/.claude/skills/` |
| `~/.cursor/plugins/`、`.cursor-plugin/plugin.json` | `~/.claude/plugins/`、`.claude-plugin/plugin.json` |
| `.cursor/rules/*.mdc`，始终应用的规则 | `CLAUDE.md`，或者在没有 `CLAUDE.md` 时用 `AGENTS.md`。Claude Code 从不读取 `.mdc` 文件。模型规则是例外，见“模型”。 |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | 该文件存在时用 `<pstack>/<path>`。插件附带技能、`docs/guide/` 和 `README.md`。读取本地副本，绝不抓取。用户需要链接时给出这个 URL。 |
| 位于 `~/.cursor/projects/<slug>/agent-transcripts/` 的对话记录 | `~/.claude/projects/<slug>/<session>.jsonl`。slug 是把工作区路径中的每个 `/` 和 `.` 换成 `-`，所以 `/Users/you/proj` 变成 `-Users-you-proj`。该文件夹直接存放的最新 `.jsonl` 是当前会话。它的 `<session>/subagents/` 文件夹存放子代理的对话记录。只读取当前工作区的文件夹。 |

## 仅 Cursor 有的功能

Claude Code 没有 Cursor Automations、Bugbot、Cursor 云智能体或内置 PR 工具。当某个步骤需要其中一项时，在回复中写一行 `Skipped in Claude Code: <step>. <reason>.`，然后继续下一步。不要停下、询问或重试。当后面的步骤需要被跳过步骤产生的产物时，例如 URL 或密钥，留一个占位符并在这行里点明它。

| Cursor | Claude Code |
| --- | --- |
| Cursor Automations：例程、`update_state` 例程调用、`api2.cursor.sh/automations` webhook、例程唤醒以及 `SendToUser` 密钥请求 | 用该行跳过。 |
| Bugbot | GitHub PR 上的 Bugbot 评论是普通的评审讨论串，所以用该步骤给出的代码托管平台命令对它们分诊。当 PR 没有 Bugbot 检查或评论时，跳过启动、等待或配置 Bugbot 的步骤。 |
| Cursor 云智能体 | `environment: "cloud"` 映射为工作树，见“子代理字段”。跳过需要云智能体本身的步骤，例如它的仪表盘状态或它自己的机器。 |
| 内置 PR 工具 | 使用该步骤给出的代码托管平台命令，例如 `gh pr create`。这不属于跳过，所以不要写那一行。 |
