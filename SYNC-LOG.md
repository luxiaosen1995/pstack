# 同步日志

每次对照 [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack) 的检查记录，最新在前。上游没有变化时也会记一条。

| 日期 | 上游版本 | 结果 |
|---|---|---|
| 2026-12-19 | 0.15.51 @ `aa9d1df` | README 按请求更新：在顶部 SVG（亮、暗两版）加入 Hermes Agent，在 `+ other agents` 上方新增一行；同时更新顶部图的替代文本和「安装」一节，加入 `hermes skills install` 命令及指向 `docs/harness/hermes.md` 的链接。在一次性临时主目录中测试了 `npx skills add -a hermes-agent`（安装到 `~/.hermes/skills/`）。`mirror:end` 以下的上游 README 未改。 |
| 2026-12-19 | 0.15.51 @ `aa9d1df` | 合并 #34（0sahil）：支持 Hermes Agent。新增 `docs/harness/hermes.md`，并在 `skills/poteto-mode/SKILL.md` 的 Harness 一节加入 Hermes 条目，形式同 #29。映射来自作者五轮 Hermes 测试。Hermes 不支持逐次调用指定模型，所以各角色在父模型上运行，这也符合 12-17 的模型改动。试合并干净；codex-policy 检查 59 个技能、0 个过时。上游无变化。 |
| 2026-12-19 | 0.15.51 @ `aa9d1df` | 自 0.15.51 同步以来上游无变化。没有新的 issue 或 PR。#25 仍未精简；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-18 | 0.15.51 @ `aa9d1df` | 按请求检查。先拉取，origin 没有新的 README 改动。上游无变化，没有新的 issue 或 PR（#33 只收到作者自己的感谢）。#25 仍未精简；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-18 | 0.15.51 @ `aa9d1df` | 自 0.15.51 同步以来上游无变化。自 #32、#33 于 12-17 合并后，没有新的 issue 或 PR。#25 仍未精简；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-17 | 0.15.51 @ `aa9d1df` | 按请求把模型处理改为与具体 harness 无关。合并 #33（hanjukim）：`poteto-agent` 不再指定模型，未指定模型的派生在所有 harness 上都用父模型。把 #32 在 `setup-pstack` 的 Claude Code 映射推广为「Cursor 之外的模型值」：用模型族加推理强度、写成该工具接受的格式，模型族不能运行时用 `inherit-parent`。`poteto-mode` 的 Harness 一节新增 **Models** 条目（转换 slug，每次派生都传模型）；删去已过时的「poteto-agent 默认 Opus 5.5」理由。Antigravity 适配器删去「加载器会跳过 poteto-agent」的说法。上游 `docs/harness/claude-code.md` 保持原样。codex-policy 59 个技能，0 个过时。 |
| 2026-12-17 | 0.15.51 @ `aa9d1df` | 合并 #32（hanjukim）：在 Claude Code 中，`setup-pstack` 写入 `Agent` 工具接受的 `<model> <effort>` 值，而不是 Cursor slug。只改 `skills/setup-pstack/SKILL.md`，每句新增内容都限定在 Claude Code。试合并干净；codex-policy 59 个技能，0 个过时。README 新增对应社区修复条目。#33（删掉 poteto-agent 的 `model:` 行）留给所有者决定：它也会改变 Cursor 和 Antigravity 行为。上游无变化。 |
| 2026-12-17 | 0.15.51 @ `aa9d1df` | 自 0.15.51 同步以来上游无变化。没有新的 issue 或 PR。#25 仍未精简（自 12-03 无新提交）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-16 | 0.15.51 @ `aa9d1df` | 按请求检查。先拉取，origin 没有新的 README 改动。上游无变化，没有新的 issue 或 PR。#25 收到第三方 spaxe-dev 的赞成评审，但没有新提交，仍未精简。#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-16 | 0.15.51 @ `aa9d1df` | 自 0.15.51 同步以来上游无变化。没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-15 | 0.15.51 @ `aa9d1df` | 按请求检查。先拉取，origin 没有新的 README 改动。上游无变化，没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-15 | 0.15.51 @ `aa9d1df` | 自 0.15.51 同步以来上游无变化。没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-14 | 0.15.51 @ `aa9d1df` | 自 0.15.51 同步以来上游无变化。没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-13 | 0.15.51 @ `aa9d1df` | 自 0.15.51 同步以来上游无变化。没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-12 | 0.15.51 @ `aa9d1df` | 自 0.15.51 同步以来上游无变化。没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-11 | 0.15.51 @ `aa9d1df` | 自 0.15.51 同步以来上游无变化。没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-10 | 0.15.51 @ `aa9d1df` | 按请求检查。先拉取，origin 没有新的 README 改动。上游无变化，没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-10 | 0.15.51 @ `aa9d1df` | 自 0.15.51 同步以来上游无变化。没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-09 | 0.15.51 @ `aa9d1df` | 按请求检查（今天第二次）。先拉取，origin 没有新的 README 改动。上游无变化，没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-09 | 0.15.51 @ `aa9d1df` | 按请求检查。先拉取，origin 没有新的 README 改动。上游无变化，没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-08 | 0.15.51 @ `aa9d1df` | 自 0.15.51 同步以来上游无变化。没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-07 | 0.15.51 @ `aa9d1df` | 按请求检查。先拉取，origin 没有新的 README 改动。上游无变化，没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-07 | 0.15.51 @ `aa9d1df` | 自 0.15.51 同步以来上游无变化。没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-06 | 0.15.51 @ `aa9d1df` | 拒绝 #30（带固定 3,222 行上游清单的漂移检查器；它还移动了 README 分隔符和博客链接）。致谢后关闭；README 未改。上游无变化。 |
| 2026-12-06 | 0.15.51 @ `aa9d1df` | 自 0.15.51 同步以来上游无变化。没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-05 | 0.15.51 @ `aa9d1df` | README 按请求更新：在顶部 SVG（亮、暗两版）加入 Antigravity，在 `+ other agents` 上方新增一行；同时更新替代文本和「安装」一节，加入 `agy plugin install` 命令及指向 `docs/harness/antigravity.md` 的链接。在一次性临时主目录中测试了 `npx skills add -a antigravity`。`mirror:end` 以下的上游 README 未改。 |
| 2026-12-05 | 0.15.51 @ `aa9d1df` | 合并 #29（Kasakir-AI）：支持 Antigravity。新增 `docs/harness/antigravity.md`，并在 `skills/poteto-mode/SKILL.md` 的 Harness 一节加入 Antigravity 条目，正是 #25 所要求的范围。试合并干净；找到 60 个技能；codex-policy 有 59 个技能、0 个过时。Antigravity 的工具名和路径来自作者自己用 `agy` 的实测。上游无变化。 |
| 2026-12-05 | 0.15.51 @ `aa9d1df` | 自 0.15.51 同步以来上游无变化。没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-04 | 0.15.51 @ `aa9d1df` | 按请求检查。上游无变化，没有新的 issue 或 PR。#25 仍未精简（最后活动 12-03）；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-04 | 0.15.51 @ `aa9d1df` | 合并 #28（cig13zs）：`mirror-assets/codex-policy.py` 现在显式按 UTF-8 读写，不会再在 ASCII locale 下崩溃。在 main 上复现了崩溃并验证修复；输出不变（59 个技能、0 个过时）。上游无变化。 |
| 2026-12-03 | 0.15.51 @ `aa9d1df` | 已同步。上游新增 `/no-prose`（审计写给 Agent 的说明，把规则编码成检查，再靠盲测消融删掉其余内容）、更严格的 eval 手册控制，以及 /reframe 食谱。`playbooks/eval.md` 有一处冲突：采用上游版本，并在第 6 步保留镜像那套与 harness 无关的对话措辞。`/no-prose` 的清点现在也列出 Claude Code 和 `.agents/` 的规则与技能目录，并获得了对应的 Codex 文件。README 新增 `no-prose` 一行（依赖 `poteto-mode`、`principle-encode-lessons-in-structure`）。找到 60 个技能；codex-policy 59 个，检查干净。#25 作者已把 main 合入 PR 分支，但没有精简；#18 仍是草稿。 |
| 2026-12-03 | 0.15.50 @ `eb55343` | 自 0.15.50 同步以来上游无变化。没有新的 issue 或 PR。#25 已 13 天没有回复；#18 仍是草稿。 |
| 2026-12-02 | 0.15.50 @ `eb55343` | 今天按请求第二次检查。上游仍无变化，没有新的 issue 或 PR。#25 已安静 12 天；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-02 | 0.15.50 @ `eb55343` | 自 0.15.50 同步以来上游无变化。没有新的 issue 或 PR。#25 已 12 天没有回复；#18 仍是草稿。 |
| 2026-12-01 | 0.15.50 @ `eb55343` | 今天按请求第三次检查。上游仍无变化，没有新的 issue 或 PR。#25 已安静 11 天；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-01 | 0.15.50 @ `eb55343` | 今天按请求第二次检查。上游仍无变化，没有新的 issue 或 PR。#25 已安静 11 天；#18 仍是草稿；关注的上游 PR 无变化。 |
| 2026-12-01 | 0.15.50 @ `eb55343` | 自 0.15.50 同步以来上游无变化。没有新的 issue 或 PR。#25 已 11 天没有回复；#18 仍是草稿。 |
| 2026-11-30 | 0.15.50 @ `eb55343` | 已同步。上游收紧了 /statechart 技能的文字（SKILL.md 与 references/render.md，仅改措辞）。干净合并；除 Codex 文件外 statechart 仍与上游一致；README 未改；找到 59 个技能；codex-policy 检查干净。没有新 issue；#25 和 #18 无变化。 |
| 2026-11-30 | 0.15.49 @ `4d5593e` | 自昨天以来上游无变化。没有新的 issue 或 PR。#25 已 10 天没有回复；#18 仍是草稿。关注的上游 PR 无变化。 |
| 2026-11-29 | 0.15.49 @ `4d5593e` | 已同步。`/statechart` 现在还能检查 Lean 4 证明，并把引理和证明树画成 Mermaid 图。上游在 `scripts/lean/` 下新增了 Lean 管线和测试语料，并更新了 statechart 的 SKILL.md、render.md、poteto-help、指南和 README。干净合并，没有只适用于 Cursor 的措辞。除 Codex 文件外 statechart 仍与上游一致，而且仍不调用其他技能，所以 README 未改。skills CLI 找到 59 个技能。statechart 测试：339 通过、17 失败。新增失败是同样的 import-graph 和 `fast-check` 问题在 Lean 版本上的表现，这台 Mac 之前就存在，并非合并导致。没有新的 issue 或 PR。自我们请求缩小 #25 后，它已九天没有回复；#18 仍是草稿。 |
| 2026-11-28 | 0.15.48 | pstack 无变化。上游仓库 HEAD 为 `b7b93c3`，与昨天相同。没有新的 issue 或 PR。#27 已答复并关闭，没有后续。#25 自我们请求缩小范围后已八天没有回复；#18 仍是草稿。关注的上游 PR 仍全部打开。 |
| 2026-11-27 | 0.15.48 | pstack 无变化。上游仓库 HEAD 为 `b7b93c3`。新 issue #27（airclear）问是哪个技能做出了带动画的 README 头图。已答复：不是技能，是 Claude Code 用手写 SVG 和 CSS keyframes 做的，并关闭。自我们请求缩小 #25 后，它已七天没有回复；#18 仍是草稿。关注的上游 PR 仍全部打开。 |
| 2026-11-25 | 0.15.48 | pstack 无变化。上游仓库 HEAD 为 `41e4009`。没有新的 issue 或 PR。自我们请求缩小 #25 后，它已五天没有回复；#18 仍是草稿（自 2026-11-11 无活动）。关注的上游 PR 仍全部打开。 |
| 2026-11-24 | 0.15.48 | pstack 无变化。上游仓库 HEAD 为 `ca782ed`。没有新的 issue 或 PR。自我们请求缩小 #25 后，它已四天没有回复；#18 仍是草稿。关注的上游 PR 仍全部打开。 |
| 2026-11-23 | 0.15.48 | 今天第二次检查。pstack 无变化。上游仓库 HEAD 为 `96af3b7`，与上次同步相同。没有新的 issue 或 PR。#25 自我们请求缩小范围后没有回复；#18 仍是草稿。关注的上游 PR 仍全部打开。 |
| 2026-11-23 | 0.15.48 @ `9e278fe` | 已同步 0.15.47 和 0.15.48。新技能 `reframe` 教你把正在构建的东西说成专家术语，再用这些词改写描述；也已加入 poteto-help 和 poteto-mode 指南。干净合并，没有只适用于 Cursor 的措辞。把 `reframe` 加到 README 可独立使用列表（它不调用其他技能），`codex-policy.py` 也为它生成了 Codex 文件（现在有 58 个显式调用技能）。skills CLI 找到 59 个技能。没有新的 issue 或 PR。#25 自我们请求缩小范围后没有回复；#18 仍是草稿。 |
| 2026-11-23 | 0.15.46 | pstack 无变化。上游仓库 HEAD 为 `7a58391`。新 issue #26（SamuelZ12）：Codex 会忽略 `disable-model-invocation: true`，导致所有 57 个显式调用技能进入 Codex 启动提示。它请求镜像给这些技能加上带 `allow_implicit_invocation: false` 的 `agents/openai.yaml`。已采纳：`mirror-assets/codex-policy.py` 为全部 57 个带标记技能写入该文件，并成为 MIRROR.md 的同步步骤和 README 镜像说明中的一行。在 Codex 0.165 验证：带该文件的技能离开启动提示，不带它的仍在。#25 自我们请求缩小范围后没有回复；#18 仍是草稿。 |
| 2026-11-20 | 0.15.46 | 今天第二次检查。pstack 无变化。上游仓库 HEAD 为 `aaeb0ea`。没有新的 issue 或 PR。#25 自我们请求缩小范围后没有回复或新提交；#18 仍是草稿。上游 cursor/plugins#1194（#24 修复的来源）仍打开。 |
| 2026-11-20 | 0.15.46 @ `0b46ec3` | 已同步 0.15.45 和 0.15.46。Gemini 面板席位改为 `gemini-4-neon-xhigh`（arena、poteto-mode、setup-pstack、Claude Code harness 文档）。上游修复了 Windows 上的 statechart（cursor/plugins#1292），所以镜像撤掉自己的 #17 补丁，原样采用上游文件，并从 README 修复列表删掉 #17 行。README 镜像一节其余内容不变。statechart 测试仍是之前的 10 个失败，全来自这台 Mac 的环境。上游新增的 Windows 行尾测试通过。合并 #24 作为社区修复（watch-pr 不再看护 fork、清理控制字符，原样应用仍是打开的 cursor/plugins#1194，56 个测试通过），并补充 README 对应行。已请求 #25（Devin 支持）缩小范围：只交 `docs/harness/devin.md` 加 poteto-mode Harness 一节的一行。#18 仍是草稿。 |
| 2026-11-19 | 0.15.44 @ `e58dd04` | 已同步。上游把 Gemini 面板席位从 Gemini 4 Carbon 改为 Gemini 4 Neon，涉及 arena、poteto-mode、setup-pstack、README 和 Claude Code harness 文档。采用了新模型名，以及 setup-pstack 中替换旧 Gemini 面板条目的新步骤；按镜像其余部分的说法写成「设置文件」。README 镜像一节未改。这里没有新的 issue 或 PR。#18 仍是草稿。上游新 PR cursor/plugins#1287 修复 #17 的 CRLF 部分；镜像已带有该修复。 |
| 2026-11-18 | 0.15.43 | 今天第二次检查。pstack 无变化。上游仓库 HEAD 为 `35a9094`。没有新的 issue 或 PR。#18 仍是草稿。#17 没有新回复。上游 PR cursor/plugins#1147、#1151、#848、#1234 仍打开。 |
| 2026-11-18 | 0.15.43 | pstack 无变化。上游仓库 HEAD 为 `93b916d`。新 PR #23 增加四个技能（bet-* 和 bookie），等待决定。其作者自行打开并关闭了 #21 和 #22。#18 仍是草稿。#17 没有新回复。 |
| 2026-11-17 | 0.15.43 @ `e1cc031` | 已同步。技能文字更短，poteto-mode 启动的代理新增 `worker.md`，路由改为 Opus 优先、上限 xhigh。上游删除了 Orchestrate 手册、`check-plan` 以及 architect 和 reflect 的参考文件，镜像也撤掉对它们的修改。保留 #14 和 #17 修复。更新 README 安装表：`why` 和 `architect` 不再需要 `how`。 |
| 2026-11-16 | 0.15.42 | pstack 无变化。上游仓库 HEAD 为 `b63c29f`。#18 仍是草稿。#17 没有新回复。cursor/plugins#1147 仍打开。 |
| 2026-11-15 | 0.15.42 @ `bf0c7cd` | 已同步。新默认模型为 Fable 5.2、Opus 5.5、Gemini 4 Carbon。`how` 和 `why` 现在各只有一个文件。statechart 能更好地报告 SANY 错误。上游现在给任何未知模型前缀分配自己的族，所以镜像在 #19 加的 `gpt-*` 行被撤掉，改用上游版本。保留 #14 和 #17 修复。10 个 statechart 测试在这台 Mac 上失败，纯上游也一样。 |
| 2026-11-14 | 0.15.36 | pstack 无变化。上游仓库 HEAD 为 `3dbd22f`。已关闭 PR #20，其作者在上游重新以 cursor/plugins#1234 打开。#18 仍是草稿。#17 没有新回复。cursor/plugins#1147 仍打开。 |
| 2026-11-13 | 0.15.36 | pstack 无变化。上游仓库 HEAD 为 `3dbd22f`。新 PR #20（`unslop` 风格规则），等待决定。#18 仍是草稿。#17 没有新回复。cursor/plugins#1147 仍打开。 |
| 2026-11-11 | 0.15.36 | pstack 无变化。上游仓库 HEAD 为 `5866df5`。新 issue #19（Arena 没有 GPT 模型族）和新草稿 PR #18（GitHub 计算可合并状态时 `watch-pr` 继续等待），都在等待决定。#17 没有新回复。cursor/plugins#1147 仍打开。 |
| 2026-11-10 | 0.15.36 | pstack 无变化。上游仓库 HEAD 为 `de8ee15`。#17 没有新回复。cursor/plugins#1147 仍打开。 |
| 2026-11-09 | 0.15.36 | pstack 无变化。上游仓库 HEAD 为 `236e548`。#17 没有新回复。cursor/plugins#1147 仍打开。另外，赞助卡片现在使用新的玻璃质感 Plannotator 图标（0b239bb）。 |
| 2026-11-08 | 0.15.36 | pstack 无变化。上游仓库 HEAD 为 `6b03002`，与上次检查相同。#17 没有新回复。cursor/plugins#1147 仍打开。 |
| 2026-11-07 | 0.15.36 | pstack 无变化。上游仓库 HEAD 为 `6b03002`。#17 没有新回复。cursor/plugins#1147 仍打开。 |
| 2026-11-06 | 0.15.36 | pstack 无变化。上游仓库 HEAD 为 `2776ddd`。#17 尚无报告者回复。cursor/plugins#1147 仍打开。 |
| 2026-11-05 | 0.15.36 | pstack 无变化。上游仓库 HEAD 为 `2776ddd`。修复 #17 补丁的一个缺口：每个分块的最后一行原先仍保留 `\r`。cursor/plugins#1147 仍打开。 |
| 2026-11-04 | 0.15.36 | 第二次检查：pstack 无变化。上游仓库 HEAD 为 `bb68f23`。继续携带 #17 的 Windows 补丁（06572d2），#17 因第 4、5 项仍未关闭。cursor/plugins#1147 和 #1151 仍打开。 |
| 2026-11-04 | 0.15.36 | pstack 无变化。上游仓库 HEAD 为 `bb68f23`。新 issue #17：statechart 在 Windows 上失败。上游在 cursor/plugins#1170 跟踪，修复 PR #1147 已打开。 |
| 2026-11-03 | 0.15.36 | pstack 无变化。上游仓库 HEAD 为 `ae5650f`。 |
| 2026-11-02 | 0.15.36 | pstack 无变化。上游仓库 HEAD 为 `ae5650f`。 |
| 2026-11-01 | 0.15.36 | pstack 无变化。上游仓库 HEAD 为 `ae5650f`。 |
| 2026-10-31 | 0.15.36 | pstack 无变化。上游仓库 HEAD 为 `4dd1d05`。 |
| 2026-10-29 | 0.15.36 | pstack 无变化。已拉取在 GitHub 上做的 README 修改。 |
| 2026-10-28 | 0.15.36 @ `0f77cd5` | 已同步。上游删除了 orch 脚本，并把 Orchestrate 改为 Agent 驱动，所以 #15 的 `--base` 修复被撤掉。Interrogate 现在通过 Arena 运行。 |
| 2026-10-27 | 0.15.34 @ `519d36a` | 已同步。Statechart 重写为 TypeScript 编译器。 |
| 2026-10-25 | 0.15.32 | pstack 无变化。 |
| 2026-10-24 | 0.15.32 | pstack 无变化。 |
| 2026-10-23 | 0.15.32 @ `e73df47` | 已同步。 |
| 2026-10-19 | 0.15.28 @ `d457567` | 已同步。 |
| 2026-10-15 | 0.15.25 @ `e5136d8` | 已同步。 |
| 2026-10-13 | 0.15.23 @ `837067b` | 已同步。 |
| 2026-10-12 | 0.15.20 @ `1b6d44f` | 已同步。 |
| 2026-10-07 | 0.15.15 @ `ccb5507` | 已同步。 |
| 2026-10-04 | 0.15.9 @ `e43c7ee` | 已同步。 |
