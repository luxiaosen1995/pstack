# DeepSeek Harness（DSH）适配器

`dsh-pstack` 把仓库里的 60 个简体中文 pstack 技能接成 DSH 图形化插件，并提供原生工具桥：

- 输入栏「技能」按钮让用户按需插入 `/pstack-<id>`，可勾选后直接「确认所选」批量填入引用，也可保存为自定义组合并批量插入。
- 鼠标停留或键盘移动可在下拉菜单外侧的浮层预览技能正文摘录，可移入浮层滚动阅读；不插入也不执行。
- 用户显式触发后，宿主才注入所选运行时副本。每份副本保留完整原文，开头有版本化的「DSH 运行约定」与直接联动链接。
- 当宿主提供相应服务时，插件注册 `pstack_subagent`、`pstack_interrupt`、`pstack_models`、`pstack_roles`，把 Cursor 的委派、模型与角色映射到真实的 DSH 能力。
- 不修改 DSH 核心或 `app.asar`，不读取或写入模型凭据；角色配置只保存非秘密的路由标识。

源码公开在 [GitHub](https://github.com/luxiaosen1995/pstack)，npm 包名定为 `@luxiaosen1995/dsh-pstack`，尚未执行 npm 发布。适配目标为 DSH `>=0.3.0-rc.4 <0.4.0`；未声明其它版本与平台的支持。基础兼容改造检查见[兼容改造验收](../dsh/compatibility-validation.md)，确认所选与外侧预览的后续实测见[交互优化验收](../dsh/ui-followup-validation.md)，接口调研来源见[DSH 原生工具桥与移植调研](../research/dsh-compatibility.md)；[旧交付存档](../dsh/real-validation.md)仅保留历史。原始本地测试脚本、截图与专用 profile 已在发布清理时移除，验收文档保留当时记录。

## 1. 安装与重新构建

需要 DSH、Node.js 22+ 与 pnpm。仓库带有生成好的 `runtime/` 与 `lib/`；修改源码后重新生成并验证：

```powershell
cd <本仓库路径>
pnpm install
pnpm check
```

把本地目录链接进 desktop profile（其它 profile 换名称；外部包身份已经是 scoped 名，旧的 `link:` 需按下方迁移）：

```powershell
dsh plugin --profile desktop add 'link:C:/path/to/dsh-pstack'
```

安装只改插件仓库、profile 的依赖与加载清单。若界面未出现入口，重新打开 DSH 或重启桌面应用。combo 存储键和 runtime 清单的 `generator` 仍保留 `dsh-pstack` 内部名，不随 npm scope 改名。旧文档、代理、自动化、指南与资产已按用户批准恢复；历史审计记录与恢复边界见[后续范围说明](../../audit/agent-text/README.md)。

从旧的无 scope `link:` 迁移时，先 `dsh plugin --profile desktop remove dsh-pstack` 移除旧的 pstack 条目，再执行上面的 scoped `add`；确认 profile 的依赖和 bundles 不含旧 `dsh-pstack`，然后完整重启。只需迁移 pstack 条目，不动 profile 里其它插件或用户配置。

## 2. 图形入口与技能选择

### 技能菜单

普通可编辑阶段的输入栏会出现叠片图标、「技能」与下拉箭头；处理中、提交阶段或没有输入服务时禁用并说明原因。菜单使用 DSH 表面与文字变量：

- 标题下是名称/用途/关键词搜索、用途分组和右侧的「自定义组合」入口；六个分组为开始与协作、理解与复盘、设计与实施、评审与写作、验证与维护、工作原则。
- 每条技能是带标题、`id`、摘要的行按钮；摘要最多两行。草稿已含引用的条目显示「已引用」。
- 搜索框内 ↑/↓ 循环选择，Home/End 跳首尾，Enter 激活，Esc 关闭并归还焦点；输入法组合期间不误触发。
- 鼠标/触控点按技能行才插入；触屏底栏不显示物理键提示。
- 红色「需外部工具：…」来自目录，是信息提示，不探测本机安装、不禁用条目；涉及 `teach`、`ketchup-video`、`make-bot-ui`、`create-formal-verification-skill`、`maintain-formal-verification-skill`、`statechart`。`make-bot-ui` 另行标明它仍依赖 Cursor 的 `update_state` 与 `SendToUser`，DSH 当前没有对应能力。

点一行只插入一段可撤销纯文本引用（例如 `/pstack-teach `）并归还焦点与光标；不直接运行技能、不发送消息、不覆盖已有草稿。有选区时用现有单条插入规则在选区末尾插入。草稿修订变化或动作抛错时按现有逻辑最多尝试两次；失败保留草稿并报中文错误。

也可直接手写 `/pstack-<id>`：DSH 按出现顺序向提供方请求这些名称，同名引用由宿主去重；未知 `/pstack-not-real` 保持普通文本。

### 自定义组合

每行右侧有可聚焦的原生复选框，供键盘、鼠标和触控勾选。**默认勾选只改选择集，不改草稿、不调用插入动作**。底部选择条显示数量，并提供主操作「确认所选」、次操作「加入组合」和「清空勾选」；关闭菜单再开保留本会话勾选，切换会话清空。自定义组合视图与成员编辑器不显示技能确认操作。

- 「确认所选」只把引用填入当前草稿，不发送消息：按勾选顺序一次调用 `insertText`，把缺失的技能写成完整引用；草稿已引用的技能跳过，不重复插入。全部已插入时保留菜单和勾选并解释原因。成功后关闭菜单、清空勾选并把焦点还给输入区；失败保留勾选，最多重试一次，最终报警。它不读取或改写本地组合。

- 还没有组合时，点「加入组合」直接进入新建编辑器，初始成员就是已勾选技能。
- 已有组合时，点「加入组合」出现目标列表；选择某组合会把勾选技能并入它的成员并集，不重复、不覆盖原成员，只报告实际新增数；也可以选「新建组合…」。
- 新建：输入名称，在仍可搜索/分组的列表中用复选框或行按钮增删成员，保存即创建。现有组合的名称在成员编辑器内只读；改名走独立的行内操作。
- 改名/成员：名称去除首尾空白并把连续空白归一为一个空格，最多 32 个 Unicode 码点；同一浏览器存储内大小写不敏感地查重，最多 50 条。每个组合至少一个成员，只接受当前目录内的技能，成员按勾取顺序去重。
- 删除：点「删除」先出现行内确认，再点「确认删除」才写入；取消或关闭不会删除。删除组合不改草稿中已有的引用。
- 所有拒绝都会给出中文原因，原编辑草稿与本地已存状态不被覆盖。成功创建/改成员会清空勾选；取消编辑保留进入前的勾选。

组合存储键为 `dsh-pstack:skill-combos:v1`，当前版本 1。损坏 JSON、错误版本、坏条目或失效成员会安全降级并给出提示；重复/未知成员在本次加载时剔除，空壳组合仍可显示、可删除，但插入时提示没有可用技能。写回失败（如配额不足）会报警并保留编辑器与勾选，恢复后可重试。存储仅在当前浏览器来源/profile 有效，不跨设备同步。

在组合视图点组合行或对激活组合按 Enter，只提交**一次** `insertText`：把组合中缺失的成员按成员顺序写成完整引用文本，插入当前光标/选区末尾；已有引用跳过，重复与非法 id 不插入。全已引用或空组合不改草稿、不关菜单并说明原因。插入动作失败与单条一样只重试一次，最终失败报警并保留视图。「确认所选」与组合共用这套批量规划与忙锁：连点只会提交一次，成功或失败都不会留下半截引用。

### 正文预览

- 鼠标在技能行停顿约 180ms 后显示摘录；快速移到另一行会重新计时。组合列表不显示技能正文预览；在新建或编辑成员时悬停技能行仍可看摘录。键盘 ↑/↓/Home/End（包括复选框 roving 焦点）立即可见，不留悬停延迟。
- 摘录由生成器从当前源技能正文提取，去掉 frontmatter、标题井号、引用符、强调、链接 URL 与代码围栏；图片改写为文字标签，保留可读代码与列表，压紧空白；最多 700 个 Unicode 码点，超长以省略号结尾。卡片正文区域独立滚动，滚轮可继续读下方摘录直到末尾。
- 预览是独立于下拉菜单的 fixed 浮层，不占菜单内部高度。正常桌面窗口优先贴近当前技能行放在菜单右侧外，右侧不足回退左侧外；宽度最多 400px、高度最多 420px，纵向夹紧在视口内且覆盖当前行的指针高度。只有左右外侧都容不下 280px 最小宽度时，才贴着当前行下方（不足则上方）就地浮层；390px 手机宽度下宽为视口减 16px。
- 指针从当前行水平移入浮层时不会被其他行截走正文；进入浮层立即取消尚未触发的换行计时。在浮层内按下、拖动滚动条或滚动都不关闭菜单，离开后可移向其他行重新计时。列表滚动或窗口缩放会按真实行位置重定位；当前行被滚出列表可见区时暂时隐藏，滚回后再出现。
- 下拉菜单与预览都用跟随浅深主题的实线描边和阴影分层，避免近透明边框在白色或深色背景上看不清。
- 预览是 `SKILL_PREVIEWS` 的只读节选，不是完整正文，不用于执行；不插入、不改变草稿、不向模型额外注入。外部工具提示和标题/ID 一并显示。
- 查询、分组、视图或编辑器切换、关闭菜单和卸载会清掉预览与待触发计时；触屏没有悬停步骤，使用键盘时仍可预览。

## 3. 运行时副本与联动

`pnpm generate` 把 `skills/` 编译为 `runtime/`：

- `runtime/skills/<id>/` 镜像该技能的 `playbooks/`、`references/`、`scripts/`、`docs/`、`agents/` 等文件；根目录也带恢复的说明、代理、自动化与文档。
- 每份 `runtime/skills/<id>/SKILL.md` 的 frontmatter 名称改为 `pstack-<id>`，中文简介，`user-invocable: true`、`disable-model-invocation: true`。
- 文件开头是 `ADAPTER_VERSION = 2` 的「DSH 运行约定」和「直接联动技能」，随后以 `---` 分隔并保留源技能完整正文。前言只翻译外壳，不改原文规则。
- 联动只列目录声明的直接依赖，不展开传递闭包。例如 `figure-it-out` 直接列 `architect`，而 `arena` 是 `architect` 的下一层。
- `runtime/manifest.json` 记录清单和源摘要；`pnpm check:generated` 检查运行文件、生成目录与预览是否与源一致，不修改文件。

加载链路：

1. 插件只注册一个名为 `pstack` 的 SkillProvider，`list()` 仅返回内存目录；模型可调用的原生技能目录不出现这些 `pstack-*` 名称。
2. 用户点选或手写引用后，宿主调用 `get(name)`；提供方这时才读取对应运行文件并验证名称/正文。一次消息只注入被显式引用且去重后的根技能。
3. 根正文的约定要求模型用 `read` 打开被点名或链接到的运行时副本，而不是调用原生 `skill` 工具加载 pstack，也不是去读未适配的源目录。
4. 下层副本带相同约定和自己的直接链接，按任务需要逐层读取；不预读整图。

## 4. 原生工具桥

插件在 DSH 服务注入就绪时尝试注册工具；工具服务缺失时只写日志并跳过。任一工具注册失败只影响自身，卸载时反向调用已成功注册的 disposer。

| 工具 | 服务前提 | 输入与结果 |
| --- | --- | --- |
| `pstack_subagent` | 工具、模型目录与子代理服务 | 参数 `description`、`prompt`、可选 `role`/`name`、成对 `provider`+`model` 和可选 `reasoning_effort`。通过 `subagents.startActivation` 真正启动，读取宿主回执的 `name`（宿主原回执还有 `childId`、`result`、`dispose`），再归一化为工具结果 `{kind:"activation", name}`，只表示已启动。 |
| `pstack_interrupt` | 工具与子代理服务 | 参数 `agent`（`list_agents` 的名称或 Session id）。`resolveName` 后向 `interrupt` 发停止请求，工具结果 `{accepted:true}`，模型看到渲染文本「已向子代理发送停止请求。」；这是停止请求，不证明对方已停止。缺少相应能力时返回明确错误。 |
| `pstack_models` | 工具与模型服务 | 只读、可选 `provider` 过滤；返回当前 provider、模型、推理强度、默认强度及各条发现错误。可用文本结果阅读。 |
| `pstack_roles` | 工具与模型服务 | `action=list`（默认）、`set` 或 `reset`；角色仅 `poteto-agent`、`comment-sicko`。`set` 校验实时目录后保存；`reset` 指定 `role` 或 `all:true`。 |

### 委派语义

- `role` 默认 `general`，也可为 `poteto-agent`（实现与编码）或 `comment-sicko`（评论审查）。角色是职责说明，**不自动加载任何 pstack 技能**，也不是只读或隔离权限。
- `poteto-agent` 注入 DSH 安全简述，不把 Cursor 的「先读完整技能/再启动同角色」说明直接塞进子代理。`comment-sicko` 注入运行时 `agents/comment-sicko.md` 原文并追加 DSH 委派边界。通用角色只传父任务。
- `name` 可省略；若给出必须小写字母开头，1–32 位字母数字/连字符，不能叫 `lead`。`description` 必填非空且不超过 240 字符，`prompt` 必填。未知参数严格拒绝，包括 Cursor 的 `subagent_type`、`run_in_background`、`readonly`、`isolation`、`resume`。
- 默认后端 `spawn`。宿主提供 `getProvider` 时会确认后端存在；若显式定义的后端声明不支持 `agentOptions`，带路由的委派被拒绝，继承路由仍允许。
- 启动采用父代理上下文、父代理到子代理的 `parent` 交付与调用方 AbortSignal；不轮询任务完成，不把 activation 当最终结果。后续用宿主真实存在的 `list_agents`/`send_message` 管理；如果当前会话没提供这些原生工具，约定不假设它们存在。

### 模型路由与角色配置

优先级：显式路由 → 同角色持久配置 → 继承父会话。通用角色无持久配置。只有在目录中真实出现的 provider/model 与被该模型声明的 effort 才可保存或覆盖；若宿主暴露 `resolveCallConfig`，写入/启动前也调用它预检。目录发现失败保留为每条错误，外层列出 provider 出错则返回结构化失败，不伪造空目录成功。配置损坏、配置了已下线的模型或无效 effort 时，受影响的委派明确失败，不静默回退到父模型。

`pstack_roles` 默认写入 `$DSH_HOME/pstack/roles.json`；未配置 `DSH_HOME` 时用 `~/.dsh/pstack/roles.json`。文件形状：

```json
{
  "version": 1,
  "roles": {
    "poteto-agent": { "provider": "<来自目录>", "model": "<来自目录>", "reasoningEffort": "<可选，模型已声明>" }
  }
}
```

写入先在同目录创建仅当前用户可读写的临时文件再替换，读取不修改文件。未知版本、未知角色/字段或不合法条目会被拒绝并保留原字节，绝不为写入而覆盖损坏文件；空配置 reset 不创建新文件。文件仅保存非秘密路由标识，不保存密钥或 token。

这些路由只影响 pstack 派生的子代理；不会改 DSH 全局默认模型、不执行外部 CLI，也不替模型猜测不存在的模型 slug。

## 5. 能力边界与验证

- 原文面向 Cursor；约定只做明确映射，AskQuestion 对应 `ask_user_question`，文件/网络/grep 用当前真实工具，待办用当前真实 todo/Timeline 或普通计划。没有等价物的云代理、Bugbot、Automations、Custom Mode、Cursor 插件命令等按正文退化并如实说明。
- 不打包 TLC/Lean 4、Grok/Tailscale、图像/视频生成或其它服务；红色提示不是安装检测。缺失时技能应如实告知，相关端到端流程未全部验证。
- `setup-pstack`、自动化与部分特定外壳路径保留原文；Cursor/Claude 的设置位置在 DSH 不保证生效。角色路由由 `pstack_roles` 管理，不能假定旧设置文件会被 DSH 读取。
- 模型是否每次都遵守技能约定取决于模型；插件保证按需注入、给出准确约定与工具边界，不代替模型做决定。
- 代码、配置、生成物与旧语料恢复由 `pnpm check`（lint → typecheck → 全套测试 → build/重新生成 → check:generated）验证。原生桥单测使用假服务；隔离真实 profile 中实际注册的工具、真实模型调用、GUI 与主题检查及未覆盖范围，以[本次兼容改造验收](../dsh/compatibility-validation.md)为准，不把模拟测试冒充真实会话。
- 发布身份已改用 `@luxiaosen1995/dsh-pstack`：隔离 profile 由官方 CLI 安装 `link:` 后，DSH `0.3.0-rc.4` 启动的页面 boot manifest 列出该 scoped 插件及客户端入口，客户端 bundle 返回 HTTP 200 并注册同一模块 id。界面实测记录早于更名，运行行为未改动。npm 尚未发布，必须由具有该 scope 权限的维护者登录后执行，不能由 GitHub 推送代替。
- 历史盲法消融工件是旧记录，未进入产品运行时或 npm 打包清单；当前保留策略和恢复范围见[历史与后续范围](../../audit/agent-text/README.md)。
