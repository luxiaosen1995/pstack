// 由 scripts/generate.ts 从 skills/catalog.json 生成；界面与生成器只读这个投影。
import type { SkillCatalogEntry } from './types.ts'

export const SKILL_CATALOG: readonly SkillCatalogEntry[] = [
  {
    "id": "poteto-mode",
    "title": "Poteto 模式",
    "summary": "非琐碎任务的默认工作方式：规划、委派、验证一把抓。",
    "group": "start",
    "keywords": [
      "工作风格",
      "默认模式",
      "poteto"
    ],
    "dependencies": [
      "why",
      "architect",
      "arena",
      "swarm",
      "interrogate",
      "unslop",
      "technical-writing",
      "no-comments",
      "benchmark-checklist",
      "show-me-your-work",
      "figure-it-out",
      "tdd",
      "principle-laziness-protocol",
      "principle-foundational-thinking",
      "principle-redesign-from-first-principles",
      "principle-attack-the-premise",
      "principle-subtract-before-you-add",
      "principle-minimize-reader-load",
      "principle-outcome-oriented-execution",
      "principle-experience-first",
      "principle-exhaust-the-design-space",
      "principle-build-the-lever",
      "principle-model-the-domain",
      "principle-boundary-discipline",
      "principle-type-system-discipline",
      "principle-make-operations-idempotent",
      "principle-migrate-callers-then-delete-legacy-apis",
      "principle-separate-before-serializing-shared-state",
      "principle-prove-it-works",
      "principle-fix-root-causes",
      "principle-sequence-verifiable-units",
      "principle-test-behavior-not-implementation",
      "principle-explain-the-number",
      "principle-guard-the-context-window",
      "principle-never-block-on-the-human",
      "principle-encode-lessons-in-structure"
    ]
  },
  {
    "id": "poteto-help",
    "title": "使用向导",
    "summary": "不确定从哪开始？先说清你要做什么，再挑一个能直接用的提示词。",
    "group": "start",
    "keywords": [
      "帮助",
      "怎么用",
      "选择技能",
      "入门"
    ],
    "dependencies": []
  },
  {
    "id": "in-your-own-words",
    "title": "用你的话说目标",
    "summary": "动手前让智能体先复述它理解的目标和问题。",
    "group": "start",
    "keywords": [
      "复述",
      "目标",
      "对齐",
      "理解"
    ],
    "dependencies": []
  },
  {
    "id": "sharpen",
    "title": "打磨提示词",
    "summary": "把提示词写深而不是写长，返回可直接发送的版本。",
    "group": "start",
    "keywords": [
      "提示词",
      "改写",
      "加深",
      "prompt"
    ],
    "dependencies": []
  },
  {
    "id": "reframe",
    "title": "重新表述问题",
    "summary": "说不清自己在构建什么时，从文件和表述里找出更准确的问题与术语。",
    "group": "start",
    "keywords": [
      "问题定义",
      "改写",
      "术语",
      "换一种说法"
    ],
    "dependencies": []
  },
  {
    "id": "setup-pstack",
    "title": "配置技能模型",
    "summary": "为 pstack 的不同角色挑选可用模型并记录偏好。",
    "group": "start",
    "keywords": [
      "模型",
      "配置",
      "安装",
      "设置"
    ],
    "dependencies": [],
    "note": "首版仅在你明确选择时运行；不会自动改动 DSH 的模型设置。"
  },
  {
    "id": "automate-me",
    "title": "定制我的模式",
    "summary": "从真实工作记录里提炼你的做事方式，起草专属模式技能。",
    "group": "start",
    "keywords": [
      "个性化",
      "工作习惯",
      "自定义",
      "模式"
    ],
    "dependencies": [
      "poteto-mode",
      "unslop"
    ],
    "note": "DSH 没有内置 create-skill，按正文中的通用编写指引处理。"
  },
  {
    "id": "how",
    "title": "代码如何工作",
    "summary": "逐步讲清一个子系统、调用流程或代码归属。",
    "group": "understand",
    "keywords": [
      "原理",
      "走读",
      "架构",
      "流程",
      "怎么工作"
    ],
    "dependencies": []
  },
  {
    "id": "why",
    "title": "为什么这样设计",
    "summary": "从提交、讨论和修改记录里追设计理由，区分证据与推断。",
    "group": "understand",
    "keywords": [
      "原因",
      "决策",
      "历史",
      "取舍",
      "设计理由"
    ],
    "dependencies": []
  },
  {
    "id": "teach",
    "title": "真正理解它",
    "summary": "联合 how 和 why 深入调研，再用图和讲述让人真正理解。",
    "group": "understand",
    "keywords": [
      "讲解",
      "教学",
      "学习",
      "看懂",
      "解释"
    ],
    "dependencies": [
      "how",
      "why",
      "unslop"
    ],
    "externalTools": "图像生成（部分场景）"
  },
  {
    "id": "recall",
    "title": "重建近期上下文",
    "summary": "从聊天历史和共享记录里找回某个主题的近期进展。",
    "group": "understand",
    "keywords": [
      "回忆",
      "历史",
      "上下文",
      "继续工作"
    ],
    "dependencies": [
      "poteto-mode",
      "unslop"
    ]
  },
  {
    "id": "ketchup",
    "title": "进度速览",
    "summary": "用平实的话和小图总结上次发言后的变化与待决定事项。",
    "group": "understand",
    "keywords": [
      "进展",
      "汇总",
      "状态",
      "待决定",
      "近况"
    ],
    "dependencies": [
      "bro"
    ]
  },
  {
    "id": "ketchup-video",
    "title": "视频进度速览",
    "summary": "把进度回顾做成带字幕的短片，并列出等你拍板的决定。",
    "group": "understand",
    "keywords": [
      "视频",
      "幻灯片",
      "进展",
      "汇报"
    ],
    "dependencies": [
      "ketchup",
      "bro"
    ],
    "externalTools": "视频渲染工具"
  },
  {
    "id": "bro",
    "title": "说人话",
    "summary": "用大白话重述上一条消息，不用行话。",
    "group": "understand",
    "keywords": [
      "通俗",
      "解释",
      "大白话",
      "简化"
    ],
    "dependencies": []
  },
  {
    "id": "reflect",
    "title": "复盘并沉淀",
    "summary": "长任务结束后，把有效做法变成经你确认的技能修改。",
    "group": "understand",
    "keywords": [
      "复盘",
      "总结",
      "改进",
      "沉淀"
    ],
    "dependencies": [
      "poteto-mode"
    ]
  },
  {
    "id": "architect",
    "title": "先把设计画清",
    "summary": "写跨函数边界的代码前，先定调用方式、类型和模块形状。",
    "group": "build",
    "keywords": [
      "架构",
      "设计",
      "接口",
      "类型",
      "模块"
    ],
    "dependencies": [
      "arena"
    ]
  },
  {
    "id": "arena",
    "title": "并行候选比拼",
    "summary": "同一任务并行生成多个候选，再选一个基础版本嫁接亮点。",
    "group": "build",
    "keywords": [
      "候选",
      "比赛",
      "对比",
      "并行",
      "最强"
    ],
    "dependencies": []
  },
  {
    "id": "swarm",
    "title": "并行切分工作",
    "summary": "把不同切片交给多个工作者，最后汇总成一份报告。",
    "group": "build",
    "keywords": [
      "并行",
      "分工",
      "蜂群",
      "汇总"
    ],
    "dependencies": []
  },
  {
    "id": "interrogate",
    "title": "对抗式挑错",
    "summary": "让不同模型审 diff，只保留经运行证实的问题。",
    "group": "build",
    "keywords": [
      "审查",
      "对抗",
      "找错",
      "盲点",
      "质疑"
    ],
    "dependencies": [
      "in-your-own-words",
      "arena"
    ]
  },
  {
    "id": "blast-radius",
    "title": "评估影响范围",
    "summary": "发布改动前找出可能被波及的地方，并用运行结果证明关键判断。",
    "group": "build",
    "keywords": [
      "影响面",
      "回归",
      "破坏",
      "风险",
      "影响"
    ],
    "dependencies": [
      "arena",
      "how",
      "why",
      "unslop"
    ]
  },
  {
    "id": "tdd",
    "title": "测试驱动修复",
    "summary": "有便宜的本地测试路径时，先写失败测试，再修复。",
    "group": "build",
    "keywords": [
      "测试",
      "红绿",
      "修复",
      "先写测试"
    ],
    "dependencies": []
  },
  {
    "id": "figure-it-out",
    "title": "为难题设计操作手册",
    "summary": "现有手册都不合适时，设计一套可审计的多阶段执行方法。",
    "group": "build",
    "keywords": [
      "复杂任务",
      "大改动",
      "计划",
      "手册",
      "迁移"
    ],
    "dependencies": [
      "poteto-mode",
      "architect",
      "show-me-your-work"
    ]
  },
  {
    "id": "show-me-your-work",
    "title": "留下决策轨迹",
    "summary": "把关键决定和证据记进可提交的记录，方便别人复查。",
    "group": "build",
    "keywords": [
      "轨迹",
      "记录",
      "决策",
      "审计",
      "汇报"
    ],
    "dependencies": [
      "poteto-mode",
      "unslop",
      "why"
    ]
  },
  {
    "id": "benchmark-checklist",
    "title": "审视性能数字",
    "summary": "报告或依据测量数字前，先检查限制因素、误差与重复性。",
    "group": "build",
    "keywords": [
      "性能",
      "基准",
      "加速",
      "测量",
      "数字"
    ],
    "dependencies": []
  },
  {
    "id": "make-bot-ui",
    "title": "做机器人控制页",
    "summary": "做一个按钮通过 webhook 唤醒 Grok Bot 的页面，含密钥与网络交接。",
    "group": "build",
    "keywords": [
      "页面",
      "仪表板",
      "webhook",
      "机器人",
      "Tailscale"
    ],
    "dependencies": [],
    "externalTools": "Grok Bot webhook 与 Tailscale",
    "note": "还依赖 Cursor 的 update_state 与 SendToUser；DSH 当前没有对应工具。"
  },
  {
    "id": "no-comments",
    "title": "清理多余注释",
    "summary": "评审前清掉注释，派发评审代理并落实经证实的问题。",
    "group": "review",
    "keywords": [
      "注释",
      "清理",
      "代码审查",
      "Comment Sicko"
    ],
    "dependencies": [
      "poteto-mode",
      "architect",
      "principle-fix-root-causes",
      "principle-redesign-from-first-principles"
    ]
  },
  {
    "id": "no-prose",
    "title": "删掉啰嗦的 Markdown",
    "summary": "把写给智能体的冗余规则改成代码、类型、检查或测试。",
    "group": "review",
    "keywords": [
      "文档",
      "冗余",
      "削减",
      "规则",
      "Markdown"
    ],
    "dependencies": [
      "poteto-mode",
      "principle-encode-lessons-in-structure"
    ]
  },
  {
    "id": "unslop",
    "title": "去掉 AI 腔",
    "summary": "清理文字里的 AI 套话、填充语和格式破绽。",
    "group": "review",
    "keywords": [
      "写作",
      "润色",
      "AI味",
      "去味",
      "文风"
    ],
    "dependencies": []
  },
  {
    "id": "technical-writing",
    "title": "技术写作规范",
    "summary": "给文档、README、PR 描述和提交信息用的分层写作标准。",
    "group": "review",
    "keywords": [
      "文档",
      "写作",
      "README",
      "PR",
      "规范"
    ],
    "dependencies": [
      "unslop"
    ]
  },
  {
    "id": "correct",
    "title": "让错误不再重犯",
    "summary": "从反复出错的历史里找根因，优先用结构或检查防住它。",
    "group": "review",
    "keywords": [
      "纠错",
      "防复发",
      "检查",
      "历史错误"
    ],
    "dependencies": []
  },
  {
    "id": "typescript-best-practices",
    "title": "TypeScript 实践",
    "summary": "读或改 TypeScript 时，把类型系统纪律落到具体写法。",
    "group": "review",
    "keywords": [
      "TypeScript",
      "类型",
      "TS",
      "最佳实践"
    ],
    "dependencies": []
  },
  {
    "id": "create-verification-skill",
    "title": "创建验证技能",
    "summary": "为项目生成一份可实际操作应用的本地验证技能与功能地图。",
    "group": "verify",
    "keywords": [
      "验证",
      "功能地图",
      "测试应用",
      "生成技能"
    ],
    "dependencies": [
      "maintain-verification-skill"
    ]
  },
  {
    "id": "maintain-verification-skill",
    "title": "维护验证技能",
    "summary": "检查验证技能是否跟应用现状脱节，实际运行并修复已证实的问题。",
    "group": "verify",
    "keywords": [
      "验证",
      "维护",
      "漂移",
      "功能地图"
    ],
    "dependencies": [
      "create-verification-skill"
    ]
  },
  {
    "id": "create-formal-verification-skill",
    "title": "创建形式化验证",
    "summary": "对竞态、状态机等场景，用合适工具验证关键性质并生成本地技能。",
    "group": "verify",
    "keywords": [
      "形式化",
      "证明",
      "属性",
      "竞态",
      "验证"
    ],
    "dependencies": [
      "maintain-formal-verification-skill",
      "statechart"
    ],
    "externalTools": "项目对应的验证器（如 TLC、Lean 4、SMT）"
  },
  {
    "id": "maintain-formal-verification-skill",
    "title": "维护形式化验证",
    "summary": "代码变化后重新对齐模型与证明，分清验证漂移还是代码错误。",
    "group": "verify",
    "keywords": [
      "形式化",
      "维护",
      "证明",
      "漂移",
      "验证"
    ],
    "dependencies": [
      "create-formal-verification-skill"
    ],
    "externalTools": "项目对应的验证器（如 TLC、Lean 4、SMT）"
  },
  {
    "id": "statechart",
    "title": "看懂状态机与证明",
    "summary": "检查 TLA+ 模型或 Lean 4 证明，用最短路径标出违规与缺口。",
    "group": "verify",
    "keywords": [
      "状态机",
      "TLA+",
      "Lean 4",
      "证明",
      "不变量",
      "statechart"
    ],
    "dependencies": [],
    "externalTools": "TLC 或 Lean 4"
  },
  {
    "id": "principle-laziness-protocol",
    "title": "懒惰协议：少即是多",
    "summary": "重构或删改时偏向删除，优先能解决问题的最小改动。",
    "group": "principles",
    "keywords": [
      "懒惰",
      "最小改动",
      "删除",
      "少写代码"
    ],
    "dependencies": []
  },
  {
    "id": "principle-foundational-thinking",
    "title": "先打地基",
    "summary": "写逻辑前先定核心类型与数据结构，想清先后和共享状态。",
    "group": "principles",
    "keywords": [
      "基础",
      "数据结构",
      "核心类型",
      "地基"
    ],
    "dependencies": []
  },
  {
    "id": "principle-redesign-from-first-principles",
    "title": "从第一性原理重设",
    "summary": "把新需求当成第一天就存在的基础前提，重新设计而非硬加。",
    "group": "principles",
    "keywords": [
      "第一性原理",
      "重新设计",
      "重构"
    ],
    "dependencies": []
  },
  {
    "id": "principle-attack-the-premise",
    "title": "先检验前提",
    "summary": "多个修复共享同一前提却重复失败时，直接检验前提再继续。",
    "group": "principles",
    "keywords": [
      "前提",
      "根因",
      "重复失败",
      "假设"
    ],
    "dependencies": []
  },
  {
    "id": "principle-subtract-before-you-add",
    "title": "先做减法",
    "summary": "先去掉无用负担与重复校验，再在更简单的基础上构建。",
    "group": "principles",
    "keywords": [
      "减法",
      "简化",
      "删减",
      "复用"
    ],
    "dependencies": []
  },
  {
    "id": "principle-minimize-reader-load",
    "title": "降低阅读负担",
    "summary": "减少层数与隐藏状态，合并单调用方包装，缩小可变作用域。",
    "group": "principles",
    "keywords": [
      "可读性",
      "读者负担",
      "简化",
      "隐藏状态"
    ],
    "dependencies": []
  },
  {
    "id": "principle-outcome-oriented-execution",
    "title": "面向结果执行",
    "summary": "重写与迁移朝目标架构收敛，不用一次性兼容层维持中间状态。",
    "group": "principles",
    "keywords": [
      "迁移",
      "重写",
      "目标架构",
      "执行"
    ],
    "dependencies": []
  },
  {
    "id": "principle-experience-first",
    "title": "体验优先",
    "summary": "优先让用户用得舒服，宁可少交付几个打磨好的功能。",
    "group": "principles",
    "keywords": [
      "体验",
      "产品",
      "范围",
      "取舍"
    ],
    "dependencies": []
  },
  {
    "id": "principle-exhaust-the-design-space",
    "title": "穷尽设计空间",
    "summary": "没有先例的新决定，先做两三个代表原型再比较拍板。",
    "group": "principles",
    "keywords": [
      "原型",
      "探索",
      "设计空间",
      "比较"
    ],
    "dependencies": []
  },
  {
    "id": "principle-build-the-lever",
    "title": "打造杠杆",
    "summary": "用工具完成或证明非琐碎工作：脚本、生成器、codemod 都可复用。",
    "group": "principles",
    "keywords": [
      "工具",
      "自动化",
      "脚本",
      "杠杆"
    ],
    "dependencies": []
  },
  {
    "id": "principle-model-the-domain",
    "title": "为领域建模",
    "summary": "用状态机、类型或表表达领域规则，不散落成条件分支。",
    "group": "principles",
    "keywords": [
      "领域模型",
      "状态机",
      "类型",
      "结构"
    ],
    "dependencies": []
  },
  {
    "id": "principle-boundary-discipline",
    "title": "边界纪律",
    "summary": "校验集中在系统边界，内部信任类型，业务逻辑保持纯净。",
    "group": "principles",
    "keywords": [
      "边界",
      "校验",
      "适配器",
      "错误处理"
    ],
    "dependencies": []
  },
  {
    "id": "principle-type-system-discipline",
    "title": "类型系统纪律",
    "summary": "让非法状态无法表达，给语义值打品牌类型，在边界解析数据。",
    "group": "principles",
    "keywords": [
      "类型",
      "品牌类型",
      "穷尽",
      "类型安全"
    ],
    "dependencies": [
      "typescript-best-practices"
    ]
  },
  {
    "id": "principle-make-operations-idempotent",
    "title": "让操作可重复",
    "summary": "无论从哪一步重试，最终都收敛到同一个状态。",
    "group": "principles",
    "keywords": [
      "幂等",
      "重试",
      "容错",
      "最终状态"
    ],
    "dependencies": []
  },
  {
    "id": "principle-migrate-callers-then-delete-legacy-apis",
    "title": "先迁调用方再删旧 API",
    "summary": "同一轮里迁移调用方并删除旧 API，不长期保留兼容层。",
    "group": "principles",
    "keywords": [
      "迁移",
      "旧接口",
      "清理",
      "删除"
    ],
    "dependencies": []
  },
  {
    "id": "principle-separate-before-serializing-shared-state",
    "title": "先分离共享状态",
    "summary": "先消除共享；只有当单一共享写入者是现实不变量时才串行化。",
    "group": "principles",
    "keywords": [
      "并发",
      "共享状态",
      "隔离",
      "写入者"
    ],
    "dependencies": []
  },
  {
    "id": "principle-prove-it-works",
    "title": "证明它有效",
    "summary": "完成任务后，用真实产物和运行结果验证，不靠自报或能编译。",
    "group": "principles",
    "keywords": [
      "验证",
      "证据",
      "真实运行",
      "验收"
    ],
    "dependencies": []
  },
  {
    "id": "principle-fix-root-causes",
    "title": "修根因",
    "summary": "把症状追到系统第一次出错的地方，在那里修复。",
    "group": "principles",
    "keywords": [
      "根因",
      "调试",
      "修复",
      "症状"
    ],
    "dependencies": []
  },
  {
    "id": "principle-sequence-verifiable-units",
    "title": "拆成可验证单元",
    "summary": "多步骤工作切成可检查的小单元，逐项验证并安排好顺序。",
    "group": "principles",
    "keywords": [
      "拆分",
      "提交",
      "检查",
      "顺序"
    ],
    "dependencies": []
  },
  {
    "id": "principle-test-behavior-not-implementation",
    "title": "测行为不测实现",
    "summary": "断言用户能观察到的行为，改内部实现时测试仍应通过。",
    "group": "principles",
    "keywords": [
      "测试",
      "行为",
      "实现",
      "断言"
    ],
    "dependencies": []
  },
  {
    "id": "principle-explain-the-number",
    "title": "解释这个数字",
    "summary": "测量或引用数字前，先找限制因素、误差和测错对象的可能。",
    "group": "principles",
    "keywords": [
      "数字",
      "指标",
      "性能",
      "测量",
      "误差"
    ],
    "dependencies": [
      "benchmark-checklist"
    ]
  },
  {
    "id": "principle-guard-the-context-window",
    "title": "守住上下文",
    "summary": "大输出和批量工作交给子代理，主线程只保留摘要。",
    "group": "principles",
    "keywords": [
      "上下文",
      "窗口",
      "子代理",
      "摘要"
    ],
    "dependencies": []
  },
  {
    "id": "principle-never-block-on-the-human",
    "title": "别卡在等人上",
    "summary": "可逆工作先推进并展示结果，只有不可逆写入才停下确认。",
    "group": "principles",
    "keywords": [
      "自主",
      "确认",
      "不可逆",
      "提问"
    ],
    "dependencies": []
  },
  {
    "id": "principle-encode-lessons-in-structure",
    "title": "把教训写进结构",
    "summary": "把重复的规则变成 lint、元数据、检查或脚本，而不是更多文字。",
    "group": "principles",
    "keywords": [
      "结构",
      "lint",
      "检查",
      "元数据",
      "规则"
    ],
    "dependencies": []
  }
]
