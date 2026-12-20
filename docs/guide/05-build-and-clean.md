# 实现改动并清理差异

实现类操作手册共享同一条纪律：说出你观察到了什么，让操作手册去要求证据。本页展示每种常见实现任务该在提示词里写什么，以及让差异保持可评审的清理习惯。

## 用你已知的信息为每种实现操作手册写提示词

缺陷提示词陈述症状，并要求先复现：

```text
/poteto-mode 这个命令在重试后会输出两条记录。先复现，再修复并验证。
```

功能提示词陈述行为，以及哪些东西绝不能变：

```text
/poteto-mode 加一个 --json 标志。文本输出保持逐字节一致。验证这两种形式。
```

重构提示词在结构变动之前先固定行为：

```text
/poteto-mode 把解析重构进一个模块，零行为变化。先记录当前输出，之后证明它没有变化。
```

性能提示词陈述测量结果，而不是印象：

```text
/poteto-mode 在这个 fixture 上启动耗时 1.8 秒。追踪它，修复测出来的原因，给我看前后对比。
```

这些提示词各自路由到对应的操作手册（[缺陷修复](../../skills/poteto-mode/playbooks/bug-fix.md)、[功能开发](../../skills/poteto-mode/playbooks/feature.md)、[重构](../../skills/poteto-mode/playbooks/refactoring.md)、[性能问题](../../skills/poteto-mode/playbooks/perf-issue.md)），操作手册会补上你没写的步骤：修复前先复现，实现前先说明数据形态，重构前先固定行为，优化前先做性能剖析。

如果要持续改进某一个数字，还有[爬山（Hillclimb）操作手册](../../skills/poteto-mode/playbooks/hillclimb.md)。给它指标、目标和尝试次数下限，它会用冻结的测量工具链一次循环一个假设。它保留胜出的改动，回退其余一切。

两个性能操作手册都会对它们的数字运行 [`/benchmark-checklist`](../../skills/benchmark-checklist/SKILL.md)。性能问题操作手册会核验它的基线以及之后每一个数字，爬山操作手册会在冻结测量工具链之前核验它。[验证并交付](./06-verify-and-ship.md#用-benchmark-checklist-核验实测数字)介绍了什么时候该由你自己输入它。

有时你想在任何修复之前先知道原因。对于活跃的症状，例如泄漏、CPU 空转或视觉异常，[运行时取证操作手册](../../skills/poteto-mode/playbooks/runtime-forensics.md)会对运行中的进程进行插桩。对于你已经捕获的 profile，[追踪取证操作手册](../../skills/poteto-mode/playbooks/trace-forensics.md)会读取该产物，并把热点帧映射到源码。两者都返回诊断，而不是修复：

```text
/poteto-mode 这是慢启动的 cpuprofile。告诉我时间花在哪里，对应哪些源码行。先不修复。
```

## 用 `/tdd` 先写会失败的测试

当缺陷有一条便宜的本地测试路径时，整个提示词可以只有两个字：

```text
/tdd 实现
```

在上文语境中，这就够了。[`/tdd`](../../skills/tdd/SKILL.md) 会写出最小的、因预期原因而失败的测试，然后修复，再重跑测试。如果某个测试需要大范围的测试框架（harness）搭建或脆弱的 mock，技能会说明这一点，并改用最接近的可执行检查。不要在一个真实命令能提供更强证据的地方强行写测试。

## 按名称加载 TypeScript 规则

[`typescript-best-practices`](../../skills/typescript-best-practices/SKILL.md) 把类型系统原则转化为具体规则：可辨识联合、边界处的 `unknown`、穷尽的变体、由 schema 派生的类型。它不会自动加载，所以当任务涉及 `.ts` 或 `.tsx` 文件时，输入 `/typescript-best-practices`。

## 提交之前先清理

[创建 PR 操作手册](../../skills/poteto-mode/playbooks/opening-a-pr.md)会在每次提交前对差异运行 `/deslop`，poteto-mode 则会把 [`/unslop`](../../skills/unslop/SKILL.md) 应用到 PR 描述和提交信息正文上。`/deslop` 随 `cursor-team-kit` 插件发布，不在 pstack 中。如果你没有它，就用平实的语言要求同样的结果：移除叙述性注释、缺乏依据的防护、已死的兼容路径以及无关的改动。

对于文字，`/unslop` 接收一个目标以及你有的任何额外规则：

```text
/unslop 这次的 readme 改动，不要用长破折号
```

你会形成自己的简写。技能同样能准确读出“unslop 一下那个，收紧一点”这类简短提示词的意图。

## 用 `/no-comments` 剥离注释

注释需要单独过一遍，而且不能交给写下它们的智能体。作者会像你维护自己的注释那样维护它的注释。所以在评审之前，把它们交给一双全新的眼睛：

```text
/no-comments 这个差异
```

[`/no-comments`](../../skills/no-comments/SKILL.md) 会启动 [Comment Sicko](../../agents/comment-sicko.md)，一位只读评审者，持有一份很短的保留清单：许可证头、公共 API 上的文档注释、解释代码无法表达之事的链接、由你无法改变的外部依赖所强制的行为。其余一律删除。你自己代码里的意外没有这种豁免。注释会作为一个重构标记返回，`/no-comments` 会从根因处修复它接受的标记。当一条注释声称某个约束是“请勿删除”时，技能会提议把这个声称编码为类型、测试或 lint。无论哪种方式，注释都会被移除。

分工值得理清。`/deslop` 清除代码里的废话，`/unslop` 清除文字里的废话，`/no-comments` 把注释交给没有写它的评审者。

**陷阱：** 清理不是可选的润色。一份带有叙述性注释和防御性死代码的差异，在评审者眼里就是未完成；而多余的代码正是下一个缺陷的藏身之处。如果差异显得注水，在提交前就说 `deslop it`，不要等评审指出来再说。

下一页：[验证并交付](./06-verify-and-ship.md)。
