# Bugbot 分诊

当“照看 PR（Babysit）”操作手册（`../playbooks/babysit.md`）处理 Bugbot 或评审自动化意见时，使用本参考。目标不是默认无视 Bugbot，而是不再把每条意见都当作必须的代码改动。

## 判定准则

行动之前先给每条 Bugbot 讨论串分类：

- `fix`：该意见指出一个可信的正确性、安全、隐私、数据丢失、认证、计费、迁移、幂等、竞态或随附行为问题。在拥有它的最低层 PR 中修复，然后用提交 SHA 回复并解决该讨论串。
- `dismiss`：该意见符合已记录的低风险噪声模式，且当前代码或上下文证明这个担忧不需要改代码。用简短理由回复并解决该讨论串。
- `ask`：该意见新颖、严重、涉及安全/隐私/数据，或含义不明。询问用户，而不是猜测。

拿不准时就问。跳过一条噪声性质的代码质量意见代价很小；跳过真正的数据或安全 bug 代价则不然。

## 经验模式格式

按这种形式添加未来的模式：

```markdown
### <short pattern name>

- Confidence: candidate | recurring | strong
- Skip when: <conditions that must be true>
- Do not skip when: <risk boundaries>
- Example signal: <phrases or code context that identify the pattern>
- Source: <PR/comment URL or short historical note>
```

一两个例子用 `candidate`。经过多次真实驳回后用 `recurring`。只有当模式狭窄、被反复验证且风险低时才用 `strong`。

## 反复出现的可跳过候选

### 有意的 UI 或设计系统视觉改动

- Confidence: candidate
- Skip when: PR 描述、截图、设计评审或附近的代码明确说明这是视觉改动，而 Bugbot 的意见只是在重复“某个共享视觉默认值变了”。
- Do not skip when: 意见指出无障碍、焦点可见性、键盘导航、颜色对比度，或 PR 并未有意改动的组件 API 契约。
- Example signal: 关于焦点轮廓、按钮尺寸、间距或共享组件视觉默认值的意见，而负责人回复“有意的”或“故意的”。

### Bugbot 看不到的上层栈或栈内局部用法

- Confidence: candidate
- Skip when: Bugbot 把某个导出、组件、辅助函数或文件标记为未使用，而当前托管平台的 PR 列表和 diff、上层栈 diff 或 PR 上下文表明栈中更靠后的 PR 会用到它。
- Do not skip when: 当前 PR 不属于某个栈、该符号是公开 API，或声称的上层用法无法核实。
- Example signal: “导出的组件从未被使用”，而人类的回复类似“上层栈会用到”。

### 并行实现期间的临时重复

- Confidence: candidate
- Skip when: PR 有意重复少量代码，让一条新路径与正在被删除、替换或验证的旧路径并行运行。
- Do not skip when: 重复的代码改变安全、计费、数据访问、API 行为，或一个长期共享抽象明显能降低风险。
- Example signal: “大量重复”或“重复的校验逻辑”，而负责人解释旧路径将被删除，或重复逻辑是有意做在局部的。

### 已有的框架或组件不变量覆盖了该警告

- Confidence: candidate
- Skip when: 该担忧已被共享组件、框架契约、类型不变量或单一事实来源保证，且在当前 diff 或附近代码里可见。
- Do not skip when: 不变量只是假设而未强制执行、依赖时序，或跨越异步/状态边界而值可能分叉。
- Example signal: 关于内部弹出层缺少 max-height 的意见（而共享弹出层强制了视口边界），或可空值的意见（而本地检查的值与传入的值来源相同）。

### 负责人声明的后续事项或延后清理

- Confidence: candidate
- Skip when: PR 负责人明确说该问题是已知的后续事项，当前 PR 没有让行为变差，且意见不涉及高风险区域。
- Do not skip when: 代理是在没有负责人输入的情况下行动、问题属于中/高严重度的产品行为，或延后会把新的回归合并进去。
- Example signal: “这个我以后再操心”或“这个我们以后会删”。

### 自己撤回的或明确误报的规则类意见

- Confidence: recurring
- Skip when: 意见正文或稍后的 Bugbot 回复明确说该发现已撤回、已合规或是误报，且代理能在本地核实相关规则。
- Do not skip when: 唯一证据是有人在未解释的高风险问题上说了一句“误报”。
- Example signal: 一条文件命名规则意见，其正文说该文件已经合规。

## 默认询问

即使先前的 PR 驳回过类似内容，也不要自动跳过以下类别：

- 安全、隐私、认证、计费、数据保留、训练数据以及权限边界的发现。
- 高严重度的发现。
- 迁移、schema、幂等、并发以及跨系统行为的发现。
- 建议的修复很小、明显降低风险且不改变产品意图的意见。

历史数据表明，人类有时会驳回安全/数据流相关的意见。把这些当作负责人本人的判断，而不是全团队通用的跳过规则。

## 近期照看得到的候选经验

在照看期间或之后，如果新经验看起来对团队有用但尚未成熟，就把它们追加为候选经验。若干 PR 确认某个模式后，优先把反复出现的候选晋升到上面的小节。

### 手工重新实现原生浏览器行为

- Confidence: candidate
- Skip when: 几乎永远不要跳过。当 diff 用人工等价物替换原生浏览器行为时（原生 sticky → 用 JS 定位的克隆层、原生滚动定位 → 转发 wheel/touch 事件、绘制顺序遮挡 → masks/clip-path），Bugbot 针对这类代码提出的逻辑 bug 发现一直被证明是成立的。
- Do not skip when: 该发现涉及这类代码里的事件转发缺口（wheel 的 deltaMode、触摸平移、边缘滚动链、点击容差）、mask/clip 命中测试的分歧，或观察器与 React 状态之间的时序竞态。默认 `fix`。
- Example signal: “mask 不影响命中测试”“覆盖层挡住了滚轮滚动”“忽略 deltaMode”“在 IntersectionObserver 回调里于 React 应用状态之前运行”。
- Source: 一个 sticky 遮挡 PR：六轮 Bugbot 检查，大约十八条发现，每一条都是修复而非驳回。

### 契约测试漂移的说法可以廉价验证——先跑测试

- Confidence: candidate
- Skip when: 永远不要跳过验证本身；它只花一条命令。当 PR 交付了一个钉住协议或文档措辞的契约测试（对某个 SKILL.md 的正则、文档措辞的快照），而 Bugbot 声称“测试已不再匹配文档”（或反之），分类之前先在 PR 顶端运行那个测试。红色运行从经验上证实了该说法；绿色运行则是驳回回复的具体反证。
- Do not skip when: n/a——这是一种验证捷径，不是驳回模式。注意“重复轮次倾向驳回”的启发式在这里会误伤：钉住散文的测试发生漂移，恰恰是因为较早的修复轮次编辑了那段散文。
- Example signal: “契约测试漏掉了修复前的等待”，出现在一个早先修复提交改写了被钉住段落的 PR 上；在顶端运行该测试恰好失败在被引用的那条断言上。
- Source: 一个钉住散文的 PR，八轮 Bugbot 检查；尽管之前每一轮都已修复并解决，第 7 轮该说法仍然是真实的。

### 过时的安全评审发现在同一 PR 稍后已修复

- Confidence: candidate
- Skip when: 某个代理式安全评审（或类似评审）声称缺少 authz/校验调用，而当前 PR 顶端明显包含那道确切的关卡（并带测试），通常是在评审运行之后稍晚的加固提交里加上的。
- Do not skip when: 被引用的辅助函数对讨论中的主体是空操作、检查在它所守护的副作用之后运行，或缺少对声称主体的覆盖。
- Example signal: 一条 HIGH 级的“缺少授权检查”发现，而在顶端那个确切的守卫已经在副作用之前被调用。
- Source: 一个 webhook 端点 PR，其加固提交晚于那次评审运行。

### 放宽一个有意收窄的错误条件会掩盖真正的错误

- Confidence: candidate
- Skip when: 该发现要求把一个窄的错误条件（某个具体的 `errno`、错误码或状态类）扩大成兜底捕获，而这种收窄编码了一个真实的区分。典型形状是以 `ENOENT` 为条件的依赖回退：“二进制没安装”与“命令运行了但失败了”是不同的情形。任何非零退出都重试，会把一次合法的失败（未找到、认证过期、网络）重新带到回退路径上运行，然后报告回退的错误，掩盖真正的错误。
- Do not skip when: 这个窄条件漏掉了同一类别里的情况（另一个“二进制不可用”的 errno，如 `EACCES`，另一种传输层失败）、未处理的路径会丢数据或留下部分状态，或重试是幂等的而且原始错误仍会被上报。
- Example signal: “只在 X 因 ENOENT 失败时才重试……即使存在可用的 Y 也从不尝试回退”，指向的代码中回退是为了缺失的依赖而存在，而不是为失败的操作。
- Source: 一个 CLI 重命名的 PR，其回退是为缺失的二进制而存在，而不是为失败的命令。
