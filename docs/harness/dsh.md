# DeepSeek Harness（DSH）适配器

`dsh-pstack` 把本仓库的 60 个简体中文 pstack 技能接成 DSH 的图形化插件。它只接管「用户选技能、宿主加载根技能」这一段；技能正文怎么调研、怎么分工、怎么写答案，仍由原技能决定。

- 默认不向模型暴露任何 `pstack-*` 技能，也不把技能正文塞进系统提示词。
- 只有用户在输入栏点「技能」选择一行，或手写 DSH 原生 `/pstack-<id>`，才加载所选技能。
- 联动不由插件预先批量注入：模型读到技能正文里的联动要求后，用 `read` 打开对应的运行时副本。副本继续带同样的约定和下一层链接，所以可以逐层多跳。
- 适配要求：DSH `>=0.3.0-rc.4 <0.4.0`。本项目在 Windows 的 DSH 桌面版和隔离的真实 Web profile 上实测；其它平台与版本未声明支持。

## 1. 安装

### 从本仓库本地安装（当前可用）

需要 DSH 已安装并能在终端运行 `dsh`，以及 Node.js 22+ 与 pnpm。仓库已带生成好的 `runtime/` 与 `lib/`；修改过源码后先重新生成并验证：

```bash
cd <本仓库路径>
pnpm install
pnpm check
```

用 DSH 的插件命令把本地目录链接进目标 profile。桌面版 profile 名是 `desktop`：

```powershell
dsh plugin --profile desktop add 'link:C:/Users/<你>/Desktop/workspace/dsh-pstack'
```

其它 profile 把 `desktop` 换成实际名称即可。安装成功后，profile 的 `package.json` 会多出 `dsh-pstack` 依赖，`dsh.profile.bundles` 会追加 `dsh-pstack`。如果界面还没有出现按钮，重新打开 DSH 或重启桌面应用；本次实测桌面应用在安装后已加载到该插件。

### 发布之后

本仓库目前是本地源码交付，没有推送到 npm 或 GitHub。以后若以包名发布，安装命令可以写成 `dsh plugin --profile desktop add dsh-pstack`；在此之前请用上面的 `link:` 形式，不要期待公共仓库已经存在。

安装和构建只修改这个插件仓库、DSH profile 的包链接与加载清单，不修改 DSH 核心或 `app.asar`。

## 2. 入口与交互

### 图形按钮

输入栏左下角工具栏（与访问模式、模型选择同一行）会出现叠片图标、中文「技能」和下拉箭头。只有输入框处于普通可编辑阶段时才可用；处理中或没有输入服务时按钮禁用，并给出中文原因。

打开后是一张使用 DSH 表面与文字变量的中文菜单：

- 顶部固定标题「选择 pstack 技能」，右侧显示技能总数或搜索结果数。
- 搜索框可按名称、用途和关键词筛选；支持中文紧凑匹配、全角/大小写归一和空格分隔的多个关键词。
- 按用途分组筛选，六个分组分别是开始与协作、理解与复盘、设计与实施、评审与写作、验证与维护、工作原则。
- 列表是有意可滚动的，长说明最多两行；被截断时仍保留用途摘要与 `id`，不会拿正文填列表。
- 键盘：搜索框内 ↑/↓ 循环选择，Home/End 跳到首尾，Enter 插入，Esc 关闭并回到按钮；Tab 只需经过搜索框和筛选按钮，选项由 `aria-activedescendant` 指向。输入法组合期间回车不会误插入。
- 鼠标或触控：点按一行即可插入；触屏下底栏换成「点按一行即可插入」，不显示物理键提示。
- 已插入的条目显示「已引用」；重复选择只显示中文提示，不改草稿；底栏统计写作「草稿已引用 N 个技能」。
- 需要外部工具或服务的条目在摘要下方用红色小字写「需外部工具：…」。共六条：`teach` 为「图像生成（部分场景）」（只有空间性讲解等场景用图像生成，简单要点不需要），`ketchup-video` 为「视频渲染工具」，`make-bot-ui` 为「Grok Bot webhook 与 Tailscale」，`create-formal-verification-skill` 与 `maintain-formal-verification-skill` 同为「项目对应的验证器（如 TLC、Lean 4、SMT）」，`statechart` 为「TLC 或 Lean 4」。
- 红色提醒来自目录声明，是信息提示：不探测本机是否安装、不禁用条目、不阻止插入；提醒文字参与搜索，搜 `TLC`、`SMT`、`Grok`、`图像生成` 等能命中相应条目。`make-bot-ui` 另保留灰色适配说明：还依赖 Cursor 的 `update_state` 与 `SendToUser`，DSH 当前没有对应工具；那是 DSH 适配限制，不是本机工具安装状态。

选择一行只做一件事：通过 DSH 当前的输入动作，在光标处插入一次可撤销的纯文本引用，例如 `/pstack-teach `，随后把焦点和光标放到引用末尾。它不会发送消息，不会直接调用技能，也不会用 `setDraft` 覆盖已有草稿。选完可以直接继续键入任务正文。

插入使用带版本校验的草稿动作；并发改动或动作报错时只重试一次，仍失败会保留草稿并给出中文错误，不会假报成功。

### 手写原生引用

不点按钮也可以像使用 DSH 原生技能一样手写：

```text
/pstack-bro 把这句话说得更直白：请于今日下班前完成设备关机。
```

一条消息可以带多个引用；DSH 按出现顺序调用命名技能提供方。同名重复引用由宿主按名称去重，只加载一次；不存在的 `/pstack-not-real` 保持普通文本，不会触发任何 pstack 加载。

## 3. 运行时副本与联动

生成命令把 `skills/` 编译为 `runtime/`：

- `runtime/skills/<id>/` 是可直接执行的运行时副本，并镜像 `playbooks/`、`references/`、`scripts/`、`docs/`、`agents/` 等相对资源；根目录也带说明。
- 每份 `runtime/skills/<id>/SKILL.md` 的 frontmatter 名称改为 `pstack-<id>`，使用中文简介，并标记 `user-invocable: true`、`disable-model-invocation: true`。
- 副本开头加入「DSH 运行约定」：把 Cursor 专属的 Task、AskQuestion、待办和模型名映射到 DSH 的可用能力；缺失的外部工具只能按正文退化并如实说明。
- 约定之后列出目录表声明的**直接联动技能**链接，再保留完整原文。只列直接依赖，不提前展开整张传递闭包。原文里的相对链接仍指向镜像后的同构资源，可以在副本内解析。
- 根目录 `runtime/manifest.json` 保存清单与源摘要；`pnpm check:generated` 会重新生成到临时目录并逐字节比对，源改动后未重新生成会失败。

加载链路：

1. 启动时只注册一个名为 `pstack` 的 DSH SkillProvider。`list()` 只返回内存中的 60 条元数据，不读取任何技能正文；模型可调用的技能目录里不会出现它们。
2. 用户显式触发后，DSH 调 `get(name)`。提供方这时才异步读取所选副本，验证名称与正文，返回名为 `pstack-<id>` 的内容和所在运行目录。一次消息里只有被引用且去重后的技能会被注入。
3. 根技能的注入文本包含 DSH 约定和「直接联动技能」。模型读到正文点名或相对链接指向的技能时，必须用 `read` 打开运行时副本的 `SKILL.md`，而不是调用 `skill` 工具或去读未适配的源目录。
4. 被点名的副本同样带 DSH 约定与自己的下一层直接链接，模型可以继续按需读取；不需要或没被点名的技能不读，也不预读整张依赖图。

例如选择 `/pstack-teach` 时只注入一份 `pstack-teach`。它的正文与约定要求联动 `how`、`why`、`unslop`，模型随后读取 `runtime/skills/how/SKILL.md`、`runtime/skills/why/SKILL.md`、`runtime/skills/unslop/SKILL.md`；这三份副本仍带自己的约定，但它们是叶子，没有下一层链接。

更长的链由同样的机制逐层延续。真实模型已验证 `figure-it-out → architect → arena`：根注入只有 `pstack-figure-it-out`，根的直接联动里没有 `arena`；模型先读 `runtime/skills/architect/SKILL.md`，读到它自己的直接联动后再读 `runtime/skills/arena/SKILL.md`，没有读取未适配的源目录，也没有额外注入。

## 4. 能力边界

- pstack 原文面向 Cursor，工具名、模型名和部分路径无法一一对应。适配约定只做明确映射；没有对应能力时沿父模型或退化，不假装某个外部工具存在。
- 插件不打包 TLC/Lean 4、Grok、Tailscale、图像生成、截图或其它第三方 CLI/服务。需要它们的技能仍要求本机具备对应工具与权限；缺失时应由技能如实告知，相关端到端流程未在本机全部验证。
- 菜单的红色提醒只声明技能需要什么外部工具或服务，不是安装检测，也不代替执行时的真实报错；是否具备工具仍取决于本机环境。
- `setup-pstack`、自动化配置和部分需要特定外壳路径的技能仍保留原文流程。插件不替它们改外挂配置；其中面向 Cursor/Claude 的设置位置在 DSH 不保证生效，只建议在了解落点后手动使用。
- 模型工具调用、子代理、会话与模型选择由 DSH 本身负责。本插件只注册技能目录/提供方，并向输入栏注册一个客户端入口，不改核心、不读取用户凭据。
- 真实模型是否每次都遵守联动约定取决于模型；插件保证的是只注入选定技能、副本里给出明确约定和正确落点，不替模型伪造工具调用。

## 5. 开发与检查

```bash
pnpm typecheck      # TypeScript 严格检查
pnpm test           # 7 个测试文件，47 条用例
pnpm generate       # 重建 runtime 与清单
pnpm build          # 生成 runtime，并构建 lib/index.js 与 lib/client.js
pnpm check          # typecheck → test → build → check:generated
```

`lib/client.js` 以 DSH 客户端模块加载器格式打包；`lib/index.js` 是宿主 ESM。`src/shared/` 是目录、搜索、插入与浮层定位的纯函数；`src/host/` 负责适配、生成和提供方；`src/client/` 是按钮与样式。

客户端把输入订阅收窄到草稿和阶段，列表行按需重渲染，目录搜索索引按不可变目录缓存；打开菜单时定位与打开状态一起提交，浮层不等布局 effect 再挂载，鼠标悬停也不强制滚动列表。菜单入场动画和装饰过渡已移除，`lib/client.js` 构建时压缩。实测见[真实环境验证与边界](./../dsh/real-validation.md)。

验证记录见[真实环境验证与边界](./../dsh/real-validation.md)，测试方案见[测试方案](./../dsh/test-plan.md)。
