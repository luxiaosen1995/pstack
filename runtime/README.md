<p align="center"><img src="./assets/readme/banner.png" width="100%" alt="DSH 技能工作台 —— 把 pstack 的中文技能装进 DeepSeek Harness"></p>

<p align="center">
  <img alt="目标 DSH 0.3.0-rc.4" src="https://img.shields.io/badge/DSH-0.3.0--rc.4-4f46e5">
  <img alt="60 个中文技能" src="https://img.shields.io/badge/技能-60_个简体中文-0f766e">
  <img alt="131 条自动化测试" src="https://img.shields.io/badge/测试-131_条通过-2563eb">
  <img alt="License MIT" src="https://img.shields.io/badge/License-MIT-b45309">
</p>

<p align="center"><b>60 个中文工程技能，不用全部塞进上下文。</b><br>搜得到、看得懂、勾得清；选中的才进草稿，被引用的才加载。</p>

---

## 1. 它是什么：60 个技能，别让它们常驻上下文

`dsh-pstack` 是给 [DeepSeek Harness（DSH）](https://github.com/deepseek-ai/deepseek-harness) 的技能工作台插件。它把 pstack 的 60 个简体中文工程技能搬到输入栏的「技能」按钮上，但**不把 60 份技能全量注入**：普通对话注入 0 项；只有你显式写出 `/pstack-<id>`，DSH 才按引用加载被选中的根技能，其他技能留在外面，等模型真的需要时再用原生 `read` 按需加载。

同样是这 60 个技能，直接把纯 `skills` 装进 DSH，和装上 `dsh-pstack`，日常体验差在哪？

| 你想解决的事 | 直接安装纯 `skills` | 装上 `dsh-pstack` |
|---|---|---|
| **上下文成本** | 通常把整份技能目录交给模型发现，由模型自己找、自己挑、自己调用 | pstack 移出模型可见的原生技能目录；**普通对话注入 0 项**，显式引用一个才注入一个。不靠夸张的 token 百分比讲故事，账就是这么简单 |
| **中文搜索与分组** | 记英文标识、手打调用，或者让模型猜哪一项相关 | 输入栏一键打开技能菜单：中文名、用途、关键词即时搜索，六大用途分组直接点 |
| **勾选与确认** | 逐个手打斜杠命令，顺序、去重、漏写都靠自己 | 复选框先挑多个；**勾选只动选择集，不动草稿**。点「确认所选」一次补齐缺失引用、自动去重，绝不自动发送 |
| **组合复用** | 常用搭配每次重新想一遍、重新打一遍 | 把勾选技能存成自定义组合，下次点一下，就把整组缺失引用写入草稿；最多存 50 条 |
| **先看摘录再做决定** | 得先打开 `SKILL.md`，读完才发现不是这一项 | 鼠标在技能行停约 180ms，菜单外侧就浮出正文摘录；只读、不插入、不注入，合适再选 |
| **和 DSH 的真实配合** | 原始语料主要告诉你该怎么做，实际工具要自己接 | 宿主服务就绪时接入四个原生工具：`pstack_subagent`、`pstack_interrupt`、`pstack_models`、`pstack_roles`。子代理、停止、模型目录与角色路由都走 DSH，不是提示词角色扮演 |

**公平地说，纯 `skills` 不是不能用。** 如果你习惯自己手写斜杠命令、只想要原汁原味的语料，或者就是希望模型自动发现所有技能，直接装原生 skills 更简单。`dsh-pstack` 多解决的是三件事：**按需加载的上下文成本、中文点选的选择效率、以及工作流与 DSH 原生的配合**。它不换模型、不改 DSH 核心、不碰你的模型凭据。

> 先把「选哪个技能」从模型手里拿回来，交给你。下面是不带概念图的真实界面。

## 2. 效果预览：它真的长在 DSH 里

> **实机捕获，不是合成图。** 在隔离的临时 DSH 环境中，用官方 CLI 安装 GitHub Release `v0.1.0` 的发行 tarball，由真实 DSH `0.3.0-rc.4` 渲染。页面只有全新的默认工作区与空白草稿，不含真实用户会话、个人路径或账号信息。全程只编辑草稿：没有发送消息，没有调用模型。发布包本身不自带预置组合；图里的两个组合是在隔离环境里现场新建并保存的。

<p align="center"><img src="./assets/readme/ui-preview.png" width="100%" alt="真实 DSH 界面中的 dsh-pstack 技能菜单：切到设计与实施分组，悬停先把设计画清 architect，菜单右侧显示正文预览·节选的浮层"></p>

<p align="center"><sub><b>① 先看，再选。</b> 切到「设计与实施」，鼠标停在「先把设计画清」上，右侧浮出只读摘录；搜索框与六大中文分组就在手边。</sub></p>

<p align="center"><img src="./assets/readme/ui-demo.gif" width="860" alt="真实操作动图：打开技能菜单，切到设计与实施，悬停 architect 查看摘录，勾选先把设计画清与对抗式挑错，点击确认所选，草稿出现 /pstack-architect 与 /pstack-interrogate 两条引用"></p>

<p align="center"><sub><b>② 从看到选，约 11 秒真实操作（循环播放）。</b> 打开菜单 → 中文分组 → 悬停读摘录 → 勾选两个技能 → 点「确认所选」→ 输入栏真的出现两条引用。GIF 按真实操作帧裁剪编码，指针按捕获到的鼠标位置标注。</sub></p>

<table>
<tr>
<td width="50%" align="center" valign="top"><img src="./assets/readme/ui-confirm.png" width="410" alt="真实技能菜单的勾选确认状态：先把设计画清与对抗式挑错被勾选，底部显示已勾选 2 个技能，以及加入组合、确认所选、清空勾选按钮"><br><br><sub><b>③ 勾选与确认。</b> 勾选两个技能，底部出现「加入组合 / 确认所选 / 清空勾选」。写不写进草稿，由你按「确认所选」决定。</sub></td>
<td width="50%" align="center" valign="top"><img src="./assets/readme/ui-combos.png" width="410" alt="真实自定义组合列表：看懂陌生代码由代码如何工作与真正理解它组成，设计评审由先把设计画清与对抗式挑错组成，每行带改名、成员、删除操作"><br><br><sub><b>④ 常用搭配，一次复用。</b>「看懂陌生代码」和「设计评审」是在真实界面里保存的组合；下次点一下，整组引用一起进草稿。</sub></td>
</tr>
</table>

## 3. 来源、汉化与 DSH 适配

这个项目站在原作者的公开工作之上。各层是谁做的、具体新增了什么，分别记在这里：

| 阶段 | 谁完成 | 内容 |
|---|---|---|
| 原始创作 | **Poteto（Lauren Tan，社区常称“土豆姐”）** | 创作 pstack：把工程判断写成 Agent Skills、操作手册和原则，最初服务于 Cursor。原文见[作者介绍](https://x.com/poteto/article/2094457600259842065?lang=en)，原始插件在 [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack) |
| 跨 harness 镜像 | [`backnotprop/pstack`](https://github.com/backnotprop/pstack) 及贡献者 | 把原始插件整理成可服务多种 Agent 外壳的镜像，更新适配说明；`/bro` 与其中部分资产来自 [backnotprop/bro](https://github.com/backnotprop/bro) 等上游 |
| 复刻与简体中文汉化 | **`luxiaosen1995`（我是阿森）** | 基于上游中文版基线 `0.15.51`（commit `b5041504`），复刻并汉化技能说明、提示词、指南、代理、自动化与展示文案；技能标识和调用协议保持不变。范围见 [LOCALIZATION.md](./LOCALIZATION.md)，同步历史见 [MIRROR.md](./MIRROR.md) 与 [SYNC-LOG.md](./SYNC-LOG.md) |
| DSH 原生适配（本仓库新增） | `luxiaosen1995`，本次交付 | 在中文语料上实现 DSH 图形入口、按需 SkillProvider、自定义组合、确认所选、外侧预览，以及连接 DSH 真实服务的原生工具桥；代码在 `src/`，适配说明见 [DSH 适配器手册](./docs/harness/dsh.md) |

因此，仓库里的 `skills/` 主要是原作者与上游社区的工作和中文译文；`src/`、`lib/`、`runtime/` 的 DSH 外壳、图形交互和原生桥是这层适配新增的实现。`plugin.json`、`.cursor-plugin/`、指南与镜像资产保留上游署名。原始许可是 [MIT](./LICENSE)，版权归 Lauren Tan（Poteto）及贡献者；中文汉化与 DSH 适配改动在同一许可下发布。

> 这是社区维护的非官方 DSH 适配，与 Poteto 或 DeepSeek 没有官方从属、赞助或背书关系。

## 4. 工作方式

<p align="center"><img src="./assets/readme/flow.png" width="100%" alt="dsh-pstack 工作流程：在输入栏选中文技能，按需注入运行时副本，通过原生工具协作，最后用真实证据验证交付。"></p>

1. **选择只改草稿。** 点技能行会插入一段可撤销的纯文本，例如 `/pstack-teach `；不执行、不发送。勾选只改选择集，「确认所选」才一次写入缺失引用。
2. **发出后才加载。** DSH 按正文中的显式引用调用插件提供方。一次消息只注入被引用且去重后的根技能；模型再用 `read` 打开点名或直接联动的运行时副本，不在模型可见的原生技能目录里预装这 60 项。
3. **按任务协作。** 技能约定把 Cursor 的委派、模型查询、角色设置映射到 DSH 当前真实存在的服务；缺少服务时不假装成功。
4. **用证据交付。** 技能要求用测试、运行结果、日志或真实产物收尾。外部工具缺失、Cursor 专属步骤没有等价能力时，按正文退化并明确说明。

| 产物 | 生成方式 | 作用 |
|---|---|---|
| `lib/index.js`、`lib/client.js` | `scripts/build.ts` 打包 | 插件宿主入口与网页客户端，可随 npm 包发布 |
| `runtime/skills/<id>/SKILL.md` | `pnpm generate` | DSH 可读副本：版本化运行约定、`user-invocable` 标记、直接联动技能、原始正文 |
| `runtime/manifest.json` | `pnpm generate` | 60 个运行时技能、适配器版本与源文件摘要 |
| `src/shared/catalog.ts`、`src/shared/previews.ts` | `pnpm generate` | 菜单目录、中文摘要、关键词与正文摘录，供界面即时读取 |
| `runtime/docs`、`runtime/README.md` | `pnpm generate` | 随技能副本提供给模型的适配说明和公开记录 |

## 5. 快速开始

### 5.1 前置条件

| 项目 | 要求 | 说明 |
|---|---|---|
| DSH | `>=0.3.0-rc.4 <0.4.0` | 在 DSH `0.3.0-rc.4` 上开发和实测；其它 DSH 版本未声明兼容 |
| Node.js | `>=22` | 从源码构建或跑测试时需要；本机验证使用 Node.js 24 |
| pnpm | 11.x | 仅源码开发需要：安装依赖、构建与校验；lockfile 随仓库提交 |
| Git | 任意近期版本 | 仅克隆源码或参与开发时需要；直接装 Release tarball 不需要 |
| 操作系统 | Windows 已实测 | 其它平台未做同样范围的实测，行为不作保证 |

### 5.2 从 GitHub Release 安装（推荐）

已经发布的是 [`v0.1.0` 离线安装包](https://github.com/luxiaosen1995/pstack/releases/download/v0.1.0/luxiaosen1995-dsh-pstack-0.1.0.tgz)（文件名 `luxiaosen1995-dsh-pstack-0.1.0.tgz`）。不用先克隆源码，也不用等 npm。

1. 打开 [GitHub Release v0.1.0](https://github.com/luxiaosen1995/pstack/releases/tag/v0.1.0)，下载上面的 `.tgz` 附件到本机。
2. 用 DSH 官方 CLI 离线安装。把下面单引号里的路径换成你电脑上下载文件的**绝对路径**：

```powershell
dsh plugin --profile desktop add 'file:C:/path/to/luxiaosen1995-dsh-pstack-0.1.0.tgz'
```

`file:` 让 DSH 直接安装这份独立 tarball，不走 npm registry，也不需要源码构建环境。`desktop` 是桌面端默认 profile；其它 profile 首次使用时先按 web 模板初始化，再装同一份 tarball：

```powershell
dsh --profile <名称> --from-default-profile web --dump-config
dsh plugin --profile <名称> add 'file:C:/path/to/luxiaosen1995-dsh-pstack-0.1.0.tgz'
```

安装完成后**完全退出并重新打开 DSH**（包括托盘后台进程）。插件在启动时加载，仅刷新页面不会读取新的 bundle。

> **npm 渠道尚未上架。** 包名已经定为 `@luxiaosen1995/dsh-pstack`，但需要维护者登录 npm 并发布后才可使用。当前请使用上面的 GitHub Release 离线安装包或下方源码方式；公开 registry 上无 scope 的旧包 `dsh-pstack` 属于另一个项目，不是本仓库的版本。

### 5.3 从源码安装（开发与定制）

想读源码、改界面或自己构建时，从 GitHub 检出并校验：

```bash
git clone https://github.com/luxiaosen1995/pstack.git dsh-pstack
cd dsh-pstack
pnpm install
pnpm check
```

把当前检出目录链接进 DSH 的 `desktop` profile。路径写仓库的绝对路径，保留单引号：

```powershell
dsh plugin --profile desktop add 'link:C:/path/to/dsh-pstack'
```

其它 profile 的初始化方式同 5.2；把 `link:` 指向你的检出目录即可。改完源码后先 `pnpm build`，再完全重启 DSH。

### 5.4 确认装好了

1. 重启后打开普通可编辑会话，输入栏左下角出现叠片图标和「技能」按钮；处理中、提交阶段禁用。
2. 点开菜单，标题下显示「60 个可用技能」，可以搜索、切分组；点任意技能行只会插入引用，不发送消息。
3. 鼠标停在「真正理解它」`teach` 约 0.2 秒，应在宽屏菜单右侧外出现固定浮层；滚轮可阅读正文摘录，菜单尺寸不收缩。
4. 勾选「真正理解它」和「先把设计画清」，点「确认所选」：菜单关闭、焦点回到输入区，草稿只出现 `/pstack-teach /pstack-architect `；组合存储不改变，也没有自动发送。
5. 也可直接手写 `/pstack-teach` 或 `/pstack-poteto-mode`。未知名称如 `/pstack-not-real` 只是普通文本。

## 6. 功能与工具

### 6.1 菜单、确认与组合

| 操作 | 结果与边界 |
|---|---|
| 搜索与分组 | 名称、用途、关键词即时过滤；清空条件恢复全部；无结果给出中文空态 |
| 点技能行 | 插入单条引用，保留已有草稿；已经引用时提示而不重复插入，保留菜单；修订变化或动作抛错最多重试一次，最终失败保留草稿并报警 |
| 点复选框 / 空格 | 只改本会话勾选，不改草稿、不调用插入；关闭再开保留，切换会话清空，组合视图不显示确认所选 |
| 「确认所选」 | 按勾选顺序用一次 `insertText` 写入全部缺失引用；部分已引用只补缺少的，提示插入了几个、跳过了几个；全部已引用则保留菜单与勾选并说明原因；成功后关闭菜单、清空勾选、归还焦点；连续点击共用忙锁，只提交一次 |
| 「加入组合」 | 无组合时直接新建，已有组合时选择目标做并集或新建；同一浏览器存储内名称不区分大小写查重，成员按勾取顺序去重；编辑成员只改草稿，保存才写回 |
| 组合列表 | 点组合或按 Enter 只调用一次批量插入，已有引用跳过；空组合或全已引用不改草稿并解释；损坏存储降级并提示 |

组合保存在当前浏览器来源/profile 的 `localStorage`，键为 `dsh-pstack:skill-combos:v1`；不跨设备同步，也不写入技能源文件。

### 6.2 正文预览

- 摘录由生成器从当前 `skills/<id>/SKILL.md` 提取，去掉 frontmatter、标题井号、强调、链接 URL 和代码围栏，最多 700 个 Unicode 码点。完整原文在运行时副本，不在浮层里。
- 宽屏下是独立于菜单的 fixed `ASIDE`，宽最多 400px、高最多 420px，优先放菜单右侧外并贴住当前行；右侧不足回退左侧，两侧都容不下 280px 时，才贴着当前行下/上方用覆盖式兜底。
- 指针从行移入浮层会取消尚未触发的换行计时；在浮层内按下、拖动滚动条或滚动都不关闭菜单。列表滚动或窗口缩放会重新贴行，当前行滚出可见区时暂时隐藏。
- 键盘 `ArrowDown`、`ArrowUp`、`Home`、`End` 立即预览；触屏无悬停步骤；新建或编辑组合成员时仍可预览，组合列表本身不显示正文预览。
- 菜单和预览都用跟随浅深主题的实线描边。实测边界与表面合成对比：浅色约 **3.55:1**，深色约 **4.54:1**。

### 6.3 原生工具桥

工具在对应 DSH 服务就绪时注册，缺失时记录原因并跳过。它们只影响模型在对话中显式触发的 pstack 工作流，不修改 DSH 全局默认模型。

| 工具 | 做什么 | 关键输入与结果 |
|---|---|---|
| `pstack_subagent` | 通过宿主真实启动子代理，返回激活回执，不把启动当完成 | 必填 `description`、`prompt`；可选 `role`（`general` / `poteto-agent` / `comment-sicko`）、`name`；`provider` 与 `model` 必须成对，可选 `reasoning_effort` |
| `pstack_interrupt` | 解析代理名称后发送停止请求 | `agent`；返回已发送请求，不证明对方已停止 |
| `pstack_models` | 只读列出宿主当前 provider、模型、推理强度与发现错误 | 可选 `provider` 过滤；不伪造空目录成功 |
| `pstack_roles` | 读取或设置 pstack 两个角色的模型路由 | `action: list / set / reset`；`set` 需 `role` 与宿主实时目录中存在的 `provider`、`model`、可选 `reasoning_effort`；`reset` 指定 `role` 或 `all: true` |

`role` 只是职责说明，不自动加载任何 pstack 技能，也不代表只读权限。`poteto-agent` 注入 DSH 安全简述，`comment-sicko` 使用镜像中的评论审查提示词；通用角色只传父任务。委派默认继承父会话路由；显式路由优先于同角色配置，同角色配置优先于继承。

外部工具提醒来自目录，不是安装探测。`teach`、`ketchup-video`、`make-bot-ui`、`create-formal-verification-skill`、`maintain-formal-verification-skill`、`statechart` 会在行内显示红色提示；其中 `make-bot-ui` 仍依赖 Cursor 的 `update_state` 与 `SendToUser`，DSH 没有对应能力。TLC、Lean 4、图像/视频生成、Grok/Tailscale 等外部服务不随包提供。

## 7. 配置与目录

| 配置 | 默认值 / 取值 | 作用 |
|---|---|---|
| npm 包名 | `@luxiaosen1995/dsh-pstack`（未上架） | 外部模块身份；`cordis.patch.yml` 与客户端 bundle id 与它一致 |
| 当前版本 | `0.1.0` | `package.json` 的本插件版本；技能语料基线是 pstack `0.15.51` |
| DSH 目标 | `>=0.3.0-rc.4 <0.4.0` | `package.json#engines.dsh`；实测版本 `0.3.0-rc.4` |
| Node 目标 | `>=22` | `package.json#engines.node` |
| 角色配置 | `$DSH_HOME/pstack/roles.json`；未设 `DSH_HOME` 时为 `~/.dsh/pstack/roles.json` | 只保存 provider、model、可选 effort 等非秘密路由标识；没有密钥或 token |
| 组合数据 | `localStorage['dsh-pstack:skill-combos:v1']` | 当前 profile/浏览器来源有效；最多 50 条，名称最多 32 个 Unicode 码点 |
| 生成器标识 | `generator: dsh-pstack` | runtime 清单内部标识，与 npm 包名分开，保持既有清单兼容 |
| 环境变量 | 运行插件无需新增环境变量 | `DSH_HOME` 仅影响 DSH 数据目录和角色文件位置 |

```text
dsh-pstack/
├── src/                 # 手写源码：client 界面、host provider/桥/生成器、shared 规则
├── lib/                 # 已构建的宿主与客户端 bundle；请勿手改
├── runtime/             # 已生成的 DSH 运行时副本、手册、源清单；请勿手改
├── skills/              # 上游中文技能原文、操作手册、原则与参考资料（60 个技能）
├── agents/ automations/ # 上游代理与休眠自动化参考；从技能语料保留
├── docs/guide/          # pstack 中文指南与插图
├── docs/harness/        # 各 harness 适配说明；DSH 手册在这里
├── docs/dsh/            # 真实交付、兼容、交互验收记录与边界
├── docs/research/       # DSH 原生工具桥的公开接口调研
├── assets/readme/       # banner.png、flow.png，以及真实界面 ui-preview.png、ui-confirm.png、ui-combos.png、ui-demo.gif
├── scripts/             # 生成、构建、契约检查；agent-text 是旧审计工具
├── tests/               # Vitest：目录、插入、组合、定位、UI、原生桥、运行时一致性
├── audit/agent-text/    # 冻结的历史盲法消融记录，不是当前产品验收；不会进入 npm 包
├── package.json         # npm 身份、engines、exports、files 与 scripts
├── cordis.patch.yml     # 给 DSH profile 插入 scoped 插件的补丁
├── plugin.json          # 上游 agent-plugins 清单，保留原作者署名
├── LOCALIZATION.md      # 汉化范围与基线；MIRROR.md / SYNC-LOG.md 是上游镜像记录
└── LICENSE              # MIT，Copyright (c) 2026 Lauren Tan
```

发布包只收 `lib/`、`runtime/`、`cordis.patch.yml`、`LICENSE`，以及 npm 必带的 `package.json` 与 `README.md`。`src/`、`tests/`、`audit/` 和开发配置留在 GitHub 源码中。

## 8. 设计取舍

- **不在模型目录里预装 60 个技能。** 普通对话中 pstack 技能注入 0 项；提供方只在用户显式引用 `/pstack-<id>` 后返回对应正文，避免无关技能占据上下文；代价是模型不会自动发现它们，需要用户先点名或从菜单插入。
- **保留原文，只加适配前言。** 每份运行时副本的正文与中文源逐字一致，前言写明 `ADAPTER_VERSION = 2` 的 DSH 运行约定与直接联动链接。这样不会在翻译或改写中丢掉原作者规则，但 Cursor 专属章节仍必须按边界退化，不能假装 DSH 有相同工具。
- **勾选与写入分离。** 复选框从不碰草稿；「确认所选」与组合共用批量规划、单次 `insertText` 和忙锁。超过一次失败就停止并保留勾选，不留下半截引用。
- **预览与执行分离。** 预览只是正文摘录，挂在 `document.body` 而不占菜单布局；桌面正常使用左右外侧，极窄才覆盖当前行下方。它不插入引用、不触发模型、不写组合。
- **桥接真实服务而不是提示词角色扮演。** 原生工具只在 DSH 服务存在时注册，启动回执、停止请求、模型目录与路由都来自宿主。角色配置只存非秘密标识，写前按实时目录校验；不把 Cursor 字段或已下线模型静默回退给父会话。
- **数据留在本地。** 组合在当前浏览器存储，角色路由在 DSH 数据目录，插件不提供远程账号或云同步，也不读取模型凭据。

## 9. 验证、开发与排查

```bash
pnpm install          # 安装开发依赖
pnpm generate         # 生成目录、正文预览与 runtime
pnpm test             # 运行 Vitest
pnpm build            # 重新生成并构建 lib/index.js、lib/client.js
pnpm check            # lint → typecheck → test → build → check:generated
```

当前发布基线的 `pnpm check` 结果：代码契约 **0 个违规**、严格类型检查通过、**14 个测试文件 131 条测试全部通过**、构建成功，`check:generated` 确认 60 个技能运行时副本、源摘要和正文预览与源一致。

真实验收不止单测：[兼容改造验收](./docs/dsh/compatibility-validation.md)记录了隔离 DSH `0.3.0-rc.4` 中的原生工具真实模型调用；[交互优化验收](./docs/dsh/ui-followup-validation.md)记录了 1920×1080 浅/深色与 390×844 窄窗/触控下的外侧预览、真实滚轮、确认真实草稿和边框对比，共 8 个阶段、12 张截图、浏览器错误 0。那些原始本地截图、脚本与测试 profile 已在发布清理时删除，不随仓库分发；更早的[交付存档](./docs/dsh/real-validation.md)只是历史。

现在第 2 节的四个素材，是之后重新捕获的公开演示素材，不属于上面那轮原始验收档案：在隔离的临时 DSH 环境中，用官方 CLI 安装 GitHub Release `v0.1.0` 的发行 tarball，由真实 DSH `0.3.0-rc.4` 渲染；全程只改草稿、不发送、不调用模型，不含真实用户会话、账号或路径。原始捕获帧、脚本与临时 profile 不随仓库分发，仅保留裁剪、缩放、编码后的 `ui-preview.png`、`ui-confirm.png`、`ui-combos.png` 与 `ui-demo.gif`。

发布身份也用隔离 profile 验证过：官方 `dsh plugin --profile ... add 'link:<路径>'` 在新 profile 中把依赖和 `dsh.profile.bundles` 写成 `@luxiaosen1995/dsh-pstack`；启动 DSH 后，页面 boot manifest 列出该 scoped 插件及客户端 URL，客户端 bundle 返回 HTTP 200 并注册同一 id。

常见排查：

| 现象 | 先检查什么 |
|---|---|
| 安装/重启后没有「技能」按钮 | 确认 profile 装的是 scoped 包名，`file:` 或 `link:` 依赖指向你要用的版本；旧的无 scope link 要先移除再重新添加。彻底退出 DSH 后台进程后重开；若编辑过源码，先 `pnpm build` |
| 菜单打开但没看到预览 | 鼠标需在行上停留约 180ms；键盘选中会立即显示。宽屏浮层在菜单右侧外；390px 窄窗才会盖在当前行下方 |
| 「确认所选」没有插入 | 看底部中文提示：已引用的会跳过并报告数量，全部已引用时保留菜单和勾选。最终失败时草稿可能刚被外部改动，重新选择即可 |
| `pstack_roles` 拒绝保存 | 先用 `pstack_models` 查宿主实时 provider/model/effort；已下线的模型或未声明的 effort 不会写入。`pstack_roles reset` 可清角色路由 |
| `check:generated` 报不一致 | 运行 `pnpm build` 从源重新生成；不要手改 `runtime/`、`lib/` 或生成目录。仍失败再看源摘要与技能正文 |
| `file:` 安装提示找不到包 | 路径写到下载的 `.tgz` 文件本身，用单引号包住，建议使用本机绝对路径；它不需要 npm registry，也不是 `file:` 开头的网址 |
| npm 安装失败 | 本仓库尚未发布到 npm；当前请用 GitHub Release `v0.1.0` 的离线 tarball 或源码 `link:` 安装。无 scope 的 `dsh-pstack` 不是本仓库 |

更细的界面规则、能力边界、角色文件结构见 [DSH 适配器手册](./docs/harness/dsh.md)。维护中文原文时先看 [LOCALIZATION.md](./LOCALIZATION.md)；历史审计流程见 [audit/agent-text/README.md](./audit/agent-text/README.md)，它不是当前发布检查。

## 10. 卸载与回滚

```powershell
dsh plugin --profile desktop remove @luxiaosen1995/dsh-pstack
```

然后重启 DSH。卸载只移除 profile 里的插件依赖、加载项与界面入口，不会改 DSH 核心，也不会删除源仓库文件。已经写进草稿的 `/pstack-...` 是普通纯文本，需要的话手动删掉即可。

自定义组合仍留在该浏览器来源/profile 的 `dsh-pstack:skill-combos:v1`；不再使用可在站点数据中清除。角色路由文件 `$DSH_HOME/pstack/roles.json` 可保留供重装后使用，或在确认不需要后删除。想回到旧版本时重新安装对应版本的 Release tarball，或检出对应 Git 提交、重新 `pnpm install && pnpm build`，再确认 profile 的依赖与重载即可。

## 11. 常见问题

**这是 Poteto（土豆姐）官方发布的 DSH 插件吗？** 不是。原作者是 Poteto（Lauren Tan），本仓库先由 `luxiaosen1995` 复刻汉化 pstack，再新增社区维护的 DSH 适配；不代表原作者或 DeepSeek 的官方产品与背书。

**直接装纯 `skills` 和装它，最核心的区别是什么？** 纯 `skills` 通常把 60 项交给模型可见的原生技能目录去发现和挑选；`dsh-pstack` 把选择搬到输入栏，普通对话注入 0 项，只有显式引用才加载，另外补上中文搜索分组、勾选确认、组合复用、先看摘录和原生工具桥。如果你习惯自己手写斜杠命令、只想要原始语料或希望模型自动发现全部技能，纯 `skills` 完全够用。

**它和原来的 pstack 中文版有什么区别？** `skills/` 保留原来的中文技能语料；新增的是 DSH 所需的图形界面、运行时副本、按需注入、组合、预览与原生工具桥。在 Claude Code、Codex、Hermes、Antigravity 等外壳使用原始技能的方式见保留的[上游说明](./MIRROR.md)与[中文指南](./docs/guide/README.md)，这些路径不是本次 DSH 实测范围。

**打开菜单、勾选或确认所选会让模型立刻执行吗？** 不会。点技能行或「确认所选」只写草稿文本，不发送；勾选只改选择集，连草稿都不碰。发送后 DSH 才按显式引用逐个调用提供方，模型再按要求读取相关副本。

**为什么提示缺少某些工具？** 原技能有不少 Cursor 专属能力或外部程序。目录里的红色提示是信息，不自动安装、不阻止使用；DSH 当前没有对应服务的步骤会如实失败或降级。

**能发到 npm 吗？** 包的 `name`、`publishConfig.access = public` 和打包清单已按 `@luxiaosen1995/dsh-pstack` 准备好；发布还需要有该 scope 权限的 npm 账号登录与认证。本仓库目前没有执行发布，因此不提供 `npm install` 的安装承诺。

**支持哪些 DSH 版本？** 只声明并实测 `0.3.0-rc.4` 所在的 `>=0.3.0-rc.4 <0.4.0`，没有对其它主版本或小版本作支持承诺。

## 12. License

[MIT](./LICENSE)，Copyright (c) 2026 Lauren Tan。原始 pstack 技能与相关资产归原作者及上游贡献者；简体中文复刻和 DSH 适配改动在同一 MIT 许可下发布。使用与再分发时请保留 [LICENSE](./LICENSE) 中的版权与许可声明。
