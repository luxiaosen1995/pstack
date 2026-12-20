# Antigravity 中的 pstack

pstack 的技能使用 Cursor 的工具名。本参考覆盖 Google Antigravity 的 Antigravity CLI（`agy`）、Antigravity App 和 Antigravity IDE。每个会话读一次本文件，然后用下面的表格映射技能中的每个 Cursor 名称。`<pstack>` 指包含 `skills/` 和 `docs/` 的文件夹。如果某个 Cursor 字段在表中没有对应行，就丢弃它并说明。绝不传递工具 schema 会拒绝的字段或值。

可以把 pstack 安装为插件或独立技能：

- 插件安装。运行 `agy plugin install https://github.com/luxiaosen1995/pstack`，或者把仓库放到 `.agents/plugins/`（工作区安装）或 `~/.gemini/config/plugins/`（全局安装）。Antigravity 直接加载根目录的 `plugin.json`。它会注册捆绑的技能和 `comment-sicko` 智能体。按下方“子代理字段”的说明派生 `poteto-agent`。插件技能以 `/pstack:<name>` 输入。
- 独立技能安装。运行 `npx skills add luxiaosen1995/pstack` 把技能安装到 `.agents/skills/` 或 `~/.gemini/config/skills/`。独立技能以 `/<name>` 输入。Antigravity 有内置的 `/swarm` 命令。插件安装会用 `/pstack:swarm` 避免这个冲突。在独立安装下，如果内置 `/swarm` 优先生效，就直接阅读 `<pstack>/skills/swarm/SKILL.md`。

## 工具

| Cursor | Antigravity |
| --- | --- |
| `Task` | 使用 `invoke_subagent`，传入 `TypeName`、`Role`、`Prompt`，以及可选的 `Model` 和 `Workspace`。用 `send_message` 给活跃或空闲的子代理发消息，用 `manage_subagents` 列出或终止子代理，用 `define_subagent` 创建临时子代理。 |
| `AskQuestion` | `ask_question`。在无头的 `agy -p` 模式下它不存在，所以用纯文本提问，或遵循自主运行规则。 |
| 打开待办列表，或把步骤复制到待办列表工具 | 对包含 3 到 12 条祈使式步骤的列表使用 `update_steps`。如果清单少于 3 项或多于 12 项，就把列表留在回复中，并在每个阶段更新它。 |
| 运行另一个 pstack 技能（`/name` 或 “the **name** skill”） | 对 `<pstack>/skills/<name>/SKILL.md` 执行 `read_file` 并遵循它。当你让用户输入某个技能时，插件安装写 `/pstack:<name>`，独立技能安装写 `/<name>`。 |
| `/loop` | 使用 `schedule`：一次性定时器传 `DurationSeconds`，周期性的 cron 传 `CronExpression`；也可以使用 `/schedule` 斜杠命令。 |
| `control-ui` | 内置的 `browser` 子代理（`/browser`），用于 Web UI 检查、截图以及控制台或网络检查。需要时使用 Playwright 或 CDP。 |
| `control-cli` | `run_command`。交互式 TUI 使用 tmux 或 PTY。 |
| `create-skill` | 内置的 `agy-customizations` 技能（`/agy-customizations`），或遵循 agentskills.io 上的 Agent Skills 格式。 |
| `Grep`、`Glob` | 会话提供内置搜索工具时使用它们，否则用 `run_command` 运行 `rg`。 |

## 子代理字段

| Cursor | Antigravity |
| --- | --- |
| `subagent_type: generalPurpose` | `TypeName: "self"`。它继承父代理的工具集和系统提示词。 |
| `poteto-agent` | 用 `TypeName: "self"` 派生 `invoke_subagent`。让 `Prompt` 以 `"Read <pstack>/skills/poteto-mode/worker.md before anything else."` 开头，接着是 `"Read <pstack>/skills/poteto-mode/SKILL.md in full, including its Principles section, before any work."` |
| `comment-sicko` | 插件安装时，`comment-sicko` 作为捆绑智能体加载（`TypeName: "comment-sicko"`）。否则用 `TypeName: "self"` 派生，并把 `<pstack>/skills/no-comments/references/comment-sicko.md` 原文交给它，然后给出范围。 |
| `readonly: true` | `TypeName: "research"`。它运行在只读沙箱中，没有网络访问。当任务需要 MCP 工具或网络访问但不能改文件时，使用 `TypeName: "self"`，告诉它不要编辑文件，之后检查 `git status`。 |
| `readonly: false` | `TypeName: "self"`。它保留写入工具、shell 访问和 MCP 服务器。 |
| `environment: "cloud"` | 隔离克隆用 `Workspace: "branch"`，共享仓库存储的隔离工作副本用 `Workspace: "share"`。指明工作进程要检出的分支或提交。 |
| `environment: "local"` | `Workspace: "inherit"`（默认）。 |
| `cloud_base_branch: <b>` | 把 `Workspace` 设为 `"branch"` 或 `"share"`，并告诉子代理先检出 `<b>`。 |
| `run_in_background: true` | 省略。`invoke_subagent` 始终在后台运行，并在完成时通知你。不要轮询。 |
| `resume` | 遵循 poteto-mode 默认使用全新子代理的做法。当任务必须复用活跃或空闲的子代理时，用 `send_message` 给它的 `conversationId` 发消息，而不是调用 `invoke_subagent`。 |
| `file_attachments` | 在 `Prompt` 中列出文件路径。 |

## 模型

`invoke_subagent` 只接受四个 `Model` 层级：`"inherit"`、`"flash_lite"`、`"flash"` 和 `"pro"`。绝不要把 Cursor slug 或 `agy models` slug 传给 `invoke_subagent`。

| Cursor | Antigravity |
| --- | --- |
| `auto` 或 `inherit-parent` | `Model: "inherit"`，或省略 `Model`。 |
| 前沿模型的代码、判断和文字（`claude-opus-*`、`claude-fable-*`、`gemini-4-neon-xhigh`） | 父代理运行前沿模型时用 `Model: "inherit"`，否则用 `Model: "pro"`。 |
| 快速或轻量的批量工作，例如切分对话记录 | `Model: "flash"` 或 `Model: "flash_lite"`。 |
| `pstack-models.mdc` 规则，即 `~/.cursor/rules/pstack-models.mdc` | `~/.agents/pstack-models.md`。任务开始时如果它存在，就读取它。用上面的行把其中列出的每个模型映射到 Antigravity 层级。 |

对于评审小组（`arena` 和 `interrogate`），`invoke_subagent` 选择的是层级，而不是特定供应商的 slug。小组运行能提供独立的视角，但不保证来自不同的模型供应商，也不保证有跨供应商的评判者。要说明这一限制，并且除非确实运行了不同的模型，否则跳过依赖供应商的交叉评判。运行 `agy models` 可以列出账户下确切的模型 slug。在无头 CLI 运行中，用 `agy -p --model <slug> --effort <level>` 传入 slug。显式的 `/swarm` 会话支持通过 `swarm` 工具为每个工作进程固定 `model`。只有当用户调用了 `/swarm` 或 swarm 处于活跃状态时才调用 `swarm`。

## setup-pstack

`invoke_subagent` 选择的是层级（`inherit`、`flash_lite`、`flash` 或 `pro`），而不是 `agy models` 的 slug。按以下调整遵循 `setup-pstack`：

- 检测。为 `invoke_subagent` 检测到的值是四个层级（`inherit`、`flash_lite`、`flash`、`pro`），再加上 `inherit-parent` 和 `auto`。绝不把 Cursor slug 或 `agy models` slug 写入设置文件。
- 默认值。把角色保留为 `inherit-parent`，让子代理继承会话模型；或者当用户想要层级覆盖时，把角色映射到层级。绝不要声称 `~/.agents/pstack-models.md` 能在 `invoke_subagent` 上固定特定供应商。
- 写入。写入 `~/.agents/pstack-models.md`，不要 frontmatter，然后依次写注释行、`# defaults: 3` 行、`# budget` 行，以及第 5 步中每个角色一行。覆盖整个文件。

## 路径

| Cursor | Antigravity |
| --- | --- |
| `.cursor/skills/` | 工作区根目录及向上直到仓库根目录的各级祖先目录中的 `.agents/skills/`（`.agent/skills/` 是旧写法）。 |
| `~/.cursor/skills/` | `~/.gemini/config/skills/`，Antigravity App 和 Antigravity CLI 共用。Antigravity CLI 还会读取 `~/.gemini/antigravity-cli/skills/` 和 `~/.gemini/skills/`。 |
| `~/.cursor/plugins/`、`.cursor-plugin/plugin.json` | 全局安装用 `~/.gemini/config/plugins/`，工作区安装用 `.agents/plugins/`。插件清单使用 `plugin.json` 或 `.antigravity-plugin/plugin.json`。 |
| `.cursor/rules/*.mdc`，始终应用的规则 | 始终生效且没有 frontmatter 的规则使用 `AGENTS.md` 或 `GEMINI.md`，全局规则用 `~/.gemini/AGENTS.md` 和 `~/.gemini/config/AGENTS.md`。规则文件也可以放在 `.agents/rules/*.md`（工作区）和 `~/.gemini/config/rules/*.md`（全局），带 YAML frontmatter（`trigger` 设为 `always_on`、`model_decision`、`glob` 或 `manual`）。Antigravity 忽略 `.mdc` 文件。 |
| 自定义子代理（`agents/*.md`） | 工作区智能体放在 `.agents/agents/<name>.md`，全局智能体放在 `~/.gemini/config/agents/<name>.md`，插件智能体放在 `<plugin>/agents/<name>.md`。 |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | 该文件在本地存在时用 `<pstack>/<path>`。读取本地副本，绝不抓取。用户需要链接时给出这个 URL。 |
| 位于 `~/.cursor/projects/<slug>/agent-transcripts/` 的对话记录 | `<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl`（精简版）和 `transcript_full.jsonl`（完整版）。`<appDataDir>` 对 Antigravity CLI 是 `~/.gemini/antigravity-cli`，对 Antigravity App 和 Antigravity IDE 是 `~/.gemini/antigravity`。运行 `agy conversations list` 列出已保存的对话。只读取当前活跃工作区的会话。 |

## 仅 Cursor 有的功能

Antigravity 没有 Cursor Automations、Bugbot、Cursor 云智能体或内置 PR 工具。当某个步骤需要其中一项时，在回复中写一行 `Skipped in Antigravity: <step>. <reason>.`，然后继续下一步。不要停下、询问或重试。当后面的步骤需要被跳过步骤产生的产物时，例如 URL 或密钥，留一个占位符并在这行里点明它。

| Cursor | Antigravity |
| --- | --- |
| Cursor Automations：例程、`update_state` 例程调用、`api2.cursor.sh/automations` webhook、例程唤醒以及 `SendToUser` 密钥请求 | 用该行跳过。 |
| Bugbot | GitHub PR 上的 Bugbot 评论是普通的评审讨论串，所以用 `gh` 对它们分诊。跳过启动、等待或配置 Bugbot 的步骤。 |
| Cursor 云智能体 | `environment: "cloud"` 映射为 `Workspace: "branch"` 或 `"share"`，见“子代理字段”。跳过需要 Cursor 云仪表盘或云端机器的步骤。 |
| 内置 PR 工具 | 使用该步骤给出的代码托管平台命令，例如 `gh pr create`。这不属于跳过，所以不要写那一行。 |
