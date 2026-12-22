# benny

benny 为你提供两个用于 Slack issue 报告的 Cursor 自动化。一个分诊每份报告。另一个复现已确认的缺陷，并可能准备一个小型的草稿修复。

本目录中的文件是休眠的设置和自动化源文件。它们不会作为斜杠技能出现。

## 设置

1. 让 Cursor 阅读 [`FOR_AGENTS.md`](./FOR_AGENTS.md)，并指定目标仓库。
2. 让设置流程把整个目录合并到目标仓库的 `.cursor/automations/benny/`。它必须保留仅存在于目标位置的文件，并在遇到冲突时先评审，而不是覆盖本地修改。
3. 让设置流程在目标仓库的 `.cursor/settings.json` 中为共享依赖启用 pstack：

```json
{
	"plugins": {
		"pstack": { "enabled": true }
	}
}
```

4. 把用户自有的配置放在复制包之外，例如 `.cursor/benny/`。参照 [`configuration.example.yaml`](./templates/configuration.example.yaml) 和 [`feature-map.example.md`](./skills/reproduce-and-fix-issues/references/feature-map.example.md) 修改。
5. 在启用任一自动化之前，提交 `.cursor/settings.json`、`.cursor/automations/benny/` 以及任何不含密钥的配置。
6. 审阅每个新的自动化草稿，或在编辑器中更新现有自动化。然后发送一份无害的测试报告，并验证每条来源频道的帖子都留在原讨论串中。
