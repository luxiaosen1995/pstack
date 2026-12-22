# pstack 简体中文版说明

本仓库最初是 [`backnotprop/pstack`](https://github.com/backnotprop/pstack) 的中文 fork，原项目来自 Poteto（Lauren Tan，社区常称“土豆姐”）维护的 [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack)。上游署名、MIT 许可证和 fork 关系保持不变。

在中文 fork 的基础上，当前仓库继续完成了 DeepSeek Harness（DSH）原生适配：输入栏图形选择器、按需 SkillProvider、自定义组合、确认所选、外侧预览与原生工具桥。产品入口、安装方式和边界见 [README](./README.md) 与 [DSH 适配器手册](./docs/harness/dsh.md)；本文、[MIRROR.md](./MIRROR.md) 与 [SYNC-LOG.md](./SYNC-LOG.md) 记录的是中文语料的复刻范围和上游镜像历史。

中文版基线是上游 `main` 的 `b5041504c48fc9b357237d79e1fb6ebcbfe277ce`（版本 `0.15.51`）。本地 `upstream` 分支保存原镜像基线 `68ba1e138bb080c90dfc3b6dd2805e80ea559bdf`，不随译文修改；`main` 是中文交付分支。

## 1. 中文版包含什么

- 文档、指南、适配器、镜像说明与技能内的全部提示词都已汉化，保持原有目录和文件名。
- 63 个 `SKILL.md`（60 个技能与 3 个休眠的自动化技能）的技能标识和调用方式不变；中文主要落在供人和模型阅读的说明与描述中。
- 项目脚本的注释和由项目自己生成的帮助、错误、报告、图表文案使用中文。脚本选项、退出码、字段名、内部枚举、状态名和机器可读输出不变。
- 上游安装命令中指向本仓库的地址改为 `luxiaosen1995/pstack`。Cursor／Claude 官方插件市场的命令仍指向上游，只安装上游英文版；安装本中文版请使用本文的入口。

## 2. 安装中文版

独立安装技能时，把仓库名换成本 fork：

```bash
npx skills add luxiaosen1995/pstack
```

Antigravity 可安装整个插件：

```bash
agy plugin install https://github.com/luxiaosen1995/pstack
```

Hermes Agent 一次安装一个技能：

```bash
hermes skills install luxiaosen1995/pstack/<技能名>
```

各 harness 的名称映射和限制见 [指南](docs/guide/README.md)与 [适配器文档](docs/harness/claude-code.md)。不要把命令中的 `<技能名>` 原样当成真实技能名。

## 3. 翻译口径

| 中文 | 对应原文 | 用法 |
|---|---|---|
| 技能 | skill | 一个带 `SKILL.md` 的能力目录 |
| 操作手册 | playbook | `poteto-mode` 按任务选择的工作流程 |
| 原则 | principle | `principle-*` 技能提出的约束 |
| 子代理 | subagent | 主代理派出的独立执行者 |
| 工作树 | worktree | Git 工作树，不是任意工作目录 |
| 适配器 | adapter / harness mapping | 把 Cursor 工具名映射到其他 harness |
| 外壳 | harness | Claude Code、Codex、Hermes 等运行智能体的程序 |
| 基准样本 | golden fixture | 测试用来比对的输入或预期输出 |

译文要保留原文的条件、范围、顺序、阈值和反例，不把建议改成强制要求，也不补写上游没有的保证。英文技术术语第一次出现时按需保留原文，之后用连贯的中文表达。

以下内容不翻译：

- 技能名、目录名、斜杠命令、工具名、模型名、CLI 参数、字段名、枚举值、退出码、文件名和 URL 路径。
- 代码标识符、API、配置结构、TLA+／Lean 的语法与领域符号、状态名、动作名、规则名和用户输入。
- TLC、Lean、GitHub 等外部程序自己的输出；它们不是本项目的文案。
- 第三方品牌、作者姓名、许可证正文；项目自己的图片中文字除外。

## 4. 验证与维护

日常修改提示词或文档后，至少检查相对链接、Markdown 格式和受影响的技能描述。改了脚本里的展示文案，还要运行相应测试并同步文档和项目自有快照；不能通过放宽或删除断言来掩盖不兼容。

上游更新时不要直接照抄 `MIRROR.md` 的覆盖步骤。先比较 `source/main`、本地 `upstream` 与 `main`，把上游改动合并进中文版并保留译文；新增英文文案要补译，机器标识仍按上面的边界保留。中文主线是独立维护的分支，后续同步需要重新处理译文。

许可证和原始出处见 [LICENSE](LICENSE) 与 [README](README.md)；镜像历史见 [MIRROR](MIRROR.md) 和 [同步日志](SYNC-LOG.md)。
