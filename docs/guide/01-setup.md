# 安装并配置 pstack

本页介绍如何安装插件、选择 pstack 使用的模型，并运行你的第一个任务。配置只需一条命令加一段简短的对话。

## 安装插件

在 Cursor 对话中运行：

```text
/add-plugin pstack
```

Cursor 会确认插件已安装。这条命令从 Cursor 官方市场安装的是上游英文版 pstack，不包含本中文 fork 的译文。要安装本中文版，请使用 [LOCALIZATION.md](../../LOCALIZATION.md) 中的安装入口（例如 `npx skills add luxiaosen1995/pstack`）。

在 Claude Code 中，先运行 `/plugin marketplace add cursor/plugins`，再运行 `/plugin install pstack@cursor-plugins`。这些市场命令安装的同样是上游英文版，不含本中文版的译文。Claude Code 会给插件命令加前缀，因此本指南中的每条命令在 Claude Code 里都要加 `pstack:` 前缀，例如 `/pstack:setup-pstack`，它会把模型规则写入 `~/.claude/rules/pstack-models.md`。[Claude Code 适配器](../harness/claude-code.md)说明了其他差异。

## 选择模型

运行：

```text
/setup-pstack
```

[`/setup-pstack`](../../skills/setup-pstack/SKILL.md) 会检测你有权限使用的模型，询问推理预算，向你展示每个角色（代码委派、判断、评审小组），并询问你想要什么。回答这些问题即可。它会写入 `~/.cursor/rules/pstack-models.mdc`，这是一小段规则，每个 pstack 技能都会读取它。

默认配置与 `large` 预算相同。代码、文案和判断由 Opus 5.5 以 `xhigh` 推理级别运行，评审小组和 swarm 工作进程以 `high` 运行。没有任何角色的运行级别高于 `xhigh`。在评审小组之外，只有你为某个任务点名 Fable 5.2，或同一需求用 Opus 5.5 运行两次都未通过检查时，才会使用 Fable 5.2。`medium` 会把每个角色降低一级，`small` 降低两级，两者都会消耗更少的 token。

你只需覆盖自己在意的部分。规则中没有写到的角色会沿用技能的默认值。要恢复默认值，删掉该角色那一行。重新运行 `/setup-pstack` 时，模型与默认值不同的角色都会被保留。当默认值发生变化时，在变化之前写下的规则仍会固定旧默认值，直到你再次运行 `/setup-pstack`。该次运行会替换它能识别出的旧默认值，告诉你替换了哪些，并保留你的其他选择。要移除它无法识别的固定项，请先删掉该角色那一行或整个文件。

你也许想知道使用 Auto 时会发生什么。把某个角色设为 `inherit-parent` 或 `auto`，pstack 就会省略子代理的 `model` 字段，让子代理继承你父对话的模型。这两个值含义相同，也都不是模型 slug。对于评审小组角色，该值是一个列表，每个条目运行一个子代理，因此列表长度决定小组规模。配置流程还会设置 `swarm workers`，即每个 `/swarm` 工作进程的默认模型，除非某场竞赛为每个分支分别指定了模型。

## 接受验证提议，或者不接受

配置结束时，`/setup-pstack` 会寻找在你的项目中证明应用行为的方法：要么是一个 `verify-*` 技能，要么是已有的验证工具（harness）。如果两者都找不到，它会询问一次是否用 [`/create-verification-skill`](../../skills/create-verification-skill/SKILL.md) 生成一个。

回答同意，它会写入 `.cursor/skills/verify-<app>/`，这是一个项目本地技能，教智能体像用户一样驱动你的应用。在交付之前，它会先证明该技能可用一次。回答不同意，配置流程会继续。你随时可以自行运行 `/create-verification-skill`。[验证并交付](./06-verify-and-ship.md#创建项目验证技能)有更深入的介绍。

如果你刚接触 pstack，建议同意。能检查自己工作的智能体会一直推进，直到检查通过；不能检查的智能体则会把每个结果都交还给你手工核对。在本指南的所有内容中，验证技能的回报最高。

接着，配置流程会询问一次是否用 [`/create-formal-verification-skill`](../../skills/create-formal-verification-skill/SKILL.md) 生成形式化验证技能，除非项目已经有一个。测试检查的是有人想到要写的用例；形式化验证技能则在声明范围内对每一种情况检查代码的一条关键性质，例如“一个任务绝不会同时运行两次”。如果你的代码涉及并发、重试、状态机或解析器——出错代价高，而测试很少触及出问题的那种情况——建议同意。否则就不同意，之后情况有变再运行它。[验证并交付](./06-verify-and-ship.md#用形式化验证技能证明一条性质)有详细介绍。

配置完成后，开始一个新对话。模型规则只对新会话生效。

## 控制成本

pstack 会在子代理和评审小组上消耗额外的 token。这是严谨性的代价。要少花一些：

- 重新运行 `/setup-pstack`，选择更小的推理预算或更便宜的模型。主对话使用强模型、代码角色使用更便宜更快的模型，是一个不错的组合。
- 把某个角色设为 `auto` 或 `inherit-parent`，让它使用对话自身的模型。
- 缩短评审小组列表。每个条目运行一个子代理。
- 把 `/poteto-mode` 留给需要严谨性的工作。小而明显的修改不需要它。

## 运行第一个任务

挑一个真实但小的任务，像向同事描述那样描述它：

```text
/poteto-mode 给这个命令加一个 --json 标志。文本输出保持逐字节一致。两种输出都要验证。
```

观察待办列表。它的开头几项是从匹配到的操作手册复制过来的步骤，对这个提示词来说就是功能开发操作手册。

从这里开始你可以像平常一样继续追问。想让 `/poteto-mode` 在整个对话中保持开启，请在 `/` 菜单中选择它时用 Option+Enter（Mac）或 Alt+Enter（Windows），而不是 Enter。这样它会成为 [Custom Mode](https://cursor.com/docs/skills#using-a-skill-as-a-custom-mode)，在每一轮都保留在上下文中，直到你退出该模式。Custom Mode 在 Agents Window 和 CLI 中可用。直接按 Enter 只会把技能附加到当前一条消息，随着对话推进它会逐渐淡出。

下一页：[通过 `/poteto-mode` 分派工作](./02-poteto-mode.md)。
