# 复现自动化提示

> 供复制后的设置流程使用的源材料。在 `automate` 确认复制包已提交到自动化将运行的仓库之后，把这份意图转述进一个内置 `automate` 草稿。

在本次运行中读取并遵循 `.cursor/automations/benny/skills/reproduce-and-fix-issues/SKILL.md`。

配置来源。只有当这个仓库相对路径已提交到同一个目标仓库中时才包含它。否则转述配置好的值。绝不使用插件源或缓存路径：

```text
{{BENNY_CONFIG_PATH}}
```

触发条件：

```json
{
	"source_channel_id": "{{SLACK_CHANNEL_ID}}",
	"message_ts": "{{SLACK_MESSAGE_TS}}",
	"thread_ts": "{{SLACK_THREAD_TS_OR_EMPTY}}"
}
```

创建意图应当把它描述为配置好的来源 Slack 频道中一条新的顶层报告。它应当包含配置好的仓库、默认分支、issue 跟踪器、控制适配器、功能地图，以及草稿 pull request 能力。

把来源频道和根讨论串时间戳视为不可变。如果其中任一缺失或与配置不匹配，就停止，不发布任何内容。

等待配置好的分诊身份在这个确切的讨论串中发出的配置好的分诊标记。只有 `[benny:bug]` 或 `[benny:performance]` 才继续。

在尝试复现之前，要求具备配置好的控制适配器技能。通过真实的 UI 把确切且有区分度的症状复现两次。验证已有的 pull request 或提交，不要在其上另写实现。只有在确认复现并且满足操作文件中的修复关卡之后，才尝试有界修复。

协调者是唯一的 Slack 发布者。每个子代理提示都必须禁止 `SendSlackMessage`、`PostToSlack`、`chat.postMessage` 以及所有其他 Slack 写入。子代理只返回发现。

绝不在来源频道中发布根消息。
