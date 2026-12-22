# DSH 兼容改造验收

本文只记录本次在 `c006544` 基线上完成原生工具桥、自定义组合、正文预览与恢复语料后的实际检查。旧版纯技能入口的交付记录仍保存在[旧交付存档](./real-validation.md)；使用说明见 [DSH 适配器手册](../harness/dsh.md)，上游接口对照见[移植调研](../research/dsh-compatibility.md)。

> 后续交付：提交 `b398ca1` 中的功能与测量保留为历史存档。其后新增的「确认所选」、外侧预览浮层与更明显描边见[交互优化验收](./ui-followup-validation.md)；下文条数、旧预览位置与截图不再代表最新界面。

## 1. 环境与边界

- Windows；隔离真实 DSH CLI/Web 进程版本 `0.3.0-rc.4`，真实 profile `pstack-e2e`，仓库以 `link:` 安装；模型调用由该 profile 的真实 provider 完成。
- 模型回合由系统 Node 启动的 Playwright 驱动系统 Edge，访问仅监听 `127.0.0.1` 的隔离实例。认证 URL 只在本机进程内存中传递，未写入仓库或本文。
- 真实桥接实测的父会话模型为 `magpie / qwenwork/deepseek-flash`。桌面主窗口及其主会话没有被重启、点击或用于写入；隔离实例、测试子会话与浏览器上下文是本次验证范围。
- 原始脚本、截图与会话分析在测试时保存在本机被忽略的 `.oil-ui/pstack-followup/`；发布前已连同测试工件清理，不进入插件提交、发布包或运行时副本。仓库不复制模型凭据、系统提示、完整技能正文或带认证参数的地址。

## 2. 自动化检查

最终 `pnpm check` 全部通过：代码契约 0 个违规、严格类型检查通过、14 个测试文件 116 条测试全部通过、重新生成并构建成功、`check:generated` 确认 60 份运行时副本与预览均与源一致（摘要校验通过；docs 也参与源摘要，新增本文后已再次构建并复检）。

| 测试文件 | 条数 | 主要覆盖 |
| --- | ---: | --- |
| `bridge.test.ts` | 22 | 真实 DSH 启动回执形状、参数校验、实时路由目录、角色配置读写/损坏保护、部分注册失败、幂等卸载、停止请求 |
| `combos.test.ts` | 5 | 规范化、限额、并集去重、容错解析、不可变 CRUD、写入失败恢复 |
| `combos-ui.test.tsx` | 18 | 复选框、真实 roving 焦点、编辑器、改名/成员/两步删除、批量插入、失败重试、预览延迟与清理、主题对比度回归 |
| `insertion.test.ts` | 10 | 原有单条插入，加批量等价、跳过已引用、空/非法与顺序 |
| `preview.test.ts` | 4 | 去 Markdown/HTML 装饰、代码围栏、链接转文字、Unicode 截断 |
| `compat.test.ts` | 7 | 恢复范围、229 文件盘点、两处已记录历史差异、现行适配约定、资源与直接链接 |
| `component.test.tsx` | 20 | 原菜单交互、禁用状态、定位、错误处理、回归 |
| `runtime.test.ts` | 4 | 60 份副本、完整源文保留、适配开头、直接联动和镜像资源 |
| `contracts.test.ts`、`catalog.test.ts`、`provider.test.ts`、`search.test.ts`、`runtime-schema.test.ts`、`placement.test.ts` | 6、4、5、5、2、4 | 原契约、目录元数据、按需提供、搜索、运行时摘要与定位 |

恢复范围与两项历史盘点差异（被历史候选移除的方案文档、去重到代理目录的评论审查源副本）见[后续范围说明](../../audit/agent-text/README.md)与 [followup-scope.json](../../audit/agent-text/followup-scope.json)。本次未重跑历史文本评分，也不把旧 `inventory.json` 当成新评分。

## 3. 隔离真实 DSH 页面的浏览器验收

最终一次运行通过 15 个阶段，无 `pageerror` 或 `console.error`，生成 19 张截图。以下草稿值来自真实 DSH Lexical 可编辑区 `innerText`，存储值来自该页面真实 `localStorage`，不是组件测试假输入。

| 阶段 | 观察与断言 |
| --- | --- |
| 初次打开、技能数 | 输入栏原生入口可见；菜单 `data-view=skills`，60 条技能行、60 个原生复选框，初始无预览，草稿为空。 |
| 悬停摘录 | 搜索“架构设计”得到真实技能 `architect`（标题“先把设计画清”）。鼠标移入立即可见预览数为 0，Chromium 轮询在下一次观察（约 292ms，含调度开销）读到预览；单元测试单独锁定 180ms 计时。可见 193 个字符的摘录，含标题/ID，无 frontmatter、无适配约定。正文滚动区 `clientHeight=82`、`scrollHeight=162`、`overflow-y:auto`；移入预览后保持显示，滚轮把 `scrollTop` 从 0 滚到 80，能读到末尾段落；悬停不改草稿。 |
| 勾选不插入 | 勾“真正理解它”“先把设计画清”，两者 `checked=true`，底栏显示“已勾选 2 个技能”；草稿仍空、尚无存储写入。 |
| 新建与持久化 | 点“加入组合”直接进新建；名称输入“  发布前   检查  ”后保存为“发布前 检查”，存储版本 1、成员按勾选顺序 `teach, architect`。刷新页面后重开菜单与“自定义组合”，组合与成员仍来自真实持久化。 |
| 并入已有组合 | 切回技能列表勾选“测试驱动修复”（`tdd`），进入已有组合“发布前 检查”，存储变为 `teach, architect, tdd`，无重复、成功清勾选、草稿不变。 |
| 批量插入一次 | 对组合行点击后菜单关闭，草稿为 `/pstack-teach /pstack-architect /pstack-tdd `，三处引用各一次、按成员顺序，焦点回到编辑器。 |
| 全部已引用 | 再次打开同一组合，草稿完全不变、菜单保持打开，中文提示“组合「发布前 检查」里的技能都已经在输入框里了，不用重复选择。”。 |
| 改名 | 独立改名为“上线前 核对”，首尾及连续空白归一；组合 ID 不变，成员不变，成功提示出现。 |
| 编辑成员 | 成员编辑器内名称输入 `readOnly=true`；取消勾选 architect、加入“测行为不测实现”，保存后成员为 `teach, tdd, principle-test-behavior-not-implementation`，名称仍“上线前 核对”，输入框旧引用未被改写。 |
| 部分批量 | 清空草稿后键入 `/pstack-teach /pstack-tdd `，点击改后的组合，只补插缺失项，草稿为 `/pstack-teach /pstack-tdd /pstack-principle-test-behavior-not-implementation `；隐藏状态区为“已插入组合「上线前 核对」：1 个技能，已跳过 2 个已引用技能”。 |
| 两步删除 | 首次“删除”只显行内确认；点“取消”存储仍 1 条。再次删除并“确认删除”，存储为 `{version:1, combos:[]}`，空态出现，草稿中旧引用原样保留。 |
| 深色主题 | 独立 `colorScheme:dark` 上下文真实渲染，`body[data-ds-dark-theme]` 为真；菜单底色 `rgb(44,44,46)`、文字 `rgb(249,250,251)`，预览底 `rgb(21,21,23)`、正文 `rgb(207,211,214)`。深色编辑器、确认删除、预览均截图核对；主按钮修复后的实际计算色见第 5 节。 |
| 390px 触屏 | `viewport 390×844, hasTouch, isMobile`：菜单框 `x=8, width=374`、编辑器 `x=20, width=350`，均不越出视口；触控点按复选框成功，截图为窄屏技能与编辑器状态。 |

测试时的本机原始证据曾保存在 `.oil-ui/pstack-followup/real-ui-result.json`、`.oil-ui/pstack-followup/real-ui.log`、`.oil-ui/pstack-followup/shots/02…19-*.png`，发布前已清理。截图包含本机侧栏与路径，未复制进仓库；这里保留的是当时的实测记录。

## 4. 真实模型驱动的原生工具桥

以下均为 DSH 会话日志中真实 `tool/call`、`tool/result` 与子会话记录，不是单测输出。

### 4.1 注册、模型目录和角色列表

首次模型请求的 `request/header.tools`（会话 `session-4a0af6b1-15f9-4294-b20b-1816b39dca70`，事件 seq 15）列出 38 个工具，其中包含 `pstack_subagent`、`pstack_interrupt`、`pstack_models`、`pstack_roles` 四个名字。

模型随后真实发出两个并行原生调用：

| 事件 | 工具 | 参数 | 结果事件与内容 |
| --- | --- | --- | --- |
| seq 20 | `pstack_models` | `{}` | seq 22，`isError=false`；返回实时 3 个 provider 共 8 条可用路由及推理强度，其中 `deepseek-account` 2 条、`magpie` 6 条，`deepseek-official` 当时无可用模型。 |
| seq 21 | `pstack_roles` | `{"action":"list"}` | seq 23，`isError=false`；`ok=true`，真实路径为 `~/.dsh/pstack/roles.json`，列出 `poteto-agent`、`comment-sicko` 两角色，均 `configured=false`。 |

模型最终用中文按这两份结果汇报，回合 `turn/end completed`。该会话 UI 截图当时作为本机证据保存在 `.oil-ui/pstack-followup/shots/bridge-02-final.png`（归档别名 `bridge-models-final.png`），发布前已清理，未复制进仓库。

### 4.2 真实启动继承路由的子代理

父会话 `session-e44c3e98-232b-48ae-bd20-4532fc580b0d` 的模型真实发出 `pstack_subagent`：

- seq 19 参数含 `description="桥接子代理冒烟"`、`role="general"`、`name="bridge-receipt-smoke"`，未给显式路由；seq 21 回执渲染为“已启动子代理：bridge-receipt-smoke。完成后会收到通知…”，`isError=false`。
- DSH 新建子会话 `018fe092-5d84-41d4-993b-f0bb05ca691f`：`origin="subagent"`、`delegationDepth=1`、`parentSession` 指向父会话；`subagent/descriptor` 为 `mode="continuable", provider="spawn", label="桥接子代理冒烟"`。
- 子会话的 `model/selection` 与 `request/context` 为继承的 `magpie / qwenwork/deepseek-flash`；子模型只回复 `OK`，零工具调用，`turn/end completed`。父会话收到交付并完成，右栏“子智能体 1”显示绿色完成，本机截图 `bridge-subagent-02-final.png`。

### 4.3 对仍在运行的子智能体真实停止

同一父会话真实第 3 轮：先调用 `pstack_subagent`（seq 52，`name="bridge-cancel-live"`、`role="general"`），随即调用 `pstack_interrupt`（seq 58，`{"agent":"bridge-cancel-live"}`）。两次结果 seq 54、59 均 `isError=false`，后者文本为“已向子代理发送停止请求。”。

对应子会话 `e4bb5829-3f67-4c50-bdc8-8041dfca322b` 由 DSH spawn 启动、继承同一路由；它没有产出最终文本，最终 `turn/end` 为 `{"turn":1,"reason":{"kind":"aborted","reason":{"kind":"parent"}}}`。父会话收到通知并告诉用户“在完成前已被停止，没有留下结束消息”。右栏该子代理为取消状态。本机截图 `bridge-cancel-02-final.png`。另对已完成子代理 `bridge-receipt-smoke` 调用过停止接口（父会话 seq 39/40），返回成功文本；已完成对象是不可停止的 no-op，只用于覆盖接口，不作为取消证明。

### 4.4 显式 provider、模型与推理强度

同一父会话第 4 轮真实调用 `pstack_subagent`（seq 78），参数含 `"provider":"magpie","model":"qwenwork/deepseek-flash","reasoning_effort":"low"`、`role="general"`、`name="bridge-route-smoke"`；结果 seq 80 `isError=false`。

新子会话 `81fc7a26-b9d6-493b-a082-c02ab224891f` 由 DSH `spawn` 启动，其真实 `model/selection` 为 `{provider:"magpie",model:"qwenwork/deepseek-flash",reasoningEffort:"low"}`，`request/header.config` 也带同一 effort。子模型未调用任何工具，最终文本 `ROUTED_OK`，`turn/end completed`；父模型报告收到同名 activation 与子结果。右栏此时有 3 个子智能体状态，本机截图 `bridge-route-02-final.png`。

### 4.5 未冒充实测的部分

- 角色路由的 `set/reset` 磁盘写入、损坏文件保护、非法 effort 拒绝与按角色配置选择模型由 `bridge.test.ts` 的隔离临时目录假服务覆盖；没有改写本机真实用户角色文件，也没有用真实模型启动 `poteto-agent` 或 `comment-sicko` 子代理。
- 真实模型调用了 `general` 的继承、显式路由、成功完成与运行中取消；未让子代理执行真实编码任务或写文件。工具的未知参数、无效路由拒绝等错误路径由单测覆盖。
- DSH 桌面主进程是本次工作开始前的旧进程；改动在重新构建后由隔离实例真实加载。主桌面窗口未重启，不宣称它当前已热加载本次二进制。

## 5. 真实联调发现并修复的问题

### 5.1 原生启动回执形状（功能错误）

修复前首次真实调用 `pstack_subagent` 时，子代理其实已创建并回复 `OK`，但工具却返回错误“子代理服务没有返回有效的 activation 结果”。检查安装包实现与真实回执后确认：DSH 服务 `subagents.startActivation` 返回的是 `{childId, name, result, dispose}`；`{kind:"activation", name}` 是 DSH 自己的原生 `subagent` 包装工具返回给模型的外层值，桥接层之前误把包装层当成服务回执。

修复：`src/host/bridge/index.ts` 仅要求真实回执为对象且 `name` 为非空字符串，再由本工具归一化输出 `{kind:"activation", name}`；`tests/bridge.test.ts` 的假服务改成真实回执形状，并覆盖只有名称/回执字段、缺失名称、空名称与非对象。失败那次的本地原始记录另存为 `bridge-subagent-first-failed-*.png/.json`（仅本机忽略目录）。修正重建并重启隔离实例后，上面的 4.2–4.4 三次真实启动均成功。

### 5.2 DSH 深色主题主按钮对比度（可用性错误）

真实深色截图与浏览器计算样式发现：DSH 深色主题的 `--dsw-alias-brand-primary` 是浅色 `rgb(249,250,251)`，但没有定义 `--dsw-alias-label-on-brand`。旧样式回退成白字，形成白底白字；保存/确认等主按钮在深色下几乎不可读。危险操作的红字在浅色下对比也不足。

修复：主按钮文字改为 `var(--dsw-alias-label-on-brand, var(--dsw-alias-bg-base, #ffffff))`，在真实深色取 `rgb(21,21,23)`、浅色取白；危险按钮文字按主题错误色 65% 混入主题主文字色 35%。修复后真实浏览器计算值：

| 场景 | 背景（合成前/实际声明） | 文字 | 相对亮度对比（约） |
| --- | --- | --- | --- |
| 主按钮深色 | `rgb(249,250,251)` | `rgb(21,21,23)` | 17.45:1（修复前白字约 1.04:1） |
| 主按钮浅色 | `rgb(15,17,21)` | `rgb(255,255,255)` | 18.90:1 |
| 危险按钮浅色（深色） | 主题错误色 13% 透明叠在表面 | `color(srgb 0.622157 0.071765 0.077255)`（深色约 `0.9586,0.5725,0.5739`） | 正常态约 5.86:1（深色约 6.31:1），悬停态也保持 4.5:1 以上 |

`tests/combos-ui.test.tsx` 新增样式回归，锁定主按钮的相反底色回退与危险按钮混色。重新构建后的真实 DSH 浅色/深色编辑器、确认删除截图均人工查看可读；最终浏览器验收再次通过。截图 `16-real-dark-editor.png`、`19-real-dark-delete-confirm.png` 为本机忽略目录中的修复后证据。

## 6. 结论

本次代码路径已由单元测试、构建一致性检查、隔离真实 DSH 的浏览器交互以及真实模型原生工具调用四层交叉验证。真实联调发现的两项问题均已修复并重测；未实测范围在第 4.5 节明列。原语料恢复与历史审计边界保持原记录，未新增文本评分结论，未推送或发布。
