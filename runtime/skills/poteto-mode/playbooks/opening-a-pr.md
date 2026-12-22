### 创建 PR（Opening a PR）

在其他每份操作手册的末尾调用。

从基于主干的 git 工作树中工作，别把无关工作混进来。重排成小而可落地的提交。提交前用 `cursor-team-kit` 的 `/deslop` 扫一遍 diff。

标题：`type(scope): subject`，当某个真实符号承载了改动时就写出它。正文：一份 40 行以内的一分钟简报，按顺序使用这些 `##` 标题，空的小节省略：`## Why`、`## What changed`、`## Scope`、`## Tradeoffs`（只写评审者否则会追问的被否决备选方案）、`## Blast Radius`、`## Verification`。

后续事项按基线分支堆叠。通过本次运行的 PR 工具以 `draft: false` 打开可评审的 PR。没有该工具时，用 `gh pr create`（不加 `--draft`）；当 Origin 的 CLI 能解析仓库时，用 `origin pr create --status open`。创建 PR 不会启动照看。
