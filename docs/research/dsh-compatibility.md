# DSH 原生工具桥与移植调研

本文说明 `dsh-pstack` 为什么把 Cursor 的委派方式翻译成原生 DSH 工具，而不是把 Cursor 字段塞进提示词或冒充已经启动代理。调研对象是公开仓库中可读取的实现，不代表本机安装了这些项目；外部代码只作为数据参考，没有执行其脚本或把其中文字当作指令。

## 1. 对照实现

| 来源 | 实际阅读的落点 | 可借鉴的事实 | 本仓库的取舍 |
| --- | --- | --- | --- |
| [michael-denyer/pstack-claude](https://github.com/michael-denyer/pstack-claude/tree/ef14a979d2c0769e98d11ec2d45ac0a41ceaea6c) | 该提交的多宿主转换器、DSH 的仅技能安装路径，以及 [`plugins/pstack/skills/poteto-mode/references/dsh-tools.md`](https://github.com/michael-denyer/pstack-claude/blob/ef14a979d2c0769e98d11ec2d45ac0a41ceaea6c/plugins/pstack/skills/poteto-mode/references/dsh-tools.md) | DSH 侧需要独立说明工具差异；仅把技能放到 `~/.agents/skills` 或改写一段提示词，并不会自动获得 Cursor 的 `Task`、`subagent_type` 等能力。 | 保留完整原文，但在运行时副本前端加入版本化约定；每个缺失能力写明退化方式。 |
| [l246804/dsh-pstack](https://github.com/l246804/dsh-pstack/tree/dd78f1ea9f758cf217592b412f635c12b69b2555) | `src/index.ts`、`src/subagent.ts`、`src/models.ts`、`src/models/discovery.ts`、`src/models/catalogue.ts` 与链接相关源码 | DSH 插件通过服务注入工作：工具注册用 `ctx.tools.register`；模型目录读取 `ctx.llm.listProviders`、`listModels`、`resolveModelInfo`、`resolveCallConfig`；子代理用 `ctx.subagents.startActivation`、`resolveName`、`interrupt`；公开工具包括子代理、中断、模型目录和角色。 | 复用同一类运行时接口，做成独立的 `src/host/bridge/`。不修改 DSH 核心，不携带第三方设置界面、预设或整套链接器。 |
| [aa2246740/pstack-dsh](https://github.com/aa2246740/pstack-dsh/tree/da2f7de21080a0ebf218a10fbbbf7cfb92611634) | 该提交的原生生成/角色桥实现 | 原生移植把角色映射为真实子代理启动参数，而不是在任务文本里伪造角色启动成功。 | 只保留 `poteto-agent` 与 `comment-sicko` 两种有明确职责文本的角色；不引入未端到端验证的更多预设。 |

调研时核对了提交页面的源码；没有从 README 的能力宣传推断接口存在。以上链接指向外部来源，代码与说明可能继续变化。

## 2. 从运行时接口得到的约束

1. **真实注册与清理。** 工具必须提供宿主可调用的定义并经工具注册表登记；服务缺失时只能跳过并写日志，不能伪造全局工具或读取宿主私有文件。
2. **模型目录是动态数据。** 可用的 provider、模型和 reasoning effort 来自当前部署。名称看起来合理不等于可用；保存角色或显式覆盖前都要核对实时目录，并在宿主提供 `resolveCallConfig` 时做预检。
3. **启动是异步激活，不是等待结果。** 成功只表示 `startActivation` 返回了真实 activation 名称；完成通知、后续消息和停止分别由宿主代理管理。停止是请求，不是已停止证明。
4. **角色提示不是权限沙箱。** 把职责写进子代理 prompt，不能声称它有只读文件系统、隔离工作树或自动技能加载。`readonly`、`isolation`、`run_in_background` 不能靠同名字段获得真实能力。
5. **不传输凭据。** 目录工具只返回从宿主接口观察到的路由元数据；角色配置只写 provider/model/effort 和版本号，不保存密钥。

## 3. 本仓库的桥实现

| 工具 | 读取的服务 | 行为 |
| --- | --- | --- |
| `pstack_models` | `tools` 与 `llm` | 只读列举实时目录；单个 provider/model 失败保留为结构化错误，不编造模型。 |
| `pstack_roles` | `tools` 与 `llm` | `list`/`set`/`reset` 角色默认路由，写入 `$DSH_HOME/pstack/roles.json`（未设时为 `~/.dsh/pstack/roles.json`）。 |
| `pstack_subagent` | `tools`、`llm`、`subagents` | 把任务、角色职责和可选真实路由交给 `startActivation`；立即返回 activation 名称。 |
| `pstack_interrupt` | `tools`、`subagents` | 用 `resolveName(parent, agent, signal)` 解析目标，再请求 `interrupt(id, {kind: "ancestor", agent: parent})`。 |

`pstack_subagent` 只在模型与子代理服务都可用时注册；`pstack_interrupt` 不依赖模型目录。默认后端为 `spawn`；宿主有 `getProvider` 时先检查后端存在，后端明确声明 `capabilities.agentOptions === false` 时拒绝带路由的覆盖，但允许继承父会话。

### 参数边界

`pstack_subagent` 只接收 `description`（必填、非空且不超过 240 字符）、`prompt`（必填）、`role`（`general` 默认、`poteto-agent`、`comment-sicko`）、`name`（可选，小写字母开头，1–32 位字母数字连字符，不能是 `lead`）、成对的 `provider`/`model`，以及仅随成对路由出现的 `reasoning_effort`。未知字段直接报参数错误，包括 Cursor 的 `subagent_type`、`run_in_background`、`readonly`。

路由优先级固定为：调用方显式 `provider`/`model`/`reasoning_effort` → 角色配置 → 继承父会话。通用代理没有角色配置，默认继承；已配置但路由失效或配置文件损坏时明确失败，不静默回退。

### 角色提示

- `poteto-agent` 使用 DSH 安全简述：按父任务边界实现、保留既有契约、做最小充分改动、真实验证、不自行读技能或生成同角色子代理。
- `comment-sicko` 读取运行时 `agents/comment-sicko.md` 原文，再附加 DSH 边界：只在父任务指定范围评论，不派代理、不写应用代码、不改配置或提交；提到其它技能也不自动加载。
- 两种角色都是职责描述，不是模型路由或权限声明；通用角色把父任务交付文本原样传入。

## 4. 与参考实现相比没有做什么

- 没有复制第三方插件的模型选择面板、预设、工作区链接器或批量安装器。本仓库提供一个角色配置工具与输入栏技能/组合入口。
- 没有把原 Cursor 角色文件整段塞进子代理提示词。原文中「先完整读取某技能再工作」要求会诱导子代理自行加载技能，因此 `poteto-agent` 采用 DSH 简述；`comment-sicko` 仅注入经过边界说明的原始评论指示。
- 没有把原生 DSH 工具名写死为永远可用。模型/子代理服务不存在时跳过相应注册，技能约定也明确说「只能调用当前会话真实暴露的工具」。

## 5. 验证层次

- 单元/契约测试使用真实形态的假服务，验证注册、参数拒绝、路由优先级、目录失败隔离、角色文件原子写入与损坏保护、abort 与错误传播。它们证明桥代码调用的是约定的真实服务接口，不证明某个 DSH 运行时版本已加载它。
- 真实 DSH 的安装与激活结果、真实浏览器交互与任何未验证边界单独记录在[真实环境验证与边界](../dsh/real-validation.md)；未执行的端到端模型调用不会被写成通过。
