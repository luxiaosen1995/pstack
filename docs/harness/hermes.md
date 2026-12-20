# Hermes Agent 中的 pstack

pstack 的技能使用 Cursor 的工具名。在 [Hermes Agent](https://github.com/NousResearch/hermes-agent) 中，每个会话读一次本文件，然后用下面的表格映射技能中的每个 Cursor 名称。`<pstack>` 指包含 `skills/` 和 `docs/` 的文件夹。如果某个 Cursor 字段在表中没有对应行，就丢弃它并说明。绝不传递工具 schema 会拒绝的字段或值。

用 `hermes skills install luxiaosen1995/pstack/<name>` 从本仓库安装技能，每次安装一个名称。要改为从克隆运行整个仓库，把它的 `skills/` 文件夹加入 `config.yaml` 中的 `skills.external_dirs`，Hermes 就会原地加载每个技能。

Hermes 会忽略 `disable-model-invocation: true`，因此每个已安装的 pstack 技能都会出现在始终注入的技能索引中，Hermes 可能会自行路由到它。只安装你想要的技能，而不是全部安装；用 `hermes skills config` 关掉其余的；如果 pstack 的描述在句子中间被截断，就调高 `skills.index_desc_limit`（默认 60）。

## 工具

| Cursor | Hermes |
| --- | --- |
| `Task` | `delegate_task`。`tasks` 中每个工作进程对应一个条目，包含 `goal`、`context` 和可选的 `output_schema`。`action: "steer"`、`"stop"` 和 `"continue"` 用于驱动运行中或已完成的子代理。 |
| `AskQuestion` | `clarify`，`questions` 是一个列表。它在 `hermes chat -q`、cron 和其他无人值守运行中不存在，所以用纯文本提问，或遵循自主运行规则。 |
| 打开待办列表，或把步骤复制到待办列表工具 | `todo_list` 是一个延迟加载的工具：用 `tool_search` 找到它，用 `tool_describe` 加载它的 schema，然后通过 `tool_call` 调用它。它不在启动时的工具列表中，所以除非走 `tool_search`，否则“打开待办列表”的步骤会被跳过。 |
| 运行另一个 pstack 技能（`/name` 或 “the **name** skill”） | 对已安装的技能用 `skill_view(name)`，或对 `<pstack>/skills/<name>/SKILL.md` 用 `read_file`。Hermes 没有用于技能的斜杠命令，所以当你让用户运行某个技能时，写“使用 **name** 技能”。 |
| `Grep`、`Glob` | `search_files`，`target` 用 `"content"` 或 `"files"`。 |
| `/loop` | `cronjob_manage`（延迟加载，通过 `tool_search` 到达），或者在终端里用 `hermes cron add`。 |
| `control-ui` | Web UI 用 `browser_exec`，桌面用 `computer_use`。 |
| 读取文件、编辑文件、运行命令 | `read_file`、`write_file`、`patch`、`terminal`。`execute_code` 运行 Python，在循环中调用这些工具。 |

## 子代理字段

| Cursor | Hermes |
| --- | --- |
| `subagent_type: generalPurpose` | 省略。`delegate_task` 只有一种子代理。把角色写进 `goal` 和 `context`。 |
| `poteto-agent`、`comment-sicko` | Hermes 没有智能体文件。把该智能体的规则粘贴到子代理的 `context` 中，并保留指向 `<pstack>/skills/poteto-mode/worker.md` 的启动行。 |
| `readonly: true` | 没有这个字段。在简报中写“不要编辑文件”，之后检查 `git status`。 |
| `readonly: false` | 默认值。 |
| `environment: "cloud"` | 没有云智能体。在本地用自己的工作树运行工作进程：`hermes -w`，或者在调用前执行 `git worktree add` 并在简报中点明路径。 |
| `cloud_base_branch: <b>` | 告诉工作进程先检出 `<b>`。 |
| `run_in_background: true` | 省略。没有消费者时，子代理本来就在后台运行，结果会作为之后的一条消息回来。 |
| `resume` | 用 `action: "continue"` 并附上子代理的 `subagent_id`，这会恢复它自己的对话。 |
| `file_attachments` | 在简报中列出路径。`images` 接收子代理必须看到的图片路径。 |

有四条 Hermes 限制会改变扇出（fan-out）的含义，所以在 `swarm`、`arena` 或 `interrogate` 承诺 N 个工作进程之前，请先读一读：

- `delegation.oneshot_max_children` 默认把一次性运行（`hermes chat -q`）的子代理上限设为 2。要求更多时，整个调用会在任何工作进程启动之前失败并报出 "Delegation budget for this one-shot run is exhausted"，所以扇出规模不要超过上限，并说明实际运行了多少个工作进程。
- `delegation.max_concurrent_children` 默认把并行度上限设为 3。超过这个数量的任务仍会分批运行。
- `delegation.subagent_auto_approve` 默认为 false，所以子代理中的危险命令会被自动拒绝，工作进程会报告被阻塞。给工作进程只读的视角，或者由用户为可信的批量工作把它设为 true。
- `approvals.single_query_mode` 的值是 deny，所以同样的拦截也会命中 `-q` 运行的主循环。像 `python -c` 这类被标记的命令在那里会失败。把探针写入文件，然后运行该文件。

## 模型

| Cursor | Hermes |
| --- | --- |
| `claude-<family>-<version>-<effort>[-fast]`，例如 `claude-opus-5-5-xhigh` | `delegate_task` 没有按调用设置的 model 或 effort 字段。除非 `delegation.provider` 和 `delegation.model` 在 `config.yaml` 中固定了模型，否则子代理继承父代理的模型。 |
| 每个角色使用不同的模型（`arena` 运行者、`interrogate` 评审者） | 需要 `advanced-delegation` 插件，它增加了模型路由（`delegation.backend: model_map`）和配置文件路由（`delegation.backend: profile_routes`）。没有它，每个角色都运行在父代理的模型上，所以要说明烘焙对比或评审小组是单模型的。 |
| `auto` 或 `inherit-parent` | 默认值。派生时不指明模型。 |
| `pstack-models.mdc` 规则，即 `~/.cursor/rules/pstack-models.mdc` | `~/.agents/pstack-models.md`，这是 pstack 已经为其他外壳使用的路径。Hermes 不会把它加载进会话，所以当技能需要某个角色的模型时要读取它。 |
| 角色值 `<model> <effort>` | Hermes 的模型 id，例如 `claude-opus-5-5[1m]`，或未配置路由时的 `inherit-parent`。 |

## setup-pstack

按以下调整遵循它的步骤：

- 检测。用 `hermes config get` 从 `config.yaml` 读取 `model.default` 和 `delegation` 块，或者用 `hermes model` 打开选择器。如果没有安装 `advanced-delegation`，每个角色都只有一条路由，所以在每一行写 `inherit-parent`，并在注释中说明原因。
- 写入。写入 `~/.agents/pstack-models.md`。保留注释行、`# defaults: 3` 行，以及每个角色一行。绝不把角色行写入 `AGENTS.md`、`CLAUDE.md` 或 `config.yaml`。
- 绝不手工编辑 `config.yaml`。使用 `hermes config set <key> <value>`。

## 路径

| Cursor | Hermes |
| --- | --- |
| `.cursor/skills/`、`~/.cursor/skills/` | `$HERMES_HOME/skills/<category>/<name>/`，其中 `$HERMES_HOME` 是 `~/.hermes` 或 `~/.hermes/profiles/<name>/`。列在 `skills.external_dirs` 中的共享文件夹也会加载。 |
| `.cursor/rules/*.mdc`，始终应用的规则 | 项目中的 `AGENTS.md`、`.hermes.md` 或 `CLAUDE.md`。Hermes 从不读取 `.mdc` 文件。 |
| 仓库本地的技能 | `<root>/.hermes/skills/` 和 `<root>/.agents/skills/`，只有在执行 `hermes skills trust <root>` 之后才会加载。 |
| `~/.cursor/plugins/`、`.cursor-plugin/plugin.json` | `$HERMES_HOME/plugins/`，用 `hermes plugins install` 安装。这里的根 `plugin.json` 不是 Hermes 插件。 |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | 该文件存在时用 `<pstack>/<path>`。读取本地副本，绝不抓取。用户需要链接时给出这个 URL。 |
| 位于 `~/.cursor/projects/<slug>/agent-transcripts/` 的对话记录 | `$HERMES_HOME/state.db`，一个带全文搜索的 SQLite 存储。用延迟加载的 `session_search` 工具读取它，或者用 `hermes sessions list` 和 `hermes sessions export <id>`。 |

## 仅 Cursor 有的功能

Hermes 没有 Cursor Automations、Bugbot、Cursor 云智能体或内置 PR 工具。当某个步骤需要其中一项时，在回复中写一行 `Skipped in Hermes: <step>. <reason>.`，然后继续下一步。不要停下、询问或重试。当后面的步骤需要被跳过步骤产生的产物时，例如 URL 或密钥，留一个占位符并在这行里点明它。

| Cursor | Hermes |
| --- | --- |
| Cursor Automations：例程、`update_state` 例程调用、`api2.cursor.sh/automations` webhook、例程唤醒以及 `SendToUser` 密钥请求 | 用该行跳过。周期性任务是 `cronjob_manage`，事件驱动的运行是 Hermes webhook 路由，但两者都不是例程。 |
| Bugbot | GitHub PR 上的 Bugbot 评论是普通的评审讨论串，所以用该步骤给出的代码托管平台命令对它们分诊。当 PR 没有 Bugbot 检查或评论时，跳过启动、等待或配置 Bugbot 的步骤。 |
| Cursor 云智能体 | `environment: "cloud"` 映射为本地工作树，见“子代理字段”。跳过需要云智能体本身的步骤，例如它的仪表盘状态或它自己的机器。 |
| 内置 PR 工具 | 使用该步骤给出的代码托管平台命令，例如 `gh pr create`。这不属于跳过，所以不要写那一行。 |
