# 同步上游镜像

> **中文 fork 注意：** 本文保留并翻译自 `backnotprop/pstack` 的原镜像维护说明。这里描述的是原镜像如何跟踪 [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack)，直接照做会覆盖中文译文。中文 `main` 已按 [LOCALIZATION.md](./LOCALIZATION.md) 独立维护；本地 `upstream` 只作原始基线对照。同步上游时，应先审阅上游差异，再把改动合入中文 `main` 并重放译文，不能直接执行下面的覆盖步骤。

原仓库镜像 [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack)，并加入了自己的改动：`README.md` 顶部内容，以及部分技能中面向不同 harness 的改写。

两个分支用来保护这些改动：

- `upstream` 原样保存 Cursor 的文件，不含本地改动。
- `main` 是 `upstream` 加上这个镜像的改动。

不要把 Cursor 的文件直接复制到原镜像的 `main`，那会抹掉本地改动。

## 步骤

1. 把 Cursor 最新的 `pstack/` 目录复制到 `upstream` 分支：

   ```bash
   git clone --depth 1 --filter=blob:none --sparse https://github.com/cursor/plugins.git /tmp/cursor-plugins
   git -C /tmp/cursor-plugins sparse-checkout set pstack
   git switch upstream
   rsync -a --delete --exclude .git --exclude MIRROR.md /tmp/cursor-plugins/pstack/ ./
   git add -A
   git commit -m "upstream: cursor/plugins/pstack @ $(git -C /tmp/cursor-plugins rev-parse --short HEAD)"
   ```

2. 把它合入 `main`。Git 只应用上游发生的变化，并保留镜像自己的改动：

   ```bash
   git switch main
   git merge upstream
   ```

   出现冲突，说明 Cursor 改了原镜像也改过的行。保留 Cursor 的新含义，再把措辞改回适合跨 harness 的表达。

   同时保留 `README.md` 的「上游镜像做了哪些改动」中列出的社区修复，除非 Cursor 已发布同样的修复；此时采用 Cursor 的版本，并从列表中移除该项。

   这里只带走缺陷修复。改变技能给 Agent 的指令的 PR（例如新增风格规则）应提交到上游 `cursor/plugins`，不接受到本镜像。

3. 刷新内置的 Comment Sicko 提示词，再检查有没有新引入只适用于 Cursor 的指令：

   ```bash
   cp agents/comment-sicko.md skills/no-comments/references/comment-sicko.md
   git diff upstream@{1} upstream -- skills | grep -nE '\.cursor/|agent-transcripts|cursor-team-kit|create-skill|Task'
   ```

   新命中的内容按现有改法处理。`skills/poteto-mode/SKILL.md` 的 Harness 一节列出了名称映射。

   然后给 Codex 加显式调用标记。Codex 会忽略 `disable-model-invocation: true`，改为读取 `agents/openai.yaml`，所以这个脚本会为每个带标记的技能写这个文件，并删掉已不再带标记的技能所对应的旧文件：

   ```bash
   python3 mirror-assets/codex-policy.py
   ```

4. 在 `SYNC-LOG.md` 顶部新增一行，写明日期、上游版本和结果。上游没有变化时也记一行。

5. 推送两个分支：

   ```bash
   git push origin main upstream
   ```

## 中文 fork 的维护方式

本 fork 的 `origin` 是 `https://github.com/luxiaosen1995/pstack`，只把 `main` 作为发布分支；它在中文语料上继续提供 DSH 原生适配。`upstream` 保持原样，不写入译文或 DSH 改动，也不参与本次推送。中文复刻范围见 [LOCALIZATION.md](./LOCALIZATION.md)，当前安装与使用见 [README](./README.md)；原来的 `MIRROR.md` 上游同步步骤不能直接用于覆盖中文版或 DSH 适配。
